"use client";

import { useState } from "react";
import type { Product } from "@/content/products";
import { cart } from "@/commerce/cart-store";
import s from "./ProductBuy.module.css";

const status = { available: "Disponível", "sold-out": "Esgotado", "coming-soon": "Em breve" } as const;

/** Seleção de tamanho + adicionar à sacola (PDP). */
export function ProductBuy({ product }: { product: Product }) {
  const firstAvailable = product.sizes.find((x) => x.availability === "available")?.label ?? null;
  const [size, setSize] = useState<string | null>(firstAvailable);
  const [added, setAdded] = useState(false);
  const selected = product.sizes.find((x) => x.label === size);

  return (
    <div className={s.root}>
      <fieldset className={s.sizes}>
        <legend className="mono">Tamanho</legend>
        <div className={s.grid} role="radiogroup" aria-label="Tamanho">
          {product.sizes.map((sz) => {
            const disabled = sz.availability !== "available";
            return (
              <button
                key={sz.label}
                type="button"
                role="radio"
                aria-checked={size === sz.label}
                aria-disabled={disabled || undefined}
                disabled={disabled}
                className={s.size}
                onClick={() => setSize(sz.label)}
                title={status[sz.availability]}
              >
                {sz.label}
              </button>
            );
          })}
        </div>
        <p className={`${s.avail} mono`} aria-live="polite">
          {selected ? `${selected.label} · ${status[selected.availability]}` : "Nenhum tamanho disponível"}
        </p>
      </fieldset>
      <button
        type="button"
        className={`btn ${s.add}`}
        disabled={!size}
        onClick={() => {
          if (!size) return;
          cart.add(product.slug, size);
          setAdded(true);
          window.setTimeout(() => setAdded(false), 1800);
          cart.open();
        }}
      >
        {added ? "Adicionado ✓" : "Adicionar à sacola"}
      </button>
    </div>
  );
}
