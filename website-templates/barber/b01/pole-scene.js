// «Обсидиан» — black-lacquer barber pole with a gold-leaf spiral inside a glass tube, brass caps.
// Works on the main thread and inside a module worker (OffscreenCanvas): no DOM access here.
// Startup is split into small steps with a yield between them:
// renderer -> baked stripe textures -> environment -> materials + geometry -> compileAsync -> first frame.
// The pole turns for a few seconds, then rendering stops; scroll, pointer or touch wake it again.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.min.js';

const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.160.0/';
const yieldNow = () => new Promise(r => setTimeout(r));
const raf = self.requestAnimationFrame ? f => self.requestAnimationFrame(f) : f => setTimeout(() => f(performance.now()), 16);
const caf = self.cancelAnimationFrame ? id => self.cancelAnimationFrame(id) : id => clearTimeout(id);
// the addon imports the bare 'three' specifier, which a worker cannot resolve:
// load its source once and point it at the same three.module.min.js URL
async function addon(path) {
  const src = await (await fetch(THREE_URL + 'examples/jsm/' + path)).text();
  const url = URL.createObjectURL(new Blob([src.replace(/from\s*'three'/g, `from '${THREE_URL}build/three.module.min.js'`)], { type: 'text/javascript' }));
  try { return await import(url); } finally { URL.revokeObjectURL(url); }
}
// textures that used to be drawn pixel by pixel on load are baked to tex-pole-*.webp (same stripe pattern)
async function loadBitmap(url) {
  const blob = await (await fetch(url)).blob();
  return createImageBitmap(blob, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
}

// env: { canvas, w, h, dpr, phone, reduce, base (folder URL of the textures), still }
// Returns a small controller the page drives (resize / wake / visible / hidden / go), or false.
export async function buildPole(env) {
  const { canvas, phone, reduce } = env;
  const imgs = Promise.all(['tex-pole-color.webp', 'tex-pole-mr.webp'].map(n => loadBitmap(env.base + n)));
  imgs.catch(() => {});
  let r;
  try { r = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
  catch (e) { return false; }
  if (!r.getContext()) return false;
  r.setPixelRatio(Math.min(env.dpr || 1, phone ? 1.25 : 1.5));
  r.toneMapping = THREE.ACESFilmicToneMapping;
  r.toneMappingExposure = 1.0;
  r.outputColorSpace = THREE.SRGBColorSpace;
  const [{ RoomEnvironment }, [imC, imMR]] = await Promise.all([addon('environments/RoomEnvironment.js'), imgs]);
  const tex = (im, srgb) => {
    const t = new THREE.Texture(im);
    t.flipY = false;                      // the bitmap is already flipped
    if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.needsUpdate = true;
    return t;
  };
  const map = tex(imC, true);
  const mr = tex(imMR, false);            // G = roughness, B = metalness
  await yieldNow();

  // ---------- environment: RoomEnvironment -> PMREM once, then dispose the sources ----------
  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(r);
  const room = new RoomEnvironment(r);
  scene.environment = pm.fromScene(room, 0.04).texture;
  pm.dispose();
  room.traverse(o => { if (o.isMesh) { o.geometry.dispose(); [].concat(o.material).forEach(m => m.dispose()); } });
  await yieldNow();

  // ---------- camera, lights, materials ----------
  const cam = new THREE.PerspectiveCamera(24, 1, 0.1, 100);
  const key = new THREE.DirectionalLight(0xffe2b0, 2.4); key.position.set(-4, 6, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffc87a, 1.4); rim.position.set(5, 2, -4); scene.add(rim);
  const stripeMat = new THREE.MeshStandardMaterial({ map, metalnessMap: mr, roughnessMap: mr, metalness: 1, roughness: 1, envMapIntensity: 1.3 });
  const brass = new THREE.MeshStandardMaterial({ color: 0xd2a65e, metalness: 1, roughness: 0.22, envMapIntensity: 1.4 });
  const ebony = new THREE.MeshStandardMaterial({ color: 0x0d0b0a, metalness: 0.3, roughness: 0.25 });
  // thin glass tube: a glossy, mostly see-through shell (no transmission)
  const glass = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 0, roughness: 0.04, transparent: true, opacity: 0.16, envMapIntensity: 2.2, side: THREE.DoubleSide, depthWrite: false });
  await yieldNow();

  // ---------- geometry ----------
  const pole = new THREE.Group(); scene.add(pole);
  const L = 4.4;
  pole.add(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, L, 80, 1, true), stripeMat));
  pole.add(new THREE.Mesh(new THREE.CylinderGeometry(0.6, 0.6, L, 80, 1, true), glass));
  const lathe = (pts, mat, y, flip) => { const m = new THREE.Mesh(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], flip ? -p[1] : p[1])), 72), mat); m.position.y = y; pole.add(m); };
  // collar profile (bottom of tube upward = 0), then cap + finial
  const capPts = [[0, 0], [0.66, 0], [0.72, 0.04], [0.72, 0.14], [0.66, 0.18], [0.7, 0.22], [0.7, 0.3], [0.6, 0.34], [0.48, 0.42], [0.4, 0.5], [0.3, 0.55], [0.16, 0.58], [0.12, 0.62], [0.12, 0.7], [0, 0.7]];
  lathe(capPts, brass, L / 2, false); lathe(capPts, brass, -L / 2, true);
  const ball = new THREE.SphereGeometry(0.26, 48, 32);
  const b1 = new THREE.Mesh(ball, brass); b1.position.y = L / 2 + 0.92; pole.add(b1);
  const b2 = new THREE.Mesh(ball, brass); b2.position.y = -L / 2 - 0.92; pole.add(b2);
  const tipG = new THREE.ConeGeometry(0.08, 0.22, 32);
  const tip = new THREE.Mesh(tipG, brass); tip.position.y = L / 2 + 1.26; pole.add(tip);
  const tip2 = new THREE.Mesh(tipG, brass); tip2.rotation.z = Math.PI; tip2.position.y = -L / 2 - 1.26; pole.add(tip2);
  // ebony bands inside the collars
  const bandG = new THREE.TorusGeometry(0.62, 0.035, 12, 80);
  [L / 2 - 0.02, -L / 2 + 0.02].forEach(y => { const t = new THREE.Mesh(bandG, ebony); t.rotation.x = Math.PI / 2; t.position.y = y; pole.add(t); });

  // the camera fits the whole pole to the canvas height (same framing as poster.webp)
  function resize(w, h) {
    r.setSize(w, h, false);
    cam.aspect = w / h;
    const fh = L + 3.0, d = (fh / 2) / Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
    cam.position.set(0, 0.6, d); cam.lookAt(0, 0, 0); cam.updateProjectionMatrix();
  }
  // t = seconds of animation played so far (a pause keeps its pose, no jump on wake)
  let t = 0;
  function pose() {
    map.offset.y = mr.offset.y = -(t * 0.12) % 1;
    pole.rotation.set(0.06, t * 0.25, Math.sin(t * 0.4) * 0.03);
    pole.position.y = Math.sin(t * 0.8) * 0.05;
  }
  const render = () => r.render(scene, cam);
  resize(env.w, env.h); pose();
  await yieldNow();

  // ---------- warm up: upload textures and compile every shader before the first frame ----------
  r.initTexture(map); r.initTexture(mr);
  await r.compileAsync(scene, cam);
  await yieldNow();
  render();
  if (env.still) return {};

  // ---------- motion: turn for a few seconds, then stop ----------
  let running = false, live = false, visible = true, hidden = false, id = 0, awake = 6, last = 0;
  function loop(now) {
    if (!running) return;
    const dt = Math.min((now - last) / 1000, 0.1); last = now;
    t += dt; awake -= dt;
    pose(); render();
    if (awake <= 0) { stop(); return; }
    id = raf(loop);
  }
  function start() { if (!live || reduce || running || !visible || hidden || awake <= 0) return; running = true; last = performance.now(); id = raf(loop); }
  function stop() { running = false; caf(id); }
  return {
    go() { live = true; start(); },
    wake() { if (reduce) return; awake = Math.max(awake, 3); start(); },
    resize(w, h) { resize(w, h); render(); },
    visible(v) { visible = v; v ? start() : stop(); },
    hidden(v) { hidden = v; v ? stop() : start(); },
  };
}
