"use client";
import { useCallback, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import QRCode from "qrcode";
import { supabaseBrowser, type Profile } from "@/lib/supabase";
import { formatDate, formatINR, invoiceNo, invoiceTotal } from "@/lib/money";
import { upiLink } from "@/lib/upi";
import { ScaledSheet, type SheetBiz, type SheetInvoice } from "@/components/InvoiceSheet";
import DraftForm, { toInvoiceInput } from "@/components/DraftForm";
import type { Draft } from "@/lib/extract";

type Row = SheetInvoice & { id: string; status: "paid" | "unpaid"; created_at: string; total: number };

/** react-pdf can't use SVG or cross-origin URLs, so the logo is redrawn as a PNG data URL. */
async function logoDataUrl(url: string): Promise<string | null> {
  try {
    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = url;
    await img.decode();
    const k = Math.min(1, 400 / Math.max(img.naturalWidth || 400, img.naturalHeight || 400));
    const c = document.createElement("canvas");
    c.width = Math.round((img.naturalWidth || 400) * k);
    c.height = Math.round((img.naturalHeight || 400) * k);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return c.toDataURL("image/png");
  } catch (e) {
    console.error("logo for pdf:", e);
    return null;
  }
}

async function buildPdf(biz: SheetBiz, inv: SheetInvoice): Promise<Blob> {
  const [{ pdf }, { default: InvoicePdf, registerFonts }] = await Promise.all([import("@react-pdf/renderer"), import("@/components/InvoicePdf")]);
  registerFonts(location.origin);
  const total = invoiceTotal(inv.items);
  const [logo, qr] = await Promise.all([
    biz.logo_url ? logoDataUrl(biz.logo_url) : Promise.resolve(null),
    biz.upi_id && total > 0
      ? QRCode.toDataURL(upiLink({ upi_id: biz.upi_id, name: biz.upi_name || biz.business_name || "", amount: total, note: invoiceNo(inv.number) }), { margin: 0, width: 300 })
      : Promise.resolve(null),
  ]);
  return pdf(<InvoicePdf biz={biz} inv={inv} logo={logo} qr={qr} />).toBlob();
}

export default function InvoicePage() {
  const { id } = useParams<{ id: string }>();
  const [biz, setBiz] = useState<SheetBiz | null>(null);
  const [inv, setInv] = useState<Row | null>(null);
  const [file, setFile] = useState<File | null>(null);
  const [err, setErr] = useState("");
  const [msg, setMsg] = useState("");
  const [editing, setEditing] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const supabase = supabaseBrowser();
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const [{ data: p }, { data: i, error }] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", user.id).single(),
      supabase.from("invoices").select("*").eq("id", id).maybeSingle(),
    ]);
    if (error || !i) return setErr("Invoice not found.");
    setBiz(p as Profile);
    setInv({ ...(i as Row), date: (i as Row).created_at });
  }, [id]);

  useEffect(() => { load(); }, [load]);

  // Build the PDF as soon as the invoice loads, so Share can run straight from the tap (browsers require that).
  useEffect(() => {
    if (!biz || !inv) return;
    setFile(null);
    let live = true;
    buildPdf(biz, inv)
      .then((blob) => live && setFile(new File([blob], `${invoiceNo(inv.number)}-${(inv.customer ?? "").replace(/[^\p{L}\p{M}\p{N}]+/gu, "-").replace(/^-|-$/g, "") || "invoice"}.pdf`, { type: "application/pdf" })))
      .catch((e) => { console.error("pdf:", e); if (live) setErr("Couldn't make the PDF. Refresh to try again."); });
    return () => { live = false; };
  }, [biz, inv]);

  function download() {
    if (!file) return;
    const a = document.createElement("a");
    a.href = URL.createObjectURL(file);
    a.download = file.name;
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }

  async function share() {
    if (!file || !inv) return;
    const data = { files: [file], title: invoiceNo(inv.number), text: `${invoiceNo(inv.number)} · ${formatINR(inv.total)}` };
    if (navigator.canShare?.(data)) {
      try { await navigator.share(data); } catch (e) { if ((e as Error).name !== "AbortError") download(); }
    } else {
      download();
      setMsg("Sharing isn't supported in this browser, so the PDF was downloaded instead.");
    }
  }

  async function patch(body: object) {
    setBusy(true);
    setErr("");
    const res = await fetch(`/api/invoices/${id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const json = await res.json().catch(() => ({}));
    setBusy(false);
    if (!res.ok) { setErr(json.error || "Couldn't save. Try again."); return false; }
    return true;
  }

  async function togglePaid() {
    if (!inv) return;
    const status = inv.status === "paid" ? "unpaid" : "paid";
    if (await patch({ status })) setInv({ ...inv, status });
  }

  async function saveEdit(d: Draft) {
    if (await patch({ invoice: toInvoiceInput(d) })) {
      setEditing(false);
      await load();
      window.scrollTo({ top: 0 });
    }
  }

  if (err && !inv) return <p className="mt-10 rounded-xl bg-red-50 p-4 text-red-700">{err} <Link href="/invoices" className="underline">All invoices</Link></p>;
  if (!inv || !biz) return <p className="mt-10 text-center text-ink/50">Loading…</p>;

  const draft: Draft = { customer: inv.customer, items: inv.items, custom_values: inv.custom_values ?? {}, payment_mode: inv.payment_mode, notes: inv.notes, due_date: inv.due_date, missing: [] };

  return (
    <main>
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight">{invoiceNo(inv.number)}</h1>
          <p className="mt-0.5 text-ink/60">{inv.customer} · {formatDate(inv.created_at)}</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide ${inv.status === "paid" ? "bg-brand/15 text-brand-dark" : "bg-saffron/20 text-amber-800"}`}>{inv.status}</span>
      </div>

      {editing ? (
        <>
          <DraftForm biz={biz} initial={draft} onCreate={saveEdit} busy={busy} error={err} submitLabel="Save changes" />
          <button onClick={() => { setEditing(false); setErr(""); }} className="mt-3 w-full py-3 font-semibold text-ink/60">Cancel</button>
        </>
      ) : (
        <>
          <div className="mt-5 overflow-hidden rounded-2xl bg-white shadow-xl shadow-ink/10 ring-1 ring-ink/5">
            <ScaledSheet biz={biz} inv={inv} />
          </div>

          <div className="mt-5 grid grid-cols-2 gap-3">
            <button onClick={share} disabled={!file} className="col-span-2 flex items-center justify-center gap-2 rounded-full bg-[#1fa855] py-4 font-semibold text-white disabled:opacity-50">
              <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="M4 12v7a1 1 0 001 1h14a1 1 0 001-1v-7M16 6l-4-4-4 4M12 2v13" /></svg>
              {file ? "Share PDF" : "Preparing PDF…"}
            </button>
            <button onClick={download} disabled={!file} className="rounded-full border border-ink/15 bg-white py-3.5 font-semibold disabled:opacity-50">Download</button>
            <button onClick={togglePaid} disabled={busy} className="rounded-full border border-ink/15 bg-white py-3.5 font-semibold disabled:opacity-50">
              {inv.status === "paid" ? "Mark unpaid" : "Mark paid"}
            </button>
            <button onClick={() => setEditing(true)} className="col-span-2 rounded-full py-3 font-semibold text-ink/70 underline underline-offset-4">Edit invoice</button>
          </div>
          <p role="alert" aria-live="polite" className="mt-3 text-center text-sm empty:hidden">
            {err && <span className="text-red-600">{err}</span>}
            {msg && !err && <span className="text-ink/60">{msg}</span>}
          </p>
          <Link href="/app" className="mt-6 block rounded-full bg-ink py-4 text-center font-semibold text-white">New invoice</Link>
        </>
      )}
    </main>
  );
}
