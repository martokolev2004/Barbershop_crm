// «Бербер» — cut-glass kolonya bottle with a brass sprinkler cap, a pomegranate-red silk tassel
// and a folded hot towel, standing on the marble ledge of the hero (the ledge itself is HTML).
// Octagonal cut-glass body (V-groove diamond cuts as a baked normal map), heavy base, pale lemon kolonya
// with a meniscus, knurled brass collar, onion-dome sprinkler rose with holes, pointed finial.
// Glass is drawn as two layers (tint + reflection-only layer whose alpha follows its brightness),
// so it reads as clear glass over the tiled wall without a transmission pass.
// Works on the main thread and inside a module worker (OffscreenCanvas): no DOM access here.
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const THREE_URL = 'https://cdn.jsdelivr.net/npm/three@0.160.0/';
const V2 = (x, y) => new THREE.Vector2(x, y);
const yieldNow = () => new Promise(r => setTimeout(r));
const raf = self.requestAnimationFrame ? f => self.requestAnimationFrame(f) : f => setTimeout(() => f(performance.now()), 16);

// three.js addons import the bare 'three' specifier, which a worker cannot resolve
async function addon(path) {
  const src = await (await fetch(THREE_URL + 'examples/jsm/' + path)).text();
  const url = URL.createObjectURL(new Blob([src.replace(/from\s*'three'/g, `from '${THREE_URL}build/three.module.js'`)], { type: 'text/javascript' }));
  try { return await import(url); } finally { URL.revokeObjectURL(url); }
}
async function loadBitmap(url) {
  const blob = await (await fetch(url)).blob();
  return createImageBitmap(blob, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
}
function imgTex(im, srgb, rx = 1, ry = 1) {
  const t = new THREE.Texture(im);
  t.flipY = false;
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
}

// reflection-only glass: black diffuse, Fresnel reflections; alpha = brightness, premultiplied,
// so dark parts stay see-through and highlights add light over the page behind the canvas
function reflectMat(opts) {
  const m = new THREE.MeshStandardMaterial({
    color: 0x000000, metalness: 0, roughness: 0.03, flatShading: true,
    transparent: true, premultipliedAlpha: true, depthWrite: false, ...opts,
  });
  m.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <premultiplied_alpha_fragment>',
      'gl_FragColor.a = clamp(max(gl_FragColor.r, max(gl_FragColor.g, gl_FragColor.b)) * 1.15, 0.0, 1.0);');
  };
  m.customProgramCacheKey = () => 'reflect-alpha';
  return m;
}

// bake each part's transform into its geometry and join them (one draw call per material)
function merge(parts) {
  const pos = [], nor = [];
  for (const [g, m] of parts) {
    const gg = (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(m);
    pos.push(gg.attributes.position.array); nor.push(gg.attributes.normal.array);
  }
  const join = arrs => { const out = new Float32Array(arrs.reduce((n, a) => n + a.length, 0)); let o = 0; for (const a of arrs) { out.set(a, o); o += a.length; } return out; };
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(join(pos), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(join(nor), 3));
  return g;
}
const tmp = new THREE.Object3D();
const mtx = (p, r, q) => { tmp.position.copy(p); if (q) tmp.quaternion.copy(q); else tmp.rotation.set(r.x, r.y, r.z); tmp.updateMatrix(); return tmp.matrix.clone(); };

// tinted glass body: clearer where we look straight through, darker and denser at grazing angles
// (thick glass edges), so the octagon reads as solid cut glass without a transmission pass
function glassMat(opts, a0, a1, dark) {
  const m = new THREE.MeshStandardMaterial({ metalness: 0, roughness: 0.1, transparent: true, depthWrite: false, flatShading: true, ...opts });
  m.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n  float frs = pow(1.0 - clamp(abs(dot(normal, normalize(vViewPosition))), 0.0, 1.0), 1.6);\n  diffuseColor.a = mix(' + a0.toFixed(3) + ', ' + a1.toFixed(3) + ', frs);')
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\n  gl_FragColor.rgb *= mix(1.0, ' + dark.toFixed(3) + ', frs);');
  };
  m.customProgramCacheKey = () => 'glass' + a0 + a1 + dark;
  return m;
}

function roundedRect(w, h, r) {
  const s = new THREE.Shape(), x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

// env: { canvas, w, h, dpr, small, reduce, base, still }
export async function buildBottle(env) {
  const { canvas, reduce, small } = env;
  const imgs = Promise.all(['tex-cut.png', 'tex-towel.webp', 'tex-shadow.webp'].map(n => loadBitmap(env.base + n)));
  imgs.catch(() => {});
  const attrs = { alpha: true, depth: true, stencil: false, antialias: true, premultipliedAlpha: true, preserveDrawingBuffer: !!env.keep, powerPreference: 'high-performance' };
  let gl = null;
  try { gl = canvas.getContext('webgl2', attrs) || canvas.getContext('webgl', attrs); } catch (e) { gl = null; }
  if (!gl) return false;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: true, alpha: true, premultipliedAlpha: true, preserveDrawingBuffer: !!env.keep }); }
  catch (e) { return false; }
  renderer.setPixelRatio(env.pr || Math.min(env.dpr || 1, small ? 1.25 : 1.5));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  const { RoomEnvironment } = await addon('environments/RoomEnvironment.js');
  const [imCut, imTowel, imShadow] = await imgs;
  await yieldNow();

  // ---------- environment: a dim room with tall window strips, so the glass has crisp highlights ----------
  const scene = new THREE.Scene();
  const room = new RoomEnvironment();
  room.traverse(o => {
    if (o.isMesh && o.material && o.material.side === THREE.BackSide) { o.material = o.material.clone(); o.material.color.set(0x24393b); }
  });
  const lightBox = (w, h, d, c, k, x, y, z) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) }));
    m.position.set(x, y, z); room.add(m);
  };
  lightBox(1.6, 16, 0.6, 0xfff3e0, 6.0, -7.5, 5, 4);      // tall window left
  lightBox(1.0, 16, 0.5, 0xe8fbf8, 4.5, 7.8, 5, 2.5);
  lightBox(0.5, 16, 0.5, 0xffffff, 5.0, 3.5, 5, 9);         // narrow strip front-right for facet glints     // tall window right
  lightBox(10, 0.5, 3, 0xfff1dc, 2.2, 0, 13, 1);           // skylight
  lightBox(16, 2.2, 0.4, 0x5fb3ad, 0.5, 0, 4, -10);         // tiled wall glow (teal)
  lightBox(16, 0.6, 0.4, 0xf3efe6, 0.35, 0, -1.5, 10);      // low front fill (steam white)
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(room, 0.025).texture;
  pmrem.dispose();
  room.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  room.dispose();
  await yieldNow();

  const key = new THREE.DirectionalLight(0xfff0dc, 1.6);
  key.position.set(-4, 9, 6); scene.add(key);
  const rim = new THREE.DirectionalLight(0xbfeee8, 1.1);
  rim.position.set(5, 5, -6); scene.add(rim);

  // ---------- materials ----------
  const brass = new THREE.MeshStandardMaterial({ color: 0xd2a75a, metalness: 1, roughness: 0.26 });
  const brassDark = new THREE.MeshStandardMaterial({ color: 0x8c6a2e, metalness: 1, roughness: 0.42 });
  const holeMat = new THREE.MeshStandardMaterial({ color: 0x0d0a06, metalness: 0, roughness: 1 });
  const cutTex = imgTex(imCut, false, 8, -1);
  const nScale = new THREE.Vector2(1.5, -1.5);
  const tint = glassMat({ color: 0x9fc4ba, normalMap: cutTex, normalScale: nScale }, 0.16, 0.9, 0.28);
  const tintIn = glassMat({ color: 0x3e5a54, side: THREE.BackSide }, 0.42, 0.7, 0.55);
  const tintBase = glassMat({ color: 0x4d6c64 }, 0.72, 0.95, 0.45);
  const reflFront = reflectMat({ envMapIntensity: 2.6, normalMap: cutTex, normalScale: nScale });
  const liquid = new THREE.MeshStandardMaterial({ color: 0xf4d97a, emissive: 0x3d2f06, metalness: 0, roughness: 0.25, transparent: true, opacity: 0.6, depthWrite: false, flatShading: true });
  const liquidTop = reflectMat({ envMapIntensity: 3.0 });
  const silk = new THREE.MeshStandardMaterial({ color: 0x9e1f30, roughness: 0.5, metalness: 0.05 });
  const silkDark = new THREE.MeshStandardMaterial({ color: 0x7a1424, roughness: 0.6 });
  const towelTex = imgTex(imTowel, false, 3, 3);
  const towel = new THREE.MeshStandardMaterial({ color: 0xf3f0e8, bumpMap: towelTex, bumpScale: 1.2, roughness: 0.95, metalness: 0 });
  const stripe = new THREE.MeshStandardMaterial({ color: 0x1f6c6c, roughness: 0.9 });
  const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, alphaMap: imgTex(imShadow, false), transparent: true, opacity: 0.85, depthWrite: false });
  await yieldNow();

  // ---------- bottle ----------
  const bottle = new THREE.Group();
  const SEG = 8;
  const add = (g, m, parent = bottle, order = 0) => { const o = new THREE.Mesh(g, m); o.renderOrder = order; parent.add(o); return o; };

  // outer glass profile: thick base, straight octagonal body, stepped cut shoulder, neck, lip
  const R = 0.85;
  const outer = [
    V2(0, 0), V2(R - 0.08, 0), V2(R - 0.015, 0.04), V2(R, 0.12), V2(R, 0.3),
    V2(R - 0.01, 2.62), V2(R - 0.025, 2.72),
    V2(0.74, 2.8), V2(0.62, 2.95), V2(0.5, 3.06), V2(0.38, 3.17), V2(0.3, 3.26),
    V2(0.27, 3.36), V2(0.27, 3.72), V2(0.31, 3.75), V2(0.31, 3.8), V2(0.24, 3.82),
  ];
  const outerG = new THREE.LatheGeometry(outer, SEG, Math.PI / SEG);
  { // v follows height on the body (cut pattern), flat rows above and below
    const pos = outerG.attributes.position, uv = outerG.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setY(i, Math.min(1, Math.max(0, (pos.getY(i) - 0.34) / 2.26)));
  }
  add(outerG, tintIn, bottle, 1);          // inner back wall
  add(outerG, tint, bottle, 5);
  add(outerG, reflFront, bottle, 7);
  // heavy glass base: dense green-grey core with a bright internal reflection line
  const baseG = new THREE.LatheGeometry([V2(0, 0.02), V2(R - 0.1, 0.02), V2(R - 0.04, 0.06), V2(R - 0.03, 0.27), V2(R - 0.14, 0.31), V2(0, 0.33)], SEG, Math.PI / SEG);
  add(baseG, tintBase, bottle, 2);
  const lineG = new THREE.TorusGeometry(R - 0.09, 0.014, 4, SEG, Math.PI * 2); lineG.rotateX(Math.PI / 2); lineG.rotateY(Math.PI / SEG);
  add(lineG, liquidTop, bottle, 8).position.y = 0.3;
  const line2 = add(lineG, liquidTop, bottle, 8); line2.position.y = 0.05; line2.scale.setScalar(1.06);
  // one bright vertical specular strip on every facet (the window caught in each flat face)
  const glint = new THREE.MeshBasicMaterial({ color: 0xfffaf0, transparent: true, opacity: 0.3, depthWrite: false });
  const fw = 2 * R * Math.sin(Math.PI / SEG), fd = R * Math.cos(Math.PI / SEG) + 0.006;
  const glintG = new THREE.PlaneGeometry(fw * 0.07, 2.0); glintG.translate(-fw * 0.22, 0, fd);
  const glintG2 = new THREE.PlaneGeometry(fw * 0.025, 1.9); glintG2.translate(-fw * 0.1, 0, fd);
  for (let k = 0; k < SEG; k++) {
    const a = (k * 2 * Math.PI) / SEG;
    for (const g of [glintG, glintG2]) { const m = add(g, glint, bottle, 9); m.rotation.y = a; m.position.y = 1.38; }
  }
  // bright cut edges where the eight faces meet
  const edgeG = new THREE.CylinderGeometry(0.014, 0.014, 2.4, 6);
  for (let k = 0; k < SEG; k++) {
    const a = Math.PI / SEG + (k * 2 * Math.PI) / SEG;
    const e = add(edgeG, liquidTop, bottle, 8); e.position.set(Math.sin(a) * R, 1.42, Math.cos(a) * R);
  }
  // lemon kolonya up to just under the shoulder: pale-yellow body, flat surface, bright meniscus
  const fill = 2.42, IR = R - 0.08;
  const inner = [V2(0, 0.33), V2(IR - 0.03, 0.33), V2(IR, 0.37), V2(IR, fill)];
  const liqG = new THREE.LatheGeometry(inner, SEG, Math.PI / SEG);
  add(liqG, liquid, bottle, 3);
  const topG = new THREE.CircleGeometry(IR, SEG, Math.PI / SEG); topG.rotateX(-Math.PI / 2);
  add(topG, liquid, bottle, 3).position.y = fill;
  add(topG, liquidTop, bottle, 4).position.y = fill + 0.002;
  const menG = new THREE.TorusGeometry(IR * 0.99, 0.022, 4, SEG, Math.PI * 2); menG.rotateX(Math.PI / 2); menG.rotateY(Math.PI / SEG);
  add(menG, liquidTop, bottle, 6).position.y = fill + 0.01;
  // the glass neck inside the collar shows as a darker core
  const neckG = new THREE.CylinderGeometry(0.2, 0.2, 0.5, SEG, 1, true);
  add(neckG, tintIn, bottle, 1).position.y = 3.3;

  // brass sprinkler: knurled collar, small domed rose with holes, short finial
  const collar = [V2(0.27, 3.5), V2(0.33, 3.5), V2(0.345, 3.53), V2(0.345, 3.84), V2(0.33, 3.87), V2(0.29, 3.87)];
  add(new THREE.LatheGeometry(collar, 48), brass);
  const ribG = new THREE.BoxGeometry(0.024, 0.2, 0.024), ribs = [];
  for (let i = 0; i < 32; i++) {                          // knurl ribs
    const a = (i / 32) * Math.PI * 2;
    ribs.push([ribG, mtx(new THREE.Vector3(Math.cos(a) * 0.347, 3.685, Math.sin(a) * 0.347), new THREE.Euler(0, -a, 0))]);
  }
  add(merge(ribs), brassDark);
  const beadG = new THREE.TorusGeometry(0.345, 0.02, 8, 48); beadG.rotateX(Math.PI / 2);
  add(beadG, brass).position.y = 3.54; add(beadG, brass).position.y = 3.83;
  const dome = [
    V2(0.29, 3.87), V2(0.16, 3.9), V2(0.13, 3.96), V2(0.15, 4.0), V2(0.22, 4.04),
    V2(0.27, 4.1), V2(0.28, 4.16), V2(0.25, 4.23), V2(0.18, 4.29), V2(0.09, 4.33), V2(0, 4.345),
  ];
  add(new THREE.LatheGeometry(dome, 48), brass);
  const ringG = new THREE.TorusGeometry(0.28, 0.014, 8, 48); ringG.rotateX(Math.PI / 2);
  add(ringG, brassDark).position.y = 4.15;
  // rose holes on the upper dome
  const holeG = new THREE.CircleGeometry(0.018, 10);
  const holeRows = [[4.22, 0.258, 12], [4.28, 0.19, 9], [4.325, 0.11, 5]];
  const dir = new THREE.Vector3(), up = new THREE.Vector3(0, 0, 1), holes = [], q = new THREE.Quaternion();
  for (const [y, r, n] of holeRows) {
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + y * 3;
      dir.set(Math.cos(a) * 0.7, 0.72, Math.sin(a) * 0.7).normalize();
      q.setFromUnitVectors(up, dir);
      holes.push([holeG, mtx(new THREE.Vector3(Math.cos(a) * (r + 0.006), y + 0.006, Math.sin(a) * (r + 0.006)), null, q)]);
    }
  }
  add(merge(holes), holeMat);
  const fin = [V2(0, 4.33), V2(0.045, 4.34), V2(0.055, 4.38), V2(0.03, 4.42), V2(0.012, 4.47), V2(0, 4.48)];
  add(new THREE.LatheGeometry(fin, 24), brass);
  await yieldNow();

  // pomegranate-red silk cord tied round the neck, its tassel resting on the shoulder
  const cordG = new THREE.TorusGeometry(0.285, 0.034, 8, 40); cordG.rotateX(Math.PI / 2);
  add(cordG, silk).position.y = 3.42;
  const ta = -0.62; // tassel angle around the neck (towards the viewer, slightly right)
  const tx = Math.sin(ta), tz = Math.cos(ta);
  const dropC = new THREE.CatmullRomCurve3([
    new THREE.Vector3(tx * 0.31, 3.41, tz * 0.31), new THREE.Vector3(tx * 0.4, 3.2, tz * 0.4),
    new THREE.Vector3(tx * 0.62, 2.98, tz * 0.62), new THREE.Vector3(tx * 0.82, 2.76, tz * 0.82), new THREE.Vector3(tx * 0.885, 2.5, tz * 0.885),
  ]);
  add(new THREE.TubeGeometry(dropC, 40, 0.026, 6, false), silk);
  const knot0 = add(new THREE.SphereGeometry(0.06, 14, 10), silk); knot0.position.set(tx * 0.32, 3.41, tz * 0.32);
  const tasselTop = new THREE.Vector3(tx * 0.9, 2.47, tz * 0.9);
  const knot = add(new THREE.SphereGeometry(0.075, 16, 12), silk); knot.position.copy(tasselTop);
  const capT = add(new THREE.CylinderGeometry(0.06, 0.08, 0.12, 16), brass); capT.position.copy(tasselTop).y -= 0.08;
  const skirtP = [V2(0.001, 0), V2(0.07, 0), V2(0.1, -0.15), V2(0.12, -0.36), V2(0.13, -0.5), V2(0.001, -0.52)];
  const skirtG = new THREE.LatheGeometry(skirtP, 28);
  const skirt = add(skirtG, silk); skirt.position.copy(tasselTop).y -= 0.14;
  const thG = new THREE.BoxGeometry(0.012, 0.44, 0.012), threads = [];
  for (let i = 0; i < 28; i++) {                           // threads
    const a = (i / 28) * Math.PI * 2;
    threads.push([thG, mtx(new THREE.Vector3(tasselTop.x + Math.cos(a) * 0.113, tasselTop.y - 0.39, tasselTop.z + Math.sin(a) * 0.113), new THREE.Euler(Math.sin(a) * 0.08, 0, -Math.cos(a) * 0.08))]);
  }
  add(merge(threads), silkDark);
  await yieldNow();

  // ---------- folded hot towel: rounded fold edges face the viewer, teal hammam stripes wrap the folds ----------
  const towelG = new THREE.Group();
  const fold = (w, d, h, y, dx, mat = towel, z0 = -d / 2) => {
    const g = new THREE.ExtrudeGeometry(roundedRect(w, h, h * 0.49), { depth: d, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.035, bevelSegments: 3, curveSegments: 7 });
    g.translate(0, 0, z0);
    const m = new THREE.Mesh(g, mat); m.position.set(dx, y, 0); towelG.add(m); return m;
  };
  const layers = [[1.9, 2.3, 0.27, 0.135, 0], [1.84, 2.26, 0.26, 0.395, 0.04], [1.72, 2.2, 0.25, 0.645, -0.03]];
  for (const [w, d, h, y, dx] of layers) {
    fold(w, d, h, y, dx);
    const sg = new THREE.ExtrudeGeometry(roundedRect(w + 0.012, h + 0.012, (h + 0.012) * 0.49), { depth: 0.05, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.037, bevelSegments: 3, curveSegments: 7 });
    for (const z of [-0.78, -0.66, 0.66, 0.78]) {          // stripes: thin slices a hair larger than the fold
      const m = new THREE.Mesh(sg, stripe); m.position.set(dx, y, z * d / 2.3 - 0.025); towelG.add(m);
    }
  }
  towelG.position.set(1.55, 0, 0.95);
  towelG.scale.setScalar(0.82);
  towelG.rotation.y = Math.PI / 2 - 0.42;
  scene.add(towelG);

  const spin = new THREE.Group();
  spin.add(bottle);
  spin.position.set(-0.45, 0, 0);
  scene.add(spin);

  // baked contact shadows on the (HTML) marble ledge
  const sh1 = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 2.0), shadowMat); sh1.rotation.x = -Math.PI / 2; sh1.position.set(-0.4, 0.002, 0.05); scene.add(sh1);
  const sh2 = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.4), shadowMat); sh2.rotation.x = -Math.PI / 2; sh2.rotation.z = 0.32; sh2.position.set(1.55, 0.001, 0.95); sh2.scale.setScalar(0.82); scene.add(sh2);
  await yieldNow();

  if (env.sign) {                     // still for the page sign-off: the bottle alone
    towelG.visible = sh1.visible = sh2.visible = false;
    spin.position.set(0.35, 0, 0); sh1.visible = true; sh1.position.x = 0.35;
  }

  // ---------- framing: fixed stage aspect; y = 0 lands on the ledge line ----------
  const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 100);
  const size = { w: env.w, h: env.h };
  function frame() {
    const w = size.w || 1, h = size.h || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.position.set(0.35, 3.4, 14.6);
    camera.lookAt(0.4, 2.05, 0);
    camera.updateProjectionMatrix();
  }

  // ---------- animation: slow turn so the cut facets catch the windows, then rest ----------
  const base = { yaw: 0.18 };
  let t = 0, running = false, visible = true, hidden = false, idleUntil = 0, last = 0, live = false;
  function pose(dt) {
    t += dt;
    const sway = reduce ? 0 : Math.sin(t * 0.45) * 0.5 + Math.sin(t * 0.17) * 0.18;
    bottle.rotation.y = base.yaw + sway;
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
    idleUntil = performance.now() + ms;
    if (!running && visible && !hidden) { running = true; raf(loop); }
  }

  frame();
  pose(0);
  scene.traverse(o => { if (o.isMesh) for (const k of ['map', 'bumpMap', 'alphaMap', 'normalMap']) if (o.material[k]) renderer.initTexture(o.material[k]); });
  await yieldNow();
  await renderer.compileAsync(scene, camera);
  await yieldNow();
  await new Promise(r => raf(() => { renderer.render(scene, camera); r(); }));
  await new Promise(r => raf(r));

  return {
    go() { if (!env.still) { live = true; wake(7000); } },
    resize(w, h) { size.w = w; size.h = h; frame(); renderer.render(scene, camera); },
    wake: ms => wake(ms || 4000),
    pmove() { if (!running) wake(3500); },
    visible(v) { visible = v; if (visible) wake(4000); },
    hidden(h) { hidden = h; if (!hidden && visible) wake(3000); },
  };
}
