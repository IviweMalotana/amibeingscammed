export type Platform = "instagram" | "tiktok" | "facebook" | "website" | "unknown";

export interface NormalizedInput {
  raw: string;
  platform: Platform;
  handle?: string;
  url?: string;
  domain?: string;
  phone?: string;
  siteHint?: string;
}

export type Category =
  | "identity"
  | "content"
  | "payment"
  | "website"
  | "social"
  | "behaviour"
  | "community";

export type Severity = "critical" | "high" | "medium" | "low" | "positive" | "info";

export type SignalSource = "auto" | "checklist" | "community";

export interface Signal {
  id: string;
  category: Category;
  severity: Severity;
  title: string;
  detail: string;
  evidence?: string;
  source: SignalSource;
  advice?: string;
  /** Only used by checklist items; allows client-side recalculation. */
  points?: number;
}

export interface ProfileSummary {
  platform: Platform;
  handle: string;
  url: string;
  displayName?: string;
  bio?: string;
  avatar?: string;
  followers?: number;
  following?: number;
  posts?: number;
  verified?: boolean;
  createdAt?: string;
  region?: string;
  externalUrl?: string;
  fetched: boolean;
  note?: string;
}

export interface WebsiteSummary {
  url: string;
  finalUrl: string;
  status: number;
  title?: string;
  description?: string;
  textExcerpt?: string;
  https: boolean;
  server?: string;
  generator?: string;
  paymentProviders: string[];
  cardCheckout: boolean;
  eftOnly: boolean;
  ewalletOnly: boolean;
  returnsPolicy: boolean;
  refundPolicy: boolean;
  physicalAddress: boolean;
  companyReg?: string;
  vatNumber?: string;
  emails: string[];
  phones: string[];
  whatsapp?: string;
  socials: string[];
  prices: number[];
  foreignCurrency: string[];
  foreignPhoneCodes: string[];
  foreignScript: boolean;
  urgencyLanguage: boolean;
  noRefunds: boolean;
  depositRequested: boolean;
  productCount: number;
  platform?: string;
  fetched: boolean;
  note?: string;
}

export interface DomainSummary {
  domain: string;
  createdAt?: string;
  ageDays?: number;
  registrar?: string;
  expires?: string;
  nameservers: string[];
  aRecords: string[];
  mxRecords: string[];
  hasSpf: boolean;
  hasDmarc: boolean;
  certIssuer?: string;
  certValidFrom?: string;
  certValidTo?: string;
  registrationSource?: "rdap" | "crt.sh";
  fetched: boolean;
  notes: string[];
}

export type Verdict = "low" | "caution" | "high" | "critical" | "unproven";

export interface ScoreBreakdown {
  /** 0 = few red flags, 100 = overwhelming evidence of fraud risk. */
  risk: number;
  points: number;
  positives: number;
  verdict: Verdict;
  confidence: number;
  strongest: string[];
}

export interface ReverseSearchLink {
  label: string;
  url: string;
  hint: string;
}

export interface MediaSummary {
  thumbnail?: string;
  reverseSearch: ReverseSearchLink[];
  note: string;
}

export interface ScanMeta {
  startedAt: string;
  durationMs: number;
  sourcesOk: string[];
  sourcesFailed: string[];
  version: string;
}

export interface DeepPostSummary {
  url: string;
  caption: string;
  thumbnail?: string;
  likes?: number;
  comments?: number;
  shares?: number;
  createdAt?: string;
}

export interface DeepCommentSummary {
  text: string;
  likes: number;
  user?: string;
  isAuthor?: boolean;
}

export interface DeepImageNote {
  postUrl: string;
  product?: string;
  scene?: string;
  onScreenText?: string;
  redFlags: string[];
  greenFlags: string[];
  error?: string;
}

export interface DeepSummary {
  platform: "tiktok" | "instagram";
  postsReviewed: number;
  commentsReviewed: number;
  posts: DeepPostSummary[];
  topComments: DeepCommentSummary[];
  phoneNumbers: string[];
  categories: string[];
  priceClaims: string[];
  imageNotes: DeepImageNote[];
  note: string;
}

export interface ScanResult {
  id: string;
  input: NormalizedInput;
  signals: Signal[];
  score: ScoreBreakdown;
  profile?: ProfileSummary;
  website?: WebsiteSummary;
  domain?: DomainSummary;
  media?: MediaSummary;
  deep?: DeepSummary;
  meta: ScanMeta;
}

export interface ReportEntry {
  id: string;
  createdAt: string;
  platform: Platform;
  handle: string;
  domain?: string;
  amount?: string;
  story: string;
  /** Contact number the seller used, normalised to digits at write time. */
  phone?: string;
  /** Invoice/order/payment reference the seller used. */
  paymentRef?: string;
  /** EFT, eWallet, Cash Send, card, crypto, etc. */
  paymentMethod?: string;
  /** Other handles or page names the same seller used. */
  aliases?: string[];
  /** Links to screenshots, invoices or public posts (not uploaded files yet). */
  evidenceLinks?: string[];
  status?: "reported" | "under_review" | "cleared";
}

export interface ClaimEntry {
  id: string;
  createdAt: string;
  handle: string;
  email: string;
  businessName: string;
  registration?: string;
  evidence: string;
  status: "open" | "reviewing" | "resolved";
  reportId?: string;
}

export interface FeedbackEntry {
  id: string;
  createdAt: string;
  scanId: string;
  target: string;
  outcome: "lost_money" | "bought_fine" | "still_unsure";
  note?: string;
  riskScore: number;
}
