"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import type { ConversationResult } from "@/lib/conversation";

const SAMPLE = `Buyer: Hi, is the 30 inch body wave still available?
Seller: Yes babe, last one. R2 400 including delivery. Pay today and I courier tomorrow.
Buyer: Can I pay by card or pay when it arrives?
Seller: No card machine is down. EFT or ewallet only. Deposit R1 200 to secure it.
Buyer: Can you send a video of the actual bundle with my name?
Seller: My camera is broken and the shop is closed. Trust me, I've been selling for 5 years. Check my highlights for reviews.
Buyer: Okay, sending now.
Seller: Got it. Just waiting for the clearing fee of R350 then it goes out today.`;

const VERDICT_LABEL: Record<string, string> = {
  low: "Few warning signs",
  caution: "Caution",
  high: "High risk",
  critical: "Very high risk",
};

export default function ConversationTool() {
  const [text, setText] = useState("");
  const [handle, setHandle] = useState("");
  const [image, setImage] = useState<string | null>(null);
  const [imageName, setImageName] = useState("");
  const [result, setResult] = useState<ConversationResult | null>(null);
  const [aiNote, setAiNote] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setError(null);
    if (file.type.startsWith("image/")) {
      if (file.size > 6_500_000) {
        setError("That image is too large. Keep it under 6 MB.");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        setImage(String(reader.result));
        setImageName(file.name);
      };
      reader.readAsDataURL(file);
      return;
    }
    const content = await file.text();
    setText(content.slice(0, 30_000));
    setImage(null);
    setImageName(file.name);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setResult(null);
    setAiNote(null);
    try {
      const response = await fetch("/api/conversation", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ text: image ? "" : text, image, handle }),
      });
      const data = (await response.json()) as {
        result?: ConversationResult;
        aiNote?: string | null;
        error?: string;
      };
      if (!response.ok || !data.result) {
        setError(data.error || "Could not analyse that thread.");
        return;
      }
      setResult(data.result);
      setAiNote(data.aiNote || null);
    } catch {
      setError("Network error. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="conv-layout">
      <form className="card conv-form" onSubmit={submit}>
        <div className="field">
          <label htmlFor="handle">Seller handle or link (optional)</label>
          <input
            id="handle"
            value={handle}
            onChange={(event) => setHandle(event.target.value)}
            placeholder="@vendor.name or a profile link"
          />
        </div>

        <div className="field">
          <label htmlFor="thread">Paste the conversation</label>
          <textarea
            id="thread"
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder="Buyer: …&#10;Seller: …"
            rows={12}
          />
        </div>

        <div className="upload-row">
          <input
            ref={fileRef}
            type="file"
            accept=".txt,.md,.csv,.json,image/png,image/jpeg,image/webp"
            onChange={(event) => onFile(event.target.files?.[0])}
            hidden
          />
          <button type="button" className="button ghost" onClick={() => fileRef.current?.click()}>
            Upload transcript or screenshot
          </button>
          <button type="button" className="button ghost" onClick={() => setText(SAMPLE)}>
            Load an example
          </button>
          {imageName && <span className="small muted">{imageName}</span>}
        </div>

        {error && <p className="form-error">{error}</p>}

        <button className="button" type="submit" disabled={loading}>
          {loading ? "Reading the thread…" : "Analyse conversation"}
        </button>
        <p className="small muted" style={{ marginBottom: 0 }}>
          Screenshots are transcribed in memory and not stored. Transcripts are sent to the
          analyser only for this request.
        </p>
      </form>

      {result && (
        <section className="card conv-result" aria-live="polite">
          <div className="risk-head">
            <div className={`risk-dial risk-${result.verdict}`}>
              <strong>{result.risk}</strong>
              <span>/100</span>
            </div>
            <div>
              <span className={`tag risk-tag-${result.verdict}`}>
                {VERDICT_LABEL[result.verdict]}
              </span>
              <p className="small muted" style={{ margin: "6px 0 0" }}>
                Confidence {result.confidence}% · {result.stats.messages} messages ·{" "}
                {result.stats.amounts} amounts · {result.stats.links} links
              </p>
            </div>
          </div>

          <p>{result.summary}</p>

          {aiNote && (
            <div className="ai-note">
              <span className="eyebrow">Second opinion</span>
              <p style={{ marginBottom: 0 }}>{aiNote}</p>
            </div>
          )}

          {result.tactics.length > 0 && (
            <div className="tactics">
              {result.tactics.map((tactic) => (
                <span key={tactic} className="tag">
                  {tactic}
                </span>
              ))}
            </div>
          )}

          <h3>What the thread is doing</h3>
          {result.findings.length === 0 ? (
            <p className="small muted">No pressure, payment or proof patterns were detected.</p>
          ) : (
            <ol className="finding-list">
              {result.findings.map((finding) => (
                <li key={finding.id} className={`finding sev-${finding.severity}`}>
                  <div className="finding-head">
                    <strong>{finding.title}</strong>
                    <span className={`tag sev-tag-${finding.severity}`}>{finding.severity}</span>
                  </div>
                  {finding.evidence.map((quote) => (
                    <blockquote key={quote}>{quote}</blockquote>
                  ))}
                  <p>{finding.why}</p>
                  <p className="advice">{finding.advice}</p>
                </li>
              ))}
            </ol>
          )}

          {result.positives.length > 0 && (
            <>
              <h3>What is working in your favour</h3>
              <ul className="positive-list">
                {result.positives.map((positive) => (
                  <li key={positive.title}>
                    <strong>{positive.title}.</strong> {positive.detail}
                  </li>
                ))}
              </ul>
            </>
          )}

          <h3>Do this next</h3>
          <ol className="next-list">
            {result.nextSteps.map((step) => (
              <li key={step}>{step}</li>
            ))}
          </ol>

          {handle && (
            <Link className="button ghost" href={`/scan?q=${encodeURIComponent(handle)}`}>
              Run the full seller check on {handle}
            </Link>
          )}
        </section>
      )}
    </div>
  );
}
