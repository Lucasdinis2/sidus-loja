"use client";

import { useEffect, useId, useRef, useState } from "react";
import type { Product } from "@/content/products";
import { cart } from "@/commerce/cart-store";
import s from "./QuickAdd.module.css";

const availabilityLabel = {
  available: "",
  "sold-out": "esgotado",
  "coming-soon": "em breve",
} as const;

/**
 * "+" que abre os tamanhos em linha. Escolher um tamanho adiciona à sacola.
 * Usado nos hotspots do filme e na lista de peças.
 */
export function QuickAdd({
  product,
  tone = "dark",
  align = "right",
  size = "md",
}: {
  product: Product;
  tone?: "dark" | "light";
  align?: "left" | "right";
  size?: "sm" | "md";
}) {
  const [open, setOpen] = useState(false);
  const [added, setAdded] = useState<string | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    if (!added) return;
    const t = window.setTimeout(() => setAdded(null), 1800);
    return () => window.clearTimeout(t);
  }, [added]);

  // Fecha ao ocultar a rota (Activity) — estado transitório.
  useEffect(() => () => setOpen(false), []);

  return (
    <div
      ref={rootRef}
      className={s.root}
      data-open={open || undefined}
      data-tone={tone}
      data-align={align}
      data-size={size}
      data-added={added ? true : undefined}
    >
      <div className={s.sizes} id={id} role="group" aria-label={`Tamanhos de ${product.name}`}>
        {product.sizes.map((sz, i) => {
          const disabled = sz.availability !== "available";
          return (
            <button
              key={sz.label}
              type="button"
              className={`${s.size} mono`}
              style={{ "--i": i } as React.CSSProperties}
              disabled={disabled}
              tabIndex={open ? 0 : -1}
              aria-label={`Tamanho ${sz.label}${disabled ? `, ${availabilityLabel[sz.availability]}` : ""}`}
              onClick={() => {
                cart.add(product.slug, sz.label);
                setAdded(sz.label);
                setOpen(false);
              }}
            >
              {sz.label}
            </button>
          );
        })}
      </div>
      <button
        type="button"
        className={`plus ${s.toggle}`}
        aria-expanded={open}
        aria-controls={id}
        aria-label={open ? "Fechar tamanhos" : `Adicionar ${product.name} à sacola`}
        onClick={() => setOpen((v) => !v)}
        data-cursor="hide"
      />
      <span className="sr-only" role="status" aria-live="polite">
        {added ? `${product.name}, tamanho ${added}, adicionado à sacola.` : ""}
      </span>
    </div>
  );
}
