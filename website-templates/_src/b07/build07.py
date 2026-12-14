#!/usr/bin/env python3
"""Builds barber/b07/index.html from b07.src.html + art.svg (inlines the SVG sprite at <!--ART-->).
Run: python3 _src/b07/build07.py && python3 _kit/inject_bar.py b07"""
import pathlib
here = pathlib.Path(__file__).resolve().parent
root = here.parent.parent
s = (here / 'b07.src.html').read_text(encoding='utf-8').replace('<!--ART-->', (here / 'art.svg').read_text(encoding='utf-8'))
(root / 'barber' / 'b07' / 'index.html').write_text(s, encoding='utf-8')
print('built barber/b07/index.html')
