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
    return true;
  }

  await page.getByRole("button", { name: "Add Record" }).first().click({ timeout: 10000 });
  await page.waitForTimeout(1200);

  // Type first: the dialog re-renders when the type changes.
  await page.locator('[id^="tw-listbox-"]').first().click();
  await page.waitForTimeout(600);
  await page.getByRole("option", { name: record.type, exact: true }).first().click();
  await page.waitForTimeout(1200);

  const textInputs = page.locator('input[type="text"]:visible');
  const count = await textInputs.count();
  // Inside the dialog the name input is the first tw-input that is not the
  // sidebar search. Use the id prefix to be explicit.
  const nameInput = page.locator('input[id^="tw-input-"]:visible').first();
  await nameInput.fill(record.name);
  const ttlInput = page.locator('input[id^="tw-number-input-"]:visible').first();
  await ttlInput.fill(record.ttl);

  // CNAME/TXT value can be a plain input or a popover combobox.
  const valuePlain = page.locator('input[id^="tw-input-"]:visible').nth(1);
  if ((await valuePlain.count()) > 0) {
    await valuePlain.fill(record.value);
  } else {
    const trigger = page.locator('[id^="reka-popover-trigger-"]:visible').first();
    await trigger.click();
    await page.waitForTimeout(400);
    await page.keyboard.type(record.value, { delay: 10 });
    await page.waitForTimeout(600);
    await page.keyboard.press("Enter");
    await page.waitForTimeout(600);
  }

  await page.waitForTimeout(400);
  const addButton = page.getByRole("button", { name: /^add$/i }).last();
  await addButton.click({ timeout: 10000 });
  await page.waitForTimeout(3000);

  const body = await page.locator("body").innerText();
  const error = body
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => /error|invalid|already exists|failed|not allowed|required/i.test(line))
    .slice(-6);
  const added = (await page.locator("tbody tr").filter({ hasText: record.name }).count()) > 0;
  console.log(
    `add ${record.type} ${record.name}: visible=${added}${error.length ? ` :: ${error.join(" | ")}` : ""}`,
  );
  if (!added) {
    await page.screenshot({ path: path.join(outDir, `hostking-add-fail-${record.type}.png`), fullPage: true }).catch(() => null);
  }
  return added;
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
