import Link from "next/link";
import { Mark } from "@/components/ui/Logo";

export default function NotFound() {
  return (
    <section
      style={{
        minHeight: "100svh",
        display: "grid",
        placeItems: "center",
        padding: "var(--header-h) var(--gutter) 40px",
        textAlign: "center",
      }}
    >
      <div style={{ display: "grid", justifyItems: "center", gap: 22 }}>
        <Mark size={64} />
        <p className="mono">Erro 404 · Fora do mapa</p>
        <h1 className="display" style={{ fontSize: "clamp(64px, 12vw, 200px)" }}>
          Estrela não
          <br />
          encontrada
        </h1>
        <p style={{ color: "var(--mute)", maxWidth: "36ch" }}>
          Esta página saiu de órbita. Volte para o filme e continue de onde parou.
        </p>
        <Link href="/" className="btn">
          Voltar ao filme
        </Link>
      </div>
    </section>
  );
}
