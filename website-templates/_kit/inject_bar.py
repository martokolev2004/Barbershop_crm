#!/usr/bin/env python3
"""Usage: python3 _kit/inject_bar.py b07
Reads barber/<code>/meta.json and inserts (or refreshes) the fixed bottom bar with the
"Избирам този стил" form right before </body> of barber/<code>/index.html."""
import html, json, pathlib, re, sys

root = pathlib.Path(__file__).resolve().parent.parent
code = (sys.argv[1] if len(sys.argv) > 1 else '').lower()
if not re.fullmatch(r'b\d{2,3}', code):
    sys.exit('usage: python3 _kit/inject_bar.py b07')
d = root / 'barber' / code
meta = json.loads((d / 'meta.json').read_text(encoding='utf-8'))
bar = (root / '_kit' / 'bar.html').read_text(encoding='utf-8')
bar = bar.replace('{{CODE}}', html.escape(meta['code'])).replace('{{NAME}}', html.escape(meta['name']))
page = (d / 'index.html').read_text(encoding='utf-8')
page = re.sub(r'<!--TVBAR-->.*?<!--/TVBAR-->\s*', '', page, flags=re.S)
if '</body>' not in page:
    sys.exit('index.html has no </body>')
i = page.rfind('</body>')
page = page[:i] + bar + page[i:]
(d / 'index.html').write_text(page, encoding='utf-8')
print(f'bar injected into barber/{code}/index.html ({meta["code"]} · {meta["name"]})')
