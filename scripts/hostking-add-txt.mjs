import { promises as fs } from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const ROOT = path.resolve(import.meta.dirname, "..");
const outDir = path.join(ROOT, "docs", "research");
const record = {
  name: "_railway-verify.amibeingscammed",
  type: "TXT",
  value: "railway-verify=33e8e4fa033b49cf821ffedda1281420ef36b61579e13e31d6fda44689dcf50d",
  ttl: "3600",
};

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

const existing = await page
  .locator("tbody tr")
  .filter({ hasText: record.name })
  .filter({ hasText: record.type })
  .count();
console.log("existing:", existing);

if (existing === 0) {
  await page.getByRole("button", { name: "Add Record" }).first().click({ timeout: 10000 });
  await page.waitForTimeout(1000);
  await page.locator('[id^="tw-listbox-"]').first().click();
  await page.waitForTimeout(500);
  await page.getByRole("option", { name: record.type, exact: true }).first().click();
  await page.waitForTimeout(1200);

  await page.locator('input[id^="tw-input-"]:visible').first().fill(record.name);
  await page.locator('input[id^="tw-number-input-"]:visible').first().fill(record.ttl);
  await page.locator("textarea:visible").first().fill(record.value);
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: /^add$/i }).last().click({ timeout: 10000 });
  await page.waitForTimeout(4000);
}

await page.reload({ waitUntil: "networkidle", timeout: 60000 });
await page.waitForTimeout(2500);
const body = await page.locator("body").innerText();
const verify = body
  .split("\n")
  .map((line) => line.trim())
  .filter((line) => /amibeingscammed|8kt0isbu|33e8e4fa/i.test(line));
await page.screenshot({ path: path.join(outDir, "hostking-dns-added.png"), fullPage: true }).catch(() => null);
await fs.writeFile(path.join(outDir, "hostking-dns-added.txt"), body.slice(0, 22000), "utf8");
console.log("verification lines:", JSON.stringify(verify));
await browser.close();
