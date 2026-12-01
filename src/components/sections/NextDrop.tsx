"use client";

import { useEffect, useRef, useState } from "react";
import { nextDrop } from "@/content/drop";
import { joinWaitlist } from "@/commerce/client";
import { pad2 } from "@/lib/format";
import { prefersReducedMotion } from "@/lib/motion";
import s from "./NextDrop.module.css";

const UNITS = ["Dias", "Horas", "Minutos", "Segundos"] as const;

function remaining(target: number) {
  const diff = Math.max(0, target - Date.now());
  const sec = Math.floor(diff / 1000);
  return [Math.floor(sec / 86400), Math.floor((sec % 86400) / 3600), Math.floor((sec % 3600) / 60), sec % 60];
}

/**
 * Próxima luz: contagem regressiva para a Coleção 02 + lista de espera.
 * Sem data definida, os dígitos ficam "procurando sinal" (sem números inventados).
 */
export function NextDrop() {
  const target = nextDrop.opensAt ? new Date(nextDrop.opensAt).getTime() : null;
  const [values, setValues] = useState<number[] | null>(null);
  const digitsRef = useRef<HTMLDivElement>(null);
  const [email, setEmail] = useState("");
  const [state, setState] = useState<{ busy: boolean; ok: boolean | null; message: string }>({
    busy: false,
    ok: null,
    message: "",
  });

  // Contagem real quando há data.
  useEffect(() => {
    if (!target) return;
    const update = () => setValues(remaining(target));
    update();
    const id = window.setInterval(update, 1000);
    return () => window.clearInterval(id);
  }, [target]);

  // Sem data: varredura de "sinal" nos dígitos.
  useEffect(() => {
    if (target || prefersReducedMotion()) return;
    const root = digitsRef.current;
    if (!root) return;
    const cells = [...root.querySelectorAll<HTMLElement>("[data-digit]")];
    let raf = 0;
    let visible = false;
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(root);
    let last = 0;
    const loop = (now: number) => {
      raf = requestAnimationFrame(loop);
      if (!visible || now - last < 70) return;
      last = now;
      const phase = (now / 2600) % 1; // a cada 2,6 s uma varredura
      cells.forEach((el, i) => {
        const start = i * 0.08;
        const scanning = phase > start && phase < start + 0.22;
        el.textContent = scanning ? pad2(Math.floor(Math.random() * 100)) : "––";
        el.toggleAttribute("data-scan", scanning);
      });
    };
    raf = requestAnimationFrame(loop);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [target]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      setState({ busy: false, ok: false, message: "Confira o e-mail digitado." });
      return;
    }
    setState({ busy: true, ok: null, message: "" });
    const res = await joinWaitlist(email.trim());
    setState({ busy: false, ok: res.ok, message: res.message });
    if (res.ok) setEmail("");
  }

  return (
    <section id="proxima-luz" className={s.root} aria-labelledby="proxima-titulo">
      <div className={s.left}>
        <p className="mono eyebrow" data-reveal>
          Coleção {nextDrop.code} · {target ? new Date(target).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" }) : nextDrop.pendingLabel}
        </p>
        <h2 id="proxima-titulo" className={`${s.title} display`} data-split>
          A próxima luz <span className="azul">chega em</span>
        </h2>
        <div ref={digitsRef} className={s.digits} role="timer" aria-label={target ? "Contagem regressiva para a próxima coleção" : "Data da próxima coleção a anunciar"}>
          {UNITS.map((u, i) => (
            <div key={u} className={s.cell} data-reveal={(0.1 + i * 0.06).toFixed(2)}>
              <span className={s.num} data-digit>
                {values ? pad2(values[i]) : "––"}
              </span>
              <span className="mono">{u}</span>
            </div>
          ))}
        </div>
      </div>

      <div className={s.right} data-reveal="0.15">
        <div className={s.status}>
          <span className="mono">Lista de espera</span>
          <span className="mono">Coleção {nextDrop.code}</span>
        </div>
        <span className={s.statusBar} aria-hidden="true" />
        <p className={s.text}>Deixe seu e-mail para ser avisado(a) quando a próxima coleção abrir.</p>
        <form className={s.form} onSubmit={onSubmit} noValidate>
          <label htmlFor="waitlist-email" className="sr-only">
            Seu e-mail
          </label>
          <input
            id="waitlist-email"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="seu@email.com"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className={s.input}
            aria-invalid={state.ok === false || undefined}
            aria-describedby="waitlist-status"
          />
          <button type="submit" className="btn" disabled={state.busy || !email}>
            {state.busy ? "Enviando…" : "Entrar na lista"}
          </button>
        </form>
        <p id="waitlist-status" className={s.message} role="status" aria-live="polite" data-ok={state.ok ?? undefined}>
          {state.message}
        </p>
      </div>
    </section>
  );
}
