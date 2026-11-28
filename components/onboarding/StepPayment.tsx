"use client";
import { useRef, useState } from "react";
import jsQR from "jsqr";
import { IFSC_RE, parseUpiQr, UPI_ID_RE } from "@/lib/upi";
import { Field, loadImage, StepTitle, type Draft, type StepProps } from "./ui";

const bankFilled = (b: Draft["bank"]) => Boolean(b && (b.account_name || b.account_no || b.ifsc));

export function validatePayment(d: Draft) {
  const e: Record<string, string> = {};
  if (d.upi_id && !UPI_ID_RE.test(d.upi_id)) e.upi_id = "UPI ID looks like name@bank, e.g. sharma@okhdfcbank.";
  const b = d.bank;
  if (bankFilled(b)) {
    if (!b!.account_no || !/^\d{6,20}$/.test(b!.account_no)) e.account_no = "Enter the account number (digits only).";
    if (!b!.ifsc || !IFSC_RE.test(b!.ifsc)) e.ifsc = "IFSC is 11 characters, like HDFC0001234.";
  }
  if (!d.upi_id && !bankFilled(b)) e.upi_id = "Add a UPI ID or bank details so customers can pay you.";
  return e;
}

/** Find a QR code in a photo or screenshot. */
async function readQr(file: File): Promise<string | null> {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    for (const max of [1000, 600, 1600]) {
      const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
      const c = document.createElement("canvas");
      c.width = Math.round(img.naturalWidth * k);
      c.height = Math.round(img.naturalHeight * k);
      const ctx = c.getContext("2d", { willReadFrequently: true })!;
      ctx.drawImage(img, 0, 0, c.width, c.height);
      const code = jsQR(ctx.getImageData(0, 0, c.width, c.height).data, c.width, c.height);
      if (code?.data) return code.data;
    }
    return null;
  } finally {
    URL.revokeObjectURL(url);
  }
}

export default function StepPayment({ d, set, errors, tags, title = true }: StepProps & { title?: boolean }) {
  const qrInput = useRef<HTMLInputElement>(null);
  const [qrMsg, setQrMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [showBank, setShowBank] = useState(bankFilled(d.bank) || !!errors.account_no || !!errors.ifsc);
  const bank = d.bank ?? { account_name: "", account_no: "", ifsc: "" };
  const setBank = (p: Partial<typeof bank>) => {
    const next = { ...bank, ...p };
    set({ bank: next.account_name || next.account_no || next.ifsc ? next : null });
  };

  async function onQr(file: File) {
    setQrMsg(null);
    try {
      const text = await readQr(file);
      if (!text) return setQrMsg({ ok: false, text: "Couldn't find a QR code in that image. Try a clearer photo or screenshot." });
      const upi = parseUpiQr(text);
      if (!upi) return setQrMsg({ ok: false, text: "This doesn't look like a UPI QR." });
      set({ upi_id: upi.upi_id, upi_name: upi.upi_name });
      setQrMsg({ ok: true, text: `Found ${upi.upi_id}${upi.upi_name ? ` (${upi.upi_name})` : ""}.` });
    } catch {
      setQrMsg({ ok: false, text: "Couldn't open that image. Try another one." });
    } finally {
      if (qrInput.current) qrInput.current.value = "";
    }
  }

  return (
    <div>
      {title && <StepTitle title="How do you get paid?" sub="Add a UPI ID or bank details. You need at least one." />}

      <div className="space-y-4">
        <Field id="upi_id" label="UPI ID" value={d.upi_id ?? ""} onChange={(v) => set({ upi_id: v.trim() || null })} error={errors.upi_id} tagged={tags?.has("upi_id")}
          placeholder="yourname@okhdfcbank" inputMode="email" autoCapitalize="none" autoCorrect="off" spellCheck={false} />

        <div className="flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-ink/40">
          <span className="h-px flex-1 bg-ink/10" />or<span className="h-px flex-1 bg-ink/10" />
        </div>

        <button type="button" onClick={() => qrInput.current?.click()} className="flex w-full items-center justify-center gap-2 rounded-xl border border-ink/15 bg-white py-3.5 font-semibold">
          <span aria-hidden>📷</span> Upload your UPI QR
        </button>
        <input ref={qrInput} type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && onQr(e.target.files[0])} />
        <p aria-live="polite" className={`min-h-5 text-sm ${qrMsg?.ok ? "text-brand" : "text-red-600"}`}>{qrMsg?.text}</p>

        {d.upi_id && (
          <Field id="upi_name" label="Name shown when paying" optional value={d.upi_name ?? ""} onChange={(v) => set({ upi_name: v || null })} hint="Defaults to your business name." />
        )}

        <p className="rounded-xl bg-brand/5 p-3 text-sm text-brand-dark">We&apos;ll make a fresh QR with the exact amount on every invoice.</p>

        {!showBank ? (
          <button type="button" onClick={() => setShowBank(true)} className="text-sm font-semibold text-brand underline underline-offset-4">+ Add bank details (optional)</button>
        ) : (
          <fieldset className="space-y-4 rounded-2xl border border-ink/10 bg-white/60 p-4">
            <legend className="px-1 text-sm font-semibold">Bank details {tags?.has("bank") && <span className="ml-1 rounded-full bg-saffron/20 px-2 py-0.5 text-[11px] text-amber-800">from your invoice</span>}</legend>
            <Field id="account_name" label="Account name" value={bank.account_name ?? ""} onChange={(v) => setBank({ account_name: v })} autoComplete="name" />
            <Field id="account_no" label="Account number" value={bank.account_no ?? ""} onChange={(v) => setBank({ account_no: v.replace(/\D/g, "") })} error={errors.account_no} inputMode="numeric" />
            <Field id="ifsc" label="IFSC" value={bank.ifsc ?? ""} onChange={(v) => setBank({ ifsc: v.toUpperCase().replace(/\s/g, "") })} error={errors.ifsc} maxLength={11} autoCapitalize="characters" placeholder="HDFC0001234" />
          </fieldset>
        )}
      </div>
    </div>
  );
}
