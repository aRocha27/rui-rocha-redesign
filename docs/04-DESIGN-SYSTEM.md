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
  o header; não há blur nem fundo frost. Com JS desligado, barra sólida midnight.
- **Hero** 100svh sticky dentro de um track de 260svh (config `--hero-scroll` = 160vh); copy e
  citação, sem CTA; barra de progresso de 2 px.
- **CTA** retangular, 1 px de borda, hover inverte; sem border-radius. No site principal só o
  404 usa CTA («Voltar ao início»).
- **Linhas de interesse**: figura 3:2 com `clip-path` de revelação, texto à direita/esquerda,
  régua superior de 1 px.
- **Contacto**: título gigante, lista de links com sublinhado azul.
- **Foco**: `:focus-visible` com contorno de 3 px `--accent`, offset 3 px (também no alvo do skip
  link). Alvos ≥ 44 px medidos em nav, CTA e link de contacto a 390 px.
- **Skip link** visível ao foco, primeiro no tab order, move o foco para `#sobre`.

## Estados

- Hover em links: sublinhado em 150 ms (`background-size`); hover no CTA: inversão em 150 ms.
  Não há hover em elementos não interativos (a antiga escala da figura foi removida: o guarda-
  corpo só admite scrub do hero, uma revelação de imagem e hover em links).
- `aria-current="true"` na navegação; sem estado «active» inventado.
- 404: mesma linguagem, secção `.notfound`, CTA «Voltar ao início».

## Acessibilidade do sistema

- Contraste medido no browser: **42/42** pares a 1440×900 e **41/41** a 390×844 (ver `14`).
- Header: mínimo **5,22:1** (1440) / **7,30:1** (390), incluindo o limite entre secções.
- Texto do hero sobre fotografia: h1 3,67:1 (limiar 3:1 para texto grande), restantes ≥ 4,9:1.
- Reduced motion: sem pinning, sem scrub, sem revelações; hero estático e copy sempre visível.
- Sem JS: conteúdo e âncoras funcionam; header com barra sólida; hero não fixo.

## Verificado vs. inferido

Verificado nesta execução: contrastes, alvos de 44 px, tema/fundo do header por secção,
reduced motion, sem JS, 404. Inferência de design (não medição): a leitura editorial da paleta e
da escala tipográfica; a preferência Fraunces/Instrument Sans é uma decisão de direção de arte.

## Orçamentos de design

- Sem ícones decorativos; sem sombras; sem blur; sem border-radius > 2 px (foco).
- Uma ação memorável por página: o hero.
- Profundidade vem de escala, não de cartões.
