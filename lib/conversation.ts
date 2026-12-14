import type { Severity } from "./types";

export type ConversationVerdict = "low" | "caution" | "high" | "critical";

export interface ConversationFinding {
  id: string;
  title: string;
  severity: Severity;
  evidence: string[];
  why: string;
  advice: string;
}

interface RuleFinding extends ConversationFinding {
  weight: number;
}

export interface ConversationPositive {
  title: string;
  detail: string;
}

export interface ConversationResult {
  risk: number;
  verdict: ConversationVerdict;
  confidence: number;
  findings: ConversationFinding[];
  positives: ConversationPositive[];
  tactics: string[];
  summary: string;
  nextSteps: string[];
  stats: { messages: number; characters: number; links: number; amounts: number };
}

interface Rule {
  id: string;
  title: string;
  severity: Severity;
  weight: number;
  patterns: RegExp[];
  why: string;
  advice: string;
  /** Only count once per conversation. */
  once?: boolean;
}

/**
 * Conversation rules. Weighted, explainable, and deliberately conservative:
 * a single "deposit" mention is not fraud, but deposit + urgency + EFT +
 * no live proof is the classic sequence.
 */
const RULES: Rule[] = [
  {
    id: "otp-request",
    title: "They asked for an OTP, PIN or banking login",
    severity: "critical",
    weight: 45,
    patterns: [
      /\b(otp|one[- ]time (pin|password|code)|pin code|your pin|banking (login|password)|internet banking (details|login)|card number|cvv)\b/i,
      /\bsend (me )?(the )?(code|otp)\b/i,
    ],
    why: "No legitimate seller needs your one-time code, PIN, card number or banking login. This is account takeover, not shopping.",
    advice: "Stop the conversation. Never share the code. Report the account to your bank and the platform.",
  },
  {
    id: "irreversible-payment",
    title: "Payment is being pushed onto an irreversible rail",
    severity: "critical",
    weight: 24,
    patterns: [
      /\b(e-?wallet|ewallet|cash ?send|instant money|money market|capitec (to|transfer)|bitcoin|btc|usdt|crypto|tether)\b/i,
      /\b(eft|electronic funds? transfer|bank transfer|direct deposit|pay into|deposit into)\b/i,
      /\b(no card|card (is )?not working|card machine (is )?(down|broken)|can'?t do card|cash only)\b/i,
    ],
    why: "EFT, eWallet, Cash Send and crypto cannot be reversed once the money moves. Card rails give you a chargeback; these do not.",
    advice: "Only pay by card through a provider that offers buyer protection, or cash on inspection. Do not send an EFT deposit to an individual.",
  },
  {
    id: "upfront-deposit",
    title: "A deposit is required before you see the item",
    severity: "high",
    weight: 18,
    patterns: [
      /\b(deposit|50%|half now|half up ?front|pay (a )?(small )?deposit|secure (it|the item)|holding fee|booking fee)\b/i,
      /\b(full payment|pay (me )?(first|before)|payment before (delivery|dispatch|shipping))\b/i,
    ],
    why: "Deposit-first is the core mechanic of social-commerce fraud. Once the deposit clears, the seller has no reason to deliver.",
    advice: "Refuse deposits. Offer cash on collection or card checkout with a chargeback right.",
  },
  {
    id: "fake-fees",
    title: "Extra fees appeared after the price was agreed",
    severity: "high",
    weight: 20,
    patterns: [
      /\b(clearing fee|customs fee|release fee|insurance fee|courier fee|delivery fee|driver fee|packaging fee|storage fee)\b/i,
      /\b(pay (the )?(courier|driver|agent)|payment (is )?(held|pending) until)\b/i,
    ],
    why: "A second payment to 'release' goods is the advance-fee scam. The first payment was the bait; this one is the profit.",
    advice: "Never pay a fee to receive something you already paid for. Walk away.",
  },
  {
    id: "urgency",
    title: "Artificial urgency is being used to stop you checking",
    severity: "high",
    weight: 12,
    patterns: [
      /\b(today only|ends tonight|last one|last (piece|unit)|only \d+ left|hurry|right now|immediately|now now|before (today|tomorrow|5|6)|limited (stock|time)|sale ends)\b/i,
      /\b(other (buyer|client|customer)s? (are|is) (interested|waiting|coming)|someone else wants)\b/i,
    ],
    why: "Urgency is engineered to prevent you from asking a friend, checking reviews or waiting for a video call.",
    advice: "Treat a deadline as a red flag. A real seller with stock will still have it tomorrow.",
  },
  {
    id: "no-live-proof",
    title: "Live or custom proof of stock is being avoided",
    severity: "critical",
    weight: 22,
    patterns: [
      /\b(can'?t (do|make) (a )?video|video (call )?(is )?not (possible|allowed)|camera (is )?(broken|not working)|shop (is )?closed|no time for (a )?video|voice notes? only|I'?m with a client)\b/i,
      /\b(why do you need (a )?video|trust me|don'?t you trust)\b/i,
    ],
    why: "A seller with real stock can film it. Refusing a live video, or a video with your name and today's date, usually means the stock is not theirs.",
    advice: "Ask for one continuous video showing your name, today's date and the item. No cuts, no old clips.",
  },
  {
    id: "off-platform",
    title: "They are moving the deal off the platform or to a private channel",
    severity: "medium",
    weight: 10,
    patterns: [
      /\b(whats ?app me|dm me|inbox me|telegram|signal|let'?s (chat|talk) (on|in) (whats|dm|private)|private chat)\b/i,
      /\b(delete (this|the) (chat|messages)|don'?t (post|comment) (here|publicly))\b/i,
    ],
    why: "Off-platform moves strip away marketplace records, ratings and dispute tools, and make the account harder to trace.",
    advice: "Keep the conversation on the platform until you have paid and received the item.",
  },
  {
    id: "identity-churn",
    title: "The account, number or identity keeps changing",
    severity: "high",
    weight: 16,
    patterns: [
      /\b(new (account|page|number)|old (account|page) (was )?(hacked|banned|blocked|deleted)|page was hacked|this is my (new|other) number|account got (banned|restricted))\b/i,
      /\b(use my (other|personal) (number|account)|different bank account|account (details )?(changed|updated))\b/i,
    ],
    why: "Account churn is how scammers reset their history after reports. A legitimate business does not lose its page every few weeks.",
    advice: "Ask why the account changed and search the old handle for reports before paying.",
  },
  {
    id: "too-good-price",
    title: "The price is far below what the item can cost",
    severity: "high",
    weight: 14,
    patterns: [
      /\b(r\s?\d{2,4}\s?(for|only)|giveaway|free (wig|unit|bundle)|lucky (winner|draw)|clearance|discount \d{2,}|half price|below cost)\b/i,
    ],
    why: "A price far below market is the oldest hook in the book. It works because the item is never delivered.",
    advice: "Compare three real sellers for the same spec. If the gap is 40%+, assume the item does not exist until proven live.",
  },
  {
    id: "fake-social-proof",
    title: "Trust is being asserted rather than demonstrated",
    severity: "medium",
    weight: 8,
    patterns: [
      /\b(100% legit|trusted (seller|vendor)|verified (seller|business)|many (happy )?customers|check my (highlights|reviews|status)|screenshots? (of|from) (reviews|customers))\b/i,
      /\b(I'?ve been (selling|in business) for \d+ years|my (customers|clients) (love|trust) me)\b/i,
    ],
    why: "Screenshots and badges are trivially faked. Verification only counts when it comes from the platform or a registry you checked yourself.",
    advice: "Ask for the CIPC/company number and a customer you can contact directly. Check the platform badge yourself.",
  },
  {
    id: "no-walkins",
    title: "Collection or walk-in viewing is refused",
    severity: "high",
    weight: 14,
    patterns: [
      /\b(no walk[- ]?ins?|no collections?|collection (is )?not allowed|we (don'?t|do not) (allow|do) (walk[- ]?ins?|collections?|viewings?)|online only|delivery only)\b/i,
    ],
    why: "If you cannot collect in person or send your own courier, you cannot verify that the item exists. Deposit-first furniture and car scams rely on this.",
    advice: "Insist on collection or a live walkthrough from the street to the item. A real warehouse can be shown.",
  },
  {
    id: "fake-address",
    title: "The address or warehouse does not check out",
    severity: "high",
    weight: 16,
    patterns: [
      /\b(address (is )?(fake|wrong|not real)|no such address|address (doesn'?t|does not) exist|warehouse (doesn'?t|does not) exist|the (shop|store|warehouse) is not there)\b/i,
      /\b(same address as (the )?bio|address (is )?just a (house|residential))\b/i,
    ],
    why: "Fake furniture and car pages routinely give an address that is a residential house, an empty plot or a building that has never heard of them.",
    advice: "Put the address in Maps, ask for a live video at the gate, and check the business name with the body corporate or neighbours.",
  },
  {
    id: "fake-review-screens",
    title: "Trust is being carried by review screenshots",
    severity: "medium",
    weight: 9,
    patterns: [
      /\b(screenshots? of (reviews|happy customers)|i('?ll| will) send (you )?(screenshots?|reviews)|check my (reviews|highlights)|fake reviews?)\b/i,
    ],
    why: "Review screenshots are trivial to fabricate or borrow. Independent reviews live on a platform the seller does not control.",
    advice: "Ask for the platform listing where the reviews are hosted, then open it yourself. Search the business name outside its own page.",
  },
  {
    id: "follower-proof",
    title: "Follower count is being used as proof of legitimacy",
    severity: "medium",
    weight: 8,
    patterns: [
      /\b(look at my followers|i have \d+(\.\d+)?\s?k? followers|my followers (can|will) confirm|\d+k followers (can'?t|don'?t|wouldn'?t) (scam|lie|be fake))\b/i,
    ],
    why: "Followers and likes are purchasable. South African victims repeatedly report 100k-follower pages that still took deposits and blocked them.",
    advice: "Ignore follower count. Check account age, following ratio, comment quality and whether the comments predate the last two weeks.",
  },
  {
    id: "pay-before-release",
    title: "Payment is demanded before a driver or depot will release the goods",
    severity: "high",
    weight: 18,
    patterns: [
      /\b(pay (the )?(driver|courier|transport|station|release) fee|transport (union )?(rules|regulations)|before (they )?release (the )?(goods|item|parcel)|release (the )?(goods|item|parcel) (after|once|when)|pay (at|to) the (station|depot))\b/i,
    ],
    why: "This is the advance-fee variant used in furniture and car scams: a second payment or a station payment is invented after the price is agreed.",
    advice: "Do not pay anyone to release goods you already paid for. Pay the seller on delivery, in person, or not at all.",
  },
  {
    id: "reused-invoice",
    title: "The invoice or reference number looks recycled across pages",
    severity: "high",
    weight: 15,
    patterns: [
      /\b(same (invoice|reference|ref number|cell number)|our (other|new) (page|account)|we (changed|renamed) (our )?(page|name)|this is our new page)\b/i,
    ],
    why: "One scam network runs several 'different' furniture brands with the same invoice footer, cell number and company reference. Reuse is a network signal, stronger than any single page.",
    advice: "Save the invoice, cell number and payment reference. Search each one; if they appear under another brand, treat the whole cluster as one operation.",
  },
  {
    id: "personal-data",
    title: "They are collecting identity documents or personal data",
    severity: "high",
    weight: 18,
    patterns: [
      /\b(send (me )?(your )?(id|passport|selfie|proof of address|bank statement|salary slip))\b/i,
      /\b(for (verification|kyc|clearance)|popia (requires|needs))\b/i,
    ],
    why: "A hair, furniture or car seller does not need your ID to sell you something. This is identity-theft or loan-fraud setup.",
    advice: "Do not send identity documents. A legitimate retailer only needs a delivery address and payment.",
  },
  {
    id: "threats",
    title: "The tone turned threatening after payment",
    severity: "critical",
    weight: 28,
    patterns: [
      /\b(you will (see|regret)|I know where you live|I'?ll (find|expose|ruin) you|don'?t (test|try) me|I have your (address|details|number))\b/i,
    ],
    why: "Threats after payment are intimidation to stop you reporting. The money is already gone; compliance only increases the loss.",
    advice: "Stop responding, screenshot everything, report to the platform and open a SAPS case. Do not pay again.",
  },
];

const POSITIVE_RULES: Array<{ id: string; title: string; detail: string; patterns: RegExp[] }> = [
  {
    id: "card-checkout",
    title: "Card checkout or a payment provider is offered",
    detail: "Card rails give you a chargeback right. This is the single strongest payment-side signal.",
    patterns: [/\b(payfast|paystack|yoco|peach|ozow|snapscan|card (payment|checkout)|secure checkout|credit card)\b/i],
  },
  {
    id: "invoice",
    title: "A proper invoice or order number is used",
    detail: "Invoices with a business name, VAT number and order reference create a paper trail.",
    patterns: [/\b(invoice|order (number|reference)|vat (number|no)|tax invoice|receipt)\b/i],
  },
  {
    id: "company-reg",
    title: "A company registration is provided",
    detail: "A CIPC/company number can be checked independently. Ask for it and verify it yourself.",
    patterns: [/\b(cipc|company (registration|reg)|reg(istration)? number|pty ltd)\b/i],
  },
  {
    id: "inspection",
    title: "Inspection or cash on delivery is allowed",
    detail: "Seeing the item before paying removes most of the risk.",
    patterns: [/\b(cash on delivery|cod|inspect(ion)? (welcome|allowed)|view(ing)? (the )?(item|car|unit)|collect(ion)? in person|meet (at|in) (the )?(shop|store|office))\b/i],
  },
  {
    id: "live-video",
    title: "Live video proof was offered",
    detail: "A seller who can film the item live is far more likely to hold real stock.",
    patterns: [/\b(video call|live video|face ?time|whatsapp video|i'?ll send (you )?a video now)\b/i],
  },
  {
    id: "refund-policy",
    title: "A returns or refund policy is stated",
    detail: "A written policy is not a guarantee, but it is a sign of a business that expects repeat customers.",
    patterns: [/\b(refund policy|returns? policy|money[- ]back|exchange within \d+ days)\b/i],
  },
];

const TACTIC_MAP: Record<string, string> = {
  "otp-request": "Account takeover",
  "irreversible-payment": "Irreversible rails",
  "upfront-deposit": "Deposit-first",
  "fake-fees": "Advance-fee",
  urgency: "Urgency pressure",
  "no-live-proof": "Stock they cannot show",
  "off-platform": "Off-platform isolation",
  "identity-churn": "Identity churn",
  "too-good-price": "Too-good-to-be-true pricing",
  "fake-social-proof": "Manufactured trust",
  "no-walkins": "No verifiable premises",
  "fake-address": "Fake address",
  "fake-review-screens": "Borrowed reviews",
  "follower-proof": "Follower-count theatre",
  "pay-before-release": "Release-fee trap",
  "reused-invoice": "Recycled identity",
  "personal-data": "Identity harvesting",
  threats: "Post-payment intimidation",
};

function evidenceFor(text: string, patterns: RegExp[], max = 2): string[] {
  const hits: string[] = [];
  for (const pattern of patterns) {
    const flags = pattern.flags.includes("g") ? pattern.flags : `${pattern.flags}g`;
    const global = new RegExp(pattern.source, flags);
    let match: RegExpExecArray | null;
    while ((match = global.exec(text)) && hits.length < max) {
      const start = Math.max(0, match.index - 60);
      const end = Math.min(text.length, match.index + match[0].length + 60);
      const snippet = text
        .slice(start, end)
        .replace(/\s+/g, " ")
        .trim();
      if (!hits.some((hit) => hit.toLowerCase() === snippet.toLowerCase())) {
        hits.push(`${start > 0 ? "…" : ""}${snippet}${end < text.length ? "…" : ""}`);
      }
      if (match[0].length === 0) global.lastIndex += 1;
    }
  }
  return hits;
}

export function analyzeConversation(raw: string): ConversationResult {
  const text = raw.slice(0, 30_000).replace(/\r\n/g, "\n");
  const findings: RuleFinding[] = [];

  for (const rule of RULES) {
    const evidence = evidenceFor(text, rule.patterns);
    if (evidence.length === 0) continue;
    findings.push({
      id: rule.id,
      title: rule.title,
      severity: rule.severity,
      weight: rule.weight,
      evidence,
      why: rule.why,
      advice: rule.advice,
    });
  }

  const positives: ConversationPositive[] = [];
  for (const rule of POSITIVE_RULES) {
    if (evidenceFor(text, rule.patterns, 1).length > 0) {
      positives.push({ title: rule.title, detail: rule.detail });
    }
  }

  findings.sort((a, b) => b.weight - a.weight);

  const messageLines = text.split("\n").filter((line) => line.trim().length > 0).length;
  const links = (text.match(/https?:\/\/|www\./gi) || []).length;
  const amounts = (text.match(/\b(?:r|zar|\$|usd)\s?\d[\d\s,.]*/gi) || []).length;

  const rawPoints = findings.reduce((total, finding) => total + finding.weight, 0);
  // Positives can shave risk, but never cancel a critical finding entirely.
  const positiveRelief = Math.min(18, positives.length * 5);
  const risk = Math.max(0, Math.min(100, 14 + rawPoints - positiveRelief));

  const verdict: ConversationVerdict =
    risk >= 75 ? "critical" : risk >= 50 ? "high" : risk >= 25 ? "caution" : "low";

  const criticalCount = findings.filter((finding) => finding.severity === "critical").length;
  const confidence = Math.min(
    96,
    24 +
      Math.min(20, Math.floor(messageLines / 4)) +
      Math.min(30, findings.length * 6) +
      Math.min(16, criticalCount * 8) +
      Math.min(10, positives.length * 3),
  );

  const tactics = Array.from(
    new Set(findings.map((finding) => TACTIC_MAP[finding.id]).filter(Boolean)),
  );

  const summary =
    findings.length === 0
      ? "This thread does not contain the usual pressure, payment or proof signals. That is a good sign, not a guarantee — the seller still has to prove they hold the item."
      : `${findings.length} pattern${findings.length === 1 ? "" : "s"} found, led by ${findings[0].title.toLowerCase()}. ${
          verdict === "critical"
            ? "This reads like a prepared scam script."
            : verdict === "high"
              ? "The sequence matches known deposit scams closely."
              : "There are real warning signs, but not a complete scam pattern yet."
        }`;

  const nextSteps =
    verdict === "low"
      ? [
          "Ask for a live video showing your name, today's date and the item in one take.",
          "Pay by card or cash on inspection. Never pay an EFT deposit to an individual.",
          "Run the handle through the seller check for stolen content and community reports.",
        ]
      : [
          "Do not send any money, deposit or 'release fee'.",
          "Ask for a live video with your name and today's date, then reverse-search a screenshot.",
          "Offer card checkout or cash on collection. A refusal confirms the pattern.",
          "Report the account on the platform and file a report here so the next buyer sees it.",
        ];

  return {
    risk,
    verdict,
    confidence,
    findings: findings.map(({ weight: _weight, ...rest }) => rest),
    positives,
    tactics,
    summary,
    nextSteps,
    stats: { messages: messageLines, characters: text.length, links, amounts },
  };
}
