import { brand } from "@/content/brand";

const currency = new Intl.NumberFormat(brand.locale, {
  style: "currency",
  currency: brand.currency,
});

/** Formata preço; `null` vira "R$ —" (preço ainda não definido). */
export function formatPrice(value: number | null | undefined): string {
  if (value == null) return "R$ —";
  return currency.format(value);
}

export const pad2 = (n: number) => String(n).padStart(2, "0");

const words = [
  "zero",
  "uma",
  "duas",
  "três",
  "quatro",
  "cinco",
  "seis",
  "sete",
  "oito",
  "nove",
  "dez",
  "onze",
  "doze",
];

/** Número por extenso (feminino) — usado em manchetes ("seis peças"). */
export function countWord(n: number): string {
  return words[n] ?? String(n);
}
