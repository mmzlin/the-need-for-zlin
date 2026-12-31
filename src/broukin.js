// Kabina Brouka 1967: lakovaná plechová palubní deska s velkým kulatým tachometrem, čtvercovým palivoměrem, mřížkami
// a chromovou lištou, k tomu závodní výbava: dřevěný volant, otáčkoměr na desce, klec, vypínače a mapa trati na papíře.
// Tvar oken, střechy a kapoty je z broukbody.js, společné díly kabin z Interior.kit. Souřadnice jako u vozu, x = 0 je střed.
const BroukInterior = (function () {
  const EYE = [0.33, 1.225, -0.31], PITCH = -0.16, DX = 0.33;
  // Skutečné čelní sklo je nízké a z pohledu řidiče by zakrylo cestu. Uvnitř se proto pás oken natahuje dolů i nahoru.
  const vy = function (y) { return y > 1.13 ? 1.022 + (y - 1.13) * 1.60 : y > 0.93 ? 0.93 + (y - 0.93) * 0.46 : y; };
  const CREAM = '#efe8d2';

  function dial(kind, max, red) {   // bílé číslice na černém ciferníku, uprostřed šedá mísa
    return Kit.canvasTex(512, 512, function (g) {
      const c = 256, ang = function (v) { return (225 - v / max * 270) * Math.PI / 180; }, speed = kind === 'speed';
      g.fillStyle = '#0e0e0d'; g.fillRect(0, 0, 512, 512);
      const f = g.createRadialGradient(c - 30, c - 40, 10, c, c, 122);
      f.addColorStop(0, '#6b6a63'); f.addColorStop(1, '#3b3a36');
      g.fillStyle = f; g.beginPath(); g.arc(c, c, speed ? 118 : 96, 0, 7); g.fill();
      g.strokeStyle = '#8d8a7e'; g.lineWidth = 3; g.stroke();
      if (red) { g.strokeStyle = '#c8321e'; g.lineWidth = 22; g.beginPath(); g.arc(c, c, 226, -ang(red), -ang(max)); g.stroke(); }
      const step = speed ? 5 : 0.25, big = speed ? 20 : 1;
      for (let v = 0; v <= max + 1e-6; v += step) {
        const m = Math.abs(v / big - Math.round(v / big)) < 1e-6, a = ang(v), x = Math.cos(a), y = -Math.sin(a), r = m ? 208 : 222;
        g.strokeStyle = CREAM; g.lineWidth = m ? 9 : 4;
        g.beginPath(); g.moveTo(c + x * 240, c + y * 240); g.lineTo(c + x * r, c + y * r); g.stroke();
        if (!m || (speed && max > 140 && v % 40)) continue;
        g.fillStyle = CREAM; g.font = '700 ' + (speed ? 44 : 60) + 'px "Century Gothic", Futura, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(String(Math.round(v)), c + x * 164, c + y * 164);
      }
      g.fillStyle = CREAM; g.textAlign = 'center'; g.font = '700 27px Arial, sans-serif';
      g.fillText(speed ? 'km/h' : '×1000', c, c + (speed ? 62 : 60));
      if (speed) { g.fillStyle = '#0a0a0a'; g.fillRect(c - 62, c - 74, 124, 34); g.fillStyle = CREAM; g.font = '700 28px "Courier New", monospace'; g.fillText('0 1 9 6 7', c, c - 47); }
    });
  }

  function build(o) {
    const K = Interior.kit, env = o.env || null, lin = Kit.lin, B = BroukBody, W = B.WIN, scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(62, 1, 0.04, 12);
    const std = function (hex, rough, metal, more) { return new THREE.MeshStandardMaterial(Object.assign({ color: lin(hex), roughness: rough, metalness: metal, envMap: env, envMapIntensity: 0.5 }, more || {})); };
    const slots = Kit.canvasTex(256, 128, function (g) {   // svislé štěrbiny mřížek
      g.fillStyle = '#ab966f'; g.fillRect(0, 0, 256, 128);
      for (let x = 6; x < 256; x += 16) { g.fillStyle = '#14110d'; g.fillRect(x, 0, 7, 128); g.fillStyle = 'rgba(255,248,226,0.55)'; g.fillRect(x + 7, 0, 2, 128); }
    });
    const M = {
      paint: std(0xab966f, 0.3, 0, { envMapIntensity: 0.55, side: THREE.DoubleSide }), slots: std(0xffffff, 0.45, 0, { map: slots, envMapIntensity: 0.3, side: THREE.DoubleSide }),
      pad: std(0xffffff, 0.9, 0, { map: K.noiseTex([34, 32, 30], 20, 9), envMapIntensity: 0.25, side: THREE.DoubleSide }),
      vinyl: std(0xffffff, 0.7, 0, { map: K.noiseTex([92, 58, 36], 24, 7), envMapIntensity: 0.3, side: THREE.DoubleSide }),
      head: std(0xffffff, 0.95, 0, { side: THREE.BackSide, envMapIntensity: 0.4, map: Kit.canvasTex(64, 64, function (g) { g.fillStyle = '#d9d0b8'; g.fillRect(0, 0, 64, 64); g.fillStyle = '#b3a98f'; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.beginPath(); g.arc(8 + i * 16, 8 + j * 16, 2.2, 0, 7); g.fill(); } }, 14, 14) }),
      chrome: std(0xe2e5e8, 0.1, 1, { envMapIntensity: 1.15, side: THREE.DoubleSide }), alu: std(0xb9bdc1, 0.34, 0.9, { envMapIntensity: 0.9 }), black: std(0x0c0c0c, 0.7, 0, { side: THREE.DoubleSide, envMapIntensity: 0.25 }),
      ivory: std(0xe9ddbd, 0.32, 0, { envMapIntensity: 0.6 }), wood: std(0xffffff, 0.3, 0, { envMapIntensity: 0.6, map: Kit.canvasTex(256, 64, function (g, w, h) {
        g.fillStyle = '#7d4a22'; g.fillRect(0, 0, w, h);
        for (let k = 0; k < 26; k++) { g.strokeStyle = k % 3 ? 'rgba(52,25,8,0.35)' : 'rgba(196,132,72,0.35)'; g.lineWidth = 1 + k % 3; g.beginPath(); const y = k / 26 * h; g.moveTo(0, y); for (let x = 0; x <= w; x += 16) g.lineTo(x, y + Math.sin(x * Math.PI / 128 + k) * 2.4); g.stroke(); }
      }, 6, 1) }),
      cage: std(0xe6dfcc, 0.4, 0, { envMapIntensity: 0.45 }), red: std(0xb3202a, 0.4, 0), brown: std(0x4a2b1c, 0.75, 0), glove: std(0xffffff, 0.75, 0, { map: K.noiseTex([104, 62, 34], 30, 3), envMapIntensity: 0.25 }),
      suit: std(0xcfc5ab, 0.9, 0, { envMapIntensity: 0.25 }), orange: std(0xc8622a, 0.6, 0), mirror: std(0xaebfca, 0.02, 1, { envMapIntensity: 1.2 }), needle: new THREE.MeshBasicMaterial({ color: lin(0xf6efd8) }), green: new THREE.MeshBasicMaterial({ color: lin(0x3fd06a) })
    };
    const P = Kit.Parts();
    const tall = function (g) { const a = g.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, vy(a.getY(i))); g.computeVertexNormals(); return g; };
    const pt = function (p) { return [p[0], vy(p[1]), p[2]]; };
    // jen trojúhelníky, jejichž všechny vrcholy vyhoví podmínce
    const only = function (src, ok) {
      const g = src.clone(), a = g.attributes.position, idx = g.index.array, out = [], pass = function (i) { return ok(a.getX(i), a.getY(i), a.getZ(i)); };
      for (let k = 0; k < idx.length; k += 3) if (pass(idx[k]) && pass(idx[k + 1]) && pass(idx[k + 2])) out.push(idx[k], idx[k + 1], idx[k + 2]);
      g.setIndex(out);
      return out.length ? g : null;
    };

    // ---- plášť: strop se sloupky, rámy oken, vpředu kapota a blatníky tak, jak jsou zvenku ----
    scene.add(new THREE.Mesh(tall(only(o.cabinGeo, function (x, y, z) { return z < 0.70 && y > 0.86; })), M.head));
    o.skin.forEach(function (m) {
      const g = m.material.transparent && !m.material.polygonOffset ? null : only(m.geometry, function (x, y, z) { return z > 0.64 && y > 0.60; });
      if (g) scene.add(new THREE.Mesh(g, m.material));
    });
    const SC = B.onScreen, SD = B.onSide, FL = B.onFlank;
    P.add(M.black, tall(Kit.patch(SC, Kit.inset(W.front, -0.018), -0.006, 3, Kit.inset(W.front, 0.012))));
    P.both(M.black, tall(Kit.patch(SD, Kit.inset(W.door, -0.014), -0.006, 3, Kit.inset(W.door, 0.010))), tall(Kit.patch(SD, Kit.inset(W.quarter, -0.014), -0.006, 3, Kit.inset(W.quarter, 0.010))));
    P.both(M.chrome, Kit.tube([pt(SD(0.262, 0.985, -0.006)), pt(SD(0.196, 1.340, -0.006))], 0.0065, 4, 8));   // sloupek větračky
    const seam = []; for (let i = 0; i <= 20; i++) seam.push(pt(SC(-0.50 + i * 0.05, 1.130, -0.004)));
    P.add(M.black, Kit.tube(seam, 0.012, 60, 8));
    P.both(M.pad, Kit.at(Kit.rbox(0.30, 0.11, 0.012, 0.005), 0.29, vy(1.405) + 0.004, 0.235, -1.02));   // sluneční clony
    const onGlass = function (x, up, off) { return pt(SC(Math.max(-0.51, Math.min(0.51, x)), -up, off)); };
    const rain = K.rainGlass({ scene: scene, mat: M.black, onGlass: onGlass, arms: [[0.40, -1.150, 0.265], [-0.06, -1.150, 0.265]], pane: tall(Kit.patch(SC, Kit.inset(W.front, 0.010), 0.003, 2)) });

    // ---- palubní deska: ohnutý lakovaný plech ----
    const prof = [[0.60, 1.000], [0.52, 1.006], [0.455, 1.004], [0.418, 0.990], [0.404, 0.962], [0.408, 0.90], [0.418, 0.83], [0.430, 0.792], [0.446, 0.780], [0.470, 0.786]];
    const pz = Kit.curve(prof.map(function (p, i) { return [i, p[0]]; })), py = Kit.curve(prof.map(function (p, i) { return [i, p[1]]; }));
    P.add(M.paint, Kit.grid(41, 40, function (i, j) { const x = -0.66 + 1.32 * i / 40, t = j / 39 * 9; return [x, py(t), pz(t) - 0.03 * Math.pow(Math.abs(x) / 0.66, 4)]; }, true));
    P.add(M.pad, Kit.grid(33, 5, function (i, j) { const x = -0.62 + 1.24 * i / 32, t = j / 4; return [x, 1.008 + 0.010 * Math.sin(t * Math.PI), 0.66 - 0.225 * t]; }, true));
    const slant = 0.145, faceZ = function (y, x) {   // přesná hloubka plechu ve výšce y
      let a = 3.4, b = 7;
      for (let k = 0; k < 18; k++) { const m = (a + b) / 2; if (py(m) > y) a = m; else b = m; }
      return pz(a) - 0.03 * Math.pow(Math.abs(x) / 0.66, 4);
    };
    const put = function (m, g, x, y, off, rz) { P.add(m, Kit.at(Kit.at(g, 0, 0, 0, 0, Math.PI, 0), x, y, faceZ(y, x) - (off || 0.002), -slant * 0.6, 0, rz || 0)); };   // díl otočený čelem k řidiči
    const decal = function (pts, off) {   // plochý díl přesně podle plechu, popisek čitelný od řidiče
      const g = Kit.patch(function (x, y, d) { return [x, y, faceZ(y, x) - (d || 0)]; }, pts, off, 3), u = g.attributes.uv;
      for (let i = 0; i < u.count; i++) u.setX(i, 1 - u.getX(i));
      g.computeVertexNormals();
      return g;
    };
    const YC = 0.888;
    [[[0.442, YC + 0.010], [0.605, YC + 0.010], [0.590, YC + 0.062], [0.428, YC + 0.066]], [[0.442, YC - 0.010], [0.605, YC - 0.010], [0.585, YC - 0.055], [0.432, YC - 0.060]],
      [[0.112, YC + 0.034], [0.232, YC + 0.034], [0.246, YC + 0.066], [0.104, YC + 0.066]], [[0.112, YC - 0.034], [0.232, YC - 0.034], [0.244, YC - 0.062], [0.106, YC - 0.062]]].forEach(function (q) { const r = Kit.round(q, 0.010); P.add(M.slots, decal(r, 0.0018)); P.add(M.paint, Kit.tube(r.concat([r[0]]).map(function (p) { return [p[0], p[1], faceZ(p[1], p[0]) - 0.002]; }), 0.0032, 60, 6)); });
    const bar = function (x0, x1) { P.add(M.chrome, Kit.tube([0, 1, 2, 3, 4].map(function (k) { const x = x0 + (x1 - x0) * k / 4; return [x, YC, faceZ(YC, x) - 0.003]; }), 0.0052, 20, 8)); };
    bar(0.415, 0.612); bar(0.205, 0.250); bar(-0.605, -0.235);

    // budíky: tachometr v desce, otáčkoměr v pouzdře nahoře
    const max = Physics.tuning.top > 34 ? 220 : 140;
    const gauge = function (kind, x, y, z, R, rx, top) {
      const g = new THREE.Group();
      g.position.set(x, y, z); g.rotation.set(rx, Math.PI, 0, 'YXZ');
      g.add(new THREE.Mesh(new THREE.CircleGeometry(R, 48), new THREE.MeshBasicMaterial({ map: dial(kind, top, kind === 'tach' ? 7 : 0) })));
      const Q = Kit.Parts(), ring = [[R - 0.004, 0.002], [R + 0.001, 0.012], [R + 0.007, 0.015], [R + 0.012, 0.010], [R + 0.013, -0.004]];
      Q.add(M.chrome, Kit.at(Kit.weldSoft(new THREE.LatheGeometry(ring.map(function (p) { return new THREE.Vector2(p[0], p[1]); }), 48)), 0, 0, 0, Math.PI / 2));
      if (kind === 'tach') Q.add(M.black, Kit.at(new THREE.CylinderGeometry(R + 0.010, R * 0.72, 0.075, 32), 0, 0, -0.040, Math.PI / 2));
      const hand = new THREE.Group(), sh = new THREE.Shape();
      sh.moveTo(-0.0024, -0.016); sh.lineTo(0.0024, -0.016); sh.lineTo(0.0009, R * 0.86); sh.lineTo(-0.0009, R * 0.86); sh.closePath();
      const n = new THREE.Mesh(new THREE.ShapeGeometry(sh), M.needle), cap = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0095, 0.006, 20), M.chrome);
      n.position.z = 0.004; cap.rotation.x = Math.PI / 2; cap.position.z = 0.006;
      hand.add(n, cap); g.add(hand); Q.build(g); scene.add(g);
      return { needle: hand, turn: function (v) { hand.rotation.z = (225 - Math.min(top, v) / top * 270 - 90) * Math.PI / 180; } };
    };
    const dials = { speed: gauge('speed', DX, YC + 0.002, faceZ(YC, DX) - 0.006, 0.070, 0.16, max), tach: gauge('tach', 0.128, 1.052, 0.430, 0.041, 0.13, 8) };
    P.add(M.chrome, Kit.at(new THREE.CylinderGeometry(0.010, 0.016, 0.03, 14), 0.128, 1.004, 0.470));
    // čtvercový palivoměr
    M.fuel = new THREE.MeshBasicMaterial({ map: Kit.canvasTex(192, 192, function (g) {
      g.fillStyle = '#11110f'; g.fillRect(0, 0, 192, 192); g.fillStyle = '#8f8d83'; g.fillRect(0, 118, 192, 74);
      g.strokeStyle = CREAM; g.lineWidth = 7; g.beginPath(); g.arc(96, 128, 78, Math.PI * 1.22, Math.PI * 1.78); g.stroke();
      g.fillStyle = CREAM; g.font = '700 26px Arial, sans-serif'; g.textAlign = 'center'; g.fillText('0', 30, 52); g.fillText('½', 96, 38); g.fillText('1', 162, 52);
      g.lineWidth = 6; g.beginPath(); g.moveTo(96, 128); g.lineTo(142, 72); g.stroke(); g.fillStyle = '#11110f'; g.font = '700 25px Arial, sans-serif'; g.fillText('PALIVO', 96, 164);
    }) });
    put(M.chrome, Kit.rbox(0.062, 0.062, 0.014, 0.006), 0.172, YC, 0.004); put(M.fuel, new THREE.PlaneGeometry(0.048, 0.048), 0.172, YC, 0.0125);
    // slonovinové ovladače a červený startér
    const knob = function (x, y, m, r) { put(M.chrome, Kit.at(new THREE.CylinderGeometry(r * 1.05, r * 1.15, 0.004, 22), 0, 0, 0, Math.PI / 2), x, y, 0.002); put(m, Kit.at(new THREE.CylinderGeometry(r * 0.45, r * 0.5, 0.022, 14), 0, 0, 0, Math.PI / 2), x, y, 0.010); put(m, Kit.at(Kit.weldSoft(new THREE.LatheGeometry([[0.0001, 0.006], [r * 0.7, 0.005], [r, 0], [r * 0.92, -0.006], [r * 0.4, -0.009]].map(function (p) { return new THREE.Vector2(p[0], p[1]); }), 24)), 0, 0, 0, Math.PI / 2), x, y, 0.024); };
    knob(0.068, 0.945, M.ivory, 0.0125); knob(0.068, 0.838, M.ivory, 0.0125); knob(0.612, 0.822, M.ivory, 0.0115);
    put(M.alu, Kit.rbox(0.160, 0.030, 0.004, 0.0015), -0.105, 0.820, 0.003);
    for (let k = 0; k < 4; k++) { put(M.chrome, Kit.at(new THREE.CylinderGeometry(0.006, 0.006, 0.005, 12), 0, 0, 0, Math.PI / 2), -0.045 - k * 0.030, 0.820, 0.007); put(M.chrome, Kit.at(new THREE.CylinderGeometry(0.0034, 0.0022, 0.022, 10), 0, 0, 0, Math.PI / 2 + (k % 2 ? 0.45 : -0.45)), -0.045 - k * 0.030, 0.820 + (k % 2 ? -0.004 : 0.004), 0.017); }
    put(M.red, Kit.at(new THREE.CylinderGeometry(0.0095, 0.0105, 0.010, 20), 0, 0, 0, Math.PI / 2), -0.168, 0.820, 0.009);
    [0.355, 0.305].forEach(function (x, i) { P.add(i ? M.green : M.needle, Kit.at(new THREE.CircleGeometry(0.0034, 12), x, YC - 0.043, faceZ(YC, x) - 0.0092, 0, Math.PI, 0)); });

    // mapa trati na papíře v kovové svorce, tečka ukazuje polohu
    const nav = K.navMap(o.road, { bg: ['#efe5c8', '#e2d4ad'], grid: 'rgba(120,96,60,0.16)', path: ['#8a7b58', '#8c2f1c', '#d9653a'], head: '#e8dcb9', title: '#33261a', sub: '#7b6540' });
    const card = new THREE.Group(); card.position.set(-0.088, 0.905, faceZ(0.905, 0.088) - 0.012); card.rotation.set(0.10, 0, 0.012, 'YXZ'); scene.add(card);
    const C = Kit.Parts(), MW = 0.196, MH = 0.1225;
    C.add(M.alu, Kit.rbox(MW + 0.018, MH + 0.020, 0.005, 0.002)); C.add(M.chrome, Kit.at(Kit.rbox(0.058, 0.018, 0.010, 0.004), 0, MH / 2 + 0.004, -0.005), Kit.at(new THREE.TorusGeometry(0.008, 0.0018, 6, 18), 0, MH / 2 + 0.017, -0.004)); C.build(card);
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(MW, MH), new THREE.MeshStandardMaterial({ map: nav.tex, roughness: 0.95 }));
    paper.position.z = -0.0034; paper.rotation.y = Math.PI; card.add(paper);
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.0046, 18), new THREE.MeshBasicMaterial({ color: lin(0x17130f) })), core = new THREE.Mesh(new THREE.CircleGeometry(0.0030, 18), new THREE.MeshBasicMaterial({ color: lin(0xffd23a) }));
    dot.position.z = 0.0006; core.position.z = 0.0004; dot.add(core); paper.add(dot);

    // schránka před spolujezdcem: obrys, knoflík, nápis, madlo
    const lid = Kit.round([[-0.232, 0.818], [-0.604, 0.822], [-0.600, 0.952], [-0.232, 0.956]], 0.022);
    P.add(M.black, Kit.tube(lid.concat([lid[0]]).map(function (p) { return [p[0], p[1], faceZ(p[1], p[0]) - 0.0004]; }), 0.0018, 90, 5));
    put(M.chrome, Kit.at(new THREE.CylinderGeometry(0.008, 0.009, 0.010, 18), 0, 0, 0, Math.PI / 2), -0.262, 0.930, 0.005);
    M.name = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, map: Kit.canvasTex(512, 64, function (g) { g.fillStyle = '#4a2b1c'; g.font = 'italic 900 48px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('the need for zlin', 256, 34); }) });
    P.add(M.name, decal([[-0.320, 0.839], [-0.320, 0.864], [-0.520, 0.864], [-0.520, 0.839]], 0.0015));
    P.add(M.ivory, Kit.tube([[-0.36, 0.985, 0.408], [-0.37, 0.985, 0.372], [-0.47, 0.985, 0.366], [-0.57, 0.985, 0.372], [-0.58, 0.985, 0.408]], 0.0085, 40, 10));
    [-0.365, -0.575].forEach(function (x) { P.add(M.chrome, Kit.at(new THREE.CylinderGeometry(0.012, 0.013, 0.012, 16), x, 0.985, 0.402, Math.PI / 2)); });
    P.add(M.black, Kit.grid(9, 5, function (i, j) { return [-0.64 + 1.28 * i / 8, 0.79 - 0.42 * j / 4, 0.47 + 0.18 * j / 4]; }, true), Kit.at(new THREE.BoxGeometry(1.4, 0.02, 2.2), 0, 0.32, -0.2));

    // ---- volant: dřevěný věnec, tři vrtaná hliníková ramena ----
    const base = new THREE.Group(); base.position.set(DX, 0.838, 0.205); base.rotation.x = 0.40; scene.add(base);
    const steer = new THREE.Group(); base.add(steer);
    const S = Kit.Parts(), R = 0.182, rimAt = function (a) { return [Math.cos(a) * R, Math.sin(a) * R, 0]; };
    S.add(M.wood, new THREE.TorusGeometry(R, 0.0135, 14, 72)); S.add(M.alu, new THREE.TorusGeometry(R - 0.0125, 0.0028, 8, 72));
    for (let k = 0; k < 24; k++) { const a = (k + 0.5) / 24 * Math.PI * 2; S.add(M.alu, Kit.at(new THREE.SphereGeometry(0.0026, 8, 6), Math.cos(a) * R, Math.sin(a) * R, -0.0128)); }
    S.add(M.orange, Kit.at(new THREE.CylinderGeometry(0.0142, 0.0142, 0.018, 18), 0, R, 0, 0, 0, Math.PI / 2));
    [0, Math.PI, -Math.PI / 2].forEach(function (a) {
      const sh = new THREE.Shape([[0.030, -0.0215], [0.110, -0.0145], [R - 0.008, -0.0185], [R - 0.008, 0.0185], [0.110, 0.0145], [0.030, 0.0215]].map(function (p) { return new THREE.Vector2(p[0], p[1]); }));
      [[0.066, 0.0100], [0.096, 0.0085], [0.123, 0.0074], [0.147, 0.0064]].forEach(function (h) { const q = new THREE.Path(); q.absarc(h[0], 0, h[1], 0, Math.PI * 2, true); sh.holes.push(q); });
      S.add(M.alu, Kit.at(new THREE.ExtrudeGeometry(sh, { depth: 0.003, bevelEnabled: true, bevelThickness: 0.0008, bevelSize: 0.0008, bevelSegments: 1, curveSegments: 10 }), 0, 0, -0.002, 0, 0, a));
    });
    S.add(M.alu, Kit.at(new THREE.CylinderGeometry(0.040, 0.044, 0.012, 36), 0, 0, -0.004, Math.PI / 2)); S.add(M.black, Kit.at(Kit.weldSoft(new THREE.LatheGeometry([[0.0001, 0.016], [0.018, 0.0145], [0.028, 0.009], [0.031, 0]].map(function (p) { return new THREE.Vector2(p[0], p[1]); }), 36)), 0, 0, -0.010, -Math.PI / 2));
    M.horn = new THREE.MeshBasicMaterial({ map: Kit.canvasTex(128, 128, function (g) { g.fillStyle = '#0c0c0c'; g.fillRect(0, 0, 128, 128); g.fillStyle = CREAM; g.beginPath(); g.arc(64, 64, 58, 0, 7); g.fill(); g.fillStyle = '#17130f'; g.font = '900 74px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(BROUK_NUMBER, 64, 69); }) });
    S.add(M.horn, Kit.at(new THREE.CircleGeometry(0.0165, 28), 0, 0, -0.0268, 0, Math.PI, 0));
    for (let k = 0; k < 6; k++) { const a = k / 6 * Math.PI * 2; S.add(M.chrome, Kit.at(new THREE.CylinderGeometry(0.0026, 0.0026, 0.004, 8), Math.cos(a) * 0.0355, Math.sin(a) * 0.0355, -0.011, Math.PI / 2)); }
    const hands = K.gloves({ scene: scene, steer: steer, glove: M.glove, trim: M.orange, suit: M.suit, cuff: M.brown, at: rimAt, angle: 0.24, elbow: [DX, 0.29, 0.62, -0.34] });
    S.build(steer);
    P.add(M.black, Kit.at(new THREE.CylinderGeometry(0.026, 0.034, 0.22, 20), DX, 0.785, 0.325, Math.PI / 2 - 0.40)); P.add(M.chrome, Kit.at(new THREE.CylinderGeometry(0.0275, 0.0275, 0.012, 24), DX, 0.822, 0.240, Math.PI / 2 - 0.40));
    P.add(M.chrome, Kit.tube([[DX + 0.02, 0.815, 0.275], [DX + 0.10, 0.838, 0.268], [DX + 0.170, 0.862, 0.262]], 0.0042, 14, 8)); P.add(M.ivory, Kit.at(new THREE.SphereGeometry(0.0105, 16, 12), DX + 0.174, 0.863, 0.262));

    // ---- dlouhá řadicí páka a ruční brzda na tunelu ----
    const shift = new THREE.Group(); shift.position.set(0.0, 0.40, 0.17); scene.add(shift);
    const G = Kit.Parts();
    G.add(M.chrome, Kit.tube([[0, 0, 0], [0, 0.16, 0.012], [0, 0.32, 0.004], [0, 0.448, -0.014]], 0.0062, 30, 10)); G.add(M.ivory, Kit.at(new THREE.SphereGeometry(0.0245, 24, 18), 0, 0.466, -0.016, 0, 0, 0, 1, 1.1, 1)); G.add(M.chrome, Kit.at(new THREE.CylinderGeometry(0.0095, 0.0125, 0.012, 16), 0, 0.440, -0.013)); G.build(shift);
    const hb = new THREE.Group(); hb.position.set(0.072, 0.40, 0.10); scene.add(hb);
    const HB = Kit.Parts(); HB.add(M.chrome, Kit.at(new THREE.CylinderGeometry(0.0065, 0.008, 0.34, 12), 0, 0.17, 0)); HB.add(M.wood, Kit.at(new THREE.CylinderGeometry(0.0135, 0.0125, 0.085, 16), 0, 0.375, 0)); HB.add(M.red, Kit.at(new THREE.CylinderGeometry(0.0065, 0.0065, 0.012, 14), 0, 0.422, 0)); HB.build(hb);
    P.add(M.pad, Kit.at(Kit.rbox(0.20, 0.16, 1.1, 0.05), 0.02, 0.36, 0.0));

    // ---- dveře: lakovaný lem, koženková výplň, klika okna, poutko ----
    P.both(M.paint, Kit.grid(25, 6, function (i, j) { const z = 0.70 - 1.35 * i / 24, y = 0.945 - 0.11 * j / 5, p = FL(z, Math.min(y, 0.90), -0.020 - 0.012 * Math.sin(j / 5 * Math.PI)); return [p[0], y + 0.012, p[2]]; }, false));
    P.both(M.vinyl, Kit.grid(49, 14, function (i, j) { const z = 0.56 - 1.10 * i / 48, y = 0.850 - 0.46 * j / 13, p = FL(z, y, -0.040 + 0.0035 * Math.abs(Math.sin(i / 48 * Math.PI * 12))); return p; }, false)); P.both(M.black, Kit.grid(5, 5, function (i, j) { return FL(0.80 - 0.06 * i, 0.86 - 0.46 * j / 4, -0.030); }, false));
    const trimL = []; for (let i = 0; i <= 14; i++) { const p = FL(0.55 - 1.08 * i / 14, 0.845, -0.042); trimL.push([p[0], p[1], p[2]]); }
    P.both(M.chrome, Kit.tube(trimL, 0.0045, 50, 6));
    const cq = FL(0.27, 0.735, -0.046); P.both(M.chrome, Kit.at(new THREE.CylinderGeometry(0.017, 0.020, 0.012, 20), cq[0], cq[1], cq[2], 0, 0, Math.PI / 2), Kit.tube([[cq[0] - 0.010, cq[1], cq[2]], [cq[0] - 0.022, cq[1] - 0.035, cq[2] - 0.03], [cq[0] - 0.024, cq[1] - 0.075, cq[2] - 0.055]], 0.0055, 14, 8)); P.both(M.ivory, Kit.at(new THREE.SphereGeometry(0.0125, 14, 10), cq[0] - 0.038, cq[1] - 0.078, cq[2] - 0.057));
    const sq = FL(0.10, 0.775, -0.045); P.both(M.brown, Kit.tube([[sq[0], sq[1], 0.20], [sq[0] - 0.034, sq[1] - 0.008, 0.14], [sq[0] - 0.036, sq[1] - 0.008, 0.02], [sq[0], sq[1], -0.04]], 0.010, 26, 8));

    // ---- ochranná klec ----
    const pipe = function (l, r) { return Kit.tube(l.map(pt), r, 50, 12); };
    const post = [[0.585, 0.38, 0.325], [0.585, 0.92, 0.335], [0.566, 1.10, 0.325], [0.525, 1.235, 0.265], [0.462, 1.355, 0.120], [0.445, 1.385, -0.10], [0.43, 1.392, -0.45]];
    const line = new THREE.CatmullRomCurve3(post.map(function (p) { const q = pt(p); return new THREE.Vector3(q[0], q[1], q[2]); }));
    const foam = Kit.tube([0.300, 0.325, 0.350, 0.375, 0.400].map(function (t) { return line.getPoint(t).toArray(); }), 0.0225, 14, 14);
    P.both(M.cage, pipe(post, 0.0175), Kit.tube([[0.585, 0.74, 0.33], [0.600, 0.50, -0.50]], 0.015, 8, 10));
    P.add(M.cage, pipe([[0.462, 1.358, 0.115], [0.25, 1.388, 0.130], [-0.25, 1.388, 0.130], [-0.462, 1.358, 0.115]], 0.0165));
    P.both(M.brown, foam);   // pěnová ochrana

    // ---- zrcátka ----
    const live = !!o.mirrorTex, back = new THREE.MeshBasicMaterial({ color: 0xffffff, map: o.mirrorTex || null });
    const place = function (g, x, y, z, ry, rx) { return g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')).setPosition(x, y, z)); };
    P.add(M.chrome, place(Kit.rbox(0.226, 0.060, 0.020, 0.0095), 0, 1.352, 0.205, -0.34, 0.12), Kit.tube([[0, 1.36, 0.215], [0, 1.44, 0.225], pt([0, 1.415, 0.262])], 0.0055, 16, 8));
    P.add(live ? back : M.mirror, place(K.mirrorPane(0.210, 0.046, 0, 1, 0, 1).rotateY(Math.PI).translate(0, 0, -0.0108), 0, 1.352, 0.205, -0.34, 0.12));
    [1, -1].forEach(function (s) {
      const x = s * 0.775, y = 1.040, z = 0.500, ry = s > 0 ? 0.26 : -0.52, cup = new THREE.LatheGeometry([[0.0001, 0.040], [0.026, 0.036], [0.046, 0.021], [0.054, 0.002], [0.054, -0.006], [0.050, -0.009]].map(function (p) { return new THREE.Vector2(p[0], p[1]); }), 32);
      P.add(M.chrome, place(Kit.at(cup, 0, 0, 0, Math.PI / 2), x, y, z, ry, 0), Kit.tube([[s * 0.665, 0.950, 0.545], [s * 0.715, 0.975, 0.540], [x, y - 0.045, z + 0.012]], 0.0058, 14, 8));
      const g = new THREE.CircleGeometry(0.0505, 32), u = g.attributes.uv, a = s > 0 ? [0.60, 0.92] : [0.08, 0.40];
      for (let i = 0; i < u.count; i++) u.setXY(i, a[1] + (a[0] - a[1]) * u.getX(i), u.getY(i));
      P.add(live ? back : M.mirror, place(Kit.at(g, 0, 0, -0.0085, 0, Math.PI, 0), x, y, z, ry, 0));
    });
    P.build(scene);

    // ---- světlo ----
    const amb = new THREE.HemisphereLight(0xdfeaf2, 0x9a8f80, 1.05), sun = new THREE.DirectionalLight(0xffdcae, 1.0);
    scene.add(amb, sun, sun.target);
    return K.motion({ scene: scene, camera: camera, eye: EYE, pitch: PITCH, steer: steer, base: base, dials: dials, shift: shift, handbrake: hb, leds: [], hands: hands,
      map: { to: nav.to, dot: dot, w: MW, h: MH }, rain: rain, sun: sun, amb: amb });
  }
  return { build: build };
})();
