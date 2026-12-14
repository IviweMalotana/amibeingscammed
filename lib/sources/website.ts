import { decodeEntities, metaContent, safeFetch, stripTags } from "../http";
import type { WebsiteSummary } from "../types";

export const PAYMENT_PROVIDERS: Array<[RegExp, string]> = [
  [/payfast/i, "PayFast"],
  [/\byoco\b/i, "Yoco"],
  [/\bozow\b/i, "Ozow"],
  [/peach\s?payments?/i, "Peach Payments"],
  [/\bpaygate\b/i, "PayGate"],
  [/\bpayu\b/i, "PayU"],
  [/\bsnapscan\b/i, "SnapScan"],
  [/\bzapper\b/i, "Zapper"],
  [/\bpaystack\b/i, "Paystack"],
  [/\bflutterwave\b/i, "Flutterwave"],
  [/\bpaypal\b/i, "PayPal"],
  [/\bstripe\b/i, "Stripe"],
  [/shopify\s?payments|shop\s?pay/i, "Shopify Payments"],
  [/\bikhokha\b/i, "iKhokha"],
  [/\bnetcash\b/i, "Netcash"],
  [/payjustnow/i, "PayJustNow"],
  [/\bpayflex\b/i, "Payflex"],
  [/\bmoretyme\b/i, "MoreTyme"],
  [/\blayup\b/i, "LayUp"],
  [/\bstitch\b/i, "Stitch"],
  [/capitec\s?pay/i, "Capitec Pay"],
  [/instant\s?eft/i, "Instant EFT"],
  [/bank\s?transfer|direct\s?deposit|electronic\s?funds\s?transfer|\beft\b/i, "Manual EFT"],
  [/cash\s?send/i, "Cash Send"],
  [/e-?wallet/i, "eWallet"],
  [/money\s?market/i, "Money Market"],
  [/\bmukuru\b/i, "Mukuru"],
  [/bitcoin|usdt|crypto/i, "Crypto"],
];

const NON_CARD_RAILS = new Set([
  "Manual EFT",
  "Cash Send",
  "eWallet",
  "Money Market",
  "Mukuru",
  "Crypto",
]);

const FOREIGN_CURRENCY_PATTERNS: Array<[RegExp, string]> = [
  [/(?:^|\s)\$\s?\d/, "US dollar ($)"],
  [/£\s?\d/, "British pound (£)"],
  [/€\s?\d/, "Euro (€)"],
  [/₦\s?\d/, "Nigerian naira (₦)"],
  [/₹\s?\d/, "Indian rupee (₹)"],
  [/¥\s?\d/, "Yuan/yen (¥)"],
];

const FOREIGN_PHONE_PATTERNS: Array<[RegExp, string]> = [
  [/\+(?!27\b)(1|44|234|86|92|91|971|254|263|260|258)\s?\d/, "Foreign phone number"],
];

const SA_CITIES = [
  "johannesburg",
  "sandton",
  "durban",
  "cape town",
  "pretoria",
  "tshwane",
  "soweto",
  "midrand",
  "centurion",
  "port elizabeth",
  "gqeberha",
  "east london",
  "bloemfontein",
  "polokwane",
  "nelspruit",
  "mbombela",
  "kimberley",
  "rustenburg",
  "pietermaritzburg",
  "vereeniging",
  "benoni",
  "boksburg",
  "randburg",
  "roodepoort",
  "alberton",
  "kempton park",
  "springs",
  "welkom",
];

function collectMatches(text: string, patterns: Array<[RegExp, string]>): string[] {
  const found = new Set<string>();
  for (const [pattern, label] of patterns) {
    const re = new RegExp(pattern.source, pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`);
    if (re.test(text)) found.add(label);
  }
  return [...found];
}

function extractPrices(text: string): number[] {
  const prices: number[] = [];
  const regex = /R\s?(\d{1,3}(?:[ ,]\d{3})*(?:\.\d{2})?)/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(text)) !== null) {
    const value = Number.parseFloat(match[1].replace(/[ ,]/g, ""));
    if (Number.isFinite(value) && value >= 30 && value <= 250_000) prices.push(value);
    if (prices.length >= 40) break;
  }
  return [...new Set(prices)];
}

function extractEmails(html: string): string[] {
  const matches = html.match(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,24}/g) ?? [];
  return [...new Set(
    matches
      .map((email) => email.toLowerCase())
      .filter(
        (email) =>
          !/\.(png|jpe?g|gif|webp|svg|css|js)$/i.test(email) &&
          !email.includes("example.com") &&
          !email.includes("sentry") &&
          !email.startsWith("2x"),
      ),
  )].slice(0, 6);
}

function extractSaPhones(text: string): string[] {
  const matches = text.match(/(?:\+27|0)\s?\d{2}\s?\d{3}\s?\d{4}/g) ?? [];
  return [...new Set(matches.map((value) => value.replace(/\s/g, "")))].slice(0, 6);
}

function extractWhatsApp(html: string): string | undefined {
  const match =
    html.match(/wa\.me\/(\d{8,15})/i) ??
    html.match(/api\.whatsapp\.com\/send\?phone=(\d{8,15})/i) ??
    html.match(/whatsapp\.com\/send\?phone=(\d{8,15})/i);
  return match?.[1];
}

function extractSocials(html: string): string[] {
  const found = new Set<string>();
  const regex = /https?:\/\/(?:www\.)?(instagram\.com|tiktok\.com|facebook\.com)\/[A-Za-z0-9._@-]+/gi;
  let match: RegExpExecArray | null;
  while ((match = regex.exec(html)) !== null) {
    const cleaned = match[0].replace(/["'<>].*$/, "").replace(/\/+$/, "");
    if (!/instagram\.com\/(p|reel|explore|accounts)\b/i.test(cleaned)) found.add(cleaned);
    if (found.size >= 8) break;
  }
  return [...found];
}

function detectPlatform(html: string, headers: Headers | null): string | undefined {
  const generator = metaContent(html, "generator") ?? "";
  const server = headers?.get("server") ?? "";
  if (/shopify/i.test(html) || /shopify/i.test(server)) return "Shopify";
  if (/wix\.com|wixstatic/i.test(html)) return "Wix";
  if (/squarespace/i.test(html)) return "Squarespace";
  if (/woocommerce/i.test(html)) return "WooCommerce";
  if (/wp-content|wordpress/i.test(html)) return "WordPress";
  if (/duuka\./i.test(html)) return "Duuka";
  if (/bigcommerce/i.test(html)) return "BigCommerce";
  if (generator) return generator.slice(0, 40);
  return undefined;
}

export async function collectWebsite(url: string): Promise<WebsiteSummary> {
  const response = await safeFetch(url, { timeoutMs: 10_500, maxBytes: 1_600_000 });
  const finalUrl = response.finalUrl || url;
  const html = response.html;
  const text = stripTags(html);
  const lower = text.toLowerCase();

  const paymentProviders = collectMatches(text, PAYMENT_PROVIDERS);
  const hasPsp = paymentProviders.some((provider) => !NON_CARD_RAILS.has(provider));
  const eftOnly =
    paymentProviders.includes("Manual EFT") &&
    !hasPsp &&
    !paymentProviders.includes("Instant EFT");
  const ewalletOnly =
    (paymentProviders.includes("eWallet") ||
      paymentProviders.includes("Cash Send") ||
      paymentProviders.includes("Money Market")) &&
    !hasPsp;

  const returnsPolicy =
    /returns?\s?(policy|within|accepted)?|exchange\s?policy|7[ -]?day\s?(return|exchange)|refund\s?policy/i.test(
      lower,
    );
  const refundPolicy = /refund|money[ -]?back/i.test(lower);
  const noRefunds = /no\s?refunds?|no\s?returns?|all\s?sales\s?(are\s?)?final|final\s?sale/i.test(
    lower,
  );
  const depositRequested = /deposit|50%\s?(upfront|deposit)|pay\s?half|part\s?payment/i.test(lower);
  const urgencyLanguage =
    /limited\s?stock|last\s?(one|few|piece)|while\s?stocks?\s?last|today\s?only|order\s?now|selling\s?fast/i.test(
      lower,
    );

  const streetMatch = text.match(
    /\b\d{1,4}\s+[A-Za-z0-9'.-]+(?:\s+[A-Za-z0-9'.-]+){0,5}\s+(?:street|st\.?|road|rd\.?|avenue|ave\.?|drive|dr\.?|crescent|lane|close|boulevard|blvd)\b/i,
  );
  const cityMatch = SA_CITIES.find((city) => lower.includes(city));
  const physicalAddress = Boolean(streetMatch) && Boolean(cityMatch);

  const companyReg = text.match(/\b(?:19|20)\d{2}\s?\/\s?\d{6}\s?\/\s?\d{2}\b/)?.[0];
  const vatNumber = text.match(/\bVAT\s*(?:no\.?|number|reg(?:istration)?)?\s*:?\s*(4\d{9})\b/i)?.[1];

  const prices = extractPrices(text);
  const emails = extractEmails(html);
  const phones = extractSaPhones(text);
  const whatsapp = extractWhatsApp(html);
  const socials = extractSocials(html);
  const foreignCurrency = collectMatches(text, FOREIGN_CURRENCY_PATTERNS);
  const foreignPhoneCodes = collectMatches(text, FOREIGN_PHONE_PATTERNS);
  const foreignScript = /[\u4e00-\u9fff\u0400-\u04ff]/.test(text);

  const productSignals =
    html.match(/add\s?to\s?cart|buy\s?now|shop\s?now/gi)?.length ?? prices.length;

  return {
    url,
    finalUrl,
    status: response.status,
    title: metaContent(html, "og:title") ?? html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim(),
    description: metaContent(html, "og:description") ?? metaContent(html, "description"),
    textExcerpt: text.slice(0, 700),
    https: finalUrl.startsWith("https://"),
    server: response.headers?.get("server") ?? undefined,
    generator: metaContent(html, "generator"),
    paymentProviders,
    cardCheckout: hasPsp,
    eftOnly,
    ewalletOnly,
    returnsPolicy,
    refundPolicy,
    physicalAddress,
    companyReg,
    vatNumber,
    emails,
    phones,
    whatsapp,
    socials,
    prices,
    foreignCurrency,
    foreignPhoneCodes,
    foreignScript,
    urgencyLanguage,
    noRefunds,
    depositRequested,
    productCount: productSignals,
    platform: detectPlatform(html, response.headers),
    fetched: response.ok && html.length > 0,
    note: response.error
      ? `Could not open the site: ${response.error}`
      : !response.ok
        ? `The site returned HTTP ${response.status}.`
        : undefined,
  };
}
