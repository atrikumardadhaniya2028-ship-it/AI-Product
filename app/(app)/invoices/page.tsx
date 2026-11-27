import Link from "next/link";

export default function Page() {
  return (
    <main>
      <h1 className="text-2xl font-extrabold tracking-tight">Invoices</h1>
      <div className="mt-10 rounded-3xl bg-white p-8 text-center shadow-sm">
        <div aria-hidden className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-cream text-2xl">🧾</div>
        <p className="mt-4 font-semibold">No invoices yet</p>
        <p className="mt-1 text-sm text-ink/60">Invoices you make will show up here with their paid status.</p>
        <Link href="/app" className="mt-6 inline-block rounded-full bg-ink px-6 py-3 text-sm font-semibold text-white">
          Make your first invoice
        </Link>
      </div>
    </main>
  );
}
