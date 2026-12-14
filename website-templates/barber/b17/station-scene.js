// «Комета» — mid-century barber station (teak console, round swivel mirror, chrome tools).
// The scene builder. It runs in a module worker on an OffscreenCanvas where the browser can
// (see station-worker.js), otherwise on the main thread; station.js mounts it over the poster.
// No DOM access here. The teak, veneer, mirror-reflection, bristle and contact-shadow textures that
// used to be drawn pixel by pixel on load are baked once into small tex-*.webp files next to this script.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const SHADOW = 512;
const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.160.0/';
const yieldNow = () => new Promise(r => setTimeout(r));
const raf = self.requestAnimationFrame ? f => self.requestAnimationFrame(f) : f => setTimeout(() => f(performance.now()), 16);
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
// same settings the old CanvasTextures had (sRGB colour, repeat, anisotropy 8)
function tex(im, rx = 1, ry = 1, repeat = true) {
  const t = new THREE.Texture(im);
  t.flipY = false;                  // the bitmap is already flipped
  t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); }
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

/* ---------- shapes ---------- */
function roundRect(w, d, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -d / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + d - r); s.quadraticCurveTo(x + w, y + d, x + w - r, y + d);
  s.lineTo(x + r, y + d); s.quadraticCurveTo(x, y + d, x, y + d - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
function combShape(len, h, teeth) {
  const s = new THREE.Shape();
  const spine = h * 0.34, tw = len / (teeth * 2);
  s.moveTo(0, 0); s.lineTo(len, 0); s.lineTo(len, spine + h * 0.08);
  for (let i = teeth - 1; i >= 0; i--) {
    const x0 = i * 2 * tw + tw * 0.5;
    const th = i < teeth / 2 ? h : h * 0.82;
    s.lineTo(x0 + tw * 1.25, spine); s.lineTo(x0 + tw * 1.1, th); s.lineTo(x0 + tw * 0.5, th); s.lineTo(x0 + tw * 0.4, spine);
  }
  s.lineTo(0, spine + h * 0.08); s.lineTo(0, 0);
  return s;
}


// Startup is split into small steps with a yield between them:
// renderer -> baked textures -> environment -> materials + geometry -> compileAsync -> first frame.
// env: { canvas, w, h, dpr, small, reduce, base (folder URL of the textures), still }
// Returns a small controller the page drives (resize / pointer / wake / visibility), or false.
export async function buildStation(env) {
  const { canvas, small } = env;
  const reduced = !!env.reduce;
  const names = ['tex-teak', 'tex-teak-dark', 'tex-veneer-mustard', 'tex-veneer-teal', 'tex-mirror', 'tex-bristle', 'tex-contact'];
  const imgs = Promise.all(names.map(n => loadBitmap(env.base + n + '.webp')));
  imgs.catch(() => {});
  const hdr = fetch(env.base + 'env-room-hdr.txt').then(r => r.text()).then(t => Uint8Array.from(atob(t.trim()), c => c.charCodeAt(0)).buffer) /* host refuses .hdr uploads: same bytes as base64 text */;
  hdr.catch(() => {});
  // ask for the context first (same attributes three.js would use): no context -> quietly give up
  const attrs = { alpha: true, depth: true, stencil: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: 'high-performance' };
  let gl = null;
  try { gl = canvas.getContext('webgl2', attrs) || canvas.getContext('webgl', attrs); } catch (e) { gl = null; }
  if (!gl) return false;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
  catch (e) { return false; }
  renderer.setPixelRatio(Math.min(env.dpr || 1, env.maxDpr || (small ? 1.25 : 1.5)));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate = false;   // drawn once with the first frame: the station does not move over its shadow
  const [{ RGBELoader }, { RoundedBoxGeometry }] = await Promise.all([addon('loaders/RGBELoader.js'), addon('geometries/RoundedBoxGeometry.js')]);
  const [imTeak, imTeakB, imMustard, imTeal, imMirror, imBristle, imContact] = await imgs;
  await yieldNow();

  const scene = new THREE.Scene();
  // Environment: the same RoomEnvironment, baked once into a small 128x64 HDR panorama (env-room.hdr).
  // Prefiltering that is far cheaper than rendering and blurring the room's 256 px cube on every load.
  const pmrem = new THREE.PMREMGenerator(renderer);
  const d = new RGBELoader().setDataType(THREE.HalfFloatType).parse(await hdr);
  const pano = new THREE.DataTexture(d.data, d.width, d.height, THREE.RGBAFormat, d.type);
  pano.colorSpace = THREE.LinearSRGBColorSpace; pano.minFilter = pano.magFilter = THREE.LinearFilter;
  pano.generateMipmaps = false; pano.flipY = true; pano.mapping = THREE.EquirectangularReflectionMapping; pano.needsUpdate = true;
  scene.environment = pmrem.fromEquirectangular(pano).texture;
  scene.environmentIntensity = 0.55;
  pmrem.dispose(); pano.dispose();
  await yieldNow();

  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
  const target = new THREE.Vector3(0, 0.92, 0);

  /* lights */
  const key = new THREE.DirectionalLight(0xfff0d8, 2.6);
  key.position.set(-0.9, 5.2, 1.6); key.castShadow = true;
  key.shadow.mapSize.set(SHADOW, SHADOW); key.shadow.camera.left = -2; key.shadow.camera.right = 2; key.shadow.camera.top = 2.4; key.shadow.camera.bottom = -1.2;
  key.shadow.camera.near = 1; key.shadow.camera.far = 10; key.shadow.radius = 6; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x9fe0d8, 1.1); rim.position.set(3, 2.5, -2.5); scene.add(rim);
  scene.add(new THREE.HemisphereLight(0xfff4e0, 0x6a4a30, 0.45));

  /* materials */
  const teakTex = tex(imTeak), teakTexB = tex(imTeakB);
  const teak = new THREE.MeshPhysicalMaterial({ map: teakTex, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.28 });
  const teakDark = new THREE.MeshPhysicalMaterial({ map: teakTexB, roughness: 0.5, clearcoat: 0.4, clearcoatRoughness: 0.35 });
  const laminate = new THREE.MeshPhysicalMaterial({ color: 0x17120f, roughness: 0.38, clearcoat: 0.9, clearcoatRoughness: 0.12 });
  const mustard = new THREE.MeshPhysicalMaterial({ color: 0x9c6108, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12 });
  // lacquered veneer for the door and drawer fronts: same grain as the teak, stained mustard / teal
  const mustardWood = new THREE.MeshPhysicalMaterial({ map: tex(imMustard), roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.14 });
  const tealWood = new THREE.MeshPhysicalMaterial({ map: tex(imTeal), roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.14 });
  const tealLac = new THREE.MeshPhysicalMaterial({ color: 0x0e4a48, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xf1f1ee, metalness: 1, roughness: 0.1 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xd8a64a, metalness: 1, roughness: 0.25 });
  const bakelite = new THREE.MeshPhysicalMaterial({ color: 0x170e09, roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.08 });
  const shadowInk = new THREE.MeshStandardMaterial({ color: 0x23160f, roughness: 0.9 });
  // the mirror shows a painted reflection of the night lobby (window wall, runway lights, starburst lamp);
  // its UV offset follows the camera so the "reflection" slides with parallax
  const mirrorTex = tex(imMirror, 0.78, 0.78); mirrorTex.wrapS = mirrorTex.wrapT = THREE.MirroredRepeatWrapping;
  // flagged transparent (opacity stays 1) only so it shares one shader with the contact-shadow plane
  const mirrorMat = new THREE.MeshBasicMaterial({ map: mirrorTex, color: 0xcfd6d2, transparent: true });
  const steelDark = new THREE.MeshStandardMaterial({ color: 0x9a9c9a, metalness: 1, roughness: 0.3 });
  const chromeBright = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0.85, roughness: 0.18, emissive: 0x2a2a2a });
  const cordMat = new THREE.MeshStandardMaterial({ color: 0x8a5a2b, roughness: 0.6 });
  const combMat = new THREE.MeshPhysicalMaterial({ color: 0x2b1d14, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.1 });
  const combTeal = new THREE.MeshPhysicalMaterial({ color: 0x2f8a85, roughness: 0.22, clearcoat: 1 });
  const towelMat = new THREE.MeshStandardMaterial({ color: 0xcbbd9f, roughness: 1 });
  const towelMust = new THREE.MeshStandardMaterial({ color: 0x9a6a1e, roughness: 1 });

  const station = new THREE.Group(); scene.add(station);
  const add = (geo, mat, parent = station, cast = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m; };

  /* ---------- console ---------- */
  const W = 1.62, D = 0.5, legH = 0.3, bodyH = 0.44, bodyY = legH + bodyH / 2;
  add(new RoundedBoxGeometry(W, bodyH, D, 5, 0.035), teak).position.y = bodyY;
  // plinth reveal under the body
  add(new RoundedBoxGeometry(W - 0.12, 0.03, D - 0.1, 3, 0.012), shadowInk).position.y = legH - 0.005;
  // front panels: mustard sliding doors | open shelf with towels | drawers
  const fz = D / 2 + 0.004;
  const pW = 0.5, pH = bodyH - 0.07;
  const doorL = add(new RoundedBoxGeometry(pW, pH, 0.02, 3, 0.008), mustardWood); doorL.position.set(-W / 2 + 0.06 + pW / 2, bodyY, fz);
  const doorL2 = add(new RoundedBoxGeometry(pW * 0.52, pH, 0.02, 3, 0.008), mustardWood); doorL2.position.set(-W / 2 + 0.06 + pW * 0.74, bodyY, fz + 0.018);
  // door pull: recessed brass oval
  const pull = add(new THREE.CylinderGeometry(0.018, 0.018, 0.012, 24), brass); pull.rotation.x = Math.PI / 2; pull.scale.set(1, 1, 2.4); pull.position.set(-W / 2 + 0.06 + pW * 0.52, bodyY, fz + 0.03);
  const pullB = add(new THREE.CylinderGeometry(0.018, 0.018, 0.012, 24), brass); pullB.rotation.x = Math.PI / 2; pullB.scale.set(1, 1, 2.4); pullB.position.set(-W / 2 + 0.06 + pW * 0.96, bodyY, fz + 0.012);
  // open shelf (dark recess) with folded towels
  const shelfX = -W / 2 + 0.06 + pW + 0.04 + 0.22;
  add(new THREE.BoxGeometry(0.44, pH, 0.02), shadowInk, station, false).position.set(shelfX, bodyY, fz - 0.003);
  const shelfBoard = add(new THREE.BoxGeometry(0.44, 0.018, 0.06), teakDark); shelfBoard.position.set(shelfX, bodyY - 0.01, fz + 0.01);
  for (let i = 0; i < 3; i++) {
    const t = add(new RoundedBoxGeometry(0.34, 0.045, 0.08, 4, 0.02), i === 1 ? towelMust : towelMat);
    t.position.set(shelfX + (i % 2 ? 0.01 : -0.008), bodyY - pH / 2 + 0.03 + i * 0.048, fz + 0.02);
  }
  for (let i = 0; i < 2; i++) {
    const t = add(new RoundedBoxGeometry(0.3, 0.045, 0.08, 4, 0.02), i ? towelMat : towelMust);
    t.position.set(shelfX + 0.01, bodyY + 0.022 + i * 0.048, fz + 0.02);
  }
  // drawers (teal lacquer fronts) with brass knobs
  const drX = W / 2 - 0.06 - 0.25;
  for (let i = 0; i < 2; i++) {
    const dh = pH / 2 - 0.012;
    const dr = add(new RoundedBoxGeometry(0.5, dh, 0.022, 3, 0.008), i ? teakDark : tealWood);
    dr.position.set(drX, bodyY + (i ? -1 : 1) * (dh / 2 + 0.006), fz + 0.004);
    const kn = add(new THREE.SphereGeometry(0.02, 24, 16), brass); kn.scale.z = 0.7;
    kn.position.set(drX, dr.position.y, fz + 0.03);
  }
  // splayed tapered teak legs with brass ferrules
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const leg = new THREE.Group(); station.add(leg);
    const L = legH / Math.cos(0.16);
    add(new THREE.CylinderGeometry(0.024, 0.013, L, 20), teakDark, leg).position.y = -L / 2;
    add(new THREE.CylinderGeometry(0.0135, 0.012, 0.05, 20), brass, leg).position.y = -L + 0.02;
    leg.position.set(sx * (W / 2 - 0.12), legH + 0.005, sz * (D / 2 - 0.09));
    leg.rotation.z = sx * 0.16; leg.rotation.x = -sz * 0.1;
  }
  // surfboard top: cream laminate with a teak edge
  const topY = legH + bodyH;
  const edgeGeo = new THREE.ExtrudeGeometry(roundRect(W + 0.14, D + 0.08, 0.2), { depth: 0.035, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 4, curveSegments: 24 });
  edgeGeo.rotateX(-Math.PI / 2);
  add(edgeGeo, teak).position.y = topY + 0.008;
  const lamGeo = new THREE.ExtrudeGeometry(roundRect(W + 0.1, D + 0.04, 0.18), { depth: 0.004, bevelEnabled: false, curveSegments: 24 });
  lamGeo.rotateX(-Math.PI / 2);
  add(lamGeo, laminate).position.y = topY + 0.05;
  const surf = topY + 0.054;

  /* ---------- swivel mirror ---------- */
  const post = add(new THREE.CylinderGeometry(0.02, 0.026, 0.3, 24), chrome); post.position.set(0, surf + 0.15, -D / 2 + 0.1);
  add(new THREE.CylinderGeometry(0.06, 0.07, 0.025, 32), chrome).position.set(0, surf + 0.012, -D / 2 + 0.1);
  const R = 0.42, yokeR = R + 0.07, mirrorY = surf + 0.3 + yokeR;
  // U-yoke (lower half circle)
  const yokePts = []; for (let i = 0; i <= 48; i++) { const a = Math.PI + (i / 48) * Math.PI; yokePts.push(new THREE.Vector3(Math.cos(a) * yokeR, Math.sin(a) * yokeR, 0)); }
  const yoke = add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(yokePts), 64, 0.017, 16, false), chrome);
  yoke.position.set(0, mirrorY, -D / 2 + 0.1);
  for (const sx of [-1, 1]) {
    const k = add(new THREE.CylinderGeometry(0.034, 0.034, 0.04, 28), chrome); k.rotation.z = Math.PI / 2; k.position.set(sx * (yokeR + 0.012), mirrorY, -D / 2 + 0.1);
    const cap = add(new THREE.CylinderGeometry(0.026, 0.03, 0.02, 28), mustard); cap.rotation.z = Math.PI / 2; cap.position.set(sx * (yokeR + 0.04), mirrorY, -D / 2 + 0.1);
  }
  const mirror = new THREE.Group(); mirror.position.set(0, mirrorY, -D / 2 + 0.1); station.add(mirror);
  // frame: lathe ring profile (teak) + chrome bead
  const fp = [new THREE.Vector2(R - 0.005, -0.03), new THREE.Vector2(R + 0.05, -0.03), new THREE.Vector2(R + 0.066, -0.01), new THREE.Vector2(R + 0.066, 0.012), new THREE.Vector2(R + 0.05, 0.035), new THREE.Vector2(R + 0.012, 0.04), new THREE.Vector2(R - 0.005, 0.02)];
  const frameRing = add(new THREE.LatheGeometry(fp, 96), teak, mirror); frameRing.rotation.x = Math.PI / 2;
  const bead = add(new THREE.TorusGeometry(R + 0.002, 0.008, 12, 96), chrome, mirror); bead.position.z = 0.024;
  const glass = add(new THREE.CircleGeometry(R, 96), mirrorMat, mirror, false); glass.position.z = 0.018;
  const back = add(new THREE.CircleGeometry(R + 0.05, 64), teakDark, mirror); back.position.z = -0.03; back.rotation.y = Math.PI;
  // arms joining yoke ends to the frame
  for (const sx of [-1, 1]) { const a = add(new THREE.CylinderGeometry(0.012, 0.012, 0.08, 16), chrome, mirror); a.rotation.z = Math.PI / 2; a.position.x = sx * (R + 0.08); }

  await yieldNow();

  /* ---------- tools on the counter ---------- */
  // clipper (cream bakelite body, chrome head, mustard switch, cord)
  const clipper = new THREE.Group(); station.add(clipper);
  const cp = [new THREE.Vector2(0, 0), new THREE.Vector2(0.022, 0.0), new THREE.Vector2(0.03, 0.02), new THREE.Vector2(0.036, 0.08), new THREE.Vector2(0.041, 0.16), new THREE.Vector2(0.04, 0.2), new THREE.Vector2(0.035, 0.222), new THREE.Vector2(0, 0.226)];
  // flattened, tapered housing (side profile extruded with a deep bevel -> oval section)
  const hs = new THREE.Shape();
  hs.moveTo(-0.022, 0.0); hs.quadraticCurveTo(0, -0.012, 0.022, 0.0);
  hs.bezierCurveTo(0.034, 0.07, 0.042, 0.15, 0.04, 0.215);
  hs.lineTo(-0.04, 0.215);
  hs.bezierCurveTo(-0.042, 0.15, -0.034, 0.07, -0.022, 0.0);
  const hg = new THREE.ExtrudeGeometry(hs, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 6, curveSegments: 24 });
  hg.translate(0, 0, -0.011);
  const body = add(hg, bakelite, clipper);
  const grip = add(new RoundedBoxGeometry(0.05, 0.07, 0.006, 2, 0.003), steelDark, clipper); grip.position.set(0, 0.06, -0.024);
  const head = add(new RoundedBoxGeometry(0.1, 0.036, 0.05, 3, 0.008), chrome, clipper); head.position.y = 0.232;
  const plate = add(new THREE.BoxGeometry(0.1, 0.012, 0.012), chrome, clipper); plate.position.set(0, 0.262, 0.018); // fixed blade
  const plate2 = add(new THREE.BoxGeometry(0.09, 0.01, 0.008), steelDark, clipper); plate2.position.set(0, 0.26, 0.004); // moving blade
  for (let i = 0; i < 14; i++) { const t = add(new THREE.BoxGeometry(0.0048, 0.042, 0.008), chromeBright, clipper); t.position.set(-0.0494 + i * 0.0076, 0.286, 0.018); }
  for (let i = 0; i < 13; i++) { const t = add(new THREE.BoxGeometry(0.0042, 0.026, 0.006), steelDark, clipper); t.position.set(-0.0456 + i * 0.0076, 0.276, 0.004); }
  for (const sx of [-1, 1]) { const sc = add(new THREE.CylinderGeometry(0.006, 0.006, 0.006, 16), brass, clipper); sc.rotation.x = Math.PI / 2; sc.position.set(sx * 0.03, 0.236, 0.027); }
  const sw = add(new RoundedBoxGeometry(0.022, 0.05, 0.016, 3, 0.006), mustard, clipper); sw.position.set(0, 0.12, 0.024);
  const tail = add(new THREE.CylinderGeometry(0.009, 0.014, 0.03, 20), combMat, clipper); tail.position.y = -0.014;
  clipper.rotation.z = -Math.PI / 2 + 0.25; clipper.rotation.x = Math.PI / 2 * 0.0;
  clipper.rotation.order = 'YXZ'; clipper.rotation.y = 0.35; clipper.rotation.x = -Math.PI / 2 + 0.0;
  clipper.scale.setScalar(2.05); clipper.rotation.y = -0.75; clipper.position.set(0.3, surf + 0.042, -0.15);
  // cord: curve from clipper tail over the back edge
  const tailW = new THREE.Vector3(); clipper.updateMatrixWorld(); tail.getWorldPosition(tailW);
  const cord = new THREE.CatmullRomCurve3([tailW.clone(), tailW.clone().add(new THREE.Vector3(-0.04, -0.025, -0.05)), new THREE.Vector3(0.28, surf + 0.012, -0.21), new THREE.Vector3(0.56, surf + 0.012, -0.2), new THREE.Vector3(0.78, surf + 0.012, -0.08), new THREE.Vector3(0.9, surf - 0.01, -0.02), new THREE.Vector3(0.93, surf - 0.12, 0.0), new THREE.Vector3(0.92, surf - 0.36, 0.02)]);
  add(new THREE.TubeGeometry(cord, 80, 0.009, 10, false), cordMat);

  // comb lying flat
  const combGeo = new THREE.ExtrudeGeometry(combShape(0.2, 0.05, 22), { depth: 0.006, bevelEnabled: true, bevelThickness: 0.0015, bevelSize: 0.0012, bevelSegments: 2 });
  combGeo.center(); combGeo.rotateX(-Math.PI / 2);
  const comb = add(combGeo, combMat); comb.scale.setScalar(2.0); comb.position.set(0.1, surf + 0.022, 0.15); comb.rotation.set(0.12, 0.05, 0);

  // scissors lying flat, slightly open
  const scissors = new THREE.Group(); station.add(scissors);
  const blade = new THREE.Shape(); blade.moveTo(0, -0.008); blade.quadraticCurveTo(0.09, -0.012, 0.16, 0.0); blade.quadraticCurveTo(0.09, 0.006, 0, 0.008); blade.lineTo(-0.04, 0.008); blade.lineTo(-0.04, -0.008); blade.lineTo(0, -0.008);
  const ring = new THREE.Shape(); ring.absarc(0, 0, 0.026, 0, Math.PI * 2, false); const hole = new THREE.Path(); hole.absarc(0, 0, 0.018, 0, Math.PI * 2, true); ring.holes.push(hole);
  const ex = { depth: 0.004, bevelEnabled: true, bevelThickness: 0.0012, bevelSize: 0.001, bevelSegments: 2, curveSegments: 32 };
  for (const s of [-1, 1]) {
    const half = new THREE.Group(); scissors.add(half);
    const b = add(new THREE.ExtrudeGeometry(blade, ex), chrome, half); b.position.z = s > 0 ? 0.004 : -0.001;
    const shank = add(new THREE.BoxGeometry(0.06, 0.008, 0.004), chrome, half); shank.position.set(-0.07, s * 0.008, 0.002); shank.rotation.z = s * 0.25;
    const r = add(new THREE.ExtrudeGeometry(ring, ex), s > 0 ? chrome : brass, half); r.position.set(-0.118, s * 0.026, 0.0);
    half.rotation.z = s * 0.12;
  }
  add(new THREE.CylinderGeometry(0.007, 0.007, 0.012, 16), brass, scissors).rotation.x = Math.PI / 2;
  scissors.rotation.x = -Math.PI / 2 + 0.42; scissors.rotation.z = 0.1;
  scissors.scale.setScalar(2.3); scissors.position.set(-0.36, surf + 0.03, 0.2);

  // shaving brush standing: teak handle, chrome ring, badger bristles
  const brush = new THREE.Group(); station.add(brush);
  const hp = [new THREE.Vector2(0, 0), new THREE.Vector2(0.04, 0), new THREE.Vector2(0.043, 0.008), new THREE.Vector2(0.036, 0.02), new THREE.Vector2(0.027, 0.05), new THREE.Vector2(0.028, 0.075), new THREE.Vector2(0.034, 0.09), new THREE.Vector2(0.034, 0.1), new THREE.Vector2(0, 0.1)];
  add(new THREE.LatheGeometry(hp, 48), teak, brush);
  add(new THREE.CylinderGeometry(0.0355, 0.0355, 0.012, 48), chrome, brush).position.y = 0.094;
  const bp = []; for (let i = 0; i <= 18; i++) { const t = i / 18 * 0.72; bp.push(new THREE.Vector2(0.028 + Math.sin(t * Math.PI * 0.78) * 0.024, t * 0.11)); }
  { const r0 = bp[bp.length - 1].x, y0 = bp[bp.length - 1].y; for (let i = 1; i <= 14; i++) { const a = i / 14 * Math.PI / 2; bp.push(new THREE.Vector2(Math.max(r0 * Math.cos(a), 0.0005), y0 + Math.sin(a) * 0.042)); } }
  const bristleTex = tex(imBristle); bristleTex.wrapS = bristleTex.wrapT = THREE.ClampToEdgeWrapping;
  const bristle = new THREE.MeshPhysicalMaterial({ map: bristleTex, color: 0xcfc3b0, roughness: 0.95, sheen: 0.6, sheenColor: new THREE.Color(0xfff2dd), sheenRoughness: 0.6 });
  add(new THREE.LatheGeometry(bp, 48), bristle, brush).position.y = 0.1;
  brush.scale.setScalar(1.35); brush.position.set(-0.7, surf, 0.04);

  // disinfectant jar: glass, teal liquid, chrome lid, combs inside
  const jar = new THREE.Group(); station.add(jar);
  const jr = 0.07, jh = 0.24;
  // clear glass without a transmission pass: a thin transparent shell that keeps the env reflections
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.04, metalness: 0, transparent: true, opacity: 0.08, envMapIntensity: 1.6, specularIntensity: 1, clearcoat: 1, clearcoatRoughness: 0.03, depthWrite: false, side: THREE.DoubleSide });
  const gp = [new THREE.Vector2(0, 0.002), new THREE.Vector2(jr - 0.006, 0), new THREE.Vector2(jr, 0.008), new THREE.Vector2(jr, jh - 0.01), new THREE.Vector2(jr - 0.006, jh), new THREE.Vector2(jr - 0.01, jh), new THREE.Vector2(jr - 0.006, jh - 0.012), new THREE.Vector2(jr - 0.006, 0.012), new THREE.Vector2(0, 0.01)];
  const jg = add(new THREE.LatheGeometry(gp, 64), glassMat, jar, false); jg.renderOrder = 2;
  const liquid = new THREE.MeshStandardMaterial({ color: 0x2aa6a0, roughness: 0.12, transparent: true, opacity: 0.62, depthWrite: false });
  add(new THREE.CylinderGeometry(jr - 0.009, jr - 0.009, jh * 0.68, 48), liquid, jar, false).position.y = 0.012 + jh * 0.34;
  const meniscus = add(new THREE.TorusGeometry(jr - 0.011, 0.0025, 8, 48), liquid, jar, false); meniscus.rotation.x = Math.PI / 2; meniscus.position.y = 0.012 + jh * 0.68;
  for (const [i, m] of [[0, combMat], [1, combTeal]]) {
    const cg = new THREE.ExtrudeGeometry(combShape(0.2, 0.04, 20), { depth: 0.004, bevelEnabled: false }); cg.center();
    const c = add(cg, m, jar, false); c.rotation.z = Math.PI / 2 + (i ? 0.16 : -0.1); c.rotation.y = i ? 0.7 : -0.5; c.position.set(i ? 0.012 : -0.012, 0.15 + i * 0.01, 0);
  }
  const lid = add(new THREE.CylinderGeometry(jr + 0.004, jr + 0.004, 0.02, 64), chrome, jar); lid.position.set(0.0, jh + 0.035, -jr * 0.0);
  lid.position.set(jr + 0.07, 0.01, -0.02); // lid set down beside the jar
  add(new THREE.CylinderGeometry(jr * 0.7, jr * 0.72, 0.006, 48), mustard, jar).position.set(jr + 0.07, 0.023, -0.02);
  jar.scale.setScalar(1.25); jar.position.set(-0.47, surf, -0.08);

  /* ---------- floor: shadow catcher + soft contact blob ---------- */
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1.15, 48), new THREE.ShadowMaterial({ color: 0x000000, opacity: 0.4 }));
  floor.rotation.x = -Math.PI / 2; floor.receiveShadow = true; scene.add(floor);
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.9), new THREE.MeshBasicMaterial({ map: tex(imContact, 1, 1, false), transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.002; scene.add(blob);

  /* ---------- sizing / loop ---------- */
  let w = 1, h = 1, baseDist = 5.2;
  function size() {
    w = Math.max(1, env.w); h = Math.max(1, env.h);
    renderer.setSize(w, h, false); camera.aspect = w / h;
    // fit the ~1.9 x 1.9 station into view on any aspect
    const vfov = THREE.MathUtils.degToRad(camera.fov);
    const needH = 2.05, needW = 2.05;
    const dH = needH / 2 / Math.tan(vfov / 2), dW = needW / 2 / (Math.tan(vfov / 2) * camera.aspect);
    baseDist = Math.max(dH, dW) + 0.35;
    camera.updateProjectionMatrix();
  }
  let px = 0, py = 0, tx = 0, ty = 0;

  // animation clock only advances while running; the loop runs ~6 s, then stops until the visitor interacts again
  let animT = 0, last = 0, visible = true, hidden = false, rafId = 0, runUntil = 0, live = false;
  function pose(t) {
    px += (tx - px) * 0.06; py += (ty - py) * 0.06;
    const yaw = 0.42 + (reduced ? 0 : Math.sin(t * 0.00022) * 0.32) + px * 0.35;
    const pitch = 0.3 + py * 0.08;
    camera.position.set(Math.sin(yaw) * baseDist * Math.cos(pitch), target.y + Math.sin(pitch) * baseDist, Math.cos(yaw) * baseDist * Math.cos(pitch));
    camera.lookAt(target);
    mirror.rotation.x = reduced ? -0.08 : -0.08 + Math.sin(t * 0.0006) * 0.07;
    mirror.rotation.y = reduced ? 0 : Math.sin(t * 0.00031) * 0.05;
    mirrorTex.offset.set(0.11 - (yaw - 0.42) * 0.25, 0.1 + mirror.rotation.x * 0.4);
  }
  function frame(now) {
    rafId = 0; if (!visible || hidden) { last = 0; return; }
    animT += Math.min(now - (last || now), 50); last = now;
    pose(animT); renderer.render(scene, camera);
    if (now < runUntil) rafId = raf(frame); else last = 0;
  }
  function wake(ms = 6000) {
    if (!live || reduced) return;
    runUntil = Math.max(runUntil, performance.now() + ms);
    if (visible && !hidden && !rafId) rafId = raf(frame);
  }
  function redraw() { if (!rafId) { pose(animT); renderer.render(scene, camera); } }

  // One shader for (almost) everything: every lit material becomes a MeshPhysicalMaterial with a map
  // (a 1x1 white texture where it had none) and clearcoat (a negligible 0.0001 where it had none),
  // front-sided. Same look, but 7 shader programs to compile before the first frame instead of 11.
  {
    const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
    white.colorSpace = THREE.SRGBColorSpace; white.needsUpdate = true;
    const conv = new Map();
    scene.traverse(o => {
      if (!o.isMesh || !o.material.isMeshStandardMaterial || o.material.sheen > 0) return;   // the badger bristles keep their sheen shader
      const m = o.material;
      if (!conv.has(m)) {
        let n = m;
        if (!m.isMeshPhysicalMaterial) {
          n = new THREE.MeshPhysicalMaterial({ color: m.color, roughness: m.roughness, metalness: m.metalness, emissive: m.emissive, map: m.map, transparent: m.transparent, opacity: m.opacity, depthWrite: m.depthWrite, clearcoatRoughness: 1 });
          m.dispose();
        }
        if (!n.map) n.map = white;
        if (!n.clearcoat) n.clearcoat = 0.0001;
        n.side = THREE.FrontSide;
        conv.set(m, n);
      }
      o.material = conv.get(m);
    });
  }

  // ---------- warm up: upload textures, compile every shader, then draw the first frame ----------
  size(); pose(0);
  scene.traverse(o => { if (o.isMesh && o.material.map) renderer.initTexture(o.material.map); });
  await yieldNow();
  await renderer.compileAsync(scene, camera);
  await yieldNow();
  // draw inside an animation frame (an OffscreenCanvas shows what is drawn there), then let it land
  await new Promise(r => raf(() => { renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera); r(); }));
  await new Promise(r => raf(r));

  // the page fades this first frame in over the poster, then calls go()
  return {
    go() { if (env.still) return; live = true; if (reduced) setTimeout(redraw, 300); else wake(6000); },
    resize(v) { env.w = v.w; env.h = v.h; size(); redraw(); },
    pointer(v) { if (v) { tx = v.x; ty = v.y; wake(3000); } else { tx = 0; ty = 0; } },
    wake: ms => wake(ms || 4000),
    visible(v) { visible = v; if (visible) wake(4000); },
    hidden(v) { hidden = v; if (!hidden && visible) wake(3000); },
  };
}
