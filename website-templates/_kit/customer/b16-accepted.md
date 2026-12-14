CODE: B16 — CUSTOMER NOTES + critic polish — critic decision (19 items)
1. Kelly Slab draws Cyrillic «В» as «Ѣ» (no alternate glyph) → replace with Roboto Slab (fonts link `family=Roboto+Slab:wght@400;500;600`, `--disp:"Roboto Slab", Georgia, serif`; headings 500, hero h1 600; uppercase, letter-spacing .02–.04em). Re-check logo «СЕВЕРНЯК», «ОТЗИВИ», «РАБОТНО ВРЕМЕ», «ОТВОРЕНО 10:00 – 20:00», «В ДВОРА, ЗАД ЖЕЛЯЗНАТА ПОРТА» in d-01/m-01, d-07, d-10.
2. Delete all rune text: `.song-no.rune` marks above headings; rune before each tally h3 (ᚺ ᛒ ᛉ); runes above the 4 facts; `.mark` rune badges on barber photos; rune above «Отзиви»; hero eyebrow rune «ᛋ»; footer rune line; `.btn::before{content:"ᛏ"}` (plain buttons); `.label li::before` «᛫» → small ember square/dot. Remove the Noto Sans Runic link. Keep birch-tree shield logo, fjord, slate, birch bark, iron plates, ember, 3D razor.
3. Ysabeau Office → Source Sans 3 (`family=Source+Sans+3:wght@400;600;700`, `--body:"Source Sans 3", "Segoe UI", system-ui, sans-serif`); all italics upright (`.label blockquote`, `.saga-quote`, `.warrior h3 small`, `.foot .verse p`, `.hero h1 em`) font-style normal, weight 500/600; small text brighter/bigger: `.stone cite small` 15px var(--frost); `.send small` 15px var(--frost); `.times-note` 16px var(--frost); fact captions and team bios ≥16px on mobile.
4. Prices (services + SVC + chips/summary): «Бръснене с гореща кърпа» 34 → 20 €; «Подстригване и брада» 42 → 34 €; «Подстригване с ножица» 32 → 26 €; «Бръснене на глава» 26 → 18 €.
5. Remove «Подстригване и брада» from «Бръснене»; below the two shave items add h3 «Комбинация» with only «Подстригване и брада — 34 €» (same tally h3 style, hairline rule above); keep 3 columns; in SVC put it last.
6. «Брада с гореща кърпа» → «Оформяне на брада + гореща кърпа» (Брада tally, SVC, review caption → «клиент от 2019 · брада + гореща кърпа»).
7. Barbers (update BAR + about «Основа го Александър…»): Драгомир → Александър (основател, 20 години опит); Бранимир → Веселин (фейд до кожата, преходи и контури с машинка, 11 г.); Тервел → Константин (класически подстригвания и по-дълга коса с ножица, 9 г.); Светозар → Иво (оформяне на бради и мустаци, детско подстригване, 4 г.). Reviewers: Ратимир К. → Антон К., Цветомир Д. → Станислав Д., Радко Г. → Йордан Г.; keep Венцислав Т. Review 1 «Александър работи бавно и спокойно — точно както трябва.»; review 2 «Веселин ми направи най-чистия преход…»; review 3 (beard) «…Иво я превърна в нещо, с което най-сетне изглеждам добре…».
8. «и днес в салона работят» → «и днес в бръснарницата работят»; caption «Салонът · четири стола» → «Бръснарницата · четири стола»; img alt «…в салона» → «…в бръснарницата»; «салон» nowhere in the file.
9. «и двете е наред» → «и двете са наред».
10. Hero h1 → `<h1><span>Подстригване и брада.</span> <span><em>Гореща</em> кърпа.</span></h1>` (same 2-line layout and razor placement); update meta.json concept if it quotes the old headline.
11. 3rd About fact «3 — горещи кърпи при бръснене с бръснач» → «<b>0</b> мин чакане — записвате се за точен час».
12. «Skin Fade» → «Фейд до кожата» everywhere (services, Веселин's bio, review caption → «клиент от 2021 · фейд до кожата», SVC); shoot.mjs latin words none.
13. Gallery «Брада под ножицата»: crop tighter on face/beard/scissors (`object-position:50% 20%` or higher, or a taller crop).
14. Sign-off phone `white-space:nowrap`.
15. 3D razor at mobile 1×: raise hollow-grind, edge-bevel and damascus contrast (stronger pattern/roughness variation, darker grind band, lower env intensity at ≤600px).
16. Hone: finer stone grain (noise roughness/bump); ember glow on the slate ledge, not the hone.
17. Gallery: one cold treatment on all 7 tiles (light slate tint + slight desaturation), light enough that cuts and beards read.
18. Ids `#sagata` → `#za-nas`, `#trofei` → `#galeria`, `#druzhina` → `#ekip`, `#glasove` → `#otzivi`, `#ognishte` → `#kontakti` (header nav, footer nav, CSS selectors ~150–272 and 352–353, any JS).
19. Booking day picker: skip Sundays and holidays (24–26 Dec, 31 Dec–1 Jan, 3 Mar, Easter Monday, 1, 6, 24 May, 6, 22 Sep) — disabled «почивен ден» chips or skipped — still 12 working days.
After all: inject_bar + shoot.mjs (console 0, latin words none, emptyBands 0); no «Ѣ»-looking В left.
REJECTED: none (runes removed entirely).
