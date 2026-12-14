import { safeFetch } from "../http";
import type { ProfileSummary } from "../types";

interface TikTokUserInfo {
  user?: {
    uniqueId?: string;
    nickname?: string;
    signature?: string;
    avatarLarger?: string;
    avatarMedium?: string;
    verified?: boolean;
    region?: string;
    createTime?: number | string;
    ttSeller?: boolean;
  };
  stats?: {
    followerCount?: number;
    followingCount?: number;
    heartCount?: number;
    videoCount?: number;
  };
}

interface TikTokOEmbed {
  author_name?: string;
  author_url?: string;
  thumbnail_url?: string;
  title?: string;
}

async function viaPage(handle: string): Promise<ProfileSummary | null> {
  const response = await safeFetch(`https://www.tiktok.com/@${handle}`, {
    timeoutMs: 9500,
    maxBytes: 2_000_000,
  });
  if (!response.ok || !response.html) return null;

  const match = response.html.match(
    /<script[^>]+id="__UNIVERSAL_DATA_FOR_REHYDRATION__"[^>]*>([\s\S]*?)<\/script>/i,
  );
  if (!match) return null;

  try {
    const data = JSON.parse(match[1]) as {
      __DEFAULT_SCOPE__?: Record<string, unknown>;
    };
    const scope = data.__DEFAULT_SCOPE__ ?? {};
    const detail = (scope["webapp.user-detail"] ?? {}) as { userInfo?: TikTokUserInfo };
    const info = detail.userInfo;
    if (!info?.user) return null;

    const created = info.user.createTime ? Number(info.user.createTime) : undefined;
    return {
      platform: "tiktok",
      handle,
      url: `https://www.tiktok.com/@${handle}`,
      displayName: info.user.nickname,
      bio: info.user.signature,
      avatar: info.user.avatarLarger || info.user.avatarMedium,
      followers: info.stats?.followerCount,
      following: info.stats?.followingCount,
      posts: info.stats?.videoCount,
      verified: Boolean(info.user.verified),
      region: info.user.region,
      createdAt: created && Number.isFinite(created) ? new Date(created * 1000).toISOString() : undefined,
      fetched: true,
      note: info.user.ttSeller ? "TikTok Shop seller" : undefined,
    };
  } catch {
    return null;
  }
}

async function viaOEmbed(handle: string): Promise<ProfileSummary | null> {
  const target = `https://www.tiktok.com/@${handle}`;
  const response = await safeFetch(
    `https://www.tiktok.com/oembed?url=${encodeURIComponent(target)}`,
    { timeoutMs: 8000, maxBytes: 120_000, accept: "application/json" },
  );
  if (!response.ok || !response.html) return null;
  try {
    const json = JSON.parse(response.html) as TikTokOEmbed;
    if (!json.author_name) return null;
    return {
      platform: "tiktok",
      handle,
      url: target,
      displayName: json.author_name,
      bio: json.title,
      thumbnail: undefined,
      fetched: true,
      note: "Profile preview via TikTok oEmbed (limited stats)",
    } as ProfileSummary & { thumbnail?: string };
  } catch {
    return null;
  }
}

export async function fetchTikTokProfile(handle: string): Promise<ProfileSummary | null> {
  if (!handle) return null;
  const page = await viaPage(handle).catch(() => null);
  if (page?.fetched) return page;
  const oembed = await viaOEmbed(handle).catch(() => null);
  if (oembed) return oembed;
  return {
    platform: "tiktok",
    handle,
    url: `https://www.tiktok.com/@${handle}`,
    fetched: false,
    note: "TikTok blocked the public request from this server. Use the checklist and reverse-video test below.",
  };
}

/** Fetch the newest public video cover for reverse-image / stolen-content checks. */
export async function fetchTikTokVideoCover(handle: string): Promise<string | undefined> {
  const target = `https://www.tiktok.com/@${handle}`;
  const response = await safeFetch(
    `https://www.tiktok.com/oembed?url=${encodeURIComponent(target)}`,
    { timeoutMs: 7000, maxBytes: 120_000, accept: "application/json" },
  );
  if (!response.ok) return undefined;
  try {
    const json = JSON.parse(response.html) as TikTokOEmbed;
    return json.thumbnail_url;
  } catch {
    return undefined;
  }
}
