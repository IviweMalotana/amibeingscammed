import type { Metadata } from "next";
import ClaimForm from "@/components/ClaimForm";

export const metadata: Metadata = {
  title: "Claim a listing",
  description:
    "A seller or business can respond to a report. We verify registration, address and live stock before changing the record.",
};
export const dynamic = "force-dynamic";

interface Props {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export default async function ClaimPage({ searchParams }: Props) {
  const params = await searchParams;
  const raw = params.handle;
  const handle = (Array.isArray(raw) ? raw[0] : raw)?.slice(0, 120) || "";

  return (
    <div className="container narrow section">
      <p className="eyebrow">Right of reply</p>
      <h1>Claim a listing</h1>
      <p className="lede">
        If you are the seller behind a reported page, you can respond. Bring the things a scammer
        cannot: a registration number, a physical address, and a live video of the stock.
      </p>
      <ClaimForm initialHandle={handle} />
    </div>
  );
}
