import { promises as fs } from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const ROOT = path.resolve(import.meta.dirname, "..");
const outDir = path.join(ROOT, "docs", "research");
const target = "8kt0isbu.up.railway.app.";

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
await row.getByRole("button", { name: "Edit" }).click({ timeout: 10000 });
await page.waitForTimeout(1500);

const valueField = page.locator('[id^="reka-popover-trigger"]').first();
await valueField.click();
await page.waitForTimeout(400);
await valueField.press(process.platform === "darwin" ? "Meta+A" : "Control+A");
await valueField.type(target, { delay: 25 });
await page.waitForTimeout(800);
await valueField.press("Enter");
await page.waitForTimeout(800);

const current = await valueField.inputValue().catch(() => "");
console.log("value after typing:", current);

await page.getByRole("button", { name: /^save$/i }).last().click({ timeout: 10000 });
await page.waitForTimeout(4000);

await page.reload({ waitUntil: "networkidle", timeout: 60000 });
await page.waitForTimeout(2500);
const body = await page.locator("body").innerText();
const lines = body.split("\n").map((line) => line.trim());
const index = lines.indexOf("amibeingscammed");
console.log("row:", JSON.stringify(lines.slice(index, index + 8)));
await page.screenshot({ path: path.join(outDir, "hostking-cname-fixed.png"), fullPage: true }).catch(() => null);
await fs.writeFile(path.join(outDir, "hostking-cname-fixed.txt"), body.slice(0, 22000), "utf8");
await browser.close();
