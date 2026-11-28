import type { Metadata } from "next";
import Link from "next/link";
import Logo from "@/components/Logo";
import AppNav from "@/components/AppNav";

export const metadata: Metadata = { title: "VoiceBill", robots: { index: false, follow: false } };

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md flex-col bg-cream">
      <header className="flex items-center justify-between px-5 py-4">
        <Link href="/app"><Logo /></Link>
      </header>
      <div className="flex-1 px-5 pb-28">{children}</div>
      <AppNav />
    </div>
  );
}
