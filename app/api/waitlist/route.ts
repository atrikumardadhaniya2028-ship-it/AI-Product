import { supabaseAdmin } from "@/lib/supabase";

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const str = (v: unknown, max: number) => (typeof v === "string" && v.trim() ? v.trim().slice(0, max) : null);

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (body?.company) return Response.json({ ok: true }); // honeypot
  const email = str(body?.email, 254)?.toLowerCase();
  if (!email || !EMAIL_RE.test(email)) return Response.json({ error: "Enter a valid email address." }, { status: 400 });

  const { error } = await supabaseAdmin().from("waitlist").insert({
    email,
    utm_source: str(body?.utm_source, 100),
    utm_medium: str(body?.utm_medium, 100),
    utm_campaign: str(body?.utm_campaign, 100),
    referrer: str(body?.referrer, 300),
  });
  if (error && error.code !== "23505") { // 23505 = already on the list, which counts as success
    console.error("waitlist insert:", error.message);
    return Response.json({ error: "Couldn't save that." }, { status: 500 });
  }
  return Response.json({ ok: true });
}
