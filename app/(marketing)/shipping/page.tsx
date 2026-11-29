import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { BUSINESS } from "@/lib/business";

export const metadata: Metadata = { title: "Shipping & Delivery | Dynex", description: "How Dynex plans are delivered.", alternates: { canonical: "/shipping" } };

export default function Shipping() {
  return (
    <LegalPage title="Shipping & Delivery">
      <p>Dynex is an online service. Nothing is shipped and there are no physical goods.</p>
      <h2>Delivery of paid plans</h2>
      <ul>
        <li>Your plan (invoice pack or Pro) is added to your Dynex account automatically as soon as Razorpay confirms the payment, usually within a minute.</li>
        <li>You can see it on the New invoice screen, for example &quot;14 credits&quot; or &quot;Pro until 28 Dec 2026&quot;.</li>
        <li>Invoices you create are delivered instantly as PDF files that you download or share from your phone.</li>
      </ul>
      <h2>If your plan doesn&apos;t appear</h2>
      <p>
        If it hasn&apos;t appeared within 30 minutes of a successful payment, {BUSINESS.email ? <>email <a href={`mailto:${BUSINESS.email}`} className="underline">{BUSINESS.email}</a> or </> : null}call{" "}
        <a href={BUSINESS.phoneHref} className="underline">{BUSINESS.phone}</a>. We&apos;ll add it or refund you in full.
      </p>
    </LegalPage>
  );
}
