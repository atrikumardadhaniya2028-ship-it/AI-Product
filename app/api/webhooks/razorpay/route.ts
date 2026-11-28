import { createHmac, timingSafeEqual } from "crypto";
import { supabaseAdmin } from "@/lib/supabase";
import { applyPaidLink } from "@/lib/quota";

/** Razorpay calls this when a payment link is paid. Signature-verified, then applied once (see applyPaidLink). */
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

  const event = JSON.parse(raw) as { event?: string; payload?: { payment_link?: { entity?: Parameters<typeof applyPaidLink>[0] } } };
  if (event.event !== "payment_link.paid") return new Response("ignored", { status: 200 });
  const link = event.payload?.payment_link?.entity;
  if (!link?.id) return new Response("no link", { status: 200 });

  // Same idempotency key as the return-from-checkout check, so a purchase is applied once.
  const result = await applyPaidLink(link);
  return new Response(result, { status: result === "error" ? 500 : 200 }); // 500 makes Razorpay retry
}
