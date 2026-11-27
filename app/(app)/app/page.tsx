import Building from "@/components/Building";

export default function Page() {
  return (
    <main>
      <h1 className="text-2xl font-extrabold tracking-tight">New invoice</h1>
      <p className="mt-1 text-ink/60">Speak or type who it&apos;s for, what and how much.</p>

      <div className="mt-10 flex flex-col items-center">
        <button
          disabled
          aria-label="Record a voice note (not available yet)"
          className="grid h-32 w-32 place-items-center rounded-full bg-brand text-white opacity-50 shadow-xl shadow-brand/30"
        >
          <svg viewBox="0 0 24 24" className="h-12 w-12" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <rect x="9" y="3" width="6" height="11" rx="3" />
            <path d="M5 11a7 7 0 0014 0M12 18v3" />
          </svg>
        </button>
        <p className="mt-3 text-sm text-ink/50">Tap to record · up to 60s</p>
      </div>

      <label htmlFor="text" className="mt-10 block text-sm font-semibold">Or type it</label>
      <textarea
        id="text"
        disabled
        rows={3}
        placeholder="Sharma ko March ke 8 sessions ka bill, 500 per session"
        className="mt-2 w-full rounded-2xl border border-ink/15 bg-white p-4 text-base placeholder:text-ink/35 disabled:opacity-60"
      />
      <button disabled className="mt-3 w-full rounded-full bg-ink py-4 font-semibold text-white opacity-40">
        Make invoice
      </button>

      <div className="mt-8">
        <Building title="Not working yet">Typed invoices arrive in step 4 and voice in step 6.</Building>
      </div>
    </main>
  );
}
