# Relatório final — Redesign premium CAVAX

**Status: APROVADO COM RESSALVAS**

| Item | Resultado |
|---|---|
| Testes executados | 176 (E2E) + auditoria SEO + 6 testes unitários + verificação de sintaxe de 18 arquivos JS |
| Aprovados | 176/176 E2E; 6/6 unitários; SEO 0 erros |
| Reprovados | 0 |
| Não executados | checkout/pagamento, conta logada, envio real de formulário (exigem backend/produção, propositalmente não tocados); INP; teste em aparelho físico |
| Bugs encontrados | 7 (4 preexistentes) |
| Bugs corrigidos | 7 |
| Bugs pendentes | 0 |
| Cobertura medida | funcional (ver COVERAGE.md); cobertura de código não medida |

## Ressalvas / limitações
- Métricas de desempenho medidas em localhost sem throttling: servem para comparar, não equivalem ao campo.
- Parallax do hero e tilt dependem de ponteiro fino real; verificados só visualmente.
- `assets/js/lib/*.js` (incluindo o novo `motion.js`) é importado sem `?v=` (padrão preexistente do projeto): após publicar, o cache do navegador pode servir a versão anterior por alguns minutos.
- Avisos de copy-lint mantidos: travessões no texto original de `scripts/seo/pages.py`.
- Avisos SEO preexistentes mantidos (robots/noindex de checkout e pedido; /loja/produto/ fora do sitemap).

## Evidências
`qa/evidence/antes-*.jpg` e `qa/evidence/depois-*.jpg` (home desktop/mobile, automação de WhatsApp, loja, 404, criação de sites mobile).


---

# Simulador de sites e portfólio interativo — 08/12/2026 (branch `simulador-modelos`, não publicado)

**Status: APROVADO COM RESSALVAS** — tudo implementado e testado localmente; a publicação depende de autorização e de
um ajuste na Cloudflare (sem ele a prévia não abre em produção, veja "Pendências").

## Entregue
- 39 prévias navegáveis (13 tipos × 3 estilos): 18 dos 6 produtos ativos + 21 dos 7 tipos futuros (estes só no painel e no QA local).
- Simulador `/loja/modelos/`: tipo, estilo com miniaturas reais, prévia em iframe isolado (computador/tablet/celular, tela cheia),
  assistente de marca (nome, logo, segmento, descrição, serviços, objetivos, perguntas condicionais, 3 cores), recomendação
  explicável, comparação de até 2 alternativas, "Continuar com o produto original" e "Escolher este estilo" (volta ao produto sem comprar).
- Página do produto: botão "Visualizar modelos de site" ao lado das chamadas comerciais, miniaturas e referência do estilo escolhido.
- Painel (cavax-back): seção Simulador com status, slug+SKU conferidos, estilos e prévia isolada.
- Documentação: `docs/SIMULADOR.md`, `docs/simulador-pendencias-catalogo.md`, `cavax-back/docs/CSP.md` (exceção por caminho).

## Matriz das 39 combinações (e2e, 1440 px; também 360 px sem WebGL e 768 px)
| Tipo | Imersivo 3D | Moderno 2D | Híbrido | Produto |
|---|---|---|---|---|
| landing-express | ok | ok | ok | CVX-WEB-001 |
| landing-premium | ok | ok | ok | CVX-WEB-002 |
| institucional | ok | ok | ok | CVX-WEB-003 |
| personalizado | ok | ok | ok | CVX-WEB-004 |
| portfolio | ok | ok | ok | CVX-WEB-005 |
| blog | ok | ok | ok | CVX-WEB-006 |
| loja-express | ok | ok | ok | futuro (rascunho, sem produto) |
| loja-premium | ok | ok | ok | futuro (rascunho, sem produto) |
| catalogo | ok | ok | ok | futuro (rascunho, sem produto) |
| agendamento | ok | ok | ok | futuro (rascunho, sem produto) |
| cardapio | ok | ok | ok | futuro (rascunho, sem produto) |
| imobiliario | ok | ok | ok | futuro (rascunho, sem produto) |
| cursos | ok | ok | ok | futuro (rascunho, sem produto) |

## Testes
| Suíte | Resultado |
|---|---|
| Recomendador + briefing + logo + paridade (`node --test qa/sim/*.test.mjs`) | 17/17 |
| Back unitários/integração (`npm test`, inclui `tests/simulator.test.js`) | 101/101 |
| E2E simulador (`npm run test:e2e:sim`) — 39 combinações, interações de sandbox, marca/XSS/logo, logo inválido, recomendação/comparação, retorno ao produto, painel/erro da API, responsivo + axe | 8/8 |
| E2E site (`npm run test:e2e`) — regressão | 18/18 |
| CSP (`npm run test:csp`) — incluindo política por caminho | 8/8 |
| QA do site (`qa/e2e.cjs`) — regressão | 176/176 |
| SEO audit | 0 erros (avisos: noindex esperado em `/loja/modelos/` e na prévia) |
| `asset-versions --check` | OK |

Total: 328 testes executados, 328 aprovados, 0 reprovados. Cobertura de linhas não medida (sem ferramenta de cobertura no projeto).

## Bugs
- BUG-009 (contraste nas prévias, incluindo transições congeladas no modo movimento reduzido): corrigido; axe sem violações graves em todas as páginas das 39 combinações.
- Ajustes durante o desenvolvimento (antes de qualquer entrega): campo "name" do formulário colidia com `form.name`; estilos do catálogo vêm como lista (não objeto); prévia abria em tamanho computador no celular.

## Evidências
`qa/evidence/sim/` (matriz, simulador em 360/390/768/1440, amostras das prévias) e as 39 miniaturas em `assets/images/sim/` (capturas reais).

## Pendências (precisam da sua autorização)
1. Cloudflare: liberar o enquadramento de `/loja/modelos/demo/*` (hoje `X-Frame-Options: DENY`) e aplicar as políticas por caminho (`docs/CSP.md`).
2. Conflitos do catálogo (`docs/simulador-pendencias-catalogo.md`) — nada foi alterado no cadastro.
3. Indexação de `/loja/modelos/` (hoje `noindex, follow`, fora do sitemap).
4. Merge/push dos branches `simulador-modelos` (site e back) e deploy do back (migração 012, rotas e eventos).

## Limitações
- WebGL validado no Chromium headless (SwiftShader); Firefox/Safari reais e GPUs de celular não testados.
- Tela cheia nativa testada pelo botão "Sair da tela cheia"; o Esc nativo do navegador não é simulável no headless.
