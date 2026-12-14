// Three.js hero for «Флакон»: polished steel barber shears (offset handles, finger rest, fine pivot screw
// with a brass washer, mirror blades with a convex edge bevel) lying slightly open across a black barber comb,
// both resting on a folded white hot towel with a woven oxblood border stripe.
// Startup follows _kit/PERF3D.md: small steps with yields, baked textures, compileAsync, then a fade-in over the poster.
import * as THREE from 'three';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const yieldNow = () => new Promise(r => setTimeout(r));
const HERE = new URL('.', import.meta.url).href;
export const FRAME_ASPECT = 1.25; // the stage, the poster and the camera all use this aspect

// ---------- environment: dark studio with soft boxes, so the mirror steel gets real reflections ----------
function studioEnv(renderer) {
  const env = new THREE.Scene();
  env.add(new THREE.Mesh(new THREE.BoxGeometry(24, 14, 24), new THREE.MeshBasicMaterial({ color: 0x3d362f, side: THREE.BackSide })));
  // soft boxes fade out toward their ends, so the mirror steel shows gradients instead of flat white
  const gc = document.createElement('canvas'); gc.width = 2; gc.height = 64;
  const gx = gc.getContext('2d'), lg = gx.createLinearGradient(0, 0, 0, 64);
  lg.addColorStop(0, '#000'); lg.addColorStop(0.3, '#fff'); lg.addColorStop(0.55, '#fff'); lg.addColorStop(1, '#000');
  gx.fillStyle = lg; gx.fillRect(0, 0, 2, 64);
  const fade = new THREE.CanvasTexture(gc);
  const panel = (w, h, pos, look, c) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(...c), map: fade, side: THREE.DoubleSide }));
    m.position.set(...pos); m.lookAt(...look); env.add(m);
  };
  panel(14, 2.4, [0, 6.1, -5.75], [0, 0, 0], [3.0, 2.85, 2.6]);  // big soft box behind, low: the far end of the steel catches it, the near end falls dark
  panel(14, 2.6, [0, 7.6, 1.2], [0, 0, 0], [1.3, 1.25, 1.2]);  // dimmer ceiling box: the near steel gets a soft grey, not black
  panel(1.2, 7, [-8, 2.5, 2], [0, 0, 0], [5.2, 4.4, 3.4]);     // warm strip, left
  panel(0.9, 7, [8, 2.2, -1], [0, 0, 0], [2.4, 2.8, 3.2]);     // cool strip, right
  panel(10, 2, [0, -3, 6], [0, 0, 0], [0.55, 0.45, 0.36]);     // dim warm bounce from the wooden counter, front
  const pm = new THREE.PMREMGenerator(renderer);
  const rt = pm.fromScene(env, 0.035);
  pm.dispose();
  env.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  fade.dispose();
  return rt.texture;
}

// ---------- towel: a folded stack, cross-section extruded across its width ----------
function towelGeometry(W, D, H) {
  // cross-section (s = depth, front = +s, y = up): three stacked layer edges at the front, a rounded fold at the back
  const raw = [];
  const arc = (cx, cy, r, a0, a1, n) => { for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; raw.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } };
  const r = H / 6, off = [0, 0.028, 0.008], fr = H / 2;
  raw.push([0, 0.003]);
  raw.push([D / 2 - r - 0.02, 0.003]);
  for (let i = 0; i < 3; i++) {
    const sc = D / 2 - r - off[i];
    arc(sc, H * (2 * i + 1) / 6, r * 1.02, -Math.PI / 2 + (i ? 0.5 : 0), Math.PI / 2 - (i < 2 ? 0.5 : 0), 9);
    if (i < 2) raw.push([D / 2 - r - Math.max(off[i], off[i + 1]) - 0.006, H * (i + 1) / 3]); // groove between layers
  }
  for (let i = 1; i < 14; i++) raw.push([D / 2 - r - off[2] - (D - r - off[2] - fr) * i / 14, H]);
  arc(-D / 2 + fr, fr, fr, Math.PI / 2, Math.PI * 1.5, 16);          // back fold
  for (let i = 1; i < 6; i++) raw.push([-D / 2 + fr + (D / 2 - fr) * i / 6, 0.003]);
  const shape = new THREE.Shape(raw.map(p => new THREE.Vector2(p[0], p[1])));
  const g = new THREE.ExtrudeGeometry(shape, { depth: W, steps: 56, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.02, bevelOffset: -0.02, bevelSegments: 4, curveSegments: 6 });
  g.deleteAttribute('uv'); g.deleteAttribute('normal');
  const m = mergeVertices(g, 1e-5); g.dispose();
  m.translate(0, 0, -W / 2);
  // arc length along the cross-section for the v coordinate
  const cum = [0]; for (let i = 1; i < raw.length; i++) cum.push(cum[i - 1] + Math.hypot(raw[i][0] - raw[i - 1][0], raw[i][1] - raw[i - 1][1]));
  const pos = m.attributes.position, uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    let s = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    let best = 1e9, bv = 0;
    for (let k = 0; k < raw.length; k++) { const d = (raw[k][0] - s) ** 2 + (raw[k][1] - y) ** 2; if (d < best) { best = d; bv = cum[k]; } }
    uv[i * 2] = (z + W / 2 + 0.04) / (W + 0.08); uv[i * 2 + 1] = bv / 0.9;
    // soft cloth: the top puffs a little and settles toward the ends, a shallow crease where it was folded,
    // the layer edges at the front wander slightly, each layer its own way
    const u = z / (W / 2), top = Math.max(0, (y - H * 0.6) / (H * 0.4));
    y += top * (0.014 * (1 - u * u) + 0.003 * Math.sin(z * 7.3 + 1) - 0.011 * Math.exp(-(((s + 0.12) / 0.05) ** 2)));
    y -= top * 0.03 * Math.max(0, Math.abs(u) - 0.8) / 0.2;
    if (s > D / 2 - 2 * r) { const L = Math.floor(Math.min(2.99, y / (H / 3))); s += 0.007 * Math.sin(z * (3.1 + L) + L * 2.1) + 0.004 * Math.sin(z * 9.7 + L); }
    pos.setXYZ(i, s, y, z);
  }
  m.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  m.rotateY(-Math.PI / 2); // depth -> world z, width -> world x
  m.computeVertexNormals();
  return m;
}

// ---------- comb: one flat outline with coarse and fine teeth ----------
function combGeometry(L, Wd, T) {
  const s = new THREE.Shape();
  const root = Wd * 0.66, end = 0.035;
  s.moveTo(0.02, 0);
  let x = end;
  s.lineTo(end, 0.0);
  const teeth = (to, tw, gap, tip) => {
    while (x + tw + gap < to) {
      s.lineTo(x, root); s.lineTo(x + gap, root);
      const a = x + gap; s.lineTo(a + tw * 0.1, tip + 0.012); s.quadraticCurveTo(a + tw / 2, tip - 0.004, a + tw * 0.9, tip + 0.012);
      x = a + tw;
    }
  };
  teeth(L * 0.5, 0.028, 0.024, 0.0);        // coarse half: wide teeth, wide gaps, full length
  teeth(L - end, 0.0095, 0.0075, 0.03);     // fine half: thin, close teeth, a little shorter
  s.lineTo(x, root); s.lineTo(L - end, root);
  s.lineTo(L - end, 0.02); s.quadraticCurveTo(L - 0.004, 0.02, L, root * 0.6);
  s.lineTo(L, Wd - 0.03); s.quadraticCurveTo(L, Wd, L - 0.04, Wd);
  s.lineTo(0.04, Wd); s.quadraticCurveTo(0, Wd, 0, Wd - 0.03);
  s.lineTo(0, root * 0.6); s.quadraticCurveTo(0.004, 0.02, 0.02, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: T, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.003, bevelOffset: -0.003, bevelSegments: 2, curveSegments: 4 });
  g.translate(-L / 2, -Wd / 2, 0);
  return g;
}

// ---------- shears: built in the "upper half" frame: pivot at 0, blade along +x, inner face at z = 0 ----------
const BLADE_L = 0.84;
const edgeY = x => -0.042 * (1 - x / BLADE_L);
const spineY = x => { const t = Math.min(1, x / BLADE_L); return 0.074 * Math.pow(Math.max(0, 1 - Math.pow(t, 1.8)), 0.72) + 0.002; };
const thick = x => 0.033 * (1 - 0.6 * Math.min(1, x / BLADE_L)) + 0.004;

function bladeGeometry() {
  // lofted blade: flat inner face, rounded spine, convex bevel on the outer face down to a fine cutting edge
  const NX = 56, prof = [];
  const x0 = 0.02;
  const ring = x => {
    const ye = edgeY(x), ys = spineY(x), T = thick(x), w = ys - ye, rs = Math.min(T * 0.5, w * 0.3);
    const p = [];
    p.push([ye, 0]); p.push([ye, 0]);                                       // sharp edge (duplicated: crisp normal)
    for (let i = 1; i <= 4; i++) p.push([ye + (w - rs) * i / 4, 0]);         // flat inner face
    for (let i = 1; i <= 6; i++) { const a = -Math.PI / 2 + Math.PI * i / 6; p.push([ys - rs + rs * Math.cos(a), T / 2 + (T / 2) * Math.sin(a)]); } // rounded spine
    const n = 16;
    for (let i = 1; i <= n; i++) {                                             // outer face: plateau, then the convex bevel
      const u = i / n, yy = ys - rs - (w - rs) * u;
      const sb = Math.max(0, (u - 0.42) / 0.58), g = 0.14 + 0.86 * (1 - Math.pow(sb, 1.7));
      p.push([yy, T * g]);
    }
    p.push([ye, T * 0.14]);                                                    // tiny edge land
    return p;
  };
  const pos = [], idx = [];
  let per = 0;
  for (let i = 0; i <= NX; i++) {
    const x = x0 + (BLADE_L - 0.004 - x0) * Math.pow(i / NX, 0.9);
    const r = ring(x); per = r.length;
    r.forEach(([y, z]) => pos.push(x, y, z));
  }
  for (let i = 0; i < NX; i++) for (let k = 0; k < per - 1; k++) {
    const a = i * per + k, b = a + 1, c = a + per, d = c + 1;
    idx.push(a, c, b, b, c, d);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setIndex(idx); g.computeVertexNormals();
  return g;
}

function handleShape(o) {
  // boss round the pivot + shank + ring, as one outline; ring hole as a hole
  const pts = [], B = 0.074;
  const arc = (cx, cy, rx, ry, a0, a1, n) => { for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push(new THREE.Vector2(cx + rx * Math.cos(a), cy + ry * Math.sin(a))); } };
  const q = (p0, c, p1, n) => { for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t; pts.push(new THREE.Vector2(u * u * p0[0] + 2 * u * t * c[0] + t * t * p1[0], u * u * p0[1] + 2 * u * t * c[1] + t * t * p1[1])); } };
  const [cx, cy] = o.c, [rx, ry] = o.ro, rad = Math.PI / 180;
  const a1 = o.join[0] * rad, a2 = o.join[1] * rad;
  arc(0, 0, B, B, -65 * rad, 208 * rad, 30);                              // boss, over the blade side
  const pB = [B * Math.cos(208 * rad), B * Math.sin(208 * rad)];
  const pR1 = [cx + rx * Math.cos(a1), cy + ry * Math.sin(a1)];
  q(pB, o.ctl1, pR1, 14);                                                 // shank, outer edge
  arc(cx, cy, rx, ry, a1, a2, 40);                                        // ring, far side
  const pR2 = [cx + rx * Math.cos(a2), cy + ry * Math.sin(a2)];
  const pE = [B * Math.cos(-65 * rad), B * Math.sin(-65 * rad)];
  q(pR2, o.ctl2, pE, 14);                                                 // shank, inner edge back to the boss
  pts.pop();
  const s = new THREE.Shape(pts);
  const h = new THREE.Path(); h.absellipse(cx, cy, o.ri[0], o.ri[1], 0, Math.PI * 2, true);
  s.holes.push(h);
  return s;
}

function halfGeometry(o) {
  const T = 0.036;
  const hs = handleShape(o);
  const eg = new THREE.ExtrudeGeometry(hs, { depth: T - 0.02, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.011, bevelOffset: -0.011, bevelSegments: 4, curveSegments: 24 });
  // smooth shading across the rounded edges (the bevel meets the flat faces tangentially), no faceted glints
  eg.deleteAttribute('normal'); eg.deleteAttribute('uv');
  const hg = mergeVertices(eg, 1e-6); eg.dispose();
  hg.computeVertexNormals();
  hg.translate(0, 0, 0.01);
  const parts = { handle: hg, blade: bladeGeometry() };
  if (o.tang) {
    // finger rest: a tapered, slightly flattened steel hook from the outer side of the ring, curling back, ball at the tip
    const [cx, cy] = o.c, [rx, ry] = o.ro, a0 = 262 * Math.PI / 180;
    const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(cx + rx * 0.8 * Math.cos(a0), cy + ry * 0.8 * Math.sin(a0), 0.015),
      new THREE.Vector3(cx - 0.02, cy - 0.25, 0.015), new THREE.Vector3(cx - 0.16, cy - 0.275, 0.015));
    const TS = 40, RS = 14, tg = new THREE.TubeGeometry(curve, TS, 1, RS, false), tp = tg.attributes.position;
    const c = new THREE.Vector3(), v = new THREE.Vector3();
    for (let i = 0; i < tp.count; i++) {
      const t = Math.floor(i / (RS + 1)) / TS; curve.getPointAt(t, c);
      v.fromBufferAttribute(tp, i).sub(c);
      const r = 0.025 - 0.012 * t; v.x *= r; v.y *= r; v.z *= r * 0.6;
      tp.setXYZ(i, c.x + v.x, c.y + v.y, c.z + v.z);
    }
    tg.computeVertexNormals();
    parts.tang = tg;
    parts.tangTip = [cx - 0.16, cy - 0.275];
  }
  return parts;
}

// ---------- mount ----------
export async function mountScissors(stage, opt) {
  const { canvas, gl, poster, bake } = opt;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: true, alpha: true, premultipliedAlpha: true });
  const prCap = 1.5; // phones too: the scene is usually still there, and 1.25 looked more jagged than the poster
  renderer.setPixelRatio(bake ? 1 : Math.min(window.devicePixelRatio || 1, prCap));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.22;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 0);
  await yieldNow();

  // textures (baked files)
  const loader = new THREE.TextureLoader();
  const [towelTex, shadowTex] = await Promise.all([loader.loadAsync(HERE + 'tex-towel.webp'), loader.loadAsync(HERE + 'tex-shadow.webp')]);
  towelTex.colorSpace = THREE.SRGBColorSpace; towelTex.wrapS = THREE.ClampToEdgeWrapping; towelTex.wrapT = THREE.RepeatWrapping;
  towelTex.anisotropy = 4;
  await yieldNow();

  const scene = new THREE.Scene();
  scene.environment = studioEnv(renderer);
  await yieldNow();

  const camera = new THREE.PerspectiveCamera(22, FRAME_ASPECT, 0.5, 30);
  const world = new THREE.Group(); scene.add(world);

  // lights travel with the turning group, so the shadows stay put and only the reflections move
  const key = new THREE.DirectionalLight(0xfff0dc, 2.2);
  key.position.set(-1.6, 4.2, 1.8); key.castShadow = true;
  key.shadow.mapSize.set(512, 512); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.01;
  Object.assign(key.shadow.camera, { left: -1.5, right: 1.5, top: 1.3, bottom: -1.3, near: 1, far: 9 });
  world.add(key, key.target);
  const fill = new THREE.DirectionalLight(0xdfe8ff, 0.45); fill.position.set(2.5, 2, 2.5); world.add(fill);
  scene.add(new THREE.HemisphereLight(0xfff6ea, 0x3a2416, 0.35));

  // towel
  const TW = 1.95, TD = 1.3, TH = 0.22;
  const towel = new THREE.Mesh(towelGeometry(TW, TD, TH), new THREE.MeshStandardMaterial({
    map: towelTex, bumpMap: towelTex, bumpScale: 2.2, roughness: 0.96, metalness: 0, envMapIntensity: 0.75, color: 0xfaf8f3 }));
  towel.receiveShadow = true; towel.castShadow = false;
  world.add(towel);
  // baked soft contact shadow on the counter
  const cs = new THREE.Mesh(new THREE.PlaneGeometry(TW * 1.32, TD * 1.5), new THREE.MeshBasicMaterial({ color: 0x150a04, alphaMap: shadowTex, transparent: true, opacity: 0.75, depthWrite: false }));
  cs.rotation.x = -Math.PI / 2; cs.position.set(0.04, 0.001, 0.08); world.add(cs);
  await yieldNow();

  // comb
  const combMat = new THREE.MeshStandardMaterial({ color: 0x0b0b0c, roughness: 0.3, metalness: 0, envMapIntensity: 0.7 }); // same program as the steel
  const CT = 0.026;
  const comb = new THREE.Mesh(combGeometry(1.72, 0.29, CT), combMat);
  comb.rotation.x = -Math.PI / 2; // lies flat, thickness up
  const combG = new THREE.Group(); combG.add(comb);
  combG.position.set(0.2, TH + 0.004, -0.06); combG.rotation.y = -0.55;
  comb.castShadow = comb.receiveShadow = true;
  world.add(combG);
  await yieldNow();

  // shears
  const steel = new THREE.MeshStandardMaterial({ color: 0xeceef1, metalness: 1, roughness: 0.075, envMapIntensity: 1.25 });
  const steelSatin = new THREE.MeshStandardMaterial({ color: 0xe4e6e9, metalness: 1, roughness: 0.16, envMapIntensity: 1.2 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xd9a74e, metalness: 1, roughness: 0.24, envMapIntensity: 1.3 });
  const mkHalf = o => {
    const p = halfGeometry(o), g = new THREE.Group();
    const add = (geo, mat) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; g.add(m); return m; };
    add(p.handle, steel); add(p.blade, steel);
    if (p.tang) {
      add(p.tang, steelSatin);
      const ball = add(new THREE.SphereGeometry(0.019, 20, 14), steel); ball.position.set(p.tangTip[0], p.tangTip[1], 0.015); ball.scale.z = 0.75;
    }
    return g;
  };
  // upper half: thumb ring (shorter shank); lower half: larger finger ring further back + finger rest (offset handles)
  const upper = mkHalf({ c: [-0.6, -0.155], ro: [0.132, 0.112], ri: [0.094, 0.077], join: [74, 322], ctl1: [-0.3, -0.075], ctl2: [-0.27, -0.125] });
  const lowerIn = mkHalf({ c: [-0.79, -0.165], ro: [0.158, 0.126], ri: [0.117, 0.088], join: [70, 328], ctl1: [-0.36, -0.07], ctl2: [-0.34, -0.13], tang: true });
  const lower = new THREE.Group(); lowerIn.rotation.x = Math.PI; lower.add(lowerIn); // turned over: inner faces meet at z = 0
  upper.position.z = 0.0008; lower.position.z = -0.0008;
  // pivot screw: brass washer + domed slotted screw head
  const pivot = new THREE.Group();
  const washer = new THREE.Mesh(new THREE.CylinderGeometry(0.043, 0.043, 0.006, 40, 1), brass); washer.rotation.x = Math.PI / 2; washer.position.z = 0.0395;
  const head = new THREE.Mesh(new THREE.LatheGeometry([[0.029, 0], [0.0285, 0.006], [0.024, 0.012], [0.014, 0.0155], [0, 0.016]].map(p => new THREE.Vector2(p[0], p[1])), 32), steel);
  head.rotation.x = Math.PI / 2; head.position.z = 0.0425;
  const slot = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.0055, 0.01), new THREE.MeshStandardMaterial({ color: 0x1a1a1c, metalness: 0.6, roughness: 0.5 }));
  slot.position.z = 0.0425 + 0.0145; slot.rotation.z = 0.5;
  [washer, head].forEach(m => { m.castShadow = true; });
  pivot.add(washer, head, slot);
  const shears = new THREE.Group(); shears.add(lower, upper, pivot);
  // lay it flat (local z -> up), resting across the comb: lower half on the comb, rings on the towel
  const shearsLay = new THREE.Group(); shears.rotation.x = -Math.PI / 2; shearsLay.add(shears);
  shearsLay.rotation.z = 0.04;         // blades lifted onto the comb, rings down on the cotton
  const shearsYaw = new THREE.Group(); shearsYaw.add(shearsLay);
  shearsYaw.position.set(-0.02, TH + 0.066, 0.17); shearsYaw.rotation.y = 0.4;
  world.add(shearsYaw);
  await yieldNow();

  // pose
  const REST = 0.2; // total opening (rad) at rest; the poster is this pose
  const setOpen = a => { upper.rotation.z = a / 2; lower.rotation.z = -a / 2; };
  setOpen(REST);
  const BASE_YAW = -0.5;
  world.rotation.y = BASE_YAW;

  // camera: fixed framing in a 5:4 frame (the stage is always 5:4, so the poster matches every viewport)
  const fitCam = () => {
    const el = 0.96, dist = 6.15;
    camera.position.set(0, Math.sin(el) * dist + 0.05, Math.cos(el) * dist);
    camera.lookAt(0, 0.1, -0.02);
    camera.updateProjectionMatrix();
  };
  fitCam();
  const size = () => {
    const W = bake ? bake.w : stage.clientWidth, H = bake ? bake.h : stage.clientHeight;
    if (!W || !H) return;
    renderer.setSize(W, H, false);
  };
  size();

  // compile every program and upload the texture, then let the GPU finish that work in the background
  // (fence polled between tasks) so the first frame does not freeze the page
  const gpuIdle = async maxMs => {
    const t0 = performance.now();
    if (typeof WebGL2RenderingContext === 'undefined' || !(gl instanceof WebGL2RenderingContext)) { await new Promise(r => setTimeout(r, 150)); return 0; }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush();
    while (gl.getSyncParameter(sync, gl.SYNC_STATUS) !== gl.SIGNALED && performance.now() - t0 < maxMs) await new Promise(r => setTimeout(r, 12));
    gl.deleteSync(sync);
    return performance.now() - t0;
  };
  renderer.initTexture(towelTex); renderer.initTexture(shadowTex);
  await renderer.compileAsync(scene, camera);
  await gpuIdle(10000);
  renderer.render(scene, camera);           // first frame (also builds the shadow map)
  await gpuIdle(10000);
  if (bake) { renderer.render(scene, camera); return { renderer, scene, camera }; }
  // a second identical frame measures what one frame really costs this GPU: if it is slow (software rendering,
  // weak GPU), the scene stays still (no animation loop) instead of making the page stutter
  renderer.shadowMap.autoUpdate = false;
  renderer.render(scene, camera);
  const frameMs = await gpuIdle(3000);
  const still = reduce || frameMs > 45;

  // ---- live: fade in over the poster, then a calm intro: the shears open and close a little, the scene turns slightly
  let visible = true, raf = 0, last = 0, idleAt = 0, t = 0, prevT = 0, introDone = false;
  const loop = now => {
    raf = 0; if (!visible || still) return;
    if (now - last >= 33) {
      t += Math.min(now - prevT, 100) / 1000; prevT = now; last = now;
      // ease-in of the turn so the first frame is exactly the poster pose
      const ramp = Math.min(1, t / 2.5), turn = Math.sin(t * 0.42) * 0.12 * ramp * ramp * (3 - 2 * ramp);
      world.rotation.y = BASE_YAW + turn;
      if (!introDone) {
        const k = Math.max(0, Math.min(1, (t - 0.5) / 2.6));
        setOpen(REST + 0.2 * Math.pow(Math.sin(Math.PI * k), 2));
        renderer.shadowMap.needsUpdate = true; // the light turns with the group: only the opening shears change the shadows
        if (k >= 1) { introDone = true; setOpen(REST); }
      }
      renderer.render(scene, camera);
    }
    if (now < idleAt) raf = requestAnimationFrame(loop);
  };
  const wake = () => {
    idleAt = performance.now() + 6500;
    if (visible && !raf && !still) { prevT = performance.now(); raf = requestAnimationFrame(loop); }
  };
  let lastW = stage.clientWidth, lastH = stage.clientHeight;
  new ResizeObserver(() => {
    if (stage.clientWidth === lastW && stage.clientHeight === lastH) return;
    lastW = stage.clientWidth; lastH = stage.clientHeight;
    size(); if (!raf) renderer.render(scene, camera);
  }).observe(stage);
  new IntersectionObserver(e => { visible = e[0].isIntersecting; if (visible) wake(); }, { rootMargin: '80px' }).observe(stage);
  ['scroll', 'pointermove', 'touchstart'].forEach(ev => addEventListener(ev, wake, { passive: true }));

  canvas.style.opacity = '1';
  document.documentElement.dataset.three = 'ready';
  if (poster) setTimeout(() => { poster.style.visibility = 'hidden'; }, 480);
  if (!still) setTimeout(wake, 450); // start moving once the fade is over
  return true;
}
