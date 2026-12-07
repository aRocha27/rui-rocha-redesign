# 00 — Executive summary

## Estado

**Launch-ready sem vídeo: sim**, com as aprovações do dono ainda pendentes (secção final).
**Hero: `pending`** — produção externa. O pacote de pré-visualização recebido (3,04 s, 832×480,
73 fotogramas) é declarado não final pelo produtor; foi inventariado, validado e mostrado no
harness, mas **não integrado nem publicado**.

- Preview/staging: **desligado em 2026-12-07** (URL público removido; decisão 52 em `13`).
  Revisão local com `npm run serve`.
- Fonte: `prototype/`; artefacto de deploy: `dist/` (gerado); offline: `exports/standalone.html`.
- Repositório: https://github.com/aRocha27/rui-rocha-redesign (público, código apenas — sem site publicado).
- Produção/DNS: **não tocados**.

## O que foi feito

1. v0 dividido em `css/tokens.css`, `css/main.css`, `js/hero.js`, `js/main.js`; comportamento
   validado pela suite, não por comparação de pixels (as capturas históricas foram substituídas
   pelas do estado atual — ver 14).
2. Imagens locais (5 originais), AVIF/WebP/JPEG a várias larguras, dimensões reais, `srcset`,
   lazy loading, poster com prioridade alta. Fraunces + Instrument Sans self-hosted (WOFF2,
   subset latino, OFL 1.1). Zero pedidos a terceiros em runtime.
3. Defeitos 1–10 da secção 3 corrigidos. Nesta execução foi encontrada e corrigida uma
   **regressão de contraste do header** no limite entre secções a 390 px (1,00:1): o header passou
   a usar um fundo plano igual ao da secção sob ele, com scrim só sobre a fotografia. Mínimo final:
   **5,22:1** (1440) e **7,30:1** (390); limites de secção 14,71–17,76:1.
4. Módulo de hero com `mode`, `video`, `sequence`, `smoothing`, `scrollLength`, manifesto opcional
   (paths relativos ao manifesto) e fallback silencioso para o poster. O loop pára quando estável
   ou fora do ecrã; o vídeo só faz seek quando o tempo muda.
5. `scripts/validate-hero.mjs` com estados `PENDING` (exit 0), `PREVIEW` e `FINAL`; aplica
   orçamentos de poster e do MP4 mobile, não só do desktop.
6. Harness `prototype/hero-test.html` (fora do build) com quadros sintéticos; prova sequência,
   vídeo e fallback nos 3 motores.
7. Hero sem CTA (a pedido do dono): o primeiro estado é só tipografia; o segundo é a citação com
   fade-in a partir de 45%, num scrub curto (260vh totais).
8. QA: **102 execuções Playwright** (34 testes × Chromium/Firefox/WebKit); axe **0 violações de
   qualquer impacto** (6 viewports + 404 × 3 motores); contraste **42/42** (1440) e **41/41** (390);
   Lighthouse mobile 3× mediana **LCP 0,905 s, CLS 0,000, TBT 0 ms**, scores 1,00; INP lab
   (proxy) **24 ms**; preview verde, 404 aninhado, 0 terceiros.
9. Camada de motion aprovada pelo dono: header auto-hide com sombra, indicador de nav deslizante,
   entrada da fotografia do hero, quote rise, revelações únicas, réguas desenhadas, pressão/foco e
   View Transition 404↔home. O estado em repouso ficou igual (MAE 0,010/0,027). A entrada
   tipográfica do hero foi cortada por regressão de LCP.
10. SEO completo, CSP e headers em `_headers`, CI com CSP real, exit codes que falham, evidência
   commitada, deploy de staging com guarda e rollback ensaiado.

## Riscos e pendências do dono

- Direitos das cinco fotografias; o pacote de vídeo declara identidade não condicionada.
- Email não publicado (regra 1.3); só LinkedIn.
- Ano da direção na Bruker: a copy atual separa «ligado desde 2012» de «assumi a direção», sem
  inventar o ano.
- Copy reescrita e redistribuição do parágrafo original: precisa de aprovação (ver `06`).
- Produção/DNS/analytics/versão EN: por decidir (ver `13`).
- Headers personalizados não são aplicáveis no GitHub Pages; a recomendação de produção continua a
  ser Cloudflare Pages.
- Hero final: data e contrato de entrega (ver `08`); nada foi simulado como hero definitivo.
