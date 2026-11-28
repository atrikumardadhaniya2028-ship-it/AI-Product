"use client";
import { BUSINESS_TYPES, keyFor, MAX_FIELDS, PRESET_FIELDS, type CustomField } from "@/lib/presets";
import { FromInvoice, StepTitle, type Draft, type StepProps } from "./ui";

const STD = [
  { k: "address", label: "Your address" },
  { k: "gstin", label: "GSTIN" },
  { k: "due_date", label: "Due date" },
  { k: "terms", label: "Payment terms" },
] as const;

export function validateFields(d: Draft) {
  const e: Record<string, string> = {};
  const keys = new Set<string>();
  d.custom_fields.forEach((f, i) => {
    if (!f.label.trim()) e[`field_${i}`] = "Give this field a name or remove it.";
    else if (keys.has(f.key)) e[`field_${i}`] = "You already have a field with this name.";
    keys.add(f.key);
  });
  return e;
}

const samePreset = (fields: CustomField[]) =>
  fields.length === 0 || Object.values(PRESET_FIELDS).some((p) => p.length === fields.length && p.every((f, i) => f.label === fields[i].label));

export default function StepFields({ d, set, errors, tags, title = true }: StepProps & { title?: boolean }) {
  const fields = d.custom_fields;
  const setFields = (f: CustomField[]) => set({ custom_fields: f });
  const update = (i: number, p: Partial<CustomField>) =>
    setFields(fields.map((f, j) => (j === i ? { ...f, ...p, ...(p.label !== undefined ? { key: keyFor(p.label) } : {}) } : f)));

  return (
    <div>
      {title && <StepTitle title="What do you do?" sub="We'll add the fields your invoices usually need. Change anything." />}

      <div className="grid grid-cols-2 gap-2.5">
        {BUSINESS_TYPES.map((b) => (
          <button key={b.id} type="button" aria-pressed={d.business_type === b.id}
            onClick={() => set({ business_type: b.id, ...(samePreset(fields) ? { custom_fields: PRESET_FIELDS[b.id] } : {}) })}
            className={`flex items-center gap-2.5 rounded-2xl border-2 bg-white px-4 py-3.5 text-left font-semibold transition ${d.business_type === b.id ? "border-brand text-brand-dark" : "border-transparent shadow-sm"} ${b.id === "other" ? "col-span-2" : ""}`}>
            <span aria-hidden className="text-xl">{b.emoji}</span>{b.label}
          </button>
        ))}
      </div>

      <h3 className="mt-7 flex items-center text-sm font-semibold">
        Your fields <span className="ml-1 font-normal text-ink/45">({fields.length}/{MAX_FIELDS})</span>
        {tags?.has("custom_fields") && <FromInvoice />}
      </h3>
      <p className="text-xs text-ink/50">Extra details printed on each invoice, like Student name or Event date.</p>
      <ul className="mt-3 space-y-2.5">
        {fields.map((f, i) => (
          <li key={i} className="rounded-2xl bg-white p-3 shadow-sm">
            <div className="flex gap-2">
              <label className="sr-only" htmlFor={`fl-${i}`}>Field name</label>
              <input id={`fl-${i}`} value={f.label} onChange={(e) => update(i, { label: e.target.value })} placeholder="Field name" maxLength={40}
                className={`min-w-0 flex-1 rounded-lg border px-3 py-2 text-base outline-none focus:border-brand ${errors[`field_${i}`] ? "border-red-500" : "border-ink/15"}`} />
              <label className="sr-only" htmlFor={`ft-${i}`}>Type</label>
              <select id={`ft-${i}`} value={f.type} onChange={(e) => update(i, { type: e.target.value as CustomField["type"] })} className="rounded-lg border border-ink/15 bg-white px-2 text-sm">
                <option value="text">Text</option>
                <option value="number">Number</option>
                <option value="date">Date</option>
              </select>
              <button type="button" onClick={() => setFields(fields.filter((_, j) => j !== i))} aria-label={`Remove ${f.label || "field"}`} className="grid w-9 place-items-center rounded-lg text-lg text-ink/45 hover:bg-red-50 hover:text-red-600">×</button>
            </div>
            <label className="mt-2 flex items-center gap-2 text-sm text-ink/70">
              <input type="checkbox" checked={f.required} onChange={(e) => update(i, { required: e.target.checked })} className="h-4 w-4 accent-brand" />
              Required on every invoice
            </label>
            {errors[`field_${i}`] && <p className="mt-1 text-sm text-red-600">{errors[`field_${i}`]}</p>}
          </li>
        ))}
      </ul>
      {fields.length < MAX_FIELDS && (
        <button type="button" onClick={() => setFields([...fields, { key: "", label: "", type: "text", required: false }])}
          className="mt-3 w-full rounded-2xl border-2 border-dashed border-ink/15 py-3 text-sm font-semibold text-ink/60">+ Add a field</button>
      )}

      <h3 className="mt-7 text-sm font-semibold">Show on invoices</h3>
      <div className="mt-2 divide-y divide-ink/5 rounded-2xl bg-white shadow-sm">
        {STD.map(({ k, label }) => (
          <label key={k} className="flex items-center justify-between px-4 py-3">
            <span>{label}</span>
            <input type="checkbox" role="switch" checked={d.std_fields[k]} onChange={(e) => set({ std_fields: { ...d.std_fields, [k]: e.target.checked } })} className="h-5 w-5 accent-brand" />
          </label>
        ))}
      </div>

      <label htmlFor="terms" className="mt-6 flex items-center text-sm font-semibold">
        Default payment terms <span className="ml-1 font-normal text-ink/45">(optional)</span>
        {tags?.has("default_terms") && <FromInvoice />}
      </label>
      <textarea id="terms" rows={2} value={d.default_terms ?? ""} onChange={(e) => set({ default_terms: e.target.value || null })} placeholder="Pay within 7 days"
        className="mt-1.5 w-full rounded-xl border border-ink/15 bg-white px-4 py-3 text-base outline-none focus:border-brand" />
    </div>
  );
}
