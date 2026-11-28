"use client";
import type { Profile } from "@/lib/supabase";
import { keyFor } from "@/lib/presets";

export type Draft = Profile;
export type StepProps = {
  d: Draft;
  set: (patch: Partial<Draft>) => void;
  errors: Record<string, string>;
  tags?: Set<string>; // fields pre-filled from an uploaded invoice
};

export function FromInvoice() {
  return <span className="ml-2 rounded-full bg-saffron/20 px-2 py-0.5 text-[11px] font-semibold text-amber-800">from your invoice</span>;
}

export function Field({
  id, label, value, onChange, error, tagged, optional, hint, ...rest
}: {
  id: string; label: string; value: string; onChange: (v: string) => void; error?: string; tagged?: boolean; optional?: boolean; hint?: string;
} & Omit<React.InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "id">) {
  return (
    <div>
      <label htmlFor={id} className="flex items-center text-sm font-semibold">
        {label}
        {optional && <span className="ml-1 font-normal text-ink/45">(optional)</span>}
        {tagged && <FromInvoice />}
      </label>
      <input
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!!error}
        aria-describedby={error ? `${id}-err` : undefined}
        className={`mt-1.5 w-full rounded-xl border bg-white px-4 py-3 text-base outline-none transition focus:border-brand focus:ring-2 focus:ring-brand/20 ${error ? "border-red-500" : tagged ? "border-saffron" : "border-ink/15"}`}
        {...rest}
      />
      {hint && !error && <p className="mt-1 text-xs text-ink/50">{hint}</p>}
      {error && <p id={`${id}-err`} className="mt-1 text-sm text-red-600">{error}</p>}
    </div>
  );
}

export function StepTitle({ title, sub }: { title: string; sub?: string }) {
  return (
    <div className="mb-6">
      <h2 className="text-2xl font-extrabold tracking-tight">{title}</h2>
      {sub && <p className="mt-1 text-ink/60">{sub}</p>}
    </div>
  );
}

/** Downscale a photo in the browser: smaller uploads, faster on mobile data. */
export async function shrinkImage(file: File, max = 1600, type = "image/jpeg", quality = 0.85): Promise<Blob> {
  const url = URL.createObjectURL(file);
  try {
    const img = await loadImage(url);
    const k = Math.min(1, max / Math.max(img.naturalWidth, img.naturalHeight));
    const c = document.createElement("canvas");
    c.width = Math.round(img.naturalWidth * k);
    c.height = Math.round(img.naturalHeight * k);
    c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    return await new Promise((res, rej) => c.toBlob((b) => (b ? res(b) : rej(new Error("toBlob failed"))), type, quality));
  } finally {
    URL.revokeObjectURL(url);
  }
}

export function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => res(img);
    img.onerror = () => rej(new Error("Couldn't open that image."));
    img.src = src;
  });
}

export const toBase64 = (b: Blob) =>
  new Promise<string>((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result).split(",")[1]);
    r.onerror = () => rej(r.error);
    r.readAsDataURL(b);
  });

/** Which profile columns each step saves. */
export function patchFor(step: number, d: Draft): Partial<Profile> {
  switch (step) {
    case 1: return { business_name: d.business_name?.trim() || null, owner_name: d.owner_name?.trim() || null, phone: d.phone?.trim() || null, address: d.address?.trim() || null, gstin: d.gstin || null,
      std_fields: d.gstin && !d.std_fields.gstin ? { ...d.std_fields, gstin: true } : d.std_fields };
    case 2: return { upi_id: d.upi_id || null, upi_name: d.upi_name?.trim() || null, bank: d.bank };
    case 3: return { logo_url: d.logo_url, accent_color: d.accent_color, template: d.template };
    case 4: return { business_type: d.business_type, custom_fields: d.custom_fields.map((f) => ({ ...f, label: f.label.trim(), key: keyFor(f.label) })), std_fields: d.std_fields, default_terms: d.default_terms?.trim() || null };
    default: return {};
  }
}

