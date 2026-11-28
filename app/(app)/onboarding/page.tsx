"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser, type Profile } from "@/lib/supabase";
import { DEFAULT_STD } from "@/lib/presets";
import ParseUpload, { type Parsed } from "@/components/onboarding/ParseUpload";
import StepBusiness, { validateBusiness } from "@/components/onboarding/StepBusiness";
import StepPayment, { validatePayment } from "@/components/onboarding/StepPayment";
import StepBrand from "@/components/onboarding/StepBrand";
import StepFields, { validateFields } from "@/components/onboarding/StepFields";
import StepPreview from "@/components/onboarding/StepPreview";
import { patchFor, type Draft } from "@/components/onboarding/ui";
import { track } from "@/components/Clarity";

const LAST = 5;
const OPTIONAL = new Set([0, 3, 4]);

const validators: Record<number, (d: Draft) => Record<string, string>> = { 1: validateBusiness, 2: validatePayment, 4: validateFields };

export default function Onboarding() {
  const router = useRouter();
  const [d, setD] = useState<Draft | null>(null);
  const [step, setStep] = useState(0);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [tags, setTags] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [saveErr, setSaveErr] = useState("");
  const [loadErr, setLoadErr] = useState("");

  useEffect(() => {
    (async () => {
      const supabase = supabaseBrowser();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return router.replace("/login");
      const { data, error } = await supabase.from("profiles").select("*").eq("id", user.id).single();
      if (error || !data) {
        console.error("load profile:", error?.message);
        return setLoadErr("Couldn't load your profile. Refresh to try again.");
      }
      const p = data as Profile;
      setD({ ...p, custom_fields: p.custom_fields ?? [], std_fields: { ...DEFAULT_STD, ...p.std_fields }, accent_color: p.accent_color || "#111827", template: p.template || "clean" });
      setStep(Math.min(Math.max(p.onboarding_step ?? 0, 0), LAST));
    })();
  }, [router]);

  if (loadErr) return <p className="mt-10 rounded-xl bg-red-50 p-4 text-red-700">{loadErr}</p>;
  if (!d) return <p className="mt-10 text-center text-ink/50">Loading…</p>;

  const set = (p: Partial<Draft>) => {
    setD((cur) => (cur ? { ...cur, ...p } : cur));
    setErrors({});
  };

  async function save(patch: Partial<Profile>) {
    setSaving(true);
    setSaveErr("");
    const supabase = supabaseBrowser();
    const { error } = await supabase.from("profiles").update(patch).eq("id", d!.id);
    setSaving(false);
    if (error) {
      console.error("save profile:", error.message);
      setSaveErr("Couldn't save. Check your connection and try again.");
      return false;
    }
    return true;
  }

  async function go(next: number, withData: boolean) {
    if (withData) {
      const e = validators[step]?.(d!) ?? {};
      if (Object.keys(e).length) return setErrors(e);
    }
    const patch = withData ? patchFor(step, d!) : {};
    if (await save({ ...patch, onboarding_step: next })) {
      setD((cur) => (cur ? { ...cur, ...patch, onboarding_step: next } : cur));
      setStep(next);
      window.scrollTo({ top: 0 });
    }
  }

  async function finish() {
    // Full page load: the router may have cached the earlier "/app -> /onboarding" redirect.
    if (await save({ onboarded_at: new Date().toISOString(), onboarding_step: LAST })) {
      track("signup_complete");
      window.location.assign("/app");
    }
  }

  function onParsed(p: Parsed) {
    const filled = new Set<string>();
    const patch: Partial<Draft> = {};
    for (const [k, v] of Object.entries(p) as [keyof Parsed, unknown][]) {
      if (v == null || (Array.isArray(v) && v.length === 0)) continue;
      (patch as Record<string, unknown>)[k] = v;
      filled.add(k);
    }
    set(patch);
    setTags(filled);
    go(1, false); // nothing is saved until the user confirms each step
  }

  const back = () => { setErrors({}); setStep((s) => Math.max(0, s - 1)); window.scrollTo({ top: 0 }); };
  const labels = ["Shortcut", "Business", "Payment", "Brand", "Fields", "Preview"];

  return (
    <main className="pb-24">
      <div className="flex items-center justify-between text-xs font-semibold text-ink/50">
        <span>Step {step + 1} of {LAST + 1} · {labels[step]}</span>
        {tags.size > 0 && step > 0 && step < LAST && <span className="text-amber-700">Check the highlighted fields</span>}
      </div>
      <div className="mt-2 h-1.5 rounded-full bg-ink/10" role="progressbar" aria-valuemin={1} aria-valuemax={LAST + 1} aria-valuenow={step + 1}>
        <div className="h-full rounded-full bg-brand transition-all" style={{ width: `${((step + 1) / (LAST + 1)) * 100}%` }} />
      </div>

      <div className="mt-7">
        {step === 0 && <ParseUpload onParsed={onParsed} onSkip={() => go(1, false)} />}
        {step === 1 && <StepBusiness d={d} set={set} errors={errors} tags={tags} />}
        {step === 2 && <StepPayment d={d} set={set} errors={errors} tags={tags} />}
        {step === 3 && <StepBrand d={d} set={set} errors={errors} />}
        {step === 4 && <StepFields d={d} set={set} errors={errors} tags={tags} />}
        {step === 5 && <StepPreview d={d} onEdit={(s) => { setStep(s); window.scrollTo({ top: 0 }); }} />}
      </div>

      {step > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-10 border-t border-ink/10 bg-cream/95 backdrop-blur">
          <div className="mx-auto max-w-md px-5 py-3">
            <p role="alert" aria-live="polite" className="mb-2 text-center text-sm text-red-600 empty:hidden">{saveErr || (Object.keys(errors).length ? "Fix the fields marked in red." : "")}</p>
            <div className="flex items-center gap-3">
              <button type="button" onClick={back} className="rounded-full px-4 py-3.5 font-semibold text-ink/70">Back</button>
              {OPTIONAL.has(step) && <button type="button" onClick={() => go(step + 1, false)} disabled={saving} className="rounded-full px-4 py-3.5 font-semibold text-ink/70">Skip</button>}
              {step < LAST ? (
                <button type="button" onClick={() => go(step + 1, true)} disabled={saving} className="ml-auto flex-1 rounded-full bg-ink py-3.5 font-semibold text-white disabled:opacity-60">
                  {saving ? "Saving…" : "Continue"}
                </button>
              ) : (
                <button type="button" onClick={finish} disabled={saving} className="ml-auto flex-1 rounded-full bg-brand py-3.5 font-semibold text-white disabled:opacity-60">
                  {saving ? "Saving…" : "Looks good, make my first invoice"}
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
