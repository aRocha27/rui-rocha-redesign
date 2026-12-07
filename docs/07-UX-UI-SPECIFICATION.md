# 07 — UX / UI specification

## Jornada

1. **Chegada.** Hero full-bleed com fotografia, nome monumental e uma frase. O header é
   discreto; a única ação é «Saber mais».
2. **Scroll no hero.** O palco fica fixo; a fotografia faz um push-in lento e deriva; a copy
   desaparece até 35% e a citação aparece a partir de ~72%. A barra azul no fundo mostra o
   progresso.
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
| 0–0,35 | visível, fade + subida | oculta | CTA focável |
| > 0,35 | `inert` + `visibility:hidden` | oculta | CTA não focável/clicável |
| ~0,72–1 | oculta | fade-in | nenhuma |
| reduced motion | sempre visível | oculta | CTA normal; sem pinning |

## Navegação e foco

- Skip link primeiro no tab order; ao ativar, foco em `#sobre` (sem outline no contentor).
- Ordem de tabulação: skip → RR → links de navegação → CTA → links de conteúdo.
- Foco visível de 3 px azul em todos os elementos interativos.
- `aria-current="true"` no link da secção sob a linha de leitura (40% do viewport); nenhum no
  hero.
- Âncoras: salto instantâneo, com `scroll-margin-top` (5rem; 7,5rem em mobile).

## Header adaptativo

- `data-theme="media"` sobre o hero → texto ice + scrim funcional.
- `data-theme="dark"` sobre atlantic/midnight → texto ice.
- `data-theme="light"` sobre ice → texto atlantic.
- Sem blur, sem fundo frost. Com JS desligado: barra sólida midnight.
- O header nunca chega a sobrepor a secção de contacto com o scroll máximo desta página; o
  cálculo por layout é testado (ver `tests/hero.spec.mjs`).

## Erros e vazios

- 404: «Página não encontrada», explicação e CTA «Voltar ao início»; mesmo header/rodapé.
- Poster em falta: o palco mantém o fundo atlantic em vez de ícone quebrado.
- Manifesto do hero em falta/ inválido: mantém o poster, sem erro de consola.
- Sem formulário: não há estados de submissão nem validação de input.

## Conteúdo e imagens

- Imagem = conteúdo, não decoração; alt descritivo (do original).
- Sem hover em elementos não interativos (exceto a imagem, com escala lenta).
- Uma revelação por imagem, `clip-path`; sem repetição ao rolar para cima.

## Responsive e input

- Alvos de toque ≥ 44 px em CTA/links de navegação.
- Sem dependência de hover; sem `position:fixed` bloqueante para o scroll.
- Zoom do browser a 200%: layout em coluna; sem clipping de texto (verificado por ausência de
  overflow; não foi feito teste de leitor de ecrã com zoom dedicado).

## Limitações conhecidas

- Sem teste com dispositivo iOS físico; WebKit do Playwright é um proxy do motor, não o Safari iOS.
- Sem dados de campo (CrUX/RUM); as métricas são de laboratório.
