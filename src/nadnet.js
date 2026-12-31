// Uliční síť druhé trati: osy skutečných ulic, výškopis, křižovatky a závodní trasa.
// Trasa jede kus Nad Stráněmi dvakrát, proto se povrch kreslí podle ulic, ne podle trasy.
const NadNet = TRACK.id !== 'nad' ? null : (function () {
  const D = NAD_DATA, N = 181, CELL = 5, HALF = 450;
  const clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
  const smooth = function (a, b, x) { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  // výškopis: rozdíly po 0,25 m, jeden znak na bod
  const H = new Float32Array(N * N);
  for (let i = 0, v; i < N * N; i++) {
    let c = D.hm.charCodeAt(i);
    if (c >= 93) c--;
    v = (i === 0 ? D.h0 : i % N ? H[i - 1] : H[i - N]) + c - 80;
    H[i] = v;
  }
  for (let i = 0; i < N * N; i++) H[i] *= 0.25;
  function ground(x, z) {
    const fx = clamp((x + HALF) / CELL, 0, N - 1.001), fz = clamp((z + HALF) / CELL, 0, N - 1.001), i = Math.floor(fx), j = Math.floor(fz), a = fx - i, b = fz - j, k = j * N + i;
    return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + N] * (1 - a) + H[k + N + 1] * a) * b;
  }

  // Ulice. hw = polovina vozovky, L/R = pás vlevo a vpravo ve směru bodů: p chodník, a podélné stání.
  const STYLE = {
    okruzni: { hw: 5.25, L: 'p', R: 'p' }, nad: { hw: 3.5, L: 'a', R: 'p' }, slunecna: { hw: 3.5, L: 'p', R: 'p' },
    druz1: { hw: 3.5, L: 'p', R: 'a' }, druz2: { hw: 3.5, L: 'p', R: 'a' }, slunecnaV: { hw: 3.5, L: 'p', R: 'p' },
    sportovni: { hw: 3.5, L: 'p', R: 'p' }, javorova: { hw: 3.5, L: 'p', R: 'p' }, okruzniB: { hw: 3.5, L: 'p', R: 'p' }
  };
  const streets = {}, list = [];
  Object.keys(STYLE).forEach(function (key) {
    const raw = D.streets[key].map(function (p) { return new THREE.Vector3(p[0], 0, p[1]); });
    const curve = new THREE.CatmullRomCurve3(raw, false, 'centripetal'), n = Math.max(2, Math.round(curve.getLength()));
    curve.arcLengthDivisions = n * 4; curve.updateArcLengths();
    const pts = curve.getSpacedPoints(n), S = STYLE[key], ys = pts.map(function (p) { return ground(p.x, p.z); });
    const s = { key: key, hw: S.hw, L: S.L, R: S.R, n: n + 1, step: curve.getLength() / n, x: [], z: [], y: [], id: list.length, cuts: { L: [], R: [] } };
    pts.forEach(function (p, i) {   // výška osy bez hrbolků laserového měření
      let sum = 0, w = 0;
      for (let k = -18; k <= 18; k++) { const q = Math.exp(-k * k / 98); sum += ys[clamp(i + k, 0, n)] * q; w += q; }
      s.x.push(p.x); s.z.push(p.z); s.y.push(sum / w);
    });
    streets[key] = s; list.push(s);
  });
  function frame(s, i) {
    const a = Math.max(0, i - 1), b = Math.min(s.n - 1, i + 1), tx = s.x[b] - s.x[a], tz = s.z[b] - s.z[a], l = Math.hypot(tx, tz) || 1;
    return { x: s.x[i], y: s.y[i], z: s.z[i], tx: tx / l, tz: tz / l, px: -tz / l, pz: tx / l, yaw: Math.atan2(tx, tz) };
  }

  // Hledání nejbližších ulic: dílky 10 m, v každém úsečky do 28 m.
  const GC = 10, GN = 92, grid = new Map();
  list.forEach(function (s) {
    for (let i = 0; i < s.n - 1; i += 2) {
      const cx = Math.floor((s.x[i] + 460) / GC), cz = Math.floor((s.z[i] + 460) / GC), r = 3;
      for (let a = cx - r; a <= cx + r; a++) for (let b = cz - r; b <= cz + r; b++) {
        const k = a * GN + b;
        if (!grid.has(k)) grid.set(k, []);
        grid.get(k).push(s.id, i);
      }
    }
  });
  const bd = new Float64Array(list.length), bi = new Int32Array(list.length), bt = new Float64Array(list.length), bs = new Float64Array(list.length);
  // naplní bd (vzdálenost od osy), bi/bt (místo na ose) a bs (strana); vrací, jestli je něco blízko
  function probe(x, z) {
    const c = grid.get(Math.floor((x + 460) / GC) * GN + Math.floor((z + 460) / GC));
    bd.fill(Infinity);
    if (!c) return false;
    for (let q = 0; q < c.length; q += 2) {
      const s = list[c[q]], i = c[q + 1], j = Math.min(s.n - 1, i + 2), ax = s.x[i], az = s.z[i], dx = s.x[j] - ax, dz = s.z[j] - az;
      const t = clamp(((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1), 0, 1), ex = x - ax - dx * t, ez = z - az - dz * t, d = Math.hypot(ex, ez);
      if (d < bd[s.id]) { bd[s.id] = d; bi[s.id] = i; bt[s.id] = t; bs[s.id] = ex * -dz + ez * dx; }
    }
    return true;
  }
  // výška povrchu ulic: vážený průměr okolních os, takže se ulice na křižovatkách plynule potkají
  function blend() {
    let sum = 0, w = 0;
    for (let k = 0; k < list.length; k++) {
      const s = list[k], e = Math.max(0, bd[k] - s.hw);
      if (e > 14) continue;
      const i = bi[k], j = Math.min(s.n - 1, i + 2), q = (1 - smooth(7, 14, e)) / (e * e + 1) + 1e-9;
      sum += (s.y[i] + (s.y[j] - s.y[i]) * bt[k]) * q; w += q;
    }
    return w ? sum / w : NaN;
  }
  // Vzdálenost od kraje nejbližší vozovky, uvnitř záporná. V zaobleném rohu křižovatky platí oblouk obrubníku.
  const corners = [], near = { e: 0, street: 0, corner: null };
  function edge(x, z) {
    near.e = Infinity; near.corner = null;
    for (let k = 0; k < list.length; k++) if (bd[k] - list[k].hw < near.e) { near.e = bd[k] - list[k].hw; near.street = k; }
    if (near.e > 0) for (let k = 0; k < corners.length; k++) {
      const c = corners[k], dx = x - c.x, dz = z - c.z, r = Math.hypot(dx, dz);
      if (r > c.tip || c.R - r >= near.e) continue;
      let t = Math.atan2(dz, dx) - c.a;
      t = Math.atan2(Math.sin(t), Math.cos(t)) / c.da;
      if (t >= 0 && t <= 1) { near.e = c.R - r; near.corner = c; }
    }
    return near.e;
  }
  function roadY(x, z) { probe(x, z); const y = blend(); return isNaN(y) ? ground(x, z) : y; }
  // výškové pole a vzdálenost od vozovky přepočtená na běžnou šířku, aby platily stejné meze jako na první trati (3,5 kraj, 5,6 konec chodníku)
  function fill(HM, HMR, n, cell, half) {
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const x = -half + i * cell, z = -half + j * cell, raw = ground(x, z), k = j * n + i;
      let h = raw, d = 999;
      if (probe(x, z)) {
        d = edge(x, z) + 3.5;
        const y = blend(), w = isNaN(y) ? 0 : 1 - smooth(6.2, 14, d);
        if (w > 0) h = y * w + raw * (1 - w);
      }
      HM[k] = h; HMR[k] = Math.min(999, d);
    }
    // trojúhelníky terénu nesmí nikde vykouknout nad vozovku ani chodník
    for (let pass = 0; pass < 3; pass++) for (let j = 1; j < n - 1; j++) for (let i = 1; i < n - 1; i++) {
      if (HMR[j * n + i] > 9) continue;
      for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
        const x = -half + (i + a / 4) * cell, z = -half + (j + b / 4) * cell;
        if (!probe(x, z) || edge(x, z) > 2.6) continue;
        const over = meshY(HM, n, cell, half, x, z) - blend() - 0.08;
        if (over > 0) { const k = j * n + i; [k + 1, k + n, a + b < 4 ? k : k + n + 1].forEach(function (q) { HM[q] -= over; }); }
      }
    }
  }
  // výška nakresleného trojúhelníku terénu (heightAt vyhlazuje, na hřebenech se o pár centimetrů liší)
  function meshY(HM, n, cell, half, x, z) {
    const fx = clamp((x + half) / cell, 0, n - 1.001), fz = clamp((z + half) / cell, 0, n - 1.001), i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, k = j * n + i, b = HM[k + n], d = HM[k + 1];
    return u + v < 1 ? HM[k] + (d - HM[k]) * u + (b - HM[k]) * v : HM[k + n + 1] + (b - HM[k + n + 1]) * (1 - u) + (d - HM[k + n + 1]) * (1 - v);
  }
  // parkoviště a vjezdy: tam neroste tráva ani keře
  const lots = D.parking.map(function (p) {
    const xs = p.map(function (q) { return q[0]; }), zs = p.map(function (q) { return q[1]; });
    return { p: p, x0: Math.min.apply(null, xs) - 1, x1: Math.max.apply(null, xs) + 1, z0: Math.min.apply(null, zs) - 1, z1: Math.max.apply(null, zs) + 1 };
  });
  function inside(poly, x, z) {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[i], b = poly[j];
      if ((a[1] > z) !== (b[1] > z) && x < (b[0] - a[0]) * (z - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  }
  function onLot(x, z) {
    if (lots.some(function (l) { return x > l.x0 && x < l.x1 && z > l.z0 && z < l.z1 && (inside(l.p, x, z) || inside(l.p, x + 0.8, z) || inside(l.p, x - 0.8, z) || inside(l.p, x, z + 0.8) || inside(l.p, x, z - 0.8)); })) return true;
    return D.drives.some(function (d) {
      for (let k = 1; k < d.length; k++) {
        const a = d[k - 1], dx = d[k][0] - a[0], dz = d[k][1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz), 0, 1);
        if (Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z) < 2.4) return true;
      }
      return false;
    });
  }
  // povrch pod koly: vozovka 0,2 m a chodník 0,3 m nad terénem, podélné stání v rovině s vozovkou
  function surfaceAt(x, z) {
    const g = heightAt(x, z);
    if (!probe(x, z)) return g;
    const e = edge(x, z), k = near.street;
    if (e > 2.5) return g;
    const kerb = (near.corner ? near.corner.paved : (bs[k] > 0 ? list[k].R : list[k].L) === 'p') ? 0.1 : 0, w = 1 - smooth(2.05, 2.45, e);
    return g * (1 - w) + (blend() + 0.2 + kerb * smooth(-0.15, 0.25, e)) * w;
  }

  // ---- křižovatky: zaoblené rohy mezi sousedními rameny ----
  const JUNCTIONS = [
    { p: [-73.3, 24.4], arms: ['nad', 'slunecna'] }, { p: [20.2, -147.5], arms: ['okruzni', 'slunecna', 'sportovni'] },
    { p: [-139, -269.2], arms: ['okruzni', 'druz1'] }, { p: [-264, -206.7], arms: ['druz2', 'druz1'] }, { p: [-272, 23.2], arms: ['druz2', 'nad'] },
    { p: [21.6, -77.2], arms: ['slunecna', 'slunecnaV'] }, { p: [-167, -259.3], arms: ['druz1', 'javorova'] }, { p: [-105.5, -204.8], arms: ['okruzni', 'okruzniB'] }
  ];
  function nearestOn(s, x, z) {
    let b = Infinity, bk = 0;
    for (let i = 0; i < s.n; i++) { const d = (s.x[i] - x) * (s.x[i] - x) + (s.z[i] - z) * (s.z[i] - z); if (d < b) { b = d; bk = i; } }
    return { i: bk, d: Math.sqrt(b) };
  }
  JUNCTIONS.forEach(function (J) {
    const arms = [];
    J.arms.forEach(function (key) {
      const s = streets[key], at = nearestOn(s, J.p[0], J.p[1]).i;
      [1, -1].forEach(function (dir) {
        if (dir > 0 ? at > s.n - 12 : at < 11) return;
        const q = at + dir * 9;
        arms.push({ s: s, at: at, dir: dir, a: Math.atan2(s.z[q] - J.p[1], s.x[q] - J.p[0]) });
      });
    });
    arms.sort(function (a, b) { return a.a - b.a; });
    arms.forEach(function (A, q) {
      const B = arms[(q + 1) % arms.length], gap = ((B.a - A.a) + Math.PI * 4) % (Math.PI * 2) || Math.PI * 2;
      if (gap > 2.8) return;
      const R = 6, far = A.s.hw + R;
      for (let k = 2; k < 46; k++) {
        const i = A.at + A.dir * k;
        if (i < 1 || i > A.s.n - 2) return;
        const f = frame(A.s, i), sg = A.dir, cx = f.x + f.px * sg * far, cz = f.z + f.pz * sg * far;
        let d = Infinity, m = 0;
        for (let t = 0; t < 46; t++) {
          const e = B.at + B.dir * t;
          if (e < 0 || e > B.s.n - 1) break;
          const dd = Math.hypot(B.s.x[e] - cx, B.s.z[e] - cz);
          if (dd < d) { d = dd; m = t; }
        }
        if (d < B.s.hw + R) continue;
        const g = frame(B.s, B.at + B.dir * m), bx = g.x - g.px * B.dir * B.s.hw, bz = g.z - g.pz * B.dir * B.s.hw;
        const ta = Math.atan2(f.z + f.pz * sg * A.s.hw - cz, f.x + f.px * sg * A.s.hw - cx);
        let tb = Math.atan2(bz - cz, bx - cx) - ta;
        tb = Math.atan2(Math.sin(tb), Math.cos(tb));
        corners.push({ x: cx, z: cz, R: R, a: ta, da: tb, tip: R / Math.cos(tb / 2) + 0.6, paved: A.s[sg > 0 ? 'R' : 'L'] === 'p' || B.s[B.dir > 0 ? 'L' : 'R'] === 'p' });
        A.s.cuts[sg > 0 ? 'R' : 'L'].push([Math.min(A.at, i), Math.max(A.at, i)]);
        B.s.cuts[B.dir > 0 ? 'L' : 'R'].push([Math.min(B.at, B.at + B.dir * m), Math.max(B.at, B.at + B.dir * m)]);
        return;
      }
    });
  });
  function isCut(s, side, i) { return s.cuts[side].some(function (c) { return i >= c[0] && i < c[1]; }); }

  // ---- závodní trasa ----
  const LEGS = [['nad', [262, -53.7], [-73.3, 24.4]], ['slunecna', [-73.3, 24.4], [20.2, -147.5]], ['okruzni', [20.2, -147.5], [-139, -269.2]],
    ['druz1', [-139, -269.2], [-264, -206.7]], ['druz2', [-264, -206.7], [-272, 23.2]], ['nad', [-272, 23.2], [262, -53.7]]];
  const TURN = [10, 10.5, 10.5, 9, 10.5];
  const route = (function () {
    const out = [];
    let prev = null;
    LEGS.forEach(function (l, q) {
      const s = streets[l[0]], a = nearestOn(s, l[1][0], l[1][1]).i, b = nearestOn(s, l[2][0], l[2][1]).i, dir = b > a ? 1 : -1;
      const from = a + dir * (q ? Math.round(TURN[q - 1]) : 0), to = b - dir * (q < TURN.length ? Math.round(TURN[q]) : 0);
      if (prev) {   // oblouk přes křižovatku
        const e = [s.x[from], s.z[from]], c = l[1];
        for (let k = 1; k < 16; k++) { const t = k / 16, u = 1 - t; out.push([u * u * prev[0] + 2 * u * t * c[0] + t * t * e[0], u * u * prev[1] + 2 * u * t * c[1] + t * t * e[1]]); }
      }
      for (let i = from; dir > 0 ? i <= to : i >= to; i += dir) out.push([s.x[i], s.z[i]]);
      prev = out[out.length - 1];
    });
    const line = new THREE.CatmullRomCurve3(out.map(function (p) { return new THREE.Vector3(p[0], 0, p[1]); }), false, 'centripetal');
    line.arcLengthDivisions = out.length * 3;
    return line.getSpacedPoints(Math.round(line.getLength() / 1.09)).map(function (p) { return { x: p.x, z: p.z, y: roadY(p.x, p.z) }; });
  })();
  // vzorek trasy nejblíž bodu, hledá se jen v daném rozsahu (trasa jede jednou ulicí dvakrát)
  function onRoute(x, z, from, to) {
    let b = Infinity, bk = 0;
    for (let i = from || 0; i < Math.min(route.length, to || 1e9); i++) { const d = Math.hypot(route[i].x - x, route[i].z - z); if (d < b) { b = d; bk = i; } }
    return bk;
  }
  const half = Math.round(route.length / 2);
  // once = kde se trasa podruhé dostane na úsek Nad Stráněmi, kterým už jednou jela
  const once = onRoute(-60, 24.2, half);
  const gates = [onRoute(28, 11, 0, 500), onRoute(21, -112, 200, 900), onRoute(-72, -173, 400, 1000), onRoute(-265, -96, 600, 1300), onRoute(-150, 24, half), onRoute(205, -52.5, half)];

  return {
    streets: streets, list: list, corners: corners, route: route, gates: gates, half: half, once: once, onRoute: onRoute, nearestOn: nearestOn, frame: frame, isCut: isCut,
    gateSide: function (i) { probe(route[i].x, route[i].z); edge(route[i].x, route[i].z); return list[near.street].hw + 1.1; },
    ground: ground, isPaved: function (x, z) { return probe(x, z) && edge(x, z) < 2.45; }, roadY: roadY, fill: fill, surfaceAt: surfaceAt, meshY: meshY, inside: inside, onLot: onLot
  };
})();
