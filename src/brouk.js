// Model Brouka 1967 v závodní úpravě: savanově béžový lak, šikmé světlomety, chromové nárazníky a lišty,
// osmipaprsková kola s vrtanými kotouči, křídlo na víku motoru, klec, polep a kulatá startovní čísla 69.
// Tvar dává broukbody.js. Skutečné značky a znaky výrobce na autě nejsou, nápisy jsou vlastní.
const BROUK_NUMBER = '69';

function broukWheel(M, w) {   // w = šířka pneumatiky
  const P = Kit.Parts(), h = w / 2, R = 0.312;
  const lathe = function (pts, seg) {   // body [poloměr, x]; osa kola je x, +x ven
    const g = new THREE.LatheGeometry(pts.map(function (p) { return new THREE.Vector2(p[0], p[1]); }), seg || 36);
    g.rotateZ(-Math.PI / 2);
    return g;
  };
  const side = [[0.208, h - 0.012], [0.222, h + 0.002], [0.252, h + 0.008], [0.284, h + 0.002], [0.303, h - 0.014], [R, h - 0.036]];
  const tread = [[R, 0.046], [R - 0.008, 0.043], [R - 0.008, 0.033], [R, 0.030], [R, 0.007], [R - 0.008, 0.004], [R - 0.008, -0.004], [R, -0.007], [R, -0.030], [R - 0.008, -0.033], [R - 0.008, -0.043], [R, -0.046]];
  P.add(M.tire, Kit.weldSoft(lathe(side.map(function (p) { return [p[0], -p[1]]; }).concat(tread.slice().reverse()).concat(side.slice().reverse()), 40)));
  const ring = new THREE.RingGeometry(0.222, 0.286, 48, 1), uv = ring.attributes.uv, sp = ring.attributes.position;
  for (let i = 0; i < uv.count; i++) { const a = Math.atan2(sp.getY(i), sp.getX(i)), r = Math.hypot(sp.getX(i), sp.getY(i)); uv.setXY(i, 0.5 + r / 0.58 * Math.cos(a), 0.5 + r / 0.58 * Math.sin(a)); }
  P.add(M.sidewall, Kit.at(ring, h + 0.0095, 0, 0, 0, Math.PI / 2, 0));
  // leštěný límec a hluboká mísa
  const f = h - 0.012;
  P.add(M.polish, Kit.weldSoft(lathe([[0.176, f - 0.052], [0.182, f - 0.030], [0.189, f - 0.004], [0.197, f + 0.010], [0.206, f + 0.013], [0.211, f + 0.006], [0.209, f - 0.004]], 44)));
  P.add(M.dark, lathe([[0.176, f - 0.052], [0.174, -h + 0.02]], 30), lathe([[0.176, f - 0.052], [0.174, -h + 0.02]].reverse(), 30));
  // osm rovných paprsků s odlehčením
  const face = f - 0.030;
  for (let k = 0; k < 8; k++) {
    const N = 6, pos = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, r = 0.050 + 0.131 * t, c = 0.0150 - 0.0030 * Math.sin(t * Math.PI) + 0.010 * Math.pow(t, 5) + 0.006 * Math.pow(1 - t, 4), x = face + 0.016 * Math.pow(1 - t, 1.6) - 0.012 * t * t;
      [[-c, x - 0.007], [-c * 0.55, x], [c * 0.55, x], [c, x - 0.007], [c * 0.9, x - 0.036], [-c * 0.9, x - 0.036]].forEach(function (q) { pos.push(q[1], r, q[0]); });
      if (i < N) for (let j = 0; j < 6; j++) { const a = i * 6 + j, b = i * 6 + (j + 1) % 6; idx.push(a, a + 6, b, b, a + 6, b + 6); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2));
    g.setIndex(idx);
    g.rotateX(k / 8 * Math.PI * 2);
    P.add(M.alloy, Kit.weldSoft(g));
  }
  P.add(M.alloy, Kit.weldSoft(lathe([[0.066, face - 0.032], [0.064, face + 0.008], [0.056, face + 0.017], [0.034, face + 0.018]], 32)));
  P.add(M.dark, Kit.at(new THREE.CylinderGeometry(0.0345, 0.0345, 0.010, 24), face + 0.014, 0, 0, 0, 0, -Math.PI / 2));
  P.add(M.polish, Kit.weldSoft(lathe([[0.034, face + 0.014], [0.033, face + 0.026], [0.026, face + 0.033], [0.0001, face + 0.035]], 24)));
  for (let k = 0; k < 5; k++) { const a = (k + 0.5) / 5 * Math.PI * 2; P.add(M.polish, Kit.at(new THREE.CylinderGeometry(0.0072, 0.0072, 0.018, 6), face + 0.022, Math.cos(a) * 0.049, Math.sin(a) * 0.049, 0, 0, -Math.PI / 2)); }
  P.add(M.dark, Kit.at(new THREE.CylinderGeometry(0.003, 0.003, 0.026, 6), f + 0.002, 0.180, 0.03, 0, 0, -Math.PI / 2));   // ventilek
  // vrtaný kotouč s nábojem
  const d = face - 0.062;
  P.add(M.rotor, Kit.at(new THREE.CircleGeometry(0.146, 40), d, 0, 0, 0, Math.PI / 2, 0));
  P.add(M.steel, Kit.at(new THREE.CylinderGeometry(0.146, 0.146, 0.022, 40, 1, true), d - 0.012, 0, 0, 0, 0, Math.PI / 2));
  return { parts: P, disc: d };
}

function makeBrouk(envMap) {
  const env = envMap || null, B = BroukBody, lin = Kit.lin;
  const root = new THREE.Group();
  root.rotation.order = 'YXZ';
  const std = function (hex, rough, metal, more) {
    return new THREE.MeshStandardMaterial(Object.assign({ color: lin(hex), roughness: rough, metalness: metal, envMap: env, envMapIntensity: 0.8 }, more || {}));
  };
  const deco = function (map, rough) { return std(0xffffff, rough || 0.4, 0, { map: map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); };
  const flat = function (hex) { return std(hex, 0.34, 0, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, envMapIntensity: 0.6 }); };
  const paintDef = { color: lin(0xb19b74), metalness: 0, roughness: 0.5, clearcoat: 1, clearcoatRoughness: 0.07, envMap: env, envMapIntensity: 0.62, side: THREE.DoubleSide };
  const paint = new THREE.MeshPhysicalMaterial(paintDef);
  const M = {
    paintPlain: paint,
    gloss: std(0x0a0b0c, 0.14, 0.1, { side: THREE.DoubleSide }), trim: std(0x17181a, 0.62, 0), rubber: std(0x101112, 0.75, 0, { side: THREE.DoubleSide, envMapIntensity: 0.35 }),
    dark: std(0x070708, 0.9, 0, { envMapIntensity: 0.15, side: THREE.DoubleSide }), gap: new THREE.MeshBasicMaterial({ color: lin(0x1b1610) }),
    chrome: std(0xe6e9ec, 0.09, 1, { envMapIntensity: 1.25, side: THREE.DoubleSide }), polish: std(0xd5d8dc, 0.16, 1, { envMapIntensity: 1.1, side: THREE.DoubleSide }),
    steel: std(0x9aa0a6, 0.32, 0.9, { side: THREE.DoubleSide }), alloy: std(0x6d7075, 0.42, 0.75, { side: THREE.DoubleSide }),
    tire: new THREE.MeshLambertMaterial({ color: lin(0x232326) }),
    glass: std(0x10181a, 0.04, 0, { transparent: true, opacity: 0.36, envMapIntensity: 1.0, depthWrite: false }),
    lens: std(0xffffff, 0.06, 0, { transparent: true, opacity: 0.42, envMapIntensity: 1.2, depthWrite: false, side: THREE.DoubleSide, map: Kit.canvasTex(256, 256, function (g) {   // rýhované sklo světlometu
      g.fillStyle = '#eef2f3'; g.fillRect(0, 0, 256, 256);
      for (let x = 0; x < 256; x += 11) { g.fillStyle = 'rgba(92,104,112,0.75)'; g.fillRect(x, 0, 4, 256); g.fillStyle = 'rgba(255,255,255,0.9)'; g.fillRect(x + 4, 0, 2, 256); }
      g.fillStyle = 'rgba(92,104,112,0.6)'; [84, 172].forEach(function (y) { g.fillRect(0, y, 256, 4); });
    }) }),
    bowl: std(0xf4f6f7, 0.12, 1, { envMapIntensity: 1.1, side: THREE.DoubleSide, emissive: lin(0xfff0cc), emissiveIntensity: 0.16 }),
    lamp: std(0xfff6e0, 0.15, 0.1, { emissive: lin(0xffeec4), emissiveIntensity: 1.6, side: THREE.DoubleSide }), yellow: std(0xf4bb1c, 0.12, 0, { emissive: lin(0xc98a00), emissiveIntensity: 0.55, transparent: true, opacity: 0.93, side: THREE.DoubleSide }),
    amber: std(0xff8a1a, 0.22, 0, { emissive: lin(0xc25400), emissiveIntensity: 0.55, side: THREE.DoubleSide }), tail: std(0xa01014, 0.2, 0, { emissive: lin(0x3a0606), emissiveIntensity: 1.6, side: THREE.DoubleSide }),
    reverse: std(0xc9ccce, 0.2, 0.1, { emissive: lin(0xfff4e0), emissiveIntensity: 0.35 }), mirror: std(0xcfe0ea, 0.03, 1, { envMapIntensity: 1.2 }),
    mesh: std(0xffffff, 0.55, 0.3, { map: Kit.canvasTex(64, 64, function (g) { g.fillStyle = '#040405'; g.fillRect(0, 0, 64, 64); g.strokeStyle = '#565b60'; g.lineWidth = 6; g.beginPath(); for (let k = 0; k < 4; k++) { g.moveTo(0, k * 16 + 8); g.lineTo(64, k * 16 + 8); } g.stroke(); }, 1, 1) }),
    board: std(0xffffff, 0.8, 0, { envMapIntensity: 0.3, map: Kit.canvasTex(64, 64, function (g) { g.fillStyle = '#1b1c1e'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#0a0a0b'; for (let k = 0; k < 4; k++) g.fillRect(0, k * 16, 64, 7); }, 1, 8) }),
    rotor: std(0xffffff, 0.34, 0.7, { map: Kit.canvasTex(256, 256, function (g) {
      g.fillStyle = '#83878c'; g.fillRect(0, 0, 256, 256);
      for (let r = 60; r < 128; r += 3) { g.strokeStyle = r % 2 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)'; g.beginPath(); g.arc(128, 128, r, 0, 7); g.stroke(); }
      g.fillStyle = '#141516';
      for (let k = 0; k < 20; k++) for (let q = 0; q < 3; q++) { const a = (k + q * 0.33) / 20 * Math.PI * 2, r = 78 + q * 17; g.beginPath(); g.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 3.8, 0, 7); g.fill(); }
      g.fillStyle = '#4a4d51'; g.beginPath(); g.arc(128, 128, 60, 0, 7); g.fill();
    }) }),
    sidewall: new THREE.MeshLambertMaterial({ map: Kit.canvasTex(512, 512, function (g) {
      g.fillStyle = '#1f1f22'; g.fillRect(0, 0, 512, 512);
      g.strokeStyle = '#2c2c2e'; g.lineWidth = 3; [202, 250].forEach(function (r) { g.beginPath(); g.arc(256, 256, r, 0, 7); g.stroke(); });
      g.fillStyle = '#e6e1d2'; g.font = 'bold 31px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      ['ZLÍN SPECIAL', 'SVAHY RACING'].forEach(function (t, q) { for (let i = 0; i < t.length; i++) { g.save(); g.translate(256, 256); g.rotate(q * Math.PI + (i - (t.length - 1) / 2) * 0.112); g.fillText(t[i], 0, -227); g.restore(); } });
    }) }),
    calliper: std(0xb3202a, 0.35, 0.1, { side: THREE.DoubleSide }), brown: flat(0x3d241a), orange: flat(0xc8622a), white: std(0xf1ece0, 0.5, 0), raceRed: std(0xc4202a, 0.5, 0),
    leather: std(0x6b3f22, 0.7, 0), cloth: std(0x232326, 0.85, 0), belt: std(0xa32028, 0.8, 0), suit: std(0xd9d2c0, 0.9, 0), helmet: std(0xf0ead8, 0.2, 0), skin: std(0xb98a6a, 0.8, 0), cage: std(0xe8e2d2, 0.45, 0.1), wood: std(0x7a4a24, 0.35, 0)
  };
  const P = Kit.Parts(), SD = B.onSide, TP = B.onTop, NS = B.onNose, SC = B.onScreen, HT = B.onHatch, PN = B.onPane, RR = B.onRear, FL = B.onFlank, FF = B.onFront, RF = B.onRearF, W = B.WIN;
  const curve3 = function (l) { return new THREE.CatmullRomCurve3(l.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); })); };
  const flip = Kit.flip, turned = Kit.turned;
  const flow = function (l, n) { const c = curve3(l.map(function (p) { return [p[0], p[1], 0]; })), out = []; for (let i = 0; i <= n; i++) { const p = c.getPoint(i / n); out.push([p.x, p.y]); } return out; };
  const smoothLine = function (l, n) { return flow(l, n).map(function (p) { return [Math.max(0, p[0]), p[1]]; }); };
  const dir = function (x, y, z) { return new THREE.Vector3(x, y, z).normalize(); };

  // ---- karoserie ----
  const shade = function (g) {   // spodek a podběhy jsou ve stínu
    const p = g.attributes.position, c = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) c[i * 3] = c[i * 3 + 1] = c[i * 3 + 2] = 0.58 + 0.42 * Kit.smooth(0.22, 0.52, p.getY(i));
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
    return g;
  };
  const bodyPaint = new THREE.MeshPhysicalMaterial(Object.assign({ vertexColors: true }, paintDef));
  const shellGeo = shade(B.shellGeometry()), lowGeo = shade(Kit.merge([B.flankGeometry(), B.fenderGeometry()]));
  const cabin = new THREE.Mesh(shellGeo, bodyPaint), body = new THREE.Mesh(lowGeo, bodyPaint);
  cabin.castShadow = body.castShadow = true;
  root.add(cabin, body);

  // podlaha, podběhy
  P.add(M.dark, Kit.at(new THREE.BoxGeometry(1.34, 0.02, 1.7), 0, 0.285, 0), Kit.at(new THREE.BoxGeometry(0.9, 0.02, 0.66), 0, 0.33, 1.24), Kit.at(new THREE.BoxGeometry(0.86, 0.02, 0.86), 0, 0.33, -1.24), Kit.at(new THREE.BoxGeometry(1.0, 0.44, 0.02), 0, 0.52, 0.80), Kit.at(new THREE.BoxGeometry(1.14, 0.5, 0.02), 0, 0.55, -0.82));
  [[B.front, B.WF, 0.52, false], [B.rear, B.WR, 0.54, true]].forEach(function (f) {
    const tub = function (rev) { return Kit.grid(28, 2, function (i, j) { const p = f[0].lip(0.20 + 0.80 * i / 27, 0.03, -0.012); return [j ? p[0] : f[2], p[1], p[2]]; }, rev); };
    P.both(M.dark, tub(false), Kit.grid(24, 2, function (i, j) { const a = i / 23 * Math.PI, y = j ? 0.36 + Math.sin(a) * 0.38 : 0.27; return [f[2], y, f[1] + Math.cos(a) * 0.42]; }, false));
  });
  // lem mezi blatníkem a karoserií
  P.both(M.rubber, Kit.tube(Array.from({ length: 26 }, function (_, i) { const p = B.front.joint(0.05 + 0.95 * i / 25); return p[2] > 1.06 ? NS(p[0] - 0.004, p[1], 0.0015).slice(0, 3) : [p[0] + 0.004, p[1] + 0.001, p[2] + 0.004]; }), 0.0055, 60, 6),
    Kit.tube(Array.from({ length: 26 }, function (_, i) { const p = B.rear.joint(0.05 + 0.95 * i / 25); return [p[0] + 0.004, p[1] + 0.001, p[2] - 0.004]; }), 0.0055, 60, 6));

  // ---- stupačky ----
  const bz = [0.735, -0.795], bl = bz[0] - bz[1], bc = (bz[0] + bz[1]) / 2;
  P.both(M.trim, Kit.at(Kit.rbox(0.125, 0.036, bl, 0.012), 0.735, 0.274, bc));
  const mat = new THREE.PlaneGeometry(0.108, bl - 0.03), mu = mat.attributes.uv;
  for (let i = 0; i < mu.count; i++) { const t = mu.getX(i); mu.setXY(i, mu.getY(i), t); }
  P.both(M.board, Kit.at(mat, 0.735, 0.2935, bc, -Math.PI / 2));
  P.both(M.chrome, Kit.at(Kit.rbox(0.010, 0.016, bl - 0.01, 0.0045), 0.799, 0.281, bc));

  // ---- spáry a lišty ----
  const doorF = [[0.588, 0.345], [0.590, 0.70], [0.586, 0.915]], doorR = [[-0.368, 0.915], [-0.368, 0.60], [-0.368, 0.345]];
  P.both(M.gap, Kit.ribbon(FL, doorF, 0.0052, 0.0015), Kit.ribbon(FL, doorR, 0.0052, 0.0015), Kit.ribbon(FL, [[0.588, 0.345], [-0.368, 0.345]], 0.0048, 0.0015));
  P.both(M.gap, Kit.ribbon(SD, [[0.592, 0.935], [0.588, 0.965], [0.572, 0.994], [0.466, 1.150], [0.366, 1.294], [0.340, 1.323], [0.306, 1.345], [0.262, 1.358], [0.20, 1.363], [0.02, 1.368], [-0.350, 1.370], [-0.362, 1.366], [-0.368, 1.354], [-0.368, 1.20], [-0.368, 0.935]], 0.0048, 0.0015));
  // pásová lišta kolem boku a po přední čtvrti
  const belt = []; for (let i = 0; i <= 30; i++) { const z = 0.575 - 1.62 * i / 30; belt.push([z, B.beltY(z) - 0.008 - 0.004 * Kit.smooth(-0.7, -1.05, z)]); }
  const quarter = []; for (let i = 0; i <= 12; i++) { const z = 0.605 + 0.37 * i / 12; quarter.push([z, B.beltY(z) - 0.008 + 0.004 * i / 12]); }
  const bead = function (surf, l, r) { return Kit.tube(l.map(function (p) { const q = surf(p[0], p[1], 0.004); return [q[0], q[1], q[2]]; }), r, l.length * 3, 6); };
  P.both(M.chrome, bead(FL, belt, 0.0062), bead(FL, quarter, 0.0062));
  // okapnička nad dveřmi
  P.both(paint, bead(SD, flow([[0.552, 1.050], [0.484, 1.152], [0.395, 1.284], [0.340, 1.350], [0.260, 1.386], [0.080, 1.402], [-0.16, 1.408], [-0.40, 1.405], [-0.66, 1.372], [-0.90, 1.282], [-1.08, 1.158], [-1.20, 1.032]], 34), 0.0080));
  // panty a kliky
  [0.885, 0.425].forEach(function (y) { const q = FL(0.600, y, 0.006); P.both(paint, Kit.at(new THREE.CylinderGeometry(0.011, 0.011, 0.055, 12), q[0], q[1], q[2])); });
  const hq = FL(-0.262, 0.858, 0);
  P.both(M.chrome, Kit.at(Kit.rbox(0.018, 0.020, 0.135, 0.008), hq[0] + 0.030, 0.860, -0.250), Kit.at(new THREE.CylinderGeometry(0.014, 0.017, 0.032, 14), hq[0] + 0.012, 0.860, -0.302, 0, 0, Math.PI / 2), Kit.at(new THREE.CylinderGeometry(0.010, 0.012, 0.030, 12), hq[0] + 0.012, 0.860, -0.196, 0, 0, Math.PI / 2));

  // ---- okna ----
  // Všechna skla jsou rovné tabule: guma lícuje s plechem, sklo je v ní o kousek zapuštěné.
  const skirt = function (surf, a, la, b, lb) { return Kit.grid(a.length + 1, 2, function (i, j) { const k = i % a.length, q = j ? b[k] : a[k]; return surf(q[0], q[1], j ? lb : la).slice(0, 3); }, false); };
  const pane = function (surf, poly, both) {
    const add = both ? P.both : P.add, inner = Kit.inset(poly, 0.012);
    add(M.rubber, Kit.patch(surf, Kit.inset(poly, -0.016), 0.0030, 1, inner));
    add(M.rubber, skirt(surf, Kit.inset(poly, -0.016), 0.0030, Kit.inset(poly, -0.018), -0.024));   // sukénka dosedne na plech i tam, kde se už zaobluje
    add(M.rubber, skirt(surf, inner, 0.0030, inner, -0.010));
    add(M.chrome, Kit.ribbon(surf, Kit.inset(poly, 0.001), 0.0065, 0.0058, true));
    add(M.glass, Kit.patch(surf, Kit.inset(poly, 0.008), -0.007, 0));
  };
  pane(SC, W.front, false); pane(HT, W.rear, false); pane(PN, W.door, true); pane(PN, W.quarter, true);
  P.both(M.chrome, Kit.ribbon(PN, [[0.272, 0.978], [0.222, 1.318]], 0.013, 0.007));   // sloupek větračky
  P.both(M.rubber, Kit.ribbon(PN, [[0.256, 0.978], [0.206, 1.318]], 0.010, 0.006));
  // pruh na čelním skle
  M.strip = deco(Kit.canvasTex(1024, 96, function (g, w, h) {
    g.fillStyle = 'rgba(61,36,26,0.97)'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f1ece0'; g.font = 'italic 900 70px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    'ZLÍN'.split('').forEach(function (c, i) { g.fillText(c, w / 2 + (i - 1.5) * 150, h / 2 + 5); });
  }));
  P.add(M.strip, Kit.patch(SC, [[-0.462, 1.346], [-0.420, 1.364], [-0.28, 1.379], [0, 1.386], [0.28, 1.379], [0.420, 1.364], [0.462, 1.346], [0.484, 1.300], [0, 1.314], [-0.484, 1.300]], -0.0055, 1));
  // stěrače
  [[0.34, -0.08], [-0.12, -0.53]].forEach(function (w) {
    const a = TP(w[0], 0.622, 0.014), low = function (x) { return 1.086 - 0.034 * Math.pow(Math.abs(x) / 0.52, 2); }, m = (w[0] + w[1]) / 2, b = SC(w[1] + 0.06, low(w[1] + 0.06) + 0.006, 0.010), c = SC(m, low(m) + 0.002, 0.020);
    P.add(M.chrome, Kit.tube([a, c, b], 0.0042, 12, 6), Kit.at(new THREE.CylinderGeometry(0.010, 0.012, 0.022, 12), a[0], a[1] - 0.004, a[2], 0.15));
    P.add(M.rubber, Kit.tube([0.03, 0.35, 0.7, 1].map(function (t) { const x = w[0] + (w[1] - w[0]) * t; return SC(x, low(x), 0.001); }), 0.0038, 16, 5));
  });

  // ---- přední kapota ----
  const hoodTop = [[0.520, 0.690], [0.538, 0.700], [0.546, 0.722], [0.545, 0.86], [0.505, 1.04], [0.448, 1.20], [0.385, 1.335]], hoodLow = [[0.414, TP(0.414, 1.275, 0)[1]], [0.385, TP(0.385, 1.335, 0)[1]], [0.340, 0.700], [0.292, 0.585], [0.235, 0.510], [0.12, 0.468], [0, 0.460]];
  P.both(M.gap, Kit.ribbon(TP, [[0, 0.690], [0.30, 0.686], [0.500, 0.687]].concat(smoothLine(hoodTop, 34)), 0.0058, 0.0016), Kit.ribbon(NS, smoothLine(hoodLow, 30), 0.0058, 0.0016));
  // chromová lišta středem, dole madlo
  const spine = []; for (let i = 0; i <= 16; i++) { const p = TP(0, 0.712 + 0.70 * i / 16, 0.004); spine.push(p); }
  [0.80, 0.72, 0.64, 0.575].forEach(function (y) { spine.push(NS(0, y, 0.004)); });
  P.add(M.chrome, Kit.tube(spine, 0.0062, 90, 7));
  const h0 = NS(0, 0.560, 0.004), h1 = NS(0, 0.535, 0.030), h2 = NS(0, 0.495, 0.030), h3 = NS(0, 0.478, 0.004);
  P.add(M.chrome, Kit.tube([h0, h1, h2, h3], 0.0105, 26, 10));
  const cap = TP(0, 0.700, 0.004); P.add(M.chrome, Kit.at(new THREE.SphereGeometry(1, 16, 10), cap[0], cap[1], cap[2], 0.1, 0, 0, 0.034, 0.010, 0.018));   // tryska ostřikovače
  // kožené řemeny přes kapotu
  [0.205].forEach(function (x) {
    const l = [[x, 0.770], [x, 0.660], [x, 0.560], [x, 0.478], [x, 0.425]];
    P.both(M.leather, Kit.ribbon(NS, l, 0.026, 0.006));
    const q = NS(x, 0.600, 0.009); P.both(M.chrome, Kit.at(new THREE.TorusGeometry(0.016, 0.0028, 6, 4), q[0], q[1], q[2], -Math.atan2(q[4], Math.hypot(q[3], q[5])), Math.atan2(q[3], q[5]), Math.PI / 4));
    const e = NS(x, 0.770, 0.008); P.both(M.chrome, Kit.at(new THREE.SphereGeometry(0.0075, 10, 8), e[0], e[1], e[2]));
  });

  // ---- přední světla ----
  // Šikmé oválné sklo leží v ploše blatníku, kolem něj je jen tenký chromový rámeček a za sklem hluboká parabola.
  const L = B.LAMP, TAU = Math.PI * 2, ln = L.n, lampAt = function (a, k, h) { return L.at((L.rx + k) * Math.cos(a), (L.ry + k) * Math.sin(a), h); };
  const world = function (x, y, h) { return [0, 1, 2].map(function (d) { return L.center[d] + L.ex.getComponent(d) * x + L.ey.getComponent(d) * y + ln.getComponent(d) * h; }); };
  const rim = [[0.011, -0.006], [0.0105, 0.003], [0.006, 0.0075], [-0.001, 0.0070], [-0.0065, 0.0025], [-0.0075, -0.008]];
  P.both(M.chrome, Kit.weld(Kit.grid(57, rim.length, function (i, j) { return lampAt(i / 56 * TAU, rim[j][0], rim[j][1]); }, false)));
  P.both(M.bowl, Kit.weldSoft(Kit.grid(41, 9, function (i, j) {
    const w = 1 - j / 8, e = L.local(lampAt(i / 40 * TAU, -0.006, -0.006));
    return world(e[0] * w, e[1] * w, e[2] * w * w - 0.078 * (1 - w * w));
  }, false)));
  P.both(M.lamp, turned([[0, 0.028], [0.016, 0.024], [0.021, 0.008], [0.016, -0.012]], world(0, 0, -0.060), ln, 20));
  const glass = Kit.grid(41, 7, function (i, j) { const t = j / 6, a = i / 40 * TAU; return L.at((L.rx - 0.004) * t * Math.cos(a), (L.ry - 0.004) * t * Math.sin(a), 0.001 + 0.004 * (1 - t * t)); }, true), gu = glass.attributes.uv;
  for (let i = 0; i < 41; i++) for (let j = 0; j < 7; j++) { const t = j / 6 * 0.47, a = i / 40 * TAU; gu.setXY(i * 7 + j, 0.5 + t * Math.cos(a), 0.5 + t * Math.sin(a)); }
  P.both(M.lens, glass);
  const sc = lampAt(-Math.PI / 2, 0.002, 0.008); P.both(M.steel, Kit.at(new THREE.SphereGeometry(0.0048, 8, 6), sc[0], sc[1], sc[2]));
  // blikače na hřbetu blatníku
  const bq = B.find(function (u, v) { const p = B.front(u, v); return [p[0], p[2], 0]; }, 0.4, 0.8, 0.610, 1.330), bp = FF(bq[0], bq[1], 0);
  const drop = function (len, wd, ht, y, z) { return Kit.weldSoft(Kit.grid(18, 11, function (i, j) { const t = i / 17, a = j / 10 * Math.PI, k = Math.pow(Math.max(0, Math.sin(Math.PI * Math.pow(t, 0.62))), 0.55); return [Math.cos(a) * wd * k, y + Math.sin(a) * ht * k, z + len * (0.42 - t)]; }, true)); };
  const seat = function (g) { return Kit.at(g, bp[0], bp[1], bp[2], 0.24, 0.05, -0.05); };
  P.both(M.chrome, seat(drop(0.150, 0.030, 0.026, -0.004, 0))); P.both(M.amber, seat(Kit.at(drop(0.090, 0.0265, 0.026, 0.001, 0.030), 0, 0, 0)));
  // ozdobné mřížky klaksonu
  const oq = B.find(B.front, 0.7, 1, 0.452, 0.512), op = FF(oq[0], oq[1], 0.002), on = dir(op[3], op[4], op[5]);
  const oval = function (g, k) { g.scale(1, 0.62, 1); return g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), on)).setPosition(op[0] + on.x * k, op[1] + on.y * k, op[2] + on.z * k)); };
  P.both(M.chrome, oval(new THREE.TorusGeometry(0.041, 0.005, 8, 30), 0.003)); P.both(M.dark, oval(new THREE.CircleGeometry(0.040, 26), 0.0025));
  for (let k = -3; k <= 3; k++) P.both(M.chrome, oval(Kit.at(new THREE.BoxGeometry(0.0045, 2 * Math.sqrt(0.0385 * 0.0385 - k * k * 0.0001), 0.004), k * 0.0105, 0, 0), 0.004));

  // ---- nárazníky: chromová lišta s oblým profilem a svislé rohy ----
  const blade = function (line, h, sgn) {   // line = půdorys [x, z] od středu k okraji
    const c = curve3(line.map(function (p) { return [p[0], 0, p[1]]; }).reverse().concat(line.slice(1).map(function (p) { return [-p[0], 0, p[1]]; })));
    const N = 72, V = new THREE.Vector3(), T = new THREE.Vector3();
    return function (y) {
      return Kit.weldSoft(Kit.grid(N + 1, 13, function (i, j) {
        c.getPoint(i / N, V); c.getTangent(i / N, T);
        const nx = -T.z * sgn, nz = T.x * sgn, l = Math.hypot(nx, nz) || 1, e = Math.min(i, N - i) / N, k = Math.pow(Math.min(1, e / 0.022 + 0.18), 0.5);
        const a = -Math.PI * 0.62 + j / 12 * Math.PI * 1.24, d = 0.034 * Math.cos(a) * k, yy = y + h / 2 * Math.sin(a) / Math.sin(Math.PI * 0.5) * k;
        return [V.x + nx / l * d, yy, V.z + nz / l * d];
      }, sgn < 0));
    };
  };
  const bumperF = blade([[0, 1.842], [0.20, 1.836], [0.42, 1.808], [0.60, 1.748], [0.72, 1.660], [0.782, 1.560]], 0.092, -1), bumperR = blade([[0, -1.905], [0.20, -1.900], [0.42, -1.874], [0.62, -1.812], [0.745, -1.715], [0.805, -1.600]], 0.092, 1);
  P.add(M.chrome, bumperF(0.452), bumperR(0.438));
  [[0.335, 1.848, 0.468, 1], [0.345, -1.912, 0.455, -1]].forEach(function (q) {
    P.both(M.chrome, Kit.weldSoft(Kit.grid(18, 15, function (i, j) {
      const t = i / 17 * 2 - 1, k = Math.pow(1 - Math.pow(Math.abs(t), 5), 0.4), a = j / 14 * Math.PI * 2;
      return [q[0] + Math.cos(a) * 0.024 * k, q[2] + t * 0.092, q[1] + q[3] * (Math.sin(a) * 0.036 * k + 0.012 * (1 - t * t))];
    }, q[3] > 0)));
    P.both(M.trim, Kit.at(new THREE.BoxGeometry(0.035, 0.03, 0.22), q[0], q[2] - 0.02, q[1] - q[3] * 0.13));
  });

  // ---- příď závodní: spoiler, chladič oleje, přídavná světla, tažné oko ----
  const chin = []; for (let i = -24; i <= 24; i++) { const x = i / 24 * 0.74; chin.push([x, 1.735 - 0.30 * Math.pow(Math.abs(x) / 0.74, 3.2)]); }
  P.add(M.gloss, Kit.weldSoft(Kit.grid(chin.length, 6, function (i, j) { const c = chin[i], q = [[0.385, -0.085], [0.300, -0.030], [0.205, 0.030], [0.188, 0.048], [0.180, 0.044], [0.186, -0.10]][j]; return [c[0], q[0], c[1] + q[1]]; }, false)));
  P.add(M.orange, Kit.weldSoft(Kit.grid(chin.length, 2, function (i, j) { const c = chin[i]; return [c[0] * 1.001, j ? 0.198 : 0.186, c[1] + (j ? 0.0385 : 0.0495)]; }, true)));
  const rad = new THREE.PlaneGeometry(0.42, 0.095), ru = rad.attributes.uv; for (let i = 0; i < ru.count; i++) ru.setXY(i, ru.getX(i) * 6, ru.getY(i) * 3);
  P.add(M.mesh, Kit.at(rad, 0, 0.268, 1.745, -0.42)); P.add(M.steel, Kit.at(Kit.rbox(0.45, 0.012, 0.03, 0.005), 0, 0.322, 1.728), Kit.at(Kit.rbox(0.45, 0.012, 0.03, 0.005), 0, 0.216, 1.772));
  [0.142].forEach(function (x) {
    const c = [x, 0.575, 1.862], n = dir(0.02, 0.06, 1);
    P.both(M.chrome, turned([[0.0001, -0.074], [0.030, -0.066], [0.056, -0.036], [0.070, 0.002], [0.074, 0.012], [0.071, 0.020], [0.065, 0.019]], c, n, 36));
    P.both(M.yellow, turned([[0.0001, 0.030], [0.036, 0.026], [0.066, 0.015]], c, n, 32));
    P.both(M.trim, Kit.at(new THREE.CylinderGeometry(0.009, 0.012, 0.060, 10), x, 0.500, 1.836), Kit.at(Kit.rbox(0.05, 0.010, 0.05, 0.004), x, 0.498, 1.832));
  });
  P.add(M.raceRed, Kit.tube([[-0.46, 0.355, 1.70], [-0.46, 0.350, 1.80], [-0.44, 0.346, 1.835], [-0.42, 0.350, 1.80], [-0.42, 0.355, 1.70]], 0.0085, 26, 8));

  // ---- záď ----
  const lid = [[0, 1.030], [0.24, 1.022], [0.365, 0.995], [0.425, 0.930], [0.428, 0.800], [0.400, 0.660], [0.350, 0.545], [0.275, 0.470], [0.14, 0.440], [0, 0.436]];
  P.both(M.gap, Kit.ribbon(RR, smoothLine(lid, 40), 0.0062, 0.0016));
  // řada větracích štěrbin pod oknem
  for (let k = -19; k <= 19; k++) {
    const x = k * 0.0192, y = 1.090 - 0.09 * x * x * 1.6;
    P.add(M.dark, Kit.ribbon(RR, [[x, y - 0.026], [x, y + 0.026]], 0.0092, 0.0012)); P.add(paint, Kit.ribbon(RR, [[x + 0.0072, y - 0.026], [x + 0.0072, y + 0.026]], 0.0040, 0.0050));
  }
  // osvětlení značky a značka, madlo víka
  const hood = RR(0, 0.795, 0);
  P.add(paint, Kit.weldSoft(Kit.grid(24, 12, function (i, j) {
    const a = i / 23 * Math.PI, t = j / 11, k = Math.pow(Math.sin(t * Math.PI / 2), 0.6);
    return [Math.cos(a) * 0.098 * k, hood[1] + 0.026 - 0.030 * t + Math.pow(Math.sin(a), 0.7) * 0.020 * (1 - t * 0.5) * k, hood[2] + 0.030 - Math.pow(Math.sin(a), 0.55) * 0.082 * k - 0.004];
  }, true)));
  P.add(M.lamp, Kit.at(new THREE.BoxGeometry(0.10, 0.004, 0.022), 0, hood[1] - 0.006, hood[2] - 0.026));
  const pl = RR(0, 0.690, 0), tilt = Math.atan2(pl[4], -pl[5]);
  M.plate = std(0xffffff, 0.45, 0, { map: makePlateTexture('1Z6 1967') });
  P.add(M.trim, Kit.at(Kit.rbox(0.372, 0.098, 0.010, 0.004), 0, pl[1], pl[2] - 0.010, tilt)); P.add(M.plate, Kit.at(Kit.at(new THREE.PlaneGeometry(0.360, 0.088), 0, 0, -0.0056, 0, Math.PI, 0), 0, pl[1], pl[2] - 0.010, tilt));
  const lk = RR(0, 0.505, 0.010); P.add(M.chrome, Kit.at(Kit.rbox(0.030, 0.052, 0.020, 0.008), lk[0], lk[1], lk[2], 0.2), Kit.at(new THREE.SphereGeometry(0.011, 12, 8), lk[0], lk[1] - 0.012, lk[2] - 0.012));
  M.script = deco(Kit.canvasTex(512, 160, function (g, w, h) {
    g.font = 'italic 900 132px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillStyle = 'rgba(40,30,18,0.75)'; g.fillText('1500', w / 2 + 6, h / 2 + 10); g.fillStyle = '#eef0f2'; g.fillText('1500', w / 2, h / 2 + 4);
  }), 0.2);
  P.add(M.script, flip(Kit.patch(RR, [[-0.085, 0.868], [-0.275, 0.868], [-0.275, 0.928], [-0.085, 0.928]], 0.003, 2), true, false));
  // koncová světla: oválná, nahoře oranžová, dole červená
  const tq = B.find(B.rear, 0.6, 1, 0.640, 0.640), tp = RF(tq[0], tq[1], 0), tn = dir(0.16, 0.30, -1);
  const tz = tn.clone(), tx2 = new THREE.Vector3(0, 1, 0).cross(tz).normalize(), ty2 = tz.clone().cross(tx2), tailM = new THREE.Matrix4().makeBasis(tx2, ty2, tz).setPosition(tp[0], tp[1], tp[2]);
  const egg = function (r, z0, z1, a0, a1) {   // výseč oválu; r = poloměr, z vyklenutí
    return function () {
      const g = Kit.grid(22, 9, function (i, j) { const a = a0 + (a1 - a0) * i / 21, t = j / 8, k = Math.sin(t * Math.PI / 2); return [Math.cos(a) * r * k * 0.80, Math.sin(a) * r * 1.24 * k, z0 + (z1 - z0) * Math.cos(t * Math.PI / 2)]; }, false);
      return g.applyMatrix4(tailM);
    };
  };
  const base = function (k0, k1, z0, z1) {
    const g = Kit.grid(40, 6, function (i, j) { const a = i / 39 * Math.PI * 2, t = j / 5, r = k0 + (k1 - k0) * t; return [Math.cos(a) * r * 0.80, Math.sin(a) * r * 1.24, z0 + (z1 - z0) * Math.sin(t * Math.PI / 2)]; }, false);
    return g.applyMatrix4(tailM);
  };
  P.both(paint, Kit.weldSoft(base(0.112, 0.082, -0.050, 0.020))); P.both(M.chrome, Kit.weldSoft(base(0.084, 0.072, 0.016, 0.026)));
  P.both(M.amber, egg(0.073, 0.018, 0.060, 0.16, Math.PI - 0.16)()); P.both(M.tail, egg(0.0735, 0.018, 0.0605, Math.PI - 0.16, Math.PI * 2 + 0.16)());
  P.both(M.reverse, Kit.at(new THREE.SphereGeometry(0.012, 12, 8), tp[0] - 0.012, tp[1] - 0.004, tp[2] - 0.063));

  // výfuk: tlumič napříč a dvě chromované koncovky
  P.add(M.steel, Kit.at(new THREE.CylinderGeometry(0.062, 0.062, 0.72, 22), 0, 0.292, -1.665, 0, 0, Math.PI / 2));
  P.both(M.steel, Kit.at(new THREE.CylinderGeometry(0.063, 0.045, 0.03, 22), 0.375, 0.292, -1.665, 0, 0, Math.PI / 2), Kit.tube([[0.375, 0.292, -1.665], [0.45, 0.292, -1.60], [0.46, 0.31, -1.42]], 0.026, 16, 10));
  M.burnt = std(0x51639c, 0.25, 0.9, { side: THREE.DoubleSide });
  const TX = 0.215, TY = 0.258, TZ = -1.985;
  P.both(M.chrome, Kit.tube([[TX, 0.285, -1.66], [TX, 0.268, -1.76], [TX, TY + 0.002, -1.86]], 0.027, 14, 14), Kit.at(new THREE.CylinderGeometry(0.045, 0.028, 0.115, 28, 1, true), TX, TY, -1.915, -Math.PI / 2 + 0.03), Kit.at(new THREE.TorusGeometry(0.0435, 0.0036, 8, 28), TX, TY, TZ + 0.012));
  P.both(M.burnt, Kit.at(new THREE.CylinderGeometry(0.0462, 0.0448, 0.022, 28, 1, true), TX, TY, -1.962, -Math.PI / 2 + 0.03));
  P.both(M.dark, Kit.at(new THREE.CylinderGeometry(0.042, 0.026, 0.10, 24, 1, true), TX, TY, -1.915, -Math.PI / 2 + 0.03), Kit.at(new THREE.CircleGeometry(0.030, 20), TX, TY, -1.885, 0, Math.PI, 0));
  // žebrované válce boxeru pod zádí
  for (let k = 0; k < 7; k++) P.both(M.steel, Kit.at(new THREE.CylinderGeometry(0.052, 0.052, 0.005, 18), 0.27 + k * 0.014, 0.325, -1.52, 0, 0, Math.PI / 2));
  P.add(M.trim, Kit.at(Kit.rbox(0.5, 0.17, 0.42, 0.04), 0, 0.315, -1.46));

  // ---- křídlo na víku motoru ----
  const wy = 1.232, wz = -1.475, span = 0.660;
  P.add(M.gloss, RaceKit.plane(span, 0.235, 0.030, 0.022, wy, wz, 0.16, 0));
  P.add(M.orange, Kit.at(new THREE.BoxGeometry(span * 2, 0.022, 0.004), 0, wy + 0.026, wz - 0.232, 0.1));
  const plate = Kit.round([[wz + 0.040, wy + 0.040], [wz - 0.250, wy + 0.085], [wz - 0.262, wy - 0.030], [wz - 0.190, wy - 0.080], [wz - 0.010, wy - 0.052]], 0.032);
  P.both(M.brown, Kit.extrudeX(plate, span, span + 0.011, 0.003));
  M.wingNo = deco(Kit.canvasTex(256, 256, function (g) { g.fillStyle = '#f1ece0'; g.beginPath(); g.arc(128, 128, 118, 0, 7); g.fill(); g.fillStyle = '#17130f'; g.font = '900 138px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(BROUK_NUMBER, 128, 138); }), 0.4);
  const wn = Kit.at(new THREE.PlaneGeometry(0.088, 0.088), span + 0.0125, wy + 0.004, wz - 0.112, 0, Math.PI / 2, 0); P.add(M.wingNo, wn, flip(Kit.mirrorX(wn), true, false));
  const foot = RR(0.300, 0.965, 0), knee = RR(0.300, 0.880, 0);
  P.both(M.polish, Kit.strut([[0.300, foot[1] - 0.012, foot[2] + 0.01], [0.300, foot[1] + 0.12, foot[2] - 0.045], [0.300, wy - 0.010, wz - 0.080]], function (t) { return 0.075 - 0.025 * t; }, function () { return 0.013; }, 18, 15),
    Kit.tube([[0.300, knee[1], knee[2] - 0.002], [0.300, (knee[1] + wy) / 2 - 0.02, (knee[2] + wz - 0.165) / 2 - 0.015], [0.300, wy + 0.008, wz - 0.165]], 0.0075, 16, 8));
  P.both(M.gloss, Kit.at(Kit.rbox(0.050, 0.010, 0.100, 0.004), 0.300, foot[1] - 0.002, foot[2] - 0.004, -0.86), Kit.at(Kit.rbox(0.036, 0.010, 0.040, 0.004), 0.300, knee[1], knee[2] - 0.004, -1.05));

  // ---- zrcátka, anténa, vypínač ----
  const mr = SD(0.520, 0.985, 0);
  P.both(M.chrome, Kit.tube([[mr[0] - 0.004, 0.965, 0.545], [mr[0] + 0.045, 0.990, 0.548], [mr[0] + 0.085, 1.030, 0.540]], 0.0062, 14, 8), turned([[0.0001, 0.044], [0.026, 0.040], [0.046, 0.024], [0.054, 0.004], [0.054, -0.004], [0.050, -0.007]], [mr[0] + 0.105, 1.058, 0.532], dir(0, 0, 1), 30));
  P.both(M.mirror, Kit.at(new THREE.CircleGeometry(0.050, 28), mr[0] + 0.105, 1.058, 0.526, 0, Math.PI, 0));
  const an = TP(-0.52, 0.655, 0); P.add(M.chrome, Kit.at(new THREE.CylinderGeometry(0.0016, 0.0028, 0.62, 6), -0.555, an[1] + 0.285, 0.52, -0.42), Kit.at(new THREE.CylinderGeometry(0.009, 0.011, 0.02, 12), -0.532, an[1] + 0.004, 0.648, -0.3));
  const ks = TP(-0.36, 0.640, 0.004); P.add(M.raceRed, Kit.at(new THREE.CylinderGeometry(0.011, 0.011, 0.016, 14), ks[0], ks[1] + 0.006, ks[2]));

  // ---- polep ----
  const rect = function (x0, x1, y0, y1) { return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; };
  // dva nesouměrné pruhy přes celý vůz: široký hnědý a tenký oranžový
  [[M.brown, 0.155, 0.300], [M.orange, 0.322, 0.346]].forEach(function (q) {
    P.add(q[0], Kit.patch(TP, rect(q[1], q[2], 0.705, 1.360), 0.0014, 3), Kit.patch(NS, rect(q[1], q[2], q[1] > 0.3 ? 0.700 : 0.500, 0.905), 0.0014, 3), Kit.patch(TP, rect(q[1], q[2], -0.855, 0.285), 0.0014, 3), Kit.patch(RR, rect(q[1], q[2], q[1] > 0.3 ? 0.545 : 0.478, 1.0), 0.0014, 3));
  });
  const roundel = Kit.canvasTex(512, 512, function (g) {
    g.clearRect(0, 0, 512, 512);
    g.fillStyle = '#17130f'; g.beginPath(); g.arc(256, 256, 253, 0, 7); g.fill();
    g.fillStyle = '#f4efe3'; g.beginPath(); g.arc(256, 256, 241, 0, 7); g.fill();
    g.fillStyle = '#17130f'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 318px Arial, Helvetica, sans-serif'; g.fillText(BROUK_NUMBER, 256, 276);
  });
  M.round = deco(roundel, 0.38);
  const circle = function (x, y, r) { const c = []; for (let k = 0; k < 44; k++) { const a = k / 44 * Math.PI * 2; c.push([x + Math.cos(a) * r, y + Math.sin(a) * r]); } return c; };
  const dn = Kit.patch(FL, circle(0.105, 0.640, 0.208), 0.0035, 3); P.add(M.round, flip(dn, true, false), flip(Kit.mirrorX(dn), true, false));
  P.add(M.round, flip(Kit.patch(TP, circle(-0.215, 1.045, 0.172), 0.004, 3), true, false));
  M.stickers = deco(Kit.canvasTex(256, 384, function (g) {   // vlastní nálepky, žádné skutečné značky
    [['BOXER 1500', '#3d241a', '#f4efe3'], ['JIŽNÍ SVAHY', '#c8622a', '#f4efe3'], ['ZLÍN 760', '#f4efe3', '#3d241a'], ['NAD STRÁNĚMI', '#1f4a45', '#f4efe3']].forEach(function (r, i) { g.fillStyle = r[1]; g.fillRect(4, 6 + i * 95, 248, 82); g.fillStyle = r[2]; g.font = '900 38px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(r[0], 128, 49 + i * 95, 226); });
  }), 0.38);
  const sk = Kit.patch(FL, [[-0.415, 0.560], [-0.635, 0.560], [-0.635, 0.855], [-0.415, 0.855]], 0.0035, 2); P.add(M.stickers, flip(sk, true, false), flip(Kit.mirrorX(sk), true, false));
  M.name = deco(Kit.canvasTex(1024, 80, function (g, w, h) { g.fillStyle = '#3d241a'; g.font = 'italic 900 64px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('the need for zlin', w / 2, h / 2 + 3, w - 8); }), 0.4);
  const nm = Kit.patch(FL, [[0.545, 0.362], [-0.335, 0.362], [-0.335, 0.408], [0.545, 0.408]], 0.0035, 2); P.add(M.name, flip(nm, true, false), flip(Kit.mirrorX(nm), true, false));

  // ---- vnitřek za skly ----
  P.add(M.dark, Kit.at(new THREE.BoxGeometry(1.32, 0.02, 1.9), 0, 0.345, -0.18), Kit.at(new THREE.BoxGeometry(1.24, 0.42, 0.03), 0, 0.62, -0.98), Kit.at(new THREE.BoxGeometry(1.1, 0.02, 0.36), 0, 0.90, -1.02));
  P.both(M.dark, Kit.at(new THREE.BoxGeometry(0.02, 0.48, 1.36), 0.655, 0.66, -0.16));
  P.add(paint, Kit.at(Kit.rbox(1.20, 0.17, 0.05, 0.02), 0, 0.925, 0.470)); P.add(M.dark, Kit.at(new THREE.BoxGeometry(1.16, 0.012, 0.11), 0, 1.004, 0.535));
  [1, -1].forEach(function (sd) {
    const x = sd * 0.325, z = -0.27;
    P.add(M.cloth, Kit.at(Kit.rbox(0.42, 0.13, 0.46, 0.05), x, 0.52, z + 0.21), Kit.at(Kit.rbox(0.42, 0.62, 0.11, 0.05), x, 0.81, z - 0.09, -0.2), Kit.at(Kit.rbox(0.23, 0.17, 0.09, 0.04), x, 1.13, z - 0.165, -0.2), Kit.at(Kit.rbox(0.08, 0.46, 0.16, 0.035), x + 0.19, 0.80, z - 0.03, -0.2), Kit.at(Kit.rbox(0.08, 0.46, 0.16, 0.035), x - 0.19, 0.80, z - 0.03, -0.2));
    P.add(M.belt, Kit.at(new THREE.BoxGeometry(0.036, 0.60, 0.004), x + 0.08, 0.83, z - 0.152, -0.2), Kit.at(new THREE.BoxGeometry(0.036, 0.60, 0.004), x - 0.08, 0.83, z - 0.152, -0.2));
  });
  // řidič: béžová kombinéza, otevřená helma s hnědým pruhem a brýle
  const dx = 0.325, dz = -0.21;
  P.add(M.suit, Kit.at(new THREE.SphereGeometry(1, 16, 12), dx, 0.83, dz, -0.1, 0, 0, 0.19, 0.27, 0.125), Kit.tube([[dx + 0.150, 0.985, dz], [dx + 0.215, 0.900, dz + 0.09], [dx + 0.225, 0.845, dz + 0.22], [dx + 0.185, 0.930, 0.190]], 0.043, 18, 10), Kit.tube([[dx - 0.150, 0.985, dz], [dx - 0.215, 0.900, dz + 0.09], [dx - 0.225, 0.845, dz + 0.22], [dx - 0.185, 0.930, 0.190]], 0.043, 18, 10));
  [1, -1].forEach(function (s) { P.add(M.brown, Kit.at(new THREE.SphereGeometry(1, 14, 10), dx + s * 0.176, 0.962, 0.232, -0.5, 0, 0, 0.040, 0.052, 0.050)); });   // rukavice na věnci
  P.add(M.skin, Kit.at(new THREE.SphereGeometry(1, 18, 12), dx, 1.115, dz + 0.030, 0, 0, 0, 0.082, 0.100, 0.092));
  P.add(M.helmet, Kit.at(new THREE.SphereGeometry(1, 26, 14, 0, Math.PI * 2, 0, Math.PI * 0.54), dx, 1.135, dz, -0.12, 0, 0, 0.122, 0.128, 0.142), Kit.at(new THREE.SphereGeometry(1, 20, 12, Math.PI, Math.PI, 0, Math.PI * 0.78), dx, 1.135, dz, 0, 0, 0, 0.1205, 0.126, 0.140));
  P.add(M.brown, Kit.at(new THREE.TorusGeometry(0.1325, 0.011, 6, 28, Math.PI), dx, 1.137, dz + 0.002, 0, Math.PI / 2, 0));
  P.add(M.gloss, Kit.at(new THREE.SphereGeometry(1, 24, 8, Math.PI * 0.10, Math.PI * 0.80, Math.PI * 0.40, Math.PI * 0.17), dx, 1.135, dz + 0.004, 0, 0, 0, 0.118, 0.126, 0.140));
  P.add(M.trim, Kit.at(new THREE.TorusGeometry(0.180, 0.0125, 8, 32), dx, 0.945, 0.255, -0.62));
  // ochranná klec
  P.add(M.cage, Kit.tube([[0.60, 0.36, -0.52], [0.60, 0.94, -0.52], [0.52, 1.27, -0.52], [0.34, 1.385, -0.52], [-0.34, 1.385, -0.52], [-0.52, 1.27, -0.52], [-0.60, 0.94, -0.52], [-0.60, 0.36, -0.52]], 0.019, 60, 8), Kit.tube([[0.50, 1.28, -0.52], [-0.58, 0.55, -0.52]], 0.016, 8, 8));
  P.both(M.cage, Kit.tube([[0.61, 0.38, 0.44], [0.615, 0.93, 0.46], [0.545, 1.20, 0.33], [0.47, 1.36, 0.10], [0.46, 1.385, -0.18], [0.42, 1.36, -0.52]], 0.017, 44, 8), Kit.tube([[0.42, 1.34, -0.52], [0.44, 0.95, -1.02]], 0.016, 8, 8), Kit.tube([[0.61, 0.45, 0.44], [0.60, 0.80, -0.52]], 0.015, 6, 8), Kit.tube([[0.61, 0.78, 0.45], [0.60, 0.45, -0.52]], 0.015, 6, 8));
  P.add(M.trim, Kit.at(Kit.rbox(0.19, 0.050, 0.016, 0.007), 0, 1.345, 0.255, -0.1)); P.add(M.mirror, Kit.at(new THREE.PlaneGeometry(0.178, 0.042), 0, 1.345, 0.246, 0.1, Math.PI, 0));

  const extra = P.build(root);
  extra.forEach(function (m) {
    if ([M.chrome, M.gloss, paint, M.brown, M.trim].indexOf(m.material) >= 0) m.castShadow = true;
    if (m.material === M.glass || m.material === M.lens || m.material === M.yellow) m.renderOrder = 2;
    if (m.material === M.strip) m.renderOrder = 3;
  });

  // ---- kola: vzadu širší ----
  const calliper = function (d) {
    return Kit.weldSoft(Kit.grid(10, 9, function (i, j) {
      const a = -0.52 + 1.04 * i / 9, q = [[0.096, d + 0.016], [0.096, d + 0.036], [0.106, d + 0.042], [0.146, d + 0.042], [0.160, d + 0.030], [0.162, d - 0.030], [0.150, d - 0.044], [0.100, d - 0.044], [0.096, d + 0.016]][j];
      return [q[1], Math.cos(a) * q[0], Math.sin(a) * q[0]];
    }, false));
  };
  const axle = function (width, x, z, front) {
    const face = new THREE.Group(), w = broukWheel(M, width), cal = calliper(w.disc);
    w.parts.build(face);
    return [[1, x, z, front, face, cal], [-1, x, z, front, face, cal]];
  };
  const wheels = Kit.wheels(root, B.WY, axle(0.188, 0.705, B.WF, true).concat(axle(0.222, 0.716, B.WR, false)), M.tire, M.calliper);
  return {
    root: root, cabin: cabin, wheels: wheels, tailMats: [M.tail], reverseMat: M.reverse, setInside: Kit.insideSwitch([body, cabin], extra, wheels), paint: bodyPaint, bodyGeo: lowGeo, mats: M,
    exhaust: [{ x: -TX, y: TY, z: TZ }, { x: TX, y: TY, z: TZ }], skin: [cabin, body].concat(extra),
    axle: { front: B.WF, rear: B.WR, track: 0.71, radius: B.WY }, drop: 0.03, lamps: { x: 0.585, y: 0.64, z: 1.70 }, shadow: [2.35, 4.75]
  };
}
