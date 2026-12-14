#!/usr/bin/env python3
"""Builds barber/b11/index.html from b11.src.html + bowl.js (Three.js module) + ornament SVG tiles.
Run: python3 _src/b11/build11.py && python3 _kit/inject_bar.py b11"""
import pathlib, urllib.parse
here = pathlib.Path(__file__).resolve().parent
root = here.parent.parent

def uri(svg):
    return 'url("data:image/svg+xml,' + urllib.parse.quote(' '.join(svg.split()), safe=' =:/,;.-()') + '")'

# painted Revival frieze: vine with leaves and tulips (ochre + indigo on limewash)
frieze = '''<svg xmlns='http://www.w3.org/2000/svg' width='120' height='36' viewBox='0 0 120 36'>
<path d='M0 18 C20 6 40 6 60 18 S100 30 120 18' fill='none' stroke='#b98a2c' stroke-width='1.6'/>
<path d='M22 10 q6 -7 13 -2 q-7 5 -13 2z M84 26 q6 7 13 2 q-7 -5 -13 -2z' fill='#7d8f4e'/>
<path d='M52 18 q8 -13 16 0 q-4 -4 -8 -2 q-4 -2 -8 2z' fill='#1f3566'/>
<path d='M56 15 q4 -9 8 0' fill='none' stroke='#b98a2c' stroke-width='1'/>
<circle cx='112' cy='14' r='2.2' fill='#8c3b2a'/><circle cx='8' cy='22' r='2.2' fill='#8c3b2a'/>
</svg>'''
# indigo plaster: soft noise
plaster = '''<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .05 0'/></filter><rect width='100%' height='100%' filter='url(#n)'/></svg>'''
# walnut grain
grain = '''<svg xmlns='http://www.w3.org/2000/svg' width='600' height='200'><filter id='g'><feTurbulence type='fractalNoise' baseFrequency='.004 .12' numOctaves='3' seed='3'/><feColorMatrix values='.25 0 0 0 .22  .18 0 0 0 .13  .12 0 0 0 .07  0 0 0 0 1'/></filter><rect width='100%' height='100%' filter='url(#g)'/></svg>'''

# painted festoon garland hung from rosettes (façade, team, lintel, footer)
swag = '''<svg xmlns='http://www.w3.org/2000/svg' width='200' height='44' viewBox='0 0 200 44'>
<path d='M8 6 C50 40 150 40 192 6' fill='none' stroke='#b98a2c' stroke-width='2.4'/>
<path d='M8 6 C50 34 150 34 192 6' fill='none' stroke='#b98a2c' stroke-width='1' opacity='.7'/>
<g fill='#7d8f4e'><ellipse cx='36' cy='22' rx='7' ry='3' transform='rotate(35 36 22)'/><ellipse cx='62' cy='30' rx='7' ry='3' transform='rotate(18 62 30)'/><ellipse cx='138' cy='30' rx='7' ry='3' transform='rotate(-18 138 30)'/><ellipse cx='164' cy='22' rx='7' ry='3' transform='rotate(-35 164 22)'/><ellipse cx='84' cy='34' rx='6' ry='2.6' transform='rotate(6 84 34)'/><ellipse cx='116' cy='34' rx='6' ry='2.6' transform='rotate(-6 116 34)'/></g>
<path d='M100 42 C92 34 92 26 100 22 C108 26 108 34 100 42z' fill='#8c3b2a'/><path d='M100 40 C96 34 96 29 100 26 C104 29 104 34 100 40z' fill='#c76a4a'/>
<circle cx='48' cy='26' r='2.6' fill='#e6d7b5'/><circle cx='152' cy='26' r='2.6' fill='#e6d7b5'/>
<circle cx='0' cy='6' r='6' fill='#8c3b2a'/><circle cx='0' cy='6' r='3' fill='#b98a2c'/><circle cx='200' cy='6' r='6' fill='#8c3b2a'/><circle cx='200' cy='6' r='3' fill='#b98a2c'/>
<path d='M-2 10 L-6 26 M2 10 L5 24 M198 10 L195 24 M202 10 L206 26' stroke='#b98a2c' stroke-width='1.4'/>
</svg>'''
# carved dentil / scallop fringe under eaves and beams
dentil = '''<svg xmlns='http://www.w3.org/2000/svg' width='26' height='12' viewBox='0 0 26 12'>
<path d='M0 0 H26 V3 C22 3 20 12 13 12 C6 12 4 3 0 3 Z' fill='#3b2416'/><circle cx='13' cy='6' r='1.6' fill='#b98a2c'/></svg>'''
# limewash: blotchy warm noise for the white plaster
lwash = '''<svg xmlns='http://www.w3.org/2000/svg' width='400' height='400'><filter id='l'><feTurbulence type='fractalNoise' baseFrequency='.0125 .02' numOctaves='3' seed='9' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .55  0 0 0 0 .45  0 0 0 0 .32  .5 0 0 0 -.18'/></filter><rect width='100%' height='100%' filter='url(#l)'/><filter id='f'><feTurbulence type='fractalNoise' baseFrequency='.8' numOctaves='2' seed='4' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 .4  0 0 0 0 .32  0 0 0 0 .22  0 0 0 .07 0'/></filter><rect width='100%' height='100%' filter='url(#f)'/></svg>'''
# painted tulip crest (window heads, ledger, board)
tulip = '''<svg xmlns='http://www.w3.org/2000/svg' width='88' height='30' viewBox='0 0 88 30'>
<path d='M4 24 C20 24 30 16 38 22 M84 24 C68 24 58 16 50 22' fill='none' stroke='#b98a2c' stroke-width='1.6'/>
<ellipse cx='22' cy='19' rx='6' ry='2.4' fill='#7d8f4e' transform='rotate(-15 22 19)'/><ellipse cx='66' cy='19' rx='6' ry='2.4' fill='#7d8f4e' transform='rotate(15 66 19)'/>
<path d='M44 28 C36 22 35 12 38 6 C40 10 42 11 44 8 C46 11 48 10 50 6 C53 12 52 22 44 28z' fill='#8c3b2a'/>
<path d='M44 25 C41 20 41 15 44 11 C47 15 47 20 44 25z' fill='#c76a4a'/>
<circle cx='4' cy='24' r='2.2' fill='#1f3566'/><circle cx='84' cy='24' r='2.2' fill='#1f3566'/></svg>'''

s = (here / 'b11.src.html').read_text(encoding='utf-8')
s = s.replace('{{FRIEZE}}', uri(frieze)).replace('{{PLASTER}}', uri(plaster)).replace('{{GRAIN}}', uri(grain))
s = s.replace('{{SWAG}}', uri(swag)).replace('{{DENTIL}}', uri(dentil)).replace('{{LWASH}}', uri(lwash)).replace('{{TULIP}}', uri(tulip))
assert '{{' not in s.split('<script')[0], 'unreplaced token'
s = s.replace('<!--BOWLJS-->', (here / 'bowl.js').read_text(encoding='utf-8'))
(root / 'barber' / 'b11' / 'index.html').write_text(s, encoding='utf-8')
print('built barber/b11/index.html')
