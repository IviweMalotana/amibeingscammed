import { promises as fs } from "node:fs";
import path from "node:path";
import type { ClaimEntry, FeedbackEntry, Platform, ReportEntry } from "./types";

const REPORTS_FILE = process.env.REPORTS_FILE || path.join(process.cwd(), "data", "reports.json");
const FEEDBACK_FILE = process.env.FEEDBACK_FILE || path.join(process.cwd(), "data", "feedback.json");
const CLAIMS_FILE = process.env.CLAIMS_FILE || path.join(process.cwd(), "data", "claims.json");

interface MemoryStore {
  reports?: ReportEntry[];
  feedback?: FeedbackEntry[];
  claims?: ClaimEntry[];
}

const globalStore = globalThis as typeof globalThis & { __aibsStore?: MemoryStore };
globalStore.__aibsStore ??= {};

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    const raw = await fs.readFile(file, "utf8");
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeJson<T>(file: string, value: T): Promise<boolean> {
  try {
    await fs.mkdir(path.dirname(file), { recursive: true });
    await fs.writeFile(file, JSON.stringify(value, null, 2), "utf8");
    return true;
  } catch {
    return false;
  }
}

export function normalizeHandle(value: string): string {
  return value.trim().replace(/^@/, "").toLowerCase();
}

export async function listReports(): Promise<ReportEntry[]> {
  if (globalStore.__aibsStore?.reports) return globalStore.__aibsStore.reports;
  const data = await readJson<ReportEntry[]>(REPORTS_FILE, []);
  globalStore.__aibsStore!.reports = data;
  return data;
}

export async function findReports(handle?: string, domain?: string): Promise<ReportEntry[]> {
  const reports = await listReports();
  const normalized = handle ? normalizeHandle(handle) : undefined;
  const cleanDomain = domain?.replace(/^www\./, "").toLowerCase();
  return reports.filter((report) => {
    if (normalized && normalizeHandle(report.handle) === normalized) return true;
    if (cleanDomain && report.domain?.replace(/^www\./, "").toLowerCase() === cleanDomain) return true;
    return false;
  });
}

export async function addReport(input: {
  platform: Platform;
  handle: string;
  domain?: string;
  amount?: string;
  story: string;
  phone?: string;
  paymentRef?: string;
  paymentMethod?: string;
  aliases?: string[];
  evidenceLinks?: string[];
}): Promise<ReportEntry | null> {
  const reports = await listReports();
  const entry: ReportEntry = {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    platform: input.platform,
    handle: normalizeHandle(input.handle),
    domain: input.domain?.replace(/^www\./, "").toLowerCase(),
    amount: input.amount?.slice(0, 60),
    story: input.story.slice(0, 1500),
    phone: input.phone?.replace(/\D/g, "").slice(0, 15) || undefined,
    paymentRef: input.paymentRef?.trim().slice(0, 80) || undefined,
    paymentMethod: input.paymentMethod?.trim().slice(0, 60) || undefined,
    aliases: input.aliases?.map(normalizeHandle).filter(Boolean).slice(0, 8),
    evidenceLinks: input.evidenceLinks
      ?.filter((link) => /^https?:\/\//i.test(link))
      .slice(0, 8),
    status: "reported",
  };
  const next = [entry, ...reports].slice(0, 5_000);
  const persisted = await writeJson(REPORTS_FILE, next);
  globalStore.__aibsStore!.reports = next;
  return persisted ? entry : { ...entry, id: entry.id };
}

export async function addClaim(input: {
  handle: string;
  email: string;
  businessName: string;
  registration?: string;
  evidence: string;
  reportId?: string;
}): Promise<ClaimEntry> {
  const claims = await listClaims();
  const entry: ClaimEntry = {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    handle: normalizeHandle(input.handle),
    email: input.email.trim().slice(0, 160),
    businessName: input.businessName.trim().slice(0, 160),
    registration: input.registration?.trim().slice(0, 80),
    evidence: input.evidence.trim().slice(0, 2000),
    reportId: input.reportId,
    status: "open",
  };
  const next = [entry, ...claims].slice(0, 2_000);
  await writeJson(CLAIMS_FILE, next);
  globalStore.__aibsStore!.claims = next;

  // Flag the matching report so the public record shows it is being reviewed.
  const reports = await listReports();
  let changed = false;
  const updated = reports.map((report) => {
    if (normalizeHandle(report.handle) !== entry.handle) return report;
    if (report.status === "under_review") return report;
    changed = true;
    return { ...report, status: "under_review" as const };
  });
  if (changed) {
    await writeJson(REPORTS_FILE, updated);
    globalStore.__aibsStore!.reports = updated;
  }

  return entry;
}

export async function listClaims(): Promise<ClaimEntry[]> {
  if (globalStore.__aibsStore?.claims) return globalStore.__aibsStore.claims;
  const data = await readJson<ClaimEntry[]>(CLAIMS_FILE, []);
  globalStore.__aibsStore!.claims = data;
  return data;
}

export async function addFeedback(input: {
  scanId: string;
  target: string;
  outcome: FeedbackEntry["outcome"];
  note?: string;
  riskScore: number;
}): Promise<FeedbackEntry> {
  const entry: FeedbackEntry = {
    id: crypto.randomUUID(),
    createdAt: new Date().toISOString(),
    scanId: input.scanId.slice(0, 80),
    target: input.target.slice(0, 200),
    outcome: input.outcome,
    note: input.note?.slice(0, 1000),
    riskScore: Math.max(0, Math.min(100, Math.round(input.riskScore))),
  };

  const read = await readJson<FeedbackEntry[]>(FEEDBACK_FILE, []);
  const existing = globalStore.__aibsStore?.feedback ?? read;
  const next = [entry, ...existing].slice(0, 10_000);
  await writeJson(FEEDBACK_FILE, next);
  globalStore.__aibsStore!.feedback = next;
  return entry;
}

export async function listFeedback(): Promise<FeedbackEntry[]> {
  if (globalStore.__aibsStore?.feedback) return globalStore.__aibsStore.feedback;
  const data = await readJson<FeedbackEntry[]>(FEEDBACK_FILE, []);
  globalStore.__aibsStore!.feedback = data;
  return data;
}
