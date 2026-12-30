// TC Food Consulting: 3D-Szene im Hero: eine stilisierte Produktionslinie,
// deren Daten live nach oben in Kennzahlen-Tafeln steigen.
import * as THREE from './three.module.min.js';

const canvas = document.getElementById('hero-canvas');
const hero = document.getElementById('hero');
if (canvas && hero) init();

function init() {
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  } catch (e) { document.documentElement.classList.add('no-webgl'); return; }

  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const small = () => innerWidth < 820;
  const mobile = small();

  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 2 : 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = mobile ? 1.5 : 1.2;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const BG = 0x0b100c;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BG);
  scene.fog = new THREE.Fog(BG, 22, 52);

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 120);
  const camBase = new THREE.Vector3(15.5, 11.5, 17.5);
  const target = new THREE.Vector3(0.5, 1.6, 0);

  const C_MINT = new THREE.Color(0x9acd7c), C_AMB = new THREE.Color(0xffb547), C_ICE = new THREE.Color(0xe3edd9);
  // ---------- Umgebung: Hallenlicht für echte Spiegelungen im Edelstahl ----------
  (function env() {
    const e = new THREE.Scene(); e.background = new THREE.Color(0x0c120e);
    const add = (w, h, d, x, y, z, c, k) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); e.add(m); };
    add(40, .1, 40, 0, -6, 0, 0x1a221b, 1);
    for (let i = -2; i <= 2; i++) add(1.1, .1, 16, i * 5, 9, 0, 0xfff4e2, 9);
    add(.1, 7, 18, -14, 2, 0, 0xcfe0d0, 1.6); add(.1, 5, 10, 14, 3, 4, 0xffe6c4, 1.2); add(20, 4, .1, 0, 3, 14, 0xdfe8e2, 1.1);
    const pm = new THREE.PMREMGenerator(renderer); scene.environment = pm.fromScene(e, .035).texture; scene.environmentIntensity = .8; pm.dispose();
  })();

  // ---------- Licht ----------
  scene.add(new THREE.HemisphereLight(0xbfd0c4, 0x0b0f0c, 0.3));
  const key = new THREE.DirectionalLight(0xfff3e2, 2.7);
  key.position.set(-6, 17, 9); key.castShadow = true;
  key.shadow.mapSize.set(mobile ? 1024 : 2048, mobile ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -17, right: 17, top: 11, bottom: -11, near: 1, far: 45 });
  key.shadow.bias = -0.0005; key.shadow.normalBias = 0.03; key.shadow.radius = 4;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xbfe0b0, 1.0); rim.position.set(10, 6, -12); scene.add(rim);
  const mint = new THREE.PointLight(0x9acd7c, 6, 4.5, 2); mint.position.set(-.2, 2.9, 1.2); scene.add(mint);
  const amber = new THREE.PointLight(0xffb547, 0, 7, 2); amber.position.set(5, 3, 1.5); scene.add(amber);

  // ---------- Texturen & Materialien ----------
  const tex = (w, h, fn, srgb = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; fn(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
  const brushed = tex(256, 256, (x, w, h) => { x.fillStyle = '#b4b4b4'; x.fillRect(0, 0, w, h); for (let i = 0; i < 900; i++) { const v = 140 + Math.random() * 90 | 0; x.fillStyle = `rgba(${v},${v},${v},.22)`; x.fillRect(Math.random() * w - 40, Math.random() * h, 60 + Math.random() * 160, 1); } }, false);
  const S = (c, r, m, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m, ...o });
  const M = {
    steel: S(0xc3cac8, .42, .95, { roughnessMap: brushed }),
    panel: S(0xd3d9d6, .5, .8, { roughnessMap: brushed }),
    dark: S(0x2b322e, .5, .65),
    black: S(0x121613, .65, .3),
    white: S(0xe9ece6, .45, .05),
    green: S(0x2e6b27, .45, .2),
    blue: S(0x2f6fa8, .5, .1),
    yellow: S(0xe0a92c, .55, .1),
    red: S(0xb4291f, .4, .1),
    carton: S(0xb08a5a, .9, 0),
    wood: S(0x8a6c47, .95, 0),
    glowMint: new THREE.MeshBasicMaterial({ color: 0x9acd7c }),
    glowAmber: new THREE.MeshBasicMaterial({ color: 0xffb547 }),
    glowWhite: new THREE.MeshBasicMaterial({ color: 0xeaf5e2 }),
    lampOff: S(0x3a2f1c, .4, .1), lampRed: S(0x3f1512, .4, .1),
  };
  const glass = new THREE.MeshStandardMaterial({ color: 0xbfe3cf, roughness: .06, metalness: .2, transparent: true, opacity: .13, depthWrite: false, side: THREE.DoubleSide });

  // Statische Teile werden je Material zu einem Mesh verschmolzen (wenige Draw Calls)
  const bucket = new Map(), O = new THREE.Object3D();
  const put = (geo, mat, x, y, z, rx = 0, ry = 0, rz = 0) => {
    O.position.set(x, y, z); O.rotation.set(rx, ry, rz); O.scale.set(1, 1, 1); O.updateMatrix();
    const g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(O.matrix);
    if (!bucket.has(mat)) bucket.set(mat, []); bucket.get(mat).push(g);
  };
  const merge = list => {
    const n = list.reduce((a, g) => a + g.attributes.position.count, 0), out = new THREE.BufferGeometry();
    for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2]]) { const a = new Float32Array(n * s); let o = 0; for (const g of list) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(a, s)); }
    return out;
  };
  const flush = () => { for (const [mat, l] of bucket) { const m = new THREE.Mesh(merge(l), mat); const lit = !mat.isMeshBasicMaterial; m.castShadow = lit; m.receiveShadow = lit; scene.add(m); } bucket.clear(); };
  const B = (w, h, d, mat, x, y, z, rx, ry, rz) => put(new THREE.BoxGeometry(w, h, d), mat, x, y, z, rx, ry, rz);
  const rgeo = (w, h, d, b = .05) => { const s = new THREE.Shape(), a = w / 2 - b, c = h / 2 - b; s.moveTo(-a, -c); s.lineTo(a, -c); s.lineTo(a, c); s.lineTo(-a, c); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: d - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 2 }); g.translate(0, 0, -(d - 2 * b) / 2); return g; };
  const R = (w, h, d, mat, x, y, z, b) => put(rgeo(w, h, d, b), mat, x, y, z);
  const C = (r1, r2, h, mat, x, y, z, rx = 0, rz = 0, seg = 20) => put(new THREE.CylinderGeometry(r1, r2, h, seg), mat, x, y, z, rx, 0, rz);
  const HP = Math.PI / 2;

  // ---------- Hallenboden: Epoxid mit Fugen, Gebrauchsspuren und Markierung ----------
  const floorTex = tex(1024, 1024, (x, w, h) => {
    x.fillStyle = '#1b231d'; x.fillRect(0, 0, w, h);
    for (let i = 0; i < 500; i++) { const r = 10 + Math.random() * 70, a = Math.random() * w, b = Math.random() * h, g = x.createRadialGradient(a, b, 0, a, b, r), l = Math.random() < .5; g.addColorStop(0, l ? 'rgba(70,88,74,.06)' : 'rgba(4,8,5,.09)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(a - r, b - r, 2 * r, 2 * r); }
    x.strokeStyle = 'rgba(200,220,205,.035)'; for (let i = 0; i < 90; i++) { x.beginPath(); const a = Math.random() * w, b = Math.random() * h; x.moveTo(a, b); x.lineTo(a + Math.random() * 120 - 60, b + Math.random() * 40 - 20); x.stroke(); }
    x.fillStyle = 'rgba(5,9,6,.75)'; x.fillRect(0, 0, w, 3); x.fillRect(0, 0, 3, h);
  });
  floorTex.repeat.set(9, 9);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(108, 108), S(0xffffff, .42, .25, { map: floorTex, envMapIntensity: .35 }));
  floor.rotation.x = -HP; floor.receiveShadow = true; scene.add(floor);
  const lineMat = S(0xc79a2e, .7, 0, { transparent: true, opacity: .75 }), walkMat = S(0x2f6a35, .75, 0, { transparent: true, opacity: .16 });
  const mark = (w, d, x, z, m = lineMat) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); p.rotation.x = -HP; p.position.set(x, m === lineMat ? .014 : .01, z); p.receiveShadow = true; scene.add(p); };
  mark(60, .1, 0, 4.9); mark(60, .1, 0, 7.3); mark(60, 2.3, 0, 6.1, walkMat); mark(60, .1, 0, -5.2);
  B(40, .02, .32, M.black, 0, .012, 2.75); for (let x = -18; x < 18; x += .3) B(.05, .03, .3, M.steel, x, .02, 2.75);

  // ---------- Förderband ----------
  const X0 = 1.62, X1 = 11, L = X1 - X0, CX = (X0 + X1) / 2, BELT_Y = 1.12, BW = 1.5;
  for (const s of [1, -1]) {
    R(L, .26, .07, M.steel, CX, BELT_Y - .12, s * (BW / 2 + .07), .015);
    B(L, .035, .035, M.steel, CX, BELT_Y + .2, s * (BW / 2 + .1));
    for (let x = X0 + .5; x < X1; x += 1) { B(.04, .24, .03, M.dark, x, BELT_Y + .09, s * (BW / 2 + .11)); C(.035, .035, .03, M.dark, x + .5, BELT_Y - .12, s * (BW / 2 + .12), HP, 0, 8); }
    for (let x = X0 + 1; x < X1; x += 2.4) { B(.09, .9, .09, M.steel, x, .55, s * BW / 2); C(.05, .05, .1, M.black, x, .1, s * BW / 2, 0, 0, 10); C(.13, .13, .04, M.dark, x, .03, s * BW / 2, 0, 0, 14); }
    B(L, .06, .06, M.steel, CX, .42, s * BW / 2);
  }
  for (let x = X0 + 1; x < X1; x += 2.4) B(.06, .06, BW, M.steel, x, .42, 0);
  for (let x = X0 + .6; x < X1; x += .8) C(.06, .06, BW, M.dark, x, BELT_Y - .22, 0, HP, 0, 10);
  // Kabelkanal, Motoren, Sensoren
  B(L, .12, .16, M.panel, CX, .72, BW / 2 + .14);
  for (const x of [2.9, 7.6]) { C(.17, .17, .55, M.green, x, .78, BW / 2 + .55, HP, 0); C(.19, .19, .08, M.dark, x, .78, BW / 2 + .85, HP, 0); R(.36, .4, .28, M.dark, x, .8, BW / 2 + .22, .04); for (let i = 0; i < 5; i++) C(.185, .185, .018, M.green, x, .78, BW / 2 + .38 + i * .08, HP, 0); }
  for (const x of [2.35, 5.2]) { B(.05, .55, .05, M.steel, x, BELT_Y + .28, BW / 2 + .2); R(.12, .14, .16, M.black, x, BELT_Y + .52, BW / 2 + .14, .02); B(.04, .04, .01, M.glowMint, x, BELT_Y + .56, BW / 2 + .23); }
  const beltTex = tex(64, 128, (x) => { x.fillStyle = '#2c5876'; x.fillRect(0, 0, 64, 128); x.fillStyle = '#1b3b52'; x.fillRect(0, 0, 5, 128); for (let y = 0; y < 128; y += 16) { x.fillStyle = 'rgba(16,36,52,.8)'; x.fillRect((y / 16 % 2) * 30 + 8, y, 24, 2); } x.fillStyle = 'rgba(190,220,240,.13)'; x.fillRect(6, 0, 3, 128); });
  beltTex.repeat.set(L * 3, 1);
  const beltTop = new THREE.Mesh(new THREE.PlaneGeometry(L, BW), S(0xffffff, .6, .05, { map: beltTex }));
  beltTop.rotation.x = -HP; beltTop.position.set(CX, BELT_Y, 0); beltTop.receiveShadow = true; scene.add(beltTop);

  // Bauteile, die mehrfach vorkommen
    function stackLight(x, y, z) { C(.03, .03, .4, M.steel, x, y + .2, z, 0, 0, 10); C(.075, .075, .13, M.lampRed, x, y + .72, z); C(.075, .075, .13, M.lampOff, x, y + .58, z); const m = new THREE.Mesh(new THREE.CylinderGeometry(.078, .078, .14, 18), M.glowMint); m.position.set(x, y + .44, z); scene.add(m); C(.08, .08, .02, M.black, x, y + .8, z); return m; }
  const hmiTex = tex(256, 176, (x, w, h) => { x.fillStyle = '#0e1a12'; x.fillRect(0, 0, w, h); x.fillStyle = '#2e6b27'; x.fillRect(0, 0, w, 24); x.fillStyle = '#e8f3e0'; x.font = '700 15px Inter,sans-serif'; x.fillText('LINIE 2   PRODUKTION', 10, 17); [['#9acd7c', 62], ['#9acd7c', 78], ['#ffb547', 40], ['#9acd7c', 70]].forEach(([c, v], i) => { x.fillStyle = '#1d3323'; x.fillRect(12, 40 + i * 24, 130, 12); x.fillStyle = c; x.fillRect(12, 40 + i * 24, 130 * v / 100, 12); }); x.strokeStyle = '#9acd7c'; x.lineWidth = 3; x.beginPath(); for (let i = 0; i < 20; i++) x.lineTo(156 + i * 4.6, 90 - Math.sin(i / 2.2) * 16 - i); x.stroke(); x.fillStyle = '#9acd7c'; x.fillRect(12, 144, 66, 20); x.fillStyle = '#b4291f'; x.fillRect(88, 144, 54, 20); });
  function hmi(x, y, z, ry = .35) { R(.92, .68, .1, M.dark, 0, 0, 0, .03); const g = bucket.get(M.dark).pop(); O.position.set(x, y, z); O.rotation.set(-.12, ry, 0); O.updateMatrix(); g.applyMatrix4(O.matrix); bucket.get(M.dark).push(g); const s = new THREE.Mesh(new THREE.PlaneGeometry(.8, .55), new THREE.MeshBasicMaterial({ map: hmiTex, toneMapped: false })); s.applyMatrix4(new THREE.Matrix4().makeTranslation(0, 0, .058).premultiply(O.matrix)); scene.add(s); }
  const pane = (w, h, x, y, z, ry = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), glass); m.position.set(x, y, z); m.rotation.y = ry; m.renderOrder = 5; scene.add(m); };
  const estop = (x, y, z) => { R(.16, .16, .08, M.yellow, x, y, z, .015); C(.05, .05, .06, M.red, x, y, z + .07, HP, 0, 14); };

  // ---------- Station 1: Deltaroboter setzt Ware in Schalen ----------
  const PITCH = 1.12, XCUT = 1.5, XR = XCUT - 6 * PITCH, RZ = -1.05, ROOF = 3.72;
  for (const x of [-1.55, 1.55]) for (const z of [1.25, -3.1]) { R(.13, ROOF, .13, M.steel, XR + x, ROOF / 2, z, .02); B(.24, .03, .24, M.dark, XR + x, .02, z); }
  for (const z of [1.25, -3.1]) { R(3.23, .16, .13, M.steel, XR, ROOF, z, .02); B(3.1, .06, .06, M.steel, XR, 1.62, z); }
  for (const x of [-1.55, 1.55]) R(.13, .16, 4.45, M.steel, XR + x, ROOF, -.92, .02);
  for (const x of [-.55, .55]) R(.16, .14, 4.4, M.dark, XR + x, ROOF + .02, -.92, .02);
  C(.62, .62, .14, M.white, XR, ROOF - .12, RZ, 0, 0, 32); C(.36, .42, .34, M.white, XR, ROOF + .2, RZ, 0, 0, 28);
  for (let i = 0; i < 3; i++) { const a = i * Math.PI * 2 / 3 + HP; R(.3, .22, .3, M.dark, XR + Math.cos(a) * .5, ROOF - .24, RZ + Math.sin(a) * .5, .03); }
  pane(3.0, 1.95, XR, 2.65, 1.25); pane(4.2, 1.95, XR + 1.55, 2.65, -.92, HP); B(.05, 1.95, .05, M.steel, XR, 2.65, 1.25); B(.03, .3, .05, M.black, XR + .1, 2.5, 1.3);
  estop(XR + 1.55, 1.9, 1.35);
  const sl1 = stackLight(XR + 1.5, ROOF + .08, 1.15);
  // Zuführband von hinten
  const IY = 1.2, IZ0 = -3.0;
  { const zc = -6.1, l = 7.6; for (const s of [1, -1]) { R(.07, .24, l, M.steel, XR + s * .55, IY - .12, zc, .015); for (let z = -9.4; z < -2.4; z += 2.2) B(.08, 1, .08, M.steel, XR + s * .5, .5, z); } }
  const inTex = beltTex.clone(); inTex.repeat.set(20, 1); inTex.needsUpdate = true;
  { const p = new THREE.Mesh(new THREE.PlaneGeometry(7.6, 1.05), S(0xffffff, .6, .05, { map: inTex })); p.rotation.set(-HP, 0, -HP); p.position.set(XR, IY, -6.1); p.receiveShadow = true; scene.add(p); }
  // Roboterarme
  const L1 = .95, L2 = 1.95, RB = .5, RE = .16, arms = [];
  const upGeo = new THREE.CylinderGeometry(.075, .055, L1, 12), loGeo = new THREE.CylinderGeometry(.022, .022, 1, 8), jGeo = new THREE.SphereGeometry(.075, 12, 10);
  const carbon = S(0x23282a, .35, .4);
  for (let i = 0; i < 3; i++) { const mk = (g, m) => { const o = new THREE.Mesh(g, m); o.castShadow = true; scene.add(o); return o; }; arms.push({ a: i * Math.PI * 2 / 3 + HP, up: mk(upGeo, M.white), l1: mk(loGeo, carbon), l2: mk(loGeo, carbon), j: mk(jGeo, M.dark) }); }
  const eff = new THREE.Group(); { const a = new THREE.Mesh(new THREE.CylinderGeometry(.2, .2, .07, 20), M.white), b = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .22, 10), M.steel), c = new THREE.Mesh(new THREE.BoxGeometry(.62, .05, .8), M.dark); b.position.y = -.14; c.position.y = -.27; eff.add(a, b, c); for (const x of [-.2, .2]) for (const z of [-.26, .26]) { const s = new THREE.Mesh(new THREE.CylinderGeometry(.05, .09, .1, 12), M.blue); s.position.set(x, -.34, z); eff.add(s); } eff.traverse(o => (o.castShadow = true)); scene.add(eff); }
  const v1 = new THREE.Vector3(), v2 = new THREE.Vector3(), v3 = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0);
  const rod = (m, a, b, unit) => { v3.subVectors(b, a); const l = v3.length(); m.position.copy(a).addScaledVector(v3, .5); m.quaternion.setFromUnitVectors(UP, v3.divideScalar(l)); if (unit) m.scale.y = l; };
  function poseRobot(x, y, z) {
    eff.position.set(x, y, z); const by = ROOF - .24;
    for (const A of arms) {
      const c = Math.cos(A.a), s = Math.sin(A.a), dx = x - XR, dz = z - RZ, px = dx * c + dz * s + RE - RB, pz = -dx * s + dz * c, py = y - by;
      const K = (px * px + py * py + pz * pz + L1 * L1 - L2 * L2) / (2 * L1), th = Math.atan2(-py, px) - Math.acos(Math.max(-1, Math.min(1, K / Math.hypot(px, py))));
      const er = RB + L1 * Math.cos(th), ey = by - L1 * Math.sin(th);
      v1.set(XR + RB * c, by, RZ + RB * s); v2.set(XR + er * c, ey, RZ + er * s); A.j.position.copy(v2); rod(A.up, v2, v1);
      for (const [m, o] of [[A.l1, .09], [A.l2, -.09]]) { const a = v2.clone(), b = new THREE.Vector3(x + RE * c, y, z + RE * s); a.x -= s * o; a.z += c * o; b.x -= s * o; b.z += c * o; rod(m, a, b, true); }
    }
  }

  // ---------- Station 2: Tiefziehmaschine ----------
  // Unterfolie > Formen > Einlegen > Oberfolie > Siegeln > Quer- und Längsschnitt, im Takt
  const XS = -1.3, XF = -8.02, WEB = 1.385, TX0 = -10.7, TX1 = 1.6, TL = TX1 - TX0, TC = (TX0 + TX1) / 2;
  B(TL, .04, 1.62, M.black, TC, 1.07, 0);
  for (const k of [1, -1]) {
    R(TL, .36, .15, M.steel, TC, 1.2, k * .95, .03);
    B(TL, .02, .05, M.dark, TC, 1.392, k * .845); for (let x = TX0 + .1; x < TX1; x += .16) B(.09, .03, .06, M.steel, x, 1.4, k * .845);
    for (let i = 0; i < 8; i++) { const x = TX0 + .78 + i * 1.535; R(1.48, .56, .05, M.panel, x, .7, k * .93, .02); C(.018, .018, .22, M.black, x, .9, k * .975, 0, HP, 8); for (const q of [-.6, .6]) C(.02, .02, .02, M.dark, x + q, .5, k * .96, HP, 0, 8); }
    for (let i = 0; i < 6; i++) { const x = TX0 + .5 + i * 2.26; C(.04, .04, .34, M.steel, x, .26, k * .8, 0, 0, 10); C(.12, .13, .05, M.dark, x, .04, k * .8, 0, 0, 16); C(.07, .07, .06, M.dark, x, .3, k * .8, 0, 0, 6); }
    B(TL, .06, .08, M.dark, TC, .4, k * .86);
  }
  R(.12, .9, 2.0, M.panel, TX0, .85, 0, .03); R(.1, .5, 1.9, M.panel, TX1 - .03, .68, 0, .03);
  // Folie: Unterfolie von der Rolle, Oberfolie über Umlenkrollen in die Siegelstation
  const filmM = S(0xeef6f0, .1, .1, { transparent: true, opacity: .42, side: THREE.DoubleSide, depthWrite: false });
  const sheet = (x0, y0, x1, y1, w = 1.6, m = filmM) => { const l = Math.hypot(x1 - x0, y1 - y0), o = new THREE.Mesh(new THREE.PlaneGeometry(l, w), m); o.rotation.order = 'ZXY'; o.rotation.set(-HP, 0, Math.atan2(y1 - y0, x1 - x0)); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, 0); o.renderOrder = 4; scene.add(o); };
  const rollM = S(0xdff0e4, .13, .15), reels = [];
  const filmRoll = (x, y, rad, w) => { const g = new THREE.Group(), a = new THREE.Mesh(new THREE.CylinderGeometry(rad, rad, w, 40), rollM), c = new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, w + .08, 20), M.carton), sh = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, w + .5, 14), M.steel); a.castShadow = true; g.add(a, c, sh); for (const k of [-1, 1]) { for (const q of [.55, .75, .92]) { const t = new THREE.Mesh(new THREE.TorusGeometry(rad * q, .005, 5, 36), M.dark); t.rotation.x = HP; t.position.y = k * (w / 2 + .002); g.add(t); } const d = new THREE.Mesh(new THREE.BoxGeometry(.13, .01, .05), M.green); d.position.set(rad * .72, k * (w / 2 + .006), 0); g.add(d); } g.rotation.x = HP; g.position.set(x, y, 0); scene.add(g); reels.push([g, rad]); };
  filmRoll(-11.55, .82, .55, 1.6); for (const k of [1, -1]) { R(1.5, .12, .08, M.steel, -11.2, .82, k * .98, .02); B(.09, .8, .08, M.steel, -11.75, .42, k * .98); }
  C(.06, .06, 1.9, M.steel, -10.95, 1.33, 0, HP, 0, 16); sheet(-11.3, 1.3, -10.95, 1.39); sheet(-10.95, WEB, XF - 1.2, WEB, 1.62, S(0xf1efe6, .35, .02));
  const RX = -2.95, RY = 2.98; filmRoll(RX, RY, .42, 1.5);
  for (const k of [1, -1]) { R(.12, 1.72, .1, M.steel, RX + .52, 2.2, k * .98, .02); R(.66, .12, .1, M.steel, RX + .24, RY, k * .98, .02); }
  B(.08, .08, 1.96, M.steel, RX + .52, 2.5, 0); C(.05, .05, 1.9, M.steel, RX + .3, 2.32, 0, HP, 0, 16); C(.07, .07, 1.9, M.steel, RX - .02, 1.98, 0, HP, 0, 16); C(.05, .05, 1.9, M.steel, RX + .24, 1.5, 0, HP, 0, 16);
  sheet(RX + .4, 2.86, RX + .34, 2.32, 1.5); sheet(RX + .28, 2.3, RX - .04, 2.02, 1.5); sheet(RX - .02, 1.93, RX + .24, 1.5, 1.5); sheet(RX + .24, 1.46, XS - 1.2, 1.43, 1.5);
  // Stationen: kompakte Hauben mit Hubsäulen und Druckzylinder
  const plates = [];
  const station = (x, w, hot) => {
    R(w, .5, 2.06, M.panel, x, 1.76, 0, .06); R(w - .1, .1, 1.96, M.dark, x, 1.47, 0, .02); if (hot) B(w - .16, .018, .02, hot, x, 1.44, .985);
    for (const a of [-1, 1]) for (const b of [-1, 1]) { C(.055, .055, .55, M.steel, x + a * (w / 2 - .2), 2.18, b * .78, 0, 0, 14); C(.085, .085, .05, M.dark, x + a * (w / 2 - .2), 2.03, b * .78, 0, 0, 16); }
    const g = new THREE.Group(), pl = new THREE.Mesh(rgeo(w - .16, .11, 1.86, .025), M.steel), cy = new THREE.Mesh(new THREE.CylinderGeometry(.23, .23, .3, 28), M.dark), cp = new THREE.Mesh(new THREE.CylinderGeometry(.25, .25, .05, 28), M.steel); cy.position.y = .2; cp.position.y = .37; g.add(pl, cy, cp); g.traverse(o => (o.castShadow = true)); g.position.set(x, 2.4, 0); scene.add(g); plates.push(g);
    for (let i = 0; i < 7; i++) B(.42, .014, .01, M.black, x + w / 2 - .42, 1.64 + i * .038, 1.034); for (const q of [-.55, .1]) { B(.02, .2, .03, M.black, x + q * w / 2, 1.76, 1.05); }
    B(.01, .42, .01, M.dark, x - w * .08, 1.76, 1.033);
  };
  station(XF, 2.4, M.glowAmber); station(XS, 2.5, M.glowMint);
  for (const [x, o] of [[XF, -.5], [XF, .1], [XS, -.6], [XS, .2]]) { put(new THREE.TorusGeometry(.4, .024, 8, 20, Math.PI), o > 0 ? M.blue : M.black, x + o, 2.02, -1.05, 0, HP); C(.05, .05, .06, M.white, x + o + .5, 1.9, 1.06, HP, 0, 16); }
  // Quer- und Längsschneidung unter durchsichtiger Schutzhaube
  const XK = XCUT - PITCH / 2; for (const k of [1, -1]) R(.3, .62, .14, M.steel, XK, 1.68, k * .96, .02); R(.34, .2, 2.06, M.panel, XK, 2.04, 0, .03);
  const knife = new THREE.Group(); { const a = new THREE.Mesh(new THREE.BoxGeometry(.2, .12, 1.72), M.dark), b = new THREE.Mesh(new THREE.BoxGeometry(.025, .16, 1.68), M.steel); b.position.y = -.13; knife.add(a, b); for (const q of [-.5, .5]) { const c = new THREE.Mesh(new THREE.CylinderGeometry(.04, .04, .4, 12), M.steel); c.position.set(0, .2, q); knife.add(c); } knife.position.set(XK, 1.8, 0); scene.add(knife); }
  C(.035, .035, 1.8, M.steel, 1.36, 1.56, 0, HP, 0, 14); const discs = [-.7, .7].map(z => { const d = new THREE.Mesh(new THREE.CylinderGeometry(.17, .17, .02, 30), M.steel); d.rotation.x = HP; d.position.set(1.36, 1.54, z); scene.add(d); return d; });
  const hx0 = .06, hx1 = 1.62; pane(hx1 - hx0, .62, (hx0 + hx1) / 2, 1.72, 1.05); pane(1.9, .62, hx1, 1.72, 0, HP); { const m = new THREE.Mesh(new THREE.PlaneGeometry(hx1 - hx0, 2.1), glass); m.rotation.x = -HP; m.position.set((hx0 + hx1) / 2, 2.17, 0); m.renderOrder = 5; scene.add(m); }
  for (const k of [1, -1]) { B(hx1 - hx0, .03, .03, M.steel, (hx0 + hx1) / 2, 2.17, k * 1.05); for (const x of [hx0, hx1]) B(.03, .78, .03, M.steel, x, 1.78, k * 1.05); } B(.03, .03, 2.1, M.steel, hx1, 2.17, 0); C(.014, .014, .24, M.black, .55, 1.85, 1.08, 0, HP, 8);
  // Randstreifen-Aufwicklung, Bedienpanel am Schwenkarm, Not-Halt
  for (const [a, w, m] of [[.27, .05, rollM], [.3, .015, M.dark]]) C(a, a, w, m, .72, .78, 1.1 + w, HP, 0, 30); C(.05, .05, .16, M.steel, .72, .78, 1.15, HP, 0, 12);
  C(.035, .035, 1.0, M.steel, XS + 1.05, 2.7, .7, 0, 0, 12); C(.03, .03, 1.25, M.steel, XS + 1.66, 3.16, .98, 0, HP); C(.03, .03, .75, M.steel, XS + 2.28, 2.8, 1.25); B(.03, .03, .6, M.steel, XS + 2.28, 3.16, 1.0); hmi(XS + 2.28, 2.3, 1.36); estop(-3.3, 1.22, 1.06); estop(XS + 1.5, 1.22, 1.06);
  const sl2 = stackLight(XS + .95, 2.0, -.75);
  // Schaltschrank hinten
  for (let i = 0; i < 3; i++) { R(1.05, 2.5, .7, M.panel, XS - .7 + i * 1.1, 1.3, -3.6, .03); B(.03, .3, .03, M.black, XS - .3 + i * 1.1, 1.4, -3.23); B(.1, .1, .02, M.yellow, XS - .7 + i * 1.1, 2.1, -3.24); }

  // ---------- Station 3: Inspektion mit Ausschleusung ----------
  const XI = 4.2;
  R(1.15, .5, 2.1, M.panel, XI, 2.45, 0, .05); for (const s of [1, -1]) R(1.15, 1.95, .34, M.panel, XI, 1.55, s * 1.05, .05);
  R(1.0, .55, 1.9, M.panel, XI, .5, 0, .04); for (const x of [-.4, .4]) for (const z of [-.95, .95]) C(.05, .05, .3, M.black, XI + x, .15, z);
  for (const s of [1, -1]) for (let i = 0; i < 9; i++) B(.012, .32, .15, M.black, XI + s * .56, 2.06, -.68 + i * .17);
  B(.02, .06, 1.7, M.glowMint, XI + .585, 2.3, 0); hmi(XI + .1, 1.75, 1.3, .2);
  const lamp = stackLight(XI, 2.7, -.7);
  const beamMat = new THREE.MeshBasicMaterial({ color: 0x9acd7c, transparent: true, opacity: .2, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const scanBeam = new THREE.Mesh(new THREE.PlaneGeometry(1.5, .9), beamMat); scanBeam.rotation.y = HP; scanBeam.position.set(XI + .62, BELT_Y + .48, 0); scene.add(scanBeam);
  // Pusher, Rutsche, Behälter
  const EX = XI + 1.75;
  R(.34, .26, .9, M.dark, EX, BELT_Y + .22, -1.5, .03); B(.1, .8, .1, M.steel, EX, .6, -1.6);
  const push = new THREE.Group(); { const a = new THREE.Mesh(new THREE.CylinderGeometry(.045, .045, 1.1, 12), M.steel); a.rotation.x = HP; a.position.z = -.55; const b = new THREE.Mesh(rgeo(.9, .24, .07, .015), M.yellow); push.add(a, b); push.traverse(o => (o.castShadow = true)); push.position.set(EX, BELT_Y + .22, -.95); scene.add(push); }
  B(1.3, .05, 1.35, M.steel, EX, .83, 1.5, .42); for (const s of [1, -1]) B(.05, .2, 1.35, M.steel, EX + s * .65, .92, 1.5, .42);
  B(1.6, .06, 1.3, M.steel, EX, .16, 2.95); for (const z of [-.65, .65]) B(1.6, .62, .05, M.steel, EX, .48, 2.95 + z); for (const x of [-.8, .8]) B(.05, .62, 1.3, M.steel, EX + x, .48, 2.95); B(1.66, .05, .07, M.yellow, EX, .8, 3.6); B(.07, .05, 1.36, M.yellow, EX + .8, .8, 2.95);
  for (const x of [-.65, .65]) for (const z of [-.5, .5]) C(.08, .08, .06, M.black, EX + x, .08, 2.95 + z, HP);

  // ---------- Station 4: Kartonpacker, Rollenbahn und Palette ----------
  const XP = 10.4;
  R(2.6, 2.7, 2.6, M.panel, XP, 1.95, 0, .06); R(2.6, .55, 2.6, M.dark, XP, .32, 0, .04); B(.02, .9, 1.3, M.black, XP - 1.31, 1.6, 0); B(1.9, 1.1, .02, M.black, XP, 2.1, 1.31); B(2.3, .035, .02, M.glowMint, XP, 3.05, 1.32); pane(1.9, 1.1, XP, 2.1, 1.34);
  const sl3 = stackLight(XP + 1, 3.3, 1); B(.02, .95, 1.2, M.black, XP + 1.31, 1.6, 0);
  for (let x = XP + 1.4; x < 17; x += .22) C(.05, .05, 1.2, M.steel, x, 1.05, 0, HP, 0, 10); for (const s of [1, -1]) { R(5.4, .16, .06, M.steel, XP + 4, 1.03, s * .65, .01); for (let x = 12.4; x < 17; x += 1.8) B(.08, 1, .08, M.steel, x, .5, s * .62); }
  for (let i = 0; i < 5; i++) B(.18, .05, 2.0, M.wood, 13.0 + i * .42, .3, 3.0); for (const z of [2.1, 3.0, 3.9]) B(1.9, .16, .14, M.wood, 13.84, .16, z);
  const cartonGeo = rgeo(.86, .6, .92, .012), tapeGeo = new THREE.BoxGeometry(.87, .605, .1);
  const mkCarton = () => { const g = new THREE.Group(), a = new THREE.Mesh(cartonGeo, M.carton), t = new THREE.Mesh(tapeGeo, M.white); a.castShadow = a.receiveShadow = true; g.add(a, t); scene.add(g); return g; };
  const stack = []; for (let i = 0; i < 12; i++) { const c = mkCarton(); c.position.set(13.4 + (i % 2) * .9, .64 + Math.floor(i / 4) * .61, 2.5 + (Math.floor(i / 2) % 2) * .97); c.visible = i < 6; stack.push(c); }
  const cartons = [0, 1].map(() => { const c = mkCarton(); c.visible = false; c.userData.x = 99; return c; });

  // ---------- Halle im Hintergrund: Tanks, Rohre, zweite Linie ----------
  const tankM = S(0x6f7873, .5, .9, { roughnessMap: brushed, envMapIntensity: .5 });
  for (let i = 0; i < 5; i++) { const x = -17 + i * 4.4, z = -13; C(1.45, 1.45, 4.6, tankM, x, 3.7, z, 0, 0, 36); C(1.45, .3, .9, tankM, x, .96, z, 0, 0, 36); put(new THREE.SphereGeometry(1.45, 32, 8, 0, Math.PI * 2, 0, HP), tankM, x, 6, z); for (const y of [2.2, 5.2]) C(1.48, 1.48, .08, M.dark, x, y, z, 0, 0, 36); for (let k = 0; k < 4; k++) C(.07, .07, 1.5, M.steel, x + Math.cos(k * HP + .78) * 1.2, .75, z + Math.sin(k * HP + .78) * 1.2, 0, 0, 8); C(.28, .28, .1, M.dark, x, 2.9, z + 1.45, HP, 0); }
  for (const [y, z, r] of [[1.0, -11.2, .1], [1.3, -11.2, .07], [.7, -11.2, .07]]) C(r, r, 26, M.steel, -8, y, z, 0, HP, 12);
  R(26, .2, 1.5, M.dark, 1, 1.0, -8.6, .02); for (let x = -11; x < 14; x += 2.4) for (const s of [1, -1]) B(.08, 1, .08, M.steel, x, .5, -8.6 + s * .7);
  for (const [x, w, h] of [[2.6, 2.6, 2.4], [7.2, 1.8, 2.9], [11.5, 2.4, 2.2]]) { R(w, h, 1.9, M.panel, x, h / 2 + .4, -8.6, .05); B(w * .8, .035, .02, M.glowMint, x, h + .1, -7.63); B(w * .7, h * .36, .02, M.black, x, h * .55 + .4, -7.64); }
  for (let x = -20; x < 22; x += 7) R(.45, 9, .45, M.dark, x, 4.5, -16.5, .03);
  // ---------- Mehr Anlagen-Details ----------
  const warnTex = tex(128, 128, (x) => { x.clearRect(0, 0, 128, 128); x.fillStyle = '#e8b52c'; x.strokeStyle = '#151515'; x.lineWidth = 9; x.lineJoin = 'round'; x.beginPath(); x.moveTo(64, 14); x.lineTo(118, 110); x.lineTo(10, 110); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#151515'; x.beginPath(); x.moveTo(70, 38); x.lineTo(48, 74); x.lineTo(62, 74); x.lineTo(56, 100); x.lineTo(80, 64); x.lineTo(66, 64); x.closePath(); x.fill(); });
  const plateTex = tex(256, 96, (x, w, h) => { x.fillStyle = '#d9dedb'; x.fillRect(0, 0, w, h); x.fillStyle = '#1f5a17'; x.fillRect(0, 0, 12, h); x.fillStyle = '#26302a'; x.font = '700 30px Inter,sans-serif'; x.fillText('ANLAGE 02', 28, 42); x.fillStyle = '#8a948e'; for (let i = 0; i < 3; i++) x.fillRect(28, 56 + i * 11, 170 - i * 34, 5); });
  const decal = (t, w, h, x, y, z, ry = 0, tr = true) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), S(0xffffff, .5, 0, { map: t, transparent: tr, polygonOffset: true, polygonOffsetFactor: -2 })); m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); };
  decal(warnTex, .19, .19, XS - 1.02, 1.8, 1.036); decal(warnTex, .19, .19, XF - .98, 1.8, 1.036); decal(warnTex, .16, .16, 1.2, 2.04, 1.036); decal(warnTex, .18, .18, XI - .38, 2.05, 1.226); decal(warnTex, .2, .2, XS + 1.1, 2.2, -3.245); decal(plateTex, .6, .22, XS + .18, 1.8, 1.036, 0, false); decal(warnTex, .2, .2, XP - .9, 2.95, 1.31);
  // Schrauben, Scharniere, Türfugen
  const bolt = new THREE.CylinderGeometry(.018, .018, .02, 8);
  for (let i = 0; i < 40; i++) put(bolt, M.dark, TX0 + .2 + i * .31, 1.3, 1.028, HP);
  for (const y of [.75, 1.1, 1.5, 1.9, 2.3]) for (const x of [-.5, .5]) put(bolt, M.dark, XI + x, y, 1.225, HP);
  B(.9, .012, .01, M.dark, XI, 1.28, 1.222); B(.9, .012, .01, M.dark, XI, .82, 1.222);
  // Medienversorgung von oben: Säule, Kabelpritsche, Schläuche
  for (const [x, z] of [[XS - .2, -1.7], [XI, -1.6], [XR + 1.9, -3.3]]) { C(.045, .045, 11, M.dark, x, 8, z, 0, 0, 12); R(.34, .5, .24, M.panel, x, 2.95, z, .03); }
  for (const s of [-.22, .22]) B(24, .1, .03, M.steel, -1, 5.6, -2.6 + s); for (let x = -12; x < 11; x += .6) B(.03, .03, .44, M.steel, x, 5.56, -2.6); for (let i = 0; i < 4; i++) C(.03, .03, 24, i % 2 ? M.black : M.dark, -1, 5.61, -2.72 + i * .08, 0, HP, 6);
  // Vakuumpumpe, Druckluft-Wartungseinheit
  R(.8, .5, .55, M.dark, XS - .9, .55, -1.75, .05); C(.2, .2, .7, M.green, XS - .1, .6, -1.75, 0, HP);
  // Kistenstapel (E2) auf Rollwagen
  const crateM = S(0xa3322a, .55, .02);
  const crate = (x, y, z) => { for (const k of [1, -1]) { B(.7, .24, .03, crateM, x, y, z + k * .48); B(.03, .24, .96, crateM, x + k * .35, y, z); B(.74, .035, .05, crateM, x, y + .12, z + k * .5); B(.05, .035, 1.0, crateM, x + k * .37, y + .12, z); B(.2, .06, .04, M.black, x, y + .04, z + k * .485); } B(.68, .02, .94, crateM, x, y - .11, z); };
  for (const [x, z, n] of [[2.75, -2.5, 5], [8.6, 2.7, 6], [9.5, 2.7, 4], [-8.6, 2.5, 5]]) { B(.76, .05, 1.02, M.steel, x, .17, z); for (const a of [-.28, .28]) for (const b of [-.4, .4]) C(.07, .07, .05, M.black, x + a, .08, z + b, HP); for (let i = 0; i < n; i++) crate(x, .33 + i * .25, z); }
  // Weiche Kontaktschatten unter den Anlagen
  const aoTex = tex(128, 128, (x) => { const g = x.createRadialGradient(64, 64, 8, 64, 64, 64); g.addColorStop(0, 'rgba(0,0,0,.95)'); g.addColorStop(.55, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); });
  const aoMat = new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, opacity: .75, depthWrite: false, toneMapped: false });
  const ao = (w, d, x, z, parent = scene) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), aoMat); m.rotation.x = -HP; m.position.set(x, .018, z); m.renderOrder = 1; parent.add(m); return m; };
  ao(15.5, 3.6, -4.7, 0); ao(15.5, 3.2, -4.7, 0); ao(2.4, 3.6, XI, 0); ao(4.2, 4.2, XP, 0); ao(12, 2.6, 6, 0); ao(4.4, 1.9, XS, -3.6); ao(2.8, 2.4, EX, 2.95); ao(1.6, 1.8, 2.75, -2.5); ao(2.8, 1.9, 9.05, 2.7);

  flush();

  // ---------- Menschen ----------
  const skinA = S(0xc99474, .7, 0), skinB = S(0x9a6a4b, .7, 0), coat = S(0xe9ece8, .8, 0), trou = S(0xd5dad8, .85, 0), netM = S(0x7fb4dc, .75, 0), glove = S(0x3a78b8, .5, 0), vestM = S(0x3f8f34, .6, 0, { emissive: 0x16380f, emissiveIntensity: .7 }), shoe = S(0xf2f2ee, .6, 0);
  const torsoGeo = (() => { const p = [[.001, .56], [.225, .56], [.24, .66], [.226, .92], [.2, 1.14], [.222, 1.32], [.238, 1.45], [.215, 1.56], [.13, 1.62], [.066, 1.65], [.06, 1.7]].map(a => new THREE.Vector2(...a)); const g = new THREE.LatheGeometry(new THREE.SplineCurve(p.slice(1)).getPoints(26), 26); g.scale(1, 1, .66); return g; })();
  const vestGeo = (() => { const p = [[.226, 1.0], [.214, 1.14], [.236, 1.32], [.251, 1.45], [.232, 1.55], [.15, 1.61]].map(a => new THREE.Vector2(...a)); const g = new THREE.LatheGeometry(new THREE.SplineCurve(p).getPoints(16), 26); g.scale(1.01, 1, .69); return g; })();
  const cap = (r, l) => new THREE.CapsuleGeometry(r, l, 5, 12);
  const thighG = cap(.088, .32), shinG = new THREE.LatheGeometry([[.001, .09], [.05, .08], [.082, .04], [.086, -.02], [.082, -.14], [.079, -.3], [.082, -.415], [.001, -.418]].map(a => new THREE.Vector2(...a)), 14), upG = cap(.06, .22), foG = cap(.05, .2), handG = new THREE.SphereGeometry(.052, 10, 8), headG = new THREE.SphereGeometry(.118, 18, 14), netG = new THREE.SphereGeometry(.137, 20, 10, 0, Math.PI * 2, 0, 1.75), maskG = new THREE.SphereGeometry(.121, 16, 10, .5, 2.14, 1.55, .95), shoeG = rgeo(.13, .1, .3, .03), eyeG = new THREE.SphereGeometry(.012, 6, 6);
  function person({ skin = skinA, vest = false, tablet = false } = {}) {
    const g = new THREE.Group(), add = (geo, m, p, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; p.add(o); return o; }, J = (p, x, y, z = 0) => { const j = new THREE.Group(); j.position.set(x, y, z); p.add(j); return j; };
    const body = J(g, 0, 0); add(torsoGeo, coat, body); if (vest) { add(vestGeo, vestM, body); for (const y of [1.14, 1.3]) { const b = add(new THREE.CylinderGeometry(.226, .222, .035, 26, 1, true), S(0xe8efe0, .3, .3), body, 0, y); b.scale.set(1.06, 1, .73); } }
    else add(new THREE.BoxGeometry(.008, .8, .01), trou, body, 0, 1.05, .15);
    const head = J(body, 0, 1.7); add(headG, skin, head, 0, .13, 0).scale.set(.92, 1.16, 1); add(netG, netM, head, 0, .155, -.008).rotation.x = -.22; add(maskG, coat, head, 0, .125, .008).scale.set(.95, 1.12, 1.03); for (const x of [-.042, .042]) add(eyeG, M.black, head, x, .155, .108);
    const leg = s => { const h = J(g, s * .095, .92); add(thighG, trou, h, 0, -.2); const k = J(h, 0, -.44); add(shinG, trou, k, 0, 0); add(shoeG, shoe, k, 0, -.43, .05); return [h, k]; };
    const arm = s => { const h = J(body, s * .255, 1.53); add(upG, coat, h, 0, -.15); const e = J(h, 0, -.32); add(foG, coat, e, 0, -.13); add(handG, vest ? skin : glove, e, 0, -.3); return [h, e]; };
    const [lH, lK] = leg(1), [rH, rK] = leg(-1), [lA, lE] = arm(1), [rA, rE] = arm(-1);
    if (tablet) { const t = add(rgeo(.3, .22, .025, .008), M.black, body, .06, 1.24, .36); t.rotation.x = -.95; const s = new THREE.Mesh(new THREE.PlaneGeometry(.26, .18), new THREE.MeshBasicMaterial({ map: hmiTex })); s.position.z = .014; t.add(s); }
    ao(.95, .8, 0, 0, g); g.scale.setScalar(1.06); scene.add(g);
    return { g, body, head, lH, lK, rH, rK, lA, lE, rA, rE };
  }
  const hold = (P, a = .55, b = 1.25) => { P.lA.rotation.set(-a, 0, .1); P.lE.rotation.set(-b, 0, -.35); P.rA.rotation.set(-a, 0, -.1); P.rE.rotation.set(-b, 0, .35); };
  const gait = (P, ph, k) => { const s = Math.sin(ph) * .4 * k; P.lH.rotation.x = -s; P.rH.rotation.x = s; P.lK.rotation.x = Math.max(0, Math.sin(ph - .9)) * .8 * k * -1 * -1; P.rK.rotation.x = Math.max(0, -Math.sin(ph - .9)) * .8 * k; P.g.position.y = Math.abs(Math.cos(ph)) * .025 * k; P.body.rotation.y = Math.sin(ph) * .06 * k; };

  // Shopfloor-Tafel mit zwei Mitarbeitenden
  const BR = .72, BP = new THREE.Vector3(-4.0, 0, 2.75), bn = new THREE.Vector3(Math.sin(BR), 0, Math.cos(BR)), bt = new THREE.Vector3(Math.cos(BR), 0, -Math.sin(BR));
  const boardC = document.createElement('canvas'); boardC.width = 512; boardC.height = 340; const boardT = new THREE.CanvasTexture(boardC); boardT.colorSpace = THREE.SRGBColorSpace; boardT.anisotropy = 8;
  function drawBoard(ok) { const x = boardC.getContext('2d'); x.fillStyle = '#f4f5f1'; x.fillRect(0, 0, 512, 340); x.fillStyle = '#1f5a17'; x.fillRect(0, 0, 512, 54); x.fillStyle = '#fff'; x.font = '700 30px Inter,sans-serif'; x.fillText('SHOPFLOOR · LINIE 2', 20, 38); ['Früh', 'Spät', 'Nacht'].forEach((t, i) => { x.fillStyle = '#2a332d'; x.font = '600 24px Inter,sans-serif'; x.fillText(t, 20, 112 + i * 56); for (let k = 0; k < 5; k++) { const good = ok || (i * 5 + k) % 3 === 0; x.fillStyle = good ? '#5fae48' : (i + k) % 2 ? '#e79a2b' : '#d9dcd6'; x.beginPath(); x.arc(140 + k * 48, 104 + i * 56, 16, 0, 7); x.fill(); } }); x.strokeStyle = '#cfd4cd'; x.lineWidth = 2; x.strokeRect(385, 78, 110, 150); x.strokeStyle = ok ? '#1f5a17' : '#c0661a'; x.lineWidth = 6; x.beginPath(); (ok ? [200, 178, 160, 132, 100] : [120, 170, 130, 190, 165]).forEach((v, i) => x.lineTo(395 + i * 22, v)); x.stroke(); x.fillStyle = ok ? '#dcefd3' : '#fbe6c6'; x.fillRect(20, 262, 475, 56); x.fillStyle = ok ? '#1f5a17' : '#8a4a10'; x.font = '700 26px Inter,sans-serif'; x.fillText(ok ? 'Übergabe klar geregelt' : 'Übergabe: Was ist offen?', 36, 299); boardT.needsUpdate = true; }
  { const b = new THREE.Group(); b.position.copy(BP); b.rotation.y = BR; const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = true; b.add(o); return o; }; add(rgeo(1.82, 1.24, .06, .02), M.steel, 0, 1.45, 0); add(new THREE.PlaneGeometry(1.72, 1.14), S(0xffffff, .45, 0, { map: boardT, emissive: 0xffffff, emissiveMap: boardT, emissiveIntensity: .25 }), 0, 1.45, .034); for (const x of [-.8, .8]) { add(new THREE.BoxGeometry(.05, 1.4, .05), M.steel, x, .72, -.03); add(new THREE.BoxGeometry(.05, .05, .7), M.steel, x, .06, 0); } scene.add(b); }
  const at = (P, x, z, tx, tz) => { P.g.position.set(x, 0, z); P.g.rotation.y = Math.atan2(tx - x, tz - z); };
  const w1 = person({ skin: skinB }), w2 = person(), op = person(), pk = person({ skin: skinB }), me = person({ vest: true, tablet: true });
  { const a = BP.clone().addScaledVector(bn, .75).addScaledVector(bt, -1.25), c = BP.clone().addScaledVector(bn, .55).addScaledVector(bt, 1.3); at(w1, a.x, a.z, BP.x, BP.z); at(w2, c.x, c.z, BP.x - .2, BP.z + .2); at(op, XS + 2.75, 2.2, XS + 2.3, 1.3); at(pk, 7.5, 1.85, 7.5, 0); hold(op, .75, .95); hold(pk, .7, .8); hold(me); }

  // ---------- Nummerierte Marker an den drei Ansatzpunkten ----------
  const pinTex = [0, 1, 2].map(i => [false, true].map(ok => tex(128, 128, (x) => { x.fillStyle = ok ? '#9acd7c' : '#ffb547'; x.beginPath(); x.arc(64, 64, 46, 0, 7); x.fill(); x.strokeStyle = 'rgba(11,16,12,.9)'; x.lineWidth = 6; x.stroke(); x.fillStyle = '#0b100c'; if (ok) { x.lineWidth = 12; x.lineCap = x.lineJoin = 'round'; x.strokeStyle = '#0b100c'; x.beginPath(); x.moveTo(43, 66); x.lineTo(58, 81); x.lineTo(86, 49); x.stroke(); } else { x.font = '700 58px Inter,sans-serif'; x.textAlign = 'center'; x.fillText(i + 1, 64, 85); } })));
  const pinPos = [[BP.x, 2.75, BP.z], [XS + .1, 3.35, .6], [XI + .1, 4.0, .9]];
  const pins = pinPos.map((p, i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: pinTex[i][0], depthTest: false, transparent: true, toneMapped: false })); s.position.set(...p); s.renderOrder = 12; scene.add(s); return s; });

  // ---------- Ablauf: drei Baustellen, eine nach der anderen ----------
  const Y0 = 3.35, stops = [{ p: BP.clone().addScaledVector(bn, 1.25).addScaledVector(bt, .55), f: [BP.x, BP.z] }, { p: new THREE.Vector3(XS + .9, 0, 2.55), f: [XS + .5, 0] }, { p: new THREE.Vector3(XI - .55, 0, 2.5), f: [XI, 0] }];
  const HOME = new THREE.Vector3(-1.4, 0, 4.4), T_IN = [2.6, 9.6, 16.2], T_OK = [6.4, 13.2, 19.8], T_BACK = 23.5, T_END = 31;
  const st = { t: 0, ok: [false, false, false], active: -1, speed: .5, q: 97.4, dirty: true, dir: 0, ph: 0 };
  const seg = [[0, T_IN[0], HOME, stops[0].p], [T_OK[0] + .8, T_IN[1], stops[0].p, stops[1].p], [T_OK[1] + .8, T_IN[2], stops[1].p, stops[2].p], [T_BACK, T_END - 1, stops[2].p, HOME]];
  drawBoard(false);
  function story(dt, tt) {
    st.t += dt; if (st.t >= T_END) { st.t = 0; kpi.rate = 1090; kpi.history = kpi.history.map((_, i) => 1085 + Math.sin(i * 1.7) * 26 + Math.sin(i / 2.3) * 24); }
    const s = st.t; st.active = -1; for (let i = 0; i < 3; i++) if (s >= T_IN[i] - 1.2 && s < T_OK[i]) st.active = i;
    T_OK.forEach((v, i) => { const ok = s >= v; if (ok !== st.ok[i]) { st.ok[i] = ok; st.dirty = true; pins[i].material.map = pinTex[i][+ok]; if (i === 0) drawBoard(ok); if (ok) { pins[i].userData.pop = 1; spawn(pins[i].position, 1, C_MINT, 16); } } });
    // Gehen und Drehen
    let mv = null; for (const g of seg) if (s >= g[0] && s < g[1]) mv = g;
    let want;
    if (mv) { let k = (s - mv[0]) / (mv[1] - mv[0]); k = k * k * (3 - 2 * k) * .6 + k * .4; const a = mv[2], b = mv[3], len = a.distanceTo(b); me.g.position.x = a.x + (b.x - a.x) * k; me.g.position.z = a.z + (b.z - a.z) * k + Math.sin(Math.PI * k) * (mv === seg[1] ? .75 : mv === seg[2] ? .85 : .3); st.ph += dt * len / (mv[1] - mv[0]) * 4.4; gait(me, st.ph, 1); want = Math.atan2(b.x - a.x, b.z - a.z); }
    else { gait(me, 0, 0); const i = s < T_IN[1] ? 0 : s < T_IN[2] ? 1 : 2; const q = s >= T_END - 1 ? [HOME.x, 0] : stops[i].f; me.g.position.x = s >= T_END - 1 ? HOME.x : stops[i].p.x; me.g.position.z = s >= T_END - 1 ? HOME.z : stops[i].p.z; want = Math.atan2(q[0] - me.g.position.x, q[1] - me.g.position.z); }
    let d = want - st.dir; d = Math.atan2(Math.sin(d), Math.cos(d)); st.dir += d * Math.min(1, dt * 7); me.g.rotation.y = st.dir;
    hold(me); const work = !mv && st.active >= 0; if (work) { const a = Math.sin(tt * 2.2) * .5 + .5; me.rA.rotation.x = -.75 - a * .5; me.rE.rotation.x = -.9 + a * .5; } me.head.rotation.x = work ? .12 + Math.sin(tt * 1.4) * .12 : .06;
    // Team
    const talk = Math.sin(tt * 1.9); w1.lA.rotation.x = -.3; w1.lE.rotation.x = -.5; w1.rA.rotation.x = -1.15 - talk * .22; w1.rE.rotation.x = -.45 - talk * .2; hold(w2, .35, 1.7); w2.head.rotation.y = Math.sin(tt * .7) * .45; w1.head.rotation.y = Math.sin(tt * .6 + 1) * .35;
    op.rE.rotation.x = -1.0 - Math.max(0, Math.sin(tt * 3)) * .3; op.head.rotation.x = .16; op.head.rotation.y = st.active === 1 ? -.5 : Math.sin(tt * .5) * .2;
    pk.rA.rotation.x = -.7 + Math.sin(tt * 2.1) * .16; pk.lA.rotation.x = -.7 - Math.sin(tt * 2.1) * .16; pk.head.rotation.x = .3; pk.body.rotation.y = Math.sin(tt * 1.05) * .15;
    // Linie: stockt vor der Lösung, läuft danach ruhig durch
    const target = st.ok[1] ? 1 : (Math.sin(tt * 1.15) > .35 ? .12 : .72); st.q += ((st.ok[2] ? 99.2 : 97.4) - st.q) * Math.min(1, dt * .8); st.speed += (target - st.speed) * Math.min(1, dt * 3.2);
    pins.forEach((p, i) => { p.userData.pop = Math.max(0, (p.userData.pop || 0) - dt * 1.6); const on = i === st.active, k = (mobile ? .92 : .78) * (1 + (on ? .16 + Math.sin(tt * 5) * .08 : 0) + p.userData.pop * .5); p.scale.set(k, k, 1); p.position.y = pinPos[i][1] + Math.sin(tt * 1.6 + i) * .07; });
  }

  // ---------- Schalen, Backwaren, Folie, Etikett (Instanzen) ----------
  const COUNT = 15, SPACING = 2, SPEED = 1.3;
  const PER = 6, INF = 6, trayGeo = (() => { const l = [], q = (w, h, d, x, y, z) => { const g = new THREE.BoxGeometry(w, h, d).toNonIndexed(); g.translate(x, y, z); l.push(g); }; q(.96, .03, 1.16, 0, .02, 0); for (const s of [1, -1]) { q(.96, .24, .03, 0, .13, s * .57); q(.03, .24, 1.16, s * .47, .13, 0); q(1.06, .025, .08, 0, .255, s * .6); q(.08, .025, 1.28, s * .5, .255, 0); } return merge(l); })();
  const inst = (g, m, n, sh = true) => { const o = new THREE.InstancedMesh(g, m, n); o.frustumCulled = false; o.castShadow = sh; o.receiveShadow = true; scene.add(o); return o; };
  const trays = inst(trayGeo, S(0xf1efe6, .4, .02), COUNT);
  const bunTex = tex(128, 64, (x, w, h) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#b06a24'); g.addColorStop(.32, '#cf8a3a'); g.addColorStop(.62, '#e6b46a'); g.addColorStop(1, '#f0d29a'); x.fillStyle = g; x.fillRect(0, 0, w, h); for (let i = 0; i < 260; i++) { x.fillStyle = Math.random() < .5 ? 'rgba(255,236,190,.28)' : 'rgba(110,56,14,.18)'; x.fillRect(Math.random() * w, Math.random() * h * .6, 1.6, 1.6); } });
  const bunGeo = new THREE.SphereGeometry(.17, mobile ? 20 : 28, mobile ? 14 : 18); { const P = bunGeo.attributes.position, col = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i), cut = y > .07 ? Math.exp(-Math.pow((z + x * .25) / .03, 2)) : 0; P.setXYZ(i, x * 1.22, y * .78 - cut * .02, z * .98); const k = 1 + cut * .75; col[i * 3] = k; col[i * 3 + 1] = k * (1 + cut * .12); col[i * 3 + 2] = k * (1 + cut * .3); } bunGeo.setAttribute('color', new THREE.BufferAttribute(col, 3)); bunGeo.computeVertexNormals(); }
  const buns = inst(bunGeo, S(0xffffff, .62, 0, { map: bunTex, vertexColors: true }), (COUNT + INF + 1) * PER);
  const film = inst(new THREE.BoxGeometry(1.04, .012, 1.26), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .08, metalness: .1, transparent: true, opacity: .26, depthWrite: false }), COUNT, false); film.renderOrder = 3;
  const labelTex = tex(256, 128, (x, w, h) => { x.fillStyle = '#f6f3ea'; x.fillRect(0, 0, w, h); x.fillStyle = '#1f5a17'; x.fillRect(0, 0, w, 40); x.fillStyle = '#fff'; x.font = '700 26px Inter,sans-serif'; x.fillText('OFENFRISCH', 20, 30); x.fillStyle = '#222'; for (let i = 0; i < 34; i++) x.fillRect(130 + i * 3.2, 56, 1 + (i * 7 % 3) * .7, 54); x.fillStyle = '#888'; for (let i = 0; i < 4; i++) x.fillRect(20, 60 + i * 13, 84 - i * 9, 5); });
  const lblGeo = new THREE.PlaneGeometry(.62, .3); lblGeo.rotateX(-HP); const labels = inst(lblGeo, S(0xffffff, .5, 0, { map: labelTex }), COUNT, false); labels.renderOrder = 4;
  const frameGeo = (() => { const q = new THREE.Shape(), a = PITCH / 2 + .002, b = .815; q.moveTo(-a, -b); q.lineTo(a, -b); q.lineTo(a, b); q.lineTo(-a, b); q.closePath(); const h = new THREE.Path(), c = .475, d = .575; h.moveTo(-c, -d); h.lineTo(-c, d); h.lineTo(c, d); h.lineTo(c, -d); h.closePath(); q.holes.push(h); const g = new THREE.ShapeGeometry(q); g.rotateX(-HP); return g; })();
  const frames = inst(frameGeo, S(0xf1efe6, .35, .02, { side: THREE.DoubleSide }), COUNT, false);
  const topWeb = inst(new THREE.PlaneGeometry(PITCH, 1.5).rotateX(-HP), filmM, COUNT, false); topWeb.renderOrder = 3;
  const frac = v => v - Math.floor(v), ease = f => { const k = Math.min(1, f / .35); return k * k * (3 - 2 * k); };
  const posX = q => q >= 0 ? XCUT + (q < 1 ? Math.pow(q, .58) : q) * SPACING : XCUT + (Math.floor(q) + ease(frac(q))) * PITCH;
  const products = [], T = new THREE.Object3D(), CH = new THREE.Object3D(), mx = new THREE.Matrix4(), ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
  const cW = new THREE.Color(0xffffff), cA = new THREE.Color(0xff9d2a);
  let serial = 0;
  for (let i = 0; i < COUNT; i++) { const g = new THREE.Object3D(); g.userData = { s: 3 - i, x: posX(3 - i), state: 'belt', scanned: false, defect: false, vy: 0 }; if (g.userData.x > XI) g.userData.scanned = true; products.push(g); trays.setColorAt(i, cW); }
  const slots = []; for (const z of [-.36, 0, .36]) for (const x of [-.2, .2]) slots.push([x, z, (x * 7 + z * 3) % 1]);
  function setBuns(k, parent, y, on) { slots.forEach(([x, z, r], j) => { if (!on) { buns.setMatrixAt(k * PER + j, ZERO); return; } CH.position.set(x, y, z); CH.rotation.set(0, r * 3, r * .15); CH.updateMatrix(); buns.setMatrixAt(k * PER + j, mx.multiplyMatrices(parent.matrix, CH.matrix)); }); }
  const phase = () => frac(products.find(p => p.userData.state === 'belt').userData.s);
  const PICK = -2.75;
  function layout(dt) {
    const f = phase(), p = frac(f - .15), u = 0;
    products.forEach((g, i) => {
      const d = g.userData; g.updateMatrix(); trays.setMatrixAt(i, g.matrix);
      const q = d.state === 'belt' ? d.s : 9, filled = q > -6.35, sealed = q > -3.3; if (q < -9.3) trays.setMatrixAt(i, ZERO);
      T.position.set(0, WEB - BELT_Y, 0); T.updateMatrix(); mx.multiplyMatrices(g.matrix, T.matrix); frames.setMatrixAt(i, q > -9.3 && q < -.35 ? mx : ZERO); topWeb.setMatrixAt(i, ZERO);
      setBuns(i, g, .155, filled);
      T.position.set(0, .275, 0); T.updateMatrix(); film.setMatrixAt(i, sealed ? mx.multiplyMatrices(g.matrix, T.matrix) : ZERO);
      T.position.set(.14, .285, .36); T.updateMatrix(); labels.setMatrixAt(i, sealed ? mx.multiplyMatrices(g.matrix, T.matrix) : ZERO);
    });
    // Zuführung: Gruppen laufen im Takt zum Roboter
    for (let k = 0; k < INF; k++) { T.position.set(XR, IY, PICK - (k + 1 - p) * 1.15); T.updateMatrix(); setBuns(COUNT + k, T, .13, true); }
    inTex.offset.x = -p * 1.15 * 20 / 7.6;
    // Roboterbahn: 0 = greifen, 0,5 = ablegen
    const near = Math.exp(-Math.pow((p - .5) / .12, 2)), k = (Math.cos(p * Math.PI * 2) + 1) / 2, ks = k * k * (3 - 2 * k), lift = Math.pow(Math.sin(p * Math.PI * 2), 2);
    const ex = XR + u * near, ey = 1.66 + .5 * lift + .06 * ks, ez = PICK * ks;
    poseRobot(ex, ey, ez); T.position.set(ex, ey - .47, ez); T.updateMatrix(); setBuns(COUNT + INF, T, 0, p < .5);
    // Werkzeuge schließen, wenn die Folienbahn steht
    const shut = Math.min(1, Math.max(0, (f - .38) / .12)) * Math.min(1, Math.max(0, (1 - f) / .1));
    plates.forEach(g => (g.position.y = 2.42 - .16 * shut)); knife.position.y = 1.86 - .3 * Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, (f - .5) / .3))), 2);
    const adv = (ease(f) - ease(layout.f ?? f)) * PITCH; if (adv > 0) for (const [g, rad] of reels) g.rotation.y += adv / rad; discs.forEach(d => (d.rotation.y -= Math.max(0, adv) * 5)); layout.f = f;
    for (const m of [trays, buns, film, labels, frames, topWeb]) m.instanceMatrix.needsUpdate = true;
    if (trays.instanceColor) trays.instanceColor.needsUpdate = true;
  }

  // ---------- Daten-Partikel ----------
  const spriteC = document.createElement('canvas'); spriteC.width = spriteC.height = 64;
  const sx = spriteC.getContext('2d');
  const grad = sx.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(0.25, 'rgba(255,255,255,.8)'); grad.addColorStop(1, 'rgba(255,255,255,0)');
  sx.fillStyle = grad; sx.fillRect(0, 0, 64, 64);
  const sprite = new THREE.CanvasTexture(spriteC);

  const PN = mobile ? 160 : 340;
  const pPos = new Float32Array(PN * 3), pCol = new Float32Array(PN * 3);
  const pData = [];
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));
  pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3));
  const pMat = new THREE.PointsMaterial({ size: mobile ? 0.2 : 0.16, map: sprite, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  scene.add(new THREE.Points(pGeo, pMat));

  // ---------- KPI-Tafeln ----------
  function makePanel(w, h, pos, rotY) {
    const c = document.createElement('canvas'); c.width = 640; c.height = Math.round(640 * h / w);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    mesh.position.copy(pos); mesh.rotation.y = rotY;
    mesh.renderOrder = 10; // immer nach Boden/Raster zeichnen
    scene.add(mesh);
    return { c, ctx: c.getContext('2d'), tex, mesh };
  }
  const panelRot = Math.atan2(camBase.x - 0, camBase.z - 0) * 0.85;
  // Auf dem Handy: Tafeln tiefer und naeher zur Mitte, damit sie nicht unter den Text/Button rutschen
  const P1Y = mobile ? 6.5 : 7.0, P2Y = mobile ? 6.6 : 6.3, P1X = mobile ? -4.4 : -3.7;
  const P1 = makePanel(4.4, 2.6, new THREE.Vector3(P1X, P1Y, -0.6), panelRot);
  const P2 = makePanel(3.6, 2.2, new THREE.Vector3(mobile ? 3.2 : 4.2, P2Y, -0.4), panelRot);
  const anchors = [new THREE.Vector3(P1X, P1Y - 1.3, -0.6), new THREE.Vector3(mobile ? 3.2 : 4.2, P2Y - 1.1, -0.4)];

  // ---------- Kennzahlen ----------
  const kpi = { good: 1874, bad: 31, history: Array.from({ length: 40 }, (_, i) => 1085 + Math.sin(i * 1.7) * 26 + Math.sin(i / 2.3) * 24), rate: 1090, last: performance.now() };
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
  function drawPanels() {
    const fmt = n => Math.round(n).toLocaleString('de-DE');
    // Panel 1: Output
    let { ctx, c } = P1; const W = c.width, H = c.height;
    ctx.clearRect(0, 0, W, H);
    rr(ctx, 4, 4, W - 8, H - 8, 22); ctx.fillStyle = 'rgba(14,22,15,.97)'; ctx.fill();
    ctx.strokeStyle = 'rgba(154,205,124,.55)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = 'rgba(205,220,235,.75)'; ctx.font = '600 28px "JetBrains Mono", monospace';
    ctx.fillText('OUTPUT · LINIE 2', 34, 52);
    ctx.fillStyle = '#9acd7c'; ctx.beginPath(); ctx.arc(W - 46, 45, 8, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(154,205,124,.9)'; ctx.font = '600 24px "JetBrains Mono", monospace'; ctx.textAlign = 'right'; ctx.fillText('BEISPIEL', W - 64, 52); ctx.textAlign = 'left';
    ctx.fillStyle = '#f3f0e8'; ctx.font = '600 92px Inter, sans-serif';
    ctx.fillText(fmt(kpi.rate), 30, 150);
    ctx.fillStyle = 'rgba(205,220,235,.7)'; ctx.font = '500 32px Inter, sans-serif'; ctx.fillText('Packungen / h', 34, 190);
    const hist = kpi.history, min = 1000, max = 1300, gx = 34, gy = 210, gw = W - 68, gh = H - 240;
    ctx.beginPath();
    hist.forEach((v, i) => { const x = gx + i / (hist.length - 1) * gw, y = gy + gh - (v - min) / (max - min) * gh; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
    ctx.strokeStyle = '#9acd7c'; ctx.lineWidth = 4; ctx.stroke();
    ctx.lineTo(gx + gw, gy + gh); ctx.lineTo(gx, gy + gh); ctx.closePath();
    const g = ctx.createLinearGradient(0, gy, 0, gy + gh); g.addColorStop(0, 'rgba(154,205,124,.28)'); g.addColorStop(1, 'rgba(154,205,124,0)');
    ctx.fillStyle = g; ctx.fill();
    const ty = gy + gh - (1250 - min) / (max - min) * gh;
    ctx.setLineDash([8, 8]); ctx.strokeStyle = 'rgba(243,240,232,.35)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(gx, ty); ctx.lineTo(gx + gw, ty); ctx.stroke(); ctx.setLineDash([]);
    P1.tex.needsUpdate = true;
    // Panel 2: Ansatzpunkte
    ({ ctx, c } = P2); const W2 = c.width, H2 = c.height, q = st.q;
    ctx.clearRect(0, 0, W2, H2);
    rr(ctx, 4, 4, W2 - 8, H2 - 8, 22); ctx.fillStyle = 'rgba(14,22,15,.97)'; ctx.fill();
    const all = st.ok.every(Boolean); ctx.strokeStyle = all ? 'rgba(154,205,124,.7)' : 'rgba(255,181,71,.5)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = 'rgba(205,220,235,.75)'; ctx.font = '600 28px "JetBrains Mono", monospace'; ctx.fillText('WO ICH ANSETZE', 34, 56);
    ['Übergaben klären', 'Engpass beseitigen', 'Ausschuss senken'].forEach((txt, k) => {
      const y = 122 + k * 92, ok = st.ok[k], on = st.active === k;
      if (on) { rr(ctx, 20, y - 42, W2 - 40, 84, 16); ctx.fillStyle = 'rgba(255,181,71,.13)'; ctx.fill(); }
      ctx.fillStyle = ok ? '#9acd7c' : '#ffb547'; ctx.beginPath(); ctx.arc(64, y, 27, 0, 7); ctx.fill();
      ctx.fillStyle = '#0b100c';
      if (ok) { ctx.strokeStyle = '#0b100c'; ctx.lineWidth = 7; ctx.lineCap = ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(52, y + 1); ctx.lineTo(61, y + 10); ctx.lineTo(77, y - 9); ctx.stroke(); }
      else { ctx.font = '700 34px Inter, sans-serif'; ctx.textAlign = 'center'; ctx.fillText(k + 1, 64, y + 12); ctx.textAlign = 'left'; }
      ctx.fillStyle = ok ? 'rgba(243,240,232,.8)' : '#f3f0e8'; ctx.font = (on ? '700' : '600') + ' 45px Inter, sans-serif'; ctx.fillText(txt, 112, y + 16);
    });
    P2.tex.needsUpdate = true;
    dispatchEvent(new CustomEvent('tc-kpi', { detail: { rate: kpi.rate, quality: q } }));
  }

  // ---------- Partikel-Logik ----------
  for (let i = 0; i < PN; i++) pData.push({ alive: false });
  function spawn(from, anchorIdx, color, n = 1) {
    for (let k = 0; k < n; k++) {
      const p = pData.find(d => !d.alive); if (!p) return;
      const a = anchors[anchorIdx];
      p.alive = true; p.t = 0; p.dur = 1.6 + Math.random() * 1.2;
      p.p0 = from.clone().add(new THREE.Vector3((Math.random() - .5) * 0.8, Math.random() * 0.4, (Math.random() - .5) * 0.8));
      p.p2 = a.clone().add(new THREE.Vector3((Math.random() - .5) * 2.4, (Math.random() - .5) * 0.5, (Math.random() - .5) * 0.3));
      p.p1 = new THREE.Vector3((p.p0.x + p.p2.x) / 2 + (Math.random() - .5) * 2, p.p0.y + 2.5 + Math.random() * 1.5, p.p0.z + 1.2 + Math.random());
      p.c = color;
    }
  }
  const tmp = new THREE.Vector3();
  function updateParticles(dt) {
    for (let i = 0; i < PN; i++) {
      const p = pData[i];
      if (!p.alive) { pPos[i * 3 + 1] = -50; continue; }
      p.t += dt / p.dur;
      if (p.t >= 1) { p.alive = false; pPos[i * 3 + 1] = -50; continue; }
      const t = p.t, u = 1 - t;
      tmp.set(0, 0, 0).addScaledVector(p.p0, u * u).addScaledVector(p.p1, 2 * u * t).addScaledVector(p.p2, t * t);
      pPos[i * 3] = tmp.x; pPos[i * 3 + 1] = tmp.y; pPos[i * 3 + 2] = tmp.z;
      const f = Math.sin(Math.PI * t);
      pCol[i * 3] = p.c.r * f; pCol[i * 3 + 1] = p.c.g * f; pCol[i * 3 + 2] = p.c.b * f;
    }
    pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true;
  }

  // ---------- Simulation ----------
  const SCAN_X = XI + .5, END_X = XP - 1.2;
  let stackN = 6, amberPulse = 0, scanPulse = 0, ambientTimer = 0, packed = 0, pushT = 0;
  const S1 = new THREE.Vector3(XS, 2.9, 0), S2 = new THREE.Vector3(XI, 3.1, 0);
  function stepProducts(dt, real = dt) {
    products.forEach((g, i) => {
      const d = g.userData;
      if (d.state === 'belt') {
        d.s += SPEED / SPACING * dt; d.x = posX(d.s); g.position.set(d.x, BELT_Y, 0);
        if (!d.scanned && d.x > SCAN_X) {
          d.scanned = true; serial++; d.defect = !st.ok[2] && serial % 4 === 2; scanPulse = 1;
          if (d.defect) { trays.setColorAt(i, cA); amberPulse = 1; spawn(S2, 1, C_AMB, 14); } else spawn(S2, 1, C_MINT, 4);
        }
        if (d.defect && d.x > EX) { d.state = 'eject'; d.vz = 3.2; d.vy = 0; pushT = 1; }
        else if (d.x > END_X) {
          kpi.good++; spawn(new THREE.Vector3(END_X, 2.6, 0), 0, C_ICE, 2);
          if (++packed % 3 === 0) { const c = cartons.find(c => !c.visible); if (c) { c.visible = true; c.userData.x = XP + 1.2; } }
          reset(g, i);
        }
      } else if (d.state === 'eject') {
        g.position.z += d.vz * real;
        if (g.position.z > .95) { d.vy -= 9 * real; g.position.y = Math.max(.42, g.position.y + d.vy * real); g.rotation.x = Math.min(.55, g.rotation.x + real * 2); }
        if (g.position.z > 2.9) { kpi.bad++; d.state = 'binned'; d.timer = 1.4; g.position.set(EX, .3, 2.88); g.rotation.x = .05; }
      } else if (d.state === 'binned') { d.timer -= real; if (d.timer < 0) reset(g, i); }
    });
    for (const c of cartons) if (c.visible) { c.userData.x += .9 * dt; c.position.set(c.userData.x, 1.4, 0); if (c.userData.x > 16.4) { c.visible = false; if (stackN >= 12) { stackN = 0; stack.forEach(s => (s.visible = false)); } stack[stackN++].visible = true; } }
    pushT = Math.max(0, pushT - real * 1.6); push.position.z = -.95 + 1.25 * Math.sin(Math.PI * Math.min(1, (1 - pushT) * 1)) * (pushT > 0 ? 1 : 0);
    layout(dt);
  }
  function reset(g, i) {
    const d = g.userData; let m = Infinity;
    for (const o of products) if (o !== g && o.userData.state === 'belt') m = Math.min(m, o.userData.s);
    d.s = m - 1; d.x = posX(d.s); d.state = 'belt'; d.scanned = false; d.defect = false; trays.setColorAt(i, cW);
    g.rotation.set(0, 0, 0); g.position.set(d.x, BELT_Y, 0);
  }

  // ---------- Kamera, Größe, Interaktion ----------
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', e => { pointer.tx = e.clientX / innerWidth - 0.5; pointer.ty = e.clientY / innerHeight - 0.5; }, { passive: true });
  let scrollK = 0;
  function onScroll() { scrollK = Math.min(1, Math.max(0, scrollY / (hero.offsetHeight || 1))); }
  addEventListener('scroll', onScroll, { passive: true });

  let started = false;
  function resize() {
    const w = hero.clientWidth, h = hero.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    if (!matchMedia('(max-width:820px),(max-aspect-ratio:1/1) and (max-width:1100px)').matches) {
      camera.setViewOffset(w, h, -w * 0.265, -h * 0.06, w, h);
      camera.fov = 34;
    } else {
      camera.setViewOffset(w, h, -w * 0.07, -h * (w / h < 0.6 ? 0.335 : 0.24), w, h);
      camera.fov = w / h < 0.7 ? 2 * Math.atan(Math.tan(29 * Math.PI / 180) * Math.max(1, 0.41 * h / w)) * 180 / Math.PI : 46;
      // Obere Tafelkante immer unter den Button legen, egal wie hoch das Display ist
      const cta = hero.querySelector('.hero-cta');
      if (cta && w / h < 0.7) {
        camera.position.copy(camBase); camera.lookAt(target); camera.clearViewOffset(); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
        const top = Math.min(...[[P1X - 2.2, P1Y + 1.4, -0.6], [P1X + 2.2, P1Y + 1.4, -0.6]].map(c => (1 - new THREE.Vector3(...c).project(camera).y) / 2 * h));
        const want = cta.getBoundingClientRect().bottom - hero.getBoundingClientRect().top + 26;
        camera.setViewOffset(w, h, -w * 0.07, top - want, w, h);
      }
    }
    camera.updateProjectionMatrix();
    if (reduced && started) renderer.render(scene, camera);
  }
  new ResizeObserver(resize).observe(hero);
  resize();

  // ---------- Loop ----------
  let running = true, looping = false, last = performance.now(), panelT = 0, t = 0, slowSum = 0, slowN = 0;
  const kick = () => { if (started && running && !looping) { looping = true; last = performance.now(); requestAnimationFrame(frame); } };
  new IntersectionObserver(([e]) => { running = e.isIntersecting; kick(); }).observe(hero);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) last = performance.now(); });

  function frame(now) {
    const raw = now - last, dt = Math.min(0.05, raw / 1000); last = now; t += dt;
    if (raw < 250) { slowSum += raw; if (++slowN === 45) { const pr = renderer.getPixelRatio(); if (slowSum / slowN > 38 && pr > 1) { renderer.setPixelRatio(Math.max(1, pr * .8)); resize(); } slowSum = slowN = 0; } }
    story(dt, t); const ld = dt * st.speed;
    beltTex.offset.x -= SPEED * ld * 3;
    stepProducts(ld, dt);
    ambientTimer += dt;
    if (ambientTimer > 0.18) { ambientTimer = 0; spawn(S1, 0, Math.random() < 0.8 ? C_MINT : C_ICE, 1); }
    updateParticles(dt);

    scanPulse = Math.max(0, scanPulse - dt * 2.2);
    amberPulse = Math.max(0, amberPulse - dt * 0.9);
    beamMat.opacity = 0.1 + scanPulse * 0.35;
    beamMat.color.set(amberPulse > 0.2 ? 0xffb547 : 0x9acd7c);
    lamp.material = amberPulse > 0.2 ? M.glowAmber : M.glowMint;
    amber.intensity = amberPulse * 26;
    sl2.material = st.ok[1] || Math.sin(t * 6) < 0 ? M.glowMint : M.glowAmber;
    mint.intensity = 6 + Math.sin(t * 2);

    if (st.dirty || st.active !== st.lastA) { st.dirty = false; st.lastA = st.active; drawPanels(); }
    panelT += dt;
    if (panelT > 0.5) {
      panelT = 0;
      kpi.rate = kpi.rate * 0.8 + ((st.ok[1] ? 1250 : st.ok[0] ? 1130 : 1085) + Math.sin(t / 4) * 10 + (Math.random() - 0.5) * (st.ok[1] ? 14 : 90)) * 0.2;
      kpi.history.push(kpi.rate); kpi.history.shift();
      drawPanels();
    }
    P1.mesh.position.y = P1Y + Math.sin(t * 0.8) * 0.08;
    P2.mesh.position.y = P2Y + Math.sin(t * 0.8 + 1.5) * 0.08;

    pointer.x += (pointer.tx - pointer.x) * 0.04; pointer.y += (pointer.ty - pointer.y) * 0.04;
    const drift = reduced ? 0 : Math.sin(t * 0.12) * 0.8;
    camera.position.set(
      camBase.x + pointer.x * 2.4 + drift,
      camBase.y - pointer.y * 1.4 + scrollK * (mobile ? 1.2 : 3.5),
      camBase.z - pointer.x * 1.2 + scrollK * 2
    );
    camera.lookAt(target.x, target.y + scrollK * 0.8, target.z);
    renderer.render(scene, camera);

    if (running && !reduced) requestAnimationFrame(frame); else looping = false;
  }

  const start = () => {
    drawPanels();
    if (reduced) { for (let i = 0; i < 660; i++) { story(1 / 30, i / 30); stepProducts(st.speed / 30, 1 / 30); } amberPulse = scanPulse = 0; st.q = 99.2; kpi.rate = 1248; kpi.history = kpi.history.map((v, i) => i < 16 ? v : 1248 - 150 * Math.exp(-(i - 16) / 5)); drawPanels(); } // Standbild statt Animation
    started = true; kick();
    requestAnimationFrame(() => canvas.classList.add('ready'));
  };
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(start);
}
