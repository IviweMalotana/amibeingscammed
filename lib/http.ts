const USER_AGENT =
  "Mozilla/5.0 (compatible; AmIBeingScammedBot/0.1; +https://amibeingscammed.bedifferentpackaging.com/method) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

const BLOCKED_HOSTS = new Set([
  "localhost",
  "metadata.google.internal",
  "metadata",
  "169.254.169.254",
  "instance-data",
]);

/**
 * Refuse local, private and metadata addresses. Public checks must never be
 * usable as an SSRF primitive against the hosting network.
 */
export function isPublicHttpUrl(value: string): boolean {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return false;
  if (url.username || url.password) return false;
  if (url.port && url.port !== "80" && url.port !== "443") return false;

  const host = url.hostname.toLowerCase().replace(/^\[|\]$/g, "");
  if (!host || BLOCKED_HOSTS.has(host)) return false;
  if (host.endsWith(".localhost") || host.endsWith(".local") || host.endsWith(".internal")) {
    return false;
  }

  // IPv4 literals
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
    const parts = host.split(".").map(Number);
    if (parts.some((part) => part > 255)) return false;
    const [a, b] = parts;
    if (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 169 && b === 254) ||
      (a === 192 && b === 168) ||
      (a === 172 && b >= 16 && b <= 31) ||
      a >= 224
    ) {
      return false;
    }
  }

  // IPv6 literals
  if (host.includes(":")) {
    if (host === "::1" || host === "::" || host.startsWith("fc") || host.startsWith("fd") || host.startsWith("fe80")) {
      return false;
    }
  }

  return true;
}

export function isPublicDomainName(domain: string): boolean {
  if (!domain || domain.length > 253) return false;
  if (!domain.includes(".")) return false;
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(domain)) return false;
  return /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i.test(
    domain,
  );
}

export interface SafeFetchResult {
  ok: boolean;
  status: number;
  finalUrl: string;
  headers: Headers | null;
  html: string;
  error?: string;
  bytes: number;
}

interface SafeFetchOptions {
  timeoutMs?: number;
  maxBytes?: number;
  accept?: string;
  method?: "GET" | "HEAD";
}

/**
 * Fetch a public page with hard timeouts, manual redirect validation and a byte
 * cap. Never throws. We identify ourselves and fetch public pages only.
 */
export async function safeFetch(url: string, options: SafeFetchOptions = {}): Promise<SafeFetchResult> {
  const {
    timeoutMs = 9000,
    maxBytes = 1_400_000,
    accept = "text/html,application/xhtml+xml",
  } = options;

  if (!isPublicHttpUrl(url)) {
    return {
      ok: false,
      status: 0,
      finalUrl: url,
      headers: null,
      html: "",
      error: "Blocked address (private or unsupported)",
      bytes: 0,
    };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let current = url;

  try {
    for (let hop = 0; hop < 5; hop += 1) {
      const response = await fetch(current, {
        method: options.method ?? "GET",
        redirect: "manual",
        cache: "no-store",
        signal: controller.signal,
        headers: {
          "user-agent": USER_AGENT,
          accept,
          "accept-language": "en-ZA,en;q=0.9",
        },
      });

      if ([301, 302, 303, 307, 308].includes(response.status)) {
        const location = response.headers.get("location");
        if (!location) {
          return {
            ok: false,
            status: response.status,
            finalUrl: current,
            headers: response.headers,
            html: "",
            error: "Redirect without a destination",
            bytes: 0,
          };
        }
        const next = new URL(location, current).toString();
        if (!isPublicHttpUrl(next)) {
          return {
            ok: false,
            status: response.status,
            finalUrl: current,
            headers: response.headers,
            html: "",
            error: "Redirected to a blocked address",
            bytes: 0,
          };
        }
        current = next;
        continue;
      }

      let html = "";
      let bytes = 0;
      if (response.body && options.method !== "HEAD") {
        const reader = response.body.getReader();
        const decoder = new TextDecoder("utf-8", { fatal: false });
        while (bytes < maxBytes) {
          const { done, value } = await reader.read();
          if (done) break;
          bytes += value.byteLength;
          html += decoder.decode(value, { stream: true });
        }
        html += decoder.decode();
        try {
          await reader.cancel();
        } catch {
          // ignore
        }
      }

      return {
        ok: response.ok,
        status: response.status,
        finalUrl: current,
        headers: response.headers,
        html,
        bytes,
      };
    }

    return {
      ok: false,
      status: 0,
      finalUrl: current,
      headers: null,
      html: "",
      error: "Too many redirects",
      bytes: 0,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : "Request failed";
    return {
      ok: false,
      status: 0,
      finalUrl: current,
      headers: null,
      html: "",
      error: /abort/i.test(message) ? "Timed out" : message,
      bytes: 0,
    };
  } finally {
    clearTimeout(timer);
  }
}

export function decodeEntities(value: string): string {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/&#x27;/gi, "'")
    .replace(/&#(\d+);/g, (_, code) => String.fromCharCode(Number(code)));
}

export function metaContent(html: string, property: string): string | undefined {
  const patterns = [
    new RegExp(`<meta[^>]+property=["']${property}["'][^>]+content=["']([^"']*)["']`, "i"),
    new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]+property=["']${property}["']`, "i"),
    new RegExp(`<meta[^>]+name=["']${property}["'][^>]+content=["']([^"']*)["']`, "i"),
  ];
  for (const pattern of patterns) {
    const match = html.match(pattern);
    if (match?.[1]) return decodeEntities(match[1]).trim();
  }
  return undefined;
}

export function stripTags(html: string): string {
  return decodeEntities(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
      .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/\s+/g, " "),
  ).trim();
}
