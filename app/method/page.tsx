import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "How the risk score works",
  description:
    "The data sources, weights, confidence model and limits behind the Am I Being Scammed seller report.",
};

export default function MethodPage() {
  return (
    <>
      <section className="page-head">
        <div className="container">
          <p className="eyebrow">Transparency</p>
          <h1 className="display">
            How the <em>score</em> is built.
          </h1>
          <p className="lede">
            A fraud score is only useful if you can see the reasoning. This page explains every
            source, how weights combine, what confidence means, and what we cannot see.
          </p>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <div className="prose">
            <h2>The shape of a report</h2>
            <p>
              We collect independent signals, assign each a severity based on how strongly it
              predicts loss in hair-vendor scams, then combine them into a 0–100 risk score.
              Higher means more evidence of fraud risk. The score is not a probability and it is
              not a criminal finding.
            </p>
            <ul>
              <li>
                <strong>0–24 · Few red flags.</strong> No strong fraud signal in what we could read.
                Still not a guarantee.
              </li>
              <li>
                <strong>25–49 · Caution.</strong> At least one material warning sign, or a cluster of
                weak ones.
              </li>
              <li>
                <strong>50–74 · High risk.</strong> Multiple serious signals, or one critical signal
                plus supporting evidence.
              </li>
              <li>
                <strong>75–100 · Very high risk.</strong> Overwhelming evidence, or a critical signal
                such as existing community reports or recycled foreign content.
              </li>
            </ul>

            <div className="callout">
              <strong>Read the confidence figure first.</strong> A score built from one public page
              is weaker than a score built from a profile, a website, domain registry data and a
              completed checklist. Confidence tells you how much evidence is behind the number.
            </div>

            <h2>What each source contributes</h2>

            <h3>1. Public profile data — identity</h3>
            <p>
              Where a platform permits logged-out access, we read follower/following counts, post
              count, bio, verification and (on TikTok) the account&apos;s creation date and region.
              We cap confidence when a platform blocks us. A blocked profile is a limitation, not a
              red flag on its own.
            </p>

            <h3>2. Content origin — the stolen-video problem</h3>
            <p>
              We pull the public avatar or newest video cover and generate reverse-image searches
              on Yandex, Google Lens, Bing Visual Search and TinEye. If the same content appears on
              a creator in another country, that is treated as a critical signal. We also flag bios
              and sites that contain foreign phone codes, currencies or scripts.
            </p>

            <h3>3. Website and payment setup</h3>
            <p>
              We read the public HTML of the seller&apos;s site for payment providers, returns and
              refund language, a physical address, CIPC and VAT numbers, contact details, prices and
              urgency copy. Manual EFT only, eWallet/Cash Send only, and &quot;no refunds&quot; are
              weighted heavily because they remove your recovery path.
            </p>

            <h3>4. Domain intelligence</h3>
            <p>
              Registration age comes from RDAP registry data. Where a registry does not publish
              RDAP, we fall back to the earliest certificate in public Certificate Transparency
              logs and label it clearly. We also read DNS records, SPF/DMARC and the TLS certificate
              issuer. A domain registered weeks ago is a critical signal for a store taking EFT.
            </p>

            <h3>5. Community reports</h3>
            <p>
              Reports filed by buyers are matched against the normalized handle and domain. A
              single report is treated as critical evidence and is displayed with its date and
              description. Reports are moderated before they influence other buyers&apos; scores in
              production; this beta stores them immediately.
            </p>

            <h3>6. The seller checklist</h3>
            <p>
              Fifteen weighted questions encode the interrogation a fraud investigator would run:
              live-video refusal, bank-name mismatch, post-payment fees, ID and OTP requests,
              recycled accounts and existing scam warnings. Checklist answers update the score in
              your browser and are not transmitted unless you explicitly submit anonymous feedback.
            </p>

            <h2>Weighting in plain language</h2>
            <p>
              Critical signals carry roughly 28–40 points, high signals 16–22, medium 9–12 and low
              4–6. Content and community signals are weighted slightly higher than generic account
              signals because they are harder for a scammer to fake and correlate more strongly with
              actual loss. Green flags can reduce the score, but only up to a capped amount, and
              they can never erase a critical red flag.
            </p>

            <h2 id="limits">What we cannot see — and will not pretend to</h2>
            <ul>
              <li>
                <strong>Your DMs.</strong> The most important evidence usually lives in a WhatsApp
                or Instagram conversation. The checklist exists for this reason.
              </li>
              <li>
                <strong>Platform-blocked data.</strong> Instagram, TikTok and Facebook throttle
                logged-out requests. We never log into accounts or use stolen sessions.
              </li>
              <li>
                <strong>Bought followers and fake reviews.</strong> Audience size is one weak signal,
                not proof. A large page can still be a scam.
              </li>
              <li>
                <strong>Bank account ownership.</strong> We cannot query bank records. You must
                compare the account name to the business and its CIPC registration.
              </li>
              <li>
                <strong>Future behaviour.</strong> A legitimate seller can turn bad, and a scammer
                can look clean until the first payment.
              </li>
            </ul>

            <div className="callout">
              <strong>Our rule:</strong> no report ever says &quot;safe to pay&quot;. The strongest
              verdict we give is &quot;few red flags found&quot;. The decision stays with you, and
              the live-video test is still the best protection.
            </div>

            <h2 id="privacy">Privacy and data handling</h2>
            <p>
              Checks read public web pages. We do not ask you to log in, and we never request an
              OTP, PIN, password or banking credentials. Reports you file contain the seller&apos;s
              handle, platform, optional amount and your description — please do not include your
              own ID number, card number or banking details. Anonymous outcome feedback stores only
              the scan ID, target, outcome and risk score.
            </p>
            <p>
              In this beta, reports and feedback are stored in a local JSON file on the server. In
              production they move to a moderated database with retention limits. Contact{" "}
              <a href="mailto:hello@bedifferentpackaging.com">hello@bedifferentpackaging.com</a> for
              a correction or removal request.
            </p>

            <h2>If you are a legitimate seller</h2>
            <p>
              Automated checks produce false positives. A new domain, a Gmail address or a small
              following is not fraud. If a report is wrong, contact us with your CIPC registration,
              business address and a live-video verification. We will review and annotate the
              report.
            </p>

            <h2>Where this is going</h2>
            <ul>
              <li>A WhatsApp bot so buyers can forward a link and get the same report in-chat.</li>
              <li>Video fingerprinting to match a seller&apos;s reels against a known-creator index.</li>
              <li>CIPC and payment-provider verification partnerships.</li>
              <li>Moderated community reports with evidence attachments and appeal flow.</li>
              <li>Outcome learning: using confirmed losses to re-weight signals over time.</li>
            </ul>

            <div className="mt-5">
              <Link href="/#check" className="btn btn-primary">
                Run a seller check
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
