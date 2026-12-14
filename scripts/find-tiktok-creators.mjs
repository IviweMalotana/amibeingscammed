/**
 * Find anti-scam TikTok creators by search query.
 *
 * Usage:
 *   node scripts/find-tiktok-creators.mjs
 *
 * Runs the same headless Chrome + Oxylabs proxy as the video scraper. Captures
 * TikTok's user-search XHR responses and writes docs/research/creators-found.json.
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

function collectUsers(root) {
  const found = [];
  const seen = new Set();
  const walk = (value, depth) => {
    if (!value || depth > 16 || seen.has(value)) return;
    if (typeof value === "object") {
      seen.add(value);
      const r = value;
      if (typeof r.uniqueId === "string" && r.uniqueId.length > 1) {
        const stats = r.stats && typeof r.stats === "object" ? r.stats : {};
        found.push({
          uniqueId: r.uniqueId,
          nickname: r.nickname,
          signature: typeof r.signature === "string" ? r.signature.slice(0, 220) : undefined,
          verified: Boolean(r.verified),
          followers: Number(stats.followerCount || 0),
          likes: Number(stats.heartCount || stats.heart || 0),
          videos: Number(stats.videoCount || 0),
        });
      }
      for (const child of Object.values(r)) walk(child, depth + 1);
    }
  };
  walk(root, 0);
  return found;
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

const browser = await chromium.launch({
  headless: true,
  executablePath:
    env.PLAYWRIGHT_EXECUTABLE_PATH || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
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
const payloads = [];
page.on("response", async (response) => {
  if (!/user_list|search\/general|search\/user/.test(response.url())) return;
  try {
    payloads.push(await response.json());
  } catch {
    // ignore
  }
});
await page.route("**/*", (route) => {
  const type = route.request().resourceType();
  if (type === "media" || type === "font") return route.abort();
  return route.continue();
});

const queries = [
  "scammer alert south africa",
  "scam hunter south africa",
  "expose scammers sa",
  "fake vendor scam",
  "online shopping scam south africa",
  "scam alert furniture",
  "wig vendor scam",
];

const results = [];
for (const query of queries) {
  console.log(`Searching: ${query}`);
  const before = payloads.length;
  try {
    await page.goto(`https://www.tiktok.com/search?q=${encodeURIComponent(query)}`, {
      waitUntil: "domcontentloaded",
      timeout: 30000,
    });
    await page.waitForTimeout(3000);
    for (let i = 0; i < 3; i += 1) {
      await page.mouse.wheel(0, 1400);
      await page.waitForTimeout(1000);
    }
    const users = [];
    for (const payload of payloads.slice(before)) users.push(...collectUsers(payload));
    results.push({ query, users });
    console.log(`  ${users.length} users`);
  } catch (error) {
    results.push({ query, users: [], error: String(error).slice(0, 160) });
    console.log(`  failed: ${String(error).slice(0, 100)}`);
  }
}

await browser.close();

const merged = new Map();
for (const result of results) {
  for (const user of result.users) {
    if (!merged.has(user.uniqueId)) merged.set(user.uniqueId, { ...user, queries: [result.query] });
    else merged.get(user.uniqueId).queries.push(result.query);
  }
}

const outDir = path.join(ROOT, "docs", "research");
await fs.mkdir(outDir, { recursive: true });
await fs.writeFile(
  path.join(outDir, "creators-found.json"),
  JSON.stringify(
    {
      scrapedAt: new Date().toISOString(),
      queries,
      creators: [...merged.values()].sort((a, b) => b.followers - a.followers),
    },
    null,
    2,
  ),
  "utf8",
);

console.log(`Wrote ${merged.size} unique creators`);
for (const creator of [...merged.values()].sort((a, b) => b.followers - a.followers).slice(0, 25)) {
  console.log(
    `@${creator.uniqueId} · ${creator.followers.toLocaleString()} followers · ${creator.nickname} · ${(creator.signature || "").slice(0, 90)}`,
  );
}
