import { supabaseServer } from "@/lib/supabase";
import { allowCall } from "@/lib/ratelimit";
import { quota } from "@/lib/quota";

export const maxDuration = 30;

const MAX_BYTES = 2 * 1024 * 1024;
// Romanized Hinglish nudges Whisper to write Hindi words in Latin script, which the extractor handles best.
const PROMPT = "Sharma ko 3 ghante tuition ka bill, 1500 rupaye, UPI. Mehta ji ke liye 8 sessions, 500 per session.";

export async function POST(req: Request) {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return Response.json({ error: "Please sign in again." }, { status: 401 });

  const form = await req.formData().catch(() => null);
  const audio = form?.get("audio");
  if (!(audio instanceof Blob) || audio.size === 0) return Response.json({ error: "No audio received. Try again." }, { status: 400 });
  if (audio.size > MAX_BYTES) return Response.json({ error: "That recording is too long. Keep it under a minute." }, { status: 413 });
  if (!/^(audio|video)\//.test(audio.type)) return Response.json({ error: "Unsupported audio format." }, { status: 400 });

  const q = await quota(user.id);
  if (!q.ok) return Response.json({ error: "You've used this month's free invoices.", quota: q }, { status: 402 });
  if (!(await allowCall(user.id, "transcribe"))) return Response.json({ error: "Too many tries. Wait a minute and try again." }, { status: 429 });

  const ext = audio.type.includes("mp4") ? "mp4" : audio.type.includes("ogg") ? "ogg" : "webm";
  const body = new FormData();
  body.append("file", audio, `note.${ext}`);
  body.append("model", "whisper-large-v3");
  body.append("prompt", PROMPT);
  body.append("response_format", "json");
  body.append("temperature", "0");

  try {
    const res = await fetch("https://api.groq.com/openai/v1/audio/transcriptions", {
      method: "POST",
      headers: { authorization: `Bearer ${process.env.GROQ_API_KEY}` },
      body,
      signal: AbortSignal.timeout(25_000),
    });
    if (!res.ok) throw new Error(`groq ${res.status}: ${(await res.text()).slice(0, 300)}`);
    const { text } = (await res.json()) as { text?: string };
    const clean = (text ?? "").trim();
    // Whisper sometimes "hears" the prompt or a stock phrase in silence; treat those as empty.
    if (!clean || clean === PROMPT || /^(thank you\.?|thanks for watching!?|\.+)$/i.test(clean)) return Response.json({ text: "" });
    return Response.json({ text: clean });
  } catch (e) {
    console.error("transcribe failed:", e instanceof Error ? e.message : e);
    return Response.json({ error: "Transcription failed. Try again, or type it instead." }, { status: 502 });
  }
}
