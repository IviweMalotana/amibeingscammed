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
  storageState: path.join(outDir, "hostking-storage.json"),
});
const page = await context.newPage();

await page.goto("https://my.hostking.host/clientarea.php?action=productdetails&id=51825", {
  waitUntil: "domcontentloaded",
  timeout: 45000,
});
await page.waitForTimeout(2500);

const before = context.pages().length;
await page.getByText("DNS Management", { exact: true }).first().click({ timeout: 10000 }).catch(async () => {
  await page.locator('a:has-text("DNS Management")').first().click({ timeout: 10000 });
});
await page.waitForTimeout(6000);

const pages = context.pages();
console.log("pages:", pages.length, "before:", before);
const active = pages[pages.length - 1];
const title = await active.title().catch(() => "");
const body = await active.locator("body").innerText().catch(() => "");
const frames = active.frames().map((frame) => frame.url());
const forms = await active
  .$$eval("form", (nodes) =>
    nodes.map((node) => ({
      action: node.getAttribute("action"),
      method: node.getAttribute("method"),
      inputs: [...node.querySelectorAll("input,select,textarea")].map((input) => ({
        name: input.getAttribute("name"),
        type: input.getAttribute("type"),
        value: input.getAttribute("value"),
      })),
    })),
  )
  .catch(() => []);

await active.screenshot({ path: path.join(outDir, "hostking-dns-tab.png"), fullPage: true }).catch(() => null);
await fs.writeFile(path.join(outDir, "hostking-dns-tab.html"), await active.content().catch(() => ""), "utf8");
await fs.writeFile(
  path.join(outDir, "hostking-dns-tab.txt"),
  `URL: ${active.url()}\nTITLE: ${title}\nFRAMES: ${frames.join(", ")}\n\n${body.slice(0, 14000)}`,
  "utf8",
);

console.log(JSON.stringify({ url: active.url(), title, frames, forms: forms.slice(0, 5), bodyStart: body.slice(0, 3500) }, null, 2));
await browser.close();
