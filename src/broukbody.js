// Tvar Brouka (ročník 1967, šikmé světlomety) jako matematické plochy: střední skořepina od zadního čela přes střechu
// po špičku kapoty, bok mezi blatníky, čtyři samostatné blatníky a stupačky. Rozměry vycházejí z výkresových údajů
// (rozvor 2,40 m, délka 4,07 m, výška 1,50 m), blatníky jsou kvůli závodním kolům o pár centimetrů širší.
// Souřadnice: +z dopředu, +x vlevo, y nahoru; střed rozvoru leží v počátku.
const BroukBody = (function () {
  const WF = 1.20, WR = -1.20, WY = 0.312;

  // tabulka křivek nad společným parametrem u: hladké mezi uzly, pro rychlost navzorkované
  function table(knots, steps) {
    const n = knots.length - 1, dim = knots[0].length, F = [], T = [];
    for (let d = 0; d < dim; d++) F.push(Kit.curve(knots.map(function (k, i) { return [i, k[d]]; })));
    for (let i = 0; i <= steps; i++) T.push(F.map(function (f) { return f(n * i / steps); }));
    return function (u) {   // u 0–1
      const x = Math.max(0, Math.min(1, u)) * steps, i = Math.min(steps - 1, Math.floor(x)), f = x - i, a = T[i], b = T[i + 1], out = [];
      for (let d = 0; d < dim; d++) out.push(a[d] + (b[d] - a[d]) * f);
      return out;
    };
  }

  // ---- skořepina ----
  // uzel: střed (z, y), hrana u pasu nebo pod blatníkem (z, y, x), plnost oblouku mezi nimi (2 = elipsa)
  const SHELL = [
    [-1.675, 0.300, -1.640, 0.300, 0.400, 2.6],
    [-1.722, 0.390, -1.655, 0.370, 0.425, 2.5],
    [-1.735, 0.480, -1.640, 0.440, 0.450, 2.4],
    [-1.712, 0.590, -1.585, 0.520, 0.490, 2.35],
    [-1.655, 0.715, -1.500, 0.610, 0.540, 2.3],
    [-1.560, 0.850, -1.375, 0.715, 0.600, 2.3],
    [-1.430, 0.990, -1.220, 0.810, 0.650, 2.3],
    [-1.275, 1.130, -1.050, 0.880, 0.680, 2.3],
    [-1.100, 1.262, -0.880, 0.912, 0.692, 2.38],
    [-0.900, 1.375, -0.700, 0.922, 0.696, 2.5],
    [-0.660, 1.452, -0.500, 0.923, 0.697, 2.62],
    [-0.400, 1.490, -0.280, 0.923, 0.697, 2.68],
    [-0.130, 1.496, -0.060, 0.923, 0.697, 2.68],
    [0.090, 1.480, 0.140, 0.923, 0.697, 2.66],
    [0.225, 1.448, 0.270, 0.923, 0.696, 2.58],
    [0.300, 1.402, 0.350, 0.923, 0.695, 2.5],
    [0.395, 1.305, 0.430, 0.923, 0.693, 2.46],
    [0.490, 1.205, 0.500, 0.923, 0.690, 2.42],
    [0.566, 1.122, 0.560, 0.922, 0.686, 2.5],
    [0.620, 1.104, 0.620, 0.920, 0.680, 2.5],
    [0.760, 1.094, 0.740, 0.900, 0.655, 2.4],
    [0.950, 1.066, 0.900, 0.850, 0.610, 2.3],
    [1.130, 1.012, 1.060, 0.780, 0.560, 2.22],
    [1.300, 0.930, 1.210, 0.690, 0.500, 2.2],
    [1.440, 0.826, 1.340, 0.600, 0.440, 2.2],
    [1.545, 0.704, 1.450, 0.510, 0.375, 2.2],
    [1.612, 0.575, 1.530, 0.440, 0.310, 2.2],
    [1.642, 0.470, 1.580, 0.425, 0.285, 2.2],
    [1.634, 0.388, 1.592, 0.384, 0.282, 2.3]
  ];
  const shellAt = table(SHELL, 560);
  function shell(u, t) {   // t 0 = střed, 1 = hrana
    const k = shellAt(u), f = t * Math.PI / 2, e = 2 / k[5], s = Math.pow(Math.max(0, Math.cos(f)), e);
    return [k[4] * Math.pow(Math.max(0, Math.sin(f)), e), k[3] + (k[1] - k[3]) * s, k[2] + (k[0] - k[2]) * s];
  }
  const uOf = function (knot) { return knot / (SHELL.length - 1); };
  const U = { deckLow: uOf(1.4), windowLow: uOf(18), cowl: uOf(19), roof: uOf(12), nose: uOf(27) };

  // Najde bod skořepiny podle dvou souřadnic (a, b = indexy os 0 x, 1 y, 2 z) v rozsahu u0–u1; vrací zbylou třetí i s nimi.
  function solver(a, b, u0, u1) {
    const NU = 60, NT = 16, seeds = [];
    for (let i = 0; i <= NU; i++) for (let j = 0; j <= NT; j++) { const u = u0 + (u1 - u0) * i / NU, t = 0.004 + 0.994 * j / NT, p = shell(u, t); seeds.push([u, t, p[a], p[b]]); }
    return function (A, B) {
      const neg = a === 0 && A < 0;
      if (neg) A = -A;
      let best = 1e9, u = 0, t = 0;
      for (let i = 0; i < seeds.length; i++) { const s = seeds[i], d = (s[2] - A) * (s[2] - A) + (s[3] - B) * (s[3] - B); if (d < best) { best = d; u = s[0]; t = s[1]; } }
      for (let k = 0; k < 9; k++) {
        const p = shell(u, t), ra = A - p[a], rb = B - p[b];
        if (Math.abs(ra) + Math.abs(rb) < 1e-6) break;
        const h = 1e-4, pu = shell(u + h, t), pt = shell(u, t + (t > 0.99 ? -h : h)), q = t > 0.99 ? -h : h;
        const m00 = (pu[a] - p[a]) / h, m10 = (pu[b] - p[b]) / h, m01 = (pt[a] - p[a]) / q, m11 = (pt[b] - p[b]) / q, det = m00 * m11 - m01 * m10;
        if (Math.abs(det) < 1e-9) break;
        u = Math.max(0, Math.min(1, u + Math.max(-0.02, Math.min(0.02, (ra * m11 - rb * m01) / det))));
        t = Math.max(0.0005, Math.min(1, t + Math.max(-0.08, Math.min(0.08, (rb * m00 - ra * m10) / det))));
      }
      const p = shell(u, t);
      return [neg ? -p[0] : p[0], p[1], p[2]];
    };
  }
  const away = function (cx, cy, cz) { return function (p, nx, ny, nz) { return (p[0] - cx) * nx + (p[1] - cy) * ny + (p[2] - cz) * nz > 0; }; };
  const outward = function (p, nx, ny, nz) { return p[0] * nx + (p[1] - 0.75) * ny + p[2] * 0.6 * nz > 0; };
  const sideOf = solver(2, 1, uOf(4), uOf(22));      // (z, y) → bok kabiny
  const topOf = solver(0, 2, uOf(9), uOf(25));       // (x, z) → střecha a kapota
  const noseOf = solver(0, 1, uOf(18.4), 1);         // (x, y) → kapota zepředu
  const screenOf = solver(0, 1, uOf(13.4), uOf(18.3));   // (x, y) → čelní okno
  const rearOf = solver(0, 1, 0, uOf(10));           // (x, y) → záď, zadní okno a víko motoru
  const onSide = Kit.lifted(function (z, y) { return sideOf(z, y); }, outward);
  const onTop = Kit.lifted(function (x, z) { return topOf(x, z); }, outward);
  const onNose = Kit.lifted(function (x, y) { return noseOf(x, y); }, outward);
  const onScreen = Kit.lifted(function (x, y) { return screenOf(x, y); }, outward);
  const onRear = Kit.lifted(function (x, y) { return rearOf(x, y); }, outward);

  // ---- bok pod pasem: dveře a panely, dole mírně podebraný ----
  const edge = SHELL.slice(4, 26), beltY = Kit.curve(edge.map(function (k) { return [k[2], k[3]]; })), beltX = Kit.curve(edge.map(function (k) { return [k[2], k[4]]; }));
  const flank = function (z, y) {
    const h = Math.max(0, Math.min(1, (y - 0.33) / (beltY(z) - 0.33)));
    return [beltX(z) + 0.017 * Math.sin(h * Math.PI * 0.94) - 0.012 * (1 - h), y, z];
  };
  const onFlank = Kit.lifted(flank, function (p, nx) { return nx > 0; });

  // ---- blatníky ----
  // u běží od stupačky (nebo zadního spodku) přes hřbet dopředu. Uzel: hřbet (z, y), otvor kola (z, y), x u karoserie, x nejširší, vyboulení hřbetu
  const FRONT = [
    [0.655, 0.275, 0.760, 0.275, 0.690, 0.735, 0.000],
    [0.668, 0.420, 0.795, 0.400, 0.688, 0.752, 0.004],
    [0.735, 0.590, 0.850, 0.525, 0.676, 0.778, 0.010],
    [0.860, 0.735, 0.960, 0.640, 0.640, 0.800, 0.016],
    [1.040, 0.835, 1.090, 0.702, 0.585, 0.814, 0.022],
    [1.230, 0.866, 1.215, 0.718, 0.525, 0.818, 0.026],
    [1.410, 0.832, 1.340, 0.697, 0.465, 0.814, 0.030],
    [1.555, 0.745, 1.450, 0.632, 0.405, 0.804, 0.034],
    [1.645, 0.620, 1.530, 0.540, 0.350, 0.790, 0.030],
    [1.678, 0.490, 1.572, 0.440, 0.305, 0.775, 0.022],
    [1.668, 0.380, 1.580, 0.355, 0.280, 0.762, 0.012]
  ];
  const REAR = [
    [-0.700, 0.270, -0.800, 0.270, 0.690, 0.745, 0.000],
    [-0.718, 0.410, -0.822, 0.395, 0.688, 0.766, 0.004],
    [-0.800, 0.580, -0.888, 0.525, 0.678, 0.800, 0.010],
    [-0.945, 0.735, -1.000, 0.630, 0.660, 0.830, 0.016],
    [-1.120, 0.832, -1.120, 0.682, 0.630, 0.846, 0.020],
    [-1.290, 0.855, -1.240, 0.692, 0.595, 0.850, 0.024],
    [-1.460, 0.806, -1.360, 0.668, 0.555, 0.844, 0.028],
    [-1.605, 0.690, -1.470, 0.596, 0.510, 0.828, 0.028],
    [-1.695, 0.545, -1.548, 0.500, 0.465, 0.804, 0.024],
    [-1.728, 0.410, -1.588, 0.395, 0.430, 0.780, 0.016],
    [-1.722, 0.320, -1.596, 0.320, 0.410, 0.765, 0.008]
  ];
  // spára s karoserií: body [x, y] promítnuté na skořepinu; u stupačky vede svisle po boku
  const JOINT_F = [[0.655, 0.275], [0.690, 0.420], [0.780, 0.590], [0.900, 0.745]].map(function (p) { const q = flank(p[0], p[1]); return [q[0] - 0.008, q[1], q[2]]; })
    .concat([[0.578, 0.828], [0.510, 0.842], [0.448, 0.800], [0.392, 0.705], [0.340, 0.585], [0.300, 0.480], [0.276, 0.392]].map(function (p) { const q = noseOf(p[0], p[1]); return [q[0], q[1], q[2] - 0.012]; }));
  const JOINT_R = [[-0.700, 0.270], [-0.738, 0.410], [-0.845, 0.580], [-0.990, 0.745]].map(function (p) { const q = flank(p[0], p[1]); return [q[0] - 0.008, q[1], q[2]]; })
    .concat([[0.655, 0.862], [0.622, 0.850], [0.574, 0.785], [0.524, 0.675], [0.478, 0.545], [0.440, 0.425], [0.412, 0.335]].map(function (p) { const q = rearOf(p[0], p[1]); return [q[0], q[1], q[2] + 0.012]; }));
  function fender(knots, joint) {
    const at = table(knots, 240), jt = table(joint, 240), last = knots.length - 1;
    const f = function (u, v) {   // v 0 = u karoserie, 1 = hrana otvoru
      const k = at(u), j = jt(u), w = 1 - v, b0 = w * w * w, b1 = 3 * w * w * v, b2 = 3 * w * v * v, b3 = v * v * v;
      const dz = k[0] - k[2], dy = k[1] - k[3], l = Math.hypot(dz, dy) || 1, nz = dz / l, ny = dy / l;
      const p1z = k[0] + nz * (0.012 + k[6]), p1y = k[1] + ny * (0.012 + k[6]);
      const p2z = k[2] + dz * 0.62, p2y = k[3] + dy * 0.62;
      return [b0 * j[0] + b1 * (j[0] + (k[5] - j[0]) * 0.62) + b2 * (k[5] + 0.014) + b3 * (k[5] - 0.006), b0 * j[1] + b1 * p1y + b2 * p2y + b3 * k[3], b0 * j[2] + b1 * p1z + b2 * p2z + b3 * k[2]];
    };
    f.lip = function (u, inset, drop) { const k = at(u), dz = k[0] - k[2], dy = k[1] - k[3], l = Math.hypot(dz, dy) || 1; return [k[5] - 0.006 - inset, k[3] - dy / l * drop, k[2] - dz / l * drop]; };
    f.joint = function (u) { return f(u, 0); };
    f.at = function (knot) { return knot / last; };
    return f;
  }
  const front = fender(FRONT, JOINT_F), rear = fender(REAR, JOINT_R);
  const axisF = away(0.35, 0.33, WF), axisR = away(0.35, 0.33, WR);
  const onFront = Kit.lifted(front, axisF), onRearF = Kit.lifted(rear, axisR);
  // bod blatníku podle pohledu zepředu nebo zezadu (x, y); vrací parametry u, v
  function find(f, u0, u1, x, y) {
    let best = 1e9, r = [0, 0];
    for (let i = 0; i <= 80; i++) for (let j = 0; j <= 40; j++) { const u = u0 + (u1 - u0) * i / 80, v = j / 40, p = f(u, v), d = Math.hypot(p[0] - x, p[1] - y); if (d < best) { best = d; r = [u, v]; } }
    return r;
  }

  // ---- okna ----
  // boční v rovině (z, y), čelní a zadní v rovině (x, y)
  const sym = function (l) { return l.concat(l.slice().reverse().filter(function (p) { return p[0] > 0; }).map(function (p) { return [-p[0], p[1]]; })); };
  const WIN = {
    door: Kit.round([[-0.325, 0.990], [0.478, 0.990], [0.440, 1.075], [0.345, 1.225], [0.235, 1.322], [0.100, 1.350], [-0.325, 1.356]], 0.045),
    quarter: Kit.round([[-0.415, 0.985], [-0.415, 1.352], [-0.560, 1.350], [-0.740, 1.302], [-0.900, 1.212], [-1.020, 1.098], [-1.082, 1.010], [-1.060, 0.985]], 0.06),
    front: Kit.round(sym([[0, 1.140], [0.38, 1.143], [0.515, 1.158], [0.518, 1.230], [0.482, 1.330], [0.435, 1.392], [0.28, 1.414], [0, 1.419]]), 0.05),
    rear: Kit.round(sym([[0, 1.132], [0.33, 1.136], [0.472, 1.150], [0.470, 1.215], [0.425, 1.310], [0.37, 1.346], [0.22, 1.362], [0, 1.366]]), 0.05)
  };
  function nearest(poly, x, y) {   // nejbližší bod obrysu
    let best = 1e9, q = null;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], ex = b[0] - a[0], ey = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / (ex * ex + ey * ey || 1)));
      const px = a[0] + ex * t, py = a[1] + ey * t, d = Math.hypot(px - x, py - y);
      if (d < best) { best = d; q = [px, py]; }
    }
    return [q[0], q[1], best];
  }

  // ---- geometrie ----
  function shellGeometry() {
    const nu = 170, nt = 30, last = SHELL.length - 1;
    // vrcholy poblíž okna se přichytí na jeho obrys, trojúhelníky uvnitř se vynechají
    const zones = [[WIN.door, 2, 1, sideOf, 4, 22], [WIN.quarter, 2, 1, sideOf, 4, 22], [WIN.front, 0, 1, screenOf, 13.4, 18.3], [WIN.rear, 0, 1, rearOf, 5, 10.4]];
    const zoneOf = function (k, p, z) { return k >= z[4] && k <= z[5] && (z[1] === 0 || p[0] > 0.4); };
    const pts = [];
    for (let i = 0; i < nu; i++) for (let j = 0; j < nt; j++) {
      const u = i / (nu - 1), k = u * last;
      let p = shell(u, Math.pow(j / (nt - 1), 0.92));
      zones.forEach(function (z) {
        if (!zoneOf(k, p, z)) return;
        const n = nearest(z[0], p[z[1]], p[z[2]]);
        if (n[2] < 0.0185) p = z[3](n[0] < 1e-4 && z[1] === 0 ? 0 : n[0], n[1]);
      });
      if (j === 0) p[0] = 0;
      pts.push(p);
    }
    const half = Kit.grid(nu, nt, function (i, j) { return pts[i * nt + j]; }, false, function (a, b, c, ia) {
      const m = [0, 1, 2].map(function (d) { return (a[d] + b[d] + c[d]) / 3; }), k = Math.floor(ia / nt) / (nu - 1) * last;
      return !zones.some(function (z) { return zoneOf(k, m, z) && Kit.inside(z[0], m[z[1]], m[z[2]]); });
    });
    const g = Kit.merge([half, Kit.mirrorX(half)]);
    return Kit.weld(g);
  }
  function flankGeometry() {
    const half = Kit.grid(40, 12, function (i, j) { const z = 1.02 - 2.14 * i / 39; return flank(z, 0.33 + (beltY(z) - 0.33) * j / 11); }, true);
    return Kit.merge([half, Kit.mirrorX(half)]);
  }
  // hole = [x, y, poloměr] otvor pro světlomet v předním blatníku (pohled zepředu)
  function fenderGeometry(hole) {
    const out = [];
    [[front, false], [rear, true]].forEach(function (f) {
      const g = Kit.grid(64, 24, function (i, j) { return f[0](i / 63, j / 23); }, f[1], !hole || f[1] ? null : function (a, b, c) {
        const x = (a[0] + b[0] + c[0]) / 3 - hole[0], y = (a[1] + b[1] + c[1]) / 3 - hole[1], z = (a[2] + b[2] + c[2]) / 3;
        return z < 1.5 || Math.hypot(x, y) > hole[2];
      });
      // zahnutý lem otvoru dovnitř
      const lip = Kit.grid(56, 3, function (i, j) { return f[0].lip(i / 55, [0, 0.004, 0.034][j], [0, 0.010, 0.012][j]); }, f[1]);
      out.push(g, Kit.mirrorX(g), lip, Kit.mirrorX(lip));
    });
    return Kit.merge(out);
  }

  return {
    WF: WF, WR: WR, WY: WY, U: U, shell: shell, uOf: uOf, flank: flank, front: front, rear: rear, find: find,
    onSide: onSide, onTop: onTop, onNose: onNose, onScreen: onScreen, onRear: onRear, onFlank: onFlank, onFront: onFront, onRearF: onRearF, WIN: WIN, beltY: beltY,
    shellGeometry: shellGeometry, flankGeometry: flankGeometry, fenderGeometry: fenderGeometry
  };
})();
