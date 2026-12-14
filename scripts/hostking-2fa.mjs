import { promises as fs } from "node:fs";
import path from "node:path";
import { chromium } from "playwright-core";

const ROOT = path.resolve(import.meta.dirname, "..");
const outDir = path.join(ROOT, "docs", "research");
const codeFile = path.join(outDir, "hostking-2fa-code.txt");
const statusFile = path.join(outDir, "hostking-2fa-status.txt");
await fs.mkdir(outDir, { recursive: true });
await fs.rm(codeFile, { force: true });
await fs.writeFile(statusFile, "starting\n", "utf8");

const log = async (message) => {
  await fs.appendFile(statusFile, `${new Date().toISOString()} ${message}\n`, "utf8");
};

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

try {
  await page.goto("https://my.hostking.host/login", { waitUntil: "domcontentloaded", timeout: 45000 });
  await page.waitForTimeout(1200);
  await page.fill('input[name="username"]', process.env.HK_USER);
  await page.fill('input[name="password"]', process.env.HK_PASS);
  for (let attempt = 1; attempt <= 2; attempt += 1) {
    await page.locator("#login").click({ timeout: 10000 }).catch(() => null);
    for (let i = 0; i < 20; i += 1) {
      if (/challenge/.test(page.url())) break;
      await page.waitForTimeout(1500);
    }
    if (/challenge/.test(page.url())) break;
    await log(`attempt ${attempt} stayed on ${page.url()}`);
    if (attempt === 1) {
      await page.goto("https://my.hostking.host/login", { waitUntil: "domcontentloaded", timeout: 45000 });
      await page.waitForTimeout(1200);
      await page.fill('input[name="username"]', process.env.HK_USER);
      await page.fill('input[name="password"]', process.env.HK_PASS);
    }
  }

  if (!/challenge/.test(page.url())) {
    await log(`unexpected url after password: ${page.url()}`);
    await fs.writeFile(path.join(outDir, "hostking-login-failed.html"), await page.content(), "utf8");
  } else {
    const inputs = await page.$$eval("input", (nodes) =>
      nodes.map((node) => ({
        name: node.getAttribute("name"),
        id: node.getAttribute("id"),
        type: node.getAttribute("type"),
        visible: Boolean(node.offsetParent),
      })),
    );
    await log(`challenge inputs: ${JSON.stringify(inputs)}`);
    await fs.writeFile(path.join(outDir, "hostking-challenge.html"), await page.content(), "utf8");
    await log("waiting-for-code");
  }

  const deadline = Date.now() + 9 * 60 * 1000;
  let loggedIn = false;
  while (Date.now() < deadline && !loggedIn) {
    let code = "";
    while (Date.now() < deadline) {
      try {
        const raw = await fs.readFile(codeFile, "utf8");
        code = raw.replace(/\D/g, "").slice(0, 8);
        if (code.length >= 6) break;
      } catch {
        // not yet
      }
      await page.waitForTimeout(2000);
    }

    if (code.length < 6) {
      await log("timeout-no-code");
      await page.screenshot({ path: path.join(outDir, "hostking-2fa-timeout.png"), fullPage: true }).catch(() => null);
      break;
    }

    await log(`code-received length=${code.length}`);
    const otp = page.locator('input[name="otp"]').first();
    if (!(await otp.isVisible().catch(() => false))) {
      await log("no visible otp input");
      break;
    }
    await otp.fill(code);
    await page.locator('button[type="submit"], #login').first().click({ timeout: 10000 });
    await page.waitForTimeout(9000);

    const url = page.url();
    const title = await page.title();
    await log(`after-code url=${url} title=${title}`);

    if (/challenge/.test(url) || /incorrect=1/.test(url)) {
      await log("incorrect-or-expired-code");
      await fs.rm(codeFile, { force: true });
      continue;
    }

    loggedIn = true;
    await context.storageState({ path: path.join(outDir, "hostking-storage.json") });
    await page.screenshot({ path: path.join(outDir, "hostking-after-2fa.png"), fullPage: true }).catch(() => null);
    await fs.writeFile(path.join(outDir, "hostking-after-2fa.html"), await page.content(), "utf8");
    await log("success");
  }
} catch (error) {
  await log(`error: ${String(error).slice(0, 300)}`);
  await page.screenshot({ path: path.join(outDir, "hostking-error.png"), fullPage: true }).catch(() => null);
} finally {
  await page.waitForTimeout(1500);
  await browser.close();
}
