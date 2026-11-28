"use client";
import { sampleInvoice } from "@/lib/presets";
import { ScaledSheet } from "@/components/InvoiceSheet";
import { StepTitle, type Draft } from "./ui";

export default function StepPreview({ d, onEdit }: { d: Draft; onEdit: (step: number) => void }) {
  const edits = [
    { step: 1, label: "Business" },
    { step: 2, label: "Payment" },
    { step: 3, label: "Brand" },
    { step: 4, label: "Fields" },
  ];
  return (
    <div>
      <StepTitle title="Here's your invoice" sub="Your details with a sample customer. You can change anything later in Settings." />
      <div className="overflow-hidden rounded-2xl shadow-xl shadow-ink/10 ring-1 ring-ink/5">
        <ScaledSheet biz={d} inv={sampleInvoice(d.business_type, d.custom_fields)} />
      </div>
      <p className="mt-4 text-sm font-semibold">Edit</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {edits.map((e) => (
          <button key={e.step} type="button" onClick={() => onEdit(e.step)} className="rounded-full border border-ink/15 bg-white px-4 py-2 text-sm font-semibold">{e.label}</button>
        ))}
      </div>
    </div>
  );
}
