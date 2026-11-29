"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser, type Profile } from "@/lib/supabase";
import type { Draft } from "@/lib/extract";
import DraftForm, { toInvoiceInput } from "@/components/DraftForm";
import Recorder from "@/components/Recorder";
import { track } from "@/components/Clarity";
import UpgradeCard, { type Quota } from "@/components/UpgradeCard";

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
  const [q, setQ] = useState<Quota | null>(null);
  const [notice, setNotice] = useState<{ kind: "ok" | "wait" | "error"; text: string } | null>(null);

  const loadQuota = async () => {
    const res = await fetch("/api/invoices", { cache: "no-store" });
    if (!res.ok) return null;
    const json = (await res.json()) as Quota;
    setQ(json);
    return json;
  };

  // Back from Razorpay: the webhook usually lands within seconds, so poll briefly.
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const upgrade = params.get("upgrade");
    if (upgrade) history.replaceState(null, "", "/app");
    if (upgrade === "error") {
      const reason = params.get("reason");
      setNotice({ kind: "error", text: `Couldn't start the payment.${reason ? ` (${reason.slice(0, 160)})` : ""} Try again in a minute.` });
    }
    const status = params.get("razorpay_payment_link_status");
    if (upgrade === "done" && status !== "paid" && status !== "unknown") setNotice({ kind: "error", text: "The payment wasn't completed. You haven't been charged." });
    if (upgrade === "done" && (status === "paid" || status === "unknown")) {
      setNotice({ kind: "wait", text: status === "paid" ? "Payment received. Updating your plan…" : "Checking your payment…" });
      let tries = 0;
      const t = setInterval(async () => {
        const j = await loadQuota();
        if (j && j.ok && (j.pro || j.credits > 0)) { clearInterval(t); setNotice({ kind: "ok", text: j.pro ? "You're on Pro. Thanks!" : `Done: you have ${j.credits} invoice credits. Thanks!` }); }
        else if (++tries >= 15) { clearInterval(t); setNotice({ kind: "error", text: "Payment received, but it hasn't shown up yet. Refresh in a minute, or email us if it doesn't." }); }
      }, 2000);
      return () => clearInterval(t);
    }
    loadQuota();
  }, []);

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

  async function extract(input = text) {
    setMsg(null);
    setSaveErr("");
    if (input.trim().length < 3) return setMsg({ kind: "hint", text: "Say who it's for, what, and how much. For example: “Sharma 8 sessions 500 each”." });
    setBusy(true);
    try {
      const res = await fetch("/api/extract", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: input }) });
      const json = await res.json().catch(() => ({}));
      if (res.status === 402) { await loadQuota(); return; }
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
      if (res.status === 402) { await loadQuota(); setSaving(false); return; }
      if (!res.ok) throw new Error(json.error || "Couldn't save the invoice. Try again.");
      if (json.first) track("first_invoice");
      router.push(`/invoices/${json.id}`);
    } catch (e) {
      setSaveErr(e instanceof Error ? e.message : "Couldn't save the invoice. Try again.");
      setSaving(false);
    }
  }

  return (
    <main>
      <h1 className="text-2xl font-extrabold tracking-tight">New invoice</h1>
      <p className="mt-1 text-ink/60">Say or type who it&apos;s for, what and how much.</p>

      {q && <UpgradeCard q={q} notice={notice} />}

      {(!q || q.ok) && (<>
      <div className="mt-8">
        <Recorder disabled={busy || !biz} onError={(m) => { setMsg(m ? { kind: "error", text: m } : null); if (m.startsWith("You've used")) loadQuota(); }} onText={(t) => { setText(t); extract(t); }} />
      </div>

      <div className="mt-8 flex items-center gap-3 text-xs font-semibold uppercase tracking-wider text-ink/40">
        <span className="h-px flex-1 bg-ink/10" />or type it<span className="h-px flex-1 bg-ink/10" />
      </div>

      <label htmlFor="text" className="mt-4 block text-sm font-semibold">What you said <span className="font-normal text-ink/45">(fix anything, then tap Make invoice)</span></label>
      <textarea id="text" rows={3} value={text} onChange={(e) => setText(e.target.value)} maxLength={1000}
        placeholder="Sharma ko March ke 8 sessions ka bill, 500 per session"
        className="mt-2 w-full rounded-2xl border border-ink/15 bg-white p-4 text-base outline-none placeholder:text-ink/35 focus:border-brand focus:ring-2 focus:ring-brand/20" />
      <div className="mt-2 flex flex-wrap gap-2">
        {EXAMPLES.map((e) => (
          <button key={e} type="button" onClick={() => setText(e)} className="rounded-full bg-white px-3 py-1.5 text-xs text-ink/65 ring-1 ring-ink/10">“{e}”</button>
        ))}
      </div>
      <button onClick={() => extract()} disabled={busy || !biz} className="mt-4 w-full rounded-full bg-ink py-4 font-semibold text-white transition active:scale-[0.99] disabled:opacity-50">
        {busy ? "Reading…" : "Make invoice"}
      </button>
      <p role="alert" aria-live="polite" className={`mt-3 min-h-5 text-sm ${msg?.kind === "error" ? "text-red-600" : "text-ink/70"}`}>{msg?.text}</p>
      </>)}

      {draft && biz && (
        <div ref={draftRef} className="scroll-mt-4">
          <DraftForm key={draft.id} biz={biz} initial={draft.d} onCreate={create} busy={saving} error={saveErr} />
        </div>
      )}
    </main>
  );
}
