import type { Metadata } from "next";
import Link from "next/link";
import LegalPage from "@/components/LegalPage";
import { BUSINESS } from "@/lib/business";

export const metadata: Metadata = { title: "Terms & Conditions | Dynex", description: "The terms for using Dynex.", alternates: { canonical: "/terms" } };

export default function Terms() {
  return (
    <LegalPage title="Terms & Conditions">
      <p>These terms apply when you use Dynex at www.dynex.co.in. Dynex is run by {BUSINESS.owner}, {BUSINESS.city}, India (&quot;we&quot;). By signing in or paying, you agree to them.</p>

      <h2>What Dynex does</h2>
      <p>Dynex turns a voice note or text into a PDF invoice with your business details and a UPI QR code. You check and edit every invoice before it is created. You are responsible for the details on your invoices and for sending them to your customers.</p>
      <p>Dynex does not calculate GST or any tax and does not issue tax invoices. Meeting your tax and accounting obligations is your responsibility.</p>

      <h2>Your account</h2>
      <ul>
        <li>You sign in with Google (or an email account we created for you) and must keep it secure.</li>
        <li>Give accurate business and payment details. Payments from your customers go directly to the UPI ID or bank account you enter; Dynex never handles that money.</li>
        <li>Don&apos;t use Dynex for anything illegal, to mislead anyone, or to send invoices for goods or services you didn&apos;t provide.</li>
      </ul>

      <h2>Plans and payments</h2>
      <ul>
        <li><b>Free:</b> 5 invoices each calendar month. Free invoices carry a small &quot;Made with Dynex&quot; line.</li>
        <li><b>Pack, ₹49:</b> 15 invoices that don&apos;t expire.</li>
        <li><b>Pro, ₹99:</b> unlimited invoices for 30 days. <b>Pro yearly, ₹799:</b> unlimited invoices for 365 days.</li>
        <li>All payments are one-time, processed by Razorpay. Nothing renews automatically.</li>
        <li>Prices may change; changes never affect a plan you have already paid for.</li>
        <li>Refunds follow our <Link href="/refunds" className="underline">Refunds &amp; Cancellation policy</Link>.</li>
      </ul>

      <h2>Your data</h2>
      <p>You own your business details and invoices. How we handle them is described in our <Link href="/privacy" className="underline">Privacy policy</Link>. You can ask us to delete your account at any time.</p>

      <h2>Availability and liability</h2>
      <p>We work to keep Dynex running and accurate, but it is provided &quot;as is&quot;. Text and voice are read by automated tools, so always check a draft before creating the invoice. To the extent the law allows, our total liability for any claim is limited to the amount you paid us in the 3 months before the claim.</p>

      <h2>Ending use</h2>
      <p>You can stop using Dynex at any time. We may suspend accounts that break these terms. Paid time or credits are not refunded if an account is suspended for misuse.</p>

      <h2>Law</h2>
      <p>These terms are governed by the laws of India. Courts in {BUSINESS.city}, Gujarat have jurisdiction.</p>

      <h2>Contact</h2>
      <p>Questions: {BUSINESS.email && <><a href={`mailto:${BUSINESS.email}`} className="underline">{BUSINESS.email}</a> or </>}<a href={BUSINESS.phoneHref} className="underline">{BUSINESS.phone}</a>.</p>
    </LegalPage>
  );
}
