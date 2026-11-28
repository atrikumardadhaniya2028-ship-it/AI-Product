import type { Metadata, Viewport } from "next";
import "./globals.css";

const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
const title = "VoiceBill: Voice Note to PDF Invoice for Indian Freelancers";
const description = "Send a voice note in English, Hindi or Hinglish and get a branded PDF invoice with a UPI QR. For freelancers, tutors, photographers and shops.";

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title,
  description,
  applicationName: "VoiceBill",
  alternates: { canonical: "/" },
  openGraph: { type: "website", url: "/", siteName: "VoiceBill", title, description, locale: "en_IN", images: [{ url: "/og.png", width: 1200, height: 630, alt: "VoiceBill: Send a voice note. Get a PDF invoice in seconds." }] },
  twitter: { card: "summary_large_image", title, description, images: ["/og.png"] },
  icons: { icon: "/icon-192.png", apple: "/icon-192.png" },
  ...(process.env.NEXT_PUBLIC_GSC_TOKEN ? { verification: { google: process.env.NEXT_PUBLIC_GSC_TOKEN } } : {}),
};

export const viewport: Viewport = { themeColor: "#0f172a", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
