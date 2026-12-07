# Rui Rocha — redesenho (protótipo v0)

Abrir `index.html` num browser moderno. Não precisa de servidor. As imagens e as fontes carregam da rede; sem ligação, aplicam-se fundos azuis e fontes de sistema.

## 1. Auditoria (factos verificados em 7 dez 2026, só a homepage)
- WordPress (meta generator declarado), tema de blocos, página única com âncoras: `#sobre`, `#contacto`. Título do site: «RMAR Website» (fraco para SEO e identidade).
- Conteúdo: hero («Olá, eu sou Rui Rocha»), Sobre mim, 4 interesses (surf/desporto, redes e Linux, bricolage, química/instrumentação), contacto (LinkedIn + email), rodapé.
- Imagens (todas em `/wp-content/uploads/2026/12/`): `banner-surf-ruirocha.jpg`, `surf-desporto-scaled.jpg`, `redes-linux.jpg`, `bricolage.jpg`, `quimica-instrumentacao.jpg`.
- Não verificado: outras páginas, REST API, performance, acessibilidade, dimensões reais das imagens, direitos de uso.

## 2. Direção escolhida: «Atlântico editorial»
- Azul como base (paleta sugerida no brief, sem alterações), tipografia monumental (Fraunces leve + Instrument Sans), zero cartões arredondados, sem gradientes decorativos.
- Uma só ação memorável: o hero fixo controlado por scroll. O resto é estático e calmo.
- As outras duas direções do brief (científica/instrumental; náutica/cartográfica) **não foram desenvolvidas**.

## 3. Integrar o hero final
Editar `window.HERO_CONFIG` no fim de `index.html`:
- `mode: 'video'` + `video.desktop/mobile` → MP4 percorrido por `currentTime` (exportar com keyframes frequentes, GOP curto, para scrub fluido em reverso).
- `mode: 'sequence'` + `sequence.pattern` → ~450 frames WebP desenhados em `<canvas>`.
- Ativo em falta → mantém o poster. `prefers-reduced-motion` → hero estático, sem pinning.
- Duração do scroll: `.js .hero{height:360vh}`.
- O poster (`#poster`) deve passar a ser o primeiro fotograma da animação final.

## 4. Decisões e pressupostos
- Cópia em pt-PT derivada do texto original; reescrita ligeira. **Precisa de aprovação do Rui.**
- **Inconsistência na fonte:** «Desde 2012 ligado à Bruker Portugal, assumi a direção da empresa em 2012». O protótipo omite a segunda data. Confirmar o ano da direção.
- **Email:** protegido por Cloudflare no original, não extraído. Comentário `TODO` no HTML; só o LinkedIn (verificado) está visível.
- Imagens em hotlink do site atual (o ambiente de build não tinha acesso ao domínio). Para produção: descarregar, converter para WebP/AVIF, gerar `srcset`, confirmar direitos. Dimensões `width/height` são estimadas (3:2).
- Fotografia provisória no hero identificada no ecrã. Nenhuma animação final foi simulada.
- Stack recomendada (hipótese, sem análise comparativa completa): HTML/CSS/JS estático ou Astro, com o WordPress mantido apenas se o Rui precisar de editar conteúdo sozinho.

## 5. Não feito nesta iteração
- Os restantes documentos (00–14), as três direções detalhadas, o inventário completo de ativos, o roadmap.
- Capturas de ecrã (original e redesenho), testes em 320–1920 px, Lighthouse/Web Vitals, teste de contraste automatizado, `exports/standalone.html`, arquivo ZIP, versão EN.
- Nenhuma métrica de desempenho ou acessibilidade foi medida; nada aqui deve ser lido como conforme a WCAG 2.2 AA ou aos alvos de Web Vitals.
