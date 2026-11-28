import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import type { Profile } from "@/lib/supabase";
import { round2, todayIST } from "@/lib/money";

export const EXTRACT_MODEL = "claude-haiku-5-5";
export const PAYMENT_MODES = ["UPI", "Cash", "Bank transfer", "Card", "Cheque"] as const;

type Biz = Pick<Profile, "custom_fields" | "std_fields" | "business_type">;

export type DraftItem = {
  description: string;
  qty: number | null;
  rate: number | null;
  /** Set when a number could be the rate or the line total. The user picks. */
  choice?: { price: number; unit: string | null };
};
export type Draft = {
  customer: string | null;
  items: DraftItem[];
  custom_values: Record<string, string | null>;
  payment_mode: string | null;
  notes: string | null;
  due_date: string | null;
  missing: string[];
};

const ns = { type: ["string", "null"] } as const;
const nn = { type: ["number", "null"] } as const;

/** Tool schema built from this user's own fields, so Claude fills exactly what their invoice needs. */
export function extractTool(b: Biz): Anthropic.Tool {
  const custom: Record<string, unknown> = {};
  for (const f of b.custom_fields) {
    custom[f.key] = f.type === "number"
      ? { ...nn, description: f.label }
      : { ...ns, description: f.type === "date" ? `${f.label} (YYYY-MM-DD)` : f.label };
  }
  const props: Record<string, unknown> = {
    is_invoice_request: { type: "boolean", description: "false if the text is not asking for a bill/invoice (greetings, noise, unrelated)." },
    customer_name: { ...ns, description: "Who the bill is for, in Latin script (e.g. 'Sharma'). null if not said." },
    items: {
      type: "array",
      items: {
        type: "object",
        additionalProperties: false,
        required: ["description", "qty", "unit", "price", "price_is"],
        properties: {
          description: { type: "string", description: "Short English description, e.g. 'Tuition sessions'." },
          qty: { ...nn, description: "Quantity if said (8 sessions -> 8, 3 hours -> 3). null if not said." },
          unit: { ...ns, description: "Singular unit word if any: hour, session, piece, day." },
          price: { ...nn, description: "The rupee number said for this item, exactly as said. null if no amount was said." },
          price_is: { type: "string", enum: ["per_unit", "total", "unclear"], description: "per_unit if said 'per'/'each'/'ka rate'; total if clearly the whole amount; unclear if it could be either." },
        },
      },
    },
    custom_values: {
      type: "object",
      additionalProperties: false,
      required: b.custom_fields.map((f) => f.key),
      properties: custom,
    },
    payment_mode: { type: "string", enum: [...PAYMENT_MODES, "not_said"] },
    notes: { ...ns, description: "Any extra note the user asked to add. null otherwise." },
    missing_or_ambiguous: { type: "array", items: { type: "string" }, description: "Short phrases for anything missing or unclear, e.g. 'customer name', 'rate per session'." },
  };
  if (b.std_fields.due_date) props.due_date = { ...ns, description: "Due date as YYYY-MM-DD if said (resolve 'next Friday' from today). null if not said." };
  return {
    name: "make_invoice_draft",
    description: "Fill an invoice draft from what the user said. Never invent amounts, names or values.",
    strict: true,
    input_schema: { type: "object", additionalProperties: false, required: Object.keys(props), properties: props } as Anthropic.Tool.InputSchema,
  };
}

export function systemPrompt(b: Biz) {
  return `You turn short voice notes or texts from an Indian ${b.business_type ?? "small business"} into invoice drafts. Input may be English, Hindi or Hinglish ("Sharma ko March ke 8 sessions ka bill, 500 per session").
Today is ${todayIST()} (India).
Rules:
- Only use what the user said. If a value isn't said, use null. Never invent or estimate amounts, quantities, names or dates.
- Never calculate totals.
- "500 per session", "500 each", "500 ka rate" -> price 500, price_is per_unit.
- "3 hours tuition 1500" -> qty 3, price 1500, price_is unclear (could be per hour or total).
- One amount with no quantity ("website design 15000") -> qty null, price 15000, price_is total.
- Write customer names in Latin script, even if given in Devanagari.
- Call make_invoice_draft exactly once.`;
}

export const extractSchema = (b: Biz) =>
  z.object({
    is_invoice_request: z.boolean(),
    customer_name: z.string().nullable(),
    items: z.array(z.object({ description: z.string(), qty: z.number().nullable(), unit: z.string().nullable(), price: z.number().nullable(), price_is: z.enum(["per_unit", "total", "unclear"]) })),
    custom_values: z.record(z.string(), z.union([z.string(), z.number()]).nullable()),
    payment_mode: z.enum([...PAYMENT_MODES, "not_said"]),
    notes: z.string().nullable(),
    missing_or_ambiguous: z.array(z.string()),
    due_date: b.std_fields.due_date ? z.string().nullable() : z.undefined().optional(),
  });

/** Turn Claude's raw answer into a draft. All arithmetic happens here, in code. */
export function toDraft(b: Biz, o: z.infer<ReturnType<typeof extractSchema>>): Draft {
  const pos = (n: number | null) => (n != null && Number.isFinite(n) && n > 0 ? round2(n) : null);
  const items: DraftItem[] = o.items.map((it) => {
    const qty = pos(it.qty);
    const price = pos(it.price);
    const description = it.description.trim();
    if (price == null) return { description, qty: qty ?? 1, rate: null };
    if (qty == null) return { description, qty: 1, rate: price }; // a lump sum: 1 × price
    if (it.price_is === "per_unit" || qty === 1) return { description, qty, rate: price };
    if (it.price_is === "total") return { description, qty, rate: round2(price / qty) };
    return { description, qty, rate: null, choice: { price, unit: it.unit?.trim() || null } };
  });

  const custom_values: Record<string, string | null> = {};
  for (const f of b.custom_fields) {
    const v = o.custom_values[f.key];
    let s = v == null || v === "" ? null : String(v).trim();
    if (s && f.type === "date" && !/^\d{4}-\d{2}-\d{2}$/.test(s)) s = null;
    if (s && f.type === "number" && !Number.isFinite(Number(s))) s = null;
    custom_values[f.key] = s;
  }
  const due = typeof o.due_date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(o.due_date) ? o.due_date : null;
  const draft: Draft = {
    customer: o.customer_name?.trim() || null,
    items: items.length ? items : [{ description: "", qty: 1, rate: null }],
    custom_values,
    payment_mode: o.payment_mode === "not_said" ? null : o.payment_mode,
    notes: o.notes?.trim() || null,
    due_date: due,
    missing: [],
  };
  draft.missing = [...new Set([...missingFields(b, draft), ...o.missing_or_ambiguous.map((m) => m.trim()).filter(Boolean)])];
  return draft;
}

/** What still has to be filled before the invoice can be created. Used by the server and the form. */
export function missingFields(b: Pick<Biz, "custom_fields">, d: Draft): string[] {
  const m: string[] = [];
  if (!d.customer?.trim()) m.push("Customer name");
  d.items.forEach((it, i) => {
    const n = d.items.length > 1 ? ` (item ${i + 1})` : "";
    if (!it.description.trim()) m.push(`Description${n}`);
    if (it.choice && it.rate == null) m.push(`Rate or total${n}`);
    else if (it.rate == null || !(it.rate > 0)) m.push(`Rate${n}`);
    if (it.qty == null || !(it.qty > 0)) m.push(`Quantity${n}`);
  });
  for (const f of b.custom_fields) if (f.required && !d.custom_values[f.key]?.toString().trim()) m.push(f.label);
  return m;
}

/** What the client sends to save or edit an invoice. Totals are never trusted from the client. */
export const InvoiceBody = z.object({
  customer: z.string().trim().min(1).max(120),
  items: z.array(z.object({ description: z.string().trim().min(1).max(200), qty: z.number().positive().max(1e6), rate: z.number().positive().max(1e9) })).min(1).max(50),
  custom_values: z.record(z.string(), z.string().max(200).nullable()),
  payment_mode: z.string().max(40).nullable(),
  notes: z.string().max(500).nullable(),
  due_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
});
export type InvoiceInput = z.infer<typeof InvoiceBody>;
