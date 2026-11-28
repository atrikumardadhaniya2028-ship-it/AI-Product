"use client";
import { formatDate } from "@/lib/money";

export type Quota = { pro: boolean; used: number; limit: number; ok: boolean; pro_until: string | null };

/** Plan status line, or the upgrade card once the free invoices are used up. */
export default function UpgradeCard({ q, notice }: { q: Quota; notice?: { kind: "ok" | "wait" | "error"; text: string } | null }) {
  const note = notice && (
    <p role="status" className={`mb-3 rounded-xl p-3 text-sm ${notice.kind === "error" ? "bg-red-50 text-red-700" : notice.kind === "ok" ? "bg-brand/10 text-brand-dark" : "bg-saffron/15 text-amber-900"}`}>
      {notice.text}
    </p>
  );
  if (q.ok) {
    return (
      <div className="mt-2">
        {note}
        <p className="text-xs font-medium text-ink/50">
          {q.pro ? `Pro until ${formatDate(q.pro_until!)}` : `${Math.max(0, q.limit - q.used)} of ${q.limit} free invoices left`}
        </p>
      </div>
    );
  }
  return (
    <div className="mt-6">
      {note}
      <div className="rounded-3xl bg-ink p-6 text-white shadow-xl shadow-ink/20">
        <p className="text-sm font-semibold uppercase tracking-wider text-saffron">{q.pro_until ? "Pro has ended" : "Free invoices used"}</p>
        <h2 className="mt-2 text-2xl font-extrabold leading-snug">Keep invoicing with Pro</h2>
        <p className="mt-2 text-white/75">
          {q.pro_until ? `Your Pro ended on ${formatDate(q.pro_until)}.` : `You've made your ${q.limit} free invoices.`} Pro gives you unlimited invoices for 30 days.
        </p>
        <ul className="mt-4 space-y-1.5 text-sm text-white/80">
          <li>✓ Unlimited voice and text invoices</li>
          <li>✓ Your logo, fields and UPI QR on every PDF</li>
          <li>✓ One-time payment, no auto-renewal</li>
        </ul>
        <form action="/api/pay" method="post" className="mt-6">
          <button type="submit" className="w-full rounded-full bg-white py-4 font-semibold text-ink transition active:scale-[0.98]">Get 30 days of Pro for ₹99</button>
        </form>
        <p className="mt-3 text-center text-xs text-white/55">Secure payment by Razorpay: UPI, cards, netbanking.</p>
      </div>
    </div>
  );
}
