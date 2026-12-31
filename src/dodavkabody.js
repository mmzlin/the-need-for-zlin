// Tvar dodávky (osobní verze s okny, ročník 2000) jako jedna matematická plocha složená z vodorovných řezů:
// půdorys v každé výšce je oblouk čela, rovný bok a zaoblený roh zádě. Rozměry vycházejí z technických údajů
// (rozvor 2,93 m, délka 4,83 m, šířka 1,97 m, výška 1,97 m, převis vpředu 0,90 m).
// Souřadnice: +z dopředu, +x vlevo, y nahoru; počátek je na silnici uprostřed délky vozu.
const DodavkaBody = (function () {
  const WF = 1.513, WR = -1.420, WY = 0.330, ARCH = 0.405, AY = 0.350, CREASE = 0.615;

  // řez: výška, čelo uprostřed (z), kde se bok začíná stáčet dopředu (z), plnost oblouku čela, půl šířky, záď (z)
  const CUTS = [
    [0.270, 2.300, 1.55, 2.90, 0.936, -2.300],
    [0.360, 2.372, 1.50, 2.90, 0.958, -2.345],
    [0.480, 2.384, 1.46, 2.90, 0.973, -2.356],
    [CREASE, 2.378, 1.44, 2.90, 0.985, -2.361],
    [0.720, 2.367, 1.43, 2.90, 0.987, -2.362],
    [0.880, 2.344, 1.42, 2.90, 0.987, -2.360],
    [0.932, 2.316, 1.41, 2.90, 0.986, -2.358],
    [0.982, 2.252, 1.38, 2.88, 0.985, -2.356],
    [1.080, 2.120, 1.32, 2.88, 0.981, -2.352],
    [1.200, 1.960, 1.23, 2.95, 0.969, -2.345],
    [1.300, 1.826, 1.14, 3.10, 0.956, -2.338],
    [1.400, 1.690, 1.04, 3.28, 0.941, -2.329],
    [1.520, 1.520, 0.91, 3.45, 0.922, -2.317],
    [1.660, 1.325, 0.755, 3.58, 0.899, -2.300],
    [1.780, 1.155, 0.62, 3.60, 0.878, -2.283],
    [1.862, 1.028, 0.52, 3.60, 0.858, -2.266],
    [1.908, 0.925, 0.41, 3.50, 0.824, -2.236],
    [1.937, 0.795, 0.27, 3.40, 0.745, -2.165],
    [1.957, 0.590, 0.07, 3.30, 0.565, -1.990],
    [1.968, 0.360, -0.18, 3.00, 0.300, -1.760],
    [1.971, 0.120, -0.42, 3.00, 0.0001, -1.520]
  ];
  const LAST = CUTS.length - 1, TAILN = 5.2, TAIL = 0.30;
  const F = [0, 1, 2, 3, 4, 5].map(function (d) { return Kit.curve(CUTS.map(function (k, i) { return [i, k[d]]; })); });
  const cut = function (v) { return { y: F[0](v), zf: F[1](v), z0: F[2](v), n: F[3](v), w: F[4](v), zr: F[5](v) }; };
  function vOf(y) {   // výška → pořadí řezu
    let a = 0, b = LAST;
    if (y <= CUTS[0][0]) return 0;
    if (y >= CUTS[LAST][0]) return LAST;
    for (let k = 0; k < 26; k++) { const m = (a + b) / 2; if (F[0](m) < y) a = m; else b = m; }
    return (a + b) / 2;
  }
  const known = new Map();
  const cutAt = function (y) { const k = Math.round(y * 1e5); if (!known.has(k)) known.set(k, cut(vOf(y))); return known.get(k); };

  const arch = function (r, n) { return Math.pow(Math.max(0, 1 - Math.pow(Math.min(1, r), n)), 1 / n); };
  const frontZ = function (q, x) { return q.z0 + (q.zf - q.z0) * arch(Math.abs(x) / q.w, q.n); };
  const rearZ = function (q, x) { return q.zr + TAIL - TAIL * arch(Math.abs(x) / q.w, TAILN); };
  const sideX = function (q, z) { return z > q.z0 ? q.w * arch((z - q.z0) / (q.zf - q.z0), q.n) : z < q.zr + TAIL ? q.w * arch((q.zr + TAIL - z) / TAIL, TAILN) : q.w; };

  // půl obvodu řezu od středu čela po střed zádě, s délkou po obvodu
  const arcs = new Map();
  function outline(q) {
    const P = [], N = 90, M = 44;
    for (let i = 0; i <= N; i++) { const a = i / N * Math.PI / 2, e = 2 / q.n; P.push([q.w * Math.pow(Math.sin(a), e), q.z0 + (q.zf - q.z0) * Math.pow(Math.max(0, Math.cos(a)), e)]); }
    for (let i = 0; i <= M; i++) { const a = i / M * Math.PI / 2, e = 2 / TAILN; P.push([q.w * Math.pow(Math.max(0, Math.cos(a)), e), q.zr + TAIL - TAIL * Math.pow(Math.sin(a), e)]); }
    const L = [0];
    for (let i = 1; i < P.length; i++) L.push(L[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
    return { p: P, l: L, front: L[N], side: L[N + 1], all: L[L.length - 1] };
  }
  const arcAt = function (y) { const k = Math.round(y * 1e5); if (!arcs.has(k)) arcs.set(k, outline(cutAt(y))); return arcs.get(k); };
  function along(o, s) {   // bod v délce s po obvodu
    let a = 0, b = o.l.length - 1;
    s = Math.max(0, Math.min(o.all, s));
    while (b - a > 1) { const m = (a + b) >> 1; if (o.l[m] <= s) a = m; else b = m; }
    const t = (s - o.l[a]) / (o.l[b] - o.l[a] || 1), p = o.p[a], q = o.p[b];
    return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  }
  // délka po obvodu, kde bok dosáhne souřadnice z (čelo → záď)
  function arcOfZ(y, z) {
    const o = arcAt(y);
    let a = 0, b = o.all;
    for (let k = 0; k < 30; k++) { const m = (a + b) / 2; if (along(o, m)[1] > z) a = m; else b = m; }
    return a;
  }

  // ---- body na ploše podle různých pohledů ----
  const sideP = function (z, y) { return [sideX(cutAt(y), z), y, z]; };
  const frontP = function (x, y) { return [x, y, frontZ(cutAt(y), x)]; };
  const rearP = function (x, y) { return [x, y, rearZ(cutAt(y), x)]; };
  const wrapP = function (s, y) { const p = along(arcAt(y), Math.abs(s)); return [s < 0 ? -p[0] : p[0], y, p[1]]; };
  const wrapRP = function (s, y) { const o = arcAt(y), p = along(o, o.all - Math.abs(s)); return [s < 0 ? -p[0] : p[0], y, p[1]]; };
  function topP(x, z) {   // shora: nejvyšší řez, do kterého se bod ještě vejde
    const X = Math.abs(x);
    let a = 3, b = LAST;
    for (let k = 0; k < 30; k++) {
      const m = (a + b) / 2, q = cut(m), r = Math.pow(X / q.w, z > q.z0 ? q.n : TAILN) + (z > q.z0 ? Math.pow((z - q.z0) / (q.zf - q.z0), q.n) : z < q.zr + TAIL ? Math.pow((q.zr + TAIL - z) / TAIL, TAILN) : 0);
      if (r < 1) a = m; else b = m;
    }
    return [x, F[0](a), z];
  }
  const outward = function (p, nx, ny, nz) { return p[0] * nx + (p[1] - 0.95) * ny + p[2] * 0.45 * nz > 0; };
  const onSide = Kit.lifted(sideP, function (p, nx) { return nx > 0; });
  const onFront = Kit.lifted(frontP, function (p, nx, ny, nz) { return nz > 0; });
  const onRear = Kit.lifted(rearP, function (p, nx, ny, nz) { return nz < 0; });
  const onWrap = Kit.lifted(wrapP, outward), onWrapR = Kit.lifted(wrapRP, outward);
  const onTop = Kit.lifted(topP, function (p, nx, ny) { return ny > 0; });

  // ---- okna a otvory ----
  // boční v rovině (z, y), čelní a zadní (x, y), světla a maska (délka po obvodu od středu čela, y)
  const sym = function (l) { return l.concat(l.slice().reverse().filter(function (p) { return p[0] > 0; }).map(function (p) { return [-p[0], p[1]]; })); };
  const WIN = {
    door: Kit.round([[0.395, 1.272], [0.800, 1.268], [0.930, 1.192], [1.275, 1.176], [1.345, 1.240], [0.850, 1.852], [0.395, 1.862]], 0.045),
    slide: Kit.round([[-0.845, 1.274], [0.215, 1.274], [0.215, 1.864], [-0.845, 1.866]], 0.045),
    back: Kit.round([[-2.075, 1.276], [-1.000, 1.276], [-1.000, 1.866], [-2.035, 1.860]], 0.055),
    front: Kit.round(sym([[0, 1.422], [0.36, 1.408], [0.62, 1.368], [0.815, 1.302], [0.842, 1.345], [0.738, 1.835], [0.660, 1.868], [0.30, 1.884], [0, 1.888]]), 0.04),
    rear: Kit.round(sym([[0, 1.236], [0.60, 1.236], [0.752, 1.248], [0.708, 1.790], [0.640, 1.822], [0, 1.832]]), 0.06),
    lamp: Kit.round([[0.462, 0.752], [0.470, 0.918], [0.700, 0.934], [0.960, 0.960], [1.030, 0.935], [0.985, 0.790], [0.930, 0.745]], 0.022),
    grille: Kit.round(sym([[0, 0.776], [0.385, 0.780], [0.400, 0.880], [0, 0.888]]), 0.022),
    mouth: [[-0.10, 0.352], [0.500, 0.352], [0.500, 0.463], [-0.10, 0.463]], fog: [[0.650, 0.352], [0.790, 0.352], [0.790, 0.463], [0.650, 0.463]]   // vstupy v nárazníku
  };
  const ring = function (z, r, n) { const c = []; for (let k = 0; k < n; k++) { const a = k / n * Math.PI * 2; c.push([z + Math.cos(a) * r, AY + Math.sin(a) * r]); } return c; };
  WIN.archF = ring(WF, ARCH, 72); WIN.archR = ring(WR, ARCH, 72);

  function nearest(poly, x, y) {   // nejbližší bod obrysu
    let best = 1e9, q = null;
    for (let i = 0; i < poly.length; i++) {
      const a = poly[i], b = poly[(i + 1) % poly.length], ex = b[0] - a[0], ey = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * ex + (y - a[1]) * ey) / (ex * ex + ey * ey || 1)));
      const px = a[0] + ex * t, py = a[1] + ey * t, d = Math.hypot(px - x, py - y);
      if (d < best) { best = d; q = [px, py]; }
    }
    return [q[0], q[1], best];
  }
  // zóna: obrys, souřadnice bodu v jeho rovině, zpětné promítnutí na plochu, platnost
  const zone = function (poly, a, back, ok) { return { poly: poly, at: a, back: back, ok: ok }; };
  const zy = function (p) { return [p[2], p[1]]; }, xy = function (p) { return [p[0], p[1]]; }, sy = function (p) { return [p[3], p[1]]; };
  const ZONES = [
    zone(WIN.door, zy, sideP, function (p) { return p[0] > 0.6 && p[2] > 0.3 && p[2] < 1.45 && p[1] > 1.1 && p[1] < 1.92; }),
    zone(WIN.slide, zy, sideP, function (p) { return p[0] > 0.6 && p[2] > -0.95 && p[2] < 0.3 && p[1] > 1.2 && p[1] < 1.92; }),
    zone(WIN.back, zy, sideP, function (p) { return p[0] > 0.6 && p[2] > -2.2 && p[2] < -0.92 && p[1] > 1.2 && p[1] < 1.92; }),
    zone(WIN.front, xy, frontP, function (p) { return p[2] > 0.85 && p[1] > 1.26 && p[1] < 1.92 && p[0] < 0.86; }),
    zone(WIN.rear, xy, rearP, function (p) { return p[2] < -2.2 && p[1] > 1.18 && p[1] < 1.87 && p[0] < 0.79; }),
    zone(WIN.lamp, sy, wrapP, function (p) { return p[2] > 1.7 && p[1] > 0.7 && p[1] < 1.0 && p[3] > 0.42; }),
    zone(WIN.grille, sy, wrapP, function (p) { return p[2] > 2.0 && p[1] > 0.73 && p[1] < 0.93 && p[3] < 0.44; }),
    zone(WIN.mouth, sy, wrapP, function (p) { return p[2] > 2.0 && p[1] > 0.32 && p[1] < 0.50 && p[3] < 0.56; }),
    zone(WIN.fog, sy, wrapP, function (p) { return p[2] > 1.7 && p[1] > 0.32 && p[1] < 0.50 && p[3] > 0.58 && p[3] < 0.86; }),
    zone(WIN.archF, zy, sideP, function (p) { return p[0] > 0.6 && p[1] < 0.8 && p[2] > 1.0 && p[2] < 2.0; }),
    zone(WIN.archR, zy, sideP, function (p) { return p[0] > 0.6 && p[1] < 0.8 && p[2] > -1.95 && p[2] < -0.9; })
  ];

  // ---- geometrie ----
  // řezy po výšce: kolik kroků připadá na každý úsek mezi uzly
  const STEPS = [2, 3, 3, 3, 4, 2, 2, 3, 3, 3, 3, 3, 4, 3, 3, 2, 3, 3, 3, 2];
  const NF = 46, NS = 78, NR = 22, NC = NF + NS + NR + 1;
  function shellGeometry(from, to) {   // from, to = uzly
    const rows = [];
    for (let k = from; k < to; k++) for (let i = 0; i < STEPS[k]; i++) rows.push(k + i / STEPS[k]);
    rows.push(to);
    const pts = [];
    rows.forEach(function (v) {
      const q = cut(v), o = outline(q);
      for (let j = 0; j < NC; j++) {
        const s = j <= NF ? o.front * j / NF : j <= NF + NS ? o.front + (o.side - o.front) * (j - NF) / NS : o.side + (o.all - o.side) * (j - NF - NS) / NR, e = along(o, s);
        let p = [e[0], q.y, e[1], s];
        if (j === 0 || j === NC - 1) p[0] = 0;
        ZONES.forEach(function (z) {
          if (!z.ok(p)) return;
          const a = z.at(p), n = nearest(z.poly, a[0], a[1]);
          if (n[2] < 0.0300) { const r = z.back(n[0], n[1]); if (j === 0 || j === NC - 1) r[0] = 0; p = [r[0], r[1], r[2], n[0]]; }
        });
        pts.push(p);
      }
    });
    const mid = function (a, b, c) { return [0, 1, 2, 3].map(function (d) { return (a[d] + b[d] + c[d]) / 3; }); };
    const half = Kit.grid(rows.length, NC, function (i, j) { return pts[i * NC + j]; }, true, function (a, b, c) {
      const m = mid(a, b, c), ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], wx = c[0] - a[0], wy = c[1] - a[1], wz = c[2] - a[2];
      if (outward(m, uy * wz - uz * wy, uz * wx - ux * wz, ux * wy - uy * wx)) return false;   // u okna přehnutý trojúhelník, místo kryjí sousedé
      return !ZONES.some(function (z) { if (!z.ok(m)) return false; const q = z.at(m); return Kit.inside(z.poly, q[0], q[1]); });
    });
    return Kit.weld(Kit.merge([half, Kit.mirrorX(half)]));
  }

  // Nárazník: profil [výška, odstup] tažený po obvodu od středu až k podběhu; holes = otvory [délka po obvodu, y].
  function bumper(prof, back, n, holes) {
    const surf = back ? onWrapR : onWrap, zc = back ? WR : WF, sg = back ? -1 : 1;
    const end = function (y) {
      const z = zc + sg * (Math.sqrt(Math.max(0, Math.pow(ARCH + 0.014, 2) - Math.pow(Math.min(y, AY + ARCH) - AY, 2))) + 0.002), yy = Math.max(CUTS[0][0], y), s = arcOfZ(yy, z);
      return back ? arcAt(yy).all - s : s;
    };
    const E = prof.map(function (p) { return end(p[0]); }), pts = [];
    for (let i = 0; i <= n; i++) prof.forEach(function (p, j) { const s = E[j] * i / n, yy = Math.max(CUTS[0][0], p[0]), q = surf(s, yy, p[1]); pts.push([i ? q[0] : 0, p[0], q[2], s]); });
    const half = Kit.grid(n + 1, prof.length, function (i, j) { return pts[i * prof.length + j]; }, back, holes ? function (a, b, c) {
      const s = (a[3] + b[3] + c[3]) / 3, y = (a[1] + b[1] + c[1]) / 3;
      return !holes.some(function (h) { return Kit.inside(h, s, y); });
    } : null);
    return Kit.weldSoft(Kit.merge([half, Kit.mirrorX(half)]));
  }

  // mezivýsledky řezů jsou potřeba jen při stavbě modelu, pak by zbytečně zabíraly paměť
  function forget() { known.clear(); arcs.clear(); }

  return {
    forget: forget, WF: WF, WR: WR, WY: WY, AY: AY, ARCH: ARCH, CREASE: CREASE, WIN: WIN, roofY: function (x, z) { return topP(x, z)[1]; },
    side: sideP, front: frontP, rear: rearP, wrap: wrapP, wrapR: wrapRP, top: topP, arcOfZ: arcOfZ, arcAll: function (y) { return arcAt(y).all; },
    onSide: onSide, onFront: onFront, onRear: onRear, onWrap: onWrap, onWrapR: onWrapR, onTop: onTop,
    upperGeometry: function () { return shellGeometry(3, LAST); }, lowerGeometry: function () { return shellGeometry(0, 3); }, bumper: bumper
  };
})();
