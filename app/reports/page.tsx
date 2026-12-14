import type { Metadata } from "next";
import Link from "next/link";
import { listReports } from "@/lib/store";
import { clusterReports, publicCluster, searchClusters } from "@/lib/reports";

export const metadata: Metadata = {
  title: "Reported sellers",
  description:
    "Search reported social-commerce sellers by handle, phone number, invoice reference or website. Reports are unverified allegations; use them to slow down and verify.",
};
export const dynamic = "force-dynamic";

interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) || "";
}

function date(iso: string): string {
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return "Unknown";
  return `${parsed.getUTCDate()} ${MONTHS[parsed.getUTCMonth()]} ${parsed.getUTCFullYear()}`;
}

const STATUS_COPY: Record<string, string> = {
  reported: "Reported",
  under_review: "Under review",
  cleared: "Seller responded",
  mixed: "Mixed",
};

export default async function ReportsPage({ searchParams }: Props) {
  const params = await searchParams;
  const query = first(params.q).trim().slice(0, 120);

  let reports: Awaited<ReturnType<typeof listReports>> = [];
  try {
    reports = await listReports();
  } catch {
    reports = [];
  }

  const allClusters = clusterReports(reports);
  const result = query ? searchClusters(reports, query) : null;
  const shown = (result ? result.clusters : allClusters.slice(0, 20)).map(publicCluster);
  const indexSize = allClusters.length;

  return (
    <div className="container section">
      <p className="eyebrow">Community index</p>
      <h1>Reported sellers</h1>
      <p className="lede" style={{ maxWidth: 780 }}>
        Search by handle, phone number, invoice reference or website. Pages that share a phone number
        or payment reference are grouped, because scammers rename the page but reuse the same payment
        details. Every entry is an <strong>unverified allegation</strong>, not a finding of guilt.
      </p>

      <form className="card report-search" action="/reports" method="get">
        <div className="field" style={{ flex: 1, marginBottom: 0 }}>
          <label htmlFor="q">Handle, phone, invoice ref or domain</label>
          <input
            id="q"
            name="q"
            defaultValue={query}
            placeholder="@vendor.name · 0821234567 · INV-1042 · vendorstore.co.za"
            autoComplete="off"
          />
        </div>
        <button className="button" type="submit">
          Search the index
        </button>
      </form>

      <p className="small muted">
        {indexSize} seller cluster{indexSize === 1 ? "" : "s"} on file ·{" "}
        {reports.length} report{reports.length === 1 ? "" : "s"} ·{" "}
        <Link href="/report">Add a report</Link> · <Link href="/claim">Claim a listing</Link>
      </p>

      {result && (
        <h2>
          {result.totalMatches === 0
            ? `No reports match “${query}”`
            : `${result.totalMatches} report${result.totalMatches === 1 ? "" : "s"} across ${shown.length} cluster${shown.length === 1 ? "" : "s"}`}
        </h2>
      )}
      {!result && shown.length > 0 && <h2>Most reported</h2>}
      {!result && shown.length === 0 && (
        <div className="card">
          <p style={{ margin: 0 }}>
            No reports yet. If a seller took your money, <Link href="/report">add the first report</Link>.
          </p>
        </div>
      )}

      <div className="cluster-list">
        {shown.map((cluster) => (
          <article className="card cluster-card" key={`${cluster.id}-${cluster.lastSeen}`}>
            <div className="cluster-head">
              <div>
                <div className="cluster-handles">
                  {cluster.handles.length > 0 ? (
                    cluster.handles.map((handle) => <strong key={handle}>@{handle}</strong>)
                  ) : (
                    <strong>Unnamed seller</strong>
                  )}
                </div>
                {cluster.aliases.length > 0 && (
                  <p className="small muted" style={{ margin: "4px 0 0" }}>
                    Also reported as {cluster.aliases.map((alias) => `@${alias}`).join(", ")}
                  </p>
                )}
              </div>
              <div className="cluster-badges">
                <span className={`tag cluster-${cluster.severity}`}>
                  {cluster.reportCount} report{cluster.reportCount === 1 ? "" : "s"}
                </span>
                <span className="tag">{STATUS_COPY[cluster.status] || cluster.status}</span>
              </div>
            </div>

            <dl className="cluster-facts">
              {cluster.phonesMasked.length > 0 && (
                <>
                  <dt>Phone</dt>
                  <dd>{cluster.phonesMasked.join(" · ")}</dd>
                </>
              )}
              {cluster.paymentRefs.length > 0 && (
                <>
                  <dt>Payment ref</dt>
                  <dd className="mono">{cluster.paymentRefs.join(" · ")}</dd>
                </>
              )}
              {cluster.paymentMethods.length > 0 && (
                <>
                  <dt>Payment</dt>
                  <dd>{cluster.paymentMethods.join(" · ")}</dd>
                </>
              )}
              {cluster.domains.length > 0 && (
                <>
                  <dt>Website</dt>
                  <dd className="mono">{cluster.domains.join(" · ")}</dd>
                </>
              )}
              {cluster.amounts.length > 0 && (
                <>
                  <dt>Amounts stated</dt>
                  <dd>{cluster.amounts.slice(0, 4).join(" · ")}</dd>
                </>
              )}
              <dt>Window</dt>
              <dd>
                {date(cluster.firstSeen)} → {date(cluster.lastSeen)}
              </dd>
            </dl>

            <div className="cluster-actions">
              {cluster.handles[0] && (
                <Link className="button ghost" href={`/scan?q=${encodeURIComponent(`@${cluster.handles[0]}`)}`}>
                  Run a full check
                </Link>
              )}
              <Link className="button ghost" href={`/report?handle=${encodeURIComponent(cluster.handles[0] || "")}`}>
                Add evidence
              </Link>
              <Link
                className="link-arrow"
                href={`/claim?handle=${encodeURIComponent(cluster.handles[0] || "")}`}
              >
                I am this seller
              </Link>
            </div>
          </article>
        ))}
      </div>

      <p className="small muted" style={{ marginTop: 26 }}>
        Reports are user-submitted and not verified by us. A seller who believes a listing is wrong
        can <Link href="/claim">respond here</Link>; the entry is marked under review while we check
        registration, address and a live-video verification.
      </p>
    </div>
  );
}
