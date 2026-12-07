# 14 — QA report

Data: **2026-12-07**. Regra: só entra aqui o que foi medido; o que não foi, está na secção
«Não medido».

## Ambiente

| Item | Valor |
|---|---|
| OS | EndeavourOS (Linux x86_64) |
| Node / npm | 24.19.0 / 11.17.0 |
| Playwright | 1.65.2 — Chromium 159.0.8154.6, Firefox 159.0, WebKit 27.2 |
| Lighthouse | 13.7.0 (Chromium do Playwright) |
| sharp | 0.35.6 |
| ffmpeg / ffprobe | 9.1 |
| Servidor de teste | `scripts/serve.mjs` (estático, com `_headers` e HTTP Range) |
| QA de WebKit | necessário `libicu74` + `libxml2.so.2` extraídos para o bundle nesta máquina; não é dependência do site |
| URLs | local `http://127.0.0.1:4173/`; preview `https://arocha27.github.io/rui-rocha-redesign/` |

## Build e artefactos

- `npm ci` → 83 pacotes, 0 vulnerabilidades reportadas pelo npm (não auditado em profundidade).
- `npm run build` → `dist/` (HTML+CSS+JS **10,0 KB gzip**, 156 KB de transferência total na
  primeira visita segundo o Lighthouse); `exports/standalone.html` **766,8 KB**.
- `dist/index.html` não tem `<style>` nem `<script>` inline; o único bloco inline é JSON-LD.
- Standalone aberto via `file://`: fontes carregadas, 0 imagens em falta, 0 pedidos externos,
  0 erros de consola.
- Referências com hash verificadas pelo build; faltando um ficheiro, o build falha.

## Suite Playwright

Comando (com o workaround local de WebKit):

```bash
LD_LIBRARY_PATH=/tmp/icu74root/usr/lib/x86_64-linux-gnu \
PLAYWRIGHT_SKIP_VALIDATE_HOST_REQUIREMENTS=1 npx playwright test
```

| Motor | Resultado | Tempo |
|---|---|---:|
| Chromium | **28 passed, 0 failed** | 39,2 s |
| Firefox | **28 passed, 0 failed** | 45,4 s |
| WebKit | **28 passed, 0 failed** | 1,2 min |
| Total | **84 execuções verdes** | — |

Cobertura: overflow horizontal e pedidos falhados em 1920/1440/1024/768/390/320; imagens
descodificadas; âncoras internas; 404; skip link; scrub do hero (0→1→0 e repetição no mesmo
offset); `inert` da copy; tema do header por secção; âncora instantânea; `aria-current`;
reduced motion; header móvel a 320; axe em 6 viewports; teclado; semântica; harness sintético
(sequência, vídeo, fallback).

Nota: o primeiro run completo de Chromium teve 1 falha de teste (o teste do header lia
`data-theme` antes de o JS o definir). Corrigido com um valor inicial no HTML
(`data-theme="media"`) e o teste voltou a passar; o registo fica aqui porque não escondemos
runs falhados.

## Defeitos da secção 3 — antes/depois

| # | Defeito | Verificação antes (v0 em browser) | Correção | Estado |
|---:|---|---|---|---|
| 1 | Contraste do header | nav sobre hero 2,21–2,55:1; header sobre secção clara **1,00:1** | cor por secção + scrim funcional medido | **corrigido** — mín. 5,14:1 (1440) / 5,17:1 (390) |
| 2 | Copy invisível mas interativa | `opacity:0`, `visibility:visible`, CTA focável a p=0,5 | `inert` + `visibility:hidden` > 0,35 | **corrigido** — CTA não focável, `inert` presente |
| 3 | Âncoras atravessam o hero | Chromium 9 px aos 60 ms (destino 3240); Firefox 294; WebKit 1397 | `scroll-behavior:auto` + `scroll-margin-top` | **corrigido** — salto instantâneo, destino correto |
| 4 | Sticky + overflow | não reproduzido em Chromium/Firefox/WebKit (sticky manteve-se) | `overflow-x:clip` (não cria scroll container) | **corrigido preventivamente**; sem regressão |
| 5 | `aria-current` confuso | lógica com `toggleAttribute` + set | handler único com linha de leitura a 40% | **corrigido** — exatamente 1 link ativo por secção; nenhum no hero |
| 6 | Dimensões de imagem estimadas | 1600×1067 fixos | dimensões reais por ficheiro (1920×1280, 2560×1706, 1024×768, 1688×1125, 480×270) | **corrigido** |
| 7 | Hotlinks + Google Fonts | 100% remoto | 5 imagens locais + 2 WOFF2 locais; 0 pedidos externos | **corrigido** |
| 8 | `.scrollhint` morto | regra sem uso | removido | **corrigido** |
| 9 | Mobile / 320 | «Sobre mim» escondido no nav | nav em duas linhas, 3 links visíveis | **corrigido** — sem overflow a 320 |
| 10 | Nota `.temp` | visível em produção | removida do markup/CSS | **corrigido** |

Defeito novo encontrado no QA: `.mark` tinha `aria-label` sem o texto visível «RR» →
violação axe `label-content-name-mismatch` (serious). Corrigido para
`aria-label="RR — Rui Rocha, início"`; axe voltou a 0.

## Acessibilidade

- axe-core (WCAG 2.0/2.1/2.2 A+AA), 6 viewports, Chromium/Firefox/WebKit: **0 violações**
  (0 serious, 0 critical, 0 moderate, 0 minor).
- Contraste medido no browser (fundo real, incluindo alfa e fotografia):
  - 1440×900: **35/35** pares conformes.
  - 390×844: **34/34** pares conformes.
  - v0: **9/35 falhavam**.
- Header por secção: mín. 5,14:1 (1440), 5,17:1 (390).
- Hero: h1 3,67:1 (texto grande, limiar 3), lede 8,17, CTA 16,26, citação 4,94.
- Teclado: skip link primeiro, foco visível em todos os links, sem paragens ocultas.
- Estrutura: 1 `main`, 1 `h1`, sem saltos de heading, `nav` rotulada, imagens com `alt`.
- Reduced motion: hero estático de 100svh, sem `--p`, copy visível, poster carregado.
- Sem JS: conteúdo/navegação funcionam; header sólido.

## Performance (laboratório)

Lighthouse mobile, 3 runs, mediana — build de produção:

| Métrica | Runs | Mediana | Alvo |
|---|---|---:|---:|
| LCP | 1,053 / 0,903 / 1,052 s | **1,052 s** | < 2,5 s |
| CLS | 0 / 0 / 0 | **0,000** | < 0,1 |
| TBT | 0 / 0 / 0 ms | **0 ms** | < 200 ms (proxy INP) |
| FCP | 1,053 / 0,903 / 1,052 s | **1,052 s** | — |
| SI | 1,053 / 0,903 / 1,052 s | **1,052 s** | — |
| Scores | perf/a11y/BP/SEO 1,00 | **1,00 / 1,00 / 1,00 / 1,00** | — |

INP laboratorial (Event Timing, interações sintéticas, 3 runs): **16 ms** em todas as runs
(9 eventos por run). Não é INP de campo.

Original (1 run, contexto): perf 0,99; a11y 0,94; SEO 0,92; BP 0,81; LCP 1,7 s; CLS 0; TBT 30 ms.

## Headers

### Verificação local com `_headers` aplicado (`curl -I http://127.0.0.1:4180/`)

```
HTTP/1.1 200 OK
x-content-type-options: nosniff
referrer-policy: strict-origin-when-cross-origin
permissions-policy: geolocation=(), microphone=(), camera=(), payment=(), usb=()
content-security-policy: default-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none';
  img-src 'self' data:; style-src 'self'; script-src 'self'; font-src 'self'; connect-src 'self'; object-src 'none'
cross-origin-opener-policy: same-origin
cross-origin-resource-policy: same-origin
cache-control: no-cache
```
CSS com hash: `cache-control: public, max-age=31536000, immutable` (verificado na mesma execução).

### Preview (GitHub Pages, `curl -I`)

```
HTTP/2 200
server: GitHub.com
content-type: text/html; charset=utf-8
strict-transport-security: max-age=31556952
cache-control: max-age=600
access-control-allow-origin: *
content-length: 12261
```
**Limitação:** GitHub Pages ignora `_headers`. Não há CSP/Referrer-Policy/cache imutável na URL
de staging. É por isso que a recomendação de produção continua a ser Cloudflare Pages (ou
Netlify), onde o `_headers` é aplicado. Isto é um limite do host, não do ficheiro.

## Preview (staging) — verificações

`node scripts/check-preview.mjs` → **PASS** (2026-12-07):
- 1920/1440/390/320: overflow 0, 0 imagens em falta, 1 `h1`, âncoras resolvem.
- axe em 1440 e 390: 0 violações.
- robots: uma só meta, `noindex,nofollow`; `robots.txt` Disallow.
- canonical `https://www.ruirocha.net/`; JSON-LD `Person`; `lang=pt-PT`.
- 404 devolve **404** com «Página não encontrada».
- 0 erros/warnings de consola, 0 pedidos falhados, 0 pedidos a terceiros.
- Página servida com o build stamp do HEAD no momento do deploy (`<!-- build <sha> -->`);
  o deploy final é verificado com `curl` depois de cada publicação.

## Links

`npm run check:links`:
- 13 links, 4 âncoras internas, todas resolvem.
- `https://www.ruirocha.net/` → 200.
- LinkedIn → **999** (bloqueio anti-bot): classificado **«not machine-verifiable», não «broken»**.

## Rollback (staging, testado)

`bash scripts/rollback-drill.sh` — resultado:

```
A=5ff9c9f -> B=6b24db2 -> rollback A -> restore B
preview agora serve A, depois B, depois A, depois B (poll 5 = ~30 s cada propagação)
ROLLBACK DRILL PASS
```
Prova de que o staging é reconstruível a partir de um commit anterior e que a verificação por
build stamp funciona. Produção (Cloudflare Pages) usaria *promote previous deployment*; DNS
revertido para o origin WordPress — procedimento em `12`.

## Hero

- `npm run validate:hero` → `PENDING: no hero assets present` (exit **0**).
- `npm run validate:hero:preview` → **PASS** (exit 0): 73 frames contíguos, 832×480, 3,042 s,
  2,9 MB, poster = frame 0000 com MAE **0,00**; lacunas listadas (3,04 s vs 15 s; 73 vs 450;
  832×480 vs 1920×1080; sem final só oceano; sem condicionamento de identidade; sem 4K).
- Harness em Chromium/Firefox/WebKit: sequência faz scrub e repete o mesmo estado no mesmo
  offset; vídeo procura por `currentTime`; ativos em falta mantêm o poster sem erro de página.
- Modo em produção: **`photo`**. O preview recebido **não** foi integrado.

## Screenshots

- `screenshots/original/`: 2 (1440, 390).
- `screenshots/redesign/`: 6 full-page (1920…320), hero em 5 progressos × 2 viewports
  (1440, 390), 3 secções, JSON de contraste 1440/390 e do preview — 32 ficheiros.
- Paridade do split: comparação pixel a pixel v0 vs pós-split — 1440: MAE 0,014, 2 px diferentes;
  390: MAE 0,015, 21 px; hero 0,000 em todos os progressos. Evidência: `scripts/compare-images.mjs`.

## Não medido / limitações

- Sem leitor de ecrã real (VoiceOver/NVDA) — só teclado + semântica + axe.
- Sem dispositivo iOS/macOS físico; WebKit do Playwright é proxy.
- Sem dados de campo (CrUX/RUM); INP real não medido.
- Sem teste de rede 3G real; Lighthouse simula throttling.
- Sem auditoria de segurança externa; CSP validada por comportamento e headers locais.
- GitHub Pages: sem headers personalizados, sem preview por PR.
- Direitos de imagem, email, ano e copy continuam por aprovar.
