import Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { supabaseServer } from "@/lib/supabase";
import { allowCall } from "@/lib/ratelimit";
import { GSTIN_RE, IFSC_RE, UPI_ID_RE } from "@/lib/upi";
import { keyFor, MAX_FIELDS } from "@/lib/presets";

export const maxDuration = 60;

const MODEL = "claude-sonnet-5-5";
const TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"] as const;
const MAX_B64 = 5_000_000; // ~3.7 MB file; keeps us under Vercel's 4.5 MB body limit

const s = { type: ["string", "null"] } as const;
const TOOL: Anthropic.Beta.BetaTool = {
  name: "save_business_details",
  description: "Save the details of the business that ISSUED this invoice (the seller), as printed on it.",
  strict: true,
  input_schema: {
    type: "object",
    additionalProperties: false,
    required: ["business_name", "owner_name", "phone", "address", "gstin", "upi_id", "bank_account_name", "bank_account_no", "bank_ifsc", "business_type", "custom_fields", "default_terms"],
    properties: {
      business_name: s, owner_name: s, phone: s, address: s, gstin: s, upi_id: s,
      bank_account_name: s, bank_account_no: s, bank_ifsc: s,
      business_type: { type: "string", enum: ["tutor", "photographer", "shop", "freelancer", "other", "unknown"] },
      custom_fields: {
        type: "array",
        description: "Labels of non-standard fields on this invoice, e.g. 'Student name', 'Event date'. Labels only, never their values.",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["label", "type"],
          properties: { label: { type: "string" }, type: { type: "string", enum: ["text", "number", "date"] } },
        },
      },
      default_terms: { ...s, description: "Payment terms printed on the invoice, e.g. 'Pay within 7 days'." },
    },
  },
};

const Out = z.object({
  business_name: z.string().nullable(), owner_name: z.string().nullable(), phone: z.string().nullable(),
  address: z.string().nullable(), gstin: z.string().nullable(), upi_id: z.string().nullable(),
  bank_account_name: z.string().nullable(), bank_account_no: z.string().nullable(), bank_ifsc: z.string().nullable(),
  business_type: z.enum(["tutor", "photographer", "shop", "freelancer", "other", "unknown"]),
  custom_fields: z.array(z.object({ label: z.string(), type: z.enum(["text", "number", "date"]) })),
  default_terms: z.string().nullable(),
});

const SYSTEM = `You read photos or PDFs of invoices and bills made by small Indian businesses (tutors, photographers, shops, freelancers).
Extract only the ISSUER's details (the business that wrote the invoice), never the customer's.
Copy values exactly as printed. If something is not clearly printed, use null. Never guess or invent a value.
custom_fields: only labels that are specific to this business and not standard invoice parts. Standard parts to EXCLUDE: invoice number, date, customer/bill-to name or address, item, description, qty, rate, price, amount, total, tax, GSTIN, phone, address, UPI, bank details, signature, terms. At most ${MAX_FIELDS}.
Write names in Latin script.
Always respond by calling the save_business_details tool exactly once.`;

const clean = (v: string | null, max = 200) => (v && v.trim() ? v.trim().slice(0, max) : null);

export async function POST(req: Request) {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "Please sign in again." }, { status: 401 });

  const body = (await req.json().catch(() => null)) as { media_type?: string; data?: string } | null;
  const mediaType = TYPES.find((t) => t === body?.media_type);
  if (!mediaType || !body?.data) return Response.json({ error: "Upload a photo (JPG, PNG, WebP) or a PDF." }, { status: 400 });
  if (body.data.length > MAX_B64) return Response.json({ error: "That file is too big. Try a photo or a PDF under 3 MB." }, { status: 413 });

  if (!(await allowCall(user.id, "parse"))) return Response.json({ error: "Too many tries. Wait a minute and try again." }, { status: 429 });

  const file: Anthropic.Beta.BetaContentBlockParam =
    mediaType === "application/pdf"
      ? { type: "document", source: { type: "base64", media_type: "application/pdf", data: body.data } }
      : { type: "image", source: { type: "base64", media_type: mediaType, data: body.data } };

  try {
    const client = new Anthropic();
    const res = await client.beta.messages.create({
      model: MODEL,
      max_tokens: 4000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default", // if this request is declined, Anthropic retries it on a fallback model
      output_config: { effort: "medium" },
      system: SYSTEM,
      tools: [TOOL],
      messages: [{ role: "user", content: [file, { type: "text", text: "Extract the issuer's details from this invoice with save_business_details." }] }],
    });
    if (res.stop_reason === "refusal") throw new Error(`refusal: ${res.stop_details?.category ?? "unknown"}`);
    const call = res.content.find((b) => b.type === "tool_use" && b.name === TOOL.name);
    if (!call || call.type !== "tool_use") throw new Error(`no tool call (stop_reason ${res.stop_reason})`);
    const o = Out.parse(call.input);

    const gstin = clean(o.gstin)?.toUpperCase().replace(/\s/g, "") ?? null;
    const upi = clean(o.upi_id)?.replace(/\s/g, "") ?? null;
    const ifsc = clean(o.bank_ifsc)?.toUpperCase().replace(/\s/g, "") ?? null;
    const accNo = clean(o.bank_account_no)?.replace(/[\s-]/g, "") ?? null;
    const bank = accNo || ifsc || o.bank_account_name
      ? { account_name: clean(o.bank_account_name) ?? "", account_no: accNo && /^\d{6,20}$/.test(accNo) ? accNo : "", ifsc: ifsc && IFSC_RE.test(ifsc) ? ifsc : "" }
      : null;
    const seen = new Set<string>();
    const custom_fields = o.custom_fields
      .map((c) => ({ key: keyFor(c.label), label: c.label.trim().slice(0, 40), type: c.type, required: false }))
      .filter((c) => c.label && !seen.has(c.key) && seen.add(c.key))
      .slice(0, MAX_FIELDS);

    return Response.json({
      business_name: clean(o.business_name),
      owner_name: clean(o.owner_name),
      phone: clean(o.phone, 30),
      address: clean(o.address, 300),
      gstin: gstin && GSTIN_RE.test(gstin) ? gstin : null,
      upi_id: upi && UPI_ID_RE.test(upi) ? upi : null,
      bank,
      business_type: o.business_type === "unknown" ? null : o.business_type,
      custom_fields,
      default_terms: clean(o.default_terms, 500),
    });
  } catch (e) {
    console.error("onboarding/parse failed:", e instanceof Error ? e.message : e);
    return Response.json({ error: "Couldn't read that invoice. Try a clearer photo, or skip and fill it in yourself." }, { status: 502 });
  }
}
