// «Северняк» — hand-forged straight razor resting on a two-layer slate hone, in Three.js.
// Damascus hollow-ground blade (parametric geometry, bright honed bevel, polished spine,
// thinned round point), jimped shank, ram-horn scales, peened brass pins, horn wedge.
// On load the horn scales swing open across the stone, a glint runs down the steel,
// then rendering stops; pointer, touch or scroll wake it for a few seconds.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// Textures that used to be drawn pixel by pixel on load (damascus layers, ram horn, slate, the
// stamped tang) are baked once into small tex-*.webp files next to this script (same seeds, same look).
// Works on the main thread and inside a module worker (OffscreenCanvas): no DOM access here.
const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.160.0/';
const yieldNow = () => new Promise(r => setTimeout(r));
const raf = self.requestAnimationFrame ? f => self.requestAnimationFrame(f) : f => setTimeout(() => f(performance.now()), 16);
const caf = self.cancelAnimationFrame ? id => self.cancelAnimationFrame(id) : id => clearTimeout(id);
// three.js addons import the bare 'three' specifier, which a worker cannot resolve: load their source
// once and point it at the same three.module.js URL
async function addon(path) {
  const src = await (await fetch(THREE_URL + 'examples/jsm/' + path)).text();
  const url = URL.createObjectURL(new Blob([src.replace(/from\s*'three'/g, `from '${THREE_URL}build/three.module.js'`)], { type: 'text/javascript' }));
  try { return await import(url); } finally { URL.revokeObjectURL(url); }
}
async function loadBitmap(url) {
  const blob = await (await fetch(url)).blob();
  return createImageBitmap(blob, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
}
function imgTex(im, srgb) {
  const t = new THREE.Texture(im);
  t.flipY = false;                  // the bitmap is already flipped
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

// Startup is split into small steps with a yield between them:
// renderer -> baked textures -> environment -> materials -> geometry -> compileAsync -> first frame.
// env: { canvas, w, h, dpr, phone, reduce, base (folder URL of the textures), still }
// Returns a small controller the page drives (resize / wake / click / visibility), or false.
export async function buildRazor(env) {
  const { canvas, phone, reduce } = env;
  const dam = phone ? 'tex-damascus-bold' : 'tex-damascus';
  const imgs = Promise.all([dam + '.webp', dam + '-rb.webp', 'tex-horn.webp', 'tex-horn-dark.webp', 'tex-ledge.webp', 'tex-hone-base.webp', 'tex-hone-top.webp', 'tex-tang.webp'].map(n => loadBitmap(env.base + n)));
  imgs.catch(() => {});
  // ask for the context first (same attributes three.js would use): no context -> quietly give up
  const attrs = { alpha: true, depth: true, stencil: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: 'high-performance' };
  let gl = null;
  try { gl = canvas.getContext('webgl2', attrs) || canvas.getContext('webgl', attrs); } catch (e) { gl = null; }
  if (!gl) return false;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
  catch (e) { return false; }
  renderer.setPixelRatio(Math.min(env.dpr || 1, phone ? 1.25 : 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;     // redrawn only when something that casts it moves
  const [{ RoomEnvironment }, { RoundedBoxGeometry }] = await Promise.all([addon('environments/RoomEnvironment.js'), addon('geometries/RoundedBoxGeometry.js')]);
  const [imDam, imDamRB, imHorn, imHornDark, imLedge, imHoneBase, imHoneTop, imTang] = await imgs;
  await yieldNow();

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  const room = new RoomEnvironment();
  scene.environment = pmrem.fromScene(room, 0.035).texture;
  pmrem.dispose(); room.dispose();
  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 200);
  await yieldNow();

  // ---------- lights: cold moonlight key, low ember from the hearth, a travelling glint ----------
  const key = new THREE.DirectionalLight(0xdbe6ff, 2.3);
  key.position.set(-7, 14, -5);
  key.castShadow = true;
  key.shadow.mapSize.set(512, 512);
  Object.assign(key.shadow.camera, { left: -16, right: 16, top: 10, bottom: -10, near: 1, far: 40 });
  key.shadow.radius = 5; key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02;
  scene.add(key);
  const ember = new THREE.PointLight(0xff6a24, 22, 9, 1.7);
  ember.position.set(8, 0.9, 5.5);   // low over the front of the slate ledge, away from the hone
  scene.add(ember);
  const glint = new THREE.PointLight(0xffffff, 0, 9, 1.6);
  scene.add(glint);
  scene.add(new THREE.HemisphereLight(0xc9d6e2, 0x20262b, 0.45));

  // ---------- materials ----------
  // damascus: colour map + one data map (R = bump, G = roughness)
  const damRB = imgTex(imDamRB, false);
  const dm = { map: imgTex(imDam, true), roughnessMap: damRB, bumpMap: damRB };
  const bladeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 1, map: dm.map, roughnessMap: dm.roughnessMap, bumpMap: dm.bumpMap, bumpScale: 0.05, envMapIntensity: phone ? 0.95 : 1.9 });
  // Fewer shader programs to compile: materials without a map get a 1x1 white one (x1 = unchanged),
  // so the metals share one program and the stones share the blade's; the wedge gets a zero-colour
  // sheen so it shares the horn's program. None of this changes a pixel.
  const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  white.needsUpdate = true;
  const polishMat = new THREE.MeshStandardMaterial({ color: 0xe9edf0, map: white, roughnessMap: white, metalness: 1, roughness: 0.1, envMapIntensity: phone ? 2.6 : 2.2 });
  const tangTex = imgTex(imTang, true);      // stamped maker's mark on the shank
  const tangMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: tangTex, roughnessMap: white, metalness: 1, roughness: 0.22, envMapIntensity: 2 });
  const hornMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: imgTex(imHorn, true), roughness: 0.32, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08, sheen: 0.3, sheenColor: new THREE.Color(0x6a4526), envMapIntensity: 0.9 });
  const wedgeMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: imgTex(imHornDark, true), roughness: 0.45, clearcoat: 0.8, clearcoatRoughness: 0.15, sheen: 1e-4 });  // sheenColor stays black
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd2a650, map: white, roughnessMap: white, metalness: 1, roughness: 0.26, envMapIntensity: 1.3 });
  const ls = stoneMaps(imLedge), hb = stoneMaps(imHoneBase), ht = stoneMaps(imHoneTop);
  const ledgeMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: ls.map, roughnessMap: white, bumpMap: ls.bump, bumpScale: 0.9, roughness: 0.78, metalness: 0 });
  const honeBaseMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: hb.map, roughnessMap: white, bumpMap: hb.bump, bumpScale: 0.25, roughness: 0.84 });
  const honeTopMat = new THREE.MeshStandardMaterial({ color: 0xffffff, map: ht.map, roughnessMap: white, bumpMap: ht.bump, bumpScale: 0.15, roughness: 0.86 });
  // start compiling every shader now, on a stand-in scene with the same lights and environment,
  // so the GPU works on them while the geometry is being built
  const proxy = new THREE.Scene();
  proxy.environment = scene.environment;
  const pg = new THREE.PlaneGeometry(1, 1);
  for (const o of [...scene.children]) proxy.add(o);
  for (const m of [bladeMat, polishMat, tangMat, hornMat, wedgeMat, brassMat, ledgeMat, honeBaseMat, honeTopMat]) proxy.add(new THREE.Mesh(pg, m));
  for (const t of [white, dm.map, damRB, tangTex, hornMat.map, wedgeMat.map, ls.map, ls.bump, hb.map, hb.bump, ht.map, ht.bump]) renderer.initTexture(t);
  const precompiled = renderer.compileAsync(proxy, camera);
  await yieldNow();

  // ---------- blade: long, slim, hollow ground ----------
  const X0 = 2.0, X1 = 10.6, T = 0.24, RP = 0.62;
  const spineY = x => 0.5 + 0.02 * Math.sin(((x - X0) / (X1 - X0)) * Math.PI) - 0.06 * smooth(X1 - 0.3, X1, x) ** 2;
  const edgeY = x => {
    const t = (x - X0) / (X1 - X0);
    let main = -1.46 - 0.05 * Math.sin(t * Math.PI);   // a slight smile
    if (x > X1 - RP) { const dx = x - (X1 - RP); main += RP - Math.sqrt(Math.max(0, RP * RP - dx * dx)); }
    const s = smooth(X0, X0 + 1.0, x);
    return lerp(-0.36, main, Math.sin(s * Math.PI / 2) ** 0.75);
  };
  const halfT = (v, x) => {
    const heel = 1 - smooth(X0, X0 + 0.6, x);
    const tip = lerp(1, 0.45, smooth(X1 - 1.4, X1, x));         // thinner toward the point
    let h;
    if (v < 0.06) h = T;
    else if (v < 0.84) { const q = (v - 0.06) / 0.78; h = T * (1 - q * 0.86 - 0.3 * Math.sin(Math.PI * q)); }  // concave hollow
    else h = lerp(T * 0.14, 0.004, (v - 0.84) / 0.16);                                                        // honed bevel facet
    h *= tip;
    return Math.max(0.004, lerp(h, T, heel * (1 - v * 0.6)));
  };
  function bladeGeo() {
    const N = 140, M = 30;
    const pos = [], uv = [], idx = [];
    const g = new THREE.BufferGeometry();
    const xs = i => lerp(X0, X1, i / N);
    const patch = (ni, nj, fn, flip, mat) => {
      const base = pos.length / 3, start = idx.length;
      for (let i = 0; i <= ni; i++) for (let j = 0; j <= nj; j++) { const p = fn(i, j); pos.push(p[0], p[1], p[2]); uv.push(p[3], p[4]); }
      for (let i = 0; i < ni; i++) for (let j = 0; j < nj; j++) {
        const a = base + i * (nj + 1) + j, b = a + nj + 1, c = b + 1, d = a + 1;
        if (flip) idx.push(a, d, b, b, d, c); else idx.push(a, b, d, b, c, d);
      }
      g.addGroup(start, idx.length - start, mat);
    };
    const pt = (i, j, side) => { const x = xs(i), v = j / M, y = lerp(spineY(x), edgeY(x), v); return [x, y, side * halfT(v, x), (x - X0) / (X1 - X0), v]; };
    patch(N, M, (i, j) => pt(i, j, 1), false, 0);
    patch(N, M, (i, j) => pt(i, j, -1), true, 0);
    patch(N, 1, (i, j) => { const x = xs(i), t = halfT(0, x); return [x, spineY(x), j ? -t : t, 0, 0]; }, true, 1);       // polished spine
    patch(N, 1, (i, j) => { const x = xs(i); return [x, edgeY(x), (j ? -1 : 1) * halfT(1, x), 0, 1]; }, false, 1);          // edge
    patch(1, M, (i, j) => pt(N, j, i ? -1 : 1), true, 1);                                                                  // point
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  function tangGeo() {
    const s = new THREE.Shape();
    s.moveTo(X0 + 0.3, 0.52);
    s.lineTo(X0 - 0.12, 0.52);
    let x = X0 - 0.12;
    for (let k = 0; k < 9; k++) { s.lineTo(x - 0.045, 0.47); s.lineTo(x - 0.09, 0.52); x -= 0.1; }
    s.lineTo(-0.15, 0.52);
    s.quadraticCurveTo(-1.28, 0.53, -1.34, 0.32);
    s.quadraticCurveTo(-1.36, 0.08, -1.02, 0.02);
    s.quadraticCurveTo(-0.6, -0.02, -0.4, -0.22);
    s.quadraticCurveTo(-0.2, -0.4, 0.12, -0.38);
    x = 0.95; s.lineTo(x, -0.38);
    for (let k = 0; k < 6; k++) { s.lineTo(x + 0.045, -0.33); s.lineTo(x + 0.09, -0.38); x += 0.1; }
    s.lineTo(X0 - 0.05, -0.36);
    s.lineTo(X0 + 0.3, -0.34);
    s.closePath();
    const hole = new THREE.Path(); hole.absarc(0, 0, 0.07, 0, Math.PI * 2, true); s.holes.push(hole);
    const g = new THREE.ExtrudeGeometry(s, { depth: 2 * T - 0.08, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 4, curveSegments: 24 });
    g.translate(0, 0, -(T - 0.04));
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) + 1.45) / 3.8, (p.getY(i) + 0.5) / 1.1);
    g.computeVertexNormals();
    return g;
  }
  // slim horn scales, gently swelling in the middle
  const SX0 = 0.8, SX1 = -10.7, CY = 0.46;
  function scaleGeo(depth) {
    const pts = [], n = 100;
    const hh = t => (0.7 + 0.16 * Math.sin(Math.PI * Math.pow(t, 0.85)) + 0.05 * t) * Math.pow(1 - Math.pow(Math.abs(2 * t - 1), 7), 1 / 7);
    for (let i = 0; i <= n; i++) { const t = i / n; pts.push(new THREE.Vector2(lerp(SX0, SX1, t), CY + hh(t))); }
    for (let i = n; i >= 0; i--) { const t = i / n; pts.push(new THREE.Vector2(lerp(SX0, SX1, t), CY - hh(t) * 0.98)); }
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts), { depth, bevelEnabled: true, bevelThickness: 0.09, bevelSize: 0.12, bevelSegments: 8, curveSegments: 8 });
    const p = g.attributes.position, uv = g.attributes.uv;
    for (let i = 0; i < p.count; i++) uv.setXY(i, (p.getX(i) - SX1) / (SX0 - SX1), (p.getY(i) - CY + 1.1) / 2.2);
    g.computeVertexNormals();
    return g;
  }

  await yieldNow();
  // ---------- assemble the razor (local: x along razor, z = thickness) ----------
  const razor = new THREE.Group(), handle = new THREE.Group(), blade = new THREE.Group();
  razor.add(blade, handle);
  const bladeMesh = new THREE.Mesh(bladeGeo(), [bladeMat, polishMat]);
  const tangMesh = new THREE.Mesh(tangGeo(), tangMat);
  blade.add(bladeMesh, tangMesh);
  const SD = 0.1, GAP = T + 0.04, BV = 0.09;
  const front = new THREE.Mesh(scaleGeo(SD), hornMat); front.position.z = GAP + BV;
  const back = new THREE.Mesh(scaleGeo(SD), hornMat); back.position.z = -(GAP + BV + SD);
  handle.add(front, back);
  const wedge = new THREE.Mesh(new RoundedBoxGeometry(1.2, 1.2, 2 * GAP + 0.02, 2, 0.05), wedgeMat);
  wedge.position.set(SX1 + 0.85, CY, 0); handle.add(wedge);
  const outer = GAP + BV + SD + BV;
  function pin(x, y, r) {
    const g = new THREE.Group();
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.55, r * 0.55, outer * 2 + 0.02, 20), brassMat);
    rod.rotation.x = Math.PI / 2; g.add(rod);
    for (const sgn of [1, -1]) {
      const collar = new THREE.Mesh(new THREE.CylinderGeometry(r * 1.55, r * 1.62, 0.035, 36), brassMat);
      collar.rotation.x = Math.PI / 2; collar.position.z = sgn * (outer + 0.005); g.add(collar);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(r, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), brassMat);
      dome.rotation.x = sgn * Math.PI / 2; dome.scale.set(1, 0.45, 1); dome.position.z = sgn * (outer + 0.022); g.add(dome);
    }
    g.position.set(x, y, 0);
    return g;
  }
  handle.add(pin(0, 0, 0.13), pin(SX1 + 0.6, CY, 0.11), pin(-5.4, CY, 0.08));
  razor.traverse(o => { if (o.isMesh) o.castShadow = true; });

  // lay it flat, blade face up, edge toward the viewer
  const lay = new THREE.Group();
  lay.rotation.x = -Math.PI / 2;
  lay.add(razor);

  await yieldNow();

  // ---------- chamfered stone: a slab built from an extruded outline with a flat 45° bevel ----------
  function chamferSlab(L, W, H, ch) {
    const sh = new THREE.Shape();
    sh.moveTo(-L / 2, -W / 2); sh.lineTo(L / 2, -W / 2); sh.lineTo(L / 2, W / 2); sh.lineTo(-L / 2, W / 2); sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: H - 2 * ch, bevelEnabled: true, bevelThickness: ch, bevelSize: ch, bevelSegments: 1, steps: 1 });
    g.rotateX(-Math.PI / 2);
    g.translate(0, ch, 0);
    // planar UVs from above, side faces get the strata along the length
    const p = g.attributes.position, uv = g.attributes.uv, n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      if (Math.abs(n.getY(i)) > 0.5) uv.setXY(i, x / L + 0.5, z / W + 0.5);
      else uv.setXY(i, x / L + 0.5 + z * 0.013, y / H * 0.25);
    }
    return g;
  }
  // pitted, speckled stone (baked): the same picture serves as colour and bump
  function stoneMaps(im) {
    const map = imgTex(im, true), bump = imgTex(im, false);
    return { map, bump };
  }

  // foreground slate ledge (the ground everything rests on)
  const LEDGE_H = 1.6;
  const ledge = new THREE.Mesh(chamferSlab(34, 24, LEDGE_H, 0.22), ledgeMat);
  ledge.position.set(0, -LEDGE_H, -3.5);
  ledge.receiveShadow = true;

  // two-layer hone behind the razor: slate base, blue-grey honing face, both chamfered
  const HL = 12.5, HW = 3.8, HB = 1.0, HT = 0.36;
  const honeBase = new THREE.Mesh(chamferSlab(HL, HW, HB, 0.1), honeBaseMat);
  const honeTop = new THREE.Mesh(chamferSlab(HL - 0.2, HW - 0.2, HT, 0.07), honeTopMat);
  honeTop.position.y = HB - 0.005;
  honeBase.castShadow = honeBase.receiveShadow = honeTop.receiveShadow = honeTop.castShadow = true;
  const hone = new THREE.Group(); hone.add(honeBase, honeTop);
  hone.position.set(1.2, 0, -3.1);
  hone.rotation.y = 0.1;

  // the razor lies flat on the ledge, resting on its horn scales, in front of the hone
  const seat = new THREE.Group();
  seat.add(lay);
  seat.position.set(0, outer + 0.115, 1.2);
  seat.rotation.y = -0.03;
  lay.position.x = -(X1 + SX1) / 2;

  await precompiled;
  for (const o of [...proxy.children]) if (o.isLight) scene.add(o);
  pg.dispose();
  const world = new THREE.Group();
  world.add(ledge, hone, seat);
  scene.add(world);
  await yieldNow();

  // ---------- framing ----------
  const box = new THREE.Box3(), ctr = new THREE.Vector3(), size = { w: env.w, h: env.h };
  function frame(draw = true) {
    const w = size.w || 1, h = size.h || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const narrow = w / h < 1.3;
    world.rotation.y = narrow ? -0.36 : -0.3;
    const keep = handle.rotation.z; handle.rotation.z = 0;
    world.updateMatrixWorld(true);
    box.makeEmpty().expandByObject(hone).expandByObject(seat);
    handle.rotation.z = keep;
    box.getCenter(ctr);
    const corners = [];
    for (let i = 0; i < 8; i++) corners.push(new THREE.Vector3(i & 1 ? box.max.x : box.min.x, i & 2 ? box.max.y : box.min.y, i & 4 ? box.max.z : box.min.z));
    const elev = narrow ? 1.08 : 1.0;                        // camera looks down onto the stone
    const fillW = narrow ? 0.96 : 0.82, fillH = 0.84;
    let d = 40, ox = 0, oy = 0;
    const place = () => {
      camera.position.set(ctr.x + ox, ctr.y + oy + Math.sin(elev) * d, ctr.z + Math.cos(elev) * d);
      camera.lookAt(ctr.x + ox, ctr.y + oy, ctr.z);
      camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    };
    for (let it = 0; it < 5; it++) {
      place();
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9;
      for (const c of corners) { const p = c.clone().project(camera); x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); y0 = Math.min(y0, p.y); y1 = Math.max(y1, p.y); }
      const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      ox += ((x0 + x1) / 2) * tan * camera.aspect * d;
      oy += ((y0 + y1) / 2) * tan * d;
      d *= Math.max((x1 - x0) / (2 * fillW), (y1 - y0) / (2 * fillH));
    }
    place();
    if (draw) render();
  }

  // ---------- motion ----------
  const easeIO = t => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const SHUT = 1.9, OPEN = 0;                     // handle angle about the pivot pin
  let opening = reduce ? 1 : 0, target = 1, tm = 0, sweepT = reduce ? 0.45 : 0, awake = 0, delay = 0.5;
  handle.rotation.z = reduce ? OPEN : SHUT;
  function pose() {
    // glint travels from heel to point along the blade
    const p = new THREE.Vector3(lerp(X0, X1, clamp(sweepT, 0, 1)), -0.6, 2.4);
    razor.localToWorld(p);
    glint.position.copy(p);
    glint.intensity = reduce ? 12 : 26 * Math.sin(Math.PI * clamp(sweepT, 0, 1));
    ember.intensity = 22 + (reduce ? 0 : Math.sin(tm * 2.3) * 2);
  }
  // the shadow map is redrawn only when something that casts it moved
  let shadowAt = '';
  function render() {
    const k = handle.rotation.z + '|' + world.rotation.y;
    if (k !== shadowAt) { shadowAt = k; renderer.shadowMap.needsUpdate = true; }
    renderer.render(scene, camera);
  }

  let running = false, visible = true, hidden = false, rafId = 0, live = false;
  const clock = new THREE.Clock();
  function loop() {
    if (!running) return;
    const dt = Math.min(clock.getDelta(), 1);
    tm += dt;
    if (delay > 0) delay -= dt;
    else {
      const sp = dt / 1.6;
      opening = target ? Math.min(1, opening + sp) : Math.max(0, opening - sp);
      const e = easeIO(opening);
      handle.rotation.z = lerp(SHUT, OPEN, e) + (target ? Math.sin(Math.PI * smooth(0.85, 1, opening)) * 0.03 : 0);
      if (opening >= 1 && target) sweepT += dt / 2.2;
    }
    pose(); render();
    awake -= dt;
    const settled = (target ? opening >= 1 : opening <= 0) && (sweepT >= 1 || !target);
    if (settled && awake <= 0) { stop(); return; }
    rafId = raf(loop);
  }
  function start() { if (!live || running || reduce || !visible || hidden) return; running = true; clock.getDelta(); rafId = raf(loop); }
  function stop() { running = false; caf(rafId); }
  // input wakes a fresh glint for a few seconds
  let lastWake = -10;
  function wake() {
    if (!live || reduce || !visible) return;
    if (tm - lastWake > 3 && opening >= 1 && sweepT >= 1) { sweepT = 0; lastWake = tm; }
    awake = Math.max(awake, 0.5);
    start();
  }
  function click() {
    if (!live) return;
    target = target ? 0 : 1;
    if (target) sweepT = 0;
    if (reduce) { handle.rotation.z = target ? OPEN : SHUT; render(); } else start();
  }

  // ---------- warm up: upload textures, compile every shader off the critical path ----------
  pose();
  frame(false);
  await renderer.compileAsync(scene, camera);
  await yieldNow();

  // ---------- first frame (the page fades it in over the poster, then calls go()) ----------
  // drawn inside an animation frame (an OffscreenCanvas shows what is drawn there), then let it land
  await new Promise(r => raf(() => { frame(); r(); }));
  await new Promise(r => raf(r));
  return {
    go() { if (!env.still) { live = true; start(); } },
    resize(w, h) { size.w = w; size.h = h; frame(); },
    wake, click,
    visible(v) { visible = v; visible && !hidden ? start() : stop(); },
    hidden(h) { hidden = h; hidden ? stop() : start(); },
  };
}
