import type { Category, ScoreBreakdown, Severity, Signal, Verdict } from "./types";

const SEVERITY_POINTS: Record<Severity, number> = {
  critical: 30,
  high: 18,
  medium: 10,
  low: 4,
  positive: -8,
  info: 0,
};

const CATEGORY_WEIGHT: Record<Category, number> = {
  identity: 1.0,
  content: 1.25,
  payment: 1.15,
  website: 1.0,
  social: 0.9,
  behaviour: 1.0,
  community: 1.35,
};

export function signalContribution(signal: Signal): number {
  if (signal.severity === "info") return 0;
  if (typeof signal.points === "number") return signal.points;
  const base = SEVERITY_POINTS[signal.severity];
  const weight = CATEGORY_WEIGHT[signal.category] ?? 1;
  return base >= 0 ? base * weight : base;
}

export function scoreSignals(signals: Signal[], confidence: number): ScoreBreakdown {
  let negative = 0;
  let positive = 0;
  const contributions: Array<{ title: string; value: number }> = [];

  for (const signal of signals) {
    if (signal.severity === "info") continue;
    const value = signalContribution(signal);
    if (value > 0) {
      negative += value;
      contributions.push({ title: signal.title, value });
    } else if (value < 0) {
      positive += Math.abs(value);
    }
  }

  // Positive evidence can reduce risk, but never below zero and never enough
  // to erase a critical red flag.
  const appliedPositive = Math.min(positive, 32);
  const risk = Math.max(0, Math.min(100, Math.round(negative - appliedPositive)));

  const criticalCount = signals.filter(
    (signal) => signal.severity === "critical" && (signal.points ?? 1) > 0,
  ).length;

  let verdict: Verdict;
  if (risk >= 75 || criticalCount >= 3) verdict = "critical";
  else if (risk >= 50 || criticalCount >= 2) verdict = "high";
  else if (risk >= 25 || criticalCount === 1) verdict = "caution";
  else if (confidence < 50) verdict = "unproven";
  else verdict = "low";

  const strongest = contributions
    .sort((a, b) => b.value - a.value)
    .slice(0, 4)
    .map((entry) => entry.title);

  return {
    risk,
    points: Math.round(negative),
    positives: Math.round(positive),
    verdict,
    confidence: Math.max(0, Math.min(100, Math.round(confidence))),
    strongest,
  };
}

export const VERDICT_COPY: Record<
  Verdict,
  { label: string; headline: string; tone: string }
> = {
  critical: {
    label: "Very high risk",
    headline: "Do not send money.",
    tone: "critical",
  },
  high: {
    label: "High risk",
    headline: "Several serious red flags. Pay nothing until you verify.",
    tone: "high",
  },
  caution: {
    label: "Proceed with caution",
    headline: "There are warning signs. Complete every check before paying.",
    tone: "caution",
  },
  low: {
    label: "Few red flags found",
    headline: "No major red flags in what we could check — but this is not a guarantee.",
    tone: "low",
  },
  unproven: {
    label: "Not enough evidence",
    headline: "We could not verify enough. Do the seller checks before paying.",
    tone: "unproven",
  },
};
