import { metaContent, safeFetch } from "../http";
import type { ProfileSummary } from "../types";

export async function fetchFacebookProfile(handle: string): Promise<ProfileSummary | null> {
  if (!handle) return null;
  const response = await safeFetch(`https://www.facebook.com/${handle}/`, {
    timeoutMs: 9000,
    maxBytes: 1_000_000,
  });

  if (!response.ok || !response.html) {
    return {
      platform: "facebook",
      handle,
      url: `https://www.facebook.com/${handle}/`,
      fetched: false,
      note: "Facebook blocked the public request. Facebook limits profile data for logged-out visitors.",
    };
  }

  const title = metaContent(response.html, "og:title") ?? "";
  const description = metaContent(response.html, "og:description") ?? "";
  const avatar = metaContent(response.html, "og:image");
  const isLoginWall = /log in|login|sign up/i.test(title) && !description;

  return {
    platform: "facebook",
    handle,
    url: `https://www.facebook.com/${handle}/`,
    displayName: title || undefined,
    bio: description || undefined,
    avatar,
    fetched: Boolean(title) && !isLoginWall,
    note: isLoginWall
      ? "Facebook requires login for most page data. Use the checklist below."
      : "Facebook public page preview",
  };
}
