# 09 — Technical architecture

## Decisão

**HTML + CSS + JavaScript estático, sem framework, com um script de build em Node (ESM).**
Isto satisfaz o conteúdo (uma página, quatro secções, sem dados dinâmicos) com a menor
superfície possível; o desempenho medido está em `14` (LCP 0,905 s, CLS 0, TBT 0).

## Comparação de opções

| Opção | Custo | Manutenção | SEO | Hosting | Risco | Veredicto |
|---|---|---|---|---|---|---|
| **WordPress (atual)** | alojamento + atualizações + plugins | alta (core/tema/segurança) | médio (título/tema fracos) | PHP | ataque/superfície, editor desnecessário para 1 página | rejeitado para esta página |
| **HTML/CSS/JS estático (escolhido)** | ~0 | baixa | melhor (controlo total) | qualquer CDN | nenhum runtime | **escolhido** |
| Astro | build extra | média | bom | Node/estático | framework para uma página | desnecessário; reconsiderar com blog/EN |
| Next.js | alto | alta | bom | Node/serverless | overkill, JS no cliente | rejeitado |
| Headless CMS (Sanity/Contentful) | mensal | média | bom | estático + webhook | custo/credenciais sem necessidade provada | adiar; só se o dono quiser editar sozinho |

O CMS só se justifica se o dono quiser editar texto sem developer. Alternativa mais barata:
Markdown no repositório + PR/editor do GitHub (sem custo, com revisão). Fica como decisão
separada (pergunta 6).

## Dependências (todas de desenvolvimento, nenhuma em runtime)

| Dependência | Versão fixa | Justificação (uma linha) |
|---|---|---|
| `@playwright/test` | 1.65.2 | testes reais em Chromium/Firefox/WebKit |
| `@axe-core/playwright` + `axe-core` | 4.14.1 | auditoria de acessibilidade automatizada |
| `lighthouse` | 13.7.0 | medição de Core Web Vitals em laboratório |
| `sharp` | 0.35.6 | AVIF/WebP/JPEG e redimensionamento; não existe no stdlib |

Runtime: **zero** bibliotecas, zero pedidos a terceiros, zero cookies, zero analytics.

## Estrutura

```
prototype/            fonte (editável)
  index.html 404.html robots.txt sitemap.xml _headers _redirects hero-test.html
  css/tokens.css main.css
  js/hero.js main.js
  assets/images/{originals,derived} fonts hero/{preview} hero-test
scripts/              build, assets, validação do hero, links, lighthouse, INP, contraste, deploy
tests/                specs Playwright
dist/                 gerado (gitignored) — deploy
exports/standalone.html  gerado (inline)
docs/                 00–14 + brief
```

## Build (`npm run build`)

1. Limpa `dist/`.
2. Copia e **fingerprinta** CSS/JS e todas as variantes de imagem (`sha256[0:10]` no nome).
3. Reescreve `index.html`/`404.html` para os nomes com hash; valida que cada referência existe
   (nas duas páginas).
4. Copia fontes, favicons, OG, `robots.txt`, `sitemap.xml`, `_headers`, `_redirects` e o hero final
   (`assets/hero/`, excluindo `preview/`, `master*` e `4k*`).
5. Substitui `{{BASE}}` pela base do site: `/` em produção, `/rui-rocha-redesign/` no preview
   (para o 404 e os seus links funcionarem em qualquer profundidade).
6. `SITE_ENV=preview` → troca a meta robots para `noindex,nofollow` e `robots.txt` para `Disallow: /`.
7. Injeta um comentário `<!-- build <sha> <data> -->` (verificação/rollback de deploy).
8. Gera `exports/standalone.html`: CSS, JS e fontes inline (data URIs), imagens do hero/interesses
   em JPEG 1200 como data URIs, sem pedidos externos. 775,8 KB.

Sem minificação: o orçamento de HTML+CSS+JS comprimido é **12,2 KB** (limite 60 KB), pelo que não
há necessidade medida. Sem sourcemaps em produção (JS pequeno e legível).

## CSS/JS

- CSS dividido em tokens + main; sem pré-processador, sem `@import`.
- JS clássico (não módulos) para funcionar também via `file://` no artefacto standalone.
- `js/hero.js` encapsulado, sem dependências; `js/main.js` para header/scroll-spy/reveal.
- Nenhum `eval`, `innerHTML` com dados externos, nem `document.write`.

## Segurança

- CSP sem origens de terceiros: `default-src 'self'; img-src 'self' data:; style-src 'self';
  script-src 'self'; font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'none';
  form-action 'none'; frame-ancestors 'none'`.
- Sem `unsafe-inline`; sem scripts/estilos inline no build (o único `<script>` inline é o
  JSON-LD, que não é executado e não é bloqueado pelo Chrome — verificado).
- `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`,
  `Permissions-Policy` mínima, `Cross-Origin-Opener-Policy` e `Cross-Origin-Resource-Policy`.
- HSTS **não** incluído no `_headers`: só depois de HTTPS confirmado no domínio final; a
  Cloudflare já o envia no original.
- Sem formulários, sem cookies, sem armazenamento local, sem analytics.

## Cache

| Recurso | Política |
|---|---|
| `/css/*`, `/js/*` (com hash) | `public, max-age=31536000, immutable` |
| `/assets/fonts/*` (sem hash) | `public, max-age=604800` — não `immutable`, para uma correção de fonte chegar aos visitantes |
| `/assets/hero/*` (sem hash) | `public, max-age=604800` até os nomes serem versionados com o vídeo final |
| `/assets/images/*` | `public, max-age=604800` (nomes com hash para derivados; favicons estáveis) |
| `index.html`, `404.html` | `no-cache` |

## Hosting

**Recomendação: Cloudflare Pages** para produção (o domínio já está atrás da Cloudflare segundo
os headers do original; inferência). Suporta `_headers`, previews por branch/PR, rollback e
deploy atómico. Alternativas equivalentes: Netlify, Vercel, GitHub Pages.

**O staging público foi desligado em 2026-12-07** (decisão 52 em `13`): o URL do GitHub Pages
estava acessível a qualquer pessoa e o dono pediu para o remover. A branch `gh-pages` foi apagada,
o site do Pages removido e o job de deploy passou a ser manual (`workflow_dispatch`). **Não há
preview público.** Para revisão: `npm run serve` local, ou um host privado com autenticação
(Cloudflare Pages + Access, Netlify password) quando aprovado.

O deploy de preview (quando usado) tem uma guarda que recusa origens que não sejam o repositório
de staging; em CI autentica o push com `GITHUB_TOKEN` (o `actions/checkout` guarda o token no
repositório de trabalho, não no repositório temporário). Limitações do GitHub Pages:
- ignora `_headers` (sem CSP/permisões na URL de preview; verificados localmente);
- sem previews por PR (o staging é atualizado a partir de `main`);
- cache de HTML ~10 min.

Custos: GitHub Pages 0 € (repo público, 1 GB); Cloudflare Pages 0 € no plano free, com builds
500/mês. DNS: quem controla o registo do domínio decide; nada foi alterado.

## CI

`.github/workflows/ci.yml`: em PR e push para `main` — `npm ci`, build, links, validador do
hero (pending + preview), Playwright nos 3 motores **com os headers CSP reais**, Lighthouse mobile
3×, contraste (falha se houver pares abaixo do limiar e publica o JSON), artefactos (incluindo
`contrast-ci.json`, `.lighthouseci/`). O script de INP também falha acima de 200 ms. O job
`deploy-preview` **não corre em push**: só por `workflow_dispatch` com `deploy_preview: yes`, e
publica `gh-pages` com `SITE_ENV=preview`. Produção fica fora do CI até haver conta de hosting e
aprovação; a política prevista é deploy manual a partir de tag protegida.

## Rollback

- Staging (GitHub Pages): reexecutar `npm run deploy:preview` a partir do commit anterior
  (`git checkout <sha>`, deploy, `git checkout main`) ou forçar `gh-pages` para um commit antigo.
  Testado: ver `12-DEVELOPMENT-ROADMAP.md` e `14-QA-REPORT.md`.
- Produção (Cloudflare Pages): *promote previous deployment* no dashboard, ou rollback da branch
  de produção. DNS: reverter para o origin WordPress (registos guardados antes do cutover).

## Verificado vs. inferido

Build, headers locais, cache, CSP, CI e preview foram executados/verificados; a inferência sobre
a conta Cloudflare do dono está marcada no texto e em `13`.
