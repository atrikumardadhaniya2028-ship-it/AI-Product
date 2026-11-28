import type { Profile } from "@/lib/supabase";

export type CustomField = Profile["custom_fields"][number];
export type BusinessType = NonNullable<Profile["business_type"]>;

export const MAX_FIELDS = 5;

export const keyFor = (label: string) =>
  label.toLowerCase().replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "").slice(0, 40) || "field";

const f = (label: string, type: CustomField["type"] = "text", required = false): CustomField => ({ key: keyFor(label), label, type, required });

export const BUSINESS_TYPES: { id: BusinessType; label: string; emoji: string }[] = [
  { id: "tutor", label: "Tutor", emoji: "📚" },
  { id: "photographer", label: "Photographer", emoji: "📷" },
  { id: "shop", label: "Shop", emoji: "🛍️" },
  { id: "freelancer", label: "Freelancer", emoji: "💻" },
  { id: "other", label: "Something else", emoji: "✨" },
];

export const PRESET_FIELDS: Record<BusinessType, CustomField[]> = {
  tutor: [f("Student name", "text", true), f("Month"), f("Sessions", "number")],
  photographer: [f("Event", "text", true), f("Event date", "date"), f("Location")],
  shop: [],
  freelancer: [f("Project", "text", true), f("Due date", "date")],
  other: [],
};

export const DEFAULT_STD: Profile["std_fields"] = { address: true, gstin: false, due_date: false, terms: true };

/** Dummy data for previews, so people see their own brand on a realistic invoice. */
export function sampleInvoice(type: BusinessType | null, fields: CustomField[]) {
  const items: Record<BusinessType, { description: string; qty: number; rate: number }[]> = {
    tutor: [{ description: "Maths tuition sessions", qty: 8, rate: 500 }],
    photographer: [{ description: "Wedding shoot (full day)", qty: 1, rate: 25000 }, { description: "Edited photo album", qty: 1, rate: 6000 }],
    shop: [{ description: "Notebooks", qty: 10, rate: 60 }, { description: "Gel pens", qty: 20, rate: 10 }],
    freelancer: [{ description: "Website design", qty: 1, rate: 15000 }],
    other: [{ description: "Service", qty: 2, rate: 1500 }],
  };
  const samples: Record<string, string> = {
    student_name: "Aarav Sharma", month: "March", sessions: "8", event: "Wedding", location: "Jaipur",
    project: "Landing page", event_date: "2026-03-14", due_date: "2026-03-21",
  };
  const custom_values: Record<string, string> = {};
  for (const c of fields) custom_values[c.key] = samples[c.key] ?? (c.type === "number" ? "1" : c.type === "date" ? "2026-03-14" : "Sample");
  return {
    number: 1,
    date: new Date().toISOString(),
    customer: "Sharma Family",
    items: items[type ?? "other"],
    custom_values,
    due_date: "2026-03-21",
    notes: null as string | null,
    payment_mode: "UPI",
  };
}
