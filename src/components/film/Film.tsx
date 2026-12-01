"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { chapters } from "@/content/film";
import { photos, photoSrcSet, photoUrl } from "@/content/media";
import { brand } from "@/content/brand";
import { getProduct, products } from "@/content/products";
import { clamp, computeView, easeInOutCubic, imageToFrame, lerpCam, smoothstep, type View } from "@/lib/camera";
import { gsap, ScrollTrigger } from "@/lib/gsap";
import { formatPrice, pad2 } from "@/lib/format";
import { isMobileViewport, prefersReducedMotion, scrambleText } from "@/lib/motion";
import { onIntroDone, reportLoadProgress } from "@/lib/intro";
import { getLenis, scrollToTarget } from "@/components/layout/SmoothScroll";
import { QuickAdd } from "@/components/cart/QuickAdd";
import { FilmRenderer, webglAvailable } from "./FilmRenderer";
import s from "./Film.module.css";

const N = chapters.length;
/** A transição para o próximo capítulo ocupa os últimos 24% de cada capítulo. */
const T_START = 0.76;
const FRAME_BONE = "#ebe8e1";
const FRAME_INK = "#0c0c0e";
const FRAME_AZUL = "#2c2cff";

const caption = (i: number) => {
  const c = chapters[i];
  return `${pad2(i + 1)} / ${pad2(N)} — ${c.note} · AR ${c.ra} · DEC ${c.dec}`;
};

export function Film() {
  const sectionRef = useRef<HTMLElement>(null);
  const frameRef = useRef<HTMLDivElement>(null);
  const canvasHostRef = useRef<HTMLDivElement>(null);
  const captionRef = useRef<HTMLParagraphElement>(null);
  const playRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const section = sectionRef.current!;
    const frame = frameRef.current!;
    const canvasHost = canvasHostRef.current!;
    let cancelled = false;
    const captionEl = captionRef.current!;
    const playBtn = playRef.current!;
    const reduced = prefersReducedMotion();
    let mobile = isMobileViewport();

    const words = [...section.querySelectorAll<HTMLElement>("[data-word]")];
    const groups = [...section.querySelectorAll<HTMLElement>("[data-group]")];
    const hotEls = groups.map((g) => [...g.querySelectorAll<HTMLElement>("[data-hot]")]);
    const lines = [...section.querySelectorAll<SVGPolylineElement>("[data-line]")];
    const fills = [...section.querySelectorAll<HTMLElement>("[data-fill]")];
    const segs = [...section.querySelectorAll<HTMLButtonElement>("[data-seg]")];
    const fallbackImgs = [...section.querySelectorAll<HTMLImageElement>("[data-fallback]")];
    const introEls = section.querySelectorAll("[data-intro]");

    // ---------------------------------------------------------------- WebGL
    let renderer: FilmRenderer | null = null;
    // Um canvas novo a cada montagem: o contexto anterior pode ter sido descartado.
    const canvas = document.createElement("canvas");
    canvas.className = s.canvas;
    canvas.setAttribute("aria-hidden", "true");
    if (webglAvailable()) {
      try {
        canvasHost.appendChild(canvas);
        const w = mobile ? 1000 : window.devicePixelRatio > 1.4 ? 2000 : 1600;
        const urls = chapters.map((c) => photoUrl(photos[c.photo], { w, q: 80 }));
        renderer = new FilmRenderer(canvas, urls, { maxDpr: mobile ? 1.5 : 1.75 });
      } catch {
        renderer = null;
        canvas.remove();
      }
    }
    section.dataset.gl = renderer ? "on" : "off";

    let retained = -1;
    if (renderer) {
      let loaded = 0;
      Promise.all(
        [0, 1].map((i) =>
          renderer!.ensure(i).then(() => {
            loaded += 1;
            reportLoadProgress(loaded / 2);
          }),
        ),
      ).then(() => {
        if (!cancelled) section.dataset.ready = "true";
      });
    } else {
      const first = fallbackImgs[0];
      const done = () => reportLoadProgress(1);
      if (first.complete) done();
      else {
        first.addEventListener("load", done, { once: true });
        first.addEventListener("error", done, { once: true });
      }
    }

    // ----------------------------------------------------------------- Medidas
    let fw = 1;
    let fh = 1;
    // Largura de cada rótulo (para trocar de lado quando não couber no quadro).
    const pillWidths = new Map<HTMLElement, number>();
    const resize = () => {
      const r = frame.getBoundingClientRect();
      fw = r.width;
      fh = r.height;
      mobile = isMobileViewport();
      renderer?.setSize(fw, fh);
      pillWidths.clear();
    };
    const ro = new ResizeObserver(resize);
    ro.observe(frame);
    resize();

    // ---------------------------------------------------------------- Rolagem
    let target = 0;
    let current = 0;
    const st = ScrollTrigger.create({
      trigger: section,
      start: "top top",
      end: "bottom bottom",
      onUpdate: (self) => {
        target = self.progress;
      },
    });
    target = current = st.progress;

    let visible = true;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting), { rootMargin: "15% 0px" });
    io.observe(section);

    // Afastamento do quadro quando o filme termina.
    const outro = reduced
      ? null
      : gsap.to(section.querySelector("[data-stage]"), {
          scale: 0.9,
          yPercent: 4,
          ease: "none",
          scrollTrigger: { trigger: section, start: "bottom bottom", end: "bottom top", scrub: true },
        });

    // -------------------------------------------------------------- Lente
    const mouse = { x: -9999, y: -9999 };
    const lens = { v: 0 };
    let lensTarget = 0;
    const setLens = (v: number) => {
      if (v === lensTarget) return;
      lensTarget = v;
      gsap.to(lens, { v, duration: v ? 0.7 : 0.35, ease: v ? "expo.out" : "power2.out", overwrite: true });
    };
    const onMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse" || reduced) return;
      const r = frame.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
      const overUI = !!(e.target as HTMLElement).closest("[data-ui]");
      setLens(overUI ? 0 : 1);
    };
    const onLeave = () => setLens(0);
    frame.addEventListener("pointermove", onMove);
    frame.addEventListener("pointerleave", onLeave);

    // ------------------------------------------------------- Estado da UI
    let ui = -1;
    let hot = -1;
    let accent = false;
    let tone: "light" | "dark" = "light";
    let cancelScramble = () => {};

    const animateWord = (next: number, prev: number) => {
      const inl = words[next].querySelectorAll("[data-l]");
      if (reduced) {
        words.forEach((w, i) => gsap.set(w, { autoAlpha: i === next ? 1 : 0 }));
        return;
      }
      const dir = prev < 0 || next > prev ? 1 : -1;
      // Primeira exibição: esconde qualquer outro título (ex.: VEGA do SSR ao abrir em #capitulo-05).
      if (prev < 0) words.forEach((w, i) => i !== next && gsap.set(w, { autoAlpha: 0 }));
      if (prev >= 0) {
        const out = words[prev].querySelectorAll("[data-l]");
        gsap.to(out, {
          yPercent: -112 * dir,
          duration: 0.5,
          stagger: 0.025,
          ease: "expo.in",
          overwrite: true,
          onComplete: () => {
            if (ui !== prev) gsap.set(words[prev], { autoAlpha: 0 });
          },
        });
      }
      gsap.set(words[next], { autoAlpha: 1 });
      gsap.fromTo(
        inl,
        { yPercent: 112 * dir, "--w": 125 },
        {
          yPercent: 0,
          "--w": 62,
          duration: 1.15,
          stagger: 0.045,
          ease: "expo.out",
          delay: prev >= 0 ? 0.22 : 0,
          overwrite: true,
        },
      );
    };

    const setUI = (next: number) => {
      if (next === ui) return;
      const prev = ui;
      ui = next;
      animateWord(next, prev);
      cancelScramble();
      cancelScramble = scrambleText(captionEl, caption(next), 650);
      segs.forEach((sg, i) => {
        sg.toggleAttribute("data-current", i === next);
        if (i === next) sg.setAttribute("aria-current", "step");
        else sg.removeAttribute("aria-current");
      });
      fallbackImgs.forEach((img, i) => img.toggleAttribute("data-active", i === next));

      const wantAccent = !!chapters[next].accentFrame;
      if (wantAccent !== accent) {
        accent = wantAccent;
        document.documentElement.toggleAttribute("data-accent", accent);
        gsap.to(document.documentElement, {
          "--frame": accent ? FRAME_AZUL : FRAME_BONE,
          "--frame-fg": accent ? FRAME_BONE : FRAME_INK,
          duration: reduced ? 0 : 0.9,
          ease: "power2.out",
        });
      }
      const wantTone = chapters[next].darkImage ? "dark" : "light";
      if (wantTone !== tone) {
        tone = wantTone;
        frame.dataset.tone = tone;
      }
    };

    const setHot = (next: number) => {
      if (next === hot) return;
      hot = next;
      groups.forEach((g, i) => g.toggleAttribute("data-active", i === next));
    };

    const positionGroup = (g: number, view: View) => {
      const hs = chapters[g].hotspots;
      const els = hotEls[g];
      const pts: string[] = [];
      for (let k = 0; k < hs.length; k++) {
        const p = imageToFrame(view, hs[k].x, hs[k].y);
        const x = p.x * fw;
        const y = p.y * fh;
        els[k].style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0)`;
        let w = pillWidths.get(els[k]);
        if (w === undefined) {
          w = (els[k].querySelector<HTMLElement>("[data-ui]")?.offsetWidth ?? 160) + 48;
          pillWidths.set(els[k], w);
        }
        const pref = hs[k].side;
        const side = pref === "left" && x - w < 10 ? "right" : pref === "right" && x + w > fw - 10 ? "left" : pref;
        if (els[k].dataset.side !== side) els[k].dataset.side = side;
        const out = p.x < 0.03 || p.x > 0.97 || p.y < 0.08 || p.y > 0.86;
        els[k].toggleAttribute("data-out", out);
        if (!out) pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
      }
      lines[g]?.setAttribute("points", pts.join(" "));
    };

    // ------------------------------------------------------------- Abertura
    const intro = { v: reduced ? 1 : 0 };
    let introPlayed = false;
    const playIntro = () => {
      if (introPlayed) return;
      introPlayed = true;
      section.dataset.intro = "done";
      if (reduced) {
        gsap.set(introEls, { autoAlpha: 1 });
        return;
      }
      const tl = gsap.timeline();
      tl.fromTo(
        frame,
        { clipPath: "inset(16% 30% 16% 30% round 14px)" },
        { clipPath: "inset(0% 0% 0% 0% round 12px)", duration: 1.6, ease: "expo.inOut", clearProps: "clipPath" },
      )
        .to(intro, { v: 1, duration: 2.6, ease: "expo.out" }, 0.1)
        .fromTo(
          introEls,
          { y: 24, autoAlpha: 0 },
          { y: 0, autoAlpha: 1, duration: 1.1, stagger: 0.08, ease: "expo.out" },
          0.95,
        );

      const m = window.location.hash.match(/^#capitulo-(\d+)/);
      if (m) window.setTimeout(() => goTo(clamp(parseInt(m[1], 10) - 1, 0, N - 1)), 900);
    };
    gsap.set(introEls, { autoAlpha: 0 });
    const offIntro = onIntroDone(playIntro);

    // ------------------------------------------------------------ Navegação
    const goTo = (i: number) => {
      stopPlay();
      const t = i === 0 ? 0.02 : 0.32;
      const y = st.start + ((i + t) / N) * (st.end - st.start);
      scrollToTarget(y, { duration: 1.8, easing: easeInOutCubic });
    };
    const segHandlers = segs.map((sg, i) => {
      const fn = () => goTo(i);
      sg.addEventListener("click", fn);
      return fn;
    });

    let playing = false;
    const setPlaying = (v: boolean) => {
      playing = v;
      section.dataset.playing = String(v);
      playBtn.setAttribute("aria-pressed", String(v));
      playBtn.setAttribute("aria-label", v ? "Pausar o filme" : "Reproduzir o filme");
    };
    function stopPlay() {
      if (!playing) return;
      setPlaying(false);
      const lenis = getLenis();
      if (lenis) lenis.scrollTo(lenis.animatedScroll, { immediate: true, force: true });
    }
    const play = () => {
      const lenis = getLenis();
      if (!lenis) {
        goTo(Math.min(N - 1, ui + 1));
        return;
      }
      const end = st.end - 4;
      const remain = Math.max(0, end - lenis.animatedScroll);
      if (remain < 20) {
        goTo(0);
        return;
      }
      setPlaying(true);
      const duration = (remain / (st.end - st.start)) * N * 5.5;
      lenis.scrollTo(end, {
        duration,
        easing: (t: number) => t,
        force: true,
        onComplete: () => setPlaying(false),
      });
    };
    const onPlay = () => (playing ? stopPlay() : play());
    playBtn.addEventListener("click", onPlay);
    const interrupt = (e: Event) => {
      if (!playing) return;
      if (e.type === "keydown" && !["ArrowDown", "ArrowUp", "PageDown", "PageUp", " ", "Home", "End"].includes((e as KeyboardEvent).key)) return;
      stopPlay();
    };
    window.addEventListener("wheel", interrupt, { passive: true });
    window.addEventListener("touchstart", interrupt, { passive: true });
    window.addEventListener("keydown", interrupt);

    // ---------------------------------------------------------------- Loop
    let last = performance.now();
    let elapsed = 0;
    let vel = 0;
    let frameCount = 0;
    const tick = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      elapsed += dt;
      current += (target - current) * (reduced ? 1 : 1 - Math.pow(0.0006, dt));
      if (!visible) return;

      const lenis = getLenis();
      vel += (clamp((lenis?.velocity ?? 0) / 40, -1, 1) - vel) * 0.1;

      const f = clamp(current * N, 0, N - 1e-4);
      const i = Math.floor(f);
      const t = f - i;
      const isLast = i === N - 1;
      const nb = Math.min(N - 1, i + 1);
      const mix = isLast ? 0 : reduced ? (t > 0.88 ? 1 : 0) : smoothstep(T_START, 1, t);

      const set = mobile ? "mobile" : "desktop";
      const ca = chapters[i].camera[set];
      const camA = reduced ? { ...ca.to } : lerpCam(ca.from, ca.to, easeInOutCubic(t));
      if (i === 0 && !reduced) camA.z *= 1 + (1 - intro.v) * 0.28;
      const fa = fw / fh;
      const viewA = computeView(fa, photos[chapters[i].photo].aspect, camA);
      const cb = chapters[nb].camera[set];
      const viewB = computeView(fa, photos[chapters[nb].photo].aspect, reduced ? cb.to : cb.from);
      const nightA = chapters[i].night ? (reduced ? 1 : smoothstep(0.08, 0.5, t)) : 0;

      // Parado (sem rolagem, lente ou transição): desenha a 30 fps — só o grão e
      // as estrelas mudam — e poupa GPU/bateria.
      frameCount += 1;
      const idle = Math.abs(target - current) < 1e-4 && Math.abs(vel) < 0.01 && lens.v < 0.01 && mix === 0;
      const skip = idle && !reduced && (frameCount & 1) === 1;

      if (renderer && !skip) {
        if (i !== retained) {
          retained = i;
          renderer.retain(i);
        }
        renderer.render({
          a: i,
          b: nb,
          viewA,
          viewB,
          mix,
          nightA,
          nightB: 0,
          vel: reduced ? 0 : vel,
          mouse,
          lens: lens.v,
          time: reduced ? 0 : elapsed,
        });
      } else if (!renderer) {
        const img = fallbackImgs[i];
        img.style.objectPosition = `${(camA.x * 100).toFixed(1)}% ${(camA.y * 100).toFixed(1)}%`;
        img.style.transform = `scale(${Math.max(1, camA.z).toFixed(3)})`;
      }

      if (introPlayed) {
        setUI(mix > 0.5 ? nb : i);
        const showHot = isLast ? t > 0.04 : t > 0.04 && t < T_START - 0.03;
        setHot(showHot ? i : -1);
      }
      if (hot >= 0) positionGroup(hot, viewA);
      for (let k = 0; k < N; k++) fills[k].style.transform = `scaleX(${clamp(f - k, 0, 1).toFixed(4)})`;
    };
    gsap.ticker.add(tick);

    document.fonts?.ready.then(() => ScrollTrigger.refresh());

    return () => {
      cancelled = true;
      gsap.ticker.remove(tick);
      offIntro();
      cancelScramble();
      st.kill();
      outro?.scrollTrigger?.kill();
      outro?.kill();
      io.disconnect();
      ro.disconnect();
      frame.removeEventListener("pointermove", onMove);
      frame.removeEventListener("pointerleave", onLeave);
      segs.forEach((sg, i) => sg.removeEventListener("click", segHandlers[i]));
      playBtn.removeEventListener("click", onPlay);
      window.removeEventListener("wheel", interrupt);
      window.removeEventListener("touchstart", interrupt);
      window.removeEventListener("keydown", interrupt);
      gsap.killTweensOf(lens);
      gsap.set(document.documentElement, { "--frame": FRAME_BONE, "--frame-fg": FRAME_INK });
      document.documentElement.removeAttribute("data-accent");
      renderer?.dispose();
      canvas.remove();
      delete section.dataset.ready;
    };
  }, []);

  const firstPhoto = photos[chapters[0].photo];

  return (
    <section
      id="filme"
      ref={sectionRef}
      className={s.film}
      style={{ "--n": N } as React.CSSProperties}
      aria-labelledby="filme-titulo"
      data-intro="pending"
    >
      {/* Âncoras reais por capítulo: /#capitulo-04 rola direto para a cena. */}
      {chapters.map((c, i) => (
        <span
          key={c.id}
          id={`capitulo-${pad2(i + 1)}`}
          className={s.anchor}
          style={{ top: `calc(${((i + (i === 0 ? 0 : 0.32)) / N).toFixed(4)} * (100% - 100svh))` }}
          aria-hidden="true"
        />
      ))}
      <h1 id="filme-titulo" className="sr-only">
        {brand.name} — {brand.tagline.join(" ")} Coleção {brand.collection.code}: {brand.collection.name}.
      </h1>

      <div className={s.stage} data-stage>
        <div className={s.frame} ref={frameRef} data-cursor="lens" data-tone="light">
          <div className={s.fallback} aria-hidden="true">
            {chapters.map((c, i) => {
              const p = photos[c.photo];
              return (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={c.id}
                  data-fallback
                  data-active={i === 0 || undefined}
                  src={photoUrl(p, { w: 1440 })}
                  srcSet={photoSrcSet(p, [640, 960, 1440, 1920])}
                  sizes="100vw"
                  alt=""
                  loading={i === 0 ? "eager" : "lazy"}
                  fetchPriority={i === 0 ? "high" : "low"}
                  decoding="async"
                  style={{ objectPosition: `${(p.focus?.x ?? 0.5) * 100}% ${(p.focus?.y ?? 0.5) * 100}%` }}
                />
              );
            })}
          </div>
          <div ref={canvasHostRef} className={s.canvasHost} aria-hidden="true" />

          <svg className={s.lines} aria-hidden="true">
            {chapters.map((c, i) => (
              <polyline key={c.id} data-line data-group-line={i} pathLength={1} />
            ))}
          </svg>

          <div className={s.hotspots}>
            {chapters.map((c, ci) => (
              <div key={c.id} className={s.group} data-group={ci}>
                {c.hotspots.map((h, k) => {
                  const product = getProduct(h.product);
                  if (!product) return null;
                  return (
                    <div
                      key={`${h.product}-${k}`}
                      className={s.hot}
                      data-hot
                      data-side={h.side}
                      style={{ "--i": k } as React.CSSProperties}
                    >
                      <span className={s.ring} />
                      <span className={s.leader} />
                      <div className={s.pill} data-ui>
                        <Link
                          href={`/produto/${product.slug}`}
                          className={s.pillLink}
                          data-cursor="view"
                          aria-label={`${product.name}, ${formatPrice(product.price)} — ver peça`}
                        >
                          <span className={s.pillName}>{product.name}</span>
                          <span className={s.pillPrice}>{formatPrice(product.price)}</span>
                        </Link>
                        <span className={s.pillAdd}>
                          <QuickAdd
                            product={product}
                            tone={c.darkImage ? "dark" : "light"}
                            align={h.side === "left" ? "right" : "left"}
                            size="sm"
                          />
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            ))}
          </div>

          <aside className={s.card} data-ui data-intro aria-label={`Coleção ${brand.collection.code}`}>
            <p className={`${s.cardKicker} mono`}>
              <span className={s.live} aria-hidden="true" />
              Coleção {brand.collection.code} · {brand.collection.statusLabel}
            </p>
            <h2 className={s.cardTitle}>{brand.collection.name}</h2>
            <p className={s.cardText}>{brand.collection.blurb}</p>
            <div className={s.cardFoot}>
              <span className="mono">{pad2(products.length)} peças</span>
              <Link href="#pecas" className="btn">
                Ver as peças
              </Link>
            </div>
          </aside>

          <div className={s.title} aria-hidden="true">
            {chapters.map((c, i) => (
              <span key={c.id} className={s.word} data-word={i} data-first={i === 0 || undefined}>
                {[...c.star.toUpperCase()].map((ch, k) => (
                  <span key={k} data-l className={s.letter}>
                    {ch}
                  </span>
                ))}
              </span>
            ))}
          </div>

          <div className={s.meta} data-intro>
            <p className={s.tagline}>{brand.tagline.join(" ")}</p>
            <p ref={captionRef} className={`${s.caption} mono`} aria-live="off">
              {caption(0)}
            </p>
          </div>

          <div className={s.timeline} data-ui data-intro>
            <ol className={s.segs} aria-label="Capítulos do filme">
              {chapters.map((c, i) => (
                <li key={c.id}>
                  <button
                    type="button"
                    className={s.seg}
                    data-seg={i}
                    data-current={i === 0 || undefined}
                    aria-label={`Capítulo ${i + 1}: ${c.star}`}
                  >
                    <span className={s.bar}>
                      <span className={s.fill} data-fill />
                    </span>
                    <span className={`${s.segLabel} mono`}>
                      <span>{pad2(i + 1)}</span> <span className={s.segStar}>{c.star}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ol>
            <button ref={playRef} type="button" className={s.play} aria-pressed="false" aria-label="Reproduzir o filme">
              <svg viewBox="0 0 12 12" aria-hidden="true" className={s.iconPlay}>
                <path d="M3 1.8v8.4L10.2 6z" fill="currentColor" />
              </svg>
              <svg viewBox="0 0 12 12" aria-hidden="true" className={s.iconPause}>
                <path d="M3 2h2v8H3zM7 2h2v8H7z" fill="currentColor" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      <noscript>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={photoUrl(firstPhoto, { w: 1440 })} alt={firstPhoto.alt} className={s.noscript} />
      </noscript>
    </section>
  );
}
