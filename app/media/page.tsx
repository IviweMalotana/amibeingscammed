import type { Metadata } from "next";
import { redirect } from "next/navigation";
import MediaTool from "@/components/MediaTool";
import { getCurrentUser } from "@/lib/session";

export const metadata: Metadata = {
  title: "Video review",
  description:
    "Pull a seller's public Instagram or TikTok videos and reverse-search the thumbnails for stolen content.",
};
export const dynamic = "force-dynamic";

export default async function MediaPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/media");

  return (
    <div className="container section">
      <p className="eyebrow">Stolen-content check</p>
      <h1>Video review</h1>
      <p className="lede" style={{ maxWidth: 760 }}>
        The strongest fraud signal in this market is content that belongs to somebody else. This
        tool opens the seller&apos;s public profile in a controlled browser, captures their video
        thumbnails, and gives you a one-click reverse search for each one.
      </p>
      <MediaTool />
    </div>
  );
}
