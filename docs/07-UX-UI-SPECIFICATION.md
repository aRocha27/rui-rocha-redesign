# 07 — UX / UI specification

## Jornada

1. **Chegada.** Hero full-bleed com fotografia, nome monumental e uma frase. A fotografia assenta
   de .65 para 1 em 900 ms e o header faz fade-in; o nome aparece estável (a entrada tipográfica
   foi cortada por causa do LCP). Não há ação no hero; a navegação do header continua disponível.
2. **Scroll no hero.** O palco fica fixo; a fotografia faz um push-in lento e deriva; a copy
   fica `inert` a partir de 35% e a citação aparece a partir de **45%**, legível por volta dos
   59%. A barra azul no fundo mostra o progresso.
3. **Sobre mim.** Fundo atlantic, grelha 5/7, texto longo com medida de 62ch e citação com
   barra azul.
4. **Para além do trabalho.** Fundo ice, quatro linhas alternadas; imagens com revelação única.
5. **Contacto.** Fundo midnight, título enorme, LinkedIn.
6. **Rodapé.**

## Viewports e layout

| Largura | Header | Hero | Interesses |
|---:|---|---|---|
| ≥ 900 | uma linha | `h1` 17vw; copy à esquerda | duas colunas 7/5 alternadas |
| 800–899 | uma linha | idem | duas colunas |
| 601–799 | uma linha | idem | uma coluna |
| ≤ 600 | duas linhas (RR + nav completa) | object-position 62%; scrim mais forte | uma coluna |
| 320 | duas linhas; nav 0,85rem | sem overflow; `h1` 283 px de largura | uma coluna |

Verificado: 1920, 1440, 1024, 768, 390, 320 sem overflow horizontal.

## Hero — estados

| Progresso | Copy | Citação | Ações |
|---:|---|---|---|
| 0–0,35 | visível, fade + subida | oculta | sem ação no hero |
| > 0,35 | `inert` + `visibility:hidden` | oculta | nada focável |
| ~0,45–1 | oculta | fade-in (legível a partir de ~0,59) | nenhuma |
| reduced motion | sempre visível | oculta | CTA normal; sem pinning |

## Navegação e foco

- Skip link primeiro no tab order; ao ativar, foco em `#sobre` (sem outline no contentor).
- Ordem de tabulação: skip → RR → links de navegação → CTA → links de conteúdo.
- Foco visível de 3 px azul em todos os elementos interativos.
- `aria-current="true"` no link da secção sob a linha de leitura (40% do viewport); nenhum no
  hero. Um único indicador (pseudo-elemento de `nav`) desliza entre os links em 240 ms em vez de
  sublinhar cada um.
- Âncoras: salto instantâneo, com `scroll-margin-top` (5rem; 7,5rem em mobile).

## Header adaptativo

- `data-theme="media"` sobre o hero → texto ice + scrim funcional, header transparente.
- `data-theme="dark"` sobre atlantic/midnight → texto ice, fundo plano igual ao da secção.
- `data-theme="light"` sobre ice → texto atlantic, fundo plano igual ao da secção.
- O fundo plano é o que resolve o caso em que um limite de secção atravessa o header: o texto
  fica sempre sobre uma cor conhecida. Sem blur, sem fundo frost. Com JS desligado: barra sólida
  midnight.
- O header é testado com o limite de secção a meio dele, a 390 px (`tests/hero.spec.mjs`), e o
  contraste é medido no browser (ver `14`). Ao rolar para baixo (mais de 4 px, depois de 120 px)
  recolhe com `translateY(-100%)` em 240 ms; volta ao rolar para cima, no topo ou se o foco entrar
  nele. Não volta sozinho após parar — é o comportamento aprovado. Depois de 24 px ganha uma
  sombra suave. Sob `prefers-reduced-motion` nunca recolhe.

## Erros e vazios

- 404: «Página não encontrada» como `h1`, skip link, explicação e CTA «Voltar ao início»; mesmo
  header/rodapé e URLs com a base do site (também em caminhos aninhados).
- Poster em falta: o palco mantém o fundo atlantic em vez de ícone quebrado.
- Manifesto do hero em falta/ inválido: mantém o poster, sem erro de consola.
- Sem formulário: não há estados de submissão nem validação de input.

## Conteúdo e imagens

- Imagem = conteúdo, não decoração; alt descritivo (do original).
- Sem hover em elementos não interativos (a antiga escala da imagem foi removida).
- Uma revelação por imagem, `clip-path`; sem repetição ao rolar para cima.

## Responsive e input

- Alvos de toque ≥ 44 px em links de navegação e link de contacto (medido a 390 px); o CTA do 404
  tem 58 px. Pressão: escala .985/opacidade .7 em 90 ms; foco com anel animado em 160 ms.
- Sem dependência de hover; sem `position:fixed` bloqueante para o scroll.
- Zoom do browser a 200%: **não testado** com ferramenta dedicada; a 320 px não há overflow nem
  clipping de texto medido. Fica registado como limitação em `14`.

## Limitações conhecidas

- Sem teste com dispositivo iOS físico; WebKit do Playwright é um proxy do motor, não o Safari iOS.
- Sem dados de campo (CrUX/RUM); as métricas são de laboratório.

## Verificado vs. inferido

Estados do hero, header, alvos de toque, âncoras e 404 foram medidos/testados; os tempos de
leitura e a hierarquia editorial são interpretação.
