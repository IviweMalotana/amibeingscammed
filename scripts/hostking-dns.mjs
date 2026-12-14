import { promises as fs } from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const ROOT = path.resolve(import.meta.dirname, "..");
const outDir = path.join(ROOT, "docs", "research");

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

await page.goto("https://my.hostking.host/clientarea.php?action=domains", {
  waitUntil: "domcontentloaded",
  timeout: 45000,
});
await page.waitForTimeout(2000);

const manageHref = await page.evaluate(() => {
  const rows = [...document.querySelectorAll("tr")];
  for (const row of rows) {
    const text = (row.textContent || "").replace(/\s+/g, " ");
    if (!text.includes("bedifferentpackaging.com")) continue;
    if (!/Active/i.test(text)) continue;
    const link = row.querySelector('a[href*="domaindetails"], a[href*="action=domain"]');
    if (link) return link.href;
  }
  return null;
});

console.log("manageHref:", manageHref);
if (!manageHref) {
  console.log((await page.locator("body").innerText()).slice(0, 2000));
  await browser.close();
  process.exit(0);
}

await page.goto(manageHref, { waitUntil: "domcontentloaded", timeout: 45000 });
await page.waitForTimeout(2500);

const title = await page.title();
const body = await page.locator("body").innerText().catch(() => "");
const links = await page.$$eval("a[href]", (nodes) =>
  nodes
    .map((node) => ({ text: (node.textContent || "").trim().replace(/\s+/g, " ").slice(0, 80), href: node.href }))
    .filter((link) => /dns|zone|record|nameserver|manage/i.test(`${link.text} ${link.href}`))
    .slice(0, 100),
);
const html = await page.content();

await fs.writeFile(path.join(outDir, "hostking-domain-detail.html"), html, "utf8");
await fs.writeFile(path.join(outDir, "hostking-domain-detail.txt"), `URL: ${page.url()}\nTITLE: ${title}\n\n${body.slice(0, 9000)}`, "utf8");
await page.screenshot({ path: path.join(outDir, "hostking-domain-detail.png"), fullPage: true }).catch(() => null);

console.log(JSON.stringify({ url: page.url(), title, links, bodyStart: body.slice(0, 1800) }, null, 2));
await browser.close();
