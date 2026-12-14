# Website templates for barbershops

Showcase of Bulgarian men's-barbershop website templates, live at https://testvane.org.
Copied from the local `shabloni` working repo (commit 6ee56f4).

- `index.html` — catalog page (built by `build.py` from `_kit/approved.json`)
- `barber/bXX/` — one static template per folder (HTML/CSS/JS, some with Three.js 3D)
- `izbor.php` — "Избирам този стил" form handler. **Set `$TO` to the real recipient on the server**; the value here is a placeholder.
- `_kit/` — brief, critic rules, PERF3D rules, verdicts, styles log, build tools
- `_src/` — sources for generated templates
- `rejected/` — rejected templates (kept, not deleted)

Approved: 16 (B01–B12, B14, B15, B16, B18). Goal: 30.

Deploy: Bulinfo hosting, service 720, `public_html`.
