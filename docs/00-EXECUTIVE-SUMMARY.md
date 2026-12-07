# 00 — Executive summary

## Estado

**Launch-ready sem vídeo: sim** (critérios da secção 11 do AGENTS.md, com as ressalvas abaixo).
**Hero: `pending`** — produção parada externamente. Encontrámos um pacote de pré-visualização
(3,04 s, 832×480, 73 fotogramas) que o próprio produtor classifica como **não final**; foi
inventariado, validado e mostrado no harness, mas **não integrado** no site.

- Preview/staging: **https://arocha27.github.io/rui-rocha-redesign/**
- Fonte: `prototype/`; artefacto de deploy: `dist/` (gerado); offline: `exports/standalone.html`.
- Repositório: https://github.com/aRocha27/rui-rocha-redesign (staging público, `noindex`).

## O que foi feito

1. v0 dividido em `css/tokens.css`, `css/main.css`, `js/hero.js`, `js/main.js` com paridade
   medida (diferença máxima de 2 px numa captura de 1440×7614; hero idêntico pixel a pixel).
2. Imagens locais (5 originais), AVIF/WebP/JPEG a várias larguras, dimensões reais, `srcset`,
   lazy loading, poster com prioridade alta. Fontes Fraunces + Instrument Sans self-hosted
   (WOFF2, subset latino, OFL 1.1 verificada). Zero pedidos a terceiros em runtime.
3. Defeitos 1–10 da secção 3 verificados em browser e corrigidos (ver `14-QA-REPORT.md`).
   Nota: o defeito 4 (sticky + `overflow-x`) não se reproduziu em Chromium/Firefox/WebKit;
   mudámos para `overflow-x:clip` como medida correta na mesma.
4. Módulo de hero com `mode`, `video`, `sequence`, `smoothing`, `scrollLength`, leitura opcional
   de `manifest.json` e fallback silencioso para o poster.
5. `scripts/validate-hero.mjs` com estados `PENDING` (exit 0), `PREVIEW` (contrato próprio) e
   `FINAL` (contrato completo + orçamentos; exit 1 em falha).
6. Harness `prototype/hero-test.html` (não ligado ao site) com quadros sintéticos que provam
   sequência e vídeo, scrub nos dois sentidos e fallback sem ativos.
7. QA: 28 testes Playwright × 3 motores (Chromium, Firefox, WebKit) = 84 execuções verdes;
   axe sem violações serious/critical em 6 viewports; 35/35 pares de contraste conformes a
   1440 e 34/34 a 390; Lighthouse mobile 3× mediana LCP 0,90 s, CLS 0,000, TBT 0 ms;
   INP lab (proxy Event Timing) 16 ms em 3 runs.
8. SEO completo (título/descrição pt-PT, canonical, OG/Twitter, `Person` JSON-LD, robots,
   sitemap, favicons, 404 pt-PT), CSP e headers em `_headers`, CI e deploy de staging.

## Riscos e pendências do dono

- Direitos das cinco fotografias e do vídeo gerado; o pacote de vídeo declara identidade não
  condicionada e não deve ser descrito como a pessoa real sem aprovação.
- Email: não publicado (regra 3); o REST do site original expõe `postmaster@ruirocha.net`, mas
  não o usámos.
- Ano da direção na Bruker: 2011/2012 contraditório na fonte.
- Copy reescrita: precisa de aprovação (ver `06-CONTENT-STRATEGY.md`).
- Produção/DNS/analytics/versão EN: por decidir com o dono (ver `13-DECISIONS-AND-ASSUMPTIONS.md`).
- Headers personalizados não são aplicáveis no GitHub Pages; foram verificados localmente contra
  `_headers`. Cloudflare Pages continua a ser a recomendação para produção.
