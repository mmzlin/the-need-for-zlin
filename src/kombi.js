// Model kombi v sériovém provedení RS (facelift 2009–2013): bílý lak, stříbrná 18" kola s pěti zdvojenými paprsky,
// červené brzdiče, chromový rám masky, LED denní svícení v nárazníku, černé střešní podélníky, sloupky v barvě vozu
// a dvě koncovky výfuku vlevo. Žádná závodní výbava. Na spodku pátých i bočních dveří a na prazích je drobná rez.
// Rozměry a polohy dílů jsou odečtené z fotek skutečného vozu ze strany, zepředu, zezadu a ze tří úhlů.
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
  const f = h - 0.024;
  P.add(M.alloy, Kit.weldSoft(lathe([[0.204, f - 0.050], [0.210, f - 0.022], [0.217, f + 0.002], [0.226, f + 0.012], [0.235, f + 0.007], [0.234, f - 0.004]], 56)));
  P.add(M.dark, lathe([[0.204, f - 0.050], [0.200, -h + 0.02]], 32), lathe([[0.200, -h + 0.02], [0.204, f - 0.050]], 32));
  // pět dvojic paprsků: u středu úzké a skoro spojené, k ráfku se výrazně rozšiřují a rozbíhají
  const face = f - 0.014;
  for (let k = 0; k < 10; k++) {
    const pair = Math.floor(k / 2), sg = k % 2 ? 1 : -1;
    const at = function (i, j) {
      const t = i / 8, c = 0.0100 + 0.0185 * Math.pow(t, 1.15), x = face - 0.006 * Math.sin(t * Math.PI) + 0.006 * t, off = sg * (0.0145 + 0.0235 * Math.pow(t, 1.1));
      const q = [[-c, x - 0.007], [sg * c * 0.25, x + 0.002], [c, x - 0.007], [c * 0.90, x - 0.030], [-c * 0.90, x - 0.030]][j % 5];   // šikmá ploška k mezeře, hrana, ploška ven, boky
      return [q[1], 0.046 + 0.172 * t, q[0] + off];
    };
    for (let f = 0; f < 5; f++) { const e = Kit.grid(9, 2, function (i, j) { return at(i, f + j); }, true); e.rotateX(pair / 5 * Math.PI * 2); P.add(M.alloy, e); }
  }
  P.add(M.alloy, Kit.weldSoft(lathe([[0.070, face - 0.030], [0.068, face - 0.006], [0.058, face + 0.002], [0.030, face + 0.004]], 32)));
  P.add(M.chrome, Kit.weldSoft(lathe([[0.030, face + 0.002], [0.029, face + 0.010], [0.025, face + 0.012]], 28))); P.add(M.gloss || M.trim, Kit.weldSoft(lathe([[0.025, face + 0.012], [0.014, face + 0.014], [0, face + 0.0145]], 28)));
  for (let k = 0; k < 5; k++) { const a = (k + 0.5) / 5 * Math.PI * 2; P.add(M.dark, Kit.at(new THREE.CylinderGeometry(0.0135, 0.0135, 0.004, 14), face + 0.002, Math.cos(a) * 0.055, Math.sin(a) * 0.055, 0, 0, -Math.PI / 2)); P.add(M.trim, Kit.at(new THREE.CylinderGeometry(0.0098, 0.0098, 0.014, 6), face + 0.002, Math.cos(a) * 0.055, Math.sin(a) * 0.055, 0, 0, -Math.PI / 2)); }
  P.add(M.dark, Kit.at(new THREE.CylinderGeometry(0.003, 0.003, 0.024, 6), f + 0.004, 0.200, 0.028, 0, 0, -Math.PI / 2));
  // kotouč
  const d = face - 0.074;
  P.add(M.rotor, Kit.at(new THREE.CircleGeometry(0.156, 44), d, 0, 0, 0, Math.PI / 2, 0));
  P.add(M.steel, Kit.at(new THREE.CylinderGeometry(0.156, 0.156, 0.025, 44, 1, true), d - 0.014, 0, 0, 0, 0, Math.PI / 2));
  return { parts: P, disc: d };
}

// kresba uvnitř předního světla: zalomené odrazné plošky, drobné vlnky podél okraje, stín kolem projektoru a oranžový blikač
function kombiLampTexture() {
  return Kit.canvasTex(512, 256, function (g, w, h) {
    const X = function (s) { return (s - 0.412) / 0.576 * w; }, Y = function (y) { return h - (y - 0.608) / 0.210 * h; };
    const path = function (l) { g.beginPath(); l.forEach(function (p, i) { g[i ? 'lineTo' : 'moveTo'](X(p[0]), Y(p[1])); }); g.closePath(); };
    const fill = function (l, a, b, c0, c1) { const d = g.createLinearGradient(X(a[0]), Y(a[1]), X(b[0]), Y(b[1])); d.addColorStop(0, c0); d.addColorStop(1, c1); path(l); g.fillStyle = d; g.fill(); };
    fill([[0.40, 0.60], [1.00, 0.60], [1.00, 0.83], [0.40, 0.83]], [0.6, 0.62], [0.8, 0.82], '#b9c0c6', '#7d858c');
    fill([[0.60, 0.760], [0.80, 0.826], [1.00, 0.826], [1.00, 0.775], [0.80, 0.776], [0.70, 0.764]], [0.7, 0.77], [0.9, 0.82], '#d8dde1', '#8c949b');   // horní lesklý pás
    fill([[0.55, 0.60], [1.00, 0.60], [1.00, 0.690], [0.80, 0.650], [0.55, 0.645]], [0.6, 0.61], [0.6, 0.66], '#aab2b8', '#eef1f3');
    g.strokeStyle = 'rgba(60,66,72,0.55)'; g.lineWidth = 1.6;
    for (let i = 0; i < 62; i++) { const s = 0.55 + i * 0.0064; g.beginPath(); g.moveTo(X(s), Y(0.612)); g.lineTo(X(s + 0.006), Y(0.640 + 0.030 * Math.max(0, (s - 0.80) / 0.15))); g.stroke(); }   // vlnky dole
    for (let i = 0; i < 20; i++) { const y = 0.665 + i * 0.0062; g.beginPath(); g.moveTo(X(0.920), Y(y)); g.lineTo(X(0.988), Y(y + 0.010)); g.stroke(); }
    const r = g.createRadialGradient(X(0.693), Y(0.706), 46, X(0.693), Y(0.706), 84); r.addColorStop(0, 'rgba(14,17,20,0.95)'); r.addColorStop(0.55, 'rgba(40,46,52,0.60)'); r.addColorStop(1, 'rgba(60,66,72,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h);
    // vnitřní odrazka za obloukem
    const inner = [[0.40, 0.60], [0.535, 0.60], [0.538, 0.636], [0.547, 0.660], [0.574, 0.708], [0.606, 0.752], [0.60, 0.80], [0.40, 0.80]];
    g.save(); path(inner); g.clip(); fill(inner, [0.43, 0.61], [0.56, 0.77], '#f1f3f5', '#8f979e');
    let rn = 91;
    for (let a = 0; a < 13; a++) for (let b = 0; b < 9; b++) {   // drobné plošky, každá odráží jinak
      rn = rn * 16807 % 2147483647;
      const v = [58, 96, 142, 186, 214, 238, 250][rn % 7], sx = 0.405 + a * 0.0165 + b * 0.0035, y = 0.606 + b * 0.0175; g.fillStyle = 'rgba(' + v + ',' + (v + 4) + ',' + (v + 8) + ',0.42)';
      g.beginPath(); g.moveTo(X(sx), Y(y)); g.lineTo(X(sx + 0.0165), Y(y + 0.002)); g.lineTo(X(sx + 0.0200), Y(y + 0.0195)); g.lineTo(X(sx + 0.0035), Y(y + 0.0175)); g.closePath(); g.fill();
    }
    g.restore();
    // blikač ve vnějším rohu: dvě tlumeně oranžová pole, která přecházejí do odrazné plochy
    [[0.868, 0.766, 44, 14], [0.920, 0.712, 32, 30]].forEach(function (q) {
      g.save(); g.translate(X(q[0]), Y(q[1])); g.scale(q[2], q[3]);
      const d = g.createRadialGradient(0, 0, 0.2, 0, 0, 1); d.addColorStop(0, 'rgba(150,82,44,0.90)'); d.addColorStop(0.7, 'rgba(140,84,54,0.65)'); d.addColorStop(1, 'rgba(140,100,80,0)');
      g.fillStyle = d; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.restore();
    });
  });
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
      g.fillStyle = '#040405'; g.fillRect(0, 0, 64, 74); g.strokeStyle = '#212427'; g.lineWidth = 6;
      [[0, 0], [64, 0], [32, 37], [0, 74], [64, 74], [32, -37], [32, 111]].forEach(function (c) { g.beginPath(); for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI * 2 + Math.PI / 6; g[k ? 'lineTo' : 'moveTo'](c[0] + Math.cos(a) * 21.5, c[1] + Math.sin(a) * 25); } g.stroke(); });
    }, rx, ry);
  };
  const M = {
    paintPlain: paint, dish: paint.clone(),
    gloss: std(0x08090a, 0.12, 0.1, { side: THREE.DoubleSide }), trim: std(0x18191c, 0.6, 0), rubber: std(0x0e0f10, 0.6, 0, { side: THREE.DoubleSide, envMapIntensity: 0.4 }),
    dark: std(0x070708, 0.9, 0, { envMapIntensity: 0.15, side: THREE.DoubleSide }), gap: new THREE.MeshBasicMaterial({ color: lin(0x3c4046) }), gapSoft: new THREE.MeshBasicMaterial({ color: lin(0x7b8188) }),
    chrome: std(0xe6e9ec, 0.09, 1, { envMapIntensity: 1.2, side: THREE.DoubleSide }), steel: std(0x8d9399, 0.34, 0.9, { side: THREE.DoubleSide }),
    alloy: std(0xcdd1d5, 0.26, 0.82, { side: THREE.DoubleSide, envMapIntensity: 1.1 }), rail: std(0x141517, 0.38, 0.1),
    tire: new THREE.MeshLambertMaterial({ color: lin(0x232326) }),
    glass: std(0x10181c, 0.04, 0, { transparent: true, opacity: 0.68, envMapIntensity: 1.0, depthWrite: false }),
    smoke: std(0x0b1014, 0.04, 0, { transparent: true, opacity: 0.86, envMapIntensity: 1.1, depthWrite: false }),
    lens: std(0xeef4f7, 0.04, 0, { transparent: true, opacity: 0.16, envMapIntensity: 1.6, depthWrite: false, side: THREE.DoubleSide }),
    bowl: std(0xf4f6f7, 0.10, 1, { envMapIntensity: 1.2, side: THREE.DoubleSide, emissive: lin(0xfff2d8), emissiveIntensity: 0.10 }),
    lamp: std(0xfff6e0, 0.12, 0.1, { emissive: lin(0xffeec4), emissiveIntensity: 0.9, side: THREE.DoubleSide }),
    lampWall: std(0xaab1b7, 0.45, 0.15, { side: THREE.DoubleSide }), lampBack: std(0x9ca5ad, 0.20, 1, { envMapIntensity: 1.15, side: THREE.DoubleSide }), proj: std(0x22303c, 0.03, 0.9, { envMapIntensity: 1.8, side: THREE.DoubleSide }),
    tray: std(0x2f3134, 0.85, 0, { side: THREE.DoubleSide, envMapIntensity: 0.3 }), slat: std(0x454a50, 0.30, 0.45, { envMapIntensity: 0.9 }), lampMap: std(0xd6dade, 0.25, 0.40, { envMapIntensity: 0.8, side: THREE.DoubleSide, map: kombiLampTexture() }),
    drl: std(0xf4f8ff, 0.15, 0, { emissive: lin(0xe8f1ff), emissiveIntensity: 1.5 }),
    amber: std(0xff8a1a, 0.22, 0, { emissive: lin(0xc25400), emissiveIntensity: 0.45, side: THREE.DoubleSide }), tail: std(0x86070c, 0.16, 0, { emissive: lin(0x2c0404), emissiveIntensity: 1.2, side: THREE.DoubleSide }),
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
  const low = function (y) { return Math.max(0.215, y); };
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
  P.add(M.dark, Kit.at(new THREE.BoxGeometry(1.64, 0.02, 1.80), 0, 0.225, 0.08), Kit.at(new THREE.BoxGeometry(0.98, 0.02, 4.20), 0, 0.222, 0), Kit.at(new THREE.BoxGeometry(1.24, 0.34, 0.02), 0, 0.41, 1.90));
  [[B.WF, 1], [B.WR, -1]].forEach(function (c) {
    const tub = Kit.grid(30, 2, function (i, j) { const a = -0.10 + (Math.PI + 0.20) * i / 29, y = Math.max(0.27, B.AY + Math.sin(a) * B.ARCH), z = c[0] + Math.cos(a) * B.ARCH; return [j ? B.side(z, low(y))[0] - 0.004 : 0.55, y, z]; });
    P.both(M.dark, tub, Kit.at(new THREE.CircleGeometry(B.ARCH + 0.01, 30, -0.30, Math.PI + 0.60), 0.552, B.AY, c[0], 0, Math.PI / 2, 0));
    const lip = []; for (let i = 0; i <= 28; i++) { const a = -0.12 + (Math.PI + 0.24) * i / 28; lip.push([c[0] + Math.cos(a) * (B.ARCH + 0.006), low(B.AY + Math.sin(a) * (B.ARCH + 0.006))]); }
    P.both(M.rubber, Kit.ribbon(SD, lip, 0.010, 0.001));
  });

  // ---- prahy: sériové nástavce v barvě vozu s černou spodní hranou ----
  const zSF = B.WF - 0.364, zSR = B.WR + 0.364;
  const sill = function (rows, z0, z1) { return Kit.weldSoft(Kit.grid(30, rows.length, function (i, j) { const z = z0 + (z1 - z0) * i / 29, x = B.side(z, 0.27)[0]; return [x + rows[j][0], rows[j][1], z]; }, true)); };
  const SKIRT = [[0.002, 0.302], [0.009, 0.290], [0.012, 0.262], [0.010, 0.234], [0.002, 0.214]];
  P.both(paint, sill(SKIRT, zSF, zSR));
  P.both(M.trim, sill([[0.002, 0.214], [-0.012, 0.200], [-0.040, 0.188], [-0.140, 0.190]], zSF, zSR));

  // ---- bok podle změřených fotek: spáry dveří, zapuštění zadního okna, lišty, kliky, víko nádrže ----
  const DOOR = [[0.168, 1.366], [0.285, 1.332], [0.402, 1.277], [0.518, 1.216], [0.632, 1.152], [0.745, 1.080], [0.815, 1.030], [0.868, 0.988], [0.905, 0.950], [0.926, 0.910], [0.944, 0.806], [0.950, 0.663], [0.941, 0.493], [0.922, 0.400], [0.907, 0.345], [0.897, 0.292]];
  const REAR = [[-1.010, 1.404], [-1.070, 1.200], [-1.106, 1.045], [-1.130, 0.940], [-1.126, 0.890], [-1.095, 0.828], [-1.030, 0.742], [-0.960, 0.645], [-0.880, 0.530], [-0.800, 0.430], [-0.750, 0.367], [-0.708, 0.333], [-0.650, 0.315]];
  P.both(M.gap, Kit.ribbon(SD, DOOR, 0.0044, 0.0014), Kit.ribbon(SD, REAR, 0.0044, 0.0014),
    Kit.ribbon(SD, [[-0.251, 1.398], [-0.188, 1.187], [-0.150, 1.010], [-0.130, 0.900], [-0.110, 0.736], [-0.100, 0.624], [-0.103, 0.483], [-0.118, 0.308]], 0.0044, 0.0014),
    Kit.ribbon(SD, [[-0.650, 0.315], [-0.118, 0.306], [0.394, 0.297], [0.980, 0.290]], 0.0056, 0.0014));
  P.both(M.gapSoft, Kit.ribbon(SD, [[-1.010, 1.404], [-0.600, 1.410], [-0.251, 1.400], [0.050, 1.386], [0.168, 1.366]], 0.0032, 0.0014),
    Kit.ribbon(SD, [[-1.880, 1.030], [-1.930, 1.050], [-1.948, 1.087], [-1.928, 1.136], [-1.863, 1.197], [-1.727, 1.288], [-1.615, 1.348], [-1.499, 1.376], [-1.265, 1.396], [-1.010, 1.404]], 0.0034, 0.0014));
  // ochranné lišty: pás se sraženými hranami, vpředu níž než vzadu, přerušený spárou dveří
  [[0.918, -0.096], [-0.108, -0.846]].forEach(function (r) {
    const mid = function (z) { return 0.5245 + (z - 0.90) * -0.0222; };
    P.both(paint, Kit.grid(18, 6, function (i, j) { const e = [-0.0215, -0.0205, -0.0160, 0.0160, 0.0205, 0.0215][j], z = r[0] + (r[1] - r[0]) * i / 17 - (i === 17 && r[1] < -0.5 ? e * 0.3 : 0), q = SD(z, mid(z) + e, [0, 0.011, 0.016, 0.016, 0.011, 0][j] * (i === 0 || i === 17 ? 0.15 : 1)); return [q[0], q[1], q[2]]; }, false));
    P.both(M.gapSoft, Kit.ribbon(SD, line([r[0], mid(r[0]) - 0.0235], [r[1], mid(r[1]) - 0.0235], 12), 0.0045, 0.0012));
  });
  P.both(paint, bead(SD, line([0.890, 0.331], [-0.110, 0.353], 14).concat(line([-0.110, 0.353], [-0.660, 0.369], 8).slice(1)), 0.0034));
  // kliky: kulatá miska a madlo v barvě vozu
  [[0.013, 0.842], [-0.968, 0.866]].forEach(function (c) {
    const z = c[0], y = c[1], dish = []; for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2; dish.push([z + Math.cos(a) * 0.050, y + 0.004 + Math.sin(a) * 0.053]); }
    P.both(M.dish, Kit.patch(SD, dish, 0.0014, 3)); P.both(M.gapSoft, Kit.ribbon(SD, dish.slice(1, 14), 0.0040, 0.0020));
    P.both(paint, Kit.weldSoft(Kit.grid(17, 9, function (i, j) {   // madlo: uprostřed odstává, na koncích sedne na plech
      const u = -1 + i / 8, a = j / 8 * Math.PI * 2, w = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(u), 5)), 0.5), q = SD(z + u * 0.091, y + Math.sin(a) * 0.0135 * (0.35 + 0.65 * w), 0.004 + 0.022 * w + Math.cos(a) * 0.0065 * (0.3 + 0.7 * w));
      return [q[0], q[1], q[2]];
    }, true)));
    P.both(M.gap, Kit.ribbon(SD, line([z - 0.080, y - 0.016], [z - 0.046, y - 0.017], 3), 0.0050, 0.0022), Kit.ribbon(SD, line([z + 0.046, y - 0.017], [z + 0.080, y - 0.016], 3), 0.0050, 0.0022));
  });
  P.add(M.gapSoft, Kit.mirrorX(Kit.ribbon(SD, Kit.round([[-1.474, 0.851], [-1.326, 0.856], [-1.322, 0.966], [-1.478, 0.960]], 0.022), 0.0036, 0.0014, true)));   // víko nádrže vpravo vzadu

  // ---- okna: tenké černé těsnění, sloupky mezi okny jsou v barvě vozu ----
  const pane = function (surf, poly, glass, both, wide, frame) {
    const add = both ? P.both : P.add, level = both ? 2 : 3;
    add(frame || M.rubber, Kit.patch(surf, Kit.inset(poly, -(wide || 0.004)), 0.0026, level, Kit.inset(poly, 0.014)));
    add(glass, Kit.patch(surf, Kit.inset(poly, 0.006), 0.001, level));
  };
  pane(FR, W.front, M.glass, false, 0.004); pane(RR, W.rear, M.smoke, false, 0.004, M.dark); pane(SD, W.door, M.glass, true); pane(SD, W.slide, M.glass, true); pane(SD, W.back, M.smoke, true, 0.003);
  P.both(M.rubber, Kit.ribbon(SD, [[-0.905, 1.368], [-0.945, 1.190], [-0.960, 1.014]], 0.018, 0.0030));                                     // příčka v okně zadních dveří
  P.both(M.rubber, Kit.patch(SD, Kit.round([[0.560, 0.956], [0.765, 0.946], [0.797, 0.954], [0.800, 0.992], [0.690, 1.076]], 0.010), 0.0040, 3));   // trojúhelník u zrcátka

  // ---- vnější zrcátka: kryt v barvě vozu, černý spodek a rameno, pruh blikače ----
  const wm = Kit.wingMirror(), shift = function (g) {
    g.translate(-0.93, -1.005, -0.50); g.scale(0.97, 1.28, 1.36); g.translate(0.898, 1.044, 0.585);
    const a = g.attributes.position; for (let i = 0; i < a.count; i++) { const d = Math.max(0, a.getX(i) - 0.865); if (a.getY(i) > 1.03) a.setY(i, a.getY(i) - 3.0 * d * d); }   // horní hrana k boku klesá
    return g;
  };
  const level = function (g, y0, y1) { const a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, Math.max(y0, Math.min(y1, a.getY(i)))); return g; };
  const shellM = shift(wm.shell);
  P.both(paint, level(shellM.clone(), 1.001, 2)); P.both(M.gloss, level(shellM.clone(), 0, 1.001), shift(wm.bezel)); P.both(M.lampBack, shift(wm.amber));
  P.both(M.trim, Kit.weldSoft(Kit.tube([[0.735, 0.975, 0.730], [0.775, 0.990, 0.705], [0.830, 1.000, 0.650]], 0.026, 12, 10)));
  P.add(M.mirror, shift(wm.glass(0, 1, 1)), Kit.mirrorX(shift(Kit.mirrorX(wm.glass(0, 1, -1)))));

  // ---- čelo: kryt pod sklem, stěrače ----
  const base = function (x) { return 0.990 - 0.012 * Math.pow(Math.abs(x) / 0.69, 1.6); };
  P.add(M.rubber, Kit.patch(FR, line([-0.690, 0], [0.690, 0], 24).map(function (q) { return [q[0], base(q[0]) + 0.016]; }).concat(line([0.690, 0], [-0.690, 0], 24).map(function (q) { return [q[0], base(q[0]) - 0.006]; })), 0.0040, 3));
  [[0.500, -0.030], [-0.090, -0.610]].forEach(function (w) {
    const a = FR(w[0], base(w[0]) + 0.002, 0.014), m = FR((w[0] + w[1]) / 2, base((w[0] + w[1]) / 2) + 0.030, 0.018), e = FR(w[1], base(w[1]) + 0.036, 0.012);
    P.add(M.trim, Kit.tube([a, m, e], 0.0050, 14, 6), Kit.at(new THREE.CylinderGeometry(0.012, 0.015, 0.022, 12), a[0], a[1] - 0.004, a[2], 0.9));
    P.add(M.rubber, Kit.tube([0.02, 0.35, 0.7, 1.0].map(function (t) { const x = w[0] + (w[1] - w[0]) * t; return FR(x, base(x) + 0.024 + 0.014 * t, 0.007); }), 0.0045, 18, 5));
  });
  P.both(M.trim, (function () { const q = TP(0.27, 1.215, 0.005); return Kit.at(Kit.rbox(0.030, 0.010, 0.018, 0.004), q[0], q[1], q[2]); })());
  // spára kapoty: od rohu čelního skla obloukem k vnitřnímu rohu světla a pod maskou; dva prolisy se sbíhají ke znaku
  const HOOD = [[0.931, 0.938], [0.815, 0.907], [0.695, 0.873], [0.590, 0.838], [0.523, 0.805], [0.489, 0.777], [0.4700, 0.757]];
  P.both(M.gap, Kit.ribbon(WP, HOOD, 0.0042, 0.0014), Kit.ribbon(WP, [[0.414, 0.605], [0.385, 0.597], [0.352, 0.5895], [0.280, 0.5790], [0.150, 0.5700], [0, 0.5680]], 0.0070, 0.0014));
  P.both(paint, bead(TP, [[0.117, 1.255], [0.104, 1.500], [0.094, 1.790], [0.086, 1.960], [0.078, 2.075]], 0.0045));
  P.both(M.gap, Kit.ribbon(WP, [[1.165, 0.628], [1.020, 0.630], [0.872, 0.6330]], 0.0036, 0.0014));   // spára mezi blatníkem a nárazníkem

  // ---- přední světla: kreslené odrazné plochy, projektor s tmavou čočkou, vnitřní odrazka oddělená obloukem, čiré krytí ----
  const loop = function (poly, a, b) { return Kit.grid(poly.length + 1, 2, function (i, j) { return WP(poly[i % poly.length][0], poly[i % poly.length][1], j ? b : a); }, false); };
  P.both(M.lampWall, loop(W.lamp, -0.001, -0.026));
  P.both(M.lampMap, Kit.patch(WP, W.lamp, -0.025, 3));
  { const q = WP(0.692, 0.706, -0.019), n = dir(q[3] * 0.55, q[4] * 0.55, q[5]);
    P.both(M.gloss, turned([[0.046, -0.014], [0.061, -0.006], [0.0590, 0.009], [0.052, 0.013]], q, n, 40)); P.both(M.chrome, turned([[0.0365, 0.008], [0.0405, 0.019], [0.0475, 0.018], [0.053, 0.011]], q, n, 40));
    P.both(M.proj, turned([[0, 0.022], [0.014, 0.020], [0.027, 0.015], [0.038, 0.007]], q, n, 34)); }
  P.both(M.chrome, Kit.tube([[0.606, 0.752], [0.594, 0.735], [0.574, 0.708], [0.560, 0.684], [0.547, 0.660], [0.538, 0.636], [0.535, 0.622]].map(function (c) { const q = WP(c[0], c[1], -0.018); return [q[0], q[1], q[2]]; }), 0.0042, 24, 6));
  P.both(M.lens, Kit.patch(WP, Kit.inset(W.lamp, -0.001), 0.0030, 3)); P.both(M.rubber, Kit.ribbon(WP, W.lamp, 0.0056, 0.0036, true));
  P.both(M.gapSoft, Kit.ribbon(WP, [[0.675, 0.601], [0.671, 0.590], [0.662, 0.5785], [0.640, 0.5680], [0.606, 0.5660], [0.572, 0.5660]], 0.0036, 0.0014));   // krytka ostřikovače světel

  // ---- maska: chromový rám (nahoře široká lišta s výstupkem pro znak), svislé lamely, znak bez značky a nápis RS ----
  const ring = [[[0, 0.573], [0, 0.596]], [[0.150, 0.575], [0.150, 0.597]], [[0.280, 0.584], [0.250, 0.601]], [[0.335, 0.590], [0.308, 0.607]], [[0.353, 0.597], [0.326, 0.615]], [[0.369, 0.641], [0.345, 0.650]], [[0.383, 0.681], [0.361, 0.686]], [[0.397, 0.734], [0.381, 0.724]], [[0.401, 0.757], [0.3875, 0.738]], [[0.395, 0.768], [0.381, 0.7445]], [[0.340, 0.776], [0.335, 0.7445]], [[0.220, 0.781], [0.220, 0.7445]], [[0.125, 0.786], [0.125, 0.7445]], [[0.096, 0.790], [0.097, 0.741]], [[0.073, 0.799], [0.072, 0.728]], [[0.036, 0.8035], [0.036, 0.712]], [[0, 0.804], [0, 0.708]]];
  const hoop = ring.concat(ring.slice(1, -1).reverse().map(function (r) { return r.map(function (q) { return [-q[0], q[1]]; }); }));
  const fine = []; hoop.forEach(function (r, i) { const n = hoop[(i + 1) % hoop.length], m = Math.max(1, Math.ceil(Math.hypot(n[0][0] - r[0][0], n[0][1] - r[0][1]) / 0.03)); for (let k = 0; k < m; k++) fine.push([0, 1].map(function (e) { return [0, 1].map(function (d) { return r[e][d] + (n[e][d] - r[e][d]) * k / m; }); })); });
  const PROF = [[0, -0.001], [0.06, 0.008], [0.22, 0.014], [0.50, 0.014], [0.80, 0.009], [0.97, 0.003], [1, -0.022]];
  P.add(M.chrome, Kit.weldSoft(Kit.grid(fine.length + 1, PROF.length, function (i, j) { const r = fine[i % fine.length], t = PROF[j][0], q = WP(r[0][0] + (r[1][0] - r[0][0]) * t, r[0][1] + (r[1][1] - r[0][1]) * t, PROF[j][1]); return [q[0], q[1], q[2]]; }, false)));
  P.add(M.dark, Kit.patch(WP, Kit.inset(W.grille, -0.002), -0.046, 2));
  for (let i = -8; i <= 8; i++) {
    const at = function (t, off) { const q = WP(i * (0.0367 + 0.0047 * t), 0.594 + (0.748 - 0.594) * t, off); return [q[0], q[1], q[2]]; };
    P.add(M.gloss, Kit.grid(5, 2, function (k, j) { return at(k / 4, j ? -0.046 : -0.014); }, false));
    P.add(M.slat, Kit.tube([at(0, -0.014), at(0.5, -0.011), at(1, -0.014)], 0.0042, 8, 6));
  }
  { const q = WP(0, 0.744, 0.012), n = dir(0, q[4], q[5]), c = [q[0], q[1], q[2]];
    P.add(M.chrome, turned([[0.041, 0.010], [0.045, 0.012], [0.049, 0.007], [0.050, -0.020]], c, n, 40), turned([[0, 0.0125], [0.024, 0.0115], [0.027, 0.0095]], c, n, 32)); P.add(M.gloss, turned([[0.026, 0.0095], [0.042, 0.0095]], c, n, 40)); }
  const text = function (w, h, draw) { return deco(Kit.canvasTex(w, h, function (g) { g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g, w, h); }), 0.3); };
  M.rs = text(256, 128, function (g, w, h) {
    g.font = 'italic 900 100px Arial, Helvetica, sans-serif'; g.lineJoin = 'round';
    g.lineWidth = 14; g.strokeStyle = '#08090a'; g.strokeText('RS', w / 2 - 4, h / 2 + 4); g.fillStyle = '#d9dee3'; g.fillText('RS', w / 2 - 4, h / 2 + 4);
  });
  P.add(M.rs, Kit.patch(WP, rect(0.214, 0.300, 0.606, 0.649), -0.003, 2));

  // ---- přední nárazník: sání s plástvemi, štěrbina s žebry, kapsy s pruhem LED a mlhovkou ----
  const recess = function (mat, poly, depth, both) {
    const add = both ? P.both : P.add;
    add(mat, Kit.patch(WP, Kit.inset(poly, -0.004), -depth, 2));
    add(M.trim, Kit.grid(poly.length + 1, 2, function (i, j) { const q = poly[i % poly.length]; return WP(q[0], q[1], j ? -depth - 0.002 : 0); }, false));
  };
  recess(M.mesh, W.mouth, 0.042, false); recess(M.mesh, W.fog, 0.034, true);
  P.add(M.dark, Kit.patch(WP, line([-0.571, 0.2570], [0.571, 0.2570], 40).concat(line([0.543, 0.2745], [-0.543, 0.2745], 40)), 0.0026, 3));
  [-0.3725, -0.186, 0, 0.186, 0.3725].forEach(function (s) { P.add(paint, Kit.ribbon(WP, [[s, 0.2550], [s, 0.2765]], 0.0050, 0.0040)); });
  for (let k = 0; k < 5; k++) { const a = k / 5, b = (k + 0.996) / 5, at = function (t, top) { const l = top ? 0.5725 : 0.5900; return [l + (0.831 - l) * t, top ? 0.4530 : 0.4205]; }; P.both(M.drl, Kit.patch(WP, [at(a, 0), at(b, 0), at(b, 1), at(a, 1)], -0.003, 2)); }
  P.both(M.trim, Kit.grid(13, 2, function (i, j) { const q = WP(0.590 + 0.241 * i / 12, 0.4200, j ? -0.034 : -0.003); return [q[0], q[1], q[2]]; }, false));
  { const q = WP(0.733, 0.366, -0.020), n = dir(q[3] * 0.6, 0, q[5]);
    P.both(M.gloss, turned([[0.049, -0.014], [0.050, 0.004], [0.044, 0.010], [0.036, 0.006]], q, n, 34)); P.both(M.lampBack, turned([[0, -0.020], [0.020, -0.017], [0.031, -0.006], [0.037, 0.006]], q, n, 30)); P.both(M.lens, turned([[0, 0.014], [0.021, 0.012], [0.037, 0.006]], q, n, 30)); }
  const plan = function (surf, s, y, off) { const q = surf(s, y, off); return [q[0], q[2]]; };
  // spodek: bílé lízátko, pod ním zapuštěný tmavý kryt; v rozích nárazník sahá o kousek níž
  const lipF = B.arcOfZ(0.25, B.WF + 0.363), edgeY = function (s) { const t = Math.max(0, Math.min(1, (Math.abs(s) - 0.50) / 0.10)); return 0.243 - 0.020 * t * t * (3 - 2 * t); };
  P.add(paint, Kit.weldSoft(Kit.grid(73, 5, function (i, j) { const s = -lipF + 2 * lipF * i / 72, e = edgeY(s), y = [0.2565, 0.252, 0.246, e, e - 0.002][j], q = plan(WP, s, 0.252, [0, 0.008, 0.010, 0.006, -0.020][j] * (Math.abs(s) > lipF - 0.05 ? 0.3 : 1)); return [q[0], y, q[1]]; }, false)));
  P.add(M.tray, Kit.grid(73, 3, function (i, j) { const s = -lipF + 2 * lipF * i / 72, q = plan(WP, s, 0.240, [0.003, 0.003, -0.160][j]); return [q[0], [edgeY(s), 0.188, 0.188][j], q[1]]; }, false));
  const plateZ = B.front(0, 0.5035)[2];
  M.plate = std(0xffffff, 0.45, 0, { map: makePlateTexture('5Z9 2009') });
  P.add(M.trim, Kit.at(Kit.rbox(0.528, 0.116, 0.014, 0.005), 0, 0.5035, plateZ + 0.006)); P.add(M.plate, Kit.at(new THREE.PlaneGeometry(0.518, 0.108), 0, 0.5035, plateZ + 0.0138));

  // ---- střecha: černé podélníky, anténa ----
  const railY = function (z) { return B.roofY(0.515, z) + 0.040; };
  const rail = [0.180, 0.085, -0.020, -0.250, -0.600, -0.960, -1.230, -1.360, -1.440, -1.500].map(function (z, i) { return [0.515 - (i > 6 ? 0.006 * (i - 6) : 0), i === 0 || i === 9 ? B.roofY(0.510, z) + 0.002 : i === 1 || i === 8 ? B.roofY(0.512, z) + 0.024 : railY(z), z]; });
  P.both(M.rail, Kit.tube(rail, 0.0150, 60, 10));
  P.both(M.rail, Kit.at(Kit.rbox(0.026, 0.036, 0.100, 0.010), 0.515, B.roofY(0.515, -0.62) + 0.018, -0.62));
  { const y = B.roofY(0, -1.40); P.add(M.trim, Kit.at(Kit.rbox(0.042, 0.026, 0.085, 0.010), 0, y + 0.010, -1.40), Kit.at(new THREE.CylinderGeometry(0.0022, 0.0040, 0.420, 8), 0, y + 0.192, -1.535, -0.66)); }

  // ---- hrana střechy nad zadním oknem se třetím brzdovým světlem ----
  const spoilX = 0.560;
  P.add(paint, Kit.weldSoft(Kit.grid(33, 7, function (i, j) {
    const x = -spoilX + 2 * spoilX * i / 32, k = Math.pow(Math.abs(x) / spoilX, 2.4), a = B.roofY(Math.min(Math.abs(x), 0.535), -1.42), e = 1.402 - 0.040 * k, zt = -1.735 + 0.030 * k;
    const q = [[-1.420, a - 0.003], [-1.530, a + (e - a) * 0.30], [-1.650, a + (e - a) * 0.72], [zt, e], [zt + 0.004, e - 0.034], [zt + 0.060, e - 0.040], [-1.500, e - 0.034]][j];
    return [x, q[1], q[0]];
  }, true)));
  P.add(M.tail, Kit.grid(13, 2, function (i, j) { const x = -0.160 + 0.320 * i / 12, k = Math.pow(Math.abs(x) / spoilX, 2.4); return [x, 1.402 - 0.040 * k - (j ? 0.031 : 0.003), -1.739 + 0.030 * k + (j ? 0.004 : 0)]; }, true));

  // ---- záď: páté dveře až k nárazníku, vodorovná hrana, prohlubeň se značkou, znak, nápis RS, stěrač ----
  P.both(M.gap, Kit.ribbon(RR, [[0.638, 1.022], [0.627, 1.005], [0.614, 0.880], [0.604, 0.732], [0.603, 0.692]], 0.0050, 0.0016));
  P.add(M.gap, Kit.ribbon(RR, [[0.603, 0.694], [0.600, 0.640], [0.592, 0.608], [0.575, 0.601], [0, 0.600], [-0.575, 0.601], [-0.592, 0.608], [-0.600, 0.640], [-0.603, 0.694]], 0.0050, 0.0150));
  P.both(M.gapSoft, Kit.ribbon(RR, [[0.345, 0.890], [0.480, 0.886], [0.606, 0.876]], 0.0045, 0.0016));
  const well = Kit.round([[-0.312, 0.752], [0.312, 0.752], [0.342, 0.888], [-0.342, 0.888]], 0.012);
  M.paintShade = paint.clone(); M.paintShade.color.copy(lin(0xc9ced3)); M.paintShade.envMapIntensity = 0.45; M.dish.color.copy(lin(0xc4c9ce)); M.dish.envMapIntensity = 0.45;
  P.add(M.paintShade, Kit.patch(RR, well, 0.0020, 3));
  P.add(paint, bead(RR, [].concat(well, [well[0]]), 0.0060, 0.0005));
  P.add(M.gap, Kit.ribbon(RR, [[-0.338, 0.884], [0.338, 0.884]], 0.014, 0.0030));
  const pz = B.rear(0, 0.825)[2];
  P.add(M.trim, Kit.at(Kit.rbox(0.528, 0.116, 0.008, 0.003), 0, 0.822, pz - 0.0060)); P.add(M.plate, Kit.at(new THREE.PlaneGeometry(0.518, 0.108), 0, 0.822, pz - 0.0110, 0, Math.PI, 0));
  P.both(M.lamp, Kit.at(new THREE.BoxGeometry(0.044, 0.004, 0.008), 0.175, 0.885, B.rear(0.175, 0.885)[2] - 0.006));
  { const q = RR(0, 0.974, 0.001), n = dir(q[3], q[4], q[5]), c = [q[0], q[1], q[2]]; P.add(M.chrome, turned([[0.030, 0.006], [0.034, 0.008], [0.038, 0.004], [0.039, 0]], c, n, 32)); P.add(M.gloss, turned([[0, 0.0066], [0.031, 0.0062]], c, n, 32)); }
  P.add(M.rs, flip(Kit.patch(RR, rect(0.455, 0.545, 0.912, 0.957), 0.0024, 2), true, false));
  { const a = RR(-0.080, 1.068, 0.010);   // stěrač v klidové poloze podél spodní hrany okna
    P.add(M.trim, Kit.tube([a, RR(0.070, 1.090, 0.022), RR(0.220, 1.092, 0.012)], 0.0052, 12, 6), Kit.at(new THREE.CylinderGeometry(0.016, 0.020, 0.024, 16), a[0], a[1], a[2] - 0.003, Math.PI / 2));
    P.add(M.rubber, Kit.tube([RR(-0.020, 1.090, 0.006), RR(0.200, 1.096, 0.006), RR(0.420, 1.098, 0.006)], 0.0042, 14, 5)); }

  // ---- zadní světla: vysoká, k boku se svažující, červená s čirým polem uvnitř ----
  const tl = Kit.round([[0.606, 0.732], [0.613, 0.877], [0.625, 1.012], [0.648, 1.020], [0.766, 0.983], [0.836, 0.956], [0.856, 0.932], [0.880, 0.850], [0.912, 0.729], [0.775, 0.728]], 0.010);
  const clear = Kit.round([[0.628, 0.812], [0.632, 0.917], [0.736, 0.917], [0.762, 0.895], [0.777, 0.835], [0.767, 0.812]], 0.010);
  P.both(M.rubber, Kit.patch(WR, Kit.inset(tl, -0.005), 0.0030, 3, Kit.inset(tl, 0.006)));
  P.both(M.tail, Kit.patch(WR, tl, 0.0100, 3), Kit.grid(tl.length + 1, 2, function (i, j) { const e = tl[i % tl.length]; return WR(e[0], e[1], j ? 0.0100 : 0.001); }, true));
  P.both(M.reverse, Kit.patch(WR, clear, 0.0135, 3));
  P.both(M.steel, Kit.ribbon(WR, [[0.632, 0.846], [0.772, 0.846]], 0.0035, 0.0146), Kit.ribbon(WR, [[0.634, 0.880], [0.766, 0.880]], 0.0035, 0.0146));
  P.both(M.reflex, Kit.ribbon(WR, [[0.620, 0.790], [0.886, 0.790]], 0.0030, 0.0118), Kit.ribbon(WR, [[0.788, 0.800], [0.788, 0.945]], 0.0030, 0.0118));

  // ---- zadní nárazník: pod dveřmi vystoupí, vodorovná hrana pod odrazkami, spodek podjíždí; vlevo výřez pro výfuk ----
  P.add(paint, B.bumper([[0.690, -0.003], [0.684, 0.001], [0.665, 0.006], [0.620, 0.011], [0.580, 0.017], [0.545, 0.020], [0.470, 0.020], [0.428, 0.021], [0.416, 0.023], [0.404, 0.018], [0.360, 0.008], [0.330, 0.000], [0.318, -0.006]], true, 72, null, function (s) {   // na boku se přimkne k blatníku
    const t = Math.max(0, Math.min(1, (s - 0.90) / 0.34));
    return 1 - 0.80 * t * t * (3 - 2 * t);
  }));
  P.both(M.gap, Kit.ribbon(WR, [[0.604, 0.692], [0.800, 0.690], [0.931, 0.683], [1.300, 0.664], [1.370, 0.661]], 0.0040, 0.0034));
  P.both(M.reflex, Kit.patch(WR, Kit.round([[0.420, 0.422], [0.436, 0.452], [0.882, 0.445], [0.908, 0.418]], 0.006), 0.0262, 3));
  const sB = B.arcAll(0.23) - B.arcOfZ(0.23, B.WR - 0.363), belly = function (s) {   // spodní hrana laku: od středu k podběhu klesá
    const a = Math.abs(s), y = a < 0.30 ? 0.283 : 0.283 - 0.056 * (a - 0.30) / (sB - 0.30), t = s > 0 ? Math.max(0, Math.min(1, (s - 0.235) / 0.07)) * Math.max(0, Math.min(1, (0.600 - s) / 0.07)) : 0;
    return y + (0.350 - y) * t * t * (3 - 2 * t);
  };
  P.add(M.rubber, Kit.grid(97, 4, function (i, j) { const s = -sB + 2 * sB * i / 96, y = belly(s) + (0.196 - belly(s)) * j / 3, q = WR(s, y, 0.0105 - 0.004 * j / 3); return [q[0], q[1], q[2]]; }, true));
  const EY = 0.302, tips = [0.372, 0.474], zt = B.rear(0.42, 0.34)[2] - 0.012;
  tips.forEach(function (x) {
    P.add(M.chrome, Kit.at(new THREE.CylinderGeometry(0.043, 0.043, 0.150, 30, 1, true), x, EY, zt + 0.030, -Math.PI / 2), Kit.at(new THREE.TorusGeometry(0.0415, 0.0042, 8, 30), x, EY, zt - 0.044));
    P.add(M.dark, Kit.at(new THREE.CylinderGeometry(0.038, 0.038, 0.140, 26, 1, true), x, EY, zt + 0.030, -Math.PI / 2), Kit.at(new THREE.CircleGeometry(0.039, 24), x, EY, zt + 0.060, 0, Math.PI, 0));
  });
  P.add(M.steel, Kit.tube([[0.20, 0.235, 0.8], [0.22, 0.232, -0.8], [0.30, 0.240, -1.6], [0.42, 0.275, -1.92], [0.42, EY, zt + 0.09]], 0.030, 30, 12), Kit.at(new THREE.CylinderGeometry(0.085, 0.085, 0.46, 20), 0.26, 0.268, -1.70, Math.PI / 2));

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
  M.rustGate = deco(rustTex(77, 1.2, 10), 0.75); M.rustSill = deco(rustTex(1931, 1.5, 13), 0.75); M.rustFront = deco(rustTex(4057, 1.5, 12), 0.75); M.rustRear = deco(rustTex(9113, 1.5, 10), 0.75);
  P.add(M.rustGate, flip(Kit.patch(RR, rect(-0.570, 0.570, 0.604, 0.678), 0.0150, 2), true, false));
  const rustSill = sill([[0.0035, 0.301], [0.0105, 0.290], [0.0135, 0.262], [0.0115, 0.234], [0.0035, 0.213]], zSF, zSR), ru = rustSill.attributes.uv, rp = rustSill.attributes.position;
  for (let i = 0; i < ru.count; i++) ru.setXY(i, (rp.getZ(i) - zSR) / (zSF - zSR), Math.max(0, Math.min(1, (rp.getY(i) - 0.210) / 0.092)));
  P.both(M.rustSill, rustSill);
  // spodní hrany dveří: pás nad spárou, v rozích dveří se přizpůsobí jejich tvaru
  const hem = function (z0, z1, y0, y1) { return Kit.grid(25, 5, function (i, j) { const z = z0 + (z1 - z0) * i / 24, q = SD(z, y0 + (y1 - y0) * i / 24 + 0.062 * j / 4, 0.0022); return [q[0], q[1], q[2]]; }, false); };
  P.both(M.rustFront, hem(0.886, -0.108, 0.2955, 0.3085)); P.both(M.rustRear, hem(-0.126, -0.690, 0.3085, 0.3180));

  // ---- vnitřek za skly: deska, sedadla se světlými opěradly, kryt zavazadel, řidič v civilu ----
  P.add(M.dark, Kit.at(new THREE.BoxGeometry(1.46, 0.02, 2.80), 0, 0.40, -0.38), Kit.at(Kit.rbox(1.34, 0.16, 0.44, 0.06), 0, 0.890, 0.700), Kit.at(new THREE.BoxGeometry(1.26, 0.02, 0.20), 0, 0.950, 0.950));
  P.both(M.dark, Kit.grid(15, 3, function (i, j) { const z = 0.80 - 2.60 * i / 14, y = [0.40, 0.84, 0.935][j]; return [B.side(z, y)[0] - 0.085, y, z]; }, true));
  P.add(M.seat, Kit.at(Kit.rbox(1.30, 0.024, 0.560, 0.010), 0, 0.975, -1.620), Kit.at(new THREE.BoxGeometry(1.16, 0.56, 0.03), 0, 0.68, -2.075));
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
  [[B.WF, true], [B.WR, false]].forEach(function (z) { [1, -1].forEach(function (s) { list.push([s, TR, z[0], z[1], hub, calliper, true]); }); });
  const wheels = Kit.wheels(root, B.WY, list, M.tire, M.calliper);
  return {
    root: root, cabin: cabin, wheels: wheels, tailMats: [M.tail], reverseMat: M.reverse, setInside: Kit.insideSwitch([body, cabin], extra, wheels), paint: paint, bodyGeo: lowerGeo, mats: M,
    exhaust: [{ x: tips[1], y: EY, z: zt - 0.05 }], skin: [cabin, body].concat(extra),
    axle: { front: B.WF, rear: B.WR, track: TR, radius: B.WY }, drop: 0, lamps: { x: 0.62, y: 0.70, z: 2.10 }, shadow: [2.45, 5.35],
    frontDrive: true, stock: true, view: { mirror: [0, 1.2, -2.38] }
  };
}
