CODE: B07 — CUSTOMER NOTES — critic decision
ACCEPTED (builder must fix):
1. Hero h1: "Един стол. Един майстор. Един час." → three spans "Три стола." "Трима майстори." "Час само за вас."
2. Hero stage tag `.no`: "Стол № 1 · 1964" → "Стол № 1 · от 2018".
3. vlabel "Ритуалът · 01" → "Как работим · 01". "Коса и брада" price row: h4 → "Подстригване и оформяне на брада", description → "Подстригване, брада и гореща кърпа." (keep 75 мин); booking chip short name "Коса и брада". Remove the word "ритуал" everywhere.
4. Step 05 "Финал" → "Глина или помада, сешоар и огледало."
5. Step 02 "Измиване" → "Топла вода и шампоан с кедрово масло."
6. Section 01 h2 "Пет стъпки, един час само за вас." → "Пет стъпки, <i>без</i> бързане."
7. "Skin Fade" → "Преливка до кожа" everywhere: price row h4, JS `SVC` array (booking chip), review figcaption "Стоян · Skin Fade" → "Стоян · преливка до кожа", meta description (line 7). No Latin left (shoot.mjs latin words empty).
8. Prices (rows + JS `SVC` so totals match): "Само с ножица" 30 € → 25 €; "Бръснене с гореща кърпа" 34 € → 28 €.
9. Мирослав bio "Бради и ножица над гребен. Най-спокойната ръка в София." → "Бради и ножица над гребен, без бързане."
10. За нас "Кафето е от малка софийска пекарна, водата — с лимон." → "Предлагаме кафе и вода."; price note → "Плащане в брой или с карта. Ваучери за подарък — на място."
11. Mobile header: visible "Обади се" phone button (tel:+359888000000) next to the burger; keep the line-drawn alcove hero.
12. Reviews: h2 → "Мнения на клиенти" (no italic play), vlabel → "Отзиви · 07"; reviews: Стоян · преливка до кожа: "Преливката стои чисто и след три седмици. Записвам се направо за следващия път." / Владимир · бръснене: "Бръснене с гореща кърпа при Мирослав. Без нито едно порязване, кожата не се зачерви." / Георги · коса и брада: "Удобно място в центъра, винаги навреме по часа. Косата и брадата — точно както ги поисках."
13. vlabels: "Инструментите · 03" → "Инструменти · 03", "Бръснарите · 06" → "Екипът · 06", "Запис · 08" → "Запази час · 08".
14. Booking: total shows "—" until a service is picked (not "0 €"); add "Камуфлаж на бели коси" 20 to the `SVC` chips.
REJECTED: note 11 main part (replacing the drawn alcove with a stock photo would make B07 generic; CTA + phone already on the first mobile screen).
