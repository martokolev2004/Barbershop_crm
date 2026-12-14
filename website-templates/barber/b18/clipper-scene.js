// «Обороти» — chrome professional hair clipper, engineered like a café-racer engine part.
// Polished chrome nose with a petrol-blue racing stripe, machined cooling-fin pack (turned
// finish), knurled gunmetal grip, detachable steel blade set with real teeth (the cutting
// blade "revs" on hover), taper lever, side toggle, rubber strain relief and a braided cord.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const V2 = (x, y) => new THREE.Vector2(x, y);

// The knurl, turned-ring, braid and contact-shadow textures that used to be drawn on load are baked
// once into small tex-*.webp files next to this script (same pictures).
// Works on the main thread and inside a module worker (OffscreenCanvas): no DOM access here.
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
function imgTex(im, srgb) {
  const t = new THREE.Texture(im);
  t.flipY = false;                  // the bitmap is already flipped
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

// blade outline with teeth; x = width, y = length (0 rear .. tip)
function bladeShape(W, base, tip, N, tipR, rearChamfer) {
  const s = new THREE.Shape();
  const hw = W / 2;
  s.moveTo(-hw + rearChamfer, 0);
  s.lineTo(hw - rearChamfer, 0);
  s.lineTo(hw, rearChamfer);
  s.lineTo(hw, base);
  const pitch = W / N;
  for (let i = 0; i < N; i++) {
    const xr = hw - i * pitch, xl = xr - pitch, cx = (xr + xl) / 2;
    const tw = pitch * 0.34; // half width at tip
    const bw = pitch * 0.44; // half width at root
    s.lineTo(cx + bw, base);
    s.lineTo(cx + tw, tip - tipR);
    s.quadraticCurveTo(cx, tip + tipR * 0.4, cx - tw, tip - tipR);
    s.lineTo(cx - bw, base);
  }
  s.lineTo(-hw, base);
  s.lineTo(-hw, rearChamfer);
  s.lineTo(-hw + rearChamfer, 0);
  return s;
}

function roundedRect(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

// Startup is split into small steps with a yield between them:
// renderer -> baked textures -> environment -> materials -> geometry -> compileAsync -> first frame.
// env: { canvas, w, h, dpr, small, reduce, base (folder URL of the textures), still, view }
// Returns a small controller the page drives (resize / rev / wake / visibility), or false.
export async function buildClipper(env) {
  const { canvas, reduce, small } = env;
  const imgs = Promise.all(['tex-turned.webp', 'tex-knurl.webp', 'tex-braid.webp', 'tex-contact.webp'].map(n => loadBitmap(env.base + n)));
  imgs.catch(() => {});
  // ask for the context first (same attributes three.js would use): no context -> quietly give up
  const attrs = { alpha: true, depth: true, stencil: true, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: false, powerPreference: 'high-performance' };
  let gl = null;
  try { gl = canvas.getContext('webgl2', attrs) || canvas.getContext('webgl', attrs); } catch (e) { gl = null; }
  if (!gl) return false;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
  catch (e) { return false; }
  renderer.setPixelRatio(Math.min(env.dpr || 1, small ? 1.25 : 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const { RoomEnvironment } = await addon('environments/RoomEnvironment.js');
  const [imTurned, imKnurl, imBraid, imContact] = await imgs;
  await yieldNow();

  const scene = new THREE.Scene();
  // garage environment: RoomEnvironment with darkened walls -> contrasty chrome, plus a petrol-blue strip
  const room = new RoomEnvironment();
  room.traverse(o => {
    if (o.isMesh && o.material && o.material.side === THREE.BackSide) { o.material = o.material.clone(); o.material.color.set(0x3c4046); }
  });
  const stripMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0x2f86a8).multiplyScalar(3.2) });
  const strip = new THREE.Mesh(new THREE.BoxGeometry(0.5, 14, 0.5), stripMat);
  strip.position.set(-9, 6, -8); room.add(strip);
  const warm = new THREE.Mesh(new THREE.BoxGeometry(9, 0.4, 3.2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffe6cc).multiplyScalar(2.6) }));
  warm.position.set(0, 12, 1.5); room.add(warm);
  const soft = new THREE.Mesh(new THREE.BoxGeometry(14, 0.4, 2.2), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xdfe6ea).multiplyScalar(1.4) }));
  soft.position.set(0, 11, -5); room.add(soft);
  const back = new THREE.Mesh(new THREE.BoxGeometry(16, 1.8, 0.4), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xeef1f3).multiplyScalar(1.15) }));
  back.position.set(0, 6.2, -10); room.add(back);
  const front = new THREE.Mesh(new THREE.BoxGeometry(16, 0.9, 0.4), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xeef1f3).multiplyScalar(0.9) }));
  front.position.set(0, 2.6, 10); room.add(front);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(room, 0.03).texture;
  pmrem.dispose();
  room.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  room.dispose();
  await yieldNow();

  const camera = new THREE.PerspectiveCamera(26, 1, 0.1, 100);

  const key = new THREE.DirectionalLight(0xfff3e6, 2.2);
  key.position.set(-3, 9, 5);
  key.castShadow = true;
  key.shadow.mapSize.set(512, 512);
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 25 });
  key.shadow.radius = 7; key.shadow.bias = -0.0005; key.shadow.normalBias = 0.02;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0x8fd0ea, 1.3);
  rim.position.set(6, 3, -6); scene.add(rim);

  // ---------- materials ----------
  // Fewer shader programs to compile: maps a material does not use are a 1x1 white texture
  // (x1 = unchanged), so the steels share one program and the grip shares the cord's. No pixel changes.
  const white = new THREE.DataTexture(new Uint8Array([255, 255, 255, 255]), 1, 1);
  white.needsUpdate = true;
  const chrome = new THREE.MeshPhysicalMaterial({ color: 0xf2f4f6, metalness: 1, roughness: 0.1, envMapIntensity: 1.35, clearcoat: 0.6, clearcoatRoughness: 0.05 });
  const turned = imgTex(imTurned, false); turned.repeat.set(1, 1);
  const finMat = new THREE.MeshStandardMaterial({ color: 0xd3d8dc, metalness: 1, roughness: 0.42, map: white, roughnessMap: turned, envMapIntensity: 1.25 });
  const knurl = imgTex(imKnurl, false); knurl.repeat.set(10, 4);
  const gripMat = new THREE.MeshStandardMaterial({ color: 0x3a3f44, metalness: 0.95, roughness: 0.34, map: white, roughnessMap: white, bumpMap: knurl, bumpScale: 2.2, envMapIntensity: 1.1 });
  const steel = new THREE.MeshStandardMaterial({ color: 0xe6e2da, map: white, roughnessMap: white, metalness: 1, roughness: 0.2, envMapIntensity: 1.5 });
  const steelDark = new THREE.MeshStandardMaterial({ color: 0xc9c5bd, map: white, roughnessMap: white, metalness: 1, roughness: 0.3, envMapIntensity: 1.4 });
  const bakelite = new THREE.MeshPhysicalMaterial({ color: 0x0c0d0f, metalness: 0, roughness: 0.32, clearcoat: 0.8, clearcoatRoughness: 0.15 });
  const paint = new THREE.MeshPhysicalMaterial({ color: 0x1a6a8a, metalness: 0, roughness: 0.4, clearcoat: 0.5, clearcoatRoughness: 0.2 });
  const pinW = new THREE.MeshPhysicalMaterial({ color: 0xf1efe9, metalness: 0, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.05 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x141517, map: white, roughnessMap: white, metalness: 0, roughness: 0.72 });
  const braid = imgTex(imBraid, true); braid.repeat.set(110, 2);
  const cordMat = new THREE.MeshStandardMaterial({ map: braid, roughnessMap: white, metalness: 0.55, roughness: 0.45, bumpMap: braid, bumpScale: 1.5 });

  await yieldNow();
  // ---------- geometry (world frame: length = X, blades at -X; height = Y; width = Z) ----------
  const clipper = new THREE.Group();
  const add = (geo, mat, parent = clipper, cast = true) => { const m = new THREE.Mesh(geo, mat); m.castShadow = cast; m.receiveShadow = true; parent.add(m); return m; };
  // plan outline: wide flat head at the blades, gentle taper, round tail
  function plan(inset) {
    const s = new THREE.Shape();
    const F = -2.25, hw = 0.76 - inset, tw = 0.6 - inset, R = 2.45 - inset;
    s.moveTo(F + inset + 0.16, -hw);
    s.lineTo(-1.2, -hw);
    s.bezierCurveTo(-0.2, -hw, 0.8, -tw, 1.75, -tw);
    s.bezierCurveTo(R, -tw, R + 0.12, -tw * 0.45, R + 0.12, 0);
    s.bezierCurveTo(R + 0.12, tw * 0.45, R, tw, 1.75, tw);
    s.bezierCurveTo(0.8, tw, -0.2, hw, -1.2, hw);
    s.lineTo(F + inset + 0.16, hw);
    s.quadraticCurveTo(F + inset, hw, F + inset, hw - 0.16);
    s.lineTo(F + inset, -hw + 0.16);
    s.quadraticCurveTo(F + inset, -hw, F + inset + 0.16, -hw);
    return s;
  }
  const flat = geo => { geo.rotateX(-Math.PI / 2); return geo; }; // extrude depth -> +Y
  // gloss-black lower housing
  const lowG = flat(new THREE.ExtrudeGeometry(plan(0.16), { depth: 0.24, bevelEnabled: true, bevelThickness: 0.13, bevelSize: 0.15, bevelSegments: 6, curveSegments: 40 }));
  add(lowG, bakelite).position.y = 0.14;
  // polished chrome upper shell, flat top
  const topG = flat(new THREE.ExtrudeGeometry(plan(0.2), { depth: 0.2, bevelEnabled: true, bevelThickness: 0.2, bevelSize: 0.2, bevelSegments: 10, curveSegments: 48 }));
  add(topG, chrome).position.y = 0.58;
  const TOP = 0.58 + 0.2 + 0.2; // flat top surface
  // seam band between shells
  const seamG = flat(new THREE.ExtrudeGeometry(plan(0.01), { depth: 0.035, bevelEnabled: false, curveSegments: 48 }));
  add(seamG, steelDark).position.y = 0.53;

  // racing stripe + white pinstripes on the flat top (front half)
  const band = (z0, z1, x0, x1, mat, h) => {
    const sh = new THREE.Shape(); sh.moveTo(x0, z0); sh.lineTo(x1, z0); sh.lineTo(x1, z1); sh.lineTo(x0, z1); sh.lineTo(x0, z0);
    const g = flat(new THREE.ExtrudeGeometry(sh, { depth: h, bevelEnabled: false }));
    const m = add(g, mat, clipper, false); m.position.y = TOP; return m;
  };
  band(-0.13, 0.13, -1.95, 0.25, paint, 0.006);
  band(-0.2, -0.165, -1.95, 0.25, pinW, 0.006);
  band(0.165, 0.2, -1.95, 0.25, pinW, 0.006);

  // longitudinal cooling fins over a dark recessed vent plate (rear half of the top)
  const vent = new THREE.Shape(); { const x0 = 0.45, x1 = 2.05, w = 0.36, r = 0.1;
    vent.moveTo(x0 + r, -w); vent.lineTo(x1 - r, -w); vent.quadraticCurveTo(x1, -w, x1, -w + r); vent.lineTo(x1, w - r); vent.quadraticCurveTo(x1, w, x1 - r, w);
    vent.lineTo(x0 + r, w); vent.quadraticCurveTo(x0, w, x0, w - r); vent.lineTo(x0, -w + r); vent.quadraticCurveTo(x0, -w, x0 + r, -w); }
  add(flat(new THREE.ExtrudeGeometry(vent, { depth: 0.008, bevelEnabled: false })), bakelite, clipper, false).position.y = TOP;
  for (let i = 0; i < 6; i++) {
    const z = -0.275 + i * 0.11;
    const rib = new THREE.Shape(); const x0 = 0.55, x1 = 1.95, hw = 0.026;
    rib.moveTo(x0 + hw, -hw); rib.lineTo(x1 - hw, -hw); rib.absarc(x1 - hw, 0, hw, -Math.PI / 2, Math.PI / 2, false); rib.lineTo(x0 + hw, hw); rib.absarc(x0 + hw, 0, hw, Math.PI / 2, Math.PI * 1.5, false);
    const g = flat(new THREE.ExtrudeGeometry(rib, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.008, bevelSegments: 3, curveSegments: 10 }));
    const m = add(g, finMat); m.position.set(0, TOP + 0.012, z);
  }

  // knurled thumb-grip panels on both sides of the lower housing
  for (const sgn of [-1, 1]) {
    const pg = new THREE.ExtrudeGeometry(roundedRect(1.25, 0.2, 0.06), { depth: 0.03, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2 });
    const pm = add(pg, gripMat);
    const zEdge = 0.635; // housing half-width around x = 1.1
    pm.position.set(1.15, 0.33, sgn * zEdge);
    pm.rotation.y = sgn > 0 ? -0.035 : Math.PI + 0.035;
  }

  // blade set: bakelite carrier, wide stationary blade, cutting blade + drive lug
  const bladeTilt = new THREE.Group();
  bladeTilt.position.set(-2.12, 0.36, 0);
  bladeTilt.rotation.z = 0.2;
  clipper.add(bladeTilt);
  const orientBlade = g => { g.rotateX(-Math.PI / 2); g.rotateY(Math.PI / 2); return g; }; // shape y -> -X, width -> Z, thickness -> +Y
  const carrierG = orientBlade(new THREE.ExtrudeGeometry(roundedRect(1.44, 0.5, 0.08), { depth: 0.16, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 3 }));
  carrierG.translate(-0.12, -0.2, 0);
  add(carrierG, bakelite, bladeTilt);
  const statG = orientBlade(new THREE.ExtrudeGeometry(bladeShape(1.56, 0.5, 0.74, 24, 0.012, 0.08), { depth: 0.045, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006, bevelSegments: 2, curveSegments: 3 }));
  add(statG, steel, bladeTilt).position.y = -0.02;
  const cutter = new THREE.Group(); bladeTilt.add(cutter);
  const cutG = orientBlade(new THREE.ExtrudeGeometry(bladeShape(1.34, 0.44, 0.65, 18, 0.014, 0.06), { depth: 0.032, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.005, bevelSegments: 2, curveSegments: 3 }));
  add(cutG, steelDark, cutter).position.y = 0.033;
  const lugG = orientBlade(new THREE.ExtrudeGeometry(roundedRect(0.42, 0.2, 0.05), { depth: 0.05, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2 }));
  lugG.translate(-0.2, 0.075, 0);
  add(lugG, steel, cutter);

  // taper lever on the +Z side: pivot boss + flat chrome lever ending in a ribbed paddle
  const bossG = new THREE.CylinderGeometry(0.11, 0.12, 0.06, 40); bossG.rotateX(Math.PI / 2);
  add(bossG, chrome).position.set(-1.55, 0.55, 0.79);
  const lev = new THREE.Shape();
  lev.moveTo(-1.55, 0.49);
  lev.lineTo(-1.0, 0.6); lev.lineTo(-0.98, 0.56);
  lev.quadraticCurveTo(-0.96, 0.53, -0.92, 0.53); lev.lineTo(-0.6, 0.53);
  lev.quadraticCurveTo(-0.52, 0.53, -0.52, 0.61); lev.lineTo(-0.52, 0.71);
  lev.quadraticCurveTo(-0.52, 0.79, -0.6, 0.79); lev.lineTo(-0.92, 0.79);
  lev.quadraticCurveTo(-0.96, 0.79, -0.98, 0.76); lev.lineTo(-1.0, 0.7);
  lev.lineTo(-1.55, 0.61); lev.absarc(-1.55, 0.55, 0.06, Math.PI / 2, Math.PI * 1.5, false);
  const levG = new THREE.ExtrudeGeometry(lev, { depth: 0.035, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 3, curveSegments: 12 });
  add(levG, chrome).position.z = 0.815;
  for (let i = 0; i < 4; i++) {
    const g = new THREE.BoxGeometry(0.03, 0.2, 0.02);
    add(g, steelDark).position.set(-0.86 + i * 0.075, 0.66, 0.875);
  }
  const capG = new THREE.CylinderGeometry(0.045, 0.045, 0.03, 24); capG.rotateX(Math.PI / 2);
  add(capG, steelDark).position.set(-1.55, 0.55, 0.87);

  // rocker switch on the -Z side
  const plateG = new THREE.ExtrudeGeometry(roundedRect(0.42, 0.22, 0.07), { depth: 0.03, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 2 });
  plateG.rotateY(Math.PI);
  add(plateG, chrome).position.set(-0.9, 0.36, -0.73);
  const rockG = new THREE.ExtrudeGeometry(roundedRect(0.3, 0.12, 0.05), { depth: 0.05, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.01, bevelSegments: 2 });
  rockG.rotateY(Math.PI);
  const rock = add(rockG, bakelite); rock.position.set(-0.9, 0.36, -0.76); rock.rotation.x = 0.0; rock.rotation.y = 0.12;

  // rubber strain relief (axis along +X) with ribs
  const bootP = [V2(0, 0), V2(0.2, 0)];
  for (let i = 0; i < 6; i++) { const y = 0.02 + i * 0.08, r = 0.2 - i * 0.016; bootP.push(V2(r, y), V2(r - 0.022, y + 0.04)); }
  bootP.push(V2(0.1, 0.52), V2(0.085, 0.56), V2(0, 0.56));
  const bootG = new THREE.LatheGeometry(bootP, 40); bootG.rotateZ(-Math.PI / 2); // lathe +Y -> +X
  add(bootG, rubber).position.set(2.5, 0.5, 0);

  // braided cord: from the boot down onto the bench and away in a lazy S
  const cr = 0.07, lie = cr;
  const cord = new THREE.CatmullRomCurve3([
    new THREE.Vector3(3.0, 0.5, 0), new THREE.Vector3(3.35, 0.46, 0), new THREE.Vector3(3.75, 0.25, 0.08),
    new THREE.Vector3(4.15, lie, 0.3), new THREE.Vector3(4.6, lie, 0.85), new THREE.Vector3(4.7, lie, 1.55),
    new THREE.Vector3(4.25, lie, 2.05), new THREE.Vector3(3.4, lie, 2.25), new THREE.Vector3(2.4, lie, 2.4), new THREE.Vector3(1.4, lie, 2.95), new THREE.Vector3(0.9, lie, 3.9)
  ], false, 'centripetal');
  add(new THREE.TubeGeometry(cord, 260, cr, 14, false), cordMat);

  const benchX = 0; // body already rests on y = 0
  const turn = new THREE.Group(); // animated yaw
  turn.add(clipper);
  scene.add(turn);
  clipper.position.x = -0.1; // centre of mass roughly over the pivot

  // bench: soft shadow catcher + contact blob
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.5 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; scene.add(ground);
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 3.0), new THREE.MeshBasicMaterial({ map: imgTex(imContact, false), transparent: true, depthWrite: false }));
  blob.rotation.x = -Math.PI / 2; blob.position.y = 0.004;
  turn.add(blob);

  // ---------- framing ----------
  const view = env.view || {}, size = { w: env.w, h: env.h };
  function frame() {
    const w = size.w || 1, h = size.h || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const narrow = w / h < 1.1, phone = w < 600;
    const dist = phone ? 12.4 : narrow ? (view.distNarrow || 17) : (view.dist || 14.5);
    camera.fov = narrow ? 30 : 26;
    camera.position.set(2.2, dist * 0.52, dist * 0.86);
    camera.lookAt(phone ? -0.25 : narrow ? 0.2 : 0.4, phone ? 0.2 : 0.55, 0.3);
    camera.updateProjectionMatrix();
  }

  // ---------- animation ----------
  const base = { yaw: 0.52 };
  let rev = 0, revTarget = 0, t = 0, running = false, visible = true, hidden = false, idleUntil = 0, last = 0, rafId = 0, live = false;
  function pose(dt) {
    t += dt;
    const sway = reduce ? 0 : Math.sin(t * 0.32) * 0.42 + Math.sin(t * 0.13) * 0.12;
    turn.rotation.y = base.yaw + sway;
    rev += (revTarget - rev) * Math.min(1, dt * 7);
    const buzz = reduce ? 0 : rev;
    cutter.position.z = Math.sin(t * 190) * 0.026 * buzz;
    clipper.position.z = Math.sin(t * 157) * 0.006 * buzz;
    clipper.rotation.x = Math.sin(t * 131) * 0.004 * buzz;
  }
  function loop(now) {
    rafId = 0;
    const dt = Math.min(0.05, (now - (last || now)) / 1000); last = now;
    pose(dt);
    renderer.render(scene, camera);
    if (visible && !hidden && !reduce && (now < idleUntil || rev > 0.01 || revTarget > 0)) rafId = raf(loop);
    else { running = false; last = 0; }
  }
  function wake(ms = 7000) {
    if (!live) return;
    if (reduce) { renderer.render(scene, camera); return; }
    idleUntil = performance.now() + ms;
    if (!running && visible && !hidden) { running = true; rafId = raf(loop); }
  }
  function setRev(on) {          // the page also toggles .revving on the hero (clipper-rev event)
    revTarget = on ? 1 : 0;
    wake(4000);
  }

  // ---------- warm up: upload textures, compile every shader, then draw the first frame ----------
  frame();
  pose(0);
  scene.traverse(o => { if (o.isMesh) for (const k of ['map', 'roughnessMap', 'bumpMap']) if (o.material[k]) renderer.initTexture(o.material[k]); });
  await yieldNow();
  await renderer.compileAsync(scene, camera);
  await yieldNow();
  // draw inside an animation frame (an OffscreenCanvas shows what is drawn there), then let it land
  await new Promise(r => raf(() => { renderer.render(scene, camera); r(); }));
  await new Promise(r => raf(r));

  // the page fades this first frame in over the poster, then calls go()
  return {
    go() { if (!env.still) { live = true; wake(8000); } },
    resize(w, h) { size.w = w; size.h = h; frame(); renderer.render(scene, camera); },
    rev: setRev,
    wake: ms => wake(ms || 4000),
    pmove() { if (!running) wake(4000); },
    visible(v) { visible = v; if (visible) wake(5000); },
    hidden(h) { hidden = h; if (!hidden && visible) wake(4000); },
  };
}
