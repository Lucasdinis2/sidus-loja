import Link from "next/link";
import { products } from "@/content/products";
import { chapters } from "@/content/film";
import { countWord, formatPrice, pad2 } from "@/lib/format";
import { QuickAdd } from "@/components/cart/QuickAdd";
import { PiecePreview } from "./PiecePreview";
import s from "./Pieces.module.css";

/** As peças do filme, itemizadas — lista editorial com prévia sob o cursor. */
export function Pieces() {
  const count = countWord(products.length);

  return (
    <section id="pecas" className={s.root} aria-labelledby="pecas-titulo">
      <div className={s.intro}>
        <p className="mono eyebrow" data-reveal>
          O filme, peça por peça
        </p>
        <h2 id="pecas-titulo" className={`${s.headline} display`} data-split>
          <span>{count}</span> <span className="azul">estrelas.</span> <span>Nenhum</span> <span>holofote.</span>
        </h2>
        <p className={s.lede} data-reveal="0.1">
          Cada ponto de luz do filme é uma peça da coleção. Passe o cursor pela lista para revê-la em cena — ou
          toque no + para escolher o tamanho.
        </p>
      </div>

      <ol className={s.list} data-preview-list>
        {products.map((p, i) => {
          const ch = chapters[p.chapter];
          return (
            <li key={p.slug} className={s.row} data-preview-index={i} data-reveal={(i * 0.05).toFixed(2)}>
              <span className={`${s.idx} mono`}>{pad2(i + 1)}</span>
              <div className={s.body}>
                <Link href={`/produto/${p.slug}`} className={s.name} data-cursor="view">
                  {p.name}
                </Link>
                <p className={s.line}>{p.line}</p>
                <Link href={`/#capitulo-${pad2(p.chapter + 1)}`} className={`${s.seen} mono`}>
                  Visto em {pad2(p.chapter + 1)} · {ch?.star}
                </Link>
              </div>
              <span className={`${s.price} mono`}>{formatPrice(p.price)}</span>
              <QuickAdd product={p} />
            </li>
          );
        })}
      </ol>

      <PiecePreview />
    </section>
  );
}
