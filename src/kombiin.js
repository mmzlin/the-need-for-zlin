// Kabina kombi RS v sériové výbavě: černá palubka, dva kulaté budíky s displejem mezi nimi, tříramenný kožený volant,
// navigace a dvouzónová klimatizace ve stříbrném panelu, šestistupňová řadicí páka a kožená ruční brzda.
// Žádná závodní výbava. Tvar oken a kapoty je z kombibody.js, společné díly kabin z Interior.kit. x = 0 je střed vozu.
const KombiInterior = (function () {
  const EYE = [0.37, 1.232, -0.075], PITCH = -0.160, DX = 0.37;
  const FONT = 'Arial, Helvetica, sans-serif';

  // černý ciferník s bílými číslicemi, otáčkoměr s červeným polem
  function dial(kind, max, red) {
    return Kit.canvasTex(512, 512, function (g, W) {
      const c = W / 2, sweep = 270, ang = function (v) { return (225 - v / max * sweep) * Math.PI / 180; };
      const step = kind === 'speed' ? 10 : 0.25, big = kind === 'speed' ? 20 : 1;
      const f = g.createRadialGradient(c, c, 20, c, c, c);
      f.addColorStop(0, '#1b1d21'); f.addColorStop(0.55, '#101114'); f.addColorStop(1, '#050506');
      g.fillStyle = f; g.fillRect(0, 0, W, W);
      g.strokeStyle = '#8d949c'; g.lineWidth = 4; g.beginPath(); g.arc(c, c, 112, 0, 7); g.stroke();
      if (red) { g.strokeStyle = '#d2161d'; g.lineWidth = 20; g.beginPath(); g.arc(c, c, 222, -ang(red), -ang(max)); g.stroke(); }
      for (let v = 0; v <= max + 1e-6; v += step) {
        const m = Math.abs(v / big - Math.round(v / big)) < 1e-6, a = ang(v), x = Math.cos(a), y = -Math.sin(a), r = m ? 204 : 218;
        g.strokeStyle = red && v >= red - 1e-6 ? '#ff4a4a' : '#eef1f4'; g.lineWidth = m ? 7 : 3;
        g.beginPath(); g.moveTo(c + x * 236, c + y * 236); g.lineTo(c + x * r, c + y * r); g.stroke();
        if (!m || (kind === 'speed' && Math.round(v / 20) % 2)) continue;
        g.fillStyle = '#f4f6f8'; g.font = 'bold ' + (kind === 'speed' ? 44 : 58) + 'px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(String(Math.round(v)), c + x * 164, c + y * 164);
      }
      g.fillStyle = '#9aa2ab'; g.textAlign = 'center'; g.font = 'bold 28px ' + FONT;
      g.fillText(kind === 'speed' ? 'km/h' : '1/min × 1000', c, c + 168);
    });
  }

  function build(o) {
    const K = Interior.kit, env = o.env || null, lin = Kit.lin, B = KombiBody, W = B.WIN, FR = B.onFront, SD = B.onSide, scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(62, 1, 0.04, 12);
    const std = function (hex, rough, metal, more) { return new THREE.MeshStandardMaterial(Object.assign({ color: lin(hex), roughness: rough, metalness: metal, envMap: env, envMapIntensity: 0.5 }, more || {})); };
    const M = {
      dash: std(0xffffff, 0.86, 0, { map: K.noiseTex([44, 45, 49], 24, 10), side: THREE.DoubleSide, envMapIntensity: 0.35 }), low: std(0xffffff, 0.92, 0, { map: K.noiseTex([32, 33, 36], 18, 10), side: THREE.DoubleSide, envMapIntensity: 0.3 }),
      leather: std(0xffffff, 0.58, 0, { map: K.noiseTex([30, 30, 33], 22, 5), envMapIntensity: 0.5 }), perf: std(0xffffff, 0.66, 0, { map: K.noiseTex([34, 34, 37], 52, 3), envMapIntensity: 0.45 }),
      silver: std(0xb9bec4, 0.32, 0.7, { side: THREE.DoubleSide, envMapIntensity: 0.9 }), chrome: std(0xe2e5e8, 0.1, 1, { envMapIntensity: 1.1, side: THREE.DoubleSide }),
      gloss: std(0x08090b, 0.12, 0.1, { side: THREE.DoubleSide, envMapIntensity: 0.9 }), black: std(0x0b0c0d, 0.75, 0, { side: THREE.DoubleSide, envMapIntensity: 0.25 }),
      head: std(0xffffff, 0.98, 0, { map: K.noiseTex([168, 168, 166], 20, 9), side: THREE.BackSide, envMapIntensity: 0.45 }), visor: std(0xffffff, 0.98, 0, { map: K.noiseTex([160, 160, 158], 20, 9), envMapIntensity: 0.4 }),
      cloth: std(0xffffff, 0.95, 0, { map: K.noiseTex([58, 60, 66], 40, 12), side: THREE.DoubleSide, envMapIntensity: 0.25 }),
      skin: std(0xffffff, 0.75, 0, { map: K.noiseTex([196, 142, 112], 16, 6), envMapIntensity: 0.25 }), jacket: std(0x2b3a52, 0.9, 0, { envMapIntensity: 0.25 }), cuff: std(0x1c2738, 0.9, 0), stitch: std(0x8f959d, 0.8, 0),
      red: std(0xc5141c, 0.4, 0), mirror: std(0xaebfca, 0.02, 1, { envMapIntensity: 1.2 }), needle: new THREE.MeshBasicMaterial({ color: lin(0xe3232b) }), hazard: new THREE.MeshBasicMaterial({ color: lin(0xb3151c) })
    };
    const P = Kit.Parts();
    const put = function (m, g, x, y, z, tilt, rz) { P.add(m, Kit.at(Kit.at(g, 0, 0, 0, 0, Math.PI, 0), x, y, z, tilt || 0, 0, rz || 0)); };   // díl otočený čelem k řidiči
    const only = function (src, ok) {   // jen trojúhelníky, jejichž všechny vrcholy vyhoví podmínce
      const g = src.clone(), a = g.attributes.position, idx = g.index.array, out = [], pass = function (i) { return ok(a.getX(i), a.getY(i), a.getZ(i)); };
      for (let k = 0; k < idx.length; k += 3) if (pass(idx[k]) && pass(idx[k + 1]) && pass(idx[k + 2])) out.push(idx[k], idx[k + 1], idx[k + 2]);
      g.setIndex(out);
      return out.length ? g : null;
    };
    const lathe = function (pts, seg) { return Kit.weldSoft(new THREE.LatheGeometry(pts.map(function (p) { return new THREE.Vector2(Math.max(0.0001, p[0]), p[1]); }), seg || 28)); };
    const knob = function (r, h) { return Kit.at(lathe([[0, h], [r * 0.86, h], [r, h * 0.8], [r * 1.04, 0]], 22), 0, 0, 0, Math.PI / 2); };
    const basic = function (w, h, draw) {
      const tex = Kit.canvasTex(w, h, function (g) { g.textAlign = 'center'; g.textBaseline = 'middle'; draw(g, w, h); });
      return new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    };

    // ---- plášť: strop se sloupky, rámy oken, vpředu kapota tak, jak je zvenku ----
    scene.add(new THREE.Mesh(only(o.cabinGeo, function (x, y, z) { return z < 1.40 && z > -1.5 && y > 1.06; }), M.head));
    o.skin.forEach(function (m) {
      if (m.material !== o.paint && !m.material.isMeshBasicMaterial) return;
      const g = only(m.geometry, function (x, y, z) { return z > 1.02 && y > 0.74 && y < 0.996 && Math.abs(x) < 0.95; });
      if (g) scene.add(new THREE.Mesh(g, m.material));
    });
    P.add(M.black, Kit.patch(FR, Kit.inset(W.front, -0.010), -0.006, 2, Kit.inset(W.front, 0.010)));
    P.both(M.black, Kit.patch(SD, Kit.inset(W.door, -0.008), -0.006, 2, Kit.inset(W.door, 0.008)), Kit.patch(SD, Kit.inset(W.slide, -0.018), -0.006, 1, Kit.inset(W.slide, 0.010)), Kit.ribbon(SD, [[-0.125, 1.030], [-0.125, 1.375]], 0.046, -0.010));
    // obložení předního sloupku: hladký pás mezi oknem dveří a čelním sklem
    const doorZ = Kit.curve([[0.960, 0.806], [0.992, 0.802], [1.130, 0.615], [1.197, 0.521], [1.262, 0.405], [1.310, 0.290], [1.350, 0.165], [1.372, 0.060]]), glassX = Kit.curve([[0.960, 0.698], [0.979, 0.696], [1.048, 0.683], [1.168, 0.639], [1.283, 0.591], [1.344, 0.5605], [1.372, 0.540]]);
    P.both(M.head, Kit.weldSoft(Kit.grid(22, 7, function (i, j) {
      const y = 0.965 + 0.395 * i / 21, a = SD(doorZ(y) + 0.004, y, -0.010), b = FR(glassX(y) + 0.004, y, -0.010), t = j / 6, k = -0.016 * Math.sin(t * Math.PI);
      return [a[0] + (b[0] - a[0]) * t + k, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t + k];
    }, true)));
    const onGlass = function (x, up, off) { return FR(Math.max(-0.66, Math.min(0.66, x)), 0.998 + (-up - 1.028) * 0.66, off); };
    const rain = K.rainGlass({ scene: scene, mat: M.black, onGlass: onGlass, arms: [[0.50, -1.032, 0.52], [-0.08, -1.032, 0.50]], pane: Kit.patch(FR, Kit.inset(W.front, 0.010), 0.003, 1) });
    P.add(M.black, Kit.tube([-0.66, -0.55, -0.30, 0, 0.30, 0.55, 0.66].map(function (x) { const q = FR(x, 0.996 - 0.008 * Math.abs(x), -0.014); return [q[0], q[1], q[2]]; }), 0.014, 60, 8));

    // ---- palubní deska: měkký horní díl od skla a čelní stěna ----
    const face = [[1.150, 0.992], [0.930, 1.000], [0.740, 0.996], [0.660, 0.984], [0.628, 0.958], [0.624, 0.925], [0.636, 0.862], [0.655, 0.800], [0.688, 0.735], [0.720, 0.650]];
    const fz = Kit.curve(face.map(function (p, i) { return [i, p[0]]; })), fy = Kit.curve(face.map(function (p, i) { return [i, p[1]]; }));
    const bow = function (x) { return -0.050 * Math.pow(Math.abs(x) / 0.80, 4); };
    P.add(M.dash, Kit.weldSoft(Kit.grid(45, 32, function (i, j) {
      const x = -0.755 + 1.51 * i / 44, edge = Math.max(0.94, Math.min(1.10, B.front(Math.max(-0.70, Math.min(0.70, x)), 1.000)[2] - 0.040));
      if (j < 8) { const t = j / 8; return [x, 1.002 - 0.006 * t, edge + (0.930 + bow(x) - edge) * t]; }
      const t = 1 + (j - 8) / 23 * 6; return [x, fy(t), fz(t) + bow(x)];
    }, true)));
    P.add(M.low, Kit.weldSoft(Kit.grid(33, 12, function (i, j) { const x = -0.755 + 1.51 * i / 32, t = 7 + j / 11 * 2; return [x, fy(t), fz(t) + bow(x)]; }, true)),
      Kit.at(new THREE.BoxGeometry(1.70, 0.02, 2.4), 0, 0.40, 0.10), Kit.at(new THREE.BoxGeometry(1.56, 0.30, 0.02), 0, 0.52, 0.820));
    const zAt = function (y) { let a = 1, b = 9; for (let k = 0; k < 18; k++) { const m = (a + b) / 2; if (fy(m) > y) a = m; else b = m; } return fz(a); };
    const decal = function (pts, off, lv) {   // obrys přesně na stěně desky, popisek čitelný od řidiče
      const g = Kit.patch(function (x, y, d) { return [x, y, zAt(y) + bow(x) - (d || 0)]; }, pts, off, lv || 3);
      Kit.flip(g, true, false); g.computeVertexNormals();
      return g;
    };
    const line = function (poly, r) { return Kit.tube(poly.concat([poly[0]]).map(function (p) { return [p[0], p[1], zAt(p[1]) + bow(p[0]) - 0.0004]; }), r, 90, 5); };
    // spolujezdec: dekorační lišta, nápis, schránka s klikou
    P.add(M.silver, decal([[-0.165, 0.888], [-0.165, 0.918], [-0.640, 0.914], [-0.640, 0.892]], 0.0030, 3));
    const box = Kit.round([[-0.180, 0.760], [-0.640, 0.760], [-0.650, 0.868], [-0.180, 0.868]], 0.030);
    P.add(M.black, line(box, 0.0022), line(Kit.round([[-0.180, 0.940], [-0.640, 0.940], [-0.650, 0.975], [-0.180, 0.975]], 0.012), 0.0018));
    put(M.gloss, Kit.rbox(0.095, 0.026, 0.016, 0.007), -0.415, 0.846, zAt(0.846) - 0.006, 0.12);
    M.name = basic(1024, 128, function (g) { g.fillStyle = 'rgba(214,220,226,0.70)'; g.font = 'italic 900 88px ' + FONT; g.fillText('the need for zlin', 512, 68); });
    P.add(M.name, decal([[-0.260, 0.794], [-0.260, 0.826], [-0.540, 0.826], [-0.540, 0.794]], 0.002, 2));
    // krajní výdechy se stříbrným rámečkem a otočný vypínač světel
    [0.690, -0.690].forEach(function (x) {
      const z = zAt(0.915) + bow(x) - 0.004;
      put(M.silver, Kit.rbox(0.120, 0.092, 0.016, 0.0075), x, 0.915, z, 0.06); put(M.black, new THREE.PlaneGeometry(0.102, 0.074), x, 0.915, z - 0.0090, 0.06);
      for (let k = -2; k <= 2; k++) P.add(M.dash, Kit.at(Kit.rbox(0.100, 0.005, 0.014, 0.0018), x, 0.915 + k * 0.0145, z - 0.011, -0.35));
      P.add(M.chrome, Kit.at(Kit.rbox(0.024, 0.008, 0.008, 0.003), x - 0.012 * Math.sign(x), 0.915, z - 0.019));
    });
    P.add(M.gloss, Kit.at(knob(0.024, 0.016), 0.625, 0.822, zAt(0.822) + bow(0.625) - 0.001, 0, Math.PI, 0));
    P.add(M.chrome, Kit.at(new THREE.TorusGeometry(0.0255, 0.0026, 8, 28), 0.625, 0.822, zAt(0.822) + bow(0.625) - 0.003));

    // ---- přístrojový štít: otáčkoměr vlevo, rychloměr vpravo, mezi nimi displej ----
    const HX = DX, HY = 0.966, HZ = 0.602, LEAN = 0.24;
    const arch = function (rx, ry, z0, z1, inner) { return Kit.grid(3, 29, function (i, j) { const a = -0.08 + (Math.PI + 0.16) * j / 28, e = 0.70, c = Math.cos(a), s = Math.sin(a); return [HX + Math.sign(c) * Math.pow(Math.abs(c), e) * rx, HY - 0.028 + Math.sign(s) * Math.pow(Math.abs(s), e) * ry, z0 + (z1 - z0) * i / 2 + 0.018 * Math.max(0, s) * (1 - i / 2)]; }, inner); };
    P.add(M.dash, Kit.weldSoft(arch(0.188, 0.118, 0.560, 0.700, false))); P.add(M.black, Kit.weldSoft(arch(0.177, 0.108, 0.562, 0.660, true)));
    P.add(M.dash, Kit.weldSoft(Kit.grid(2, 29, function (i, j) { const a = -0.08 + (Math.PI + 0.16) * j / 28, c = Math.cos(a), s = Math.sin(a), rx = i ? 0.188 : 0.177, ry = i ? 0.118 : 0.108; return [HX + Math.sign(c) * Math.pow(Math.abs(c), 0.70) * rx, HY - 0.028 + Math.sign(s) * Math.pow(Math.abs(s), 0.70) * ry, 0.5605 + 0.018 * Math.max(0, s)]; }, true)));
    M.panel = new THREE.MeshBasicMaterial({ map: Kit.canvasTex(1024, 512, function (g) {
      g.fillStyle = '#08090b'; g.fillRect(0, 0, 1024, 512); g.textAlign = 'center'; g.textBaseline = 'middle';
      // palivo a teplota chladicí kapaliny pod displejem
      [[450, 'F', 'E', 0.72], [574, 'H', 'C', 0.50]].forEach(function (s) {
        const x = s[0], y = 438;
        g.strokeStyle = '#cfd4da'; g.lineWidth = 4; g.beginPath(); g.arc(x, y, 44, Math.PI * 1.17, Math.PI * 1.83); g.stroke();
        g.fillStyle = '#cfd4da'; g.font = 'bold 22px ' + FONT; g.fillText(s[2], x - 44, y - 34); g.fillText(s[1], x + 44, y - 34);
        const a = Math.PI * (1.17 + 0.66 * s[3]);
        g.strokeStyle = '#e3232b'; g.lineWidth = 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 40, y + Math.sin(a) * 40); g.stroke();
      });
    }) });
    const panel = [[0.168, -0.082], [-0.168, -0.082]];   // deska ciferníků přesně pod obrysem stříšky
    for (let j = 24; j >= 0; j--) { const a = Math.PI * j / 24, c = Math.cos(a); panel.push([Math.sign(c) * Math.pow(Math.abs(c), 0.70) * 0.176, -0.026 + Math.pow(Math.max(0, Math.sin(a)), 0.70) * 0.100]); }
    const face2 = new THREE.ShapeGeometry(new THREE.Shape(panel.map(function (p) { return new THREE.Vector2(p[0], p[1]); }))), uv = face2.attributes.uv;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 0.352 + 0.5, uv.getY(i) / 0.176 + 0.5);
    put(M.panel, face2, HX, HY - 0.004, HZ + 0.010, LEAN);
    const gauge = function (kind, max, red, x, y, z, R) {
      const g = new THREE.Group(), Q = Kit.Parts(), hand = new THREE.Group(), sh = new THREE.Shape();
      g.position.set(x, y, z); g.rotation.set(-LEAN, Math.PI, 0, 'YXZ');
      g.add(new THREE.Mesh(new THREE.CircleGeometry(R, 44), new THREE.MeshBasicMaterial({ map: dial(kind, max, red) })));
      Q.add(M.chrome, Kit.at(lathe([[R - 0.002, 0.002], [R + 0.001, 0.008], [R + 0.004, 0.009], [R + 0.006, 0.004], [R + 0.006, -0.006]], 44), 0, 0, 0, Math.PI / 2));
      sh.moveTo(-R * 0.034, -R * 0.20); sh.lineTo(R * 0.034, -R * 0.20); sh.lineTo(R * 0.012, R * 0.86); sh.lineTo(-R * 0.012, R * 0.86); sh.closePath();
      const n = new THREE.Mesh(new THREE.ShapeGeometry(sh), M.needle), cap = new THREE.Mesh(new THREE.CylinderGeometry(R * 0.17, R * 0.19, 0.006, 24), M.gloss);
      n.position.z = 0.004; cap.rotation.x = Math.PI / 2; cap.position.z = 0.006; hand.add(n, cap); g.add(hand); Q.build(g); scene.add(g);
      return { turn: function (v) { hand.rotation.z = (135 - Math.max(0, Math.min(max, v)) / max * 270) * Math.PI / 180; } };
    };
    const dials = { speed: gauge('speed', 260, 0, HX - 0.101, HY, HZ, 0.064), tach: gauge('tach', 6, 4.75, HX + 0.101, HY, HZ, 0.064) };
    const gearCv = document.createElement('canvas'); gearCv.width = 192; gearCv.height = 224;
    const gearTex = new THREE.CanvasTexture(gearCv); gearTex.encoding = THREE.sRGBEncoding;
    let shownGear = null;
    const drawGear = function (n) {
      if (n === shownGear) return;
      shownGear = n;
      const g = gearCv.getContext('2d');
      g.fillStyle = '#04070c'; g.fillRect(0, 0, 192, 224); g.textAlign = 'center'; g.textBaseline = 'middle';
      g.strokeStyle = '#3a4653'; g.lineWidth = 3; g.strokeRect(3, 3, 186, 218);
      g.fillStyle = '#e9f1fb'; g.font = 'bold 118px ' + FONT; g.fillText(n, 96, 104);
      g.fillStyle = '#9fb2c6'; g.font = 'bold 24px ' + FONT; g.fillText('DIESEL', 96, 28); g.font = '26px ' + FONT; g.fillText('186 420 km', 96, 196);
      gearTex.needsUpdate = true;
    };
    drawGear('1');
    M.gear = new THREE.MeshBasicMaterial({ map: gearTex });
    put(M.gear, new THREE.PlaneGeometry(0.056, 0.066), HX, HY + 0.012, HZ + 0.006, LEAN);

    // ---- středový panel: dva výdechy, výstražné tlačítko, navigace a dvouzónová klimatizace ----
    const CX = 0.004, CY = 0.842, CZ = 0.604, CT = 0.12;
    const stack = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(CT, -0.10, 0, 'YXZ')).setPosition(CX, CY, CZ);
    const at = function (m, g, x, y, off, rz) { P.add(m, Kit.at(Kit.at(g, x, y, off || 0, 0, 0, rz || 0), 0, 0, 0, 0, Math.PI, 0).applyMatrix4(stack)); };   // x vpravo od řidiče, y nahoru, off k řidiči
    at(M.silver, Kit.rbox(0.268, 0.352, 0.024, 0.011), 0, -0.006, -0.008); at(M.gloss, Kit.rbox(0.248, 0.336, 0.012, 0.0055), 0, -0.006, 0.002);
    [-0.062, 0.062].forEach(function (x) {
      at(M.silver, Kit.rbox(0.108, 0.060, 0.008, 0.0035), x, 0.125, 0.008); at(M.black, Kit.rbox(0.096, 0.049, 0.004, 0.0018), x, 0.125, 0.0115);
      for (let k = -1; k <= 1; k++) at(M.dash, Kit.rbox(0.094, 0.005, 0.012, 0.0018), x, 0.125 + k * 0.014, 0.013);
      at(M.chrome, Kit.rbox(0.020, 0.008, 0.006, 0.0025), x, 0.125, 0.020);
    });
    const nav = K.navMap(o.road), MW = 0.168, MH = 0.105;
    at(M.black, Kit.rbox(0.236, 0.122, 0.008, 0.0035), 0, 0.026, 0.008);
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(MW, MH), new THREE.MeshBasicMaterial({ map: nav.tex }));
    screen.applyMatrix4(new THREE.Matrix4().multiplyMatrices(stack, new THREE.Matrix4().makeRotationY(Math.PI).setPosition(0, 0.026, -0.0128))); scene.add(screen);
    [-0.101, 0.101].forEach(function (x) { for (let k = 0; k < 4; k++) at(M.silver, Kit.rbox(0.022, 0.014, 0.006, 0.0025), x, 0.064 - k * 0.025, 0.013); });
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.0040, 18), new THREE.MeshBasicMaterial({ color: lin(0xffffff) })), core = new THREE.Mesh(new THREE.CircleGeometry(0.0026, 18), new THREE.MeshBasicMaterial({ color: lin(0x2f7df0) }));
    dot.position.z = 0.0006; core.position.z = 0.0004; dot.add(core); screen.add(dot);
    at(M.hazard, Kit.rbox(0.030, 0.022, 0.008, 0.0035), 0, -0.048, 0.010); at(M.chrome, new THREE.RingGeometry(0.0046, 0.0062, 3), 0, -0.049, 0.0146);
    M.clima = basic(512, 192, function (g) {
      g.fillStyle = '#0a0c10'; g.fillRect(0, 0, 512, 192);
      g.fillStyle = '#ff5a3a'; g.font = 'bold 46px ' + FONT; g.fillText('22.0', 78, 40); g.fillText('21.5', 434, 40);
      g.fillStyle = '#7f8a96'; g.font = 'bold 28px ' + FONT; g.fillText('AUTO', 200, 40); g.fillText('A/C', 312, 40);
    });
    at(M.clima, new THREE.PlaneGeometry(0.230, 0.062), 0, -0.098, 0.0095);
    [-0.080, 0, 0.080].forEach(function (x) { at(M.gloss, knob(0.0185, 0.018), x, -0.108, 0.010); at(M.chrome, new THREE.TorusGeometry(0.0200, 0.0022, 8, 28), x, -0.108, 0.012); at(M.chrome, Kit.rbox(0.0024, 0.012, 0.002, 0.0008), x, -0.098, 0.029); });
    for (let k = 0; k < 4; k++) at(M.silver, Kit.rbox(0.034, 0.012, 0.006, 0.0025), -0.066 + k * 0.044, -0.148, 0.010);

    // ---- volant: perforovaná kůže, tři ramena, stříbrné spodní rameno s plaketou RS, tlačítka ----
    const base = new THREE.Group(); base.position.set(DX, 0.846, 0.392); base.rotation.x = 0.40; scene.add(base);
    const steer = new THREE.Group(); base.add(steer);
    const S = Kit.Parts(), R = 0.186, rimAt = function (a) { return [Math.cos(a) * R, Math.max(Math.sin(a) * R, -0.168), 0]; };
    const rim = [], seam = []; for (let k = 0; k < 40; k++) { const p = rimAt(k / 40 * Math.PI * 2); rim.push(p); seam.push([p[0] * 0.928, p[1] * 0.928, -0.0095]); }
    S.add(M.perf, Kit.tube(rim, 0.0162, 130, 14, true)); S.add(M.stitch, Kit.tube(seam, 0.0011, 130, 5, true));
    const plate = function (pts, depth, z) {
      const sh = new THREE.Shape(pts.map(function (p) { return new THREE.Vector2(p[0], p[1]); }));
      return Kit.at(new THREE.ExtrudeGeometry(sh, { depth: depth, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2 }), 0, 0, z);
    };
    [1, -1].forEach(function (s) {   // boční ramena s ovládáním
      S.add(M.leather, plate([[s * 0.050, 0.014], [s * 0.174, 0.012], [s * 0.174, -0.040], [s * 0.050, -0.052]], 0.010, -0.006));
      S.add(M.silver, Kit.at(Kit.rbox(0.062, 0.028, 0.008, 0.0035), s * 0.100, -0.012, -0.012));
      for (let k = 0; k < 3; k++) S.add(M.gloss, Kit.at(Kit.rbox(0.015, 0.018, 0.006, 0.0025), s * (0.082 + k * 0.018), -0.012, -0.017));
    });
    S.add(M.leather, plate([[-0.040, -0.058], [0.040, -0.058], [0.030, -0.165], [-0.030, -0.165]], 0.010, -0.006));
    S.add(M.silver, plate([[-0.026, -0.070], [0.026, -0.070], [0.018, -0.156], [-0.018, -0.156]], 0.004, -0.0125));
    S.add(M.leather, plate(Kit.round([[-0.074, 0.046], [0.074, 0.046], [0.052, -0.060], [-0.052, -0.060]], 0.026), 0.018, -0.022));   // kryt airbagu
    S.add(M.chrome, Kit.at(new THREE.TorusGeometry(0.0185, 0.0024, 8, 32), 0, -0.004, -0.0262)); S.add(M.gloss, Kit.at(new THREE.CircleGeometry(0.0170, 30), 0, -0.004, -0.0258, 0, Math.PI, 0));
    M.badge = basic(192, 96, function (g) { g.fillStyle = '#0b0c0e'; g.fillRect(4, 4, 184, 88); g.fillStyle = '#eef1f4'; g.font = 'italic 900 66px ' + FONT; g.fillText('RS', 92, 52); });
    S.add(M.badge, Kit.at(new THREE.PlaneGeometry(0.034, 0.017), 0, -0.120, -0.0165, 0, Math.PI, 0));
    const hands = K.gloves({ scene: scene, steer: steer, glove: M.skin, trim: M.skin, suit: M.jacket, cuff: M.cuff, at: rimAt, angle: 0.24, elbow: [DX, 0.27, 0.66, -0.06] });
    S.build(steer);
    // sloupek volantu a páčky
    P.add(M.black, Kit.at(new THREE.CylinderGeometry(0.036, 0.056, 0.26, 20), DX, 0.786, 0.520, Math.PI / 2 - 0.40), Kit.at(Kit.rbox(0.150, 0.082, 0.070, 0.028), DX, 0.822, 0.470, 0.40),
      Kit.tube([[DX + 0.05, 0.828, 0.478], [DX + 0.12, 0.862, 0.468], [DX + 0.188, 0.882, 0.458]], 0.0085, 14, 8), Kit.tube([[DX - 0.05, 0.828, 0.478], [DX - 0.12, 0.862, 0.468], [DX - 0.188, 0.882, 0.458]], 0.0085, 14, 8));

    // ---- středový tunel, šestistupňová páka v koženém vaku a ruční brzda ----
    P.add(M.low, Kit.at(Kit.rbox(0.250, 0.170, 0.700, 0.050), 0.0, 0.575, 0.330), Kit.at(Kit.rbox(0.215, 0.230, 0.110, 0.040), 0.0, 0.670, 0.650, -0.35), Kit.at(Kit.rbox(0.160, 0.095, 0.240, 0.035), 0.0, 0.690, -0.020));
    P.add(M.gloss, Kit.at(Kit.rbox(0.165, 0.012, 0.230, 0.005), 0.0, 0.665, 0.480)); P.add(M.silver, Kit.at(new THREE.TorusGeometry(0.062, 0.0060, 8, 32), 0.012, 0.673, 0.485, Math.PI / 2));
    P.add(M.leather, Kit.at(new THREE.ConeGeometry(0.060, 0.096, 24, 1, true), 0.012, 0.718, 0.485));
    const shift = new THREE.Group(); shift.position.set(0.012, 0.668, 0.485); scene.add(shift);
    const G = Kit.Parts(); G.add(M.chrome, Kit.tube([[0, 0, 0], [0, 0.085, -0.008], [0, 0.160, -0.026]], 0.0078, 20, 10)); G.add(M.chrome, Kit.at(new THREE.CylinderGeometry(0.0150, 0.0165, 0.016, 20), 0, 0.140, -0.021));
    G.add(M.leather, Kit.at(lathe([[0.016, -0.030], [0.022, -0.008], [0.028, 0.016], [0.024, 0.026], [0.012, 0.030], [0, 0.031]], 28), 0, 0.178, -0.030));
    M.gate = basic(128, 128, function (g) {
      g.fillStyle = '#c9ced4'; g.beginPath(); g.arc(64, 64, 62, 0, 7); g.fill(); g.strokeStyle = '#1a1c20'; g.lineWidth = 5;
      g.beginPath(); g.moveTo(30, 44); g.lineTo(30, 84); g.moveTo(64, 44); g.lineTo(64, 84); g.moveTo(98, 44); g.lineTo(98, 84); g.moveTo(30, 64); g.lineTo(98, 64); g.stroke();
      g.fillStyle = '#1a1c20'; g.font = 'bold 22px ' + FONT;
      [['1', 30, 28], ['3', 64, 28], ['5', 98, 28], ['2', 30, 101], ['4', 64, 101], ['6', 98, 101]].forEach(function (t) { g.fillText(t[0], t[1], t[2]); });
    });
    G.add(M.gate, Kit.at(new THREE.CircleGeometry(0.0205, 28), 0, 0.2102, -0.030, -Math.PI / 2, 0, Math.PI));
    G.build(shift);
    const hb = new THREE.Group(); hb.position.set(-0.062, 0.672, 0.130); scene.add(hb);
    const HB = Kit.Parts(); HB.add(M.black, Kit.at(Kit.rbox(0.030, 0.028, 0.140, 0.011), 0, 0, 0.075)); HB.add(M.leather, Kit.at(new THREE.CylinderGeometry(0.0165, 0.0155, 0.135, 18), 0, 0, 0.200, Math.PI / 2)); HB.add(M.chrome, Kit.at(new THREE.CylinderGeometry(0.0095, 0.0105, 0.016, 16), 0, 0, 0.275, Math.PI / 2)); HB.build(hb);

    // ---- dveře: výplň s látkou, loketní opěrka, klika, ovládání oken, reproduktor ----
    const inner = function (z0, z1, y0, y1, off, nu, nv) { return Kit.grid(nu, nv, function (i, j) { const z = z0 + (z1 - z0) * i / (nu - 1), y = y1 + (y0 - y1) * j / (nv - 1), p = SD(z, y, off); return [p[0], y, p[2]]; }, false); };
    P.both(M.dash, inner(1.18, -0.90, 0.955, 1.020, -0.028, 30, 4), inner(1.18, -0.90, 0.40, 0.975, -0.052, 30, 8)); P.both(M.cloth, inner(0.92, 0.10, 0.775, 0.915, -0.060, 14, 5));
    P.both(M.silver, Kit.ribbon(SD, [[0.950, 0.935], [0.40, 0.942], [-0.10, 0.950]], 0.016, -0.064));
    P.both(M.black, Kit.at(Kit.rbox(0.080, 0.042, 0.540, 0.018), 0.788, 0.760, 0.350)); P.both(M.chrome, Kit.at(Kit.rbox(0.014, 0.024, 0.100, 0.006), 0.798, 0.888, 0.800));
    P.both(M.gloss, Kit.at(Kit.rbox(0.050, 0.008, 0.130, 0.0035), 0.780, 0.784, 0.520)); [0.485, 0.550].forEach(function (z) { P.both(M.chrome, Kit.at(Kit.rbox(0.018, 0.008, 0.026, 0.0035), 0.778, 0.790, z)); });
    P.both(M.black, Kit.at(new THREE.CircleGeometry(0.085, 30), 0.796, 0.600, 0.880, 0, -Math.PI / 2, 0)); P.both(M.silver, Kit.at(new THREE.TorusGeometry(0.085, 0.006, 8, 36), 0.794, 0.600, 0.880, 0, Math.PI / 2, 0));
    P.both(M.visor, Kit.at(Kit.rbox(0.38, 0.105, 0.014, 0.006), 0.36, 1.408, 0.350, -1.22));

    // ---- zrcátka ----
    const live = !!o.mirrorTex, back = new THREE.MeshBasicMaterial({ color: 0xffffff, map: o.mirrorTex || null });
    P.add(M.black, K.facing(Kit.rbox(0.232, 0.066, 0.024, 0.011), 0.0, 1.338, 0.470, -0.40, 0.14), Kit.tube([[0, 1.345, 0.482], [0, 1.385, 0.478], [0, 1.405, 0.455]], 0.0075, 14, 8));
    P.add(live ? back : M.mirror, K.facing(K.mirrorPane(0.216, 0.052, 0, 1, 0, 1).rotateY(Math.PI).translate(0, 0, -0.0126), 0.0, 1.338, 0.470, -0.40, 0.14));
    [1, -1].forEach(function (s) {
      const x = s * 0.975, y = 1.062, z = 0.900, ry = s > 0 ? 0.34 : -0.66, a = s > 0 ? [0.62, 0.95] : [0.05, 0.38];
      P.add(o.paint, K.facing(Kit.rbox(0.214, 0.130, 0.086, 0.040).translate(0, 0, 0.044), x, y, z, ry, 0.02));
      P.add(M.black, K.facing(Kit.rbox(0.198, 0.114, 0.012, 0.0055), x, y, z, ry, 0.02), Kit.tube([[s * 0.830, 1.020, 0.920], [s * 0.880, 1.024, 0.915], [s * 0.915, 1.040, 0.912]], 0.018, 12, 10));
      P.add(live ? back : M.mirror, K.facing(K.mirrorPane(0.182, 0.100, a[0], a[1], 0, 1).rotateY(Math.PI).translate(0, 0, -0.0072), x, y, z, ry, 0.02));
    });
    P.build(scene);

    // ---- světlo ----
    const amb = new THREE.HemisphereLight(0xdfeaf2, 0x8f959b, 1.05), sun = new THREE.DirectionalLight(0xffdcae, 1.0);
    scene.add(amb, sun, sun.target);
    return K.motion({ scene: scene, camera: camera, eye: EYE, pitch: PITCH, steer: steer, base: base, dials: dials, drawGear: drawGear, shift: shift, handbrake: hb, leds: [], hands: hands,
      map: { to: nav.to, dot: dot, w: MW, h: MH }, rain: rain, sun: sun, amb: amb });
  }
  return { build: build };
})();
