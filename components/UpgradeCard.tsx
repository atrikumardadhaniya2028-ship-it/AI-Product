"use client";
import { useState } from "react";
import { formatDate } from "@/lib/money";
import type { Quota } from "@/lib/quota";

export type { Quota };

const OPTIONS = [
  { id: "pack", price: "₹49", title: "15 invoices", note: "Never expire. Best for a few invoices a month." },
  { id: "monthly", price: "₹99", title: "Pro · 30 days", note: "Unlimited invoices." },
  { id: "yearly", price: "₹799", title: "Pro · 1 year", note: "Unlimited. About 2 months free.", tag: "Best value" },
] as const;

export function Plans() {
  return (
    <div className="rounded-3xl bg-ink p-5 text-white shadow-xl shadow-ink/20">
      <ul className="space-y-2.5">
        {OPTIONS.map((o) => (
          <li key={o.id}>
            <form action="/api/pay" method="post">
              <input type="hidden" name="plan" value={o.id} />
              <button type="submit" className={`flex w-full items-center gap-4 rounded-2xl p-4 text-left transition active:scale-[0.99] ${o.id === "yearly" ? "bg-white text-ink" : "bg-white/10 hover:bg-white/15"}`}>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2 font-bold">
                    {o.title}
                    {"tag" in o && <span className="rounded-full bg-saffron px-2 py-0.5 text-[10px] font-bold uppercase text-ink">{o.tag}</span>}
                  </span>
                  <span className={`block text-sm ${o.id === "yearly" ? "text-ink/60" : "text-white/65"}`}>{o.note}</span>
                </span>
                <span className="text-xl font-extrabold">{o.price}</span>
              </button>
            </form>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-center text-xs text-white/55">One-time payment by Razorpay (UPI, cards, netbanking). No auto-renewal. Paid invoices have no &quot;Made with Dynex&quot; line.</p>
    </div>
  );
}

/** Plan status line, or the plans card once this month's free invoices and credits are used up. */
export default function UpgradeCard({ q, notice }: { q: Quota; notice?: { kind: "ok" | "wait" | "error"; text: string } | null }) {
  const [open, setOpen] = useState(false);
  const note = notice && (
    <p role="status" className={`mb-3 rounded-xl p-3 text-sm ${notice.kind === "error" ? "bg-red-50 text-red-700" : notice.kind === "ok" ? "bg-brand/10 text-brand-dark" : "bg-saffron/15 text-amber-900"}`}>
      {notice.text}
    </p>
  );

  if (q.ok) {
    const parts = q.pro
      ? [`Pro until ${formatDate(q.pro_until!)}`]
      : [`${q.free_left} of ${q.free_limit} free left this month`, ...(q.credits ? [`${q.credits} credit${q.credits === 1 ? "" : "s"}`] : [])];
    return (
      <div className="mt-2">
        {note}
        <p className="text-xs font-medium text-ink/50">
          {parts.join(" · ")}
          {!q.pro && <> · <button type="button" onClick={() => setOpen(!open)} className="font-semibold text-brand underline underline-offset-2">{open ? "Hide plans" : "See plans"}</button></>}
        </p>
        {open && <div className="mt-3"><Plans /></div>}
      </div>
    );
  }

  return (
    <div className="mt-6">
      {note}
      <div className="mb-3 rounded-2xl bg-white p-4 shadow-sm">
        <p className="text-sm font-semibold uppercase tracking-wider text-amber-700">{q.pro_until && !q.pro ? "Pro has ended" : "Free invoices used"}</p>
        <h2 className="mt-1 text-xl font-extrabold">Pick a plan to keep invoicing</h2>
        <p className="mt-1 text-sm text-ink/60">
          {q.pro_until && !q.pro ? `Your Pro ended on ${formatDate(q.pro_until)}. ` : `You've used this month's ${q.free_limit} free invoices. `}
          You get {q.free_limit} free again on the 1st.
        </p>
      </div>
      <Plans />
    </div>
  );
}
