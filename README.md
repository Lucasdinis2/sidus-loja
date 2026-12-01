# SIDUS — site da marca

**SIDUS** (do latim: *estrela*) — moda e vestuário. Coleção 01, **Primeira Luz**.
Tagline: *Sem holofote. Luz própria.*

Experiência cinematográfica guiada pela rolagem + e-commerce funcional, com a
lógica de navegação do DEE CREATE (ScrollHaus) como referência e identidade própria.

```powershell
npm install
npm run dev      # http://localhost:3000
npm run build    # build de produção
npm run lint
```

---

## Estrutura da página

| # | Seção | O que faz | Técnica |
|---|-------|-----------|---------|
| 0 | Abertura | O "S" da marca se desenha como constelação enquanto as primeiras fotos carregam | SVG + GSAP |
| 1 | **O filme** (`#filme`) | 6 capítulos com nome de estrela (VEGA → POLARIS). Câmera percorre cada foto, transição "queima de luz azul", título gigante que se condensa, coordenadas reais da estrela, linha do tempo clicável, reprodução automática, hotspots das peças ligados como constelação, moldura azul no cap. 04, céu noturno com estrelas no cap. 06, lente/luneta sob o cursor | Three.js (shader próprio) + GSAP ScrollTrigger + Lenis, `position: sticky` |
| 2 | Faixas | Duas faixas cruzadas que reagem à velocidade e direção da rolagem | GSAP ticker |
| 3 | **As peças** (`#pecas`) | Lista editorial; ao passar o cursor, a cena do filme da peça segue o mouse; "+" abre os tamanhos e adiciona à sacola | GSAP quickTo |
| 4 | **Constelação** | Voo em 3D por entre as fotos das peças, com campo de estrelas que estica com a velocidade | CSS 3D + Canvas 2D |
| 5 | **Provador** (`#provador`) | Figura técnica que se redesenha ao vivo (altura, tórax, caimento) e sugere tamanho | SVG interpolado com GSAP |
| 6 | **Próxima luz** (`#proxima-luz`) | Contagem regressiva da Coleção 02 + lista de espera | — |
| 7 | Rodapé | "SIDUS" gigante recortado sobre a fotografia, com parallax | `background-clip: text` |

Páginas: `/produto/[slug]` (gerada estaticamente, com JSON-LD `Product`), `404`,
`/sitemap.xml`, `/robots.txt`. Links do tipo `/#capitulo-04` abrem direto na cena.

## Onde editar o conteúdo

Tudo o que é informação da marca fica em `src/content/` — nenhum dado está espalhado pelos componentes.

| Arquivo | Conteúdo |
|---------|----------|
| `brand.ts` | Nome, tagline, descrição (SEO), coleção, navegação, redes sociais, URL do site |
| `products.ts` | Catálogo: nome, código, texto, **preço**, tamanhos e disponibilidade, fotos, detalhes |
| `film.ts` | Capítulos do filme: foto, estrela, câmera (desktop/mobile), hotspots, moldura azul, noite |
| `media.ts` | Registro das fotografias (URL, proporção, texto alternativo) |
| `sizing.ts` | Tabela do provador |
| `drop.ts` | Data de abertura da próxima coleção |

### Informações que ainda NÃO existem (e como a interface se comporta)

Nada foi inventado sobre história, materiais, fabricação, preços ou estoque:

- **Preços** — `price: null` em todas as peças → exibe `R$ —`; subtotal da sacola "A definir". Preencha com o valor em reais (ex.: `price: 489`).
- **Composição, cuidados, origem** — `null` → "A definir" na página do produto.
- **Disponibilidade** — todas as grades estão como `"available"`. Use `"sold-out"` ou `"coming-soon"` por tamanho; a interface já trata esses estados.
- **Tabela do provador** — `sizing.ts` contém **valores de exemplo**. Substitua pela tabela oficial.
- **Próxima coleção** — `opensAt: null` → dígitos ficam "procurando sinal" e o rótulo diz "Data a anunciar". Defina uma data ISO para ativar a contagem real.
- **Textos das peças** (`line`) — são frases de tom de marca sobre o filme, não descrições técnicas. Edite à vontade.

### Fotografias

As fotos atuais são **placeholders editoriais da Unsplash** (Licença Unsplash — uso
comercial permitido, sem atribuição obrigatória), escolhidas por formarem uma série
coerente de alfaiataria preta em P&B. Para usar o ensaio oficial:

1. Coloque as imagens em `public/fotos/` (ou use um CDN).
2. Em `src/content/media.ts`, troque o `src` de cada chave e ajuste `aspect` (largura ÷ altura).
3. Em `src/content/film.ts`, reajuste `hotspots` (posição da peça na foto, 0–1) e a câmera de cada capítulo.

O shader aplica a gradação da marca (duotone ink → bone; noite em azul), então fotos
de origens diferentes ficam coerentes entre si. Para o filme, prefira fotos verticais
com fundo de estúdio contínuo — o plano aberto (`z < 1`) estende o fundo além da borda.

## Comércio: pronto para integrar

- `src/commerce/cart-store.ts` — sacola real no cliente (adicionar, quantidade, remover), persistida em `localStorage`.
- `src/app/api/checkout/route.ts` — **ponto de integração do pagamento** (Stripe Checkout, Shopify Storefront, Mercado Pago, Pagar.me…). Já valida os itens no servidor; falta criar a sessão no provedor e responder `{ status: "ok", url }`. Enquanto isso responde `{ status: "not-configured" }` e a sacola informa que o pagamento online ainda não está disponível. **Nenhum pagamento é simulado.**
- `src/app/api/waitlist/route.ts` — ponto de integração da lista de espera (Klaviyo, Mailchimp, RD Station…). Mesmo contrato.
- Para um gerenciador de produtos (Shopify, Medusa, CMS), substitua `src/content/products.ts` por uma camada de dados que devolva o mesmo tipo `Product`; os componentes não mudam.

> Busque preços sempre no servidor ao criar o checkout — nunca confie em valores enviados pelo navegador.

## Arquitetura

```
src/
  app/                 rotas (home, produto/[slug], api/*, sitemap, robots, 404)
  content/             todo o conteúdo editável
  commerce/            sacola + cliente das rotas de comércio
  components/
    film/              Film.tsx (orquestra), FilmRenderer.ts (Three.js), shaders.ts
    sections/          Marquee, Pieces, Constellation, FitRoom, NextDrop
    layout/            Header, Footer, SmoothScroll (Lenis + ScrollTrigger)
    cart/              CartDrawer, QuickAdd
    product/           ProductBuy
    ui/                Logo, Cursor, Preloader, Reveals
  lib/                 gsap, camera (matemática do enquadramento), motion, format, intro
```

- Um único relógio (`gsap.ticker`) move Lenis, ScrollTrigger, WebGL e canvas.
- `lib/camera.ts` é compartilhado entre o shader e os hotspots — os pontos acompanham a câmera exatamente.
- O filme mantém no máximo 4 texturas na GPU, pausa fora da tela e desenha a 30 fps quando parado.
- Revelações de texto por atributo: `data-split`, `data-reveal`, `data-parallax`, `data-scale-in`.

## Acessibilidade e movimento

- **Reduzir movimento**: sem Lenis, sem abertura, câmera fixa, transições instantâneas, constelação vira grade, faixas paradas.
- Navegação por teclado, foco visível, link "Pular para o conteúdo", sacola como diálogo modal com foco preso e `Esc`.
- Sem WebGL: o filme cai para imagens em DOM com o mesmo enquadramento. Sem JavaScript: conteúdo continua legível.

## Publicação

1. Defina `NEXT_PUBLIC_SITE_URL` (ex.: `https://sidus.com.br`) — usada em canonical, sitemap, Open Graph e JSON-LD.
2. `npm run build` e publique (Vercel ou qualquer host Node.js; as rotas `/api/*` precisam de servidor).

## Notas sobre a referência

O site ao vivo do DEE CREATE é exclusivo para assinantes do ScrollHaus; a análise foi
feita sobre o vídeo oficial de prévia (desktop, 22,7 s). Interações de cursor/hover e o
comportamento mobile da referência não puderam ser observados — as versões mobile e de
cursor aqui foram desenhadas para a SIDUS. Na referência, cada capítulo é um vídeo do
mesmo manequim; aqui cada capítulo é uma foto com movimento de câmera. Com filmagem
própria, o renderizador pode receber vídeo ou sequência de quadros por capítulo.
