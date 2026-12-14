CODE: B17 — CUSTOMER NOTES
ACCEPTED (builder must fix):
1. [За нас lead + Галерия h2 + img alts] "Салонът е подреден…" → "Бръснарницата е подредена…"; h2 "Работа <em>от салона</em>" → "Работа <em>от стола</em>"; any alt "в салона" → "в бръснарницата". No "салон" left in the file.
2. [Отзиви, card 2] → "След бръсненето с гореща кърпа при Найден кожата ми е гладка цял ден. Никой не бърза, никой не те притиска." (no "ритуал").
3. [Услуги + SVC list] "Машинка навсякъде" → "Подстригване с машинка" (same price/duration/description).
4. [Hero board, team card, review, booking BRB, alt] "Жельо" → "Желко" everywhere (names.py: free).
5. [Hero board] Replace invented "free slots today" with always-true info: header "Бръснарите на смяна"; rows "ПОН-ПЕТ · НОЖИЦА · Лазар", "ВТО-СЪБ · FADE · Желко", "ПОН-ПЕТ · БРАДА · Найден", all green dots; aria-label "Бръснарите и дните им". Widen grid so 7-char flaps fit on 390px.
6. [Запази час, mobile] Hide `.sunclock` at the mobile breakpoint so the form starts right after the steps.
7. [Галерия caption] "Машинките на смяната" → "Машинките".
8. [Footer nav] Same links as header: Услуги · За нас · Галерия · Екипът · Отзиви · Запази час · Контакти.
REJECTED:
- none
