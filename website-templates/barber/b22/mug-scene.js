// «Тартан» — the hero object: a hammered PEWTER SHAVING MUG with a domed cap of whipped lather,
// and a silvertip BADGER BRUSH (turned weathered-oak handle, pewter band) standing beside it on a
// riven SLATE slab. Real geometry (lathe profiles, tube handle, extruded slab with chipped edges),
// PBR materials lit by a small pre-filtered studio environment, baked textures, baked contact shadow.
// Works on the main thread and inside a module worker (no DOM access here). Driven by mug.js.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.160.0/';
const yieldNow = () => new Promise(r => setTimeout(r));
const raf = self.requestAnimationFrame ? f => self.requestAnimationFrame(f) : f => setTimeout(() => f(performance.now()), 16);
const V2 = (x, y) => new THREE.Vector2(x, y);

// addons import the bare 'three' specifier, which a worker cannot resolve: rewrite it once
async function addon(path) {
  const src = await (await fetch(THREE_URL + 'examples/jsm/' + path)).text();
  const url = URL.createObjectURL(new Blob([src.replace(/from\s*'three'/g, `from '${THREE_URL}build/three.module.js'`)], { type: 'text/javascript' }));
  try { return await import(url); } finally { URL.revokeObjectURL(url); }
}
async function loadBitmap(url) {
  const blob = await (await fetch(url)).blob();
  return createImageBitmap(blob, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
}
function imgTex(im, rx = 1, ry = 1, srgb = false) {
  const t = new THREE.Texture(im);
  t.flipY = false;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry);
  t.anisotropy = 4;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.needsUpdate = true;
  return t;
}
// tiny deterministic random, so the poster and the live first frame are identical
function rng(seed) { return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296); }
// smooth a coarse profile into many points (keeps lathe silhouettes round)
function smooth(pts, n) {
  const c = new THREE.SplineCurve(pts.map(p => V2(p[0], p[1])));
  return c.getSpacedPoints(n);
}

// env: { canvas, w, h, dpr, small, reduce, base, still }
export async function buildMug(env) {
  const { canvas, reduce, small } = env;
  const names = ['tex-hammer.webp', 'tex-patina.webp', 'tex-slate.webp', 'tex-slatebump.webp', 'tex-oak.webp', 'tex-badger.webp', 'tex-lather.webp', 'tex-shadow.png'];
  const imgs = Promise.all(names.map(n => loadBitmap(env.base + n)));
  imgs.catch(() => {});
  const attrs = { alpha: true, depth: true, stencil: false, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: 'high-performance' };
  let gl = null;
  try { gl = canvas.getContext('webgl2', attrs) || canvas.getContext('webgl', attrs); } catch (e) { gl = null; }
  if (!gl) return false;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: true, alpha: true }); }
  catch (e) { return false; }
  renderer.setPixelRatio(Math.min(env.dpr || 1, small ? 1.25 : 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.setClearColor(0x000000, 0);
  const { RoomEnvironment } = await addon('environments/RoomEnvironment.js');
  const [imHammer, imPatina, imSlate, imSlateBump, imOak, imBadger, imLather, imShadow] = await imgs;
  await yieldNow();

  // ---------- environment: a dim lodge room with one big window softbox and a warm lamp ----------
  const scene = new THREE.Scene();
  const room = new RoomEnvironment();
  const box = (w, h, d, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); room.add(m); };
  box(9, 0.3, 4, -3, 12, 3, 0xfff4e4, 2.6);    // overhead softbox
  box(0.3, 7, 5, -11, 4, 3, 0xe8eef4, 1.6);    // cool window strip, left
  box(0.3, 3, 3, 11, 3, -2, 0xffcf98, 1.1);    // warm lamp, right back
  box(2.2, 9, 0.3, -4.5, 4, 10, 0xf2f4f6, 1.5); // tall front-left strip: the satin highlight down the mug
  box(6, 4, 0.3, 4, 2, 10.5, 0x9aa3a8, 0.9);    // dim front fill, keeps the pewter grey, not black
  const cubeRT = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType });
  const cubeCam = new THREE.CubeCamera(0.1, 100, cubeRT);
  cubeCam.update(renderer, room);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromCubemap(cubeRT.texture).texture;
  pmrem.dispose(); cubeRT.dispose();
  room.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  room.dispose();
  const key = new THREE.DirectionalLight(0xfff1de, 2.3); key.position.set(-10, 11, 5); scene.add(key);
  const rim = new THREE.DirectionalLight(0xcfdbe6, 1.3); rim.position.set(9, 6, -8); scene.add(rim);
  const fill = new THREE.DirectionalLight(0xffe2c0, 0.35); fill.position.set(6, 2, 10); scene.add(fill);
  await yieldNow();

  // ---------- materials ----------
  const hammer = imgTex(imHammer, 3, 2.9);
  const patina = imgTex(imPatina, 2, 1);
  // pewter: soft satin grey metal, a little darker and less mirror-like than silver, with hammer marks
  const pewter = new THREE.MeshStandardMaterial({ color: 0xbcc0be, metalness: 1, roughness: 0.42, roughnessMap: patina, bumpMap: hammer, bumpScale: 2.6, envMapIntensity: 1.35 });
  const pewterIn = new THREE.MeshStandardMaterial({ color: 0x6e7270, metalness: 1, roughness: 0.55, side: THREE.BackSide });
  const pewterBand = new THREE.MeshStandardMaterial({ color: 0xb3b6b4, metalness: 1, roughness: 0.3, roughnessMap: patina });
  const slateMap = imgTex(imSlate, 1 / 14, 1 / 14, true);
  const slateBump = imgTex(imSlateBump, 1 / 14, 1 / 14);
  const slate = new THREE.MeshStandardMaterial({ color: 0xc9d1d8, map: slateMap, bumpMap: slateBump, bumpScale: 2.6, roughness: 0.78, metalness: 0, envMapIntensity: 0.75 });
  const oakMap = imgTex(imOak, 2, 1, true);
  const oak = new THREE.MeshStandardMaterial({ color: 0xc4b8a6, map: oakMap, bumpMap: oakMap, bumpScale: 0.4, roughness: 0.72, metalness: 0 });
  const badgerMap = imgTex(imBadger, 6, 1, true);
  badgerMap.wrapT = THREE.ClampToEdgeWrapping;
  const knotMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: badgerMap, bumpMap: badgerMap, bumpScale: 1.5, roughness: 0.95, metalness: 0, envMapIntensity: 0.6 });
  const fibre = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, metalness: 0, envMapIntensity: 0.55 });
  const latherBump = imgTex(imLather, 4, 3);
  const lather = new THREE.MeshStandardMaterial({ color: 0xe9e5dc, roughness: 0.52, metalness: 0, bumpMap: latherBump, bumpScale: 0.7, envMapIntensity: 0.8 });
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: imgTex(imShadow), transparent: true, opacity: 0.62, depthWrite: false });
  await yieldNow();

  // ---------- geometry (units ≈ cm, y up) ----------
  const set = new THREE.Group();

  // riven slate slab with chipped, slightly wavy edges and a narrow bevel
  {
    const r = rng(4), W = 30, D = 18, pts = [];
    const edge = (x0, y0, x1, y1, n) => { for (let i = 0; i < n; i++) { const t = i / n, j = (r() - 0.5) * 0.22; pts.push(V2(x0 + (x1 - x0) * t + (y0 === y1 ? 0 : j), y0 + (y1 - y0) * t + (y0 === y1 ? j : 0))); } };
    edge(-W / 2, -D / 2, W / 2, -D / 2, 16); edge(W / 2, -D / 2, W / 2, D / 2, 10);
    edge(W / 2, D / 2, -W / 2, D / 2, 16); edge(-W / 2, D / 2, -W / 2, -D / 2, 10);
    // two chips on the visible front corners
    pts[0].set(-W / 2 + 0.9, -D / 2 + 0.2);
    const shape = new THREE.Shape(pts);
    const g = new THREE.ExtrudeGeometry(shape, { depth: 1.5, bevelEnabled: true, bevelThickness: 0.18, bevelSize: 0.22, bevelSegments: 2, curveSegments: 1 });
    g.rotateX(-Math.PI / 2);
    // caps get the riven face; the split sides are darker, rougher and without the face's bump
    const side = new THREE.MeshStandardMaterial({ color: 0x9aa4ab, map: slateMap, roughness: 0.86, metalness: 0, envMapIntensity: 0.9 });
    const slab = new THREE.Mesh(g, [slate, side]);
    slab.position.y = -0.18;
    set.add(slab);
  }
  const TOP = 1.5;
  await yieldNow();

  // pewter shaving mug: one closed lathe (outside, rolled rim, inside wall, floor)
  const mug = new THREE.Group();
  const outer = [[0, 0], [3.9, 0], [4.22, 0.06], [4.44, 0.28], [4.48, 0.52], [4.36, 0.74], [4.27, 0.9], [4.3, 1.25], [4.21, 1.36], [4.21, 1.48], [4.31, 1.58],
    [4.33, 2.2], [4.3, 4.5], [4.22, 6.8], [4.17, 7.55], [4.21, 7.7], [4.12, 7.82], [4.12, 7.92], [4.2, 8.05], [4.18, 8.55], [4.27, 8.72], [4.31, 8.9], [4.24, 9.06], [4.08, 9.1], [3.95, 9.02]];
  const inner = [[3.92, 8.7], [3.95, 3], [3.82, 0.9], [0, 0.82]];
  {
    const prof = [...outer, ...inner].map(p => V2(p[0], p[1]));
    const g = new THREE.LatheGeometry(prof, small ? 72 : 96);
    // hammer marks need a seamless wrap: lathe u is 0..1 around, v along the profile
    mug.add(new THREE.Mesh(g, pewter));
  }
  // handle: a C-shaped pewter strap with a thumb rest, rooted into the wall at both ends
  {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-3.9, 7.7, 0), new THREE.Vector3(-5.2, 8.05, 0), new THREE.Vector3(-6.45, 7.55, 0), new THREE.Vector3(-6.95, 6.1, 0),
      new THREE.Vector3(-6.7, 4.4, 0), new THREE.Vector3(-5.9, 3.0, 0), new THREE.Vector3(-4.8, 2.35, 0), new THREE.Vector3(-3.95, 2.3, 0)]);
    const g = new THREE.TubeGeometry(c, 64, 0.46, 14, false);
    g.scale(1, 1, 0.78);
    mug.add(new THREE.Mesh(g, pewter));
    const thumb = new THREE.Mesh(new THREE.SphereGeometry(0.62, 24, 16), pewter);
    thumb.scale.set(1.25, 0.55, 0.9); thumb.position.set(-5.35, 8.35, 0); thumb.rotation.z = 0.25;
    mug.add(thumb);
    const tail = new THREE.Mesh(new THREE.SphereGeometry(0.42, 20, 14), pewter);
    tail.scale.set(1, 0.8, 0.8); tail.position.set(-4.3, 2.28, 0);
    mug.add(tail);
  }
  await yieldNow();

  // whipped lather: a soft dome rising over the rim, with spiral ridges and a little curled peak
  {
    const prof = smooth([[0, 8.4], [3.9, 8.55], [4.02, 9.05], [4.22, 9.45], [4.26, 9.95], [4.08, 10.75], [3.6, 11.6], [2.85, 12.3], [1.95, 12.8], [1.05, 13.1], [0.5, 13.32], [0.2, 13.5], [0, 13.56]], 64);
    const g = new THREE.LatheGeometry(prof, small ? 96 : 128);
    const p = g.attributes.position, R = rng(11);
    const bumps = []; for (let i = 0; i < 26; i++) bumps.push([R() * Math.PI * 2, 9.6 + R() * 4, 0.12 + R() * 0.2, 0.35 + R() * 0.35]);
    for (let k = 0; k < p.count; k++) {
      let x = p.getX(k), y = p.getY(k), z = p.getZ(k);
      const r = Math.hypot(x, z); if (r < 1e-4) continue;
      const a = Math.atan2(z, x), h = Math.max(0, Math.min(1, (y - 9.3) / 4.5));
      const ov = Math.max(0, 1 - Math.abs(y - 9.7) / 0.9);   // the overhang band just above the rim
      let f = 1 + ov * (0.035 * Math.sin(a * 3 + 1) + 0.02 * Math.sin(a * 7)) + h * (0.085 * Math.cos(a + y * 5.0) + 0.03 * Math.sin(a * 3 - y * 2.1 + 1.3) + 0.012 * Math.sin(a * 11 + y * 6));
      for (const [ba, by, amp, sz] of bumps) { const da = Math.atan2(Math.sin(a - ba), Math.cos(a - ba)) * 3.6, dy = y - by; f += h * amp * Math.exp(-(da * da + dy * dy) / sz) * 0.15; }
      x *= f; z *= f;
      // curled peak, leaning toward the camera-left like a real whipped tip
      const tip = Math.max(0, y - 12.4);
      x += tip * tip * 0.5; y += tip * 0.05;
      p.setXYZ(k, x, y, z);
    }
    g.computeVertexNormals();
    mug.add(new THREE.Mesh(g, lather));
  }
  mug.position.set(-3.2, TOP, -0.9);
  mug.rotation.y = -0.55;                      // handle shows to the left and a little back
  set.add(mug);
  await yieldNow();

  // badger shaving brush: turned weathered-oak handle, pewter band, silvertip knot
  const brush = new THREE.Group();
  {
    const hp = smooth([[0, 0], [1.72, 0.02], [1.86, 0.16], [1.9, 0.44], [1.72, 0.68], [1.5, 1.2], [1.36, 2.1], [1.4, 3.0], [1.62, 3.8], [1.82, 4.5], [1.84, 4.85], [1.66, 5.0]], 40);
    brush.add(new THREE.Mesh(new THREE.LatheGeometry(hp, 64), oak));
    const bp = [[1.6, 4.95], [1.72, 5.0], [1.74, 5.15], [1.7, 5.2], [1.74, 5.4], [1.66, 5.5], [1.25, 5.52]].map(p => V2(p[0], p[1]));
    brush.add(new THREE.Mesh(new THREE.LatheGeometry(bp, 64), pewterBand));
    const K0 = 5.45;
    const kp = smooth([[1.22, 0], [1.42, 0.5], [1.8, 1.5], [2.15, 2.6], [2.36, 3.6], [2.3, 4.45], [2.0, 5.15], [1.45, 5.7], [0.75, 6.02], [0, 6.12]], 36);
    const kg = new THREE.LatheGeometry(kp.map(v => V2(v.x, v.y + K0)), 96);
    { const p = kg.attributes.position; for (let k = 0; k < p.count; k++) {
        const x = p.getX(k), y = p.getY(k), z = p.getZ(k), a = Math.atan2(z, x);
        const f = 1 + 0.035 * Math.sin(a * 7 + y * 1.9) + 0.025 * Math.sin(a * 13 - y * 2.7);
        p.setXYZ(k, x * f, y, z * f); } kg.computeVertexNormals(); }
    brush.add(new THREE.Mesh(kg, knotMat));
    // fuzz: short tapered hairs standing out of the knot surface -> soft badger silhouette
    const rAt = h => { for (let i = 1; i < kp.length; i++) if (h <= kp[i].y) { const a = kp[i - 1], b = kp[i]; return a.x + (b.x - a.x) * (h - a.y) / (b.y - a.y); } return 0; };
    const strand = new THREE.CylinderGeometry(0.006, 0.03, 1, 3, 2, true); strand.translate(0, 0.5, 0);
    const N = small ? 2600 : 3800;
    const fan = new THREE.InstancedMesh(strand, fibre, N);
    const R = rng(23), up = new THREE.Vector3(0, 1, 0), dir = new THREE.Vector3(), q = new THREE.Quaternion(), m4 = new THREE.Matrix4(), pos = new THREE.Vector3(), scl = new THREE.Vector3(), col = new THREE.Color();
    for (let i = 0; i < N; i++) {
      const h = 0.4 + Math.pow(R(), 0.55) * 5.6, a = R() * Math.PI * 2, r = rAt(h) * 0.97;
      pos.set(Math.cos(a) * r, K0 + h, Math.sin(a) * r);
      const ny = (h / 6.1) * 1.9 + 0.15;
      dir.set(Math.cos(a) + (R() - 0.5) * 0.5, ny + (R() - 0.5) * 0.4, Math.sin(a) + (R() - 0.5) * 0.5).normalize();
      q.setFromUnitVectors(up, dir);
      scl.set(1, 0.22 + R() * 0.42, 1); m4.compose(pos, q, scl); fan.setMatrixAt(i, m4);
      const t = h / 6.1 + (R() - 0.5) * 0.1;        // same banding as the knot texture
      let L = t < 0.42 ? 0.36 + t * 0.25 : t < 0.66 ? 0.12 + Math.abs(t - 0.54) * 0.6 : Math.min(0.92, 0.55 + (t - 0.66) * 1.6);
      L *= 0.86 + R() * 0.18;
      fan.setColorAt(i, col.setRGB(L, L * 0.98, L * 0.93));
    }
    fan.instanceMatrix.needsUpdate = true; fan.instanceColor.needsUpdate = true;
    brush.add(fan);
  }
  brush.position.set(6.4, TOP, 3.1);
  brush.rotation.y = 0.4;
  set.add(brush);
  await yieldNow();

  // baked soft contact shadows on the slate
  const sh = (w, d, x, z, o) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), shadowMat.clone()); m.material.opacity = o; m.rotation.x = -Math.PI / 2; m.position.set(x, TOP + 0.02, z); set.add(m); };
  sh(12.5, 11, -3.6, -0.6, 0.72);
  sh(6.2, 5.6, 6.4, 3.1, 0.62);
  // and one under the slab, on whatever it stands on
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(44, 26), shadowMat.clone());
  ground.material.opacity = 0.55; ground.rotation.x = -Math.PI / 2; ground.position.y = -0.2;
  set.add(ground);

  const turn = new THREE.Group(); turn.add(set); scene.add(turn);

  // ---------- framing: depends only on the box aspect, so the poster matches at any width ----------
  const camera = new THREE.PerspectiveCamera(24, 1, 1, 400);
  const size = { w: env.w, h: env.h };
  function frame() {
    const w = size.w || 1, h = size.h || 1, A = w / h;
    renderer.setSize(w, h, false);
    camera.aspect = A;
    const fit = 15.2;                                   // radius that must stay inside the box
    const vf = THREE.MathUtils.degToRad(24) / 2, hf = Math.atan(Math.tan(vf) * A);
    const d = fit / Math.sin(Math.min(vf, hf));
    const el = THREE.MathUtils.degToRad(17);
    camera.position.set(0, 5.6 + Math.sin(el) * d, Math.cos(el) * d);
    camera.lookAt(0.4, 5.4, 0);
    camera.updateProjectionMatrix();
  }

  // ---------- animation: a slow look-around swing; wakes on scroll/touch/pointer ----------
  let t = 0, running = false, visible = true, hidden = false, idleUntil = 0, last = 0, live = false, px = 0, pxT = 0;
  const TURN0 = 0.22;
  function pose(dt) {
    t += dt;
    px += (pxT - px) * Math.min(1, dt * 3);
    turn.rotation.y = TURN0 + (reduce ? 0 : 0.42 * Math.sin(t * 0.42)) + px * 0.18;
  }
  function loop(now) {
    const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    pose(dt);
    renderer.render(scene, camera);
    if (visible && !hidden && !reduce && now < idleUntil) raf(loop);
    else { running = false; last = 0; }
  }
  function wake(ms = 6000) {
    if (!live) return;
    if (reduce) { renderer.render(scene, camera); return; }
    idleUntil = Math.max(idleUntil, performance.now() + ms);
    if (!running && visible && !hidden) { running = true; raf(loop); }
  }

  // ---------- warm up: upload textures, compile shaders, then first frame ----------
  frame();
  pose(0);
  for (const tx of [hammer, patina, slateMap, slateBump, oakMap, badgerMap, latherBump]) renderer.initTexture(tx);
  await yieldNow();
  await renderer.compileAsync(scene, camera);
  await yieldNow();
  await new Promise(r => raf(() => { renderer.render(scene, camera); r(); }));
  await new Promise(r => raf(r));

  return {
    go() { if (!env.still) { live = true; wake(5000); } },
    resize(v) { size.w = v.w; size.h = v.h; frame(); renderer.render(scene, camera); },
    wake: ms => wake(ms || 4000),
    pointer(v) { pxT = Math.max(-1, Math.min(1, v)); if (!running) wake(3000); },
    visible(v) { visible = v; if (visible) wake(4000); },
    hidden(h) { hidden = h; if (!hidden && visible) wake(3000); },
  };
}
