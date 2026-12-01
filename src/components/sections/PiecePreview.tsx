"use client";

import { useEffect, useRef } from "react";
import { products } from "@/content/products";
import { chapters } from "@/content/film";
import { photos, photoUrl } from "@/content/media";
import { gsap } from "@/lib/gsap";
import { isCoarsePointer, prefersReducedMotion } from "@/lib/motion";
import { pad2 } from "@/lib/format";
import s from "./Pieces.module.css";

/**
 * Prévia flutuante: ao passar pela lista, a cena do filme em que a peça
 * aparece segue o cursor, inclinando conforme a velocidade do movimento.
 */
export function PiecePreview() {
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = rootRef.current!;
    const list = root.parentElement?.querySelector<HTMLElement>("[data-preview-list]");
    if (!list || isCoarsePointer()) return;
    const reduced = prefersReducedMotion();
    const imgs = [...root.querySelectorAll<HTMLElement>("[data-preview-img]")];
    const label = root.querySelector<HTMLElement>("[data-preview-label]")!;
    const xTo = gsap.quickTo(root, "x", { duration: reduced ? 0 : 0.7, ease: "power3.out" });
    const yTo = gsap.quickTo(root, "y", { duration: reduced ? 0 : 0.7, ease: "power3.out" });
    const rTo = gsap.quickTo(root, "rotation", { duration: 0.9, ease: "power3.out" });
    let lastX = 0;
    let active = -1;
    let shown = false;

    const show = (i: number) => {
      if (i === active) return;
      const prev = active;
      active = i;
      const p = products[i];
      label.textContent = `${p.code} — Visto em ${pad2(p.chapter + 1)} · ${chapters[p.chapter]?.star ?? ""}`;
      imgs.forEach((el, k) => {
        if (k === i) {
          gsap.fromTo(
            el,
            { clipPath: prev < i ? "inset(100% 0% 0% 0%)" : "inset(0% 0% 100% 0%)", scale: 1.25 },
            { clipPath: "inset(0% 0% 0% 0%)", scale: 1, duration: reduced ? 0 : 0.8, ease: "expo.out", overwrite: true },
          );
          el.style.zIndex = "2";
        } else el.style.zIndex = "1";
      });
      if (!shown) {
        shown = true;
        gsap.to(root, { autoAlpha: 1, scale: 1, duration: 0.5, ease: "expo.out", overwrite: "auto" });
      }
    };

    const hide = () => {
      shown = false;
      active = -1;
      gsap.to(root, { autoAlpha: 0, scale: 0.86, duration: 0.4, ease: "power2.out", overwrite: "auto" });
    };

    const onMove = (e: PointerEvent) => {
      const row = (e.target as HTMLElement).closest<HTMLElement>("[data-preview-index]");
      if (!row) return;
      const dx = e.clientX - lastX;
      lastX = e.clientX;
      xTo(e.clientX);
      yTo(e.clientY);
      if (!reduced) rTo(gsap.utils.clamp(-12, 12, dx * 0.6));
      show(Number(row.dataset.previewIndex));
    };

    gsap.set(root, { autoAlpha: 0, scale: 0.86, xPercent: -50, yPercent: -55 });
    list.addEventListener("pointermove", onMove);
    list.addEventListener("pointerleave", hide);
    return () => {
      list.removeEventListener("pointermove", onMove);
      list.removeEventListener("pointerleave", hide);
    };
  }, []);

  return (
    <div ref={rootRef} className={s.preview} aria-hidden="true">
      {products.map((p) => {
        const ch = chapters[p.chapter];
        const photo = photos[ch?.photo ?? p.images[0]];
        return (
          <div key={p.slug} className={s.previewImg} data-preview-img>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={photoUrl(photo, { w: 520, h: 680 })} alt="" loading="lazy" decoding="async" />
          </div>
        );
      })}
      <span className={`${s.previewLabel} mono`} data-preview-label />
    </div>
  );
}
