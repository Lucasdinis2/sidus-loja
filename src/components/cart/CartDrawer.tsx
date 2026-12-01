"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { cart, cartCount, cartSubtotal, useCart } from "@/commerce/cart-store";
import { startCheckout } from "@/commerce/client";
import { getProduct } from "@/content/products";
import { photos, photoUrl } from "@/content/media";
import { formatPrice } from "@/lib/format";
import { getLenis } from "@/components/layout/SmoothScroll";
import s from "./CartDrawer.module.css";

export function CartDrawer() {
  const { lines, open } = useCart();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const lastFocus = useRef<HTMLElement | null>(null);
  const [status, setStatus] = useState<{ busy: boolean; message: string | null }>({ busy: false, message: null });
  const count = cartCount(lines);
  const subtotal = cartSubtotal(lines);

  useEffect(() => {
    if (!open) return;
    lastFocus.current = document.activeElement as HTMLElement | null;
    const lenis = getLenis();
    lenis?.stop();
    document.documentElement.style.overflow = "hidden";
    const t = window.setTimeout(() => closeRef.current?.focus(), 30);

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") cart.close();
      if (e.key !== "Tab" || !panelRef.current) return;
      const focusables = panelRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])',
      );
      if (!focusables.length) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("keydown", onKey);
      lenis?.start();
      document.documentElement.style.overflow = "";
      lastFocus.current?.focus?.();
      setStatus({ busy: false, message: null });
    };
  }, [open]);

  async function onCheckout() {
    setStatus({ busy: true, message: null });
    const result = await startCheckout(lines);
    if (result.ok) {
      window.location.assign(result.url);
      return;
    }
    setStatus({ busy: false, message: result.message });
  }

  return (
    <div className={s.root} data-open={open || undefined} inert={!open}>
      <div className={s.overlay} onClick={() => cart.close()} aria-hidden="true" />
      <div
        ref={panelRef}
        className={s.panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby="sacola-titulo"
        data-lenis-prevent
      >
        <div className={s.head}>
          <h2 id="sacola-titulo" className="display">
            Sacola <span className={s.headCount}>({count})</span>
          </h2>
          <button ref={closeRef} type="button" className={`${s.close} mono`} onClick={() => cart.close()}>
            Fechar
          </button>
        </div>

        {lines.length === 0 ? (
          <div className={s.empty}>
            <p className={s.emptyTitle}>Sua sacola está vazia.</p>
            <p className={s.emptyText}>Cada estrela do filme é uma peça. Comece por elas.</p>
            <Link href="/#pecas" className="btn" onClick={() => cart.close()}>
              Ver as peças
            </Link>
          </div>
        ) : (
          <>
            <ul className={s.lines}>
              {lines.map((line, i) => {
                const product = getProduct(line.slug);
                if (!product) return null;
                const photo = photos[product.images[0]];
                return (
                  <li key={`${line.slug}-${line.size}`} className={s.line} style={{ "--i": i } as React.CSSProperties}>
                    <Link href={`/produto/${product.slug}`} className={s.thumb} onClick={() => cart.close()}>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={photoUrl(photo, { w: 200, h: 260 })}
                        alt=""
                        width={100}
                        height={130}
                        loading="eager"
                        decoding="async"
                      />
                    </Link>
                    <div className={s.info}>
                      <p className="mono">{product.code}</p>
                      <Link href={`/produto/${product.slug}`} className={s.name} onClick={() => cart.close()}>
                        {product.name}
                      </Link>
                      <p className="mono">Tamanho {line.size}</p>
                      <div className={s.row}>
                        <div className={s.qty} role="group" aria-label={`Quantidade de ${product.name}`}>
                          <button
                            type="button"
                            aria-label="Diminuir quantidade"
                            onClick={() => cart.setQty(line.slug, line.size, line.qty - 1)}
                          >
                            −
                          </button>
                          <span aria-live="polite">{line.qty}</span>
                          <button
                            type="button"
                            aria-label="Aumentar quantidade"
                            onClick={() => cart.setQty(line.slug, line.size, line.qty + 1)}
                            disabled={line.qty >= 9}
                          >
                            +
                          </button>
                        </div>
                        <p className={`${s.price} mono`}>
                          {formatPrice(product.price == null ? null : product.price * line.qty)}
                        </p>
                      </div>
                      <button
                        type="button"
                        className={`${s.remove} mono`}
                        onClick={() => cart.remove(line.slug, line.size)}
                      >
                        Remover
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>

            <div className={s.foot}>
              <div className={s.total}>
                <span className="mono">Subtotal</span>
                <span className={s.totalValue}>{subtotal == null ? "A definir" : formatPrice(subtotal)}</span>
              </div>
              <button type="button" className={`btn ${s.checkout}`} onClick={onCheckout} disabled={status.busy}>
                {status.busy ? "Conectando…" : "Finalizar compra"}
              </button>
              <p className={s.status} role="status" aria-live="polite">
                {status.message}
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
