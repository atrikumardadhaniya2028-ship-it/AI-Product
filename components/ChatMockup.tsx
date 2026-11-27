const bars = [6, 12, 18, 10, 22, 14, 8, 20, 16, 9, 19, 12, 6, 15, 21, 11, 7, 17, 13, 8];

export default function ChatMockup() {
  return (
    <figure className="relative mx-auto w-full max-w-[320px]">
      <figcaption className="sr-only">
        Example: a tutor sends the Hinglish voice note &ldquo;Sharma ko March ke 8 sessions ka bill, 500 per
        session&rdquo;. VoiceBill shows the transcript, asks to confirm ₹500 per session, and returns a PDF invoice
        INV-0001 for Sharma totalling ₹4,000.
      </figcaption>
      <div aria-hidden className="rounded-[2.5rem] border-[10px] border-ink bg-ink shadow-2xl shadow-ink/30">
        <div className="overflow-hidden rounded-[1.8rem] bg-chat">
          <div className="flex items-center gap-3 bg-brand-dark px-4 pb-3 pt-5 text-white">
            <span className="grid h-8 w-8 place-items-center rounded-full bg-white/15 text-xs font-bold">VB</span>
            <div className="leading-tight">
              <p className="text-sm font-semibold">VoiceBill</p>
              <p className="text-[11px] text-white/70">new invoice</p>
            </div>
          </div>

          <div className="space-y-2.5 px-3 py-4 text-[13px]">
            <div className="ml-auto flex w-[85%] items-center gap-2 rounded-2xl rounded-tr-sm bg-bubble px-3 py-2.5 shadow-sm">
              <span className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-brand text-white">
                <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor"><path d="M8 5v14l11-7z" /></svg>
              </span>
              <span className="flex h-6 flex-1 items-center gap-[3px]">
                {bars.map((h, i) => (
                  <span key={i} className={`w-[3px] rounded-full ${i < 8 ? "bg-brand" : "bg-brand/35"}`} style={{ height: h }} />
                ))}
              </span>
              <span className="text-[11px] text-ink/60">0:06</span>
            </div>

            <div className="ml-auto w-[85%] rounded-2xl rounded-tr-sm bg-bubble px-3 py-2 shadow-sm">
              <p className="text-[10px] font-semibold uppercase tracking-wide text-brand">Transcript</p>
              <p>Sharma ko March ke 8 sessions ka bill, 500 per session</p>
            </div>

            <div className="w-[88%] rounded-2xl rounded-tl-sm bg-white px-3 py-2.5 shadow-sm">
              <p>
                <b>Sharma</b> · 8 sessions · March
              </p>
              <p className="mt-1 text-ink/70">Is ₹500 the rate or the total?</p>
              <div className="mt-2 flex gap-1.5">
                <span className="rounded-full bg-brand px-2.5 py-1 text-[12px] font-semibold text-white">✓ ₹500 per session</span>
                <span className="rounded-full border border-ink/15 px-2.5 py-1 text-[12px] text-ink/60">₹500 total</span>
              </div>
            </div>

            <div className="w-[88%] rounded-2xl rounded-tl-sm bg-white p-2 shadow-sm">
              <div className="flex items-center gap-3 rounded-xl bg-cream p-2.5">
                <span className="grid h-10 w-9 shrink-0 place-items-center rounded-md bg-red-600 text-[10px] font-bold text-white">PDF</span>
                <div className="min-w-0 leading-tight">
                  <p className="text-[12.5px] font-semibold">INV-0001 · Sharma · ₹4,000</p>
                  <p className="text-[11px] text-ink/60">1 page · with UPI QR</p>
                </div>
              </div>
              <p className="mt-2 text-center text-[12px] font-semibold text-brand">Share on WhatsApp</p>
            </div>
          </div>
        </div>
      </div>
      <div aria-hidden className="absolute -right-2 -top-3 rotate-6 rounded-xl bg-saffron px-3 py-1.5 text-xs font-bold text-ink shadow-lg">
        ₹4,000
      </div>
    </figure>
  );
}
