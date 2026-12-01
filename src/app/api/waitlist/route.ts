/**
 * POST /api/waitlist
 *
 * Ponto de integração da lista de espera (Klaviyo, Mailchimp, RD Station,
 * Resend Audiences, banco próprio…). Valida o e-mail e responde
 * `{ status: "not-configured" }` até que um provedor seja conectado —
 * nenhum cadastro é simulado.
 */

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function POST(request: Request) {
  let email = "";
  try {
    const body = (await request.json()) as { email?: unknown };
    email = typeof body.email === "string" ? body.email.trim() : "";
  } catch {
    return Response.json({ code: "invalid-json" }, { status: 400 });
  }

  if (!EMAIL.test(email) || email.length > 254) {
    return Response.json({ code: "invalid-email" }, { status: 400 });
  }

  // TODO(integração): enviar `email` ao provedor e responder { status: "ok" }.
  return Response.json({ status: "not-configured" });
}
