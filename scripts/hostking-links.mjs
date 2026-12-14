import { promises as fs } from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const ROOT = path.resolve(import.meta.dirname, "..");
const outDir = path.join(ROOT, "docs", "research");
const url = process.argv[2] || "https://my.hostking.host/clientarea.php";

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
await page.waitForTimeout(2000);

const links = await page.$$eval("a[href]", (nodes) =>
  nodes.map((node) => ({
    text: (node.textContent || "").trim().replace(/\s+/g, " ").slice(0, 100),
    href: node.href,
  })),
);
await fs.writeFile(path.join(outDir, "hostking-all-links.json"), JSON.stringify(links, null, 2), "utf8");
console.log(`links: ${links.length}`);
for (const link of links) {
  if (/productdetails|directadmin|CMD_|dns|domain|service|manage|login/i.test(`${link.text} ${link.href}`)) {
    console.log(`${link.text} -> ${link.href}`);
  }
}
await browser.close();
