# Simulador de sites e portfólio interativo — manutenção

Página pública: `/loja/modelos/` (com `?p=<slug>&tipo=<tipo>&estilo=<estilo>`). Prévias: `/loja/modelos/demo/`.
Painel: seção **Simulador** (`/admin/simulador`, repositório cavax-back).

## Como funciona

| Parte | Onde | O que faz |
|---|---|---|
| Catálogo vivo | back `GET /api/v1/simulator/catalog` (`src/services/simulator.service.js`) | Só tipos **publicados** cujo produto existe, está ativo, disponível e tem **slug e SKU iguais** ao configurado. Preço, prazo, páginas e recursos vêm do produto, na hora. |
| Registro | `assets/js/sim/registry.js` | Tipos (13), estilos (3), objetivos, segmentos, limites e o que cada **demonstração** sabe fazer. Nada comercial. |
| Recomendador | `assets/js/sim/recommend.js` | Regras fixas e explicáveis. Só recomenda produto ativo. "Opcional", "Sob consulta" e conflitos do cadastro nunca contam como incluídos. Sem percentual, sem IA, nada enviado. |
| Briefing e logo | `assets/js/sim/brief.js` + `assets/js/simulator.js` | Texto limpo e limitado; logo só PNG/JPEG/WebP conferido pelos bytes, até 5 MB e 4000 px, redesenhado num canvas (vira um PNG novo). SVG e URL remota recusados. Tudo fica no navegador. |
| Prévia | `loja/modelos/demo/` + `assets/js/sim/demo/*.js` + `assets/css/sim-demo.css` | Roda em `<iframe sandbox="allow-scripts">` (origem opaca, sem cookies, sem rede: `connect-src 'none'`). Recebe tipo, estilo e marca por `postMessage` e monta tudo com `textContent`. WebGL próprio (`gl.js`) com troca automática para ilustração 2D. |
| Produto | `assets/js/site-product.js` | Se o produto tem modelos publicados: botão "Visualizar modelos de site" ao lado das chamadas comerciais, miniaturas dos estilos e, na volta, a referência do estilo escolhido (com "Copiar referência"). **Nunca adiciona ao carrinho.** |

Limites respeitados pelas prévias (conferidos no e2e): Express 1 página/5 seções · Premium 1 página/10 seções ·
Institucional 6 páginas · Personalizado 10 · Portfólio 4 · Blog 7 · Loja Express 6 · Loja Premium 9 · Catálogo 4 ·
Agendamento 5 · Cardápio 4 · Imobiliário 5 · Cursos 6.

Eventos de analytics (só com consentimento, sem dado pessoal): `preview_opened`, `style_selected`,
`recommendation_shown`, `return_to_product`. Nenhum evento de compra.

## Rodar e testar localmente

```bash
cd cavax-site && python3 -m http.server 8098
```
- Prévia direta (QA): `http://localhost:8098/loja/modelos/demo/?tipo=blog&estilo=hibrido` (`&gl=0` força o modo sem WebGL).
- Simulador com todos os tipos (inclusive futuros), **só em localhost**: `/loja/modelos/?qa=1` (precisa da API; em produção o parâmetro não tem efeito).

Testes:
```bash
node --test qa/sim/recommend.test.mjs                 # recomendador, briefing, logo (site)
cd ../cavax-back && npm test                          # inclui tests/simulator.test.js
npm run test:e2e:sim                                  # 39 combinações + jornadas + axe
CAVAX_EVIDENCE_DIR=/tmp/ev npm run test:e2e:sim       # idem, salvando capturas 360/768/1440
npm run test:csp                                      # CSP por caminho
```
Miniaturas dos estilos (capturas reais das prévias, 480×300):
```bash
cd cavax-site && NODE_PATH=../cavax-back/node_modules node qa/sim/thumbs.cjs
```
Depois de mudar CSS/JS: `python3 scripts/asset-versions.py`.

## Tarefas comuns

**Ligar um produto novo a um tipo existente** — cadastre o produto no painel (Produtos). Em Simulador → tipo → informe
slug **e** SKU exatos, escolha os estilos e publique. Se o produto sair do ar, mudar de SKU ou esgotar, o tipo some do
público sozinho (o painel mostra o motivo).

**Tirar um tipo do ar** — Simulador → tipo → status "Rascunho". Some do simulador e da página do produto na hora.

**Esconder um estilo** — desmarque o estilo no tipo (pelo menos um tem de ficar).

**Lançar um tipo futuro** — criar o produto real é decisão comercial (preço, prazo, escopo, contrato). Depois, ligar
slug/SKU no painel e publicar. A prévia já existe.

**Adicionar um tipo novo** — (1) `registry.js`: entrada em `TYPES` com limites, `caps`, `serves`, `segments`;
(2) `demo/types.js`: mesma chave com `family` e limites; (3) família em `demo/fam-sites.js` ou `demo/fam-commerce.js`
(`pages()` dentro do limite e `render()` com as três composições); (4) back `src/config/simulator-types.js` + migração
para criar a linha em rascunho; (5) miniaturas; (6) incluir o tipo em `LIMITS` de `tests/e2e/simulator.e2e.js`.

## Antes de publicar (pendente de autorização)

1. **Cloudflare (obrigatório para a prévia aparecer em produção):** hoje o site manda `X-Frame-Options: DENY` em
   todos os caminhos, o que impede o iframe da prévia. Para `/loja/modelos/demo/*`: não enviar `X-Frame-Options`
   e usar a CSP de `DEMO_CSP` (`cavax-back/scripts/front-csp.js`), que limita quem pode emoldurar
   (`frame-ancestors 'self' https://cavax.com.br https://www.cavax.com.br https://api.cavax.com.br`). Para
   `/loja/modelos/*`: a CSP geral + `frame-src 'self'` (`SIM_CSP`). Detalhes em `cavax-back/docs/CSP.md`.
2. **Back:** publicar a migração `012_simulator` (cria as 13 linhas; não toca em produtos) e as rotas; os 4 eventos
   novos de analytics são aceitos pelo coletor.
3. **Catálogo:** decidir os conflitos de `docs/simulador-pendencias-catalogo.md`.
4. A página `/loja/modelos/` está com `noindex, follow` e fora do sitemap até sua revisão; as prévias são sempre `noindex`.
