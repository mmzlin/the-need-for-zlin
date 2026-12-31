// Kabina dodávky ročníku 2000: vysoký posez, velké šikmé sklo, tmavá plastová deska se stříbrným středovým panelem
// a průduchy, k tomu závodní výbava: bílé budíky, plnicí tlak turba, tablet s mapou, klec, vypínače a ruční brzda u řadicí páky.
// Tvar oken a kapoty je z dodavkabody.js, společné díly kabin z Interior.kit. Souřadnice jako u vozu, x = 0 je střed.
const DodavkaInterior = (function () {
  const EYE = [0.43, 1.645, 0.16], PITCH = -0.185, DX = 0.43;
  const INK = '#12305f';

  // bílý ciferník z přelomu tisíciletí: modré číslice, červené pole, dole jednotka
  function dial(kind, max, red) {
    return Kit.canvasTex(kind === 'boost' ? 256 : 512, kind === 'boost' ? 256 : 512, function (g, W) {
      const c = W / 2, u = W / 512, sweep = 270, ang = function (v) { return (225 - v / max * sweep) * Math.PI / 180; };
      const step = { speed: 5, tach: 0.25, boost: 0.1 }[kind], big = { speed: 20, tach: 1, boost: 0.5 }[kind], every = kind === 'speed' && max > 150 ? 40 : big;
      const f = g.createRadialGradient(c, c, 20 * u, c, c, c);
      f.addColorStop(0, '#ffffff'); f.addColorStop(0.75, '#eef1f2'); f.addColorStop(1, '#c9d0d4');
      g.fillStyle = f; g.fillRect(0, 0, W, W);
      if (red) { g.strokeStyle = '#d8232a'; g.lineWidth = 24 * u; g.beginPath(); g.arc(c, c, 214 * u, -ang(red), -ang(max)); g.stroke(); }
      for (let v = 0; v <= max + 1e-6; v += step) {
        const m = Math.abs(v / big - Math.round(v / big)) < 1e-6, a = ang(v), x = Math.cos(a), y = -Math.sin(a), r = (m ? 196 : 212) * u;
        g.strokeStyle = red && v >= red - 1e-6 ? '#b3151c' : INK; g.lineWidth = (m ? 9 : 4) * u;
        g.beginPath(); g.moveTo(c + x * 232 * u, c + y * 232 * u); g.lineTo(c + x * r, c + y * r); g.stroke();
        if (!m || Math.abs(v / every - Math.round(v / every)) > 1e-6) continue;
        g.fillStyle = INK; g.font = 'bold ' + Math.round((kind === 'speed' ? 50 : 62) * u) + 'px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(kind === 'boost' ? v.toFixed(1).replace('.', ',') : String(Math.round(v)), c + x * 148 * u, c + y * 148 * u);
      }
      g.fillStyle = '#5a6a7c'; g.textAlign = 'center'; g.font = 'bold ' + Math.round(30 * u) + 'px Arial, Helvetica, sans-serif';
      g.fillText({ speed: 'km/h', tach: '×1000/min', boost: 'TURBO bar' }[kind], c, c + 116 * u);
      if (kind === 'tach') { g.fillStyle = '#e8a100'; g.fillText('DIESEL', c, c - 62 * u); }
    });
  }

  function build(o) {
    const K = Interior.kit, env = o.env || null, lin = Kit.lin, B = DodavkaBody, W = B.WIN, FR = B.onFront, SD = B.onSide, scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(62, 1, 0.04, 12);
    const std = function (hex, rough, metal, more) { return new THREE.MeshStandardMaterial(Object.assign({ color: lin(hex), roughness: rough, metalness: metal, envMap: env, envMapIntensity: 0.5 }, more || {})); };
    const M = {
      dash: std(0xffffff, 0.88, 0, { map: K.noiseTex([62, 64, 69], 26, 10), side: THREE.DoubleSide, envMapIntensity: 0.35 }), low: std(0xffffff, 0.92, 0, { map: K.noiseTex([42, 43, 47], 20, 10), side: THREE.DoubleSide, envMapIntensity: 0.3 }),
      silver: std(0xaeb4ba, 0.36, 0.55, { side: THREE.DoubleSide, envMapIntensity: 0.8 }), black: std(0x0b0c0d, 0.75, 0, { side: THREE.DoubleSide, envMapIntensity: 0.25 }), gloss: std(0x070809, 0.14, 0.1, { side: THREE.DoubleSide, envMapIntensity: 0.8 }),
      alu: std(0xb9bec3, 0.3, 0.9, { envMapIntensity: 0.9 }), chrome: std(0xe2e5e8, 0.1, 1, { envMapIntensity: 1.1, side: THREE.DoubleSide }), carbon: std(0xffffff, 0.26, 0.1, { map: Kit.carbonTex(1, 1), side: THREE.DoubleSide, envMapIntensity: 0.7 }),
      head: std(0xffffff, 0.98, 0, { map: K.noiseTex([158, 160, 162], 22, 9), side: THREE.BackSide, envMapIntensity: 0.45 }), cloth: std(0xffffff, 0.95, 0, { map: K.noiseTex([78, 102, 128], 34, 12), side: THREE.DoubleSide, envMapIntensity: 0.25 }),
      suede: std(0xffffff, 0.96, 0, { map: K.noiseTex([38, 39, 43], 36, 6), envMapIntensity: 0.2 }), blue: std(0x7f9db8, 0.34, 0.6, { envMapIntensity: 0.6, side: THREE.DoubleSide }), yellow: std(0xffb60a, 0.55, 0), red: std(0xc5141c, 0.4, 0),
      cage: std(0xe2e5e8, 0.42, 0.05, { envMapIntensity: 0.5 }), foam: std(0x1a1b1d, 0.95, 0), glove: std(0xffffff, 0.8, 0, { map: K.noiseTex([36, 40, 50], 28, 3), envMapIntensity: 0.25 }), suit: std(0x24365c, 0.9, 0, { envMapIntensity: 0.25 }),
      mirror: std(0xaebfca, 0.02, 1, { envMapIntensity: 1.2 }), needle: new THREE.MeshBasicMaterial({ color: lin(0xd8232a) }), lit: new THREE.MeshBasicMaterial({ color: lin(0x39d66b) }), warm: new THREE.MeshBasicMaterial({ color: lin(0xffb52e) })
    };
    const P = Kit.Parts();
    const put = function (m, g, x, y, z, tilt, rz) { P.add(m, Kit.at(Kit.at(g, 0, 0, 0, 0, Math.PI, 0), x, y, z, tilt || 0, 0, rz || 0)); };   // díl otočený čelem k řidiči, tilt = zaklonění
    const only = function (src, ok) {   // jen trojúhelníky, jejichž všechny vrcholy vyhoví podmínce
      const g = src.clone(), a = g.attributes.position, idx = g.index.array, out = [], pass = function (i) { return ok(a.getX(i), a.getY(i), a.getZ(i)); };
      for (let k = 0; k < idx.length; k += 3) if (pass(idx[k]) && pass(idx[k + 1]) && pass(idx[k + 2])) out.push(idx[k], idx[k + 1], idx[k + 2]);
      g.setIndex(out);
      return out.length ? g : null;
    };
    const weave = function (pts) {   // karbonová deska podle obrysu, vazba ve skutečné velikosti
      const g = new THREE.ShapeGeometry(new THREE.Shape(pts.map(function (p) { return new THREE.Vector2(p[0], p[1]); }))), u = g.attributes.uv;
      for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * 26, u.getY(i) * 26);
      return g;
    };
    const lathe = function (pts, seg) { return Kit.weldSoft(new THREE.LatheGeometry(pts.map(function (p) { return new THREE.Vector2(Math.max(0.0001, p[0]), p[1]); }), seg || 28)); };
    const knob = function (r, h) { return Kit.at(lathe([[0, h], [r * 0.86, h], [r, h * 0.8], [r * 1.04, 0]], 22), 0, 0, 0, Math.PI / 2); };

    // ---- plášť: strop se sloupky, rámy oken, vpředu kapota tak, jak je zvenku ----
    scene.add(new THREE.Mesh(only(o.cabinGeo, function (x, y, z) { return z < 1.80 && z > -1.0 && y > 1.10; }), M.head));
    o.skin.forEach(function (m) {
      const g = m.material.transparent && !m.material.polygonOffset ? null : only(m.geometry, function (x, y, z) { return z > 1.42 && y > 0.80 && y < 1.55 && Math.abs(x) < 1.0; });
      if (g) scene.add(new THREE.Mesh(g, m.material));
    });
    P.add(M.black, Kit.patch(FR, Kit.inset(W.front, -0.022), -0.006, 2, Kit.inset(W.front, 0.012)));
    P.both(M.black, Kit.patch(SD, Kit.inset(W.door, -0.020), -0.006, 2, Kit.inset(W.door, 0.012)), Kit.patch(SD, Kit.inset(W.slide, -0.020), -0.006, 1, Kit.inset(W.slide, 0.012)), Kit.ribbon(SD, [[0.872, 1.200], [0.872, 1.840]], 0.030, -0.008));
    M.shade = new THREE.MeshBasicMaterial({ color: lin(0x0a1830), transparent: true, opacity: 0.86, side: THREE.DoubleSide, depthWrite: false });   // sluneční pruh na skle
    P.add(M.shade, Kit.patch(FR, [[-0.742, 1.782], [-0.722, 1.836], [-0.66, 1.862], [-0.30, 1.878], [0, 1.882], [0.30, 1.878], [0.66, 1.862], [0.722, 1.836], [0.742, 1.782], [0.36, 1.806], [0, 1.812], [-0.36, 1.806]], -0.003, 2));
    const onGlass = function (x, up, off) { return FR(Math.max(-0.80, Math.min(0.80, x)), 1.378 + (-up - 1.378) * 0.62, off); };
    const rain = K.rainGlass({ scene: scene, mat: M.black, onGlass: onGlass, arms: [[0.66, -1.375, 0.56], [-0.04, -1.375, 0.56]], pane: Kit.patch(FR, Kit.inset(W.front, 0.010), 0.003, 1) });

    // ---- palubní deska: police až ke sklu, převis a svislá stěna ----
    const face = [[1.105, 1.345], [1.040, 1.338], [1.012, 1.318], [1.004, 1.285], [1.014, 1.220], [1.030, 1.130], [1.036, 1.050], [1.030, 0.985], [1.050, 0.930], [1.075, 0.880], [1.110, 0.800], [1.130, 0.700]];
    const fz = Kit.curve(face.map(function (p, i) { return [i, p[0]]; })), fy = Kit.curve(face.map(function (p, i) { return [i, p[1]]; }));
    const bow = function (x) { return -0.055 * Math.pow(Math.abs(x) / 0.88, 4); };
    P.add(M.dash, Kit.weldSoft(Kit.grid(45, 34, function (i, j) {
      const x = -0.88 + 1.76 * i / 44, edge = Math.min(1.66, B.front(Math.max(-0.86, Math.min(0.86, x)), 1.372)[2] - 0.030);
      if (j < 8) { const t = j / 8; return [x, 1.366 - 0.021 * t, edge + (1.105 + bow(x) - edge) * t]; }
      const t = (j - 8) / 25 * 7; return [x, fy(t), fz(t) + bow(x)];
    }, true)));
    P.add(M.low, Kit.weldSoft(Kit.grid(33, 14, function (i, j) { const x = -0.88 + 1.76 * i / 32, t = 7 + j / 13 * 4; return [x, fy(t), fz(t) + bow(x)]; }, true)), Kit.at(new THREE.BoxGeometry(1.94, 0.02, 2.6), 0, 0.47, 0.2));
    const zAt = function (y) { let a = 2, b = 11; for (let k = 0; k < 18; k++) { const m = (a + b) / 2; if (fy(m) > y) a = m; else b = m; } return fz(a); };
    const decal = function (pts, off, lv) {   // obrys přesně na stěně desky, popisek čitelný od řidiče
      const g = Kit.patch(function (x, y, d) { return [x, y, zAt(y) + bow(x) - (d || 0)]; }, pts, off, lv || 3);
      Kit.flip(g, true, false); g.computeVertexNormals();
      return g;
    };
    const line = function (poly, r) { return Kit.tube(poly.concat([poly[0]]).map(function (p) { return [p[0], p[1], zAt(p[1]) + bow(p[0]) - 0.0004]; }), r, 90, 5); };
    // spolujezdec: kryt airbagu s nápisem, schránka, madlo, odkládací police
    const bag = Kit.round([[-0.215, 1.112], [-0.700, 1.112], [-0.715, 1.290], [-0.215, 1.290]], 0.035), box = Kit.round([[-0.230, 0.912], [-0.690, 0.912], [-0.700, 1.085], [-0.230, 1.085]], 0.035);
    P.add(M.black, line(bag, 0.0022), line(box, 0.0024));
    put(M.gloss, Kit.rbox(0.105, 0.030, 0.018, 0.008), -0.460, 1.062, zAt(1.062) - 0.006, 0.05);
    M.name = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, map: Kit.canvasTex(1024, 128, function (g) { g.fillStyle = 'rgba(214,220,226,0.82)'; g.font = 'italic 900 96px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('the need for zlin', 512, 68); }) });
    P.add(M.name, decal([[-0.270, 1.170], [-0.270, 1.218], [-0.654, 1.218], [-0.654, 1.170]], 0.002, 2));
    P.add(M.black, Kit.at(Kit.rbox(0.50, 0.012, 0.150, 0.005), -0.460, 1.352, 1.230)); P.add(M.dash, Kit.at(Kit.rbox(0.54, 0.024, 0.016, 0.007), -0.460, 1.358, 1.152));   // rohož v polici
    P.both(M.silver, Kit.at(Kit.at(Kit.rbox(0.135, 0.108, 0.018, 0.008), 0, 0, 0, 0, Math.PI, 0), 0.800, 1.236, zAt(1.236) + bow(0.80) - 0.002, 0.05));   // krajní průduchy
    P.both(M.black, Kit.at(new THREE.PlaneGeometry(0.112, 0.086), 0.800, 1.236, zAt(1.236) + bow(0.80) - 0.0118, 0, Math.PI, 0));
    for (let k = 0; k < 5; k++) P.both(M.dash, Kit.at(Kit.rbox(0.110, 0.006, 0.016, 0.002), 0.800, 1.202 + k * 0.017, zAt(1.236) + bow(0.80) - 0.012, -0.35));

    // ---- přístrojový štít pod stříškou ----
    const HX = DX, HY = 1.322, HZ = 0.992, LEAN = 0.30;
    const hood = function (r, z0, z1, inner) { return Kit.grid(3, 27, function (i, j) { const a = -0.10 + (Math.PI + 0.20) * j / 26, e = 0.72, c = Math.cos(a), s = Math.sin(a); return [HX + Math.sign(c) * Math.pow(Math.abs(c), e) * r[0], HY - 0.062 + Math.sign(s) * Math.pow(Math.abs(s), e) * r[1], z0 + (z1 - z0) * i / 2 + 0.030 * Math.max(0, s) * (1 - i / 2)]; }, inner); };
    P.add(M.dash, Kit.weldSoft(hood([0.224, 0.170], 0.915, 1.150, false))); P.add(M.black, Kit.weldSoft(hood([0.212, 0.158], 0.918, 1.060, true)));
    P.add(M.dash, Kit.weldSoft(Kit.grid(2, 27, function (i, j) { const a = -0.10 + (Math.PI + 0.20) * j / 26, c = Math.cos(a), s = Math.sin(a), r = i ? [0.224, 0.170] : [0.212, 0.158]; return [HX + Math.sign(c) * Math.pow(Math.abs(c), 0.72) * r[0], HY - 0.062 + Math.sign(s) * Math.pow(Math.abs(s), 0.72) * r[1], 0.9155 + 0.030 * Math.max(0, s)]; }, true)));
    const plate = [[0.206, -0.102], [-0.206, -0.102]];
    for (let j = 26; j >= 0; j--) { const a = Math.PI * j / 26, c = Math.cos(a); plate.push([Math.sign(c) * Math.pow(Math.abs(c), 0.72) * 0.206, -0.044 + Math.pow(Math.max(0, Math.sin(a)), 0.72) * 0.146]); }
    put(M.carbon, weave(plate), HX, HY - 0.018, HZ + 0.009, LEAN);
    const top = Math.ceil(Physics.tuning.top * 3.6 / 20 + 0.5) * 20;
    const gauge = function (kind, max, red, x, y, z, R, tilt) {
      const g = new THREE.Group(), Q = Kit.Parts(), hand = new THREE.Group(), sh = new THREE.Shape();
      g.position.set(x, y, z); g.rotation.set(-tilt, Math.PI, 0, 'YXZ');
      g.add(new THREE.Mesh(new THREE.CircleGeometry(R, 44), new THREE.MeshBasicMaterial({ map: dial(kind, max, red) })));
      Q.add(M.chrome, Kit.at(lathe([[R - 0.003, 0.002], [R + 0.001, 0.010], [R + 0.006, 0.012], [R + 0.009, 0.006], [R + 0.009, -0.006]], 44), 0, 0, 0, Math.PI / 2));
      if (kind === 'boost') Q.add(M.black, Kit.at(new THREE.CylinderGeometry(R + 0.008, R * 0.80, 0.045, 26), 0, 0, -0.026, Math.PI / 2));
      sh.moveTo(-R * 0.040, -R * 0.24); sh.lineTo(R * 0.040, -R * 0.24); sh.lineTo(R * 0.014, R * 0.84); sh.lineTo(-R * 0.014, R * 0.84); sh.closePath();
      const n = new THREE.Mesh(new THREE.ShapeGeometry(sh), M.needle), cap = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.13, R * 0.15, 0.006, 20), M.black);
      n.position.z = 0.004; cap.rotation.x = Math.PI / 2; cap.position.z = 0.006; hand.add(n, cap); g.add(hand); Q.build(g); scene.add(g);
      return { turn: function (v) { hand.rotation.z = (135 - Math.max(0, Math.min(max, v)) / max * 270) * Math.PI / 180; } };
    };
    const dials = { speed: gauge('speed', top, 0, HX - 0.092, HY - 0.012, HZ, 0.068, LEAN), tach: gauge('tach', 6, 4.8, HX + 0.092, HY - 0.012, HZ, 0.068, LEAN) };
    const boost = gauge('boost', 2, 1.6, 0.795, 1.418, 1.135, 0.036, 0.22);   // budík turba u levého sloupku
    P.add(M.black, Kit.at(new THREE.CylinderGeometry(0.010, 0.018, 0.05, 14), 0.795, 1.372, 1.160));
    [M.lit, M.warm, M.warm, M.needle].forEach(function (m, i) { put(m, new THREE.CircleGeometry(0.0042, 14), HX + 0.024 - i * 0.016, HY - 0.082, HZ - 0.012, LEAN); });

    // ---- středový panel: stříbrný rám, dva průduchy, vypínače, displej s převodem ----
    const CX = 0.055, CY = 1.165, CZ = 0.962, CT = 0.10;
    P.add(M.dash, Kit.at(Kit.rbox(0.300, 0.420, 0.130, 0.050), CX, CY - 0.010, CZ + 0.070, CT));
    const at = function (m, g, x, y, off, rz) { P.add(m, Kit.at(Kit.at(g, x, y, off || 0, 0, 0, rz || 0), 0, 0, 0, 0, Math.PI, 0).applyMatrix4(stack)); };   // x vpravo od řidiče, y nahoru, off k řidiči
    const stack = new THREE.Matrix4().makeRotationX(CT).setPosition(CX, CY, CZ);
    at(M.silver, Kit.rbox(0.262, 0.372, 0.016, 0.0075), 0, 0, 0.002); at(M.black, Kit.rbox(0.238, 0.348, 0.010, 0.0045), 0, 0, 0.0075);
    [0.088, -0.088].forEach(function (y) {   // průduchy vpravo nad sebou
      at(M.silver, new THREE.TorusGeometry(0.050, 0.0050, 8, 32), 0.062, y, 0.013); at(M.black, new THREE.CircleGeometry(0.049, 28), 0.062, y, 0.0132);
      for (let k = -2; k <= 2; k++) at(M.dash, Kit.rbox(2 * Math.sqrt(0.046 * 0.046 - k * k * 0.00030), 0.0055, 0.014, 0.002), 0.062, y + k * 0.0172, 0.016);
    });
    at(M.carbon, weave([[-0.054, -0.165], [0.054, -0.165], [0.054, 0.165], [-0.054, 0.165]]), -0.060, 0, 0.0129);
    const gearCv = document.createElement('canvas'); gearCv.width = gearCv.height = 128;
    const gearTex = new THREE.CanvasTexture(gearCv); gearTex.encoding = THREE.sRGBEncoding;
    let shownGear = null;
    const drawGear = function (n) {
      if (n === shownGear) return;
      shownGear = n;
      const g = gearCv.getContext('2d');
      g.fillStyle = '#04111d'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#ffc413'; g.font = 'bold 104px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n, 64, 70);
      gearTex.needsUpdate = true;
    };
    drawGear('1');
    M.gear = new THREE.MeshBasicMaterial({ map: gearTex }); at(M.silver, Kit.rbox(0.082, 0.082, 0.012, 0.005), -0.060, 0.112, 0.014); at(M.gear, new THREE.PlaneGeometry(0.066, 0.066), -0.060, 0.112, 0.0205);
    at(M.yellow, Kit.at(new THREE.CylinderGeometry(0.0215, 0.0215, 0.004, 26), 0, 0, 0, Math.PI / 2), -0.060, 0.026, 0.0145); at(M.red, knob(0.0165, 0.012), -0.060, 0.026, 0.0160);
    for (let k = 0; k < 6; k++) {
      const x = -0.088 + (k % 3) * 0.028, y = -0.040 - Math.floor(k / 3) * 0.050;
      at(M.chrome, Kit.at(new THREE.CylinderGeometry(0.0072, 0.0072, 0.005, 12), 0, 0, 0, Math.PI / 2), x, y, 0.0150); at(M.chrome, Kit.at(new THREE.CylinderGeometry(0.0040, 0.0025, 0.024, 10), 0, 0, 0, Math.PI / 2 + (k % 2 ? 0.45 : -0.45)), x, y + (k % 2 ? 0.004 : -0.004), 0.026); at(k % 2 ? M.lit : M.warm, new THREE.CircleGeometry(0.0028, 10), x, y + 0.019, 0.0134);
    }
    [-0.090, -0.060, -0.030].forEach(function (x) { at(M.silver, knob(0.0125, 0.016), x, -0.140, 0.0130); });

    // tablet s mapou trati na držáku nad středovým panelem
    const nav = K.navMap(o.road), MW = 0.196, MH = 0.1225, C = Kit.Parts(), tab = new THREE.Group();
    tab.position.set(0.062, 1.432, 0.985); tab.rotation.set(0.20, 0, 0, 'YXZ'); scene.add(tab);
    C.add(M.gloss, Kit.rbox(MW + 0.026, MH + 0.024, 0.010, 0.0046)); C.add(M.silver, Kit.at(Kit.rbox(0.060, 0.060, 0.030, 0.010), 0, -0.020, 0.018)); C.add(M.black, Kit.at(new THREE.CylinderGeometry(0.010, 0.016, 0.10, 14), 0, -0.080, 0.045, 0.5)); C.build(tab);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(MW, MH), new THREE.MeshBasicMaterial({ map: nav.tex }));
    screen.position.z = -0.0056; screen.rotation.y = Math.PI; tab.add(screen);
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.0046, 18), new THREE.MeshBasicMaterial({ color: lin(0xffffff) })), core = new THREE.Mesh(new THREE.CircleGeometry(0.0030, 18), new THREE.MeshBasicMaterial({ color: lin(0x2f7df0) }));
    dot.position.z = 0.0006; core.position.z = 0.0004; dot.add(core); screen.add(dot);

    // ---- volant: semišový věnec s plochou spodní částí, tři ramena, žlutá značka nahoře ----
    const base = new THREE.Group(); base.position.set(DX, 1.150, 0.700); base.rotation.x = 0.66; scene.add(base);
    const steer = new THREE.Group(); base.add(steer);
    const S = Kit.Parts(), R = 0.190, rimAt = function (a) { return [Math.cos(a) * R, Math.max(Math.sin(a) * R, -0.158), 0]; };
    const rim = []; for (let k = 0; k < 40; k++) rim.push(rimAt(k / 40 * Math.PI * 2));
    S.add(M.suede, Kit.tube(rim, 0.0152, 130, 14, true)); S.add(M.yellow, Kit.at(new THREE.CylinderGeometry(0.0160, 0.0160, 0.024, 18), 0, R, 0, 0, 0, Math.PI / 2));
    [[0, 0.176], [Math.PI, 0.176], [-Math.PI / 2, 0.146]].forEach(function (q) {
      const L = q[1], sh = new THREE.Shape([[0.030, -0.024], [0.100, -0.015], [L, -0.021], [L, 0.021], [0.100, 0.015], [0.030, 0.024]].map(function (p) { return new THREE.Vector2(p[0], p[1]); }));
      const slot = new THREE.Path(); slot.moveTo(0.062, -0.0075); slot.lineTo(L - 0.034, -0.0060); slot.lineTo(L - 0.034, 0.0060); slot.lineTo(0.062, 0.0075); slot.closePath(); sh.holes.push(slot);
      S.add(M.blue, Kit.at(new THREE.ExtrudeGeometry(sh, { depth: 0.004, bevelEnabled: true, bevelThickness: 0.0008, bevelSize: 0.0008, bevelSegments: 1 }), 0, 0, -0.002, 0, 0, q[0]));
    });
    S.add(M.gloss, Kit.at(lathe([[0, 0.022], [0.030, 0.020], [0.042, 0.012], [0.046, 0]], 36), 0, 0, -0.004, -Math.PI / 2));
    M.horn = new THREE.MeshBasicMaterial({ map: Kit.canvasTex(128, 128, function (g) { g.fillStyle = '#0a0b0c'; g.fillRect(0, 0, 128, 128); g.fillStyle = '#f4f6f5'; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill(); g.fillStyle = INK; g.font = '900 72px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(DODAVKA_NUMBER, 64, 69); }) });
    S.add(M.horn, Kit.at(new THREE.CircleGeometry(0.0225, 30), 0, 0, -0.0264, 0, Math.PI, 0));
    [0.055, -0.055].forEach(function (x) { S.add(x > 0 ? M.red : M.lit, Kit.at(new THREE.CylinderGeometry(0.0085, 0.0095, 0.010, 18), x, 0.0, -0.008, Math.PI / 2)); });
    const hands = K.gloves({ scene: scene, steer: steer, glove: M.glove, trim: M.yellow, suit: M.suit, cuff: M.blue, at: rimAt, angle: 0.24, elbow: [DX, 0.30, 0.93, 0.12] });
    S.build(steer);
    P.add(M.black, Kit.at(new THREE.CylinderGeometry(0.034, 0.050, 0.34, 20), DX, 1.045, 0.835, Math.PI / 2 - 0.66), Kit.tube([[DX + 0.03, 1.095, 0.780], [DX + 0.12, 1.135, 0.765], [DX + 0.185, 1.165, 0.750]], 0.0075, 14, 8), Kit.tube([[DX - 0.03, 1.095, 0.780], [DX - 0.12, 1.135, 0.765], [DX - 0.185, 1.165, 0.750]], 0.0075, 14, 8));

    // ---- řadicí páka na konzole pod deskou a závodní ruční brzda vedle ní ----
    P.add(M.low, Kit.at(Kit.rbox(0.30, 0.34, 0.46, 0.05), 0.050, 0.760, 0.860)); P.add(M.black, Kit.at(new THREE.ConeGeometry(0.072, 0.120, 22, 1, true), 0.015, 0.985, 0.745));
    const shift = new THREE.Group(); shift.position.set(0.015, 0.935, 0.745); scene.add(shift);
    const G = Kit.Parts(); G.add(M.chrome, Kit.tube([[0, 0, 0], [0, 0.10, -0.010], [0, 0.205, -0.036]], 0.0072, 20, 10)); G.add(M.gloss, Kit.at(new THREE.SphereGeometry(0.027, 24, 18), 0, 0.226, -0.040, 0, 0, 0, 1, 1.12, 1)); G.add(M.blue, Kit.at(new THREE.CylinderGeometry(0.0135, 0.0160, 0.014, 18), 0, 0.194, -0.034)); G.build(shift);
    const hb = new THREE.Group(); hb.position.set(0.150, 0.930, 0.720); scene.add(hb);
    const HB = Kit.Parts(); HB.add(M.alu, Kit.at(Kit.rbox(0.020, 0.200, 0.016, 0.006), 0, 0.100, 0)); HB.add(M.suede, Kit.at(new THREE.CylinderGeometry(0.0155, 0.0145, 0.120, 18), 0, 0.250, 0)); HB.add(M.red, Kit.at(new THREE.SphereGeometry(0.0158, 16, 12), 0, 0.311, 0)); HB.build(hb);

    // ---- dveře: výplň s šedomodrou látkou, loketní opěrka, klika ----
    const inner = function (z0, z1, y0, y1, off, nu, nv) { return Kit.grid(nu, nv, function (i, j) { const z = z0 + (z1 - z0) * i / (nu - 1), y = y1 + (y0 - y1) * j / (nv - 1), p = SD(z, y, off); return [p[0], y, p[2]]; }, false); };
    P.both(M.dash, inner(1.42, -0.90, 1.130, 1.262, -0.030, 30, 4), inner(1.42, -0.90, 0.46, 1.160, -0.050, 30, 8)); P.both(M.cloth, inner(1.12, 0.40, 0.88, 1.105, -0.058, 14, 5));
    P.both(M.black, Kit.at(Kit.rbox(0.070, 0.045, 0.560, 0.018), 0.872, 0.985, 0.700)); P.both(M.chrome, Kit.at(Kit.rbox(0.014, 0.026, 0.110, 0.006), 0.892, 1.130, 1.000)); P.both(M.yellow, Kit.tube([[0.905, 1.060, 0.62], [0.872, 1.050, 0.58], [0.870, 1.050, 0.48], [0.905, 1.060, 0.44]], 0.009, 22, 8));

    // ---- ochranná klec ----
    const pipe = function (l, r) { return Kit.tube(l, r, 56, 12); };
    const post = [[0.845, 0.52, 0.985], [0.868, 1.16, 1.075], [0.838, 1.400, 1.045], [0.800, 1.620, 0.870], [0.745, 1.795, 0.655], [0.700, 1.852, 0.420], [0.680, 1.858, -0.16]];
    P.both(M.cage, pipe(post, 0.0215), Kit.tube([[0.868, 1.02, 1.05], [0.862, 0.70, -0.16]], 0.018, 10, 10));
    P.add(M.cage, pipe([[0.735, 1.812, 0.625], [0.40, 1.862, 0.640], [-0.40, 1.862, 0.640], [-0.735, 1.812, 0.625]], 0.0205));
    const pc = new THREE.CatmullRomCurve3(post.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); }));
    P.both(M.foam, Kit.tube([0.36, 0.40, 0.44, 0.48, 0.52, 0.56].map(function (t) { return pc.getPoint(t).toArray(); }), 0.0275, 18, 14));
    P.both(M.head, Kit.at(Kit.rbox(0.44, 0.13, 0.014, 0.006), 0.43, 1.872, 0.905, -1.15));   // sluneční clony

    // ---- zrcátka ----
    const live = !!o.mirrorTex, back = new THREE.MeshBasicMaterial({ color: 0xffffff, map: o.mirrorTex || null });
    P.add(M.black, K.facing(Kit.rbox(0.262, 0.074, 0.024, 0.011), 0.02, 1.795, 0.885, -0.40, 0.16), Kit.tube([[0.02, 1.80, 0.90], [0.02, 1.85, 0.93], [0.02, 1.885, 0.97]], 0.0080, 14, 8));
    P.add(live ? back : M.mirror, K.facing(K.mirrorPane(0.244, 0.058, 0, 1, 0, 1).rotateY(Math.PI).translate(0, 0, -0.0126), 0.02, 1.795, 0.885, -0.40, 0.16));
    [1, -1].forEach(function (s) {
      const x = s * 1.130, y = 1.330, z = 1.300, ry = s > 0 ? 0.30 : -0.62, a = s > 0 ? [0.62, 0.95] : [0.05, 0.38];
      P.add(M.black, K.facing(Kit.rbox(0.196, 0.306, 0.090, 0.036).translate(0, 0, 0.046), x, y, z, ry, 0.02), Kit.tube([[s * 0.93, 1.215, 1.405], [s * 0.985, 1.222, 1.385], [s * 1.055, 1.245, 1.345]], 0.022, 14, 10));
      P.add(live ? back : M.mirror, K.facing(K.mirrorPane(0.164, 0.186, a[0], a[1], 0, 1).rotateY(Math.PI).translate(0, 0.046, -0.0020), x, y, z, ry, 0.02), K.facing(K.mirrorPane(0.164, 0.070, a[0] - 0.05, a[1] + 0.05, 0, 0.6).rotateY(Math.PI).translate(0, -0.098, -0.0020), x, y, z, ry, 0.02));
    });
    P.build(scene);

    // ---- světlo ----
    const amb = new THREE.HemisphereLight(0xdfeaf2, 0x8f959b, 1.05), sun = new THREE.DirectionalLight(0xffdcae, 1.0);
    scene.add(amb, sun, sun.target);
    const rig = K.motion({ scene: scene, camera: camera, eye: EYE, pitch: PITCH, steer: steer, base: base, dials: dials, drawGear: drawGear, shift: shift, handbrake: hb, leds: [], hands: hands,
      map: { to: nav.to, dot: dot, w: MW, h: MH }, rain: rain, sun: sun, amb: amb });
    const move = rig.update;
    let bar = 0;
    rig.update = function (dt, veh, inp, pose, rootQ, sunDir, light) {   // navíc plnicí tlak: roste s otáčkami pod plynem, se zpožděním
      const want = inp.gas ? 1.7 * Math.min(1, Math.max(0, (veh.rpm - 1300) / 2200)) : 0;
      bar += (want - bar) * (1 - Math.exp(-dt * (want > bar ? 2.4 : 6)));
      boost.turn(bar);
      move(dt, veh, inp, pose, rootQ, sunDir, light);
    };
    return rig;
  }
  return { build: build };
})();
