"use client";

import type { CartLine } from "./cart-store";

/**
 * Chamadas do navegador para as rotas de servidor de comércio.
 * As rotas (`src/app/api/*`) são o ponto de integração com o provedor real.
 */

export type CheckoutResult =
  | { ok: true; url: string }
  | { ok: false; code: "not-configured" | "invalid" | "error"; message: string };

export async function startCheckout(lines: CartLine[]): Promise<CheckoutResult> {
  try {
    const res = await fetch("/api/checkout", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ lines: lines.map(({ slug, size, qty }) => ({ slug, size, qty })) }),
    });
    const data = (await res.json().catch(() => ({}))) as { url?: string; status?: string };
    if (res.ok && data.status === "ok" && data.url) return { ok: true, url: data.url };
    if (res.ok && data.status === "not-configured")
      return {
        ok: false,
        code: "not-configured",
        message: "O pagamento online ainda não está disponível.",
      };
    if (res.status === 400)
      return { ok: false, code: "invalid", message: "Revise os itens da sacola e tente novamente." };
    return { ok: false, code: "error", message: "Não foi possível iniciar o pagamento agora." };
  } catch {
    return { ok: false, code: "error", message: "Sem conexão. Tente novamente em instantes." };
  }
}

export type WaitlistResult = { ok: boolean; message: string };

export async function joinWaitlist(email: string): Promise<WaitlistResult> {
  try {
    const res = await fetch("/api/waitlist", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = (await res.json().catch(() => ({}))) as { status?: string };
    if (res.ok && data.status === "ok")
      return { ok: true, message: "Pronto. Você será avisado(a) quando a próxima luz chegar." };
    if (res.ok && data.status === "not-configured")
      return { ok: false, message: "A lista de espera abre em breve. Tente novamente mais tarde." };
    if (res.status === 400) return { ok: false, message: "Confira o e-mail digitado." };
    return { ok: false, message: "Não foi possível registrar agora." };
  } catch {
    return { ok: false, message: "Sem conexão. Tente novamente em instantes." };
  }
}
