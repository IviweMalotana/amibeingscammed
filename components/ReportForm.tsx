"use client";

import { useState } from "react";
import type { Platform } from "@/lib/types";

interface Props {
  initialHandle: string;
  initialDomain: string;
  initialPlatform: Platform;
}

export default function ReportForm({ initialHandle, initialDomain, initialPlatform }: Props) {
  const [platform, setPlatform] = useState<Platform>(initialPlatform);
  const [handle, setHandle] = useState(initialHandle);
  const [domain, setDomain] = useState(initialDomain);
  const [amount, setAmount] = useState("");
  const [phone, setPhone] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("");
  const [paymentRef, setPaymentRef] = useState("");
  const [aliases, setAliases] = useState("");
  const [evidenceLinks, setEvidenceLinks] = useState("");
  const [story, setStory] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [message, setMessage] = useState("");
  const [reference, setReference] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (handle.trim().length < 2) {
      setState("error");
      setMessage("Add the handle, page name or website of the seller.");
      return;
    }
    if (story.trim().length < 20) {
      setState("error");
      setMessage("Please describe what happened in at least one or two sentences.");
      return;
    }
    setState("sending");
    setMessage("");
    try {
      const response = await fetch("/api/report", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          platform,
          handle: handle.trim(),
          domain: domain.trim() || undefined,
          amount: amount.trim() || undefined,
          phone: phone.trim() || undefined,
          paymentMethod: paymentMethod || undefined,
          paymentRef: paymentRef.trim() || undefined,
          aliases: aliases.trim() || undefined,
          evidenceLinks: evidenceLinks.trim() || undefined,
          story: story.trim(),
          website: honeypot,
        }),
      });
      const json = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        id?: string;
        error?: string;
      };
      if (!response.ok || !json.ok) {
        throw new Error(json.error || "The report could not be saved.");
      }
      setReference((json.id ?? "").slice(0, 8).toUpperCase());
      setState("done");
    } catch (error) {
      setState("error");
      setMessage(error instanceof Error ? error.message : "The report could not be saved.");
    }
  }

  if (state === "done") {
    return (
      <div className="form-card">
        <div className="form-success">
          <strong>Report saved.</strong> Reference {reference || "—"}. Thank you — this is now part
          of the seller&apos;s file and will show on future checks.
        </div>
        <div className="prose mt-4">
          <h3 style={{ marginTop: 0 }}>Do these three things next</h3>
          <ul>
            <li>Call your bank&apos;s fraud line now and open a dispute.</li>
            <li>Open a SAPS case and keep the case number.</li>
            <li>Report the profile inside the platform and keep your screenshots.</li>
          </ul>
        </div>
        <button type="button" className="btn btn-ghost mt-3" onClick={() => setState("idle")}>
          Report another seller
        </button>
      </div>
    );
  }

  return (
    <form className="form-card" onSubmit={submit}>
      <div className="panel-head" style={{ marginBottom: 18 }}>
        <h2 style={{ fontFamily: "var(--serif)", fontSize: 28 }}>What happened?</h2>
        <span className="mono" style={{ fontSize: 9, letterSpacing: "0.1em", color: "var(--muted)" }}>
          Anonymous by default
        </span>
      </div>

      <div className="form-grid">
        <div className="form-field">
          <label htmlFor="platform">Platform</label>
          <select
            id="platform"
            value={platform}
            onChange={(event) => setPlatform(event.target.value as Platform)}
          >
            <option value="instagram">Instagram</option>
            <option value="tiktok">TikTok</option>
            <option value="facebook">Facebook</option>
            <option value="website">Website / other</option>
            <option value="unknown">Not sure</option>
          </select>
        </div>
        <div className="form-field">
          <label htmlFor="handle">Handle, page name or URL</label>
          <input
            id="handle"
            value={handle}
            onChange={(event) => setHandle(event.target.value)}
            placeholder="@vendor.name"
            autoCapitalize="none"
            spellCheck={false}
            required
          />
        </div>
        <div className="form-field">
          <label htmlFor="domain">Website (if any)</label>
          <input
            id="domain"
            value={domain}
            onChange={(event) => setDomain(event.target.value)}
            placeholder="vendorstore.co.za"
            autoCapitalize="none"
            spellCheck={false}
          />
        </div>
        <div className="form-field">
          <label htmlFor="amount">Amount asked or lost (optional)</label>
          <input
            id="amount"
            value={amount}
            onChange={(event) => setAmount(event.target.value)}
            placeholder="e.g. R1 850 deposit"
          />
        </div>
        <div className="form-field">
          <label htmlFor="phone">Seller phone or WhatsApp (optional)</label>
          <input
            id="phone"
            value={phone}
            onChange={(event) => setPhone(event.target.value)}
            placeholder="082 123 4567"
            inputMode="tel"
          />
        </div>
        <div className="form-field">
          <label htmlFor="paymentMethod">How did they ask for money?</label>
          <select
            id="paymentMethod"
            value={paymentMethod}
            onChange={(event) => setPaymentMethod(event.target.value)}
          >
            <option value="">Not sure</option>
            <option value="EFT">EFT / bank transfer</option>
            <option value="eWallet">eWallet</option>
            <option value="Cash Send">Cash Send</option>
            <option value="Card">Card / checkout</option>
            <option value="Crypto">Crypto</option>
            <option value="Cash">Cash</option>
          </select>
        </div>
        <div className="form-field">
          <label htmlFor="paymentRef">Invoice or payment reference (optional)</label>
          <input
            id="paymentRef"
            value={paymentRef}
            onChange={(event) => setPaymentRef(event.target.value)}
            placeholder="INV-1042 or the ref on the proof of payment"
          />
        </div>
        <div className="form-field">
          <label htmlFor="aliases">Other handles or page names (optional)</label>
          <input
            id="aliases"
            value={aliases}
            onChange={(event) => setAliases(event.target.value)}
            placeholder="@other.page, @second.page"
          />
        </div>
        <div className="form-field full">
          <label htmlFor="evidenceLinks">Links to screenshots or posts (optional)</label>
          <input
            id="evidenceLinks"
            value={evidenceLinks}
            onChange={(event) => setEvidenceLinks(event.target.value)}
            placeholder="https://… (one or more links, space separated)"
          />
        </div>
        <div className="form-field full">
          <label htmlFor="story">What happened?</label>
          <textarea
            id="story"
            value={story}
            onChange={(event) => setStory(event.target.value)}
            placeholder="They advertised a full-lace wig on TikTok, asked for a 50% EFT deposit to a name that didn't match the business, then blocked me after payment…"
            maxLength={1500}
            required
          />
          <span className="form-note">{story.length}/1500 characters</span>
        </div>
        <div className="form-field full" style={{ display: "none" }} aria-hidden="true">
          <label htmlFor="website">Website</label>
          <input
            id="website"
            tabIndex={-1}
            autoComplete="off"
            value={honeypot}
            onChange={(event) => setHoneypot(event.target.value)}
          />
        </div>
      </div>

      {state === "error" ? (
        <p className="form-note" style={{ color: "var(--red)", marginTop: 12 }} role="alert">
          {message}
        </p>
      ) : null}

      <p className="form-note mt-3">
        Do not include your ID number, card number, OTP or banking login. We only need the
        seller&apos;s details and what they did.
      </p>

      <button
        type="submit"
        className="btn btn-primary mt-3"
        disabled={state === "sending"}
        style={{ width: "100%" }}
      >
        {state === "sending" ? "Saving report…" : "Submit report"}
      </button>
    </form>
  );
}
