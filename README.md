# Rui Rocha — site pessoal (redesenho)

Site estático de uma página para Rui Rocha. Substitui o protótipo v0 de ficheiro único por uma
fonte dividida (`prototype/`), um build reproduzível e QA automatizado.

- **Preview/staging:** **desligado em 2026-12-07** — o URL público foi removido (decisão 52 em
  `docs/13`). Ver o site localmente com `npm run serve`.
- **Produção:** https://www.ruirocha.net/ — **não alterada**; o WordPress original continua intacto.
- **Estado:** pronto para lançamento **sem vídeo**; hero em `mode:'photo'`. QA medido em 2026-12-07.
- **Hero:** `pending` — o vídeo final é produzido externamente. Ver `docs/08-MOTION-AND-HERO.md`.

## Começar

```bash
npm ci                  # dependências de desenvolvimento (não há runtime)
npm run build           # prototype/ -> dist/ + exports/standalone.html
npm run serve           # http://127.0.0.1:4173 (dist, com _headers)
```

`dist/` é o artefacto de deploy; `exports/standalone.html` é um ficheiro único offline
(CSS/JS/fontes/imagens inline), gerado — nunca editar à mão.

## Comandos

| Comando | O que faz |
|---|---|
| `npm run build` | build de produção (fingerprint de CSS/JS/imagens, standalone) |
| `npm run serve` | servidor estático local com `_headers` e HTTP Range |
| `npm test` | build + Playwright em Chromium, Firefox e WebKit |
| `npm run axe` | só as verificações de acessibilidade (axe) |
| `npm run lighthouse` | Lighthouse mobile ×3, mediana, verifica orçamentos |
| `npm run measure:inp` | proxy laboratorial de INP (Event Timing) |
| `npm run measure:contrast` | contraste medido no browser (precisa de servidor) |
| `npm run validate:hero` | contrato do hero; `PENDING` sem ativos finais |
| `npm run validate:hero:preview` | valida o pacote de pré-visualização recebido |
| `npm run check:links` | links externos e âncoras internas |
| `npm run check:preview` | QA contra a URL de staging |
| `npm run deploy:preview` | publica `dist/` (preview, noindex) em `gh-pages` |
| `npm run rollback:drill` | ensaio de rollback do staging (A→B→A→B) |

Para o contraste, com o build feito:

```bash
node scripts/serve.mjs --root dist --port 4173 --headers &
node scripts/measure-contrast.mjs --base http://127.0.0.1:4173/
```

## Estrutura

```
prototype/          fonte (index.html, 404.html, robots, sitemap, _headers, _redirects, hero-test.html)
  css/  js/  assets/{images,fonts,hero,hero-test}
scripts/            build, ativos, validador do hero, QA, deploy
tests/              specs Playwright
screenshots/        original/ e redesign/
exports/            standalone.html (gerado)
docs/               00–14 + brief reconstruído
.github/workflows/  CI e deploy de staging
```

## Hero (pendente)

- O módulo é `prototype/js/hero.js`; configuração em `window.HERO_CONFIG`
  (`mode`, `video`, `sequence`, `smoothing`, `scrollLength`, `manifest`).
- Sem ativos finais, `npm run validate:hero` imprime `PENDING` e sai com 0.
- Recebemos um pacote de **pré-visualização** (3,04 s, 832×480, 73 frames) que o produtor
  classifica como não final. Está em `prototype/assets/hero/preview/`, validado em modo
  `PREVIEW`, mostrado no harness e **não integrado** no site.
- `prototype/hero-test.html` (não ligado ao site, fora do build) prova os modos vídeo/sequência
  com quadros sintéticos e o fallback sem ativos.
- No manifesto, os caminhos são relativos ao próprio manifesto; o build copia o media final e
  exclui `preview/`, `master*` e `4k*` (o preview recebido não é publicado).
- Para integrar o vídeo final: copiar para `prototype/assets/hero/`, criar `manifest.json`,
  `npm run validate:hero`, mudar `mode`, repetir o QA. Não baixar orçamentos.

## QA (resumo; detalhe em `docs/14-QA-REPORT.md`)

- 34 testes Playwright × 3 motores = **102 execuções verdes** (com CSP real).
- axe: **0** violações de qualquer impacto (6 viewports + 404, 3 motores).
- Contraste **42/42** (1440) e **41/41** (390), incluindo limites de secção.
- Lighthouse mobile ×3: LCP **0,905 s**, CLS **0,000**, TBT **0 ms**, scores 1,00.
- INP lab (proxy): **24 ms**. Sem dados de campo.
- QA de staging (antes de ser desligado): 0 overflow, 0 erros, 0 terceiros, 404 simples e
  aninhado; rollback ensaiado.
- Motion: header auto-hide, indicador de nav, entrada da foto, revelações e transições; estado em
  repouso igual ao anterior (MAE 0,010/0,027); entrada tipográfica do hero cortada por LCP.

## Deploy

- **Staging: desligado.** O URL público do GitHub Pages deixou de existir (branch `gh-pages`
  apagada, site do Pages removido). `npm run deploy:preview` continua disponível, mas é uma ação
  manual e consciente: publica na internet aberta. O job de CI só corre por `workflow_dispatch`.
  Custom headers não são aplicáveis no GitHub Pages. O build de preview usa a base
  `/rui-rocha-redesign/` e `noindex`; `noindex` não torna o site privado.
- **Produção recomendada:** Cloudflare Pages (ou Netlify), com `_headers` aplicado, deploy a
  partir de tag protegida e aprovação manual. Runbook e rollback em
  `docs/12-DEVELOPMENT-ROADMAP.md`.
- Nunca alterar produção/DNS sem aprovação registada em `docs/13-DECISIONS-AND-ASSUMPTIONS.md`.

## Requisitos de ambiente

- Node 24+ (ESM), npm 11+.
- `ffmpeg`/`ffprobe` para `validate:hero` (duração/contagem de frames).
- Playwright: `npm run test:install` descarrega Chromium/Firefox/WebKit.
- No CI (Ubuntu) usar `npx playwright install --with-deps`. Nesta máquina de QA foi necessário
  acrescentar `libicu74` e `libxml2.so.2` ao bundle do WebKit; é um detalhe do host, não do site.
- Lighthouse usa o Chromium do Playwright; `CHROME_PATH` permite outro binário.

## Documentação

`docs/00-EXECUTIVE-SUMMARY.md` … `docs/14-QA-REPORT.md`, mais `docs/brief.md` (reconstruído — o
brief original do site não existia no repositório). Começar por `00`, `08` (hero) e `14` (QA).

## Aprovações pendentes do dono

Copy reescrita, email, ano da direção na Bruker, direitos das imagens, analytics, versão EN,
CMS, e o contrato/data do vídeo final. Lista completa em
`docs/13-DECISIONS-AND-ASSUMPTIONS.md`.
