import { createHash, createHmac, timingSafeEqual } from "node:crypto";

/**
 * Mirror of MyLittleBA's console ticket. Keep byte-identical with
 * mylittleba/src/lib/console/sso.ts (same claims, same HMAC, base64url, 60s TTL).
 */
export type ScamSsoProduct = "scam";

export interface SsoTicket {
  v: 1;
  email: string;
  name?: string;
  product: ScamSsoProduct;
  jti: string;
  iat: number;
  exp: number;
}

function sign(secret: string, payload: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

export function verifyScamTicket(ticket: string | null | undefined): SsoTicket | null {
  const secret = process.env.CONSOLE_SSO_SECRET;
  if (!secret || !ticket) return null;
  const [body, signature] = ticket.split(".");
  if (!body || !signature) return null;
  const expected = sign(secret, body);
  const left = Buffer.from(signature);
  const right = Buffer.from(expected);
  if (left.length !== right.length || !timingSafeEqual(left, right)) return null;

  let parsed: SsoTicket;
  try {
    parsed = JSON.parse(Buffer.from(body, "base64url").toString("utf8")) as SsoTicket;
  } catch {
    return null;
  }

  const now = Math.floor(Date.now() / 1000);
  if (parsed.v !== 1) return null;
  if (typeof parsed.email !== "string" || !parsed.email) return null;
  if (parsed.product !== "scam") return null;
  if (!Number.isFinite(parsed.exp) || parsed.exp < now) return null;
  if (Number.isFinite(parsed.iat) && parsed.iat > now + 10) return null;
  if (typeof parsed.jti !== "string" || parsed.jti.length < 8) {
    parsed.jti = createHash("sha256").update(ticket).digest("hex").slice(0, 32);
  }
  return parsed;
}

export function safeNext(next: string | null | undefined, fallback = "/account"): string {
  if (!next) return fallback;
  if (!next.startsWith("/") || next.startsWith("//")) return fallback;
  return next;
}
