# Simulador de sites — pendências do catálogo

Levantamento feito em 08/12/2026 a partir da API pública (`/api/v1/products/:slug`) dos 6 produtos ativos.
**Nada foi corrigido no catálogo:** preços, prazos, termos e cadastros continuam como estão, aguardando sua decisão.

Como o simulador trata cada conflito até lá: o recomendador **nunca conta como incluído** um item que está
"Opcional", "Sob consulta" ou com informação contraditória no próprio cadastro. Ele aparece como
"depende de confirmação" (a regra está em `assets/js/sim/registry.js`, campo `conflicts`, e em `assets/js/sim/recommend.js`).

## Produtos conferidos

| Tipo no simulador | Produto | SKU | Slug | Preço na data |
|---|---|---|---|---|
| landing-express | Landing Page Express | CVX-WEB-001 | landing-page-express | R$ 750,50 |
| landing-premium | Landing Page Premium | CVX-WEB-002 | landing-page-premium | R$ 1.494,22 |
| institucional | Site Institucional | CVX-WEB-003 | site-institucional | R$ 2.594,66 |
| personalizado | Site Personalizado Premium | CVX-WEB-004 | site-personalizado-premium | R$ 3.990,00 |
| portfolio | Site de Portfólio Profissional | CVX-WEB-005 | site-portfolio-profissional | R$ 1.192,27 |
| blog | Blog Profissional | CVX-WEB-006 | blog-profissional | R$ 1.690,00 |

Os preços acima são só registro do dia: o simulador e a página do produto leem o preço da API, nunca deste documento.

## Conflitos encontrados

| # | Produto | Conflito | Efeito no simulador | Decisão necessária |
|---|---|---|---|---|
| 1 | Express, Premium, Institucional, Portfólio, Blog | A descrição cita WhatsApp (botão/integração), mas a tabela técnica marca **"Opcional"** | WhatsApp aparece como "depende de confirmação ou contratação à parte" | Incluído ou opcional? Ajustar descrição **ou** tabela |
| 2 | Site Personalizado Premium | Tabela marca **painel administrativo, banco de dados e área de usuários como incluídos**, mas "Custos adicionais/Serviços opcionais" também lista os três como extras pagos | Os três ficam "sob confirmação" (não contam como incluídos) | Definir o que está no preço |
| 3 | Site de Portfólio | Banco de dados e painel **incluídos**, mas "Custos adicionais" lista "Painel administrativo" | Painel fica "sob confirmação" | Idem |
| 4 | Landing Page Premium | Propriedade: "Acesso ao banco: Incluído", mas **banco de dados: Não incluído** | Acesso ao banco não é prometido | Corrigir um dos dois |
| 5 | Site Institucional | Propriedade: acesso administrativo e ao banco **incluídos**, mas **painel e banco: Não incluído** | Não é prometido | Corrigir um dos dois |
| 6 | Todos | Hospedagem com situação **"Não incluído"** e, ao mesmo tempo, período "1 Mês" | O simulador não fala de hospedagem | Definir se há mês incluso |
| 7 | Express, Premium, Institucional, Personalizado, Portfólio | Prazo do resumo diferente do detalhe: Express 3–7 × 5–7 dias; Premium 7–15 × 10–15; Institucional 10–20 × 15–20; Personalizado 20–35 × 20–30; Portfólio 7–12 × 7–10 | O simulador mostra só o campo `estimate` do cadastro, sem recalcular | Escolher um prazo por produto |
| 8 | Hospedagem (documento × plano) | Documento cita R$ 29,99; o plano cadastrado é R$ 29,90 | Não usado no simulador | Corrigir o documento ou o plano |

## Tipos futuros (sem produto)

Loja Virtual Express, Loja Virtual Premium, Catálogo Digital, Site com Agendamento, Cardápio Digital com Pedidos,
Site Imobiliário e Portal de Cursos têm **demonstrações prontas** (21 prévias), mas ficam como **rascunho** no painel,
sem slug, SKU, preço, prazo, contrato ou checkout. No público, o recomendador só diz que o tipo ideal
"ainda não está disponível na loja e depende de orçamento sob consulta". Para lançar um deles é preciso criar o produto
real (decisão comercial sua) e então ligá-lo no painel (veja `docs/SIMULADOR.md`).
