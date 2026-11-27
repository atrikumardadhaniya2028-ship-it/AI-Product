import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "VoiceBill: Voice Note to PDF Invoice for Indian Freelancers",
  description: "Send a voice note in English, Hindi or Hinglish and get a branded PDF invoice with a UPI QR. For freelancers, tutors, photographers and shops.",
};

export const viewport: Viewport = { themeColor: "#0f172a", width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN">
      <body className="min-h-dvh antialiased">{children}</body>
    </html>
  );
}
