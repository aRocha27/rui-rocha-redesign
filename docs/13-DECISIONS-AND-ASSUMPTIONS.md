# 13 — Decisions and assumptions

Registo cronológico (2026-12-07). «Fallback» = decisão tomada por não haver resposta do dono,
conforme a regra 10 do AGENTS.md.

## Brief e âmbito

1. **`docs/brief.md` não existia.** Reconstruído a partir de `AGENTS.md`, `README.md` e do brief
   de produção do hero encontrado em `~/Transferências/rui-rocha-scroll-hero-workspace/AGENTS.md`.
   O brief do site em si não foi recuperado; o âmbito segue o AGENTS.md. Registado no topo de
   `brief.md`. Sem isto, não havia fonte para a narrativa do hero.

## Defeitos e design

2. **Âncoras internas: salto instantâneo.** Removido `scroll-behavior:smooth`; `scroll-margin-top`
   impede que o título fique sob o header. Motivo: 360svh de hero tornavam o scroll suave
   desorientador (medido: em Chromium ainda estava em 9 px aos 60 ms, destino 3240 px).
3. **Header por secção** (`data-theme`) com scrim funcional apenas sobre a fotografia. O scrim é
   um controlo de contraste (WCAG 1.4.3), não um «gradient wash» decorativo; foi medido.
4. **`overflow-x:clip`** substitui `overflow-x:hidden`. O defeito 4 não se reproduziu em
   Chromium/Firefox/WebKit (sticky manteve-se); a mudança é preventiva e documentada como tal.
5. **Mobile: duas linhas de navegação** em vez de esconder «Sobre mim». Todos os links ficam
   acessíveis a 320 px; sem overflow.
6. **Nota `.temp` removida** do markup e do CSS. Em `mode:'photo'` o site é produção; a
   informação de que o vídeo está pendente vive nos docs, não na página.
7. **Dimensões reais** das imagens substituem as estimadas 1600×1067.
8. **`aria-current`** reescrito com um único handler de scroll e uma linha de leitura a 40%.
9. **Hero copy `inert`** a partir de 35% de progresso (antes: `opacity:0`, mas focável).
10. **Sem JS**: header com barra sólida midnight para manter contraste sobre a secção clara.

## Ativos e conteúdo

11. **Email não publicado.** O REST do site original expõe `postmaster@ruirocha.net`, mas a regra
    1.3 proíbe raspar/decifrar; só entra com autorização do dono. Fallback: apenas LinkedIn.
12. **Ano da direção na Bruker omitido.** Fontes contraditórias (2011 vs 2012). Copy diz «Desde
    2012 ligado à Bruker Portugal, assumi a direção da empresa…» sem repetir o ano. Dono decide.
13. **Copy reescrita = proposta.** Todas as diferenças estão em `06-CONTENT-STRATEGY.md`; nada
    foi aprovado. Fallback: manter o texto do v0 e sinalizar.
14. **Imagens do site do dono usadas provisoriamente.** Direitos desconhecidos; registado como
    pergunta aberta. O staging público contém essas imagens — não é produção.
15. **Fotografia do hero = banner existente** até chegar o vídeo final; não é apresentada como
    animação.
16. **Sexta imagem (Ericeira)** não usada; fica como candidata a poster/oceano final.

## Hero

17. **Vídeo recebido é preview, não final.** Pacote `rui-rocha-hero/` (3,042 s, 832×480, 73
    frames), com manifesto que declara: sem saída do surfista, início numa fotografia, identidade
    não condicionada, sem 4K/450 frames. Decisão: **não integrar**; manter `mode:'photo'`;
    copiar uma amostra para `prototype/assets/hero/preview/` para validação/harness; registar as
    lacunas. Integrá-lo como hero violaria «não simular o media final» e degradaria a página.
18. **Validador com estados**: `PENDING` (exit 0) enquanto não há ativos finais; `PREVIEW` valida
    o pacote recebido; `FINAL` exige o contrato completo e falha com exit 1. Orçamentos fixos
    (desktop ≤12 MB, mobile ≤6 MB, poster ≤300 KB, frames ≤25 MB, duração 14–16 s). Não baixar
    para passar.
19. **Manifesto final ausente de propósito**; o `hero.js` só tenta `fetch` se `manifest` for
    configurado, para não gerar 404 em produção.
20. **Harness com quadros sintéticos** (48 frames gerados) + clipe recebido separado e rotulado.
    Nunca são apresentados como a animação de surf.

## Stack, hosting e operação

21. **HTML/CSS/JS estático** (sem framework). Justificação em `09`; uma página não paga o custo
    de Astro/Next/CMS.
22. **Dependências de desenvolvimento fixas**: Playwright 1.65.2, axe 4.14.1, Lighthouse 13.7.0,
    sharp 0.35.6. `sharp` justifica-se por AVIF/WebP não existirem no stdlib. Nada em runtime.
23. **Cloudflare Pages é a recomendação de produção**, por o domínio já estar atrás da Cloudflare
    (inferência) e por suportar `_headers`/previews/rollback. **Staging efetivo: GitHub Pages**,
    por ser o único host com credenciais na sessão. Consequência: `_headers` não aplicado no
    staging; verificado localmente.
24. **Staging público e `noindex`.** O repo é público (Pages gratuito); o site de staging tem
    `noindex,nofollow` e `robots.txt` com `Disallow: /`. Não é produção nem indexável.
25. **Nada foi feito em produção/DNS.** Nenhum registo foi alterado; o WordPress continua intacto.
26. **Sem analytics e sem cookies.** Fallback à pergunta 7: não instalar nada; sem banner de
    consentimento. Se o dono quiser, usar análise sem cookies (ex.: Cloudflare Web Analytics).
27. **Sem versão EN.** Fallback à pergunta 8: não construir; exigiria `hreflang`, tradução e
    manutenção. Estrutura atual não impede `/en/`.
28. **Sem CMS.** Fallback à pergunta 6: conteúdo em HTML/Markdown + PR. Se o dono quiser editar
    sozinho, propõe-se Markdown no repositório (custo 0) antes de um CMS headless.
29. **Sem HSTS no `_headers`.** Só depois de HTTPS confirmado no domínio final (a Cloudflare já
    o envia no original).
30. **CSP por headers, não por meta.** O staging não a aplica; a produção deve aplicá-la. O
    JSON-LD inline não é bloqueado (verificado em Chromium).
31. **Build stamp** `<!-- build <sha> <ISO> -->` no HTML de `dist` para verificação de deploy e
    rollback. Não aparece na fonte.
32. **Sem minificação.** O orçamento gzip é 10 KB contra 60 KB; não há necessidade medida.
33. **GitHub Actions** corre CI em PR/push e publica staging em `main`. Produção fica fora até
    haver conta/credenciais e aprovação.
34. **Compatibilidade de QA local**: o WebKit do Playwright precisou de `libicu74` e
    `libxml2.so.2` extraídos para o bundle nesta máquina (EndeavourOS). Isto é ambiente de teste,
    não uma dependência do site; o CI usa `playwright install --with-deps`.

## Perguntas da secção 9 — estado

| # | Pergunta | Fallback aplicado |
|---|---|---|
| 1 | Dono do hosting/DNS, quem aprova cutover | Nada alterado; staging GitHub Pages; produção pendente |
| 2 | Email a publicar | Não publicado; só LinkedIn |
| 3 | Ano da direção na Bruker | Omitido da copy |
| 4 | Direitos de imagem / fotos melhores | Usadas provisoriamente; direitos por confirmar |
| 5 | Aprovação da copy | Marcada como proposta em `06` |
| 6 | Editar conteúdo sozinho | Estático; Markdown via git se necessário |
| 7 | Analytics | Nenhum |
| 8 | Versão EN | Não construída |
| 9 | Data/contrato do vídeo final | `pending`; contrato em `08`; preview não integrado |

## Skills consultadas

`frontend-design`, `no-ai-design-slop`, `scroll-scrubbed-visual-sequence`,
`optimize-web-animations` — aplicadas conforme descrito em `03` e `08`. `motion-frames`,
`design-brief`, `web-prototype-taste-brutalist`, `globe-particles`, `add-mouse-driven-orbit`,
`algorithmic-art`, `image-to-3d-character` — lidas e consideradas **não aplicáveis** a este
brief (hero é scrub de vídeo real, não loop CSS; a direção não é brutalista; não há 3D nem arte
generativa). Registado para evitar reintroduzi-las por reflexo.
