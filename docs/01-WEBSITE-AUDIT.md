# 01 — Website audit (original)

Auditoria só de fontes públicas, em 2026-12-07. Nenhuma autenticação foi tentada.
Site: https://www.ruirocha.net/ (leitura).

## Verificado

| Item | Resultado | Fonte |
|---|---|---|
| CMS | WordPress 7.1.5 (`meta generator`) | HTML da homepage |
| Tema | `water-sports-rental` (tema de blocos) | HTML |
| Servidor | Cloudflare + PHP 8.3.37 (`cf-ray`, `x-powered-by`) | headers HTTP (2026-12-07) |
| Páginas | 1 (`wp/v2/pages/8`, slug `rui-rocha`) | REST público |
| Artigos | 0 | `/wp-json/wp/v2/posts` |
| Navegação | Início, Sobre mim, Contacto (âncoras) | HTML |
| `<title>` | «RMAR Website» | HTML |
| Meta description | **ausente** | HTML |
| Open Graph / Twitter | **ausentes** | HTML |
| Canonical | **ausente** | HTML |
| Idioma | `en-US` (conteúdo em pt-PT) | `<html lang>` |
| `robots.txt` / sitemap | WP predefinidos (`/wp-sitemap.xml`), sem curadoria | URL direta |
| HSTS | `max-age=15552000; includeSubDomains; preload` | headers |
| `X-Content-Type-Options` | `nosniff` | headers |
| CSP | **ausente** | headers |
| Email | ofuscado por Cloudflare (`/cdn-cgi/l/email-protection`); visível em texto no conteúdo REST | HTML + REST |
| Imagens | 6 em `/wp-content/uploads/2026/12/` (5 usadas + 1 banner da Ericeira) | REST `media` |
| Dimensões | banner 1920×1280; surf 2560×1706; redes 1024×768; bricolage 1688×1125; química 480×270; Ericeira 2560×1440 | REST `media_details` |
| Alt text | presente nas 5 imagens usadas | REST `media` |
| Inconsistência | «desde 2012 … em 2012» no HTML; «desde 2011 … em 2012» no conteúdo REST | HTML vs REST |

## Conteúdo e identidade

- Hero: «Olá, eu sou / Rui Rocha», frase «Curioso por natureza…», CTAs «Fala comigo» e «Saber mais».
- Sobre mim: licenciatura em Química (UBI), percurso na Bruker Portugal a partir de 2011/2012,
  direção da empresa, ciência aplicada, pessoas e colaboração.
- Interesses: surf + ciclismo de estrada, futebol de salão, ténis de mesa; redes/Linux;
  bricolage; química/instrumentação.
- «O que me move»: curiosidade, iniciativa, desafios.
- Contacto: LinkedIn (`/in/rui-rocha-56baaa260/`), email protegido.

## Interpretação (não facto)

- O site é uma página de apresentação pessoal, não um portfólio de projetos nem um blog.
- O tema «water-sports-rental» e as fotografias genéricas de cartão sugerem conteúdo provisório.
- A ausência de metadados e o título «RMAR Website» indicam que o SEO nunca foi trabalhado.
- O `/cdn-cgi/` e o servidor Cloudflare indicam que o domínio já está atrás da Cloudflare
  (inferência; não confirma que o dono controle a conta).

## Problemas que motivaram o redesenho

1. Identidade fraca em pesquisa («RMAR Website») e sem descrição social.
2. Conteúdo bom, mas hierarquia editorial plana: tudo com o mesmo peso.
3. Fotografias genéricas em «Para além do trabalho», com direitos desconhecidos.
4. Dependência de WordPress/tema para uma página que não precisa de CMS.
5. Ano contraditório e email protegido impedem uma versão de contacto completa sem o dono.

## Métricas do original (medidas, não estimadas)

- Lighthouse mobile, **1 run**, 2026-12-07, `https://www.ruirocha.net/`:
  performance **0,91**, acessibilidade **0,94**, best-practices **0,81**, SEO **0,92**;
  LCP **2,818 s**, CLS 0, TBT **226 ms**. Não é mediana de 3 nem dados de campo; runs isolados de
  um site externo variam. Evidência: `screenshots/original/lighthouse-original.json`.
- Headers verificados por `curl -I`: HSTS `max-age=15552000; includeSubDomains; preload`,
  `x-content-type-options: nosniff`, **sem CSP**. `robots.txt`/sitemap WordPress por omissão.
- Capturas: `screenshots/original/original-1440x900-full.png`,
  `screenshots/original/original-390x844-full.png`.

## Não auditado

- Área de administração, plugins, utilizadores, formulários, outras páginas (não existem).
- Direitos das imagens e do retrato; ver `13-DECISIONS-AND-ASSUMPTIONS.md`.
