#!/usr/bin/env python3
"""Atualiza o ?v=<hash> dos CSS/JS referenciados nos HTML do site e dos imports entre módulos JS.

O hash é o SHA-1 do arquivo (10 primeiros caracteres), o mesmo critério do servidor da CAVAX.
Assim, quando um CSS/JS muda, o navegador baixa a versão nova em vez de usar o cache.
Os imports entre módulos (import ... from './lib/x.js', import('./lib/x.js')) também levam ?v=<hash>: sem isso o
navegador podia juntar um módulo novo com outro antigo do cache (até 4 h). Todos os imports de um mesmo arquivo
recebem a mesma URL, então o módulo continua sendo carregado uma vez só.

Uso:  python3 scripts/asset-versions.py          (aplica)
      python3 scripts/asset-versions.py --check  (só confere; sai com 1 se algo estiver desatualizado)
"""
import hashlib
import pathlib
import re
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
REF = re.compile(r'(/assets/[\w./-]+\.(?:css|js))\?v=([a-f0-9]+)')
IMPORT = re.compile(r"""((?:\bfrom\s*|\bimport\s*\(\s*|\bimport\s+)['"])(\.{1,2}/[\w./-]+\.js)(?:\?v=[a-f0-9]+)?(['"])""")
JS_DIR = ROOT / 'assets' / 'js'


def version_imports(check: bool) -> int:
    """Carimba os imports relativos dos módulos com o hash do arquivo importado (repete até estabilizar)."""
    changed_total = 0
    for _ in range(12):
        changed = 0
        for js in sorted(JS_DIR.rglob('*.js')):
            text = js.read_text(encoding='utf-8')

            def fix(m: re.Match, js=js) -> str:
                target = (js.parent / m.group(2)).resolve()
                if not target.exists():
                    print(f'AVISO {js.relative_to(ROOT)}: import {m.group(2)} não existe')
                    return m.group(0)
                return f'{m.group(1)}{m.group(2)}?v={sha1_10(target)}{m.group(3)}'

            new = IMPORT.sub(fix, text)
            if new != text:
                changed += 1
                if check:
                    print(f'DESATUALIZADO import em {js.relative_to(ROOT)}')
                else:
                    js.write_text(new, encoding='utf-8')
        changed_total += changed
        if not changed or check:
            break
    return changed_total


def sha1_10(path: pathlib.Path) -> str:
    return hashlib.sha1(path.read_bytes()).hexdigest()[:10]


def main() -> int:
    check = '--check' in sys.argv
    stale = version_imports(check)
    for html in sorted(ROOT.rglob('*.html')):
        if '.git' in html.parts:
            continue
        text = html.read_text(encoding='utf-8')

        def fix(match: re.Match) -> str:
            nonlocal stale
            url, current = match.group(1), match.group(2)
            target = ROOT / url.lstrip('/')
            if not target.exists():
                print(f'AVISO {html.relative_to(ROOT)}: {url} não existe')
                return match.group(0)
            wanted = sha1_10(target)
            if wanted != current:
                stale += 1
                print(f'{"DESATUALIZADO" if check else "atualizado"} {html.relative_to(ROOT)}: {url} {current} -> {wanted}')
            return f'{url}?v={wanted}'

        new = REF.sub(fix, text)
        if new != text and not check:
            html.write_text(new, encoding='utf-8')
    if check and stale:
        return 1
    print('OK' if not stale else f'{stale} referência(s) {"desatualizada(s)" if check else "atualizada(s)"}')
    return 0


if __name__ == '__main__':
    sys.exit(main())
