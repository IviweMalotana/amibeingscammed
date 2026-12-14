import Link from "next/link";

export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Link href="/" className="brand">
              <span className="brand-mark" aria-hidden="true">
                AIB
              </span>
              <span>
                Am I Being Scammed?
                <small>Seller check · global</small>
              </span>
            </Link>
            <p>
              A fraud-risk report for buyers on Instagram, TikTok, Facebook and WhatsApp. Built to
              expose stolen content, payment traps and pressure scripts before money leaves your
              account. Hair, furniture, vehicles and any deposit-first seller.
            </p>
          </div>
          <div className="footer-col">
            <h4>Product</h4>
            <Link href="/#check">Check a seller</Link>
            <Link href="/reports">Reported sellers</Link>
            <Link href="/playbook">Scam playbook</Link>
            <Link href="/method">How scoring works</Link>
            <Link href="/report">Report a scam</Link>
            <Link href="/claim">Claim a listing</Link>
          </div>
          <div className="footer-col">
            <h4>Get help</h4>
            <a href="https://www.thencc.gov.za/" target="_blank" rel="noopener noreferrer">
              National Consumer Commission
            </a>
            <a href="https://www.saps.gov.za/" target="_blank" rel="noopener noreferrer">
              SAPS
            </a>
            <a
              href="https://www.sabric.co.za/"
              target="_blank"
              rel="noopener noreferrer"
            >
              Report fraud to your bank
            </a>
            <a
              href="https://www.fic.gov.za/"
              target="_blank"
              rel="noopener noreferrer"
            >
              FIC — financial intelligence
            </a>
            <a href="https://www.ic3.gov/" target="_blank" rel="noopener noreferrer">
              FBI IC3 (international)
            </a>
            <a href="https://reportfraud.ftc.gov/" target="_blank" rel="noopener noreferrer">
              FTC report fraud
            </a>
          </div>
          <div className="footer-col">
            <h4>Safety first</h4>
            <Link href="/method#limits">What we cannot see</Link>
            <Link href="/method#privacy">Privacy</Link>
            <Link href="/playbook#stolen-reel">The stolen-video test</Link>
            <a href="mailto:hello@bedifferentpackaging.com">Contact</a>
          </div>
        </div>
        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} Am I Being Scammed? A public-interest project from South
            Africa.
          </span>
          <span className="mono">
            Not a guarantee · We never ask for your banking details · Beta
          </span>
        </div>
      </div>
    </footer>
  );
}
