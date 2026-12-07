# 12 — Development roadmap and go-live runbook

## Estado por fase

| Fase | Âmbito | Estado |
|---|---|---|
| 0 | Estrutura, split do v0, paridade | concluído |
| 1 | Ativos locais, AVIF/WebP/JPEG, fontes, favicons, OG | concluído |
| 2 | QA, correções, medições | concluído (sem leitor de ecrã real nem frame timing; ver 14) |
| 3 | SEO, headers, CI, staging, runbook | concluído; staging público **desligado** a pedido do dono; headers verificados localmente |
| Hero | Módulo, validador, harness, contrato | concluído; **media final pendente** |
| Docs | 00–14 + brief | concluído |
| Produção | DNS/cutover | **não iniciado** — exige aprovação do dono |

## O que falta (ordenado)

1. **Aprovações do dono**: copy, email, ano da Bruker, imagens, analytics, EN, CMS (ver `13`).
2. **Direitos das imagens**: confirmar autoria/stock das 5 fotografias; substituir as genéricas
   se existirem melhores.
3. **Hero final**: produção externa; validar com `npm run validate:hero`, integrar, repetir QA.
4. **Produção**: criar projeto Cloudflare Pages (ou equivalente), aplicar `_headers`, correr o
   runbook abaixo.
5. **Pós-lançamento**: monitor de uptime; analytics só se aprovado.

## Runbook de go-live (produção)

Pré-condições: preview verde, aprovações escritas, acesso ao registo/DNS e ao hosting.

1. **Confirmar o preview** (não só local). O staging público do GitHub Pages foi desligado
   (decisão 52): usar `npm run serve` local e, quando existir, um preview **privado** com
   autenticação; ou republicar deliberadamente com `deploy-preview` (manual).
2. **Aprovação do dono** (copy, imagens, contactos, preview) registada em `13`.
3. **Baixar o TTL do DNS** para 300 s ≥ 24 h antes do cutover.
4. **Preservar o WordPress**: snapshot do site e da base de dados; confirmar que o origin
   continua acessível por IP/host alternativo.
5. **Criar o projeto de produção** no host escolhido (Cloudflare Pages recomendado), ligar ao
   repositório/branch de produção, definir as variáveis e o domínio. Confirmar que `_headers` é
   aplicado (o GitHub Pages ignora-o).
6. **Deploy de produção** a partir de tag protegida (o deploy de staging tem uma guarda de origem
e usa `GITHUB_TOKEN` em CI):
   `git tag -s v1.0.0 && git push origin v1.0.0` → deploy manual aprovado no host.
7. **Verificar no domínio final**, por esta ordem:
   - HTTPS válido e HSTS (só ativar depois de confirmado);
   - `www` ↔ apex: uma única canónica, 301 na outra;
   - `curl -I https://<domínio>/` com CSP, XCTO, Referrer-Policy, Permissions-Policy;
   - `/404.html` e um URL inválido devolvem 404 com a página pt-PT;
   - `/robots.txt`, `/sitemap.xml`, canonical, OG/Twitter (validador social);
   - cache: HTML `no-cache`, CSS/JS com hash `immutable`;
   - página em 390 e 1440, teclado, `prefers-reduced-motion`;
   - formulário não existe; LinkedIn responde.
8. **Rollback imediato** se algo falhar (ver abaixo).
9. **Pós-lançamento**: monitor de uptime; verificar Search Console; só então considerar
   desativar o WordPress.

## Rollback

### Staging (testado)

O staging é a branch `gh-pages`, reconstruível a partir de qualquer commit:

```bash
git checkout <sha-anterior>
npm run deploy:preview        # publica o build desse commit
git checkout main
```

Alternativa: `git push --force origin <sha-anterior>:gh-pages`.

O drill `scripts/rollback-drill.sh` faz A → B → A → B e verifica o comentário
`<!-- build <sha> -->` servido pelo Pages. Resultado desta execução: **PASS** (ver `14-QA-REPORT.md`).

### Produção

- **Cloudflare Pages**: dashboard → deployment anterior → *Rollback* (ou *Promote*); é atómico
  e não toca no DNS.
- **DNS**: repor os registos do origin WordPress (guardados no passo 4). TTL baixo faz a reversão
  em minutos.
- **Testar o rollback antes do go-live**: promover um deployment anterior no projeto de staging
  de produção (ou usar o drill acima como prova do mecanismo).

## Prazos indicativos (após aprovações)

| Passo | Esforço |
|---|---|
| Aprovações + direitos de imagem | depende do dono |
| Hero final: validar + integrar + QA | 0,5 dia de desenvolvimento + entrega do produtor |
| Cloudflare Pages + headers + DNS | 0,5 dia |
| Verificação pós-cutover | 1–2 h |
| Monitorização/analytics | 0,5 dia (opcional) |

## Manutenção

- Conteúdo: editar `prototype/index.html` (ou Markdown, se essa decisão for tomada), `npm run
  build`, PR. Sem atualizações de CMS/plugins.
- Dependências: renovar Playwright/Lighthouse/sharp por PR; CI apanha regressões.
- Revisão anual: links, direitos, contacto, Core Web Vitals de campo (se analytics).

## Verificado vs. inferido

O estado das fases, o preview, os gates e o rollback foram executados; os prazos indicativos são
estimativas e dependem das aprovações do dono.
