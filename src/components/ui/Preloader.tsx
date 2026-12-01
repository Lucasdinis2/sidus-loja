"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { gsap } from "@/lib/gsap";
import { markIntroDone, onLoadProgress } from "@/lib/intro";
import { prefersReducedMotion } from "@/lib/motion";
import { brand } from "@/content/brand";
import { Mark } from "./Logo";
import s from "./Preloader.module.css";

/**
 * Abertura: o "S" da marca se desenha como constelação enquanto as primeiras
 * imagens do filme carregam; depois a cortina sobe e o filme começa.
 * Só aparece na primeira carga da home; nunca passa de ~2,6 s.
 */
export function Preloader() {
  const pathname = usePathname();
  const [active, setActive] = useState(pathname === "/");
  const rootRef = useRef<HTMLDivElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = rootRef.current;
    if (pathname !== "/" || prefersReducedMotion() || !root) {
      markIntroDone();
      setActive(false);
      return;
    }

    document.documentElement.style.overflow = "hidden";
    const path = root.querySelector<SVGPathElement>("[data-mark-path]");
    const stars = root.querySelectorAll("[data-mark-star]");
    const lines = root.querySelectorAll("[data-pre-line]");
    const state = { shown: 0, loaded: 0 };
    let finished = false;

    const len = path?.getTotalLength() ?? 60;
    if (path) gsap.set(path, { strokeDasharray: len, strokeDashoffset: len });
    gsap.set(stars, { scale: 0, transformOrigin: "50% 50%", transformBox: "fill-box" });

    const draw = gsap.timeline();
    draw
      .to(stars, { scale: 1, duration: 0.5, stagger: 0.09, ease: "back.out(3)" }, 0.1)
      .to(path, { strokeDashoffset: 0, duration: 1.1, ease: "power2.inOut" }, 0.2)
      .from(lines, { yPercent: 110, duration: 0.9, stagger: 0.08, ease: "expo.out" }, 0.15);

    const offProgress = onLoadProgress((p) => {
      state.loaded = p;
    });

    const counter = gsap.ticker.add(() => {
      // O contador persegue o progresso real, com piso temporal para não travar.
      const elapsed = draw.time();
      const floor = Math.min(1, elapsed / 2.4);
      const target = Math.max(state.loaded, floor);
      state.shown += (target - state.shown) * 0.12;
      if (countRef.current) countRef.current.textContent = String(Math.round(state.shown * 100)).padStart(3, "0");
      if (!finished && state.shown > 0.995 && draw.progress() > 0.85) finish();
    });

    function finish() {
      finished = true;
      gsap.ticker.remove(counter);
      if (countRef.current) countRef.current.textContent = "100";
      const out = gsap.timeline({
        onComplete: () => {
          document.documentElement.style.overflow = "";
          setActive(false);
        },
      });
      out
        .to(lines, { yPercent: -110, duration: 0.6, stagger: 0.04, ease: "expo.in" }, 0)
        .to(root, { clipPath: "inset(0% 0% 100% 0%)", duration: 1.1, ease: "expo.inOut" }, 0.35)
        .add(() => markIntroDone(), 0.75);
    }

    const safety = window.setTimeout(() => !finished && finish(), 3200);

    return () => {
      window.clearTimeout(safety);
      gsap.ticker.remove(counter);
      offProgress();
      draw.kill();
      document.documentElement.style.overflow = "";
      markIntroDone();
    };
    // A abertura roda uma única vez por carga de página.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!active) return null;

  return (
    <div ref={rootRef} className={s.root} aria-hidden="true" data-preloader>
      <div className={s.center}>
        <Mark size={120} className={s.mark} />
      </div>
      <div className={s.bottom}>
        <span className={s.mask}>
          <span data-pre-line className="mono">
            {brand.name} — {brand.meaning}
          </span>
        </span>
        <span className={s.mask}>
          <span data-pre-line className={s.count}>
            <span ref={countRef}>000</span>
          </span>
        </span>
        <span className={s.mask}>
          <span data-pre-line className="mono">
            Coleção {brand.collection.code} · {brand.collection.name}
          </span>
        </span>
      </div>
    </div>
  );
}
