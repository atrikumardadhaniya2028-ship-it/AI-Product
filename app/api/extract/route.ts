import Anthropic from "@anthropic-ai/sdk";
import { supabaseServer, type Profile } from "@/lib/supabase";
import { allowCall } from "@/lib/ratelimit";
import { quota } from "@/lib/quota";
import { EXTRACT_MODEL, extractSchema, extractTool, systemPrompt, toDraft } from "@/lib/extract";

export const maxDuration = 30;

export async function POST(req: Request) {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "Please sign in again." }, { status: 401 });

  const body = (await req.json().catch(() => null)) as { text?: string } | null;
  const text = body?.text?.trim() ?? "";
  if (text.length < 3) return Response.json({ hint: true });
  if (text.length > 1000) return Response.json({ error: "That's too long. Keep it under 1000 characters." }, { status: 400 });

  const q = await quota(user.id);
  if (!q.ok) return Response.json({ error: "You've used this month's free invoices.", quota: q }, { status: 402 });
  if (!(await allowCall(user.id, "extract"))) return Response.json({ error: "Too many tries. Wait a minute and try again." }, { status: 429 });

  const { data: profile } = await supabase.from("profiles").select("custom_fields, std_fields, business_type").eq("id", user.id).single();
  if (!profile) return Response.json({ error: "Couldn't load your profile. Refresh and try again." }, { status: 500 });
  const biz = profile as Pick<Profile, "custom_fields" | "std_fields" | "business_type">;

  try {
    const client = new Anthropic();
    const res = await client.messages.create({
      model: EXTRACT_MODEL,
      max_tokens: 4000,
      output_config: { effort: "low" },
      system: systemPrompt(biz),
      tools: [extractTool(biz)],
      messages: [{ role: "user", content: text }],
    });
    if (res.stop_reason === "refusal") throw new Error("refusal");
    const call = res.content.find((b) => b.type === "tool_use");
    if (!call || call.type !== "tool_use") throw new Error(`no tool call (stop_reason ${res.stop_reason})`);
    const o = extractSchema(biz).parse(call.input);
    if (!o.is_invoice_request || (o.items.length === 0 && !o.customer_name)) return Response.json({ hint: true });
    return Response.json({ draft: toDraft(biz, o) });
  } catch (e) {
    console.error("extract failed:", e instanceof Error ? e.message : e);
    return Response.json({ error: "Couldn't understand that. Try again, or type it differently." }, { status: 502 });
  }
}
