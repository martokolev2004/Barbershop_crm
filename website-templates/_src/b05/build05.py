#!/usr/bin/env python3
"""Builds barber/b05/index.html from b05.src.html + flash.svg (inlines the SVG sprite at <!--FLASH-->).
Run from anywhere: python3 _src/b05/build05.py  — then python3 _kit/inject_bar.py b05"""
import pathlib
here = pathlib.Path(__file__).resolve().parent
root = here.parent.parent
sv = (here / 'flash.svg').read_text(encoding='utf-8').replace('style="display:none"', 'width="0" height="0" style="position:absolute" aria-hidden="true"')
s = (here / 'b05.src.html').read_text(encoding='utf-8').replace('<!--FLASH-->', sv)
(root / 'barber' / 'b05' / 'index.html').write_text(s, encoding='utf-8')
print('built barber/b05/index.html')
