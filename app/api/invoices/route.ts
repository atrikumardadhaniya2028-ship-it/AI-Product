import { supabaseAdmin, supabaseServer, type Profile } from "@/lib/supabase";
import { InvoiceBody, missingFields } from "@/lib/extract";
import { invoiceTotal } from "@/lib/money";
import { quota } from "@/lib/quota";

export async function POST(req: Request) {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "Please sign in again." }, { status: 401 });

  const json = await req.json().catch(() => null);
  const parsed = InvoiceBody.safeParse(json?.invoice);
  if (!parsed.success) return Response.json({ error: "Some details are missing or invalid." }, { status: 400 });
  const inv = parsed.data;

  const { data: profile } = await supabase.from("profiles").select("custom_fields").eq("id", user.id).single();
  const fields = (profile as Pick<Profile, "custom_fields"> | null)?.custom_fields ?? [];
  const missing = missingFields({ custom_fields: fields }, { ...inv, missing: [] });
  if (missing.length) return Response.json({ error: `Still needed: ${missing.join(", ")}` }, { status: 400 });

  const q = await quota(user.id);
  if (!q.ok) return Response.json({ error: "You've used your free invoices.", quota: q }, { status: 402 });

  const db = supabaseAdmin();
  const { data: number, error: numErr } = await db.rpc("next_invoice_number", { uid: user.id });
  if (numErr || typeof number !== "number") {
    console.error("next_invoice_number:", numErr?.message);
    return Response.json({ error: "Couldn't save the invoice. Try again." }, { status: 500 });
  }
  const raw = typeof json?.raw_input === "string" ? json.raw_input.slice(0, 1000) : null;
  const { data, error } = await db
    .from("invoices")
    .insert({ user_id: user.id, number, ...inv, total: invoiceTotal(inv.items), raw_input: raw })
    .select("id")
    .single();
  if (error) {
    console.error("insert invoice:", error.message);
    return Response.json({ error: "Couldn't save the invoice. Try again." }, { status: 500 });
  }
  return Response.json({ id: data.id, number, first: number === 1 });
}

/** The signed-in user's plan and how many free invoices are left, for the upgrade card. */
export async function GET() {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "Please sign in again." }, { status: 401 });
  const [q, { data: p }] = await Promise.all([quota(user.id), supabase.from("profiles").select("pro_until").eq("id", user.id).single()]);
  return Response.json({ ...q, pro_until: p?.pro_until ?? null });
}
