"use client";
import { useEffect, useState } from "react";
import { supabaseBrowser, type Profile } from "@/lib/supabase";
import { DEFAULT_STD } from "@/lib/presets";
import StepBusiness, { validateBusiness } from "@/components/onboarding/StepBusiness";
import StepPayment, { validatePayment } from "@/components/onboarding/StepPayment";
import StepBrand from "@/components/onboarding/StepBrand";
import StepFields, { validateFields } from "@/components/onboarding/StepFields";
import { patchFor, type Draft } from "@/components/onboarding/ui";
import SignOut from "@/components/SignOut";
import PlanSummary from "@/components/PlanSummary";

const sections = [
  { title: "Business", C: StepBusiness },
  { title: "Getting paid", C: StepPayment },
  { title: "Brand", C: StepBrand },
  { title: "Fields", C: StepFields },
];

export default function Settings() {
  const [d, setD] = useState<Draft | null>(null);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [dirty, setDirty] = useState(false);

  useEffect(() => {
    (async () => {
      const supabase = supabaseBrowser();
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;
      const { data } = await supabase.from("profiles").select("*").eq("id", user.id).single();
      if (data) {
        const p = data as Profile;
        setD({ ...p, custom_fields: p.custom_fields ?? [], std_fields: { ...DEFAULT_STD, ...p.std_fields } });
      } else setStatus("error");
    })();
  }, []);

  if (!d) return <p className="mt-10 text-center text-ink/50">{status === "error" ? "Couldn't load your settings. Refresh to try again." : "Loading…"}</p>;

  const set = (p: Partial<Draft>) => {
    setD((cur) => (cur ? { ...cur, ...p } : cur));
    setErrors({});
    setDirty(true);
    setStatus("idle");
  };

  async function save() {
    const e = { ...validateBusiness(d!), ...validatePayment(d!), ...validateFields(d!) };
    if (Object.keys(e).length) return setErrors(e);
    setStatus("saving");
    const patch = { ...patchFor(1, d!), ...patchFor(2, d!), ...patchFor(3, d!), ...patchFor(4, d!) };
    const { error } = await supabaseBrowser().from("profiles").update(patch).eq("id", d!.id);
    if (error) {
      console.error("settings save:", error.message);
      return setStatus("error");
    }
    setD({ ...d!, ...patch });
    setDirty(false);
    setStatus("saved");
  }

  return (
    <main className="pb-24">
      <h1 className="text-2xl font-extrabold tracking-tight">Settings</h1>
      <p className="mt-1 text-ink/60">Changes apply to new invoices.</p>

      <PlanSummary />

      {sections.map(({ title, C }) => (
        <section key={title} className="mt-6 rounded-3xl bg-white/70 p-5 shadow-sm">
          <h2 className="mb-4 text-lg font-bold">{title}</h2>
          <C d={d} set={set} errors={errors} title={false} />
        </section>
      ))}

      <div className="mt-8"><SignOut /></div>

      <div className="fixed inset-x-0 bottom-[61px] z-10 border-t border-ink/10 bg-cream/95 backdrop-blur">
        <div className="mx-auto flex max-w-md items-center gap-3 px-5 py-3">
          <p role="status" aria-live="polite" className="flex-1 text-sm">
            {status === "saved" && <span className="text-brand">Saved.</span>}
            {status === "error" && <span className="text-red-600">Couldn&apos;t save. Try again.</span>}
            {status === "idle" && Object.keys(errors).length > 0 && <span className="text-red-600">Fix the fields marked in red.</span>}
            {status === "idle" && !Object.keys(errors).length && dirty && <span className="text-ink/60">Unsaved changes</span>}
          </p>
          <button type="button" onClick={save} disabled={!dirty || status === "saving"} className="rounded-full bg-ink px-6 py-3 font-semibold text-white disabled:opacity-40">
            {status === "saving" ? "Saving…" : "Save changes"}
          </button>
        </div>
      </div>
    </main>
  );
}
