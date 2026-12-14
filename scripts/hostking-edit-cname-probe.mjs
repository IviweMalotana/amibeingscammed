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
await page.goto("https://wolverine.hkdns.host:2222/evo/user/dns-records", { waitUntil: "networkidle", timeout: 60000 });
await page.waitForTimeout(2500);

const row = page
  .locator("tbody tr")
  .filter({ hasText: "amibeingscammed" })
  .filter({ hasText: "CNAME" })
  .first();
console.log("row count:", await row.count());
await row.getByRole("button", { name: "Edit" }).click({ timeout: 10000 });
await page.waitForTimeout(1500);

const fields = await page.$$eval("input,textarea,button", (nodes) =>
  nodes
    .map((node) => ({
      tag: node.tagName,
      id: node.getAttribute("id"),
      type: node.getAttribute("type"),
      value: node.value || node.getAttribute("value"),
      text: (node.textContent || "").trim().slice(0, 30),
      visible: Boolean(node.offsetParent),
    }))
    .filter((item) => item.visible)
    .slice(-14),
);
const body = await page.locator("body").innerText();
await page.screenshot({ path: path.join(outDir, "hostking-edit-cname.png"), fullPage: true }).catch(() => null);
await fs.writeFile(path.join(outDir, "hostking-edit-cname.txt"), body.slice(-2500), "utf8");
console.log(JSON.stringify({ fields }, null, 2));
await browser.close();
