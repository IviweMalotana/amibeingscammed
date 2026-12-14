"use client";

import { useState } from "react";

export default function ClaimForm({ initialHandle }: { initialHandle: string }) {
  const [handle, setHandle] = useState(initialHandle);
  const [email, setEmail] = useState("");
  const [businessName, setBusinessName] = useState("");
  const [registration, setRegistration] = useState("");
  const [evidence, setEvidence] = useState("");
  const [website, setWebsite] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle");
  const [message, setMessage] = useState("");
  const [reference, setReference] = useState("");

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setState("sending");
    setMessage("");
    try {
      const response = await fetch("/api/claim", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          handle,
          email,
          businessName,
          registration,
          evidence,
          website,
        }),
      });
      const json = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        id?: string;
        error?: string;
      };
      if (!response.ok || !json.ok) throw new Error(json.error || "The claim could not be saved.");
      setReference((json.id || "").slice(0, 8).toUpperCase());
      setState("done");
    } catch (error) {
      setState("error");
      setMessage(error instanceof Error ? error.message : "The claim could not be saved.");
    }
  }

  if (state === "done") {
    return (
      <div className="card">
        <h2 style={{ marginTop: 0 }}>Claim received</h2>
        <p>
          Reference <strong className="mono">{reference || "—"}</strong>. The listing is now marked{" "}
          <strong>under review</strong>. We check the registration number, physical address and a
          live-video verification before changing or removing a report.
        </p>
        <p className="small muted">
          If the complaint is about a specific report, reply to the address on the contact page with
          the reference and any invoices, CIPC documents or a live-video link.
        </p>
      </div>
    );
  }

  return (
    <form className="card" onSubmit={submit}>
      <div className="field">
        <label htmlFor="claim-handle">Handle or page being claimed</label>
        <input
          id="claim-handle"
          value={handle}
          onChange={(event) => setHandle(event.target.value)}
          placeholder="@vendor.name"
          required
        />
      </div>
      <div className="field">
        <label htmlFor="claim-business">Registered business name</label>
        <input
          id="claim-business"
          value={businessName}
          onChange={(event) => setBusinessName(event.target.value)}
          placeholder="Example Trading (Pty) Ltd"
          required
        />
      </div>
      <div className="field">
        <label htmlFor="claim-email">Contact email</label>
        <input
          id="claim-email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          placeholder="you@business.co.za"
          required
        />
      </div>
      <div className="field">
        <label htmlFor="claim-reg">CIPC / registration number (optional)</label>
        <input
          id="claim-reg"
          value={registration}
          onChange={(event) => setRegistration(event.target.value)}
          placeholder="2024/123456/07"
        />
      </div>
      <div className="field">
        <label htmlFor="claim-evidence">How can we verify you?</label>
        <textarea
          id="claim-evidence"
          rows={6}
          value={evidence}
          onChange={(event) => setEvidence(event.target.value)}
          placeholder="Physical address, warehouse hours, a link to a live video of the stock, your website, or the order numbers of real customers."
          required
        />
      </div>
      <input
        tabIndex={-1}
        autoComplete="off"
        value={website}
        onChange={(event) => setWebsite(event.target.value)}
        style={{ position: "absolute", left: "-9999px", width: 1, height: 1 }}
        aria-hidden="true"
      />
      {state === "error" && <p className="form-error">{message}</p>}
      <button className="button" type="submit" disabled={state === "sending"}>
        {state === "sending" ? "Sending…" : "Submit claim"}
      </button>
      <p className="small muted" style={{ marginBottom: 0 }}>
        Claims do not automatically remove reports. We verify first, then mark the listing cleared or
        correct the record.
      </p>
    </form>
  );
}
