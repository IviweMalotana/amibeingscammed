import { promises as fs } from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const ROOT = path.resolve(import.meta.dirname, "..");
const outDir = path.join(ROOT, "docs", "research");

const RECORDS = [
  { name: "amibeingscammed", type: "CNAME", value: "8kt0isbu.up.railway.app", ttl: "3600" },
  {
    name: "_railway-verify.amibeingscammed",
    type: "TXT",
    value: "railway-verify=33e8e4fa033b49cf821ffedda1281420ef36b61579e13e31d6fda44689dcf50d",
    ttl: "3600",
  },
];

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

async function addRecord(record) {
  const existing = await page
    .locator("tbody tr")
    .filter({ hasText: record.name })
    .filter({ hasText: record.type })
    .count();
  if (existing > 0) {
    console.log(`skip (exists): ${record.type} ${record.name}`);
    return;
  }

  await page.getByRole("button", { name: "Add Record" }).first().click({ timeout: 10000 });
  await page.waitForTimeout(1200);

  await page.locator("#tw-input-0").fill(record.name);
  await page.locator("#tw-number-input-0").fill(record.ttl);

  await page.locator("#tw-listbox-0").click();
  await page.waitForTimeout(500);
  const option = page.getByRole("option", { name: record.type, exact: true });
  if ((await option.count()) > 0) {
    await option.first().click();
  } else {
    await page.getByText(record.type, { exact: true }).last().click();
  }
  await page.waitForTimeout(500);

  await page.locator("#tw-input-1").fill(record.value);
  await page.waitForTimeout(300);

  await page.getByRole("button", { name: "Add", exact: true }).first().click({ timeout: 10000 });
  await page.waitForTimeout(3000);

  const body = await page.locator("body").innerText();
  const error = body
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => /error|invalid|exists|failed|not allowed/i.test(line))
    .slice(0, 5);
  console.log(`added ${record.type} ${record.name}${error.length ? ` :: ${error.join(" | ")}` : ""}`);
}

for (const record of RECORDS) {
  await addRecord(record);
  await page.waitForTimeout(1500);
}

await page.reload({ waitUntil: "networkidle", timeout: 60000 });
await page.waitForTimeout(2500);
const body = await page.locator("body").innerText();
await page.screenshot({ path: path.join(outDir, "hostking-dns-added.png"), fullPage: true }).catch(() => null);
await fs.writeFile(path.join(outDir, "hostking-dns-added.txt"), body.slice(0, 20000), "utf8");

const verify = body
  .split("\n")
  .map((line) => line.trim())
  .filter((line) => /amibeingscammed|8kt0isbu|33e8e4fa/i.test(line));
console.log("verification lines:", JSON.stringify(verify));

await browser.close();
