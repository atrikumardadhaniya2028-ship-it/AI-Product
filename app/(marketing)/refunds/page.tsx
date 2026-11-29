import type { Metadata } from "next";
import LegalPage from "@/components/LegalPage";
import { BUSINESS } from "@/lib/business";

export const metadata: Metadata = { title: "Refunds & Cancellation | Dynex", description: "When and how you can get a refund for a Dynex plan.", alternates: { canonical: "/refunds" } };

export default function Refunds() {
  return (
    <LegalPage title="Refunds & Cancellation">
      <h2>Cancellation</h2>
      <p>Every Dynex plan is a one-time payment. Nothing renews automatically, so there is no subscription to cancel. When a Pro period ends, your account returns to the free plan.</p>

      <h2>Refunds</h2>
      <ul>
        <li>You can ask for a full refund <b>within 7 days of payment</b> if you haven&apos;t used what you bought:
          <ul>
            <li><b>Pack (₹49):</b> none of the 15 invoice credits have been used.</li>
            <li><b>Pro (₹99) or Pro yearly (₹799):</b> no invoices have been created during the Pro period.</li>
          </ul>
        </li>
        <li>Once a plan has been used, or after 7 days, it isn&apos;t refundable.</li>
        <li>If you were charged twice, or paid but the plan never switched on, we refund the extra or failed payment in full, at any time.</li>
      </ul>

      <h2>How to ask</h2>
      <p>
        {BUSINESS.email ? <>Email <a href={`mailto:${BUSINESS.email}`} className="underline">{BUSINESS.email}</a></> : "Contact us"} or call{" "}
        <a href={BUSINESS.phoneHref} className="underline">{BUSINESS.phone}</a> from the email you signed in with, with the payment date and amount.
        We reply within 2 working days.
      </p>

      <h2>When you get the money</h2>
      <p>Approved refunds are issued through Razorpay to your original payment method within 2 working days. Your bank or UPI app usually shows it within 5–7 working days after that.</p>
    </LegalPage>
  );
}
