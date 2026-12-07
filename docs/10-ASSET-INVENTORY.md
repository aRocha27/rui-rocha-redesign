# 10 — Asset inventory

## Imagens originais (descarregadas do site do dono, 2026-12-07)

| Slug | URL original | Ficheiro local | Dimensões reais | Bytes | Direitos |
|---|---|---|---:|---:|---|
| banner-surf-ruirocha | `https://www.ruirocha.net/wp-content/uploads/2026/12/banner-surf-ruirocha.jpg` | `prototype/assets/images/originals/banner-surf-ruirocha.jpg` | 1920×1280 | 354 879 | **desconhecidos** |
| surf-desporto | `…/surf-desporto-scaled.jpg` | `…/originals/surf-desporto-scaled.jpg` | 2560×1706 | 511 237 | **desconhecidos** |
| redes-linux | `…/redes-linux.jpg` | `…/originals/redes-linux.jpg` | 1024×768 | 75 725 | **desconhecidos** |
| bricolage | `…/bricolage.jpg` | `…/originals/bricolage.jpg` | 1688×1125 | 302 619 | **desconhecidos** |
| quimica-instrumentacao | `…/quimica-instrumentacao.jpg` | `…/originals/quimica-instrumentacao.jpg` | 480×270 | 19 131 | **desconhecidos** |

Alt text (do REST do original): «Rui Rocha a fazer surf numa onda», «Surf», «Interfaces de rede»,
«Bricolage», «Química e instrumentação científica».

Há ainda uma sexta imagem no REST, **não usada**: `ribeira-d-ilhas-banner-scaled.jpg`
(2560×1440, «Praia da Ribeira d'Ilhas, Ericeira, vista aérea»). Candidata a poster/oceano final,
mas não foi incluída sem decisão do dono.

## Derivados gerados (`prototype/assets/images/derived/`)

Pipeline `scripts/build-assets.mjs` (sharp): AVIF (q50), WebP (q78), JPEG (q78, mozjpeg),
larguras limitadas à largura da fonte (sem upscale).

| Slug | Larguras | Exemplo 1200 AVIF/WebP/JPEG |
|---|---|---|
| banner-surf-ruirocha | 480, 800, 1200, 1600, 1920 | 52 KB / 85 KB / 100 KB |
| surf-desporto | 480, 800, 1200, 1600, 2400 | 45 KB / 78 KB / 98 KB |
| redes-linux | 480, 800, 1024 | 25 KB / 44 KB / 60 KB (800) |
| bricolage | 480, 800, 1200, 1600 | 79 KB / 159 KB / 172 KB |
| quimica-instrumentacao | 480 | 15 KB / 25 KB / 23 KB — **só existe a fonte 480×270**; no desktop a figura é ampliada e fica mais mole (limitação do original, ver «O que falta») |

Poster do hero no mobile escolhe ~721 px efetivos → variante 800 AVIF **27 KB** (WebP 44 KB,
JPEG 49 KB), dentro do orçamento de 200 KB.

`derived/manifest.json` guarda dimensões e bytes de cada variante (usado no QA; não é publicado).

## Fontes (`prototype/assets/fonts/`)

| Ficheiro | Bytes | Licença |
|---|---:|---|
| `fraunces-latin-var.woff2` (300–500, opsz) | 67 304 | SIL OFL 1.1 (`OFL-Fraunces.txt`) |
| `instrument-sans-latin-var.woff2` (400–700) | 30 092 | SIL OFL 1.1 (`OFL-InstrumentSans.txt`) |

Subset latino do Google Fonts (inclui U+0000–00FF, «», —, acentos pt-PT). Sem pedidos ao Google.

## Ícones e metadados

| Ativo | Uso |
|---|---|
| `favicon.svg` | favicon principal (monograma RR, midnight/ice) |
| `favicon-32.png` | fallback 32×32 |
| `apple-touch-icon.png` | 180×180 |
| `icon-512.png` | reserva/ futuro manifest |
| `og-rui-rocha.jpg` | 1200×630, 102 KB, crop do banner |

## Hero

| Ativo | Estado |
|---|---|
| Master 4K MP4 | ausente (produção externa) |
| MP4 desktop/mobile | ausentes |
| ~450 frames WebP | ausentes |
| Poster final | ausente; usa-se o banner até chegar |
| `assets/hero/manifest.json` | ausente de propósito (validador reporta `PENDING`) |
| Pacote recebido (preview) | `prototype/assets/hero/preview/` — 3,042 s, 832×480, 73 frames; vídeo 2 960 308 B, frames 4 857 206 B, pacote 7 885 218 B (7,89 MB); **não final**, não publicado no site (o build exclui `preview/`) |

## Test harness

`prototype/assets/hero-test/` — 48 frames sintéticos 640×360, poster e MP4 de 2 s (456 KB no
total). Gerados por script, etiquetados «SYNTHETIC»; nunca são apresentados como a animação real.

## Screenshots e evidência

- `screenshots/original/` — original em 1440×900 e 390×844 + `lighthouse-original.json`.
- `screenshots/redesign/` — 37 ficheiros: 6 full-page (1920…320), 10 hero (5 progressos ×
  1440/390), 3 secções, 10 capturas v0 de referência, `contrast-1440.json`, `contrast-390.json`,
  `preview-check.json`, `lighthouse-summary.json`, `inp.json` e 3 `axe-inventory-*.json`.
- As capturas full-page colapsam o track do hero (uma viewport) durante a captura, para não
  mostrarem ~260vh de vazio; as `redesign-hero-p*` são o estado interativo real. Do p025 em diante
  o header aparece recolhido porque o auto-hide o esconde ao descer — é o comportamento real.
- As capturas v0 (`v0-*`) ficam em `redesign/` como base visual do split; não são comparáveis com
  as atuais (copy/header/citação mudaram de propósito).

## O que falta e quem decide

- Direitos das 5 fotografias (fotógrafo/stock) — dono.
- Fotografias melhores para «Para além do trabalho» — dono.
- Retrato autorizado para OG/JSON-LD — não usado (sem autorização explícita).
- Vídeo final e respetivos derivados — produtor externo; contrato em `08-MOTION-AND-HERO.md`.

## Verificado vs. inferido

Bytes, dimensões e formatos foram lidos dos ficheiros; os direitos das imagens são desconhecidos
(não é uma inferência de licença) e o aspeto «genérico» das fotografias é uma avaliação.
