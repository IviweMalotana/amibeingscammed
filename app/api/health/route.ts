import { NextResponse } from "next/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  return NextResponse.json({
    ok: true,
    app: "amibeingscammed",
    version: "0.2.0",
    time: new Date().toISOString(),
  });
}
