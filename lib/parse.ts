import type { NormalizedInput, Platform } from "./types";

const SOCIAL_HOSTS = [
  "instagram.com",
  "tiktok.com",
  "facebook.com",
  "fb.com",
  "fb.watch",
  "linktr.ee",
  "beacons.ai",
  "wa.me",
  "whatsapp.com",
];

export function stripHandle(value: string): string {
  let working = value.trim();
  if (/^https?:\/\//i.test(working)) {
    try {
      working = new URL(working).pathname;
    } catch {
      // Fall through to the plain-string rules.
    }
  }
  return working
    .replace(/[?#].*$/, "")
    .replace(/^\/+/, "")
    .split("/")[0]
    .replace(/^@/, "")
    .replace(/[^a-zA-Z0-9._-]/g, "")
    .toLowerCase();
}

function parseUrl(raw: string): URL | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    if (/^https?:\/\//i.test(trimmed)) return new URL(trimmed);
    if (/^[\w-]+(\.[\w-]+)+(\/|$)/.test(trimmed)) return new URL(`https://${trimmed}`);
  } catch {
    return null;
  }
  return null;
}

export function classifyPlatform(raw: string): Platform {
  const value = raw.toLowerCase();
  if (value.includes("instagram.com")) return "instagram";
  // A bare @handle is not enough to pick a platform. Let the scanner probe
  // Instagram and TikTok and keep whichever public profile answers.
  if (value.startsWith("@")) return "unknown";
  if (value.includes("tiktok.com")) return "tiktok";
  if (value.includes("facebook.com") || value.includes("fb.watch") || value.includes("fb.com"))
    return "facebook";
  if (/^[\w-]+(\.[\w-]+)+/.test(value)) return "website";
  return "unknown";
}

export function normalizeInput(
  rawInput: string,
  siteHint?: string,
  phoneHint?: string,
): NormalizedInput {
  const raw = rawInput.trim();
  const platform = classifyPlatform(raw);
  const input: NormalizedInput = {
    raw,
    platform,
    phone: phoneHint?.trim() || undefined,
    siteHint: siteHint?.trim() || undefined,
  };

  const url = parseUrl(raw);

  if (url) {
    const host = url.hostname.replace(/^www\./, "").toLowerCase();
    input.url = url.toString();
    input.domain = host;
    if (host === "instagram.com") {
      input.platform = "instagram";
      input.handle = stripHandle(url.pathname);
    } else if (host.endsWith("tiktok.com")) {
      input.platform = "tiktok";
      input.handle = stripHandle(url.pathname);
    } else if (host.endsWith("facebook.com") || host === "fb.watch" || host.endsWith("fb.com")) {
      input.platform = "facebook";
      input.handle = stripHandle(url.pathname);
    } else {
      input.platform = "website";
    }
  } else if (raw.startsWith("@") || /^[a-zA-Z0-9._]{2,40}$/.test(raw)) {
    input.platform = platform;
    input.handle = stripHandle(raw);
  }

  // A site hint can be the primary domain when the main input is a handle.
  if (siteHint) {
    const siteUrl = parseUrl(siteHint);
    if (siteUrl) {
      input.domain = siteUrl.hostname.replace(/^www\./, "").toLowerCase();
      input.url = input.url ?? siteUrl.toString();
    }
  }

  return input;
}

export function isSocialHost(domain?: string): boolean {
  if (!domain) return false;
  return SOCIAL_HOSTS.some((host) => domain === host || domain.endsWith(`.${host}`));
}

export function formatCount(value?: number): string {
  if (value === undefined || value === null || Number.isNaN(value)) return "—";
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return String(value);
}

export function parseCompactNumber(text: string): number | undefined {
  const match = text.replace(/,/g, "").match(/([\d.]+)\s*([KMB])?/i);
  if (!match) return undefined;
  const base = Number.parseFloat(match[1]);
  if (Number.isNaN(base)) return undefined;
  const suffix = (match[2] || "").toUpperCase();
  const multiplier = suffix === "K" ? 1_000 : suffix === "M" ? 1_000_000 : suffix === "B" ? 1_000_000_000 : 1;
  return Math.round(base * multiplier);
}

export function normalizePhone(value: string): string | undefined {
  const cleaned = value.replace(/[^\d+]/g, "");
  if (!cleaned) return undefined;
  if (cleaned.startsWith("+27")) return `0${cleaned.slice(3)}`;
  if (cleaned.startsWith("27") && cleaned.length === 11) return `0${cleaned.slice(2)}`;
  if (cleaned.startsWith("0") && cleaned.length === 10) return cleaned;
  return cleaned;
}

export function domainFromUrl(value?: string): string | undefined {
  if (!value) return undefined;
  try {
    const url = new URL(value.startsWith("http") ? value : `https://${value}`);
    return url.hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return undefined;
  }
}
