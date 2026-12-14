import { addReport, listReports } from "@/lib/store";
import { clientKey, rateLimit } from "@/lib/rate-limit";
import type { Platform } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PLATFORMS: Platform[] = ["instagram", "tiktok", "facebook", "website", "unknown"];

function clean(value: unknown, max: number): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function POST(request: Request) {
  if (!rateLimit(clientKey(request, "report"), 8, 60 * 60 * 1000)) {
    return Response.json(
      { ok: false, error: "Too many reports from this connection. Try again later." },
      { status: 429 },
    );
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }

  // Honeypot: real users never fill the hidden field.
  if (clean(body.website, 200)) {
    return Response.json({ ok: true, id: crypto.randomUUID() });
  }

  const platform = (PLATFORMS.includes(body.platform as Platform)
    ? body.platform
    : "unknown") as Platform;
  const handle = clean(body.handle, 120);
  const domain = clean(body.domain, 200).replace(/^https?:\/\//, "").replace(/^www\./, "").split("/")[0];
  const amount = clean(body.amount, 60);
  const story = clean(body.story, 1600);
  const phone = clean(body.phone, 30).replace(/\D/g, "");
  const paymentRef = clean(body.paymentRef, 80);
  const paymentMethod = clean(body.paymentMethod, 60);
  const aliasInput = Array.isArray(body.aliases)
    ? body.aliases
    : typeof body.aliases === "string"
      ? body.aliases.split(/[\n,;]+/)
      : [];
  const aliases = aliasInput.map((alias) => clean(alias, 80)).filter(Boolean).slice(0, 8);
  const linkInput = Array.isArray(body.evidenceLinks)
    ? body.evidenceLinks
    : typeof body.evidenceLinks === "string"
      ? body.evidenceLinks.split(/[\s,;]+/)
      : [];
  const evidenceLinks = linkInput
    .map((link) => clean(link, 300))
    .filter((link) => /^https?:\/\//i.test(link))
    .slice(0, 8);

  if (handle.length < 2) {
    return Response.json(
      { ok: false, error: "Add the seller's handle, page name or website." },
      { status: 400 },
    );
  }
  if (story.length < 20) {
    return Response.json(
      { ok: false, error: "Please describe what happened in a sentence or two." },
      { status: 400 },
    );
  }

  try {
    const entry = await addReport({
      platform,
      handle,
      domain: domain || undefined,
      amount: amount || undefined,
      story,
      phone: phone || undefined,
      paymentRef: paymentRef || undefined,
      paymentMethod: paymentMethod || undefined,
      aliases,
      evidenceLinks,
    });
    if (!entry) throw new Error("Could not save");
    return Response.json({ ok: true, id: entry.id });
  } catch {
    return Response.json(
      { ok: false, error: "The report could not be saved right now. Please try again." },
      { status: 500 },
    );
  }
}

export async function GET() {
  try {
    const reports = await listReports();
    return Response.json({
      ok: true,
      count: reports.length,
      recent: reports.slice(0, 10).map((report) => ({
        handle: report.handle,
        platform: report.platform,
        createdAt: report.createdAt,
      })),
    });
  } catch {
    return Response.json({ ok: false, count: 0, recent: [] }, { status: 500 });
  }
}
