"use client";
import { GSTIN_RE } from "@/lib/upi";
import { Field, StepTitle, type Draft, type StepProps } from "./ui";

export function validateBusiness(d: Draft) {
  const e: Record<string, string> = {};
  if (!d.business_name?.trim()) e.business_name = "Enter your business name.";
  if (d.gstin && !GSTIN_RE.test(d.gstin)) e.gstin = "GSTIN should be 15 characters, like 22AAAAA0000A1Z5.";
  if (d.phone && !/^[+\d][\d\s-]{6,16}$/.test(d.phone)) e.phone = "Enter a valid phone number.";
  return e;
}

export default function StepBusiness({ d, set, errors, tags, title = true }: StepProps & { title?: boolean }) {
  const t = (k: string) => tags?.has(k);
  return (
    <div>
      {title && <StepTitle title="Your business" sub="This goes at the top of every invoice." />}
      <div className="space-y-4">
        <Field id="business_name" label="Business name" value={d.business_name ?? ""} onChange={(v) => set({ business_name: v })} error={errors.business_name} tagged={t("business_name")} placeholder="Sharma Tuitions" autoComplete="organization" />
        <Field id="owner_name" label="Your name" optional value={d.owner_name ?? ""} onChange={(v) => set({ owner_name: v })} tagged={t("owner_name")} autoComplete="name" />
        <Field id="phone" label="Phone" optional value={d.phone ?? ""} onChange={(v) => set({ phone: v })} error={errors.phone} tagged={t("phone")} inputMode="tel" autoComplete="tel" placeholder="98765 43210" />
        <div>
          <label htmlFor="address" className="text-sm font-semibold">
            Address <span className="font-normal text-ink/45">(optional)</span>
            {t("address") && <span className="ml-2 rounded-full bg-saffron/20 px-2 py-0.5 text-[11px] font-semibold text-amber-800">from your invoice</span>}
          </label>
          <textarea id="address" rows={2} value={d.address ?? ""} onChange={(e) => set({ address: e.target.value })} autoComplete="street-address"
            className={`mt-1.5 w-full rounded-xl border bg-white px-4 py-3 text-base outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 ${t("address") ? "border-saffron" : "border-ink/15"}`} />
        </div>
        <Field id="gstin" label="GSTIN" optional value={d.gstin ?? ""} onChange={(v) => set({ gstin: v.toUpperCase().replace(/\s/g, "") || null })} error={errors.gstin} tagged={t("gstin")} maxLength={15} autoCapitalize="characters" placeholder="22AAAAA0000A1Z5" />
      </div>
    </div>
  );
}
