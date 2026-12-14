import type { Category, Severity, Signal } from "./types";

export type ChecklistAnswer = "yes" | "no" | "unsure";

export interface ChecklistOption {
  points: number;
  severity: Severity;
  title: string;
  detail: string;
  advice?: string;
}

export interface ChecklistItem {
  id: string;
  category: Category;
  question: string;
  help: string;
  yes?: ChecklistOption;
  no?: ChecklistOption;
  unsure?: ChecklistOption;
}

/**
 * The seller interrogation. These are the questions a experienced fraud
 * investigator would ask a buyer over the phone. Each answer maps to a
 * weighted signal so the score updates live, client-side.
 */
export const CHECKLIST: ChecklistItem[] = [
  {
    id: "content_reuse",
    category: "content",
    question:
      "Do the videos or photos look like they were made by someone else — foreign accents, US/UK/Nigerian creators, watermarks, or content reposted from another page?",
    help:
      "Stolen content is the #1 hair-vendor scam. Scammers download reels from real foreign vendors, remove or keep the watermark, and re-upload them as their own. Look at the background, electricity plugs, street signs, currency in the video and the creator's accent.",
    yes: {
      points: 22,
      severity: "critical",
      title: "Content appears to be recycled from another creator",
      detail:
        "Videos that originate from a real vendor in another country are the core of the stolen-content scam. The seller may not own any stock at all.",
      advice:
        "Reverse-search a screenshot of the video. Ask for a live video with your name and today's date visible.",
    },
    unsure: {
      points: 5,
      severity: "low",
      title: "Content origin is unconfirmed",
      detail: "You were not able to establish whether the seller filmed the content themselves.",
      advice: "Use the reverse-image links in this report before paying anything.",
    },
  },
  {
    id: "same_content_elsewhere",
    category: "content",
    question:
      "Can you find the exact same videos on another account — especially one in another country?",
    help:
      "Screenshot the video, then use Yandex, Google Lens or Bing Visual Search. If the same clip appears on a US, UK, Nigerian or Chinese creator's page, you are almost certainly looking at a copycat.",
    yes: {
      points: 26,
      severity: "critical",
      title: "The same content exists on another account elsewhere",
      detail:
        "This is strong evidence of content laundering: a local page republishing a legitimate foreign creator's videos to look established.",
      advice:
        "Do not pay. Report the page to the platform and warn others in the comments or a community group.",
    },
  },
  {
    id: "no_live_proof",
    category: "behaviour",
    question:
      "Have they refused a live video call or a custom video (for example your name on paper next to the wig)?",
    help:
      "A real vendor with stock can walk to the shelf and film it. Scammers cannot, because the stock is not theirs. Excuses: 'the shop is closed', 'my camera is broken', 'I'm with a client', 'I only do voice notes'.",
    yes: {
      points: 20,
      severity: "critical",
      title: "Seller avoided live or custom proof of stock",
      detail:
        "Refusing a simple live video is one of the clearest behavioural red flags in deposit scams. It usually means there is no stock to show.",
      advice:
        "Insist on a live video where they say your name and show the exact unit. No live proof, no payment.",
    },
  },
  {
    id: "bank_name_mismatch",
    category: "payment",
    question: "Is the bank account name different from the business name or the page name?",
    help:
      "Ask for the account holder's name before paying. 'Pay my cousin', 'use my other account' or a name that has nothing to do with the business is how scammers distance themselves from the theft.",
    yes: {
      points: 18,
      severity: "high",
      title: "Bank account name does not match the business",
      detail:
        "Third-party or mismatched account names make recovery almost impossible and are common in marketplace fraud.",
      advice:
        "Only pay into an account in the exact registered business name. Screenshot the confirmation and keep the chat.",
    },
    no: {
      points: -6,
      severity: "positive",
      title: "Bank account name matches the business",
      detail: "The account holder name is consistent with the seller's trading name.",
    },
  },
  {
    id: "eft_only",
    category: "payment",
    question:
      "Do they only accept EFT, eWallet, Cash Send or crypto — with no card checkout or buyer protection?",
    help:
      "Direct transfers have no chargeback. Card checkout through PayFast, Yoco, Ozow, Peach, PayGate, Shopify Payments or a BNPL provider gives you a paper trail and a dispute process.",
    yes: {
      points: 14,
      severity: "high",
      title: "Payment is direct transfer only — no chargeback route",
      detail:
        "EFT-only is not proof of fraud, but it is how almost every hair-vendor scam gets paid. Once the money leaves your account, it is gone.",
      advice:
        "Ask for a card checkout link. If they refuse, treat the transaction as high risk and pay only what you can afford to lose.",
    },
    no: {
      points: -8,
      severity: "positive",
      title: "A card or buyer-protected checkout is available",
      detail: "Paying through a payment provider gives you a dispute and chargeback route.",
    },
  },
  {
    id: "extra_fees",
    category: "payment",
    question:
      "After you paid, did they ask for another fee — courier, customs, clearance, insurance or a 'release' fee?",
    help:
      "This is the classic second-payment scam. The first payment is small enough to feel acceptable; the 'release fee' is where they make their money. Legitimate couriers include delivery in the price or invoice you directly.",
    yes: {
      points: 24,
      severity: "critical",
      title: "A surprise fee was demanded after payment",
      detail:
        "Escalating fees after the first payment is a well-documented courier/customs scam pattern. Stop paying immediately.",
      advice:
        "Do not send another cent. Contact your bank, open a case with SAPS, and report the page.",
    },
  },
  {
    id: "price_too_low",
    category: "content",
    question:
      "Is the price 40% or more below what other reputable sellers charge for the same spec?",
    help:
      "A 13x4 HD lace frontal or a full human-hair wig has a floor price. If someone offers a R6 000 wig for R1 800, the 'discount' is the bait. Compare three established SA sellers for the same specification.",
    yes: {
      points: 12,
      severity: "high",
      title: "Pricing is far below the market for the specification",
      detail:
        "Prices that are too good to be true are the hook. Scammers do not need a margin because they never ship.",
      advice: "Compare the exact spec with three established sellers before paying a deposit.",
    },
  },
  {
    id: "new_account",
    category: "identity",
    question:
      "Does the page look new or recycled — few posts, follows thousands of accounts, renamed, or only 'restock' posts?",
    help:
      "Check the earliest post date, the follower/following ratio, tagged photos and whether the page name has changed. Scammers often buy or rename old pages to inherit followers.",
    yes: {
      points: 10,
      severity: "medium",
      title: "Account history looks thin or recycled",
      detail:
        "New or repurposed pages have little reputation at stake and are cheap to abandon after a scam.",
      advice: "Ask when the business started and request older customer references you can contact.",
    },
  },
  {
    id: "comments_limited",
    category: "social",
    question: "Are comments disabled, filtered, or only generic emoji comments?",
    help:
      "Real sellers get questions and complaints in public. Scammers filter comments, hide negative ones and seed generic praise ('😍😍', 'dm me') from bought accounts.",
    yes: {
      points: 7,
      severity: "medium",
      title: "Public comments are restricted or look artificial",
      detail:
        "Comment filtering hides victims and removes the main public warning system buyers rely on social platforms.",
      advice: "Search the handle on Google and X, and check scam-warning groups before paying.",
    },
  },
  {
    id: "pressure",
    category: "behaviour",
    question:
      "Are they pressuring you with 'last one', 'pay today', countdowns or 'many buyers waiting'?",
    help:
      "Urgency is engineered to stop you from checking. A legitimate business can hold an item for a deposit or send more photos tomorrow.",
    yes: {
      points: 6,
      severity: "medium",
      title: "High-pressure sales tactics were used",
      detail: "Artificial scarcity is designed to short-circuit verification and due diligence.",
      advice: "Walk away for 24 hours. Real stock will still be there tomorrow.",
    },
  },
  {
    id: "id_request",
    category: "behaviour",
    question:
      "Did they ask for your ID, bank card, OTP or banking login 'for delivery' or 'to process a refund'?",
    help:
      "No courier needs your OTP or banking login. ID copies are used for identity theft and to open mule accounts. Never share an OTP, PIN or password with anyone.",
    yes: {
      points: 22,
      severity: "critical",
      title: "Sensitive personal information was requested",
      detail:
        "Requests for OTPs, card details or banking logins are never legitimate. This is identity theft or account takeover.",
      advice:
        "Stop contact. If you shared an OTP or login, call your bank immediately and change your passwords.",
    },
  },
  {
    id: "scam_comments",
    category: "community",
    question: "Did you find 'scam' warnings, complaints or reports about them elsewhere?",
    help:
      "Search the exact handle, phone number and bank account name in quotes on Google, Facebook groups and TikTok. Scammers change names often, so also search the content.",
    yes: {
      points: 26,
      severity: "critical",
      title: "Existing scam warnings were found",
      detail:
        "Independent complaints are among the strongest signals available. One credible report changes the risk profile completely.",
      advice: "Do not pay. Add your evidence to the report so the next buyer sees it.",
    },
  },
  {
    id: "video_call_done",
    category: "behaviour",
    question:
      "Did they do a live video call showing the actual stock and say your name on camera?",
    help:
      "This is the single best test. Ask them to show the wig from different angles, hold a piece of paper with your name, and show the label. Record the call.",
    yes: {
      points: -12,
      severity: "positive",
      title: "Live video proof of stock was provided",
      detail:
        "A live, custom video is difficult to fake and materially lowers the risk that the stock is stolen content.",
      advice: "Save the recording. It helps if you need to open a case later.",
    },
  },
  {
    id: "verified_business",
    category: "identity",
    question:
      "Did you independently verify a CIPC registration, physical address, and that the bank account name matches the business?",
    help:
      "Ask for the CIPC registration number and check it. Search the address on Google Maps. Compare the bank account name with the registered entity. Scammers rely on buyers never doing this.",
    yes: {
      points: -14,
      severity: "positive",
      title: "Business identity was independently verified",
      detail:
        "A matching registration, physical address and bank account make impersonation much less likely.",
      advice: "Keep copies of the registration and the payment confirmation.",
    },
  },
  {
    id: "protected_payment",
    category: "payment",
    question:
      "Are you paying through a card checkout or a platform with buyer protection (not a direct transfer)?",
    help:
      "PayPal Goods & Services, a card checkout, or a BNPL provider can reverse a fraudulent charge. A direct EFT cannot.",
    yes: {
      points: -10,
      severity: "positive",
      title: "Payment has buyer protection",
      detail:
        "A protected payment rail gives you a realistic recovery path if the goods never arrive.",
      advice: "Keep the order confirmation and pay the full amount through the protected rail.",
    },
  },
];

export function signalFromAnswer(item: ChecklistItem, answer: ChecklistAnswer): Signal | null {
  const option = item[answer];
  if (!option || option.points === 0) return null;
  return {
    id: `checklist:${item.id}`,
    category: item.category,
    severity: option.severity,
    title: option.title,
    detail: option.detail,
    evidence: `You answered “${answer === "yes" ? "Yes" : answer === "no" ? "No" : "Not sure"}” to: ${item.question}`,
    source: "checklist",
    advice: option.advice,
    points: option.points,
  };
}
