import { supabaseServer } from "@/lib/supabase";

const PRICE_PAISE = 9900; // ₹99

/** Starts an upgrade: creates a Razorpay Payment Link tied to this user, then sends them to it. */
export async function POST(req: Request) {
  const site = process.env.NEXT_PUBLIC_SITE_URL || new URL(req.url).origin;
  const back = (q: string) => Response.redirect(`${site}/app?${q}`, 303);

  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.redirect(`${site}/login`, 303);

  const auth = Buffer.from(`${process.env.RAZORPAY_KEY_ID}:${process.env.RAZORPAY_KEY_SECRET}`).toString("base64");
  try {
    const res = await fetch("https://api.razorpay.com/v1/payment_links", {
      method: "POST",
      headers: { authorization: `Basic ${auth}`, "content-type": "application/json" },
      body: JSON.stringify({
        amount: PRICE_PAISE,
        currency: "INR",
        description: "Dynex Pro: 30 days of unlimited invoices",
        reference_id: `pro_${user.id.slice(0, 8)}_${Date.now()}`,
        expire_by: Math.floor(Date.now() / 1000) + 30 * 60, // link works for 30 minutes
        customer: user.email ? { email: user.email } : undefined,
        notify: { sms: false, email: false },
        reminder_enable: false,
        notes: { user_id: user.id },
        callback_url: `${site}/app?upgrade=done`,
        callback_method: "get",
      }),
      signal: AbortSignal.timeout(15_000),
    });
    const json = (await res.json().catch(() => ({}))) as { short_url?: string; error?: { description?: string } };
    if (!res.ok || !json.short_url) throw new Error(`razorpay ${res.status}: ${json.error?.description ?? "no short_url"}`);
    return Response.redirect(json.short_url, 303);
  } catch (e) {
    console.error("pay failed:", e instanceof Error ? e.message : e);
    return back("upgrade=error");
  }
}
