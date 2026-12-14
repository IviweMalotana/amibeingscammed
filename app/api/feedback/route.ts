import { addFeedback } from "@/lib/store";
import { clientKey, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const OUTCOMES = ["lost_money", "bought_fine", "still_unsure"] as const;
type Outcome = (typeof OUTCOMES)[number];

export async function POST(request: Request) {
  if (!rateLimit(clientKey(request, "feedback"), 20, 60 * 60 * 1000)) {
    return Response.json({ ok: false, error: "Too many submissions." }, { status: 429 });
  }

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return Response.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }

  const outcome = body.outcome as Outcome;
  if (!OUTCOMES.includes(outcome)) {
    return Response.json({ ok: false, error: "Unknown outcome." }, { status: 400 });
  }

  const scanId = typeof body.scanId === "string" ? body.scanId.slice(0, 80) : "";
  const target = typeof body.target === "string" ? body.target.slice(0, 200) : "";
  const note = typeof body.note === "string" ? body.note.slice(0, 1000) : undefined;
  const riskScore = Number(body.riskScore);

  if (!scanId || !target) {
    return Response.json({ ok: false, error: "Missing scan details." }, { status: 400 });
  }

  try {
    await addFeedback({
      scanId,
      target,
      outcome,
      note,
      riskScore: Number.isFinite(riskScore) ? riskScore : 0,
    });
    return Response.json({ ok: true });
  } catch {
    return Response.json({ ok: false, error: "Could not save feedback." }, { status: 500 });
  }
}
