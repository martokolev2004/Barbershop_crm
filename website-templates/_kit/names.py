#!/usr/bin/env python3
"""Lists common Bulgarian male first names already used in any template, so builders pick new ones.
Usage: python3 _kit/names.py            (all used names)
       python3 _kit/names.py Иван Петър  (check specific names)"""
import pathlib, re, sys
root = pathlib.Path(__file__).resolve().parent.parent
NAMES = """Александър Алекс Ангел Андрей Антон Асен Атанас Бойко Борис Божидар Боян Валентин Васил Велизар Венелин Веселин Виктор Владимир Владислав Георги Гошо Григор Даниел Деян Делян Димитър Добромир Емил Живко Здравко Иван Ивайло Илия Йордан Калин Калоян Камен Кирил Константин Красимир Кристиан Любомир Люben Мартин Методи Милен Мирослав Митко Михаил Младен Никола Николай Огнян Пламен Петър Петко Радослав Радко Румен Самуил Светлин Светослав Симеон Славчо Стефан Стоян Страхил Тодор Тони Христо Цветан Чавдар Явор Янко Ясен Здравко Благой Бранимир Велин Гергана Дамян Добрин Евгени Ерол Захари Зорница Йоан Лазар Любен Момчил Найден Орлин Павел Пенчо Петьо Радомир Росен Сашо Станимир Стилиян Теодор Тихомир Траян Филип Цанко Чавдар Юлиан""".split()
names = sys.argv[1:] or sorted(set(NAMES))
for n in names:
    hits = sorted(p.parent.name.upper() for p in (root / 'barber').glob('*/index.html') if re.search(r'(?<![А-Яа-я])' + n + r'(?![а-я])', p.read_text(encoding='utf-8')))
    if hits or sys.argv[1:]: print(f'{n}: {", ".join(hits) or "free"}')
