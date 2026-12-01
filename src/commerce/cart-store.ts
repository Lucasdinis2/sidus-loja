"use client";

import { useSyncExternalStore } from "react";
import { getProduct } from "@/content/products";

/**
 * Sacola — estado no cliente, persistido em localStorage.
 * É uma sacola real (adicionar, alterar quantidade, remover); o pagamento
 * fica a cargo do adaptador em `src/commerce/checkout.ts`.
 */

export type CartLine = { slug: string; size: string; qty: number };

type State = { lines: CartLine[]; open: boolean };

const STORAGE_KEY = "sidus:cart:v1";
const MAX_QTY = 9;

let state: State = { lines: [], open: false };
let hydrated = false;
const listeners = new Set<() => void>();

function emit() {
  for (const l of listeners) l();
}

function persist() {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state.lines));
  } catch {
    /* armazenamento indisponível (modo privado etc.) — segue só em memória */
  }
}

function hydrate() {
  if (hydrated || typeof window === "undefined") return;
  hydrated = true;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const parsed = JSON.parse(raw) as CartLine[];
    if (!Array.isArray(parsed)) return;
    const lines = parsed.filter(
      (l) =>
        l &&
        typeof l.slug === "string" &&
        typeof l.size === "string" &&
        Number.isInteger(l.qty) &&
        l.qty > 0 &&
        getProduct(l.slug)?.sizes.some((s) => s.label === l.size),
    );
    state = { ...state, lines };
  } catch {
    /* ignora dados corrompidos */
  }
}

function set(next: Partial<State>, save = true) {
  state = { ...state, ...next };
  if (save) persist();
  emit();
}

export const cart = {
  add(slug: string, size: string, qty = 1) {
    hydrate();
    const lines = [...state.lines];
    const i = lines.findIndex((l) => l.slug === slug && l.size === size);
    if (i >= 0) lines[i] = { ...lines[i], qty: Math.min(MAX_QTY, lines[i].qty + qty) };
    else lines.push({ slug, size, qty: Math.min(MAX_QTY, qty) });
    set({ lines });
  },
  setQty(slug: string, size: string, qty: number) {
    hydrate();
    const lines = state.lines
      .map((l) => (l.slug === slug && l.size === size ? { ...l, qty: Math.min(MAX_QTY, qty) } : l))
      .filter((l) => l.qty > 0);
    set({ lines });
  },
  remove(slug: string, size: string) {
    hydrate();
    set({ lines: state.lines.filter((l) => !(l.slug === slug && l.size === size)) });
  },
  clear() {
    set({ lines: [] });
  },
  open() {
    set({ open: true }, false);
  },
  close() {
    set({ open: false }, false);
  },
  toggle() {
    set({ open: !state.open }, false);
  },
};

function subscribe(cb: () => void) {
  hydrate();
  listeners.add(cb);
  return () => listeners.delete(cb);
}

const serverState: State = { lines: [], open: false };

export function useCart(): State {
  return useSyncExternalStore(
    subscribe,
    () => state,
    () => serverState,
  );
}

export function cartCount(lines: CartLine[]) {
  return lines.reduce((n, l) => n + l.qty, 0);
}

/** Subtotal; `null` se alguma peça ainda não tiver preço definido. */
export function cartSubtotal(lines: CartLine[]): number | null {
  let total = 0;
  for (const l of lines) {
    const price = getProduct(l.slug)?.price;
    if (price == null) return null;
    total += price * l.qty;
  }
  return total;
}
