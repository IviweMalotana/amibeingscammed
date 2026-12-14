import type { NormalizedInput, MediaSummary, ReverseSearchLink } from "../types";
import { fetchTikTokVideoCover } from "./tiktok";

function encoded(value: string): string {
  return encodeURIComponent(value);
}

export function buildReverseSearchLinks(imageUrl?: string): ReverseSearchLink[] {
  if (!imageUrl) return [];
  return [
    {
      label: "Google Lens",
      url: `https://lens.google.com/uploadbyurl?url=${encoded(imageUrl)}`,
      hint: "Best for spotting stolen product photos and re-used model images.",
    },
    {
      label: "Yandex Images",
      url: `https://yandex.com/images/search?rpt=imageview&url=${encoded(imageUrl)}`,
      hint: "Strong on faces and video stills — good for catching foreign creators' content.",
    },
    {
      label: "Bing Visual Search",
      url: `https://www.bing.com/images/search?view=detailv2&iss=sbi&q=imgurl:${encoded(imageUrl)}`,
      hint: "Useful second opinion when Lens finds nothing.",
    },
    {
      label: "TinEye",
      url: `https://tineye.com/search?url=${encoded(imageUrl)}`,
      hint: "Finds exact copies, including older uploads of the same image.",
    },
  ];
}

export async function collectMedia(
  input: NormalizedInput,
  profileImage?: string,
  platform?: string,
): Promise<MediaSummary> {
  let thumbnail = profileImage;
  if (platform === "tiktok" && input.handle) {
    const cover = await fetchTikTokVideoCover(input.handle).catch(() => undefined);
    if (cover) thumbnail = cover;
  }

  return {
    thumbnail,
    reverseSearch: buildReverseSearchLinks(thumbnail),
    note: thumbnail
      ? "Start with Yandex and Google Lens on this image. If the same video or photo appears on a legitimate creator in another country, that is a major red flag."
      : "No public image could be pulled automatically. Take a screenshot of the seller's video and reverse-search it manually — the playbook explains how.",
  };
}
