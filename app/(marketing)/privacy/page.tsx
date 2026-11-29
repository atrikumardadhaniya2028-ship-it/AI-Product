import type { Metadata } from "next";
import Link from "next/link";
import Logo from "@/components/Logo";
import { BUSINESS } from "@/lib/business";

export const metadata: Metadata = {
  title: "Privacy | Dynex",
  description: "What Dynex collects, why, and how to ask us to delete your data.",
  alternates: { canonical: "/privacy" },
};

export default function Privacy() {
  const contact = process.env.NEXT_PUBLIC_CONTACT_EMAIL;
  const mail = contact ? <a href={`mailto:${contact}`} className="font-semibold underline">{contact}</a> : "the email on our home page";
  return (
    <main className="mx-auto max-w-2xl px-5 py-6 pb-16 leading-relaxed">
      <Link href="/"><Logo /></Link>
      <h1 className="mt-10 text-3xl font-extrabold tracking-tight">Privacy</h1>
      <p className="mt-2 text-sm text-ink/55">Last updated {BUSINESS.updated}</p>

      <h2 className="mt-8 text-xl font-bold">What we collect</h2>
      <ul className="mt-3 list-disc space-y-2 pl-5 text-ink/80">
        <li><b>Your account:</b> your Google name and email, used to sign you in.</li>
        <li><b>Your business details:</b> business name, contact details, address, GSTIN, UPI ID, bank details, logo and invoice settings that you enter.</li>
        <li><b>Your invoices:</b> customers, items, amounts, notes, paid status, and the text you typed or said to create each one.</li>
        <li><b>Voice notes and invoice photos:</b> sent to be turned into text, then discarded. We don&apos;t store the audio or the photo.</li>
        <li><b>Waitlist:</b> your email, plus the campaign tags (UTM) and referring page that brought you to the site.</li>
        <li><b>Usage on our public pages:</b> Microsoft Clarity records anonymised sessions (clicks, scrolls, page views) on the home page, this page and the sign-in page. It doesn&apos;t run inside the app where your invoices are.</li>
        <li><b>Payments:</b> handled by Razorpay. We only keep a record that a payment happened and its amount, never your card or bank details.</li>
      </ul>

      <h2 className="mt-8 text-xl font-bold">Why</h2>
      <p className="mt-3 text-ink/80">To make and store your invoices, to keep your account working, to tell waitlist members about new features, and to understand which parts of the site are confusing so we can fix them. We don&apos;t sell your data or use it for advertising.</p>

      <h2 className="mt-8 text-xl font-bold">Who processes it</h2>
      <p className="mt-3 text-ink/80">Supabase (database and file storage), Vercel (hosting), Anthropic (reading invoice text and photos), Groq (turning voice notes into text), Razorpay (payments) and Microsoft Clarity (site analytics). Your logo is stored as a public image so it can appear on your PDFs; anyone with its link can view it.</p>

      <h2 className="mt-8 text-xl font-bold">Deleting your data</h2>
      <p className="mt-3 text-ink/80">Email {mail} from the address you signed in with and ask us to delete your account. We&apos;ll delete your profile, invoices and logo within 30 days and confirm by email. To leave the waitlist, email us from that address.</p>

      <h2 className="mt-8 text-xl font-bold">Who we are</h2>
      <p className="mt-3 text-ink/80">Dynex is operated by {BUSINESS.owner} ({BUSINESS.type.toLowerCase()}), {BUSINESS.address}. Phone <a href={BUSINESS.phoneHref} className="underline">{BUSINESS.phone}</a>.</p>
    </main>
  );
}
