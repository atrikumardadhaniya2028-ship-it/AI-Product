import { supabaseAdmin } from "@/lib/supabase";

export const FREE_PER_MONTH = Number(process.env.FREE_INVOICE_LIMIT ?? 5);

export const PLANS = {
  pack: { paise: 4900, label: "15 invoices (never expire)", credits: 15, days: 0 },
  monthly: { paise: 9900, label: "Pro for 30 days", credits: 0, days: 30 },
  yearly: { paise: 79900, label: "Pro for 365 days", credits: 0, days: 365 },
} as const;
export type PlanId = keyof typeof PLANS;

/** First moment of the current month in India, as an ISO timestamp. */
export function monthStartIST() {
  const ym = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }).slice(0, 7);
  return new Date(`${ym}-01T00:00:00+05:30`).toISOString();
}

export type Quota = { pro: boolean; pro_until: string | null; credits: number; free_left: number; free_limit: number; ok: boolean };

/** Can this user make another invoice? Pro, or a free invoice left this month, or a pack credit. Checked before any paid API call. */
export async function quota(userId: string): Promise<Quota> {
  const db = supabaseAdmin();
  const [{ data: p }, { count }] = await Promise.all([
    db.from("profiles").select("pro_until, invoice_credits").eq("id", userId).single(),
    db.from("invoices").select("id", { count: "exact", head: true }).eq("user_id", userId).eq("show_badge", true).gte("created_at", monthStartIST()),
  ]);
  const pro = !!p?.pro_until && new Date(p.pro_until) > new Date();
  const free_left = Math.max(0, FREE_PER_MONTH - (count ?? 0));
  const credits = p?.invoice_credits ?? 0;
  return { pro, pro_until: p?.pro_until ?? null, credits, free_left, free_limit: FREE_PER_MONTH, ok: pro || free_left > 0 || credits > 0 };
}

/**
 * Reserve the slot for one new invoice. Pro first, then this month's free invoices
 * (these carry the "Made with Dynex" line), then a pack credit.
 */
export async function claimInvoiceSlot(userId: string): Promise<{ ok: false } | { ok: true; badge: boolean; usedCredit: boolean }> {
  const q = await quota(userId);
  if (q.pro) return { ok: true, badge: false, usedCredit: false };
  if (q.free_left > 0) return { ok: true, badge: true, usedCredit: false };
  const { data } = await supabaseAdmin().rpc("use_credit", { uid: userId });
  return data === true ? { ok: true, badge: false, usedCredit: true } : { ok: false };
}

export async function refundCredit(userId: string) {
  const { error } = await supabaseAdmin().rpc("add_credits", { uid: userId, n: 1 });
  if (error) console.error("refund credit:", error.message);
}

/**
 * Apply a paid Razorpay payment link: pack credits or Pro days. Idempotent on the link id, so the
 * return-from-checkout check and the webhook can both call it and it only counts once.
 */
export async function applyPaidLink(link: { id: string; status?: string; amount_paid?: number; currency?: string; notes?: { user_id?: string; plan?: string } }): Promise<"ok" | "duplicate" | "invalid" | "error"> {
  const userId = link.notes?.user_id;
  const planId = (link.notes?.plan && link.notes.plan in PLANS ? link.notes.plan : "monthly") as PlanId;
  const plan = PLANS[planId];
  if (!userId || link.currency !== "INR" || (link.amount_paid ?? 0) < plan.paise) {
    console.error("applyPaidLink: invalid", link.id, userId, link.amount_paid, link.currency);
    return "invalid";
  }
  const db = supabaseAdmin();
  const eventId = `link_${link.id}`;
  const { error: insErr } = await db.from("payments").insert({ event_id: eventId, user_id: userId, amount: (link.amount_paid ?? 0) / 100 });
  if (insErr?.code === "23505") return "duplicate";
  if (insErr) {
    console.error("applyPaidLink: record payment:", insErr.message);
    return "error";
  }
  const { error } = plan.credits
    ? await db.rpc("add_credits", { uid: userId, n: plan.credits })
    : await db.rpc("extend_pro", { uid: userId, days: plan.days });
  if (error) {
    console.error(`applyPaidLink: apply ${planId}:`, error.message);
    await db.from("payments").delete().eq("event_id", eventId); // allow a retry
    return "error";
  }
  return "ok";
}
