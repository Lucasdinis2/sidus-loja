/**
 * Registro de fotografias.
 *
 * IMPORTANTE: estas imagens são PLACEHOLDERS editoriais da Unsplash
 * (Licença Unsplash — uso comercial permitido, sem atribuição obrigatória).
 * Substitua pelos ensaios oficiais da SIDUS mantendo as mesmas chaves:
 * basta trocar `src` por um caminho local (ex.: "/fotos/look-01.jpg") ou por
 * outra URL. `aspect` = largura / altura da imagem original.
 */

export type Photo = {
  /** URL base, sem parâmetros de tamanho. */
  src: string;
  /** Largura / altura. */
  aspect: number;
  /** Texto alternativo (acessibilidade e SEO). */
  alt: string;
  /** Ponto focal (0–1) usado em recortes `object-position`. */
  focus?: { x: number; y: number };
};

const u = (id: string) => `https://images.unsplash.com/photo-${id}`;

export const photos = {
  standWall: {
    src: u("1764698072678-3f40687a0875"),
    aspect: 2 / 3,
    alt: "Modelo de camisa preta aberta e calça ampla, encostado em uma parede clara de estúdio",
    focus: { x: 0.52, y: 0.45 },
  },
  stretchConcrete: {
    src: u("1692297841278-a4e9e93c5260"),
    aspect: 2 / 3,
    alt: "Modelo de jaqueta e calça pretas se alongando diante de um muro de concreto",
    focus: { x: 0.52, y: 0.6 },
  },
  leanShadow: {
    src: u("1764698072732-ea0230fc5d8e"),
    aspect: 2 / 3,
    alt: "Modelo de preto apoiado na parede, com a própria sombra projetada ao lado",
    focus: { x: 0.47, y: 0.5 },
  },
  suitStudio: {
    src: u("1779398763498-cf668c6dc725"),
    aspect: 2 / 3,
    alt: "Modelo de terno escuro amplo em estúdio branco",
    focus: { x: 0.52, y: 0.45 },
  },
  crouchGrey: {
    src: u("1630706436999-f3a68cf50e98"),
    aspect: 900 / 1251,
    alt: "Modelo de blazer preto e camisa branca agachada em fundo cinza",
    focus: { x: 0.45, y: 0.4 },
  },
  coatBack: {
    src: u("1559907286-d76559dcbdcc"),
    aspect: 3 / 4,
    alt: "Modelo de costas vestindo sobretudo escuro diante de uma parede clara",
    focus: { x: 0.58, y: 0.45 },
  },
  shirtFront: {
    src: u("1764698072926-8d3bd4908cdc"),
    aspect: 2 / 3,
    alt: "Retrato frontal de modelo com camisa preta aberta",
    focus: { x: 0.5, y: 0.35 },
  },
  sitFloor: {
    src: u("1764698072685-f01c10bd2dca"),
    aspect: 2 / 3,
    alt: "Modelo de roupa preta sentado no chão do estúdio",
    focus: { x: 0.5, y: 0.55 },
  },
  leanConcrete: {
    src: u("1692297188668-c609126f8f36"),
    aspect: 2 / 3,
    alt: "Modelo de preto inclinado contra um muro de concreto",
    focus: { x: 0.5, y: 0.55 },
  },
  tiltConcrete: {
    src: u("1697660027645-296926eac415"),
    aspect: 2 / 3,
    alt: "Modelo de preto em pose inclinada diante de um muro de concreto",
    focus: { x: 0.5, y: 0.55 },
  },
  suitLowAngle: {
    src: u("1743680163158-4aeefa62dadb"),
    aspect: 2 / 3,
    alt: "Modelo de terno preto fotografada de baixo para cima",
    focus: { x: 0.5, y: 0.45 },
  },
  suitShadow: {
    src: u("1630706437030-34c03d3e3ff4"),
    aspect: 900 / 1260,
    alt: "Modelo de terno escuro com sombra marcada na parede",
    focus: { x: 0.45, y: 0.45 },
  },
  pointDark: {
    src: u("1646562390284-8553ced285db"),
    aspect: 2 / 3,
    alt: "Modelo de blazer escuro apontando para cima em fundo escuro",
    focus: { x: 0.5, y: 0.4 },
  },
  handHead: {
    src: u("1787435946842-a01a34946d8a"),
    aspect: 2 / 3,
    alt: "Modelo de preto com a mão na cabeça em fundo claro",
    focus: { x: 0.5, y: 0.4 },
  },
  coatLowAngle: {
    src: u("1561989266-9b05d090cf9b"),
    aspect: 2 / 3,
    alt: "Modelo de casaco fotografado de baixo para cima em movimento",
    focus: { x: 0.5, y: 0.45 },
  },
} satisfies Record<string, Photo>;

export type PhotoKey = keyof typeof photos;

type SizeOpts = { w: number; q?: number; h?: number };

/** Monta a URL de uma foto em um tamanho específico. */
export function photoUrl(photo: Photo, { w, q = 72, h }: SizeOpts): string {
  if (!photo.src.startsWith("https://images.unsplash.com/")) return photo.src;
  const params = new URLSearchParams({ w: String(w), q: String(q), auto: "format" });
  if (h) {
    params.set("h", String(h));
    params.set("fit", "crop");
  } else {
    params.set("fit", "max");
  }
  return `${photo.src}?${params.toString()}`;
}

/** `srcset` responsivo para <img>. */
export function photoSrcSet(photo: Photo, widths = [480, 768, 1080, 1440, 1920], q = 72): string {
  if (!photo.src.startsWith("https://images.unsplash.com/")) return "";
  return widths.map((w) => `${photoUrl(photo, { w, q })} ${w}w`).join(", ");
}
