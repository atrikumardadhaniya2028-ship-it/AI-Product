import Building from "@/components/Building";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <main>
      <h1 className="text-2xl font-extrabold tracking-tight">Invoice</h1>
      <div className="mt-6 aspect-[1/1.414] rounded-2xl bg-white p-6 shadow-sm">
        <div className="h-3 w-24 rounded bg-ink/10" />
        <div className="mt-3 h-3 w-40 rounded bg-ink/10" />
        <div className="mt-10 space-y-2">
          {[0, 1, 2].map((i) => <div key={i} className="h-3 rounded bg-ink/5" />)}
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        {["Download", "Share", "Mark paid", "Edit"].map((a) => (
          <button key={a} disabled className="rounded-full border border-ink/15 bg-white py-3 text-sm font-semibold opacity-50">{a}</button>
        ))}
      </div>
      <div className="mt-6">
        <Building title={`Invoice ${id}`}>The PDF preview and these buttons arrive in step 5.</Building>
      </div>
    </main>
  );
}
