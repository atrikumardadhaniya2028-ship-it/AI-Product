import { supabaseServer, type Profile } from "@/lib/supabase";
import { InvoiceBody, missingFields } from "@/lib/extract";
import { invoiceTotal } from "@/lib/money";

// Edit an invoice (keeps its number) or mark it paid/unpaid. RLS limits this to the owner's rows.
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "Please sign in again." }, { status: 401 });
  const json = await req.json().catch(() => null);

  let patch: Record<string, unknown>;
  if (json?.status === "paid" || json?.status === "unpaid") {
    patch = { status: json.status };
  } else {
    const parsed = InvoiceBody.safeParse(json?.invoice);
    if (!parsed.success) return Response.json({ error: "Some details are missing or invalid." }, { status: 400 });
    const { data: profile } = await supabase.from("profiles").select("custom_fields").eq("id", user.id).single();
    const missing = missingFields({ custom_fields: (profile as Pick<Profile, "custom_fields"> | null)?.custom_fields ?? [] }, { ...parsed.data, missing: [] });
    if (missing.length) return Response.json({ error: `Still needed: ${missing.join(", ")}` }, { status: 400 });
    patch = { ...parsed.data, total: invoiceTotal(parsed.data.items) };
  }

  const { data, error } = await supabase.from("invoices").update(patch).eq("id", id).eq("user_id", user.id).select("id").maybeSingle();
  if (error || !data) {
    console.error("update invoice:", error?.message ?? "not found");
    return Response.json({ error: "Couldn't save. Try again." }, { status: error ? 500 : 404 });
  }
  return Response.json({ ok: true });
}
