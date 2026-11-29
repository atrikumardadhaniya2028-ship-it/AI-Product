"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { formatDate } from "@/lib/money";
import type { Quota } from "@/lib/quota";
import { Plans } from "@/components/UpgradeCard";

type Summary = Quota & { total: number; this_month: number };

/** Plan and invoice counts, shown at the top of Settings. */
export default function PlanSummary() {
  const [s, setS] = useState<Summary | null>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    fetch("/api/invoices", { cache: "no-store" }).then((r) => (r.ok ? r.json() : null)).then(setS).catch(() => setS(null));
  }, []);

  if (!s) return <section className="mt-6 h-40 animate-pulse rounded-3xl bg-white/70 shadow-sm" aria-label="Loading your plan" />;

  const freeUsed = s.free_limit - s.free_left;
  const rows = [
    { label: "Plan", value: s.pro ? `Pro until ${formatDate(s.pro_until!)}` : "Free" },
    { label: "Invoices this month", value: String(s.this_month) },
    ...(!s.pro ? [{ label: "Free invoices used this month", value: `${freeUsed} of ${s.free_limit}` }] : []),
    { label: "Pack credits left", value: String(s.credits) },
    { label: "Total invoices", value: String(s.total) },
  ];

  return (
    <section className="mt-6 rounded-3xl bg-white/70 p-5 shadow-sm">
      <h2 className="text-lg font-bold">Invoices &amp; plan</h2>
      <dl className="mt-3 divide-y divide-ink/5">
        {rows.map((r) => (
          <div key={r.label} className="flex items-center justify-between gap-4 py-2.5">
            <dt className="text-sm text-ink/60">{r.label}</dt>
            <dd className="text-right font-semibold">{r.value}</dd>
          </div>
        ))}
      </dl>
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <Link href="/invoices" className="rounded-full border border-ink/15 bg-white px-4 py-2 text-sm font-semibold">See all invoices</Link>
        <button type="button" onClick={() => setOpen(!open)} className="rounded-full bg-ink px-4 py-2 text-sm font-semibold text-white">
          {open ? "Hide plans" : s.pro ? "Extend Pro or buy a pack" : "Upgrade"}
        </button>
      </div>
      {open && <div className="mt-4"><Plans /></div>}
      <p className="mt-3 text-xs text-ink/50">Free invoices reset on the 1st of every month (India time).</p>
    </section>
  );
}
