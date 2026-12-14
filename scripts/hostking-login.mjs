import { promises as fs } from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const ROOT = path.resolve(import.meta.dirname, "..");
const outDir = path.join(ROOT, "docs", "research");
await fs.mkdir(outDir, { recursive: true });

const browser = await chromium.launch({
  headless: false,
  executablePath:
    process.env.PLAYWRIGHT_EXECUTABLE_PATH || "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
  args: ["--no-sandbox", "--disable-blink-features=AutomationControlled"],
});

const context = await browser.newContext({
  viewport: { width: 1280, height: 900 },
  locale: "en-ZA",
  timezoneId: "Africa/Johannesburg",
});
const page = await context.newPage();

await page.goto("https://my.hostking.host/login", { waitUntil: "domcontentloaded", timeout: 45000 });
await page.waitForTimeout(1500);

await page.fill('input[name="username"]', process.env.HK_USER);
await page.fill('input[name="password"]', process.env.HK_PASS);

// The login button is an invisible-reCAPTCHA submit. Clicking it in a real
// browser lets Google's script attach the token.
await page.locator("#login").click({ timeout: 10000 }).catch(async () => {
  await page.locator('button[type="submit"]').first().click({ timeout: 10000 });
});

await page.waitForTimeout(12000);

const url = page.url();
const title = await page.title();
const body = await page.locator("body").innerText().catch(() => "");
const errorText = body
  .split("\n")
  .map((line) => line.trim())
  .filter((line) =>
    /incorrect|captcha|error|invalid|verification|two-factor|authenticator|code/i.test(line),
  )
  .slice(0, 12);

await page.screenshot({ path: path.join(outDir, "hostking-login.png"), fullPage: true }).catch(() => null);
await fs.writeFile(path.join(outDir, "hostking-login.txt"), `URL: ${url}\nTITLE: ${title}\n\n${body.slice(0, 6000)}`, "utf8");
await context.storageState({ path: path.join(outDir, "hostking-storage.json") });

console.log(JSON.stringify({ url, title, errorText, bodyStart: body.slice(0, 500) }, null, 2));

await browser.close();
