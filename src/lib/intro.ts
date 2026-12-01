"use client";

/**
 * Coordenação entre o preloader e o filme: o filme informa o progresso de
 * carregamento das primeiras imagens; o preloader avisa quando a abertura terminou.
 */

type Fn = () => void;

let done = false;
let progress = 0;
const doneListeners = new Set<Fn>();
const progressListeners = new Set<(p: number) => void>();

export function isIntroDone() {
  return done;
}

export function markIntroDone() {
  if (done) return;
  done = true;
  for (const fn of doneListeners) fn();
  doneListeners.clear();
}

export function onIntroDone(fn: Fn): Fn {
  if (done) {
    fn();
    return () => {};
  }
  doneListeners.add(fn);
  return () => doneListeners.delete(fn);
}

export function reportLoadProgress(p: number) {
  progress = Math.max(progress, Math.min(1, p));
  for (const fn of progressListeners) fn(progress);
}

export function onLoadProgress(fn: (p: number) => void): Fn {
  fn(progress);
  progressListeners.add(fn);
  return () => progressListeners.delete(fn);
}
