# 3D must open fast (owner's rule, 2026-12-14)

The owner opened the live templates and said: "it lags a lot when I open every template, and the 3D needs time to load, which is not good".
Measured: 3D pages froze the browser for seconds on open, and the 3D area stayed empty until everything was built.
Every 3D template (now and future) must follow this. Check with `node _kit/perf3d.mjs bXX` (and still `node _kit/shoot.mjs bXX`).

## What the visitor must experience
1. **The object is there at once.** The hero shows a still picture of the SAME 3D object (`poster.webp`, rendered from your own scene, same angle as the first live frame, transparent or matching background) in the same box where the canvas goes. `<img data-poster src="poster.webp" width=… height=… alt="" fetchpriority="high">` (decorative: alt="" because the heading carries the meaning). Target ≤ 80 KB; 2× the box size on desktop at most.
2. **No freeze while the page appears.** The 3D does not start until the page has painted: start it after `load` + `requestIdleCallback` (timeout 1200 ms; fallback `setTimeout`), and only if the hero is near the viewport (IntersectionObserver). Text, buttons, menu and scrolling must respond from the first second.
3. **Live 3D fades in over the poster** (opacity 0→1, ~400 ms) only after its first frame is fully drawn, then the poster is hidden. No visible jump: same framing, same size, same lighting mood. When the live 3D is shown, set `document.documentElement.dataset.three = 'ready'`. If you decide not to run 3D (see 6), set it to `'poster'`.
4. **Startup work is split into small steps**, yielding between them (`await new Promise(r => setTimeout(r))`): load modules → build textures → environment → geometry → `await renderer.compileAsync(scene, camera)` → first render → fade in. No single step should be one huge task.
5. **Cheaper to build and to draw:**
   - Textures that were drawn pixel by pixel in JS (noise, damascus, knurl, grain, labels with heavy effects) → bake them once to small image files in the template folder (`tex-*.webp`/`.png`, power-of-two, ≤ 512 px unless a label truly needs more) and load them with `TextureLoader`/`ImageBitmapLoader`. Simple text labels on a small canvas may stay in code.
   - Environment: RoomEnvironment → PMREM once, at the smallest size that still looks right; dispose the generator and the source scene after.
   - Shadows: prefer a baked soft contact shadow (a blurred dark ellipse/texture on a plane) over a live shadow map. If a shadow map stays: 512, `autoUpdate=false` after the first frame unless the object moves over it.
   - Materials: MeshPhysicalMaterial only where clearcoat/sheen is really visible; otherwise MeshStandardMaterial. No transmission.
   - Geometry: segment counts only as high as needed at the on-screen size.
   - Pixel ratio: min(devicePixelRatio, 1.5) desktop, 1.25 phones (keep), and `antialias` only if the object looks bad without it.
6. **Weak devices and data saver get only the poster** (no three.js download at all): `navigator.connection?.saveData`, `navigator.deviceMemory && navigator.deviceMemory <= 2`, `navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2`, or no WebGL. Reduced motion: run 3D but static pose (as before), or poster only.
7. **Preload what the 3D needs** so it doesn't wait: in `<head>`, `<link rel="preconnect" href="https://cdn.jsdelivr.net" crossorigin>` and `<link rel="modulepreload" href="https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js">` (plus the addon files you import). Same versions as the importmap. Accepted variant (B11/B12): a tiny inline `<head>` script that adds the modulepreload links only when the device is not weak/data-saver (point 6), plus a plain preconnect link.
   Intro motion may be short (≈1.5 s) or start on the visitor's first scroll/pointer/touch, if a long intro would break the targets.
8. **Keep the existing rules**: render loop stops when idle and off-screen; wakes on scroll/pointer/touch; drag still works if it had it; no-WebGL fallback still clean (it can simply be the poster now); console 0.
9. **Do not lower the quality bar.** The object must look the same as approved (materials, details, lighting). The critic compares before/after close-ups.

## Targets (this machine renders WebGL in software, so they are looser than real life)
From `node _kit/perf3d.mjs bXX`, both desktop and mobile:
- poster ≤ 1500 ms
- longest ≤ 600 ms (was 800–2700)
- blocked over 10 s at least 60 % lower than the baseline below
- ready ≤ 6000 ms (live 3D visible), or three=poster on purpose
- errors 0

## Baseline (2026-12-14, before the fix)
```
b11 desktop blocked 8048 longest 1669 | mobile blocked 9569 longest 2581
b12 desktop blocked 9844 longest 1945 | mobile blocked 9715 longest 2002
b14 desktop blocked 9009 longest 1592 | mobile blocked 8138 longest 1342
b15 desktop blocked 9832 longest 1195 | mobile blocked 9848 longest 1528
b16 desktop blocked 7971 longest 2325 | mobile blocked 6958 longest 1692
b18 desktop blocked 7390 longest  877 | mobile blocked 7032 longest  806
(no poster anywhere; 3D area empty until built)
```
