# 11 — SEO, accessibility, performance

## SEO e metadados (implementado)

- `<title>` único: «Rui Rocha — Ciência, tecnologia e desafios» (original: «RMAR Website»).
- `meta description` pt-PT, 151 caracteres, específica.
- `canonical` → `https://www.ruirocha.net/` (uma só URL canónica; o original não tinha).
- Open Graph completo (`type`, `url`, `site_name`, `locale pt_PT`, título, descrição, imagem
  1200×630 local com largura/altura/alt) e Twitter `summary_large_image`.
- `Person` JSON-LD limitado a factos verificados: nome, URL, `jobTitle` «Diretor», `worksFor`
  Bruker Portugal, `alumniOf` Universidade da Beira Interior, `sameAs` LinkedIn. Sem imagem
  (não há retrato com autorização), sem morada, sem prémios.
- `robots.txt` (produção permite; preview bloqueia), `sitemap.xml` com uma URL e `lastmod`.
- Favicons SVG + PNG 32 + apple-touch 180 + 512; `theme-color` midnight.
- `404.html` pt-PT, servida com 404.
- `lang="pt-PT"` no `<html>` (o original dizia `en-US`).

## Acessibilidade

Medições (todas em 2026-12-07):

| Verificação | Resultado |
|---|---|
| axe-core, tags WCAG 2.0/2.1/2.2 A+AA, 6 viewports | **0 violações** (qualquer impacto) no preview e no dist |
| Contraste medido no browser, 1440×900 | **35/35 pares** ≥ limiar (3:1 grande, 4,5:1 normal) |
| Contraste medido no browser, 390×844 | **34/34 pares** ≥ limiar |
| Header sobre hero/about/beyond/contacto | mínimo **5,14:1** (1440) / **5,17:1** (390) |
| Texto do hero sobre fotografia | h1 **3,67:1** (limiar 3:1), lede 8,17:1, CTA 16,26:1, citação 4,94:1 |
| Teclado | skip link 1.º no tab order, foco visível em todos os links, sem paragens ocultas |
| Estrutura | 1 `main`, 1 `h1`, hierarquia h2/h3 sem saltos, `nav` com `aria-label`, imagens com `alt` |
| Reduced motion | hero estático, sem pinning, copy sempre disponível, sem erros |
| Sem JS | conteúdo e navegação funcionam; header com barra sólida midnight |
| Semântica ARIA | `aria-current` simples, `aria-labelledby` por secção, `inert` quando a copy desaparece |

Não medido: leitor de ecrã real (VoiceOver/NVDA) — não estava disponível na máquina; o teste
manual de teclado e a estrutura semântica foram verificados, mas não substituem um ecrã-leitor.

Antes (v0): 9 de 35 pares falhavam, incluindo o header sobre a secção clara a **1,00:1**, a
navegação sobre o hero a **2,21–2,55:1** e a citação final a **1,93:1**.

## Performance

### Orçamentos

| Item | Orçamento | Medido |
|---|---|---|
| HTML+CSS+JS gzip | < 60 KB | **10,0 KB** |
| Poster do hero (mobile) | < 200 KB | **27 KB** AVIF / 44 KB WebP / 49 KB JPEG |
| Pedidos de terceiros que bloqueiam render | 0 | **0** |
| Peso total da primeira visita (Lighthouse) | — | **156 KB** |
| LCP (mobile, lab) | < 2,5 s | **1,05 s** (mediana de 3) |
| CLS | < 0,1 | **0,000** |
| INP (lab proxy) | < 200 ms | **16 ms** (mediana de 3) |

### Lighthouse (mobile, simulado, 3 runs, mediana)

Comando: `npm run lighthouse` (build de produção, servidor local com `_headers`).
Execução sobre o build de produção (após o deploy de preview, `dist` foi reconstruído sem
`SITE_ENV=preview`).

| Métrica | Run 1 | Run 2 | Run 3 | Mediana |
|---|---:|---:|---:|---:|
| LCP | 1,053 s | 0,903 s | 1,052 s | **1,052 s** |
| CLS | 0 | 0 | 0 | **0,000** |
| TBT | 0 ms | 0 ms | 0 ms | **0 ms** |
| FCP | 1,053 s | 0,903 s | 1,052 s | **1,052 s** |
| SI | 1,053 s | 0,903 s | 1,052 s | **1,052 s** |
| Performance | 1,00 | 1,00 | 1,00 | **1,00** |
| Acessibilidade | 1,00 | 1,00 | 1,00 | **1,00** |
| Best practices | 1,00 | 1,00 | 1,00 | **1,00** |
| SEO | 1,00 | 1,00 | 1,00 | **1,00** |

> **Laboratório, não campo.** Não há dados CrUX/RUM deste site. O TBT é um proxy de laboratório
> para INP; o INP foi medido separadamente com Event Timing em interações sintéticas (16 ms).
> Nada aqui deve ser lido como Core Web Vitals de utilizadores reais.

### Original (contexto)

Lighthouse mobile, 1 run: performance 0,99, acessibilidade 0,94, SEO 0,92, best-practices 0,81;
LCP 1,7 s, CLS 0, TBT 30 ms. O original é leve, mas perde em SEO/identidade e em manutenção.

## O que ainda limita a nota

- Sem dados de campo; INP real exige RUM.
- O hero final (vídeo) mudará LCP/peso; os orçamentos já estão definidos no validador e terão de
  ser medidos de novo após a integração.
- O staging GitHub Pages não aplica CSP/cache; a produção deve usar Cloudflare Pages/Netlify.
