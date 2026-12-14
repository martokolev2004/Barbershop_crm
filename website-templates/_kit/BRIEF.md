# Builder brief — barbershop website templates

> **Scratch rule:** parallel agents share the scratchpad folder — put ALL your temporary scripts and screenshots in your own subfolder named after your task (e.g. `<scratchpad>/b07-critic/`), never directly in the scratchpad root, and never touch other agents' subfolders.

> **Git rule:** never run git commands that change state (stash, checkout, reset, restore, commit, merge, rebase, clean) — other agents are editing files in this repo at the same time; only the orchestrator commits. Read-only git (status, diff, log, show) is fine.


You build ONE complete example website for a MEN'S BARBERSHOP. A barbershop owner will look at it and decide whether to buy a site in this style, so it must look like the work of a top design studio, never like a generic template.

Project root: `/home/support/shabloni`. Your template lives only in `barber/<code>/` (e.g. `barber/b07/`). Never touch other templates' folders.

## Owner's rule on mood (overrides everything)
The customers are BARBERS. The owner removed an approved template (B13, sunny Italian Riviera in cream, lemon and sea blue) because "no barber would want that". Every template must look masculine, strong and confident: deep, dark or rich grounds (black, charcoal, deep green, navy, oxblood, walnut, slate…) or at most a stern, restrained light ground. No sunny, pastel, cheerful-holiday, candy or airy-bright palettes; no lemon/peach/sky-blue dominant fields.

## Must have
- **Strictly a barbershop.** Every section must feel like one: barber pole, barber chairs, scissors, straight razors, clippers, fades, beard trims, hot-towel shaves, pomade. No women, no beauty-salon services (no nails, colouring for women, blow-outs, lashes, make-up), nothing generic.
- **A unique visual style you invent.** Read `_kit/STYLES.md` first: your layout, typography, palette, hero composition and mood must differ clearly from every style listed there. Commit to one strong idea (an era, a material, a city culture, a print technique, a graphic movement…) and carry it through every section.
- **Bulgarian language everywhere** (`<html lang="bg">`). Not one English placeholder, no lorem ipsum. Short English words only if they are real barbering terms used in Bulgaria (Fade, Skin Fade) or the brand name. Fonts must support Cyrillic (Google Fonts with `subset` Cyrillic, e.g. Cormorant, Playfair Display, Oswald, Rubik, Unbounded, Montserrat, Manrope, Onest, Alegreya, PT Serif, Ruslan Display, Yeseva One, Comfortaa, Russo One, Prata, Lora, Literata, Tenor Sans, Ubuntu, Exo 2, Jost, Inter Tight, Bebas Neue does NOT have Cyrillic — check).
- **Fake but realistic Bulgarian barbershop name.** Address exactly `ул. „Примерна“ 12, София`, phone exactly `0888 000 000`. Prices in EUR (e.g. `25 €`), realistic for Sofia (haircut 15–35 €, beard 10–20 €, hot-towel shave 20–40 €).
- **Sections, all of them:** hero, services & prices, about, gallery, team of barbers, reviews, booking form (demo: picks service/barber/date/time, validates, shows a confirmation in the page, sends nothing), working hours, contacts (with map embed `https://maps.google.com/maps?q=%D0%A1%D0%BE%D1%84%D0%B8%D1%8F&z=13&output=embed` or a stylised map), footer. Reviews and team are sample content for a demo, which is fine.
- **Static HTML/CSS/JS only**, self-contained in its folder (ideally one `index.html`; extra local css/js/svg allowed). No build tools, no frameworks that need building. External: Google Fonts, Unsplash images, and pinned CDN libraries (cdnjs/jsdelivr/unpkg, exact version) only if they do real work.
- **Responsive** (perfect at 390px and 1280px; no horizontal scroll), fast, **zero console errors**, accessible contrast (body text ≥ 4.5:1), visible focus, `prefers-reduced-motion` respected.
- **Images:** Unsplash photos from `_kit/PHOTOS.md` (read its rules). Every photo must have a gradient fallback, e.g. `background: url(photo) center/cover, linear-gradient(...)`, or `<img onerror>` that swaps in a gradient block, so a failed photo never shows a broken icon or an empty hole.
- **3D is REQUIRED (owner's request, from B11 on):** every new template has at least one real, crafted 3D element made in code — Three.js from a pinned CDN build (e.g. `https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js` + addons from the same version) or CSS 3D. The 3D object MUST be a real barbering object (owner's rule): barber chair, barber pole, straight razor, clipper/trimmer, scissors, comb, shaving brush, shaving mug or bowl with lather, pomade tin, hot towel, aftershave/tonic bottle, barber cape, barber's mirror station, razor strop, neck-duster brush. No decorative objects that aren't barber tools or barbershop furniture (no records, bells, rosettes, wordmarks, fruit). The concept decides its material and style (e.g. a hammered-copper shaving bowl for a Revival house, a cream-enamel hydraulic chair for the Riviera). Never reuse an object/hero composition already used in STYLES.md.
  - Quality bar (the critic rejected crude 3D in B02, B03, B04, B05): build from real geometry (LatheGeometry, ExtrudeGeometry with bevels, multiple parts), use PBR materials (MeshPhysicalMaterial / MeshStandardMaterial with metalness/roughness, clearcoat for lacquer, transmission for glass) lit by an environment map (`RoomEnvironment` + `PMREMGenerator`) plus a key light, soft contact shadow, antialias, `renderer.setPixelRatio(Math.min(devicePixelRatio,2))`. Look at it close up in the screenshots and fix seams, flat colours and floating parts.
  - It must look excellent at 390px too (visible on the first phone screen or deliberately placed), pause when off-screen (IntersectionObserver), respect `prefers-reduced-motion` (static pose), and have a static fallback (SVG/CSS or poster image) if WebGL fails — never a blank box, never a console error.
  - Performance (phones!): cap `renderer.setPixelRatio` at 1.5 (1.25 when `(max-width:600px)`), shadow maps ≤1024, and don't render forever — animate for a few seconds, then stop and resume on scroll/pointer/touch; pause off-screen.
  - More 3D is welcome where it looks good (e.g. a second smaller 3D moment in services or booking), but one excellent object beats three mediocre ones.
- **Bottom bar:** do NOT write it yourself. Leave ~60px free at the bottom (the bar is fixed, 60px high, z-index max) and don't put your own fixed elements at `bottom` under 70px. After your page is finished run `python3 _kit/inject_bar.py <code>`; it inserts the bar and the "Избирам този стил" form before `</body>`. Run it again after every edit (it replaces the old bar).

## Lessons from the critic so far (avoid these)
- Never use native `<input type="date">` / `type="time"`: in an English browser they show "mm/dd/yyyy". Build your own Bulgarian day and time pickers.
- Team portraits from PHOTOS.md look like office stock headshots. Make the team read as BARBERS: duotone/illustrated treatment, aprons/tools in the framing, or crops of barbers at work; never plain corporate headshots.
- No photos with women anywhere (check every crop).
- Booking demo: never just disable the button. On an incomplete submit, show inline Bulgarian error messages next to each missing field; a complete submit shows the confirmation.
- Check every crop matches its caption (a "Бръснач" tile must show a razor) and avoid orphan single tiles in grids on mobile.
- Give every text block proper side padding on mobile (≥16px); never let the hero headline run under the header.
- No dead empty bands between sections; vary section openings so the page doesn't feel templated. `shoot.mjs` also reports `clippedRight` (elements running past the right edge even when the page hides overflow — must be 0; content clipped inside its own overflow:hidden band, like a marquee, is not counted; see report.json) and `emptyBands≥120px` (y positions where nothing visible sits for 120px+): get it to 0, or make sure each remaining one is an obviously deliberate visual moment.
- 3D must look crafted and correct (real parts, lit materials, readable on mobile); a crude 3D object is worse than none.
- Never copy content from another template — not even your own: write new reviews, new reviewer and barber names, new copy, new team/section layouts. Reviewer names must not collide with barber names.
- Overused, now banned: (a) hero = headline left + object inside a circle/arch/disc on the right + round tilted price sticker (B02, B03 did it); (b) a giant brand wordmark as the footer (B02, B03, B04, B06, B08 did it). Invent a hero composition and a sign-off that belong only to your concept.
- Before naming barbers and reviewers run `python3 _kit/names.py` (lists every common first name already used and where) or `python3 _kit/names.py Иван Петър` to check yours: every first name must be new to the catalogue.
- WebGL: `shoot.mjs` now also runs the page with WebGL disabled and prints `no-WebGL fallback: console N` — it must be 0, and d-nogl.jpg / m-nogl.jpg must show a proper illustration. Test for a context (`canvas.getContext('webgl2')||canvas.getContext('webgl')`) BEFORE `new THREE.WebGLRenderer`, so the no-WebGL fallback shows with zero console errors. The fallback must be a proper illustration, not a crude sketch.
- Photos must fit the concept's light and mood (no dark industrial loft in a sunny concept) and get one consistent treatment across the page. No hair dryers (salon cue).
- Your hero must not reuse the composition or the 3D object of another template in STYLES.md.


## What real barbershop owners told us (customer reviews of B03, B05, B06)
- The concept is the LOOK; the words stay plain. Section names a client understands: "Услуги и цени", "За нас", "Галерия", "Екипът", "Отзиви", "Запази час", "Работно време", "Контакти". No theme jargon in labels or buttons (no "Билет 00X", "Брой №12", "стр. 24", "Флаш лист", "Купон", "Изрежи", "Пациент", "Колофон", "Лукбук", made-up numbers).
- No fake teasers or content that doesn't exist (articles, issues, chains of shops). No boasts or guarantees ("гарантирано", "най-добрата в града"), no cheesy nicknames for barbers; bios = name, years, speciality.
- Address clients as "вие" consistently (booking form especially); correct Bulgarian spelling (e.g. "петгодишен").
- Gallery photos must SHOW the haircuts and beards clearly: a light tint is fine, but no heavy duotone/halftone that turns cuts into dark blobs.
- Every service on the price list must be bookable in the form; booking choices are single-choice and look it; no "0 €" totals or ticket numbers before a choice.
- Realistic neighbourhood prices; no salon-ish services (styling for events, face rituals).
- Mobile header: a visible "Обади се" / phone button next to the menu.
- Facts must agree everywhere: number of barbers/chairs, opening year, durations, what's included. No invented backstory that a real shop couldn't use.
- First phone screen: shop name, one clear headline, the "Запази час" button and the phone visible; a real photo (shop or a cut) or the 3D object — not only a drawing or a technical diagram.
- Booking day lists skip Sundays AND Bulgarian official holidays (e.g. 24–26 Dec, 31 Dec–1 Jan, 3 Mar, Easter Monday, 1 May, 6 May, 24 May, 6 Sep, 22 Sep) — show them as closed.
- Contacts use the real Google Maps embed (styled frame is fine), not only a drawn map. Ratings as stars.
- No jokes about hitting, blood, cuts or weapons (clients have a blade at their throat), and no jokes at clients' expense or harsh rules. Prices, hours and booking text never in thin handwriting/script fonts.
- No skulls, toy-like stickers, bubblegum pink or other gimmicks a 55-year-old client would find strange.

## Files you write
- `barber/<code>/index.html` (+ optional local assets)
- `barber/<code>/meta.json`:
```json
{"code":"B07","name":"Име на бръснарницата","style":"Short style label in Bulgarian, 2–5 words","desc":"One sentence in Bulgarian for the catalog card: the mood and who it suits.","swatches":["#111111","#c9a25c","#efe8dc"],"fonts":"Font A + Font B","concept":"2–3 sentences in English for the team: the idea, layout, palette, hero composition, what makes it unique."}
```

## Check your own work before you report
1. `python3 _kit/inject_bar.py <code>`
2. `node _kit/shoot.mjs <code>` → prints console errors, failed requests, broken images, overflow and Latin words, and saves screenshots to `_review/<code>/` (d-XX desktop, m-XX mobile).
3. LOOK at the screenshots with the Read tool (at least the first 3 desktop and first 4 mobile, plus any section you're unsure of). Fix everything that's wrong and repeat until it's clean and you'd be proud to show it.

## Report back (short)
Code, name, style label, the concept in 2 sentences, the shoot.mjs summary line, and anything you're unsure about.


## 3D must open fast (owner's rule, 2026-12-14)
Every 3D template must follow `_kit/PERF3D.md`: poster image of the same object shown at once, 3D starts after the page painted and fades in, split startup, baked textures, preload, poster-only on weak devices. Check with `node _kit/perf3d.mjs bXX` and meet its targets.
