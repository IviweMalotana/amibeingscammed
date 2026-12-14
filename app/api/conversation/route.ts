import { NextResponse } from "next/server";
import { analyzeConversation } from "@/lib/conversation";
import { secondOpinion, transcribeImage } from "@/lib/vision";
import { recordMetric } from "@/lib/metrics";
import { getCurrentUser } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

interface Body {
  text?: string;
  image?: string;
  handle?: string;
}

export async function POST(request: Request) {
  const user = await getCurrentUser();
  // The analyser is part of the account tools; the public check stays open.
  if (!user) {
    return NextResponse.json({ error: "Sign in to analyse a conversation" }, { status: 401 });
  }

  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  let text = (body.text || "").trim();
  let transcribed = false;
  if (!text && body.image) {
    const result = await transcribeImage(body.image);
    if (result) {
      text = result;
      transcribed = true;
    }
  }

  if (text.length < 40) {
    return NextResponse.json(
      {
        error: transcribed
          ? "The image was read, but there was not enough text to analyse."
          : "Paste at least a few messages, or upload a screenshot of the chat.",
      },
      { status: 400 },
    );
  }

  const result = analyzeConversation(text);
  const aiNote = await secondOpinion(text, result.summary);

  await recordMetric("conversations");
  if (aiNote) await recordMetric("aiCalls");

  return NextResponse.json({
    result,
    aiNote,
    handle: body.handle?.slice(0, 120),
    transcribed,
    transcript: transcribed ? text.slice(0, 4_000) : undefined,
  });
}
