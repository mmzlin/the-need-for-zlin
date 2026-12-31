// Závodní výbava kupé: velké zadní křídlo, předkřídlo se vzpěrami, lemy blatníků, difuzor, nasávání na střeše,
// žaluzie, tažná oka, mlhové světlo a polep se startovním číslem. Díly sedají na plochy z carbody.js.
const RACE_NUMBER = '76';

const RaceKit = (function () {
  const B = CarBody, S = B.onSkirt, T = B.onTop, CT = B.onCabTop, sZ = B.sOfZ;
  const sF = function (x) { return B.sOfX(x, false); }, sR = function (x) { return B.sOfX(x, true); };

  function flip(g, u, v) { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, u ? 1 - a.getX(i) : a.getX(i), v ? 1 - a.getY(i) : a.getY(i)); return g; }
  function rect(x0, x1, y0, y1) { return [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; }

  // profil křídla: tětiva c, tloušťka h, prohnutí dolů (přítlak); bod t 0–1 po obvodu, x = 0 náběžná hrana, záporné z dozadu
  function foil(t, c, h, camber) {
    const top = t < 0.5, u = top ? t * 2 : 2 - t * 2, q = u * u, line = -camber * 4 * q * (1 - q), th = h * 2.6 * (0.2969 * Math.sqrt(q) - 0.126 * q - 0.3516 * q * q + 0.2843 * q * q * q - 0.1015 * q * q * q * q);
    return [-c * q, line + (top ? th : -th)];
  }
  function plane(span, c, h, camber, y, z, tilt, sweep) {
    return Kit.weldSoft(Kit.grid(31, 33, function (i, j) {
      const x = -span + 2 * span * i / 30, u = Math.abs(x) / span, p = foil(j / 32, c, h, camber), k = Math.cos(tilt), s = Math.sin(tilt), dip = -0.022 * Kit.smooth(0.5, 0.95, u);
      return [x, y + dip + p[1] * k - p[0] * s, z - sweep * u * u + p[0] * k + p[1] * s];
    }, false));
  }

  function wing(P, M) {
    const y = 1.335, z = -1.80, span = 0.815;
    P.add(M.carbon, plane(span, 0.29, 0.034, 0.030, y, z, 0.13, 0), plane(span, 0.105, 0.016, 0.014, y + 0.066, z - 0.272, 0.52, 0));
    P.add(M.raceRed, Kit.at(new THREE.BoxGeometry(span * 2, 0.013, 0.005), 0, y + 0.127, z - 0.366));   // hrana na klapce
    // bočnice s výřezem
    const plate = Kit.round([[z + 0.045, y + 0.055], [z - 0.40, y + 0.150], [z - 0.415, y - 0.075], [z - 0.30, y - 0.165], [z - 0.02, y - 0.10]], 0.035);
    P.both(M.gloss, Kit.extrudeX(plate, span, span + 0.013, 0.003));
    P.both(M.raceRed, Kit.extrudeX(Kit.round([[z - 0.03, y + 0.040], [z - 0.385, y + 0.115], [z - 0.39, y + 0.085], [z - 0.03, y + 0.016]], 0.01), span + 0.012, span + 0.0155, 0));
    // vzpěry „labutí krk“: vyrůstají z víka kufru a chytají křídlo shora
    const base = T(0.40, -1.72, 0);
    P.both(M.gloss, Kit.weldSoft(Kit.extrudeX([[base[2] + 0.085, base[1] - 0.02], [base[2] - 0.10, base[1] - 0.02], [base[2] - 0.055, base[1] + 0.13], [base[2] - 0.045, base[1] + 0.27], [z - 0.16, y + 0.074], [z - 0.21, y + 0.050], [z - 0.215, y + 0.012], [z - 0.055, y + 0.020], [z - 0.02, y + 0.062], [z + 0.005, y + 0.052], [base[2] + 0.055, base[1] + 0.25], [base[2] + 0.045, base[1] + 0.12]].map(function (p) { return p; }), 0.394, 0.406, 0)));
    P.both(M.steel, Kit.at(new THREE.CylinderGeometry(0.008, 0.008, 0.022, 8), 0.40, base[1] + 0.03, base[2] + 0.02, 0, 0, Math.PI / 2), Kit.at(new THREE.CylinderGeometry(0.008, 0.008, 0.022, 8), 0.40, y + 0.045, z - 0.10, 0, 0, Math.PI / 2));
    // nápis na horní straně křídla, čitelný zezadu
    const text = Kit.grid(9, 5, function (i, j) { const x = 0.50 - 1.0 * i / 8, t = 0.20 + 0.18 * (1 - j / 4), p = foil(t, 0.29, 0.034, 0.030), k = Math.cos(0.13), s = Math.sin(0.13); return [x, y + p[1] * k - p[0] * s + 0.003, z + p[0] * k + p[1] * s]; }, false);
    P.add(M.wingText, text);
  }

  function front(P, M) {
    // předkřídlo přes celou šířku, vpředu zahnuté, se svislými konci
    const line = [];
    for (let i = -34; i <= 34; i++) { const s = i / 34 * sF(0.86), p = B.plan(Math.abs(s)), sg = Math.sign(s); line.push([sg * (p.x + p.nx * 0.05), p.z + p.nz * 0.095, sg * p.x * 0.88, p.z - 0.2]); }
    P.add(M.carbon, Kit.weldSoft(Kit.grid(line.length, 6, function (i, j) {
      const q = line[i], e = [[1, 0.172], [0, 0.172], [0, 0.176], [0, 0.160], [0, 0.156], [1, 0.156]][j];
      return e[0] ? [q[2], e[1], q[3]] : [q[0], e[1], q[1]];
    }, true)));
    P.add(M.raceRed, Kit.weldSoft(Kit.grid(line.length, 2, function (i, j) { const q = line[i]; return [q[0] * 1.001, j ? 0.1745 : 0.1575, q[1] + 0.0015]; }, true)));
    [0.30, 0.52].forEach(function (x) {   // vzpěry předkřídla
      const a = S(sF(x), 0.44, 0.004), s = sF(x), p = B.plan(s), b = [p.x + p.nx * 0.03, 0.176, p.z + p.nz * 0.07];
      P.both(M.steel, Kit.tube([a, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], b], 0.0055, 6, 8));
      P.both(M.gloss, Kit.at(new THREE.SphereGeometry(0.011, 10, 8), a[0], a[1], a[2]), Kit.at(new THREE.SphereGeometry(0.011, 10, 8), b[0], b[1], b[2]));
    });
    // přítlačné plošky na rozích nárazníku
    [[0.335, 0.055], [0.485, 0.045]].forEach(function (c) {
      const g = Kit.grid(12, 4, function (i, j) {
        const z = 1.93 - 0.40 * i / 11, t = i / 11, yy = c[0] + 0.085 * t * t, p = S(sZ(z), yy, 0), w = c[1] * Kit.smooth(0, 0.35, t) * (0.7 + 0.3 * t);
        const q = [[-0.006, 0], [w, 0.004], [w, -0.001], [-0.006, -0.005]][j];
        return [p[0] + q[0], yy + q[1], p[2] + p[5] * q[0]];
      }, false);
      P.both(M.carbonSolid, Kit.weldSoft(g));
    });
    // tažné oko z popruhu a šipka
    const e = S(sF(0.52), 0.30, 0.0);
    P.add(M.raceRed, Kit.mirrorX(Kit.tube([[e[0] - 0.02, 0.30, e[2] - 0.01], [e[0] - 0.02, 0.298, e[2] + 0.07], [e[0], 0.292, e[2] + 0.095], [e[0] + 0.02, 0.298, e[2] + 0.07], [e[0] + 0.02, 0.30, e[2] - 0.01]], 0.009, 26, 8)));
  }

  function sides(P, M) {
    // nýtované lemy blatníků, širší než karoserie
    B.WZ.forEach(function (zc) {
      const N = 30, a0 = -0.12, a1 = Math.PI + 0.12;
      const g = Kit.grid(N + 1, 6, function (i, j) {
        const a = a0 + (a1 - a0) * i / N, r = B.AR + [0.0, 0.0, 0.018, 0.05, 0.075, 0.077][j], yy = Math.max(0.2, B.AY + Math.sin(a) * r), z = zc + Math.cos(a) * r, p = B.skirt(sZ(z), Math.min(yy, B.ySh(z) - 0.004)), out = [-0.03, 0.040, 0.046, 0.026, 0.004, -0.006][j];
        return [p[0] + out, yy, z];
      }, true);
      P.both(M.flare, Kit.weldSoft(g));
      for (let k = 0; k <= 8; k++) {
        const a = 0.12 + (Math.PI - 0.24) * k / 8, r = B.AR + 0.056, yy = B.AY + Math.sin(a) * r, z = zc + Math.cos(a) * r, p = B.skirt(sZ(z), Math.min(yy, B.ySh(z) - 0.004));
        P.both(M.steel, Kit.at(new THREE.SphereGeometry(0.0075, 8, 6), p[0] + 0.021, yy, z, 0, 0, 0, 0.5, 1, 1));
      }
    });
    // hluboký práh s koncovou ploškou
    P.both(M.carbon, Kit.weldSoft(Kit.grid(24, 6, function (i, j) {
      const z = 0.72 - 1.72 * i / 23, x = B.skirt(sZ(z), 0.25)[0], q = [[-0.05, 0.176], [0.055, 0.172], [0.062, 0.168], [0.06, 0.158], [0.05, 0.154], [-0.05, 0.154]][j];
      return [x + q[0], q[1], z];
    }, true)));
    P.both(M.raceRed, Kit.weldSoft(Kit.grid(24, 2, function (i, j) { const z = 0.72 - 1.72 * i / 23, x = B.skirt(sZ(z), 0.25)[0]; return [x + 0.0625, j ? 0.1705 : 0.158, z]; }, true)));
    [-0.93, -0.80].forEach(function (z) { const x = B.skirt(sZ(z), 0.25)[0]; P.both(M.gloss, Kit.extrudeX([[z + 0.09, 0.172], [z - 0.05, 0.172], [z - 0.05, 0.262], [z - 0.01, 0.268]], x + 0.040, x + 0.046, 0)); });
    // žaluzie nad předními koly
    const lv = Kit.round([[0.66, 1.34], [0.79, 1.32], [0.80, 1.02], [0.67, 1.00]], 0.02);
    P.both(M.gloss, Kit.patch(T, lv, 0.002, 2));
    for (let k = 0; k < 6; k++) P.both(M.flare, Kit.ribbon(T, [[0.675, 1.295 - k * 0.05], [0.785, 1.282 - k * 0.05]], 0.02, 0.012));
  }

  function rear(P, M) {
    const L = B.LEN, z0 = S(L, 0.24, 0)[2];
    // difuzor vytažený dozadu, lamely a mlhové světlo
    P.add(M.carbon, Kit.weldSoft(Kit.grid(21, 5, function (i, j) { const x = -0.66 + 1.32 * i / 20, q = [[0.36, 0.150], [-0.02, 0.196], [-0.085, 0.226], [-0.085, 0.216], [0.36, 0.140]][j]; return [x, q[1], z0 + q[0]]; }, true)));
    [0.14, 0.32, 0.50, 0.655].forEach(function (x) { P.both(M.gloss, Kit.extrudeX([[z0 + 0.12, 0.118], [z0 - 0.095, 0.142], [z0 - 0.098, 0.262], [z0 - 0.03, 0.30], [z0 + 0.10, 0.25]], x - 0.005, x + 0.005, 0)); });
    P.add(M.gloss, Kit.at(Kit.rbox(0.15, 0.062, 0.03, 0.008), 0, 0.272, z0 - 0.045));
    for (let r = 0; r < 2; r++) for (let c = 0; c < 5; c++) P.add(M.rain, Kit.at(new THREE.SphereGeometry(0.0095, 8, 6), -0.05 + c * 0.025, 0.260 + r * 0.025, z0 - 0.060));
    P.add(M.raceRed, Kit.at(new THREE.TorusGeometry(0.034, 0.0085, 8, 22), 0.40, 0.445, S(sR(0.40), 0.445, 0)[2] - 0.028, 0, Math.PI / 2, 0));
    // titanové koncovky výfuků, konce zbarvené teplem
    [0.415, 0.525].forEach(function (x) {
      P.both(M.steel, Kit.at(new THREE.CylinderGeometry(0.056, 0.052, 0.10, 26, 1, true), x, 0.292, -2.225, Math.PI / 2, 0, 0));
      P.both(M.burnt, Kit.at(new THREE.CylinderGeometry(0.0565, 0.0565, 0.034, 26, 1, true), x, 0.292, -2.268, Math.PI / 2, 0, 0), Kit.at(new THREE.TorusGeometry(0.0535, 0.0035, 6, 26), x, 0.292, -2.285));
    });
  }

  function roof(P, M) {
    // nasávání na střeše
    const zc = 0.02, y0 = CT(0, zc, 0)[1];
    P.add(M.carbon, Kit.weldSoft(Kit.grid(12, 15, function (i, j) {
      const t = i / 11, a = j / 14 * Math.PI, w = 0.155 * (1 - 0.35 * t), h = 0.082 * (1 - Math.pow(t, 1.8)), c = Math.cos(a), x = Math.sign(c) * Math.pow(Math.abs(c), 0.45) * w, z = zc + 0.05 - 0.36 * t;
      return [x, CT(Math.min(0.2, Math.abs(x)), z, 0)[1] - 0.004 + Math.pow(Math.sin(a), 0.45) * h, z];
    }, true)));
    P.add(M.dark, Kit.at(new THREE.PlaneGeometry(0.27, 0.062), 0, y0 + 0.036, zc + 0.035));
    P.add(M.trim, Kit.at(new THREE.BoxGeometry(0.008, 0.066, 0.02), 0, y0 + 0.036, zc + 0.042));
    // rychloupínáky kapoty a kufru
    [[0.47, 1.70], [0.50, 1.02]].forEach(function (p) { const q = T(p[0], p[1], 0.003); P.both(M.steel, Kit.at(new THREE.CylinderGeometry(0.021, 0.021, 0.006, 18), q[0], q[1], q[2], 0.12)); P.both(M.raceRed, Kit.at(new THREE.CylinderGeometry(0.009, 0.009, 0.012, 10), q[0], q[1] + 0.003, q[2], 0.12)); });
    const d = T(0.52, -1.98, 0.003); P.both(M.steel, Kit.at(new THREE.CylinderGeometry(0.018, 0.018, 0.006, 18), d[0], d[1], d[2]));
    // vypínač proudu a hasicí okruh pod čelním sklem
    const k = T(-0.60, 0.88, 0.004); P.add(M.blueTag, Kit.at(new THREE.ConeGeometry(0.036, 0.004, 3), k[0], k[1], k[2])); P.add(M.raceRed, Kit.at(new THREE.CylinderGeometry(0.012, 0.012, 0.018, 12), k[0], k[1] + 0.008, k[2] - 0.05));
    // ochranná klec: přední oblouk a tyče u dveří
    P.both(M.cage, Kit.tube([[0.66, 0.46, 0.42], [0.67, 0.92, 0.46], [0.58, 1.10, 0.16], [0.52, 1.17, -0.18], [0.52, 1.13, -0.70]], 0.017, 40, 8), Kit.tube([[0.665, 0.50, 0.42], [0.67, 0.78, -0.70]], 0.015, 6, 8), Kit.tube([[0.665, 0.78, 0.44], [0.67, 0.50, -0.70]], 0.015, 6, 8));
  }

  // ---- polep ----
  function numberTex(round) {
    return Kit.canvasTex(512, 512, function (g) {
      g.clearRect(0, 0, 512, 512);
      g.fillStyle = '#f5f3ec'; g.beginPath();
      if (round) g.arc(256, 256, 250, 0, 7); else g.rect(0, 0, 512, 512);
      g.fill();
      g.strokeStyle = '#111214'; g.lineWidth = 14; g.beginPath();
      if (round) { g.arc(256, 256, 232, 0, 7); g.stroke(); }
      g.fillStyle = '#111214'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = 'italic 900 ' + (round ? 290 : 330) + 'px Arial Black, Arial, Helvetica, sans-serif'; g.fillText(RACE_NUMBER, 244, round ? 272 : 262, 420);
    });
  }
  function stickerTex() {   // vlastní nálepky, žádné skutečné značky
    return Kit.canvasTex(512, 256, function (g) {
      const row = [['ZLÍN 760', '#f5f3ec', '#9c0610'], ['V8 MOTORSPORT', '#111214', '#f5f3ec'], ['JIŽNÍ SVAHY', '#f0b323', '#111214'], ['NAD STRÁNĚMI', '#f5f3ec', '#1d3e6e']];
      row.forEach(function (r, i) { g.fillStyle = r[1]; g.fillRect(6, 4 + i * 64, 500, 56); g.fillStyle = r[2]; g.font = '900 41px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(r[0], 256, 34 + i * 64, 470); });
    });
  }

  function materials(M, std, deco) {
    M.raceRed = std(0xe01b22, 0.4, 0.05); M.flare = std(0x101113, 0.42, 0.05); M.carbonSolid = std(0x1b1d20, 0.35, 0.2, { side: THREE.DoubleSide });
    M.carbon.side = THREE.DoubleSide; M.flare.side = THREE.DoubleSide; M.steel.side = THREE.DoubleSide;
    M.burnt = std(0x4a5fa8, 0.25, 0.9, { side: THREE.DoubleSide }); M.blueTag = std(0x1f5fc0, 0.4, 0);
    M.rain = std(0xff2a1a, 0.3, 0, { emissive: Kit.lin(0xff1a10), emissiveIntensity: 1.1 });
    const stripe = function (hex) { return std(hex, 0.32, 0, { polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, envMapIntensity: 0.6 }); };
    M.stripe = stripe(0xf3f1ea); M.stripeDark = stripe(0x0f1012);
    M.number = deco(numberTex(false), 0.35); M.numberRound = deco(numberTex(true), 0.35); M.stickers = deco(stickerTex(), 0.35);
    M.wingText = deco(Kit.canvasTex(1024, 128, function (g, w, h) { g.fillStyle = '#f4f1e8'; g.font = 'italic 900 100px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('the need for zlin', w / 2, h / 2 + 4, w - 20); }), 0.4);
    [M.number, M.numberRound, M.stickers].forEach(function (m) { m.polygonOffsetFactor = m.polygonOffsetUnits = -4; });
  }

  // dva bílé pruhy přes celý vůz; vrací i díly na kapotě, ty jsou vidět z kabiny
  function hoodStripes() {
    return [Kit.patch(T, rect(0.07, 0.235, 0.985, 2.02), 0.0016, 3), Kit.patch(T, rect(-0.235, -0.07, 0.985, 2.02), 0.0016, 3)];
  }
  function hoodNumber() { const c = []; for (let k = 0; k < 40; k++) { const a = k / 40 * Math.PI * 2; c.push([Math.cos(a) * 0.205, 1.56 + Math.sin(a) * 0.205]); } return flip(Kit.patch(T, c, 0.0035, 3), false, true); }

  function livery(P, M) {
    P.add.apply(P, [M.stripe].concat(hoodStripes()));
    [1, -1].forEach(function (s) {
      const a = Math.min(s * 0.07, s * 0.235), b = Math.max(s * 0.07, s * 0.235);
      P.add(M.stripe, Kit.patch(CT, rect(a, b, -0.70, 0.17), 0.002, 3), Kit.patch(T, rect(a, b, -2.06, -1.62), 0.0016, 3));
    });
    P.add(M.numberRound, hoodNumber());
    P.add(M.number, flip(Kit.patch(CT, Kit.round(rect(-0.21, 0.21, -0.70, -0.36), 0.03), 0.0045, 3), true, false));
    // boky: tmavý spodek s bílou linkou, číslo na dveřích, nálepky za předním kolem
    const q = function (l) { return l.map(function (p) { return [sZ(p[0]), p[1]]; }); };
    P.both(M.stripeDark, Kit.patch(S, q([[0.70, 0.245], [0.60, 0.375], [-0.99, 0.445], [-1.02, 0.245]]), 0.0026, 3));
    P.both(M.stripe, Kit.ribbon(S, q([[0.60, 0.388], [-0.98, 0.458]]), 0.018, 0.0042));
    const dl = Kit.patch(S, Kit.round(q([[0.29, 0.475], [-0.12, 0.475], [-0.12, 0.772], [0.29, 0.772]]), 0.03), 0.0045, 3);
    P.add(M.number, dl, flip(Kit.mirrorX(dl), true, false));
    const st = Kit.patch(S, q([[-0.24, 0.50], [-0.62, 0.50], [-0.62, 0.70], [-0.24, 0.70]]), 0.0045, 3);
    P.add(M.stickers, st, flip(Kit.mirrorX(st), true, false));
  }

  function add(P, M, std, deco) {
    materials(M, std, deco);
    wing(P, M); front(P, M); sides(P, M); rear(P, M); roof(P, M); livery(P, M);
  }
  return { add: add, plane: plane, hoodStripes: hoodStripes, hoodNumber: hoodNumber };
})();
