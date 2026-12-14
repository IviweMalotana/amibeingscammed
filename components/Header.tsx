import Link from "next/link";
import { getCurrentUser } from "@/lib/session";

export default async function Header() {
  const user = await getCurrentUser();
  return (
    <header className="site-header">
      <div className="container">
        <Link href="/" className="brand" aria-label="Am I Being Scammed? home">
          <span className="brand-mark" aria-hidden="true">
            AIB
          </span>
          <span>
            Am I Being Scammed?
            <small>Seller check · global</small>
          </span>
        </Link>
        <nav className="nav" aria-label="Main">
          <Link href="/" className="always">
            Check a seller
          </Link>
          <Link href="/reports">Reported sellers</Link>
          <Link href="/conversation">Conversation check</Link>
          <Link href="/bulk">Bulk check</Link>
          <Link href="/playbook">Playbook</Link>
          {user ? (
            <Link href="/account" className="nav-cta">
              {user.name.split(" ")[0] || "Account"}
            </Link>
          ) : (
            <Link href="/login" className="nav-cta">
              Sign in
            </Link>
          )}
        </nav>
      </div>
    </header>
  );
}
