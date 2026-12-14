// Three.js hanging leather razor strop on a brass wall hook, with a bone-scaled
// straight razor doing the stropping stroke (spine leads, flip over the spine, back).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

// the noisy hide / stag textures are baked once to small files (tex-*.webp, drawn from the same
// seeded noise as before) and decoded off the main thread
const yieldNow = () => new Promise(r => setTimeout(r));
const bitmapTex = async (url, srgb) => {
  const loader = new THREE.ImageBitmapLoader();
  loader.setOptions({ imageOrientation: 'flipY', premultiplyAlpha: 'none' });
  const t = new THREE.Texture(await loader.loadAsync(new URL(url, import.meta.url).href));
  t.flipY = false; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.needsUpdate = true;
  return t;
};

// The studio environment (RoomEnvironment through PMREM, blur 0.04) is baked once to tex-env.webp:
// the PMREM cube-UV atlas stored as RGBE, decoded here on the GPU into the same half-float target
// PMREMGenerator would make, without the seconds of blur passes.
function loadEnvBitmap() {
  const loader = new THREE.ImageBitmapLoader();
  loader.setOptions({ imageOrientation: 'none', premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  return loader.loadAsync(new URL('tex-env.webp', import.meta.url).href);
}
async function bakedEnv(renderer, bmpP) {
  const bmp = await bmpP;
  const src = new THREE.Texture(bmp);
  src.flipY = false; src.generateMipmaps = false; src.minFilter = src.magFilter = THREE.NearestFilter; src.needsUpdate = true;
  const rt = new THREE.WebGLRenderTarget(bmp.width, bmp.height, { type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, generateMipmaps: false, depthBuffer: false });
  rt.texture.mapping = THREE.CubeUVReflectionMapping; rt.texture.name = 'PMREM.cubeUv';
  const mat = new THREE.RawShaderMaterial({
    glslVersion: THREE.GLSL3, depthTest: false, depthWrite: false, uniforms: { t: { value: src } },
    vertexShader: 'in vec3 position; void main() { gl_Position = vec4(position.xy * 2.0, 0.0, 1.0); }',
    fragmentShader: 'precision highp float; uniform sampler2D t; out vec4 o; void main() { vec4 c = texelFetch(t, ivec2(gl_FragCoord.xy), 0); o = vec4((c.rgb * 255.0 + 0.5) * exp2(c.a * 255.0 - 136.0), 1.0); }'
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat); quad.frustumCulled = false;
  const prev = renderer.getRenderTarget();
  renderer.setRenderTarget(rt); renderer.render(quad, new THREE.Camera()); renderer.setRenderTarget(prev);
  quad.geometry.dispose(); mat.dispose(); src.dispose(); bmp.close?.();
  return rt.texture;
}

// Startup is split into small steps with a yield between them, so the page stays responsive:
// textures -> environment -> geometry -> async shader compile -> first frame -> fade in over the poster.
export async function mountStrop(host) {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const texP = Promise.all([bitmapTex('tex-leather.webp', true), bitmapTex('tex-leather-bump.webp', false), bitmapTex('tex-stag.webp', true), bitmapTex('tex-stag-bump.webp', false)]);
  const envP = loadEnvBitmap();
  texP.catch(() => {}); envP.catch(() => {});
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' });
  } catch (e) { return false; }
  if (!renderer || !renderer.getContext()) return false;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, matchMedia('(max-width:600px)').matches ? 1.25 : 1.5));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.02;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const canvas = renderer.domElement;
  canvas.style.opacity = '0';
  host.appendChild(canvas);
  await yieldNow();

  const scene = new THREE.Scene();
  let env = null;
  if (renderer.capabilities.isWebGL2) { try { env = await bakedEnv(renderer, envP); } catch (e) { env = null; } }
  if (env) scene.environment = env;
  else {
    const pmrem = new THREE.PMREMGenerator(renderer), room = new RoomEnvironment();
    scene.environment = pmrem.fromScene(room, 0.04).texture;
    pmrem.dispose(); room.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } });
  }
  await yieldNow();

  const camera = new THREE.PerspectiveCamera(28, 1, 0.1, 60);
  const look = new THREE.Vector3(0.56, 0.2, 0);

  // ---------- lights ----------
  const key = new THREE.DirectionalLight(0xffe6c4, 2.6);
  key.position.set(-1.4, 3.6, 8.5);
  key.castShadow = true;
  // 1024 map fitted tightly round the strop + razor (in the light's view) keeps the crisp ring and
  // hook shadows of the old 2048 map over a ±3 frustum at a quarter of the cost
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -0.95, right: 2.2, top: 2.35, bottom: -2.0, near: 1, far: 20 });
  key.shadow.bias = -0.0006;
  key.shadow.normalBias = 0.02;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xffd9a0, 0.9);
  rim.position.set(4, 2.5, -2);
  scene.add(rim);
  scene.add(new THREE.HemisphereLight(0xfff1dc, 0x5a3a22, 0.45));

  // ---------- textures ----------
  const [leatherMap, leatherBump, stagMap, stagBump] = await texP;
  const leatherRough = canvasTex(64, 256, (g, w, h) => {
    const gr = g.createLinearGradient(0, 0, w, 0);
    gr.addColorStop(0, '#f4f4f4'); gr.addColorStop(0.25, '#e6e6e6'); gr.addColorStop(0.35, '#9a9a9a'); gr.addColorStop(0.65, '#9a9a9a'); gr.addColorStop(0.75, '#e6e6e6'); gr.addColorStop(1, '#f4f4f4');
    g.fillStyle = gr; g.fillRect(0, 0, w, h);
  }, false);
  leatherBump.wrapS = leatherBump.wrapT = THREE.RepeatWrapping;
  leatherBump.repeat.set(2, 8);

  // ---------- materials ----------
  // the strip's sheen changed no pixel by more than 9/255, so it is a cheaper MeshStandardMaterial
  const leather = new THREE.MeshStandardMaterial({ color: 0xffffff, map: leatherMap, roughnessMap: leatherRough, roughness: 1, bumpMap: leatherBump, bumpScale: 1.4, envMapIntensity: 0.6 });
  const leatherDark = new THREE.MeshPhysicalMaterial({ color: 0x3e1f10, envMapIntensity: 0.6, roughness: 0.8, bumpMap: leatherBump, bumpScale: 0.5, clearcoat: 0.35, clearcoatRoughness: 0.45, sheen: 0.4, sheenColor: new THREE.Color(0x8a4a24) });
  const brass = new THREE.MeshStandardMaterial({ color: 0xc9a058, metalness: 1, roughness: 0.32 });
  const brassOld = new THREE.MeshStandardMaterial({ color: 0x9c7a3c, metalness: 1, roughness: 0.45 });
  // steel: no clearcoat/sheen, so MeshStandardMaterial renders it the same
  const steel = new THREE.MeshStandardMaterial({ color: 0xf0eee8, vertexColors: true, metalness: 1, roughness: 0.16, envMapIntensity: 2.0, side: THREE.DoubleSide });
  const steelShank = new THREE.MeshStandardMaterial({ color: 0xc9c7c0, metalness: 1, roughness: 0.22, envMapIntensity: 1.8 });
  const horn = new THREE.MeshPhysicalMaterial({ color: 0x2b1c12, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.1 });
  const walnut = new THREE.MeshPhysicalMaterial({ color: 0x4a2a16, roughness: 0.42, clearcoat: 0.6, clearcoatRoughness: 0.2 });
  const thread = new THREE.MeshStandardMaterial({ color: 0xe6d3a2, roughness: 0.85 });

  const mesh = (geo, mat, parent, x = 0, y = 0, z = 0) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
    parent.add(m); return m;
  };
  const rod = (a, b, r, mat, parent) => {
    const d = new THREE.Vector3().subVectors(b, a);
    const m = mesh(new THREE.CylinderGeometry(r, r, d.length(), 16), mat, parent);
    m.position.copy(a).addScaledVector(d, 0.5);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
    return m;
  };

  // ---------- wall: shadow catcher, brass rosette and hook (fixed) ----------
  const WALL = -0.26;
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(12, 12), new THREE.ShadowMaterial({ opacity: 0.3, color: 0x1a0c04 }));
  wall.position.z = WALL; wall.receiveShadow = true; scene.add(wall);

  const fixed = new THREE.Group(); scene.add(fixed);
  const rosette = mesh(new THREE.LatheGeometry([new THREE.Vector2(0, 0), new THREE.Vector2(0.17, 0), new THREE.Vector2(0.17, 0.012), new THREE.Vector2(0.15, 0.03), new THREE.Vector2(0.06, 0.045), new THREE.Vector2(0.045, 0.06), new THREE.Vector2(0, 0.062)], 48), brassOld, fixed, 0, 2.02, WALL);
  rosette.rotation.x = Math.PI / 2;
  for (const sy of [-1, 1]) {
    const s = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 16), brass, fixed, 0, 2.02 + sy * 0.11, WALL + 0.035);
    s.rotation.x = Math.PI / 2;
    mesh(new THREE.BoxGeometry(0.03, 0.006, 0.006), horn, fixed, 0, 2.02 + sy * 0.11, WALL + 0.046);
  }
  const hookCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 2.02, WALL + 0.04), new THREE.Vector3(0, 2.01, -0.06), new THREE.Vector3(0, 1.965, 0.05),
    new THREE.Vector3(0, 1.975, 0.13), new THREE.Vector3(0, 2.05, 0.16), new THREE.Vector3(0, 2.11, 0.15)
  ]);
  mesh(new THREE.TubeGeometry(hookCurve, 64, 0.026, 14), brass, fixed);
  mesh(new THREE.SphereGeometry(0.036, 20, 14), brass, fixed, 0, 2.12, 0.15);

  await yieldNow();
  // ---------- strop (pivots on its ring) ----------
  const RING = new THREE.Vector3(0, 1.88, 0.06);
  const strop = new THREE.Group(); strop.position.copy(RING); scene.add(strop);
  const body = new THREE.Group(); body.position.copy(RING).negate(); strop.add(body);

  mesh(new THREE.TorusGeometry(0.085, 0.016, 14, 40), brass, body, 0, 1.885, 0.06);
  mesh(new THREE.CylinderGeometry(0.026, 0.03, 0.08, 20), brass, body, 0, 1.765, 0.05);
  mesh(new THREE.SphereGeometry(0.04, 20, 14), brass, body, 0, 1.71, 0.045);
  // bridge wire + bar through the leather loop
  const BAR_Y = 1.6, W = 1.1, T = 0.1;
  rod(new THREE.Vector3(0, 1.705, 0.045), new THREE.Vector3(-(W / 2 + 0.05), BAR_Y, 0.03), 0.014, brass, body);
  rod(new THREE.Vector3(0, 1.705, 0.045), new THREE.Vector3(W / 2 + 0.05, BAR_Y, 0.03), 0.014, brass, body);
  const bar = mesh(new THREE.CylinderGeometry(0.016, 0.016, W + 0.12, 16), brass, body, 0, BAR_Y, 0.03); bar.rotation.z = Math.PI / 2;
  for (const sx of [-1, 1]) mesh(new THREE.SphereGeometry(0.026, 16, 12), brass, body, sx * (W / 2 + 0.06), BAR_Y, 0.03);
  const roll = mesh(new THREE.CylinderGeometry(0.07, 0.07, W, 32), leatherDark, body, 0, BAR_Y, 0.025); roll.rotation.z = Math.PI / 2;

  // main leather strip: taut, thick, edges curling up toward the viewer
  const L_TOP = 1.58, L_BOT = -1.52;
  const curl = x => -0.06 * Math.pow(Math.min(1, Math.abs(x) / (W / 2)), 4);
  const stripGeo = new THREE.BoxGeometry(W, L_TOP - L_BOT, T, 28, 60, 1);
  {
    const p = stripGeo.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, p.getZ(i) + curl(p.getX(i)));
    stripGeo.computeVertexNormals();
  }
  mesh(stripGeo, leather, body, 0, (L_TOP + L_BOT) / 2, 0);
  // darker burnished edge bands so the thickness reads
  for (const sx of [-1, 1]) {
    const e = mesh(new THREE.BoxGeometry(0.012, L_TOP - L_BOT - 0.02, T + 0.004), leatherDark, body, sx * (W / 2 - 0.004), (L_TOP + L_BOT) / 2, curl(W / 2));
  }

  // stitched leather tabs top and bottom, with rivets
  const stitches = [];
  const tab = (y, h) => {
    mesh(new RoundedBoxGeometry(W + 0.04, h, 0.13, 4, 0.03), leatherDark, body, 0, y, 0.01);
    for (const ry of [y + h / 2 - 0.045, y - h / 2 + 0.045]) for (let x = -W / 2 + 0.05; x <= W / 2 - 0.04; x += 0.052) stitches.push([x, ry, 0.077, 0]);
    for (const sx of [-1, 1]) for (let yy = y - h / 2 + 0.09; yy <= y + h / 2 - 0.08; yy += 0.052) stitches.push([sx * (W / 2 - 0.025), yy, 0.077, Math.PI / 2]);
    for (const sx of [-1, 1]) { const r = mesh(new THREE.SphereGeometry(0.032, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), brass, body, sx * 0.22, y, 0.073); r.rotation.x = Math.PI / 2; r.scale.y = 0.55; }
  };
  tab(1.44, 0.3);
  tab(-1.4, 0.28);
  const stitchGeo = new THREE.CapsuleGeometry(0.0055, 0.026, 3, 6);
  // all stitches merged into one plain mesh (same look as the instanced version, one shader program fewer)
  const dm = new THREE.Object3D(), sp = [], sn = [], si = [];
  const gp = stitchGeo.attributes.position, gn = stitchGeo.attributes.normal, gi = stitchGeo.index.array, nv = gp.count;
  const v3 = new THREE.Vector3(), nm = new THREE.Matrix3();
  stitches.forEach(([x, y, z, r], k) => {
    dm.position.set(x, y, z); dm.rotation.set(0, 0, Math.PI / 2 + r); dm.updateMatrix(); nm.getNormalMatrix(dm.matrix);
    for (let i = 0; i < nv; i++) {
      v3.fromBufferAttribute(gp, i).applyMatrix4(dm.matrix); sp.push(v3.x, v3.y, v3.z);
      v3.fromBufferAttribute(gn, i).applyMatrix3(nm).normalize(); sn.push(v3.x, v3.y, v3.z);
    }
    for (let i = 0; i < gi.length; i++) si.push(gi[i] + k * nv);
  });
  const stitchAll = new THREE.BufferGeometry();
  stitchAll.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  stitchAll.setAttribute('normal', new THREE.Float32BufferAttribute(sn, 3));
  stitchAll.setIndex(si);
  const inst = new THREE.Mesh(stitchAll, thread);
  inst.castShadow = true; body.add(inst);

  // bottom handle: walnut dowel with brass ferrules, wrapped in the leather fold
  const HANDLE_Y = -1.62;
  const dowel = mesh(new THREE.CylinderGeometry(0.065, 0.065, W + 0.26, 32), walnut, body, 0, HANDLE_Y, 0.02); dowel.rotation.z = Math.PI / 2;
  for (const sx of [-1, 1]) {
    const f = mesh(new THREE.CylinderGeometry(0.072, 0.072, 0.06, 32), brass, body, sx * (W / 2 + 0.1), HANDLE_Y, 0.02); f.rotation.z = Math.PI / 2;
    const cap = mesh(new THREE.SphereGeometry(0.07, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), brass, body, sx * (W / 2 + 0.13), HANDLE_Y, 0.02); cap.rotation.z = -sx * Math.PI / 2; cap.scale.y = 0.6;
  }
  const wrap = mesh(new THREE.CylinderGeometry(0.1, 0.1, W + 0.02, 32), leatherDark, body, 0, HANDLE_Y, 0.02); wrap.rotation.z = Math.PI / 2;

  await yieldNow();
  // ---------- straight razor ----------
  // Blade built as a parametric surface: pivot at origin, spine at y=+0.07, edge at y=-0.27.
  const XH = 0.34, XT = 1.12, SP = 0.07, ED = -0.16;
  const TR = 0.1, TX = XT - TR, TM = (SP + ED) / 2, TH = (SP - ED) / 2;
  const ytop = x => x <= TX ? SP : TM + TH * Math.sqrt(Math.max(0, 1 - ((x - TX) / TR) ** 2));
  const ybot = x => {
    if (x < XH + 0.08) { const q = (x - XH) / 0.08; return -0.07 + (ED + 0.07) * Math.sqrt(Math.max(0, 1 - (1 - q) ** 2)); }
    if (x > TX) { const q = (x - TX) / TR; return TM - TH * Math.sqrt(Math.max(0, 1 - q * q)); }
    return ED;
  };
  // thickness across the blade: thick spine, concave hollow grind, short bright bevel
  const VB = 0.86;
  const thick = v => {
    if (v < 0.1) return 0.058;
    if (v < VB) { const r = (v - 0.1) / (VB - 0.1); return 0.009 + 0.049 * Math.pow(1 - r, 2.6); }
    const r = (v - VB) / (1 - VB); return 0.009 * (1 - r) + 0.0008;
  };
  const shade = v => v < 0.1 ? 1.0 : v < 0.17 ? 0.38 : 0.5 + 0.5 * Math.pow((v - 0.17) / (VB - 0.17), 0.8);
  function bladePart(v0, v1, nu, nv, closeSpine) {
    const pos = [], idx = [], col = [];
    const vert = (u, v, side) => {
      const x = XH + (XT - XH) * u;
      const yt = ytop(x), yb = ybot(x);
      const y = yt + (yb - yt) * v;
      pos.push(x, y, side * thick(v) / 2); const c = shade(v); col.push(c, c, c * 0.98);
    };
    const grid = side => {
      const base = pos.length / 3;
      for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu; vert(u, v0 + (v1 - v0) * j / nv, side); }
      for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
        const a = base + i * (nv + 1) + j, b = a + nv + 1, c = b + 1, d = a + 1;
        if (side > 0) idx.push(a, b, d, b, c, d); else idx.push(a, d, b, b, d, c);
      }
      return base;
    };
    const F = grid(1), B = grid(-1);
    const stitch = (fa, fb, ba, bb, flip) => { if (flip) idx.push(fa, ba, fb, fb, ba, bb); else idx.push(fa, fb, ba, fb, bb, ba); };
    for (let j = 0; j < nv; j++) stitch(F + j, F + j + 1, B + j, B + j + 1, false);                       // heel side
    const lastU = nu * (nv + 1);
    for (let j = 0; j < nv; j++) stitch(F + lastU + j, F + lastU + j + 1, B + lastU + j, B + lastU + j + 1, true); // toe side
    for (let i = 0; i < nu; i++) { const a = i * (nv + 1), b = (i + 1) * (nv + 1); if (closeSpine) stitch(F + a, F + b, B + a, B + b, true); }
    for (let i = 0; i < nu; i++) { const a = i * (nv + 1) + nv, b = (i + 1) * (nv + 1) + nv; stitch(F + a, F + b, B + a, B + b, false); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  const hollowGeo = bladePart(0, VB, 90, 36, true);
  const bevelGeo = bladePart(VB, 1, 90, 4, false);
  const steelEdge = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.05, envMapIntensity: 2.6, emissive: 0x6a6a66 });
  const steelDark = new THREE.MeshStandardMaterial({ color: 0x8d8a84, metalness: 1, roughness: 0.4 });
  // bone / stag scale texture with grain, pores and darker patina at the ends
  const stag = new THREE.MeshPhysicalMaterial({ map: stagMap, bumpMap: stagBump, bumpScale: 0.5, roughness: 0.42, clearcoat: 0.7, clearcoatRoughness: 0.18, sheen: 0.25, sheenColor: new THREE.Color(0xfff0d0) });
  // scale plate, extends to -x from the pivot, slightly swelling in the middle
  const scaleShape = new THREE.Shape();
  scaleShape.moveTo(0, -0.098);
  scaleShape.absarc(0, 0, 0.098, -Math.PI / 2, Math.PI / 2, false);
  scaleShape.quadraticCurveTo(-0.56, 0.14, -1.06, 0.09);
  scaleShape.absarc(-1.06, 0, 0.09, Math.PI / 2, Math.PI * 1.5, false);
  scaleShape.quadraticCurveTo(-0.56, -0.14, 0, -0.098);
  const scaleGeo = new THREE.ExtrudeGeometry(scaleShape, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.018, bevelSegments: 6, curveSegments: 32 });
  {
    const p = scaleGeo.attributes.position, uv = scaleGeo.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i);
      uv.setXY(i, (x + 1.18) / 1.3, (p.getY(i) + 0.16) / 0.32);
      // pillow the outer face: thicker in the middle of the length
      if (p.getZ(i) > 0.03) p.setZ(i, p.getZ(i) + 0.012 * Math.sin(Math.PI * Math.min(1, Math.max(0, -x / 1.06))));
    }
    scaleGeo.computeVertexNormals();
  }

  await yieldNow();
  const stroke = new THREE.Group(); body.add(stroke);           // moves along the strop
  const flip = new THREE.Group(); stroke.add(flip);              // rolls over the spine
  const RS = 1.2;
  const orient = new THREE.Group(); orient.rotation.y = Math.PI; orient.scale.setScalar(RS); flip.add(orient); // blade points left
  const razor = new THREE.Group(); razor.position.y = -SP; orient.add(razor);      // spine on the flip axis
  mesh(hollowGeo, steel, razor);
  mesh(bevelGeo, steelEdge, razor);
  // polished, rounded spine running over the shank and blade
  const spine = mesh(new THREE.CylinderGeometry(0.029, 0.029, TX, 20), steelEdge, razor, TX / 2, SP - 0.004, 0); spine.rotation.z = Math.PI / 2;
  mesh(new THREE.SphereGeometry(0.029, 20, 14), steelEdge, razor, TX, SP - 0.004, 0);
  // shank + tang with jimps and the kick
  mesh(new RoundedBoxGeometry(0.46, 0.14, 0.058, 4, 0.022), steelShank, razor, 0.13, 0, 0);
  for (let x = 0.12; x <= 0.31; x += 0.027) mesh(new THREE.BoxGeometry(0.011, 0.03, 0.066), steelDark, razor, x, SP - 0.002, 0);
  mesh(new RoundedBoxGeometry(0.13, 0.06, 0.054, 3, 0.02), steelShank, razor, 0.07, -0.085, 0);
  const SC_Z = 0.031 + 0.02;
  const scales = new THREE.Group(); scales.rotation.z = -0.22; razor.add(scales);
  mesh(scaleGeo, stag, scales, 0, 0, SC_Z);
  mesh(scaleGeo, stag, scales, 0, 0, -SC_Z - 0.03);
  for (const px of [0, -1.04]) {
    const pin = mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.23, 16), brass, scales, px, 0, 0); pin.rotation.x = Math.PI / 2;
    for (const sz of [-1, 1]) {
      const w = mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.012, 28), brass, scales, px, 0, sz * 0.112); w.rotation.x = Math.PI / 2;
      const head = mesh(new THREE.SphereGeometry(0.026, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), brass, scales, px, 0, sz * 0.118); head.rotation.x = sz * Math.PI / 2;
    }
  }
  mesh(new RoundedBoxGeometry(0.18, 0.12, 0.06, 3, 0.012), horn, scales, -0.98, 0, 0);

  const P = W / 2 + 0.15;                         // pivot just off the strop's right edge: scales clear the leather
  const STROP_FACE = T / 2 + 0.03 * RS;        // blade centre plane resting on the leather
  stroke.position.set(P, 0, STROP_FACE);
  // soft contact shadow on the leather under the blade
  const csTex = canvasTex(128, 64, (g, w, h) => { g.scale(1, 0.5); const r = g.createRadialGradient(64, 64, 4, 64, 64, 62); r.addColorStop(0, 'rgba(0,0,0,.95)'); r.addColorStop(0.5, 'rgba(0,0,0,.7)'); r.addColorStop(0.8, 'rgba(0,0,0,.25)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, 128, 128); });
  const csMat = new THREE.MeshBasicMaterial({ map: csTex, transparent: true, depthWrite: false, opacity: 1 });
  const contact = new THREE.Mesh(new THREE.PlaneGeometry(1.0 * RS, 0.42 * RS), csMat);
  contact.position.set(-(XH + XT) / 2 * RS, 0, -STROP_FACE + T / 2 + 0.003);
  stroke.add(contact);

  // ---------- framing ----------
  function fit() {
    const w = host.clientWidth || 300, h = host.clientHeight || 400;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    const tan = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
    const wide = camera.aspect > 0.85;
    look.set(0.62, 0.05, 0.1);
    const d = Math.max((wide ? 4.25 : 4.45) / 2 / tan, 3.0 / 2 / (tan * camera.aspect));
    const el = 0.36, az = 0.5;
    camera.position.set(look.x + d * Math.sin(az) * Math.cos(el), look.y + d * Math.sin(el), look.z + d * Math.cos(az) * Math.cos(el));
    camera.lookAt(look);
    camera.updateProjectionMatrix();
  }
  fit();

  // ---------- motion ----------
  const ease = t => t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  const TOP = 0.7, BOT = -0.86;
  function pose(time) {
    const c = 6.4, t = time % c;
    let y, th;
    if (t < 2.4) { y = TOP + (BOT - TOP) * ease(t / 2.4); th = -Math.PI; }
    else if (t < 3.2) { y = BOT; th = -Math.PI + Math.PI * ease((t - 2.4) / 0.8); }
    else if (t < 5.6) { y = BOT + (TOP - BOT) * ease((t - 3.2) / 2.4); th = 0; }
    else { y = TOP; th = -Math.PI * ease((t - 5.6) / 0.8); }
    stroke.position.y = y;
    flip.rotation.x = th + 0.085 * Math.cos(th);
    contact.position.y = -0.11 * RS * Math.cos(th);
    contact.material.opacity = Math.pow(Math.abs(Math.cos(th)), 3);
    strop.rotation.z = 0.003 * Math.sin(time * 2.3);
  }
  let px = 0, py = 0, cx = 0, cy = 0;
  const BASE_Y = 0.0, BASE_X = -0.06;
  strop.rotation.y = BASE_Y; strop.rotation.x = BASE_X;
  if (!reduce) host.addEventListener('pointermove', e => {
    const r = host.getBoundingClientRect();
    px = ((e.clientX - r.left) / r.width - 0.5) * 2; py = ((e.clientY - r.top) / r.height - 0.5) * 2;
  });
  host.addEventListener('pointerleave', () => { px = 0; py = 0; });

  function render() { renderer.render(scene, camera); }
  // render on demand: the stropping stroke runs while the page is in use; after 8 s without scroll /
  // pointer / touch it finishes the current stroke (back at the top, spine over) and stops; paused off-screen
  let running = false, visible = true, raf = 0, idleAt = 0;
  const clock = new THREE.Clock();
  const CYCLE = 6.4;
  let tAcc = 0.6;
  let slowFrames = 0;
  function loop() {
    if (!running) return;
    const raw = clock.getDelta(), dt = Math.min(raw, 0.05);
    // frames keep taking > 60 ms: switch to the slow-GPU mode (stroke only while the visitor points at the strop)
    slowFrames = raw > 0.06 ? slowFrames + 1 : 0;
    if (slowFrames > 6 && !slow) { slow = true; hoverWake(); running = false; return; }
    const prev = tAcc;
    tAcc += dt;
    if (performance.now() > idleAt && Math.floor(tAcc / CYCLE) > Math.floor(prev / CYCLE)) { tAcc = Math.floor(tAcc / CYCLE) * CYCLE; pose(tAcc); render(); running = false; return; }
    raf = requestAnimationFrame(loop);
    pose(tAcc);
    cx += (px - cx) * 0.05; cy += (py - cy) * 0.05;
    strop.rotation.y = BASE_Y + cx * 0.16;
    strop.rotation.x = BASE_X + cy * 0.04;
    render();
  }
  function start() { if (running || reduce || !visible || document.hidden) return; running = true; clock.getDelta(); raf = requestAnimationFrame(loop); }
  function stop() { running = false; cancelAnimationFrame(raf); }
  const wake = () => { idleAt = performance.now() + 8000; start(); };
  let hovered = false;
  const hoverWake = () => { if (hovered) return; hovered = true; ['pointerenter', 'pointermove', 'touchstart'].forEach(ev => host.addEventListener(ev, wake, { passive: true })); };
  pose(reduce ? 3.9 : tAcc);

  await yieldNow();
  // warm up one material per step: link its program, upload its textures and let the GPU build its
  // pipeline (drawn on the still invisible canvas shrunk to 8 px), so no single task is long
  renderer.setSize(8, 8, false);
  const gl = renderer.getContext(), px1 = new Uint8Array(4);
  await yieldNow();
  const byMat = new Map();
  scene.traverse(o => { if (o.isMesh) { if (!byMat.has(o.material)) byMat.set(o.material, []); byMat.get(o.material).push(o); } });
  const meshes = [...byMat.values()].flat();
  // the shadow map on its own two steps (camera turned away, so only the shadow pass draws):
  // first one small caster (depth program + shadow target), then all of them
  renderer.shadowMap.autoUpdate = false;
  camera.lookAt(camera.position.clone().multiplyScalar(2));
  for (const only of [byMat.get(thread), null]) {
    meshes.forEach(o => { o.visible = !only || only.includes(o); });
    renderer.shadowMap.needsUpdate = true;
    render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px1);
    await yieldNow();
  }
  fit(); renderer.setSize(8, 8, false);
  for (const list of byMat.values()) {
    await yieldNow();
    meshes.forEach(o => { o.visible = false; }); list.forEach(o => { o.visible = true; });
    render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px1);
  }
  meshes.forEach(o => { o.visible = true; });
  await yieldNow();
  fit(); // full-size drawing buffer, allocated on its own step
  renderer.setScissor(0, 0, 1, 1); renderer.setScissorTest(true);
  render(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px1);
  // first full frame drawn in six bands (the drawing buffer is preserved), one per step, and timed:
  // on a slow (software) GPU the stroke plays only when the visitor points at or touches the strop,
  // so scrolling the page never waits for the 3D
  const pr = renderer.getPixelRatio(), dbH = renderer.domElement.height, cw = host.clientWidth || 300;
  const BANDS = 6;
  let tFrame = 0;
  for (let i = 0; i < BANDS; i++) {
    await yieldNow();
    const y0 = Math.round(dbH * i / BANDS), y1 = i === BANDS - 1 ? dbH : Math.round(dbH * (i + 1) / BANDS);
    renderer.setScissor(0, y0 / pr, cw + 1, (y1 - y0) / pr);
    const t0 = performance.now();
    render(); gl.readPixels(0, y0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px1);
    tFrame += performance.now() - t0;
  }
  renderer.setScissorTest(false); renderer.shadowMap.autoUpdate = true;
  // software WebGL (no GPU) counts as slow whatever the timing says
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  const gpuName = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : '';
  let slow = tFrame > 40 || /swiftshader|llvmpipe|software|basic render/i.test(gpuName);
  // fade the live canvas in over the poster once its first frame is on screen, then hide the poster
  await yieldNow();
  await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
  canvas.style.transition = 'opacity .4s ease';
  canvas.style.opacity = '1';
  host.classList.add('gl-on');
  await new Promise(r => setTimeout(r, 420));
  host.classList.add('gl-done');
  document.documentElement.dataset.three = 'ready';
  let lastW = host.clientWidth, lastH = host.clientHeight;
  new ResizeObserver(() => {
    if (host.clientWidth === lastW && host.clientHeight === lastH) return;
    lastW = host.clientWidth; lastH = host.clientHeight; fit(); if (!running) render();
  }).observe(host);
  new IntersectionObserver(es => { visible = es[0].isIntersecting; visible ? !slow && wake() : stop(); }, { threshold: 0.02 }).observe(host);
  document.addEventListener('visibilitychange', () => { document.hidden ? stop() : !slow && wake(); });
  const pageWake = () => { if (!slow) wake(); };
  ['scroll', 'pointermove', 'touchstart'].forEach(ev => addEventListener(ev, pageWake, { passive: true }));
  if (slow) hoverWake(); else wake();
  return true;
}
