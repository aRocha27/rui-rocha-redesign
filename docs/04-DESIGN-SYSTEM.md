# 04 — Design system

Fonte única: `prototype/css/tokens.css` + `prototype/css/main.css`. Sem framework, sem CSS-in-JS.

## Cor

| Token | Hex | Uso |
|---|---|---|
| `--midnight` | `#041021` | fundo global, contacto, rodapé |
| `--atlantic` | `#0A2341` | secção «Sobre mim», base do hero |
| `--ocean` | `#164A80` | texto secundário em fundo claro, fundo de figura |
| `--accent` | `#3478F6` | foco, sublinhados, barra de progresso |
| `--ice` | `#F4F7FC` | texto principal em fundo escuro, fundo da secção clara |
| `--ice-70` | `rgba(244,247,252,.72)` | texto secundário em fundo escuro |
| `--line-dark` / `--line-light` | rgba | réguas de 1 px |

Sem gradientes decorativos. Os dois gradientes existentes são **funcionais**: o scrim do hero
(legibilidade da tipografia sobre a fotografia) e o scrim do header sobre a fotografia. Ambos
foram medidos; não são «washes» de decoração.

## Tipografia

- **Fraunces** (serifa variável, 300–500): display, títulos, citação. Eixo ótico ativo.
- **Instrument Sans** (variável, 400–700): corpo, navegação, legendas.
- Self-hosted WOFF2, subset latino (cobre ã, ç, õ, á, é, í, ó, ú, â, ê, ô, à, «», —),
  `font-display:swap`; preload apenas dos dois ficheiros usados acima da dobra.
- Licenças: SIL Open Font License 1.1; textos em `prototype/assets/fonts/OFL-*.txt`.
- Escala: `--t-mega` (clamp 4.2rem–15rem), `--t-h2` (2rem–4.2rem), `--t-h3`, `--t-lead`,
  `--t-body` 1.0625rem. `h1` a 17vw com `line-height:.86` e `letter-spacing:-.045em`.
- Sem ALL-CAPS; sem «eyebrow» decorativa.

## Espaço e grelha

- `--gutter: clamp(1.25rem,4vw,4rem)`; `--measure: 62ch`.
- Espaçamento `--s-1 … --s-6`; secções com `--s-6` e `scroll-margin-top` para o header fixo.
- Grelha «Sobre mim» 5fr/7fr a partir de 900 px; linhas de interesses alternam 7/5 e 5/7.
- Máximo 1400 px, centrado; margens generosas.

## Componentes

- **Header** fixo; transparente com scrim funcional apenas sobre a fotografia e, sobre as
  secções, com um fundo plano igual ao da secção que está sob ele (`data-theme` =
  `media|dark|light`). Esse fundo é o que garante contraste quando um limite de secção atravessa
  o header; não há blur nem fundo frost. Ao rolar para baixo o header recolhe (translateY
  -100%, 240 ms), volta ao rolar para cima ou com foco dentro; ganha uma sombra suave depois
  de 24 px de scroll. Com JS desligado, barra sólida midnight.
- **Hero** 100svh sticky dentro de um track de 260svh (config `--hero-scroll` = 160vh); copy e
  citação, sem CTA; barra de progresso de 2 px. A fotografia assenta de opacidade .65 para 1 em
  900 ms; a citação sobe 12 px e faz fade-in a partir de 45% do scrub.
- **CTA** retangular, 1 px de borda, hover inverte; sem border-radius. No site principal só o
  404 usa CTA («Voltar ao início»).
- **Linhas de interesse**: figura 3:2 com `clip-path` + escala de revelação, texto à direita/
  esquerda em três passos de 60 ms, régua superior desenhada com `scaleX`. Uma vez por linha.
- **Contacto**: título gigante, lista de links com sublinhado azul.
- **Foco**: `:focus-visible` com contorno de 3 px `--accent`, offset 3 px (também no alvo do skip
  link). Alvos ≥ 44 px medidos em nav, CTA e link de contacto a 390 px.
- **Skip link** visível ao foco, primeiro no tab order, move o foco para `#sobre`.

## Estados

- Hover em links: sublinhado em 160 ms (`background-size`); hover no CTA: inversão em 160 ms.
  Pressão: escala .985 em block links ou opacidade .7 em links inline, 90 ms. Foco: anel de 3 px
  com `outline-offset` animado em 160 ms. Não há hover em elementos não interativos.
- `aria-current="true"` na navegação; sem estado «active» inventado.
- 404: mesma linguagem, secção `.notfound`, CTA «Voltar ao início».

## Acessibilidade do sistema

- Contraste medido no browser: **42/42** pares a 1440×900 e **41/41** a 390×844 (ver `14`).
- Header: mínimo **5,22:1** (1440) / **7,30:1** (390), incluindo o limite entre secções.
- Texto do hero sobre fotografia: h1 **5,22:1** / **7,30:1**, citação 4,94 / 8,13 (ver `14`).
- Reduced motion: sem pinning, sem scrub, sem revelações, sem auto-hide, sem view transition;
  hero estático, copy e conteúdo visíveis (uma única media query).
- Sem JS: conteúdo e âncoras funcionam; header com barra sólida; hero não fixo.

## Verificado vs. inferido

Verificado nesta execução: contrastes, alvos de 44 px, tema/fundo do header por secção,
reduced motion, sem JS, 404. Inferência de design (não medição): a leitura editorial da paleta e
da escala tipográfica; a preferência Fraunces/Instrument Sans é uma decisão de direção de arte.

## Motion

Sistema único, em `tokens.css`:

| Token | Valor | Uso |
|---|---|---|
| `--m-press` | 90 ms | pressão |
| `--m-fast` | 160 ms | hover, foco, sublinhados |
| `--m-base` | 240 ms | header, indicador, tema |
| `--m-slow` | 480 ms | revelações, réguas, contacto, rodapé |
| `--m-hero` | 900 ms | entrada da fotografia |
| `--m-stagger` | 60 ms | atraso entre irmãos |
| `--e-out` | `cubic-bezier(.22,1,.36,1)` | entradas |
| `--e-state` | `cubic-bezier(.4,0,.2,1)` | estados |
| `--e-press` | `cubic-bezier(.34,1.56,.64,1)` | pressão |

- Padrões: image settle no hero, quote rise ligado ao scrub, revelação uma-vez (imagem + texto),
  régua desenhada, indicador de nav deslizante, header auto-hide, view transition 404↔home.
- Só transform/opacity/clip-path; zero animação de propriedades de layout. O único loop contínuo
  é o scrub do hero, já limitado ao viewport.
- A entrada tipográfica do hero (h1/pre/lede) foi **removida**: fazia o LCP subir de 0,90 s para
  ~1,05 s. Ficou a entrada da fotografia + header.

## Orçamentos de design

- Sem ícones decorativos; sem blur; sem border-radius > 2 px (foco). Uma única sombra suave no
  header depois do scroll, funcional (separação do conteúdo).
- Uma ação memorável por página: o hero (entrada + scrub).
- Profundidade vem de escala e movimento, não de cartões.
