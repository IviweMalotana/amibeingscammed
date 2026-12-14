import { NextResponse } from "next/server";
import { createSessionToken, sessionCookieOptions, upsertSsoUser } from "@/lib/auth";
import { safeNext, verifyScamTicket } from "@/lib/console-sso";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Console single sign-on entry: GET /api/auth/sso?ticket=...&next=/account */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const ticket = verifyScamTicket(url.searchParams.get("ticket"));
  if (!ticket) {
    return NextResponse.redirect(new URL("/login?error=sso", request.url));
  }

  const user = await upsertSsoUser({ email: ticket.email, name: ticket.name });
  const target = safeNext(url.searchParams.get("next"), "/account");
  const response = NextResponse.redirect(new URL(target, request.url));
  response.cookies.set({ ...sessionCookieOptions(), value: createSessionToken(user) });
  return response;
}
