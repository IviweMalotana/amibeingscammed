import { promises as fs } from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const ROOT = path.resolve(import.meta.dirname, "..");
const outDir = path.join(ROOT, "docs", "research");
const base = "https://wolverine.hkdns.host:2222";
const domain = "bedifferentpackaging.com";

const browser = await chromium.launch({
  headless: true,
  executablePath:
    process.env.PLAYWRIGHT_EXECUTABLE_PATH || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  args: ["--no-sandbox"],
});
const context = await browser.newContext({
  viewport: { width: 1400, height: 1000 },
  storageState: path.join(outDir, "hostking-da-storage.json"),
});
const page = await context.newPage();

const targets = [
  `/CMD_API_DNS_ADMIN?domain=${domain}`,
  `/CMD_DNS_ADMIN?domain=${domain}`,
  `/CMD_DNS_MANAGEMENT?domain=${domain}`,
  `/CMD_API_SHOW_DOMAINS`,
];

for (const target of targets) {
  await page.goto(base + target, { waitUntil: "domcontentloaded", timeout: 45000 }).catch(() => null);
  await page.waitForTimeout(2000);
  const body = await page.locator("body").innerText().catch(() => "");
  console.log(`\n=== ${target}\nurl: ${page.url()}\ntitle: ${await page.title()}\n${body.slice(0, 1200)}`);
}

await fs.writeFile(
  path.join(outDir, "hostking-da-probe.txt"),
  "see console output",
  "utf8",
);
await browser.close();
