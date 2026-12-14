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
await page.waitForTimeout(3000);

await page.getByRole("button", { name: "Add Record" }).first().click({ timeout: 10000 });
await page.waitForTimeout(2500);

const dialogText = await page.locator("body").innerText();
const inputs = await page.$$eval("input,select,textarea,button", (nodes) =>
  nodes
    .map((node) => ({
      tag: node.tagName,
      type: node.getAttribute("type"),
      name: node.getAttribute("name"),
      id: node.getAttribute("id"),
      placeholder: node.getAttribute("placeholder"),
      value: node.getAttribute("value"),
      text: (node.textContent || "").trim().replace(/\s+/g, " ").slice(0, 60),
      visible: Boolean(node.offsetParent),
    }))
    .filter((item) => item.visible)
    .slice(-40),
);

await page.screenshot({ path: path.join(outDir, "hostking-add-record.png"), fullPage: true }).catch(() => null);
await fs.writeFile(path.join(outDir, "hostking-add-record.html"), await page.content(), "utf8");
await fs.writeFile(path.join(outDir, "hostking-add-record.txt"), dialogText.slice(-5000), "utf8");

console.log(JSON.stringify({ inputs }, null, 2));
await browser.close();
