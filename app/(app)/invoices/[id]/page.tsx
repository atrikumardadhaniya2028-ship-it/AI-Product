export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <main className="mx-auto max-w-md p-6">
      <h1 className="text-2xl font-bold">Invoice</h1>
      <p className="mt-2 text-gray-600">Invoice {id}. The PDF arrives in step 5.</p>
    </main>
  );
}
