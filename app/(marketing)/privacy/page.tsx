import Link from "next/link";
import Logo from "@/components/Logo";

export default function Page() {
  return (
    <main className="mx-auto max-w-2xl px-5 py-6">
      <Link href="/"><Logo /></Link>
      <h1 className="mt-10 text-3xl font-extrabold tracking-tight">Privacy</h1>
      <p className="mt-3 text-ink/60">The full policy is published in step 8, before launch.</p>
    </main>
  );
}
