import { supabaseAdmin } from "@/lib/supabase";

export const FREE_LIMIT = Number(process.env.FREE_INVOICE_LIMIT ?? 5);

/** Free users get FREE_LIMIT invoices; Pro only while pro_until is in the future. Checked before any paid API call. */
export async function quota(userId: string) {
  const db = supabaseAdmin();
  const [{ data: p }, { count }] = await Promise.all([
    db.from("profiles").select("pro_until").eq("id", userId).single(),
    db.from("invoices").select("id", { count: "exact", head: true }).eq("user_id", userId),
  ]);
  const pro = !!p?.pro_until && new Date(p.pro_until) > new Date();
  const used = count ?? 0;
  return { pro, used, limit: FREE_LIMIT, ok: pro || used < FREE_LIMIT };
}
