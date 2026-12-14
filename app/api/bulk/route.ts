import { NextResponse } from "next/server";
import { runScan } from "@/lib/scan";
import { recordMetric } from "@/lib/metrics";
import { getCurrentUser } from "@/lib/session";
import { stripHandle } from "@/lib/parse";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const MAX_ITEMS = 50;
const CONCURRENCY = 4;

function normalizeItems(input: unknown): string[] {
  const raw = Array.isArray(input)
    ? input.map(String)
    : typeof input === "string"
      ? input.split(/[\n,;]+/)
      : [];
  const seen = new Set<string>();
  const items: string[] = [];
  for (const value of raw) {
    const trimmed = value.trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    items.push(trimmed);
    if (items.length >= MAX_ITEMS) break;
  }
  return items;
}

async function mapLimit<T, R>(
  items: T[],
  limit: number,
  worker: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = new Array(items.length);
  let index = 0;
  const runners = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (index < items.length) {
      const current = index++;
      results[current] = await worker(items[current]);
    }
  });
  await Promise.all(runners);
  return results;
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to run a bulk check" }, { status: 401 });
  }

  let body: { items?: unknown };
  try {
    body = (await request.json()) as { items?: unknown };
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const items = normalizeItems(body.items);
  if (items.length === 0) {
    return NextResponse.json({ error: "Add at least one handle or link" }, { status: 400 });
  }

  const rows = await mapLimit(items, CONCURRENCY, async (raw) => {
    const started = Date.now();
    try {
      const result = await runScan(raw);
      return {
        input: raw,
        handle: result.input.handle || stripHandle(raw),
        platform: result.input.platform,
        risk: result.score.risk,
        verdict: result.score.verdict,
        confidence: result.score.confidence,
        topFinding: result.score.strongest[0] || "No strong signal",
        url: result.input.url,
        durationMs: Date.now() - started,
        ok: true as const,
      };
    } catch (error) {
      return {
        input: raw,
        handle: stripHandle(raw),
        platform: "unknown" as const,
        risk: 0,
        verdict: "unproven" as const,
        confidence: 0,
        topFinding: error instanceof Error ? error.message : "Scan failed",
        durationMs: Date.now() - started,
        ok: false as const,
      };
    }
  });

  await recordMetric("scans", rows.length);
  await recordMetric("bulkHandles", rows.length);

  return NextResponse.json({ count: rows.length, rows });
}
