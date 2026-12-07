# 05 — Information architecture

## Estrutura

Página única, âncoras estáveis, sem router nem CMS. Uma URL canónica: `https://www.ruirocha.net/`.

| Ordem | Secção | ID | Conteúdo |
|---:|---|---|---|
| — | Header fixo | — | monograma RR + 3 links de secção |
| 1 | Hero | `#hero` | apresentação, CTA, citação final, barra de progresso |
| 2 | Sobre mim | `#sobre` | percurso, liderança, citação |
| 3 | Para além do trabalho | `#alem` | 4 interesses com imagem |
| 4 | Contacto | `#contacto` | LinkedIn (email pendente) |
| 5 | Rodapé | — | frase + copyright |

## Navegação

- «RR» → `#top` (início do `main`).
- «Sobre mim», «Para além do trabalho», «Contacto» → secções.
- Skip link «Saltar para o conteúdo» → `#sobre` (`tabindex="-1"` no alvo).
- `aria-current="true"` calculado por scroll (não por IO acumulado).
- Sem menu móvel escondido: a 320 px a navegação passa para uma segunda linha e mantém os três
  links visíveis (defeito 9).

## Comportamento de âncoras

Decisão: **salto instantâneo**, não scroll suave. Com o hero fixo de 360svh, um scroll suave
atravessaria ~2,6 ecrãs de filme antes de chegar ao destino — desorientador e lento. O CSS
`scroll-behavior:smooth` foi removido; `scroll-margin-top` garante que o título não fica sob o
header. Documentado em `13-DECISIONS-AND-ASSUMPTIONS.md`.

## Hierarquia de títulos

```
h1 Rui Rocha
  h2 Sobre mim
  h2 Para além do trabalho
    h3 Surf e outras modalidades
    h3 Redes e Linux
    h3 Bricolage
    h3 Da química à instrumentação
  h2 Vamos falar.
```
Sem saltos de nível; um único `h1`; secções com `aria-labelledby`.

## URL, 404 e indexação

- `/` — página principal.
- `/404.html` — página pt-PT, servida com 404 (verificado no preview).
- `robots.txt` — produção permite; preview `Disallow: /` + `noindex` (staging).
- `sitemap.xml` — uma URL.
- Hash links não são indexados separadamente; o conteúdo está todo no HTML servido.

## Extensões futuras (não implementadas)

- Página de ciência/instrumentação (direção B) — só se o dono pedir.
- Versão EN em `/en/` — decisão pendente; exigiria `hreflang` e navegação própria.
- CMS headless/Markdown — decisão pendente (ver `09-TECHNICAL-ARCHITECTURE.md`).

## Verificado vs. inferido

Estrutura, âncoras, títulos e 404 foram verificados no browser (ver `14`); a ordem das secções é
uma decisão editorial, não um facto do site original.
