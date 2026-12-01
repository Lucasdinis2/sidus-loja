import { photos, type PhotoKey } from "./media";

/**
 * Catálogo da Coleção 01.
 *
 * ⚠ Preços, composição, cuidados e disponibilidade NÃO foram informados.
 *   - `price: null`  → a interface exibe "R$ —" e o subtotal fica "a definir".
 *   - `details.*: null` → exibido como "A definir".
 * Ao integrar um sistema de gestão (Shopify, Stripe, Medusa, CMS…), substitua
 * este arquivo por uma camada de dados que devolva o mesmo tipo `Product`.
 */

export type SizeAvailability = "available" | "sold-out" | "coming-soon";

export type ProductSize = {
  label: string;
  availability: SizeAvailability;
};

export type Product = {
  slug: string;
  /** Código de catálogo exibido nos detalhes. */
  code: string;
  name: string;
  /** Tipo da peça (usado em SEO e acessibilidade). */
  category: string;
  /** Texto curto de apresentação (tom de marca — edite à vontade). */
  line: string;
  /** Preço em reais. `null` = ainda não definido. */
  price: number | null;
  sizes: ProductSize[];
  /** Fotos da peça (a primeira é a capa). */
  images: PhotoKey[];
  /** Capítulo do filme em que a peça é protagonista (índice começando em 0). */
  chapter: number;
  details: {
    composition: string | null;
    care: string | null;
    origin: string | null;
  };
};

const defaultSizes = (): ProductSize[] =>
  ["P", "M", "G", "GG"].map((label) => ({ label, availability: "available" }));

const emptyDetails = () => ({ composition: null, care: null, origin: null });

export const products: Product[] = [
  {
    slug: "camisa-vega",
    code: "SDS·01",
    name: "Camisa Vega",
    category: "Camisa",
    line: "A peça que abre o filme — e a coleção.",
    price: null,
    sizes: defaultSizes(),
    images: ["shirtFront", "standWall", "sitFloor"],
    chapter: 0,
    details: emptyDetails(),
  },
  {
    slug: "jaqueta-rigel",
    code: "SDS·02",
    name: "Jaqueta Rigel",
    category: "Jaqueta",
    line: "Protagonista do capítulo 02, em pleno movimento.",
    price: null,
    sizes: defaultSizes(),
    images: ["stretchConcrete", "leanConcrete", "tiltConcrete"],
    chapter: 1,
    details: emptyDetails(),
  },
  {
    slug: "calca-sirius",
    code: "SDS·03",
    name: "Calça Sirius",
    category: "Calça",
    line: "A constante: aparece em todos os capítulos do filme.",
    price: null,
    sizes: defaultSizes(),
    images: ["leanShadow", "sitFloor", "standWall"],
    chapter: 2,
    details: emptyDetails(),
  },
  {
    slug: "blazer-altair",
    code: "SDS·04",
    name: "Blazer Altair",
    category: "Blazer",
    line: "Protagonista do capítulo 04, quando o quadro fica azul.",
    price: null,
    sizes: defaultSizes(),
    images: ["suitStudio", "suitLowAngle", "suitShadow"],
    chapter: 3,
    details: emptyDetails(),
  },
  {
    slug: "camisa-antares",
    code: "SDS·05",
    name: "Camisa Antares",
    category: "Camisa",
    line: "O ponto claro do capítulo 05.",
    price: null,
    sizes: defaultSizes(),
    images: ["crouchGrey", "pointDark", "handHead"],
    chapter: 4,
    details: emptyDetails(),
  },
  {
    slug: "sobretudo-polaris",
    code: "SDS·06",
    name: "Sobretudo Polaris",
    category: "Sobretudo",
    line: "Fecha o filme. A estrela que não sai do lugar.",
    price: null,
    sizes: defaultSizes(),
    images: ["coatBack", "coatLowAngle"],
    chapter: 5,
    details: emptyDetails(),
  },
];

export function getProduct(slug: string): Product | undefined {
  return products.find((p) => p.slug === slug);
}

export function productCover(product: Product) {
  return photos[product.images[0]];
}

export function isPurchasable(product: Product): boolean {
  return product.sizes.some((s) => s.availability === "available");
}
