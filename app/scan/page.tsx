import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import ResultView from "@/components/ResultView";
import ScanForm from "@/components/ScanForm";
import { runScan } from "@/lib/scan";

export const maxDuration = 60;
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Seller risk report",
  description:
    "Automated fraud-risk report for a South African hair vendor: stolen content, payment setup, domain age and community reports.",
};

interface ScanPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export default async function ScanPage({ searchParams }: ScanPageProps) {
  const params = await searchParams;
  const query = firstValue(params.q)?.trim();

  if (!query) {
    return (
      <div className="page-head">
        <div className="container container-narrow">
          <p className="eyebrow">No seller entered</p>
          <h1 className="display">Who should we check?</h1>
          <p className="lede mt-3">
            Paste the Instagram, TikTok or Facebook handle, or the seller&apos;s website.
          </p>
          <div className="mt-5" style={{ maxWidth: 560 }}>
            <ScanForm autoFocus />
          </div>
        </div>
      </div>
    );
  }

  return (
    <Suspense fallback={<ScanSkeleton target={query} />}>
      <ScanRunner
        query={query}
        site={firstValue(params.site)}
        phone={firstValue(params.phone)}
      />
    </Suspense>
  );
}

async function ScanRunner({
  query,
  site,
  phone,
}: {
  query: string;
  site?: string;
  phone?: string;
}) {
  try {
    const result = await runScan(query, site, phone);
    return <ResultView result={result} />;
  } catch (error) {
    console.error("scan failed", error);
    return (
      <div className="result-wrap">
        <div className="container container-narrow">
          <div className="error-card">
            <h2>The check could not finish.</h2>
            <p style={{ color: "var(--ink-soft)", fontSize: 14 }}>
              One of the public sources took too long or returned something unexpected. This is
              usually temporary. Try again, or continue with the scam playbook.
            </p>
            <div className="mt-3" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              <Link href={`/scan?q=${encodeURIComponent(query)}`} className="btn btn-dark btn-small">
                Retry the check
              </Link>
              <Link href="/playbook" className="btn btn-ghost btn-small">
                Read the playbook
              </Link>
              <Link href="/" className="btn btn-ghost btn-small">
                Check another seller
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }
}

function ScanSkeleton({ target }: { target: string }) {
  return (
    <div className="skeleton">
      <div className="container">
        <div className="result-top">
          <div>
            <p className="eyebrow" style={{ marginBottom: 8 }}>
              Investigation in progress
            </p>
            <div className="target-chip">
              <span className="glyph" aria-hidden="true">
                …
              </span>
              <span className="handle">{target}</span>
            </div>
          </div>
        </div>

        <div className="sk-card">
          <div className="sk-ring" />
          <div className="sk-lines">
            <div className="sk-line w40" />
            <div className="sk-line w80" style={{ height: 26 }} />
            <div className="sk-line w60" />
            <p className="scan-progress">
              Reading public profile, website, domain registry and community reports…
            </p>
          </div>
        </div>

        <div className="sk-panels">
          <div className="sk-panel" />
          <div className="sk-panel" />
        </div>
        <p className="scan-progress">
          Typical check takes 8–20 seconds. Platforms sometimes throttle logged-out requests.
        </p>
      </div>
    </div>
  );
}
