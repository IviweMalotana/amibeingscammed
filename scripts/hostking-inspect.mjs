import { promises as fs } from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const ROOT = path.resolve(import.meta.dirname, "..");
const outDir = path.join(ROOT, "docs", "research");
const url = process.argv[2] || "https://my.hostking.host/clientarea.php?action=domains";
const tag = process.argv[3] || "domains";

const browser = await chromium.launch({
  headless: true,
  executablePath:
    process.env.PLAYWRIGHT_EXECUTABLE_PATH || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  args: ["--no-sandbox"],
});
const context = await browser.newContext({
  viewport: { width: 1360, height: 1000 },
  storageState: path.join(outDir, "hostking-storage.json"),
});
const page = await context.newPage();
await page.goto(url, { waitUntil: "domcontentloaded", timeout: 45000 });
await page.waitForTimeout(2500);

const title = await page.title();
const body = await page.locator("body").innerText().catch(() => "");
const links = await page.$$eval("a[href]", (nodes) =>
  nodes
    .map((node) => ({ text: (node.textContent || "").trim().replace(/\s+/g, " ").slice(0, 80), href: node.href }))
    .filter((link) => /domain|dns|zone|hostking/i.test(`${link.text} ${link.href}`))
    .slice(0, 80),
);

await page.screenshot({ path: path.join(outDir, `hostking-${tag}.png`), fullPage: true }).catch(() => null);
await fs.writeFile(path.join(outDir, `hostking-${tag}.txt`), `URL: ${page.url()}\nTITLE: ${title}\n\n${body.slice(0, 8000)}`, "utf8");
console.log(JSON.stringify({ url: page.url(), title, links, bodyStart: body.slice(0, 1200) }, null, 2));
await browser.close();
