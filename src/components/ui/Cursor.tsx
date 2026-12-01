"use client";

import { useEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import { isCoarsePointer, prefersReducedMotion } from "@/lib/motion";
import s from "./Cursor.module.css";

/**
 * Cursor da marca: ponto + rótulo contextual.
 *  data-cursor="view"  → "Ver"
 *  data-cursor="add"   → "Adicionar"
 *  data-cursor="lens"  → modo luneta (o filme desenha a lente; aqui só a leitura AR/DEC)
 *  data-cursor="hide"  → oculta
 *  data-cursor-label="…" sobrescreve o texto.
 */
export function Cursor() {
  const rootRef = useRef<HTMLDivElement>(null);
  const labelRef = useRef<HTMLSpanElement>(null);
  const readRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (isCoarsePointer()) return;
    const root = rootRef.current!;
    const label = labelRef.current!;
    const read = readRef.current!;
    document.documentElement.classList.add("has-cursor");

    const dur = prefersReducedMotion() ? 0 : 0.35;
    const xTo = gsap.quickTo(root, "x", { duration: dur, ease: "power3.out" });
    const yTo = gsap.quickTo(root, "y", { duration: dur, ease: "power3.out" });
    let mode = "";
    let visible = false;

    const setMode = (next: string, text: string) => {
      if (next === mode && label.textContent === text) return;
      mode = next;
      root.dataset.mode = next;
      label.textContent = text;
    };

    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      if (!visible) {
        visible = true;
        root.dataset.visible = "true";
        gsap.set(root, { x: e.clientX, y: e.clientY });
      }
      xTo(e.clientX);
      yTo(e.clientY);

      const target = (e.target as HTMLElement | null)?.closest<HTMLElement>("[data-cursor]");
      const kind = target?.dataset.cursor ?? "";
      const custom = target?.dataset.cursorLabel;
      if (kind === "lens" && target) {
        const r = target.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width;
        const ny = (e.clientY - r.top) / r.height;
        const ra = nx * 24;
        const h = Math.floor(ra);
        const m = Math.floor((ra - h) * 60);
        const dec = 90 - ny * 180;
        const sign = dec >= 0 ? "+" : "−";
        const d = Math.floor(Math.abs(dec));
        const dm = Math.floor((Math.abs(dec) - d) * 60);
        read.textContent = `AR ${String(h).padStart(2, "0")}h ${String(m).padStart(2, "0")}m · DEC ${sign}${String(d).padStart(2, "0")}° ${String(dm).padStart(2, "0")}′`;
        setMode("lens", custom ?? "");
      } else if (kind === "view") setMode("view", custom ?? "Ver");
      else if (kind === "add") setMode("add", custom ?? "Adicionar");
      else if (kind === "hide") setMode("hide", "");
      else {
        const interactive = (e.target as HTMLElement | null)?.closest("a, button, input, label, [role='button']");
        setMode(interactive ? "link" : "", "");
      }
    };

    const onLeave = () => {
      visible = false;
      root.dataset.visible = "false";
    };
    const onDown = () => root.classList.add(s.down);
    const onUp = () => root.classList.remove(s.down);

    window.addEventListener("pointermove", onMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    return () => {
      document.documentElement.classList.remove("has-cursor");
      window.removeEventListener("pointermove", onMove);
      document.documentElement.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
    };
  }, []);

  return (
    <div ref={rootRef} className={s.cursor} data-visible="false" aria-hidden="true">
      <span className={s.dot} />
      <span ref={labelRef} className={`${s.label} mono`} />
      <span ref={readRef} className={`${s.read} mono`} />
    </div>
  );
}
