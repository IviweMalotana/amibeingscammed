"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CHECKLIST, signalFromAnswer, type ChecklistAnswer } from "@/lib/checklist";
import DeepReview from "./DeepReview";
import { VERDICT_COPY, scoreSignals } from "@/lib/score";
import type { Category, ScanResult, Signal } from "@/lib/types";

const CATEGORY_LABEL: Record<Category, string> = {
  identity: "Identity & account",
  content: "Content & stock",
  payment: "Payment & money",
  website: "Website & domain",
  social: "Social proof",
  behaviour: "Seller behaviour",
  community: "Community reports",
};

const CATEGORY_ORDER: Category[] = [
  "identity",
  "content",
  "payment",
  "website",
  "social",
  "behaviour",
  "community",
];

const PLATFORM_GLYPH: Record<string, string> = {
  instagram: "IG",
  tiktok: "TT",
  facebook: "FB",
  website: "WEB",
  unknown: "?",
};

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

function formatDate(iso?: string): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

function formatNumber(value?: number): string {
  if (value === undefined || value === null || Number.isNaN(value)) return "—";
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1).replace(/\.0$/, "")}K`;
  return value.toLocaleString("en-ZA");
}

function topSignals(signals: Signal[], count = 3): Signal[] {
  const weights: Record<string, number> = { critical: 4, high: 3, medium: 2, low: 1, positive: 0, info: 0 };
  return [...signals]
    .filter((signal) => weights[signal.severity] > 0)
    .sort((a, b) => (weights[b.severity] ?? 0) - (weights[a.severity] ?? 0))
    .slice(0, count);
}

export default function ResultView({ result }: { result: ScanResult }) {
  const [answers, setAnswers] = useState<Record<string, ChecklistAnswer>>({});
  const [shared, setShared] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<"idle" | "sending" | "done" | "error">("idle");

  const checklistSignals = useMemo(
    () =>
      CHECKLIST.map((item) => {
        const answer = answers[item.id];
        return answer ? signalFromAnswer(item, answer) : null;
      }).filter((signal): signal is Signal => Boolean(signal)),
    [answers],
  );

  const answeredCount = Object.keys(answers).length;
  const autoSignals = result.signals.filter((signal) => signal.source !== "checklist");
  const allSignals = [...autoSignals, ...checklistSignals];

  const confidence = Math.min(
    96,
    result.score.confidence + Math.round(answeredCount * 1.8),
  );
  const score = useMemo(
    () => scoreSignals(allSignals, confidence),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [answers, confidence],
  );
  const verdict = VERDICT_COPY[score.verdict];
  const tone = verdict.tone;

  const targetHandle = result.input.handle;
  const targetLabel = targetHandle ? `@${targetHandle}` : result.domain?.domain ?? result.input.domain;
  const targetUrl =
    result.input.url ??
    result.profile?.url ??
    (result.input.domain ? `https://${result.input.domain}` : undefined);
  const platform = result.profile?.platform ?? result.input.platform;

  const grouped = useMemo(() => {
    const groups = new Map<Category, Signal[]>();
    for (const signal of autoSignals) {
      if (signal.severity === "positive" || signal.severity === "info") continue;
      const list = groups.get(signal.category) ?? [];
      list.push(signal);
      groups.set(signal.category, list);
    }
    return CATEGORY_ORDER.filter((category) => groups.has(category)).map((category) => ({
      category,
      signals: groups.get(category) ?? [],
    }));
  }, [autoSignals]);

  const positives = autoSignals.filter((signal) => signal.severity === "positive");
  const notes = autoSignals.filter((signal) => signal.severity === "info");
  const reasons = topSignals(allSignals, 4);
  const reportsOnFile = autoSignals.filter((signal) => signal.id === "community-reports").length;

  const reportHref = `/report?${new URLSearchParams({
    ...(targetHandle ? { handle: targetHandle } : {}),
    ...(platform ? { platform } : {}),
    ...(result.domain?.domain ? { domain: result.domain.domain } : {}),
  }).toString()}`;

  async function share() {
    const text = `${verdict.label}: scam risk ${score.risk}/100 for ${
      targetLabel ?? "this seller"
    }. Checked with Am I Being Scammed?`;
    const url = typeof window !== "undefined" ? window.location.href : "";
    try {
      if (typeof navigator !== "undefined" && navigator.share) {
        await navigator.share({ title: "Seller risk report", text, url });
        setShared("Shared");
        return;
      }
      await navigator.clipboard.writeText(`${text} ${url}`);
      setShared("Copied to clipboard");
    } catch {
      setShared("Could not share — copy the address bar instead");
    }
  }

  async function sendFeedback(outcome: "lost_money" | "bought_fine" | "still_unsure") {
    setFeedback("sending");
    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          scanId: result.id,
          target: targetLabel ?? "unknown",
          outcome,
          riskScore: score.risk,
          note: checklistSignals.map((signal) => signal.title).join(" | ").slice(0, 900),
        }),
      });
      setFeedback(response.ok ? "done" : "error");
    } catch {
      setFeedback("error");
    }
  }

  function answer(itemId: string, value: ChecklistAnswer) {
    setAnswers((current) => {
      const next = { ...current };
      if (next[itemId] === value) delete next[itemId];
      else next[itemId] = value;
      return next;
    });
  }

  return (
    <div className="result-wrap">
      <div className="container">
        <div className="result-top">
          <div>
            <p className="eyebrow" style={{ marginBottom: 8 }}>
              Investigation report
            </p>
            <div className="target-chip">
              <span className="glyph" aria-hidden="true">
                {PLATFORM_GLYPH[platform] ?? "?"}
              </span>
              <span className="handle">{targetLabel ?? "Unknown seller"}</span>
              {targetUrl ? (
                <a href={targetUrl} target="_blank" rel="noopener noreferrer">
                  open ↗
                </a>
              ) : null}
            </div>
          </div>
          <div style={{ textAlign: "right" }}>
            <p className="mono" style={{ fontSize: 10, letterSpacing: "0.1em", color: "var(--muted)" }}>
              REPORT {formatDate(result.meta.startedAt)} · {(result.meta.durationMs / 1000).toFixed(1)}s
            </p>
            <Link href="/" className="btn btn-ghost btn-small mt-2">
              Check another seller
            </Link>
          </div>
        </div>

        <section className={`score-card risk-${tone}`} aria-label="Risk score">
          <div className="ring-wrap">
            <div
              className={`ring ring-${tone}`}
              style={{ "--deg": `${score.risk * 3.6}deg` } as React.CSSProperties}
            >
              <div className="ring-inner">
                <span className="score">{score.risk}</span>
                <span className="scale">out of 100 risk</span>
              </div>
            </div>
            <span className="ring-label">Higher = more red flags</span>
          </div>
          <div className="verdict-block">
            <span className={`verdict-pill bg-${tone} risk-${tone}`}>
              {verdict.label}
            </span>
            <h1>{verdict.headline}</h1>
            <p className="sub">
              {score.verdict === "low"
                ? "We found few warning signs in the public data, but this is not proof of legitimacy. A seller can still take your money."
                : score.verdict === "unproven"
                  ? "We could not collect enough independent evidence. Complete the seller checklist below to get a meaningful picture."
                  : "The signals below are the reasons. Read them before you decide anything."}
            </p>
            <div className="confidence-row">
              <span>Evidence confidence {confidence}%</span>
              <span className="confidence-track" aria-hidden="true">
                <span style={{ width: `${confidence}%` }} />
              </span>
              <span>{answeredCount}/15 checks answered</span>
            </div>
          </div>
        </section>

        <div className="summary-strip">
          <div className="stat">
            <div className="k">Followers</div>
            <div className="v">{formatNumber(result.profile?.followers)}</div>
            <div className="n">
              {result.profile?.following !== undefined
                ? `Following ${formatNumber(result.profile.following)}`
                : "Not available"}
            </div>
          </div>
          <div className="stat">
            <div className="k">Posts</div>
            <div className="v">{formatNumber(result.profile?.posts)}</div>
            <div className="n">
              {result.profile?.createdAt
                ? `Created ${formatDate(result.profile.createdAt)}`
                : result.profile?.region
                  ? `Region ${result.profile.region}`
                  : "Public history"}
            </div>
          </div>
          <div className="stat">
            <div className="k">Domain age</div>
            <div className="v">
              {result.domain?.ageDays !== undefined
                ? result.domain.ageDays >= 365
                  ? `${(result.domain.ageDays / 365).toFixed(1)} yrs`
                  : `${result.domain.ageDays} days`
                : "—"}
            </div>
            <div className="n">
              {result.domain?.registrationSource === "crt.sh"
                ? "First certificate seen"
                : result.domain?.domain ?? "No domain provided"}
            </div>
          </div>
          <div className="stat">
            <div className="k">Payment</div>
            <div className="v">
              {result.website?.cardCheckout
                ? "Card / PSP"
                : result.website?.ewalletOnly
                  ? "eWallet only"
                  : result.website?.eftOnly
                    ? "EFT only"
                    : "Unknown"}
            </div>
            <div className="n">
              {result.website?.paymentProviders.length
                ? result.website.paymentProviders.slice(0, 3).join(", ")
                : "No checkout detected"}
            </div>
          </div>
        </div>

        <div className="result-grid">
          <div>
            <section className="panel">
              <div className="panel-head">
                <h2>Why you got this score</h2>
                <span className="mono">{reasons.length} strongest</span>
              </div>
              {reasons.length ? (
                <ul className="reason-list">
                  {reasons.map((signal) => (
                    <li className={`reason ${signal.severity}`} key={signal.id}>
                      <span className="bar" aria-hidden="true" />
                      <div>
                        <div className="t">{signal.title}</div>
                        <div className="d">{signal.detail}</div>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="empty-state">
                  No red flags were detected in the automatic checks. That is not a clean bill of
                  health — finish the checklist below.
                </div>
              )}
            </section>

            <section className="panel">
              <div className="panel-head">
                <h2>Public evidence</h2>
                <span className="mono">{autoSignals.length} signals</span>
              </div>

              {grouped.map((group) => (
                <div className="signal-group" key={group.category}>
                  <h3>{CATEGORY_LABEL[group.category]}</h3>
                  {group.signals.map((signal) => (
                    <SignalCard key={signal.id} signal={signal} />
                  ))}
                </div>
              ))}

              {positives.length ? (
                <div className="signal-group">
                  <h3>Green flags</h3>
                  {positives.map((signal) => (
                    <SignalCard key={signal.id} signal={signal} />
                  ))}
                </div>
              ) : null}

              {notes.length ? (
                <div className="signal-group">
                  <h3>Notes &amp; limitations</h3>
                  {notes.map((signal) => (
                    <SignalCard key={signal.id} signal={signal} />
                  ))}
                </div>
              ) : null}
            </section>

            {result.deep ? <DeepReview deep={result.deep} /> : null}

            <section className="panel" id="checklist">
              <div className="panel-head">
                <h2>Seller checklist</h2>
                <span className="mono">Live scoring</span>
              </div>
              <p style={{ fontSize: 13.5, color: "var(--muted)", marginBottom: 14 }}>
                Answer what you know from the conversation and the page. This is where most scams
                are actually caught — the automatic checks cannot see your DMs.
              </p>
              <div className="check-progress">
                <span>{answeredCount}/15 answered</span>
                <span className="track" aria-hidden="true">
                  <span style={{ width: `${(answeredCount / CHECKLIST.length) * 100}%` }} />
                </span>
                {answeredCount > 0 ? (
                  <button className="check-reset" type="button" onClick={() => setAnswers({})}>
                    Reset
                  </button>
                ) : null}
              </div>
              <div className="checklist">
                {CHECKLIST.map((item, index) => (
                  <div className="check-item" key={item.id}>
                    <div className="check-q">
                      <span className="idx">{String(index + 1).padStart(2, "0")}</span>
                      <div>
                        <h4>{item.question}</h4>
                        <p className="help">{item.help}</p>
                        <div className="choices" role="group" aria-label={item.question}>
                          <button
                            type="button"
                            className={`choice yes ${answers[item.id] === "yes" ? "selected" : ""}`}
                            onClick={() => answer(item.id, "yes")}
                            aria-pressed={answers[item.id] === "yes"}
                          >
                            Yes
                          </button>
                          <button
                            type="button"
                            className={`choice no ${answers[item.id] === "no" ? "selected" : ""}`}
                            onClick={() => answer(item.id, "no")}
                            aria-pressed={answers[item.id] === "no"}
                          >
                            No
                          </button>
                          <button
                            type="button"
                            className={`choice unsure ${
                              answers[item.id] === "unsure" ? "selected" : ""
                            }`}
                            onClick={() => answer(item.id, "unsure")}
                            aria-pressed={answers[item.id] === "unsure"}
                          >
                            Not sure
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              {checklistSignals.length ? (
                <div className="signal-group" style={{ marginTop: 22 }}>
                  <h3>What your answers add</h3>
                  {checklistSignals.map((signal) => (
                    <SignalCard key={signal.id} signal={signal} />
                  ))}
                </div>
              ) : null}
            </section>
          </div>

          <aside>
            <section className="panel">
              <div className="panel-head">
                <h2>The stolen-video test</h2>
              </div>
              {result.media?.thumbnail ? (
                <div className="media-thumb">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={result.media.thumbnail}
                    alt="Public profile or video cover used for reverse-image search"
                    referrerPolicy="no-referrer"
                  />
                </div>
              ) : (
                <div className="empty-state">{result.media?.note}</div>
              )}
              {result.media?.reverseSearch.length ? (
                <>
                  <p style={{ fontSize: 13, color: "var(--muted)", marginTop: 12 }}>
                    Reverse-search this image. If it belongs to a creator in another country, stop.
                  </p>
                  <div className="reverse-links">
                    {result.media.reverseSearch.map((link) => (
                      <a
                        className="reverse-link"
                        key={link.label}
                        href={link.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={link.hint}
                      >
                        <span>{link.label}</span>
                        <span>open ↗</span>
                      </a>
                    ))}
                  </div>
                </>
              ) : null}
            </section>

            <section className="panel">
              <div className="panel-head">
                <h2>Do this next</h2>
              </div>
              <ol className="steps">
                {score.verdict === "critical" || score.verdict === "high" ? (
                  <li>
                    <span>
                      <strong>Do not send more money.</strong> If you already paid, call your bank
                      now, open a case and keep every screenshot.
                    </span>
                  </li>
                ) : null}
                <li>
                  <span>
                    Ask for a live video: your name, today&apos;s date, the exact unit. No live
                    proof, no payment.
                  </span>
                </li>
                <li>
                  <span>Reverse-search a screenshot of the newest video before you trust it.</span>
                </li>
                <li>
                  <span>
                    Compare the bank account name to the business name and CIPC registration. They
                    must match.
                  </span>
                </li>
                <li>
                  <span>
                    Pay by card or a buyer-protected checkout. Never eWallet, Cash Send or crypto.
                  </span>
                </li>
                <li>
                  <span>
                    Save the invoice, chat and proof of payment. Report the page to the platform and
                    SAPS if it goes wrong.
                  </span>
                </li>
              </ol>
            </section>

            <section className="panel">
              <div className="panel-head">
                <h2>Share &amp; report</h2>
              </div>
              <div className="share-row">
                <button type="button" className="btn btn-dark btn-small" onClick={share}>
                  Share this report
                </button>
                <Link href={reportHref} className="btn btn-ghost btn-small">
                  Report this seller
                </Link>
              </div>
              {shared ? (
                <p className="form-note mt-2" role="status">
                  {shared}
                </p>
              ) : null}

              <div className="feedback">
                {feedback === "done" ? (
                  <p className="done">Thank you — that helps us tune the risk model.</p>
                ) : (
                  <>
                    <p>What happened in the end? (anonymous)</p>
                    <button
                      type="button"
                      className="btn btn-ghost btn-small"
                      disabled={feedback === "sending"}
                      onClick={() => sendFeedback("lost_money")}
                    >
                      I lost money
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-small"
                      disabled={feedback === "sending"}
                      onClick={() => sendFeedback("bought_fine")}
                    >
                      Bought — it was fine
                    </button>
                    <button
                      type="button"
                      className="btn btn-ghost btn-small"
                      disabled={feedback === "sending"}
                      onClick={() => sendFeedback("still_unsure")}
                    >
                      Still unsure
                    </button>
                    {feedback === "error" ? (
                      <p className="form-note" style={{ color: "var(--red)" }}>
                        Could not save feedback. Try again later.
                      </p>
                    ) : null}
                  </>
                )}
              </div>
            </section>

            <section className="panel">
              <div className="panel-head">
                <h2>Sources</h2>
                <span className="mono">{result.meta.sourcesOk.length} ok</span>
              </div>
              <div className="pill-row">
                {result.meta.sourcesOk.map((source) => (
                  <span className="pill" key={source}>
                    {source}
                  </span>
                ))}
              </div>
              {result.meta.sourcesFailed.length ? (
                <details className="mt-3">
                  <summary
                    className="mono"
                    style={{ fontSize: 10, letterSpacing: "0.08em", color: "var(--muted)", cursor: "pointer" }}
                  >
                    Could not read ({result.meta.sourcesFailed.length})
                  </summary>
                  <p className="form-note mt-2">
                    {result.meta.sourcesFailed.join(", ")}. Platforms restrict logged-out access;
                    the checklist covers what we cannot see.
                  </p>
                </details>
              ) : null}
              <p className="disclaimer" style={{ marginTop: 16 }}>
                This report is an automated opinion based on public data, not a criminal finding.
                Scammers can look legitimate and legitimate sellers can trip a signal. Never send
                money you cannot afford to lose. We never ask for your OTP or banking login.
              </p>
            </section>
          </aside>
        </div>
      </div>
    </div>
  );
}

function SignalCard({ signal }: { signal: Signal }) {
  return (
    <div className={`signal ${signal.severity}`}>
      <div className="signal-head">
        <span className="dot" aria-hidden="true" />
        <div>
          <h4>{signal.title}</h4>
          <p>{signal.detail}</p>
          {signal.evidence ? <div className="evidence">{signal.evidence}</div> : null}
          {signal.advice ? (
            <p className="advice">
              <strong>Do this · </strong>
              {signal.advice}
            </p>
          ) : null}
        </div>
      </div>
    </div>
  );
}
