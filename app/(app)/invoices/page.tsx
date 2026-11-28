"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { supabaseBrowser } from "@/lib/supabase";
import { formatDate, formatINR, invoiceNo } from "@/lib/money";

type Row = { id: string; number: number; customer: string | null; total: number; status: "paid" | "unpaid"; created_at: string };
const FILTERS = ["all", "unpaid", "paid"] as const;

export default function Invoices() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");
  const [busy, setBusy] = useState<string | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    supabaseBrowser()
      .from("invoices")
      .select("id, number, customer, total, status, created_at")
      .order("number", { ascending: false })
      .then(({ data, error }) => {
        if (error) {
          console.error("load invoices:", error.message);
          setErr("Couldn't load your invoices. Refresh to try again.");
        }
        setRows((data as Row[]) ?? []);
      });
  }, []);

  async function toggle(r: Row) {
    const status = r.status === "paid" ? "unpaid" : "paid";
    setBusy(r.id);
    setErr("");
    const res = await fetch(`/api/invoices/${r.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ status }) });
    setBusy(null);
    if (!res.ok) return setErr("Couldn't update that invoice. Try again.");
    setRows((all) => all!.map((x) => (x.id === r.id ? { ...x, status } : x)));
  }

  if (!rows) return <p className="mt-10 text-center text-ink/50">Loading…</p>;

  const unpaid = rows.filter((r) => r.status === "unpaid");
  const shown = filter === "all" ? rows : rows.filter((r) => r.status === filter);

  return (
    <main>
      <h1 className="text-2xl font-extrabold tracking-tight">Invoices</h1>

      {rows.length === 0 ? (
        <div className="mt-10 rounded-3xl bg-white p-8 text-center shadow-sm">
          <div aria-hidden className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-cream text-2xl">🧾</div>
          <p className="mt-4 font-semibold">No invoices yet</p>
          <p className="mt-1 text-sm text-ink/60">Invoices you make will show up here with their paid status.</p>
          <Link href="/app" className="mt-6 inline-block rounded-full bg-ink px-6 py-3 text-sm font-semibold text-white">Make your first invoice</Link>
        </div>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-white p-4 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-amber-700">To collect</p>
              <p className="mt-1 text-xl font-extrabold">{formatINR(unpaid.reduce((s, r) => s + Number(r.total), 0))}</p>
              <p className="text-xs text-ink/55">{unpaid.length} unpaid</p>
            </div>
            <div className="rounded-2xl bg-white p-4 shadow-sm">
              <p className="text-xs font-semibold uppercase tracking-wide text-brand">Paid</p>
              <p className="mt-1 text-xl font-extrabold">{formatINR(rows.filter((r) => r.status === "paid").reduce((s, r) => s + Number(r.total), 0))}</p>
              <p className="text-xs text-ink/55">{rows.length - unpaid.length} paid</p>
            </div>
          </div>

          <div role="tablist" aria-label="Filter invoices" className="mt-5 flex gap-2">
            {FILTERS.map((f) => (
              <button key={f} role="tab" aria-selected={filter === f} onClick={() => setFilter(f)}
                className={`rounded-full px-4 py-2 text-sm font-semibold capitalize ${filter === f ? "bg-ink text-white" : "bg-white text-ink/65 ring-1 ring-ink/10"}`}>
                {f}
              </button>
            ))}
          </div>

          <p role="alert" aria-live="polite" className="mt-3 text-sm text-red-600 empty:hidden">{err}</p>

          <ul className="mt-3 space-y-2.5">
            {shown.map((r) => (
              <li key={r.id} className="flex items-center gap-3 rounded-2xl bg-white p-4 shadow-sm">
                <Link href={`/invoices/${r.id}`} className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{r.customer || "—"}</p>
                  <p className="text-xs text-ink/55">{invoiceNo(r.number)} · {formatDate(r.created_at)}</p>
                  <p className="mt-1 font-bold">{formatINR(Number(r.total))}</p>
                </Link>
                <button onClick={() => toggle(r)} disabled={busy === r.id} aria-label={`Mark ${invoiceNo(r.number)} as ${r.status === "paid" ? "unpaid" : "paid"}`}
                  className={`shrink-0 rounded-full px-3.5 py-2 text-xs font-bold uppercase tracking-wide transition disabled:opacity-50 ${r.status === "paid" ? "bg-brand/15 text-brand-dark" : "bg-saffron/20 text-amber-800"}`}>
                  {r.status === "paid" ? "✓ Paid" : "Unpaid"}
                </button>
              </li>
            ))}
            {shown.length === 0 && <li className="py-8 text-center text-sm text-ink/50">No {filter} invoices.</li>}
          </ul>
          <p className="mt-4 text-center text-xs text-ink/45">Tap the status to switch between paid and unpaid.</p>
        </>
      )}
    </main>
  );
}
