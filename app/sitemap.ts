import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  return [
    { url: `${site}/`, changeFrequency: "weekly", priority: 1 },
    ...["privacy", "terms", "refunds", "shipping", "contact"].map((p) => ({ url: `${site}/${p}`, changeFrequency: "yearly" as const, priority: 0.3 })),
  ];
}
