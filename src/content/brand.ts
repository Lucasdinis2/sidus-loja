/**
 * Identidade e textos institucionais da SIDUS.
 * Tudo aqui é editável. Campos marcados com `null` ainda não têm
 * informação oficial — a interface mostra um estado neutro até serem preenchidos.
 */

export const brand = {
  name: "SIDUS",
  /** "Sidus": do latim, estrela / constelação. */
  meaning: "do latim: estrela",
  tagline: ["Sem holofote.", "Luz própria."] as const,
  /** Descrição usada em SEO e compartilhamentos. */
  description:
    "SIDUS — moda e vestuário. Coleção 01, Primeira Luz: seis looks contados como um filme.",
  /**
   * URL pública. Prioridade: NEXT_PUBLIC_SITE_URL (domínio próprio) →
   * endereço de produção do Vercel (variável de sistema) → localhost.
   */
  siteUrl:
    process.env.NEXT_PUBLIC_SITE_URL ??
    (process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${process.env.NEXT_PUBLIC_VERCEL_PROJECT_PRODUCTION_URL}`
      : process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : "http://localhost:3000"),
  locale: "pt-BR",
  currency: "BRL",
  copyrightYear: 2026,

  collection: {
    code: "01",
    name: "Primeira Luz",
    /** Rótulo de status exibido no cartão do filme. Ex.: "Prévia", "Disponível". */
    statusLabel: "Prévia",
    blurb:
      "Seis looks, um filme. Role para assistir; toque nas estrelas para conhecer cada peça.",
  },

  /** Navegação principal (âncoras da home). */
  nav: [
    { label: "O filme", href: "/#filme" },
    { label: "As peças", href: "/#pecas" },
    { label: "Provador", href: "/#provador" },
    { label: "Próxima luz", href: "/#proxima-luz" },
  ],

  /** Contato / redes: preencha para exibir no rodapé. Vazio = não exibe. */
  social: [] as { label: string; href: string }[],
} as const;

export type Brand = typeof brand;
