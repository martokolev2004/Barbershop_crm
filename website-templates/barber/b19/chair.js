// «Парола» — 1920s porcelain-and-nickel hydraulic barber chair.
// Fluted white porcelain pedestal on a round porcelain foot with nickel bead, nickel hydraulic
// column with a foot-pump lever, porcelain side panels with nickel beading, oxblood leather seat,
// channel-tufted back and headrest (upholstered pads with piping), nickel footrest with ribs.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const V2 = (x, y) => new THREE.Vector2(x, y);
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);

function canvasTex(w, h, draw, srgb) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

// leather grain: cellular pebble noise (bump)
function grainTex() {
  return canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#808080'; g.fillRect(0, 0, w, h);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 2600; i++) {
      const x = rnd() * w, y = rnd() * h, r = 1.2 + rnd() * 2.6, L = 120 + rnd() * 90;
      for (const dx of [-w, 0, w]) for (const dy of [-h, 0, h]) {
        const grd = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
        grd.addColorStop(0, `rgba(${L},${L},${L},0.9)`); grd.addColorStop(1, 'rgba(90,90,90,0)');
        g.fillStyle = grd; g.beginPath(); g.arc(x + dx, y + dy, r, 0, 7); g.fill();
      }
    }
  });
}

function contactTex() {
  return canvasTex(256, 256, (g, w, h) => {
    const grd = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
    grd.addColorStop(0, 'rgba(0,0,0,0.78)'); grd.addColorStop(0.45, 'rgba(0,0,0,0.42)'); grd.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
  });
}

// superellipse rounding of a square direction
function sq2round(a, b, n) {
  const d = Math.pow(Math.pow(Math.abs(a), n) + Math.pow(Math.abs(b), n), 1 / n) || 1;
  return [a / d, b / d];
}

// Upholstered pad: front face puffs out (z>0), back flatter, both meeting at a sewn seam (z=0).
// opts.channels: number of vertical channels on the front; opts.k: flatness of the crown.
function pad(W, H, T, opts = {}) {
  const n = opts.n || 4.5, k = opts.k || 6, back = opts.back ?? 0.3, N = opts.seg || 56;
  const ch = opts.channels || 0, chD = opts.chDepth || 0.05;
  const build = (sign) => {
    const pos = [], uv = [], idx = [];
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const u = -1 + 2 * i / N, v = -1 + 2 * j / N, s = Math.max(Math.abs(u), Math.abs(v));
      let x = 0, y = 0;
      if (s > 0) { const [a, b] = sq2round(u / s, v / s, n); x = s * a * W / 2; y = s * b * H / 2; }
      let h = Math.sqrt(Math.max(0, 1 - Math.pow(s, k))) * T / 2;
      if (sign > 0) {
        if (ch > 1) {
          const fade = Math.sqrt(Math.max(0, 1 - Math.pow(s, 10)));
          let g = 0;
          for (let c = 1; c < ch; c++) { const xc = -W / 2 + W * c / ch; g += Math.exp(-Math.pow((x - xc) / (W * 0.028), 2)); }
          // horizontal seam just under the top roll
          if (opts.roll) g += 0.8 * Math.exp(-Math.pow((y - H * opts.roll) / (H * 0.025), 2));
          h -= chD * Math.min(1, g) * fade;
        }
      } else h *= back;
      pos.push(x, y, sign * Math.max(h, 0));
      uv.push(x / 1.2 + 0.5, y / 1.2 + 0.5);
    }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const a = j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1;
      if (sign > 0) idx.push(a, b, d, a, d, c); else idx.push(a, d, b, a, c, d);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  };
  // perimeter for the piping
  const ring = [];
  for (let t = 0; t < 96; t++) {
    const th = t / 96 * Math.PI * 2, c = Math.cos(th), s = Math.sin(th);
    const m = Math.max(Math.abs(c), Math.abs(s));
    const [a, b] = sq2round(c / m, s / m, n);
    ring.push(V3(a * W / 2, b * H / 2, 0));
  }
  return { front: build(1), back: build(-1), ring };
}

function roundRectShape(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

export function mountChair(host, opts = {}) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = matchMedia('(max-width:600px)').matches;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!opts.poster }); }
  catch (e) { return false; }
  if (!renderer.getContext()) return false;
  renderer.setPixelRatio(opts.pixelRatio || Math.min(window.devicePixelRatio || 1, small ? 1.25 : 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0x000000, 0);
  renderer.domElement.setAttribute('aria-hidden', 'true');
  Object.assign(renderer.domElement.style, { width: '100%', height: '100%', display: 'block' });
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  // smoky bar environment: dark walls, one warm amber window, one dim cool strip for the nickel
  const room = new RoomEnvironment();
  room.traverse(o => {
    if (o.isMesh && o.material && o.material.side === THREE.BackSide) { o.material = o.material.clone(); o.material.color.set(0x2a2420); }
  });
  const amberBox = new THREE.Mesh(new THREE.BoxGeometry(7, 0.5, 4), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffc488).multiplyScalar(5.5) }));
  amberBox.position.set(-3, 13, 3); room.add(amberBox);
  const coolStrip = new THREE.Mesh(new THREE.BoxGeometry(0.5, 12, 0.5), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xbfd0d8).multiplyScalar(2.2) }));
  coolStrip.position.set(9, 5, -6); room.add(coolStrip);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(room, 0.035).texture;
  pmrem.dispose();

  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 100);

  // amber key from above-left (the bar lamp), soft fill, cool rim from behind
  const key = new THREE.SpotLight(0xffc27a, 260, 0, 0.62, 0.65, 1.6);
  key.position.set(-3.2, 10.5, 4.2); key.target.position.set(0, 1.6, 0);
  key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0004; key.shadow.radius = 5;
  key.shadow.camera.near = 4; key.shadow.camera.far = 22;
  scene.add(key, key.target);
  const fill = new THREE.DirectionalLight(0xffe4c8, 0.35); fill.position.set(5, 4, 6); scene.add(fill);
  const rim = new THREE.DirectionalLight(0xcfe0ff, 1.1); rim.position.set(3, 6, -8); scene.add(rim);
  scene.add(new THREE.HemisphereLight(0x4a3a30, 0x0a0808, 0.35));

  // ---------- materials ----------
  const grain = grainTex(); grain.repeat.set(5, 5);
  const porcelain = new THREE.MeshPhysicalMaterial({ color: 0xe4dccd, roughness: 0.3, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06, envMapIntensity: 0.9 });
  const nickel = new THREE.MeshStandardMaterial({ color: 0xb8b2a6, metalness: 1, roughness: 0.2, envMapIntensity: 1.25 });
  const nickelDark = new THREE.MeshStandardMaterial({ color: 0x8d887f, metalness: 1, roughness: 0.34, envMapIntensity: 1.1 });
  const leather = new THREE.MeshPhysicalMaterial({ color: 0x4a0d12, roughness: 0.48, metalness: 0, clearcoat: 0.45, clearcoatRoughness: 0.35, bumpMap: grain, bumpScale: 0.6, sheen: 0.3, sheenColor: new THREE.Color(0x7a2a2a), sheenRoughness: 0.6, envMapIntensity: 0.8 });
  const leatherBack = leather.clone(); leatherBack.color.set(0x340a0d);
  const piping = new THREE.MeshPhysicalMaterial({ color: 0x2a0709, roughness: 0.42, clearcoat: 0.5, clearcoatRoughness: 0.3, envMapIntensity: 0.8 });
  const bakelite = new THREE.MeshPhysicalMaterial({ color: 0x120c0a, roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.05 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x15110f, roughness: 0.85 });

  const chair = new THREE.Group();
  const add = (geo, mat, parent = chair) => { const m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; parent.add(m); return m; };

  // ---------- porcelain foot ----------
  const footP = [V2(0, 0.0), V2(1.16, 0.0), V2(1.22, 0.02), V2(1.24, 0.06), V2(1.22, 0.1), V2(1.13, 0.15),
    V2(1.0, 0.21), V2(0.92, 0.28), V2(0.8, 0.35), V2(0.74, 0.42), V2(0.72, 0.46), V2(0, 0.46)];
  add(new THREE.LatheGeometry(footP, 96), porcelain);
  const bead = add(new THREE.TorusGeometry(1.19, 0.034, 14, 120), nickel); bead.rotation.x = Math.PI / 2; bead.position.y = 0.055;
  // rubber floor ring under the foot
  const shoe = add(new THREE.CylinderGeometry(1.18, 1.18, 0.03, 96), rubber); shoe.position.y = 0.0;

  // ---------- fluted pedestal (porcelain bell) ----------
  {
    const prof = [];
    const y0 = 0.44, y1 = 1.5;
    const R = (t) => { // t 0..1 bottom->top
      const bell = 0.66 - 0.26 * Math.sin(Math.min(1, t * 1.25) * Math.PI / 2) + 0.07 * Math.pow(Math.max(0, t - 0.82) / 0.18, 2);
      return bell;
    };
    for (let i = 0; i <= 48; i++) { const t = i / 48; prof.push(V2(R(t), y0 + (y1 - y0) * t)); }
    let g = new THREE.LatheGeometry(prof, 160);
    const p = g.attributes.position, FL = 18;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const t = (y - y0) / (y1 - y0);
      const fade = Math.pow(Math.sin(Math.max(0, Math.min(1, (t - 0.06) / 0.84)) * Math.PI), 0.45);
      const th = Math.atan2(z, x);
      const flute = Math.pow(0.5 + 0.5 * Math.cos(th * FL), 2.2); // concave grooves
      const r = Math.hypot(x, z), r2 = r * (1 - 0.075 * flute * fade);
      if (r > 1e-5) { p.setX(i, x / r * r2); p.setZ(i, z / r * r2); }
    }
    g.deleteAttribute('uv'); g.deleteAttribute('normal');
    g = mergeVertices(g, 1e-4); g.computeVertexNormals();
    add(g, porcelain);
    const c1 = add(new THREE.TorusGeometry(0.68, 0.032, 12, 96), nickel); c1.rotation.x = Math.PI / 2; c1.position.y = 0.46;
    const c2 = add(new THREE.TorusGeometry(0.47, 0.03, 12, 96), nickel); c2.rotation.x = Math.PI / 2; c2.position.y = 1.5;
  }

  // ---------- nickel hydraulic column + collar ----------
  const colP = [V2(0, 1.48), V2(0.46, 1.48), V2(0.46, 1.54), V2(0.36, 1.58), V2(0.27, 1.6), V2(0.25, 1.62), V2(0.25, 1.86), V2(0.3, 1.88), V2(0.42, 1.92), V2(0.44, 1.96), V2(0, 1.96)];
  add(new THREE.LatheGeometry(colP, 64), nickel);
  // pump lever: boss on the column, arm down to a ribbed foot pedal (right side)
  {
    const boss = add(new THREE.CylinderGeometry(0.11, 0.11, 0.16, 32), nickel); boss.rotation.z = Math.PI / 2; boss.position.set(0.31, 1.72, 0.06);
    const arm = new THREE.CatmullRomCurve3([V3(0.36, 1.72, 0.06), V3(0.62, 1.62, 0.16), V3(0.95, 1.3, 0.34), V3(1.14, 0.9, 0.5), V3(1.22, 0.62, 0.6)]);
    add(new THREE.TubeGeometry(arm, 60, 0.045, 14, false), nickel);
    const pedal = new THREE.Group(); pedal.position.set(1.24, 0.6, 0.66); pedal.rotation.set(-0.35, 0.55, 0); chair.add(pedal);
    add(new RoundedBoxGeometry(0.34, 0.06, 0.42, 3, 0.025), nickelDark, pedal);
    for (let i = -2; i <= 2; i++) { const r = add(new RoundedBoxGeometry(0.28, 0.03, 0.035, 2, 0.012), nickel, pedal); r.position.set(0, 0.04, i * 0.075); }
    // release knob (bakelite ball on a nickel stem), left side
    const stem = new THREE.CatmullRomCurve3([V3(-0.26, 1.82, 0.12), V3(-0.5, 1.84, 0.22), V3(-0.7, 1.95, 0.3)]);
    add(new THREE.TubeGeometry(stem, 24, 0.025, 10, false), nickel);
    const ball = add(new THREE.SphereGeometry(0.075, 24, 16), bakelite); ball.position.set(-0.72, 1.97, 0.31);
  }

  // ---------- seat frame ----------
  const SEAT_Y = 1.96;
  const frameBox = add(new RoundedBoxGeometry(1.86, 0.16, 1.62, 3, 0.05), nickelDark); frameBox.position.set(0, SEAT_Y + 0.08, 0);
  const apron = add(new RoundedBoxGeometry(1.7, 0.08, 0.06, 2, 0.02), nickel); apron.position.set(0, SEAT_Y + 0.08, 0.82);

  // ---------- porcelain side panels with nickel beading ----------
  {
    const s = new THREE.Shape();
    // profile in (z, y): z forward
    s.moveTo(-0.78, 0);
    s.lineTo(0.62, 0);
    s.bezierCurveTo(0.72, 0.12, 0.62, 0.34, 0.7, 0.5);
    s.bezierCurveTo(0.78, 0.64, 0.96, 0.66, 0.98, 0.8);
    s.bezierCurveTo(0.99, 0.88, 0.94, 0.92, 0.86, 0.92);
    s.lineTo(-0.7, 0.92);
    s.quadraticCurveTo(-0.8, 0.92, -0.8, 0.82);
    s.lineTo(-0.78, 0);
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.035, bevelSegments: 5, curveSegments: 40 });
    geo.translate(0, 0, -0.05);
    // inner bead outline (scaled copy of the shape)
    const pts = s.getSpacedPoints(160).map(p => { const cz = 0.06, cy = 0.44; return V3(0, cy + (p.y - cy) * 0.8, cz + (p.x - cz) * 0.86); });
    const beadCurve = new THREE.CatmullRomCurve3(pts, true);
    for (const side of [-1, 1]) {
      const g = new THREE.Group(); g.position.set(side * 0.96, SEAT_Y + 0.04, 0); chair.add(g);
      const m = add(geo, porcelain, g); m.rotation.y = -Math.PI / 2; // shape x -> world z
      const b = add(new THREE.TubeGeometry(beadCurve, 200, 0.016, 8, true), nickel, g);
      b.position.x = side * 0.09;
    }
  }

  // ---------- armrest pads ----------
  for (const side of [-1, 1]) {
    const a = pad(0.3, 1.66, 0.2, { n: 3.2, k: 4, back: 0.25, seg: 40 });
    const g = new THREE.Group(); g.position.set(side * 0.96, SEAT_Y + 0.04 + 0.95, 0.06); g.rotation.x = -Math.PI / 2; chair.add(g);
    add(a.front, leather, g); add(a.back, leatherBack, g);
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(a.ring, true), 120, 0.018, 8, true), piping, g);
    const rail = add(new RoundedBoxGeometry(0.2, 1.62, 0.04, 2, 0.015), nickel, g); rail.position.z = -0.03;
  }

  // ---------- seat cushion ----------
  {
    const p = pad(1.78, 1.58, 0.44, { n: 5, k: 7, back: 0.15, seg: 64 });
    const g = new THREE.Group(); g.position.set(0, SEAT_Y + 0.2, 0.02); g.rotation.x = -Math.PI / 2; chair.add(g);
    add(p.front, leather, g); add(p.back, leatherBack, g);
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.ring, true), 220, 0.026, 10, true), piping, g);
  }

  // ---------- back: porcelain shell, nickel rim, channel-tufted pad ----------
  const backG = new THREE.Group();
  backG.position.set(0, SEAT_Y + 0.22, -0.74); backG.rotation.x = -0.2; chair.add(backG);
  {
    const BW = 1.62, BH = 1.82;
    const shellGeo = new THREE.ExtrudeGeometry(roundRectShape(BW + 0.16, BH + 0.12, 0.3), { depth: 0.14, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.04, bevelSegments: 5, curveSegments: 24 });
    shellGeo.translate(0, 0, -0.2);
    const shell = add(shellGeo, porcelain, backG); shell.position.y = BH / 2 + 0.02;
    const rimPts = roundRectShape(BW + 0.22, BH + 0.18, 0.33).getSpacedPoints(200).map(p => V3(p.x, p.y, 0));
    const rimm = add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rimPts, true), 260, 0.03, 10, true), nickel, backG);
    rimm.position.set(0, BH / 2 + 0.02, -0.02);
    const p = pad(BW, BH, 0.36, { n: 5, k: 6, back: 0.1, seg: 72, channels: 4, chDepth: 0.075, roll: 0.36 });
    const pg = new THREE.Group(); pg.position.set(0, BH / 2 + 0.04, 0.02); backG.add(pg);
    add(p.front, leather, pg); add(p.back, leatherBack, pg);
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.ring, true), 260, 0.026, 10, true), piping, pg);
    // tufting buttons along the channel seams
    for (let c = 1; c < 4; c++) for (const yy of [-0.42, 0.16]) {
      const bt = add(new THREE.SphereGeometry(0.026, 12, 8), piping, pg); bt.position.set(-BW / 2 + BW * c / 4, yy * BH / 2 + 0.05, 0.11);
    }
    // hinge brackets back -> seat
    for (const side of [-1, 1]) {
      const br = add(new RoundedBoxGeometry(0.08, 0.5, 0.16, 2, 0.03), nickel, backG); br.position.set(side * 0.86, 0.12, -0.1);
      const bolt = add(new THREE.CylinderGeometry(0.05, 0.05, 0.06, 20), nickel, backG); bolt.rotation.z = Math.PI / 2; bolt.position.set(side * 0.91, 0.02, -0.08);
    }
    // ---------- headrest on two nickel rods ----------
    const hy = BH + 0.48;
    for (const side of [-1, 1]) {
      const rod = add(new THREE.CylinderGeometry(0.028, 0.028, 0.62, 16), nickel, backG); rod.position.set(side * 0.28, BH + 0.2, -0.12);
      const cap = add(new THREE.CylinderGeometry(0.05, 0.05, 0.05, 20), nickel, backG); cap.position.set(side * 0.28, BH + 0.06, -0.12);
    }
    const bar = add(new RoundedBoxGeometry(0.72, 0.1, 0.08, 2, 0.03), nickel, backG); bar.position.set(0, hy - 0.04, -0.13);
    const knob = add(new THREE.SphereGeometry(0.055, 20, 14), bakelite, backG); knob.position.set(0.42, hy - 0.04, -0.13);
    const hp = pad(0.92, 0.42, 0.26, { n: 3.6, k: 5, back: 0.4, seg: 44 });
    const hg = new THREE.Group(); hg.position.set(0, hy + 0.05, -0.04); hg.rotation.x = 0.12; backG.add(hg);
    add(hp.front, leather, hg); add(hp.back, leatherBack, hg);
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hp.ring, true), 120, 0.02, 8, true), piping, hg);
  }

  // ---------- footrest ----------
  {
    for (const side of [-1, 1]) {
      const arm = new THREE.CatmullRomCurve3([V3(side * 0.5, SEAT_Y + 0.04, 0.7), V3(side * 0.52, SEAT_Y - 0.25, 0.98), V3(side * 0.52, 1.25, 1.3), V3(side * 0.5, 0.98, 1.42)]);
      add(new THREE.TubeGeometry(arm, 40, 0.042, 12, false), nickel);
    }
    const fr = new THREE.Group(); fr.position.set(0, 0.95, 1.52); fr.rotation.x = 0.28; chair.add(fr);
    const plate = add(new RoundedBoxGeometry(1.22, 0.06, 0.6, 3, 0.025), nickelDark, fr);
    for (let i = 0; i < 7; i++) { const r = add(new RoundedBoxGeometry(1.08, 0.028, 0.034, 2, 0.012), nickel, fr); r.position.set(0, 0.04, -0.24 + i * 0.08); }
    const lip = add(new THREE.CylinderGeometry(0.035, 0.035, 1.22, 16), nickel, fr); lip.rotation.z = Math.PI / 2; lip.position.set(0, 0.05, 0.31);
    void plate;
  }

  // centre the chair over the turntable pivot (between foot and seat)
  chair.position.z = -0.12;
  const turn = new THREE.Group(); turn.add(chair); scene.add(turn);

  // floor: shadow catcher + soft contact blob under the foot
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.55 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 3.6), new THREE.MeshBasicMaterial({ map: contactTex(), transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.set(0, 0.003, -0.12); scene.add(blob);

  // ---------- framing ----------
  function frame() {
    const w = host.clientWidth || 1, h = host.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const tall = Math.max(5.6, 3.9 / camera.aspect * 1.08); // keep the whole chair in view whatever the aspect
    const fov = 28 * Math.PI / 180;
    const dist = (tall / 2) / Math.tan(fov / 2) * (opts.zoom || 1);
    camera.fov = 28;
    camera.position.set(0, 2.25 + dist * 0.2, dist);
    camera.lookAt(0, 2.2, 0);
    camera.updateProjectionMatrix();
  }

  // ---------- animation: slow swivel, then rest ----------
  let yaw = opts.yaw ?? 0.62, spin = 0, running = false, visible = true, idleUntil = 0, last = 0;
  let drag = null;
  function loop(now) {
    const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    if (!drag) {
      const want = now < idleUntil ? 0.22 : 0;
      spin += (want - spin) * Math.min(1, dt * 1.6);
      yaw += spin * dt;
    }
    turn.rotation.y = yaw;
    renderer.render(scene, camera);
    if (visible && (drag || now < idleUntil || spin > 0.004)) requestAnimationFrame(loop);
    else { running = false; last = 0; }
  }
  function wake(ms = 9000) {
    if (reduce || opts.still) { turn.rotation.y = yaw; renderer.render(scene, camera); return; }
    idleUntil = performance.now() + ms;
    if (!running && visible) { running = true; requestAnimationFrame(loop); }
  }

  frame();
  turn.rotation.y = yaw;
  renderer.render(scene, camera);
  wake(10000);

  const ro = new ResizeObserver(() => { frame(); renderer.render(scene, camera); });
  ro.observe(host);
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(es => { visible = es[0].isIntersecting; if (visible) wake(6000); }, { threshold: 0.02 }).observe(host);
  }
  // drag to swivel the chair (horizontal only; vertical swipes still scroll)
  const el = renderer.domElement;
  el.style.touchAction = 'pan-y';
  el.style.cursor = 'grab';
  el.addEventListener('pointerdown', e => { drag = { x: e.clientX, yaw }; el.style.cursor = 'grabbing'; wake(6000); });
  window.addEventListener('pointermove', e => {
    if (drag) { yaw = drag.yaw + (e.clientX - drag.x) * 0.008; if (reduce) { turn.rotation.y = yaw; renderer.render(scene, camera); } }
    else if (!running) wake(5000);
  }, { passive: true });
  const end = () => { if (drag) { drag = null; el.style.cursor = 'grab'; wake(6000); } };
  window.addEventListener('pointerup', end); window.addEventListener('pointercancel', end);
  window.addEventListener('scroll', () => wake(5000), { passive: true });
  window.addEventListener('touchstart', () => wake(5000), { passive: true });

  return { render: () => renderer.render(scene, camera), canvas: el, setYaw: v => { yaw = v; turn.rotation.y = v; renderer.render(scene, camera); } };
}
