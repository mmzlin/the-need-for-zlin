// Model kombi v sériovém provedení RS (facelift 2009–2013): bílý lak, stříbrná 18" kola s pěti zdvojenými paprsky,
// červené brzdiče, chromový rám masky, LED denní svícení v nárazníku, stříbrné podélníky, spoiler nad pátými dveřmi
// a dvě koncovky výfuku vlevo. Žádná závodní výbava. Na spodku pátých dveří a na prazích je drobná rez.
// Tvar dává kombibody.js. Skutečné značky a znaky výrobce na autě nejsou.

function kombiWheel(M) {   // pneumatika 225/40 R18; osa kola je x, +x ven
  const P = Kit.Parts(), h = 0.1125, R = 0.319, X = new THREE.Vector3(1, 0, 0), O = [0, 0, 0];
  const lathe = function (pts, seg) { return Kit.turned(pts, O, X, seg || 48); };
  const side = [[0.232, h - 0.012], [0.244, h + 0.001], [0.266, h + 0.006], [0.292, h + 0.002], [0.310, h - 0.012], [R, h - 0.030]];
  const tread = [[R, 0.062], [R - 0.006, 0.058], [R - 0.006, 0.050], [R, 0.046], [R, 0.018], [R - 0.006, 0.014], [R - 0.006, 0.006], [R, 0.002], [R, -0.030], [R - 0.006, -0.034], [R - 0.006, -0.042], [R, -0.046], [R, -0.062]];
  P.add(M.tire, Kit.weldSoft(lathe(side.map(function (p) { return [p[0], -p[1]]; }).concat(tread.slice().reverse()).concat(side.slice().reverse()), 48)));
  const ring = new THREE.RingGeometry(0.240, 0.300, 48, 1), uv = ring.attributes.uv, sp = ring.attributes.position;
  for (let i = 0; i < uv.count; i++) { const a = Math.atan2(sp.getY(i), sp.getX(i)), r = Math.hypot(sp.getX(i), sp.getY(i)); uv.setXY(i, 0.5 + r / 0.62 * Math.cos(a), 0.5 + r / 0.62 * Math.sin(a)); }
  P.add(M.sidewall, Kit.at(ring, h + 0.0072, 0, 0, 0, Math.PI / 2, 0));
  // stříbrný ráfek: límec a sud
  const f = h - 0.010;
  P.add(M.alloy, Kit.weldSoft(lathe([[0.204, f - 0.050], [0.210, f - 0.022], [0.217, f + 0.002], [0.226, f + 0.012], [0.235, f + 0.007], [0.234, f - 0.004]], 56)));
  P.add(M.dark, lathe([[0.204, f - 0.050], [0.200, -h + 0.02]], 32), lathe([[0.200, -h + 0.02], [0.204, f - 0.050]], 32));
  // pět dvojic štíhlých paprsků
  const face = f - 0.020;
  for (let k = 0; k < 10; k++) {
    const N = 8, pos = [], idx = [], pair = Math.floor(k / 2), sg = k % 2 ? 1 : -1;
    for (let i = 0; i <= N; i++) {
      const t = i / N, r = 0.052 + 0.162 * t, c = 0.0095 - 0.0012 * Math.sin(t * Math.PI) + 0.004 * Math.pow(t, 6) + 0.004 * Math.pow(1 - t, 3), x = face + 0.016 * Math.pow(1 - t, 1.6) - 0.008 * t * t;
      const off = sg * (0.0135 + 0.017 * Math.pow(t, 1.3)), ca = 1, q0 = off;
      [[-c, x - 0.005], [-c * 0.55, x], [c * 0.55, x], [c, x - 0.005], [c * 0.85, x - 0.028], [-c * 0.85, x - 0.028]].forEach(function (q) { pos.push(q[1], r * ca, q[0] + q0); });
      if (i < N) for (let j = 0; j < 6; j++) { const p = i * 6 + j, q = i * 6 + (j + 1) % 6; idx.push(p, p + 6, q, q, p + 6, q + 6); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2));
    g.setIndex(idx);
    g.rotateX(pair / 5 * Math.PI * 2);
    P.add(M.alloy, Kit.weldSoft(g));
  }
  P.add(M.alloy, Kit.weldSoft(lathe([[0.072, face - 0.026], [0.070, face + 0.012], [0.060, face + 0.020], [0.030, face + 0.022]], 32)));
  P.add(M.chrome, Kit.weldSoft(lathe([[0.031, face + 0.018], [0.030, face + 0.029], [0.022, face + 0.033], [0, face + 0.034]], 28)));
  for (let k = 0; k < 5; k++) { const a = (k + 0.5) / 5 * Math.PI * 2; P.add(M.trim, Kit.at(new THREE.CylinderGeometry(0.0095, 0.0095, 0.016, 10), face + 0.018, Math.cos(a) * 0.050, Math.sin(a) * 0.050, 0, 0, -Math.PI / 2)); }
  P.add(M.dark, Kit.at(new THREE.CylinderGeometry(0.003, 0.003, 0.024, 6), f + 0.004, 0.200, 0.028, 0, 0, -Math.PI / 2));
  // kotouč
  const d = face - 0.060;
  P.add(M.rotor, Kit.at(new THREE.CircleGeometry(0.156, 44), d, 0, 0, 0, Math.PI / 2, 0));
  P.add(M.steel, Kit.at(new THREE.CylinderGeometry(0.156, 0.156, 0.025, 44, 1, true), d - 0.014, 0, 0, 0, 0, Math.PI / 2));
  return { parts: P, disc: d };
}

function makeKombi(envMap) {
  const env = envMap || null, B = KombiBody, lin = Kit.lin, W = B.WIN;
  const root = new THREE.Group();
  root.rotation.order = 'YXZ';
  const std = function (hex, rough, metal, more) {
    return new THREE.MeshStandardMaterial(Object.assign({ color: lin(hex), roughness: rough, metalness: metal, envMap: env, envMapIntensity: 0.8 }, more || {}));
  };
  const deco = function (map, rough) { return std(0xffffff, rough || 0.4, 0, { map: map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); };
  // bílý sériový lak pod čirým lakem
  const paint = new THREE.MeshPhysicalMaterial({ color: lin(0xe9ecee), metalness: 0.08, roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.05, envMap: env, envMapIntensity: 0.7, side: THREE.DoubleSide });
  const honeycomb = function (rx, ry) {
    return Kit.canvasTex(64, 74, function (g) {
      g.fillStyle = '#040405'; g.fillRect(0, 0, 64, 74); g.strokeStyle = '#34383d'; g.lineWidth = 7;
      [[0, 0], [64, 0], [32, 37], [0, 74], [64, 74], [32, -37], [32, 111]].forEach(function (c) { g.beginPath(); for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI * 2 + Math.PI / 6; g[k ? 'lineTo' : 'moveTo'](c[0] + Math.cos(a) * 21.5, c[1] + Math.sin(a) * 25); } g.stroke(); });
    }, rx, ry);
  };
  const M = {
    paintPlain: paint,
    gloss: std(0x08090a, 0.12, 0.1, { side: THREE.DoubleSide }), trim: std(0x18191c, 0.6, 0), rubber: std(0x0e0f10, 0.6, 0, { side: THREE.DoubleSide, envMapIntensity: 0.4 }),
    dark: std(0x070708, 0.9, 0, { envMapIntensity: 0.15, side: THREE.DoubleSide }), gap: new THREE.MeshBasicMaterial({ color: lin(0x3c4046) }),
    chrome: std(0xe6e9ec, 0.09, 1, { envMapIntensity: 1.2, side: THREE.DoubleSide }), steel: std(0x8d9399, 0.34, 0.9, { side: THREE.DoubleSide }),
    alloy: std(0xcdd1d5, 0.26, 0.82, { side: THREE.DoubleSide, envMapIntensity: 1.1 }), rail: std(0xc4c8cc, 0.3, 0.85, { envMapIntensity: 1.0 }),
    tire: new THREE.MeshLambertMaterial({ color: lin(0x232326) }),
    glass: std(0x10181c, 0.04, 0, { transparent: true, opacity: 0.40, envMapIntensity: 1.0, depthWrite: false }),
    smoke: std(0x0b1014, 0.04, 0, { transparent: true, opacity: 0.60, envMapIntensity: 1.1, depthWrite: false }),
    lens: std(0xeef4f7, 0.04, 0, { transparent: true, opacity: 0.16, envMapIntensity: 1.6, depthWrite: false, side: THREE.DoubleSide }),
    lampIn: std(0x4a5056, 0.3, 0.85, { side: THREE.DoubleSide, envMapIntensity: 0.9 }), bowl: std(0xf4f6f7, 0.10, 1, { envMapIntensity: 1.2, side: THREE.DoubleSide, emissive: lin(0xfff2d8), emissiveIntensity: 0.10 }),
    lamp: std(0xfff6e0, 0.12, 0.1, { emissive: lin(0xffeec4), emissiveIntensity: 0.9, side: THREE.DoubleSide }),
    drl: std(0xf4f8ff, 0.15, 0, { emissive: lin(0xe8f1ff), emissiveIntensity: 1.5 }),
    amber: std(0xff8a1a, 0.22, 0, { emissive: lin(0xc25400), emissiveIntensity: 0.45, side: THREE.DoubleSide }), tail: std(0x9c0c12, 0.14, 0, { emissive: lin(0x3a0606), emissiveIntensity: 1.6, side: THREE.DoubleSide }),
    reflex: std(0xb5161c, 0.2, 0.1, { emissive: lin(0x2a0303), side: THREE.DoubleSide }),
    reverse: std(0xdfe3e6, 0.14, 0.1, { emissive: lin(0xfff4e0), emissiveIntensity: 0.35, side: THREE.DoubleSide }), mirror: std(0xcfe0ea, 0.03, 1, { envMapIntensity: 1.2 }),
    mesh: std(0xffffff, 0.55, 0.25, { map: honeycomb(22, 5) }),
    rotor: std(0xffffff, 0.34, 0.7, { map: Kit.canvasTex(256, 256, function (g) {
      g.fillStyle = '#82868b'; g.fillRect(0, 0, 256, 256);
      for (let r = 60; r < 128; r += 3) { g.strokeStyle = r % 2 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)'; g.beginPath(); g.arc(128, 128, r, 0, 7); g.stroke(); }
      g.fillStyle = '#54575b'; g.beginPath(); g.arc(128, 128, 60, 0, 7); g.fill();
    }) }),
    sidewall: new THREE.MeshLambertMaterial({ map: Kit.canvasTex(512, 512, function (g) {
      g.fillStyle = '#1f1f22'; g.fillRect(0, 0, 512, 512);
      g.strokeStyle = '#303033'; g.lineWidth = 3; [202, 246].forEach(function (r) { g.beginPath(); g.arc(256, 256, r, 0, 7); g.stroke(); });
      g.fillStyle = '#55565b'; g.font = 'bold 25px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      ['225/40 R18 92Y', 'TUBELESS'].forEach(function (t, q) { for (let i = 0; i < t.length; i++) { g.save(); g.translate(256, 256); g.rotate(q * Math.PI + (i - (t.length - 1) / 2) * 0.080); g.fillText(t[i], 0, -224); g.restore(); } });
    }) }),
    calliper: std(0xc4141b, 0.35, 0.1, { side: THREE.DoubleSide }),
    seat: std(0x1b1c1f, 0.92, 0), seatLight: std(0x9a9ea4, 0.9, 0), jacket: std(0x2b3a52, 0.9, 0), jeans: std(0x2c3038, 0.9, 0), skin: std(0xc78f6e, 0.7, 0), hair: std(0x3a2a1e, 0.85, 0), belt: std(0x101114, 0.7, 0)
  };
  const P = Kit.Parts(), SD = B.onSide, FR = B.onFront, RR = B.onRear, WP = B.onWrap, WR = B.onWrapR, TP = B.onTop, flip = Kit.flip, turned = Kit.turned;
  const dir = function (x, y, z) { return new THREE.Vector3(x, y, z).normalize(); };
  const rect = function (x0, x1, y0, y1) { return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; };
  const low = function (y) { return Math.max(0.192, y); };
  const bead = function (surf, l, r, lift) { return Kit.tube(l.map(function (p) { const q = surf(p[0], p[1], lift === undefined ? r * 0.1 : lift); return [q[0], q[1], q[2]]; }), r, l.length * 4, 6); };
  const line = function (a, b, n) { const l = []; for (let i = 0; i <= n; i++) l.push([a[0] + (b[0] - a[0]) * i / n, a[1] + (b[1] - a[1]) * i / n]); return l; };

  // ---- karoserie: jedna skořepina, v pasu rozdělená na horní a spodní díl ----
  const full = B.shell();
  const part = function (upper) {
    const g = full.clone(), a = g.attributes.position, I = g.index.array, keep = [];
    for (let k = 0; k < I.length; k += 3) if (((a.getY(I[k]) + a.getY(I[k + 1]) + a.getY(I[k + 2])) / 3 >= B.CREASE) === upper) keep.push(I[k], I[k + 1], I[k + 2]);
    g.setIndex(keep);
    return g;
  };
  const upperGeo = part(true), lowerGeo = part(false);
  const cabin = new THREE.Mesh(upperGeo, paint), body = new THREE.Mesh(lowerGeo, paint);
  cabin.castShadow = body.castShadow = true;
  root.add(cabin, body);

  // podlaha, podběhy, přepážka za chladičem
  P.add(M.dark, Kit.at(new THREE.BoxGeometry(1.64, 0.02, 1.80), 0, 0.225, 0.08), Kit.at(new THREE.BoxGeometry(0.98, 0.02, 4.20), 0, 0.222, 0), Kit.at(new THREE.BoxGeometry(1.40, 0.42, 0.02), 0, 0.46, 1.93));
  [[B.WF, 1], [B.WR, -1]].forEach(function (c) {
    const tub = Kit.grid(30, 2, function (i, j) { const a = -0.10 + (Math.PI + 0.20) * i / 29, y = Math.max(0.27, B.AY + Math.sin(a) * B.ARCH), z = c[0] + Math.cos(a) * B.ARCH; return [j ? B.side(z, low(y))[0] - 0.004 : 0.55, y, z]; });
    P.both(M.dark, tub, Kit.at(new THREE.CircleGeometry(B.ARCH + 0.01, 30), 0.552, B.AY, c[0], 0, Math.PI / 2, 0));
    const lip = []; for (let i = 0; i <= 28; i++) { const a = -0.12 + (Math.PI + 0.24) * i / 28; lip.push([c[0] + Math.cos(a) * (B.ARCH + 0.006), low(B.AY + Math.sin(a) * (B.ARCH + 0.006))]); }
    P.both(M.rubber, Kit.ribbon(SD, lip, 0.010, 0.001));
  });

  // ---- prahy: sériové nástavce v barvě vozu s černou spodní hranou ----
  const zSF = B.WF - 0.430, zSR = B.WR + 0.430;
  const sill = function (rows, z0, z1) { return Kit.weldSoft(Kit.grid(30, rows.length, function (i, j) { const z = z0 + (z1 - z0) * i / 29, x = B.side(z, 0.27)[0]; return [x + rows[j][0], rows[j][1], z]; }, true)); };
  const SKIRT = [[-0.004, 0.318], [0.018, 0.296], [0.026, 0.262], [0.027, 0.232], [0.022, 0.214]];
  P.both(paint, sill(SKIRT, zSF, zSR));
  P.both(M.trim, sill([[0.022, 0.214], [0.014, 0.196], [-0.020, 0.188], [-0.120, 0.190]], zSF, zSR));

  // ---- spáry a prolisy na boku ----
  P.both(M.gap, Kit.ribbon(SD, [[0.982, 1.018], [0.994, 0.900], [0.990, 0.700], [0.972, 0.500], [0.950, 0.372], [0.925, 0.338]], 0.0052, 0.0016),
    Kit.ribbon(SD, [[0.925, 0.338], [-0.790, 0.338]], 0.0050, 0.0016), Kit.ribbon(SD, [[-0.125, 1.030], [-0.125, 0.338]], 0.0052, 0.0016),
    Kit.ribbon(SD, [[-1.062, 1.044], [-1.072, 0.920], [-1.034, 0.790], [-0.945, 0.712], [-0.856, 0.605], [-0.804, 0.480], [-0.790, 0.338]], 0.0052, 0.0016));
  P.both(paint, bead(SD, line([1.060, 0.893], [-1.880, 0.912], 22), 0.0075), bead(SD, line([0.920, 0.505], [-0.775, 0.505], 14), 0.0080));
  P.both(M.gap, Kit.ribbon(SD, line([0.920, 0.490], [-0.775, 0.490], 10), 0.0035, 0.0012));
  // kliky v barvě vozu s prohlubní
  [0.045, -0.905].forEach(function (z) {
    P.both(M.gap, Kit.patch(SD, Kit.round(rect(z - 0.085, z + 0.085, 0.905, 0.955), 0.024), 0.0018, 2));
    const q = SD(z + 0.004, 0.934, 0);
    P.both(paint, Kit.at(Kit.rbox(0.026, 0.026, 0.142, 0.011), q[0] + 0.012, 0.934, z + 0.004));
  });
  // víko nádrže vpravo vzadu
  P.add(M.gap, Kit.mirrorX(Kit.ribbon(SD, Kit.round(rect(-1.458, -1.292, 0.862, 0.984), 0.035), 0.0048, 0.0016, true)));

  // ---- okna, černé lišty a sloupky ----
  const pane = function (surf, poly, glass, both, wide, frame) {
    const add = both ? P.both : P.add, level = both ? 2 : 3;
    add(frame || M.rubber, Kit.patch(surf, Kit.inset(poly, -(wide || 0.016)), 0.0036, level, Kit.inset(poly, 0.012)));
    add(glass, Kit.patch(surf, Kit.inset(poly, 0.006), 0.001, level));
  };
  pane(FR, W.front, M.glass, false, 0.022); pane(RR, W.rear, M.smoke, false, 0.026, M.dark); pane(SD, W.door, M.glass, true); pane(SD, W.slide, M.glass, true); pane(SD, W.back, M.smoke, true, 0.018);
  P.both(M.gloss, Kit.patch(SD, [[-0.182, 1.026], [-0.068, 1.026], [-0.068, 1.372], [-0.182, 1.374]], 0.0050, 3));   // prostřední sloupek
  P.both(M.gap, Kit.ribbon(SD, [[-1.062, 1.044], [-1.000, 1.215], [-0.948, 1.362]], 0.0052, 0.0060));                // horní hrana zadních dveří
  P.both(M.rubber, Kit.ribbon(SD, [[0.905, 1.014], [-0.130, 1.018], [-1.040, 1.028], [-1.835, 1.052]], 0.022, 0.0052));
  P.both(M.rubber, Kit.patch(SD, Kit.round([[0.800, 1.022], [0.945, 1.018], [0.975, 1.046], [0.850, 1.108]], 0.014), 0.0056, 3));   // trojúhelník u zrcátka

  // ---- vnější zrcátka v barvě vozu s blikačem ----
  const wm = Kit.wingMirror(), shift = function (g) { g.translate(0.004, 0.052, 0.372); return g; };
  P.both(paint, shift(wm.shell), shift(wm.arm)); P.both(M.gloss, shift(wm.bezel)); P.both(M.amber, shift(wm.amber));
  P.add(M.mirror, shift(wm.glass(0, 1, 1)), shift(wm.glass(0, 1, -1)));

  // ---- čelo: kryt pod sklem, stěrače ----
  const cowl = []; [-0.765, -0.60, -0.35, 0, 0.35, 0.60, 0.765].forEach(function (x) { cowl.push([x, 1.014 + 0.046 * Math.pow(Math.abs(x) / 0.765, 2.4)]); });
  const cowlLow = cowl.slice().reverse().map(function (p) { return [p[0] * 1.008, p[1] - 0.026]; });
  P.add(M.rubber, Kit.patch(FR, cowl.concat(cowlLow), 0.0042, 3));
  [[0.545, -0.030], [-0.090, -0.655]].forEach(function (w) {
    const base = function (x) { return 1.012 + 0.036 * Math.pow(Math.abs(x) / 0.765, 2.4); };
    const a = FR(w[0], base(w[0]) - 0.004, 0.018), m = FR((w[0] + w[1]) / 2, base((w[0] + w[1]) / 2) + 0.052, 0.022), e = FR(w[1], base(w[1]) + 0.062, 0.014);
    P.add(M.trim, Kit.tube([a, m, e], 0.0055, 14, 6), Kit.at(new THREE.CylinderGeometry(0.013, 0.016, 0.028, 12), a[0], a[1] - 0.004, a[2], 0.9));
    P.add(M.rubber, Kit.tube([0.02, 0.35, 0.7, 1.0].map(function (t) { const x = w[0] + (w[1] - w[0]) * t; return FR(x, base(x) + 0.042 + 0.026 * t, 0.008); }), 0.0048, 18, 5));
  });
  // ostřikovací trysky a kapota: spáry a dva podélné prolisy
  P.both(M.trim, (function () { const q = TP(0.29, 1.335, 0.006); return Kit.at(Kit.rbox(0.034, 0.012, 0.022, 0.005), q[0], q[1], q[2]); })());
  P.both(M.gap, Kit.ribbon(TP, [[0.700, 1.125], [0.715, 1.350], [0.700, 1.580], [0.650, 1.800], [0.570, 1.975]], 0.0055, 0.0016));
  P.both(M.gap, Kit.ribbon(WP, [[0.000, 0.776], [0.200, 0.776], [0.395, 0.766]], 0.0055, 0.0016));
  P.both(paint, bead(TP, [[0.430, 1.240], [0.425, 1.450], [0.400, 1.650], [0.360, 1.850], [0.300, 2.030]], 0.0075));
  // znak bez značky na špici kapoty
  { const q = WP(0, 0.800, 0.002), n = dir(q[3], q[4], q[5]); P.add(M.chrome, turned([[0, 0.007], [0.030, 0.007], [0.038, 0.004], [0.040, 0]], [q[0], q[1], q[2]], n, 30)); P.add(M.gloss, turned([[0, 0.0086], [0.027, 0.0082]], [q[0], q[1], q[2]], n, 30)); }

  // ---- přední světla: tmavé pouzdro, projektor, odrazka, blikač, čiré krytí ----
  const lampIn = Kit.inset(W.lamp, 0.004), loop = function (poly, a, b) { return Kit.grid(poly.length + 1, 2, function (i, j) { return WP(poly[i % poly.length][0], poly[i % poly.length][1], j ? b : a); }, false); };
  P.both(M.lampIn, Kit.patch(WP, lampIn, -0.072, 2), loop(W.lamp, -0.001, -0.074));
  { const q = WP(0.540, 0.678, -0.030), n = dir(0.14, 0.04, 1);   // projektor
    P.both(M.bowl, turned([[0.004, -0.036], [0.030, -0.030], [0.048, -0.010], [0.054, 0.010]], q, n, 34)); P.both(M.chrome, turned([[0.052, 0.008], [0.058, 0.014], [0.061, 0.006]], q, n, 34));
    P.both(M.lamp, turned([[0, 0.022], [0.018, 0.018], [0.030, 0.008], [0.036, -0.006]], q, n, 28)); }
  { const q = WP(0.765, 0.728, -0.036), n = dir(0.46, 0.08, 1);   // odrazka dálkového světla
    P.both(M.bowl, turned([[0.004, -0.030], [0.032, -0.024], [0.050, -0.006], [0.056, 0.010]], q, n, 34)); P.both(M.lamp, turned([[0, -0.010], [0.010, -0.014], [0.012, -0.028]], q, n, 18)); }
  P.both(M.amber, Kit.patch(WP, Kit.round([[0.868, 0.746], [0.975, 0.800], [1.014, 0.790], [0.930, 0.728]], 0.012), -0.016, 2));
  P.both(M.chrome, Kit.ribbon(WP, [[0.420, 0.648], [0.590, 0.624], [0.770, 0.654], [0.928, 0.724]], 0.012, -0.022));
  P.both(M.gloss, Kit.patch(WP, Kit.round([[0.420, 0.722], [0.505, 0.740], [0.760, 0.778], [0.975, 0.808], [0.940, 0.782], [0.760, 0.752], [0.505, 0.716]], 0.008), -0.012, 2));
  P.both(M.lens, Kit.patch(WP, Kit.inset(W.lamp, -0.002), 0.0035, 3)); P.both(M.rubber, Kit.ribbon(WP, W.lamp, 0.008, 0.0044, true));

  // ---- maska se svislými žebry v chromovém rámu ----
  P.add(M.dark, Kit.patch(WP, Kit.inset(W.grille, -0.004), -0.046, 2));
  P.add(M.gloss, Kit.grid(W.grille.length + 1, 2, function (i, j) { const q = W.grille[i % W.grille.length]; return WP(q[0], q[1], j ? -0.048 : 0); }, false));
  for (let i = -6; i <= 6; i++) {
    const s = i * 0.0445, top = WP(s, 0.740, -0.018), bot = WP(s, 0.594 + 0.002 * Math.abs(i), -0.018);
    P.add(M.gloss, Kit.tube([[bot[0], bot[1], bot[2]], [(bot[0] + top[0]) / 2, (bot[1] + top[1]) / 2, (bot[2] + top[2]) / 2 + 0.006], [top[0], top[1], top[2]]], 0.0078, 8, 6));
  }
  P.add(M.chrome, bead(WP, [].concat(W.grille, [W.grille[0]]), 0.0125, 0.002));
  const text = function (w, h, draw) { return deco(Kit.canvasTex(w, h, function (g) { g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g, w, h); }), 0.3); };
  M.rs = text(256, 128, function (g, w, h) {
    g.fillStyle = '#0b0c0e'; g.fillRect(8, 14, w - 16, h - 28); g.strokeStyle = '#c9ced3'; g.lineWidth = 8; g.strokeRect(8, 14, w - 16, h - 28);
    g.fillStyle = '#eef1f4'; g.font = 'italic 900 84px Arial, Helvetica, sans-serif'; g.fillText('RS', w / 2 - 4, h / 2 + 4);
  });
  P.add(M.rs, Kit.patch(WP, rect(0.140, 0.235, 0.620, 0.668), 0.018, 2));

  // ---- nárazník: spodní sání s plástvemi, kapsy s LED denním svícením a mlhovkami, lízátko ----
  const recess = function (mat, poly, depth, both) {
    const add = both ? P.both : P.add;
    add(mat, Kit.patch(WP, Kit.inset(poly, -0.006), -depth, 2));
    add(M.trim, Kit.grid(poly.length + 1, 2, function (i, j) { const q = poly[i % poly.length]; return WP(q[0], q[1], j ? -depth - 0.002 : 0); }, false));
  };
  recess(M.mesh, W.mouth, 0.055, false); recess(M.mesh, W.fog, 0.040, true);
  P.add(M.rubber, bead(WP, [].concat(W.mouth, [W.mouth[0]]), 0.0062, 0.001)); P.both(M.rubber, bead(WP, [].concat(W.fog, [W.fog[0]]), 0.0062, 0.001));
  P.add(M.trim, bead(WP, line([-0.520, 0.350], [0.520, 0.350], 18), 0.011, -0.022));
  P.both(M.chrome, bead(WP, line([0.665, 0.444], [0.915, 0.446], 6), 0.017, -0.020));
  for (let k = 0; k < 6; k++) { const s = 0.682 + k * 0.043, q = WP(s, 0.445, 0.000); P.both(M.drl, Kit.at(new THREE.SphereGeometry(1, 12, 8), q[0], q[1], q[2], 0, Math.atan2(q[3], q[5]), 0, 0.0125, 0.0115, 0.008)); }
  { const q = WP(0.790, 0.366, -0.022), n = dir(q[3], 0, q[5]);
    P.both(M.gloss, turned([[0.060, -0.004], [0.066, 0.010], [0.056, 0.016]], q, n, 30)); P.both(M.bowl, turned([[0, -0.022], [0.030, -0.018], [0.046, -0.004], [0.052, 0.008]], q, n, 30)); P.both(M.lens, turned([[0, 0.018], [0.030, 0.015], [0.052, 0.008]], q, n, 30)); }
  const plan = function (surf, s, y, off) { const q = surf(s, y, off); return [q[0], q[2]]; };
  const lipF = B.arcOfZ(0.24, B.WF + 0.445);
  P.add(paint, Kit.weldSoft(Kit.grid(61, 4, function (i, j) { const s = -lipF + 2 * lipF * i / 60, q = plan(WP, s, 0.245, [0.002, 0.020, 0.024, -0.020][j]); return [q[0], [0.256, 0.232, 0.212, 0.200][j], q[1]]; }, false)));
  P.add(M.trim, Kit.weldSoft(Kit.grid(61, 3, function (i, j) { const s = -lipF + 2 * lipF * i / 60, q = plan(WP, s, 0.22, [-0.020, -0.004, -0.120][j]); return [q[0], [0.201, 0.188, 0.188][j], q[1]]; }, false)));
  const plateZ = B.front(0, 0.522)[2];
  M.plate = std(0xffffff, 0.45, 0, { map: makePlateTexture('5Z9 2009') });
  P.add(M.trim, Kit.at(Kit.rbox(0.536, 0.124, 0.016, 0.005), 0, 0.522, plateZ + 0.004)); P.add(M.plate, Kit.at(new THREE.PlaneGeometry(0.520, 0.110), 0, 0.522, plateZ + 0.0128));

  // ---- střecha: stříbrné podélníky, anténa ----
  const railY = function (z) { return B.roofY(0.552, z) + 0.036; };
  const rail = [0.150, 0.050, -0.250, -0.600, -0.900, -1.150, -1.330, -1.430].map(function (z, i) { return [0.552, i === 0 || i === 7 ? B.roofY(0.552, z) + 0.004 : railY(z), z]; });
  P.both(M.rail, Kit.tube(rail, 0.017, 60, 10));
  [-0.62].forEach(function (z) { const t = B.roofY(0.552, z); P.both(M.rail, Kit.at(Kit.rbox(0.030, 0.034, 0.090, 0.012), 0.552, t + 0.018, z)); });
  { const y = B.roofY(0, -1.28); P.add(M.trim, Kit.at(Kit.rbox(0.050, 0.030, 0.130, 0.012), 0, y + 0.014, -1.28), Kit.at(new THREE.CylinderGeometry(0.0030, 0.0052, 0.280, 8), 0, y + 0.140, -1.385, -0.72)); }

  // ---- spoiler nad pátými dveřmi se třetím brzdovým světlem ----
  const spoilX = 0.600;
  const spoiler = Kit.weldSoft(Kit.grid(31, 7, function (i, j) {
    const x = -spoilX + 2 * spoilX * i / 30, k = Math.pow(Math.abs(x) / spoilX, 2), yr = B.roofY(Math.abs(x), -1.44);
    const prof = [[-1.430, yr - 0.004], [-1.540, yr + 0.001], [-1.650, yr - 0.018], [-1.758, yr - 0.044], [-1.752, yr - 0.062], [-1.650, yr - 0.060], [-1.520, yr - 0.036]][j];
    return [x * (1 - 0.02 * j / 6), prof[1] - 0.012 * k, prof[0] + 0.070 * k];
  }, true));
  P.add(paint, spoiler);
  P.both(paint, Kit.at(Kit.rbox(0.016, 0.044, 0.170, 0.007), spoilX - 0.014, B.roofY(spoilX, -1.44) - 0.062, -1.610, -0.36));
  { const yr = B.roofY(0, -1.44); P.add(M.tail, Kit.at(Kit.rbox(0.270, 0.016, 0.014, 0.005), 0, yr - 0.052, -1.758)); }

  // ---- záď: páté dveře mezi světly, prohlubeň se značkou, znak, nápis RS, stěrač ----
  const gate = Kit.round([[-0.580, 0.712], [0.580, 0.712], [0.612, 0.758], [0.648, 1.055], [0.694, 1.104], [0.616, 1.392], [0, 1.398], [-0.616, 1.392], [-0.694, 1.104], [-0.648, 1.055], [-0.612, 0.758]], 0.030);
  P.add(M.gap, Kit.ribbon(RR, gate, 0.0064, 0.0018, true));
  // prohlubeň: stíněný lak, vystouplá hrana a tmavé madlo pod horním okrajem
  const well = Kit.round([[-0.292, 0.752], [0.292, 0.752], [0.340, 0.930], [-0.340, 0.930]], 0.030);
  M.paintShade = paint.clone(); M.paintShade.color.copy(lin(0xc3c8ce)); M.paintShade.envMapIntensity = 0.4;
  P.add(M.paintShade, Kit.patch(RR, well, 0.0024, 3));
  P.add(paint, bead(RR, [].concat(well, [well[0]]), 0.0085, 0.001));
  const pz = B.rear(0, 0.830)[2];
  P.add(M.trim, Kit.at(Kit.rbox(0.532, 0.120, 0.010, 0.004), 0, 0.832, pz - 0.0045)); P.add(M.plate, Kit.at(new THREE.PlaneGeometry(0.520, 0.110), 0, 0.832, pz - 0.0105, 0, Math.PI, 0));
  P.add(M.trim, Kit.at(Kit.rbox(0.260, 0.018, 0.020, 0.007), 0, 0.912, B.rear(0, 0.912)[2] - 0.005));
  P.both(M.lamp, Kit.at(new THREE.BoxGeometry(0.044, 0.005, 0.010), 0.175, 0.904, B.rear(0.175, 0.904)[2] - 0.008));
  { const q = RR(0, 0.992, 0.001), n = dir(q[3], q[4], q[5]); P.add(M.chrome, turned([[0, 0.008], [0.032, 0.008], [0.040, 0.004], [0.042, 0]], [q[0], q[1], q[2]], n, 32)); P.add(M.gloss, turned([[0, 0.0096], [0.029, 0.0092]], [q[0], q[1], q[2]], n, 32)); }
  P.add(M.rs, flip(Kit.patch(RR, rect(0.425, 0.552, 0.962, 1.026), 0.0026, 2), true, false));
  { const a = RR(-0.100, 1.078, 0.012);   // stěrač v klidové poloze podél spodní hrany okna
    P.add(M.trim, Kit.tube([a, RR(0.060, 1.118, 0.026), RR(0.230, 1.124, 0.014)], 0.0058, 12, 6), Kit.at(new THREE.CylinderGeometry(0.019, 0.023, 0.030, 16), a[0], a[1], a[2] - 0.004, Math.PI / 2));
    P.add(M.rubber, Kit.tube([RR(-0.030, 1.118, 0.007), RR(0.210, 1.126, 0.007), RR(0.450, 1.130, 0.007)], 0.0048, 14, 5)); }

  // ---- zadní světla: stojí pod oknem po stranách pátých dveří, červená s čirým polem uvnitř ----
  const tl = Kit.round([[0.624, 0.748], [0.660, 1.056], [0.705, 1.060], [0.830, 1.020], [0.925, 0.965], [0.978, 0.890], [1.004, 0.766], [0.960, 0.744]], 0.022);
  const clear = Kit.round([[0.636, 0.838], [0.815, 0.838], [0.815, 0.944], [0.650, 0.944]], 0.014);
  P.both(M.rubber, Kit.patch(WR, Kit.inset(tl, -0.010), 0.0040, 3, Kit.inset(tl, 0.004)));
  P.both(M.tail, Kit.patch(WR, tl, 0.0135, 3), Kit.grid(tl.length + 1, 2, function (i, j) { const e = tl[i % tl.length]; return WR(e[0], e[1], j ? 0.0135 : 0.001); }, true));
  P.both(M.reverse, Kit.patch(WR, clear, 0.0160, 3));
  P.both(M.chrome, Kit.ribbon(WR, [[0.644, 0.874], [0.812, 0.874]], 0.005, 0.0172), Kit.ribbon(WR, [[0.648, 0.908], [0.812, 0.908]], 0.005, 0.0172));
  { const q = WR(0.755, 0.891, 0.016), n = dir(q[3], q[4], q[5]); P.both(M.chrome, turned([[0.022, 0.000], [0.019, 0.004], [0.013, 0.003]], [q[0], q[1], q[2]], n, 24)); P.both(M.bowl, turned([[0, 0.006], [0.009, 0.005], [0.014, 0.002]], [q[0], q[1], q[2]], n, 20)); }

  // ---- zadní nárazník: samostatný vystouplý díl s horní hranou, odrazky, černý spodek, dvě koncovky vlevo ----
  P.add(paint, B.bumper([[0.702, -0.004], [0.694, 0.022], [0.678, 0.042], [0.640, 0.048], [0.560, 0.049], [0.500, 0.046], [0.488, 0.040], [0.476, 0.046], [0.420, 0.044], [0.380, 0.036], [0.352, 0.018], [0.346, -0.020]], true, 72, null, function (s) {   // na boku se přimkne k blatníku
    const t = Math.max(0, Math.min(1, (s - 0.90) / 0.34));
    return 1 - 0.88 * t * t * (3 - 2 * t);
  }));
  P.add(M.gap, Kit.ribbon(WR, line([-1.02, 0.707], [1.02, 0.707], 70), 0.0060, 0.0020), Kit.ribbon(WR, line([-0.880, 0.488], [0.880, 0.488], 60), 0.0045, 0.0430));   // spára pod dveřmi a prolis nárazníku
  P.both(M.reflex, Kit.patch(WR, Kit.round(rect(0.430, 0.830, 0.424, 0.452), 0.010), 0.0485, 3));
  const dif = []; for (let i = 0; i <= 10; i++) { const s = -0.86 + 1.72 * i / 10; dif.push([s, 0.352 - 0.022 * Math.pow(Math.abs(s) / 0.86, 4)]); }
  P.add(M.trim, Kit.patch(WR, dif.concat([[0.86, 0.205], [-0.86, 0.205]]), 0.0034, 3));
  const EY = 0.292, tips = [0.470, 0.578], zt = B.rear(0.52, 0.36)[2] - 0.022;
  tips.forEach(function (x) {
    P.add(M.chrome, Kit.at(new THREE.CylinderGeometry(0.046, 0.046, 0.150, 30, 1, true), x, EY, zt + 0.018, -Math.PI / 2), Kit.at(new THREE.TorusGeometry(0.0445, 0.0048, 8, 30), x, EY, zt - 0.056));
    P.add(M.dark, Kit.at(new THREE.CylinderGeometry(0.040, 0.040, 0.140, 26, 1, true), x, EY, zt + 0.018, -Math.PI / 2), Kit.at(new THREE.CircleGeometry(0.041, 24), x, EY, zt + 0.050, 0, Math.PI, 0));
  });
  P.add(M.steel, Kit.tube([[0.20, 0.235, 0.8], [0.22, 0.232, -0.8], [0.34, 0.240, -1.6], [0.52, 0.275, -1.92], [0.52, EY, zt + 0.09]], 0.030, 30, 12), Kit.at(new THREE.CylinderGeometry(0.085, 0.085, 0.46, 20), 0.30, 0.268, -1.70, Math.PI / 2));

  // ---- drobná rez: spodní hrana pátých dveří a prahy ----
  const rustTex = function (seed, along, spots) {
    return Kit.canvasTex(1024, 96, function (g, w, h) {
      let r = seed;
      const rnd = function () { r = r * 16807 % 2147483647; return r / 2147483647; };
      g.clearRect(0, 0, w, h);
      const blot = function (x, y, rx, ry, c) { const gr = g.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, c[0]); gr.addColorStop(0.55, c[1]); gr.addColorStop(1, 'rgba(150,86,40,0)'); g.save(); g.translate(x, y); g.scale(rx, ry); g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore(); };
      for (let c = 0; c < spots; c++) {   // pár ložisek, kolem nich puchýřky
        const cx = 40 + rnd() * (w - 80), cy = h - 14 - rnd() * 26 * along, big = 7 + rnd() * 12;
        blot(cx, cy, big * 1.9, big * 0.8, ['rgba(140,70,24,0.80)', 'rgba(176,104,46,0.48)']);
        blot(cx + rnd() * 8 - 4, cy + 2, big * 0.6, big * 0.34, ['rgba(72,30,10,0.95)', 'rgba(110,48,16,0.8)']);
        for (let k = 0; k < 11; k++) { const x = cx + (rnd() - 0.5) * big * 6.5, y = cy + (rnd() - 0.4) * big * 1.4, s = 1.2 + rnd() * 2.6; blot(x, y, s, s, ['rgba(96,42,12,0.92)', 'rgba(160,92,40,0.55)']); }
        if (rnd() < 0.6) { g.strokeStyle = 'rgba(166,100,48,0.35)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + rnd() * 6 - 3, h); g.stroke(); }
      }
      for (let k = 0; k < 150; k++) { const s = 0.7 + rnd() * 1.5; blot(rnd() * w, h - 4 - Math.pow(rnd(), 2.2) * 30, s * 1.6, s, ['rgba(112,54,18,0.85)', 'rgba(168,100,46,0.45)']); }
    });
  };
  M.rustGate = deco(rustTex(77, 1.0, 7), 0.75); M.rustSill = deco(rustTex(1931, 1.3, 7), 0.75);
  P.add(M.rustGate, flip(Kit.patch(RR, rect(-0.570, 0.570, 0.708, 0.776), 0.0032, 2), true, false));
  const rustSill = sill([[0.0195, 0.296], [0.0275, 0.262], [0.0285, 0.232], [0.0235, 0.213]], zSF, zSR), ru = rustSill.attributes.uv, rp = rustSill.attributes.position;
  for (let i = 0; i < ru.count; i++) ru.setXY(i, (rp.getZ(i) - zSR) / (zSF - zSR), Math.max(0, Math.min(1, (rp.getY(i) - 0.210) / 0.092)));
  P.both(M.rustSill, rustSill);

  // ---- vnitřek za skly: deska, sedadla se světlými opěradly, kryt zavazadel, řidič v civilu ----
  P.add(M.dark, Kit.at(new THREE.BoxGeometry(1.56, 0.02, 2.90), 0, 0.40, -0.38), Kit.at(Kit.rbox(1.50, 0.16, 0.44, 0.06), 0, 0.930, 0.830), Kit.at(new THREE.BoxGeometry(1.50, 0.02, 0.22), 0, 0.985, 1.085));
  P.both(M.dark, Kit.at(new THREE.BoxGeometry(0.02, 0.60, 2.60), 0.795, 0.68, -0.40));
  P.add(M.seat, Kit.at(Kit.rbox(1.46, 0.024, 0.620, 0.010), 0, 0.975, -1.660), Kit.at(new THREE.BoxGeometry(1.52, 0.56, 0.03), 0, 0.70, -2.095));
  [1, -1].forEach(function (sd) {
    const x = sd * 0.375, z = -0.22;
    P.add(M.seat, Kit.at(Kit.rbox(0.47, 0.14, 0.50, 0.05), x, 0.560, z + 0.22), Kit.at(Kit.rbox(0.46, 0.46, 0.12, 0.05), x, 0.830, z - 0.08, -0.18), Kit.at(Kit.rbox(0.09, 0.52, 0.16, 0.035), x + 0.205, 0.860, z - 0.05, -0.18), Kit.at(Kit.rbox(0.09, 0.52, 0.16, 0.035), x - 0.205, 0.860, z - 0.05, -0.18));
    P.add(M.seatLight, Kit.at(Kit.rbox(0.340, 0.170, 0.125, 0.040), x, 1.080, z - 0.125, -0.18)); P.add(M.seat, Kit.at(Kit.rbox(0.240, 0.170, 0.095, 0.045), x, 1.255, z - 0.175, -0.12));
    P.add(M.steel, Kit.at(new THREE.CylinderGeometry(0.006, 0.006, 0.09, 8), x + 0.05, 1.160, z - 0.16, -0.16), Kit.at(new THREE.CylinderGeometry(0.006, 0.006, 0.09, 8), x - 0.05, 1.160, z - 0.16, -0.16));
    // zadní lavice
    P.add(M.seat, Kit.at(Kit.rbox(0.66, 0.50, 0.14, 0.05), sd * 0.345, 0.820, -1.250, -0.22), Kit.at(Kit.rbox(0.66, 0.14, 0.44, 0.05), sd * 0.345, 0.560, -0.980), Kit.at(Kit.rbox(0.220, 0.130, 0.085, 0.040), sd * 0.420, 1.110, -1.350, -0.18));
    P.add(M.seatLight, Kit.at(Kit.rbox(0.440, 0.130, 0.130, 0.040), sd * 0.345, 1.000, -1.292, -0.22));
  });
  const dx = 0.375, dz = -0.15;
  P.add(M.jacket, Kit.at(new THREE.SphereGeometry(1, 16, 12), dx, 0.900, dz, -0.10, 0, 0, 0.190, 0.255, 0.125), Kit.tube([[dx + 0.17, 1.040, dz], [dx + 0.235, 0.895, dz + 0.22], [dx + 0.145, 0.950, 0.350]], 0.044, 14, 8), Kit.tube([[dx - 0.17, 1.040, dz], [dx - 0.235, 0.895, dz + 0.22], [dx - 0.145, 0.950, 0.350]], 0.044, 14, 8));
  P.add(M.jeans, Kit.tube([[dx + 0.10, 0.680, dz + 0.08], [dx + 0.12, 0.700, 0.30], [dx + 0.10, 0.420, 0.62]], 0.066, 14, 8), Kit.tube([[dx - 0.10, 0.680, dz + 0.08], [dx - 0.12, 0.700, 0.30], [dx - 0.10, 0.420, 0.62]], 0.066, 14, 8));
  P.add(M.skin, Kit.at(new THREE.CylinderGeometry(0.040, 0.046, 0.085, 14), dx, 1.135, dz), Kit.at(new THREE.SphereGeometry(1, 22, 16), dx, 1.235, dz + 0.012, 0, 0, 0, 0.082, 0.105, 0.095));
  P.add(M.hair, Kit.at(new THREE.SphereGeometry(1, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.55), dx, 1.250, dz - 0.004, -0.42, 0, 0, 0.090, 0.108, 0.104));
  P.add(M.belt, Kit.tube([[dx + 0.16, 1.060, dz - 0.02], [dx + 0.05, 0.930, dz + 0.125], [dx - 0.13, 0.740, dz + 0.105]], 0.014, 14, 6));
  P.add(M.trim, Kit.at(new THREE.TorusGeometry(0.182, 0.015, 8, 36), dx, 0.900, 0.380, -0.42), Kit.at(new THREE.CylinderGeometry(0.052, 0.052, 0.026, 18), dx, 0.900, 0.382, Math.PI / 2 - 0.42));

  B.forget();
  const extra = P.build(root);
  extra.forEach(function (m) {
    if ([paint, M.gloss, M.trim, M.rail].indexOf(m.material) >= 0) m.castShadow = true;
    if (m.material === M.glass || m.material === M.smoke || m.material === M.lens) m.renderOrder = 2;
  });

  // ---- kola ----
  const wheel = kombiWheel(M), hub = new THREE.Group(), dd = wheel.disc;
  wheel.parts.build(hub);
  const calliper = Kit.weldSoft(Kit.grid(12, 9, function (i, j) {
    const a = -0.52 + 1.04 * i / 11, q = [[0.104, dd + 0.016], [0.104, dd + 0.036], [0.116, dd + 0.042], [0.158, dd + 0.042], [0.172, dd + 0.030], [0.174, dd - 0.030], [0.162, dd - 0.044], [0.108, dd - 0.044], [0.104, dd + 0.016]][j];
    return [q[1], Math.cos(a) * q[0], Math.sin(a) * q[0]];
  }, false));
  const TR = 0.768, list = [];
  [[B.WF, true], [B.WR, false]].forEach(function (z) { [1, -1].forEach(function (s) { list.push([s, TR, z[0], z[1], hub, calliper]); }); });
  const wheels = Kit.wheels(root, B.WY, list, M.tire, M.calliper);
  return {
    root: root, cabin: cabin, wheels: wheels, tailMats: [M.tail], reverseMat: M.reverse, setInside: Kit.insideSwitch([body, cabin], extra, wheels), paint: paint, bodyGeo: lowerGeo, mats: M,
    exhaust: [{ x: tips[1], y: EY, z: zt - 0.05 }], skin: [cabin, body].concat(extra),
    axle: { front: B.WF, rear: B.WR, track: TR, radius: B.WY }, drop: 0, lamps: { x: 0.62, y: 0.69, z: 2.22 }, shadow: [2.45, 5.35],
    frontDrive: true, stock: true, view: { mirror: [0, 1.2, -2.38] }
  };
}
