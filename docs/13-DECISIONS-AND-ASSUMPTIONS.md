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
   impede que o título fique sob o header. Motivo: o hero fixo de várias viewports tornava o scroll suave
   desorientador (medido: em Chromium ainda estava em 9 px aos 60 ms, destino 3240 px).
3. **Header por secção** (`data-theme`) com scrim funcional apenas sobre a fotografia. O scrim é
   um controlo de contraste (WCAG 1.4.3), não um «gradient wash» decorativo; foi medido.
4. **`overflow-x:hidden` foi removido do `body`** e substituído por `overflow-x:clip` onde o
   browser suporta. O defeito 4 não se reproduziu em Chromium/Firefox/WebKit (sticky manteve-se);
   a mudança é preventiva e documentada como tal. A suite passou a verificar as caixas de texto e
   figuras, porque `clip` esconde overflow do `scrollWidth`.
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

## Segunda passagem (2026-12-07) — correções e endurecimento

35. **Contraste do header: regressão medida e corrigida.** Com o header de duas linhas a 390 px
    (99 px), o tema mudava quando a secção clara tocava o fundo do header, mas o texto ainda
    estava sobre a secção anterior: 8 pares a **1,00:1** e nav sobre a foto a 3,79–3,98:1. Decisão:
    fundo plano copiado da secção sob o header (transparente + scrim só sobre a foto), scrim móvel
    mais forte e sem transição de cor. Medido: 43/42 pares, mínimos 5,22:1 e 7,30:1, limites
    14,71–17,76:1.
36. **Hero com scroll morto:** a citação passou a começar mais cedo (55%, depois 45% na decisão 51; antes 72%). O parágrafo original
    do hero foi distribuído por lede (frase 2), citação (frase 3) e rodapé (frase 1), sem texto
    inventado; é proposta sujeita a aprovação (06).
37. **Hover de escala na imagem removido.** O guarda-corpo 1.8 só admite scrub, uma revelação e
    hover em links; a escala também era um tell de UI genérica. Fica a revelação por `clip-path`.
38. **Loop do hero:** pára quando o progresso estabiliza e quando o hero sai do ecrã; ao voltar,
    salta para o estado correto. O vídeo só faz seek acima de 1/60 s. O progresso usa a altura do
    palco, não `innerHeight`.
39. **Manifesto do hero:** caminhos resolvidos a partir do diretório do manifesto; o build copia
    o media final e exclui `preview/`, `master*`, `4k*`; o validador aplica orçamentos de poster e
    MP4 mobile.
40. **404 com base do site:** `{{BASE}}` injetado no build (`/` em produção,
    `/rui-rocha-redesign/` no preview), `h1`, skip link e testes de 404 aninhado. Sem isto, um
    caminho com vários segmentos servia o 404 sem estilo e os links saíam do staging.
41. **Cache:** fontes e hero não têm hash; deixaram de ser `immutable` por 1 ano e passaram a
    7 dias. CSS/JS/imagens com hash continuam `immutable`.
42. **Deploy de staging:** guarda que recusa origens que não sejam o repositório de staging e
    autenticação do push em CI com `GITHUB_TOKEN` (o token do checkout não vive no repositório
    temporário).
43. **Gates que falham:** `measure-contrast` e `measure-inp` saem 1 acima do limiar; a suite
    Playwright corre com `--headers` (CSP real); o JSON de contraste é artefacto de CI.
44. **Evidência commitada:** Lighthouse, INP, axe (todos os impactos) e preview check passam a
    gravar JSON em `screenshots/`; `.lighthouseci/` continua gitignored.
45. **Screenshots:** full-page com o track do hero colapsado (uma viewport) e secções sem o header
    fixo. É um artefacto de captura, não uma alteração ao site; o estado interativo está nas
    capturas `hero-p*`.
46. **Copy do ano da Bruker:** «Estou ligado à Bruker Portugal desde 2012. Assumi a direção da
    empresa…» — o ano fica ligado à entrada, não à direção; o dono confirma a data da direção.
47. **Paridade do split:** os números de MAE das capturas antigas deixaram de ser reproduzíveis
    porque as capturas foram substituídas pelo estado atual. A paridade foi validada na altura;
    hoje a evidência é a suite de comportamento, não a comparação de pixéis. Registado como
    limitação em 14.
48. **Alvos de toque:** links de nav e contacto passaram a `inline-block` com padding suficiente
    para 44 px medidos (antes 40/41 px, apesar da promessa em 04).
49. **404 acessível:** `h1`, skip link e `axe` no 404; o teste Playwright antigo procurava `h2` e
    foi atualizado.
50. **Camada de motion (pedido do dono, 2026-12-07; aprovada «all»).** Header auto-hide (recolhe
    ao descer, volta ao subir/foco), sombra suave após 24 px, indicador de nav deslizante, entrada
    da fotografia do hero (900 ms), quote rise, revelação única das linhas com texto em três
    passos, réguas desenhadas, contacto/rodapé, pressão/foco e View Transition 404↔home. Tudo com
    os tokens de `tokens.css`; sem glass/blur, sem cursor, sem skeleton, sem smooth scroll de
    âncoras. A entrada tipográfica do hero (h1/pre/lede) foi cortada porque o LCP subiu de 0,90 s
    para ~1,05 s; ficou a entrada da fotografia. Estado em repouso comparado com o anterior:
    MAE 0,010 (1440) / 0,027 (390), mesmas dimensões — o layout não mudou.
51. **Hero sem CTA e scrub curto (pedido do dono, 2026-12-07).** O botão «Saber mais» saiu do
    hero: o primeiro estado é tipografia, o segundo é a citação com fade-in, e o percurso é um
    scrub curto (`scrollLength` 160; track total 260vh, antes 360svh). A navegação do header
    continua a dar acesso às secções; o 404 mantém um CTA «Voltar ao início». A citação aparece a
    45% e fica legível a ~59%. Não foi inventado um final «só oceano»: esse frame pertence ao
    vídeo final, ainda pendente.

52. **Staging público desligado (2026-12-07, pedido do dono).** O GitHub Pages estava a servir
    `https://arocha27.github.io/rui-rocha-redesign/` **aberto na internet**, em repo público, sem
    palavra-passe. O dono pediu para parar de imediato. Ações tomadas: branch `gh-pages`
    eliminada (era a origem do site), site do Pages removido (`/repos/.../pages` → 404), workflow
    `ci` desativado manualmente, e `deploy-preview` alterado para **só** correr por
    `workflow_dispatch` com `deploy_preview: yes` (nunca por push). Verificado: o URL responde
    **404**; produção `https://www.ruirocha.net/` continua **200** e não foi tocada.
    **Não existe preview público desde esta decisão.** Para ver o site: `npm run serve` local, ou
    um host privado com autenticação (Cloudflare Pages + Access, ou Netlify com password) quando o
    dono decidir. A hipótese anterior (staging público + `noindex`) está revogada: `noindex` não
    esconde nada de quem tem o link.

## Perguntas da secção 9 — estado

| # | Pergunta | Fallback aplicado |
|---|---|---|
| 1 | Dono do hosting/DNS, quem aprova cutover | Nada alterado em produção; staging público **desligado** (decisão 52); produção pendente |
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
