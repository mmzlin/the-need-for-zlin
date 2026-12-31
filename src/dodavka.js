// Model dodávky ročníku 2000 v závodní úpravě: šedomodrá metalíza se stříbrným spodkem, okna dokola, šikmé čelo,
// lemy blatníků, předkřídlo, čtyři přídavná světla na střeše, křídlo nad zadními dveřmi, tlustý výfuk dieselu a čísla 20.
// Tvar dává dodavkabody.js. Skutečné značky a znaky výrobce na autě nejsou, nápisy jsou vlastní.
const DODAVKA_NUMBER = '20';

function dodavkaWheel(M, w) {   // w = šířka pneumatiky; osa kola je x, +x ven
  const P = Kit.Parts(), h = w / 2, R = 0.330, X = new THREE.Vector3(1, 0, 0), O = [0, 0, 0];
  const lathe = function (pts, seg) { return Kit.turned(pts, O, X, seg || 40); };
  const side = [[0.232, h - 0.014], [0.244, h + 0.001], [0.268, h + 0.007], [0.298, h + 0.002], [0.319, h - 0.013], [R, h - 0.034]];
  const tread = [[R, 0.060], [R - 0.007, 0.057], [R - 0.007, 0.046], [R, 0.043], [R, 0.010], [R - 0.007, 0.007], [R - 0.007, -0.007], [R, -0.010], [R, -0.043], [R - 0.007, -0.046], [R - 0.007, -0.057], [R, -0.060]];
  P.add(M.tire, Kit.weldSoft(lathe(side.map(function (p) { return [p[0], -p[1]]; }).concat(tread.slice().reverse()).concat(side.slice().reverse()), 44)));
  const ring = new THREE.RingGeometry(0.244, 0.302, 48, 1), uv = ring.attributes.uv, sp = ring.attributes.position;
  for (let i = 0; i < uv.count; i++) { const a = Math.atan2(sp.getY(i), sp.getX(i)), r = Math.hypot(sp.getX(i), sp.getY(i)); uv.setXY(i, 0.5 + r / 0.62 * Math.cos(a), 0.5 + r / 0.62 * Math.sin(a)); }
  P.add(M.sidewall, Kit.at(ring, h + 0.0085, 0, 0, 0, Math.PI / 2, 0));
  // bílý ráfek s hlubokým límcem a černou hranou
  const f = h - 0.012;
  P.add(M.alloy, Kit.weldSoft(lathe([[0.196, f - 0.066], [0.202, f - 0.038], [0.209, f - 0.006], [0.218, f + 0.009], [0.229, f + 0.012], [0.235, f + 0.005], [0.233, f - 0.006]], 48)));
  P.add(M.dark, lathe([[0.196, f - 0.066], [0.194, -h + 0.02]], 32), lathe([[0.194, -h + 0.02], [0.196, f - 0.066]], 32));
  // dvanáct štíhlých paprsků po dvojicích
  const face = f - 0.034;
  for (let k = 0; k < 12; k++) {
    const N = 7, pos = [], idx = [], lean = (k % 2 ? 1 : -1) * 0.060;
    for (let i = 0; i <= N; i++) {
      const t = i / N, r = 0.050 + 0.152 * t, c = 0.0092 - 0.0014 * Math.sin(t * Math.PI) + 0.0075 * Math.pow(t, 6) + 0.004 * Math.pow(1 - t, 4), x = face + 0.030 * Math.pow(1 - t, 1.5) - 0.016 * t * t, a = lean * (1 - 1.6 * t), ca = Math.cos(a), sa = Math.sin(a);
      [[-c, x - 0.006], [-c * 0.5, x], [c * 0.5, x], [c, x - 0.006], [c * 0.85, x - 0.034], [-c * 0.85, x - 0.034]].forEach(function (q) { pos.push(q[1], r * ca - q[0] * sa, q[0] * ca + r * sa); });
      if (i < N) for (let j = 0; j < 6; j++) { const p = i * 6 + j, q = i * 6 + (j + 1) % 6; idx.push(p, p + 6, q, q, p + 6, q + 6); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2));
    g.setIndex(idx);
    g.rotateX(k / 12 * Math.PI * 2);
    P.add(M.alloy, Kit.weldSoft(g));
  }
  P.add(M.alloy, Kit.weldSoft(lathe([[0.068, face - 0.030], [0.067, face + 0.016], [0.058, face + 0.028], [0.034, face + 0.030]], 32)));
  P.add(M.trim, Kit.weldSoft(lathe([[0.034, face + 0.026], [0.033, face + 0.040], [0.027, face + 0.047], [0, face + 0.049]], 24)));
  for (let k = 0; k < 5; k++) { const a = (k + 0.5) / 5 * Math.PI * 2; P.add(M.steel, Kit.at(new THREE.CylinderGeometry(0.0085, 0.0085, 0.030, 6), face + 0.036, Math.cos(a) * 0.051, Math.sin(a) * 0.051, 0, 0, -Math.PI / 2)); }
  P.add(M.dark, Kit.at(new THREE.CylinderGeometry(0.003, 0.003, 0.026, 6), f + 0.002, 0.198, 0.03, 0, 0, -Math.PI / 2));
  // velký vrtaný kotouč
  const d = face - 0.066;
  P.add(M.rotor, Kit.at(new THREE.CircleGeometry(0.166, 44), d, 0, 0, 0, Math.PI / 2, 0));
  P.add(M.steel, Kit.at(new THREE.CylinderGeometry(0.166, 0.166, 0.028, 44, 1, true), d - 0.015, 0, 0, 0, 0, Math.PI / 2));
  return { parts: P, disc: d };
}

function makeDodavka(envMap) {
  const env = envMap || null, B = DodavkaBody, lin = Kit.lin, W = B.WIN;
  const root = new THREE.Group();
  root.rotation.order = 'YXZ';
  const std = function (hex, rough, metal, more) {
    return new THREE.MeshStandardMaterial(Object.assign({ color: lin(hex), roughness: rough, metalness: metal, envMap: env, envMapIntensity: 0.8 }, more || {}));
  };
  const deco = function (map, rough) { return std(0xffffff, rough || 0.4, 0, { map: map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); };
  const flat = function (hex) { return std(hex, 0.34, 0, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, envMapIntensity: 0.6 }); };
  // metalíza: kovový základ pod čirým lakem, v odrazu světlejší než ve stínu
  const metallic = function (hex, metal, rough) { return new THREE.MeshPhysicalMaterial({ color: lin(hex), metalness: metal, roughness: rough, clearcoat: 1, clearcoatRoughness: 0.05, envMap: env, envMapIntensity: 1.0, side: THREE.DoubleSide }); };
  const paint = metallic(0x7f9db8, 0.68, 0.36), silver = metallic(0xb4b9be, 0.6, 0.44);
  const M = {
    paintPlain: paint, silver: silver,
    gloss: std(0x0a0b0c, 0.14, 0.1, { side: THREE.DoubleSide }), trim: std(0x17181a, 0.62, 0), rubber: std(0x0e0f10, 0.6, 0, { side: THREE.DoubleSide, envMapIntensity: 0.4 }),
    flare: std(0x121315, 0.5, 0.05, { side: THREE.DoubleSide }), dark: std(0x070708, 0.9, 0, { envMapIntensity: 0.15, side: THREE.DoubleSide }), gap: new THREE.MeshBasicMaterial({ color: lin(0x0a1220) }),
    chrome: std(0xe6e9ec, 0.09, 1, { envMapIntensity: 1.2, side: THREE.DoubleSide }), steel: std(0x9aa0a6, 0.32, 0.9, { side: THREE.DoubleSide }), alloy: std(0xf0f0ec, 0.32, 0.05, { side: THREE.DoubleSide, envMapIntensity: 0.6 }),
    tire: new THREE.MeshLambertMaterial({ color: lin(0x232326) }),
    glass: std(0x10181c, 0.04, 0, { transparent: true, opacity: 0.34, envMapIntensity: 1.0, depthWrite: false }),
    smoke: std(0x0b1014, 0.04, 0, { transparent: true, opacity: 0.62, envMapIntensity: 1.1, depthWrite: false }),
    lens: std(0xeef4f7, 0.05, 0, { transparent: true, opacity: 0.20, envMapIntensity: 1.5, depthWrite: false, side: THREE.DoubleSide }),
    lampIn: std(0x8b9298, 0.34, 0.8, { side: THREE.DoubleSide, envMapIntensity: 0.9 }), bowl: std(0xf4f6f7, 0.12, 1, { envMapIntensity: 1.1, side: THREE.DoubleSide, emissive: lin(0xfff2d8), emissiveIntensity: 0.14 }),
    lamp: std(0xfff6e0, 0.15, 0.1, { emissive: lin(0xffeec4), emissiveIntensity: 1.6, side: THREE.DoubleSide }), yellow: std(0xf6c21c, 0.12, 0, { emissive: lin(0xd29400), emissiveIntensity: 0.6, side: THREE.DoubleSide }),
    amber: std(0xff8a1a, 0.22, 0, { emissive: lin(0xc25400), emissiveIntensity: 0.5, side: THREE.DoubleSide }), tail: std(0xa01014, 0.2, 0, { emissive: lin(0x3a0606), emissiveIntensity: 1.6, side: THREE.DoubleSide }),
    reverse: std(0xc9ccce, 0.2, 0.1, { emissive: lin(0xfff4e0), emissiveIntensity: 0.35 }), mirror: std(0xcfe0ea, 0.03, 1, { envMapIntensity: 1.2 }),
    mesh: std(0xffffff, 0.55, 0.3, { map: Kit.canvasTex(64, 74, function (g) {   // plástev masky
      g.fillStyle = '#030304'; g.fillRect(0, 0, 64, 74); g.strokeStyle = '#4b5055'; g.lineWidth = 7;
      [[0, 0], [64, 0], [32, 37], [0, 74], [64, 74], [32, -37], [32, 111]].forEach(function (c) { g.beginPath(); for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI * 2 + Math.PI / 6; g[k ? 'lineTo' : 'moveTo'](c[0] + Math.cos(a) * 21.5, c[1] + Math.sin(a) * 25); } g.stroke(); });
    }, 26, 4) }),
    cooler: std(0xffffff, 0.45, 0.6, { map: Kit.canvasTex(64, 64, function (g) { g.fillStyle = '#a4a9ad'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#4a4e52'; g.fillRect(0, 0, 64, 26); g.strokeStyle = '#7f8488'; g.lineWidth = 3; for (let x = 4; x < 64; x += 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 4, 26); g.stroke(); } }, 14, 5) }),
    rotor: std(0xffffff, 0.34, 0.7, { map: Kit.canvasTex(256, 256, function (g) {
      g.fillStyle = '#83878c'; g.fillRect(0, 0, 256, 256);
      for (let r = 60; r < 128; r += 3) { g.strokeStyle = r % 2 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)'; g.beginPath(); g.arc(128, 128, r, 0, 7); g.stroke(); }
      g.strokeStyle = '#1b1c1e'; g.lineWidth = 5;
      for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2; g.beginPath(); g.moveTo(128 + Math.cos(a) * 70, 128 + Math.sin(a) * 70); g.lineTo(128 + Math.cos(a + 0.34) * 122, 128 + Math.sin(a + 0.34) * 122); g.stroke(); }
      g.fillStyle = '#4a4d51'; g.beginPath(); g.arc(128, 128, 56, 0, 7); g.fill();
    }) }),
    sidewall: new THREE.MeshLambertMaterial({ map: Kit.canvasTex(512, 512, function (g) {
      g.fillStyle = '#1f1f22'; g.fillRect(0, 0, 512, 512);
      g.strokeStyle = '#2c2c2e'; g.lineWidth = 3; [206, 246].forEach(function (r) { g.beginPath(); g.arc(256, 256, r, 0, 7); g.stroke(); });
      g.fillStyle = '#ffc413'; g.font = 'bold 27px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      ['ZLÍN DIESEL', 'CARGO RACING'].forEach(function (t, q) { for (let i = 0; i < t.length; i++) { g.save(); g.translate(256, 256); g.rotate(q * Math.PI + (i - (t.length - 1) / 2) * 0.104); g.fillText(t[i], 0, -226); g.restore(); } });
    }) }),
    calliper: std(0xffc413, 0.35, 0.05, { side: THREE.DoubleSide }), white: flat(0xf3f4f2), accent: flat(0xffb60a), raceRed: std(0xd01f26, 0.45, 0), strap: std(0xffc413, 0.7, 0, { side: THREE.DoubleSide }),
    cloth: std(0x26282c, 0.9, 0), belt: std(0x1f55a8, 0.8, 0), suit: std(0x23314f, 0.9, 0), helmet: std(0xf3f3ef, 0.2, 0), cage: std(0xe6e8ea, 0.4, 0.1), burnt: std(0x51639c, 0.25, 0.9, { side: THREE.DoubleSide }), box: std(0xb3202a, 0.5, 0.1)
  };
  const P = Kit.Parts(), SD = B.onSide, FR = B.onFront, RR = B.onRear, WP = B.onWrap, WR = B.onWrapR, TP = B.onTop, flip = Kit.flip, turned = Kit.turned;
  const dir = function (x, y, z) { return new THREE.Vector3(x, y, z).normalize(); };
  const rect = function (x0, x1, y0, y1) { return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; };
  const circle = function (x, y, rx, ry) { const c = []; for (let k = 0; k < 44; k++) { const a = k / 44 * Math.PI * 2; c.push([x + Math.cos(a) * rx, y + Math.sin(a) * (ry || rx)]); } return c; };
  const text = function (w, h, draw) { return deco(Kit.canvasTex(w, h, function (g) { g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g, w, h); }), 0.4); };
  const low = function (y) { return Math.max(0.271, y); };

  // ---- karoserie: modrá skořepina, stříbrný spodek ----
  const upperGeo = B.upperGeometry(), lowerGeo = B.lowerGeometry();
  const cabin = new THREE.Mesh(upperGeo, paint), body = new THREE.Mesh(lowerGeo, silver);
  cabin.castShadow = body.castShadow = true;
  root.add(cabin, body);

  // podlaha, podběhy, přepážka za chladičem
  P.add(M.dark, Kit.at(new THREE.BoxGeometry(1.84, 0.02, 2.00), 0, 0.285, 0.045), Kit.at(new THREE.BoxGeometry(1.24, 0.02, 4.50), 0, 0.283, 0), Kit.at(new THREE.BoxGeometry(1.50, 0.58, 0.02), 0, 0.58, 1.98), Kit.at(new THREE.BoxGeometry(1.2, 0.03, 0.72), 0, 0.93, 1.66));
  [[B.WF, 1], [B.WR, -1]].forEach(function (c) {
    const tub = function (rev) { return Kit.grid(30, 2, function (i, j) { const a = -0.22 + (Math.PI + 0.44) * i / 29, y = B.AY + Math.sin(a) * B.ARCH, z = c[0] + Math.cos(a) * B.ARCH; return [j ? B.side(z, low(y))[0] - 0.004 : 0.60, y, z]; }, rev); };
    P.both(M.dark, tub(false), Kit.at(new THREE.CircleGeometry(B.ARCH + 0.01, 30), 0.602, B.AY, c[0], 0, Math.PI / 2, 0));
  });
  // dělicí linka mezi modrou a stříbrnou, na bocích s gumovou lištou
  const zR = B.WR + 0.315, zF = B.WF - 0.315;
  P.both(M.rubber, Kit.ribbon(SD, [[zF, B.CREASE + 0.004], [zR, B.CREASE + 0.004]], 0.026, 0.006), Kit.ribbon(SD, [[zF, B.CREASE + 0.004], [zR, B.CREASE + 0.004]], 0.012, 0.011));

  // ---- lemy blatníků s nýty ----
  [B.WF, B.WR].forEach(function (zc) {
    const N = 34, a0 = -0.21, a1 = Math.PI + 0.21, prof = [[-0.012, -0.030], [-0.010, 0.050], [0.014, 0.060], [0.048, 0.040], [0.078, 0.008], [0.080, -0.006]];
    P.both(M.flare, Kit.weldSoft(Kit.grid(N + 1, prof.length, function (i, j) {
      const a = a0 + (a1 - a0) * i / N, r = B.ARCH + prof[j][0], y = B.AY + Math.sin(a) * r, z = zc + Math.cos(a) * r;
      return [B.side(z, low(y))[0] + prof[j][1], y, z];
    }, true)));
    for (let k = 0; k <= 9; k++) {
      const a = 0.10 + (Math.PI - 0.20) * k / 9, r = B.ARCH + 0.058, y = B.AY + Math.sin(a) * r, z = zc + Math.cos(a) * r;
      P.both(M.steel, Kit.at(new THREE.SphereGeometry(0.0085, 8, 6), B.side(z, low(y))[0] + 0.031, y, z, 0, 0, 0, 0.5, 1, 1));
    }
  });
  // prahy s hranou a zástěrky
  const sill = function (rows) { return Kit.weldSoft(Kit.grid(22, rows.length, function (i, j) { const z = B.WF - 0.47 + (B.WR + 0.47 - (B.WF - 0.47)) * i / 21, x = B.side(z, 0.29)[0]; return [x + rows[j][0], rows[j][1], z]; }, true)); };
  P.both(M.flare, sill([[0.006, 0.345], [0.030, 0.332], [0.040, 0.235], [0.066, 0.214], [0.070, 0.200], [-0.10, 0.198]]));
  P.both(M.accent, sill([[0.0408, 0.246], [0.0422, 0.234]]));
  [B.WF - 0.452, B.WR - 0.452].forEach(function (z) { P.both(M.strap, Kit.at(Kit.rbox(0.25, 0.30, 0.008, 0.003), 0.865, 0.225, z, 0.08)); });

  // ---- spáry dveří ----
  const front = [[1.430, 1.150], [1.428, 1.000], [1.405, 0.880], [1.300, 0.812], [1.160, 0.710], [1.060, 0.560], [1.022, 0.420], [1.018, 0.345]];
  P.both(M.gap, Kit.ribbon(SD, front, 0.0062, 0.0018), Kit.ribbon(SD, [[0.332, 0.345], [0.332, 1.900]], 0.0062, 0.0018), Kit.ribbon(SD, [[0.332, 1.900], [0.838, 1.892]], 0.0055, 0.0018), Kit.ribbon(SD, [[1.018, 0.345], [-0.905, 0.345]], 0.0052, 0.0018));
  P.both(M.gap, Kit.ribbon(SD, [[-0.918, 1.902], [-0.918, 0.700]], 0.0055, 0.0018));
  P.add(M.gap, Kit.mirrorX(Kit.ribbon(SD, [[0.300, 0.345], [0.300, 1.900], [-0.918, 1.902]], 0.0055, 0.0018)));   // posuvné dveře jsou vpravo
  P.add(M.rubber, Kit.mirrorX(Kit.ribbon(SD, [[-0.940, 1.236], [-2.120, 1.236]], 0.022, 0.004))); P.add(M.gap, Kit.mirrorX(Kit.ribbon(SD, [[-0.940, 1.236], [-2.115, 1.236]], 0.007, 0.006)));
  // svislé černé kliky
  const handle = function (z, y, both) {
    const q = SD(z, y, 0), c = Kit.patch(SD, Kit.round(rect(z - 0.026, z + 0.026, y - 0.064, y + 0.064), 0.018), 0.003, 2), g = Kit.at(Kit.rbox(0.020, 0.104, 0.024, 0.009), q[0] + 0.014, y, z);
    if (both) { P.both(M.rubber, c); P.both(M.trim, g); } else { P.add(M.rubber, Kit.mirrorX(c)); P.add(M.trim, Kit.mirrorX(g)); }
  };
  handle(0.425, 1.095, true); handle(0.215, 1.095, false);
  const lock = SD(0.425, 0.985, 0.002); P.both(M.steel, Kit.at(new THREE.CylinderGeometry(0.012, 0.012, 0.006, 16), lock[0], lock[1], lock[2], 0, 0, Math.PI / 2));

  // ---- okna ----
  const pane = function (surf, poly, glass, both, wide) {   // boky jsou skoro rovné, stačí jim hrubší síť
    const add = both ? P.both : P.add, level = both ? 1 : 2;
    add(M.rubber, Kit.patch(surf, Kit.inset(poly, -(wide || 0.018)), 0.0038, level, Kit.inset(poly, 0.016)));
    add(glass, Kit.patch(surf, Kit.inset(poly, 0.008), 0.001, level));
  };
  pane(FR, W.front, M.glass, false, 0.026); pane(RR, W.rear, M.smoke, false, 0.030); pane(SD, W.door, M.glass, true); pane(SD, W.slide, M.smoke, true); pane(SD, W.back, M.smoke, true, 0.022);
  P.both(M.rubber, Kit.ribbon(SD, [[0.872, 1.226], [0.872, 1.830]], 0.026, 0.0045));   // sloupek větračky
  P.both(M.rubber, Kit.ribbon(SD, Kit.round(rect(-0.290, -0.020, 1.300, 1.838), 0.03), 0.014, 0.0050, true), Kit.ribbon(SD, [[-0.155, 1.300], [-0.155, 1.838]], 0.012, 0.0050));   // posuvné okénko
  // plastový trojúhelník se zrcátkem a oranžovým blikačem
  P.both(M.rubber, Kit.patch(SD, Kit.round([[1.255, 1.182], [1.350, 1.120], [1.600, 1.128], [1.648, 1.170], [1.600, 1.262], [1.365, 1.262], [1.300, 1.200]], 0.03), 0.0050, 3));
  const am = SD(1.560, 1.172, 0.006); P.both(M.amber, Kit.at(new THREE.SphereGeometry(1, 16, 10), am[0], am[1], am[2], 0, 0.25, 0, 0.012, 0.017, 0.021));
  // černý kryt pod čelním sklem s mřížkami
  const cowl = []; [-0.800, -0.62, -0.36, 0, 0.36, 0.62, 0.800].forEach(function (x) { cowl.push([x, 1.404 - 0.158 * Math.pow(Math.abs(x) / 0.82, 2.1)]); });
  const cowlLow = cowl.slice().reverse().map(function (p) { return [p[0] * 1.012, p[1] - 0.070]; });
  P.add(M.rubber, Kit.patch(FR, cowl.concat(cowlLow), 0.0034, 3));
  P.both(M.mesh, Kit.patch(FR, [[0.20, 1.330], [0.50, 1.298], [0.51, 1.330], [0.20, 1.362]], 0.0050, 2));
  // stěrače
  [[0.560, -0.020], [-0.130, -0.690]].forEach(function (w) {
    const base = function (x) { return 1.414 - 0.118 * Math.pow(Math.abs(x) / 0.82, 2.1); };
    const a = FR(w[0], base(w[0]) - 0.030, 0.018), m = FR((w[0] + w[1]) / 2, base((w[0] + w[1]) / 2) + 0.020, 0.024), e = FR(w[1], base(w[1]) + 0.036, 0.014);
    P.add(M.trim, Kit.tube([a, m, e], 0.0062, 14, 6), Kit.at(new THREE.CylinderGeometry(0.014, 0.017, 0.030, 12), a[0], a[1] - 0.004, a[2], 0.7));
    P.add(M.rubber, Kit.tube([0.02, 0.35, 0.7, 1.0].map(function (t) { const x = w[0] + (w[1] - w[0]) * t; return FR(x, base(x) + 0.030, 0.007); }), 0.0050, 18, 5));
  });
  M.strip = text(1024, 96, function (g, w, h) {
    g.fillStyle = 'rgba(13,33,74,0.98)'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffc413'; g.fillRect(0, h - 9, w, 9);
    g.fillStyle = '#f4f6f5'; g.font = 'italic 900 66px Arial, Helvetica, sans-serif';
    'ZLÍN'.split('').forEach(function (c, i) { g.fillText(c, w / 2 + (i - 1.5) * 150, h / 2 + 1); });
  });
  P.add(M.strip, Kit.patch(FR, [[-0.742, 1.782], [-0.722, 1.836], [-0.66, 1.862], [-0.30, 1.878], [0, 1.882], [0.30, 1.878], [0.66, 1.862], [0.722, 1.836], [0.742, 1.782], [0.36, 1.806], [0, 1.812], [-0.36, 1.806]], 0.0030, 3));

  // ---- kapota ----
  P.both(M.gap, Kit.ribbon(FR, [[0.452, 0.945], [0.600, 1.085], [0.720, 1.196], [0.790, 1.258]], 0.0062, 0.0018)); P.add(M.gap, Kit.ribbon(FR, [[-0.452, 0.945], [-0.22, 0.934], [0, 0.931], [0.22, 0.934], [0.452, 0.945]], 0.0062, 0.0018));
  [[0.430, 0.985], [0.700, 1.225]].forEach(function (q) {   // rychloupínáky
    const c = FR(q[0], q[1], 0.002), n = dir(c[3], c[4], c[5]);
    P.both(M.steel, turned([[0, 0.004], [0.020, 0.003], [0.022, 0]], c, n, 18)); P.both(M.raceRed, turned([[0, 0.010], [0.008, 0.009], [0.009, 0]], c, n, 10));
  });
  const vent = Kit.round([[0.150, 1.215], [0.370, 1.200], [0.352, 1.270], [0.150, 1.285]], 0.012);   // výdechy chladiče turba
  P.both(M.gloss, Kit.patch(FR, vent, 0.0026, 2)); for (let k = 0; k < 4; k++) P.both(M.flare, Kit.ribbon(FR, [[0.162, 1.227 + k * 0.0155], [0.352, 1.214 + k * 0.0155]], 0.009, 0.011));

  // ---- přední světla: šedá mísa, dvě parabolky, oranžový blikač, čiré sklo ----
  const lampIn = Kit.inset(W.lamp, 0.004), loop = function (poly, a, b) { return Kit.grid(poly.length + 1, 2, function (i, j) { return WP(poly[i % poly.length][0], poly[i % poly.length][1], j ? b : a); }, false); };
  P.both(M.lampIn, Kit.patch(WP, lampIn, -0.094, 2), loop(W.lamp, -0.001, -0.096));
  [[0.572, 0.838, 0.064], [0.735, 0.846, 0.066]].forEach(function (c) {
    const q = WP(c[0], c[1], -0.034), n = dir(0.10, 0.02, 1), r = c[2] / 0.064;
    P.both(M.bowl, turned([[0.004, -0.036], [0.028, -0.031], [0.048, -0.014], [0.060, 0.012], [0.0635, 0.020]].map(function (p) { return [p[0] * r, p[1]]; }), q, n, 34));
    P.both(M.chrome, turned([[0.060 * r, 0.018], [0.066 * r, 0.022], [0.069 * r, 0.014]], q, n, 34)); P.both(M.lamp, turned([[0, 0.006], [0.015, 0.002], [0.018, -0.010], [0.012, -0.032]], q, n, 18));
  });
  P.both(M.amber, Kit.patch(WP, Kit.round([[0.846, 0.775], [0.858, 0.925], [0.965, 0.938], [1.000, 0.915], [0.965, 0.800], [0.918, 0.772]], 0.018), -0.020, 2));
  P.both(M.lens, Kit.patch(WP, Kit.inset(W.lamp, -0.002), 0.0035, 3)); P.both(M.rubber, Kit.ribbon(WP, W.lamp, 0.009, 0.0045, true));

  // ---- maska a přední nárazník ----
  P.add(M.mesh, Kit.patch(WP, Kit.inset(W.grille, -0.004), -0.034, 2));
  P.add(paint, Kit.grid(W.grille.length + 1, 2, function (i, j) { const q = W.grille[i % W.grille.length]; return WP(q[0], q[1], j ? -0.036 : 0); }, false));
  P.add(M.rubber, Kit.ribbon(WP, W.grille, 0.010, 0.0022, true));
  P.add(M.accent, Kit.ribbon(WP, [[-0.392, 0.800], [0.392, 0.800]], 0.008, -0.026));
  const mouth = rect(-0.10, 0.520, 0.345, 0.470), fog = rect(0.640, 0.800, 0.345, 0.470);
  P.add(silver, B.bumper([[0.704, 0.000], [0.702, 0.020], [0.688, 0.035], [0.640, 0.041], [0.566, 0.043], [0.556, 0.034], [0.546, 0.043], [0.470, 0.046], [0.428, 0.046], [0.386, 0.044], [0.345, 0.040], [0.296, 0.022], [0.272, -0.030]], false, 64, [mouth, fog]));
  const lip = function (poly) { return Kit.ribbon(WP, poly, 0.020, 0.0475, true); };
  P.add(M.rubber, lip(Kit.round(rect(-0.520, 0.520, 0.345, 0.470), 0.02))); P.both(M.rubber, lip(Kit.round(fog, 0.02)));
  P.add(M.dark, Kit.patch(WP, rect(-0.54, 0.54, 0.335, 0.480), -0.045, 2)); P.both(M.dark, Kit.patch(WP, rect(0.62, 0.82, 0.335, 0.480), -0.030, 2));
  P.add(M.cooler, Kit.at(new THREE.PlaneGeometry(0.82, 0.118), 0, 0.408, 2.366)); P.add(M.steel, Kit.at(Kit.rbox(0.05, 0.128, 0.05, 0.014), 0.435, 0.408, 2.345), Kit.at(Kit.rbox(0.05, 0.128, 0.05, 0.014), -0.435, 0.408, 2.345));
  { const q = WP(0.720, 0.408, 0.010), n = dir(0.30, 0, 1); P.both(M.chrome, turned([[0, -0.030], [0.036, -0.024], [0.052, 0.004], [0.057, 0.016], [0.053, 0.021]], q, n, 30)); P.both(M.yellow, turned([[0, 0.026], [0.030, 0.023], [0.052, 0.014]], q, n, 28)); }
  M.nose = text(1024, 96, function (g, w, h) { g.fillStyle = '#12305f'; g.font = 'italic 900 74px Arial, Helvetica, sans-serif'; g.fillText('2.0 TURBO DIESEL', w / 2, h / 2 + 4, w - 20); });
  P.add(M.nose, Kit.patch(WP, rect(-0.350, 0.350, 0.583, 0.650), 0.0445, 2));
  P.both(M.steel, Kit.at(new THREE.SphereGeometry(0.010, 10, 8), 0.448, 0.640, WP(0.448, 0.640, 0.045)[2]), Kit.at(new THREE.SphereGeometry(0.010, 10, 8), 0.448, 0.590, WP(0.448, 0.590, 0.045)[2]));
  { const q = WP(-0.590, 0.408, 0.030); P.add(M.raceRed, Kit.tube([[q[0] - 0.016, q[1], q[2] - 0.03], [q[0] - 0.020, q[1] - 0.004, q[2] + 0.055], [q[0], q[1] - 0.010, q[2] + 0.080], [q[0] + 0.020, q[1] - 0.004, q[2] + 0.055], [q[0] + 0.016, q[1], q[2] - 0.03]], 0.0095, 26, 8)); }

  // ---- předkřídlo se vzpěrami ----
  const sE = B.arcOfZ(0.36, B.WF + 0.455), NL = 60;
  const plan = function (s, off) { const q = WP(s, 0.36, off); return [q[0], q[2]]; };
  P.add(M.flare, Kit.weldSoft(Kit.grid(NL + 1, 4, function (i, j) { const s = -sE + 2 * sE * i / NL, q = plan(s, [0.018, 0.030, 0.052, 0.054][j]); return [q[0], [0.300, 0.262, 0.216, 0.196][j], q[1]]; }, false)));
  P.add(M.gloss, Kit.weldSoft(Kit.grid(NL + 1, 5, function (i, j) { const s = -sE + 2 * sE * i / NL, w = 0.150 * (0.55 + 0.45 * Math.pow(1 - Math.abs(s) / sE, 0.5)), q = plan(s, [-0.06, w - 0.004, w, w - 0.004, -0.06][j]); return [q[0], [0.202, 0.202, 0.196, 0.187, 0.187][j], q[1]]; }, true)));
  P.add(M.accent, Kit.weldSoft(Kit.grid(NL + 1, 2, function (i, j) { const s = -sE + 2 * sE * i / NL, w = 0.150 * (0.55 + 0.45 * Math.pow(1 - Math.abs(s) / sE, 0.5)), q = plan(s, w + 0.0008); return [q[0], j ? 0.188 : 0.201, q[1]]; }, true)));
  [0.24, 0.62].forEach(function (s) { const a = WP(s, 0.318, 0.038), b = plan(s, 0.112); P.both(M.steel, Kit.tube([[a[0], a[1], a[2]], [(a[0] + b[0]) / 2, (a[1] + 0.202) / 2, (a[2] + b[1]) / 2], [b[0], 0.202, b[1]]], 0.0058, 6, 8)); });

  // ---- vnější zrcátka: vysoká, černá, na dvou ramenech ----
  const mc = [1.130, 1.330, 1.330];
  const shell = Kit.weldSoft(Kit.grid(14, 37, function (i, j) {
    const t = i / 13, a = j / 36 * Math.PI * 2, k = Math.pow(Math.max(0, 1 - Math.pow(t, 2.6)), 0.5), q = function (v, e) { return Math.sign(v) * Math.pow(Math.abs(v), e); };
    return [mc[0] + q(Math.cos(a), 0.45) * 0.094 * k, mc[1] + q(Math.sin(a), 0.45) * 0.152 * k, mc[2] - 0.045 + 0.150 * t];
  }, false));
  P.both(M.trim, shell, Kit.strut([[0.925, 1.215, 1.405], [0.985, 1.222, 1.385], [1.055, 1.245, 1.345]], function (t) { return 0.150 - 0.075 * t; }, function (t) { return 0.075 - 0.020 * t; }, 14, 17));
  P.both(M.rubber, Kit.at(Kit.rbox(0.184, 0.300, 0.012, 0.005), mc[0], mc[1], mc[2] - 0.046));
  P.both(M.mirror, Kit.at(new THREE.PlaneGeometry(0.160, 0.186), mc[0], mc[1] + 0.045, mc[2] - 0.0525, 0, Math.PI, 0), Kit.at(new THREE.PlaneGeometry(0.160, 0.068), mc[0], mc[1] - 0.100, mc[2] - 0.0525, 0, Math.PI, 0));

  // ---- střecha: prolisy, světelná rampa, nasávání, anténa ----
  const bead = function (surf, l, r) { return Kit.tube(l.map(function (p) { const q = surf(p[0], p[1], r * 0.1); return [q[0], q[1], q[2]]; }), r, l.length * 3, 6); };
  const along = function (x, z0, z1, n) { const l = []; for (let i = 0; i <= n; i++) l.push([x, z0 + (z1 - z0) * i / n]); return l; };
  P.add(paint, bead(TP, along(0, 0.10, -1.86, 10), 0.0085)); P.both(paint, bead(TP, along(0.180, 0.10, -1.86, 10), 0.0085), bead(TP, along(0.560, 0.30, -1.92, 10), 0.0085));
  P.both(paint, bead(SD, along(0, 0.92, -2.15, 14).map(function (p) { return [p[1], 1.897]; }), 0.0095));   // okapnička
  const bar = 2.052, bz = 0.700;
  P.add(M.gloss, Kit.tube([[-0.70, bar - 0.085, bz - 0.02], [-0.60, bar - 0.070, bz], [0, bar - 0.062, bz + 0.02], [0.60, bar - 0.070, bz], [0.70, bar - 0.085, bz - 0.02]], 0.015, 40, 10));
  [0.40, 0.68].forEach(function (x) { const t = B.roofY(x, bz - 0.02); P.both(M.trim, Kit.at(new THREE.CylinderGeometry(0.013, 0.020, bar - 0.070 - t + 0.012, 12), x, (bar - 0.070 + t) / 2, bz - 0.008), Kit.at(Kit.rbox(0.05, 0.010, 0.07, 0.004), x, t + 0.006, bz - 0.01)); });
  [0.145, 0.445].forEach(function (x) {
    const c = [x, bar + 0.012, bz + 0.050 - 0.03 * x], n = dir(0.03, -0.03, 1);
    P.both(M.gloss, turned([[0, -0.092], [0.044, -0.082], [0.082, -0.040], [0.097, 0.008], [0.099, 0.020]], c, n, 36)); P.both(M.chrome, turned([[0.099, 0.018], [0.101, 0.026], [0.095, 0.030], [0.089, 0.024]], c, n, 36));
    P.both(M.yellow, turned([[0, 0.038], [0.045, 0.034], [0.090, 0.022]], c, n, 34)); P.both(M.trim, Kit.at(Kit.rbox(0.030, 0.062, 0.040, 0.008), x, bar - 0.074, bz + 0.012));
  });
  const scoop = -0.18;
  P.add(M.gloss, Kit.weldSoft(Kit.grid(14, 15, function (i, j) {
    const t = i / 13, a = j / 14 * Math.PI, w = 0.170 * (1 - 0.30 * t), h = 0.090 * (1 - Math.pow(t, 1.7)), c = Math.cos(a), x = Math.sign(c) * Math.pow(Math.abs(c), 0.45) * w, z = scoop + 0.05 - 0.42 * t;
    return [x, B.roofY(Math.abs(x), z) - 0.004 + Math.pow(Math.sin(a), 0.45) * h, z];
  }, true)));
  P.add(M.dark, Kit.at(new THREE.PlaneGeometry(0.30, 0.070), 0, B.roofY(0, scoop) + 0.040, scoop + 0.034)); P.add(M.trim, Kit.at(new THREE.BoxGeometry(0.008, 0.074, 0.02), 0, B.roofY(0, scoop) + 0.040, scoop + 0.040));
  P.add(M.trim, Kit.at(new THREE.CylinderGeometry(0.0018, 0.0032, 0.46, 6), -0.60, B.roofY(0.6, 0.42) + 0.19, 0.28, -0.62), Kit.at(new THREE.CylinderGeometry(0.012, 0.016, 0.026, 12), -0.60, B.roofY(0.6, 0.42) + 0.010, 0.42));

  // ---- křídlo nad zadními dveřmi ----
  const wy = 2.082, wz = -2.030, span = 0.800;
  P.add(M.gloss, RaceKit.plane(span, 0.300, 0.036, 0.026, wy, wz, 0.12, 0), RaceKit.plane(span, 0.110, 0.017, 0.012, wy + 0.070, wz - 0.285, 0.50, 0));
  P.add(M.accent, Kit.at(new THREE.BoxGeometry(span * 2, 0.014, 0.005), 0, wy + 0.133, wz - 0.386));
  P.both(M.flare, Kit.extrudeX(Kit.round([[wz + 0.050, wy + 0.055], [wz - 0.412, wy + 0.170], [wz - 0.425, wy - 0.075], [wz - 0.300, wy - 0.130], [wz - 0.010, wy - 0.085]], 0.035), span, span + 0.013, 0.003));
  [0.420].forEach(function (x) {
    const f = TP(x, -1.96, 0), g = TP(x, -2.12, 0);
    P.both(M.steel, Kit.strut([[x, f[1] - 0.012, f[2]], [x, (f[1] + wy) / 2, f[2] - 0.035], [x, wy - 0.012, wz - 0.120]], function (t) { return 0.130 - 0.040 * t; }, function () { return 0.014; }, 14, 15)); P.both(M.gloss, Kit.at(Kit.rbox(0.055, 0.010, 0.170, 0.004), x, (f[1] + g[1]) / 2 + 0.003, -2.03, -0.12));
  });
  M.wingText = text(1024, 128, function (g, w, h) { g.fillStyle = '#f4f6f5'; g.font = 'italic 900 100px Arial, Helvetica, sans-serif'; g.fillText('the need for zlin', w / 2, h / 2 + 4, w - 20); });
  P.add(M.wingText, Kit.grid(9, 3, function (i, j) { const x = 0.50 - 1.0 * i / 8; return [x, wy + 0.0365 + 0.0085 * (1 - j) - 0.004, wz - 0.120 - 0.055 * (1 - j)]; }, false));

  // ---- záď ----
  const gate = Kit.round([[-0.782, 0.735], [0.782, 0.735], [0.790, 1.20], [0.742, 1.870], [-0.742, 1.870], [-0.790, 1.20]], 0.045);
  P.add(M.gap, Kit.ribbon(RR, gate, 0.0066, 0.0018, true));
  P.add(silver, B.bumper([[0.738, 0.000], [0.736, 0.018], [0.722, 0.031], [0.668, 0.036], [0.600, 0.037], [0.590, 0.030], [0.580, 0.037], [0.500, 0.038], [0.420, 0.036], [0.360, 0.024], [0.334, -0.010]], true, 48));
  P.add(M.rubber, Kit.at(Kit.rbox(1.20, 0.006, 0.030, 0.002), 0, 0.7405, B.rear(0, 0.72)[2] - 0.012));
  const pz = B.rear(0, 0.94)[2];
  M.plate = std(0xffffff, 0.45, 0, { map: makePlateTexture('2Z0 2000') });
  P.add(M.trim, Kit.patch(RR, Kit.round(rect(-0.300, 0.300, 0.868, 1.030), 0.020), 0.0026, 2), Kit.at(Kit.rbox(0.532, 0.122, 0.010, 0.004), 0, 0.940, pz - 0.006));
  P.add(M.plate, Kit.at(new THREE.PlaneGeometry(0.520, 0.110), 0, 0.940, pz - 0.0117, 0, Math.PI, 0)); P.add(M.trim, Kit.at(Kit.rbox(0.36, 0.030, 0.034, 0.012), 0, 1.034, pz - 0.014)); P.both(M.lamp, Kit.at(new THREE.BoxGeometry(0.05, 0.004, 0.014), 0.11, 1.018, pz - 0.018));
  // sdružená světla na rozích: červená, oranžová, čirá, červená
  const all = B.arcAll(0.9), RS = function (s, y, off) { return WR(s, y, off); };
  const TL = [[0.735, 0.842, M.tail], [0.850, 0.945, M.reverse], [0.953, 1.048, M.amber], [1.056, 1.180, M.tail]], s0 = 0.822, s1 = Math.min(all, 1.085);
  P.both(M.rubber, Kit.patch(RS, Kit.round(rect(s0 - 0.010, s1 + 0.010, 0.722, 1.193), 0.030), 0.0035, 3));
  TL.forEach(function (q) {
    P.both(q[2], Kit.patch(RS, Kit.round(rect(s0, s1, q[0], q[1]), 0.014), 0.015, 3), Kit.grid(5, 2, function (i, j) { const e = rect(s0, s1, q[0], q[1])[i % 4]; return RS(e[0], e[1], j ? 0.015 : 0.003); }, true));
    if (q[2] === M.tail) for (let k = 0; k < 3; k++) P.both(M.tail, Kit.ribbon(RS, [[s0 + 0.01, q[0] + (q[1] - q[0]) * (k + 0.5) / 3], [s1 - 0.01, q[0] + (q[1] - q[0]) * (k + 0.5) / 3]], 0.012, 0.0185));
  });
  P.add(M.tail, Kit.at(Kit.rbox(0.36, 0.022, 0.018, 0.007), 0, 1.848, B.rear(0, 1.848)[2] - 0.008));   // třetí brzdové světlo
  { const a = RR(-0.10, 1.215, 0.010), e = RR(0.36, 1.300, 0.014); P.add(M.trim, Kit.tube([a, RR(0.10, 1.262, 0.028), e], 0.0062, 12, 6), Kit.at(new THREE.CylinderGeometry(0.022, 0.026, 0.034, 16), a[0], a[1], a[2] - 0.006, Math.PI / 2)); P.add(M.rubber, Kit.tube([RR(-0.04, 1.282, 0.007), RR(0.20, 1.290, 0.007), RR(0.48, 1.296, 0.007)], 0.0050, 12, 5)); }
  { const h = RR(0.46, 1.085, 0.010); P.add(M.trim, Kit.at(Kit.rbox(0.120, 0.030, 0.024, 0.009), h[0], h[1], h[2])); }
  [1.05, 1.68].forEach(function (y) { const q = RR(0.795, y, 0.004); P.both(paint, Kit.at(Kit.rbox(0.030, 0.062, 0.026, 0.008), q[0], q[1], q[2])); });
  P.add(M.raceRed, Kit.at(new THREE.TorusGeometry(0.038, 0.0095, 8, 22), 0.46, 0.390, B.rear(0.46, 0.42)[2] - 0.055, 0, Math.PI / 2, 0));

  // ---- výfuk: jedna tlustá roura vpravo pod nárazníkem ----
  const EX = -0.560, EY = 0.268, EZ = -2.520;
  P.add(M.steel, Kit.tube([[-0.42, 0.262, 0.9], [-0.46, 0.246, -0.6], [-0.50, 0.246, -1.75], [EX, EY - 0.012, -2.20], [EX, EY - 0.004, -2.36]], 0.042, 40, 16), Kit.at(new THREE.CylinderGeometry(0.105, 0.105, 0.62, 26), -0.49, 0.262, -1.93, Math.PI / 2, 0, 0.04));
  P.add(M.chrome, Kit.at(new THREE.CylinderGeometry(0.068, 0.058, 0.190, 32, 1, true), EX, EY, -2.420, -Math.PI / 2 + 0.05), Kit.at(new THREE.TorusGeometry(0.0665, 0.0048, 8, 32), EX, EY + 0.005, EZ + 0.004, 0.05));
  P.add(M.burnt, Kit.at(new THREE.CylinderGeometry(0.0692, 0.0676, 0.036, 32, 1, true), EX, EY + 0.0035, -2.486, -Math.PI / 2 + 0.05)); P.add(M.dark, Kit.at(new THREE.CylinderGeometry(0.064, 0.054, 0.170, 28, 1, true), EX, EY, -2.420, -Math.PI / 2 + 0.05), Kit.at(new THREE.CircleGeometry(0.056, 24), EX, EY, -2.345, 0, Math.PI, 0));

  // ---- polep ----
  P.both(M.white, Kit.patch(SD, [[1.140, 0.650], [1.215, 0.742], [-1.110, 0.742], [-1.052, 0.650]], 0.0015, 1));
  P.both(M.accent, Kit.patch(SD, [[1.226, 0.756], [1.244, 0.776], [-1.138, 0.776], [-1.122, 0.756]], 0.0015, 1));
  [[M.white, -1.180, 0.150], [M.white, -1.375, 0.110], [M.accent, -1.530, 0.055]].forEach(function (q) { P.both(q[0], Kit.patch(SD, [[q[1] - 0.115, 0.892], [q[1], 1.222], [q[1] - q[2], 1.222], [q[1] - 0.115 - q[2], 0.892]], 0.0015, 2)); });
  P.both(M.white, Kit.patch(FR, [[0.340, 0.950], [0.420, 0.950], [0.668, 1.182], [0.655, 1.236], [0.628, 1.244]], 0.0015, 3)); P.both(M.accent, Kit.patch(FR, [[0.302, 0.950], [0.322, 0.950], [0.606, 1.246], [0.586, 1.248]], 0.0015, 3));
  P.both(M.white, Kit.patch(TP, rect(0.300, 0.440, -1.86, 0.560), 0.0015, 1)); P.both(M.accent, Kit.patch(TP, rect(0.460, 0.486, -1.86, 0.560), 0.0015, 1));
  P.add(M.white, Kit.patch(RR, rect(-0.772, 0.772, 0.752, 0.830), 0.0015, 3)); P.add(M.accent, Kit.patch(RR, rect(-0.772, 0.772, 0.842, 0.856), 0.0015, 3));
  M.round = deco(Kit.canvasTex(512, 512, function (g) {
    g.clearRect(0, 0, 512, 512);
    g.fillStyle = '#0d1e40'; g.beginPath(); g.arc(256, 256, 253, 0, 7); g.fill(); g.fillStyle = '#f4f6f5'; g.beginPath(); g.arc(256, 256, 239, 0, 7); g.fill();
    g.fillStyle = '#0d1420'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '900 312px Arial, Helvetica, sans-serif'; g.fillText(DODAVKA_NUMBER, 256, 276);
  }), 0.38);
  const dn = Kit.patch(SD, circle(-0.315, 0.965, 0.236), 0.0036, 1); P.add(M.round, flip(dn, true, false), flip(Kit.mirrorX(dn), true, false));
  P.add(M.round, Kit.patch(FR, circle(0, 1.090, 0.200, 0.120), 0.0036, 3), flip(Kit.patch(RR, circle(-0.545, 0.975, 0.098), 0.0036, 2), true, false));
  M.roofNo = text(512, 512, function (g) { g.fillStyle = '#f4f6f5'; g.font = 'italic 900 430px Arial, Helvetica, sans-serif'; g.fillText(DODAVKA_NUMBER, 248, 282, 500); });
  P.add(M.roofNo, flip(Kit.patch(TP, rect(-0.235, 0.235, -1.52, -0.88), 0.0036, 3), true, false));
  M.stickers = deco(Kit.canvasTex(384, 384, function (g) {   // vlastní nálepky, žádné skutečné značky
    [['TURBO DIESEL', '#ffc413', '#0d1e40'], ['JIŽNÍ SVAHY', '#f4f6f5', '#0d1e40'], ['ZLÍN 760', '#0d1e40', '#f4f6f5'], ['NAD STRÁNĚMI', '#cf1f2b', '#f4f6f5']].forEach(function (r, i) { g.fillStyle = r[1]; g.fillRect(4, 6 + i * 95, 376, 82); g.fillStyle = r[2]; g.font = '900 52px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(r[0], 192, 49 + i * 95, 350); });
  }), 0.38);
  const sk = Kit.patch(SD, rect(0.530, 0.850, 0.815, 1.130), 0.0036, 2); P.add(M.stickers, flip(sk, true, false), flip(Kit.mirrorX(sk), true, false));
  M.name = text(1024, 128, function (g, w, h) { g.fillStyle = '#12305f'; g.font = 'italic 900 104px Arial, Helvetica, sans-serif'; g.fillText('the need for zlin', w / 2, h / 2 + 4, w - 8); });
  const nm = Kit.patch(SD, rect(-0.780, 0.860, 0.385, 0.555), 0.0036, 2); P.add(M.name, flip(nm, true, false), flip(Kit.mirrorX(nm), true, false));
  M.badge = text(512, 128, function (g, w, h) { g.font = 'italic 900 112px Arial, Helvetica, sans-serif'; g.fillStyle = 'rgba(4,10,24,0.8)'; g.fillText('2.0 TD', w / 2 + 5, h / 2 + 10, w - 20); g.fillStyle = '#f1f3f5'; g.fillText('2.0 TD', w / 2, h / 2 + 4, w - 20); });
  P.add(M.badge, flip(Kit.patch(RR, rect(0.360, 0.690, 0.925, 1.008), 0.0030, 2), true, false));

  // ---- vnitřek za skly ----
  P.add(M.dark, Kit.at(new THREE.BoxGeometry(1.80, 0.02, 3.55), 0, 0.46, -0.42), Kit.at(new THREE.BoxGeometry(1.72, 0.34, 0.42), 0, 1.10, 1.32)); P.both(M.dark, Kit.at(new THREE.BoxGeometry(0.02, 0.78, 3.35), 0.915, 0.84, -0.52)); P.add(M.dark, Kit.at(new THREE.BoxGeometry(1.80, 0.70, 0.02), 0, 0.83, -2.26));
  [1, -1].forEach(function (sd) {
    const x = sd * 0.430, z = 0.13;
    P.add(M.cloth, Kit.at(Kit.rbox(0.46, 0.14, 0.50, 0.05), x, 0.84, z + 0.22), Kit.at(Kit.rbox(0.46, 0.66, 0.12, 0.05), x, 1.18, z - 0.08, -0.16), Kit.at(Kit.rbox(0.25, 0.18, 0.10, 0.04), x, 1.54, z - 0.145, -0.16), Kit.at(Kit.rbox(0.09, 0.50, 0.18, 0.035), x + 0.21, 1.18, z - 0.02, -0.16), Kit.at(Kit.rbox(0.09, 0.50, 0.18, 0.035), x - 0.21, 1.18, z - 0.02, -0.16));
    P.add(M.trim, Kit.at(Kit.rbox(0.42, 0.30, 0.44, 0.03), x, 0.62, z + 0.20)); P.add(M.belt, Kit.at(new THREE.BoxGeometry(0.042, 0.64, 0.004), x + 0.085, 1.20, z - 0.148, -0.16), Kit.at(new THREE.BoxGeometry(0.042, 0.64, 0.004), x - 0.085, 1.20, z - 0.148, -0.16));
  });
  // řidič: tmavomodrá kombinéza, bílá helma se žlutým pruhem
  const dx = 0.430, dz = 0.200;
  P.add(M.suit, Kit.at(new THREE.SphereGeometry(1, 16, 12), dx, 1.17, dz, -0.08, 0, 0, 0.20, 0.29, 0.135), Kit.tube([[dx + 0.18, 1.33, dz], [dx + 0.25, 1.17, dz + 0.24], [dx + 0.15, 1.24, 0.70]], 0.050, 14, 8), Kit.tube([[dx - 0.18, 1.33, dz], [dx - 0.25, 1.17, dz + 0.24], [dx - 0.15, 1.24, 0.70]], 0.050, 14, 8), Kit.tube([[dx + 0.10, 0.96, dz + 0.10], [dx + 0.12, 0.98, 0.62], [dx + 0.10, 0.60, 0.86]], 0.070, 14, 8), Kit.tube([[dx - 0.10, 0.96, dz + 0.10], [dx - 0.12, 0.98, 0.62], [dx - 0.10, 0.60, 0.86]], 0.070, 14, 8));
  P.add(M.helmet, Kit.at(new THREE.SphereGeometry(1, 26, 18), dx, 1.545, dz + 0.02, 0, 0, 0, 0.128, 0.142, 0.148), Kit.at(Kit.rbox(0.17, 0.085, 0.12, 0.035), dx, 1.462, dz + 0.105));
  P.add(M.accent, Kit.at(new THREE.TorusGeometry(0.1455, 0.012, 6, 28, Math.PI), dx, 1.545, dz + 0.02, 0, Math.PI / 2, 0)); P.add(M.gloss, Kit.at(new THREE.SphereGeometry(1, 24, 8, Math.PI * 0.14, Math.PI * 0.72, Math.PI * 0.36, Math.PI * 0.21), dx, 1.545, dz + 0.024, 0, 0, 0, 0.131, 0.145, 0.150));
  P.add(M.trim, Kit.at(new THREE.TorusGeometry(0.190, 0.014, 8, 32), dx, 1.255, 0.780, -0.95));
  // klec a náklad: dvě rezervní kola v popruzích, bedna s nářadím, hasicí přístroj
  P.add(M.cage, Kit.tube([[0.86, 0.48, -0.16], [0.87, 1.20, -0.16], [0.80, 1.74, -0.16], [0.62, 1.86, -0.16], [-0.62, 1.86, -0.16], [-0.80, 1.74, -0.16], [-0.87, 1.20, -0.16], [-0.86, 0.48, -0.16]], 0.022, 64, 8), Kit.tube([[0.76, 1.78, -0.16], [-0.85, 0.70, -0.16]], 0.018, 8, 8));
  P.both(M.cage, Kit.tube([[0.74, 1.82, -0.16], [0.80, 1.20, -1.30], [0.80, 0.50, -1.98]], 0.019, 26, 8), Kit.tube([[0.86, 0.52, 0.98], [0.875, 1.18, 1.02], [0.80, 1.66, 0.86], [0.72, 1.83, 0.62], [0.68, 1.86, 0.20], [0.66, 1.85, -0.16]], 0.019, 40, 8));
  [[0.36, 0.835, -1.52], [-0.34, 0.835, -1.52]].forEach(function (q) {
    P.add(M.tire, Kit.at(new THREE.TorusGeometry(0.260, 0.098, 12, 30), q[0], q[1] - 0.01, q[2], 0.16)); P.add(M.alloy, Kit.at(new THREE.RingGeometry(0.060, 0.182, 28), q[0], q[1], q[2] - 0.070, 0.16, Math.PI, 0)); P.add(M.trim, Kit.at(new THREE.CircleGeometry(0.060, 18), q[0], q[1], q[2] - 0.072, 0.16, Math.PI, 0));
    P.add(M.strap, Kit.at(new THREE.BoxGeometry(0.045, 0.72, 0.004), q[0], q[1], q[2] - 0.104, 0.16));
  });
  P.add(M.box, Kit.at(Kit.rbox(0.62, 0.24, 0.30, 0.02), 0.28, 0.60, -0.92)); P.add(M.steel, Kit.at(Kit.rbox(0.20, 0.018, 0.03, 0.006), 0.28, 0.735, -0.92)); P.add(M.raceRed, Kit.at(new THREE.CylinderGeometry(0.062, 0.062, 0.36, 18), -0.62, 0.68, -0.90));

  B.forget();
  const extra = P.build(root);
  extra.forEach(function (m) {
    if ([M.gloss, M.flare, silver, M.trim, M.steel].indexOf(m.material) >= 0) m.castShadow = true;
    if (m.material === M.glass || m.material === M.smoke || m.material === M.lens) m.renderOrder = 2;
    if (m.material === M.strip) m.renderOrder = 3;
  });

  // ---- kola ----
  const wheel = dodavkaWheel(M, 0.235), hub = new THREE.Group(), dd = wheel.disc;
  wheel.parts.build(hub);
  const calliper = Kit.weldSoft(Kit.grid(12, 9, function (i, j) {
    const a = -0.56 + 1.12 * i / 11, q = [[0.108, dd + 0.018], [0.108, dd + 0.040], [0.120, dd + 0.047], [0.166, dd + 0.047], [0.181, dd + 0.034], [0.183, dd - 0.034], [0.170, dd - 0.050], [0.112, dd - 0.050], [0.108, dd + 0.018]][j];
    return [q[1], Math.cos(a) * q[0], Math.sin(a) * q[0]];
  }, false));
  const TR = 0.878, list = [];
  [[B.WF, true], [B.WR, false]].forEach(function (z) { [1, -1].forEach(function (s) { list.push([s, TR, z[0], z[1], hub, calliper]); }); });
  const wheels = Kit.wheels(root, B.WY, list, M.tire, M.calliper);
  return {
    root: root, cabin: cabin, wheels: wheels, tailMats: [M.tail], reverseMat: M.reverse, setInside: Kit.insideSwitch([body, cabin], extra, wheels), paint: paint, bodyGeo: lowerGeo, mats: M,
    exhaust: [{ x: EX, y: EY, z: EZ }], skin: [cabin, body].concat(extra),
    axle: { front: B.WF, rear: B.WR, track: TR, radius: B.WY }, drop: 0.055, lamps: { x: 0.66, y: 0.84, z: 2.25 }, shadow: [2.75, 5.75],
    frontDrive: true, soot: true, leak: { x: 0.52, y: 0.34, z: -2.28 }, view: { back: 9.7, up: 3.45, look: 0.92, frame: [5.9, 2.75], mirror: [0, 1.5, -2.45] }
  };
}
