# Histórico de testes

## 2026-11-28 — Baseline (antes do redesign)
- Capturas 15 rotas × 1440/390 com API mockada: 0 erros de console, 0 overflow horizontal.
- `scripts/seo/audit.py`: 0 erros, 3 avisos (preexistentes). `asset-versions.py --check`: OK. `gsc-report.test.mjs`: 6/6. `node --check` em todos os JS: OK.

## 2026-11-28 — Durante o desenvolvimento
- Capturas por seção após cada etapa (home, serviços, loja/conta/404) em 1440, 1024, 768 e 390.
- 1ª execução de `qa/e2e.cjs`: 161 aprovados, 7 reprovados (BUG-003, BUG-004 e 1 falso positivo de console no 422 simulado, ajustado no teste com justificativa).
- 2ª execução: 168/168.

## 2026-11-28 — Validação final
- Rodada 1 (funcionalidades): `qa/e2e.cjs` seções 1–5.
- Rodada 2 (jornadas): serviço → orçamento → envio (mock); loja → adicionar ao carrinho → carrinho. **176 aprovados, 0 reprovados.**
- Rodada 3 (segurança/build/regressão): SEO 0 erros/3 avisos preexistentes; versões de cache OK; 6/6 testes; JS válido; nenhum `style=""` inline; CSP idêntica ao commit anterior em todas as páginas; `cavax-back` sem alterações (`git status` vazio, HEAD a2129df); nenhuma requisição a terceiros.
- Métricas locais (localhost, Chromium headless, sem throttling): LCP desktop 120ms / mobile 108ms; CLS 0,0072 / 0,0016.

## 2026-12-06 — Transparência na contratação (branch `transparencia-contratacao`, não publicado)
- Rodada 1: `qa/e2e.cjs` **176/176**; `audit.py` 0 erros (4 avisos preexistentes); `asset-versions --check` OK; `node --check` OK.
- Rodada 2 (`cavax-back`, `npm run test:e2e`): **18/18**.
  - Novo teste "transparência": selo → `#contrato`, 11 itens, 4 cartões, FAQ, sem PERDEUBLACK/preço/nota fiscal, sem rolagem lateral em 1440/375.
  - O teste também cobre as 4 páginas de serviço com o bloco e o GTM preservado, o aviso na hospedagem e o aviso oculto com produto inexistente.
  - Produto: aviso visível com o produto carregado.
  - `/cavax-atendimento/` entrou nas checagens de layout e de acessibilidade (axe).
- Rodada 3: `test:csp` **7/7**; `npm test` **97/97**.
- Correção feita: o gerador das páginas de serviço não emitia mais `<meta name="cavax-gtm">` nem `<!--email_off-->`, que estavam só nas páginas publicadas. Os dois foram restaurados no gerador.


## 08/12/2026 — Simulador de sites (branch simulador-modelos)
- Rodada 1 (funcionalidades): recomendador/briefing/paridade 17/17; back 101/101 (simulator.test 4/4).
- Rodada 2 (jornadas): e2e simulador 8/8 — 39 combinações em 360 (sem WebGL)/768/1440, carrinho/agenda/sacola/filtros/progresso/busca/painel simulados, marca com XSS e logo, logo inválido, recomendação e comparação, produto → simulador → produto sem compra, rascunho no painel e erro da API.
- Rodada 3 (segurança/regressão): CSP 8/8 (política por caminho), e2e site 18/18, qa/e2e.cjs 176/176, audit 0 erros, asset-versions OK; axe sem violações graves no simulador e em todas as páginas das prévias.
- Bug: BUG-009 (contraste/transições nas prévias) corrigido e retestado.

## 2026-12-10 — Central de apresentação comercial (/apresentacao/, branch `apresentacao-comercial`)
- Rodada 1 (unitários): `qa/presentation/data.test.mjs` 5/5 + simulador (paridade/recomendador) 17/17.
- Rodada 2 (jornadas, navegador real, API local com banco temporário): `npm run test:e2e:apresentacao` **10/10**, repetido 3× sem falhas — segmentos, demos por segmento, preços/PIX/parcelas/hospedagem iguais à API, API fora do ar sem valores, portfólio, demo em nova aba, compartilhar, orçamento, layout 360/390/768/1440 (sem rolagem lateral, alvos ≥ 44 px), axe sem violações sérias (390 e 1280, movimento reduzido).
- Rodada 3 (regressão/segurança): back unit 101/101, e2e site 18/18, CSP 8/8 (inclui /apresentacao/ com a política geral, sem exceção), simulador 9/9, `qa/e2e.cjs` 176/176, audit 0 erros (aviso esperado: /apresentacao/ com noindex), asset-versions OK.
- Bugs: BUG-010 (miniaturas do segmento errado) corrigido; BUG-011 (asset-versions em duas passadas, preexistente) contornado.
- Não testado: aparelho físico (só emulação 360–1440 no Chromium); parcelas com a configuração real de produção (no teste vem da API local).

## 2026-12-10 — Home: cabeçalho enxuto + barra flutuante (visual da central de apresentação)
- Removidos da home: links do menu, botão de menu e o botão flutuante "Orçamento no WhatsApp" (o WhatsApp foi para o cabeçalho). Conta e carrinho mantidos. Demais páginas sem mudança.
- e2e site 19/19 (novo teste: cabeçalho, barra com 5 itens, alvos ≥ 44 px, destaque da seção, rodapé não fica sob a barra em 375 e 1440), qa/e2e.cjs 176/176 (teste do menu passou a usar /hospedagem/), CSP 8/8, apresentação 10/10, audit 0 erros.

## 2026-12-10 — Demonstrações com cara de site grande (vitrine da central de apresentação)
- Runtime das prévias: barra superior (telefone, horário, redes), rodapé completo (marca, navegação, serviços, contato, novidades, crédito "Site desenvolvido por CAVAX" com o logo oficial), profundidade 3D nos cartões (inclinação + brilho seguindo o ponteiro; desligado no toque e com movimento reduzido), grade bento sem buraco.
- Modo vitrine (`vitrine=1`, só na central): marca fictícia por segmento com emblema próprio e faixa "Marcas parceiras (nomes fictícios)". No simulador continua "Sua Marca" (espaço da marca do cliente) — teste garante.
- Central: estilo padrão Híbrido (3D); miniaturas por segmento e as 39 do simulador regeneradas.
- Testes: unit 22/22, simulador 9/9 (axe nas 39 combinações), apresentação 10/10 (novas checagens da vitrine), site 19/19, CSP 8/8, audit 0 erros. Vitrine: axe + rolagem lateral em 45 combinações × 390/1280 = 90 verificações, 0 problemas (após corrigir estouro de 2px do rodapé no celular).

## 2026-12-10 — Central v2: atendimento pelo WhatsApp do cliente, 3D e rodapé
- Atendimento: número do cliente (validação BR com DDD), botões de contato/envio e resumo da reunião indo para o WhatsApp dele; dados só em sessionStorage; "Encerrar" apaga.
- Visual: cena WebGL no topo (motor próprio do simulador, sem biblioteca externa), cartões com inclinação 3D, miniaturas em perspectiva, seção "Como trabalhamos", chamada final e rodapé institucional completo da home (CNPJ, links, contato).
- Testes: unit 24/24 (+2: telefone e resumo), apresentação 12/12 (+2: jornada do atendimento com verificação de que nome/telefone não saem em nenhuma requisição; axe no painel), simulador 9/9, site 19/19, CSP 8/8, qa/e2e.cjs, audit 0 erros, asset-versions OK.
- Ajustes durante o trabalho: cena 3D sobrepondo a grade de segmentos no desktop (limitada à área do título); passos do método herdando estilos da linha do tempo da home (texto oculto) — classe removida.
