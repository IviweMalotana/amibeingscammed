import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import LogoutButton from "@/components/LogoutButton";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = { title: "Your account" };
export const dynamic = "force-dynamic";

const PLAN_COPY: Record<string, string> = {
  test: "Play account. Every paid feature is unlocked and this account is excluded from billing.",
  free: "Free account.",
  pro: "Pro account.",
};

export default async function AccountPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/account");

  return (
    <div className="container narrow section">
      <p className="eyebrow">Account</p>
      <h1>{user.name}</h1>
      <p className="lede">{user.email}</p>

      <div className="card account-card">
        <div className="account-row">
          <span className="small muted">Plan</span>
          <strong>{user.plan === "test" ? "Play / test" : user.plan}</strong>
        </div>
        <div className="account-row">
          <span className="small muted">Billing</span>
          <strong className={user.billingExempt ? "tag green" : "tag"}>
            {user.billingExempt ? "Exempt — never charged" : "Standard"}
          </strong>
        </div>
        <div className="account-row">
          <span className="small muted">Role</span>
          <strong>{user.role}</strong>
        </div>
        <div className="account-row">
          <span className="small muted">Member since</span>
          <strong>{new Date(user.createdAt).toLocaleDateString("en-ZA")}</strong>
        </div>
        <p className="small muted" style={{ marginBottom: 0 }}>
          {PLAN_COPY[user.plan] || PLAN_COPY.free}
        </p>
      </div>

      <h2>Tools</h2>
      <div className="tool-grid">
        <Link href="/conversation" className="card tool-card">
          <span className="eyebrow">Before you pay</span>
          <h3>Conversation check</h3>
          <p>Paste the DM thread. Get the pressure tactics, payment traps and a keep-or-walk call.</p>
        </Link>
        <Link href="/bulk" className="card tool-card">
          <span className="eyebrow">At scale</span>
          <h3>Bulk handle check</h3>
          <p>Paste up to 50 handles or links. One table, ranked by risk, exportable to CSV.</p>
        </Link>
        <Link href="/media" className="card tool-card">
          <span className="eyebrow">Stolen content</span>
          <h3>Video review</h3>
          <p>Pull public Instagram or TikTok videos and reverse-search every thumbnail.</p>
        </Link>
        <Link href="/scan?q=" className="card tool-card">
          <span className="eyebrow">Single target</span>
          <h3>Full seller report</h3>
          <p>Profile, stolen-content links, payment setup, domain age and community reports.</p>
        </Link>
      </div>

      <div style={{ marginTop: 28 }}>
        <LogoutButton />
      </div>
    </div>
  );
}
