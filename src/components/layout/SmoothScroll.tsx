"use client";

import { useEffect } from "react";
import Lenis from "lenis";
import { usePathname } from "next/navigation";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { prefersReducedMotion } from "@/lib/motion";

/**
 * Rolagem suave (Lenis) sincronizada ao relógio do GSAP — um único RAF para
 * scroll, ScrollTrigger e WebGL. Desativada com "reduzir movimento".
 */

let lenisInstance: Lenis | null = null;

export function getLenis() {
  return lenisInstance;
}

/** Rola até um alvo, com ou sem Lenis. */
export function scrollToTarget(
  target: number | string | HTMLElement,
  opts: { duration?: number; offset?: number; immediate?: boolean; easing?: (t: number) => number; onComplete?: () => void } = {},
) {
  const lenis = lenisInstance;
  if (lenis) {
    lenis.scrollTo(target, { ...opts, lock: false, force: true });
    return;
  }
  let top = 0;
  if (typeof target === "number") top = target;
  else {
    const el = typeof target === "string" ? document.querySelector<HTMLElement>(target) : target;
    if (!el) return;
    top = el.getBoundingClientRect().top + window.scrollY;
  }
  window.scrollTo({ top: top + (opts.offset ?? 0), behavior: opts.immediate || prefersReducedMotion() ? "auto" : "smooth" });
  opts.onComplete?.();
}

export function SmoothScroll() {
  const pathname = usePathname();

  // Recalcula os gatilhos de rolagem sempre que a altura do documento muda
  // (fontes, imagens, seções que mudam de modo após montar).
  useEffect(() => {
    let lastH = 0;
    let t = 0;
    const ro = new ResizeObserver(() => {
      const h = document.documentElement.scrollHeight;
      if (Math.abs(h - lastH) < 2) return;
      lastH = h;
      window.clearTimeout(t);
      t = window.setTimeout(() => {
        lenisInstance?.resize();
        ScrollTrigger.refresh();
      }, 120);
    });
    ro.observe(document.body);
    return () => {
      window.clearTimeout(t);
      ro.disconnect();
    };
  }, []);

  useEffect(() => {
    if (prefersReducedMotion()) return;

    const lenis = new Lenis({
      lerp: 0.095,
      wheelMultiplier: 0.95,
      anchors: { offset: 0 },
      autoRaf: false,
    });
    lenisInstance = lenis;

    lenis.on("scroll", ScrollTrigger.update);
    const tick = (time: number) => lenis.raf(time * 1000);
    gsap.ticker.add(tick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(tick);
      lenis.destroy();
      lenisInstance = null;
    };
  }, []);

  // Recalcula medidas após navegação entre rotas.
  useEffect(() => {
    const lenis = lenisInstance;
    if (!window.location.hash) {
      if (lenis) lenis.scrollTo(0, { immediate: true, force: true });
    }
    const id = window.setTimeout(() => {
      lenis?.resize();
      ScrollTrigger.refresh();
    }, 60);
    return () => window.clearTimeout(id);
  }, [pathname]);

  return null;
}
