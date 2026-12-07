# 08 — Motion and hero

## Princípio

Uma única ação orquestrada: o hero controlado por scroll. Tudo o resto é estático ou uma
revelação discreta. Sem autoplay, sem vídeo a tocar sozinho, sem movimento decorativo.

## Interface do módulo (`prototype/js/hero.js`)

```js
window.HERO_CONFIG = {
  mode: 'photo',            // 'photo' | 'video' | 'sequence'
  manifest: null,           // caminho opcional para assets/hero/manifest.json
  scrollLength: 260,        // vh de scroll depois do primeiro viewport (track total 360vh)
  smoothing: 0.12,          // easing do progresso (0–1)
  video: { desktop: 'assets/hero/hero-desktop.mp4', mobile: 'assets/hero/hero-mobile.mp4' },
  sequence: { count: 450, pattern: 'assets/hero/frames/f_%04d.webp' }
};
```

- `photo`: poster + push-in/deriva lentos. **Modo atual em produção.**
- `video`: `<video muted playsinline preload=auto>`; `currentTime = progresso × duração` num
  único `requestAnimationFrame`.
- `sequence`: `<canvas>` + frames WebP carregados à medida; `sequence.frames` (array) permite
  fontes geradas/sintéticas no harness.
- `manifest`: se definido, é carregado antes de montar; ausência/invalidez → fallback silencioso
  para o poster, sem erro de consola.
- Reduced motion: não monta vídeo/sequência, não fixa, não faz scrub; o poster fica estático.
- O track do hero é `100svh + var(--hero-scroll)`; o palco é `position:sticky` (só com JS).

## Manifesto previsto (contrato)

`prototype/assets/hero/manifest.json` — ainda **não existe** (hero pendente). Esquema:

```json
{
  "version": 1,
  "mode": "video",
  "duration": 15,
  "scrollLength": 260,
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
| `manifest.json` | esquema acima, com `beats` |

## Recomendação de entrega (hipótese a validar)

- **Mobile:** MP4 com scrub. 450 frames WebP são demasiado pesados; o preview de 73 frames já
  custa 4,7 MB.
- **Desktop:** MP4 **ou** sequência, decidido após medir decode/seek. Se sequência, carregar
  progressivamente à volta da janela de progresso.
- Scrub reverso fluido exige GOP curto/keyframes frequentes; confirmar com o produtor.
- A metade esquerda inicial e o último frame devem casar com o gradiente CSS e com o fundo
  `--atlantic` da secção seguinte, sem costura.

## Estado real dos ativos (2026-12-07)

Encontrámos o pacote `rui-rocha-hero/` (218 MB, fonte fora do git) e copiámos apenas uma
amostra para `prototype/assets/hero/preview/`:

- `video/hero-preview-3s.mp4` — 3,042 s, 832×480, 24 fps, 73 frames, H.264, 2,9 MB, sem áudio.
- `images/poster.webp` — 832×480, igual ao frame 0000 (MAE 0,00).
- `frames/frame-0000…0072.webp` — 73 frames, 4,7 MB.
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
  breakpoint, orçamentos, poster vs. primeiro frame (MAE ≤ 6), numeração contígua.
- Falha com exit 1 e relatório legível se os ativos finais existirem mas violarem o contrato.

## Harness (`prototype/hero-test.html`, fora do build)

- `?mode=photo|sequence|video|missing-sequence|missing-video`.
- Quadros sintéticos gerados por script (gradientes + marcador), **nunca** apresentados como a
  animação de surf; etiquetados como sintéticos na página.
- Prova: sequência desenha e faz scrub nos dois sentidos; vídeo procura por `currentTime`;
  fallback mantém o poster. Testado em Chromium/Firefox/WebKit (`tests/harness.spec.mjs`).
- Inclui o clipe recebido num `<video controls>` separado, rotulado «não é o hero final».

## Integração final (quando os ativos chegarem)

1. Copiar ativos para `prototype/assets/hero/`, com `manifest.json`.
2. `npm run validate:hero` (tem de passar; não baixar orçamentos).
3. Pôr `manifest: 'assets/hero/manifest.json'` e `mode:'video'` (ou `sequence`) em `hero.js`.
4. Repetir o QA completo, incluindo scroll forward/reverse e reduced motion, em desktop e mobile.
5. Atualizar `14-QA-REPORT.md`; abrir PR e preview.

## Dívida de motion registada

- O loop `requestAnimationFrame` do hero corre continuamente enquanto a página está aberta, mesmo
  fora do ecrã. É barato (uma leitura de layout + uma escrita por frame), mas não está otimizado
  para parar quando o hero sai do viewport ou o documento está oculto. `shortcut: loop sempre
  ativo; parar com IntersectionObserver/visibilitychange quando houver medição de CPU que o
  justifique.` (A skill `optimize-web-animations` recomenda essa paragem.)
