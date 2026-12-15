/**
 * Optional AI helpers. Both are best-effort: if a key is missing or the call
 * fails, the deterministic analyser still returns a full result.
 */

const GEMINI_TIMEOUT_MS = 25_000;
const DEEPSEEK_TIMEOUT_MS = 18_000;

export async function transcribeImage(dataUrl: string): Promise<string | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key) return null;
  const match = dataUrl.match(/^data:(image\/(?:png|jpe?g|webp|heic));base64,(.+)$/i);
  if (!match) return null;
  const [, mimeType, data] = match;
  if (data.length > 9_000_000) return null;

  const model = process.env.GEMINI_MODEL || "gemini-2.0-flash";
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), GEMINI_TIMEOUT_MS);
  try {
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,
      {
        method: "POST",
        signal: controller.signal,
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: "Transcribe this screenshot of a buyer/seller chat into plain text. Use 'Buyer:' and 'Seller:' labels, keep the original order, keep exact amounts and links, and do not summarise or add commentary. If it is not a chat, transcribe the visible text.",
                },
                { inlineData: { mimeType, data } },
              ],
            },
          ],
          generationConfig: { temperature: 0.1, maxOutputTokens: 2048 },
        }),
      },
    );
    if (!response.ok) return null;
    const payload = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const text = payload.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || "")
      .join("")
      .trim();
    return text && text.length > 20 ? text.slice(0, 30_000) : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export interface ImageObservation {
  product?: string;
  scene?: string;
  onScreenText?: string;
  redFlags: string[];
  greenFlags: string[];
}

/**
 * Look at one post image with Gemini and extract visual facts that matter for
 * fraud triage: what is being sold, whether the image looks like a dealer or
 * stock photo, watermarks, foreign plates, text overlays, screenshots.
 */
export async function analyzePostImage(
  imageUrl: string,
  caption: string,
): Promise<ImageObservation | null> {
  const key = process.env.GEMINI_API_KEY;
  if (!key || !imageUrl) return null;
  const model = process.env.GEMINI_MODEL || "gemini-2.0-flash";

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 14_000);
  try {
    const imageResponse = await fetch(imageUrl, {
      signal: controller.signal,
      headers: { accept: "image/*" },
    });
    if (!imageResponse.ok) return null;
    const mime = (imageResponse.headers.get("content-type") || "image/jpeg").split(";")[0];
    if (!mime.startsWith("image/")) return null;
    const bytes = Buffer.from(await imageResponse.arrayBuffer());
    if (bytes.byteLength === 0 || bytes.byteLength > 4_000_000) return null;

    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,
      {
        method: "POST",
        signal: controller.signal,
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: `You are auditing a social-media seller's post image. Caption: "${caption.slice(0, 300)}".
Return JSON only, no prose:
{"product":"what is being sold","scene":"one sentence describing the photo","onScreenText":"all text baked into the image, or empty","redFlags":["visual facts that lower trust, e.g. dealer website watermark, stock photo, screenshot of a listing, foreign number plates or signage, text overlay with a hurry/price claim, cropped watermark, mismatched product"],"greenFlags":["visual facts that raise trust, e.g. original photo with the item in a real showroom, seller visible with the item, clear price board with business details"]}
Rules: describe only what you can see. Do not accuse anyone of fraud. If the image is a meme or unrelated, say so in scene and leave flags empty.`,
                },
                { inlineData: { mimeType: mime, data: bytes.toString("base64") } },
              ],
            },
          ],
          generationConfig: { temperature: 0.1, maxOutputTokens: 700 },
        }),
      },
    );
    if (!response.ok) return null;
    const payload = (await response.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };
    const raw = payload.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("") || "";
    const match = raw.match(/\{[\s\S]*\}/);
    if (!match) return null;
    const parsed = JSON.parse(match[0]) as Record<string, unknown>;
    const list = (value: unknown) =>
      Array.isArray(value) ? value.filter((item): item is string => typeof item === "string").slice(0, 6) : [];
    return {
      product: typeof parsed.product === "string" ? parsed.product.slice(0, 120) : undefined,
      scene: typeof parsed.scene === "string" ? parsed.scene.slice(0, 300) : undefined,
      onScreenText: typeof parsed.onScreenText === "string" ? parsed.onScreenText.slice(0, 300) : undefined,
      redFlags: list(parsed.redFlags),
      greenFlags: list(parsed.greenFlags),
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

export async function secondOpinion(
  transcript: string,
  deterministicSummary: string,
): Promise<string | null> {
  const key = process.env.DEEPSEEK_API_KEY;
  if (!key) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), DEEPSEEK_TIMEOUT_MS);
  try {
    const response = await fetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      signal: controller.signal,
      headers: {
        "content-type": "application/json",
        authorization: `Bearer ${key}`,
      },
      body: JSON.stringify({
        model: process.env.DEEPSEEK_MODEL || "deepseek-flash",
        temperature: 0.2,
        max_tokens: 220,
        messages: [
          {
            role: "system",
            content:
              "You are a South African fraud analyst. Read a buyer/seller chat and answer in at most 90 words. Be specific and calm. Never claim certainty, never promise recovery, never give legal advice. Focus on the behaviour that matters: payment rail, proof of stock, urgency, identity churn. Plain English, no em dashes.",
          },
          {
            role: "user",
            content: `Deterministic finding: ${deterministicSummary}\n\nTranscript:\n${transcript.slice(0, 12_000)}\n\nGive one short paragraph: the single strongest signal, and the one thing the buyer should do next.`,
          },
        ],
      }),
    });
    if (!response.ok) return null;
    const payload = (await response.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = payload.choices?.[0]?.message?.content?.trim();
    return text && text.length > 20 ? text.slice(0, 900) : null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
