// TC Food Consulting – 3D-Szene im Hero: eine stilisierte Produktionslinie,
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

  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 1.75));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = !mobile;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const BG = 0x0b100c;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(BG);
  scene.fog = new THREE.Fog(BG, 22, 52);

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 120);
  const camBase = new THREE.Vector3(15.5, 11.5, 17.5);
  const target = new THREE.Vector3(0.5, 1.6, 0);

  // ---------- Licht ----------
  scene.add(new THREE.HemisphereLight(0x9fb7d6, 0x0b0f16, 0.55));
  const key = new THREE.DirectionalLight(0xfff1dc, 2.1);
  key.position.set(-8, 16, 10);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -18, right: 18, top: 12, bottom: -12, near: 1, far: 50 });
  key.shadow.bias = -0.0004;
  scene.add(key);
  const rim = new THREE.DirectionalLight(0xcfe3c0, 0.9);
  rim.position.set(10, 6, -12);
  scene.add(rim);
  const mint = new THREE.PointLight(0x9acd7c, 18, 9, 2);
  mint.position.set(-5, 3.2, 1.6);
  scene.add(mint);
  const amber = new THREE.PointLight(0xffb547, 0, 7, 2);
  amber.position.set(4, 3, 1.5);
  scene.add(amber);

  // ---------- Materialien ----------
  const M = {
    floor: new THREE.MeshStandardMaterial({ color: 0x0f150f, roughness: 0.92, metalness: 0.1 }),
    steel: new THREE.MeshStandardMaterial({ color: 0xaab4c2, roughness: 0.32, metalness: 0.85 }),
    darkSteel: new THREE.MeshStandardMaterial({ color: 0x2a3343, roughness: 0.45, metalness: 0.7 }),
    housing: new THREE.MeshStandardMaterial({ color: 0xdfe4ea, roughness: 0.38, metalness: 0.55 }),
    product: new THREE.MeshStandardMaterial({ color: 0xead9b8, roughness: 0.6, metalness: 0.0 }),
    lid: new THREE.MeshStandardMaterial({ color: 0xf6f2ea, roughness: 0.25, metalness: 0.0, transparent: true, opacity: 0.92 }),
    glowMint: new THREE.MeshBasicMaterial({ color: 0x9acd7c }),
    glowAmber: new THREE.MeshBasicMaterial({ color: 0xffb547 }),
    screen: new THREE.MeshBasicMaterial({ color: 0x16301a }),
  };

  // ---------- Boden & Raster ----------
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(140, 140), M.floor);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);
  const grid = new THREE.GridHelper(80, 80, 0x1f2b20, 0x141c15);
  grid.position.y = 0.01;
  grid.material.transparent = true;
  grid.material.opacity = 0.55;
  scene.add(grid);

  const box = (w, h, d, mat, x, y, z, parent = scene) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = !mobile; m.receiveShadow = !mobile;
    parent.add(m);
    return m;
  };

  // ---------- Förderband ----------
  const L = 30, BELT_Y = 1.05, BW = 1.7;
  box(L, 0.22, BW + 0.2, M.darkSteel, 0, BELT_Y - 0.16, 0);
  box(L, 0.16, 0.08, M.steel, 0, BELT_Y + 0.12, BW / 2 + 0.06);
  box(L, 0.16, 0.08, M.steel, 0, BELT_Y + 0.12, -BW / 2 - 0.06);
  for (let x = -L / 2 + 1; x <= L / 2 - 1; x += 2.5) {
    box(0.12, BELT_Y - 0.2, 0.12, M.steel, x, (BELT_Y - 0.2) / 2, BW / 2);
    box(0.12, BELT_Y - 0.2, 0.12, M.steel, x, (BELT_Y - 0.2) / 2, -BW / 2);
  }
  // Bandoberfläche mit bewegter Textur
  const bc = document.createElement('canvas'); bc.width = 64; bc.height = 64;
  const bx = bc.getContext('2d');
  bx.fillStyle = '#161d29'; bx.fillRect(0, 0, 64, 64);
  bx.fillStyle = '#222b3b'; bx.fillRect(0, 0, 6, 64);
  const beltTex = new THREE.CanvasTexture(bc);
  beltTex.wrapS = beltTex.wrapT = THREE.RepeatWrapping;
  beltTex.repeat.set(L * 1.6, 1);
  beltTex.colorSpace = THREE.SRGBColorSpace;
  const beltTop = new THREE.Mesh(new THREE.PlaneGeometry(L, BW),
    new THREE.MeshStandardMaterial({ map: beltTex, roughness: 0.85 }));
  beltTop.rotation.x = -Math.PI / 2;
  beltTop.position.y = BELT_Y - 0.04;
  beltTop.receiveShadow = !mobile;
  scene.add(beltTop);

  // ---------- Station 1: Anlage / Tunnel ----------
  const st1 = new THREE.Group(); st1.position.set(-5.5, 0, 0); scene.add(st1);
  box(3.4, 2.3, 0.3, M.housing, 0, 2.0, -1.25, st1);
  box(3.4, 2.3, 0.3, M.housing, 0, 2.0, 1.25, st1);
  box(3.4, 0.35, 2.8, M.housing, 0, 3.25, 0, st1);
  box(3.0, 0.08, 0.04, M.glowMint, 0, 2.9, 1.42, st1);
  const scr = box(0.9, 0.6, 0.05, M.screen, 1.1, 2.3, 1.43, st1);
  scr.castShadow = false;
  box(0.6, 3.3, 0.6, M.darkSteel, -2.6, 1.65, -1.6, st1);
  box(0.14, 0.14, 0.14, M.glowMint, -2.6, 3.4, -1.6, st1);

  // ---------- Station 2: Prüfportal ----------
  const st2 = new THREE.Group(); st2.position.set(4, 0, 0); scene.add(st2);
  box(0.18, 2.9, 0.18, M.steel, 0, 1.45, 1.15, st2);
  box(0.18, 2.9, 0.18, M.steel, 0, 1.45, -1.15, st2);
  box(0.4, 0.22, 2.6, M.darkSteel, 0, 2.95, 0, st2);
  const beamMat = new THREE.MeshBasicMaterial({ color: 0x9acd7c, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
  const scanBeam = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.7), beamMat);
  scanBeam.rotation.y = Math.PI / 2;
  scanBeam.position.set(0, 1.95, 0);
  st2.add(scanBeam);
  const scanLine = box(0.05, 0.03, 2.2, M.glowMint, 0, 2.8, 0, st2);
  scanLine.castShadow = false;
  const lamp = box(0.2, 0.2, 0.2, M.glowMint, 0, 3.2, 0, st2);
  // Ausschleuse-Rutsche + Behälter
  const chute = box(1.2, 0.08, 1.4, M.steel, 5.6, 0.75, 1.6);
  chute.rotation.x = 0.35;
  const bin = new THREE.Group(); bin.position.set(5.6, 0, 3.0); scene.add(bin);
  box(1.6, 0.06, 1.4, M.darkSteel, 0, 0.03, 0, bin);
  box(1.6, 0.7, 0.06, M.darkSteel, 0, 0.35, 0.7, bin);
  box(1.6, 0.7, 0.06, M.darkSteel, 0, 0.35, -0.7, bin);
  box(0.06, 0.7, 1.4, M.darkSteel, 0.8, 0.35, 0, bin);
  box(0.06, 0.7, 1.4, M.darkSteel, -0.8, 0.35, 0, bin);
  box(1.6, 0.03, 0.03, M.glowAmber, 0, 0.72, 0.72, bin);

  // ---------- Endstation: Palette ----------
  const pal = new THREE.Group(); pal.position.set(13.4, 0, -2.8); scene.add(pal);
  box(2.2, 0.18, 1.8, new THREE.MeshStandardMaterial({ color: 0x6b5a43, roughness: 0.9 }), 0, 0.09, 0, pal);
  const stack = [];
  for (let i = 0; i < 12; i++) {
    const s = box(0.92, 0.36, 0.84, M.product, -0.5 + (i % 2) * 1.0, 0.38 + Math.floor(i / 4) * 0.38, -0.44 + (Math.floor(i / 2) % 2) * 0.88, pal);
    s.visible = false; stack.push(s);
  }

  // ---------- Produkte ----------
  const COUNT = mobile ? 11 : 15, SPACING = L / COUNT, SPEED = 1.55;
  const prodGeo = new THREE.BoxGeometry(0.95, 0.34, 0.95);
  const lidGeo = new THREE.BoxGeometry(0.98, 0.05, 0.98);
  const products = [];
  let serial = 0;
  for (let i = 0; i < COUNT; i++) {
    const g = new THREE.Group();
    const body = new THREE.Mesh(prodGeo, M.product.clone());
    body.castShadow = !mobile; body.position.y = 0.17;
    const lid = new THREE.Mesh(lidGeo, M.lid);
    lid.position.y = 0.36;
    g.add(body, lid);
    g.userData = { x: -L / 2 + i * SPACING, state: 'belt', scanned: false, defect: false, body, vy: 0 };
    scene.add(g);
    products.push(g);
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
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    mesh.position.copy(pos); mesh.rotation.y = rotY;
    mesh.renderOrder = 10; // immer nach Boden/Raster zeichnen
    scene.add(mesh);
    return { c, ctx: c.getContext('2d'), tex, mesh };
  }
  const panelRot = Math.atan2(camBase.x - 0, camBase.z - 0) * 0.85;
  // Auf dem Handy: Tafeln tiefer und naeher zur Mitte, damit sie nicht unter den Text/Button rutschen
  const P1Y = mobile ? 5.2 : 6.4, P2Y = mobile ? 4.9 : 6.0, P1X = mobile ? -4.3 : -5.2;
  const P1 = makePanel(4.4, 2.6, new THREE.Vector3(P1X, P1Y, -0.6), panelRot);
  const P2 = makePanel(3.6, 2.2, new THREE.Vector3(3.6, P2Y, -0.4), panelRot);
  const anchors = [new THREE.Vector3(P1X, P1Y - 1.3, -0.6), new THREE.Vector3(3.6, P2Y - 1.1, -0.4)];

  // ---------- Kennzahlen ----------
  const kpi = { good: 1874, bad: 15, history: Array.from({ length: 40 }, (_, i) => 1180 + Math.sin(i / 3) * 40 + i * 1.6), rate: 1248, last: performance.now() };
  function rr(ctx, x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, r); }
  function drawPanels() {
    const fmt = n => Math.round(n).toLocaleString('de-DE');
    // Panel 1: Output
    let { ctx, c } = P1; const W = c.width, H = c.height;
    ctx.clearRect(0, 0, W, H);
    rr(ctx, 4, 4, W - 8, H - 8, 22); ctx.fillStyle = 'rgba(14,22,15,.97)'; ctx.fill();
    ctx.strokeStyle = 'rgba(154,205,124,.55)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = 'rgba(205,220,235,.75)'; ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillText('OUTPUT · LINIE 2', 34, 52);
    ctx.fillStyle = '#9acd7c'; ctx.beginPath(); ctx.arc(W - 46, 45, 8, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(154,205,124,.9)'; ctx.font = '600 18px "JetBrains Mono", monospace'; ctx.textAlign = 'right'; ctx.fillText('LIVE', W - 64, 52); ctx.textAlign = 'left';
    ctx.fillStyle = '#f3f0e8'; ctx.font = '600 92px Inter, sans-serif';
    ctx.fillText(fmt(kpi.rate), 30, 150);
    ctx.fillStyle = 'rgba(205,220,235,.7)'; ctx.font = '500 26px Inter, sans-serif'; ctx.fillText('Packungen / h', 34, 190);
    const hist = kpi.history, min = 1100, max = 1340, gx = 34, gy = 210, gw = W - 68, gh = H - 240;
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
    // Panel 2: Qualität
    ({ ctx, c } = P2); const W2 = c.width, H2 = c.height;
    ctx.clearRect(0, 0, W2, H2);
    rr(ctx, 4, 4, W2 - 8, H2 - 8, 22); ctx.fillStyle = 'rgba(14,22,15,.97)'; ctx.fill();
    ctx.strokeStyle = 'rgba(255,181,71,.5)'; ctx.lineWidth = 3; ctx.stroke();
    ctx.fillStyle = 'rgba(205,220,235,.75)'; ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillText('QUALITÄT · PRÜFUNG', 34, 52);
    const total = kpi.good + kpi.bad, q = total ? kpi.good / total * 100 : 99.2;
    ctx.fillStyle = '#f3f0e8'; ctx.font = '600 92px Inter, sans-serif';
    ctx.fillText(q.toLocaleString('de-DE', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + ' %', 30, 150);
    ctx.fillStyle = 'rgba(205,220,235,.7)'; ctx.font = '500 26px Inter, sans-serif'; ctx.fillText('i. O. diese Schicht', 34, 192);
    rr(ctx, 34, 228, W2 - 68, 20, 10); ctx.fillStyle = 'rgba(255,255,255,.08)'; ctx.fill();
    rr(ctx, 34, 228, (W2 - 68) * Math.min(1, q / 100), 20, 10); ctx.fillStyle = '#9acd7c'; ctx.fill();
    ctx.fillStyle = 'rgba(255,181,71,.95)'; ctx.font = '600 22px "JetBrains Mono", monospace';
    ctx.fillText('AUSGESCHLEUST  ' + kpi.bad, 34, 300);
    ctx.fillStyle = 'rgba(205,220,235,.6)'; ctx.textAlign = 'right'; ctx.fillText('GUT  ' + kpi.good.toLocaleString('de-DE'), W2 - 34, 300); ctx.textAlign = 'left';
    P2.tex.needsUpdate = true;
    dispatchEvent(new CustomEvent('tc-kpi', { detail: { rate: kpi.rate, quality: q } }));
  }

  // ---------- Partikel-Logik ----------
  for (let i = 0; i < PN; i++) pData.push({ alive: false });
  const C_MINT = new THREE.Color(0x9acd7c), C_AMB = new THREE.Color(0xffb547), C_ICE = new THREE.Color(0xe3edd9);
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
  const SCAN_X = 4, END_X = L / 2 - 0.6, START_X = -L / 2 + 0.4;
  let stackN = 0, amberPulse = 0, scanPulse = 0, ambientTimer = 0;
  const S1 = new THREE.Vector3(-5.5, 3.4, 0), S2 = new THREE.Vector3(4, 3.1, 0);
  function stepProducts(dt) {
    for (const g of products) {
      const d = g.userData;
      if (d.state === 'belt') {
        d.x += SPEED * dt;
        g.position.set(d.x, BELT_Y, 0);
        if (!d.scanned && d.x > SCAN_X) {
          d.scanned = true; serial++;
          d.defect = serial % 17 === 6;
          scanPulse = 1;
          if (d.defect) { d.body.material.color.set(0xffb547); d.body.material.emissive.set(0x5a3000); amberPulse = 1; spawn(S2, 1, C_AMB, 14); }
          else spawn(S2, 1, C_MINT, 4);
        }
        if (d.defect && d.x > SCAN_X + 1.4) { d.state = 'eject'; d.vz = 0; d.vy = 0; }
        if (d.x > END_X) {
          kpi.good++; spawn(new THREE.Vector3(END_X, 1.6, 0), 0, C_ICE, 2);
          stack[stackN % stack.length].visible = true; stackN++;
          if (stackN % stack.length === 0) stack.forEach(s => (s.visible = false));
          reset(g);
        }
      } else if (d.state === 'eject') {
        d.vz += 9 * dt; g.position.z += d.vz * dt; g.position.x += SPEED * 0.4 * dt;
        if (g.position.z > 1.0) { d.vy -= 14 * dt; g.position.y += d.vy * dt; g.rotation.x += dt * 2.5; }
        if (g.position.y < 0.12) { kpi.bad++; d.state = 'binned'; d.timer = 0.6; g.position.y = 0.12; }
      } else if (d.state === 'binned') {
        d.timer -= dt; if (d.timer < 0) reset(g);
      }
    }
  }
  function reset(g) {
    const d = g.userData;
    let minX = Infinity; for (const o of products) if (o !== g && o.userData.state === 'belt') minX = Math.min(minX, o.userData.x);
    d.x = Math.min(START_X, minX - SPACING);
    d.state = 'belt'; d.scanned = false; d.defect = false;
    d.body.material.color.set(0xead9b8); d.body.material.emissive.set(0x000000);
    g.rotation.set(0, 0, 0); g.position.set(d.x, BELT_Y, 0);
  }

  // ---------- Kamera, Größe, Interaktion ----------
  const pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  addEventListener('pointermove', e => { pointer.tx = e.clientX / innerWidth - 0.5; pointer.ty = e.clientY / innerHeight - 0.5; }, { passive: true });
  let scrollK = 0;
  function onScroll() { scrollK = Math.min(1, Math.max(0, scrollY / (hero.offsetHeight || 1))); }
  addEventListener('scroll', onScroll, { passive: true });

  function resize() {
    const w = hero.clientWidth, h = hero.clientHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    if (!matchMedia('(max-width:820px),(max-aspect-ratio:1/1) and (max-width:1100px)').matches) {
      camera.setViewOffset(w, h, -w * 0.24, -h * 0.06, w, h);
      camera.fov = 34;
    } else {
      camera.setViewOffset(w, h, w * 0.04, -h * (w / h < 0.6 ? 0.40 : 0.26), w, h);
      camera.fov = w / h < 0.7 ? 58 : 46;
    }
    camera.updateProjectionMatrix();
    if (reduced && started) renderer.render(scene, camera);
  }
  new ResizeObserver(resize).observe(hero);
  resize();

  // ---------- Loop ----------
  let running = true, looping = false, started = false, last = performance.now(), panelT = 0, t = 0;
  const kick = () => { if (started && running && !looping) { looping = true; last = performance.now(); requestAnimationFrame(frame); } };
  new IntersectionObserver(([e]) => { running = e.isIntersecting; kick(); }).observe(hero);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) last = performance.now(); });

  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; t += dt;
    beltTex.offset.x -= SPEED * dt / (L / (L * 1.6));
    stepProducts(dt);
    ambientTimer += dt;
    if (ambientTimer > 0.18) { ambientTimer = 0; spawn(S1, 0, Math.random() < 0.8 ? C_MINT : C_ICE, 1); }
    updateParticles(dt);

    scanPulse = Math.max(0, scanPulse - dt * 2.2);
    amberPulse = Math.max(0, amberPulse - dt * 0.9);
    beamMat.opacity = 0.1 + scanPulse * 0.35;
    beamMat.color.set(amberPulse > 0.2 ? 0xffb547 : 0x9acd7c);
    scanLine.position.y = 1.2 + (Math.sin(t * 3) * 0.5 + 0.5) * 1.6;
    lamp.material = amberPulse > 0.2 ? M.glowAmber : M.glowMint;
    amber.intensity = amberPulse * 26;
    mint.intensity = 14 + Math.sin(t * 2) * 3;

    panelT += dt;
    if (panelT > 0.5) {
      panelT = 0;
      kpi.rate = kpi.rate * 0.82 + (1250 + Math.sin(t / 4) * 34 + (Math.random() - 0.5) * 30) * 0.18;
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
    if (reduced) for (let i = 0; i < 240; i++) stepProducts(1 / 30); // Standbild statt Animation
    started = true; kick();
    requestAnimationFrame(() => canvas.classList.add('ready'));
  };
  (document.fonts ? document.fonts.ready : Promise.resolve()).then(start);
}
