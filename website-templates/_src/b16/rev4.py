#!/usr/bin/env python3
"""B16 customer round: the 19 accepted items of _kit/customer/b16-accepted.md (page part).
Run once: python3 _src/b16/rev4.py && python3 _kit/inject_bar.py b16"""
import json, pathlib, re, sys
d = pathlib.Path(__file__).resolve().parent.parent.parent / 'barber' / 'b16'
p = d / 'index.html'
s = p.read_text(encoding='utf-8')
if 'Roboto+Slab' in s:
    sys.exit('already revised')

def rep(a, b, count=1):
    global s
    n = s.count(a)
    if n == 0:
        sys.exit('MISSING: ' + a[:90])
    if count and n != count:
        sys.exit(f'COUNT {n}: ' + a[:90])
    s = s.replace(a, b)

# 1 + 3: fonts
a = s.index('<link href="https://fonts.googleapis.com/css2?family=Kelly+Slab'); b = s.index('\n', a)
s = s[:a] + '<link href="https://fonts.googleapis.com/css2?family=Roboto+Slab:wght@400;500;600&family=Source+Sans+3:wght@400;600;700&display=swap" rel="stylesheet">' + s[b:]
a = s.index('<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+Runic'); b = s.index('\n', a)
s = s[:a] + s[b + 1:]
rep('  --disp:"Kelly Slab", "Ysabeau Office", Georgia, serif;\n  --body:"Ysabeau Office", "Segoe UI", system-ui, sans-serif;\n  --rune:"Noto Sans Runic", "Segoe UI Historic", sans-serif;\n',
    '  --disp:"Roboto Slab", Georgia, serif;\n  --body:"Source Sans 3", "Segoe UI", system-ui, sans-serif;\n')
s = re.sub(r'font:400 ([^;{}]*?) var\(--disp\)', r'font:500 \1 var(--disp)', s)   # headings 500
rep('.hero h1{margin:20px 0 0;font:500 clamp(44px,6.2vw,84px)/.98 var(--disp);letter-spacing:.01em;',
    '.hero h1{margin:20px 0 0;font:600 clamp(36px,4.6vw,62px)/1.04 var(--disp);letter-spacing:.02em;')
rep('h2{font:500 clamp(34px,4.4vw,58px)/1.02 var(--disp);margin:0;letter-spacing:.01em;text-transform:uppercase}',
    'h2{font:500 clamp(32px,4vw,52px)/1.06 var(--disp);margin:0;letter-spacing:.02em;text-transform:uppercase}')
rep('.brand b{display:block;font:500 25px/1 var(--disp);letter-spacing:.12em;', '.brand b{display:block;font:500 23px/1 var(--disp);letter-spacing:.08em;')
# italics upright
rep('.label blockquote{margin:10px 0 14px;font:italic 500 19px/1.4 var(--body);', '.label blockquote{margin:10px 0 14px;font:normal 500 19px/1.4 var(--body);')
rep('.saga-quote{margin:0 0 64px;font:italic 500 clamp(26px,3.4vw,44px)/1.22 var(--body);', '.saga-quote{margin:0 0 64px;font:normal 600 clamp(26px,3.2vw,40px)/1.25 var(--body);')
rep('.warrior h3 small{display:block;text-transform:none;letter-spacing:0;font:italic 500 17px/1.3 var(--body);', '.warrior h3 small{display:block;text-transform:none;letter-spacing:0;font:normal 600 17px/1.3 var(--body);')
rep('.foot .verse p{margin:0 auto;max-width:26em;font:italic 500 clamp(22px,2.6vw,34px)/1.3 var(--body);', '.foot .verse p{margin:0 auto;max-width:26em;font:normal 600 clamp(22px,2.6vw,32px)/1.3 var(--body);')
rep('.hero h1 em{font-style:normal;color:var(--ember)}', '.hero h1 em{font-style:normal;font-weight:600;color:var(--ember)}')
if 'font:italic' in s or 'font-style:italic' in s:
    sys.exit('italic left')
# small text brighter / bigger
rep('.stone cite small{display:block;text-transform:none;font:500 13px/1.4 var(--body);color:var(--mist);', '.stone cite small{display:block;text-transform:none;font:500 15px/1.4 var(--body);color:var(--frost);')
rep('.send small{color:var(--mist);font-size:14px}', '.send small{color:var(--frost);font-size:15px}')
rep('.times-note{grid-column:1/-1;margin:0;font-size:15px;color:var(--mist)}', '.times-note{grid-column:1/-1;margin:0;font-size:16px;color:var(--frost)}')
rep('  .warrior p{margin:8px 14px 0;font-size:14px}', '  .warrior p{margin:8px 14px 0;font-size:16px}\n  .facts span{font-size:16px}')

# 2: runes out
rep('<span class="rune" aria-hidden="true">ᛋ</span>Бръснарница за мъже', 'Бръснарница за мъже')
s = re.sub(r'\s*<span class="song-no rune" aria-hidden="true">[^<]*</span>', '', s)
s = re.sub(r'<span class="rune" aria-hidden="true">[ᚠ-ᛰ]+</span>', '', s)
s = re.sub(r'\s*<span class="mark" aria-hidden="true">[^<]*</span>', '', s)
s = re.sub(r'\s*<span class="rune" aria-hidden="true">[^<]*</span>', '', s)
rep('.btn::before{content:"ᛏ";font-family:var(--rune);font-size:16px;letter-spacing:0;font-weight:400}\n', '')
rep('.btn-ember::before{color:var(--ember-d)}\n', '')
rep('.btn-ghost::before{color:var(--ember)}\n', '')
rep('.btn-tel::before{content:none}\n', '')
rep('.label li::before{content:"᛫ ";color:var(--ember);font-family:var(--rune)}',
    '.label li::before{content:"";display:inline-block;width:6px;height:6px;margin-right:8px;vertical-align:middle;background:var(--ember)}')
rep('font:400 18px/1 var(--rune);color:var(--ember)}', 'font:500 18px/1 var(--disp);color:var(--ember)}')
for rule in ['.rune{font-family:var(--rune);font-weight:400;letter-spacing:.25em}\n', '.eyebrow .rune{color:var(--ember);letter-spacing:0;font-size:17px}\n',
             '.song-no.rune{font-family:var(--rune);font-size:18px;letter-spacing:.5em}\n', '.tally h3 .rune{font-size:26px;color:var(--ember-d);letter-spacing:0}\n',
             '.facts .rune{display:block;color:var(--ember);font-size:20px;letter-spacing:0;margin-bottom:10px}\n',
             '.rev-head .rune::before,.rev-head .rune::after{content:"";width:70px;height:1px;background:rgba(226,101,44,.6)}\n']:
    rep(rule, '')
s = re.sub(r'\.rev-head \.rune\{[^}]*\}\n', '', s)
s = re.sub(r'\.foot \.verse \.rune\{[^}]*\}\n', '', s)
s = re.sub(r'\.warrior \.mark\{[^}]*\}\n', '', s)
s = re.sub(r'\s*\.warrior \.mark\{[^}]*\}', '', s)
if re.search('[ᚠ-ᛰ]', s) or 'var(--rune)' in s:
    sys.exit('rune left: ' + str(re.findall('.{40}(?:[ᚠ-ᛰ]|var\\(--rune\\)).{20}', s)[:3]))

# 4, 5, 6, 12: services and prices
rep('<div class="svc"><b>Skin Fade</b><span class="pr">28<small>€</small></span>', '<div class="svc"><b>Фейд до кожата</b><span class="pr">28<small>€</small></span>')
rep('<div class="svc"><b>Подстригване с ножица</b><span class="pr">32<small>€</small></span>', '<div class="svc"><b>Подстригване с ножица</b><span class="pr">26<small>€</small></span>')
rep('<div class="svc star"><b>Брада с гореща кърпа</b>', '<div class="svc star"><b>Оформяне на брада + гореща кърпа</b>')
rep('<div class="svc star"><b>Бръснене с гореща кърпа</b><span class="pr">34<small>€</small></span>', '<div class="svc star"><b>Бръснене с гореща кърпа</b><span class="pr">20<small>€</small></span>')
rep('        <div class="svc"><b>Подстригване и брада</b><span class="pr">42<small>€</small></span><p>Класическо подстригване и брада с гореща кърпа. <i>90 мин</i></p></div>\n', '')
rep('<div class="svc"><b>Бръснене на глава</b><span class="pr">26<small>€</small></span><p>С бръснач и гореща кърпа. <i>40 мин</i></p></div>',
    '<div class="svc"><b>Бръснене на глава</b><span class="pr">18<small>€</small></span><p>С бръснач и гореща кърпа. <i>40 мин</i></p></div>\n'
    '        <h3 class="combo">Комбинация</h3>\n'
    '        <div class="svc"><b>Подстригване и брада</b><span class="pr">34<small>€</small></span><p>Класическо подстригване и оформяне на брада + гореща кърпа. <i>90 мин</i></p></div>')
rep('.tally h3{', '.tally h3.combo{margin-top:26px;padding-top:22px;border-top:1px solid rgba(27,31,34,.28)}\n.tally h3{')
rep('<div><span>Бръснене с гореща кърпа</span><b>34 <small>€</small></b></div>', '<div><span>Бръснене с гореща кърпа</span><b>20 <small>€</small></b></div>')
rep('<div><span>Брада с гореща кърпа</span><b>20 <small>€</small></b></div>', '<div><span>Оформяне на брада + гореща кърпа</span><b>20 <small>€</small></b></div>')
a = s.index('var SVC=['); b = s.index('];', a) + 2
s = s[:a] + ("var SVC=[['Класическо подстригване',24],['Фейд до кожата',28],['Подстригване с ножица',26],['Детско подстригване',16],"
             "['Оформяне на брада',16],['Оформяне на брада + гореща кърпа',20],['Оформяне на мустак',10],['Боядисване на брада',18],"
             "['Бръснене с гореща кърпа',20],['Бръснене на глава',18],['Подстригване и брада',34]];") + s[b:]

# 7: barbers and reviewers
rep("var BAR=['Който е свободен','Драгомир','Бранимир','Тервел','Светозар'];", "var BAR=['Който е свободен','Александър','Веселин','Константин','Иво'];")
rep('Основа го Драгомир, бръснар с 20 години опит', 'Основа го Александър, бръснар с 20 години опит')
rep('<h3>Драгомир</h3>', '<h3>Александър</h3>')
rep('<h3>Бранимир</h3>\n        <p>Skin Fade, преходи и контури с машинка.</p>', '<h3>Веселин</h3>\n        <p>Фейд до кожата, преходи и контури с машинка.</p>')
rep('<h3>Тервел</h3>', '<h3>Константин</h3>')
rep('<h3>Светозар</h3>', '<h3>Иво</h3>')
rep('Драгомир работи бавно и мълчаливо — точно както трябва.', 'Александър работи бавно и спокойно — точно както трябва.')
rep('Бранимир ми направи най-чистия преход', 'Веселин ми направи най-чистия преход')
rep('Тервел я превърна в нещо, с което най-сетне изглеждам добре', 'Иво я превърна в нещо, с което най-сетне изглеждам добре')
rep('<cite>Ратимир К.<small>', '<cite>Антон К.<small>')
rep('<cite>Цветомир Д.<small>клиент от 2019 · брада с гореща кърпа</small>', '<cite>Станислав Д.<small>клиент от 2019 · брада + гореща кърпа</small>')
rep('<cite>Радко Г.<small>', '<cite>Йордан Г.<small>')
rep('<small>клиент от 2021 · Skin Fade</small>', '<small>клиент от 2021 · фейд до кожата</small>')

# 8, 9, 10, 11
rep('и днес в салона работят', 'и днес в бръснарницата работят')
rep('<figcaption>Салонът · четири стола</figcaption>', '<figcaption>Бръснарницата · четири стола</figcaption>')
rep('alt="Редица бръснарски столове в салона"', 'alt="Редица бръснарски столове в бръснарницата"')
if 'салон' in s.lower():
    sys.exit('салон left')
rep('и двете е наред', 'и двете са наред')
rep('<h1><span>Студено острие.</span> <span><em>Гореща</em> кърпа.</span></h1>', '<h1><span>Подстригване и брада.</span> <span><em>Гореща</em> кърпа.</span></h1>')
rep('<div><b>3</b><span>горещи кърпи при бръснене с бръснач</span></div>', '<div><b>0</b><span>мин чакане — записвате се за точен час</span></div>')
if 'Skin' in s or 'Fade' in s:
    sys.exit('Skin Fade left')

# 13: gallery crop on face, beard and scissors
rep('.g1 .ph img{object-position:60% 0;transform:scale(1.85);transform-origin:58% 4%}', '.g1 .ph img{object-position:50% 22%;transform:scale(1.6);transform-origin:54% 18%}')
# 14
rep('.foot .verse p a{color:inherit;text-decoration-color:var(--ember)}', '.foot .verse p a{color:inherit;text-decoration-color:var(--ember);white-space:nowrap}')
# 17: one cold treatment on all gallery tiles
rep('.gal .ph{position:absolute;inset:0}', '.gal .ph{position:absolute;inset:0}\n.gal .ph img{filter:saturate(.72) contrast(1.04) brightness(1.06)}\n.gal .ph::after{background:linear-gradient(180deg,rgba(110,140,160,.2),rgba(60,80,95,.16));mix-blend-mode:color}')

# 18: plain anchor ids
for old, new in [('sagata', 'za-nas'), ('trofei', 'galeria'), ('druzhina', 'ekip'), ('glasove', 'otzivi'), ('ognishte', 'kontakti')]:
    s = s.replace('#' + old, '#' + new).replace('id="' + old + '"', 'id="' + new + '"')
    if old in s:
        sys.exit('id left: ' + old)

# 19: skip Sundays and Bulgarian public holidays, still 12 working days
rep("for(var i=0, n=0; n<12 && i<20; i++){ var dt=new Date(t0); dt.setDate(t0.getDate()+i); if(dt.getDay()===0) continue;",
    "for(var i=0, n=0; n<12 && i<60; i++){ var dt=new Date(t0); dt.setDate(t0.getDate()+i); if(dt.getDay()===0 || holiday(dt)) continue;")
rep("  var dc=document.getElementById('dayChips')",
    """  // official days off: fixed dates + Orthodox Easter Monday
  function easterMonday(y){ var a=y%4,b=y%7,c=y%19,d=(19*c+15)%30,e=(2*a+4*b-d+34)%7,m=Math.floor((d+e+114)/31),day=((d+e+114)%31)+1; var dt=new Date(y,m-1,day); dt.setDate(dt.getDate()+13+1); return dt; }
  function holiday(dt){ var k=(dt.getMonth()+1)+'-'+dt.getDate(); if(['12-24','12-25','12-26','12-31','1-1','3-3','5-1','5-6','5-24','9-6','9-22'].indexOf(k)>-1) return true; var em=easterMonday(dt.getFullYear()); return em.getMonth()===dt.getMonth() && em.getDate()===dt.getDate(); }
  var dc=document.getElementById('dayChips')""")

p.write_text(s, encoding='utf-8')

# meta.json: fonts + concept no longer quote the old headline / runes
m = json.loads((d / 'meta.json').read_text(encoding='utf-8'))
m['fonts'] = 'Roboto Slab + Source Sans 3'
m['concept'] = ("A northern beard-and-blade barbershop under a moonlit fjord: cold slate, fjord grey, iron and birch-bark white with one ember accent, "
                "Roboto Slab caps and Source Sans 3, birch-bark strips and hammered-iron plates, plain client-friendly labels. The hero is a night fjord "
                "with mountains, mist and moon behind the headline «Подстригване и брада. / Гореща кърпа.», and a Three.js hand-forged straight razor "
                "(damascus hollow-ground blade, horn scales, brass pins) resting on a slate ledge beside a chamfered two-layer hone; its handle swings open "
                "and a glint runs down the steel. Prices sit in three birch columns plus a combination, barbers show name, years and speciality, reviews are "
                "slate plates with stars, booking is a wood panel with an iron-plate form, and the sign-off is an ember sun setting over the fjord.")
(d / 'meta.json').write_text(json.dumps(m, ensure_ascii=False, indent=1), encoding='utf-8')
print('revised', p)
