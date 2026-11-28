"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

const tabs = [
  { href: "/app", label: "New", icon: "M12 5v14M5 12h14" },
  { href: "/invoices", label: "Invoices", icon: "M7 3h10v18l-5-3-5 3zM10 8h4M10 12h4" },
  { href: "/settings", label: "Settings", icon: "M12 15a3 3 0 100-6 3 3 0 000 6zM4 12h2M18 12h2M12 4v2M12 18v2" },
];

export default function AppNav() {
  const path = usePathname();
  if (path.startsWith("/onboarding")) return null;
  return (
    <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-ink/10 bg-white/95 backdrop-blur">
      <ul className="mx-auto grid max-w-md grid-cols-3">
        {tabs.map((t) => {
          const active = path === t.href || (t.href !== "/app" && path.startsWith(t.href));
          return (
            <li key={t.href}>
              <Link href={t.href} aria-current={active ? "page" : undefined}
                className={`flex flex-col items-center gap-1 py-3 text-xs font-medium ${active ? "text-brand" : "text-ink/60 hover:text-ink"}`}>
                <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d={t.icon} /></svg>
                {t.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
