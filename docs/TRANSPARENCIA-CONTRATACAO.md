# Transparência na contratação — contrato digital, "Antes de contratar" e FAQ

## Onde fica o conteúdo (fonte única)

`scripts/seo/trust.py` guarda todo o texto. Ele contém:

- o aviso de contrato digital;
- a lista do que o contrato registra;
- o bloco "Antes de contratar";
- o FAQ de contratação;
- os avisos curtos do produto e da hospedagem.

Depois de editar esse arquivo, rode:

```bash
python3 scripts/seo/build_service_pages.py   # páginas de serviço
python3 scripts/seo/build_trust.py           # home, hospedagem e produto (entre <!-- trust:NOME -->)
python3 scripts/asset-versions.py
```

### Onde o conteúdo aparece

| Página | O que aparece |
|---|---|
| Home | selo perto dos botões principais; seção `#antes-de-contratar` com o cartão `#contrato`; 10 perguntas de contratação no FAQ; aviso junto do formulário de contato |
| Serviços (4 páginas) | selo no topo; seção "Antes de contratar" antes do convite final |
| `/hospedagem/` | aviso curto em "Condições" |
| `/loja/produto/` | aviso curto abaixo do produto (só aparece com um produto carregado); item "Contrato digital" no bloco Contratar |

Os dados de cada produto ficam no painel, em **Produtos → Condições comerciais**, e não no código. São eles:

- o que está e o que não está incluído;
- o prazo;
- as etapas;
- as revisões;
- hospedagem e domínio;
- o suporte;
- propriedade e código-fonte;
- os custos adicionais;
- o FAQ do produto.

A página do produto já mostra esses dados. O que não foi informado aparece como "Sob consulta".

## O que o site afirma, e de onde vem cada afirmação

- **"Todos os projetos e produtos contratados contam com contrato digital."** É a orientação da CAVAX (documento de atualizações de 06/12/2026).
- **"Antes do início do trabalho"** já está confirmado no fluxo da loja, que funciona assim:
  - o checkout exige o aceite do resumo das condições antes do pagamento;
  - a cópia fica no pedido (`order-contract.js`);
  - o projeto só começa com o pagamento confirmado.
- **Pagamento na loja:** Pix ou cartão pelo Mercado Pago, com o parcelamento de cada produto. Isso segue a integração atual.
- **Hospedagem:** termos e plano são aceitos no modal de contratação, antes do pagamento.

## Pendências: a CAVAX precisa confirmar ou preencher

1. **Projetos sob orçamento (fora da loja).** Como o contrato é enviado e assinado hoje (ferramenta, e-mail, PDF)? É sempre antes de começar? O site diz "documento para leitura e assinatura antes do início do trabalho".
2. **Landing Page Express.** Nenhum desses dados foi publicado no código. Depois de confirmar, preencha no painel do produto:
   - prazo de 7 a 10 dias úteis após pagamento e materiais;
   - 2 rodadas de ajustes;
   - entrega dos arquivos e do código-fonte;
   - possibilidade de migrar para outra hospedagem;
   - taxa única de publicação de R$ 14,99;
   - domínio grátis no 1º ano com a hospedagem CAVAX.
3. **Preço da hospedagem.** O documento fala em "a partir de R$ 29,99/mês", mas o plano Start cadastrado é **R$ 29,90/mês**. Confirme qual é o certo.
4. **Campanha PERDEUBLACK** (R$ 600,40, de R$ 750,50): não foi publicada. Se ainda estiver valendo, cadastre como cupom no painel, com validade.
5. **Nota fiscal:** o site não fala nada sobre isso. Atualize depois da validação contábil.
6. **Suporte pós-entrega, cancelamento e reembolso por produto.** Preencha em Condições comerciais de cada produto. A política geral continua em `/trocas-e-devolucoes/`.
7. **Produtos com "Sob consulta"** na página: complete os campos no painel.
