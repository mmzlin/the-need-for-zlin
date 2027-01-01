// Karoserie složená z vodorovných řezů: půdorys v každé výšce je oblouk čela, rovný bok a zaoblený roh zádě.
// Na výslednou plochu se promítají okna, světla a spáry. Používá ji dodávka (dodavkabody.js) a kombi (kombibody.js).
// Souřadnice: +z dopředu, +x vlevo, y nahoru; počátek je na silnici uprostřed délky vozu.
// S = popis tvaru: osy kol (WF, WR, WY), výřezy blatníků (ARCH, AY), řezy (cuts), rohy zádě (tailN, tail), hustota sítě (steps),
// split = řez, kde se skořepina dělí na horní a dolní díl, mid = střed pro určení vnějšku, flare = vyboulení boku, win = obrysy,
// zones = otvory v plášti.
function SliceBody(S) {
  const WF = S.WF, WR = S.WR, WY = S.WY, ARCH = S.ARCH, AY = S.AY;
  const CUTS = S.cuts;
  const LAST = CUTS.length - 1, TAILN = S.tailN, TAIL = S.tail;
  const F = [0, 1, 2, 3, 4, 5, 6].map(function (d) { return Kit.curve(CUTS.map(function (k, i) { return [i, k[d] || 0]; })); });
  const cut = function (v) { return { y: F[0](v), zf: F[1](v), z0: F[2](v), n: F[3](v), w: F[4](v), zr: F[5](v), k: F[6](v) }; };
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
  // nepovinné zúžení půdorysu směrem dozadu (sedmý sloupec řezu)
  const taper = function (q, z) { return q.k && z < 0 ? 1 - q.k * z * z : 1; };
  const frontZ = function (q, x) { return q.z0 + (q.zf - q.z0) * arch(Math.abs(x) / q.w, q.n); };
  const rearZ = function (q, x) {
    let z = q.zr;
    for (let i = q.k ? 4 : 1; i > 0; i--) z = q.zr + TAIL - TAIL * arch(Math.abs(x) / (q.w * taper(q, z)), TAILN);
    return z;
  };
  const sideX = function (q, z) { return taper(q, z) * (z > q.z0 ? q.w * arch((z - q.z0) / (q.zf - q.z0), q.n) : z < q.zr + TAIL ? q.w * arch((q.zr + TAIL - z) / TAIL, TAILN) : q.w); };

  // půl obvodu řezu od středu čela po střed zádě, s délkou po obvodu
  const arcs = new Map();
  function outline(q) {
    const P = [], N = 90, M = 44;
    for (let i = 0; i <= N; i++) { const a = i / N * Math.PI / 2, e = 2 / q.n; P.push([q.w * Math.pow(Math.sin(a), e), q.z0 + (q.zf - q.z0) * Math.pow(Math.max(0, Math.cos(a)), e)]); }
    for (let i = 0; i <= M; i++) { const a = i / M * Math.PI / 2, e = 2 / TAILN; P.push([q.w * Math.pow(Math.max(0, Math.cos(a)), e), q.zr + TAIL - TAIL * Math.pow(Math.sin(a), e)]); }
    if (q.k) P.forEach(function (p) { p[0] *= taper(q, p[1]); });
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
  const bulge = S.flare || function () { return 0; };
  const sideP = function (z, y) { return [sideX(cutAt(y), z) + bulge(z, y), y, z]; };
  const widen = function (x, w, z, y) { return S.flare ? x + bulge(z, y) * Math.min(1, x / w) : x; };
  const frontP = function (x, y) { return [x, y, frontZ(cutAt(y), x)]; };
  const rearP = function (x, y) { return [x, y, rearZ(cutAt(y), x)]; };
  const wrapP = function (s, y) { const p = along(arcAt(y), Math.abs(s)), x = widen(p[0], cutAt(y).w, p[1], y); return [s < 0 ? -x : x, y, p[1]]; };
  const wrapRP = function (s, y) { const o = arcAt(y), p = along(o, o.all - Math.abs(s)), x = widen(p[0], cutAt(y).w, p[1], y); return [s < 0 ? -x : x, y, p[1]]; };
  function topP(x, z) {   // shora: nejvyšší řez, do kterého se bod ještě vejde
    const X = Math.abs(x);
    let a = S.topFrom === undefined ? S.split : S.topFrom, b = LAST;
    for (let k = 0; k < 30; k++) {
      const m = (a + b) / 2, q = cut(m), r = Math.pow(X / (q.w * taper(q, z)), z > q.z0 ? q.n : TAILN) + (z > q.z0 ? Math.pow((z - q.z0) / (q.zf - q.z0), q.n) : z < q.zr + TAIL ? Math.pow((q.zr + TAIL - z) / TAIL, TAILN) : 0);
      if (r < 1) a = m; else b = m;
    }
    return [x, F[0](a), z];
  }
  const outward = function (p, nx, ny, nz) { return p[0] * nx + (p[1] - S.mid) * ny + p[2] * 0.45 * nz > 0; };
  const onSide = Kit.lifted(sideP, function (p, nx) { return nx > 0; });
  const onFront = Kit.lifted(frontP, function (p, nx, ny, nz) { return nz > 0; });
  const onRear = Kit.lifted(rearP, function (p, nx, ny, nz) { return nz < 0; });
  const onWrap = Kit.lifted(wrapP, outward), onWrapR = Kit.lifted(wrapRP, outward);
  const onTop = Kit.lifted(topP, function (p, nx, ny) { return ny > 0; });

  // ---- okna a otvory ----
  const WIN = Object.assign({}, S.win);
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
  const ZONES = S.zones(WIN, { zone: zone, zy: zy, xy: xy, sy: sy, side: sideP, front: frontP, rear: rearP, wrap: wrapP }).concat([
    zone(WIN.archF, zy, sideP, function (p) { return p[0] > 0.6 && p[1] < 0.8 && p[2] > WF - 0.5 && p[2] < WF + 0.5; }),
    zone(WIN.archR, zy, sideP, function (p) { return p[0] > 0.6 && p[1] < 0.8 && p[2] > WR - 0.5 && p[2] < WR + 0.5; })
  ]);

  // ---- geometrie ----
  // řezy po výšce: kolik kroků připadá na každý úsek mezi uzly
  const STEPS = S.steps;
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
        let p = [widen(e[0], q.w, e[1], q.y), q.y, e[1], s];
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

  // Nárazník: profil [výška, odstup] tažený po obvodu od středu až k podběhu; holes = otvory [délka po obvodu, y],
  // fade(s) = nepovinný útlum odstupu, aby se vystouplý nárazník na boku přimkl k blatníku.
  function bumper(prof, back, n, holes, fade) {
    const surf = back ? onWrapR : onWrap, zc = back ? WR : WF, sg = back ? -1 : 1;
    const end = function (y) {
      const z = zc + sg * (Math.sqrt(Math.max(0, Math.pow(ARCH + 0.014, 2) - Math.pow(Math.min(y, AY + ARCH) - AY, 2))) + 0.002), yy = Math.max(CUTS[0][0], y), s = arcOfZ(yy, z);
      return back ? arcAt(yy).all - s : s;
    };
    const E = prof.map(function (p) { return end(p[0]); }), pts = [];
    for (let i = 0; i <= n; i++) prof.forEach(function (p, j) { const s = E[j] * i / n, yy = Math.max(CUTS[0][0], p[0]), q = surf(s, yy, fade ? p[1] * fade(s) : p[1]); pts.push([i ? q[0] : 0, p[0], q[2], s]); });
    const half = Kit.grid(n + 1, prof.length, function (i, j) { return pts[i * prof.length + j]; }, back, holes ? function (a, b, c) {
      const s = (a[3] + b[3] + c[3]) / 3, y = (a[1] + b[1] + c[1]) / 3;
      return !holes.some(function (h) { return Kit.inside(h, s, y); });
    } : null);
    return Kit.weldSoft(Kit.merge([half, Kit.mirrorX(half)]));
  }

  // mezivýsledky řezů jsou potřeba jen při stavbě modelu, pak by zbytečně zabíraly paměť
  function forget() { known.clear(); arcs.clear(); }

  return {
    forget: forget, WF: WF, WR: WR, WY: WY, AY: AY, ARCH: ARCH, CREASE: S.CREASE, WIN: WIN, roofY: function (x, z) { return topP(x, z)[1]; },
    side: sideP, front: frontP, rear: rearP, wrap: wrapP, wrapR: wrapRP, top: topP, arcOfZ: arcOfZ, arcAll: function (y) { return arcAt(y).all; },
    onSide: onSide, onFront: onFront, onRear: onRear, onWrap: onWrap, onWrapR: onWrapR, onTop: onTop,
    upperGeometry: function () { return shellGeometry(S.split, LAST); }, lowerGeometry: function () { return shellGeometry(0, S.split); }, shell: function () { return shellGeometry(0, LAST); }, bumper: bumper
  };
}
