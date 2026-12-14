import { runScan } from "@/lib/scan";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import { recordMetric } from "@/lib/metrics";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * JSON endpoint for the (planned) WhatsApp bot and other integrations.
 * Example: /api/scan?q=@vendor.name&site=vendor.co.za&phone=0821234567
 */
export async function GET(request: Request) {
  if (!rateLimit(clientKey(request, "scan"), 15, 10 * 60 * 1000)) {
    return Response.json({ ok: false, error: "Rate limit reached. Try again shortly." }, { status: 429 });
  }

  const url = new URL(request.url);
  const query = (url.searchParams.get("q") || "").trim();
  const site = url.searchParams.get("site") || undefined;
  const phone = url.searchParams.get("phone") || undefined;

  if (query.length < 2) {
    return Response.json(
      { ok: false, error: "Pass a handle, profile URL or domain in ?q=" },
      { status: 400 },
    );
  }

  try {
    const result = await runScan(query, site, phone);
    await recordMetric("scans");
    return Response.json({ ok: true, result });
  } catch (error) {
    console.error("api scan failed", error);
    return Response.json({ ok: false, error: "The scan could not complete." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ ok: false, error: "Invalid JSON." }, { status: 400 });
  }

  const query = typeof body.q === "string" ? body.q.trim() : "";
  if (query.length < 2) {
    return Response.json({ ok: false, error: "Field 'q' is required." }, { status: 400 });
  }

  try {
    const result = await runScan(
      query,
      typeof body.site === "string" ? body.site : undefined,
      typeof body.phone === "string" ? body.phone : undefined,
    );
    await recordMetric("scans");
    return Response.json({ ok: true, result });
  } catch (error) {
    console.error("api scan failed", error);
    return Response.json({ ok: false, error: "The scan could not complete." }, { status: 500 });
  }
}
