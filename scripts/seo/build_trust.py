#!/usr/bin/env python3
"""Aplica o conteúdo de scripts/seo/trust.py nas páginas escritas à mão (home, hospedagem, produto da loja).

Uso:  python3 scripts/seo/build_trust.py      (depois: python3 scripts/asset-versions.py)

Substitui só o que estiver entre os marcadores  <!-- trust:NOME -->  e  <!-- /trust:NOME -->.
O resto da página não é tocado. As páginas de serviço usam o mesmo conteúdo via build_service_pages.py.
"""
import os
import re
import sys

sys.path.insert(0, os.path.dirname(__file__))
import trust  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))

BLOCKS = {
    'index.html': {
        'badge': lambda: trust.badge_html('#contrato'),
        'before-hiring': lambda: trust.before_hiring_html('home', '#contato'),
        'faq': trust.faq_items_html,
        'contact': trust.contact_note_html,
    },
    'apresentacao/index.html': {
        'before-hiring': lambda: trust.before_hiring_html('service', '#contato', alt=True),
    },
    'hospedagem/index.html': {
        'hosting': lambda: trust.compact_html('hosting'),
    },
    'loja/produto/index.html': {
        # Fica oculto até o produto carregar (site-product.js remove o hidden); some em "produto não encontrado".
        'product': lambda: f'<section class="contract-strip" data-contract-notice hidden aria-label="Contrato digital">\n      <div class="wrap">\n        {trust.compact_html("product")}\n      </div>\n    </section>',
    },
}


def apply(path, blocks):
    full = os.path.join(ROOT, path)
    with open(full, encoding='utf-8') as fh:
        text = fh.read()
    for name, render in blocks.items():
        pattern = re.compile(rf'(<!-- trust:{re.escape(name)} -->)(.*?)(<!-- /trust:{re.escape(name)} -->)', re.S)
        if not pattern.search(text):
            sys.exit(f'ERRO: marcador trust:{name} não encontrado em {path}')
        text = pattern.sub(lambda m: f'{m.group(1)}\n{render()}\n{m.group(3)}', text, count=1)
    with open(full, 'w', encoding='utf-8') as fh:
        fh.write(text)
    print(f'atualizado {path}: {", ".join(blocks)}')


if __name__ == '__main__':
    for p, b in BLOCKS.items():
        apply(p, b)
