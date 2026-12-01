"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { products } from "@/content/products";
import { fitPreferences, ranges, recommendSize, type FitPreference } from "@/content/sizing";
import { cart } from "@/commerce/cart-store";
import { gsap } from "@/lib/gsap";
import { prefersReducedMotion } from "@/lib/motion";
import s from "./FitRoom.module.css";

const EASE_CM: Record<FitPreference, number> = { justo: 3, "na-medida": 8, amplo: 17 };
const HEM: Record<string, number> = { Camisa: 0.5, Jaqueta: 0.52, Blazer: 0.56, Sobretudo: 0.78, Calça: 0 };

const K = 2.5; // px por cm
const GROUND = 528;
const CX = 230;

type Geo = ReturnType<typeof geometry>;

function geometry(heightCm: number, chestCm: number, easeCm: number, category: string) {
  const H = heightCm * K;
  const top = GROUND - H;
  const headR = H * 0.064;
  const headCy = top + headR;
  const sy = top + H * 0.18; // ombro
  const chestY = top + H * 0.27;
  const waistY = top + H * 0.42;
  const hipY = top + H * 0.5;
  const bodyHalf = chestCm * 0.165 * K * 0.62;
  const sh = bodyHalf * 1.22;
  const gHalf = bodyHalf + easeCm * K * 0.32;
  const gSh = sh + easeCm * K * 0.12;
  const hemFrac = HEM[category] ?? 0.55;
  const isPants = category === "Calça";
  const hemY = top + H * (hemFrac || 0.5);
  const wristY = top + H * 0.5;
  const legW = bodyHalf * 0.46;

  const body = [
    `M${CX - sh} ${sy}`,
    `Q${CX} ${sy - 8} ${CX + sh} ${sy}`,
    `L${CX + bodyHalf} ${chestY}`,
    `L${CX + bodyHalf * 0.86} ${waistY}`,
    `L${CX + bodyHalf * 0.95} ${hipY}`,
    `L${CX - bodyHalf * 0.95} ${hipY}`,
    `L${CX - bodyHalf * 0.86} ${waistY}`,
    `L${CX - bodyHalf} ${chestY}`,
    "Z",
  ].join(" ");

  const legs = [
    `M${CX - bodyHalf * 0.95} ${hipY}`,
    `L${CX - legW * 1.9} ${GROUND - 6}`,
    `L${CX - legW * 0.25} ${GROUND - 6}`,
    `L${CX} ${hipY + H * 0.08}`,
    `L${CX + legW * 0.25} ${GROUND - 6}`,
    `L${CX + legW * 1.9} ${GROUND - 6}`,
    `L${CX + bodyHalf * 0.95} ${hipY}`,
    "Z",
  ].join(" ");

  const arm = (side: 1 | -1, half: number, shoulder: number, w: number) =>
    [
      `M${CX + side * shoulder} ${sy}`,
      `L${CX + side * (shoulder + w * 0.9)} ${sy + 10}`,
      `L${CX + side * (half + w * 1.25)} ${wristY}`,
      `L${CX + side * (half + w * 0.2)} ${wristY}`,
      `L${CX + side * half} ${chestY + 6}`,
      "Z",
    ].join(" ");

  const garment = isPants
    ? [
        `M${CX - bodyHalf * 0.98 - easeCm * 0.6} ${waistY}`,
        `L${CX + bodyHalf * 0.98 + easeCm * 0.6} ${waistY}`,
        `L${CX + legW * 2.3 + easeCm * 1.1} ${GROUND - 4}`,
        `L${CX + legW * 0.1} ${GROUND - 4}`,
        `L${CX} ${hipY + H * 0.09}`,
        `L${CX - legW * 0.1} ${GROUND - 4}`,
        `L${CX - legW * 2.3 - easeCm * 1.1} ${GROUND - 4}`,
        "Z",
      ].join(" ")
    : [
        `M${CX - gSh} ${sy - 1}`,
        `Q${CX} ${sy - 10} ${CX + gSh} ${sy - 1}`,
        `L${CX + gHalf} ${chestY + 4}`,
        `L${CX + gHalf * 1.03} ${hemY}`,
        `L${CX - gHalf * 1.03} ${hemY}`,
        `L${CX - gHalf} ${chestY + 4}`,
        "Z",
      ].join(" ");

  const sleeves = isPants ? "" : `${arm(-1, gHalf, gSh, 19)} ${arm(1, gHalf, gSh, 19)}`;
  const lapelY = chestY + H * 0.07;
  const detail = isPants
    ? [
        `M${CX - legW * 1.15} ${hipY + 14} L${CX - legW * 1.3 - easeCm * 0.5} ${GROUND - 10}`,
        `M${CX + legW * 1.15} ${hipY + 14} L${CX + legW * 1.3 + easeCm * 0.5} ${GROUND - 10}`,
        `M${CX - bodyHalf * 0.9} ${waistY + 10} H${CX + bodyHalf * 0.9}`,
      ].join(" ")
    : [
        `M${CX - gSh * 0.42} ${sy - 3} L${CX} ${lapelY} L${CX + gSh * 0.42} ${sy - 3}`,
        `M${CX} ${lapelY} L${CX} ${hemY - 2}`,
        `M${CX + gHalf * 0.3} ${chestY + H * 0.15} h${gHalf * 0.5}`,
        `M${CX - gHalf * 0.8} ${chestY + H * 0.15} h${gHalf * 0.5}`,
      ].join(" ");
  const bodyArms = `${arm(-1, bodyHalf, sh, 14)} ${arm(1, bodyHalf, sh, 14)}`;

  return {
    headCx: CX,
    headCy,
    headR,
    neck: `M${CX - headR * 0.42} ${headCy + headR * 0.8} h${headR * 0.84} V${sy + 2} h${-headR * 0.84} Z`,
    body,
    legs,
    bodyArms,
    garment,
    sleeves,
    detail,
    top,
    chestY,
    bodyHalf,
    gHalf: isPants ? bodyHalf * 0.98 + easeCm * 0.6 : gHalf,
    garmentY: isPants ? waistY : chestY + 30,
    tagX: CX + gHalf * 0.38,
    tagY: chestY - 6,
    isPants,
  };
}

export function FitRoom() {
  const wearable = products;
  const [slug, setSlug] = useState(wearable.find((p) => p.category === "Blazer")?.slug ?? wearable[0].slug);
  const [height, setHeight] = useState(ranges.height.initial);
  const [chest, setChest] = useState(ranges.chest.initial);
  const [fit, setFit] = useState<FitPreference>("na-medida");
  const [added, setAdded] = useState(false);
  const product = wearable.find((p) => p.slug === slug)!;
  const size = recommendSize(chest, fit);
  const sizeAvailable = product.sizes.find((x) => x.label === size)?.availability === "available";

  const svgRef = useRef<SVGSVGElement>(null);
  const sizeRef = useRef<HTMLSpanElement>(null);
  const anim = useRef({ h: ranges.height.initial, c: ranges.chest.initial, e: EASE_CM["na-medida"] });
  const initial = useMemo(
    () => geometry(ranges.height.initial, ranges.chest.initial, EASE_CM["na-medida"], product.category),
    // geometria inicial somente para o SSR
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  // Redesenha a figura interpolando as medidas (sem re-render do React a cada quadro).
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    const q = <T extends Element>(sel: string) => svg.querySelector<T>(sel)!;
    const apply = (g: Geo) => {
      q<SVGCircleElement>("[data-head]").setAttribute("cy", g.headCy.toFixed(1));
      q<SVGCircleElement>("[data-head]").setAttribute("r", g.headR.toFixed(1));
      q("[data-neck]").setAttribute("d", g.neck);
      q("[data-body]").setAttribute("d", g.body);
      q("[data-legs]").setAttribute("d", g.legs);
      q("[data-body-arms]").setAttribute("d", g.bodyArms);
      q("[data-garment]").setAttribute("d", g.garment);
      q("[data-sleeves]").setAttribute("d", g.sleeves);
      q("[data-detail]").setAttribute("d", g.detail);
      const tag = q<SVGRectElement>("[data-tag]");
      tag.setAttribute("x", g.tagX.toFixed(1));
      tag.setAttribute("y", g.tagY.toFixed(1));
      tag.style.opacity = g.isPants ? "0" : "1";
      // Altura
      q("[data-h-line]").setAttribute("y1", g.top.toFixed(1));
      q("[data-h-top]").setAttribute("y1", g.top.toFixed(1));
      q("[data-h-top]").setAttribute("y2", g.top.toFixed(1));
      q("[data-h-label]").setAttribute("transform", `translate(52 ${((g.top + GROUND) / 2).toFixed(1)}) rotate(-90)`);
      q("[data-h-label]").textContent = `${Math.round(anim.current.h)} CM`;
      // Tórax
      const cl = q("[data-c-line]");
      cl.setAttribute("x1", (CX - g.bodyHalf).toFixed(1));
      cl.setAttribute("x2", (CX + g.bodyHalf).toFixed(1));
      cl.setAttribute("y1", g.chestY.toFixed(1));
      cl.setAttribute("y2", g.chestY.toFixed(1));
      const cLab = q("[data-c-label]");
      cLab.setAttribute("x", (CX + Math.max(g.bodyHalf, g.isPants ? 0 : g.gHalf) + 26).toFixed(1));
      cLab.setAttribute("y", (g.chestY + 3).toFixed(1));
      cLab.textContent = `${Math.round(anim.current.c)} CM`;
      // Caimento
      const gl = q("[data-g-line]");
      gl.setAttribute("x1", (CX - g.gHalf).toFixed(1));
      gl.setAttribute("x2", (CX + g.gHalf).toFixed(1));
      gl.setAttribute("y1", g.garmentY.toFixed(1));
      gl.setAttribute("y2", g.garmentY.toFixed(1));
    };

    const reduced = prefersReducedMotion();
    const tween = gsap.to(anim.current, {
      h: height,
      c: chest,
      e: EASE_CM[fit],
      duration: reduced ? 0 : 0.9,
      ease: "expo.out",
      onUpdate: () => apply(geometry(anim.current.h, anim.current.c, anim.current.e, product.category)),
    });
    return () => {
      tween.kill();
    };
  }, [height, chest, fit, product.category]);

  // Troca do tamanho sugerido com "virada".
  useEffect(() => {
    const el = sizeRef.current;
    if (!el || prefersReducedMotion()) return;
    gsap.fromTo(el, { yPercent: 60, autoAlpha: 0, "--w": 125 }, { yPercent: 0, autoAlpha: 1, "--w": 62, duration: 0.8, ease: "expo.out" });
  }, [size]);

  useEffect(() => {
    if (!added) return;
    const t = window.setTimeout(() => setAdded(false), 2000);
    return () => window.clearTimeout(t);
  }, [added]);

  const fitLabel = fitPreferences.find((f) => f.id === fit)?.label ?? "";

  return (
    <section id="provador" className={s.root} aria-labelledby="provador-titulo">
      <div className={s.panel}>
        <figure className={s.chart} aria-label={`Figura técnica: ${product.name} em um corpo de ${height} cm e ${chest} cm de tórax`}>
          <div className={`${s.chartHead} mono`}>
            <span>Fig. {product.code} — {product.name} em você</span>
            <span>1 quadro = 10 cm</span>
          </div>
          <svg ref={svgRef} viewBox="0 0 460 560" className={s.svg} role="img" aria-hidden="true">
            <defs>
              <marker id="tick" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="8" markerHeight="8" orient="auto">
                <path d="M5 0 V10" stroke="var(--azul)" strokeWidth="1.5" />
              </marker>
            </defs>
            <g className={s.body}>
              <path data-legs d={initial.legs} />
              <path data-body-arms d={initial.bodyArms} />
              <path data-body d={initial.body} />
              <path data-neck d={initial.neck} />
              <circle data-head cx={initial.headCx} cy={initial.headCy} r={initial.headR} />
            </g>
            <g className={s.garment}>
              <path data-sleeves d={initial.sleeves} />
              <path data-garment d={initial.garment} />
              <path data-detail d={initial.detail} className={s.detail} />
              <rect data-tag x={initial.tagX} y={initial.tagY} width="16" height="9" rx="1.5" className={s.tag} />
            </g>
            <g className={s.measure}>
              <line data-h-line x1="36" x2="36" y1={initial.top} y2={GROUND} markerStart="url(#tick)" markerEnd="url(#tick)" />
              <line data-h-top x1="30" x2="230" y1={initial.top} y2={initial.top} className={s.dotted} />
              <line x1="30" x2="430" y1={GROUND} y2={GROUND} className={s.ground} />
              <text data-h-label transform={`translate(52 ${(initial.top + GROUND) / 2}) rotate(-90)`} textAnchor="middle">
                {ranges.height.initial} CM
              </text>
              <line data-c-line x1={CX - initial.bodyHalf} x2={CX + initial.bodyHalf} y1={initial.chestY} y2={initial.chestY} markerStart="url(#tick)" markerEnd="url(#tick)" />
              <text data-c-label x={CX + initial.gHalf + 26} y={initial.chestY + 3}>
                {ranges.chest.initial} CM
              </text>
              <line data-g-line x1={CX - initial.gHalf} x2={CX + initial.gHalf} y1={initial.garmentY} y2={initial.garmentY} className={s.dotted} />
            </g>
          </svg>
          <figcaption className={`${s.chartFoot} mono`}>
            <span>Caimento: {fitLabel}</span>
            <span>Tabela de referência</span>
          </figcaption>
        </figure>

        <div className={s.controls}>
          <p className="mono eyebrow" data-reveal>
            Provador
          </p>
          <h2 id="provador-titulo" className={`${s.title} display`} data-split>
            Encontre seu tamanho num corpo como o seu.
          </h2>

          <fieldset className={s.field}>
            <legend className="mono">Peça</legend>
            <div className={s.chips}>
              {wearable.map((p) => (
                <button
                  key={p.slug}
                  type="button"
                  className={`${s.chip} mono`}
                  aria-pressed={p.slug === slug}
                  onClick={() => setSlug(p.slug)}
                >
                  {p.name}
                </button>
              ))}
            </div>
          </fieldset>

          <div className={s.field}>
            <label htmlFor="fit-altura" className={`${s.rangeHead} mono`}>
              <span>Altura</span>
              <output htmlFor="fit-altura">{height} cm</output>
            </label>
            <input
              id="fit-altura"
              className={s.range}
              type="range"
              min={ranges.height.min}
              max={ranges.height.max}
              value={height}
              onChange={(e) => setHeight(Number(e.target.value))}
              style={{ "--p": (height - ranges.height.min) / (ranges.height.max - ranges.height.min) } as React.CSSProperties}
            />
          </div>

          <div className={s.field}>
            <label htmlFor="fit-torax" className={`${s.rangeHead} mono`}>
              <span>Tórax</span>
              <output htmlFor="fit-torax">{chest} cm</output>
            </label>
            <input
              id="fit-torax"
              className={s.range}
              type="range"
              min={ranges.chest.min}
              max={ranges.chest.max}
              value={chest}
              onChange={(e) => setChest(Number(e.target.value))}
              style={{ "--p": (chest - ranges.chest.min) / (ranges.chest.max - ranges.chest.min) } as React.CSSProperties}
            />
          </div>

          <fieldset className={s.field}>
            <legend className="mono">Como você veste</legend>
            <div className={s.segmented} role="radiogroup" aria-label="Caimento">
              {fitPreferences.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  role="radio"
                  aria-checked={fit === f.id}
                  className={`${s.segment} mono`}
                  onClick={() => setFit(f.id)}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </fieldset>

          <div className={s.result} aria-live="polite">
            <span ref={sizeRef} className={s.size}>
              {size}
            </span>
            <div className={s.resultText}>
              <p>
                Para <b>{chest} cm</b> de tórax e caimento <b>{fitLabel.toLowerCase()}</b>, sugerimos o tamanho{" "}
                <b>{size}</b> em {product.name}.
              </p>
              <button
                type="button"
                className="btn btn--light"
                disabled={!sizeAvailable}
                onClick={() => {
                  cart.add(product.slug, size);
                  setAdded(true);
                }}
              >
                {!sizeAvailable ? "Tamanho indisponível" : added ? "Na sacola ✓" : `Adicionar ${size} à sacola`}
              </button>
            </div>
          </div>
          <p className={`${s.note} mono`}>Medidas de referência. Confira a tabela oficial de cada peça.</p>
        </div>
      </div>
    </section>
  );
}
