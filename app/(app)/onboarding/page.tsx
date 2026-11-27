import Building from "@/components/Building";
import SignOut from "@/components/SignOut";
import { supabaseServer } from "@/lib/supabase";

export default async function Page() {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  return (
    <main>
      <div className="h-1.5 rounded-full bg-ink/10"><div className="h-full w-1/6 rounded-full bg-brand" /></div>
      <h1 className="mt-6 text-2xl font-extrabold tracking-tight">Set up your business</h1>
      <p className="mt-1 text-ink/60">Takes about a minute. Only your business name and a way to get paid are needed.</p>
      <p className="mt-6 rounded-xl bg-white p-3 text-sm">Signed in as <b>{user?.email}</b></p>
      <div className="mt-4"><Building title="Not working yet">Onboarding arrives in step 3.</Building></div>
      <div className="mt-8"><SignOut /></div>
    </main>
  );
}
