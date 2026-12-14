import type { Metadata } from "next";
import { redirect } from "next/navigation";
import ConversationTool from "@/components/ConversationTool";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Conversation check",
  description:
    "Paste the chat you had with a seller before paying. Get the pressure tactics, payment traps and a keep-or-walk call.",
};
export const dynamic = "force-dynamic";

export default async function ConversationPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/conversation");

  return (
    <div className="container section">
      <p className="eyebrow">Before you pay</p>
      <h1>Read the conversation like an investigator</h1>
      <p className="lede" style={{ maxWidth: 760 }}>
        Scam scripts repeat: urgency, a deposit, an irreversible rail, and no live proof of stock.
        Paste the thread or upload a screenshot and the analyser will show which patterns are
        present, quote the exact lines, and tell you what to do next.
      </p>
      <ConversationTool />
    </div>
  );
}
