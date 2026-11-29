import { supabaseAdmin, supabaseServer, type Profile } from "@/lib/supabase";
import { InvoiceBody, missingFields } from "@/lib/extract";
import { invoiceTotal } from "@/lib/money";
import { claimInvoiceSlot, monthStartIST, quota, refundCredit } from "@/lib/quota";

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

  const slot = await claimInvoiceSlot(user.id);
  if (!slot.ok) return Response.json({ error: "You've used this month's free invoices.", quota: await quota(user.id) }, { status: 402 });
  const refund = () => slot.usedCredit && refundCredit(user.id);

  const db = supabaseAdmin();
  const { data: number, error: numErr } = await db.rpc("next_invoice_number", { uid: user.id });
  if (numErr || typeof number !== "number") {
    console.error("next_invoice_number:", numErr?.message);
    await refund();
    return Response.json({ error: "Couldn't save the invoice. Try again." }, { status: 500 });
  }
  const raw = typeof json?.raw_input === "string" ? json.raw_input.slice(0, 1000) : null;
  const { data, error } = await db
    .from("invoices")
    .insert({ user_id: user.id, number, ...inv, total: invoiceTotal(inv.items), raw_input: raw, show_badge: slot.badge })
    .select("id")
    .single();
  if (error) {
    console.error("insert invoice:", error.message);
    await refund();
    return Response.json({ error: "Couldn't save the invoice. Try again." }, { status: 500 });
  }
  return Response.json({ id: data.id, number, first: number === 1 });
}

/** The signed-in user's plan, free invoices left, and invoice counts (for /app and /settings). */
export async function GET() {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "Please sign in again." }, { status: 401 });
  const db = supabaseAdmin();
  const [q, { count: total }, { count: thisMonth }] = await Promise.all([
    quota(user.id),
    db.from("invoices").select("id", { count: "exact", head: true }).eq("user_id", user.id),
    db.from("invoices").select("id", { count: "exact", head: true }).eq("user_id", user.id).gte("created_at", monthStartIST()),
  ]);
  return Response.json({ ...q, total: total ?? 0, this_month: thisMonth ?? 0 });
}
