import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { brand } from "@/content/brand";
import { chapters } from "@/content/film";
import { photos, photoSrcSet, photoUrl } from "@/content/media";
import { getProduct, products } from "@/content/products";
import { formatPrice, pad2 } from "@/lib/format";
import { ProductBuy } from "@/components/product/ProductBuy";
import { Reveals } from "@/components/ui/Reveals";
import s from "./page.module.css";

export function generateStaticParams() {
  return products.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/produto/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) return {};
  const cover = photos[product.images[0]];
  const title = `${product.name} — Coleção ${brand.collection.code}`;
  return {
    title,
    description: `${product.name}. ${product.line} ${brand.name}, Coleção ${brand.collection.code}: ${brand.collection.name}.`,
    alternates: { canonical: `/produto/${product.slug}` },
    openGraph: {
      title,
      description: product.line,
      images: [{ url: photoUrl(cover, { w: 1200, h: 630 }), width: 1200, height: 630, alt: cover.alt }],
    },
  };
}

const detailRows = (p: NonNullable<ReturnType<typeof getProduct>>) => [
  { label: "Composição", value: p.details.composition },
  { label: "Cuidados", value: p.details.care },
  { label: "Origem", value: p.details.origin },
];

export default function ProductPage({ params }: PageProps<"/produto/[slug]">) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductContent params={params} />
    </Suspense>
  );
}

/** Esqueleto exibido apenas durante navegações ainda não pré-carregadas. */
function ProductSkeleton() {
  return (
    <div className={s.page} aria-busy="true">
      <div className={s.layout}>
        <div className={s.info}>
          <span className={s.skelLine} />
          <span className={s.skelTitle} />
          <span className={s.skelLine} />
        </div>
        <div className={s.gallery}>
          <div className={s.shot} style={{ aspectRatio: "2 / 3" }} />
        </div>
      </div>
    </div>
  );
}

async function ProductContent({ params }: { params: PageProps<"/produto/[slug]">["params"] }) {
  const { slug } = await params;
  const product = getProduct(slug);
  if (!product) notFound();

  const index = products.findIndex((p) => p.slug === product.slug);
  const next = products[(index + 1) % products.length];
  const chapter = chapters[product.chapter];
  const gallery = product.images.map((k) => photos[k]);
  const nextCover = photos[next.images[0]];

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    sku: product.code,
    category: product.category,
    description: product.line,
    image: gallery.map((g) => photoUrl(g, { w: 1200 })),
    brand: { "@type": "Brand", name: brand.name },
    ...(product.price != null
      ? {
          offers: {
            "@type": "Offer",
            priceCurrency: brand.currency,
            price: product.price.toFixed(2),
            availability: product.sizes.some((x) => x.availability === "available")
              ? "https://schema.org/InStock"
              : "https://schema.org/OutOfStock",
            url: `${brand.siteUrl}/produto/${product.slug}`,
          },
        }
      : {}),
  };

  return (
    <article className={s.page}>
      <div className={s.layout}>
        <div className={s.info}>
          <nav aria-label="Trilha" className={`${s.crumbs} mono`}>
            <Link href="/">{brand.name}</Link>
            <span aria-hidden="true">/</span>
            <Link href="/#pecas">Coleção {brand.collection.code}</Link>
            <span aria-hidden="true">/</span>
            <span aria-current="page">{product.code}</span>
          </nav>

          <h1 className={`${s.name} display`} data-split>
            {product.name}
          </h1>
          <p className={`${s.coords} mono`} data-reveal>
            {pad2(product.chapter + 1)} · {chapter?.star} — AR {chapter?.ra} · DEC {chapter?.dec}
          </p>
          <p className={s.line} data-reveal="0.05">
            {product.line}
          </p>
          <p className={s.price} data-reveal="0.1">
            {formatPrice(product.price)}
          </p>

          <div data-reveal="0.15">
            <ProductBuy product={product} />
          </div>

          <dl className={s.details} data-reveal="0.2">
            {detailRows(product).map((row) => (
              <div key={row.label} className={s.detail}>
                <dt className="mono">{row.label}</dt>
                <dd>{row.value ?? "A definir"}</dd>
              </div>
            ))}
            <div className={s.detail}>
              <dt className="mono">Medidas</dt>
              <dd>
                <Link href="/#provador" className={s.inlineLink}>
                  Usar o provador
                </Link>
              </dd>
            </div>
          </dl>

          <Link href={`/#capitulo-${pad2(product.chapter + 1)}`} className={`${s.scene} mono`} data-reveal="0.25">
            <span>Visto no filme</span>
            <span>
              Capítulo {pad2(product.chapter + 1)} · {chapter?.star} →
            </span>
          </Link>
        </div>

        <div className={s.gallery}>
          {gallery.map((photo, i) => (
            <figure key={photo.src} className={s.shot} style={{ aspectRatio: String(photo.aspect) }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={photoUrl(photo, { w: 1440 })}
                srcSet={photoSrcSet(photo, [640, 960, 1440, 1920])}
                sizes="(max-width: 960px) 100vw, 58vw"
                alt={photo.alt}
                loading={i === 0 ? "eager" : "lazy"}
                fetchPriority={i === 0 ? "high" : "auto"}
                decoding="async"
                data-scale-in={i === 0 ? undefined : true}
              />
              <figcaption className="mono">
                {product.code} — {pad2(i + 1)}/{pad2(gallery.length)}
              </figcaption>
            </figure>
          ))}
        </div>
      </div>

      <Link href={`/produto/${next.slug}`} className={s.next} data-cursor="view" data-cursor-label="Próxima">
        <span className="mono">Próxima estrela — {next.code}</span>
        <span className={`${s.nextName} display`}>{next.name}</span>
        <span className={s.nextImg} aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={photoUrl(nextCover, { w: 600, h: 760 })} alt="" loading="lazy" decoding="async" />
        </span>
      </Link>

      <Reveals />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
    </article>
  );
}
