"use client";
import { useEffect, useState } from "react";
import { track } from "@/components/Clarity";

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const UTM_KEYS = ["utm_source", "utm_medium", "utm_campaign"] as const;

export default function WaitlistForm({ contact }: { contact?: string }) {
  const [email, setEmail] = useState("");
  const [state, setState] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [invalid, setInvalid] = useState(false);

  // Keep the first-touch UTMs for this visit, even if the user navigates around before signing up.
  useEffect(() => {
    try {
      const q = new URLSearchParams(location.search);
      for (const k of UTM_KEYS) if (q.get(k) && !sessionStorage.getItem(k)) sessionStorage.setItem(k, q.get(k)!.slice(0, 100));
      if (!sessionStorage.getItem("referrer") && document.referrer) sessionStorage.setItem("referrer", document.referrer.slice(0, 300));
    } catch { /* storage blocked: UTMs are optional */ }
  }, []);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const value = email.trim();
    if (!EMAIL_RE.test(value) || value.length > 254) return setInvalid(true);
    setInvalid(false);
    // Honeypot: real people never see or fill "company". Pretend it worked and send nothing.
    if (form.get("company")) return setState("success");
    setState("submitting");
    const get = (k: string) => { try { return sessionStorage.getItem(k); } catch { return null; } };
    try {
      const res = await fetch("/api/waitlist", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email: value, utm_source: get("utm_source"), utm_medium: get("utm_medium"), utm_campaign: get("utm_campaign"), referrer: get("referrer") }),
      });
      if (!res.ok) throw new Error();
      setState("success");
      track("waitlist_submit");
    } catch {
      setState("error");
    }
  }

  return (
    <form onSubmit={submit} noValidate className="mt-6 max-w-md">
      <label htmlFor="wl-email" className="block text-sm font-semibold">Email</label>
      <div className="mt-2 flex flex-col gap-3 sm:flex-row">
        <input id="wl-email" type="email" inputMode="email" autoComplete="email" required value={email}
          onChange={(e) => { setEmail(e.target.value); setInvalid(false); if (state !== "submitting") setState("idle"); }}
          aria-invalid={invalid} aria-describedby="wl-status" placeholder="you@example.com" disabled={state === "success"}
          className={`min-w-0 flex-1 rounded-full border bg-white px-5 py-3.5 text-base outline-none focus:border-brand focus:ring-2 focus:ring-brand/20 ${invalid ? "border-red-500" : "border-ink/15"}`} />
        <button type="submit" disabled={state === "submitting" || state === "success"} className="rounded-full bg-ink px-6 py-3.5 font-semibold text-white disabled:opacity-60">
          {state === "submitting" ? "Saving…" : "Get updates"}
        </button>
      </div>
      {/* Honeypot, hidden from people and screen readers */}
      <div aria-hidden="true" style={{ position: "absolute", left: "-10000px", width: 1, height: 1, overflow: "hidden" }}>
        <label htmlFor="wl-company">Company</label>
        <input id="wl-company" name="company" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <p id="wl-status" aria-live="polite" className="mt-3 min-h-5 text-sm">
        {invalid && <span className="text-red-600">Enter a valid email address.</span>}
        {state === "success" && <span className="font-semibold text-brand">You&apos;re on the list.</span>}
        {state === "error" && <span className="text-red-600">Couldn&apos;t save that. Try again{contact ? <> or email <a className="underline" href={`mailto:${contact}`}>{contact}</a></> : null}.</span>}
      </p>
    </form>
  );
}
