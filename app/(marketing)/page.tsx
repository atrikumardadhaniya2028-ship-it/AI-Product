import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto max-w-md p-6">
      <h1 className="text-3xl font-bold leading-tight">Send a voice note. Get a PDF invoice in seconds.</h1>
      <p className="mt-3 text-gray-600">Skeleton build. The full landing page arrives in step 8.</p>
      <nav className="mt-6 grid gap-2 text-blue-700 underline">
        <Link href="/login">/login</Link>
        <Link href="/app">/app</Link>
        <Link href="/onboarding">/onboarding</Link>
        <Link href="/settings">/settings</Link>
        <Link href="/invoices">/invoices</Link>
        <Link href="/invoices/demo">/invoices/demo</Link>
        <Link href="/privacy">/privacy</Link>
        <a href="/api/health">/api/health</a>
        <a href="/manifest.webmanifest">/manifest.webmanifest</a>
      </nav>
    </main>
  );
}
