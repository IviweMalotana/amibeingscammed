"use client";

import { useMemo, useState } from "react";
import Link from "next/link";

interface Row {
  input: string;
  handle: string;
  platform: string;
  risk: number;
  verdict: string;
  confidence: number;
  topFinding: string;
  url?: string;
  durationMs: number;
  ok: boolean;
}

const VERDICT_COPY: Record<string, string> = {
  low: "Few flags",
  caution: "Caution",
  high: "High",
  critical: "Very high",
  unproven: "Unproven",
};

export default function BulkTool() {
  const [text, setText] = useState("");
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<"all" | "high" | "unproven">("all");

  const items = useMemo(
    () =>
      Array.from(
        new Set(
          text
            .split(/[\n,;]+/)
            .map((value) => value.trim())
            .filter(Boolean),
        ),
      ),
    [text],
  );

  const visible = rows.filter((row) => {
    if (filter === "high") return row.risk >= 50;
    if (filter === "unproven") return row.verdict === "unproven" || !row.ok;
    return true;
  });

  async function run() {
    setLoading(true);
    setError(null);
    setRows([]);
    try {
      const response = await fetch("/api/bulk", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ items }),
      });
      const data = (await response.json()) as { rows?: Row[]; error?: string };
      if (!response.ok || !data.rows) {
        setError(data.error || "Bulk check failed");
        return;
      }
      setRows(data.rows);
    } catch {
      setError("Network error. Try again.");
    } finally {
      setLoading(false);
    }
  }

  function exportCsv() {
    const header = ["handle", "input", "platform", "risk", "verdict", "confidence", "top_finding"];
    const lines = [header.join(",")].concat(
      rows.map((row) =>
        [
          row.handle,
          row.input,
          row.platform,
          String(row.risk),
          row.verdict,
          String(row.confidence),
          row.topFinding,
        ]
          .map((value) => `"${String(value).replace(/"/g, '""')}"`)
          .join(","),
      ),
    );
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = `bulk-scan-${new Date().toISOString().slice(0, 10)}.csv`;
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <>
      <div className="card bulk-form">
        <div className="field">
          <label htmlFor="bulk">Handles, profile links or domains (one per line, max 50)</label>
          <textarea
            id="bulk"
            rows={9}
            value={text}
            onChange={(event) => setText(event.target.value)}
            placeholder={"@vendor.one\nhttps://www.instagram.com/vendor.two/\nhttps://www.tiktok.com/@vendor.three\nvendorstore.co.za"}
          />
        </div>
        <div className="bulk-actions">
          <span className="small muted">
            {items.length} unique target{items.length === 1 ? "" : "s"} · 4 run in parallel
          </span>
          <button className="button" type="button" onClick={run} disabled={loading || items.length === 0}>
            {loading ? "Running…" : "Run bulk check"}
          </button>
        </div>
        {error && <p className="form-error">{error}</p>}
      </div>

      {loading && (
        <div className="card">
          <p className="mono small" style={{ margin: 0 }}>
            Collecting public pages. Each target gets a hard timeout, so a blocked platform slows one
            row, not the batch.
          </p>
        </div>
      )}

      {rows.length > 0 && (
        <section className="card bulk-results">
          <div className="bulk-actions">
            <div className="segmented">
              <button
                type="button"
                className={filter === "all" ? "active" : ""}
                onClick={() => setFilter("all")}
              >
                All {rows.length}
              </button>
              <button
                type="button"
                className={filter === "high" ? "active" : ""}
                onClick={() => setFilter("high")}
              >
                High risk {rows.filter((row) => row.risk >= 50).length}
              </button>
              <button
                type="button"
                className={filter === "unproven" ? "active" : ""}
                onClick={() => setFilter("unproven")}
              >
                Unproven {rows.filter((row) => row.verdict === "unproven" || !row.ok).length}
              </button>
            </div>
            <button className="button ghost" type="button" onClick={exportCsv}>
              Export CSV
            </button>
          </div>

          <div className="table-wrap">
            <table className="result-table">
              <thead>
                <tr>
                  <th>Seller</th>
                  <th>Platform</th>
                  <th>Risk</th>
                  <th>Verdict</th>
                  <th>Strongest signal</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {visible.map((row) => (
                  <tr key={row.input}>
                    <td>
                      <strong>@{row.handle || row.input}</strong>
                      <div className="small muted">{row.input}</div>
                    </td>
                    <td className="small">{row.platform}</td>
                    <td>
                      <span className={`risk-pill risk-pill-${row.verdict}`}>{row.risk}</span>
                    </td>
                    <td>
                      <span className={`tag risk-tag-${row.verdict}`}>
                        {VERDICT_COPY[row.verdict] || row.verdict}
                      </span>
                      <div className="small muted">{row.confidence}% confidence</div>
                    </td>
                    <td className="small">{row.topFinding}</td>
                    <td>
                      <Link className="link-arrow" href={`/scan?q=${encodeURIComponent(row.input)}`}>
                        Open
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}
