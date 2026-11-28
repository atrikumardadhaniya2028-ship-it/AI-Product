import { supabaseAdmin } from "@/lib/supabase";

const LIMIT = 10; // calls per minute per user, across transcribe, extract and parse

/** Records the call and returns false if the user is over the limit. Uses the DB because serverless has no shared memory. */
export async function allowCall(userId: string, route: string) {
  const db = supabaseAdmin();
  const since = new Date(Date.now() - 60_000).toISOString();
  const { count, error } = await db.from("api_calls").select("id", { count: "exact", head: true }).eq("user_id", userId).gte("created_at", since);
  if (error) console.error("ratelimit count:", error.message);
  if ((count ?? 0) >= LIMIT) return false;
  const { error: insErr } = await db.from("api_calls").insert({ user_id: userId, route });
  if (insErr) console.error("ratelimit insert:", insErr.message);
  return true;
}
