import type { Metadata, Viewport } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || "https://amibeingscammed.bedifferentpackaging.com",
  ),
  title: {
    default: "Am I Being Scammed? — Check a seller before you pay",
    template: "%s · Am I Being Scammed?",
  },
  description:
    "Paste an Instagram, TikTok or Facebook handle and get a fraud-risk report on a seller: stolen content, payment red flags, domain age, community reports, a chat analyser and a seller checklist. Built in South Africa, usable anywhere.",
  keywords: [
    "seller scam check",
    "hair vendor scam",
    "wig scam",
    "furniture scam",
    "car deposit scam",
    "Instagram scam checker",
    "TikTok vendor verification",
    "am I being scammed",
  ],
  openGraph: {
    title: "Am I Being Scammed?",
    description:
      "Check a seller's handle, content, payment setup and community reports before you send money.",
    type: "website",
    locale: "en_ZA",
  },
  robots: { index: true, follow: true },
};

export const viewport: Viewport = {
  themeColor: "#f3eee3",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en-ZA">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body>
        <div className="topline">
          <div className="container">
            <span>
              Built in South Africa <span className="dot">●</span> Hair, furniture, vehicles
            </span>
            <span>Free during beta · No card needed</span>
          </div>
        </div>
        <Header />
        <main>{children}</main>
        <Footer />
      </body>
    </html>
  );
}
