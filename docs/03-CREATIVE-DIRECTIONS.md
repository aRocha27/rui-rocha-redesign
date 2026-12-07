# 03 — Creative directions

Três direções genuinamente distintas, avaliadas contra o brief e o conteúdo real. A escolhida
foi **«Atlântico editorial»** — a mesma do v0 — mas com justificação explícita e correções.

## A. Atlântico editorial (selecionada)

- **Tese:** uma revista de autor, não um site de empresa. O oceano é a matéria; a tipografia é a voz.
- **Paleta:** midnight `#041021`, atlantic `#0A2341`, ocean `#164A80`, accent `#3478F6`,
  ice `#F4F7FC`. Azul em profundidade, não em gradientes decorativos.
- **Tipo:** Fraunces 300–500 (display, eixo ótico) + Instrument Sans 400–700 (texto).
- **Layout:** full-bleed no hero; secções com grelha assimétrica 5/7 e muito espaço; uma só
  imagem por interesse; sem cartões.
- **Movimento:** scrub do hero; uma revelação de imagem; sublinhado em links.
- **Risco:** a tipografia monumental precisa de contraste sobre a fotografia — resolvido com
  scrims funcionais medidos (ver `04-DESIGN-SYSTEM.md`).
- **Porque vence:** é a única direção que simultaneamente (a) usa o surf/oceano como conteúdo,
  (b) não compete com a seriedade profissional, (c) aguenta um hero de vídeo sem parecer
  publicidade, (d) é executável em HTML/CSS/JS puro.

## B. Científica / instrumental (não desenvolvida)

- **Tese:** prancha de laboratório. Fundo quase branco, réguas finas, numeração, mono para
  dados, azul de instrumento; fotografia tratada como amostra.
- **Tipo:** grotesca neutra + mono para legendas; escala contida.
- **Layout:** grelha de 12 colunas visível, tabelas e etiquetas funcionais.
- **Movimento:** quase nenhum; transições de estado.
- **Avaliação:** excelente para o lado Bruker/instrumentação, mas trai o surf e o lado humano;
  com o hero de vídeo exigiria uma linguagem de «monitor» que o brief não pede. Risco de
  parecer portfólio técnico. Rejeitada como direção principal; pode informar a página de
  ciência, se o dono quiser uma no futuro.

## C. Náutica / cartográfica (não desenvolvida)

- **Tese:** carta de maré. Azul-tinta sobre papel, linhas batimétricas, coordenadas, rosa-dos-ventos
  discreta, numerais grandes; fotografia em duotone.
- **Tipo:** serifa de livro + sans de sinalética; legendas pequenas.
- **Layout:** composição centrada em «mapa», com margens generosas e coordenadas como micro-texto.
- **Movimento:** parallax lento de camadas cartográficas.
- **Avaliação:** bonita e distintiva, mas o hero é uma filmagem contínua, não um mapa; a
  metáfora cartográfica competiria com o vídeo e arriscaria decorativismo (linhas, rosa, labels).
  Rejeitada por risco de slop e por afastar o foco do percurso profissional.

## Avaliação comparada

| Critério | A. Atlântico editorial | B. Científica | C. Cartográfica |
|---|---|---|---|
| Fidelidade ao conteúdo | alta | média | média |
| Hero de vídeo | encaixa | forçado | compete |
| Legibilidade | alta (contraste medido) | alta | média |
| Executável sem dependências | sim | sim | sim |
| Risco de cliché/slop | baixo | médio | médio-alto |
| Custo de manutenção | baixo | médio | médio |

## Skills de design consultadas nesta execução

- `frontend-design` e `no-ai-design-slop`: restrição, tipografia como personalidade, remoção de
  decoração, honestidade de conteúdo. Aplicadas como filtro, não como template.
- `scroll-scrubbed-visual-sequence`: contrato de progresso normalizado, poster até ao primeiro
  frame, reduced-motion sem pinning, verificação forward/reverse.
- `optimize-web-animations`: parar trabalho fora do ecrã; aplicado nesta execução — o loop do
  hero pára quando estável/fora do viewport e os seeks do vídeo são limitados (ver `08`).
- Não aplicadas por não corresponderem ao brief: `motion-frames` (hero em loop CSS, não scrub),
  `design-brief` (já existe sistema), `web-prototype-taste-brutalist` (conflito com «Atlântico
  editorial»), `globe-particles`, `add-mouse-driven-orbit`, `algorithmic-art`,
  `image-to-3d-character` (3D/arte generativa sem lugar neste site).

## Verificado vs. interpretado

As três direções e a escolha são interpretação de design; os contrastes e o desempenho que as
sustentam estão medidos em `14`. Não há medição de «legibilidade» subjetiva.
