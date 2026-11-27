import Building from "@/components/Building";
import SignOut from "@/components/SignOut";

export default function Page() {
  return (
    <main>
      <h1 className="text-2xl font-extrabold tracking-tight">Settings</h1>
      <p className="mt-1 text-ink/60">Business details, payment, brand and fields.</p>
      <div className="mt-8"><Building title="Not working yet">Settings arrive with onboarding in step 3.</Building></div>
      <div className="mt-8"><SignOut /></div>
    </main>
  );
}
