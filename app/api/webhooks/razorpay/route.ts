import { createHmac, timingSafeEqual } from "crypto";
import { supabaseAdmin } from "@/lib/supabase";
import { PLANS, type PlanId } from "@/lib/quota";

/** Razorpay calls this when a payment link is paid. Verified, idempotent, then adds pack credits or Pro days. */
export async function POST(req: Request) {
  const raw = await req.text(); // the signature is over the exact raw body
  const sig = req.headers.get("x-razorpay-signature") ?? "";
  const secret = process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret) {
    console.error("webhook: RAZORPAY_WEBHOOK_SECRET is not set");
    return new Response("not configured", { status: 500 });
  }
  const expected = createHmac("sha256", secret).update(raw).digest("hex");
  if (sig.length !== expected.length || !timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) {
    console.error("webhook: bad signature");
    return new Response("bad signature", { status: 400 });
  }

  const event = JSON.parse(raw) as {
    event?: string;
    payload?: { payment_link?: { entity?: { id?: string; notes?: { user_id?: string; plan?: string }; amount_paid?: number; currency?: string } } };
  };
  if (event.event !== "payment_link.paid") return new Response("ignored", { status: 200 });

  const link = event.payload?.payment_link?.entity;
  const userId = link?.notes?.user_id;
  const eventId = req.headers.get("x-razorpay-event-id") || `link_${link?.id}`;
  if (!userId || !link?.id) {
    console.error("webhook: paid link without user_id", link?.id);
    return new Response("missing user", { status: 200 }); // nothing to retry
  }
  const planId = (link.notes?.plan && link.notes.plan in PLANS ? link.notes.plan : "monthly") as PlanId;
  const plan = PLANS[planId];
  if (link.currency !== "INR" || (link.amount_paid ?? 0) < plan.paise) {
    console.error("webhook: unexpected amount", link.id, link.amount_paid, link.currency);
    return new Response("unexpected amount", { status: 200 });
  }

  const db = supabaseAdmin();
  // Record the event first; a repeat delivery hits the primary key and is skipped.
  const { error: insErr } = await db.from("payments").insert({ event_id: eventId, user_id: userId, amount: (link.amount_paid ?? 0) / 100 });
  if (insErr?.code === "23505") return new Response("duplicate", { status: 200 });
  if (insErr) {
    console.error("webhook: record payment:", insErr.message);
    return new Response("db error", { status: 500 }); // Razorpay retries
  }
  const { error } = plan.credits
    ? await db.rpc("add_credits", { uid: userId, n: plan.credits })
    : await db.rpc("extend_pro", { uid: userId, days: plan.days });
  if (error) {
    console.error(`webhook: apply ${planId}:`, error.message);
    await db.from("payments").delete().eq("event_id", eventId); // let the retry try again
    return new Response("db error", { status: 500 });
  }
  return new Response("ok", { status: 200 });
}
