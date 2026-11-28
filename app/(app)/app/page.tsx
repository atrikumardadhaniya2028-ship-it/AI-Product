"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser, type Profile } from "@/lib/supabase";
import type { Draft } from "@/lib/extract";
import DraftForm, { toInvoiceInput } from "@/components/DraftForm";

const EXAMPLES = ["invoice Sharma 3 hours tuition Rs 1500 UPI", "Sharma ko March ke 8 sessions ka bill, 500 per session"];

type Biz = Pick<Profile, "custom_fields" | "std_fields">;

export default function NewInvoice() {
  const [biz, setBiz] = useState<Biz | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ kind: "hint" | "error"; text: string } | null>(null);
  const [draft, setDraft] = useState<{ d: Draft; id: number } | null>(null);
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [saveErr, setSaveErr] = useState("");
  const draftRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (draft) draftRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [draft]);

  useEffect(() => {
    (async () => {
      const supabase = supabaseBrowser();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase.from("profiles").select("custom_fields, std_fields").eq("id", user.id).single();
      if (data) setBiz(data as Biz);
    })();
  }, []);

  async function extract() {
    setMsg(null);
    setSaveErr("");
    if (text.trim().length < 3) return setMsg({ kind: "hint", text: "Say who it's for, what, and how much. For example: “Sharma 8 sessions 500 each”." });
    setBusy(true);
    try {
      const res = await fetch("/api/extract", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text }) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Couldn't understand that. Try again.");
      if (json.hint) {
        setDraft(null);
        return setMsg({ kind: "hint", text: "That doesn't look like an invoice. Try: “Sharma ko 8 sessions ka bill, 500 per session”." });
      }
      setDraft({ d: json.draft, id: Date.now() });
    } catch (e) {
      setMsg({ kind: "error", text: e instanceof Error ? e.message : "Something went wrong. Try again." });
    } finally {
      setBusy(false);
    }
  }

  async function create(d: Draft) {
    setSaving(true);
    setSaveErr("");
    try {
      const res = await fetch("/api/invoices", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ invoice: toInvoiceInput(d), raw_input: text }) });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Couldn't save the invoice. Try again.");
      router.push(`/invoices/${json.id}`);
    } catch (e) {
      setSaveErr(e instanceof Error ? e.message : "Couldn't save the invoice. Try again.");
      setSaving(false);
    }
  }

  return (
    <main>
      <h1 className="text-2xl font-extrabold tracking-tight">New invoice</h1>
      <p className="mt-1 text-ink/60">Type who it&apos;s for, what and how much.</p>

      <div className="mt-6 flex items-center gap-4 rounded-2xl border border-dashed border-ink/15 bg-white/60 p-3">
        <button disabled aria-label="Record a voice note (coming soon)" className="grid h-14 w-14 shrink-0 place-items-center rounded-full bg-brand text-white opacity-40">
          <svg viewBox="0 0 24 24" className="h-6 w-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5 11a7 7 0 0014 0M12 18v3" />
          </svg>
        </button>
        <p className="text-sm text-ink/55">Voice notes are switched on in step 6. Type for now.</p>
      </div>

      <label htmlFor="text" className="mt-6 block text-sm font-semibold">Describe the invoice</label>
      <textarea id="text" rows={3} value={text} onChange={(e) => setText(e.target.value)} maxLength={1000}
        placeholder="Sharma ko March ke 8 sessions ka bill, 500 per session"
        className="mt-2 w-full rounded-2xl border border-ink/15 bg-white p-4 text-base outline-none placeholder:text-ink/35 focus:border-brand focus:ring-2 focus:ring-brand/20" />
      <div className="mt-2 flex flex-wrap gap-2">
        {EXAMPLES.map((e) => (
          <button key={e} type="button" onClick={() => setText(e)} className="rounded-full bg-white px-3 py-1.5 text-xs text-ink/65 ring-1 ring-ink/10">“{e}”</button>
        ))}
      </div>
      <button onClick={extract} disabled={busy || !biz} className="mt-4 w-full rounded-full bg-ink py-4 font-semibold text-white transition active:scale-[0.99] disabled:opacity-50">
        {busy ? "Reading…" : "Make invoice"}
      </button>
      <p role="alert" aria-live="polite" className={`mt-3 min-h-5 text-sm ${msg?.kind === "error" ? "text-red-600" : "text-ink/70"}`}>{msg?.text}</p>

      {draft && biz && (
        <div ref={draftRef} className="scroll-mt-4">
          <DraftForm key={draft.id} biz={biz} initial={draft.d} onCreate={create} busy={saving} error={saveErr} />
        </div>
      )}
    </main>
  );
}
