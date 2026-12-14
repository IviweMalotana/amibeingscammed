/**
 * Research scraper for anti-scam creators.
 *
 * Usage:
 *   node scripts/scrape-tiktok-research.mjs unathigobe8 12
 *
 * Runs headless Chrome through the Oxylabs residential proxy configured in
 * .env.local, captures the creator's public videos, captions and visible
 * comments, and writes docs/research/<handle>.json.
 *
 * Public pages only. No login, no private API, no credential use.
 */
import { promises as fs } from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const ROOT = path.resolve(import.meta.dirname, "..");

async function loadEnv() {
  const env = {};
  for (const file of [".env.local", ".env"]) {
    try {
      const raw = await fs.readFile(path.join(ROOT, file), "utf8");
      for (const line of raw.split(/\r?\n/)) {
        if (!line || line.trim().startsWith("#")) continue;
        const i = line.indexOf("=");
        if (i < 0) continue;
        env[line.slice(0, i).trim()] = line.slice(i + 1).trim();
      }
    } catch {
      // ignore
    }
  }
  return { ...env, ...process.env };
}

function findItems(root) {
  const found = [];
  const seen = new Set();
  const walk = (value, depth) => {
    if (!value || depth > 18 || seen.has(value)) return;
    if (typeof value === "object") {
      seen.add(value);
      const r = value;
      if (typeof r.id === "string" && /^\d{15,}$/.test(r.id) && typeof r.desc === "string") {
        const author = r.author && typeof r.author === "object" ? r.author : {};
        const stats = r.stats && typeof r.stats === "object" ? r.stats : {};
        const video = r.video && typeof r.video === "object" ? r.video : {};
        found.push({
          id: r.id,
          desc: r.desc,
          createdAt: r.createTime ? new Date(Number(r.createTime) * 1000).toISOString() : undefined,
          author: author.uniqueId,
          stats: {
            plays: Number(stats.playCount || 0),
            likes: Number(stats.diggCount || 0),
            comments: Number(stats.commentCount || 0),
            shares: Number(stats.shareCount || 0),
          },
          cover: video.cover || video.originCover || video.dynamicCover,
        });
      }
      for (const child of Object.values(r)) walk(child, depth + 1);
    }
  };
  walk(root, 0);
  return found;
}

function findComments(root) {
  const found = [];
  const seen = new Set();
  const walk = (value, depth) => {
    if (!value || depth > 20 || seen.has(value)) return;
    if (typeof value === "object") {
      seen.add(value);
      const r = value;
      if (
        typeof r.text === "string" &&
        r.text.length > 1 &&
        (typeof r.cid === "string" || typeof r.comment_id === "string") &&
        (r.user || r.author)
      ) {
        const user = r.user || r.author || {};
        found.push({
          text: r.text.slice(0, 600),
          likes: Number(r.digg_count || r.like_count || 0),
          replies: Number(r.reply_comment_total || 0),
          user: user.unique_id || user.uniqueId || user.nickname,
          createdAt: r.create_time ? new Date(Number(r.create_time) * 1000).toISOString() : undefined,
        });
      }
      for (const child of Object.values(r)) walk(child, depth + 1);
    }
  };
  walk(root, 0);
  return found;
}

const handle = (process.argv[2] || "").replace(/^@/, "").trim();
const maxVideos = Math.min(Number(process.argv[3] || 10), 24);
if (!handle) {
  console.error("Pass a TikTok handle, e.g. node scripts/scrape-tiktok-research.mjs unathigobe8 12");
  process.exit(1);
}

const env = await loadEnv();
const proxy =
  env.OXYLABS_PROXY_URL && env.OXYLABS_PROXY_USERNAME
    ? {
        server: env.OXYLABS_PROXY_URL,
        username: env.OXYLABS_PROXY_USERNAME,
        password: env.OXYLABS_PROXY_PASSWORD,
      }
    : undefined;

const executablePath =
  env.PLAYWRIGHT_EXECUTABLE_PATH || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe";

const browser = await chromium.launch({
  headless: true,
  executablePath,
  args: ["--no-sandbox", "--disable-blink-features=AutomationControlled"],
});

const context = await browser.newContext({
  userAgent:
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  viewport: { width: 1280, height: 900 },
  locale: "en-ZA",
  timezoneId: "Africa/Johannesburg",
  proxy,
});

const page = await context.newPage();
const apiPayloads = [];
page.on("response", async (response) => {
  const url = response.url();
  if (!/item_list|comment\/list|comment_list|aweme\/detail/.test(url)) return;
  try {
    const body = await response.json();
    apiPayloads.push({ url, body });
  } catch {
    // not JSON
  }
});
await page.route("**/*", (route) => {
  const type = route.request().resourceType();
  if (type === "media" || type === "font") return route.abort();
  return route.continue();
});

const profileUrl = `https://www.tiktok.com/@${handle}`;
console.log(`Opening ${profileUrl}`);

let merged = [];
let profileRaw = "";
for (let attempt = 1; attempt <= 3 && merged.length === 0; attempt += 1) {
  await page.goto(profileUrl, { waitUntil: "domcontentloaded", timeout: 30000 });
  await page.waitForTimeout(2500);
  for (let i = 0; i < 5; i += 1) {
    await page.mouse.wheel(0, 1600);
    await page.waitForTimeout(1200);
  }
  // Give the profile's item_list XHR time to land.
  for (let i = 0; i < 10; i += 1) {
    if (apiPayloads.some((payload) => /item_list/.test(payload.url))) break;
    await page.waitForTimeout(500);
  }

  profileRaw = await page.evaluate(() => {
    const node = document.querySelector('script#__UNIVERSAL_DATA_FOR_REHYDRATION__');
    return node?.textContent || "";
  });

  let profileData = {};
  try {
    profileData = JSON.parse(profileRaw);
  } catch {
    // leave empty
  }

  const allItems = findItems(profileData);
  for (const payload of apiPayloads) {
    if (!/item_list/.test(payload.url)) continue;
    allItems.push(...findItems(payload.body));
  }
  const byId = new Map();
  for (const item of allItems) {
    if (item.id && !byId.has(item.id)) byId.set(item.id, item);
  }
  merged = [...byId.values()];
  console.log(`Attempt ${attempt}: parsed ${merged.length} items`);
}

await fs.mkdir(path.join(ROOT, "docs", "research"), { recursive: true });
await fs.writeFile(
  path.join(ROOT, "docs", "research", `_raw-${handle}.json`),
  JSON.stringify({ profileChars: profileRaw.length, apiUrls: apiPayloads.map((p) => p.url) }, null, 1),
  "utf8",
);

const authors = [...new Set(merged.map((v) => v.author).filter(Boolean))];
console.log(`Parsed items: ${merged.length}; authors: ${authors.slice(0, 8).join(", ") || "none"}`);
const videos = merged
  .filter((v) => !v.author || v.author === handle)
  .sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""))
  .slice(0, maxVideos);

console.log(`Found ${videos.length} videos for @${handle}`);

const results = [];
for (const [index, video] of videos.entries()) {
  const url = `https://www.tiktok.com/@${handle}/video/${video.id}`;
  console.log(`[${index + 1}/${videos.length}] ${url}`);
  try {
    const marker = apiPayloads.length;
    await page.goto(url, { waitUntil: "domcontentloaded", timeout: 30000 });
    await page.waitForTimeout(2000);

    // TikTok's public comment endpoint answers inside the page context with the
    // full web parameter set. It is the same data the comment panel renders.
    const commentPayload = await page
      .evaluate(async (videoId) => {
        try {
          const all = [];
          let cursor = 0;
          for (let page = 0; page < 4; page += 1) {
            const res = await fetch(
              `/api/comment/list/?aweme_id=${videoId}&count=50&cursor=${cursor}&aid=1988&app_language=en&region=ZA`,
              { headers: { accept: "application/json" } },
            );
            if (!res.ok) break;
            const body = await res.json();
            if (Array.isArray(body.comments)) all.push(...body.comments);
            cursor = Number(body.cursor || 0);
            if (!body.has_more || !cursor) break;
          }
          return { comments: all };
        } catch {
          return null;
        }
      }, video.id)
      .catch(() => null);

    const raw = await page.evaluate(() => {
      const node = document.querySelector('script#__UNIVERSAL_DATA_FOR_REHYDRATION__');
      return node?.textContent || "";
    });
    let data = {};
    try {
      data = JSON.parse(raw);
    } catch {
      // ignore
    }
    let comments = findComments(data);
    if (commentPayload) comments.push(...findComments(commentPayload));
    for (const payload of apiPayloads.slice(marker)) {
      if (/comment/.test(payload.url)) comments.push(...findComments(payload.body));
    }
    const seenComments = new Set();
    comments = comments
      .filter((comment) => {
        const key = `${comment.user}:${comment.text}`;
        if (seenComments.has(key)) return false;
        seenComments.add(key);
        return true;
      })
      .sort((a, b) => b.likes - a.likes)
      .slice(0, 200);
    if (comments.length === 0) {
      comments = await page.$$eval('[data-e2e="comment-level-1"]', (nodes) =>
        nodes
          .map((node) => {
            const text = node.querySelector('[data-e2e="comment-level-1"] p, p')?.textContent || "";
            const user = node.querySelector("a")?.textContent || "";
            return { text: text.trim(), user: user.replace(/^@/, ""), likes: 0, replies: 0 };
          })
          .filter((c) => c.text.length > 1)
          .slice(0, 40),
      );
    }
    results.push({ ...video, url, comments });
  } catch (error) {
    results.push({ ...video, url, comments: [], error: String(error).slice(0, 200) });
  }
}

await browser.close();

const outDir = path.join(ROOT, "docs", "research");
await fs.mkdir(outDir, { recursive: true });
const outFile = path.join(outDir, `${handle}.json`);
await fs.writeFile(
  outFile,
  JSON.stringify(
    {
      handle,
      profileUrl,
      scrapedAt: new Date().toISOString(),
      followerHint: "see TikTok profile",
      videos: results,
    },
    null,
    2,
  ),
  "utf8",
);

console.log(`Wrote ${outFile}`);
console.log(`Videos: ${results.length} · comments captured: ${results.reduce((n, v) => n + v.comments.length, 0)}`);
