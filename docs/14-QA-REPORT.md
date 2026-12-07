# 14 — QA report

Data: **2026-12-07** (Europe/Berlin). Regra: só entra aqui o que foi medido nesta execução ou
ficou persistido como artefacto. Números de laboratório não são dados de campo.

## Ambiente

| Item | Valor |
|---|---|
| Estado do staging | público desligado em 2026-12-07; QA abaixo correu localmente em `dist` |
| OS | EndeavourOS (Linux x86_64) |
| Node / npm | 24.19.0 / 11.17.0 |
| Playwright | 1.65.2 — Chromium 159.0.8154.6, Firefox 159.0, WebKit build 2388 |
| Lighthouse | 13.7.0 (Chromium do Playwright) |
| sharp / ffmpeg | 0.35.6 / 9.1 |
| Servidor local | `scripts/serve.mjs --root dist --headers` (CSP e cache aplicados) |
| URLs | local `http://127.0.0.1:4173/` (é a única URL; o preview público foi desligado) |
| Nota de host | WebKit local precisou de `libicu74` + `libxml2.so.2` extraídos; é ambiente de QA, não dependência do site |

## Comandos e resultados desta execução

| Comando | Resultado |
|---|---|
| `npm run build` | `dist/` 4,8 MB; `exports/standalone.html` **775,8 KB**; HTML+CSS+JS **12,2 KB gzip** (12 525 B) |
| `npx playwright test` (3 motores) | **102 passed, 0 failed** — 34 testes × 3 motores, 3,3 min |
| `node scripts/measure-contrast.mjs` | **42/42** pares conformes a 1440×900; **41/41** a 390×844 |
| `npm run lighthouse` | LCP **0,905 s** (mediana de 3), CLS **0,000**, TBT **0 ms**, scores 1,00 |
| `npm run measure:inp` | proxy laboratorial INP: **24 ms** (mediana dos máximos; runs 16/24/24) |
| `npm run validate:hero` | **PENDING** (sem ativos finais), exit **0** |
| `npm run validate:hero:preview` | **PASS**, exit **0** (pacote recebido; lacunas listadas) |
| `npm run check:links` | 13 links, 2 externos, 4 âncoras; `ruirocha.net` 200; LinkedIn 999 (não verificável por bots) |
| `node scripts/check-preview.mjs <URL>` | **PASS** — 4 viewports, 0 overflow, 0 erros, 0 terceiros, 404 aninhado, axe 0 |
| `npm run deploy:preview` | `gh-pages` atualizado; preview sem `noindex` ausente (ver abaixo) |

Nota de execução: houve duas corridas Playwright inválidas por sobreposição de runs (duas suites a
partilhar o mesmo `webServer`, que foi terminado a meio). Não são regressões do site; a corrida
limpa final é a que conta. A falha de alvos de toque em Firefox foi real e está corrigida (ver
«Defeitos novos»).

## Build e artefactos

- `dist/index.html` não tem `<style>` nem `<script>` inline; o único bloco inline é o JSON-LD.
- Todas as imagens e as duas fontes são locais; **0 pedidos a terceiros** no laboratório e no preview.
- `dist` pesa 4,8 MB (inclui as 5 fotografias em AVIF/WebP/JPEG a várias larguras e o poster).
- Orçamento HTML+CSS+JS: **12,2 KB gzip** contra 60 KB.
- `exports/standalone.html` (775,8 KB) é gerado: CSS, JS, fontes e imagens inline.
- O build copia o hero final quando existir, mas exclui `preview/`, `master*` e `4k*`; hoje
  `dist/assets/hero/` está vazio, como deve estar em modo `photo`.
- O build falha se uma referência de `index.html` ou `404.html` apontar para um ficheiro ausente.

## Suite Playwright

34 testes × 3 motores = **102 execuções verdes**. A suite corre contra `dist` servido com os headers
de produção (`--headers`), por isso o CSP real é exercitado.

Cobertura adicional: auto-hide do header (recolhe a descer, volta a subir e com foco), indicador
de nav deslizante, revelações e reduzir-movimento. Cobertura base: overflow do documento e das caixas de texto em 1920/1440/1024/768/390/320; pedidos
falhados, erros/warnings de consola e terceiros; imagens descodificadas; âncoras internas; 404
simples e aninhado (estilo e links dentro do site); skip link; scrub do hero 0→1→0 e repetição no
mesmo offset; `inert` da copy; tema e contraste do header no limite entre secções; âncora
instantânea; `aria-current`; reduced motion; header móvel a 320; alvos de toque ≥44 px; axe em 6
viewports e no 404; teclado; semântica; harness sintético (sequência, vídeo, fallback).

## Defeitos da secção 3 — estado

Os valores «antes» do v0 que se seguem foram obtidos numa auditoria anterior e **não ficaram
persistidos**; são registados como observação, não como medição reproduzível. O estado «depois» é
medido nesta execução.

| # | Defeito | Antes (observação) | Correção | Estado |
|---:|---|---|---|---|
| 1 | Contraste do header | header sobre a secção clara ~1,00:1; nav sobre o hero 2,2:1 | fundo plano igual ao da secção + scrim funcional; **regressão encontrada nesta execução** (header de duas linhas a 390: 1,00:1) e corrigida | **corrigido** — mínimo **5,22:1** (1440) / **7,30:1** (390); limite de secção **14,71:1** (beyond) / **17,76:1** (contacto) |
| 2 | Copy invisível mas interativa | CTA do v0 focável a p=0,5 | `inert` + `visibility:hidden` > 0,35 | **corrigido** — teste em 3 motores (a copy não tem controlos) |
| 3 | Âncoras atravessam o hero | salto suave atravessava ~360vh | `scroll-behavior` removido; `scroll-margin-top` | **corrigido** — teste `scrollY > 1500` imediatamente após o clique |
| 4 | Sticky + overflow | não reproduzido em Chromium/Firefox/WebKit | `overflow-x:hidden` removido; `clip` onde suportado; teste de caixas | **corrigido preventivamente**; sem overflow medido |
| 5 | `aria-current` confuso | lógica com acumulação | handler único, linha de leitura a 40% | **corrigido** — exatamente 1 link ativo por secção |
| 6 | Dimensões estimadas | 1600×1067 fixos | dimensões reais por ficheiro | **corrigido** — 1920×1280, 2560×1706, 1024×768, 1688×1125, 480×270 |
| 7 | Hotlinks + Google Fonts | 100% remoto | 5 imagens locais, 2 WOFF2 locais | **corrigido** — 0 terceiros medido |
| 8 | `.scrollhint` morto | regra sem uso | removido | **corrigido** |
| 9 | Mobile / 320 | «Sobre mim» escondido | nav em duas linhas; alvos ≥44 px | **corrigido** — 3 links visíveis a 320, sem overflow |
| 10 | Nota `.temp` | visível em produção | removida do markup/CSS | **corrigido** |

## Defeitos novos encontrados e corrigidos nesta execução

1. **Header ilegível no limite entre secções (390 px).** Com o header de duas linhas (99 px), o
   tema mudava quando a secção clara tocava o fundo do header, mas o texto ainda estava sobre a
   secção anterior: 8 pares a **1,00:1** e nav sobre a fotografia a **3,79–3,98:1**. Corrigido com
   fundo plano copiado da secção sob o header (transparente + scrim sobre o hero), scrim móvel mais
   forte e sem transição de cor que atravesse tons intermédios. Medido: 0 falhas em 43/42 pares,
   incluindo alvos `*-edge` criados para o efeito.
2. **Alvos de toque <44 px.** `.nav a` inline media 40 px e `.contact a` 41,2 px apesar de o doc 04
   prometer 44 px. `display:inline-block` + padding; teste novo garante ≥44 px nos três motores.
3. **Hero com 33% de scroll morto.** A copy desaparecia a 0,385 e a citação só aparecia a 0,72;
   passou a 0,45 (legível a ~0,59) e o track encurtou de 360vh para 260vh. Copy do hero
   redistribuída (ver 06).
4. **404 frágil.** URLs relativas davam 404 sem estilo em caminhos aninhados; links `/` saíam do
   staging; sem `h1`/skip link. Corrigido com base injetada no build, `h1`, skip link e testes de
   404 aninhado (preview e local).
5. **Integração do hero por falhar em silêncio.** O manifesto previa caminhos relativos ao próprio
   manifesto, mas o `hero.js` usava-os na raiz; o build só copiava `manifest.json`; o validador
   declarava orçamentos de poster/mobile que nunca verificava. Corrigido: paths resolvidos, build
   copia o media final (exclui preview/4K), validador aplica os orçamentos.
6. **Custo contínuo do hero.** O loop `rAF` corria sempre e o vídeo fazia `currentTime` em todos os
   frames; o progresso usava `innerHeight` em vez da altura do palco. Corrigido: loop para quando
   estável/fora do ecrã, seeks limitados a 1/60 s, progresso pela altura do palco.
7. **Headers de cache.** Fontes e hero não têm hash e estavam `immutable` por 1 ano; passaram a
   7 dias (o CSS/JS/imagens com hash continuam `immutable` a 1 ano).
8. **Gate de QA que não falhava.** `measure-contrast` e `measure-inp` saíam sempre 0; a suite
   Playwright não corria sob CSP. Corrigido: ambos saem 1 acima do limite, a suite usa `--headers`,
   e o JSON de contraste é artefacto de CI.
9. **Deploy de staging sem guarda nem token em CI.** O script passou a recusar origens que não
   sejam o repositório de staging e a autenticar o push em CI com `GITHUB_TOKEN`.
10. **Pedido do dono (2026-12-07): CTA do hero e duração do scrub.** O botão «Saber mais» foi
    removido do hero (o primeiro estado é tipografia; o segundo é a citação); o track passou de
    360vh para 260vh (`scrollLength` 160); a citação começa a 45%. O 404 mantém «Voltar ao início».
    Não foi inventado um frame final «só oceano»: isso pertence ao vídeo, ainda pendente.
11. **Artefactos de screenshot enganadores.** As capturas full-page mostravam ~260vh de vazio do
    track do hero e as capturas de secção incluíam o header fixo a meio. O harness colapsa o track
    e esconde o header só durante a captura de secção; o estado interativo continua nas capturas
    `hero-p*`.

## Camada de motion (pedido do dono, aprovado «all»)

- Sistema único em `tokens.css`: 90/160/240/480/900 ms, atraso 60 ms; `--e-out`, `--e-state`,
  `--e-press`. Só transform/opacity/clip-path; zero animação de layout.
- Implementado: header auto-hide com sombra suave, indicador de nav deslizante, entrada da
  fotografia do hero, quote rise + parallax, revelação única das linhas (imagem + três passos de
  texto), réguas desenhadas, contacto/rodapé, pressão/foco e View Transition 404↔home.
- **Entrada tipográfica do hero cortada:** a animação do h1/pre/lede fazia o LCP subir para
  ~1,05 s. Ficou a entrada da fotografia (900 ms) + header; o h1 fica estável.
- Estado em repouso comparado com o build anterior: **MAE 0,010** (1440×5274) e **0,027**
  (390×4746), mesmas dimensões; 2 205 e 1 400 pixels acima da tolerância 8 (0,03–0,08%).
- Testes novos: auto-hide (recolhe a descer, volta a subir, não recolhe com reduced motion),
  indicador de nav, conteúdo visível com reduced motion. Firefox exigiu `visibility:hidden` no
  texto ainda não revelado, senão o axe sinalizava contraste 1,03 no texto invisível.

## Acessibilidade

- **axe-core** (WCAG 2.0/2.1/2.2 A+AA), 6 viewports + 404, nos 3 motores: **0 violações de qualquer
  impacto** (21 análises). Evidência: `screenshots/redesign/axe-inventory-{chromium,firefox,webkit}.json`.
- **Contraste medido no browser** (fundo real, incluindo alfa e fotografia):
  - 1440×900: **42/42** pares; mínimo do header **5,22:1**; h1 **6,92:1**; lede 8,16; citação 4,94.
  - 390×844: **41/41** pares; mínimo do header **7,30:1**; h1 **10,48:1**; lede 6,37; citação 8,13.
  - Limites de secção: 14,71:1 (sobre `.beyond`) e 17,76:1 (sobre `.contacto`).
- **Teclado:** skip link primeiro, foco visível em todos os links, sem paragens ocultas.
- **Estrutura:** 1 `main`, 1 `h1`, hierarquia h2/h3 sem saltos, `nav` rotulada, imagens com `alt`.
- **Alvos de toque:** ≥44 px em nav e link de contacto (testado a 390); o CTA do 404 mede 58 px.
- **Reduced motion:** hero estático de 100svh, sem pinning, sem `--p`, copy visível, poster carregado.
- **Sem JS:** conteúdo e navegação funcionam; header sólido midnight.
- **Zoom 200%:** não testado com ferramenta dedicada; a ausência de overflow foi medida em 320 px.

## Performance (laboratório)

Lighthouse mobile, 3 runs, mediana — build de produção local:

| Métrica | Runs | Mediana | Alvo |
|---|---|---:|---:|
| LCP | 1,072 / 0,902 / 0,905 s | **0,905 s** | < 2,5 s |
| CLS | 0 / 0 / 0 | **0,000** | < 0,1 |
| TBT | 0 / 0 / 0 ms | **0 ms** | < 200 ms (proxy de INP) |
| FCP | 1,072 / 0,902 / 0,905 s | **0,905 s** | — |
| SI | 1,072 / 0,902 / 0,905 s | **0,905 s** | — |
| Scores | perf/a11y/BP/SEO 1,00 | **1,00 / 1,00 / 1,00 / 1,00** | — |

- Peso total da visita no Lighthouse: **263 975 B (258 KiB)**; CSS não usado: 0.
- INP laboratorial (Event Timing, interações sintéticas, 3 runs): máximos **16 / 24 / 24 ms**,
  mediana dos máximos **24 ms**. Não é INP de campo.
- Evidência: `screenshots/redesign/lighthouse-summary.json`, `screenshots/redesign/inp.json`.
- Original (1 run, mobile, 2026-12-07): performance **0,91**, acessibilidade 0,94, best-practices
  0,81, SEO 0,92; LCP **2,818 s**, CLS 0, TBT **226 ms**. Evidência em
  `screenshots/original/lighthouse-original.json`. Runs isolados de um site externo variam.

## Headers

Verificado localmente com `_headers` aplicado (`curl -I http://127.0.0.1:4180/`):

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

Preview (GitHub Pages, `curl -I`): `HTTP/2 200`, `server: GitHub.com`, HSTS
`max-age=31556952`, `cache-control: max-age=600`; **sem CSP/Referrer-Policy/Permissions-Policy**.
O GitHub Pages ignora `_headers`. É um limite do host de staging; a recomendação de produção
continua a ser Cloudflare Pages (ou Netlify), onde o ficheiro é aplicado.

## Preview (staging) — **desligado**

O staging público do GitHub Pages foi **removido em 2026-12-07** a pedido do dono (decisão 52 em
`13`): branch `gh-pages` apagada, site do Pages removido, deploy passou a manual por
`workflow_dispatch`. Verificado: `https://arocha27.github.io/rui-rocha-redesign/` → **404**;
produção `https://www.ruirocha.net/` → **200**. Os resultados abaixo são o registo da última
verificação **enquanto o preview existia** (2026-12-07T08:35Z e o último run da camada de motion);
não há preview público desde então.

`node scripts/check-preview.mjs https://arocha27.github.io/rui-rocha-redesign/` → **PASS**
(2026-12-07T08:35Z):

- 1920/1440/390/320: overflow 0, 0 imagens em falta, 1 `h1`, âncoras resolvem, fontes carregadas.
- axe em 1440 e 390: 0 violações.
- `noindex,nofollow` + `robots.txt` com `Disallow: /`; canonical e JSON-LD `Person` presentes.
- 404 simples e **404 aninhado** (`/a/b/c`) devolvem 404, com estilo e sem links fora do site.
- 0 erros/warnings de consola, 0 pedidos falhados, 0 terceiros.
- Build stamp verificado: o preview foi validado com `<!-- build a0fd237 ... -->` e o deploy final
  é verificado por `curl` depois da publicação (o commit seguinte é só documentação/evidência).

## Links

`npm run check:links`:
- 13 links, 2 externos, 4 âncoras internas; todas resolvem.
- `https://www.ruirocha.net/` → **200**.
- LinkedIn → **999** (bloqueio anti-bot): classificado **«not machine-verifiable»**, não «broken».

## Rollback (staging)

`bash scripts/rollback-drill.sh` — resultado desta execução (2026-12-07):

```
A=5923ccc -> B=31e005c -> rollback 5923ccc -> restore 31e005c
preview now serving 5923ccc (poll 5), 31e005c (poll 5), 5923ccc (poll 5), 31e005c (poll 5)
ROLLBACK DRILL PASS: 5923ccc -> 31e005c -> 5923ccc -> 31e005c
```

Prova que o staging é reconstruível a partir de um commit anterior e que o build stamp é
verificável. Produção (Cloudflare Pages) usaria *promote previous deployment*; DNS revertido para
o origin WordPress — procedimento em `12`.

## Hero

- `npm run validate:hero` → `PENDING: no hero assets present`, exit **0**.
- `npm run validate:hero:preview` → **PASS**, exit **0**: 73 frames contíguos, 832×480, 3,042 s,
  2,9 MB de vídeo, 4,86 MB de frames, poster = frame 0000 com MAE **0,00**.
- Lacunas declaradas pelo produtor: 3,04 s vs 15 s; 73 vs ~450 frames; 832×480 vs 1920×1080;
  sem final só oceano; sem condicionamento de identidade; sem master 4K/derivados.
- Harness em 3 motores: sequência faz scrub e repete o estado no mesmo offset; vídeo procura por
  `currentTime` com throttle; ativos em falta mantêm o poster sem erro de página.
- Modo em produção: **`photo`**. O preview recebido **não** é publicado (o build exclui `preview/`).

## Screenshots e evidência

- `screenshots/redesign/`: 37 ficheiros — 6 full-page (1920…320), 10 hero (5 progressos × 1440/390;
  do p025 em diante o header está recolhido pelo auto-hide, como no browser), 3 secções, 10 capturas
  v0 de referência, 2 JSON de contraste, `preview-check.json`, `lighthouse-summary.json`, `inp.json`
  e 3 `axe-inventory-*.json`.
- `screenshots/original/`: 2 capturas (1440, 390) + `lighthouse-original.json`.
- As capturas full-page usam o track do hero colapsado (uma viewport) para não mostrar ~260vh de
  vazio; as capturas `redesign-hero-p*` mostram o estado interativo real.
- As capturas v0 ficam em `redesign/` como base visual do split; não são o site atual e não são
  comparáveis com as capturas atuais (copy, header e citação mudaram por decisão registada em 13).

## Não medido / limitações

- **60 fps / jank num perfil móvel mid-range:** não medido com frame timing real; o loop do hero
  pára quando estável/fora do ecrã e o INP lab ficou em 24 ms, mas isso não substitui uma medição
  de frames.
- Sem leitor de ecrã real (VoiceOver/NVDA); teclado + semântica + axe não o substituem.
- Sem dispositivo iOS/macOS físico; WebKit do Playwright é um proxy.
- Sem dados de campo (CrUX/RUM); LCP/CLS/INP são de laboratório.
- Sem teste de rede 3G real; Lighthouse simula throttling.
- Sem auditoria de segurança externa; CSP validada por comportamento e headers locais.
- GitHub Pages não aplica headers personalizados nem previews por PR.
- Direitos das imagens, email, ano da direção e copy continuam por aprovar (ver 13).
