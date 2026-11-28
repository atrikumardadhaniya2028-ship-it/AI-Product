"use client";
import { useRef, useState } from "react";
import type { Draft } from "./ui";
import { shrinkImage, StepTitle, toBase64 } from "./ui";

export type Parsed = Partial<Pick<Draft, "business_name" | "owner_name" | "phone" | "address" | "gstin" | "upi_id" | "bank" | "business_type" | "custom_fields" | "default_terms">>;

export default function ParseUpload({ onParsed, onSkip }: { onParsed: (p: Parsed) => void; onSkip: () => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  async function handle(file: File) {
    setErr("");
    const isPdf = file.type === "application/pdf";
    if (!isPdf && !file.type.startsWith("image/")) return setErr("Upload a photo or a PDF.");
    if (isPdf && file.size > 3_500_000) return setErr("That PDF is too big. Try one under 3 MB, or a photo of it.");
    setBusy(true);
    try {
      const blob = isPdf ? file : await shrinkImage(file);
      const res = await fetch("/api/onboarding/parse", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ media_type: isPdf ? "application/pdf" : "image/jpeg", data: await toBase64(blob) }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(json.error || "Couldn't read that invoice.");
      onParsed(json);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Couldn't read that invoice. Try again or skip.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div>
      <StepTitle title="Have an old invoice?" sub="Upload a photo or PDF and we'll fill this in for you. You'll check everything before it's saved." />
      <button
        type="button"
        onClick={() => input.current?.click()}
        disabled={busy}
        className="flex w-full flex-col items-center gap-3 rounded-3xl border-2 border-dashed border-brand/40 bg-white px-6 py-10 text-center transition active:scale-[0.99] disabled:opacity-70"
      >
        <span aria-hidden className="grid h-14 w-14 place-items-center rounded-2xl bg-brand/10 text-2xl">{busy ? "⏳" : "🧾"}</span>
        <span className="font-semibold">{busy ? "Reading your invoice…" : "Upload a photo or PDF"}</span>
        <span className="text-sm text-ink/55">{busy ? "This takes about 10 seconds." : "We only copy your details. Your layout isn't recreated."}</span>
      </button>
      <input ref={input} type="file" accept="image/*,application/pdf" className="hidden" onChange={(e) => e.target.files?.[0] && handle(e.target.files[0])} />
      <p role="alert" aria-live="polite" className="mt-3 min-h-5 text-sm text-red-600">{err}</p>
      <button type="button" onClick={onSkip} disabled={busy} className="mt-2 w-full rounded-full py-3 font-semibold text-ink/70 underline underline-offset-4">
        Skip, I&apos;ll type it
      </button>
    </div>
  );
}
