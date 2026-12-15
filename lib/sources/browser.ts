import { buildReverseSearchLinks } from "./media";
import type { Browser } from "playwright-core";
import type { ReverseSearchLink } from "../types";

export interface VideoItem {
  url: string;
  thumbnail?: string;
  caption?: string;
  reverseSearch: ReverseSearchLink[];
}

export interface BrowserReview {
  ok: boolean;
  platform: "instagram" | "tiktok";
  handle: string;
  videos: VideoItem[];
  loginRequired: boolean;
  usedProxy: boolean;
  tookMs: number;
  note: string;
}

function proxyConfig() {
  const server = process.env.OXYLABS_PROXY_URL;
  if (!server) return undefined;
  const username = process.env.OXYLABS_PROXY_USERNAME;
  const password = process.env.OXYLABS_PROXY_PASSWORD;
  return username && password ? { server, username, password } : { server };
}

function storageState(platform: "instagram" | "tiktok") {
  const raw =
    platform === "instagram" ? process.env.IG_SESSION_JSON : process.env.TIKTOK_SESSION_JSON;
  if (!raw) return undefined;
  try {
    return JSON.parse(raw) as {
      cookies: Array<{
        name: string;
        value: string;
        domain: string;
        path: string;
        expires: number;
        httpOnly: boolean;
        secure: boolean;
        sameSite: "Strict" | "Lax" | "None";
      }>;
      origins: Array<{ origin: string; localStorage: Array<{ name: string; value: string }> }>;
    };
  } catch {
    return undefined;
  }
}

function absolute(value: string | undefined, base: string): string | undefined {
  if (!value) return undefined;
  try {
    return new URL(value, base).toString();
  } catch {
    return undefined;
  }
}

function dedupe<T extends { url: string }>(items: T[]): T[] {
  const seen = new Set<string>();
  return items.filter((item) => {
    if (!item.url || seen.has(item.url)) return false;
    seen.add(item.url);
    return true;
  });
}

function extractTikTokItems(
  payloads: unknown[],
  fallbackHandle: string,
): Array<{ url: string; thumbnail?: string; caption?: string }> {
  const found: Array<{ url: string; thumbnail?: string; caption?: string }> = [];
  const ids = new Set<string>();
  for (const payload of payloads) {
    const seen = new Set<unknown>();
    const walk = (value: unknown, depth: number) => {
      if (!value || depth > 16 || seen.has(value)) return;
      if (typeof value === "object") {
        seen.add(value);
        const record = value as Record<string, unknown>;
        const rawId =
          typeof record.id === "string"
            ? record.id
            : typeof record.id === "number"
              ? String(record.id)
              : undefined;
        const desc = typeof record.desc === "string" ? record.desc : undefined;
        const author =
          record.author && typeof record.author === "object"
            ? (record.author as Record<string, unknown>)
            : undefined;
        const uniqueId =
          typeof author?.uniqueId === "string" ? author.uniqueId : fallbackHandle;
        const video =
          record.video && typeof record.video === "object"
            ? (record.video as Record<string, unknown>)
            : undefined;
        const cover =
          (typeof video?.cover === "string" && video.cover) ||
          (typeof video?.originCover === "string" && video.originCover) ||
          (typeof video?.dynamicCover === "string" && video.dynamicCover) ||
          undefined;
        const caption = desc ? desc.slice(0, 300) : "";
        if (cover && caption.length >= 3 && rawId && /^\d{18,20}$/.test(rawId) && !ids.has(rawId)) {
          ids.add(rawId);
          found.push({
            url: `https://www.tiktok.com/@${uniqueId}/video/${rawId}`,
            thumbnail: cover,
            caption,
          });
        }
        for (const child of Object.values(record)) walk(child, depth + 1);
      }
    };
    walk(payload, 0);
  }
  return found;
}

export async function reviewVideos(
  handle: string,
  platform: "instagram" | "tiktok",
): Promise<BrowserReview> {
  const started = Date.now();
  const proxy = proxyConfig();
  const url =
    platform === "instagram"
      ? `https://www.instagram.com/${encodeURIComponent(handle)}/`
      : `https://www.tiktok.com/@${encodeURIComponent(handle)}`;

  let browser: Browser | null = null;

  try {
    const { chromium } = await import("playwright-core");
    const executablePath = process.env.PLAYWRIGHT_EXECUTABLE_PATH || undefined;
    browser = await chromium.launch({
      headless: true,
      channel: "chromium",
      executablePath,
      args: ["--no-sandbox", "--disable-dev-shm-usage", "--disable-blink-features=AutomationControlled"],
    });

    const chromiumVersion = browser.version().split(".")[0];
    const context = await browser.newContext({
      userAgent:
        `Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${chromiumVersion}.0.0.0 Safari/537.36`,
      viewport: { width: 1280, height: 900 },
      timezoneId: "Africa/Johannesburg",
      proxy,
      storageState: storageState(platform),
    });

    const page = await context.newPage();
    const tiktokPayloads: unknown[] = [];
    if (platform === "tiktok") {
      page.on("response", async (response) => {
        if (!/item_list/.test(response.url())) return;
        try {
          tiktokPayloads.push(await response.json());
        } catch {
          // not JSON
        }
      });
    }
    await page.route("**/*", (route) => {
      const type = route.request().resourceType();
      if (type === "media" || type === "font") return route.abort();
      return route.continue();
    });

    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 22_000 });
    await page.waitForTimeout(2500);
    const scrolls = platform === "tiktok" ? 4 : 2;
    for (let i = 0; i < scrolls; i += 1) {
      await page.mouse.wheel(0, 1400);
      await page.waitForTimeout(1200);
    }
    if (platform === "tiktok") {
      // TikTok loads the profile grid from an item_list XHR, not from the
      // embedded page data. Give that request a moment to land.
      for (let i = 0; i < 8 && tiktokPayloads.length === 0; i += 1) {
        await page.waitForTimeout(500);
      }
    }

    const loginRequired =
      /\/accounts\/login|\/login\//.test(page.url()) ||
      (await page
        .locator('input[name="username"], form[action*="login"]')
        .count()
        .catch(() => 0)) > 0;

    let captured: Array<{ url: string; thumbnail?: string; caption?: string }> = [];

    if (platform === "instagram") {
      captured = await page.$$eval('a[href*="/reel/"], a[href*="/p/"]', (anchors, baseArg) => {
        const base = String(baseArg);
        const toAbsolute = (value: string | null | undefined) => {
          if (!value) return undefined;
          try {
            return new URL(value, base).toString();
          } catch {
            return undefined;
          }
        };
        return anchors
          .map((anchor) => {
            const href = (anchor as HTMLAnchorElement).href;
            const image = anchor.querySelector("img");
            const video = anchor.querySelector("video");
            const caption =
              image?.getAttribute("alt") || video?.getAttribute("aria-label") || undefined;
            const thumb = image?.currentSrc || image?.src || video?.getAttribute("poster");
            return {
              url: href,
              thumbnail: toAbsolute(thumb),
              caption: caption ? caption.slice(0, 300) : undefined,
            };
          })
          .filter((item) => Boolean(item.url))
          .slice(0, 18);
      }, url);
    } else {
      const fromData = await page.evaluate(() => {
        const node = document.querySelector('script#__UNIVERSAL_DATA_FOR_REHYDRATION__');
        if (!node?.textContent) return [] as Array<{ url: string; thumbnail?: string; caption?: string }>;
        let root: unknown;
        try {
          root = JSON.parse(node.textContent);
        } catch {
          return [];
        }
        const found: Array<{ url: string; thumbnail?: string; caption?: string }> = [];
        const seen = new Set<unknown>();
        const walk = (value: unknown, depth: number) => {
          if (!value || depth > 14 || seen.has(value)) return;
          if (typeof value === "object") {
            seen.add(value);
            const record = value as Record<string, unknown>;
            const id = typeof record.id === "string" ? record.id : undefined;
            const author =
              record.author && typeof record.author === "object"
                ? (record.author as Record<string, unknown>)
                : undefined;
            const uniqueId = typeof author?.uniqueId === "string" ? author.uniqueId : undefined;
            if (id && /^\d{15,}$/.test(id) && uniqueId) {
              const video =
                record.video && typeof record.video === "object"
                  ? (record.video as Record<string, unknown>)
                  : undefined;
              const cover =
                (typeof video?.cover === "string" && video.cover) ||
                (typeof video?.originCover === "string" && video.originCover) ||
                (typeof video?.dynamicCover === "string" && video.dynamicCover) ||
                undefined;
              found.push({
                url: `https://www.tiktok.com/@${uniqueId}/video/${id}`,
                thumbnail: cover,
                caption: typeof record.desc === "string" ? record.desc.slice(0, 300) : undefined,
              });
            }
            for (const child of Object.values(record)) walk(child, depth + 1);
          }
        };
        walk(root, 0);
        return found.slice(0, 18);
      });

      captured = fromData.map((item) => ({
        url: item.url,
        thumbnail: item.thumbnail,
        caption: item.caption,
      }));

      if (captured.length === 0) {
        const dom = await page.$$eval('a[href*="/video/"]', (anchors) =>
          anchors.map((anchor) => ({
            url: (anchor as HTMLAnchorElement).href,
            thumbnail:
              (anchor.querySelector("img") as HTMLImageElement | null)?.src ||
              (anchor.querySelector("video") as HTMLVideoElement | null)?.getAttribute("poster") ||
              undefined,
            caption: (anchor.querySelector("img") as HTMLImageElement | null)?.alt || undefined,
          })),
        );
        captured = dom;
      }

      if (tiktokPayloads.length > 0) {
        captured = [...captured, ...extractTikTokItems(tiktokPayloads, handle)];
      }
    }

    const videos: VideoItem[] = dedupe(
      captured
        .map((item) => ({
          ...item,
          url: absolute(item.url, url) || item.url,
          thumbnail: absolute(item.thumbnail, url),
        }))
        .filter((item) =>
          platform === "instagram"
            ? item.url.includes(`instagram.com/${handle}/`)
            : item.url.includes(`tiktok.com/@${handle}/`),
        ),
    ).map((item) => ({ ...item, reverseSearch: buildReverseSearchLinks(item.thumbnail) }));

    const note =
      videos.length === 0
        ? loginRequired
          ? "The platform served a login wall. Add a session cookie (IG_SESSION_JSON or TIKTOK_SESSION_JSON) on the server, then run again."
          : platform === "tiktok"
            ? `TikTok returned no usable video cards${tiktokPayloads.length ? " (the profile response did not include captions and thumbnails)" : " (no item response)"}. Instagram capture is the reliable path today; use the scan and manual reverse search for TikTok.`
            : "No public videos were visible. The account may have no posts, may be private, or the platform changed its markup."
        : `Captured ${videos.length} public video${videos.length === 1 ? "" : "s"}. Open each one and reverse-search its thumbnail. If a thumbnail resolves to a creator in another country, the local account is republishing content.`;

    return {
      ok: true,
      platform,
      handle,
      videos,
      loginRequired,
      usedProxy: Boolean(proxy),
      tookMs: Date.now() - started,
      note,
    };
  } catch (error) {
    return {
      ok: false,
      platform,
      handle,
      videos: [],
      loginRequired: false,
      usedProxy: Boolean(proxy),
      tookMs: Date.now() - started,
      note:
        error instanceof Error
          ? `Browser run failed: ${error.message}. On a serverless host Playwright needs a container; on Railway it runs from the image.`
          : "Browser run failed.",
    };
  } finally {
    await browser?.close().catch(() => undefined);
  }
}
