import { NextResponse } from "next/server";
import { addClaim } from "@/lib/store";
import { clientKey, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function clean(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function POST(request: Request) {
  if (!rateLimit(clientKey(request, "claim"), 5, 60 * 60 * 1000)) {
    return NextResponse.json({ ok: false, error: "Too many claims from this connection." }, { status: 429 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }

  if (clean(body.website, 200)) {
    return NextResponse.json({ ok: true, id: crypto.randomUUID() });
  }

  const handle = clean(body.handle, 120);
  const email = clean(body.email, 160);
  const businessName = clean(body.businessName, 160);
  const registration = clean(body.registration, 80);
  const evidence = clean(body.evidence, 2000);
  const reportId = clean(body.reportId, 80) || undefined;

  if (handle.length < 2) {
    return NextResponse.json({ ok: false, error: "Add the handle or page name being claimed." }, { status: 400 });
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ ok: false, error: "Add a working email address." }, { status: 400 });
  }
  if (businessName.length < 2) {
    return NextResponse.json({ ok: false, error: "Add the registered business name." }, { status: 400 });
  }
  if (evidence.length < 30) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "Tell us how we can verify you: registration number, physical address, a live-video link, or a public post.",
      },
      { status: 400 },
    );
  }

  try {
    const entry = await addClaim({ handle, email, businessName, registration: registration || undefined, evidence, reportId });
    return NextResponse.json({ ok: true, id: entry.id });
  } catch {
    return NextResponse.json({ ok: false, error: "The claim could not be saved." }, { status: 500 });
  }
}
