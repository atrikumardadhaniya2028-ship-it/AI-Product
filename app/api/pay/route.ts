import { supabaseServer } from "@/lib/supabase";
import { applyPaidLink, PLANS, type PlanId } from "@/lib/quota";

const rzpAuth = () => "Basic " + Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64");

/** Starts a purchase (pack, monthly or yearly): creates a Razorpay Payment Link tied to this user, then sends them to it. */
export async function POST(req: Request) {
  const site = process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin;
  const back = (q: string) => Response.redirect(`${site}/app?${q}`, 303);

  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.redirect(`${site}/login`, 303);

  if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
    console.error("pay failed: RAZORPAY_KEY_ID / RAZORPAY_KEY_SECRET not set");
    return back(`upgrade=error&reason=${encodeURIComponent("Payment keys are not set up on the server")}`);
  }
  const form = await req.formData().catch(() => null);
  const planId = String(form?.get("plan") ?? "monthly") as PlanId;
  const plan = PLANS[planId];
  if (!plan) return back("upgrade=error");

  try {
    const res = await fetch("https://api.razorpay.com/v1/payment_links", {
      method: "POST",
      headers: { authorization: rzpAuth(), "content-type": "application/json" },
      body: JSON.stringify({
        amount: plan.paise,
        currency: "INR",
        description: `Dynex: ${plan.label}`,
        reference_id: `${planId}_${user.id.slice(0, 8)}_${Date.now()}`,
        expire_by: Math.floor(Date.now() / 1000) + 30 * 60, // link works for 30 minutes
        customer: user.email ? { email: user.email } : undefined,
        notify: { sms: false, email: false },
        reminder_enable: false,
        notes: { user_id: user.id, plan: planId },
        callback_url: `${site}/api/pay`, // Razorpay sends the buyer back here (GET below)
        callback_method: "get",
      }),
      signal: AbortSignal.timeout(15_000),
    });
    const json = (await res.json().catch(() => ({}))) as { short_url?: string; error?: { description?: string } };
    if (!res.ok || !json.short_url) {
      const why = json.error?.description ?? "no payment link returned";
      console.error(`pay failed: razorpay ${res.status}: ${why}`);
      return back(`upgrade=error&reason=${encodeURIComponent(`Razorpay ${res.status}: ${why}`.slice(0, 160))}`);
    }
    return Response.redirect(json.short_url, 303);
  } catch (e) {
    console.error("pay failed:", e instanceof Error ? e.message : e);
    return back(`upgrade=error&reason=${encodeURIComponent("Couldn't reach Razorpay")}`);
  }
}

/**
 * Razorpay sends the buyer back here after checkout. We ask Razorpay directly whether the link was paid
 * and apply the plan, so it works even if the webhook is slow or misconfigured. The webhook stays as a backup.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const site = process.env.NEXT_PUBLIC_SITE_URL || url.origin;
  const linkId = url.searchParams.get("razorpay_payment_link_id");
  const go = (status: string) => Response.redirect(`${site}/app?upgrade=done&razorpay_payment_link_status=${status}`, 303);
  if (!linkId || !/^plink_[A-Za-z0-9]+$/.test(linkId)) return go(url.searchParams.get("razorpay_payment_link_status") ?? "unknown");
  try {
    const res = await fetch(`https://api.razorpay.com/v1/payment_links/${linkId}`, { headers: { authorization: rzpAuth() }, signal: AbortSignal.timeout(10_000) });
    const link = await res.json();
    if (!res.ok) throw new Error(`razorpay ${res.status}: ${link?.error?.description ?? ""}`);
    if (link.status !== "paid") return go(link.status ?? "unknown");
    const result = await applyPaidLink(link);
    if (result === "error") console.error("pay return: could not apply", linkId);
    return go("paid");
  } catch (e) {
    console.error("pay return failed:", e instanceof Error ? e.message : e);
    return go(url.searchParams.get("razorpay_payment_link_status") === "paid" ? "paid" : "unknown"); // the webhook may still apply it
  }
}
