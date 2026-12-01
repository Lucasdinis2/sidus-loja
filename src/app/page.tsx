import { Film } from "@/components/film/Film";
import { Marquee } from "@/components/sections/Marquee";
import { Pieces } from "@/components/sections/Pieces";
import { Constellation } from "@/components/sections/Constellation";
import { FitRoom } from "@/components/sections/FitRoom";
import { NextDrop } from "@/components/sections/NextDrop";
import { Reveals } from "@/components/ui/Reveals";
import { brand } from "@/content/brand";
import { products } from "@/content/products";

export default function Home() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: brand.name,
        url: brand.siteUrl,
        slogan: brand.tagline.join(" "),
      },
      {
        "@type": "ItemList",
        name: `Coleção ${brand.collection.code} — ${brand.collection.name}`,
        itemListElement: products.map((p, i) => ({
          "@type": "ListItem",
          position: i + 1,
          url: `${brand.siteUrl}/produto/${p.slug}`,
          name: p.name,
        })),
      },
    ],
  };

  return (
    <>
      <Film />
      <Marquee />
      <Pieces />
      <Constellation />
      <FitRoom />
      <NextDrop />
      <Reveals />
      <script
        type="application/ld+json"
        // Dados estruturados (SEO)
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
    </>
  );
}
