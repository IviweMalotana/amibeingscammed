import type { Metadata } from "next";
import { redirect } from "next/navigation";
import BulkTool from "@/components/BulkTool";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Bulk seller check",
  description:
    "Check up to 50 Instagram, TikTok, Facebook or website sellers at once. Ranked by risk, exportable to CSV.",
};
export const dynamic = "force-dynamic";

export default async function BulkPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/bulk");

  return (
    <div className="container section">
      <p className="eyebrow">At scale</p>
      <h1>Bulk seller check</h1>
      <p className="lede" style={{ maxWidth: 760 }}>
        Paste a list of handles, profile links or domains. Every target gets the same public
        collectors and scoring as a single check, four at a time. Use it to triage a whole comment
        section, a Marketplace category, or a reported cluster.
      </p>
      <BulkTool />
    </div>
  );
}
