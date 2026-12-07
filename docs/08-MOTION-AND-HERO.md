# 08 — Motion and hero

## Sistema de motion

Durações: 90 ms (pressão), 160 ms (hover/foco), 240 ms (estado), 480 ms (revelação),
900 ms (entrada da fotografia); atraso de 60 ms entre irmãos. Curvas: `--e-out`
`cubic-bezier(.22,1,.36,1)`, `--e-state` `cubic-bezier(.4,0,.2,1)`, `--e-press`
`cubic-bezier(.34,1.56,.64,1)`. Tudo em `tokens.css`; só transform/opacity/clip-path.

Entradas: a fotografia do hero assenta de opacidade .65 para 1 (900 ms) e o header faz fade-in
(240 ms); as secções revelam uma vez (imagem + texto em três passos de 60 ms), as réguas
desenham-se, o contacto e o rodapé entram; o indicador da nav desliza; o 404↔home usa View
Transitions com fallback instantâneo. A entrada tipográfica do hero foi cortada: fazia o LCP
subir de 0,90 s para ~1,05 s. O scrub usa o lerp existente (0,12), não uma curva CSS.

## Princípio

Uma única ação orquestrada: o hero controlado por scroll. Tudo o resto é estático ou uma
revelação discreta. Sem autoplay, sem vídeo a tocar sozinho, sem movimento decorativo.

## Interface do módulo (`prototype/js/hero.js`)

```js
window.HERO_CONFIG = {
  mode: 'photo',            // 'photo' | 'video' | 'sequence'
  manifest: null,           // caminho opcional para assets/hero/manifest.json
  scrollLength: 160,        // vh de scroll depois do primeiro viewport (track total 260vh)
  smoothing: 0.12,          // easing do progresso (0–1)
  video: { desktop: 'assets/hero/hero-desktop.mp4', mobile: 'assets/hero/hero-mobile.mp4' },
  sequence: { count: 450, pattern: 'assets/hero/frames/f_%04d.webp' }
};
```

- `photo`: poster + push-in/deriva lentos. **Modo atual em produção.**
- `video`: `<video muted playsinline preload=auto>`; `currentTime = progresso × duração` num
  único `requestAnimationFrame`.
- `sequence`: `<canvas>` + frames WebP carregados à medida (só volta a desenhar quando o índice
  muda); `sequence.frames` (array) permite fontes geradas/sintéticas no harness.
- `manifest`: se definido, é carregado antes de montar; ausência/invalidez → fallback silencioso
  para o poster, sem erro de consola. Os caminhos dentro do manifesto são **relativos ao próprio
  manifesto** (ex.: `hero-desktop.mp4` → `assets/hero/hero-desktop.mp4`); caminhos já resolvidos
  (`assets/…`, `/…`, URL absoluto) ficam como estão.
- Reduced motion: não monta vídeo/sequência, não fixa, não faz scrub; o poster fica estático.
- O track do hero é `100svh + var(--hero-scroll)`; o palco é `position:sticky` (só com JS).
- O loop de animação pára quando o progresso estabiliza e quando o hero sai do viewport
  (`IntersectionObserver`); ao voltar, salta para o estado correto em vez de animar a partir de um
  estado antigo. Em modo vídeo só há seek quando o tempo muda mais de 1/60 s.
- O progresso divide pelo afastamento real do palco (`hero.offsetHeight - stage.offsetHeight`),
  não por `innerHeight`, que no iOS muda com a barra de URL.
- A citação final começa a 45% do progresso (legível a ~59%), sobe 12 px e faz fade-in; não há
  um terço de scroll sem conteúdo. O hero não tem CTA: o primeiro estado é tipografia e o segundo
  é a citação.

## Manifesto previsto (contrato)

`prototype/assets/hero/manifest.json` — ainda **não existe** (hero pendente). Esquema:

```json
{
  "version": 1,
  "mode": "video",
  "duration": 15,
  "scrollLength": 160,
  "poster": "poster.webp",
  "video": { "desktop": "hero-desktop.mp4", "mobile": "hero-mobile.mp4", "frames": 450 },
  "sequence": { "count": 450, "pattern": "frames/f_%04d.webp", "width": 1920, "height": 1080 },
  "dimensions": { "desktop": "1920x1080", "mobile": "1280x720" },
  "beats": [
    { "id": "paddle",    "start": 0.00, "end": 0.20, "label": "Remada, swell a formar-se" },
    { "id": "popup",     "start": 0.20, "end": 0.40, "label": "Pop-up e posição de pé" },
    { "id": "ride",      "start": 0.40, "end": 0.65, "label": "Travessia para a esquerda" },
    { "id": "climb",     "start": 0.65, "end": 0.85, "label": "Subida para a lip" },
    { "id": "aerial",    "start": 0.85, "end": 0.95, "label": "Aerial kick-out" },
    { "id": "ocean",     "start": 0.95, "end": 1.00, "label": "Só oceano" }
  ]
}
```

As transições tipográficas devem ler `beats` (dados), não constantes no JS. O `hero.js` atual
expõe o progresso; a ligação das `beats` à copy fica para a integração final do vídeo.

## Ativos esperados (contrato de entrega)

| Ativo | Requisito |
|---|---|
| Master 4K MP4 | arquivo, **nunca** publicado |
| MP4 desktop | 1920×1080 ou maior, ~15 s, H.264 + faststart, ≤ 12 MB |
| MP4 mobile | 1280×720 (ou vertical equivalente), ≤ 6 MB |
| Sequência WebP | ~450 frames 1920×1080, `f_0000…f_0449`, contíguos, ≤ 25 MB total, ≤ 120 KB/frame |
| Poster | primeiro fotograma exato, ≤ 300 KB; versão mobile ≤ 200 KB |
| Keyframes | 11 stills do brief |
| Imagem final | oceano sem surfista, compatível com o fundo `.about` |
| `manifest.json` | esquema acima, com `beats`; caminhos relativos ao manifesto |

## Recomendação de entrega (hipótese a validar)

- **Mobile:** MP4 com scrub. 450 frames WebP são demasiado pesados; os 73 frames do preview já
  custam 4,86 MB.
- **Desktop:** MP4 **ou** sequência, decidido após medir decode/seek. Se sequência, carregar
  progressivamente à volta da janela de progresso.
- Scrub reverso fluido exige GOP curto/keyframes frequentes; confirmar com o produtor.
- A metade esquerda inicial e o último frame devem casar com o gradiente CSS e com o fundo
  `--atlantic` da secção seguinte, sem costura.

## Estado real dos ativos (2026-12-07)

Encontrámos o pacote `rui-rocha-hero/` (218 MB, fonte fora do git) e copiámos apenas uma
amostra para `prototype/assets/hero/preview/`:

- `video/hero-preview-3s.mp4` — 3,042 s, 832×480, 24 fps, 73 frames, H.264, 2 960 308 B, sem áudio.
- `images/poster.webp` — 832×480, igual ao frame 0000 (MAE 0,00).
- `frames/frame-0000…0072.webp` — 73 frames, 4 857 206 B (4,86 MB).
- Pacote total copiado: 7 885 218 B (7,89 MB).
- `received-manifest.json` — o manifesto original.

O próprio pacote declara: **não é o hero final**; o surfista nunca sai do enquadramento, a
sequência começa numa fotografia em vez de a remar, a identidade não foi condicionada, e não há
4K/1080p/450 frames. Foi validado em modo `PREVIEW` e **não integrado**. O site continua em
`mode:'photo'`.

## Validador (`scripts/validate-hero.mjs`)

- `npm run validate:hero` → contrato final em `prototype/assets/hero/`.
  Sem manifesto/ativos ⇒ imprime `PENDING` e sai com **0** (CI verde enquanto o vídeo é externo).
- `npm run validate:hero:preview` → valida o pacote recebido; sai 0 se internamente consistente
  e lista as lacunas face ao contrato final.
- Verifica: esquema, existência de ficheiros, duração ≈ 15 s, contagem de frames, dimensões por
  breakpoint, orçamentos (desktop ≤12 MB, **mobile ≤6 MB**, **poster ≤300 KB**), poster vs.
  primeiro frame (MAE ≤ 6), numeração contígua.
- Falha com exit 1 e relatório legível se os ativos finais existirem mas violarem o contrato.

## Harness (`prototype/hero-test.html`, fora do build)

- `?mode=photo|sequence|video|missing-sequence|missing-video`.
- Quadros sintéticos gerados por script (gradientes + marcador), **nunca** apresentados como a
  animação de surf; etiquetados como sintéticos na página.
- Prova: sequência desenha e faz scrub nos dois sentidos; vídeo procura por `currentTime`;
  fallback mantém o poster. Testado em Chromium/Firefox/WebKit (`tests/harness.spec.mjs`).
- Inclui o clipe recebido num `<video controls>` separado, rotulado «não é o hero final».

## Integração final (quando os ativos chegarem)

1. Copiar ativos para `prototype/assets/hero/`, com `manifest.json`. O build copia-os para `dist/`
   e exclui `preview/`, `master*` e `4k*`; o 4K nunca é publicado.
2. `npm run validate:hero` (tem de passar; não baixar orçamentos).
3. Pôr `manifest: 'assets/hero/manifest.json'` e `mode:'video'` (ou `sequence`) em `hero.js`.
4. Repetir o QA completo, incluindo scroll forward/reverse e reduced motion, em desktop e mobile.
5. Atualizar `14-QA-REPORT.md`; abrir PR e preview.

## Dívida de motion

A dívida anterior (loop `rAF` sempre ativo, seek do vídeo em todos os frames, progresso por
`innerHeight`) foi fechada nesta execução: ver «Interface do módulo». Continua por medir o jank a
60 fps num perfil móvel mid-range com frame timing real; o INP laboratorial é 24 ms, mas não
substitui essa medição (registado em `14` como não medido).
