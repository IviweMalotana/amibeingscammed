import Link from "next/link";
import ScanForm from "@/components/ScanForm";
import { PLAYBOOK, SCAM_STAGES } from "@/lib/playbook";

export default function HomePage() {
  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <p className="eyebrow">The hair-vendor fraud check</p>
            <h1 className="display">
              Before you send that EFT, <em>check the seller.</em>
            </h1>
            <p className="lede">
              Hair vendors live in DMs, reels and screenshots. Scammers know that. Paste a handle
              and we check the account, the content, the payment setup and the internet&apos;s
              memory — then tell you exactly what to verify before money leaves your account.
            </p>
            <div className="hero-points">
              <span>
                <i className="tick" aria-hidden="true">
                  ✓
                </i>
                Built for South African buyers
              </span>
              <span>
                <i className="tick" aria-hidden="true">
                  ✓
                </i>
                No login. No payment.
              </span>
              <span>
                <i className="tick" aria-hidden="true">
                  ✓
                </i>
                Public data only
              </span>
            </div>
          </div>
          <ScanForm />
        </div>
      </section>

      <section className="section" id="what-we-check">
        <div className="container">
          <div className="section-head">
            <div>
              <p className="eyebrow">What we actually check</p>
              <h2 className="h2">
                Six angles, because a scam rarely fails just one.
              </h2>
            </div>
            <p>
              A stolen video is a symptom, not the whole story. We look for the cluster of
              signals that shows a page was built to take deposits and disappear.
            </p>
          </div>
          <div className="feature-grid">
            <article className="feature">
              <span className="num">01 / IDENTITY</span>
              <h3>Account identity</h3>
              <p>
                Follower-to-following ratio, posting history, account age, registered region and
                whether the handle looks auto-generated.
              </p>
            </article>
            <article className="feature">
              <span className="num">02 / CONTENT</span>
              <h3>Stolen content</h3>
              <p>
                Profile images and TikTok covers turned into reverse-image searches across Yandex,
                Google Lens, Bing and TinEye — the fastest way to find the real creator.
              </p>
            </article>
            <article className="feature">
              <span className="num">03 / PAYMENT</span>
              <h3>Payment setup</h3>
              <p>
                Card checkout versus manual EFT, eWallet, Cash Send or crypto. We flag the rails
                that leave you with no chargeback and no trace.
              </p>
            </article>
            <article className="feature">
              <span className="num">04 / STORE</span>
              <h3>Domain &amp; website</h3>
              <p>
                Domain age from registry data, HTTPS, returns policy, physical address, CIPC
                number and whether contact details match the business.
              </p>
            </article>
            <article className="feature">
              <span className="num">05 / COMMUNITY</span>
              <h3>Buyer reports</h3>
              <p>
                Handles and domains with reports on file are escalated immediately. One credible
                report changes the entire risk profile.
              </p>
            </article>
            <article className="feature feature-accent">
              <span className="num">06 / INTERROGATION</span>
              <h3>The seller checklist</h3>
              <p>
                Fifteen weighted questions drawn from real deposit, courier-fee and stolen-content
                scams. The score updates as you answer, so you know what to ask next.
              </p>
            </article>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <p className="eyebrow">Anatomy of the scam</p>
              <h2 className="h2">It is a production line, not a one-off.</h2>
            </div>
            <p>
              Most hair-vendor scams follow the same five acts. Once you can name the stage, the
              next move is obvious.
            </p>
          </div>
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
        <div className="container">
          <div className="quote-band">
            <div>
              <p className="eyebrow" style={{ color: "#9c9385" }}>
                The stolen-video test
              </p>
              <h2 className="display">
                If the video is from <em>another country</em>, the stock probably is too.
              </h2>
              <p className="mt-3">
                A real vendor can walk to the shelf and film it. A copycat cannot. This single test
                catches most fake hair pages — and costs nothing.
              </p>
              <Link href="/playbook#stolen-reel" className="btn btn-primary mt-4">
                Learn the test
              </Link>
            </div>
            <div>
              <ol className="steps" style={{ color: "var(--bone)" }}>
                <li>
                  <span>
                    Screenshot a clear frame from the seller&apos;s newest video. Avoid text
                    overlays.
                  </span>
                </li>
                <li>
                  <span>
                    Run it through Yandex Images first, then Google Lens. Yandex is stronger on
                    faces and video stills.
                  </span>
                </li>
                <li>
                  <span>
                    If the same clip appears on a creator in the US, UK, Nigeria or China, you have
                    found the original.
                  </span>
                </li>
                <li>
                  <span>
                    Ask the seller for a live video saying your name and today&apos;s date next to
                    the exact unit. Watch what happens.
                  </span>
                </li>
              </ol>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="section-head">
            <div>
              <p className="eyebrow">From the playbook</p>
              <h2 className="h2">The tricks we see most often.</h2>
            </div>
            <p>
              Each pattern is broken down into how it works, what it looks like in the wild, and
              the counter-move that costs the scammer the sale.
            </p>
          </div>
          <div>
            {PLAYBOOK.slice(0, 4).map((entry, index) => (
              <Link href={`/playbook#${entry.id}`} className="pattern-row" key={entry.id}>
                <span className="idx">{String(index + 1).padStart(2, "0")}</span>
                <div>
                  <h3>{entry.title}</h3>
                  <p>{entry.tagline}</p>
                </div>
                <span className="arrow" aria-hidden="true">
                  ↗
                </span>
              </Link>
            ))}
          </div>
          <div className="mt-4">
            <Link href="/playbook" className="btn btn-ghost">
              Read the full playbook
            </Link>
          </div>
        </div>
      </section>

      <section className="section section-tight">
        <div className="container">
          <div className="quote-band" style={{ background: "var(--accent)" }}>
            <div>
              <p className="eyebrow" style={{ color: "#f7d9cf" }}>
                Free during beta
              </p>
              <h2 className="display" style={{ color: "#fff8f3" }}>
                Check the seller. Keep the receipts.
              </h2>
            </div>
            <div>
              <p style={{ color: "#ffe4db" }}>
                Paste a handle, finish the checklist, and share the report with the group chat.
                The best defence is a buyer who asks one more question.
              </p>
              <Link
                href="/#check"
                className="btn btn-dark mt-4"
                style={{ background: "#1a1613" }}
              >
                Start a free check
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
