import { NextResponse } from "next/server";
import { authenticate, publicUser, sessionCookieOptions, createSessionToken } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  let body: { email?: string; password?: string };
  try {
    body = (await request.json()) as { email?: string; password?: string };
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const email = body.email?.trim().toLowerCase() ?? "";
  const password = body.password ?? "";
  if (!email || !password) {
    return NextResponse.json({ error: "Email and password are required" }, { status: 400 });
  }

  const user = await authenticate(email, password);
  if (!user) {
    return NextResponse.json({ error: "Wrong email or password" }, { status: 401 });
  }

  const response = NextResponse.json({ user: publicUser(user) });
  response.cookies.set({ ...sessionCookieOptions(), value: createSessionToken(user) });
  return response;
}
