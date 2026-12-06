#!/usr/bin/env python3
"""Preenche e confere os dados da empresa nos documentos legais do site estático.

As páginas legais têm marcadores visíveis  <mark class="pending">[A PREENCHER: rótulo]</mark>  onde falta
um dado que só a empresa pode informar. Este script troca SÓ esses marcadores pelos valores de
docs/dados-da-empresa.json (o resto da página não é tocado) e confere se sobrou algum.

Uso:
  python3 scripts/dados-da-empresa.py --preencher   (troca os marcadores cujo dado já foi informado)
  python3 scripts/dados-da-empresa.py --conferir    (lista o que falta; sai com 1 se houver marcador — use antes de publicar)
"""
import html
import json
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
DATA = ROOT / 'docs' / 'dados-da-empresa.json'
MARK = re.compile(r'<mark class="pending">\[A PREENCHER: ([^\]<]+)\]</mark>')


def fmt_cnpj(v: str) -> str:
    d = re.sub(r'\D', '', v or '')
    return f'{d[:2]}.{d[2:5]}.{d[5:8]}/{d[8:12]}-{d[12:]}' if len(d) == 14 else ''


def cnpj_ok(v: str) -> bool:
    d = re.sub(r'\D', '', v or '')
    if len(d) != 14 or len(set(d)) == 1:
        return False

    def dv(n):
        w = [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] if n == 12 else [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2]
        r = sum(int(d[i]) * w[i] for i in range(n)) % 11
        return 0 if r < 2 else 11 - r

    return dv(12) == int(d[12]) and dv(13) == int(d[13])


def values(data: dict) -> dict:
    razao = data.get('razao_social', '').strip()
    fantasia = data.get('nome_fantasia', '').strip()
    cnpj = data.get('cnpj', '').strip()
    if cnpj and not cnpj_ok(cnpj):
        sys.exit(f'CNPJ inválido em {DATA.name}: {cnpj}')
    return {
        # Sem a razão social o marcador continua (nome fantasia não substitui o nome empresarial).
        'razão social': f'{razao} (nome fantasia {fantasia})' if razao and fantasia else razao,
        'CNPJ': fmt_cnpj(cnpj),
        'endereço': data.get('endereco', '').strip(),
        'nome do encarregado': data.get('encarregado_nome', '').strip(),
        'e-mail do encarregado': data.get('encarregado_email', '').strip(),
        'comarca/foro': data.get('foro', '').strip(),
        'prazo para pagamento': data.get('prazo_pagamento', '').strip(),
        'prazos e formas de entrega': data.get('prazos_entrega', '').strip(),
        'prazos de retenção definidos pela empresa': data.get('prazos_retencao', '').strip(),
        'condições específicas para produtos digitais, licenças e serviços': data.get('condicoes_digitais_servicos', '').strip(),
    }


def pages():
    for p in sorted(ROOT.rglob('*.html')):
        if '.git' not in p.parts and 'node_modules' not in p.parts:
            yield p


def main() -> int:
    if '--preencher' in sys.argv:
        vals = values(json.loads(DATA.read_text(encoding='utf-8')))
        changed = 0
        for p in pages():
            text = p.read_text(encoding='utf-8')

            def swap(m):
                nonlocal changed
                v = vals.get(m.group(1))
                if not v:
                    return m.group(0)
                changed += 1
                return html.escape(v, quote=False)

            new = MARK.sub(swap, text)
            if new != text:
                p.write_text(new, encoding='utf-8')
        print(f'{changed} marcador(es) preenchido(s).')
    pending = {}
    for p in pages():
        for i, line in enumerate(p.read_text(encoding='utf-8').splitlines(), 1):
            for m in MARK.finditer(line):
                pending.setdefault(m.group(1), []).append(f'{p.relative_to(ROOT)}:{i}')
    if not pending:
        print('OK: nenhum [A PREENCHER] nas páginas.')
        return 0
    print('Ainda falta informar:')
    for label, where in pending.items():
        print(f'  - {label}  ({len(where)}x: {", ".join(where[:3])}{"…" if len(where) > 3 else ""})')
    return 1 if '--conferir' in sys.argv else 0


if __name__ == '__main__':
    sys.exit(main())
