"use client";
import { useRef, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase";
import { dominantColor, HEX_RE, SWATCHES } from "@/lib/color";
import { sampleInvoice } from "@/lib/presets";
import { ScaledSheet } from "@/components/InvoiceSheet";
import { loadImage, shrinkImage, StepTitle, type StepProps } from "./ui";

const TEMPLATES = [
  { id: "clean", label: "Clean" },
  { id: "bold", label: "Bold" },
  { id: "compact", label: "Compact" },
] as const;

export default function StepBrand({ d, set, title = true }: StepProps & { title?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const [suggested, setSuggested] = useState<string | null>(null);
  const [hex, setHex] = useState(d.accent_color);

  async function onLogo(file: File) {
    setErr("");
    const ok = ["image/png", "image/jpeg", "image/webp", "image/svg+xml"];
    if (!ok.includes(file.type)) return setErr("Use a PNG, JPG, WebP or SVG logo.");
    setBusy(true);
    try {
      const isSvg = file.type === "image/svg+xml";
      if (isSvg && file.size > 1_000_000) throw new Error("That logo is over 1 MB. Try a smaller file.");
      // Raster logos are shrunk to 600px PNG so they stay well under the 1 MB limit and keep transparency.
      const blob = isSvg ? file : await shrinkImage(file, 600, "image/png");
      if (blob.size > 1_000_000) throw new Error("That logo is over 1 MB. Try a smaller file.");

      const local = URL.createObjectURL(blob);
      let color: string | null = null;
      try { color = dominantColor(await loadImage(local)); } catch { /* colour suggestion is optional */ }
      URL.revokeObjectURL(local);

      const supabase = supabaseBrowser();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error("Please sign in again.");
      const path = `${user.id}/logo-${Date.now()}.${isSvg ? "svg" : "png"}`;
      const { error } = await supabase.storage.from("logos").upload(path, blob, { contentType: isSvg ? "image/svg+xml" : "image/png", upsert: false });
      if (error) {
        console.error("logo upload:", error.message);
        throw new Error("Upload failed. Check your connection and try again.");
      }
      const url = supabase.storage.from("logos").getPublicUrl(path).data.publicUrl;
      const patch: Partial<typeof d> = { logo_url: url };
      if (color) {
        setSuggested(color);
        patch.accent_color = color;
        setHex(color);
      }
      set(patch);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Upload failed. Try again.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  const pick = (c: string) => {
    setHex(c);
    set({ accent_color: c });
  };
  const sample = sampleInvoice(d.business_type, d.custom_fields);
  const colors = [...new Set([suggested, ...SWATCHES].filter(Boolean) as string[])].slice(0, 7);

  return (
    <div>
      {title && <StepTitle title="Make it yours" sub="Optional. Add your logo and pick a look." />}

      <div className="flex items-center gap-4">
        <div className="grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-2xl border border-ink/10 bg-white">
          {d.logo_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={d.logo_url} alt="Your logo" className="h-full w-full object-contain p-1.5" />
          ) : (
            <span aria-hidden className="text-2xl text-ink/25">🖼️</span>
          )}
        </div>
        <div className="flex-1">
          <button type="button" onClick={() => input.current?.click()} disabled={busy} className="rounded-full border border-ink/15 bg-white px-5 py-2.5 text-sm font-semibold disabled:opacity-60">
            {busy ? "Uploading…" : d.logo_url ? "Change logo" : "Upload logo"}
          </button>
          {d.logo_url && !busy && (
            <button type="button" onClick={() => set({ logo_url: null })} className="ml-2 text-sm text-ink/55 underline">Remove</button>
          )}
          <p className="mt-1.5 text-xs text-ink/50">PNG, JPG, WebP or SVG, up to 1 MB.</p>
        </div>
        <input ref={input} type="file" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="hidden" onChange={(e) => e.target.files?.[0] && onLogo(e.target.files[0])} />
      </div>
      <p role="alert" aria-live="polite" className="mt-2 min-h-5 text-sm text-red-600">{err}</p>

      <h3 className="mt-4 text-sm font-semibold">Colour</h3>
      {suggested && <p className="mt-0.5 text-xs text-ink/55">We picked {suggested} from your logo.</p>}
      <div className="mt-2 flex flex-wrap items-center gap-2.5">
        {colors.map((c) => (
          <button key={c} type="button" onClick={() => pick(c)} aria-label={`Colour ${c}`} aria-pressed={d.accent_color === c}
            className={`h-10 w-10 rounded-full ring-offset-2 ring-offset-cream transition ${d.accent_color === c ? "ring-2 ring-ink" : ""}`} style={{ background: c }} />
        ))}
        <label className="flex items-center gap-2 rounded-full border border-ink/15 bg-white py-1.5 pl-2 pr-3">
          <span className="h-6 w-6 rounded-full border border-ink/10" style={{ background: HEX_RE.test(hex) ? hex : "#fff" }} />
          <span className="sr-only">Hex colour</span>
          <input value={hex} onChange={(e) => { const v = e.target.value.trim(); setHex(v); if (HEX_RE.test(v)) set({ accent_color: v.toLowerCase() }); }}
            maxLength={7} className="w-20 bg-transparent font-mono text-sm outline-none" placeholder="#111827" autoCapitalize="none" spellCheck={false} />
        </label>
      </div>

      <h3 className="mt-6 text-sm font-semibold">Template</h3>
      <div className="mt-2 grid grid-cols-3 gap-2.5">
        {TEMPLATES.map((t) => (
          <button key={t.id} type="button" onClick={() => set({ template: t.id })} aria-pressed={d.template === t.id}
            className={`overflow-hidden rounded-xl border-2 bg-white text-left transition ${d.template === t.id ? "border-brand shadow-md" : "border-transparent shadow-sm"}`}>
            <ScaledSheet biz={{ ...d, template: t.id }} inv={sample} className="pointer-events-none" />
            <span className={`block border-t border-ink/5 py-1.5 text-center text-xs font-semibold ${d.template === t.id ? "text-brand" : ""}`}>{t.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
