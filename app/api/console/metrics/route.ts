import { NextResponse } from "next/server";
import { getCounters } from "@/lib/metrics";
import { listReports, listFeedback } from "@/lib/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Aggregate-only metrics for the MyLittleBA platform console. No emails,
 * handles or report text leave this endpoint.
 */
export async function GET(request: Request) {
  const secret = process.env.SCAM_METRICS_SECRET;
  if (!secret) {
    return NextResponse.json({ error: "metrics not configured" }, { status: 503 });
  }
  const auth = request.headers.get("authorization");
  if (auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }

  const counters = await getCounters();
  const [reports, feedback] = await Promise.all([listReports(), listFeedback()]).catch(() => [
    [] as Awaited<ReturnType<typeof listReports>>,
    [] as Awaited<ReturnType<typeof listFeedback>>,
  ]);

  return NextResponse.json({
    product: "scam",
    version: 1,
    generatedAt: new Date().toISOString(),
    revenue: {
      currency: "ZAR",
      mrr: 0,
      arr: 0,
      activeSubscriptions: 0,
      pastDue: 0,
      trialing: 0,
      churned30d: null,
    },
    cost: {
      monthToDateUsd: 0,
      lifetimeUsd: 0,
      calls: counters.aiCalls,
      tokensIn: 0,
      tokensOut: 0,
    },
    usage: {
      scans: counters.scans,
      conversations: counters.conversations,
      bulkHandles: counters.bulkHandles,
      reports: reports.length,
      feedback: feedback.length,
      browserRuns: counters.browserRuns,
    },
    pipeline: {
      reportedSellers: reports.length,
      confirmedOutcomes: feedback.length,
    },
    health: {
      ok: true,
      checks: { app: true, auth: true },
    },
    links: {
      app: process.env.NEXT_PUBLIC_SITE_URL || "https://amibeingscammed.bedifferentpackaging.com",
    },
  });
}
