// «Комета» — mid-century barber station (teak console, round swivel mirror, chrome tools)
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

/* ---------- procedural textures ---------- */
function teakCanvas(w = 1024, h = 512, tone = 0, baseCol = null) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  const base = baseCol || (tone ? '#5a2c14' : '#6e3819');
  g.fillStyle = base; g.fillRect(0, 0, w, h);
  // broad colour bands
  for (let i = 0; i < 26; i++) {
    const y = Math.random() * h, hh = 6 + Math.random() * 40;
    g.fillStyle = `rgba(${Math.random() < .5 ? '60,24,8' : '190,110,60'},${0.05 + Math.random() * 0.09})`;
    g.fillRect(0, y, w, hh);
  }
  // fine wavy grain lines
  for (let i = 0; i < 340; i++) {
    let y = Math.random() * h; const amp = 1 + Math.random() * 4, f = 0.002 + Math.random() * 0.006, ph = Math.random() * 6;
    g.strokeStyle = `rgba(${Math.random() < .7 ? '45,18,6' : '210,140,80'},${0.08 + Math.random() * 0.22})`;
    g.lineWidth = 0.4 + Math.random() * 1.3;
    g.beginPath();
    for (let x = 0; x <= w; x += 8) { const yy = y + Math.sin(x * f + ph) * amp; x ? g.lineTo(x, yy) : g.moveTo(x, yy); }
    g.stroke();
  }
  // pores
  for (let i = 0; i < 2400; i++) { g.fillStyle = 'rgba(40,15,5,.25)'; g.fillRect(Math.random() * w, Math.random() * h, 2 + Math.random() * 5, 1); }
  return c;
}
function tex(canvas, rx = 1, ry = 1) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry); t.anisotropy = 8;
  return t;
}
function bristleCanvas() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256; const g = c.getContext('2d');
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, '#2a1a10'); gr.addColorStop(0.45, '#5b4030'); gr.addColorStop(0.62, '#efe3cc'); gr.addColorStop(0.8, '#d9c6a6'); gr.addColorStop(1, '#f6eedf');
  g.fillStyle = gr; g.fillRect(0, 0, 64, 256);
  for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${Math.random() < .5 ? '0,0,0' : '255,255,255'},.12)`; g.fillRect(Math.random() * 64, Math.random() * 256, 1, 6 + Math.random() * 20); }
  return c;
}
function blobCanvas() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d');
  const gr = g.createRadialGradient(128, 128, 0, 128, 128, 128);
  gr.addColorStop(0, 'rgba(0,0,0,.7)'); gr.addColorStop(0.55, 'rgba(0,0,0,.3)'); gr.addColorStop(1, 'rgba(0,0,0,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256); return c;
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

export function initStation(host, { reduced = false } = {}) {
  const canvas = document.createElement('canvas');
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  } catch (e) { return false; }
  if (!renderer.getContext()) return false;
  renderer.setPixelRatio(Math.min(devicePixelRatio, matchMedia('(max-width:600px)').matches ? 1.25 : 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.95;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  canvas.setAttribute('aria-hidden', 'true');
  host.appendChild(canvas);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(new RoomEnvironment(renderer), 0.04).texture;
  scene.environmentIntensity = 0.55;

  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
  const target = new THREE.Vector3(0, 0.92, 0);

  /* lights */
  const key = new THREE.DirectionalLight(0xfff0d8, 2.6);
  key.position.set(-0.9, 5.2, 1.6); key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024); key.shadow.camera.left = -2; key.shadow.camera.right = 2; key.shadow.camera.top = 2.4; key.shadow.camera.bottom = -1.2;
  key.shadow.camera.near = 1; key.shadow.camera.far = 10; key.shadow.radius = 6; key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x9fe0d8, 1.1); rim.position.set(3, 2.5, -2.5); scene.add(rim);
  scene.add(new THREE.HemisphereLight(0xfff4e0, 0x6a4a30, 0.45));

  /* materials */
  const teakTex = tex(teakCanvas(), 1, 1);
  const teakTexB = tex(teakCanvas(1024, 512, 1), 1, 1);
  const teak = new THREE.MeshPhysicalMaterial({ map: teakTex, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.28 });
  const teakDark = new THREE.MeshPhysicalMaterial({ map: teakTexB, roughness: 0.5, clearcoat: 0.4, clearcoatRoughness: 0.35 });
  const laminate = new THREE.MeshPhysicalMaterial({ color: 0x17120f, roughness: 0.38, clearcoat: 0.9, clearcoatRoughness: 0.12 });
  const mustard = new THREE.MeshPhysicalMaterial({ color: 0x9c6108, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12 });
  // lacquered veneer for the door and drawer fronts: same grain as the teak, stained mustard / teal
  const mustardWood = new THREE.MeshPhysicalMaterial({ map: tex(teakCanvas(1024, 512, 0, '#98620b'), 1, 1), roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.14 });
  const tealWood = new THREE.MeshPhysicalMaterial({ map: tex(teakCanvas(1024, 512, 0, '#17605c'), 1, 1), roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.14 });
  const tealLac = new THREE.MeshPhysicalMaterial({ color: 0x0e4a48, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.12 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xf1f1ee, metalness: 1, roughness: 0.1 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xd8a64a, metalness: 1, roughness: 0.25 });
  const bakelite = new THREE.MeshPhysicalMaterial({ color: 0x2c1e16, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08 });
  const shadowInk = new THREE.MeshStandardMaterial({ color: 0x23160f, roughness: 0.9 });
  // the mirror shows a painted reflection of the night lobby (window wall, runway lights, starburst lamp);
  // its UV offset follows the camera so the "reflection" slides with parallax
  const mc = document.createElement('canvas'); mc.width = mc.height = 1024; { const g = mc.getContext('2d');
    const sky = g.createLinearGradient(0, 0, 0, 1024); sky.addColorStop(0, '#0b1a20'); sky.addColorStop(0.5, '#183a3f'); sky.addColorStop(0.62, '#3c5f5a'); sky.addColorStop(0.64, '#2a1a10'); sky.addColorStop(1, '#3a2313');
    g.fillStyle = sky; g.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(240,230,200,${Math.random() * 0.5})`; g.fillRect(Math.random() * 1024, Math.random() * 500, 2, 2); }
    // distant runway lights
    for (let x = -20; x < 1050; x += 22) { g.fillStyle = 'rgba(255,190,90,.95)'; g.beginPath(); g.arc(x, 640 + Math.sin(x) * 1, 3, 0, 7); g.fill(); }
    g.fillStyle = 'rgba(255,170,70,.18)'; g.fillRect(0, 628, 1024, 24);
    // jet tail on the apron
    g.fillStyle = '#0d1416'; g.beginPath(); g.moveTo(690, 640); g.lineTo(735, 520); g.lineTo(762, 520); g.lineTo(752, 640); g.fill(); g.fillRect(560, 610, 260, 26);
    g.fillStyle = '#e0533a'; g.beginPath(); g.arc(748, 516, 5, 0, 7); g.fill();
    // cantilevered roof edge sweeping across the top
    g.fillStyle = '#2c1a10'; g.beginPath(); g.moveTo(0, 0); g.lineTo(1024, 0); g.lineTo(1024, 150); g.quadraticCurveTo(520, 300, 0, 120); g.fill();
    g.strokeStyle = '#c9a15a'; g.lineWidth = 10; g.beginPath(); g.moveTo(1024, 150); g.quadraticCurveTo(520, 300, 0, 120); g.stroke();
    // slanted teak mullions
    for (let x = -200; x < 1200; x += 150) { g.fillStyle = '#3b2213'; g.beginPath(); g.moveTo(x, 1024); g.lineTo(x + 18, 1024); g.lineTo(x + 18 + 150, 0); g.lineTo(x + 150, 0); g.fill(); g.fillStyle = 'rgba(214,160,90,.35)'; g.fillRect(0, 0, 0, 0); }
    // starburst lamp glow
    const lx = 300, ly = 330; const glow = g.createRadialGradient(lx, ly, 0, lx, ly, 120); glow.addColorStop(0, 'rgba(255,214,140,.9)'); glow.addColorStop(1, 'rgba(255,214,140,0)'); g.fillStyle = glow; g.fillRect(lx - 120, ly - 120, 240, 240);
    g.strokeStyle = '#e8c27a'; g.lineWidth = 3; for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, r = k % 2 ? 60 : 92; g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx + Math.cos(a) * r, ly + Math.sin(a) * r); g.stroke(); }
    // floor: teak boards with sheen
    for (let y = 660; y < 1024; y += 40) { g.fillStyle = `rgba(0,0,0,${0.15 + (y % 80 ? 0.1 : 0)})`; g.fillRect(0, y, 1024, 2); }
    const sheen = g.createLinearGradient(0, 0, 1024, 1024); sheen.addColorStop(0.3, 'rgba(255,255,255,0)'); sheen.addColorStop(0.45, 'rgba(255,255,255,.10)'); sheen.addColorStop(0.5, 'rgba(255,255,255,0)'); g.fillStyle = sheen; g.fillRect(0, 0, 1024, 1024); }
  const mirrorTex = tex(mc, 0.78, 0.78); mirrorTex.wrapS = mirrorTex.wrapT = THREE.MirroredRepeatWrapping;
  const mirrorMat = new THREE.MeshBasicMaterial({ map: mirrorTex, color: 0xcfd6d2 });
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
  clipper.scale.setScalar(1.75); clipper.rotation.y = -0.75; clipper.position.set(0.3, surf + 0.042, -0.15);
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
  const bristleTex = new THREE.CanvasTexture(bristleCanvas()); bristleTex.colorSpace = THREE.SRGBColorSpace;
  const bristle = new THREE.MeshPhysicalMaterial({ map: bristleTex, color: 0xcfc3b0, roughness: 0.95, sheen: 0.6, sheenColor: new THREE.Color(0xfff2dd), sheenRoughness: 0.6 });
  add(new THREE.LatheGeometry(bp, 48), bristle, brush).position.y = 0.1;
  brush.scale.setScalar(1.35); brush.position.set(-0.7, surf, 0.04);

  // disinfectant jar: glass, teal liquid, chrome lid, combs inside
  const jar = new THREE.Group(); station.add(jar);
  const jr = 0.07, jh = 0.24;
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, transmission: 1, roughness: 0.04, thickness: 0.02, ior: 1.5, transparent: true, opacity: 1, envMapIntensity: 1.2, specularIntensity: 1 });
  const gp = [new THREE.Vector2(0, 0.002), new THREE.Vector2(jr - 0.006, 0), new THREE.Vector2(jr, 0.008), new THREE.Vector2(jr, jh - 0.01), new THREE.Vector2(jr - 0.006, jh), new THREE.Vector2(jr - 0.01, jh), new THREE.Vector2(jr - 0.006, jh - 0.012), new THREE.Vector2(jr - 0.006, 0.012), new THREE.Vector2(0, 0.01)];
  const jg = add(new THREE.LatheGeometry(gp, 64), glassMat, jar, false); jg.renderOrder = 2;
  const liquid = new THREE.MeshPhysicalMaterial({ color: 0x2aa6a0, transmission: 0.3, roughness: 0.12, thickness: 0.12, ior: 1.33, attenuationColor: new THREE.Color(0x0f6d6a), attenuationDistance: 0.12 });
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
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 0.9), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(blobCanvas()), transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.002; scene.add(blob);

  /* ---------- sizing / loop ---------- */
  let w = 0, h = 0, baseDist = 5.2;
  function size() {
    const r = host.getBoundingClientRect(); w = Math.max(1, r.width); h = Math.max(1, r.height);
    renderer.setSize(w, h, false); camera.aspect = w / h;
    // fit the ~1.9 x 1.9 station into view on any aspect
    const vfov = THREE.MathUtils.degToRad(camera.fov);
    const needH = 2.05, needW = 2.05;
    const dH = needH / 2 / Math.tan(vfov / 2), dW = needW / 2 / (Math.tan(vfov / 2) * camera.aspect);
    baseDist = Math.max(dH, dW) + 0.35;
    camera.updateProjectionMatrix();
  }
  let px = 0, py = 0, tx = 0, ty = 0;
  host.addEventListener('pointermove', e => { const r = host.getBoundingClientRect(); tx = ((e.clientX - r.left) / r.width - 0.5); ty = ((e.clientY - r.top) / r.height - 0.5); });
  host.addEventListener('pointerleave', () => { tx = 0; ty = 0; });

  // animation clock only advances while running; the loop runs ~6 s, then stops until the visitor interacts again
  let animT = 0, last = 0, visible = true, raf = 0, runUntil = 0;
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
    raf = 0; if (!visible) return;
    animT += Math.min(now - (last || now), 50); last = now;
    pose(animT); renderer.render(scene, camera);
    if (now < runUntil) raf = requestAnimationFrame(frame); else last = 0;
  }
  function wake(ms = 6000) {
    if (reduced) return;
    runUntil = performance.now() + ms;
    if (visible && !raf) raf = requestAnimationFrame(frame);
  }
  size(); pose(0); renderer.render(scene, camera);
  new ResizeObserver(() => { size(); if (!raf) { pose(animT); renderer.render(scene, camera); } }).observe(host);
  new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) wake(4000); }, { rootMargin: '80px' }).observe(host);
  host.addEventListener('pointermove', () => wake(3000), { passive: true });
  host.addEventListener('touchstart', () => wake(4000), { passive: true });
  addEventListener('scroll', () => { if (visible) wake(2500); }, { passive: true });
  if (reduced) setTimeout(() => { pose(0); renderer.render(scene, camera); }, 300);
  else wake(6000);
  host.classList.add('is-3d');
  return true;
}
