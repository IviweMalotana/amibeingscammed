import type { Signal } from "./types";
import type { DeepCaptureResult } from "./sources/deep";
import type { DeepImageNote, DeepSummary } from "./types";

const CATEGORY_WORDS: Array<{ name: string; pattern: RegExp }> = [
  {
    name: "vehicles",
    pattern:
      /\b(cars?|vehicles?|bmw|audi|toyota|volkswagen|vw|ford|hyundai|kia|mercedes|benz|nissan|suzuki|suv|sedan|hatchback|bakkie|golf|polo|q3|q5|x5|hilux|ranger|repossessed|auction)\b/i,
  },
  { name: "furniture", pattern: /\b(furniture|sofa|couch|bed|headboard|mattress|wardrobe|table|chairs?|decor)\b/i },
  { name: "hair", pattern: /\b(wigs?|bundles?|hair|weaves?|lace|extensions?|closure|frontal)\b/i },
  { name: "perfume", pattern: /\b(perfumes?|fragrances?|cologne|eau de|scent)\b/i },
];

const URGENCY = /hurry|while stocks? lasts?|last one|today only|limited stock|sale ends|act fast|won'?t last/i;
const WHATSAPP_ONLY = /whats\s?app|call or whatsapp|dm for price|inbox for|dm me/i;
const LEGIT_CLAIM = /\b(legit|100%|trust me|verified|not a scam|scam free)\b/i;
const SKEPTIC =
  /is this (real|legit)|really\?|are these prices|too good|still going to auction|is it legit|can i trust|fake\?|scam\?/i;
const COMPLAINT = /\b(scammer|scammed|scam)\b|blocked me|never (delivered|received|arrived)|no (response|reply)|stole|refund|took my money/i;
const LOCATION_ASK = /where.{0,20}(located|are you|are u|is it)|location|ukuphi|nendawo|based where/i;

function categoryFor(text: string): string[] {
  return CATEGORY_WORDS.filter((cat) => cat.pattern.test(text)).map((cat) => cat.name);
}

function extractPriceClaims(text: string): string[] {
  const claims = new Set<string>();
  const patterns = [
    /\b(?:under|below|for|from|only|less than)\s*r?\s?\d{1,3}(?:[.,]\d{3})?\s?k\b/gi,
    /\br\s?\d{1,3}(?:[\s,]\d{3})+(?:\.\d{2})?\b/gi,
    /\br\s?\d{2,3}k\b/gi,
  ];
  for (const pattern of patterns) {
    for (const match of text.matchAll(pattern)) {
      claims.add(match[0].trim().slice(0, 40));
      if (claims.size >= 8) return [...claims];
    }
  }
  return [...claims];
}

function looksLikeBargainVehicle(claims: string[]): { hit: boolean; level: "under100" | "under200" | null } {
  for (const claim of claims) {
    const k = claim.match(/(\d{1,3})\s*k\b/i);
    const full = claim.match(/r\s?(\d{1,3}(?:[\s,]\d{3})+|\d{4,6})\b/i);
    let amount: number | undefined;
    if (k) amount = Number(k[1]) * 1000;
    else if (full) amount = Number(full[1].replace(/[\s,]/g, ""));
    if (amount === undefined) continue;
    if (amount <= 100_000) return { hit: true, level: "under100" };
    if (amount <= 200_000) return { hit: true, level: "under200" };
  }
  return { hit: false, level: null };
}

function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

export interface DeepAnalysis {
  signals: Signal[];
  summary: DeepSummary;
}

export function analyzeDeep(
  capture: DeepCaptureResult,
  followers: number | undefined,
  imageNotes: DeepImageNote[],
): DeepAnalysis {
  const signals: Signal[] = [];
  const allCaptionText = [capture.bio || "", ...capture.posts.map((p) => p.caption)].join("\n");
  const categories = [...new Set(categoryFor(allCaptionText))];
  const priceClaims = extractPriceClaims(allCaptionText);
  const comments = capture.comments;
  const nonAuthor = comments.filter((c) => !c.isAuthor);
  const authorComments = comments.filter((c) => c.isAuthor);

  if (capture.posts.length === 0) {
    return {
      signals,
      summary: {
        platform: capture.platform,
        postsReviewed: 0,
        commentsReviewed: 0,
        posts: [],
        topComments: [],
        phoneNumbers: capture.phones,
        categories: [],
        priceClaims: [],
        imageNotes,
        note: capture.note,
      },
    };
  }

  // 1. Bargain high-ticket pricing.
  const vehicleBargain = categories.includes("vehicles") ? looksLikeBargainVehicle(priceClaims) : null;
  if (vehicleBargain?.hit) {
    const under100 = vehicleBargain.level === "under100";
    signals.push({
      id: "deep-vehicle-bargain",
      category: "content",
      severity: under100 ? "critical" : "high",
      title: under100
        ? "Vehicles advertised under R100,000"
        : "Vehicles advertised under R200,000",
      detail: `Recent posts advertise vehicles at bargain prices (${priceClaims.slice(0, 3).join(", ")}). Cars priced far below book are the core hook of the repossessed-car deposit scam. Ask for the dealership's registration, physical address and the car's papers before paying anything.`,
      evidence: priceClaims.slice(0, 4).join(" | "),
      source: "auto",
      advice:
        "View the car and its registration papers in person. Pay the dealership's business account or by card, never a deposit to a personal account or eWallet.",
    });
  }

  // 2. Urgency in captions.
  if (URGENCY.test(allCaptionText)) {
    signals.push({
      id: "deep-urgency-captions",
      category: "content",
      severity: "high",
      title: "Urgency language in recent posts",
      detail:
        "Posts push buyers to act fast ('hurry while stocks last', limited stock). Urgency is used to stop you checking the seller or viewing the item.",
      evidence: (allCaptionText.match(URGENCY) || [])[0],
      source: "auto",
      advice: "Treat a deadline as a reason to slow down. A real dealer still has the car tomorrow.",
    });
  }

  // 3. WhatsApp-only contact.
  const hasSite = /https?:\/\//i.test(capture.bio || "");
  if (WHATSAPP_ONLY.test(allCaptionText) && !hasSite) {
    signals.push({
      id: "deep-whatsapp-only",
      category: "behaviour",
      severity: "medium",
      title: "Deals are handled through WhatsApp or phone only",
      detail: `The bio or captions direct buyers to call or WhatsApp, with no website or online catalogue${
        capture.phones.length ? ` (numbers: ${capture.phones.join(", ")})` : ""
      }. WhatsApp-only selling removes platform records and dispute tools.`,
      evidence: capture.bio?.slice(0, 180),
      source: "auto",
      advice: "Ask for a business address, dealership name and registration, and insist on viewing in person.",
    });
  }

  // 4. Multiple contact numbers.
  if (capture.phones.length > 1) {
    signals.push({
      id: "deep-multiple-phones",
      category: "identity",
      severity: "medium",
      title: "More than one contact number is used",
      detail: `Different numbers appear across the bio, captions or replies: ${capture.phones.join(", ")}. A single business line is normal; rotating numbers can be a churn signal. Ask which one belongs to the registered dealership.`,
      evidence: capture.phones.join(", "),
      source: "auto",
      advice: "Ask for the dealership's registered phone number and call it independently from the website or CIPC record.",
    });
  }

  // 5. Self-asserted legitimacy.
  if (authorComments.some((c) => LEGIT_CLAIM.test(c.text))) {
    signals.push({
      id: "deep-legit-claim",
      category: "behaviour",
      severity: "medium",
      title: "Verification is self-asserted in the comments",
      detail: "The account answers doubts with 'it is legit' or similar, without a registration, address or third-party proof.",
      evidence: authorComments.find((c) => LEGIT_CLAIM.test(c.text))?.text.slice(0, 160),
      source: "auto",
      advice: "Ignore self-claims. Ask for the CIPC number and physical address, then check them yourself.",
    });
  }

  // 6. Complaints in comments.
  const complaints = nonAuthor.filter((c) => COMPLAINT.test(c.text) && !SKEPTIC.test(c.text));
  if (complaints.length > 0) {
    signals.push({
      id: "deep-comment-complaints",
      category: "community",
      severity: "critical",
      title: "Commenters report being scammed or blocked",
      detail: `${complaints.length} comment${complaints.length === 1 ? "" : "s"} on recent posts describe a scam, a block after payment, or no delivery. This is early community evidence, not a verified report.`,
      evidence: complaints.slice(0, 3).map((c) => `@${c.user || "user"}: ${c.text.slice(0, 120)}`).join(" | "),
      source: "auto",
      advice: "Do not pay. File a report so the next buyer sees it, and check the seller's phone number and invoice reference here.",
    });
  }

  // 7. Skeptical comments.
  const skeptics = nonAuthor.filter((c) => SKEPTIC.test(c.text));
  if (skeptics.length >= 2) {
    signals.push({
      id: "deep-comment-skepticism",
      category: "behaviour",
      severity: "medium",
      title: "Commenters are questioning whether the offers are real",
      detail: `${skeptics.length} comments ask whether the prices are real, whether the goods are legit, or whether the seller is going to auction. Skepticism is not proof, but it tells you other buyers are unsure.`,
      evidence: skeptics.slice(0, 3).map((c) => `@${c.user || "user"}: ${c.text.slice(0, 110)}`).join(" | "),
      source: "auto",
      advice: "Read the replies before buying. Legitimate sellers answer with a registration, address or viewing times.",
    });
  }

  // 8. Location requests.
  const locationAsks = nonAuthor.filter((c) => LOCATION_ASK.test(c.text));
  if (locationAsks.length >= 2) {
    signals.push({
      id: "deep-location-questions",
      category: "behaviour",
      severity: "low",
      title: "Buyers repeatedly have to ask where the business is",
      detail: `${locationAsks.length} comments ask for a location. If the address were prominent, buyers would not need to ask.`,
      evidence: locationAsks.slice(0, 2).map((c) => c.text.slice(0, 90)).join(" | "),
      source: "auto",
      advice: "Ask for the full street address and a viewing time before any payment.",
    });
  }

  // 9. Engagement gap.
  if (followers && followers >= 10_000) {
    const likes = capture.posts.map((p) => p.likes || 0);
    const med = median(likes);
    if (med < followers * 0.002) {
      signals.push({
        id: "deep-engagement-gap",
        category: "social",
        severity: "medium",
        title: "Engagement is very low for the follower count",
        detail: `About ${followers.toLocaleString("en-ZA")} followers but a median of ${Math.round(med)} likes across the ${capture.posts.length} most recent posts. Followers can be bought; this gap is a warning about using follower count as proof.`,
        evidence: `Followers: ${followers.toLocaleString("en-ZA")} | Median likes: ${Math.round(med)}`,
        source: "auto",
        advice: "Do not treat follower count as legitimacy. Look at comments, views and whether buyers show receipts.",
      });
    }
  }

  // 10. Image analysis.
  const flags = imageNotes.flatMap((note) => note.redFlags);
  const uniqueFlags = [...new Set(flags)].slice(0, 6);
  const green = [...new Set(imageNotes.flatMap((note) => note.greenFlags))].slice(0, 4);
  if (uniqueFlags.length > 0) {
    signals.push({
      id: "deep-image-cues",
      category: "content",
      severity: "high",
      title: "Post images carry low-trust visual cues",
      detail: `Image review found: ${uniqueFlags.join("; ")}. Visual cues are indicators, not proof; they tell you what to verify live.`,
      evidence: uniqueFlags.slice(0, 3).join(" | "),
      source: "auto",
      advice: "Ask for a live video of the exact item, with your name and today's date visible in one take.",
    });
  } else if (green.length > 0) {
    signals.push({
      id: "deep-image-positive",
      category: "content",
      severity: "positive",
      title: "Post images look original",
      detail: `Image review: ${green.join("; ")}.`,
      evidence: green.slice(0, 2).join(" | "),
      source: "auto",
    });
  }

  const summary: DeepSummary = {
    platform: capture.platform,
    postsReviewed: capture.posts.length,
    commentsReviewed: comments.length,
    posts: capture.posts,
    topComments: comments.slice(0, 10),
    phoneNumbers: capture.phones,
    categories,
    priceClaims,
    imageNotes,
    note: capture.note,
  };

  return { signals, summary };
}
