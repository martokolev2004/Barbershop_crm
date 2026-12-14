#!/usr/bin/env python3
"""Builds the catalog /index.html from the templates listed in _kit/approved.json
(only critic-approved codes), using each barber/<code>/meta.json and thumb.jpg."""
import html, json, pathlib

import hashlib as _hl
def thumb_v(code):
    f = ROOT / 'barber' / code.lower() / 'thumb.jpg' if 'ROOT' in globals() else __import__('pathlib').Path(__file__).parent / 'barber' / code.lower() / 'thumb.jpg'
    try: return _hl.md5(f.read_bytes()).hexdigest()[:8]
    except OSError: return '0'


root = pathlib.Path(__file__).resolve().parent
approved = json.loads((root / '_kit' / 'approved.json').read_text(encoding='utf-8'))
cards = []
for code in sorted(approved, key=lambda c: int(c[1:])):
    d = root / 'barber' / code.lower()
    m = json.loads((d / 'meta.json').read_text(encoding='utf-8'))
    sw = m.get('swatches', [])[:4] or ['#222', '#888', '#ddd']
    e = lambda s: html.escape(str(s))
    grad = f"linear-gradient(135deg,{sw[0]},{sw[min(1, len(sw) - 1)]})"
    cards.append(f'''<a class="card" href="/barber/{code.lower()}/">
  <div class="shot" style="background:{e(grad)}"><img src="/barber/{code.lower()}/thumb.jpg?v={thumb_v(code)}" alt="Изглед на стил {e(m['code'])} — {e(m['name'])}" loading="lazy" width="640" height="400" onerror="this.remove()"></div>
  <div class="body">
    <div class="top"><span class="code">{e(m['code'])}</span><span class="sw">{''.join(f'<i style="background:{e(c)}"></i>' for c in sw)}</span></div>
    <h3>{e(m['name'])}</h3>
    <p class="style">{e(m['style'])}</p>
    <p class="desc">{e(m['desc'])}</p>
    <span class="go">Разгледай стила →</span>
  </div>
</a>''')

n = len(cards)
page = f'''<!DOCTYPE html>
<html lang="bg">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Сайт за вашата бръснарница — изберете стил</title>
<meta name="description" content="{n} готови стила за сайт на бръснарница. Разгледайте ги, изберете любимия и ние ще го направим с вашите снимки, цени и онлайн записване.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Onest:wght@400;500;600;700;800&family=Prata&display=swap" rel="stylesheet">
<style>
:root{{--bg:#f3f0ea;--ink:#141414;--mut:#5c5850;--line:#d9d3c7;--card:#fff;--acc:#b3261e}}
*{{box-sizing:border-box;margin:0;padding:0;min-width:0}}
body{{background:var(--bg);color:var(--ink);font:16px/1.55 Onest,system-ui,sans-serif;-webkit-font-smoothing:antialiased}}
a{{color:inherit;text-decoration:none}}
.wrap{{width:min(1240px,100% - 32px);margin-inline:auto}}
header{{padding:22px 0;border-bottom:1px solid var(--line)}}
header .wrap{{display:flex;justify-content:space-between;align-items:center;gap:16px}}
.brand{{display:flex;align-items:center;gap:12px;font-weight:800;letter-spacing:.02em}}
.pole{{width:14px;height:38px;border-radius:7px;border:2px solid var(--ink);background:repeating-linear-gradient(-45deg,var(--acc) 0 6px,#fff 6px 12px,#1f3f8f 12px 18px,#fff 18px 24px);background-size:100% 34px;animation:pole 1.2s linear infinite}}
@keyframes pole{{to{{background-position:0 34px}}}}
@media(prefers-reduced-motion:reduce){{.pole{{animation:none}}}}
.count{{color:var(--mut);font-size:14px}}
.hero{{padding:clamp(48px,8vw,96px) 0 clamp(36px,5vw,56px)}}
.hero h1{{font-family:Prata,Georgia,serif;font-weight:400;font-size:clamp(38px,6.4vw,76px);line-height:1.04;max-width:16ch}}
.hero p{{color:var(--mut);font-size:clamp(17px,2vw,19px);max-width:60ch;margin-top:20px}}
.steps{{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px;margin-top:36px}}
.steps div{{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:18px 20px}}
.steps b{{display:block;font-size:17px;margin-bottom:4px}}
.steps span{{color:var(--mut);font-size:15px}}
.steps em{{font-style:normal;display:inline-grid;place-items:center;width:28px;height:28px;border-radius:50%;background:var(--ink);color:#fff;font-weight:700;font-size:14px;margin-bottom:10px}}
@media(max-width:760px){{.steps{{grid-template-columns:1fr}}}}
.grid{{display:grid;grid-template-columns:repeat(auto-fill,minmax(min(100%,340px),1fr));gap:22px;padding-bottom:80px}}
.card{{background:var(--card);border:1px solid var(--line);border-radius:16px;overflow:hidden;display:flex;flex-direction:column;transition:transform .35s cubic-bezier(.2,.7,.1,1),box-shadow .35s}}
.card:hover{{transform:translateY(-4px);box-shadow:0 18px 40px rgba(20,20,20,.12)}}
.card:focus-visible{{outline:3px solid var(--acc);outline-offset:3px}}
.shot{{aspect-ratio:16/10;overflow:hidden}}
.shot img{{width:100%;height:100%;object-fit:cover;object-position:top;display:block;transition:transform .8s cubic-bezier(.2,.7,.1,1)}}
.card:hover .shot img{{transform:scale(1.04)}}
.body{{padding:18px 20px 20px;display:flex;flex-direction:column;flex:1}}
.top{{display:flex;justify-content:space-between;align-items:center}}
.code{{font-weight:800;font-size:13px;letter-spacing:.08em;background:var(--ink);color:#fff;padding:4px 9px;border-radius:6px}}
.sw{{display:flex;gap:4px}}
.sw i{{width:18px;height:18px;border-radius:50%;border:1px solid rgba(0,0,0,.15)}}
.card h3{{font-family:Prata,Georgia,serif;font-weight:400;font-size:25px;line-height:1.15;margin:14px 0 2px}}
.style{{color:var(--acc);font-weight:600;font-size:14px}}
.desc{{color:var(--mut);font-size:15px;margin:8px 0 16px;flex:1}}
.go{{font-weight:700;font-size:15px}}
footer{{border-top:1px solid var(--line);padding:28px 0 40px;color:var(--mut);font-size:14px}}
</style>
</head>
<body>
<header><div class="wrap"><div class="brand"><span class="pole" aria-hidden="true"></span>Сайтове за бръснарници</div><span class="count">{n} стила</span></div></header>
<main class="wrap">
  <section class="hero">
    <h1>Изберете стила на сайта за вашата бръснарница</h1>
    <p>Всеки от тези {n} стила е готов пример. Отворете го, разгледайте го на телефона и на компютъра и натиснете „Избирам този стил“. Ще го направим с вашето име, снимки, цени и онлайн записване на часове.</p>
    <div class="steps">
      <div><em>1</em><b>Разгледайте</b><span>Отворете стиловете, които ви харесват.</span></div>
      <div><em>2</em><b>Изберете</b><span>Натиснете „Избирам този стил“ долу на страницата.</span></div>
      <div><em>3</em><b>Готово</b><span>Свързваме се с вас и правим сайта с вашите данни.</span></div>
    </div>
  </section>
  <section class="grid" aria-label="Стилове">
{chr(10).join(cards)}
  </section>
</main>
<footer><div class="wrap">© testvane.org · Примерни сайтове за бръснарници. Имената, отзивите и екипите в примерите са измислени.</div></footer>
</body>
</html>
'''
(root / 'index.html').write_text(page, encoding='utf-8')
print(f'index.html built with {n} templates')
