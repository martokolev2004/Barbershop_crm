#!/usr/bin/env python3
"""Генерира каталога с 20 примерни шаблона (10 барбершоп + 10 дамски салон).

Изход: shabloni/site/  ->  index.html, izbor.php, assets/, barber/bXX/, salon/sXX/
Пускане:  python3 shabloni/build.py
"""
import html, json, os, shutil

ROOT = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(ROOT, "site")

def img(pid, w=1400):
    return f"https://images.unsplash.com/photo-{pid}?auto=format&fit=crop&w={w}&q=70"

# Снимки от Unsplash (безплатен лиценз). Ако някоя не се зареди, отдолу остава градиент.
BARBER_IMG = [
    "1503951914875-452162b0f3f1", "1585747860715-2ba37e788b70", "1621605815971-fbc98d665033",
    "1599351431202-1e0f0137899a", "1622286342621-4bd786c2447c", "1512690459411-b9245aed614b",
    "1493256338651-d82f7acb2b38", "1634449571010-02389ed0f9b0", "1605497788044-5a32c7078486",
    "1517832606299-7ae9b720a186", "1596728325488-58c87691e9af", "1584316712724-f5d4b188fee2",
]
SALON_IMG = [
    "1560066984-138dadb4c035", "1522337360788-8b13dee7a37e", "1562322140-8baeececf3df",
    "1595476108010-b4d1f102b1b1", "1516975080664-ed2fc6a32937", "1633681926022-84c23e8cb2d6",
    "1487412947147-5cebf100ffc2", "1519699047748-de8e457a634e", "1527799820374-dcf8d9d4a388",
    "1600948836101-f9ffda59d250", "1559599101-f09722fb4948", "1521590832167-7bcbfaa6381f",
]

BARBER_SERVICES = [
    ("Мъжко подстригване", "Консултация, измиване, подстригване и стайлинг", "18 €"),
    ("Skin Fade", "Плавен преход до кожа с машинка и бръснач", "22 €"),
    ("Оформяне на брада", "Контур, скъсяване, масло за брада", "12 €"),
    ("Подстригване + брада", "Пълната визия на едно посещение", "28 €"),
    ("Класическо бръснене", "Горещ пешкир, пяна с четка, бръснач", "20 €"),
    ("Детско подстригване", "За момчета до 12 години", "14 €"),
    ("Камуфлаж на бели коси", "Естествен резултат за 10 минути", "15 €"),
    ("VIP ритуал", "Подстригване, бръснене, маска и напитка", "45 €"),
]
SALON_SERVICES = [
    ("Дамско подстригване", "Консултация, измиване, подстригване и сешоар", "25 €"),
    ("Боядисване", "Една тоналност, професионални бои без амоняк", "от 45 €"),
    ("Балеаж / кичури", "Ръчно рисувани светли акценти", "от 90 €"),
    ("Сешоар и стайлинг", "Обем, вълни или идеално права коса", "20 €"),
    ("Кератинова терапия", "Изглаждане и блясък до 4 месеца", "от 80 €"),
    ("Официална прическа", "Сватби, абитуриентски, събития", "от 45 €"),
    ("Маникюр с гел лак", "Оформяне, кожички, гел лак по избор", "25 €"),
    ("Грим за събитие", "Дневен или вечерен грим", "40 €"),
]
BARBER_TEAM = [("Иван Петров", "Майстор бръснар"), ("Георги Димитров", "Fade специалист"), ("Николай Стоянов", "Брада и бръснене")]
SALON_TEAM = [("Мария Иванова", "Стилист и колорист"), ("Елена Георгиева", "Специалист балеаж"), ("Десислава Николова", "Маникюр и грим")]
BARBER_REVIEWS = [
    ("Страхотно отношение и перфектен fade. Вече съм постоянен клиент.", "Стефан К."),
    ("Най-доброто класическо бръснене, което съм опитвал в града.", "Мартин П."),
    ("Записах се онлайн за минута, нямаше никакво чакане.", "Даниел Т."),
]
SALON_REVIEWS = [
    ("Балеажът стана точно като на снимката, която им показах!", "Виктория С."),
    ("Уютна атмосфера, внимателни момичета и прекрасен резултат.", "Радост М."),
    ("За сватбата ми направиха прическа, която издържа цяла нощ.", "Гергана Д."),
]

# ---------------------------------------------------------------- теми
# Всяка тема: код, име, описание, шрифтове (Google Fonts), hero-вариант, оформление на цените,
# CSS променливи и собствен CSS.
THEMES = [
 # =========================== БАРБЕРШОП ===========================
 dict(code="B01", cat="barber", name="Classic Vintage", biz="Old Town Barbers",
      tag="Класическа бръснарница с традиции от 1952 г.",
      desc="Крем, бордо и райета като на бръснарски стълб. Топла класика.",
      fonts="Playfair+Display:wght@500;700;900&family=Lato:wght@400;700", hf="'Playfair Display',serif", bf="Lato,sans-serif",
      hero="center", prices="menu", imgs=[0,6,3,1,2,5],
      vars=dict(bg="#f4ecdf", fg="#2b1d16", muted="#6b5a4c", accent="#8e1b1b", accent2="#1d3557", card="#fffaf2", line="#d9c8b0"),
      css="""
body{background-image:radial-gradient(#e7dcc9 1px,transparent 1px);background-size:18px 18px}
.nav{border-bottom:6px solid transparent;border-image:repeating-linear-gradient(45deg,var(--accent) 0 14px,#fff 14px 28px,var(--accent2) 28px 42px,#fff 42px 56px) 6}
.hero h1{font-weight:900;letter-spacing:.02em}.hero .kicker{font-family:var(--hf);font-style:italic;text-transform:none;font-size:1.3rem}
.sec h2::after{content:"✂";display:block;font-size:1.1rem;color:var(--accent);margin-top:.4rem}
.sec h2{text-align:center}.sec .lead{text-align:center;margin-inline:auto}
.price{max-width:760px;margin-inline:auto}.btn{border-radius:2px}
.gallery img{filter:sepia(.35) contrast(1.05)}.team .person img{border-radius:50%;border:6px double var(--accent)}
"""),
 dict(code="B02", cat="barber", name="Industrial Loft", biz="Forge Barber Co.",
      tag="Бетон, стомана и прецизни подстрижки.",
      desc="Тъмен бетон, оранжев акцент, тесни шрифтове. Мъжки и груб.",
      fonts="Oswald:wght@400;600;700&family=Roboto+Mono:wght@400;500", hf="Oswald,sans-serif", bf="'Roboto Mono',monospace",
      hero="split", prices="cards", imgs=[1,4,7,0,9,2],
      vars=dict(bg="#1b1c1e", fg="#e9e6e1", muted="#9a9690", accent="#ff6a13", accent2="#ffb000", card="#242528", line="#3a3b3f"),
      css="""
body{background:linear-gradient(90deg,rgba(255,255,255,.025) 1px,transparent 1px) 0 0/80px 80px,var(--bg)}
h1,h2,h3{text-transform:uppercase;letter-spacing:.04em}.hero h1{font-size:clamp(3rem,8vw,6.5rem);line-height:.9}
.hero h1 em{color:var(--accent);font-style:normal}.btn{border-radius:0;text-transform:uppercase;letter-spacing:.1em}
.price li{border-left:4px solid var(--accent)}.sec h2::before{content:"// ";color:var(--accent)}
.gallery img{filter:grayscale(1) contrast(1.15)}.gallery img:hover{filter:none}
.stats b{color:var(--accent);font-family:var(--hf)}
"""),
 dict(code="B03", cat="barber", name="Luxury Gentleman", biz="Sovereign Grooming Club",
      tag="Частен клуб за грижа за мъжа.",
      desc="Черно и злато, тънки линии, много въздух. Премиум усещане.",
      fonts="Cormorant+Garamond:wght@400;600;700&family=Montserrat:wght@300;500", hf="'Cormorant Garamond',serif", bf="Montserrat,sans-serif",
      hero="full", prices="menu", imgs=[3,7,1,6,4,11],
      vars=dict(bg="#0c0c0c", fg="#efe8d8", muted="#a39b8a", accent="#c9a45c", accent2="#e6cf98", card="#141414", line="#2e2a22"),
      css="""
body{font-weight:300;letter-spacing:.02em}.hero h1{font-weight:400;font-size:clamp(2.8rem,7vw,6rem)}
.hero .kicker,.sec .kicker{letter-spacing:.4em}.btn{border-radius:0;background:transparent;border:1px solid var(--accent);color:var(--accent)}
.btn.primary{background:var(--accent);color:#0c0c0c}
.sec h2{text-align:center;font-weight:400}.sec h2::after{content:"";display:block;width:60px;height:1px;background:var(--accent);margin:1rem auto 0}
.sec .lead{text-align:center;margin-inline:auto}.price{max-width:820px;margin-inline:auto}
.price .p{color:var(--accent);font-family:var(--hf);font-size:1.4rem}
.card,.quote{border:1px solid var(--line)}
"""),
 dict(code="B04", cat="barber", name="Urban Street", biz="BLOCK 47 Barbers",
      tag="Квартална бръснарница. Fade-ове, музика и стил.",
      desc="Жълто на черно, наклонени блокове, графити. За младата публика.",
      fonts="Bebas+Neue&family=Permanent+Marker&family=Work+Sans:wght@400;700", hf="'Bebas Neue',sans-serif", bf="'Work Sans',sans-serif",
      hero="split", prices="cards", imgs=[4,8,0,2,7,9],
      vars=dict(bg="#0d0d0d", fg="#ffffff", muted="#bdbdbd", accent="#ffe600", accent2="#ff2e63", card="#1a1a1a", line="#333"),
      css="""
.hero h1{font-size:clamp(3.5rem,10vw,8rem);line-height:.85}.hero .kicker{font-family:'Permanent Marker',cursive;color:var(--accent2);font-size:1.5rem;text-transform:none;letter-spacing:0}
.hero-media{transform:rotate(2deg);border:6px solid var(--accent)}
.sec h2{font-size:clamp(2.6rem,6vw,4.5rem);display:inline-block;background:var(--accent);color:#000;padding:.1em .4em;transform:skew(-6deg)}
.btn{border-radius:0;transform:skew(-6deg);text-transform:uppercase;font-weight:700}.btn.primary{background:var(--accent);color:#000}
.price li{background:var(--card);border:2px solid #fff;box-shadow:6px 6px 0 var(--accent2)}
.quote{border-left:6px solid var(--accent)}.gallery img{border:3px solid #fff}
"""),
 dict(code="B05", cat="barber", name="Nordic Minimal", biz="Fjord Barbershop",
      tag="Чисто. Спокойно. Точно.",
      desc="Бяло, светло дърво и тънки линии. Скандинавски минимализъм.",
      fonts="Inter:wght@300;400;600&family=Fraunces:opsz,wght@9..144,300;9..144,500", hf="Fraunces,serif", bf="Inter,sans-serif",
      hero="editorial", prices="menu", imgs=[6,1,5,3,9,10],
      vars=dict(bg="#fbfaf7", fg="#1e1e1c", muted="#7b786f", accent="#b08a5b", accent2="#3f5a4e", card="#f1ede5", line="#e3ded3"),
      css="""
.hero h1{font-weight:300;font-size:clamp(3rem,9vw,7.5rem);letter-spacing:-.03em}
.sec h2{font-weight:300;letter-spacing:-.02em;font-size:clamp(2rem,4vw,3.2rem)}
.btn{border-radius:999px}.btn.primary{background:var(--fg);color:var(--bg)}
.nav{background:transparent}.gallery img{border-radius:4px}.team .person img{border-radius:4px;aspect-ratio:4/5}
.card,.quote{background:transparent;border-top:1px solid var(--line);border-radius:0;box-shadow:none}
"""),
 dict(code="B06", cat="barber", name="Retro 50s", biz="Rockabilly Cuts",
      tag="Помада, rock'n'roll и перфектен пешкир.",
      desc="Червено, мента и шах на пода. Американски дайнър от 50-те.",
      fonts="Pacifico&family=Archivo+Black&family=Archivo:wght@400;600", hf="'Archivo Black',sans-serif", bf="Archivo,sans-serif",
      hero="center", prices="cards", imgs=[5,0,6,3,1,2],
      vars=dict(bg="#fdf3e3", fg="#1e1b2e", muted="#5c566b", accent="#e63946", accent2="#2a9d8f", card="#ffffff", line="#1e1b2e"),
      css="""
.hero{border-bottom:24px solid;border-image:repeating-linear-gradient(90deg,#1e1b2e 0 24px,#fff 24px 48px) 24}
.hero .kicker{font-family:Pacifico,cursive;text-transform:none;letter-spacing:0;font-size:2rem;color:var(--accent2)}
.hero h1{text-shadow:4px 4px 0 var(--accent)}.logo{font-family:Pacifico,cursive;font-weight:400}
.sec h2{color:var(--accent)}.btn{border-radius:999px;border:3px solid var(--fg);box-shadow:4px 4px 0 var(--fg)}
.price li{border:3px solid var(--fg);border-radius:18px;box-shadow:6px 6px 0 var(--accent2)}
.team .person img{border-radius:50%;border:5px solid var(--accent)}
"""),
 dict(code="B07", cat="barber", name="Neon Night", biz="NEON//FADE",
      tag="Бръснарница, която работи до полунощ.",
      desc="Тъмно лилаво с неонови розово и циан. Като нощен клуб.",
      fonts="Orbitron:wght@500;800&family=Rajdhani:wght@400;600", hf="Orbitron,sans-serif", bf="Rajdhani,sans-serif",
      hero="full", prices="cards", imgs=[7,4,2,8,0,1],
      vars=dict(bg="#0b0617", fg="#f1eaff", muted="#a99cc9", accent="#ff2bd6", accent2="#18f0ff", card="#140c29", line="#2b1f4d"),
      css="""
body{font-size:1.12rem}.hero h1{color:#fff;text-shadow:0 0 8px var(--accent),0 0 30px var(--accent),0 0 60px var(--accent)}
.hero .kicker{color:var(--accent2);text-shadow:0 0 10px var(--accent2)}.hero-media img{filter:hue-rotate(250deg) saturate(1.6) brightness(.6)}
.sec h2{color:var(--accent2);text-shadow:0 0 14px rgba(24,240,255,.6)}
.btn{border-radius:6px;background:transparent;border:2px solid var(--accent);color:#fff;box-shadow:0 0 16px var(--accent),inset 0 0 12px rgba(255,43,214,.4)}
.price li,.card,.quote{border:1px solid var(--line);box-shadow:0 0 0 1px rgba(255,43,214,.15),0 10px 40px rgba(255,43,214,.08)}
.price .p{color:var(--accent2)}.gallery img{filter:saturate(1.4) hue-rotate(-20deg)}
"""),
 dict(code="B08", cat="barber", name="Rustic Whiskey", biz="Oak & Bourbon Barbers",
      tag="Кожа, дърво и чаша уиски на заведението.",
      desc="Кафяво, кожа и стари табели. Уютен кабинет с камина.",
      fonts="Rye&family=Alfa+Slab+One&family=Source+Serif+4:wght@400;600", hf="'Alfa Slab One',serif", bf="'Source Serif 4',serif",
      hero="split", prices="menu", imgs=[6,3,1,0,11,5],
      vars=dict(bg="#2a1d14", fg="#f2e4cf", muted="#c2a987", accent="#d08c3a", accent2="#8c3b1f", card="#35261b", line="#5b4330"),
      css="""
body{background:radial-gradient(ellipse at top,#3b2a1d,transparent 60%),repeating-linear-gradient(90deg,#2a1d14 0 120px,#2d1f15 120px 240px)}
.logo,.hero .kicker{font-family:Rye,serif;text-transform:none;letter-spacing:.02em}
.hero-media{border:10px solid #5b4330;outline:2px solid var(--accent);outline-offset:-18px}
.sec h2{text-align:center}.sec h2::before,.sec h2::after{content:" ★ ";color:var(--accent);font-size:.6em;vertical-align:middle}
.sec .lead{text-align:center;margin-inline:auto}.btn{border-radius:3px;border:2px solid var(--accent)}
.card,.quote,.price{background:var(--card);border:1px dashed var(--line)}.price{padding:2rem;max-width:860px;margin-inline:auto}
"""),
 dict(code="B09", cat="barber", name="Brutalist", biz="CUT. STUDIO",
      tag="БЕЗ ИЗЛИШНОСТИ. САМО ДОБРА ПРИЧЕСКА.",
      desc="Черно-бяло, огромни букви, твърди рамки. Смел и запомнящ се.",
      fonts="Archivo+Black&family=Space+Mono:wght@400;700", hf="'Archivo Black',sans-serif", bf="'Space Mono',monospace",
      hero="editorial", prices="table", imgs=[0,2,4,7,1,3],
      vars=dict(bg="#ffffff", fg="#000000", muted="#000000", accent="#ff3b00", accent2="#000000", card="#ffffff", line="#000000"),
      css="""
.hero h1{font-size:clamp(4rem,15vw,13rem);line-height:.8;letter-spacing:-.05em;text-transform:uppercase}
.sec{border-top:4px solid #000}.sec h2{font-size:clamp(3rem,9vw,7rem);text-transform:uppercase;letter-spacing:-.04em;line-height:.9}
.btn{border-radius:0;border:3px solid #000;background:#fff;color:#000;text-transform:uppercase}.btn.primary{background:var(--accent);color:#000}
.btn:hover{background:#000;color:#fff}.card,.quote,.team .person{border:3px solid #000;border-radius:0;box-shadow:none}
.gallery img{filter:grayscale(1) contrast(1.4);border:3px solid #000}.nav{border-bottom:4px solid #000}
.stats{border:3px solid #000}.stats div+div{border-left:3px solid #000}
"""),
 dict(code="B10", cat="barber", name="Mediterranean", biz="Azure Coast Barbers",
      tag="Слънце, море и турско бръснене.",
      desc="Теракота, тъмно синьо и мозаечни плочки. Средиземноморски дух.",
      fonts="Marcellus&family=Nunito+Sans:wght@400;700", hf="Marcellus,serif", bf="'Nunito Sans',sans-serif",
      hero="arch", prices="menu", imgs=[1,3,6,5,0,10],
      vars=dict(bg="#f7efe6", fg="#13294b", muted="#5d6b80", accent="#c8553d", accent2="#1f6f8b", card="#fffaf4", line="#e5d3c0"),
      css="""
.tiles,.nav{background-color:var(--fg);background-image:radial-gradient(circle at 50% 50%,transparent 9px,var(--accent2) 10px 12px,transparent 13px),linear-gradient(45deg,transparent 46%,rgba(255,255,255,.18) 47% 53%,transparent 54%),linear-gradient(-45deg,transparent 46%,rgba(255,255,255,.18) 47% 53%,transparent 54%);background-size:34px 34px}
.nav,.nav a{color:#fff}.nav .logo{color:#fff}.hero h1{color:var(--fg)}
.sec h2{color:var(--accent)}.btn{border-radius:999px}.btn.primary{background:var(--accent)}
.team .person img{border-radius:999px 999px 12px 12px}.gallery img{border-radius:120px 120px 8px 8px}
"""),
 # =========================== ДАМСКИ САЛОН ===========================
 dict(code="S01", cat="salon", name="Rose Gold Glam", biz="Bellissima Beauty Lounge",
      tag="Красотата е в детайлите.",
      desc="Пудра розово, розово злато и мек блясък. Женствено и луксозно.",
      fonts="Playfair+Display:ital,wght@0,500;1,500&family=Poppins:wght@300;400;500", hf="'Playfair Display',serif", bf="Poppins,sans-serif",
      hero="split", prices="cards", imgs=[1,6,0,2,7,4],
      vars=dict(bg="#fff6f4", fg="#3d2a2e", muted="#8a7378", accent="#b76e79", accent2="#e8b4a0", card="#ffffff", line="#f1d9d4"),
      css="""
.hero h1 em,.sec h2 em{font-style:italic;color:var(--accent)}.hero-media{border-radius:240px 240px 24px 24px}
.btn{border-radius:999px}.btn.primary{background:linear-gradient(135deg,#b76e79,#e8b4a0)}
.price li,.card,.quote{border-radius:24px;box-shadow:0 20px 40px -20px rgba(183,110,121,.35);border:none}
.gallery img{border-radius:20px}.team .person img{border-radius:50%}
.sec h2{text-align:center}.sec .lead{text-align:center;margin-inline:auto}
"""),
 dict(code="S02", cat="salon", name="Parisian Chic", biz="Maison Coiffure",
      tag="Френска елегантност, без усилие.",
      desc="Черно-бяло, райета и класически серифи. Парижко ателие.",
      fonts="Bodoni+Moda:ital,wght@0,400;0,700;1,400&family=Jost:wght@300;400;500", hf="'Bodoni Moda',serif", bf="Jost,sans-serif",
      hero="editorial", prices="menu", imgs=[7,0,3,8,1,5],
      vars=dict(bg="#ffffff", fg="#111111", muted="#666", accent="#111111", accent2="#c1121f", card="#f6f6f6", line="#111"),
      css="""
.nav{border-bottom:1px solid #111}.hero h1{font-style:italic;font-weight:400;font-size:clamp(3rem,9vw,8rem)}
.hero .kicker{color:var(--accent2)}.awning{height:28px;background:repeating-linear-gradient(90deg,#111 0 30px,#fff 30px 60px);border-bottom:1px solid #111}
.sec h2{font-weight:400;font-style:italic;text-align:center}.sec .lead{text-align:center;margin-inline:auto}
.price{max-width:760px;margin-inline:auto}.btn{border-radius:0;letter-spacing:.2em;text-transform:uppercase;font-size:.8rem}
.gallery img{filter:grayscale(1)}.card,.quote{border:1px solid #111;border-radius:0;background:#fff}
"""),
 dict(code="S03", cat="salon", name="Boho Natural", biz="Wild Sage Hair Studio",
      tag="Естествена красота, натурални продукти.",
      desc="Градински зелено, пясък и арки. Спокойно и органично.",
      fonts="DM+Serif+Display:ital@0;1&family=Caveat:wght@500&family=DM+Sans:wght@400;500", hf="'DM Serif Display',serif", bf="'DM Sans',sans-serif",
      hero="arch", prices="cards", imgs=[4,9,1,2,0,8],
      vars=dict(bg="#f3ede3", fg="#3b3a30", muted="#7b7865", accent="#8a9a5b", accent2="#c97b5b", card="#fbf8f2", line="#e0d6c3"),
      css="""
.hero .kicker,.sec .kicker{font-family:Caveat,cursive;font-size:1.7rem;text-transform:none;letter-spacing:0;color:var(--accent2)}
.hero-media,.gallery img,.team .person img{border-radius:999px 999px 10px 10px}
.btn{border-radius:999px}.btn.primary{background:var(--accent)}
.price li{border-radius:28px;background:var(--card);border:1px solid var(--line)}
.sec h2 em{color:var(--accent);font-style:italic}
body{background-image:radial-gradient(circle at 10% 20%,rgba(138,154,91,.12),transparent 30%),radial-gradient(circle at 90% 70%,rgba(201,123,91,.12),transparent 30%)}
"""),
 dict(code="S04", cat="salon", name="Pastel Pop", biz="Candy Curls Salon",
      tag="Цвят, настроение и нова прическа!",
      desc="Бонбонени пастели, заоблени форми, игриви петна. Весело и младежко.",
      fonts="Fredoka:wght@400;600;700&family=Quicksand:wght@400;600", hf="Fredoka,sans-serif", bf="Quicksand,sans-serif",
      hero="split", prices="cards", imgs=[2,5,1,9,6,0],
      vars=dict(bg="#fff8fb", fg="#3a2d5c", muted="#7d6fa0", accent="#ff7eb6", accent2="#7ad7f0", card="#ffffff", line="#f0e3f7"),
      css="""
body{background:radial-gradient(circle at 0 0,#ffe0ef 0,transparent 30%),radial-gradient(circle at 100% 30%,#d9f5ff 0,transparent 30%),radial-gradient(circle at 20% 90%,#fff1c9 0,transparent 30%),var(--bg)}
.hero-media{border-radius:42% 58% 63% 37%/41% 44% 56% 59%;border:8px solid #fff;box-shadow:0 30px 60px -20px rgba(255,126,182,.6)}
.hero h1{font-weight:700}.btn{border-radius:999px;font-weight:700}.btn.primary{background:linear-gradient(90deg,#ff7eb6,#b388ff)}
.price li:nth-child(4n+1){background:#ffe0ef}.price li:nth-child(4n+2){background:#d9f5ff}.price li:nth-child(4n+3){background:#fff1c9}.price li:nth-child(4n){background:#e6dcff}
.price li,.card,.quote{border-radius:28px;border:none}.gallery img{border-radius:28px}.team .person img{border-radius:40%}
"""),
 dict(code="S05", cat="salon", name="Luxury Spa", biz="Émeraude Hair & Spa",
      tag="Ритуал за коса, тяло и душа.",
      desc="Тъмен изумруд и злато. Тих лукс като в петзвезден хотел.",
      fonts="Cormorant+Garamond:ital,wght@0,400;0,600;1,400&family=Raleway:wght@300;500", hf="'Cormorant Garamond',serif", bf="Raleway,sans-serif",
      hero="full", prices="menu", imgs=[0,3,9,5,6,10],
      vars=dict(bg="#0f2a24", fg="#f2ebdc", muted="#b5b09f", accent="#d4af6a", accent2="#8fb9a8", card="#143630", line="#2a4a42"),
      css="""
body{font-weight:300}.hero h1{font-weight:400;font-style:italic;font-size:clamp(3rem,8vw,6.5rem)}
.sec h2{text-align:center;font-weight:400}.sec .lead{text-align:center;margin-inline:auto}
.sec h2::before{content:"❦";display:block;color:var(--accent);font-size:1.4rem}
.btn{border-radius:0;border:1px solid var(--accent);background:transparent;color:var(--accent);letter-spacing:.2em;text-transform:uppercase;font-size:.8rem}
.btn.primary{background:var(--accent);color:#0f2a24}.price{max-width:820px;margin-inline:auto}.price .p{color:var(--accent)}
.card,.quote{border:1px solid var(--line)}.gallery img{border-radius:2px}
"""),
 dict(code="S06", cat="salon", name="Art Deco", biz="The Gatsby Salon",
      tag="Блясъкът на 20-те години.",
      desc="Черно и злато, геометрични ветрила и симетрия. Ретро гламур.",
      fonts="Poiret+One&family=Limelight&family=Josefin+Sans:wght@300;400;600", hf="Limelight,serif", bf="'Josefin Sans',sans-serif",
      hero="center", prices="menu", imgs=[7,2,0,4,3,1],
      vars=dict(bg="#0d0d0d", fg="#f3e6c4", muted="#b8a982", accent="#d4af37", accent2="#f3e6c4", card="#151515", line="#3d3420"),
      css="""
body{background-image:radial-gradient(circle at 50% 100%,transparent 18px,rgba(212,175,55,.08) 19px 20px,transparent 21px),radial-gradient(circle at 50% 100%,transparent 28px,rgba(212,175,55,.06) 29px 30px,transparent 31px);background-size:60px 30px}
.hero .kicker,.sec .kicker{font-family:'Poiret One',cursive;font-size:1.2rem;letter-spacing:.5em}
.hero-text{border:2px solid var(--accent);outline:1px solid var(--accent);outline-offset:8px;padding:3rem;background:rgba(13,13,13,.75)}
.sec h2{text-align:center;letter-spacing:.08em}.sec h2::after{content:"◆ ◆ ◆";display:block;color:var(--accent);font-size:.8rem;letter-spacing:.6em;margin-top:.6rem}
.sec .lead{text-align:center;margin-inline:auto}.btn{border-radius:0;border:1px solid var(--accent);background:transparent;color:var(--accent);letter-spacing:.25em;text-transform:uppercase}
.btn.primary{background:var(--accent);color:#000}.price{max-width:820px;margin-inline:auto}
.card,.quote{border:1px solid var(--accent)}.team .person img{clip-path:polygon(50% 0,100% 25%,100% 100%,0 100%,0 25%)}
"""),
 dict(code="S07", cat="salon", name="Japandi Calm", biz="Hana Hair Atelier",
      tag="Тишина, баланс и внимание към всяка нишка.",
      desc="Почти бяло, въглен и тънки линии. Японски минимализъм.",
      fonts="Noto+Serif+JP:wght@300;500&family=Noto+Sans:wght@300;400", hf="'Noto Serif JP',serif", bf="'Noto Sans',sans-serif",
      hero="editorial", prices="table", imgs=[9,4,8,0,5,3],
      vars=dict(bg="#f5f2ec", fg="#2b2b2b", muted="#8a857c", accent="#a3543c", accent2="#5a6b5d", card="#ece7de", line="#d8d2c6"),
      css="""
body{font-weight:300;letter-spacing:.03em}.hero h1{font-weight:300;font-size:clamp(2.6rem,6vw,5rem)}
.hero h1::before{content:"";display:inline-block;width:14px;height:14px;border-radius:50%;background:var(--accent);margin-right:1rem;vertical-align:middle}
.sec h2{font-weight:300}.btn{border-radius:0;background:transparent;border:1px solid var(--fg);color:var(--fg)}.btn.primary{background:var(--fg);color:var(--bg)}
.card,.quote{background:transparent;border:none;border-left:1px solid var(--line);border-radius:0}
.gallery img{border-radius:0}.team .person img{border-radius:0;filter:grayscale(.3)}
"""),
 dict(code="S08", cat="salon", name="Editorial Magazine", biz="ÉLAN Hair House",
      tag="Тенденциите от подиума, на твоята глава.",
      desc="Като модно списание: огромни серифи, колони и червен акцент.",
      fonts="Playfair+Display:ital,wght@0,700;0,900;1,400&family=Libre+Franklin:wght@300;500;700", hf="'Playfair Display',serif", bf="'Libre Franklin',sans-serif",
      hero="cover", prices="menu", imgs=[1,7,2,6,0,4],
      vars=dict(bg="#faf8f5", fg="#141414", muted="#5f5f5f", accent="#d7263d", accent2="#141414", card="#ffffff", line="#141414"),
      css="""
.hero h1{font-weight:900;font-size:clamp(4rem,13vw,11rem);line-height:.85;letter-spacing:-.04em;text-transform:uppercase}
.hero .kicker{background:var(--accent);color:#fff;padding:.25em .6em;display:inline-block}
.sec h2{font-weight:900;text-transform:uppercase;letter-spacing:-.02em;border-bottom:3px solid #141414;padding-bottom:.5rem}
.about-grid p:first-of-type::first-letter{font-family:var(--hf);font-size:4.5rem;float:left;line-height:.8;padding:.1em .1em 0 0;color:var(--accent)}
.btn{border-radius:0;text-transform:uppercase;letter-spacing:.12em;font-size:.8rem}.btn.primary{background:var(--accent)}
.quote{font-family:var(--hf);font-style:italic;font-size:1.3rem;border:none;border-top:3px solid #141414;border-radius:0}
"""),
 dict(code="S09", cat="salon", name="Y2K Holographic", biz="GLOSSY. hair lab",
      tag="Коса, която блести като хром.",
      desc="Холографски преливания, хромиран текст и стъкло. Смело и модерно.",
      fonts="Syne:wght@500;700;800&family=Manrope:wght@400;600", hf="Syne,sans-serif", bf="Manrope,sans-serif",
      hero="full", prices="cards", imgs=[2,6,9,1,5,7],
      vars=dict(bg="#0e0e1a", fg="#ffffff", muted="#c8c3e6", accent="#c38fff", accent2="#7ff0ff", card="rgba(255,255,255,.07)", line="rgba(255,255,255,.18)"),
      css="""
body{background:radial-gradient(circle at 15% 10%,rgba(195,143,255,.35),transparent 35%),radial-gradient(circle at 85% 40%,rgba(127,240,255,.25),transparent 35%),radial-gradient(circle at 40% 90%,rgba(255,154,213,.25),transparent 40%),var(--bg);background-attachment:fixed}
.hero h1,.sec h2{background:linear-gradient(90deg,#fff,#c38fff,#7ff0ff,#ff9ad5,#fff);-webkit-background-clip:text;background-clip:text;color:transparent;font-weight:800}
.hero h1{font-size:clamp(3.2rem,10vw,8rem);letter-spacing:-.04em}
.price li,.card,.quote,.nav{background:var(--card);backdrop-filter:blur(14px);-webkit-backdrop-filter:blur(14px);border:1px solid var(--line);border-radius:22px}
.btn{border-radius:999px}.btn.primary{background:linear-gradient(90deg,#c38fff,#7ff0ff);color:#0e0e1a;font-weight:700}
.gallery img{border-radius:22px}.team .person img{border-radius:22px}
"""),
 dict(code="S10", cat="salon", name="Botanical", biz="Fern & Bloom Salon",
      tag="Салон, в който цъфтиш.",
      desc="Тъмно зелено, крем и ботанически мотиви. Свежо и елегантно.",
      fonts="Fraunces:ital,opsz,wght@0,9..144,400;0,9..144,700;1,9..144,400&family=Karla:wght@400;600", hf="Fraunces,serif", bf="Karla,sans-serif",
      hero="split", prices="menu", imgs=[3,0,8,9,2,6],
      vars=dict(bg="#f6f1e7", fg="#1f3b2d", muted="#5e7466", accent="#2f5d46", accent2="#d98c6a", card="#fffdf8", line="#d9d1bf"),
      css="""
.leaf{position:absolute;width:260px;opacity:.18;pointer-events:none}
.hero h1 em,.sec h2 em{font-style:italic;color:var(--accent2)}.hero-media{border-radius:16px 160px 16px 160px}
.btn{border-radius:10px}.btn.primary{background:var(--accent)}
.band{background:var(--accent);color:var(--bg)}.band .muted{color:#cfe0d4}
.gallery img{border-radius:160px 16px 160px 16px}.team .person img{border-radius:50%;border:4px solid var(--accent2)}
.card,.quote{border-radius:16px}
"""),
]

LEAF_SVG = '<svg class="leaf" viewBox="0 0 200 200" fill="currentColor"><path d="M100 10c40 40 60 90 0 180C40 100 60 50 100 10z"/><path d="M100 30v150" stroke="#f6f1e7" stroke-width="3"/></svg>'

BASE_CSS = """
*{box-sizing:border-box;margin:0;padding:0}html{scroll-behavior:smooth}
body{background:var(--bg);color:var(--fg);font-family:var(--bf);line-height:1.65;font-size:1.02rem;-webkit-font-smoothing:antialiased}
img{display:block;max-width:100%}a{color:inherit}
h1,h2,h3,.logo{font-family:var(--hf);line-height:1.08}
.wrap{width:min(1180px,92vw);margin-inline:auto}
.ph{background:linear-gradient(135deg,var(--accent),var(--accent2));overflow:hidden}
.ph img{width:100%;height:100%;object-fit:cover}
.muted{color:var(--muted)}
.nav{position:sticky;top:0;z-index:40;background:var(--bg)}
.nav .wrap{display:flex;align-items:center;justify-content:space-between;gap:1rem;padding:1rem 0}
.logo{font-size:1.45rem;font-weight:700;text-decoration:none}
.nav ul{display:flex;gap:1.6rem;list-style:none;font-size:.92rem}.nav ul a{text-decoration:none;opacity:.85}.nav ul a:hover{opacity:1;color:var(--accent)}
.btn{display:inline-flex;align-items:center;gap:.5rem;padding:.9rem 1.6rem;background:var(--accent);color:#fff;text-decoration:none;border:2px solid transparent;font-weight:600;cursor:pointer;font-family:var(--bf);font-size:.95rem;transition:transform .2s,filter .2s}
.btn:hover{transform:translateY(-2px);filter:brightness(1.08)}.btn.ghost{background:transparent;border-color:currentColor;color:inherit}
.kicker{text-transform:uppercase;letter-spacing:.25em;font-size:.8rem;color:var(--accent);font-weight:600;display:block;margin-bottom:1rem}
.hero{position:relative;overflow:hidden}
.hero h1{font-size:clamp(2.8rem,7vw,5.5rem);margin-bottom:1.2rem}
.hero p.sub{font-size:1.15rem;max-width:540px;color:var(--muted);margin-bottom:2rem}
.hero .ctas{display:flex;gap:1rem;flex-wrap:wrap}
/* hero: center */
.hero--center{min-height:88vh;display:grid;place-items:center;text-align:center;color:#fff}
.hero--center .hero-media,.hero--full .hero-media{position:absolute;inset:0}
.hero--center .hero-media::after,.hero--full .hero-media::after{content:"";position:absolute;inset:0;background:linear-gradient(180deg,rgba(0,0,0,.45),rgba(0,0,0,.65))}
.hero--center .hero-text{position:relative;z-index:2;max-width:860px;padding:6rem 1.5rem}.hero--center p.sub{color:#eee;margin-inline:auto}.hero--center .ctas{justify-content:center}
/* hero: full (left text over photo) */
.hero--full{min-height:92vh;display:flex;align-items:flex-end;color:#fff}
.hero--full .hero-text{position:relative;z-index:2;width:min(1180px,92vw);margin:0 auto;padding:8rem 0 5rem}.hero--full p.sub{color:#ddd}
/* hero: split */
.hero--split .wrap{display:grid;grid-template-columns:1.05fr .95fr;gap:4rem;align-items:center;padding:5rem 0 6rem}
.hero--split .hero-media{aspect-ratio:4/5;border-radius:6px}
/* hero: editorial */
.hero--editorial .wrap{padding:5rem 0 3rem}.hero--editorial .hero-text{display:grid;grid-template-columns:1.6fr 1fr;gap:3rem;align-items:end}
.hero--editorial .hero-media{height:62vh;margin-top:3rem}
/* hero: arch */
.hero--arch .wrap{display:grid;grid-template-columns:1fr auto 1fr;gap:3rem;align-items:center;padding:4rem 0 5rem}
.hero--arch .hero-media{width:min(380px,80vw);aspect-ratio:3/4.4;border-radius:999px 999px 0 0}
.hero--arch .side{font-size:.95rem;color:var(--muted)}.hero--arch .side b{display:block;font-family:var(--hf);font-size:2rem;color:var(--accent)}
/* hero: cover (magazine) */
.hero--cover{min-height:94vh;position:relative}.hero--cover .hero-media{position:absolute;right:0;top:0;bottom:0;width:58%}
.hero--cover .hero-text{position:relative;z-index:2;width:min(1180px,92vw);margin:0 auto;padding:7rem 0 4rem}
.hero--cover h1{color:var(--fg);text-shadow:0 2px 30px rgba(255,255,255,.35)}
.hero--cover .issue{font-size:.8rem;letter-spacing:.3em;text-transform:uppercase;margin-bottom:2rem}
.sec{padding:6rem 0}.sec h2{font-size:clamp(2.1rem,4.5vw,3.4rem);margin-bottom:1rem}
.sec .lead{max-width:620px;color:var(--muted);margin-bottom:3rem}
/* prices */
.price{list-style:none}
.price--menu li{display:grid;grid-template-columns:auto 1fr auto;gap:0 1rem;align-items:baseline;padding:1rem 0;border-bottom:1px dotted var(--line)}
.price--menu .n{font-family:var(--hf);font-size:1.2rem}.price--menu .dots{border-bottom:1px dotted var(--muted);opacity:.5;transform:translateY(-4px)}
.price--menu .d{grid-column:1/-1;font-size:.9rem;color:var(--muted)}.price .p{font-weight:700;color:var(--accent)}
.price--cards{display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:1.4rem}
.price--cards li{padding:1.6rem;background:var(--card);border-radius:10px;display:flex;flex-direction:column;gap:.4rem}
.price--cards .n{font-family:var(--hf);font-size:1.25rem}.price--cards .d{font-size:.9rem;color:var(--muted);flex:1}.price--cards .p{font-size:1.5rem}.price--cards .dots{display:none}
.price--table{border-top:2px solid var(--fg)}
.price--table li{display:grid;grid-template-columns:60px 1.2fr 2fr auto;gap:1.5rem;padding:1.3rem 0;border-bottom:1px solid var(--line);align-items:baseline}
.price--table li::before{content:counter(svc,decimal-leading-zero);counter-increment:svc;color:var(--muted);font-size:.85rem}.price--table{counter-reset:svc}
.price--table .n{font-weight:700}.price--table .d{color:var(--muted);font-size:.92rem}.price--table .dots{display:none}
/* about */
.about-grid{display:grid;grid-template-columns:1fr 1fr;gap:4rem;align-items:center}
.about-grid .ph{aspect-ratio:1/1;border-radius:6px}.about-grid p{margin-bottom:1rem;color:var(--muted)}
.stats{display:grid;grid-template-columns:repeat(3,1fr);margin-top:2rem}.stats div{padding:1rem}.stats b{display:block;font-size:2.2rem;font-family:var(--hf);color:var(--accent)}
.stats span{font-size:.85rem;color:var(--muted)}
/* gallery */
.gallery{display:grid;grid-template-columns:repeat(4,1fr);grid-auto-rows:220px;gap:1rem}
.gallery .ph:nth-child(1){grid-column:span 2;grid-row:span 2}.gallery .ph:nth-child(4){grid-row:span 2}
.gallery img{transition:transform .5s}.gallery .ph:hover img{transform:scale(1.05)}
/* team */
.team{display:grid;grid-template-columns:repeat(3,1fr);gap:2rem;text-align:center}
.team .person .ph{aspect-ratio:1/1;margin-bottom:1rem;background:none}.team .person img{aspect-ratio:1/1;width:100%;object-fit:cover;background:linear-gradient(135deg,var(--accent),var(--accent2))}
.team h3{font-size:1.3rem}.team .person{padding:1rem}
/* reviews */
.reviews{display:grid;grid-template-columns:repeat(3,1fr);gap:1.5rem}
.quote{padding:2rem;background:var(--card);border-radius:10px}.quote p{margin-bottom:1rem}.quote .stars{color:var(--accent);letter-spacing:.2em;margin-bottom:.6rem}
.quote cite{font-style:normal;font-weight:600;color:var(--muted)}
/* contact */
.band{background:var(--card)}
.contact{display:grid;grid-template-columns:1.1fr 1fr;gap:3rem}
.card{padding:2rem;background:var(--card);border-radius:10px}
.hours{list-style:none}.hours li{display:flex;justify-content:space-between;padding:.55rem 0;border-bottom:1px solid var(--line)}
.map{min-height:300px;border-radius:10px;display:grid;place-items:center;color:#fff;text-align:center;font-weight:600;padding:2rem}
.book{display:grid;gap:.8rem;margin-top:1.4rem}
.book input,.book select{width:100%;padding:.85rem 1rem;border:1px solid var(--line);background:var(--bg);color:var(--fg);font:inherit;border-radius:6px}
footer{padding:2.5rem 0 7rem;font-size:.88rem;color:var(--muted);border-top:1px solid var(--line)}
footer .wrap{display:flex;justify-content:space-between;gap:1rem;flex-wrap:wrap}
.burger{display:none;background:none;border:0;color:inherit;font-size:1.6rem;cursor:pointer}
@media (max-width:860px){
 .nav ul{display:none}.nav ul.open{display:flex;flex-direction:column;position:absolute;top:100%;left:0;right:0;background:var(--bg);padding:1.5rem 4vw;color:var(--fg)}.burger{display:block}
 .hero--split .wrap,.hero--editorial .hero-text,.about-grid,.contact,.hero--arch .wrap{grid-template-columns:1fr}
 .hero--arch .hero-media{margin-inline:auto}.hero--cover .hero-media{position:relative;width:100%;height:50vh}.hero--cover h1{mix-blend-mode:normal;color:var(--fg)}
 .gallery{grid-template-columns:repeat(2,1fr);grid-auto-rows:160px}.team,.reviews{grid-template-columns:1fr}
 .price--table li{grid-template-columns:40px 1fr auto}.price--table .d{grid-column:2/-1;grid-row:2}
 .sec{padding:4rem 0}
}
"""

PICK_CSS = """
.pick{position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:90;display:flex;align-items:center;gap:.8rem;padding:.55rem .55rem .55rem 1.1rem;background:#111;color:#fff;border-radius:999px;box-shadow:0 12px 40px rgba(0,0,0,.35);font:500 14px/1.2 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:94vw}
.pick a.back{color:#bbb;text-decoration:none;white-space:nowrap}.pick a.back:hover{color:#fff}
.pick .code{background:#333;border-radius:999px;padding:.35rem .7rem;font-weight:700;letter-spacing:.05em;white-space:nowrap}
.pick button{background:#22c55e;color:#04210f;border:0;border-radius:999px;padding:.7rem 1.1rem;font:700 14px system-ui,sans-serif;cursor:pointer;white-space:nowrap}
.pick button:hover{background:#4ade80}
@media(max-width:520px){.pick .nm{display:none}}
.mdl{position:fixed;inset:0;z-index:100;background:rgba(0,0,0,.55);display:none;align-items:center;justify-content:center;padding:1rem;font:15px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif;color:#111}
.mdl.on{display:flex}.mdl .box{background:#fff;border-radius:16px;width:min(480px,100%);padding:1.8rem;max-height:92vh;overflow:auto;box-shadow:0 30px 80px rgba(0,0,0,.4)}
.mdl h3{font:700 1.35rem/1.2 system-ui,sans-serif;margin:0 0 .3rem}.mdl .hint{color:#666;font-size:.9rem;margin-bottom:1.2rem}
.mdl label{display:block;font-size:.82rem;font-weight:600;color:#333;margin:.8rem 0 .3rem}
.mdl input,.mdl textarea,.mdl select{width:100%;padding:.75rem .9rem;border:1px solid #d4d4d8;border-radius:10px;font:inherit;color:#111;background:#fff}
.mdl textarea{min-height:80px;resize:vertical}.mdl .row{display:flex;gap:.6rem;margin-top:1.3rem}
.mdl .row button{flex:1;padding:.85rem;border-radius:10px;border:0;font:700 15px system-ui,sans-serif;cursor:pointer}
.mdl .send{background:#111;color:#fff}.mdl .cancel{background:#f1f1f3;color:#111}.mdl .hp{position:absolute;left:-9999px}
.mdl .msg{margin-top:1rem;padding:.8rem 1rem;border-radius:10px;display:none}.mdl .msg.ok{display:block;background:#dcfce7;color:#14532d}.mdl .msg.err{display:block;background:#fee2e2;color:#7f1d1d}
"""

PICK_JS = """
(function(){
 var m=document.getElementById('mdl'),f=document.getElementById('pickForm'),out=document.getElementById('pickMsg');
 document.querySelectorAll('[data-pick]').forEach(function(b){b.addEventListener('click',function(){
   var c=b.getAttribute('data-pick');var s=f.querySelector('[name=style]');if(c&&s){s.value=c;}
   out.className='msg';m.classList.add('on');setTimeout(function(){f.querySelector('[name=name]').focus()},50);});});
 m.addEventListener('click',function(e){if(e.target===m||e.target.classList.contains('cancel'))m.classList.remove('on');});
 document.addEventListener('keydown',function(e){if(e.key==='Escape')m.classList.remove('on');});
 f.addEventListener('submit',function(e){e.preventDefault();var btn=f.querySelector('.send');btn.disabled=true;btn.textContent='Изпращане...';
   fetch(f.action,{method:'POST',body:new FormData(f)}).then(function(r){return r.json()}).then(function(j){
     if(j.ok){out.className='msg ok';out.textContent='Благодарим! Получихме избора ви и ще се свържем с вас скоро.';f.reset();}
     else{out.className='msg err';out.textContent=j.error||'Възникна грешка. Опитайте отново.';}
   }).catch(function(){out.className='msg err';out.textContent='Няма връзка със сървъра. Опитайте отново.';})
   .finally(function(){btn.disabled=false;btn.textContent='Изпрати избора';});});
 var bg=document.querySelector('.burger');if(bg)bg.addEventListener('click',function(){document.querySelector('.nav ul').classList.toggle('open')});
})();
"""

def modal_html(style_value, options=None):
    if options:
        sel = '<label>Избран стил</label><select name="style" required>' + "".join(
            f'<option value="{html.escape(v)}">{html.escape(t)}</option>' for v, t in options) + "</select>"
    else:
        sel = f'<input type="hidden" name="style" value="{html.escape(style_value)}"><p class="hint" style="margin:0 0 .4rem"><b>Избран стил:</b> {html.escape(style_value)}</p>'
    return f"""
<div class="mdl" id="mdl" role="dialog" aria-modal="true" aria-labelledby="mdlT"><div class="box">
<h3 id="mdlT">Избирам този стил</h3><p class="hint">Оставете данните си и ще ви се обадим, за да направим сайта ви в този стил с вашите снимки, цени и контакти.</p>
<form id="pickForm" action="/izbor.php" method="post">
{sel}
<label>Вашето име *</label><input name="name" required maxlength="100" autocomplete="name">
<label>Име на салона / бръснарницата</label><input name="business" maxlength="120">
<label>Телефон *</label><input name="phone" required maxlength="40" type="tel" autocomplete="tel">
<label>Имейл</label><input name="email" type="email" maxlength="120" autocomplete="email">
<label>Бележка (цвят, идеи, какво да променим)</label><textarea name="note" maxlength="2000"></textarea>
<input class="hp" name="website" tabindex="-1" autocomplete="off">
<div class="row"><button type="button" class="cancel">Отказ</button><button type="submit" class="send">Изпрати избора</button></div>
<div class="msg" id="pickMsg" role="status"></div>
</form></div></div>"""

def ph(src, alt, cls="ph", extra=""):
    return f'<div class="{cls}"{extra}><img src="{src}" alt="{html.escape(alt)}" loading="lazy" onerror="this.style.opacity=0"></div>'

def build_template(t):
    is_b = t["cat"] == "barber"
    pool = BARBER_IMG if is_b else SALON_IMG
    ims = [pool[i] for i in t["imgs"]]
    services = BARBER_SERVICES if is_b else SALON_SERVICES
    team = BARBER_TEAM if is_b else SALON_TEAM
    reviews = BARBER_REVIEWS if is_b else SALON_REVIEWS
    v = t["vars"]
    root = ":root{" + ";".join(f"--{k}:{val}" for k, val in v.items()) + f";--hf:{t['hf']};--bf:{t['bf']}" + "}"
    biz = html.escape(t["biz"])
    word = "бръснарница" if is_b else "салон"
    h1_words = t["biz"].split(" ")
    if t["code"] in ("B02",):
        h1 = f"Кован<br>за <em>стил.</em>"
    elif t["code"] in ("S01", "S03", "S10"):
        h1 = {"S01": "Твоят момент на <em>блясък</em>", "S03": "Естествено <em>красива</em> коса", "S10": "Нека косата ти <em>цъфне</em>"}[t["code"]]
    elif t["code"] == "S08":
        h1 = "Нов<br>сезон.<br>Нова теб."
    elif t["code"] == "B09":
        h1 = "РЕЖЕМ<br>ЧИСТО."
    elif t["code"] == "B04":
        h1 = "Fresh cut.<br>Всеки ден."
    elif t["code"] == "B07":
        h1 = "Fade до<br>полунощ"
    else:
        h1 = biz
    sub = html.escape(t["tag"]) + (" Запиши час онлайн за 30 секунди." if is_b else " Запази час онлайн по всяко време.")
    ctas = '<div class="ctas"><a class="btn primary" href="#kontakti">Запази час</a><a class="btn ghost" href="#uslugi">Цени</a></div>'
    hero_img = ph(img(ims[0], 1800), "Снимка на " + word, "ph hero-media")
    hv = t["hero"]
    if hv in ("center", "full"):
        hero = f'<header class="hero hero--{hv}">{hero_img}<div class="hero-text"><span class="kicker">{biz if h1 != biz else "Добре дошли"}</span><h1>{h1}</h1><p class="sub">{sub}</p>{ctas}</div></header>'
    elif hv == "split":
        hero = f'<header class="hero hero--split"><div class="wrap"><div class="hero-text"><span class="kicker">{biz if h1 != biz else "Добре дошли"}</span><h1>{h1}</h1><p class="sub">{sub}</p>{ctas}</div>{hero_img}</div></header>'
    elif hv == "editorial":
        hero = f'<header class="hero hero--editorial"><div class="wrap"><div class="hero-text"><div><span class="kicker">{biz if h1 != biz else "Добре дошли"}</span><h1>{h1}</h1></div><div><p class="sub">{sub}</p>{ctas}</div></div>{hero_img}</div></header>'
    elif hv == "arch":
        hero = f'<header class="hero hero--arch"><div class="wrap"><div class="hero-text"><span class="kicker">{"Добре дошли" if h1 == biz else biz}</span><h1>{h1}</h1><p class="sub">{sub}</p>{ctas}</div>{hero_img}<div class="side"><p><b>12+</b>години опит</p><br><p><b>4.9★</b>от 600+ отзива</p><br><p><b>7/7</b>работим всеки ден</p></div></div></header>'
    else:  # cover
        hero = f'<header class="hero hero--cover">{hero_img}<div class="hero-text"><p class="issue">Брой 12 · Зима 2026 · {biz}</p><h1>{h1}</h1><span class="kicker">{html.escape(t["tag"])}</span><p class="sub">Подстригване, цвят и стайлинг от екип, който следи всяка нова тенденция.</p>{ctas}</div></header>'
    extra_top = ""
    if t["code"] == "S02":
        extra_top = '<div class="awning"></div>'
    if t["code"] == "B10":
        extra_top = '<div class="tiles" style="height:14px"></div>'
    nav = f'<nav class="nav"><div class="wrap"><a class="logo" href="#">{biz}</a><button class="burger" aria-label="Меню">☰</button><ul><li><a href="#uslugi">Услуги</a></li><li><a href="#za-nas">За нас</a></li><li><a href="#galeria">Галерия</a></li><li><a href="#ekip">Екип</a></li><li><a href="#kontakti">Контакти</a></li></ul><a class="btn primary" href="#kontakti" style="padding:.6rem 1.1rem">Запази час</a></div></nav>'
    lis = "".join(f'<li><span class="n">{html.escape(n)}</span><span class="dots"></span><span class="p">{html.escape(p)}</span><span class="d">{html.escape(d)}</span></li>' for n, d, p in services)
    if t["prices"] == "table":
        lis = "".join(f'<li><span class="n">{html.escape(n)}</span><span class="d">{html.escape(d)}</span><span class="p">{html.escape(p)}</span></li>' for n, d, p in services)
    em = lambda s, w: s.replace(w, f"<em>{w}</em>", 1)
    h2s = dict(uslugi="Услуги и цени", za="За нас", gal="Галерия", team="Нашият екип", rev="Какво казват клиентите", kon="Запази час")
    if t["code"] in ("S01", "S03", "S10"):
        h2s = dict(uslugi=em("Услуги и цени", "цени"), za=em("Нашата история", "история"), gal=em("Нашите творби", "творби"), team=em("Запознай се с екипа", "екипа"), rev=em("Любими думи", "думи"), kon=em("Запази своя час", "час"))
    services_sec = f'<section class="sec" id="uslugi"><div class="wrap"><span class="kicker">Ценоразпис</span><h2>{h2s["uslugi"]}</h2><p class="lead">Прозрачни цени без изненади. Всички услуги включват консултация и измиване с професионална козметика.</p><ul class="price price--{t["prices"]}">{lis}</ul></div></section>'
    about_txt = ("Започнахме като малка квартална бръснарница с два стола и голяма любов към занаята. Днес сме екип от майстори, които съчетават класическите техники с модерните тенденции."
                 if is_b else
                 "Създадохме място, в което всяка жена да се чувства специална. Работим само с професионални, щадящи продукти и отделяме време за истинска консултация.")
    about_txt2 = ("Тук не бързаме. Всеки клиент получава внимание, топъл пешкир и подстригване, с което да излезе уверен."
                  if is_b else "Следим световните тенденции, обучаваме се постоянно и вярваме, че красивата коса започва със здрава коса.")
    about = f'<section class="sec band" id="za-nas"><div class="wrap about-grid">{ph(img(ims[1], 1000), "Интериор")}<div><span class="kicker">За нас</span><h2>{h2s["za"]}</h2><p>{about_txt}</p><p>{about_txt2}</p><div class="stats"><div><b>12+</b><span>години опит</span></div><div><b>{"18k" if is_b else "9k"}</b><span>доволни клиенти</span></div><div><b>4.9★</b><span>Google отзиви</span></div></div></div></div></section>'
    gal_imgs = [ims[2], ims[3], ims[4], ims[5], ims[1], ims[0]]
    gallery = f'<section class="sec" id="galeria"><div class="wrap"><span class="kicker">Портфолио</span><h2>{h2s["gal"]}</h2><p class="lead">Част от последните ни работи. Още снимки в Instagram.</p><div class="gallery">' + "".join(ph(img(p, 800), "Работа от галерията") for p in gal_imgs) + "</div></div></section>"
    team_html = f'<section class="sec band" id="ekip"><div class="wrap"><span class="kicker">Екип</span><h2>{h2s["team"]}</h2><p class="lead">Хората, на които можете да поверите визията си.</p><div class="team">' + "".join(
        f'<div class="person"><img src="{img(ims[(i + 3) % 6], 600)}" alt="{html.escape(n)}" loading="lazy" onerror="this.removeAttribute(\'src\')"><h3>{html.escape(n)}</h3><p class="muted">{html.escape(r)}</p></div>' for i, (n, r) in enumerate(team)) + "</div></div></section>"
    rev_html = f'<section class="sec"><div class="wrap"><span class="kicker">Отзиви</span><h2>{h2s["rev"]}</h2><div class="reviews" style="margin-top:2.5rem">' + "".join(
        f'<blockquote class="quote"><div class="stars">★★★★★</div><p>„{html.escape(q)}“</p><cite>{html.escape(a)}</cite></blockquote>' for q, a in reviews) + "</div></div></section>"
    opts = "".join(f"<option>{html.escape(n)}</option>" for n, _, _ in services)
    staff = "".join(f"<option>{html.escape(n)}</option>" for n, _ in team)
    contact = f'''<section class="sec band" id="kontakti"><div class="wrap"><span class="kicker">Контакти</span><h2>{h2s["kon"]}</h2><div class="contact" style="margin-top:2rem">
<div class="card"><h3>Онлайн записване</h3><p class="muted">Демо форма. В реалния сайт се свързва със системата за записване.</p>
<form class="book" onsubmit="event.preventDefault();this.querySelector('button').textContent='✓ Демо: часът е „запазен“'"><select><option>Изберете услуга</option>{opts}</select><select><option>Всеки свободен {"майстор" if is_b else "стилист"}</option>{staff}</select><input type="date"><input type="text" placeholder="Вашето име"><input type="tel" placeholder="Телефон"><button class="btn primary" type="submit">Запази час</button></form></div>
<div><div class="card" style="margin-bottom:1.4rem"><h3 style="margin-bottom:.8rem">Работно време</h3><ul class="hours"><li><span>Понеделник – Петък</span><b>09:00 – 20:00</b></li><li><span>Събота</span><b>10:00 – 18:00</b></li><li><span>Неделя</span><b>{"10:00 – 15:00" if is_b else "Почивен ден"}</b></li></ul>
<p style="margin-top:1.2rem">📍 ул. „Примерна“ 12, София<br>📞 <a href="tel:+359888000000">0888 000 000</a><br>✉️ <a href="mailto:info@example.com">info@example.com</a></p></div>
<div class="map ph">Тук ще бъде картата<br>с вашия адрес</div></div></div></div></section>'''
    footer = f'<footer><div class="wrap"><span>© 2026 {biz}. Всички права запазени.</span><span>Примерен шаблон {t["code"]} · „{html.escape(t["name"])}“</span></div></footer>'
    style_label = f'{t["code"]} – {t["name"]} ({"Барбершоп" if is_b else "Дамски салон"})'
    pick = f'<div class="pick"><a class="back" href="/">← Всички стилове</a><span class="code">{t["code"]}</span><span class="nm">{html.escape(t["name"])}</span><button type="button" data-pick="{html.escape(style_label)}">Избирам този стил</button></div>'
    leaves = ""
    if t["code"] == "S10":
        leaves = f'<div style="position:relative;color:var(--accent)"><div style="position:absolute;right:-40px;top:-80px;transform:rotate(30deg)">{LEAF_SVG}</div><div style="position:absolute;left:-60px;top:40px;transform:rotate(-40deg)">{LEAF_SVG}</div></div>'
    return f'''<!DOCTYPE html>
<html lang="bg"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{biz} – примерен шаблон {t["code"]}</title><meta name="robots" content="noindex">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family={t["fonts"]}&display=swap" rel="stylesheet">
<style>{root}{BASE_CSS}{t["css"]}{PICK_CSS}</style></head>
<body>{extra_top}{nav}{hero}{leaves}{services_sec}{about}{gallery}{team_html}{rev_html}{contact}{footer}{pick}{modal_html(style_label)}
<script>{PICK_JS}</script></body></html>'''

def path_for(t):
    return f'{"barber" if t["cat"] == "barber" else "salon"}/{t["code"].lower()}/'

def build_catalog():
    fonts = set()
    for t in THEMES:
        fonts.add(t["fonts"])
    fam = "&family=".join(sorted(fonts))
    cards = {"barber": [], "salon": []}
    options = []
    for t in THEMES:
        v = t["vars"]
        pool = BARBER_IMG if t["cat"] == "barber" else SALON_IMG
        label = f'{t["code"]} – {t["name"]} ({"Барбершоп" if t["cat"] == "barber" else "Дамски салон"})'
        options.append((label, label))
        sw = "".join(f'<i style="background:{v[k]}"></i>' for k in ("bg", "fg", "accent", "accent2"))
        cards[t["cat"]].append(f'''<article class="tpl" style="--tb:{v["bg"]};--tf:{v["fg"]};--ta:{v["accent"]};--thf:{t["hf"]}">
<a class="shot" href="{path_for(t)}" target="_blank" rel="noopener"><div class="img"><img src="{img(pool[t["imgs"][0]], 700)}" alt="" loading="lazy" onerror="this.style.opacity=0"></div>
<div class="mock"><span class="mk-logo">{html.escape(t["biz"])}</span><span class="mk-h">{html.escape(t["tag"])}</span><span class="mk-btn">Запази час</span></div></a>
<div class="meta"><div class="top"><span class="cd">{t["code"]}</span><h3>{html.escape(t["name"])}</h3></div><p>{html.escape(t["desc"])}</p><div class="sw">{sw}</div>
<div class="acts"><a class="b1" href="{path_for(t)}" target="_blank" rel="noopener">Разгледай ↗</a><button class="b2" data-pick="{html.escape(label)}">Избирам</button></div></div></article>''')
    return f'''<!DOCTYPE html>
<html lang="bg"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Каталог с дизайни за барбершоп и салон за красота</title><meta name="robots" content="noindex">
<meta name="description" content="Разгледайте 20 примерни дизайна на сайтове за бръснарници и дамски салони и изберете стила, който ви харесва.">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family={fam}&family=Inter:wght@400;500;700;800&display=swap" rel="stylesheet">
<style>
*{{box-sizing:border-box;margin:0;padding:0}}body{{font-family:Inter,system-ui,sans-serif;background:#f6f5f2;color:#151515;line-height:1.55}}
.wrap{{width:min(1240px,92vw);margin-inline:auto}}
header.top{{padding:5rem 0 3rem;text-align:center}}header.top .k{{display:inline-block;background:#151515;color:#fff;border-radius:999px;padding:.35rem .9rem;font-size:.8rem;font-weight:600;letter-spacing:.08em;text-transform:uppercase;margin-bottom:1.4rem}}
header.top h1{{font-size:clamp(2.2rem,5.5vw,4.2rem);font-weight:800;letter-spacing:-.035em;line-height:1.05;max-width:900px;margin:0 auto 1.2rem}}
header.top p{{color:#555;max-width:640px;margin:0 auto;font-size:1.1rem}}
.steps{{display:flex;justify-content:center;gap:1rem;flex-wrap:wrap;margin-top:2.2rem}}.steps div{{background:#fff;border:1px solid #e6e4df;border-radius:14px;padding:.8rem 1.1rem;font-size:.92rem}}.steps b{{display:inline-grid;place-items:center;width:24px;height:24px;border-radius:50%;background:#151515;color:#fff;font-size:.75rem;margin-right:.5rem}}
.tabs{{position:sticky;top:0;z-index:20;background:rgba(246,245,242,.9);backdrop-filter:blur(10px);padding:1rem 0;display:flex;justify-content:center;gap:.6rem}}
.tabs button{{border:1px solid #d9d6cf;background:#fff;border-radius:999px;padding:.7rem 1.3rem;font:600 .95rem Inter,sans-serif;cursor:pointer}}.tabs button.on{{background:#151515;color:#fff;border-color:#151515}}
section.grp{{padding:2rem 0 4rem}}section.grp h2{{font-size:1.8rem;letter-spacing:-.02em;margin-bottom:.3rem}}section.grp>.wrap>p{{color:#666;margin-bottom:2rem}}
.grid{{display:grid;grid-template-columns:repeat(auto-fill,minmax(280px,1fr));gap:1.6rem}}
.tpl{{background:#fff;border-radius:18px;overflow:hidden;border:1px solid #e8e6e1;display:flex;flex-direction:column;transition:transform .25s,box-shadow .25s}}
.tpl:hover{{transform:translateY(-4px);box-shadow:0 24px 50px -24px rgba(0,0,0,.3)}}
.shot{{display:block;position:relative;aspect-ratio:4/3;background:var(--tb);color:var(--tf);text-decoration:none;overflow:hidden}}
.shot .img{{position:absolute;right:0;top:0;bottom:0;width:48%;background:linear-gradient(135deg,var(--ta),var(--tf))}}.shot img{{width:100%;height:100%;object-fit:cover}}
.mock{{position:absolute;left:0;top:0;bottom:0;width:56%;padding:1.2rem;display:flex;flex-direction:column;gap:.6rem;background:linear-gradient(90deg,var(--tb) 80%,transparent)}}
.mk-logo{{font:700 .78rem var(--thf);opacity:.8}}.mk-h{{font:700 1.25rem/1.1 var(--thf);margin-top:auto}}.mk-btn{{align-self:flex-start;background:var(--ta);color:#fff;font-size:.7rem;font-weight:700;padding:.4rem .75rem;border-radius:4px;margin-bottom:.4rem}}
.meta{{padding:1.2rem 1.3rem 1.3rem;display:flex;flex-direction:column;gap:.6rem;flex:1}}.meta .top{{display:flex;align-items:center;gap:.6rem}}
.cd{{font-size:.72rem;font-weight:800;background:#f0eee9;border-radius:6px;padding:.2rem .45rem}}.meta h3{{font-size:1.12rem}}.meta p{{color:#5c5c5c;font-size:.9rem;flex:1}}
.sw{{display:flex;gap:.3rem}}.sw i{{width:22px;height:22px;border-radius:50%;border:1px solid rgba(0,0,0,.12)}}
.acts{{display:flex;gap:.5rem;margin-top:.4rem}}.acts a,.acts button{{flex:1;text-align:center;padding:.7rem;border-radius:10px;font:600 .9rem Inter,sans-serif;text-decoration:none;cursor:pointer}}
.b1{{background:#f0eee9;color:#151515;border:0}}.b2{{background:#151515;color:#fff;border:0}}.b2:hover{{background:#22c55e;color:#04210f}}
footer{{text-align:center;padding:3rem 0;color:#777;font-size:.88rem}}
[hidden]{{display:none!important}}
{PICK_CSS}
</style></head><body>
<header class="top"><div class="wrap"><span class="k">20 дизайна · 2026</span>
<h1>Изберете визията на вашия нов сайт</h1>
<p>Разгледайте примерните дизайни за бръснарници и дамски салони. Отворете всеки, за да видите целия сайт, и ни кажете кой ви харесва. Ще го направим с вашите снимки, цени и контакти.</p>
<div class="steps"><div><b>1</b>Разгледайте стиловете</div><div><b>2</b>Натиснете „Избирам“</div><div><b>3</b>Ние ви се обаждаме</div></div></div></header>
<nav class="tabs"><button class="on" data-f="all">Всички (20)</button><button data-f="barber">Барбершоп (10)</button><button data-f="salon">Дамски салон (10)</button></nav>
<section class="grp" id="barber"><div class="wrap"><h2>Барбершоп</h2><p>10 стила за мъжки бръснарници: от класика до неон.</p><div class="grid">{"".join(cards["barber"])}</div></div></section>
<section class="grp" id="salon"><div class="wrap"><h2>Дамски салон</h2><p>10 стила за фризьорски салони и студиа за красота.</p><div class="grid">{"".join(cards["salon"])}</div></div></section>
<footer>Всички снимки са примерни (Unsplash). Имената и данните на бизнесите са измислени.</footer>
{modal_html("", options)}
<script>
document.querySelectorAll('.tabs button').forEach(function(b){{b.onclick=function(){{document.querySelectorAll('.tabs button').forEach(function(x){{x.classList.remove('on')}});b.classList.add('on');var f=b.dataset.f;
document.getElementById('barber').hidden=f==='salon';document.getElementById('salon').hidden=f==='barber';}}}});
{PICK_JS}
</script></body></html>'''

PHP = r'''<?php
// Приема избора на стил от каталога и го изпраща по имейл.
// Смени адреса по-долу, ако искаш писмата да отиват другаде.
const TO = '__TO__';
const FROM = 'noreply@testvane.org';

header('Content-Type: application/json; charset=utf-8');
header('X-Robots-Tag: noindex');
function out($ok, $err = '') { echo json_encode($ok ? ['ok' => true] : ['ok' => false, 'error' => $err], JSON_UNESCAPED_UNICODE); exit; }
if ($_SERVER['REQUEST_METHOD'] !== 'POST') { http_response_code(405); out(false, 'Невалидна заявка.'); }
if (!empty($_POST['website'])) out(true); // капан за ботове

function field($k, $max) { $v = trim((string)($_POST[$k] ?? '')); $v = str_replace(["\r", "\0"], '', $v); return mb_substr($v, 0, $max); }
$style = field('style', 150); $name = field('name', 100); $biz = field('business', 120);
$phone = field('phone', 40); $email = field('email', 120); $note = field('note', 2000);
if ($name === '' || $phone === '') out(false, 'Моля, попълнете име и телефон.');
if ($style === '') out(false, 'Не е избран стил.');
if ($email !== '' && !filter_var($email, FILTER_VALIDATE_EMAIL)) out(false, 'Невалиден имейл адрес.');
$one = fn($s) => str_replace("\n", ' ', $s);

$subject = '=?UTF-8?B?' . base64_encode('Избран стил: ' . $one($style) . ' – ' . $one($name)) . '?=';
$body = "Нов избор от каталога с шаблони\n\n"
      . "Стил:     $style\nИме:      $name\nБизнес:   $biz\nТелефон:  $phone\nИмейл:    $email\n\nБележка:\n$note\n\n"
      . 'Изпратено: ' . date('d.m.Y H:i') . "\nIP: " . ($_SERVER['REMOTE_ADDR'] ?? '') . "\n";
$headers = "From: Каталог шаблони <" . FROM . ">\r\nContent-Type: text/plain; charset=UTF-8\r\nContent-Transfer-Encoding: 8bit\r\nMIME-Version: 1.0\r\n";
if ($email !== '') $headers .= 'Reply-To: ' . $email . "\r\n";
if (@mail(TO, $subject, $body, $headers, '-f' . FROM)) out(true);
http_response_code(500);
out(false, 'Писмото не можа да бъде изпратено. Моля, обадете ни се.');
'''

def main(to_email="__TO__"):
    if os.path.exists(OUT):
        shutil.rmtree(OUT)
    os.makedirs(OUT)
    for t in THEMES:
        d = os.path.join(OUT, path_for(t))
        os.makedirs(d, exist_ok=True)
        with open(os.path.join(d, "index.html"), "w", encoding="utf-8") as f:
            f.write(build_template(t))
    with open(os.path.join(OUT, "index.html"), "w", encoding="utf-8") as f:
        f.write(build_catalog())
    with open(os.path.join(OUT, "izbor.php"), "w", encoding="utf-8") as f:
        f.write(PHP.replace("__TO__", to_email))
    print("OK", len(THEMES), "шаблона ->", OUT)

if __name__ == "__main__":
    import sys
    main(sys.argv[1] if len(sys.argv) > 1 else "__TO__")
