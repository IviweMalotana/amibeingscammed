import type { Browser } from "playwright-core";
import type { DeepCommentSummary, DeepPostSummary } from "../types";

export interface DeepCaptureResult {
  ok: boolean;
  platform: "tiktok" | "instagram";
  handle: string;
  bio?: string;
  posts: DeepPostSummary[];
  comments: DeepCommentSummary[];
  phones: string[];
  note: string;
  tookMs: number;
}

interface RawItem {
  id: string;
  desc: string;
  cover?: string;
  author?: string;
  likes: number;
  comments: number;
  shares: number;
  createdAt?: string;
}

function proxyConfig() {
  const server = process.env.OXYLABS_PROXY_URL;
  if (!server) return undefined;
  const username = process.env.OXYLABS_PROXY_USERNAME;
  const password = process.env.OXYLABS_PROXY_PASSWORD;
  return username && password ? { server, username, password } : { server };
}

function tiktokStorage() {
  const raw = process.env.TIKTOK_SESSION_JSON;
  if (!raw) return undefined;
  try {
    return JSON.parse(raw);
  } catch {
    return undefined;
  }
}

function walkObjects(root: unknown, visit: (record: Record<string, unknown>) => void) {
  const seen = new Set<unknown>();
  const walk = (value: unknown, depth: number) => {
    if (!value || depth > 18 || seen.has(value)) return;
    if (typeof value === "object") {
      seen.add(value);
      const record = value as Record<string, unknown>;
      visit(record);
      for (const child of Object.values(record)) walk(child, depth + 1);
    }
  };
  walk(root, 0);
}

function tiktokCover(video: Record<string, unknown> | undefined): string | undefined {
  if (!video) return undefined;
  for (const key of ["cover", "originCover", "dynamicCover", "animatedCover"]) {
    const value = video[key];
    if (typeof value === "string" && value) return value;
    if (value && typeof value === "object") {
      const record = value as Record<string, unknown>;
      if (Array.isArray(record.url_list)) {
        const first = record.url_list.find((item): item is string => typeof item === "string");
        if (first) return first;
      }
      if (typeof record.url === "string" && record.url) return record.url;
    }
  }
  return undefined;
}

function extractItems(payloads: unknown[], fallbackHandle: string): RawItem[] {
  const found: RawItem[] = [];
  const ids = new Set<string>();
  for (const payload of payloads) {
    walkObjects(payload, (record) => {
      const rawIdValue = record.id ?? record.aweme_id ?? record.awemeId ?? record.itemId;
      const rawId =
        typeof rawIdValue === "string"
          ? rawIdValue
          : typeof rawIdValue === "number"
            ? String(rawIdValue)
            : undefined;
      if (!rawId || !/^\d{18,20}$/.test(rawId) || ids.has(rawId)) return;
      const desc = typeof record.desc === "string" ? record.desc : "";
      if (!desc) return;
      const video =
        record.video && typeof record.video === "object"
          ? (record.video as Record<string, unknown>)
          : undefined;
      const cover = tiktokCover(video) || (typeof record.cover === "string" && record.cover) || undefined;
      if (!cover) return;
      const author =
        record.author && typeof record.author === "object"
          ? (record.author as Record<string, unknown>)
          : undefined;
      const authorId = typeof author?.uniqueId === "string" ? author.uniqueId : fallbackHandle;
      const stats =
        record.stats && typeof record.stats === "object"
          ? (record.stats as Record<string, unknown>)
          : {};
      ids.add(rawId);
      found.push({
        id: rawId,
        desc,
        cover,
        author: authorId,
        likes: Number(stats.diggCount || 0),
        comments: Number(stats.commentCount || 0),
        shares: Number(stats.shareCount || 0),
        createdAt: record.createTime
          ? new Date(Number(record.createTime) * 1000).toISOString()
          : undefined,
      });
    });
  }
  return found;
}

function extractBio(payloads: unknown[], handle: string): string | undefined {
  let bio: string | undefined;
  for (const payload of payloads) {
    walkObjects(payload, (record) => {
      if (bio) return;
      if (record.uniqueId === handle && typeof record.signature === "string") {
        bio = record.signature;
      }
    });
    if (bio) break;
  }
  return bio;
}

function extractPhones(text: string): string[] {
  const matches = text.match(/(?:\+?27|0)[\s-]?[6-8]\d[\s-]?\d{3}[\s-]?\d{4}\b/g) || [];
  const normalized = matches.map((raw) => {
    const digits = raw.replace(/\D/g, "");
    return digits.startsWith("27") ? `0${digits.slice(2)}` : digits;
  });
  return [...new Set(normalized)].filter((value) => value.length === 10);
}

async function collectComments(
  page: import("playwright-core").Page,
  videoId: string,
): Promise<DeepCommentSummary[]> {
  const payload = await page
    .evaluate(async (id) => {
      try {
        const all: unknown[] = [];
        let cursor = 0;
        for (let i = 0; i < 2; i += 1) {
          const res = await fetch(
            `/api/comment/list/?aweme_id=${id}&count=50&cursor=${cursor}&aid=1988&app_language=en&region=ZA`,
            { headers: { accept: "application/json" } },
          );
          if (!res.ok) break;
          const body = (await res.json()) as { comments?: unknown[]; cursor?: number; has_more?: boolean };
          if (Array.isArray(body.comments)) all.push(...body.comments);
          cursor = Number(body.cursor || 0);
          if (!body.has_more || !cursor) break;
        }
        return all;
      } catch {
        return [];
      }
    }, videoId)
    .catch(() => []);

  const comments: DeepCommentSummary[] = [];
  const seen = new Set<string>();
  walkObjects(payload, (record) => {
    const text = typeof record.text === "string" ? record.text.trim() : "";
    const cid = typeof record.cid === "string" ? record.cid : "";
    if (!text || !cid || seen.has(cid)) return;
    seen.add(cid);
    const user =
      record.user && typeof record.user === "object"
        ? (record.user as Record<string, unknown>)
        : undefined;
    const uniqueId = typeof user?.unique_id === "string" ? user.unique_id : undefined;
    if (user && uniqueId && record.digg_count !== undefined) {
      comments.push({
        text: text.slice(0, 400),
        likes: Number(record.digg_count || 0),
        user: uniqueId,
      });
    }
  });
  return comments;
}

/**
 * Deep capture for a TikTok profile: recent posts (caption, cover, stats) and
 * the top comments on each post. Public pages only, residential proxy, no login.
 */
export async function captureDeepSocial(
  handleRaw: string,
  platform: "tiktok" | "instagram",
  maxPosts = 5,
): Promise<DeepCaptureResult> {
  const started = Date.now();
  const handle = handleRaw.replace(/^@/, "").toLowerCase();
  if (platform !== "tiktok") {
    return {
      ok: false,
      platform,
      handle,
      posts: [],
      comments: [],
      phones: [],
      note: "Deep capture is TikTok-first; Instagram deep capture is not enabled yet.",
      tookMs: Date.now() - started,
    };
  }

  let browser: Browser | null = null;
  try {
    const { chromium } = await import("playwright-core");
    browser = await chromium.launch({
      headless: true,
      channel: "chromium",
      executablePath: process.env.PLAYWRIGHT_EXECUTABLE_PATH || undefined,
      args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-blink-features=AutomationControlled"],
    });
    const chromiumVersion = browser.version().split(".")[0];
    const context = await browser.newContext({
      userAgent:
        `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${chromiumVersion}.0.0.0 Safari/537.36`,
      viewport: { width: 1280, height: 900 },
      storageState: tiktokStorage(),
      locale: "en-ZA",
      timezoneId: "Africa/Johannesburg",
      proxy: proxyConfig(),
    });
    const page = await context.newPage();
    const payloads: unknown[] = [];
    page.on("response", async (response) => {
      if (!/item_list/.test(response.url())) return;
      try {
        payloads.push(await response.json());
      } catch {
        // not JSON
      }
    });
    await page.route("**/*", (route) => {
      const type = route.request().resourceType();
      if (type === "media" || type === "font") return route.abort();
      return route.continue();
    });

    const profileUrl = `https://www.tiktok.com/@${encodeURIComponent(handle)}`;
    let items: RawItem[] = [];
    let bio: string | undefined;
    for (let attempt = 1; attempt <= 2 && items.length === 0; attempt += 1) {
      await page.goto(profileUrl, { waitUntil: "domcontentloaded", timeout: 30_000 });
      await page.waitForTimeout(2500);
      for (let i = 0; i < 5; i += 1) {
        await page.mouse.wheel(0, 1600);
        await page.waitForTimeout(1200);
      }
      await page.waitForTimeout(2500);
      items = extractItems(payloads, handle).filter(
        (item) => !item.author || item.author.toLowerCase() === handle.toLowerCase(),
      );
      bio = extractBio(payloads, handle);
    }

    items.sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
    const selected = items.slice(0, maxPosts);

    let diag = {
      ids19: 0,
      withDesc: 0,
      withCover: 0,
      itemList: 0,
      descCover: 0,
      descCoverWithId: 0,
      sample: "",
      extracted: 0,
      firstAuthor: "",
      firstId: "",
    };
    const extractedForDiag = extractItems(payloads, handle);
    diag.extracted = extractedForDiag.length;
    diag.firstAuthor = extractedForDiag[0]?.author || "";
    diag.firstId = extractedForDiag[0]?.id || "";
    for (const payload of payloads) {
      walkObjects(payload, (record) => {
        const rawId =
          typeof record.id === "string"
            ? record.id
            : typeof record.id === "number"
              ? String(record.id)
              : "";
        if (/^\d{18,20}$/.test(rawId)) {
          diag.ids19 += 1;
          if (typeof record.desc === "string" && record.desc) diag.withDesc += 1;
          const video =
            record.video && typeof record.video === "object"
              ? (record.video as Record<string, unknown>)
              : undefined;
          if (video && (video.cover || video.originCover || video.dynamicCover)) diag.withCover += 1;
        }
        if (Array.isArray(record.itemList)) diag.itemList += record.itemList.length;
        const v =
          record.video && typeof record.video === "object"
            ? (record.video as Record<string, unknown>)
            : undefined;
        const hasCover = Boolean(tiktokCover(v));
        const hasDesc = typeof record.desc === "string" && record.desc.length > 0;
        if (hasDesc && hasCover) {
          diag.descCover += 1;
          if (!diag.sample) {
            diag.sample = `keys=${Object.keys(record).slice(0, 14).join("|")} id=${typeof record.id}:${String(record.id ?? "").slice(0, 22)} aweme=${typeof record.aweme_id}:${String(record.aweme_id ?? "").slice(0, 22)}`;
          }
          const anyId = record.id ?? record.aweme_id ?? record.awemeId ?? record.itemId;
          if (anyId !== undefined && anyId !== null) diag.descCoverWithId += 1;
        }
      });
    }

    const posts: DeepPostSummary[] = selected.map((item) => ({
      url: `https://www.tiktok.com/@${handle}/video/${item.id}`,
      caption: item.desc.slice(0, 400),
      thumbnail: item.cover,
      likes: item.likes,
      comments: item.comments,
      shares: item.shares,
      createdAt: item.createdAt,
    }));

    const allComments: DeepCommentSummary[] = [];
    for (const post of posts) {
      await page.goto(post.url, { waitUntil: "domcontentloaded", timeout: 30_000 }).catch(() => null);
      await page.waitForTimeout(1600);
      const comments = await collectComments(page, post.url.split("/video/")[1]?.split(/[?/]/)[0] || "");
      for (const comment of comments) {
        if (comment.user?.toLowerCase() === handle) comment.isAuthor = true;
      }
      allComments.push(...comments.sort((a, b) => b.likes - a.likes).slice(0, 25));
    }

    const phoneSource = [bio || "", ...posts.map((p) => p.caption), ...allComments.filter((c) => c.isAuthor).map((c) => c.text)].join("\n");
    const phones = extractPhones(phoneSource);
    const topComments = allComments.sort((a, b) => b.likes - a.likes).slice(0, 15);

    return {
      ok: true,
      platform,
      handle,
      bio,
      posts,
      comments: topComments,
      phones,
      note:
        posts.length > 0
          ? `Reviewed ${posts.length} recent post${posts.length === 1 ? "" : "s"} and ${topComments.length} comment${topComments.length === 1 ? "" : "s"}.`
          : `No recent posts with captions and thumbnails could be read. The profile may be private, empty, or the platform changed its payload. (diagnostics: responses=${payloads.length}, itemList=${diag.itemList}, ids=${diag.ids19}, desc=${diag.withDesc}, cover=${diag.withCover}, descCover=${diag.descCover}, descCoverWithId=${diag.descCoverWithId}, extracted=${diag.extracted}, firstAuthor=${diag.firstAuthor}, firstId=${diag.firstId}, sample=${diag.sample})`,
      tookMs: Date.now() - started,
    };
  } catch (error) {
    return {
      ok: false,
      platform,
      handle,
      posts: [],
      comments: [],
      phones: [],
      note: `Deep capture failed: ${error instanceof Error ? error.message.slice(0, 180) : "unknown error"}`,
      tookMs: Date.now() - started,
    };
  } finally {
    await browser?.close().catch(() => undefined);
  }
}
