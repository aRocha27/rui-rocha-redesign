# Brief — reconstruído

> **Estado: reconstruído, não recuperado.** Não existia `docs/brief.md` no repositório no início
> desta execução. Este documento foi reconstruído a partir de `AGENTS.md`, `README.md` e do
> único documento de brief disponível na máquina: `~/Transferências/rui-rocha-scroll-hero-workspace/AGENTS.md`
> («Production brief — Rui Rocha | Beyond the Horizon», 2026-12-07). O brief do *site* em si
> (âmbito original do cliente) não foi encontrado. Tudo o que não tem fonte está marcado
> **[inferido]**; nada foi inventado como facto.

## 1. Objetivo

Levar o protótipo v0 (ficheiro único `index.html`) a um site pessoal estático, pronto para
lançamento e reproduzível, **sem esperar pelo vídeo final do hero**.

- Site existente: https://www.ruirocha.net/ (WordPress, só leitura). Dono: Rui Rocha.
- O hero final é produzido externamente. O site tem de estar pronto em `mode:'photo'` e receber
  o vídeo como substituição direta.
- Não alterar produção nem DNS sem aprovação registada.

## 2. Público e tarefa principal **[inferido]**

- Público: colegas e parceiros de indústria/investigação, recrutadores, comunidade local de surf.
- Tarefa principal: perceber quem é o Rui (ciência + liderança + desporto) e contactá-lo.
- Ação principal: LinkedIn (email por aprovação do dono).

## 3. Conteúdo do site (fonte: site original, verificado em 2026-12-07)

Página única com âncoras: `#sobre`, `#alem`, `#contacto`.

1. Hero: «Olá, eu sou / Rui Rocha» + frase de apresentação + CTAs.
2. Sobre mim: licenciatura em Química pela Universidade da Beira Interior; percurso na Bruker
   Portugal; liderança, ciência e tecnologia; frase de síntese.
3. Para além do trabalho: quatro interesses — surf e outras modalidades; redes e Linux;
   bricolage; da química à instrumentação.
4. «O que me move» (existe no original; o v0 integrou a ideia na citação do Sobre mim).
5. Contacto: LinkedIn visível; email protegido por Cloudflare no original.
6. Rodapé.

Factos não resolvidos: ano em que assumiu a direção da Bruker Portugal (o HTML renderizado diz
«desde 2012 … em 2012»; o conteúdo REST diz «desde 2011 … em 2012»), direitos das imagens,
email a publicar.

## 4. Direção visual

- «Atlântico editorial»: azul como base, tipografia monumental (Fraunces leve + Instrument Sans),
  zero cartões arredondados, sem gradientes decorativos, uma única ação memorável (hero fixo
  controlado por scroll).
- Alternativas do brief original: científica/instrumental e náutica/cartográfica (não
  desenvolvidas; ver `03-CREATIVE-DIRECTIONS.md`).
- Paleta: `#041021`, `#0A2341`, `#164A80`, `#3478F6`, `#F4F7FC`.
- Movimento só com propósito: scrub do hero, uma revelação de imagem, hover em links.

## 5. Hero — narrativa e tempos (verbatim do brief de produção)

Plano contínuo, câmara fixa ao nível do mar, 15 s a 30 fps (450 fotogramas):

| Scroll | Tempo | Fotograma | Ação |
|---|---:|---:|---|
| 0% | 0.0 s | 0000 | Rui deitado na prancha a ~78%/66%, a remar para a esquerda; swell a formar-se; metade esquerda limpa. |
| 10% | 1.5 s | 0045 | Remada alternada; a prancha desliza para a esquerda. |
| 20% | 3.0 s | 0090 | A onda steepens; ainda a remar. |
| 30% | 4.5 s | 0135 | Pop-up fluido. |
| 40% | 6.0 s | 0180 | De pé, joelhos fletidos, a planar na face. |
| 55% | 8.25 s | 0247 | Travessia para a esquerda, carve controlado, spray. |
| 65% | 9.75 s | 0292 | Onda perto do pico (~3,5 m), acelera para a lip. |
| 75% | 11.25 s | 0337 | Linha ascendente, ~25%/35%. |
| 85% | 12.75 s | 0382 | Clímax: aerial kick-out sobre a lip, canto superior esquerdo. |
| 95% | 14.25 s | 0427 | Surfer e prancha saem pelo bordo superior esquerdo. |
| 100% | 15.0 s | 0449 | Só oceano; sem fade para preto. |

Requisitos técnicos do hero: master 4K (arquivo, nunca publicado), MP4 desktop e mobile,
~450 frames WebP 1920×1080, poster = primeiro fotograma, keyframes, imagem final de oceano,
`manifest.json`; scrub reversível, sem autoplay; `prefers-reduced-motion` → poster estático;
metade esquerda escura o suficiente para tipografia branca; handoff sem costura para `.about`.

## 6. Restrições

- Copy em pt-PT natural; alterações propostas carecem de aprovação.
- Sem factos inventados; email não é para raspar/decifrar.
- Progressivo: conteúdo e navegação funcionam sem JS e com movimento reduzido.
- Sem glassmorphism, neon, ícones decorativos, grelhas de cartões arredondados, gradientes
  decorativos, ALL-CAPS.
- Stack predefinida: HTML/CSS/JS + script de build mínimo; sem framework sem necessidade medida.
- Deploy só para preview/staging; produção e DNS exigem aprovação.

## 7. Entregáveis

`prototype/` (fonte), `docs/` 00–14 + este brief, `scripts/`, `tests/`, `screenshots/`,
`exports/standalone.html`, ZIP de entrega, URL de preview, relatório de QA com medições.
