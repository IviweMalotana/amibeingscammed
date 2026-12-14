import type { Metadata } from "next";
import Link from "next/link";
import ReportForm from "@/components/ReportForm";
import { listReports } from "@/lib/store";
import type { Platform } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Report a scam seller",
  description:
    "Report a South African hair vendor that took your money or used stolen content. Reports are matched against future checks.",
};

interface ReportPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

function firstValue(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

function formatDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

const VALID_PLATFORMS: Platform[] = ["instagram", "tiktok", "facebook", "website", "unknown"];

export default async function ReportPage({ searchParams }: ReportPageProps) {
  const params = await searchParams;
  const handle = firstValue(params.handle)?.slice(0, 80) ?? "";
  const domain = firstValue(params.domain)?.slice(0, 120) ?? "";
  const platformParam = firstValue(params.platform) as Platform | undefined;
  const platform = platformParam && VALID_PLATFORMS.includes(platformParam) ? platformParam : "instagram";

  let reports: Awaited<ReturnType<typeof listReports>> = [];
  try {
    reports = await listReports();
  } catch {
    reports = [];
  }

  return (
    <>
      <section className="page-head">
        <div className="container">
          <p className="eyebrow">Community defence</p>
          <h1 className="display">
            Report a <em>scam seller.</em>
          </h1>
          <p className="lede">
            One report can stop the next buyer from losing a deposit. Tell us what happened — the
            handle, the platform, what they asked for and how the money moved. Do not include your
            ID number, card number or banking details.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="result-grid">
            <div>
              <ReportForm initialHandle={handle} initialDomain={domain} initialPlatform={platform} />
            </div>

            <aside>
              <section className="panel">
                <div className="panel-head">
                  <h2>After you report</h2>
                </div>
                <ol className="steps">
                  <li>
                    <span>
                      Screenshot the conversation, the bank details and every proof of payment
                      before the page blocks you.
                    </span>
                  </li>
                  <li>
                    <span>
                      Call your bank immediately. Ask for the fraud team and open a dispute. Speed
                      matters — funds can sometimes be recalled if they have not been withdrawn.
                    </span>
                  </li>
                  <li>
                    <span>
                      Open a case with SAPS and keep the case number. Report the account to the
                      receiving bank&apos;s fraud line as well.
                    </span>
                  </li>
                  <li>
                    <span>
                      Report the profile or page inside Instagram, TikTok or Facebook for fraud. Ask
                      others to do the same — volume triggers review.
                    </span>
                  </li>
                  <li>
                    <span>
                      File a complaint with the National Consumer Commission if a registered
                      business is involved.
                    </span>
                  </li>
                </ol>
                <div className="pill-row mt-3">
                  <a
                    className="pill"
                    href="https://www.thencc.gov.za/"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    NCC ↗
                  </a>
                  <a
                    className="pill"
                    href="https://www.saps.gov.za/"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    SAPS ↗
                  </a>
                  <a
                    className="pill"
                    href="https://www.sabric.co.za/"
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    SABRIC ↗
                  </a>
                </div>
              </section>

              <section className="panel">
                <div className="panel-head">
                  <h2>Reports on file</h2>
                  <span className="mono">{reports.length} total</span>
                </div>
                <p style={{ fontSize: 12.5, color: "var(--muted)" }}>
                  Handles are shown without stories to protect victims&apos; privacy. Reports are
                  reviewed before being used in production scoring.
                </p>
                {reports.length ? (
                  <ul className="report-list">
                    {reports.slice(0, 6).map((report) => (
                      <li key={report.id}>
                        <div className="top">
                          <span>
                            {report.platform} · {report.handle}
                          </span>
                          <span>{formatDate(report.createdAt)}</span>
                        </div>
                        {report.amount ? <p>{report.amount}</p> : null}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="empty-state mt-3">
                    No reports yet. Yours would be the first.
                  </div>
                )}
              </section>

              <section className="panel">
                <div className="panel-head">
                  <h2>Not a police case</h2>
                </div>
                <p style={{ fontSize: 13, color: "var(--muted)", lineHeight: 1.6 }}>
                  This is a public-interest community log, not a criminal complaint. To recover
                  money or open a criminal case you must contact your bank and SAPS. We do not act
                  as your representative.
                </p>
                <Link href="/method#privacy" className="btn btn-ghost btn-small mt-3">
                  How data is handled
                </Link>
              </section>
            </aside>
          </div>
        </div>
      </section>
    </>
  );
}
