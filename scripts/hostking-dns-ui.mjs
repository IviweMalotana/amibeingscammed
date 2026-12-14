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
  viewport: { width: 1400, height: 1100 },
  storageState: path.join(outDir, "hostking-da-storage.json"),
});
const page = await context.newPage();

await page.goto("https://wolverine.hkdns.host:2222/evo/user/dns-records", {
  waitUntil: "networkidle",
  timeout: 60000,
}).catch(() => null);
await page.waitForTimeout(6000);

const title = await page.title();
const body = await page.locator("body").innerText().catch(() => "");
const controls = await page.$$eval("a,button,input,select", (nodes) =>
  nodes
    .map((node) => ({
      tag: node.tagName,
      text: (node.textContent || "").trim().replace(/\s+/g, " ").slice(0, 80),
      name: node.getAttribute("name"),
      type: node.getAttribute("type"),
      value: node.getAttribute("value"),
      href: node.getAttribute("href"),
    }))
    .filter((item) => item.text || item.name || item.value || item.href)
    .slice(0, 200),
);

await page.screenshot({ path: path.join(outDir, "hostking-dns-ui.png"), fullPage: true }).catch(() => null);
await fs.writeFile(path.join(outDir, "hostking-dns-ui.html"), await page.content(), "utf8");
await fs.writeFile(
  path.join(outDir, "hostking-dns-ui.txt"),
  `URL: ${page.url()}\nTITLE: ${title}\n\n${body.slice(0, 16000)}`,
  "utf8",
);

console.log(JSON.stringify({ url: page.url(), title, bodyStart: body.slice(0, 4000), controls: controls.slice(0, 80) }, null, 2));
await browser.close();
