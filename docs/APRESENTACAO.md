# Central de apresentação comercial — `/apresentacao/`

Ferramenta do representante para reuniões presenciais (celular primeiro). Não está em nenhum menu, no sitemap
nem no `robots.txt`; tem `noindex, nofollow`. **Isso não é controle de acesso**: quem tiver o link abre a página,
então ela só mostra o que já é público no site e na loja.

## O que tem
| Bloco | De onde vem |
|---|---|
| Segmento do cliente (6: oficina, assistência técnica, barbearia/salão, clínica, restaurante, loja) | `assets/js/lib/presentation-data.js` → segmentos do simulador |
| Vídeo institucional (YouTube, só carrega ao tocar) e vídeo do VATEC OS | os mesmos da página inicial |
| Serviços | os mesmos textos da seção "Soluções" da home |
| Demonstrações por segmento | modelos do simulador (`/loja/modelos/demo/?tipo=&estilo=&seg=`), abertos em nova aba, com selo "Prévia demonstrativa"; só tipos com produto à venda (nunca os futuros) |
| Portfólio | `GET /portfolio` (cadastro do painel); a seção some se não houver itens |
| Produtos, PIX, prazo e parcelas | `GET /products`, `/products/:slug/installments` e `/simulator/catalog` (prazo cadastrado) — no momento da consulta, com horário e botão "Atualizar" |
| Hospedagem | `GET /hosting/plans` |
| Contrato digital | bloco "Antes de contratar" gerado por `scripts/seo/build_trust.py` (mesmo texto das páginas de serviço) |
| Orçamento | o mesmo formulário da home (`#contactForm`, tratado por `main.js`, `POST /contact`) + WhatsApp |

Sem a API, a página avisa e não mostra nenhum valor. Nada é inventado no front: nem preço, nem parcela, nem prazo.

## Comportamento
- O segmento escolhido fica só na aba (`sessionStorage` `cavax_apresentacao_seg`); muda demonstrações, a aba
  ativa e a mensagem do WhatsApp ("…sobre um projeto para minha oficina…"). Nenhum dado pessoal na URL.
- "Enviar ao cliente" (ícone de compartilhar): usa o compartilhamento do aparelho; sem ele, copia o link.
- Barra inferior fixa (Início, Demos, Preços, Contrato, Orçamento) com destaque da seção visível.
- Movimento reduzido respeitado; alvos de toque com pelo menos 44 px.

## Segurança
- CSP: a política geral do site, sem exceção (não há iframe; as demonstrações abrem em nova aba).
- Sem script inline; textos da API sempre escapados.
- Não mexe em checkout, API, banco, GTM nem cabeçalhos.

## Demonstrações novas
Foram criados dois segmentos de conteúdo demonstrativo no simulador: **oficina** e **assistencia** (textos
genéricos, sem números, garantias ou depoimentos). Miniaturas reais por segmento em
`assets/images/sim/seg/<segmento>/<tipo>-<estilo>.jpg`, geradas por:

```bash
NODE_PATH=../cavax-back/node_modules node qa/sim/thumbs.cjs http://127.0.0.1:PORTA --segmentos
```

## Testes
- `node --test qa/presentation/data.test.mjs` — segmentos, tipos, miniaturas, noindex, nenhum link público.
- `npm run test:e2e:apresentacao` (cavax-back) — navegador real com API local e banco temporário.

## Atendimento (WhatsApp do cliente)

- Ao abrir a central pela primeira vez na aba, aparece **Iniciar atendimento**: nome e empresa (opcionais) e o WhatsApp do cliente, com DDD. "Agora não" dispensa; o botão **Cliente**, no topo, reabre a qualquer momento.
- Com o cliente informado:
  - o botão **WhatsApp** do topo abre a conversa **com o cliente**, com uma saudação;
  - os botões de enviar (demonstrações e produtos) abrem o WhatsApp do cliente com o link;
  - a seção Contato mostra **Enviar resumo no WhatsApp**, com os modelos e produtos vistos na reunião, valores do dia e links;
  - o formulário de orçamento já vem com nome e WhatsApp preenchidos;
  - o WhatsApp da CAVAX continua disponível na seção Contato.
- Privacidade: os dados ficam só no navegador do representante, nesta aba (`sessionStorage`). Não vão para a API, analytics nem URL do site; saem apenas quando o representante abre o WhatsApp. **Encerrar** apaga tudo (feche ao terminar a reunião, principalmente em aparelho compartilhado).
