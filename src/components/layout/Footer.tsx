"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { brand } from "@/content/brand";
import { photos, photoUrl } from "@/content/media";
import { gsap } from "@/lib/gsap";
import { prefersReducedMotion } from "@/lib/motion";
import { scrollToTarget } from "./SmoothScroll";
import s from "./Footer.module.css";

/** Rodapé: o nome da marca gigante, recortado sobre a fotografia. */
export function Footer() {
  const wordRef = useRef<HTMLDivElement>(null);
  const pathname = usePathname();
  const router = useRouter();
  const fill = photoUrl(photos.coatBack, { w: 1800, q: 70 });

  useEffect(() => {
    const el = wordRef.current;
    if (!el || prefersReducedMotion()) return;
    const ctx = gsap.context(() => {
      gsap.fromTo(
        el,
        { "--py": "0%" },
        {
          "--py": "100%",
          ease: "none",
          scrollTrigger: { trigger: el, start: "top bottom", end: "bottom top", scrub: true },
        },
      );
      gsap.from(el.querySelectorAll("[data-letter]"), {
        yPercent: 100,
        duration: 1.4,
        stagger: 0.07,
        ease: "expo.out",
        scrollTrigger: { trigger: el, start: "top 92%", once: true },
      });
    });
    return () => ctx.revert();
  }, [pathname]);

  const backToFilm = () => {
    if (pathname === "/") scrollToTarget(0, { duration: 2.2 });
    else router.push("/#filme");
  };

  return (
    <footer className={s.footer}>
      <div className={s.panel}>
        <div className={s.top}>
          <p className={`${s.claim} mono`}>
            {brand.name} — {brand.meaning}. {brand.tagline.join(" ")}
          </p>
          <nav aria-label="Rodapé">
            <ul className={s.links}>
              {brand.nav.map((n) => (
                <li key={n.href}>
                  <Link href={n.href} className="mono">
                    {n.label}
                  </Link>
                </li>
              ))}
              {brand.social.map((n) => (
                <li key={n.href}>
                  <a href={n.href} className="mono" target="_blank" rel="noreferrer">
                    {n.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div
          ref={wordRef}
          className={s.word}
          aria-hidden="true"
          style={{ "--fill": `url("${fill}")` } as React.CSSProperties}
        >
          {"SIDUS".split("").map((l, i) => (
            <span key={i} className={s.letterMask}>
              <span data-letter className={s.letter}>
                {l}
              </span>
            </span>
          ))}
        </div>
      </div>
      <div className={`${s.bottom} mono`}>
        <span>
          © {brand.copyrightYear} {brand.name} — Coleção {brand.collection.code}, {brand.collection.name}
        </span>
        <button type="button" className={s.back} onClick={backToFilm}>
          Voltar ao filme ↑
        </button>
      </div>
    </footer>
  );
}
