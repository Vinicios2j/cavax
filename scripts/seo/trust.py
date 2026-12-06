"""Transparência na contratação — FONTE ÚNICA do aviso de contrato digital, do bloco "Antes de contratar"
e do FAQ de contratação.

Usado por:
  - scripts/seo/build_service_pages.py  (páginas de serviço, geradas)
  - scripts/seo/build_trust.py          (home, hospedagem e página de produto, entre marcadores <!-- trust:... -->)

Depois de editar este arquivo:  python3 scripts/seo/build_service_pages.py && python3 scripts/seo/build_trust.py
                                 && python3 scripts/asset-versions.py

REGRAS (não quebrar sem confirmação da CAVAX):
  - Só o contrato digital é GLOBAL. Código-fonte, hospedagem, domínio, revisões, suporte e prazos variam por
    produto: aqui eles aparecem apenas como "quando fizer parte do produto". Os valores reais de cada produto
    ficam no painel (Produtos → Condições comerciais) e aparecem na página do produto.
  - Nada de preço, cupom, prazo, garantia, nota fiscal, selo, número de clientes ou depoimento.
  - Formatação permitida: **negrito**, <em>…</em> e [texto](/link-interno).
"""

CONTRACT = {
    'id': 'contrato',
    'badge': 'Contrato digital em todos os projetos',
    'title': 'Contrato digital em <em>todos os projetos</em>',
    # Texto institucional principal. "Antes do início do trabalho" confirmado no fluxo da loja (aceite no checkout,
    # antes do pagamento; o projeto só começa depois do pagamento confirmado). Projetos sob orçamento: ver pendências.
    'text': (
        'Todos os projetos e produtos contratados com a CAVAX contam com contrato digital. Antes do início do '
        'trabalho, as condições da contratação são formalizadas em documento para leitura e assinatura, com '
        'escopo, valores, prazos, entregáveis e responsabilidades definidos conforme o produto ou serviço.'
    ),
    'store_note': (
        'Nas compras pela [loja](/loja/), o resumo das condições do produto aparece no checkout para leitura e '
        'aceite antes do pagamento, e uma cópia fica registrada no seu pedido.'
    ),
    'list_title': 'O que o contrato registra, conforme o produto ou projeto',
    'items': [
        'Identificação das partes.',
        'Produto ou serviço contratado e o escopo incluído.',
        'Preço, forma e condições de pagamento.',
        'Prazo estimado e quando a contagem começa.',
        'Entregáveis e formato de entrega.',
        'Quantidade de revisões ou ajustes, quando houver.',
        'O que o cliente precisa fornecer (textos, imagens, logotipo e outros materiais).',
        'Suporte, manutenção e serviços adicionais, quando houver.',
        'Regras de cancelamento, reembolso e alterações de escopo.',
        'Propriedade intelectual, arquivos e código-fonte, quando aplicável.',
        'Hospedagem, domínio, renovação e migração, quando aplicável.',
    ],
    'footnote': (
        'Código-fonte, hospedagem, domínio, revisões e suporte só fazem parte do contrato quando estão incluídos '
        'no produto ou projeto contratado. O contrato formaliza as condições acordadas entre você e a CAVAX.'
    ),
}

BEFORE_HIRING = {
    'id': 'antes-de-contratar',
    'title': 'Antes de contratar, <em>condições claras.</em>',
    'intro': (
        'Você não precisa chamar a equipe para entender como funciona a contratação. Cada produto e cada '
        'proposta deixam claro:'
    ),
    'cards': [
        ('Escopo', 'O que está incluído e o que não está incluído no produto ou projeto.'),
        ('Prazo', 'O prazo estimado e o momento em que a contagem começa.'),
        ('Entregas e ajustes', 'O que é entregue no final e quantas rodadas de ajustes estão previstas, quando houver.'),
        ('Custos', 'Preço, formas de pagamento e custos que podem existir à parte, como hospedagem, domínio, publicação ou manutenção.'),
    ],
    'note': (
        'Nos produtos da [loja](/loja/), essas informações ficam na própria página do produto: '
        '"O que está incluído", "Como funciona", "Hospedagem e domínio", "Suporte", "Propriedade e acessos" e '
        '"Custos adicionais". Nos projetos sob orçamento, elas vêm na proposta e são formalizadas no contrato.'
    ),
}

# FAQ de contratação (home). Respostas gerais: o que varia por produto aponta para a página do produto/proposta.
HIRING_FAQ = [
    (
        'Todos os projetos têm contrato?',
        'Sim. Todos os projetos e produtos contratados com a CAVAX são formalizados por contrato digital, com as '
        'condições específicas daquela contratação.',
    ),
    (
        'Quando recebo o contrato?',
        'Antes do início do trabalho, para você ler as condições e assinar digitalmente. Nas compras pela '
        '[loja](/loja/), o resumo das condições aparece no checkout para aceite antes do pagamento, e a cópia fica '
        'registrada no seu pedido.',
    ),
    (
        'O que o contrato informa?',
        'O escopo contratado, valores e forma de pagamento, prazos, entregáveis, responsabilidades de cada parte, '
        'revisões e as condições específicas do produto ou serviço, como suporte, propriedade dos arquivos, '
        'hospedagem e domínio, quando fizerem parte da contratação.',
    ),
    (
        'O site ou o sistema será meu?',
        'Depende do produto. Quando a entrega de arquivos, código-fonte ou titularidade faz parte da contratação, '
        'isso fica descrito no contrato e, nos produtos da loja, na seção "Propriedade e acessos" da página do produto.',
    ),
    (
        'A hospedagem é obrigatória?',
        'Hospedagem e domínio são tratados separadamente em cada produto: a página do produto, a proposta e o '
        'contrato informam se estão incluídos, se são opcionais ou se ficam por sua conta. A CAVAX também tem '
        '[planos de hospedagem](/hospedagem/), contratados à parte.',
    ),
    (
        'Qual é o prazo de entrega?',
        'O prazo varia por produto e por projeto. Ele aparece na página do produto ou na proposta, junto com o '
        'momento em que a contagem começa, e fica registrado no contrato.',
    ),
    (
        'Posso pedir alterações?',
        'A quantidade de rodadas de ajustes também varia por produto e fica descrita na página do produto e no '
        'contrato. Pedidos fora do escopo contratado podem mudar valor e prazo, e são combinados com você antes.',
    ),
    (
        'Existe suporte depois da entrega?',
        'Depende do produto. O período, o canal e o que está coberto pelo suporte incluído aparecem na seção '
        '"Suporte" da página do produto e no contrato. Manutenção contínua pode ser contratada à parte.',
    ),
    (
        'Existem custos adicionais?',
        'Quando existem, ficam separados do preço: hospedagem, domínio depois do período incluído, publicação, '
        'manutenção ou outros serviços aparecem em "Custos adicionais", na página do produto, e no contrato.',
    ),
    (
        'Como funciona o pagamento?',
        'Na [loja](/loja/), o pagamento é feito por Pix ou cartão de crédito, processado pelo Mercado Pago, com o '
        'parcelamento informado em cada produto. O trabalho começa depois que o pagamento é confirmado. Em projetos '
        'sob orçamento, as condições de pagamento vêm na proposta e no contrato.',
    ),
]

# Versão curta para a página de produto da loja e para a hospedagem.
COMPACT = {
    'product': (
        'Este produto também é contratado com contrato digital: o resumo das condições aparece no checkout para '
        'leitura e aceite antes do pagamento, e uma cópia fica registrada no seu pedido.'
    ),
    'hosting': (
        'A hospedagem também é contratada com contrato digital: as condições da hospedagem, os termos de compra, o '
        'plano, o valor e a periodicidade são apresentados para leitura e aceite antes do pagamento.'
    ),
}

WHATSAPP_TEXT = 'Olá, CAVAX! Tenho uma dúvida sobre as condições de contratação.'


# ---------------------------------------------------------------------------------------------- renderização
import html as _html
import re as _re
from urllib.parse import quote as _quote

WHATSAPP = '5521999287921'  # número oficial já publicado no site
ARROW = '<svg class="i i-arrow" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="M4.5 11.5l7-7M6 4.5h5.5V10"/></svg>'
DOC_ICON = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5"/><path d="m9 14.5 2 2 4-4"/></svg>'
e = _html.escape


def para(text):
    """Texto com **negrito**, <em> e [link](/interno) controlados por nós; o resto é escapado."""
    out = e(text).replace('&lt;em&gt;', '<em>').replace('&lt;/em&gt;', '</em>')
    out = _re.sub(r'\*\*(.+?)\*\*', r'<strong>\1</strong>', out)
    out = _re.sub(r'\[(.+?)\]\((/[^)\s]*)\)', r'<a class="text-link-inline" href="\2">\1</a>', out)
    return out


def wa_link(text=WHATSAPP_TEXT):
    return f'https://wa.me/{WHATSAPP}?text={_quote(text)}'


def contract_items_html():
    items = ''.join(f'<li>{para(i)}</li>' for i in CONTRACT['items'])
    return f'<ul class="contract-items">{items}</ul><p class="contract-footnote">{para(CONTRACT["footnote"])}</p>'


def contract_card_html(quote_url='/#contato'):
    c = CONTRACT
    return f'''<article class="contract-card" id="{c['id']}" aria-labelledby="{c['id']}Title">
          <div class="contract-head"><span class="contract-icon">{DOC_ICON}</span><h3 id="{c['id']}Title">{para(c['title'])}</h3></div>
          <p class="contract-text">{para(c['text'])}</p>
          <p class="contract-store">{para(c['store_note'])}</p>
          <details class="contract-details"><summary>{e(c['list_title'])}</summary>{contract_items_html()}</details>
          <div class="contract-actions">
            <a class="btn btn-primary" href="{e(quote_url)}">Solicitar proposta {ARROW}</a>
            <a class="text-link" href="{e(wa_link())}" target="_blank" rel="noopener">Tirar dúvidas sobre a contratação {ARROW}<span class="sr-only"> (abre em nova aba)</span></a>
          </div>
        </article>'''


def before_hiring_html(variant='home', quote_url='/#contato', alt=False):
    """Seção "Antes de contratar" (cartões + contrato digital). variant: 'home' ou 'service'."""
    b = BEFORE_HIRING
    sid = b['id']
    cards = ''.join(
        f'<li class="trust-card"><span class="trust-n">{n:02d}</span><h3>{e(t)}</h3><p>{para(x)}</p></li>' for n, (t, x) in enumerate(b['cards'], 1)
    )
    if variant == 'home':
        open_tag = f'<section class="trust-section section" id="{sid}" aria-labelledby="{sid}Title">'
        head = f'<div class="section-intro"><h2 id="{sid}Title">{para(b["title"])}</h2><p>{para(b["intro"])}</p></div>'
    else:
        open_tag = f'<section class="service-section trust-section{" alt" if alt else ""}" id="{sid}" aria-labelledby="{sid}Title">'
        head = f'<h2 id="{sid}Title">{para(b["title"])}</h2>\n        <p class="service-intro">{para(b["intro"])}</p>'
    return f'''    {open_tag}
      <div class="wrap">
        {head}
        <div class="trust-layout">
          <ul class="trust-cards" role="list">{cards}</ul>
          {contract_card_html(quote_url)}
        </div>
        <p class="trust-note">{para(b['note'])}</p>
      </div>
    </section>'''


def compact_html(kind):
    """Aviso curto (página de produto e hospedagem)."""
    tid = f'contratoAviso-{kind}'
    return f'''<aside class="contract-compact" aria-labelledby="{tid}">
          <span class="contract-icon">{DOC_ICON}</span>
          <div>
            <p class="contract-compact-title" id="{tid}">{e(CONTRACT['badge'])}</p>
            <p>{para(COMPACT[kind])}</p>
            <details class="contract-details"><summary>{e(CONTRACT['list_title'])}</summary>{contract_items_html()}</details>
            <a class="text-link" href="/#antes-de-contratar">Como funciona a contratação {ARROW}</a>
          </div>
        </aside>'''


def faq_items_html():
    return ''.join(f'<details><summary>{e(q)}</summary><p>{para(a)}</p></details>' for q, a in HIRING_FAQ)


CHECK_ICON = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M12 3l7 3v5c0 4.4-3 8.3-7 9.5-4-1.2-7-5.1-7-9.5V6z"/><path d="m8.5 12 2.4 2.4 4.6-4.8"/></svg>'


def badge_html(href='#contrato', cls='hero-trust'):
    return f'<p class="{cls}">{CHECK_ICON}<a href="{e(href)}">{e(CONTRACT["badge"])}</a></p>'


def contact_note_html():
    return (
        f'<p class="contact-trust">{CHECK_ICON}<span><strong>{e(CONTRACT["badge"])}.</strong> '
        'As condições do seu projeto são formalizadas em documento para leitura e assinatura antes do início do trabalho. '
        '<a class="text-link-inline" href="#contrato">Saiba como funciona</a></span></p>'
    )
