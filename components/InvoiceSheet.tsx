"use client";
import { useEffect, useRef, useState } from "react";
import QRCode from "qrcode";
import type { Profile } from "@/lib/supabase";
import { amountInWords, badgeText, formatDate, formatINR, invoiceNo, invoiceTotal, lineTotal } from "@/lib/money";
import { upiLink } from "@/lib/upi";
import { textOn } from "@/lib/color";

export type SheetBiz = Pick<Profile, "business_name" | "owner_name" | "phone" | "address" | "gstin" | "upi_id" | "upi_name" | "bank" |
  "logo_url" | "accent_color" | "template" | "custom_fields" | "std_fields" | "default_terms">;

export type SheetInvoice = {
  number: number;
  date: string;
  customer: string | null;
  items: { description: string; qty: number | null; rate: number | null }[];
  custom_values: Record<string, string | null>;
  due_date: string | null;
  notes: string | null;
  payment_mode: string | null;
  show_badge?: boolean;
};

const W = 595; // A4 width in points; the PDF in step 5 uses the same layout

/** HTML rendering of one invoice page. Mobile browsers can't show PDFs inline, so previews use this. */
export default function InvoiceSheet({ biz, inv }: { biz: SheetBiz; inv: SheetInvoice }) {
  const accent = biz.accent_color || "#111827";
  const on = textOn(accent);
  const t = biz.template || "clean";
  const total = invoiceTotal(inv.items);
  const no = invoiceNo(inv.number);
  const std = biz.std_fields;
  const [qr, setQr] = useState<string | null>(null);

  useEffect(() => {
    if (!biz.upi_id || total <= 0) return setQr(null);
    const link = upiLink({ upi_id: biz.upi_id, name: biz.upi_name || biz.business_name || "", amount: total, note: no });
    QRCode.toDataURL(link, { margin: 0, width: 240 }).then(setQr).catch(() => setQr(null));
  }, [biz.upi_id, biz.upi_name, biz.business_name, total, no]);

  const small = t === "compact";
  const fs = small ? 9.5 : 10.5;
  const pad = small ? 28 : 36;
  const fieldRows = biz.custom_fields
    .map((f) => ({ label: f.label, value: inv.custom_values[f.key] }))
    .filter((r) => r.value)
    .map((r) => ({ ...r, value: biz.custom_fields.find((f) => f.label === r.label)?.type === "date" ? formatDate(r.value!) : r.value! }));
  const bank = biz.bank?.account_no ? biz.bank : null;

  const logo = biz.logo_url ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={biz.logo_url} alt="" style={{ height: small ? 34 : 44, maxWidth: 140, objectFit: "contain" }} />
  ) : null;

  const from = (
    <div>
      <div style={{ fontSize: small ? 15 : 18, fontWeight: 800, lineHeight: 1.2 }}>{biz.business_name || "Your business"}</div>
      <div style={{ opacity: 0.8, marginTop: 3, lineHeight: 1.45 }}>
        {biz.owner_name && <div>{biz.owner_name}</div>}
        {std.address && biz.address && <div style={{ whiteSpace: "pre-line" }}>{biz.address}</div>}
        {biz.phone && <div>{biz.phone}</div>}
        {std.gstin && biz.gstin && <div>GSTIN: {biz.gstin}</div>}
      </div>
    </div>
  );

  const meta = (
    <div style={{ textAlign: "right" }}>
      <div style={{ fontSize: small ? 18 : 24, fontWeight: 800, letterSpacing: 0.5 }}>Invoice</div>
      <div style={{ marginTop: 4, lineHeight: 1.5 }}>
        <div><b>{no}</b></div>
        <div>Date: {formatDate(inv.date)}</div>
        {std.due_date && inv.due_date && <div>Due: {formatDate(inv.due_date)}</div>}
      </div>
    </div>
  );

  return (
    <div style={{ width: W, minHeight: W * 1.414, background: "#fff", color: "#111827", fontSize: fs, fontFamily: "system-ui, sans-serif", display: "flex", flexDirection: "column" }}>
      {t === "bold" ? (
        <div style={{ background: accent, color: on, padding: `${pad}px ${pad}px ${pad - 8}px`, display: "flex", justifyContent: "space-between", gap: 16 }}>
          <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
            {logo && <div style={{ background: "#fff", borderRadius: 6, padding: 4 }}>{logo}</div>}
            {from}
          </div>
          {meta}
        </div>
      ) : (
        <div style={{ borderTop: t === "clean" ? `6px solid ${accent}` : "none", borderLeft: t === "compact" ? `5px solid ${accent}` : "none", padding: `${pad}px ${pad}px 0`, display: "flex", justifyContent: "space-between", gap: 16 }}>
          <div style={{ display: "flex", gap: 12, alignItems: "flex-start", flexDirection: t === "clean" ? "column" : "row" }}>
            {logo}
            {from}
          </div>
          <div style={{ color: t === "clean" ? accent : undefined }}>{meta}</div>
        </div>
      )}

      <div style={{ padding: `${small ? 16 : 22}px ${pad}px 0`, display: "flex", justifyContent: "space-between", gap: 16 }}>
        <div>
          <div style={{ fontSize: fs - 1.5, textTransform: "uppercase", letterSpacing: 1, opacity: 0.6, fontWeight: 700 }}>Bill to</div>
          <div style={{ fontSize: fs + 2, fontWeight: 700, marginTop: 2 }}>{inv.customer || "—"}</div>
        </div>
        {fieldRows.length > 0 && (
          <div style={{ textAlign: "right", lineHeight: 1.5 }}>
            {fieldRows.map((r) => <div key={r.label}><span style={{ opacity: 0.6 }}>{r.label}:</span> {r.value}</div>)}
          </div>
        )}
      </div>

      <div style={{ padding: `${small ? 14 : 20}px ${pad}px 0` }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr style={{ background: t === "clean" ? "#f3f4f6" : accent, color: t === "clean" ? "#111827" : on }}>
              {["Description", "Qty", "Rate", "Amount"].map((h, i) => (
                <th key={h} style={{ textAlign: i ? "right" : "left", padding: small ? "5px 6px" : "7px 8px", fontWeight: 700 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {inv.items.map((it, i) => (
              <tr key={i} style={{ borderBottom: "1px solid #e5e7eb" }}>
                <td style={{ padding: small ? "5px 6px" : "8px" }}>{it.description}</td>
                <td style={{ padding: small ? "5px 6px" : "8px", textAlign: "right" }}>{it.qty ?? "—"}</td>
                <td style={{ padding: small ? "5px 6px" : "8px", textAlign: "right" }}>{it.rate == null ? "—" : formatINR(it.rate)}</td>
                <td style={{ padding: small ? "5px 6px" : "8px", textAlign: "right" }}>{formatINR(lineTotal(it.qty, it.rate))}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <div style={{ display: "flex", justifyContent: "flex-end", marginTop: 10 }}>
          <div style={{ minWidth: 200, borderTop: `2px solid ${accent}`, paddingTop: 6, display: "flex", justifyContent: "space-between", fontSize: fs + 3, fontWeight: 800 }}>
            <span>Total</span><span>{formatINR(total)}</span>
          </div>
        </div>
        <div style={{ textAlign: "right", marginTop: 4, opacity: 0.7, fontStyle: "italic" }}>{amountInWords(total)}</div>
      </div>

      <div style={{ flex: 1 }} />

      <div style={{ padding: `0 ${pad}px ${pad}px`, display: "flex", justifyContent: "space-between", gap: 20, alignItems: "flex-end" }}>
        <div style={{ lineHeight: 1.55, maxWidth: 330 }}>
          {inv.payment_mode && <div><b>Payment mode:</b> {inv.payment_mode}</div>}
          {bank && (
            <div style={{ marginTop: 6 }}>
              <b>Bank transfer</b>
              {bank.account_name && <div>{bank.account_name}</div>}
              <div>A/c {bank.account_no} · IFSC {bank.ifsc}</div>
            </div>
          )}
          {std.terms && biz.default_terms && <div style={{ marginTop: 6 }}><b>Terms:</b> {biz.default_terms}</div>}
          {inv.notes && <div style={{ marginTop: 6 }}><b>Notes:</b> {inv.notes}</div>}
        </div>
        {biz.upi_id && (
          <div style={{ textAlign: "center", flexShrink: 0 }}>
            {qr ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={qr} alt="UPI QR code" style={{ width: small ? 92 : 108, height: small ? 92 : 108 }} />
            ) : (
              <div style={{ width: small ? 92 : 108, height: small ? 92 : 108, background: "#f3f4f6" }} />
            )}
            <div style={{ marginTop: 4, fontWeight: 700 }}>Scan to pay {formatINR(total)}</div>
            <div style={{ opacity: 0.7 }}>{biz.upi_id}</div>
          </div>
        )}
      </div>
      {inv.show_badge && <div style={{ textAlign: "center", fontSize: fs - 2, color: "#9ca3af", padding: `0 ${pad}px 14px`, marginTop: -pad + 14 }}>{badgeText()}</div>}
    </div>
  );
}

/** The sheet scaled down to fit its container's width. */
export function ScaledSheet({ biz, inv, className = "" }: { biz: SheetBiz; inv: SheetInvoice; className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0);
  const [h, setH] = useState(0);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(() => {
      setScale(el.clientWidth / W);
      setH(inner.current?.offsetHeight ?? W * 1.414);
    });
    ro.observe(el);
    if (inner.current) ro.observe(inner.current);
    return () => ro.disconnect();
  }, []);
  return (
    <div ref={box} className={`overflow-hidden ${className}`} style={{ height: scale ? h * scale : undefined, aspectRatio: scale ? undefined : "1 / 1.414" }}>
      <div ref={inner} style={{ width: W, transform: `scale(${scale})`, transformOrigin: "top left", visibility: scale ? "visible" : "hidden" }}>
        <InvoiceSheet biz={biz} inv={inv} />
      </div>
    </div>
  );
}
