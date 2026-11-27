export default function Building({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-ink/20 bg-white/60 p-4 text-sm text-ink/60">
      <p className="font-semibold text-ink/80">{title}</p>
      <p className="mt-1">{children}</p>
    </div>
  );
}
