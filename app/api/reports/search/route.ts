import { NextResponse } from "next/server";
import { listReports } from "@/lib/store";
import { clusterReports, publicCluster, searchClusters } from "@/lib/reports";
import { clientKey, rateLimit } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const NO_STORE = { "cache-control": "no-store" };

export async function GET(request: Request) {
  if (!rateLimit(clientKey(request, "report-search"), 40, 10 * 60 * 1000)) {
    return NextResponse.json({ ok: false, error: "Too many searches. Try again shortly." }, { status: 429 });
  }

  const query = (new URL(request.url).searchParams.get("q") || "").trim().slice(0, 120);
  if (query.length < 2) {
    return NextResponse.json({ ok: false, error: "Search with at least two characters." }, { status: 400 });
  }

  try {
    const reports = await listReports();
    const result = searchClusters(reports, query);
    return NextResponse.json(
      {
        ok: true,
        query: result.query,
        totalMatches: result.totalMatches,
        clusters: result.clusters.map(publicCluster),
        indexSize: clusterReports(reports).length,
      },
      { headers: NO_STORE },
    );
  } catch {
    return NextResponse.json({ ok: false, error: "The index could not be searched." }, { status: 500 });
  }
}
