"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { prefersReducedMotion } from "@/lib/motion";
import { getLenis } from "@/components/layout/SmoothScroll";
import s from "./Marquee.module.css";

function Star() {
  return (
    <svg className={s.star} viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 0l2.6 9.4L24 12l-9.4 2.6L12 24l-2.6-9.4L0 12l9.4-2.6z" fill="currentColor" />
    </svg>
  );
}

function Band({ items, variant, direction }: { items: string[]; variant: "ink" | "azul"; direction: 1 | -1 }) {
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const track = trackRef.current!;
    if (prefersReducedMotion()) return;
    let x = 0;
    let width = (track.firstElementChild as HTMLElement).offsetWidth;
    let visible = false;
    let dir = direction;
    let skew = 0;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(track);
    const ro = new ResizeObserver(() => (width = (track.firstElementChild as HTMLElement).offsetWidth));
    ro.observe(track);

    const tick = (_t: number, dtMs: number) => {
      if (!visible || !width) return;
      const v = getLenis()?.velocity ?? 0;
      if (Math.abs(v) > 0.5) dir = (v > 0 ? direction : -direction) as 1 | -1;
      const speed = 70 + Math.min(900, Math.abs(v) * 55);
      x -= (speed * dir * dtMs) / 1000;
      x = ((x % width) + width) % width;
      skew += (gsap.utils.clamp(-8, 8, v * 0.35) - skew) * 0.1;
      track.style.transform = `translate3d(${-x}px,0,0) skewX(${(-skew).toFixed(2)}deg)`;
    };
    gsap.ticker.add(tick);
    return () => {
      gsap.ticker.remove(tick);
      io.disconnect();
      ro.disconnect();
    };
  }, [direction]);

  const set = (key: string, hidden = false) => (
    <div className={s.set} key={key} aria-hidden={hidden || undefined}>
      {items.map((it, i) => (
        <span key={i} className={s.item}>
          {it}
          <Star />
        </span>
      ))}
    </div>
  );

  return (
    <div className={s.band} data-variant={variant}>
      <div ref={trackRef} className={s.track}>
        {set("a")}
        {set("b", true)}
        {set("c", true)}
      </div>
    </div>
  );
}

export function Marquee() {
  return (
    <section className={s.root} aria-label="Manifesto">
      <Band variant="azul" direction={-1} items={["Coleção 01", "Primeira Luz", "Seis looks", "Um filme"]} />
      <Band variant="ink" direction={1} items={["Sem holofote", "Luz própria", "SIDUS", "Do latim: estrela"]} />
    </section>
  );
}
