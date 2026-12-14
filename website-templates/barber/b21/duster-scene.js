// «Контур» — barber's neck-duster brush, shot like an objective Swiss studio photograph.
// Black lacquered turned handle with a signal-red end knob, brushed aluminium ferrule with two
// turned grooves, and a flat fan of dense soft bristles (instanced strands over a soft core).
// It lies on the diagonal of the hero grid and turns slowly about its own axis, with a light
// "dusting" flick. Works on the main thread and inside a module worker (no DOM access here).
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
function imgTex(im, repeat) {
  const t = new THREE.Texture(im);
  t.flipY = false;
  if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, repeat); }
  t.needsUpdate = true;
  return t;
}
// tiny deterministic random, so the poster and the live first frame are identical
function rng(seed) { return () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296); }

// env: { canvas, w, h, dpr, small, reduce, base, still }
export async function buildDuster(env) {
  const { canvas, reduce, small } = env;
  const imgs = Promise.all(['tex-shadow.png', 'tex-turned.png', 'tex-hair.webp'].map(n => loadBitmap(env.base + n)));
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
  renderer.toneMappingExposure = 1.05;
  renderer.setClearColor(0x000000, 0);
  const { RoomEnvironment } = await addon('environments/RoomEnvironment.js');
  const [imShadow, imTurned, imHair] = await imgs;
  await yieldNow();

  // ---------- environment: neutral studio (RoomEnvironment), two softboxes, PMREM once ----------
  const scene = new THREE.Scene();
  const room = new RoomEnvironment();
  const box = (w, h, d, x, y, z, k) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffffff).multiplyScalar(k) })); m.position.set(x, y, z); room.add(m); };
  box(10, 0.4, 3, -2, 12, 2, 3.0);   // overhead softbox
  box(0.4, 8, 4, -10, 5, 4, 1.6);    // left strip
  // render the studio into a small cube map first: PMREM then works at 64 px instead of 256
  // (same look on a matte/clearcoat object, a fraction of the GPU work on weak devices)
  const cubeRT = new THREE.WebGLCubeRenderTarget(64, { type: THREE.HalfFloatType });
  const cubeCam = new THREE.CubeCamera(0.1, 100, cubeRT);
  cubeCam.update(renderer, room);
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromCubemap(cubeRT.texture).texture;
  pmrem.dispose(); cubeRT.dispose();
  room.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  room.dispose();
  const key = new THREE.DirectionalLight(0xfff8ee, 1.9); key.position.set(-6, 10, 9); scene.add(key);
  const rim = new THREE.DirectionalLight(0xdfe6ee, 0.9); rim.position.set(8, 4, -6); scene.add(rim);
  await yieldNow();

  // ---------- materials ----------
  const turned = imgTex(imTurned, 3);
  const hairTex = imgTex(imHair); hairTex.colorSpace = THREE.SRGBColorSpace;
  hairTex.wrapS = THREE.RepeatWrapping; hairTex.repeat.set(3, 1);
  const lacquer = new THREE.MeshPhysicalMaterial({ color: 0x0d0d0e, roughness: 0.34, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.08 });
  const red = new THREE.MeshPhysicalMaterial({ color: 0xc81e14, roughness: 0.32, clearcoat: 1, clearcoatRoughness: 0.1 });
  const alu = new THREE.MeshStandardMaterial({ color: 0xb9bcc0, metalness: 0.9, roughness: 0.48, bumpMap: turned, bumpScale: 0.5 });
  // natural bristle: warm white, fully matte (no sheen), a little light wrap from the environment
  const fibre = new THREE.MeshStandardMaterial({ color: 0xf2e9d8, roughness: 1, metalness: 0, envMapIntensity: 0.45 });
  const core = new THREE.MeshStandardMaterial({ color: 0xfff6e6, map: hairTex, roughness: 1, metalness: 0, envMapIntensity: 0.5 });
  await yieldNow();

  // ---------- geometry (units ≈ cm, brush axis = +Y, knob at 0) ----------
  const brush = new THREE.Group();
  const lathe = (pts, mat, seg = 48) => { const m = new THREE.Mesh(new THREE.LatheGeometry(pts.map(p => V2(p[0], p[1])), seg), mat); brush.add(m); return m; };
  // clean turned ball knob in signal red, on a short collar
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1.18, 40, 28), red); ball.position.y = 1.18; brush.add(ball);
  // short, chunky black lacquered handle: collar, bead, full swell, shoulder into the ferrule
  lathe([[0.62, 2.1], [0.95, 2.25], [1.02, 2.5], [0.9, 2.72], [0.98, 2.95], [1.22, 3.6], [1.42, 5.2], [1.5, 6.8], [1.44, 8.4], [1.3, 9.6], [1.26, 10.0], [1.4, 10.2], [1.42, 10.45]], lacquer);
  const bead = new THREE.Mesh(new THREE.TorusGeometry(1.0, 0.13, 12, 44), lacquer); bead.rotation.x = Math.PI / 2; bead.position.y = 3.15; brush.add(bead);
  // matte brushed aluminium ferrule with one turned groove
  lathe([[1.38, 10.4], [1.56, 10.5], [1.6, 11.0], [1.52, 11.08], [1.52, 11.24], [1.62, 11.32], [1.66, 12.0], [1.58, 12.18], [1.3, 12.2]], alu, 56);
  await yieldNow();

  // head: a full, slightly domed thick fan of natural bristle. A textured core gives the mass,
  // instanced tapered, curved strands give the soft clumped edge.
  const H0 = 12.1;
  const prof = [[1.3, 0], [2.1, 0.9], [3.0, 2.2], [3.62, 3.6], [3.82, 4.8], [3.55, 5.9], [2.8, 6.8], [1.6, 7.35], [0, 7.55]];
  const DZ = 0.58;                                     // thick fan: oval cross-section
  const coreGeo = new THREE.LatheGeometry(prof.map(p => V2(p[0], p[1] + H0)), 64, );
  { const p = coreGeo.attributes.position; for (let k = 0; k < p.count; k++) {
      const x = p.getX(k), y = p.getY(k), z = p.getZ(k), a = Math.atan2(z, x);
      const f = 1 + 0.045 * Math.sin(a * 9 + y * 1.7) + 0.03 * Math.sin(a * 17 - y * 2.3);
      p.setXYZ(k, x * f, y, z * f * DZ); } coreGeo.computeVertexNormals(); }
  brush.add(new THREE.Mesh(coreGeo, core));
  const rAt = h => { // radius of the profile at height h (0..6.9)
    for (let i = 1; i < prof.length; i++) if (h <= prof[i][1]) { const [r0, y0] = prof[i - 1], [r1, y1] = prof[i]; return r0 + (r1 - r0) * (h - y0) / (y1 - y0); }
    return 0;
  };
  const strand = new THREE.CylinderGeometry(0.012, 0.032, 1, 3, 3, true);
  strand.translate(0, 0.5, 0);
  { const p = strand.attributes.position; for (let k = 0; k < p.count; k++) { const y = p.getY(k); p.setX(k, p.getX(k) + 0.12 * y * y); } }
  const NA = small ? 1500 : 2200, NB = small ? 2600 : 3800;
  const fan = new THREE.InstancedMesh(strand, fibre, NA + NB);
  const R = rng(21), up = new THREE.Vector3(0, 1, 0), yAx = up, dir = new THREE.Vector3(), q = new THREE.Quaternion(), spin = new THREE.Quaternion(), m4 = new THREE.Matrix4(), pos = new THREE.Vector3(), scl = new THREE.Vector3(), col = new THREE.Color(), tgt = new THREE.Vector3(), nrm = new THREE.Vector3();
  const surf = (h, a, out, k = 1) => { const r = rAt(h) * k; return out.set(Math.cos(a) * r, H0 + h, Math.sin(a) * r * DZ); };
  let i = 0;
  const put = (L) => {
    q.setFromUnitVectors(up, dir).multiply(spin.setFromAxisAngle(yAx, R() * Math.PI * 2));
    scl.set(1, L, 1); m4.compose(pos, q, scl); fan.setMatrixAt(i, m4);
    const g = 0.84 + R() * 0.16, w = R() < 0.12 ? 0.86 : 1;   // a few slightly darker natural hairs
    fan.setColorAt(i, col.setRGB(0.97 * g * w, 0.925 * g * w, 0.84 * g * w)); i++;
  };
  // A: long strands from the ferrule mouth to just past the surface (structure near the root)
  for (let n = 0; n < NA; n++) {
    const a = R() * Math.PI * 2, rr = Math.sqrt(R()) * 1.2;
    pos.set(Math.cos(a) * rr, H0 + 0.05, Math.sin(a) * rr);
    const h = 0.9 + Math.pow(R(), 0.7) * 6.5, b = a + (R() - 0.5) * 0.6;
    surf(h, b, tgt, 1.02 + R() * 0.06);
    dir.subVectors(tgt, pos); const L = dir.length() + R() * 0.45; dir.normalize(); put(L);
  }
  // B: short fuzz strands standing out of the surface -> soft, clumped silhouette and tapered tips
  for (let n = 0; n < NB; n++) {
    const h = 0.6 + Math.pow(R(), 0.6) * 6.9, a = R() * Math.PI * 2;
    surf(h, a, pos, 0.96);
    nrm.set(pos.x, (h / 7.55) * 2.2 + 0.4, pos.z / DZ).normalize();
    dir.set(nrm.x + (R() - 0.5) * 0.5, nrm.y + 0.5 + (R() - 0.5) * 0.4, nrm.z * DZ + (R() - 0.5) * 0.4).normalize();
    put(0.25 + R() * 0.4);
  }
  fan.instanceMatrix.needsUpdate = true; fan.instanceColor.needsUpdate = true;
  brush.add(fan);
  await yieldNow();

  // centre the brush on its middle, lay it on the diagonal of the grid
  brush.position.y = -9.6;
  const roll = new THREE.Group(); roll.add(brush);          // turns about the brush's own axis
  const flick = new THREE.Group(); flick.add(roll);          // "dusting" swing
  scene.add(flick);

  // soft studio shadow on the wall behind (baked), following the diagonal
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(24, 6.4), new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: imgTex(imShadow), transparent: true, opacity: 0.32, depthWrite: false }));
  shadow.position.set(0.8, -0.5, -6);
  scene.add(shadow);

  // ---------- framing: depends only on the box aspect, so the poster matches at any width ----------
  const camera = new THREE.PerspectiveCamera(18, 1, 1, 400);
  const size = { w: env.w, h: env.h };
  let tilt = 0.4;
  function frame() {
    const w = size.w || 1, h = size.h || 1, A = w / h;
    renderer.setSize(w, h, false);
    camera.aspect = A;
    tilt = A < 1.5 ? 0.6 : 0.3;                        // steeper diagonal in the tall phone box
    const span = A < 1.5 ? 24.5 : 32;                    // world width that should fill the box
    const d = span / (2 * Math.tan(THREE.MathUtils.degToRad(9)) * A);
    camera.position.set(0, 0, d);
    camera.lookAt(A < 1.5 ? 0.3 : 0.9, A < 1.5 ? 0.5 : 1.3, 0);
    camera.updateProjectionMatrix();
    flick.rotation.z = -(Math.PI / 2 - tilt);
    shadow.rotation.z = tilt;
  }

  // ---------- animation ----------
  let t = 0, running = false, visible = true, hidden = false, idleUntil = 0, last = 0, live = false, px = 0, pxT = 0, fl = -9;
  const ROLL0 = 0.5;
  function pose(dt) {
    t += dt;
    roll.rotation.y = ROLL0 + (reduce ? 0 : t * 0.55);            // slow, clearly visible turn
    // dusting flick: a quick decaying swing each time it wakes (scroll, touch, pointer)
    const ft = t - fl, sweep = reduce || ft < 0 ? 0 : 0.16 * Math.exp(-ft * 1.3) * Math.sin(ft * 7.5);
    px += (pxT - px) * Math.min(1, dt * 3);
    flick.rotation.z = -(Math.PI / 2 - tilt) + sweep + px * 0.06;
    flick.rotation.x = px * 0.05;
    flick.position.set(Math.cos(tilt) * sweep * 4, Math.sin(tilt) * sweep * 4, 0);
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
    const nowT = performance.now();
    if (nowT > idleUntil || t - fl > 2.5) fl = t;              // start a new flick
    idleUntil = nowT + ms;
    if (!running && visible && !hidden) { running = true; raf(loop); }
  }

  // ---------- warm up: upload textures, compile shaders, then first frame ----------
  frame();
  pose(0);
  renderer.initTexture(turned); renderer.initTexture(hairTex);
  await yieldNow();
  await renderer.compileAsync(scene, camera);
  await yieldNow();
  await new Promise(r => raf(() => { renderer.render(scene, camera); r(); }));
  await new Promise(r => raf(r));

  return {
    go() { if (!env.still) { live = true; wake(5000); } },
    resize(v) { size.w = v.w; size.h = v.h; frame(); pose(0); renderer.render(scene, camera); },
    wake: ms => wake(ms || 4000),
    pointer(v) { pxT = Math.max(-1, Math.min(1, v)); if (!running) wake(3000); },
    visible(v) { visible = v; if (visible) wake(4000); },
    hidden(h) { hidden = h; if (!hidden && visible) wake(3000); },
  };
}
