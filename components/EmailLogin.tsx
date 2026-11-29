"use client";
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase";

/** Email + password sign-in for accounts created in Supabase (e.g. a payment-gateway reviewer). Google stays the main way in. */
export default function EmailLogin() {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setErr("");
    const { error } = await supabaseBrowser().auth.signInWithPassword({ email: email.trim(), password });
    if (error) {
      setErr("Wrong email or password.");
      setBusy(false);
      return;
    }
    window.location.assign("/app");
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="mt-6 w-full text-center text-sm text-ink/55 underline underline-offset-4">
        Have a test account? Sign in with email
      </button>
    );
  }
  return (
    <form onSubmit={submit} className="mt-6 space-y-3 rounded-2xl border border-ink/10 bg-white p-4">
      <div>
        <label htmlFor="em" className="text-sm font-semibold">Email</label>
        <input id="em" type="email" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)}
          className="mt-1 w-full rounded-xl border border-ink/15 px-4 py-3 text-base outline-none focus:border-brand" />
      </div>
      <div>
        <label htmlFor="pw" className="text-sm font-semibold">Password</label>
        <input id="pw" type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)}
          className="mt-1 w-full rounded-xl border border-ink/15 px-4 py-3 text-base outline-none focus:border-brand" />
      </div>
      <p role="alert" aria-live="polite" className="text-sm text-red-600 empty:hidden">{err}</p>
      <button type="submit" disabled={busy} className="w-full rounded-full bg-ink py-3.5 font-semibold text-white disabled:opacity-60">
        {busy ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
