/**
 * Provador — tabela de referência por medida de tórax (corpo, em cm).
 *
 * ⚠ VALORES DE EXEMPLO. Substitua pela tabela de medidas oficial das peças
 *   antes de publicar. A lógica do provador lê apenas este arquivo.
 */

export type FitPreference = "justo" | "na-medida" | "amplo";

export const fitPreferences: { id: FitPreference; label: string; shift: number }[] = [
  { id: "justo", label: "Justo", shift: 0 },
  { id: "na-medida", label: "Na medida", shift: 0 },
  { id: "amplo", label: "Amplo", shift: 1 },
];

export const sizeChart = [
  { size: "P", chestMin: 0, chestMax: 91 },
  { size: "M", chestMin: 92, chestMax: 99 },
  { size: "G", chestMin: 100, chestMax: 107 },
  { size: "GG", chestMin: 108, chestMax: 999 },
] as const;

export const ranges = {
  height: { min: 150, max: 200, initial: 176 },
  chest: { min: 80, max: 124, initial: 96 },
};

export function recommendSize(chest: number, fit: FitPreference): string {
  const base = sizeChart.findIndex((r) => chest >= r.chestMin && chest <= r.chestMax);
  const shift = fitPreferences.find((f) => f.id === fit)?.shift ?? 0;
  const idx = Math.min(sizeChart.length - 1, Math.max(0, (base === -1 ? 0 : base) + shift));
  return sizeChart[idx].size;
}
