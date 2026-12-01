import type { PhotoKey } from "./media";

/**
 * O FILME — sequência de capítulos guiada pela rolagem.
 *
 * Cada capítulo recebe o nome de uma estrela (SIDUS = estrela, em latim) e
 * mostra as coordenadas reais dela (ascensão reta / declinação, J2000).
 *
 * Câmera: `z` = zoom relativo ao enquadramento "cover" (1 = preenche o quadro;
 * < 1 abre o plano e estende o fundo do estúdio). `x`/`y` = centro do quadro
 * em coordenadas da foto (0–1, origem no canto superior esquerdo).
 *
 * Hotspots: posição da peça na foto (0–1). `side` define de que lado o rótulo abre.
 */

export type Cam = { z: number; x: number; y: number };

export type Hotspot = {
  product: string; // slug
  x: number;
  y: number;
  side: "left" | "right";
};

export type Chapter = {
  id: string;
  star: string;
  photo: PhotoKey;
  /** Linha curta exibida sob o título. */
  note: string;
  ra: string;
  dec: string;
  camera: { desktop: { from: Cam; to: Cam }; mobile: { from: Cam; to: Cam } };
  hotspots: Hotspot[];
  /** Pinta a moldura da página na cor de destaque. */
  accentFrame?: boolean;
  /** Gradua a imagem como céu noturno, com estrelas. */
  night?: boolean;
  /** Foto escura: textos e pontos do filme passam para a cor clara. */
  darkImage?: boolean;
};

export const chapters: Chapter[] = [
  {
    id: "vega",
    star: "Vega",
    photo: "standWall",
    note: "A mais brilhante da Lira",
    ra: "18h 36m 56s",
    dec: "+38° 47′ 01″",
    camera: {
      desktop: { from: { z: 0.42, x: 0.53, y: 0.6 }, to: { z: 1.05, x: 0.52, y: 0.42 } },
      mobile: { from: { z: 0.9, x: 0.54, y: 0.6 }, to: { z: 1.12, x: 0.52, y: 0.5 } },
    },
    hotspots: [
      { product: "camisa-vega", x: 0.45, y: 0.44, side: "left" },
      { product: "calca-sirius", x: 0.55, y: 0.7, side: "right" },
    ],
  },
  {
    id: "rigel",
    star: "Rigel",
    photo: "stretchConcrete",
    note: "A mais brilhante de Órion",
    ra: "05h 14m 32s",
    dec: "−08° 12′ 06″",
    camera: {
      desktop: { from: { z: 1, x: 0.5, y: 0.38 }, to: { z: 1, x: 0.5, y: 0.78 } },
      mobile: { from: { z: 1.05, x: 0.52, y: 0.5 }, to: { z: 1.25, x: 0.52, y: 0.62 } },
    },
    hotspots: [
      { product: "jaqueta-rigel", x: 0.47, y: 0.56, side: "left" },
      { product: "calca-sirius", x: 0.53, y: 0.75, side: "right" },
    ],
  },
  {
    id: "sirius",
    star: "Sirius",
    photo: "leanShadow",
    note: "A mais brilhante do céu noturno",
    ra: "06h 45m 09s",
    dec: "−16° 42′ 58″",
    camera: {
      desktop: { from: { z: 1.2, x: 0.48, y: 0.72 }, to: { z: 1, x: 0.46, y: 0.38 } },
      mobile: { from: { z: 1.25, x: 0.5, y: 0.65 }, to: { z: 1.02, x: 0.48, y: 0.5 } },
    },
    hotspots: [
      { product: "camisa-vega", x: 0.42, y: 0.44, side: "left" },
      { product: "calca-sirius", x: 0.5, y: 0.71, side: "right" },
    ],
  },
  {
    id: "altair",
    star: "Altair",
    photo: "suitStudio",
    note: "A estrela da Águia",
    ra: "19h 50m 47s",
    dec: "+08° 52′ 06″",
    accentFrame: true,
    camera: {
      desktop: { from: { z: 0.5, x: 0.5, y: 0.62 }, to: { z: 1.15, x: 0.55, y: 0.46 } },
      mobile: { from: { z: 0.95, x: 0.5, y: 0.58 }, to: { z: 1.18, x: 0.55, y: 0.48 } },
    },
    hotspots: [
      { product: "blazer-altair", x: 0.6, y: 0.46, side: "right" },
      { product: "calca-sirius", x: 0.45, y: 0.8, side: "left" },
    ],
  },
  {
    id: "antares",
    star: "Antares",
    photo: "crouchGrey",
    note: "O coração do Escorpião",
    darkImage: true,
    ra: "16h 29m 24s",
    dec: "−26° 25′ 55″",
    camera: {
      desktop: { from: { z: 1, x: 0.5, y: 0.32 }, to: { z: 1.1, x: 0.45, y: 0.6 } },
      mobile: { from: { z: 1.0, x: 0.5, y: 0.5 }, to: { z: 1.15, x: 0.45, y: 0.52 } },
    },
    hotspots: [
      { product: "camisa-antares", x: 0.41, y: 0.36, side: "left" },
      { product: "blazer-altair", x: 0.6, y: 0.42, side: "right" },
      { product: "calca-sirius", x: 0.27, y: 0.7, side: "left" },
    ],
  },
  {
    id: "polaris",
    star: "Polaris",
    photo: "coatBack",
    note: "A que não sai do lugar",
    ra: "02h 31m 49s",
    dec: "+89° 15′ 51″",
    night: true,
    darkImage: true,
    camera: {
      desktop: { from: { z: 1.3, x: 0.58, y: 0.5 }, to: { z: 0.48, x: 0.57, y: 0.56 } },
      mobile: { from: { z: 1.25, x: 0.58, y: 0.5 }, to: { z: 0.92, x: 0.57, y: 0.55 } },
    },
    hotspots: [
      { product: "sobretudo-polaris", x: 0.62, y: 0.5, side: "right" },
      { product: "calca-sirius", x: 0.56, y: 0.88, side: "left" },
    ],
  },
];
