import { getProduct } from "@/content/products";

/**
 * POST /api/checkout
 *
 * Ponto de integração com o provedor de pagamento (Stripe Checkout, Shopify
 * Storefront API, Mercado Pago, Pagar.me…).
 *
 * Como integrar:
 *  1. Valide os itens (feito abaixo) e busque preços NO SERVIDOR — nunca confie
 *     em valores enviados pelo navegador.
 *  2. Crie a sessão de pagamento no provedor usando as chaves em variáveis de
 *     ambiente (ex.: STRIPE_SECRET_KEY).
 *  3. Responda `{ status: "ok", url }` com o endereço do checkout hospedado.
 *
 * Enquanto nenhum provedor estiver configurado, a rota responde
 * `{ status: "not-configured" }` e a interface informa que o pagamento online
 * ainda não está disponível. Nenhum pagamento é simulado.
 */

type IncomingLine = { slug: unknown; size: unknown; qty: unknown };

export async function POST(request: Request) {
  let body: { lines?: IncomingLine[] };
  try {
    body = await request.json();
  } catch {
    return Response.json({ code: "invalid-json" }, { status: 400 });
  }

  const lines = Array.isArray(body.lines) ? body.lines : [];
  const valid =
    lines.length > 0 &&
    lines.length <= 50 &&
    lines.every((l) => {
      if (typeof l.slug !== "string" || typeof l.size !== "string") return false;
      if (!Number.isInteger(l.qty) || (l.qty as number) < 1 || (l.qty as number) > 9) return false;
      const product = getProduct(l.slug);
      return !!product?.sizes.some((s) => s.label === l.size && s.availability === "available");
    });

  if (!valid) return Response.json({ code: "invalid-lines" }, { status: 400 });

  // TODO(integração): criar a sessão no provedor e responder { status: "ok", url }.
  return Response.json({ status: "not-configured" });
}
