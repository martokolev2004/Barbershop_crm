#!/usr/bin/env python3
"""B16 revision 3 (critic review 2 + owner lessons): plain labels, «вие», every service bookable,
no bynames, plain facts, stars, «Обади се» in the mobile header, tighter mobile hero, lighter photos.
Run once on the revision-2 page: python3 _src/b16/rev3.py && python3 _kit/inject_bar.py b16"""
import pathlib, re, sys
p = pathlib.Path(__file__).resolve().parent.parent.parent / 'barber' / 'b16' / 'index.html'
s = p.read_text(encoding='utf-8')
if 'class="call-top"' in s:
    sys.exit('already revised')

def rep(a, b, count=1):
    global s
    n = s.count(a)
    if n == 0:
        sys.exit('MISSING: ' + a[:90])
    if count and n != count:
        sys.exit(f'COUNT {n}: ' + a[:90])
    s = s.replace(a, b)

# ---------- header ----------
rep('<span><b>СЕВЕРНЯК</b><small>бръснарска гилдия</small></span>', '<span><b>СЕВЕРНЯК</b><small>бръснарница · София</small></span>')
rep('<a href="#ceni">Цени</a><a href="#sagata">Сагата</a><a href="#trofei">Трофеи</a><a href="#druzhina">Дружината</a><a href="#glasove">Гласове</a><a href="#ognishte">Огнището</a>',
    '<a href="#ceni">Услуги и цени</a><a href="#sagata">За нас</a><a href="#trofei">Галерия</a><a href="#druzhina">Екипът</a><a href="#glasove">Отзиви</a><a href="#ognishte">Контакти</a>')
rep('<a class="btn btn-ghost" href="#zapazi">Запази пейка</a>\n    <button class="burger"',
    '<a class="btn btn-ghost" href="#zapazi">Запази час</a>\n    <a class="call-top" href="tel:0888000000" aria-label="Обади се: 0888 000 000"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.6 10.8a15.1 15.1 0 0 0 6.6 6.6l2.2-2.2c.3-.3.7-.4 1-.2 1.1.4 2.3.6 3.6.6.6 0 1 .4 1 1V20c0 .6-.4 1-1 1A17 17 0 0 1 3 4c0-.6.4-1 1-1h3.5c.6 0 1 .4 1 1 0 1.3.2 2.5.6 3.6.1.3 0 .7-.2 1z" fill="currentColor"/></svg><span>Обади се</span></a>\n    <button class="burger"')

# ---------- hero ----------
rep('Бръснарска гилдия · София · от 2012', 'Бръснарница за мъже · София · от 2014')
rep('<p class="lead">Бръснем, подстригваме и оформяме бради по северния обичай — бавно, с ковано острие, точено на камък, гореща кърпа и масло от бреза и катран. Тук никой не бърза. Освен вятърът навън.</p>',
    '<p class="lead">Подстригване, бръснене с бръснач и оформяне на бради — спокойно и без бързане. Гореща кърпа и масло от бреза към всяко бръснене.</p>')
rep('<div class="ctas"><a class="btn btn-ember" href="#zapazi">Запази пейка</a><a class="btn btn-ghost" href="#ceni">Цените</a></div>',
    '<div class="ctas"><a class="btn btn-ember" href="#zapazi">Запази час</a><a class="btn btn-ghost btn-tel" href="tel:0888000000">0888 000 000</a></div>')
a = s.index('    <aside class="label" aria-label="За острието">'); b = s.index('    </aside>', a) + len('    </aside>')
s = s[:a] + '''    <aside class="label" aria-label="Накратко">
      <span class="song">Днес</span>
      <p class="today" id="todayLine">Отворено 10:00 – 20:00</p>
      <ul><li>4 бръснари, 4 стола</li><li>ул. „Примерна“ 12</li><li>записване онлайн или по телефона</li></ul>
    </aside>''' + s[b:]
rep('<div><span>Огнището гори</span><b id="heroHours">пн–пт 10–20</b></div>', '<div><span>Работно време</span><b id="heroHours">пн–пт 10–20</b></div>')
rep('<div><span>Гореща кърпа и бръснач</span><b>34 <small>€</small></b></div>', '<div><span>Бръснене с гореща кърпа</span><b>34 <small>€</small></b></div>')
rep('<div><span>Брада по мярка</span><b>20 <small>€</small></b></div>', '<div><span>Брада с гореща кърпа</span><b>20 <small>€</small></b></div>')

# ---------- services ----------
rep('<span class="song-no">Песен втора · Цените</span>\n      <h2><span>Цените,</span><span>изсечени в камък</span></h2>',
    '<span class="song-no rune" aria-hidden="true">ᚠ ᚢ ᚦ</span>\n      <h2>Услуги и цени</h2>')
rep('Всяка услуга започва с гореща кърпа и завършва с капка масло от бреза. Цените са в евро и в тях влиза всичко — и чашата чай от мащерка, докато чакаш.',
    'Цените са в евро и включват всичко: измиване, оформяне и продукти. Към всяко бръснене — гореща кърпа и масло от бреза.')
rep('<h3><span class="rune" aria-hidden="true">ᚺ</span>Косата</h3>', '<h3><span class="rune" aria-hidden="true">ᚺ</span>Коса</h3>')
rep('<div class="svc"><b>Само с ножица</b><span class="pr">32<small>€</small></span><p>Дълга коса по северному — без машинка. <i>60 мин</i></p></div>',
    '<div class="svc"><b>Подстригване с ножица</b><span class="pr">32<small>€</small></span><p>За по-дълга коса — само ножица, без машинка. <i>60 мин</i></p></div>')
rep('<div class="svc"><b>Момче до 12 години</b><span class="pr">16<small>€</small></span><p>Първото истинско подстригване при баща си. <i>30 мин</i></p></div>',
    '<div class="svc"><b>Детско подстригване</b><span class="pr">16<small>€</small></span><p>За момчета до 12 години. <i>30 мин</i></p></div>')
rep('<h3><span class="rune" aria-hidden="true">ᛒ</span>Брадата</h3>', '<h3><span class="rune" aria-hidden="true">ᛒ</span>Брада</h3>')
rep('<div class="svc star"><b>Брада по мярка</b><span class="pr">20<small>€</small></span><p>Подстригване, гореща кърпа, восък за мустака. <i>45 мин</i></p></div>',
    '<div class="svc star"><b>Брада с гореща кърпа</b><span class="pr">20<small>€</small></span><p>Подстригване, контур с бръснач, гореща кърпа, восък за мустака. <i>45 мин</i></p></div>')
rep('<div class="svc"><b>Мустак „Варяг“</b><span class="pr">10<small>€</small></span><p>Оформяне с ножица и восък от пчелна пита. <i>15 мин</i></p></div>',
    '<div class="svc"><b>Оформяне на мустак</b><span class="pr">10<small>€</small></span><p>Ножица и восък. <i>15 мин</i></p></div>')
rep('<div class="svc"><b>Боядисване на брада</b><span class="pr">18<small>€</small></span><p>Само за прошарени бради — естествен тон. <i>30 мин</i></p></div>',
    '<div class="svc"><b>Боядисване на брада</b><span class="pr">18<small>€</small></span><p>За прошарени бради — естествен тон. <i>30 мин</i></p></div>')
rep('<h3><span class="rune" aria-hidden="true">ᛉ</span>Ритуали на огнището</h3>', '<h3><span class="rune" aria-hidden="true">ᛉ</span>Бръснене</h3>')
rep('<div class="svc star"><b>Гореща кърпа и бръснач</b><span class="pr">34<small>€</small></span><p>Три кърпи, пяна с четка, ковано острие. <i>50 мин</i></p></div>',
    '<div class="svc star"><b>Бръснене с гореща кърпа</b><span class="pr">34<small>€</small></span><p>Три горещи кърпи, пяна с четка, бръснач. <i>50 мин</i></p></div>')
rep('<div class="svc"><b>Сагата: коса и брада</b><span class="pr">42<small>€</small></span><p>Пълно подстригване и брада по мярка. <i>90 мин</i></p></div>',
    '<div class="svc"><b>Подстригване и брада</b><span class="pr">42<small>€</small></span><p>Класическо подстригване и брада с гореща кърпа. <i>90 мин</i></p></div>')
rep('<div class="svc"><b>Глава на викинг</b><span class="pr">26<small>€</small></span><p>Бръснене на главата с острие и гореща кърпа. <i>40 мин</i></p></div>',
    '<div class="svc"><b>Бръснене на глава</b><span class="pr">26<small>€</small></span><p>С бръснач и гореща кърпа. <i>40 мин</i></p></div>')
rep('<div class="svc"><b>Младоженец</b><span class="pr">40<small>€</small></span><p>Бръснене и подстригване в деня преди сватбата. <i>80 мин</i></p></div>\n', '')
rep('<p><strong>Първо идване?</strong> Кажи на майстора — първата гореща кърпа е от гилдията, а острието ще ти покажем отблизо.</p>\n      <a class="btn btn-ember" href="#zapazi">Избери услуга</a>',
    '<p><strong>Всяка услуга от списъка</strong> може да запазите онлайн — изберете я във формата по-долу или ни се обадете на <a href="tel:0888000000">0888 000 000</a>.</p>\n      <a class="btn btn-ember" href="#zapazi">Запази час</a>')

# ---------- about ----------
rep('<p class="saga-quote reveal"><span class="song-no">Песен трета · Сагата</span><q>Всяка брада си има сага. Нашата работа е да ѝ дадем достоен край — или ново начало.</q></p>',
    '<p class="saga-quote reveal"><span class="song-no rune" aria-hidden="true">ᛋ ᛖ ᚢ</span>Мъжко подстригване и бръснене с бръснач — на една и съща улица от 2014 г.</p>')
rep('alt="Редица стари бръснарски столове в гилдията"', 'alt="Редица бръснарски столове в салона"')
rep('<figcaption>Залата · четири стола, едно огнище</figcaption>', '<figcaption>Салонът · четири стола</figcaption>')
rep('<h2>Гилдия, а не салон</h2>', '<h2>За нас</h2>')
a = s.index('        <p>Северняк основа Драгомир'); b = s.index('      </div>\n    </div>\n    <div class="facts reveal">')
s = s[:a] + '''        <p>Северняк отвори врати през 2014 г. на ул. „Примерна“ 12. Основа го Драгомир, бръснар с 20 години опит, и днес в салона работят четирима бръснари на четири стола.</p>
        <p>Работим с ножица, машинка и бръснач. Кърпите загряваме на пара, а бръсначите точим на камък и кожен ремък всяка сутрин. Записвате се за час и ви посрещаме навреме — без чакане.</p>
        <p>Повечето ни клиенти идват на всеки три-четири седмици. Тук може да говорите за мача или просто да помълчите — и двете е наред.</p>
''' + s[b:]
a = s.index('    <div class="facts reveal">'); b = s.index('    </div>\n  </div>\n</section>', a)
s = s[:a] + '''    <div class="facts reveal">
      <div><span class="rune" aria-hidden="true">ᛃ</span><b>2014</b><span>отворихме на ул. „Примерна“ 12</span></div>
      <div><span class="rune" aria-hidden="true">ᛞ</span><b>4</b><span>бръснари и четири стола</span></div>
      <div><span class="rune" aria-hidden="true">ᚦ</span><b>3</b><span>горещи кърпи при бръснене с бръснач</span></div>
      <div><span class="rune" aria-hidden="true">ᛟ</span><b>6</b><span>дни в седмицата, от 10:00</span></div>
''' + s[b:]

# ---------- gallery ----------
rep('<div><span class="song-no">Песен четвърта · Трофеите</span><h2>От пейката на гилдията</h2></div>\n      <p>Без филтри за красота — само студена светлина от прозореца, пара от кърпите и работата на майсторите.</p>',
    '<div><span class="song-no rune" aria-hidden="true">ᚷ ᚨ ᛚ</span><h2>Галерия</h2></div>\n      <p>Подстригвания, бради и бръснене от нашите столове.</p>')
rep('<figcaption>Оръжията на гилдията</figcaption>', '<figcaption>Инструментите</figcaption>')

# ---------- team: name, years, speciality ----------
rep('<div><span class="song-no">Песен пета · Дружината</span><h2>Четирима около огъня</h2></div>\n      <p>Всеки майстор в гилдията има своя руна и свое прозвище. Не ги избираме сами — дават ни ги клиентите.</p>',
    '<div><span class="song-no rune" aria-hidden="true">ᛞ ᚱ ᚢ</span><h2>Екипът</h2></div>\n      <p>Четирима бръснари, всеки със своя специалност. При записване може да изберете бръснар или да оставите на нас.</p>')
rep('<h3>Драгомир<small>Сивобради</small></h3>\n        <p>Основателят. Бръснене с гореща кърпа и дълги бради.</p>\n        <p class="role">Старейшина на острието · 26 зими</p>',
    '<h3>Драгомир</h3>\n        <p>Основател. Бръснене с бръснач и гореща кърпа, дълги бради.</p>\n        <p class="role">20 години опит</p>')
rep('<h3>Бранимир<small>Ковача</small></h3>\n        <p>Skin Fade, контури и всичко, което иска машинка.</p>\n        <p class="role">Майстор на машинката · 11 зими</p>',
    '<h3>Бранимир</h3>\n        <p>Skin Fade, преходи и контури с машинка.</p>\n        <p class="role">11 години опит</p>')
rep('<h3>Тервел<small>Тихия</small></h3>\n        <p>Дълга коса, класически прически, само ножица.</p>\n        <p class="role">Майстор на ножицата · 9 зими</p>',
    '<h3>Тервел</h3>\n        <p>Класически подстригвания и по-дълга коса с ножица.</p>\n        <p class="role">9 години опит</p>')
rep('<h3>Светозар<small>Младия</small></h3>\n        <p>Бради и мустаци. Точи острията на ремъка всяка сутрин.</p>\n        <p class="role">Калфа на гилдията · 4 зими</p>',
    '<h3>Светозар</h3>\n        <p>Оформяне на бради и мустаци, детско подстригване.</p>\n        <p class="role">4 години опит</p>')

# ---------- reviews ----------
rep('<h2>Гласове от пейката</h2>\n      <p>Каквото гостите са казали след стола — изсечено дословно.</p>', '<h2>Отзиви</h2>\n      <p>Какво казват клиентите ни след стола.</p>')
rep('◆◆◆◆◆', '★★★★★', 0)
rep('гост от', 'клиент от', 0)
rep('Чай от мащерка, докато чакаш, огън в камината и никой не те пита за телефона. Идвам за подстригването, оставам заради тишината.',
    'Записвам се, идвам и съм на стола точно в часа. Спокойно е, никой не бърза и брадата ми най-сетне има форма.')
rep('· Сагата</small>', '· подстригване и брада</small>')
rep('· брада по мярка</small>', '· брада с гореща кърпа</small>')

# ---------- booking ----------
rep('<span class="song-no">Песен шеста · Пейката</span>\n        <h2>Запиши се в сагата</h2>\n        <p>Четири стъпки и мястото на пейката е твое. Ще ти звъннем да потвърдим.</p>',
    '<span class="song-no rune" aria-hidden="true">ᚠ ᚢ ᚦ ᚨ</span>\n        <h2>Запази час</h2>\n        <p>Изберете услуга, бръснар, ден и час. Ще ви се обадим, за да потвърдим.</p>')
rep('<li><b aria-hidden="true">ᚠ</b>Избери услуга от камъка</li>\n          <li><b aria-hidden="true">ᚢ</b>Избери майстор — или който е свободен</li>\n          <li><b aria-hidden="true">ᚦ</b>Избери ден и час</li>\n          <li><b aria-hidden="true">ᚨ</b>Остави име и телефон</li>',
    '<li><b aria-hidden="true">1</b>Изберете услуга</li>\n          <li><b aria-hidden="true">2</b>Изберете бръснар — или който е свободен</li>\n          <li><b aria-hidden="true">3</b>Изберете ден и час</li>\n          <li><b aria-hidden="true">4</b>Оставете име и телефон</li>')
rep('<p>Предпочиташ да чуеш глас?</p>', '<p>Предпочитате да се обадите?</p>')
rep('<legend>Майстор</legend>', '<legend>Бръснар</legend>')
rep('<p class="err">Избери услуга.</p>', '<p class="err">Изберете услуга.</p>')
rep('<p class="err">Избери майстор.</p>', '<p class="err">Изберете бръснар.</p>')
rep('<p class="err">Избери ден.</p>', '<p class="err">Изберете ден.</p>')
rep('<p class="err">Избери час.</p>', '<p class="err">Изберете час.</p>')
rep('Първо избери ден — ще ти покажем свободните часове.', 'Първо изберете ден — ще ви покажем свободните часове.', 0)
rep('placeholder="Как да те наричаме"', 'placeholder="Вашето име"')
rep('<p class="err">Напиши името си.</p>', '<p class="err">Напишете името си.</p>')
rep('<button class="btn btn-ember" type="submit">Запази пейката</button>', '<button class="btn btn-ember" type="submit">Запази час</button>')
rep('<h3 id="doneTitle">Пейката е твоя.</h3>\n          <p>Записахме те в книгата на гилдията. Ще ти звъннем, за да потвърдим часа.</p>',
    '<h3 id="doneTitle">Часът е запазен.</h3>\n          <p>Благодарим ви! Ще ви се обадим, за да потвърдим часа.</p>')
# JS: services = every listed service, plain strings
a = s.index("var SVC=["); b = s.index("];", a) + 2
s = s[:a] + "var SVC=[['Класическо подстригване',24],['Skin Fade',28],['Подстригване с ножица',32],['Детско подстригване',16],['Оформяне на брада',16],['Брада с гореща кърпа',20],['Оформяне на мустак',10],['Боядисване на брада',18],['Бръснене с гореща кърпа',34],['Подстригване и брада',42],['Бръснене на глава',26]];" + s[b:]
rep("За този ден пейката е пълна — избери друг.", "За този ден няма свободни часове — изберете друг.")
rep("'Пейката е твоя, '+nm.value.trim().split(' ')[0]+'.'", "'Часът е запазен, '+nm.value.trim().split(' ')[0]+'.'")
rep("['Майстор',b===0?'който е свободен — ще ти кажем':BAR[b]]", "['Бръснар',b===0?'който е свободен — ще ви кажем':BAR[b]]")

# ---------- hours / contacts ----------
rep('<span class="song-no">Песен седма · Огнището</span>\n        <h2>Кога гори огънят</h2>', '<span class="song-no rune" aria-hidden="true">ᛟ ᚷ ᚾ</span>\n        <h2>Работно време</h2>')
rep('<span>Огнището гори до 20:00</span>', '<span>Отворено до 20:00</span>')
rep('<span>огнището почива</span>', '<span>почивен ден</span>')
rep("sp.textContent='Сега огнището гори — до '+hh(o[1]);", "sp.textContent='Сега сме отворени — до '+hh(o[1]);")
rep('<div class="addr reveal">', '<div class="addr reveal"><h3 class="addr-h">Контакти</h3>')

# ---------- footer ----------
rep('<p>Тук свършва песента. Следващата е за твоята брада.</p>', '<p>Ще се видим на стола. Запазете час онлайн или на <a href="tel:0888000000">0888 000 000</a>.</p>')
rep('<nav aria-label="Долна навигация"><a href="#ceni">Цени</a><a href="#sagata">Сагата</a><a href="#druzhina">Дружината</a><a href="#zapazi">Запази пейка</a><a href="#ognishte">Огнището</a></nav>',
    '<nav aria-label="Долна навигация"><a href="#ceni">Услуги и цени</a><a href="#sagata">За нас</a><a href="#druzhina">Екипът</a><a href="#zapazi">Запази час</a><a href="#ognishte">Контакти</a></nav>')
rep('Бръснарска гилдия „Северняк“', 'Бръснарница „Северняк“', 0)

# ---------- css ----------
rep('.top .btn{min-height:44px;padding:0 20px;font-size:13px}',
    '''.top .btn{min-height:44px;padding:0 20px;font-size:13px}
.call-top{display:none;align-items:center;gap:8px;min-height:46px;padding:0 14px;border-radius:2px;background:var(--birch);color:var(--ink);text-decoration:none;font:700 13px/1 var(--body);letter-spacing:.1em;text-transform:uppercase}
.call-top svg{width:16px;height:16px;color:var(--ember-d)}
.btn-tel::before{content:none}
.label .today{margin:10px 0 14px;font:400 26px/1.15 var(--disp);color:var(--birch);text-transform:uppercase;letter-spacing:.03em}
.ceni-foot a:not(.btn){color:#fff}
.foot .verse p a{color:inherit;text-decoration-color:var(--ember)}
.addr-h{grid-column:1/-1;margin:0;padding:16px 18px 0;font:400 22px/1 var(--disp);text-transform:uppercase;letter-spacing:.03em;color:var(--birch)}
.song-no.rune{font-family:var(--rune);font-size:18px;letter-spacing:.5em}
.stone .ticks{font-size:17px;letter-spacing:.12em}''')
rep('  .burger{display:block}', '  .burger{display:block}\n  .call-top{display:inline-flex}')
rep('.addr div + div{border-left:1px solid rgba(170,183,190,.22)}', '.addr div + div{border-left:1px solid rgba(170,183,190,.22)}\n.addr h3 + div{border-left:0}')
# photos: light tint, keep the cuts readable
rep('.ph img{width:100%;height:100%;object-fit:cover;filter:grayscale(1) contrast(1.06) brightness(1.04)}',
    '.ph img{width:100%;height:100%;object-fit:cover;filter:saturate(.62) contrast(1.04) brightness(1.06)}')
rep('.ph::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(95,120,138,.42),rgba(31,38,43,.35));mix-blend-mode:color;pointer-events:none}',
    '.ph::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(120,150,170,.16),rgba(40,52,60,.12));mix-blend-mode:color;pointer-events:none}')
rep('.g1 .ph img{object-position:58% 6%;transform:scale(1.4);transform-origin:56% 10%}',
    '.g1 .ph img{object-position:60% 0;transform:scale(1.85);transform-origin:58% 4%}')
# mobile: tighter hero so CTA + phone sit on the first screen
rep('  .hero h1{font-size:clamp(42px,12.4vw,56px);margin-top:14px}', '  .hero h1{font-size:clamp(36px,10.6vw,46px);margin-top:12px}')
rep('  .hero-copy .stage,.hero-grid > .hero-copy .stage{position:relative;right:auto;bottom:auto;width:auto;height:250px;margin:4px calc(-1 * var(--pad)) 0}',
    '  .hero-copy .stage,.hero-grid > .hero-copy .stage{position:relative;right:auto;bottom:auto;width:auto;height:200px;margin:2px calc(-1 * var(--pad)) 0}\n  .lead{font-size:15.5px;line-height:1.5;margin-bottom:18px}\n  .ctas{gap:10px}\n  .ctas .btn{min-height:48px;padding:0 16px;font-size:13.5px;letter-spacing:.1em}\n  .top .wrap{gap:10px}\n  .brand small{display:none}')
p.write_text(s, encoding='utf-8')
print('revised', p)
