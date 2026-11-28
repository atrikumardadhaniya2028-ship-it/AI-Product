"use client";
import { useState } from "react";
import type { Profile } from "@/lib/supabase";
import { missingFields, PAYMENT_MODES, type Draft, type DraftItem } from "@/lib/extract";
import { formatINR, invoiceTotal, lineTotal, round2 } from "@/lib/money";

type Biz = Pick<Profile, "custom_fields" | "std_fields">;

const input = (bad: boolean) =>
  `w-full rounded-xl border bg-white px-3 py-2.5 text-base outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 ${bad ? "border-red-500 bg-red-50/60" : "border-ink/15"}`;

/** The fields the server stores (no AI hints, no totals). */
export const toInvoiceInput = (d: Draft) => ({
  customer: d.customer?.trim() ?? "",
  items: d.items.map((it) => ({ description: it.description.trim(), qty: it.qty, rate: it.rate })),
  custom_values: d.custom_values,
  payment_mode: d.payment_mode,
  notes: d.notes?.trim() || null,
  due_date: d.due_date,
});

const num = (s: string) => (s.trim() === "" ? null : Number(s.replace(/[,₹\s]/g, "")));

export default function DraftForm({ biz, initial, onCreate, busy, error, submitLabel = "Create invoice" }: {
  biz: Biz; initial: Draft; onCreate: (d: Draft) => void; busy?: boolean; error?: string; submitLabel?: string;
}) {
  const [d, setD] = useState<Draft>(initial);
  const missing = missingFields(biz, d);
  const total = invoiceTotal(d.items);
  const set = (p: Partial<Draft>) => { setD({ ...d, ...p }); };
  const setItem = (i: number, p: Partial<DraftItem>) => set({ items: d.items.map((it, j) => (j === i ? { ...it, ...p } : it)) });

  return (
    <form onSubmit={(e) => { e.preventDefault(); if (!missing.length) onCreate(d); }} className="mt-6 rounded-3xl bg-white p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold">Check the details</h2>
        {missing.length > 0 && <span className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700">{missing.length} to fill</span>}
      </div>

      {d.items.map((it, i) =>
        it.choice && (
              <div key={i} className="mt-4 rounded-2xl bg-saffron/10 p-4">
                <p className="text-sm font-semibold">{it.description ? `${it.description}: is` : "Is"} {formatINR(it.choice.price)} the rate or the total?</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {[
                    { label: `${formatINR(it.choice.price)} per ${it.choice.unit ?? "unit"}`, rate: it.choice.price },
                    { label: `${formatINR(it.choice.price)} total`, rate: round2(it.choice.price / (it.qty || 1)) },
                  ].map((o) => (
                    <button key={o.label} type="button" onClick={() => setItem(i, { rate: o.rate })} aria-pressed={it.rate === o.rate}
                      className={`rounded-full px-4 py-2 text-sm font-semibold transition ${it.rate === o.rate ? "bg-brand text-white" : it.rate == null ? "bg-white ring-2 ring-red-400" : "bg-white ring-1 ring-ink/15"}`}>
                      {it.rate === o.rate && "✓ "}{o.label}
                    </button>
                  ))}
                </div>
              </div>
            )
      )}

      <label htmlFor="customer" className="mt-4 block text-sm font-semibold">Customer</label>
      <input id="customer" value={d.customer ?? ""} onChange={(e) => set({ customer: e.target.value })} placeholder="Customer name" className={`mt-1.5 ${input(!d.customer?.trim())}`} />

      {biz.custom_fields.map((f) => {
        const v = d.custom_values[f.key] ?? "";
        return (
          <div key={f.key} className="mt-4">
            <label htmlFor={`cf-${f.key}`} className="block text-sm font-semibold">{f.label}{!f.required && <span className="ml-1 font-normal text-ink/45">(optional)</span>}</label>
            <input id={`cf-${f.key}`} type={f.type === "date" ? "date" : "text"} inputMode={f.type === "number" ? "decimal" : undefined} value={v}
              onChange={(e) => set({ custom_values: { ...d.custom_values, [f.key]: e.target.value || null } })} className={`mt-1.5 ${input(f.required && !v.trim())}`} />
          </div>
        );
      })}

      <h3 className="mt-6 text-sm font-semibold">Items</h3>
      <ul className="mt-2 space-y-3">
        {d.items.map((it, i) => (
          <li key={i} className="rounded-2xl border border-ink/10 bg-cream/50 p-3">
            <label className="sr-only" htmlFor={`desc-${i}`}>Description</label>
            <input id={`desc-${i}`} value={it.description} onChange={(e) => setItem(i, { description: e.target.value })} placeholder="What for" className={input(!it.description.trim())} />
            <div className="mt-2 grid grid-cols-[1fr_1.4fr_auto] items-center gap-2">
              <div>
                <label htmlFor={`qty-${i}`} className="text-xs text-ink/55">Qty</label>
                <input id={`qty-${i}`} inputMode="decimal" value={it.qty ?? ""} onChange={(e) => setItem(i, { qty: num(e.target.value) })} className={input(!(it.qty! > 0))} />
              </div>
              <div>
                <label htmlFor={`rate-${i}`} className="text-xs text-ink/55">Rate (₹)</label>
                <input id={`rate-${i}`} inputMode="decimal" value={it.rate ?? ""} onChange={(e) => setItem(i, { rate: num(e.target.value) })} className={input(!(it.rate! > 0))} />
              </div>
              <div className="pt-4 text-right">
                <p className="text-sm font-semibold">{formatINR(lineTotal(it.qty, it.rate))}</p>
                {d.items.length > 1 && <button type="button" onClick={() => set({ items: d.items.filter((_, j) => j !== i) })} className="text-xs text-ink/50 underline">Remove</button>}
              </div>
            </div>
          </li>
        ))}
      </ul>
      <button type="button" onClick={() => set({ items: [...d.items, { description: "", qty: 1, rate: null }] })} className="mt-3 text-sm font-semibold text-brand underline underline-offset-4">+ Add item</button>

      <div className="mt-5 flex items-baseline justify-between border-t border-ink/10 pt-4">
        <span className="font-semibold">Total</span>
        <span className="text-2xl font-extrabold">{formatINR(total)}</span>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        <div>
          <label htmlFor="pm" className="block text-sm font-semibold">Payment mode</label>
          <select id="pm" value={d.payment_mode ?? ""} onChange={(e) => set({ payment_mode: e.target.value || null })} className={`mt-1.5 ${input(false)}`}>
            <option value="">Not set</option>
            {PAYMENT_MODES.map((m) => <option key={m}>{m}</option>)}
          </select>
        </div>
        {biz.std_fields.due_date && (
          <div>
            <label htmlFor="due" className="block text-sm font-semibold">Due date</label>
            <input id="due" type="date" value={d.due_date ?? ""} onChange={(e) => set({ due_date: e.target.value || null })} className={`mt-1.5 ${input(false)}`} />
          </div>
        )}
      </div>

      <label htmlFor="notes" className="mt-4 block text-sm font-semibold">Notes <span className="font-normal text-ink/45">(optional)</span></label>
      <textarea id="notes" rows={2} value={d.notes ?? ""} onChange={(e) => set({ notes: e.target.value || null })} className={`mt-1.5 ${input(false)}`} />

      {missing.length > 0 && (
        <p className="mt-4 text-sm text-red-700"><b>Still needed:</b> {missing.join(", ")}</p>
      )}
      <p role="alert" aria-live="polite" className="mt-3 text-sm text-red-600 empty:hidden">{error}</p>
      <button type="submit" disabled={missing.length > 0 || busy} className="mt-5 w-full rounded-full bg-ink py-4 font-semibold text-white transition disabled:opacity-35">
        {busy ? "Saving…" : `${submitLabel} · ${formatINR(total)}`}
      </button>
    </form>
  );
}
