#!/usr/bin/env python3
"""B16 revision 2 (critic review 1): fjord hero with the razor seated on a hone, plaque buttons,
booking error styling, bands, gallery crop, reviewer rename. Idempotent guard: run on the
first-version index.html only.  Run: python3 _src/b16/rev2.py && python3 _kit/inject_bar.py b16"""
import pathlib, sys
root = pathlib.Path(__file__).resolve().parent.parent.parent
p = root / 'barber' / 'b16' / 'index.html'
s = p.read_text(encoding='utf-8')
if 'id="skyG"' in s:
    sys.exit('already revised')

def rep(a, b):
    global s
    if a not in s:
        sys.exit('MISSING: ' + a[:80])
    s = s.replace(a, b)

# ---------- hero markup ----------
a = s.index('<section class="hero" id="nachalo">'); b = s.index('  <div class="plaques" aria-label="Накратко">')
fb = s[s.index('        <svg class="fb"'):s.index('        </svg>\n      </span>') + len('        </svg>\n')]
fb = fb.replace('          <g transform="rotate(-4 610 200)">', '''          <g>
            <path d="M690 236 L1176 214 L1196 262 L706 290 Z" fill="#3a4750"/>
            <path d="M706 290 L1196 262 L1196 300 L706 330 Z" fill="#1c2328"/>
            <path d="M690 236 L706 290 L706 330 L690 274 Z" fill="#141a1e"/>
            <path d="M700 242 L1170 222" stroke="#7d8d97" stroke-width="1.5" opacity=".6"/>
          </g>
          <g transform="rotate(-4 610 200) translate(0 16)">''').replace('<ellipse cx="610" cy="300" rx="480" ry="12"', '<ellipse cx="520" cy="318" rx="420" ry="14"')
hero = '''<section class="hero" id="nachalo">
  <svg class="fjord" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <defs>
      <linearGradient id="skyG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c1218"/><stop offset=".45" stop-color="#18242e"/><stop offset=".62" stop-color="#2a3a46"/><stop offset="1" stop-color="#2a3a46"/></linearGradient>
      <linearGradient id="waterG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22303a"/><stop offset=".35" stop-color="#16212a"/><stop offset="1" stop-color="#0d1419"/></linearGradient>
      <radialGradient id="moonGlow" cx=".5" cy=".5" r=".5"><stop offset="0" stop-color="#dfe9f0" stop-opacity=".45"/><stop offset=".35" stop-color="#9fb6c6" stop-opacity=".14"/><stop offset="1" stop-color="#9fb6c6" stop-opacity="0"/></radialGradient>
      <radialGradient id="moonFace" cx=".42" cy=".4" r=".6"><stop offset="0" stop-color="#f6f8f6"/><stop offset=".7" stop-color="#d3dde2"/><stop offset="1" stop-color="#aebcc4"/></radialGradient>
      <filter id="mistBlur" x="-20%" y="-200%" width="140%" height="500%"><feGaussianBlur stdDeviation="14"/></filter>
    </defs>
    <rect width="1440" height="900" fill="url(#skyG)"/>
    <g fill="#d5dde1"><circle cx="140" cy="90" r="1"/><circle cx="310" cy="160" r=".8"/><circle cx="520" cy="70" r="1.2"/><circle cx="660" cy="140" r=".8"/><circle cx="1010" cy="60" r="1"/><circle cx="1180" cy="130" r="1.2"/><circle cx="1330" cy="80" r=".9"/><circle cx="1260" cy="210" r=".7"/><circle cx="420" cy="230" r=".7"/><circle cx="760" cy="40" r=".9"/></g>
    <circle cx="812" cy="196" r="200" fill="url(#moonGlow)"/>
    <circle cx="812" cy="196" r="36" fill="url(#moonFace)"/>
    <circle cx="801" cy="186" r="7" fill="#b9c6cd" opacity=".5"/><circle cx="824" cy="209" r="5" fill="#b9c6cd" opacity=".45"/>
    <path d="M0 470 L70 400 L130 430 L210 300 L265 350 L330 250 L400 330 L470 290 L560 380 L640 330 L720 410 L800 360 L880 420 L960 350 L1040 400 L1120 330 L1200 390 L1290 340 L1360 380 L1440 350 V560 H0Z" fill="#33434f"/>
    <path d="M210 300 L236 326 L224 322 L212 336 L198 320Z M330 250 L356 278 L343 274 L330 290 L314 272Z M470 290 L494 312 L480 310 L468 322 L456 308Z M1120 330 L1142 352 L1130 350 L1118 362 L1106 350Z M960 350 L980 368 L970 366 L958 376 L948 366Z" fill="#8fa3ae" opacity=".7"/>
    <path d="M0 520 L110 470 L200 500 L300 440 L390 486 L500 452 L600 500 L700 468 L820 512 L930 474 L1050 508 L1170 470 L1290 500 L1440 476 V560 H0Z" fill="#1d2933"/>
    <rect y="556" width="1440" height="344" fill="url(#waterG)"/>
    <path d="M0 556 L110 588 L200 572 L300 600 L390 580 L500 598 L600 574 L700 592 L820 570 L930 590 L1050 572 L1170 592 L1290 576 L1440 588 V556Z" fill="#1d2933" opacity=".55"/>
    <g stroke="#cfdbe2" stroke-linecap="round" opacity=".55">
      <path d="M782 572h60" stroke-width="3"/><path d="M762 590h96" stroke-width="2.4"/><path d="M790 608h52" stroke-width="2"/><path d="M752 628h120" stroke-width="1.8"/><path d="M778 652h70" stroke-width="1.6"/><path d="M744 680h132" stroke-width="1.4" opacity=".7"/><path d="M784 712h64" stroke-width="1.2" opacity=".6"/><path d="M732 750h150" stroke-width="1" opacity=".5"/>
    </g>
    <g stroke="#8ea2af" stroke-width="1" opacity=".22"><path d="M1080 640h240"/><path d="M1000 760h280"/><path d="M940 600h120"/><path d="M1180 700h200"/></g>
    <g filter="url(#mistBlur)" fill="#c9d5dc"><ellipse cx="260" cy="552" rx="320" ry="16" opacity=".16"/><ellipse cx="760" cy="546" rx="260" ry="12" opacity=".12"/><ellipse cx="1220" cy="556" rx="300" ry="15" opacity=".15"/><ellipse cx="520" cy="470" rx="240" ry="10" opacity=".08"/></g>
  </svg>
  <div class="wrap hero-grid">
    <div class="hero-copy">
      <p class="eyebrow"><span class="rune" aria-hidden="true">ᛋ</span>Бръснарска гилдия · София · от 2012</p>
      <h1><span>Студено острие.</span> <span><em>Гореща</em> кърпа.</span></h1>
      <span class="stage" id="stage" aria-hidden="true" title="Докосни острието">
''' + fb + '''      </span>
      <p class="lead">Бръснем, подстригваме и оформяме бради по северния обичай — бавно, с ковано острие, точено на камък, гореща кърпа и масло от бреза и катран. Тук никой не бърза. Освен вятърът навън.</p>
      <div class="ctas"><a class="btn btn-ember" href="#zapazi">Запази пейка</a><a class="btn btn-ghost" href="#ceni">Цените</a></div>
    </div>
    <aside class="label" aria-label="За острието">
      <span class="song">Песен първа</span>
      <blockquote>„Девет зими ковахме това острие. Всяка сутрин го точим на син шистов камък.“</blockquote>
      <ul><li>дамаска стомана, 212 слоя</li><li>чирени от овнешки рог</li><li>месингови нитове</li></ul>
    </aside>
  </div>
'''
s = s[:a] + hero + s[b:]

# ---------- hero css ----------
c0 = s.index('/* ---------- hero ---------- */'); c1 = s.index('.plaques{position:relative;')
s = s[:c0] + '''/* ---------- hero ---------- */
.hero{position:relative;overflow:hidden;padding:116px 0 0;background:#1a2530}
.fjord{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.hero-grid{position:relative;z-index:1;display:grid;grid-template-columns:minmax(0,560px) minmax(0,1fr);gap:40px;min-height:640px;padding-bottom:40px}
.hero-copy > :not(.stage){position:relative;z-index:3}
.hero .eyebrow{color:var(--frost)}
.hero h1{margin:20px 0 0;font:400 clamp(44px,6.2vw,84px)/.98 var(--disp);letter-spacing:.01em;text-transform:uppercase;color:var(--birch);text-shadow:0 2px 30px rgba(12,18,24,.7)}
.hero h1 span{display:block}
.hero h1 em{font-style:normal;color:var(--ember)}
.stage{display:block;position:absolute;z-index:2;right:calc(-1 * var(--pad));bottom:0;width:calc(100% - 480px);max-width:860px;height:440px;cursor:pointer}
.stage canvas{position:absolute;inset:0;-webkit-mask-image:radial-gradient(ellipse 52% 50% at 54% 52%,#000 62%,transparent 100%);mask-image:radial-gradient(ellipse 52% 50% at 54% 52%,#000 62%,transparent 100%)}
.stage .fb{position:absolute;inset:4% 3%;width:94%;height:92%}
.stage.gl-on .fb{display:none}
.lead{margin:24px 0 26px;max-width:31em;font-size:clamp(17px,1.35vw,19px);color:var(--frost);text-shadow:0 1px 14px rgba(12,18,24,.8)}
.ctas{display:flex;flex-wrap:wrap;gap:14px}
.label{position:relative;z-index:3;justify-self:end;align-self:start;max-width:330px;margin-top:6px;border-left:1.5px solid rgba(207,219,226,.5);padding:4px 0 4px 22px}
.label .song{font:600 12px/1 var(--body);letter-spacing:.26em;text-transform:uppercase;color:#f08a55}
.label blockquote{margin:10px 0 14px;font:italic 500 19px/1.4 var(--body);color:var(--birch)}
.label ul{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:6px 16px;font-size:14px;color:var(--frost)}
.label li::before{content:"᛫ ";color:var(--ember);font-family:var(--rune)}
''' + s[c1:]

# ---------- buttons: birch plaque with an inset rule, no cut corners ----------
rep(".btn{display:inline-flex;align-items:center;gap:.6em;min-height:50px;padding:0 26px;border:0;cursor:pointer;text-decoration:none;font:600 15px/1 var(--body);letter-spacing:.14em;text-transform:uppercase;clip-path:polygon(10px 0,100% 0,100% calc(100% - 10px),calc(100% - 10px) 100%,0 100%,0 10px);transition:background .2s,color .2s,transform .2s}",
    ".btn{display:inline-flex;align-items:center;gap:.7em;min-height:52px;padding:0 28px;border:0;border-radius:2px;cursor:pointer;text-decoration:none;font:600 15px/1 var(--body);letter-spacing:.14em;text-transform:uppercase;transition:background .2s,color .2s,box-shadow .2s}\n.btn::before{content:\"ᛏ\";font-family:var(--rune);font-size:16px;letter-spacing:0;font-weight:400}")
rep(".btn-ember{background:var(--ember);color:#1a0d06}\n.btn-ember:hover{background:#f17a40}",
    ".btn-ember{background:var(--birch);color:var(--ink);box-shadow:inset 0 0 0 4px var(--birch),inset 0 0 0 5px rgba(27,31,34,.45)}\n.btn-ember::before{color:var(--ember-d)}\n.btn-ember:hover{background:#fff;box-shadow:inset 0 0 0 4px #fff,inset 0 0 0 5px var(--ember-d)}")
rep(".btn-ghost{background:transparent;color:var(--birch);box-shadow:inset 0 0 0 1.5px rgba(235,231,222,.5)}",
    ".btn-ghost{background:rgba(12,18,24,.35);color:var(--birch);box-shadow:inset 0 0 0 1px rgba(235,231,222,.6),inset 0 0 0 5px rgba(235,231,222,.22)}\n.btn-ghost::before{color:var(--ember)}")
rep('<a class="btn btn-ember" href="#zapazi">Запази пейка</a>\n    <button class="burger"', '<a class="btn btn-ghost" href="#zapazi">Запази пейка</a>\n    <button class="burger"')

# ---------- mobile hero ----------
m0 = s.index('  .hero{padding-top:84px}'); m1 = s.index('  .plaques{grid-template-columns:1fr 1fr}')
s = s[:m0] + '''  .hero{padding-top:84px}
  .hero .eyebrow{font-size:11px;letter-spacing:.18em}
  .hero h1{font-size:clamp(42px,12.4vw,56px);margin-top:14px}
  .hero-grid{display:block;min-height:0;padding-bottom:34px}
  .stage{position:relative;right:auto;bottom:auto;width:auto;height:250px;margin:4px calc(-1 * var(--pad)) 0}
  .lead{margin-top:14px}
  .label{margin-top:30px;max-width:none}
  .label blockquote{font-size:18px}
''' + s[m1:]

# ---------- other critic notes ----------
rep("Любомир К.", "Ратимир К.")
rep(".bad .chips span,.bad .inp input{border-color:#e26a4a}",
    ".bad legend,.bad .lbl{color:#ff9a6b}\n.bad{box-shadow:inset 3px 0 0 #e26a4a;padding-left:14px!important;margin-left:-14px!important}\n.bad .inp input{border-color:#e26a4a}")
rep("#glasove{padding:96px 0 100px;overflow:hidden}", "#glasove{padding:96px 0 64px;overflow:hidden}")
rep("#zapazi{padding:0 0 96px}", "#zapazi{padding:0 0 60px}")
rep("  #zapazi{padding-bottom:70px}", "  #zapazi{padding-bottom:44px}")
rep(".g6 .ph img{object-position:50% 40%}", ".g6 .ph img{object-position:50% 40%}\n.g1 .ph img{object-position:58% 6%;transform:scale(1.4);transform-origin:56% 10%}")

p.write_text(s, encoding='utf-8')
print('revised', p)
