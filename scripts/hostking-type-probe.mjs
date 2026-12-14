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
});
await page.waitForTimeout(2500);
await page.getByRole("button", { name: "Add Record" }).first().click({ timeout: 10000 });
await page.waitForTimeout(1000);
await page.locator("#tw-listbox-0").click();
await page.waitForTimeout(800);
const option = page.getByRole("option", { name: "CNAME", exact: true }).first();
await option.click();
await page.waitForTimeout(1000);

const inputs = await page.$$eval("input", (nodes) =>
  nodes
    .map((node) => ({
      id: node.getAttribute("id"),
      type: node.getAttribute("type"),
      value: node.getAttribute("value"),
      visible: Boolean(node.offsetParent),
    }))
    .filter((item) => item.visible),
);
const body = await page.locator("body").innerText();
const dialogVisible = await page.locator("#tw-input-1").isVisible().catch(() => false);
await page.screenshot({ path: path.join(outDir, "hostking-type-options.png"), fullPage: true }).catch(() => null);
await fs.writeFile(path.join(outDir, "hostking-type-options.txt"), body.slice(-3000), "utf8");
console.log(JSON.stringify({ inputs, dialogVisible }, null, 2));
await browser.close();
