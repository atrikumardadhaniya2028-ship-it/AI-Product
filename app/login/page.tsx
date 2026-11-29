import Link from "next/link";
import Logo from "@/components/Logo";
import GoogleButton from "@/components/GoogleButton";
import EmailLogin from "@/components/EmailLogin";
import Clarity from "@/components/Clarity";
import type { Metadata } from "next";

export const metadata: Metadata = { title: "Sign in | Dynex", alternates: { canonical: "/login" }, robots: { index: false, follow: true } };

export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center px-6">
      <Link href="/"><Logo className="text-xl" /></Link>
      <h1 className="mt-10 text-3xl font-extrabold tracking-tight">Start free</h1>
      <p className="mt-2 text-ink/60">Your first 5 invoices are free. Sign in to set up your business.</p>
      {error && <p className="mt-6 rounded-xl bg-red-50 p-3 text-sm text-red-700">Sign-in didn&apos;t complete. Please try again.</p>}
      <GoogleButton />
      <EmailLogin />
      <p className="mt-8 text-xs text-ink/50">
        By continuing you agree to how we handle data in our <Link href="/privacy" className="underline">privacy policy</Link>.
      </p>
      <Clarity />
    </main>
  );
}
