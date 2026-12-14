import { NextResponse } from "next/server";
import { reviewVideos } from "@/lib/sources/browser";
import { classifyPlatform, stripHandle } from "@/lib/parse";
import { recordMetric } from "@/lib/metrics";
import { getCurrentUser } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 120;

export async function POST(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to run a video review" }, { status: 401 });
  }

  let body: { handle?: string; platform?: string };
  try {
    body = (await request.json()) as { handle?: string; platform?: string };
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  const raw = (body.handle || "").trim();
  if (!raw) return NextResponse.json({ error: "Add a handle or profile link" }, { status: 400 });

  const detected = classifyPlatform(raw);
  const platform =
    body.platform === "instagram" || body.platform === "tiktok"
      ? body.platform
      : detected === "tiktok"
        ? "tiktok"
        : "instagram";

  const handle = stripHandle(raw);
  if (!handle) return NextResponse.json({ error: "That handle is not valid" }, { status: 400 });

  const review = await reviewVideos(handle, platform);
  await recordMetric("browserRuns");

  return NextResponse.json({ review });
}
