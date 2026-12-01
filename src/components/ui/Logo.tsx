/**
 * Marca SIDUS: um "S" desenhado como constelação — seis estrelas ligadas,
 * com a estrela-guia em azul. Acompanhada do logotipo em Archivo expandido.
 */

export const MARK_POINTS: [number, number][] = [
  [18.2, 4.4],
  [7.4, 5.6],
  [5.6, 11.2],
  [17.6, 12.6],
  [16.4, 19.6],
  [5.4, 19.2],
];

export function Mark({ size = 22, className }: { size?: number; className?: string }) {
  const d = MARK_POINTS.map(([x, y], i) => `${i ? "L" : "M"}${x} ${y}`).join(" ");
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      focusable="false"
    >
      <path d={d} stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" data-mark-path />
      {MARK_POINTS.map(([x, y], i) =>
        i === 3 ? (
          <path
            key={i}
            data-mark-star
            d={`M${x} ${y - 3.4} L${x + 0.9} ${y - 0.9} L${x + 3.4} ${y} L${x + 0.9} ${y + 0.9} L${x} ${y + 3.4} L${x - 0.9} ${y + 0.9} L${x - 3.4} ${y} L${x - 0.9} ${y - 0.9} Z`}
            fill="var(--mark-star, var(--azul))"
          />
        ) : (
          <circle key={i} data-mark-star cx={x} cy={y} r={1.65} fill="currentColor" />
        ),
      )}
    </svg>
  );
}

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={className} style={wordStyle}>
      SIDUS
    </span>
  );
}

const wordStyle: React.CSSProperties = {
  fontFamily: "var(--font-sans)",
  fontVariationSettings: '"wdth" 125, "wght" 850',
  fontWeight: 850,
  letterSpacing: "0.04em",
  fontSize: 15,
  lineHeight: 1,
};

export function Logo({ className }: { className?: string }) {
  return (
    <span className={className} style={{ display: "inline-flex", alignItems: "center", gap: 9 }}>
      <Mark size={22} />
      <Wordmark />
    </span>
  );
}
