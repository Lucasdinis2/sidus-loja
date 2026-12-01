"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { brand } from "@/content/brand";
import { cart, cartCount, useCart } from "@/commerce/cart-store";
import { Logo } from "@/components/ui/Logo";
import { gsap } from "@/lib/gsap";
import { prefersReducedMotion } from "@/lib/motion";
import s from "./Header.module.css";

function Roll({ children }: { children: string }) {
  return (
    <span className="roll">
      <span>{children}</span>
      <span aria-hidden="true">{children}</span>
    </span>
  );
}

export function Header() {
  const { lines } = useCart();
  const count = cartCount(lines);
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const countRef = useRef<HTMLSpanElement>(null);
  const prevCount = useRef(count);
  const pathname = usePathname();

  // Pulso no contador da sacola quando um item entra.
  useEffect(() => {
    if (count > prevCount.current && countRef.current && !prefersReducedMotion()) {
      gsap.fromTo(
        countRef.current,
        { scale: 1.8, backgroundColor: "#ebe8e1", color: "#2c2cff" },
        { scale: 1, backgroundColor: "#2c2cff", color: "#ebe8e1", duration: 0.7, ease: "expo.out", clearProps: "backgroundColor,color" },
      );
    }
    prevCount.current = count;
  }, [count]);

  // Menu mobile: entrada em cascata + bloqueio de rolagem + ESC.
  useEffect(() => {
    if (!menuOpen) return;
    const el = menuRef.current;
    if (el && !prefersReducedMotion()) {
      gsap.fromTo(
        el.querySelectorAll("[data-menu-item]"),
        { yPercent: 110 },
        { yPercent: 0, duration: 0.9, stagger: 0.06, ease: "expo.out" },
      );
    }
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    document.documentElement.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKey);
      document.documentElement.style.overflow = "";
    };
  }, [menuOpen]);

  // Fecha o menu quando a rota muda (padrão recomendado: reset no cleanup do efeito).
  useEffect(() => () => setMenuOpen(false), [pathname]);

  return (
    <header className={s.header}>
      <a className="skip-link" href="#conteudo">
        Pular para o conteúdo
      </a>
      <Link href="/" className={s.logo} aria-label={`${brand.name} — início`}>
        <Logo />
      </Link>

      <nav className={s.nav} aria-label="Principal">
        <ul>
          {brand.nav.map((item) => (
            <li key={item.href}>
              <Link href={item.href} className="mono">
                <Roll>{item.label}</Roll>
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      <div className={s.actions}>
        <button
          type="button"
          className={`${s.menuBtn} mono`}
          aria-expanded={menuOpen}
          aria-controls="menu-mobile"
          onClick={() => setMenuOpen((v) => !v)}
        >
          {menuOpen ? "Fechar" : "Menu"}
        </button>
        <button
          type="button"
          className={`${s.bag} mono`}
          onClick={() => cart.open()}
          aria-label={`Abrir sacola, ${count} ${count === 1 ? "item" : "itens"}`}
          data-cursor="hide"
        >
          <span className="roll">
            <span>Sacola</span>
            <span aria-hidden="true">Sacola</span>
          </span>
          <span ref={countRef} className={s.count} aria-hidden="true">
            {count}
          </span>
        </button>
      </div>

      {menuOpen && (
        <div id="menu-mobile" ref={menuRef} className={s.menu} role="dialog" aria-modal="true" aria-label="Menu">
          <ul>
            {brand.nav.map((item, i) => (
              <li key={item.href} className={s.menuLine}>
                <Link href={item.href} data-menu-item onClick={() => setMenuOpen(false)}>
                  <span className="mono">{String(i + 1).padStart(2, "0")}</span>
                  <span className="display">{item.label}</span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mono">
            {brand.name} — {brand.tagline.join(" ")}
          </p>
        </div>
      )}
    </header>
  );
}
