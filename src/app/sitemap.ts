import type { MetadataRoute } from "next";
import { brand } from "@/content/brand";
import { products } from "@/content/products";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: brand.siteUrl, changeFrequency: "weekly", priority: 1 },
    ...products.map((p) => ({
      url: `${brand.siteUrl}/produto/${p.slug}`,
      changeFrequency: "weekly" as const,
      priority: 0.8,
    })),
  ];
}
