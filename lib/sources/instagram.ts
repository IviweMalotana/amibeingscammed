import { metaContent, safeFetch, stripTags } from "../http";
import { parseCompactNumber } from "../parse";
import type { ProfileSummary } from "../types";

const IG_APP_ID = "936619743392459";

interface IgApiUser {
  full_name?: string;
  biography?: string;
  external_url?: string;
  is_verified?: boolean;
  profile_pic_url_hd?: string;
  profile_pic_url?: string;
  edge_followed_by?: { count?: number };
  edge_follow?: { count?: number };
  edge_owner_to_timeline_media?: { count?: number };
  category_name?: string;
}

async function viaApi(handle: string): Promise<ProfileSummary | null> {
  const endpoint = `https://www.instagram.com/api/v1/users/web_profile_info/?username=${encodeURIComponent(handle)}`;
  const response = await fetch(endpoint, {
    cache: "no-store",
    signal: AbortSignal.timeout(8000),
    headers: {
      "user-agent":
        "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Instagram 300.0.0.0.0",
      "x-ig-app-id": IG_APP_ID,
      accept: "*/*",
      "accept-language": "en-ZA,en;q=0.9",
    },
  }).catch(() => null);

  if (!response?.ok) return null;
  const json = (await response.json().catch(() => null)) as { data?: { user?: IgApiUser } } | null;
  const user = json?.data?.user;
  if (!user) return null;

  return {
    platform: "instagram",
    handle,
    url: `https://www.instagram.com/${handle}/`,
    displayName: user.full_name || undefined,
    bio: user.biography || undefined,
    avatar: user.profile_pic_url_hd || user.profile_pic_url || undefined,
    followers: user.edge_followed_by?.count,
    following: user.edge_follow?.count,
    posts: user.edge_owner_to_timeline_media?.count,
    verified: Boolean(user.is_verified),
    externalUrl: user.external_url || undefined,
    fetched: true,
    note: user.category_name ? `Category: ${user.category_name}` : undefined,
  };
}

async function viaOgTags(handle: string): Promise<ProfileSummary | null> {
  const response = await safeFetch(`https://www.instagram.com/${handle}/`, {
    timeoutMs: 8000,
    maxBytes: 900_000,
  });
  if (!response.ok || !response.html) return null;

  const html = response.html;
  const title = metaContent(html, "og:title") ?? "";
  const description = metaContent(html, "og:description") ?? "";
  const avatar = metaContent(html, "og:image");
  const isLoginWall = /login|sign up/i.test(title) && !description.includes("Followers");

  const followerMatch = description.match(/([\d.,]+[KMB]?)\s+Followers/i);
  const followingMatch = description.match(/([\d.,]+[KMB]?)\s+Following/i);
  const postsMatch = description.match(/([\d.,]+[KMB]?)\s+Posts/i);

  if (!followerMatch && !followingMatch && isLoginWall) return null;

  const displayName = title.replace(/\s*\(@.*$/, "").replace(/\s*•.*$/, "").trim();

  return {
    platform: "instagram",
    handle,
    url: `https://www.instagram.com/${handle}/`,
    displayName: displayName || undefined,
    bio: description ? stripTags(description).slice(0, 400) : undefined,
    avatar,
    followers: followerMatch ? parseCompactNumber(followerMatch[1]) : undefined,
    following: followingMatch ? parseCompactNumber(followingMatch[1]) : undefined,
    posts: postsMatch ? parseCompactNumber(postsMatch[1]) : undefined,
    fetched: Boolean(followerMatch || displayName),
    note: followerMatch
      ? "Public profile preview data"
      : "Instagram limited what could be read without logging in",
  };
}

export async function fetchInstagramProfile(handle: string): Promise<ProfileSummary | null> {
  if (!handle) return null;
  const api = await viaApi(handle).catch(() => null);
  if (api?.fetched) return api;
  const og = await viaOgTags(handle).catch(() => null);
  if (og) return og;
  return {
    platform: "instagram",
    handle,
    url: `https://www.instagram.com/${handle}/`,
    fetched: false,
    note: "Instagram blocked the public profile request. The checklist below still works.",
  };
}
