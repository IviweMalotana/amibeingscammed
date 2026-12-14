export interface PlaybookEntry {
  id: string;
  title: string;
  tagline: string;
  stage: string;
  howItWorks: string;
  signs: string[];
  counter: string[];
}

export const SCAM_STAGES = [
  {
    step: "01",
    title: "The hook",
    body: "Stolen videos. Real wigs, real creators, wrong country. The content looks expensive because it is — it belongs to somebody else.",
  },
  {
    step: "02",
    title: "The trust layer",
    body: "Bought followers, generic emoji comments, fake review screenshots and a page name that sounds like a boutique.",
  },
  {
    step: "03",
    title: "The urgency",
    body: "'Last one', 'pay today', 'sale ends tonight'. The goal is to stop you from checking with anyone who has bought before.",
  },
  {
    step: "04",
    title: "The payment",
    body: "EFT, eWallet, Cash Send or a 'courier fee'. Anything that leaves your account instantly and cannot be reversed.",
  },
  {
    step: "05",
    title: "The disappearance",
    body: "The page is renamed or deleted. The number stops working. The bank account is a mule that was opened for this campaign.",
  },
];

export const PLAYBOOK: PlaybookEntry[] = [
  {
    id: "stolen-reel",
    title: "The stolen reel",
    tagline: "A real vendor's content, republished as a local business.",
    stage: "The hook",
    howItWorks:
      "A scammer downloads videos from a legitimate hair vendor in the US, UK, Nigeria or China. They re-upload the clips with a South African-sounding page name, sometimes crop out or keep the original watermark, and caption them as their own stock. The stock, the shop and often the person in the video do not exist locally.",
    signs: [
      "The creator's accent, plugs, street signs or currency don't match South Africa.",
      "Videos have a faint watermark, a foreign username, or a second repost overlay.",
      "The page has no photos of the owner, the team, the shop or a dispatch table.",
      "The same clip appears on a larger account in another country after a reverse-image search.",
    ],
    counter: [
      "Screenshot the video and run it through Yandex and Google Lens before paying.",
      "Ask for a live video where they say your name and show today's date next to the unit.",
      "Search the exact video caption on TikTok and see who posted it first.",
    ],
  },
  {
    id: "deposit-vanish",
    title: "The deposit vanish",
    tagline: "A small deposit feels reasonable. That is the point.",
    stage: "The payment",
    howItWorks:
      "The seller asks for a 30–50% deposit to 'secure' the wig. The amount is low enough that you take the risk, and high enough to be worth the scammer's time. Once the deposit clears, replies slow down, then stop, and the page is eventually renamed or removed.",
    signs: [
      "Deposit is requested before you have seen a live video of the exact unit.",
      "The account holder's name differs from the business name.",
      "They resist a card checkout or any traceable payment method.",
      "No invoice, order number or written delivery date is provided.",
    ],
    counter: [
      "Never pay a deposit before live video proof of the specific unit.",
      "Get an invoice with the business name, address and delivery date.",
      "Pay by card or a platform with buyer protection wherever possible.",
    ],
  },
  {
    id: "courier-fee",
    title: "The courier / customs release fee",
    tagline: "The item is 'at the courier'. Pay again to release it.",
    stage: "The payment",
    howItWorks:
      "After the first payment, the buyer is told the parcel is held and needs a customs, clearance, insurance or release fee. Fake courier screenshots and WhatsApp 'agents' are used to apply pressure. Every additional payment is invented; there is no parcel.",
    signs: [
      "A new fee appears after payment that was never in the original price.",
      "The 'courier' contacts you on WhatsApp from a normal mobile number.",
      "You are told the fee is refundable once the parcel is released.",
      "Payment is requested to a different account or eWallet number.",
    ],
    counter: [
      "Stop paying and ask for the courier's tracking number and company name.",
      "Call the courier company directly on its published number — not a link sent in chat.",
      "Report the number and account to your bank and SAPS immediately.",
    ],
  },
  {
    id: "fake-pop",
    title: "The fake proof of payment",
    tagline: "A screenshot is not money in the bank.",
    stage: "The trust layer",
    howItWorks:
      "Scammers send realistic-looking proof-of-payment screenshots to 'confirm' a payment, or accept your proof of payment and then claim it did not reflect. In both directions, the screenshot is generated or edited. The bank balance is the only source of truth.",
    signs: [
      "A payment confirmation is sent as an image or PDF, not a bank notification.",
      "The seller refuses to wait for your bank to clear the funds.",
      "They ask you to release goods or pay a fee before the money reflects.",
      "The confirmation has odd fonts, missing reference numbers or a fake bank logo.",
    ],
    counter: [
      "Open your own banking app and confirm the money is there.",
      "Never accept a screenshot as proof of payment from a buyer or a courier.",
      "For high-value orders, use an escrow or card checkout instead of EFT.",
    ],
  },
  {
    id: "ewallet-only",
    title: "eWallet and Cash Send only",
    tagline: "The payment rail is chosen because it cannot be reversed.",
    stage: "The payment",
    howItWorks:
      "The seller insists on eWallet, Cash Send, Money Market or crypto instead of a card checkout. These rails are fast, often require only a phone number, and offer no chargeback. Recovery is close to impossible once the cash is collected.",
    signs: [
      "No card, PayFast, Yoco, Ozow or PayPal option is offered.",
      "You are asked to send money to a phone number rather than a bank account.",
      "The seller refuses to share the registered account name.",
      "A discount is offered for paying via eWallet.",
    ],
    counter: [
      "Insist on a card or provider checkout link tied to the business.",
      "If you must use EFT, verify the account name against a CIPC registration.",
      "Treat any request for eWallet or crypto as a stop sign.",
    ],
  },
  {
    id: "giveaway-fee",
    title: "The giveaway 'admin fee'",
    tagline: "You won. You just need to pay to receive it.",
    stage: "The hook",
    howItWorks:
      "A page announces a giveaway of a premium wig. Winners are told to pay a small admin, delivery or activation fee. The prize does not exist. Variations ask for the fee to be paid to a 'sponsor' or via eWallet within a short window.",
    signs: [
      "You are told you won a competition you never entered, or entered on a different page.",
      "A fee is required before the prize can be released.",
      "The page is new and the giveaway post has suspiciously generic comments.",
      "They ask for your ID or banking details to 'process the prize'.",
    ],
    counter: [
      "A legitimate giveaway never requires an upfront payment.",
      "Check whether the giveaway was announced on the brand's verified account.",
      "Never share ID or banking details to claim a prize.",
    ],
  },
  {
    id: "renamed-page",
    title: "The renamed page",
    tagline: "Old followers, new business, no reputation at stake.",
    stage: "The trust layer",
    howItWorks:
      "Scammers buy or take over an existing page, delete its history, and rename it as a hair vendor. The follower count looks established, but the content and comments don't match. After a scam run, the page is renamed again and the cycle repeats.",
    signs: [
      "The page name and handle don't match older tagged posts or mentions.",
      "Comments from before the rebrand refer to a different business.",
      "The earliest posts are much older or unrelated to hair.",
      "The follower count is high but engagement per post is very low.",
    ],
    counter: [
      "Check tagged photos and mentions, not just the grid.",
      "Search the handle and old page name on Google and X.",
      "Ask for a live video and a business registration before paying.",
    ],
  },
  {
    id: "bait-price",
    title: "The too-good price",
    tagline: "A R6 000 unit for R1 800 is not a discount. It's bait.",
    stage: "The hook",
    howItWorks:
      "Premium human-hair wigs have a real floor price. Scammers advertise a specification at a fraction of the market, then either never ship, ship a cheap synthetic substitute, or demand extra fees before dispatch. The low price is engineered to override your judgement.",
    signs: [
      "The price is 40% or more below three established sellers for the same spec.",
      "The seller cannot explain the origin or exact specification of the hair.",
      "The 'sale' has no end date and is repeated every week.",
      "Reviews show a different, cheaper product than the listing.",
    ],
    counter: [
      "Price the exact specification (length, density, lace type) at three reputable sellers.",
      "Ask for the hair origin, factory name and a close-up live video.",
      "Walk away if the seller cannot explain why the price is so low.",
    ],
  },
  {
    id: "mule-account",
    title: "The 'pay my cousin' account",
    tagline: "A third-party account breaks the paper trail.",
    stage: "The payment",
    howItWorks:
      "The business name is polished, but payment is requested into an unrelated personal account — a cousin, a driver, a 'company account' with a different name. These are often mule accounts opened by someone else, which makes tracing and recovery much harder.",
    signs: [
      "The account holder name has no relation to the business.",
      "You are given two or three different accounts during the conversation.",
      "The seller refuses to send a bank confirmation letter or invoice.",
      "The account is at a different bank from the one advertised.",
    ],
    counter: [
      "Only pay into an account in the exact registered business name.",
      "Ask for a CIPC registration and compare the entity name to the account.",
      "Keep screenshots of the account details and the chat.",
    ],
  },
  {
    id: "lookalike-site",
    title: "The lookalike store",
    tagline: "A copy of a real store, with a different payment link.",
    stage: "The payment",
    howItWorks:
      "A new domain copies the design, product photos and copy of an established SA hair store. Prices are lower and the checkout is either a manual EFT page or a payment link that does not belong to the real business. The domain is often only weeks old.",
    signs: [
      "The domain is slightly misspelled or uses a different TLD from the real store.",
      "The site is a near-copy but the social links point elsewhere or are missing.",
      "Payment goes to a link or account that doesn't match the brand.",
      "The domain was registered very recently.",
    ],
    counter: [
      "Check the domain age and the social links before entering any details.",
      "Navigate to the store from its official Instagram bio, not a DM link.",
      "Pay only through the checkout on the official domain.",
    ],
  },
  {
    id: "no-live-video",
    title: "The live-video avoidance",
    tagline: "Every excuse not to show the stock is a data point.",
    stage: "The trust layer",
    howItWorks:
      "A seller with real stock can walk to the shelf and film it. A scammer cannot. Common excuses: the shop is closed, the camera is broken, the stock is at a different branch, or 'I'm with a client'. Voice notes, old videos and photos are offered instead.",
    signs: [
      "They refuse a live video call, even a 30-second one.",
      "They won't say your name or show a handwritten note with today's date.",
      "They only send pre-recorded videos that could come from anywhere.",
      "They insist you decide before the call can happen.",
    ],
    counter: [
      "Ask for a live video: your name, today's date, and the exact unit on camera.",
      "Ask them to show the label, the inside of the lace and the packaging.",
      "No live proof, no payment — no exceptions.",
    ],
  },
  {
    id: "id-harvesting",
    title: "ID and OTP harvesting",
    tagline: "The scam continues after your money is gone.",
    stage: "The disappearance",
    howItWorks:
      "Some operations collect ID copies, bank cards, OTPs or banking logins 'for delivery' or 'to process a refund'. The information is used to open mule accounts, take over accounts or apply for credit in the victim's name.",
    signs: [
      "You are asked for an OTP, PIN, password or banking login.",
      "They request a copy of your ID 'for the courier' or 'for FICA'.",
      "They ask you to install an app or share your screen.",
      "The request comes after a payment problem, when you are anxious.",
    ],
    counter: [
      "Never share an OTP, PIN or password with anyone — not even your bank.",
      "A courier needs an address and phone number, not your ID.",
      "If you shared details, call your bank and change your passwords immediately.",
    ],
  },
  {
    id: "fake-reviews",
    title: "Fake reviews and filtered comments",
    tagline: "Public proof can be bought, seeded or hidden.",
    stage: "The trust layer",
    howItWorks:
      "Scam pages seed comments from bought accounts, post fake WhatsApp review screenshots, and filter out complaints. The goal is to make the page look like it has a happy customer base while removing the people who would warn you.",
    signs: [
      "Comments are limited, disabled, or only emoji and 'dm me'.",
      "Reviews are all posted on the same day with generic names.",
      "Review screenshots have inconsistent fonts or are cropped oddly.",
      "Anyone asking a critical question is ignored or blocked.",
    ],
    counter: [
      "Ask to speak to a recent customer privately, then verify independently.",
      "Search the handle and phone number with the word 'scam' in quotes.",
      "Treat review screenshots as marketing, not evidence.",
    ],
  },
];
