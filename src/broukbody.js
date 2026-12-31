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
  // Kabina (uzly 7–18) je tu schválně plnější, na skutečný tvar ji seříznou roviny oken níže.
  const COWL = 18;   // uzel, kde kapota končí pod čelním sklem
  const SHELL = [
    [-1.675, 0.300, -1.640, 0.300, 0.400, 2.6],
    [-1.722, 0.390, -1.655, 0.370, 0.425, 2.5],
    [-1.735, 0.480, -1.640, 0.440, 0.450, 2.4],
    [-1.712, 0.590, -1.585, 0.520, 0.490, 2.35],
    [-1.655, 0.715, -1.500, 0.610, 0.540, 2.3],
    [-1.560, 0.852, -1.375, 0.715, 0.600, 2.4],
    [-1.430, 1.000, -1.220, 0.810, 0.650, 2.8],
    [-1.275, 1.142, -1.050, 0.880, 0.682, 3.2],
    [-1.100, 1.274, -0.880, 0.912, 0.694, 3.55],
    [-0.900, 1.386, -0.700, 0.922, 0.699, 3.45],
    [-0.660, 1.455, -0.500, 0.923, 0.700, 3.1],
    [-0.400, 1.490, -0.280, 0.923, 0.700, 2.95],
    [-0.130, 1.497, -0.060, 0.923, 0.700, 2.95],
    [0.100, 1.482, 0.150, 0.923, 0.700, 2.95],
    [0.290, 1.450, 0.320, 0.923, 0.700, 3.15],
    [0.450, 1.392, 0.440, 0.923, 0.700, 3.4],
    [0.590, 1.265, 0.525, 0.923, 0.698, 3.5],
    [0.655, 1.130, 0.605, 0.923, 0.694, 4.0],
    [0.587, 1.042, 0.665, 0.921, 0.686, 2.4],
    [0.665, 1.045, 0.690, 0.915, 0.676, 2.4],
    [0.760, 1.040, 0.745, 0.900, 0.655, 2.4],
    [0.950, 1.014, 0.900, 0.850, 0.610, 2.3],
    [1.130, 0.968, 1.060, 0.780, 0.560, 2.22],
    [1.300, 0.897, 1.210, 0.690, 0.500, 2.2],
    [1.440, 0.806, 1.340, 0.600, 0.440, 2.2],
    [1.545, 0.696, 1.450, 0.510, 0.375, 2.2],
    [1.612, 0.575, 1.530, 0.440, 0.310, 2.2],
    [1.642, 0.470, 1.580, 0.425, 0.285, 2.2],
    [1.634, 0.388, 1.592, 0.384, 0.282, 2.3]
  ];
  // Roviny skel [nx, ny, nz, vzdálenost]: dveře, zadní bok, čelní a zadní okno. Skla starého auta jsou plochá,
  // proto kabina v okolí oken leží přesně v rovině a zaobluje se až na sloupcích.
  const plane = function (n, p, round) { const l = Math.hypot(n[0], n[1], n[2]), m = n.map(function (v) { return v / l; }); return { n: m, d: m[0] * p[0] + m[1] * p[1] + m[2] * p[2], e: round }; };
  const PL = {
    door: plane([1, 0.300, 0], [0.692, 0.960, 0], 0.020), quarter: plane([1, 0.300, -0.075], [0.692, 0.960, -0.400], 0.020),
    front: plane([0, 0.685, 1], [0, 1.060, 0.575], 0.022), rear: plane([0, 1, -0.733], [0, 1.112, -1.262], 0.026)
  };
  const above = function (q, p) { return q.n[0] * p[0] + q.n[1] * p[1] + q.n[2] * p[2] - q.d; };
  function cutBy(q, p, w) {   // co trčí nad rovinu, přitiskne se na ni, okraj řezu je měkce zaoblený
    const s = above(q, p), k = (s + Math.sqrt(s * s + q.e * q.e)) / 2 * w;
    p[0] -= q.n[0] * k; p[1] -= q.n[1] * k; p[2] -= q.n[2] * k;
  }
  const shellAt = table(SHELL, 560), NK = SHELL.length - 1;
  function shell(u, t) {   // t 0 = střed, 1 = hrana
    const k = shellAt(u), f = t * Math.PI / 2, n = k[5], C = Math.max(0, Math.cos(f)), S = Math.max(0, Math.sin(f)), R = Math.pow(Math.pow(C, n) + Math.pow(S, n), -1 / n), s = C * R, knot = u * NK;
    const p = [k[4] * S * R, k[3] + (k[1] - k[3]) * s, k[2] + (k[0] - k[2]) * s];
    if (knot > 5 && knot < COWL) {
      const ends = Math.min(1, (COWL - knot) * 2, (knot - 5) * 2), w = ends * Kit.smooth(k[3], k[3] + 0.042, p[1]);   // u pasu zůstává bok v plné šířce
      if (knot > 12) cutBy(PL.front, p, 1); else cutBy(PL.rear, p, ends);
      cutBy(PL.quarter, p, w); cutBy(PL.door, p, w);
    }
    return p;
  }
  const uOf = function (knot) { return knot / NK; };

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
  const noseOf = solver(0, 1, uOf(COWL), 1);         // (x, y) → kapota zepředu
  const rearOf = solver(0, 1, 0, uOf(10));           // (x, y) → záď, zadní okno a víko motoru
  const onSide = Kit.lifted(function (z, y) { return sideOf(z, y); }, outward);
  const onTop = Kit.lifted(function (x, z) { return topOf(x, z); }, outward);
  const onNose = Kit.lifted(function (x, y) { return noseOf(x, y); }, outward);
  // skla: body přímo v rovinách, čelní a zadní podle (x, y), boční podle (z, y)
  const screenOf = function (x, y) { return [x, y, (PL.front.d - PL.front.n[1] * y) / PL.front.n[2]]; };
  const hatchOf = function (x, y) { return [x, y, (PL.rear.d - PL.rear.n[1] * y) / PL.rear.n[2]]; };
  const paneOf = function (z, y) { const q = z < -0.39 ? PL.quarter : PL.door; return [(q.d - q.n[1] * y - q.n[2] * z) / q.n[0], y, z]; };
  const onScreen = Kit.lifted(screenOf, outward), onHatch = Kit.lifted(hatchOf, outward), onPane = Kit.lifted(paneOf, outward);
  const onRear = Kit.lifted(function (x, y) { return rearOf(x, y); }, outward);

  // ---- bok pod pasem: dveře a panely, dole mírně podebraný ----
  const edge = []; for (let k = 4; k <= 25; k += 0.5) edge.push(shell(uOf(k), 1));   // skutečná hrana skořepiny, aby bok navazoval bez škvíry
  const beltY = Kit.curve(edge.map(function (p) { return [p[2], p[1]]; })), beltX = Kit.curve(edge.map(function (p) { return [p[2], p[0]]; }));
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
    [1.568, 0.745, 1.450, 0.632, 0.405, 0.804, 0.034],
    [1.650, 0.620, 1.530, 0.540, 0.350, 0.790, 0.030],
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
  // Předek předního blatníku je kopule souměrná podle svislé roviny x = FACE, takže světlo v ní míří rovně dopředu.
  const FACE = 0.585;
  function fender(knots, joint, face) {
    const at = table(knots, 240), jt = table(joint, 240), last = knots.length - 1;
    const bez = function (a, b, c, d, t) { const w = 1 - t; return w * w * w * a + 3 * w * w * t * b + 3 * w * t * t * c + t * t * t * d; };
    const f = function (u, v) {
      const p = side(u, v), w = face ? Kit.smooth(2.0, 6.8, u * last) : 0;
      if (!w) return p;
      const q = dome(u, v);
      return [0, 1, 2].map(function (d) { return p[d] + (q[d] - p[d]) * w; });
    };
    // příčný řez z karoserie přes vrchol (v = 0,45) k hraně otvoru; na obě strany od vrcholu klesá stejně
    const dome = function (u, v) {
      const k = at(u), j = jt(u), dz = k[0] - k[2], dy = k[1] - k[3], l = Math.hypot(dz, dy) || 1, nz = dz / l, ny = dy / l, S = 0.45, arm = 0.118;
      const top = 0.010 + k[6] * 0.55, z = k[0] + nz * top, y = k[1] + ny * top, drop = 0.36 * l + top;
      if (v < S) { const t = v / S; return [bez(j[0], j[0] + 0.004, face - arm, face, t), bez(j[1], y - ny * drop * 0.92, y, y, t), bez(j[2], z - nz * drop * 0.92, z, z, t)]; }
      const t = (v - S) / (1 - S);
      return [bez(face, face + arm, k[5] + 0.014, k[5] - 0.006, t), bez(y, y, y - ny * drop, k[3], t), bez(z, z, z - nz * drop, k[2], t)];
    };
    const side = function (u, v) {   // v 0 = u karoserie, 1 = hrana otvoru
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
  const front = fender(FRONT, JOINT_F, FACE), rear = fender(REAR, JOINT_R, 0);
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
    door: Kit.round([[-0.325, 0.976], [0.552, 0.976], [0.445, 1.150], [0.345, 1.288], [0.285, 1.326], [-0.325, 1.332]], 0.045),
    quarter: Kit.round([[-0.415, 0.974], [-0.415, 1.330], [-0.610, 1.323], [-0.790, 1.275], [-0.940, 1.192], [-1.045, 1.092], [-1.095, 1.006], [-1.075, 0.974]], 0.06),
    front: Kit.round(sym([[0, 1.062], [0.36, 1.051], [0.52, 1.029], [0.596, 1.012], [0.604, 1.056], [0.552, 1.232], [0.500, 1.334], [0.430, 1.374], [0.28, 1.392], [0, 1.399]]), 0.055),
    rear: Kit.round(sym([[0, 1.134], [0.33, 1.138], [0.450, 1.152], [0.452, 1.210], [0.412, 1.302], [0.36, 1.338], [0.22, 1.354], [0, 1.358]]), 0.05)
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
    const nu = 176, nt = 32, last = NK;
    // vrcholy poblíž okna se přichytí na jeho obrys, trojúhelníky uvnitř se vynechají
    const zones = [[WIN.door, 2, 1, paneOf, 4, COWL], [WIN.quarter, 2, 1, paneOf, 4, COWL], [WIN.front, 0, 1, screenOf, 13, COWL], [WIN.rear, 0, 1, hatchOf, 5, 11]];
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
  // ---- lůžko předního světla: šikmý ovál přímo v ploše blatníku ----
  const LAMP = (function () {
    const X = FACE, Y = 0.645, q = find(front, 0.55, 1, X, Y), p = onFront(q[0], q[1], 0), V = THREE.Vector3;
    const n = new V(0, p[4], p[5]).normalize(), ex = new V(0, 1, 0).cross(n).normalize(), ey = n.clone().cross(ex);
    const local = function (a) { const d = new V(a[0] - p[0], a[1] - p[1], a[2] - p[2]); return [d.dot(ex), d.dot(ey), d.dot(n)]; };
    // bod blatníku v souřadnicích lůžka (a vodorovně, b po spádu); h = výška nad plochou ve směru osy světla
    const at = function (a, b, h) {
      let u = q[0], v = q[1];
      for (let k = 0; k < 14; k++) {
        const e = 1e-4, c = local(front(u, v)), cu = local(front(u + e, v)), cv = local(front(u, v + e)), ra = a - c[0], rb = b - c[1];
        const m00 = (cu[0] - c[0]) / e, m10 = (cu[1] - c[1]) / e, m01 = (cv[0] - c[0]) / e, m11 = (cv[1] - c[1]) / e, det = m00 * m11 - m01 * m10;
        if (Math.abs(ra) + Math.abs(rb) < 1e-6 || Math.abs(det) < 1e-9) break;
        u += Math.max(-0.03, Math.min(0.03, (ra * m11 - rb * m01) / det)); v = Math.max(0.01, Math.min(0.99, v + Math.max(-0.1, Math.min(0.1, (rb * m00 - ra * m10) / det))));
      }
      const c = front(u, v);
      return [c[0] + n.x * (h || 0), c[1] + n.y * (h || 0), c[2] + n.z * (h || 0)];
    };
    return { rx: 0.090, ry: 0.122, center: [p[0], p[1], p[2]], n: n, ex: ex, ey: ey, local: local, at: at };
  })();
  function fenderGeometry() {
    const out = [];
    [[front, false], [rear, true]].forEach(function (f) {
      const pts = [], NU = f[1] ? 64 : 104, NV = f[1] ? 24 : 32;
      for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) {
        let p = f[0](i / (NU - 1), j / (NV - 1)), e = 9;
        if (!f[1] && p[2] > 1.42) {   // vrcholy u světla se přichytí na jeho obrys
          const c = LAMP.local(p), a = c[0] / LAMP.rx, b = c[1] / LAMP.ry, w = Math.hypot(a, b) || 1;
          if (Math.abs(c[2]) < 0.12) { e = w; if (Math.abs(w - 1) * Math.hypot(c[0], c[1]) / w < 0.0150) { p = LAMP.at(c[0] / w, c[1] / w); e = 1; } }
        }
        pts.push([p[0], p[1], p[2], e]);
      }
      const g = Kit.grid(NU, NV, function (i, j) { return pts[i * NV + j]; }, f[1], f[1] ? null : function (a, b, c) {
        if (Math.min(a[3], b[3], c[3]) > 1.3) return true;
        const q = LAMP.local([0, 1, 2].map(function (d) { return (a[d] + b[d] + c[d]) / 3; }));
        return Math.hypot(q[0] / LAMP.rx, q[1] / LAMP.ry) > 1;
      });
      // zahnutý lem otvoru dovnitř
      const lip = Kit.grid(56, 3, function (i, j) { return f[0].lip(i / 55, [0, 0.004, 0.034][j], [0, 0.010, 0.012][j]); }, f[1]);
      out.push(g, Kit.mirrorX(g), lip, Kit.mirrorX(lip));
    });
    return Kit.merge(out);
  }

  return {
    WF: WF, WR: WR, WY: WY, front: front, rear: rear, find: find,
    LAMP: LAMP, onSide: onSide, onTop: onTop, onNose: onNose, onScreen: onScreen, onHatch: onHatch, onPane: onPane, onRear: onRear, onFlank: onFlank, onFront: onFront, onRearF: onRearF, WIN: WIN, beltY: beltY,
    shellGeometry: shellGeometry, flankGeometry: flankGeometry, fenderGeometry: fenderGeometry
  };
})();
