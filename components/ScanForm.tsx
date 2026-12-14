"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";

const EXAMPLES = ["@vendor.name", "tiktok.com/@vendor", "vendorstore.co.za"];

export default function ScanForm({ autoFocus = false }: { autoFocus?: boolean }) {
  const router = useRouter();
  const [value, setValue] = useState("");
  const [site, setSite] = useState("");
  const [phone, setPhone] = useState("");
  const [advanced, setAdvanced] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = value.trim();
    if (trimmed.length < 2) {
      setError("Paste the Instagram / TikTok / Facebook handle, or the store's website.");
      return;
    }
    setError(null);
    const params = new URLSearchParams({ q: trimmed });
    if (site.trim()) params.set("site", site.trim());
    if (phone.trim()) params.set("phone", phone.trim());
    startTransition(() => {
      router.push(`/scan?${params.toString()}`);
    });
  }

  return (
    <div className="scan-card" id="check">
      <div className="scan-card-head">
        <span className="mono">Investigation request</span>
        <span className="live-pill">Checks live</span>
      </div>
      <form onSubmit={submit}>
        <div className="field">
          <label htmlFor="target">Seller handle, profile link or website</label>
          <div className="input-shell">
            <span className="prefix" aria-hidden="true">
              @
            </span>
            <input
              id="target"
              name="target"
              value={value}
              onChange={(event) => setValue(event.target.value)}
              placeholder="e.g. @luxe.hair.sa or tiktok.com/@vendor"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              autoFocus={autoFocus}
              aria-describedby="target-hint"
            />
            <button className="btn btn-primary" type="submit" disabled={pending}>
              {pending ? "Opening…" : "Check now"}
            </button>
          </div>
          <div className="scan-examples" id="target-hint">
            <span>Try:</span>
            {EXAMPLES.map((example) => (
              <button
                type="button"
                key={example}
                onClick={() => setValue(example)}
                aria-label={`Use example ${example}`}
              >
                {example}
              </button>
            ))}
          </div>
        </div>

        <button
          type="button"
          className="advanced-toggle"
          onClick={() => setAdvanced((current) => !current)}
          aria-expanded={advanced}
        >
          <span>Add a website or phone number (optional)</span>
          <span aria-hidden="true">{advanced ? "−" : "+"}</span>
        </button>

        {advanced ? (
          <div className="advanced-fields">
            <div className="field">
              <label htmlFor="site">Their website or link-in-bio</label>
              <div className="input-shell">
                <input
                  id="site"
                  value={site}
                  onChange={(event) => setSite(event.target.value)}
                  placeholder="vendorstore.co.za"
                  autoComplete="off"
                  spellCheck={false}
                />
              </div>
            </div>
            <div className="field">
              <label htmlFor="phone">Number they gave you</label>
              <div className="input-shell">
                <input
                  id="phone"
                  value={phone}
                  onChange={(event) => setPhone(event.target.value)}
                  placeholder="082 123 4567"
                  inputMode="tel"
                  autoComplete="off"
                />
              </div>
            </div>
          </div>
        ) : null}

        {error ? (
          <p className="form-note" style={{ color: "var(--red)", marginTop: 10 }} role="alert">
            {error}
          </p>
        ) : null}

        <p className="scan-fine">
          We read public pages only. We never log into your account, never ask for an OTP, and
          never take a payment. A low score is not a guarantee — always ask for live proof.
        </p>
      </form>
    </div>
  );
}
