// Three.js 1950s hydraulic barber chair inside the shop window of „Позитано“.
// Cream porcelain-enamel shell with scrolled arm sides (Extrude profiles), channel-tufted
// sea-blue leather with piping, polished chrome bell base (Lathe), majolica tile floor.
import * as THREE from 'three';

function hasWebGL() {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return false;
    const lose = gl.getExtension('WEBGL_lose_context');
    if (lose) lose.loseContext();
    return true;
  } catch (e) { return false; }
}

// rounded rectangle centred on (cx, cy)
function rrect(w, h, r, cx = 0, cy = 0) {
  const s = new THREE.Shape(), x = cx - w / 2, y = cy - h / 2;
  r = Math.min(r, w / 2, h / 2);
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return s;
}
// closed tube that follows a 2D outline (piping, chrome trim); map(x,y) -> Vector3
function outlineTube(shape, map, radius, mat, n = 160) {
  const pts = shape.getSpacedPoints(n).slice(0, -1).map(p => map(p.x, p.y));
  const curve = new THREE.CatmullRomCurve3(pts, true, 'centripetal');
  return new THREE.Mesh(new THREE.TubeGeometry(curve, n * 2, radius, 8, true), mat);
}

function majolicaTexture() {
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S * 2;
  const x = c.getContext('2d');
  const blue = '#1f5f93', deep = '#123f61', terra = '#c9643f', lemon = '#f3c93a', leaf = '#4f8a3c', glaze = '#f8f2e4';
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    x.save(); x.translate(i * S, j * S);
    x.fillStyle = glaze; x.fillRect(0, 0, S, S);
    // corner quarter-rosettes: terracotta ring + lemon heart (form full circles across 4 tiles)
    for (const [cx, cy] of [[0, 0], [S, 0], [0, S], [S, S]]) {
      x.fillStyle = terra; x.beginPath(); x.arc(cx, cy, 58, 0, 7); x.fill();
      x.fillStyle = glaze; x.beginPath(); x.arc(cx, cy, 44, 0, 7); x.fill();
      x.fillStyle = lemon; x.beginPath(); x.arc(cx, cy, 30, 0, 7); x.fill();
      x.fillStyle = terra; x.beginPath(); x.arc(cx, cy, 9, 0, 7); x.fill();
    }
    // blue concave star frame linking edge midpoints
    x.strokeStyle = blue; x.lineWidth = 7; x.beginPath();
    x.moveTo(S / 2, 8); x.quadraticCurveTo(S * .58, S * .42, S - 8, S / 2);
    x.quadraticCurveTo(S * .58, S * .58, S / 2, S - 8);
    x.quadraticCurveTo(S * .42, S * .58, 8, S / 2);
    x.quadraticCurveTo(S * .42, S * .42, S / 2, 8); x.stroke();
    // central flower: 4 blue petals + 4 green leaves
    x.translate(S / 2, S / 2);
    for (let k = 0; k < 4; k++) {
      x.save(); x.rotate(k * Math.PI / 2);
      x.fillStyle = blue; x.beginPath(); x.moveTo(0, -6);
      x.bezierCurveTo(-30, -26, -22, -62, 0, -70); x.bezierCurveTo(22, -62, 30, -26, 0, -6); x.fill();
      x.fillStyle = '#7fb3d8'; x.beginPath(); x.moveTo(0, -18);
      x.bezierCurveTo(-11, -30, -8, -50, 0, -56); x.bezierCurveTo(8, -50, 11, -30, 0, -18); x.fill();
      x.rotate(Math.PI / 4);
      x.fillStyle = leaf; x.beginPath(); x.moveTo(0, -10);
      x.bezierCurveTo(-12, -24, -8, -40, 0, -46); x.bezierCurveTo(8, -40, 12, -24, 0, -10); x.fill();
      x.restore();
    }
    x.fillStyle = lemon; x.beginPath(); x.arc(0, 0, 16, 0, 7); x.fill();
    x.fillStyle = terra; x.beginPath(); x.arc(0, 0, 7, 0, 7); x.fill();
    x.restore();
    // glaze edge + grout
    x.strokeStyle = deep; x.globalAlpha = .25; x.lineWidth = 2; x.strokeRect(i * S + 5, j * S + 5, S - 10, S - 10); x.globalAlpha = 1;
    x.strokeStyle = '#d8c6a6'; x.lineWidth = 5; x.strokeRect(i * S, j * S, S, S);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}
function wallTexture() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 512;
  const x = c.getContext('2d');
  x.fillStyle = '#f3e6cf'; x.fillRect(0, 0, 512, 512);
  // sun-washed plaster mottling
  for (let i = 0; i < 900; i++) { x.fillStyle = `rgba(${180 + Math.random() * 50},${130 + Math.random() * 40},${90 + Math.random() * 30},${Math.random() * .05})`; x.beginPath(); x.arc(Math.random() * 512, Math.random() * 512, 4 + Math.random() * 26, 0, 7); x.fill(); }
  // lower band: small blue-and-white wall tiles
  const top = 372; x.fillStyle = '#fbf6ea'; x.fillRect(0, top, 512, 140);
  for (let i = 0; i < 16; i++) for (let j = 0; j < 5; j++) {
    const X = i * 32, Y = top + 8 + j * 26;
    x.fillStyle = '#f7f1e3'; x.fillRect(X + 2, Y + 2, 28, 23);
    x.strokeStyle = '#3d7bab'; x.lineWidth = 2; x.beginPath(); x.moveTo(X + 16, Y + 4); x.lineTo(X + 28, Y + 13); x.lineTo(X + 16, Y + 23); x.lineTo(X + 4, Y + 13); x.closePath(); x.stroke();
    x.fillStyle = (i + j) % 3 ? '#3d7bab' : '#e0a33a'; x.beginPath(); x.arc(X + 16, Y + 13, 3.5, 0, 7); x.fill();
  }
  x.fillStyle = '#c9643f'; x.fillRect(0, top - 6, 512, 10);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}

// bright Riviera interior for reflections: sunlit plaster room, white window panels,
// a sea-blue band and terracotta floor so chrome reads polished, not gunmetal
function sunnyEnv() {
  const env = new THREE.Scene();
  const room = new THREE.Mesh(new THREE.BoxGeometry(20, 10, 20), new THREE.MeshBasicMaterial({ color: 0xb9a78a, side: THREE.BackSide }));
  room.position.y = 4; env.add(room);
  const floorE = new THREE.Mesh(new THREE.PlaneGeometry(20, 20), new THREE.MeshBasicMaterial({ color: 0xb4714c }));
  floorE.rotation.x = -Math.PI / 2; floorE.position.y = -.9; env.add(floorE);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(9.6, 9.6, 1.2, 48, 1, true), new THREE.MeshBasicMaterial({ color: 0x2b6c9e, side: THREE.BackSide }));
  band.position.y = .6; env.add(band);
  const lamp = (w, h, x, y, z, ry, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k * .93) })); m.position.set(x, y, z); m.rotation.y = ry; m.lookAt(0, 1, 0); env.add(m); };
  lamp(7, 4, 5, 4, 8, 0, 3.2);     // the shop window (sun)
  lamp(3, 6, -9, 4, 2, 0, 1.6);    // side window
  lamp(8, 2, 0, 8.5, 0, 0, 2.2);   // skylight strip
  lamp(2, 5, 6, 3, -9, 0, 1.4);
  const dark = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 9.5, .7, 48, 1, true), new THREE.MeshBasicMaterial({ color: 0x3b2418, side: THREE.BackSide }));
  dark.position.y = -.2; env.add(dark);
  return env;
}

export function mountChair(host) {
  if (!hasWebGL()) return false;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' }); }
  catch (e) { return false; }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.98;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.setClearColor(0xf3e6cf);
  host.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer);
  scene.environment = pmrem.fromScene(sunnyEnv(), 0.02).texture;

  const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 60);

  // afternoon sun through the shop window + cool bounce from the sea
  const sun = new THREE.DirectionalLight(0xffe7c2, 2.6);
  sun.position.set(4, 7, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -3.5, right: 3.5, top: 3.5, bottom: -3.5, near: 1, far: 20 });
  sun.shadow.radius = 5; sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xcfe6ff, 0.7); fill.position.set(-5, 3, 3); scene.add(fill);
  scene.add(new THREE.HemisphereLight(0xfff4e0, 0xb07850, 0.45));

  // materials
  const enamel = new THREE.MeshPhysicalMaterial({ color: 0xeedfc0, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.06 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.04, envMapIntensity: 1.25 });
  const satin = new THREE.MeshStandardMaterial({ color: 0xf2f2f2, metalness: 1, roughness: 0.2, envMapIntensity: 1.2 });
  const leather = new THREE.MeshPhysicalMaterial({ color: 0x175a8c, roughness: 0.45, clearcoat: 0.5, clearcoatRoughness: 0.3, sheen: 0.25, sheenRoughness: 0.6, sheenColor: new THREE.Color(0x6fa8d4) });
  const piping = new THREE.MeshPhysicalMaterial({ color: 0xf6efdf, roughness: 0.35, clearcoat: 0.6 });
  const rubber = new THREE.MeshStandardMaterial({ color: 0x2a2420, roughness: 0.75 });

  const chair = new THREE.Group(); scene.add(chair);
  const put = (mesh, parent = chair) => { mesh.castShadow = mesh.receiveShadow = true; parent.add(mesh); return mesh; };
  const mk = (geo, mat, x = 0, y = 0, z = 0, parent = chair) => { const m = put(new THREE.Mesh(geo, mat), parent); m.position.set(x, y, z); return m; };

  // ---- polished chrome bell base + hydraulic column (lathe) ----
  const base = [[0, 0], [.6, 0], [.66, .012], [.68, .04], [.665, .07], [.6, .095], [.48, .13], [.36, .19], [.27, .28], [.2, .42], [.16, .56], [.145, .66], [.17, .68], [.17, .72], [.13, .74], [.13, .76], [0, .76]].map(p => new THREE.Vector2(p[0], p[1]));
  mk(new THREE.LatheGeometry(base, 96), chrome, 0, .002, 0);
  mk(new THREE.CylinderGeometry(.105, .105, .2, 48), chrome, 0, .85, 0);
  const flare = [[0, .92], [.11, .92], [.13, .94], [.2, .98], [.34, 1.0], [.36, 1.02], [0, 1.02]].map(p => new THREE.Vector2(p[0], p[1]));
  mk(new THREE.LatheGeometry(flare, 64), chrome);
  mk(new THREE.TorusGeometry(.172, .018, 16, 64), satin, 0, .7, 0).rotation.x = Math.PI / 2;
  // pump pedal on the right side of the base
  const pedal = new THREE.Group(); pedal.position.set(.2, .5, .08); pedal.rotation.y = -.35; chair.add(pedal);
  mk(new THREE.CylinderGeometry(.024, .024, .55, 20), chrome, .26, -.08, 0, pedal).rotation.z = Math.PI / 2 - .32;
  const pad = mk(new THREE.CylinderGeometry(.075, .075, .03, 32), rubber, .54, -.17, 0, pedal);
  mk(new THREE.TorusGeometry(.075, .012, 10, 40), chrome, .54, -.155, 0, pedal).rotation.x = Math.PI / 2;
  pad.rotation.z = -.1;

  // ---- seat apron: enamel front with a rounded belly (extruded side profile) ----
  const toWorldSide = (m, x) => { m.rotation.y = -Math.PI / 2; m.position.x = x; return m; }; // shape X -> world z
  const apron = new THREE.Shape();
  apron.moveTo(-.46, 1.0); apron.lineTo(.34, 1.0);
  apron.bezierCurveTo(.48, 1.0, .53, 1.1, .5, 1.24);
  apron.lineTo(-.46, 1.24); apron.lineTo(-.46, 1.0);
  const apronGeo = new THREE.ExtrudeGeometry(apron, { depth: 1.0, bevelEnabled: true, bevelThickness: .025, bevelSize: .025, bevelSegments: 4, curveSegments: 32 });
  toWorldSide(put(new THREE.Mesh(apronGeo, enamel)), .5);
  // chrome kick strip along the apron foot
  mk(new THREE.BoxGeometry(1.02, .03, .03), chrome, 0, 1.0, .37);

  // ---- scrolled arm sides (Extrude) with chrome scroll boss and trim ----
  const side = new THREE.Shape();
  side.moveTo(-.48, .98); side.lineTo(.36, .98);
  side.quadraticCurveTo(.56, .98, .55, 1.2);
  side.bezierCurveTo(.54, 1.42, .48, 1.52, .57, 1.64);
  side.bezierCurveTo(.68, 1.76, .63, 1.88, .5, 1.87);
  side.bezierCurveTo(.42, 1.86, .4, 1.8, .44, 1.75);
  side.lineTo(.44, 1.78); side.lineTo(-.42, 1.78);
  side.quadraticCurveTo(-.54, 1.78, -.54, 1.66);
  side.lineTo(-.54, 1.06); side.quadraticCurveTo(-.54, .98, -.48, .98);
  const sideGeo = new THREE.ExtrudeGeometry(side, { depth: .09, bevelEnabled: true, bevelThickness: .03, bevelSize: .025, bevelSegments: 5, curveSegments: 40 });
  for (const sx of [-1, 1]) {
    const inner = sx * .55, outer = sx * .64; // inner/outer faces
    const m = put(new THREE.Mesh(sideGeo, enamel));
    m.rotation.y = -Math.PI / 2; m.position.x = sx > 0 ? outer : inner; // extrude goes toward -x
    // chrome trim along the outer face outline
    const trim = outlineTube(side, (u, v) => new THREE.Vector3(outer + sx * .032, v, u), .012, chrome, 220);
    put(trim);
    // chrome scroll boss at the curl
    const boss = mk(new THREE.CylinderGeometry(.06, .07, .03, 40), chrome, outer + sx * .04, 1.775, .535);
    boss.rotation.z = Math.PI / 2;
    mk(new THREE.TorusGeometry(.04, .008, 10, 40), satin, outer + sx * .057, 1.775, .535).rotation.y = Math.PI / 2;
    // leather armrest pad with piping
    const armShape = rrect(.15, .78, .07);
    const arm = new THREE.ExtrudeGeometry(armShape, { depth: .04, bevelEnabled: true, bevelThickness: .03, bevelSize: .025, bevelSegments: 5, curveSegments: 20 });
    const a = mk(arm, leather, sx * .595, 1.81, .02); a.rotation.x = -Math.PI / 2;
    for (const yy of [1.81, 1.85]) put(outlineTube(rrect(.2, .83, .095), (u, v) => new THREE.Vector3(sx * .595 + u, yy, .02 - v), .01, piping));
  }

  // ---- seat cushion: box cushion with piped seams ----
  const seatShape = rrect(.95, .86, .14);
  const seatGeo = new THREE.ExtrudeGeometry(seatShape, { depth: .1, bevelEnabled: true, bevelThickness: .055, bevelSize: .05, bevelSegments: 6, curveSegments: 24 });
  const seat = mk(seatGeo, leather, 0, 1.3, .04); seat.rotation.x = -Math.PI / 2;
  const seatOut = rrect(1.05, .96, .19);
  for (const yy of [1.3, 1.4]) put(outlineTube(seatOut, (u, v) => new THREE.Vector3(u, yy, .04 - v), .016, piping, 200));

  // ---- reclined back: enamel shell, channel-tufted leather, chrome headrest ----
  const back = new THREE.Group(); back.position.set(0, 1.36, -.46); back.rotation.x = -.17; chair.add(back);
  const shellShape = new THREE.Shape();
  shellShape.moveTo(-.56, 0); shellShape.lineTo(.56, 0); shellShape.lineTo(.56, 1.02);
  shellShape.bezierCurveTo(.56, 1.26, .36, 1.34, 0, 1.34); shellShape.bezierCurveTo(-.36, 1.34, -.56, 1.26, -.56, 1.02); shellShape.lineTo(-.56, 0);
  mk(new THREE.ExtrudeGeometry(shellShape, { depth: .12, bevelEnabled: true, bevelThickness: .035, bevelSize: .03, bevelSegments: 5, curveSegments: 40 }), enamel, 0, 0, -.14, back);
  put(outlineTube(shellShape, (u, v) => new THREE.Vector3(u, v, .0), .014, chrome, 220), back);
  // channels
  const chW = .225, xs = [-.345, -.115, .115, .345];
  xs.forEach((cx, k) => {
    const h = k === 0 || k === 3 ? 1.02 : 1.1;
    const g = new THREE.ExtrudeGeometry(rrect(chW - .07, h, .07, 0, .08 + h / 2), { depth: .05, bevelEnabled: true, bevelThickness: .05, bevelSize: .035, bevelSegments: 6, curveSegments: 16 });
    mk(g, leather, cx, 0, .03, back);
  });
  put(outlineTube(rrect(1.02, 1.2, .2, 0, .63), (u, v) => new THREE.Vector3(u, v, .04), .016, piping, 200), back);
  // headrest: chrome rods + bolster with chrome end caps
  for (const sx of [-.16, .16]) mk(new THREE.CylinderGeometry(.022, .022, .5, 16), chrome, sx, 1.42, -.06, back);
  const bol = mk(new THREE.CapsuleGeometry(.11, .38, 8, 24), leather, 0, 1.66, -.02, back); bol.rotation.z = Math.PI / 2;
  for (const sx of [-1, 1]) { const cap = mk(new THREE.SphereGeometry(.06, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2), chrome, sx * .3, 1.66, -.02, back); cap.rotation.z = -sx * Math.PI / 2; }
  mk(new THREE.TorusGeometry(.112, .012, 10, 40), piping, -.19, 1.66, -.02, back).rotation.y = Math.PI / 2;
  mk(new THREE.TorusGeometry(.112, .012, 10, 40), piping, .19, 1.66, -.02, back).rotation.y = Math.PI / 2;

  // ---- footrest: chrome bracket + step plate with rubber ribs ----
  const foot = new THREE.Group(); foot.position.set(0, 1.04, .5); chair.add(foot);
  for (const sx of [-.3, .3]) { const b = mk(new THREE.CylinderGeometry(.026, .026, .58, 16), chrome, sx, -.24, .19, foot); b.rotation.x = -.85; }
  const plate = new THREE.Group(); plate.position.set(0, -.46, .44); plate.rotation.x = .22; foot.add(plate);
  const pg = new THREE.ExtrudeGeometry(rrect(.84, .34, .1), { depth: .02, bevelEnabled: true, bevelThickness: .015, bevelSize: .015, bevelSegments: 3, curveSegments: 16 });
  mk(pg, chrome, 0, 0, 0, plate).rotation.x = -Math.PI / 2;
  for (let i = -3; i <= 3; i++) mk(new THREE.BoxGeometry(.7, .014, .022), rubber, 0, .045, i * .042, plate);

  // ---- the room: majolica floor, plaster wall with tile band, mirror ----
  const tex = majolicaTexture(); tex.repeat.set(7, 7);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(9, 9), new THREE.MeshPhysicalMaterial({ map: tex, roughness: .32, clearcoat: .5, clearcoatRoughness: .2 }));
  floor.rotation.x = -Math.PI / 2; floor.position.z = 1.4; floor.receiveShadow = true; scene.add(floor);
  const wt = wallTexture(); wt.repeat.set(7.5, 1);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(30, 4), new THREE.MeshStandardMaterial({ map: wt, roughness: .9 }));
  wall.position.set(0, 2, -1.9); wall.receiveShadow = true; scene.add(wall);
  // barber's mirror with chrome frame
  const mirrorG = new THREE.Group(); mirrorG.position.set(-.3, 2.55, -1.86); scene.add(mirrorG);
  mk(new THREE.PlaneGeometry(1.9, 1.0), new THREE.MeshStandardMaterial({ color: 0xcfe3ee, metalness: .85, roughness: .12, envMapIntensity: 1 }), 0, 0, .01, mirrorG);
  put(outlineTube(rrect(1.94, 1.04, .06), (u, v) => new THREE.Vector3(u, v, .03), .028, chrome, 120), mirrorG);
  // marble-ish shelf with tonic bottles under the mirror
  mk(new THREE.BoxGeometry(2.2, .05, .26), new THREE.MeshPhysicalMaterial({ color: 0xfbf7ef, roughness: .25, clearcoat: .6 }), -.3, 1.9, -1.76);
  const glass = (c) => new THREE.MeshPhysicalMaterial({ color: c, roughness: .08, transmission: .6, thickness: .3, ior: 1.45 });
  const bottle = [[0, 0], [.07, 0], [.075, .01], [.075, .2], [.06, .25], [.025, .29], [.022, .34], [0, .34]].map(p => new THREE.Vector2(p[0], p[1]));
  [[-1.1, 0xf3c93a], [-.88, 0x5a9a5a], [-.66, 0xc9643f], [.5, 0x7fb3d8]].forEach(([bx, col]) => {
    mk(new THREE.LatheGeometry(bottle, 32), glass(col), bx, 1.925, -1.74, scene);
    mk(new THREE.CylinderGeometry(.026, .026, .05, 16), chrome, bx, 2.29, -1.74, scene);
  });

  chair.rotation.y = -.35;

  function frame() {
    const w = host.clientWidth || 1, h = host.clientHeight || w * .75, asp = w / h;
    camera.aspect = asp;
    camera.fov = asp < 1.4 ? 34 : 33;
    const d = asp < 1.4 ? 5.9 : 5.9;
    camera.position.set(d * .44, 2.5, d * .9);
    camera.lookAt(.05, 1.42, 0);
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  frame();
  new ResizeObserver(() => { frame(); renderer.render(scene, camera); }).observe(host);

  let visible = true, raf = 0, t0 = performance.now();
  function loop() {
    raf = 0;
    if (!visible) return;
    const t = (performance.now() - t0) / 1000;
    chair.rotation.y = -.35 + Math.sin(t * .28) * .55;
    renderer.render(scene, camera);
    raf = requestAnimationFrame(loop);
  }
  new IntersectionObserver(e => {
    visible = e[0].isIntersecting;
    if (visible && !reduce && !raf) loop();
  }).observe(host);
  renderer.render(scene, camera);
  if (!reduce) loop();
  host.classList.add('gl-on');
  return true;
}
