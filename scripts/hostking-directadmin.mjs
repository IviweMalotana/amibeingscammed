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
  viewport: { width: 1400, height: 1000 },
  storageState: path.join(outDir, "hostking-storage.json"),
});
const page = await context.newPage();

await page.goto("https://my.hostking.host/clientarea.php", { waitUntil: "domcontentloaded", timeout: 45000 });
await page.waitForTimeout(1500);

const sso = await page.evaluate(() => {
  const link = [...document.querySelectorAll("a[href]")].find(
    (node) => /to=directadmin/i.test(node.href) && /sso/i.test(node.href),
  );
  return link ? link.href : null;
});
console.log("sso:", sso ? "found" : "missing");
if (!sso) {
  await browser.close();
  process.exit(1);
}

await page.goto(sso, { waitUntil: "domcontentloaded", timeout: 45000 }).catch(() => null);
await page.waitForTimeout(3500);
console.log("after sso:", page.url(), await page.title());
await context.storageState({ path: path.join(outDir, "hostking-da-storage.json") });

const origin = new URL(page.url()).origin;
const dnsUrl = `${origin}/CMD_DNS_ADMIN?domain=bedifferentpackaging.com`;
await page.goto(dnsUrl, { waitUntil: "domcontentloaded", timeout: 45000 }).catch(() => null);
await page.waitForTimeout(2500);

const title = await page.title();
const body = await page.locator("body").innerText().catch(() => "");
const forms = await page.$$eval("form", (nodes) =>
  nodes.map((node) => ({
    action: node.getAttribute("action"),
    method: node.getAttribute("method"),
    inputs: [...node.querySelectorAll("input,select,textarea")].map((input) => ({
      name: input.getAttribute("name"),
      type: input.getAttribute("type"),
      value: input.getAttribute("value"),
    })),
  })),
);

await page.screenshot({ path: path.join(outDir, "hostking-dns-admin.png"), fullPage: true }).catch(() => null);
await fs.writeFile(path.join(outDir, "hostking-dns-admin.html"), await page.content(), "utf8");
await fs.writeFile(
  path.join(outDir, "hostking-dns-admin.txt"),
  `URL: ${page.url()}\nTITLE: ${title}\n\n${body.slice(0, 12000)}`,
  "utf8",
);

console.log(JSON.stringify({ url: page.url(), title, forms: forms.slice(0, 4), bodyStart: body.slice(0, 3000) }, null, 2));
await browser.close();
