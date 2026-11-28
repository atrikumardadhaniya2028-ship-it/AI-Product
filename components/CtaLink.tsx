"use client";
import Link from "next/link";
import { track } from "@/components/Clarity";

export default function CtaLink({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) {
  return <Link href={href} className={className} onClick={() => track("cta_click")}>{children}</Link>;
}
