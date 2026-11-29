import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { BUSINESS } from "@/lib/business";

export const metadata: Metadata = { title: "Contact | Dynex", description: "Contact Dynex: email, phone and address.", alternates: { canonical: "/contact" } };

export default function Contact() {
  return (
    <LegalPage title="Contact us">
      <p>Questions, refunds, help with your account or data deletion: we reply within 2 working days (Monday to Saturday).</p>
      <dl className="mt-8 space-y-5 rounded-2xl bg-white p-5 shadow-sm">
        <div><dt className="text-sm font-semibold text-ink">Business</dt><dd>{BUSINESS.brand}, operated by {BUSINESS.owner} ({BUSINESS.type.toLowerCase()})</dd></div>
        {BUSINESS.email && <div><dt className="text-sm font-semibold text-ink">Email</dt><dd><a href={`mailto:${BUSINESS.email}`} className="text-brand underline">{BUSINESS.email}</a></dd></div>}
        <div><dt className="text-sm font-semibold text-ink">Phone</dt><dd><a href={BUSINESS.phoneHref} className="text-brand underline">{BUSINESS.phone}</a></dd></div>
        <div><dt className="text-sm font-semibold text-ink">Address</dt><dd>{BUSINESS.address}</dd></div>
      </dl>
    </LegalPage>
  );
}
