import { analyze } from "./analyze";
import { analyzeDeep } from "./deep-analyze";
import { domainFromUrl, isSocialHost, normalizeInput } from "./parse";
import { scoreSignals } from "./score";
import { findReports } from "./store";
import { captureDeepSocial } from "./sources/deep";
import { analyzePostImage } from "./vision";
import type { DeepImageNote } from "./types";
import { collectDomain } from "./sources/domain";
import { fetchFacebookProfile } from "./sources/facebook";
import { fetchInstagramProfile } from "./sources/instagram";
import { buildReverseSearchLinks } from "./sources/media";
import { fetchTikTokProfile, fetchTikTokVideoCover } from "./sources/tiktok";
import { collectWebsite } from "./sources/website";
import type { MediaSummary, NormalizedInput, ProfileSummary, ScanResult } from "./types";

async function collectProfile(
  input: NormalizedInput,
): Promise<{ profile: ProfileSummary | null; source: string; ok: boolean }> {
  const handle = input.handle;
  if (!handle) return { profile: null, source: "profile", ok: false };

  if (input.platform === "instagram") {
    const profile = await fetchInstagramProfile(handle);
    if (!profile) return { profile: null, source: "Instagram profile", ok: false };
    return { profile, source: "Instagram profile", ok: profile.fetched };
  }
  if (input.platform === "tiktok") {
    const profile = await fetchTikTokProfile(handle);
    if (!profile) return { profile: null, source: "TikTok profile", ok: false };
    return { profile, source: "TikTok profile", ok: profile.fetched };
  }
  if (input.platform === "facebook") {
    const profile = await fetchFacebookProfile(handle);
    if (!profile) return { profile: null, source: "Facebook page", ok: false };
    return { profile, source: "Facebook page", ok: profile.fetched };
  }

  // Unknown platform: probe Instagram and TikTok together and keep the richer result.
  const [ig, tt] = await Promise.allSettled([
    fetchInstagramProfile(handle),
    fetchTikTokProfile(handle),
  ]);
  const candidates = [ig, tt]
    .map((result) => (result.status === "fulfilled" ? result.value : undefined))
    .filter((value): value is ProfileSummary => Boolean(value?.fetched));

  if (candidates.length > 0) {
    candidates.sort((a, b) => (b.followers ?? 0) + (b.posts ?? 0) * 20 - ((a.followers ?? 0) + (a.posts ?? 0) * 20));
    const winner = candidates[0];
    input.platform = winner.platform;
    input.url ??= winner.url;
    return { profile: winner, source: `${winner.platform} profile`, ok: true };
  }

  const failed = ig.status === "fulfilled" ? ig.value : null;
  return {
    profile: failed ?? null,
    source: "profile",
    ok: false,
  };
}

function duplicateProfile(profile: ProfileSummary | undefined): boolean {
  return Boolean(profile);
}

export async function runScan(
  rawInput: string,
  siteHint?: string,
  phoneHint?: string,
): Promise<ScanResult> {
  const started = Date.now();
  const input = normalizeInput(rawInput, siteHint, phoneHint);
  const sourcesOk: string[] = [];
  const sourcesFailed: string[] = [];

  const profilePromise = collectProfile(input).catch(() => ({
    profile: null,
    source: "profile",
    ok: false,
  }));

  let domain = input.domain && !isSocialHost(input.domain) ? input.domain : undefined;
  const canScanSite = Boolean(domain);
  const websitePromise = canScanSite
    ? collectWebsite(input.url ?? `https://${domain}`).catch(() => undefined)
    : Promise.resolve(undefined);
  const domainPromise = domain
    ? collectDomain(domain).catch(() => undefined)
    : Promise.resolve(undefined);

  const tiktokCoverPromise =
    input.platform === "tiktok" && input.handle
      ? fetchTikTokVideoCover(input.handle).catch(() => undefined)
      : Promise.resolve(undefined);

  const { profile, source, ok } = await profilePromise;
  if (ok) sourcesOk.push(source);
  else sourcesFailed.push(source);

  if (ok && profile) {
    input.platform = profile.platform;
    input.url ??= profile.url;
    input.handle ??= profile.handle;
  }

  // If the social bio links a store, inspect that too.
  let website = await websitePromise;
  let domainInfo = await domainPromise;

  if (!domain && profile?.externalUrl) {
    const externalDomain = domainFromUrl(profile.externalUrl);
    if (externalDomain && !isSocialHost(externalDomain)) {
      domain = externalDomain;
      [website, domainInfo] = await Promise.all([
        collectWebsite(profile.externalUrl).catch(() => undefined),
        collectDomain(externalDomain).catch(() => undefined),
      ]);
    }
  }

  if (website?.fetched) sourcesOk.push("Website");
  else if (domain) sourcesFailed.push("Website");
  if (domainInfo?.fetched) sourcesOk.push("Domain registry & DNS");
  else if (domain) sourcesFailed.push("Domain registry");

  const cover = await tiktokCoverPromise;
  const thumbnail = profile?.avatar || cover;
  const media: MediaSummary | undefined = duplicateProfile(profile ?? undefined)
    ? {
        thumbnail,
        reverseSearch: buildReverseSearchLinks(thumbnail),
        note: thumbnail
          ? "Start with Yandex and Google Lens on this image. If the same video or photo appears on a legitimate creator in another country, treat it as a stolen-content red flag."
          : "No public image could be pulled automatically. Screenshot one of the seller's videos and reverse-search it manually — the playbook explains how.",
      }
    : undefined;

  let reports = [] as Awaited<ReturnType<typeof findReports>>;
  let reportsChecked = false;
  try {
    reports = await findReports(input.handle, domain ?? input.domain);
    reportsChecked = true;
    sourcesOk.push("Community reports");
  } catch {
    sourcesFailed.push("Community reports");
  }

  let deepSummary: ScanResult["deep"];
  const deepSignals = [] as ScanResult["signals"];
  if (input.handle && input.platform === "tiktok" && process.env.DEEP_SCAN !== "off") {
    try {
      const deep = await captureDeepSocial(input.handle, "tiktok", 5);
      if (deep.ok && deep.posts.length > 0) {
        const images = deep.posts.filter((post) => post.thumbnail).slice(0, 4);
        const notes: DeepImageNote[] = await Promise.all(
          images.map(async (post) => {
            const observation = await analyzePostImage(post.thumbnail || "", post.caption).catch(() => null);
            return observation
              ? { postUrl: post.url, ...observation }
              : { postUrl: post.url, redFlags: [], greenFlags: [], error: "Image review unavailable" };
          }),
        );
        const analyzed = analyzeDeep(deep, profile?.followers, notes);
        deepSummary = analyzed.summary;
        deepSignals.push(...analyzed.signals);
        sourcesOk.push("Recent posts, captions & comments");
      } else if (deep.ok) {
        deepSummary = {
          platform: deep.platform,
          postsReviewed: 0,
          commentsReviewed: 0,
          posts: [],
          topComments: [],
          phoneNumbers: deep.phones,
          categories: [],
          priceClaims: [],
          imageNotes: [],
          note: deep.note,
        };
        deepSignals.push({
          id: "deep-unavailable",
          category: "content",
          severity: "low",
          title: "Recent posts and comments could not be read",
          detail:
            "TikTok did not return this profile's own posts to the server. Captions, prices, comments and images were not checked, so confidence stays low. Do not read this as a clean result.",
          source: "auto",
          advice:
            "Open the profile yourself and check the last five posts, prices and comments. Or run the video review tool where a session is available.",
        });
      } else {
        sourcesFailed.push("Recent posts & comments");
      }
    } catch {
      sourcesFailed.push("Recent posts & comments");
    }
  }

  const result = analyze({
    input,
    profile: profile ?? undefined,
    website,
    domain: domainInfo,
    reports,
    reportsChecked,
    startedAt: new Date(started).toISOString(),
    durationMs: Date.now() - started,
    sourcesOk,
    sourcesFailed,
  });

  result.media = media;
  if (deepSummary) {
    result.deep = deepSummary;
    result.signals.push(...deepSignals);
  }
  const deepConfidence = deepSummary
    ? (deepSummary.postsReviewed > 0 ? 6 : 0) + (deepSummary.commentsReviewed >= 3 ? 6 : 0)
    : 0;
  result.score = scoreSignals(result.signals, result.score.confidence + deepConfidence);
  return result;
}
