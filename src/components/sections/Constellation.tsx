"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { products } from "@/content/products";
import { photos, photoUrl } from "@/content/media";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { clamp, smoothstep } from "@/lib/camera";
import { formatPrice, pad2 } from "@/lib/format";
import { isMobileViewport, prefersReducedMotion } from "@/lib/motion";
import { getLenis } from "@/components/layout/SmoothScroll";
import s from "./Constellation.module.css";

/** Duas placas por peça: a capa e uma segunda foto. */
const plates = products.flatMap((p, pi) =>
  p.images.slice(0, 2).map((key, k) => ({ product: p, photo: photos[key], index: pi * 2 + k, pi })),
);

const GOLDEN = 2.39996;

/**
 * Atravesse a constelação: as fotos ficam suspensas em profundidade (CSS 3D)
 * e a rolagem move a câmera para dentro do céu. Um campo de estrelas em canvas
 * acompanha a mesma câmera e se estica conforme a velocidade.
 */
export function Constellation() {
  const rootRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const root = rootRef.current!;
    const reduced = prefersReducedMotion();
    if (reduced) {
      root.dataset.mode = "static";
      return;
    }
    root.dataset.mode = "flight";

    const world = root.querySelector<HTMLElement>("[data-world]")!;
    const plateEls = [...root.querySelectorAll<HTMLElement>("[data-plate]")];
    const canvas = root.querySelector<HTMLCanvasElement>("[data-stars]")!;
    const intro = root.querySelector<HTMLElement>("[data-cons-intro]")!;
    const outro = root.querySelector<HTMLElement>("[data-cons-outro]")!;
    const hudDepth = root.querySelector<HTMLElement>("[data-hud-depth]")!;
    const hudName = root.querySelector<HTMLElement>("[data-hud-name]")!;
    const hudBar = root.querySelector<HTMLElement>("[data-hud-bar]")!;
    const ctx2d = canvas.getContext("2d")!;

    let mobile = isMobileViewport();
    let W = 1;
    let H = 1;
    let dpr = 1;
    let spacing = 760;
    let layout: { x: number; y: number; z: number }[] = [];

    const computeLayout = () => {
      mobile = isMobileViewport();
      spacing = mobile ? 620 : 760;
      const rx = mobile ? W * 0.22 : W * 0.26;
      const ry = mobile ? H * 0.2 : H * 0.22;
      layout = plateEls.map((_, i) => {
        const a = i * GOLDEN + 0.6;
        return { x: Math.cos(a) * rx, y: Math.sin(a) * ry, z: -(i + 1) * spacing };
      });
      plateEls.forEach((el, i) => {
        el.style.setProperty("--x", `${layout[i].x.toFixed(1)}px`);
        el.style.setProperty("--y", `${layout[i].y.toFixed(1)}px`);
        el.style.setProperty("--z", `${layout[i].z.toFixed(1)}px`);
      });
    };

    // Estrelas (posições normalizadas em um volume)
    const STAR_COUNT = mobile ? 260 : 520;
    const stars = Array.from({ length: STAR_COUNT }, () => ({
      x: (Math.random() - 0.5) * 2,
      y: (Math.random() - 0.5) * 2,
      z: Math.random(),
      r: Math.random() < 0.08 ? 1.6 : Math.random() * 0.9 + 0.35,
      t: Math.random() * 6.28,
    }));

    const resize = () => {
      const r = canvas.getBoundingClientRect();
      W = r.width;
      H = r.height;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      computeLayout();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);
    resize();

    let target = 0;
    let current = 0;
    const st = ScrollTrigger.create({
      trigger: root,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => (target = self.progress),
    });

    let visible = false;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { rootMargin: "10% 0px" });
    io.observe(root);

    const pointer = { x: 0, y: 0, sx: 0, sy: 0 };
    const onPointer = (e: PointerEvent) => {
      pointer.x = (e.clientX / window.innerWidth) * 2 - 1;
      pointer.y = (e.clientY / window.innerHeight) * 2 - 1;
    };
    window.addEventListener("pointermove", onPointer, { passive: true });

    let vel = 0;
    let lastNearest = -1;
    let time = 0;
    const tick = (_t: number, dtMs: number) => {
      const dt = Math.min(0.05, dtMs / 1000);
      time += dt;
      current += (target - current) * (1 - Math.pow(0.0009, dt));
      if (!visible) return;
      vel += ((getLenis()?.velocity ?? 0) - vel) * 0.1;
      pointer.sx += (pointer.x - pointer.sx) * 0.06;
      pointer.sy += (pointer.y - pointer.sy) * 0.06;

      const depth = (plateEls.length + 0.6) * spacing;
      const camZ = current * depth;

      world.style.transform = `translate3d(0,0,${camZ.toFixed(1)}px) rotateX(${(-pointer.sy * 3).toFixed(2)}deg) rotateY(${(pointer.sx * 4).toFixed(2)}deg)`;

      let nearest = -1;
      let nearestD = -Infinity;
      for (let i = 0; i < plateEls.length; i++) {
        const d = layout[i].z + camZ; // < 0 à frente da câmera
        const fadeIn = smoothstep(-spacing * 5.2, -spacing * 3.2, d);
        const fadeOut = 1 - smoothstep(-260, 140, d);
        const o = fadeIn * fadeOut;
        const el = plateEls[i];
        el.style.opacity = o.toFixed(3);
        el.style.visibility = o < 0.01 ? "hidden" : "visible";
        if (d < -180 && d > nearestD && o > 0.5) {
          nearestD = d;
          nearest = i;
        }
      }
      if (nearest !== lastNearest) {
        lastNearest = nearest;
        const p = nearest >= 0 ? plates[nearest].product : null;
        hudName.textContent = p ? `${p.code} · ${p.name}` : "—";
      }
      hudDepth.textContent = `${(current * 4.2).toFixed(2).padStart(5, "0")} AL`;
      hudBar.style.transform = `scaleX(${current.toFixed(4)})`;
      intro.style.opacity = (1 - smoothstep(0.02, 0.1, current)).toFixed(3);
      intro.style.transform = `translate3d(0, ${(-current * 400).toFixed(1)}px, 0) scale(${(1 + current * 1.5).toFixed(3)})`;
      const outroO = smoothstep(0.9, 0.98, current);
      outro.style.opacity = outroO.toFixed(3);
      outro.style.pointerEvents = outroO > 0.6 ? "auto" : "none";

      // Campo de estrelas
      const c = ctx2d;
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.clearRect(0, 0, W, H);
      const cx = W / 2 + pointer.sx * -14;
      const cy = H / 2 + pointer.sy * -10;
      const streak = clamp(Math.abs(vel) * 0.0022, 0, 0.045);
      const travel = current * 3.2;
      c.fillStyle = "#ebe8e1";
      c.strokeStyle = "rgba(235,232,225,0.75)";
      for (const sObj of stars) {
        let z = (sObj.z - travel) % 1;
        if (z < 0) z += 1;
        z = z * 0.98 + 0.02;
        const k = 1 / z;
        const x = cx + sObj.x * W * 0.5 * k * 0.35;
        const y = cy + sObj.y * H * 0.5 * k * 0.35;
        if (x < -20 || x > W + 20 || y < -20 || y > H + 20) continue;
        const tw = 0.6 + 0.4 * Math.sin(time * 2 + sObj.t);
        const rad = sObj.r * Math.min(2.4, 0.6 + k * 0.12);
        c.globalAlpha = Math.min(1, (1 - z) * 1.2) * tw;
        if (streak > 0.005) {
          const z2 = z + streak;
          const k2 = 1 / z2;
          const x2 = cx + sObj.x * W * 0.5 * k2 * 0.35;
          const y2 = cy + sObj.y * H * 0.5 * k2 * 0.35;
          c.lineWidth = rad;
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(x2, y2);
          c.stroke();
        } else {
          c.beginPath();
          c.arc(x, y, rad, 0, Math.PI * 2);
          c.fill();
        }
      }
      c.globalAlpha = 1;
    };
    gsap.ticker.add(tick);

    return () => {
      gsap.ticker.remove(tick);
      st.kill();
      io.disconnect();
      ro.disconnect();
      window.removeEventListener("pointermove", onPointer);
    };
  }, []);

  return (
    <section
      id="constelacao"
      ref={rootRef}
      className={s.root}
      aria-labelledby="constelacao-titulo"
      style={{ "--count": plates.length } as React.CSSProperties}
    >
      <div className={s.sticky}>
        <canvas className={s.stars} data-stars aria-hidden="true" />

        <div className={s.intro} data-cons-intro>
          <p className="mono eyebrow">Mapa da coleção</p>
          <h2 id="constelacao-titulo" className={`${s.title} display`}>
            Atravesse a<br />
            <span className={s.titleAzul}>constelação</span>
          </h2>
          <p className={s.lede}>
            As peças, suspensas como um céu.<span className={s.flightOnly}> Continue rolando para chegar mais perto.</span>
          </p>
        </div>

        <div className={s.scene}>
          <div className={s.world} data-world>
            {plates.map((pl) => (
              <Link
                key={`${pl.product.slug}-${pl.index}`}
                href={`/produto/${pl.product.slug}`}
                className={s.plate}
                data-plate
                data-cursor="view"
                aria-label={`${pl.product.name} — ver peça`}
              >
                <span className={s.plateImg}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photoUrl(pl.photo, { w: 640, h: 820 })}
                    alt={pl.photo.alt}
                    loading="lazy"
                    decoding="async"
                    width={640}
                    height={820}
                  />
                </span>
                <span className={`${s.plateMeta} mono`}>
                  <span>{pl.product.code}</span>
                  <span>{pl.product.name}</span>
                  <span>{formatPrice(pl.product.price)}</span>
                </span>
              </Link>
            ))}
          </div>
        </div>

        <div className={`${s.hud} mono`} aria-hidden="true">
          <span>
            Distância <b data-hud-depth>00.00 AL</b>
          </span>
          <span className={s.hudTrack}>
            <span className={s.hudBar} data-hud-bar />
          </span>
          <span data-hud-name>—</span>
        </div>

        <div className={s.outro} data-cons-outro>
          <p className="display">
            {pad2(products.length)} peças.
            <br />
            Um céu.
          </p>
          <Link href="#provador" className="btn btn--light">
            Encontrar meu tamanho
          </Link>
        </div>
      </div>
    </section>
  );
}
