# 11 — SEO, accessibility, performance

Medições de 2026-12-07; detalhe, comandos e limitações em `14-QA-REPORT.md`. Tudo o que aqui
aparece foi medido (salvo onde marcado «interpretação»).

## SEO e metadados (implementado)

- `<title>` único: «Rui Rocha — Ciência, tecnologia e desafios» (original: «RMAR Website»).
- `meta description` pt-PT com **140 caracteres**, específica.
- `canonical` → `https://www.ruirocha.net/` (uma só URL canónica; o original não tinha).
- Open Graph completo (`type`, `url`, `site_name`, `locale pt_PT`, título, descrição, imagem
  1200×630 local com largura/altura/alt) e Twitter `summary_large_image`.
- `Person` JSON-LD limitado a factos verificados: nome, URL, `jobTitle` «Diretor», `worksFor`
  Bruker Portugal, `alumniOf` Universidade da Beira Interior, `sameAs` LinkedIn. Sem imagem
  (não há retrato com autorização), sem morada, sem prémios.
- `robots.txt` (produção permite; preview bloqueia), `sitemap.xml` com uma URL e `lastmod`.
- Favicons SVG + PNG 32 + apple-touch 180 + 512; `theme-color` midnight.
- `404.html` pt-PT com `h1`, skip link e URLs com a base do site; servida com 404 também em
  caminhos aninhados (testado local e no preview).
- `lang="pt-PT"` no `<html>` (o original dizia `en-US`).

## Acessibilidade

| Verificação | Resultado (medido) |
|---|---|
| axe-core, WCAG 2.0/2.1/2.2 A+AA, 6 viewports + 404, 3 motores | **0 violações de qualquer impacto** (21 análises) |
| Contraste medido no browser, 1440×900 | **42/42 pares** ≥ limiar (3:1 grande, 4,5:1 normal) |
| Contraste medido no browser, 390×844 | **41/41 pares** |
| Mínimo do header | **5,22:1** (1440) / **7,30:1** (390); nos limites de secção 14,71–17,76:1 |
| Texto do hero sobre fotografia | h1 **6,92:1** (1440) / **10,48:1** (390); lede 8,16 / 6,37; citação 4,94 / 8,13 |
| Alvos de toque | ≥44 px em nav e link de contacto (390); o CTA do 404 mede 58 px |
| Teclado | skip link 1.º no tab order, foco visível em todos os links, sem paragens ocultas |
| Estrutura | 1 `main`, 1 `h1`, hierarquia h2/h3 sem saltos, `nav` com `aria-label`, imagens com `alt` |
| Reduced motion | hero estático, sem pinning, copy sempre disponível, sem erros |
| Sem JS | conteúdo e navegação funcionam; header com barra sólida midnight |

O header adapta-se por secção e usa um fundo plano igual ao da secção que está sob ele (transparente
+ scrim apenas sobre a fotografia); é isso que mantém o texto legível mesmo quando um limite de
secção atravessa o header.

Não medido: leitor de ecrã real (VoiceOver/NVDA), zoom 200% com ferramenta dedicada, dispositivo
iOS/macOS físico.

## Performance

### Orçamentos

| Item | Orçamento | Medido |
|---|---|---|
| HTML+CSS+JS gzip | < 60 KB | **12,2 KB** (12 525 B) |
| Poster do hero (mobile) | < 200 KB | **27 KB** AVIF / 44 KB WebP / 49 KB JPEG |
| Pedidos de terceiros que bloqueiam render | 0 | **0** |
| Peso total da visita (Lighthouse) | — | **263 975 B (258 KiB)** |
| LCP (mobile, lab) | < 2,5 s | **0,905 s** (mediana de 3) |
| CLS | < 0,1 | **0,000** |
| INP (lab proxy) | < 200 ms | **24 ms** (mediana dos máximos de 3 runs) |

### Lighthouse (mobile, simulado, 3 runs, mediana)

Comando: `npm run lighthouse` (build de produção, servidor local com `_headers`).

| Métrica | Run 1 | Run 2 | Run 3 | Mediana |
|---|---:|---:|---:|---:|
| LCP | 1,072 s | 0,902 s | 0,905 s | **0,905 s** |
| CLS | 0 | 0 | 0 | **0,000** |
| TBT | 0 ms | 0 ms | 0 ms | **0 ms** |
| FCP | 1,072 s | 0,902 s | 0,905 s | **0,905 s** |
| SI | 1,072 s | 0,902 s | 0,905 s | **0,905 s** |
| Performance | 1,00 | 1,00 | 1,00 | **1,00** |
| Acessibilidade | 1,00 | 1,00 | 1,00 | **1,00** |
| Best practices | 1,00 | 1,00 | 1,00 | **1,00** |
| SEO | 1,00 | 1,00 | 1,00 | **1,00** |

A camada de motion não alterou o CLS (0,000) e manteve o LCP mediano em 0,905 s; a entrada
tipográfica do hero foi cortada por fazer o LCP subir para ~1,05 s.

> **Laboratório, não campo.** Não há dados CrUX/RUM deste site. O TBT é um proxy de laboratório
> para INP; o INP foi medido separadamente com Event Timing em interações sintéticas (24 ms).

### Original (contexto)

Lighthouse mobile, 1 run em 2026-12-07: performance **0,91**, acessibilidade 0,94, best-practices
0,81, SEO 0,92; LCP **2,818 s**, CLS 0, TBT **226 ms**. O original é leve, mas perde em
SEO/identidade/manutenção. Evidência em `screenshots/original/lighthouse-original.json`.

## O que ainda limita a nota

- Sem dados de campo; INP real exige RUM.
- O hero final (vídeo) mudará LCP/peso; os orçamentos estão no validador e terão de ser medidos
  outra vez após a integração.
- O staging GitHub Pages não aplica CSP/cache; a produção deve usar Cloudflare Pages/Netlify.
- Jank a 60 fps num telemóvel mid-range não foi medido com frame timing (ver 14).
