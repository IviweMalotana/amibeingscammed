import type { Metadata } from "next";
import Link from "next/link";
import { PLAYBOOK, SCAM_STAGES } from "@/lib/playbook";

export const metadata: Metadata = {
  title: "The SA hair-vendor scam playbook",
  description:
    "How stolen reels, deposit scams, courier fees, eWallet payments and fake reviews actually work — and the counter-move for each.",
};

export default function PlaybookPage() {
  return (
    <>
      <section className="page-head">
        <div className="container">
          <p className="eyebrow">Scam intelligence</p>
          <h1 className="display">
            The playbook behind <em>the scam.</em>
          </h1>
          <p className="lede">
            Hair, wigs and extensions are one of South Africa&apos;s most targeted online
            categories. These are the techniques buyers report most often — how each one works,
            what it looks like, and the counter-move that ends the conversation.
          </p>
          <div className="pill-row mt-4">
            <span className="pill">Stolen content</span>
            <span className="pill">Deposit scams</span>
            <span className="pill">Courier fees</span>
            <span className="pill">eWallet rails</span>
            <span className="pill">Fake reviews</span>
            <span className="pill">ID harvesting</span>
          </div>
        </div>
      </section>

      <section className="section section-tight">
        <div className="container">
          <div className="stages">
            {SCAM_STAGES.map((stage) => (
              <div className="stage" key={stage.step}>
                <span className="step">{stage.step}</span>
                <h3>{stage.title}</h3>
                <p>{stage.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container pb-grid">
          <nav className="pb-nav" aria-label="Playbook sections">
            <p className="mono">14 techniques</p>
            <ol>
              {PLAYBOOK.map((entry) => (
                <li key={entry.id}>
                  <a href={`#${entry.id}`}>{entry.title}</a>
                </li>
              ))}
            </ol>
          </nav>

          <div>
            {PLAYBOOK.map((entry) => (
              <article className="technique" id={entry.id} key={entry.id}>
                <span className="tag">{entry.stage}</span>
                <h2>{entry.title}</h2>
                <p className="tagline">{entry.tagline}</p>
                <p>{entry.howItWorks}</p>
                <div className="cols">
                  <div>
                    <h4>Tell-tale signs</h4>
                    <ul>
                      {entry.signs.map((sign) => (
                        <li key={sign}>{sign}</li>
                      ))}
                    </ul>
                  </div>
                  <div>
                    <h4>The counter-move</h4>
                    <ul>
                      {entry.counter.map((counter) => (
                        <li key={counter}>{counter}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </article>
            ))}

            <div className="mt-5">
              <Link href="/#check" className="btn btn-primary">
                Check a seller now
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
