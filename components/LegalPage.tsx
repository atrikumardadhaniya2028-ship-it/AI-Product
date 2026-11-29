import Link from "next/link";
import Logo from "@/components/Logo";
import { BUSINESS } from "@/lib/business";

export default function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <main className="mx-auto max-w-2xl px-5 py-6 pb-16 leading-relaxed text-ink/80 [&_h2]:mt-8 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-ink [&_li]:mt-2 [&_p]:mt-3 [&_ul]:mt-3 [&_ul]:list-disc [&_ul]:pl-5">
      <Link href="/"><Logo /></Link>
      <h1 className="mt-10 text-3xl font-extrabold tracking-tight text-ink">{title}</h1>
      <p className="text-sm text-ink/55">Last updated {BUSINESS.updated}</p>
      {children}
      <p className="mt-10 border-t border-ink/10 pt-6 text-sm text-ink/55">
        {BUSINESS.brand} is operated by {BUSINESS.owner} ({BUSINESS.type.toLowerCase()}), {BUSINESS.address}.{" "}
        <Link href="/contact" className="underline">Contact us</Link>.
      </p>
    </main>
  );
}
