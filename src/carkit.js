// Stavebnice pro model auta: plochy z mřížky, výřezy promítnuté na karoserii, spáry, zaoblené kvádry
// a slučování dílů podle materiálu (auto má stovky detailů, ale jen pár vykreslovacích volání).
const Kit = (function () {
  function lin(hex) { return new THREE.Color(hex).convertSRGBToLinear(); }

  // hladká křivka řídicími body [[t, hodnota], …] (monotónní kubika, nepřekmitává)
  function curve(pts) {
    const p = pts.slice().sort(function (a, b) { return a[0] - b[0]; });
    const n = p.length, d = [], m = [];
    for (let i = 0; i < n - 1; i++) d[i] = (p[i + 1][1] - p[i][1]) / (p[i + 1][0] - p[i][0]);
    m[0] = d[0]; m[n - 1] = d[n - 2];
    for (let i = 1; i < n - 1; i++) m[i] = d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]);
    return function (t) {
      if (t <= p[0][0]) return p[0][1];
      if (t >= p[n - 1][0]) return p[n - 1][1];
      let i = 0;
      while (t > p[i + 1][0]) i++;
      const h = p[i + 1][0] - p[i][0], x = (t - p[i][0]) / h, x2 = x * x, x3 = x2 * x;
      return (2 * x3 - 3 * x2 + 1) * p[i][1] + (x3 - 2 * x2 + x) * h * m[i] + (-2 * x3 + 3 * x2) * p[i + 1][1] + (x3 - x2) * h * m[i + 1];
    };
  }

  function smooth(a, b, x) { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }

  function geo(pos, idx, uv, nrm) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv || new Array(pos.length / 3 * 2).fill(0), 2));
    g.setIndex(idx);
    if (nrm) g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3)); else g.computeVertexNormals();
    return g;
  }

  // mřížka nu × nv bodů; fn(i, j) vrací [x, y, z]; keep(a, b, c) může trojúhelník vynechat (okna, blatníky)
  function grid(nu, nv, fn, flip, keep) {
    const pos = [], idx = [], uv = [], P = [];
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
      const p = fn(i, j); P.push(p); pos.push(p[0], p[1], p[2]); uv.push(i / (nu - 1), j / (nv - 1));
    }
    function tri(a, b, c) {
      if (keep && !keep(P[a], P[b], P[c], a, b, c)) return;
      if (flip) idx.push(a, c, b); else idx.push(a, b, c);
    }
    for (let i = 0; i < nu - 1; i++) for (let j = 0; j < nv - 1; j++) {
      const a = i * nv + j, b = a + 1, c = a + nv, d = c + 1;
      tri(a, c, b); tri(b, c, d);
    }
    return geo(pos, idx, uv);
  }

  function mirrorX(g) {
    const m = g.clone(), p = m.attributes.position, n = m.attributes.normal, ia = m.index.array;
    for (let i = 0; i < p.count; i++) { p.setX(i, -p.getX(i)); n.setX(i, -n.getX(i)); }
    for (let k = 0; k < ia.length; k += 3) { const t = ia[k + 1]; ia[k + 1] = ia[k + 2]; ia[k + 2] = t; }
    return m;
  }

  function plain(g) {   // každá geometrie dostane index, uv a normály
    if (!g.index) { const a = []; for (let i = 0; i < g.attributes.position.count; i++) a.push(i); g.setIndex(a); }
    if (!g.attributes.normal) g.computeVertexNormals();
    return g;
  }

  function merge(list) {
    const pos = [], nrm = [], uv = [], idx = [];
    list.forEach(function (g) {
      plain(g);
      const o = pos.length / 3, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, I = g.index.array;
      for (let i = 0; i < P.count; i++) {
        pos.push(P.getX(i), P.getY(i), P.getZ(i)); nrm.push(N.getX(i), N.getY(i), N.getZ(i));
        uv.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0);
      }
      for (let k = 0; k < I.length; k++) idx.push(I[k] + o);
    });
    return geo(pos, idx, uv, nrm);
  }

  // spojí totožné vrcholy a přepočítá normály, takže přes šev není vidět hrana
  function weld(g) {
    const map = new Map(), P = g.attributes.position, pos = [], re = [], idx = [], I = g.index.array;
    for (let i = 0; i < P.count; i++) {
      const k = Math.round(P.getX(i) * 4000) + '_' + Math.round(P.getY(i) * 4000) + '_' + Math.round(P.getZ(i) * 4000);
      if (!map.has(k)) { map.set(k, pos.length / 3); pos.push(P.getX(i), P.getY(i), P.getZ(i)); }
      re.push(map.get(k));
    }
    for (let k = 0; k < I.length; k += 3) {
      const a = re[I[k]], b = re[I[k + 1]], c = re[I[k + 2]];
      if (a !== b && b !== c && a !== c) idx.push(a, b, c);
    }
    return geo(pos, idx);
  }

  // zaoblí rohy mnohoúhelníku
  function round(pts, r) {
    const out = [], n = pts.length;
    for (let i = 0; i < n; i++) {
      const p = pts[(i + n - 1) % n], c = pts[i], q = pts[(i + 1) % n];
      const l0 = Math.hypot(p[0] - c[0], p[1] - c[1]), l1 = Math.hypot(q[0] - c[0], q[1] - c[1]);
      const rr = Math.min(c[2] === undefined ? r : c[2], l0 * 0.48, l1 * 0.48);
      const a = [c[0] + (p[0] - c[0]) / l0 * rr, c[1] + (p[1] - c[1]) / l0 * rr];
      const b = [c[0] + (q[0] - c[0]) / l1 * rr, c[1] + (q[1] - c[1]) / l1 * rr];
      for (let k = 0; k <= 5; k++) {
        const t = k / 5, u = 1 - t;
        out.push([u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]);
      }
    }
    return out;
  }

  function area(p) { let a = 0; for (let i = 0; i < p.length; i++) { const q = p[(i + 1) % p.length]; a += p[i][0] * q[1] - q[0] * p[i][1]; } return a / 2; }

  // zmenší mnohoúhelník o d směrem dovnitř
  function inset(pts, d) {
    const n = pts.length, s = area(pts) > 0 ? 1 : -1;
    const moved = pts.map(function (c, i) {
      const p = pts[(i + n - 1) % n], q = pts[(i + 1) % n];
      let ax = c[0] - p[0], ay = c[1] - p[1], bx = q[0] - c[0], by = q[1] - c[1];
      const la = Math.hypot(ax, ay) || 1, lb = Math.hypot(bx, by) || 1;
      ax /= la; ay /= la; bx /= lb; by /= lb;
      let nx = -(ay + by) * s, ny = (ax + bx) * s;
      const l = Math.hypot(nx, ny) || 1;
      nx /= l; ny /= l;
      const c2 = Math.max(0.5, nx * -ay * s + ny * ax * s);
      return [c[0] + nx * d / c2, c[1] + ny * d / c2];
    });
    if (d <= 0) return moved;
    // v ostrém rohu by se obrys překřížil a trčely by z něj ostny: takové body se vynechají
    const clean = moved.filter(function (m) {
      return pts.every(function (a, i) {
        const b = pts[(i + 1) % n], ex = b[0] - a[0], ey = b[1] - a[1];
        const t = Math.max(0, Math.min(1, ((m[0] - a[0]) * ex + (m[1] - a[1]) * ey) / (ex * ex + ey * ey || 1)));
        return Math.hypot(a[0] + ex * t - m[0], a[1] + ey * t - m[1]) > d * 0.97;
      });
    });
    return clean.length > 2 ? clean : moved;
  }

  function inside(pts, x, y) {
    let c = false;
    for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
      const a = pts[i], b = pts[j];
      if ((a[1] > y) !== (b[1] > y) && x < (b[0] - a[0]) * (y - a[1]) / (b[1] - a[1]) + a[0]) c = !c;
    }
    return c;
  }

  // promítnutý bod posunutý po normále plochy; proj(u, v) vrací [x, y, z]
  function lifted(proj, out) {
    const e = 0.004;
    return function (u, v, off) {
      const p = proj(u, v), a = proj(u + e, v), b = proj(u - e, v), c = proj(u, v + e), d = proj(u, v - e);
      const ux = a[0] - b[0], uy = a[1] - b[1], uz = a[2] - b[2], vx = c[0] - d[0], vy = c[1] - d[1], vz = c[2] - d[2];
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      const l = Math.hypot(nx, ny, nz) || 1;
      const s = out(p, nx, ny, nz) ? 1 : -1;
      nx *= s / l; ny *= s / l; nz *= s / l;
      return [p[0] + nx * off, p[1] + ny * off, p[2] + nz * off, nx, ny, nz];
    };
  }

  // mnohoúhelník (s dírou) položený na plochu; level = jemnost 0–3
  function patch(surf, pts, off, level, hole) {
    const sh = new THREE.Shape(pts.map(function (p) { return new THREE.Vector2(p[0], p[1]); }));
    if (hole) sh.holes.push(new THREE.Path(hole.map(function (p) { return new THREE.Vector2(p[0], p[1]); })));
    const g = new THREE.ShapeGeometry(sh), P = g.attributes.position, I = g.index.array;
    const tri = [], todo = [], e = [0.3, 0.12, 0.085, 0.06][level] || 0.06;
    for (let k = 0; k < I.length; k += 3) todo.push([0, 1, 2].map(function (q) { return [P.getX(I[k + q]), P.getY(I[k + q])]; }));
    while (todo.length) {   // půlí nejdelší hranu, dokud trojúhelník dobře nekopíruje oblou plochu
      const t = todo.pop();
      let bi = 0, bl = 0;
      for (let q = 0; q < 3; q++) { const u = t[q], w = t[(q + 1) % 3], l = Math.hypot(u[0] - w[0], u[1] - w[1]); if (l > bl) { bl = l; bi = q; } }
      if (bl < e) { tri.push(t[0], t[1], t[2]); continue; }
      const A = t[bi], D = t[(bi + 1) % 3], C = t[(bi + 2) % 3], m = [(A[0] + D[0]) / 2, (A[1] + D[1]) / 2];
      todo.push([A, m, C], [m, D, C]);
    }
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    pts.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); });
    const pos = [], nrm = [], uv = [], idx = [], seen = new Map();
    tri.forEach(function (p) {
      const key = p[0].toFixed(5) + '_' + p[1].toFixed(5);
      if (!seen.has(key)) {
        const q = surf(p[0], p[1], off);
        seen.set(key, pos.length / 3);
        pos.push(q[0], q[1], q[2]); nrm.push(q[3], q[4], q[5]); uv.push((p[0] - x0) / (x1 - x0), (p[1] - y0) / (y1 - y0));
      }
      idx.push(seen.get(key));
    });
    for (let k = 0; k < idx.length; k += 3) {   // vinutí podle normály
      const a = idx[k] * 3, b = idx[k + 1] * 3, c = idx[k + 2] * 3;
      const ax = pos[b] - pos[a], ay = pos[b + 1] - pos[a + 1], az = pos[b + 2] - pos[a + 2];
      const bx = pos[c] - pos[a], by = pos[c + 1] - pos[a + 1], bz = pos[c + 2] - pos[a + 2];
      if ((ay * bz - az * by) * nrm[a] + (az * bx - ax * bz) * nrm[a + 1] + (ax * by - ay * bx) * nrm[a + 2] < 0) {
        const t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t;
      }
    }
    return geo(pos, idx, uv, nrm);
  }

  // proužek podél lomené čáry na ploše (spáry dveří, svítící linky)
  function ribbon(surf, line, w, off, closed) {
    const pts = [], src = closed ? line.concat([line[0]]) : line;
    for (let i = 0; i < src.length - 1; i++) {
      const a = src[i], b = src[i + 1], n = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.035));
      for (let k = 0; k < n; k++) pts.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
    }
    pts.push(src[src.length - 1]);
    const n = pts.length, pos = [], nrm = [], idx = [], uv = [];
    for (let i = 0; i < n; i++) {
      const p = closed ? pts[(i + n - 2) % (n - 1)] : pts[Math.max(0, i - 1)], q = closed ? pts[(i + 1) % (n - 1)] : pts[Math.min(n - 1, i + 1)];
      const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, nx = -(q[1] - p[1]) / l * w / 2, ny = (q[0] - p[0]) / l * w / 2;
      [1, -1].forEach(function (s) {
        const r = surf(pts[i][0] + nx * s, pts[i][1] + ny * s, off);
        pos.push(r[0], r[1], r[2]); nrm.push(r[3], r[4], r[5]); uv.push(i / (n - 1), s > 0 ? 1 : 0);
      });
      if (i < n - 1) { const o = i * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
    }
    const a = 0, ax = pos[3] - pos[0], ay = pos[4] - pos[1], az = pos[5] - pos[2], bx = pos[6] - pos[0], by = pos[7] - pos[1], bz = pos[8] - pos[2];
    if ((ay * bz - az * by) * nrm[a] + (az * bx - ax * bz) * nrm[a + 1] + (ax * by - ay * bx) * nrm[a + 2] < 0) {
      for (let k = 0; k < idx.length; k += 3) { const t = idx[k + 1]; idx[k + 1] = idx[k + 2]; idx[k + 2] = t; }
    }
    return geo(pos, idx, uv, nrm);
  }

  // kvádr se zaoblenými hranami
  function rbox(w, h, d, r) {
    r = Math.min(r, w * 0.49, h * 0.49, d * 0.49);
    const sh = new THREE.Shape(round([[-w / 2 + r, -h / 2 + r], [w / 2 - r, -h / 2 + r], [w / 2 - r, h / 2 - r], [-w / 2 + r, h / 2 - r]], r * 0.9)
      .map(function (p) { return new THREE.Vector2(p[0], p[1]); }));
    const g = new THREE.ExtrudeGeometry(sh, { depth: d - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 3 });
    g.translate(0, 0, -d / 2 + r);
    return weldSoft(g);
  }

  // vyhladí normály jen mezi plochami, které svírají malý úhel
  function weldSoft(g) {
    plain(g);
    const P = g.attributes.position, I = g.index.array, by = new Map(), fn = [];
    const key = function (i) { return Math.round(P.getX(i) * 5000) + '_' + Math.round(P.getY(i) * 5000) + '_' + Math.round(P.getZ(i) * 5000); };
    const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
    for (let k = 0; k < I.length; k += 3) {
      a.fromBufferAttribute(P, I[k]); b.fromBufferAttribute(P, I[k + 1]).sub(a); c.fromBufferAttribute(P, I[k + 2]).sub(a);
      const n = new THREE.Vector3().crossVectors(b, c), ar = n.length();
      if (ar > 0) n.divideScalar(ar);
      fn.push([n, ar]);
      for (let q = 0; q < 3; q++) { const kk = key(I[k + q]); if (!by.has(kk)) by.set(kk, []); by.get(kk).push(k / 3); }
    }
    const pos = [], nrm = [], uv = [], idx = [], U = g.attributes.uv, s = new THREE.Vector3();
    for (let k = 0; k < I.length; k++) {
      const f = fn[Math.floor(k / 3)];
      s.set(0, 0, 0);
      by.get(key(I[k])).forEach(function (o) { if (fn[o][0].dot(f[0]) > 0.55) s.addScaledVector(fn[o][0], fn[o][1]); });
      s.normalize();
      pos.push(P.getX(I[k]), P.getY(I[k]), P.getZ(I[k])); nrm.push(s.x, s.y, s.z); uv.push(U ? U.getX(I[k]) : 0, U ? U.getY(I[k]) : 0); idx.push(k);
    }
    return geo(pos, idx, uv, nrm);
  }

  // profil [[a, b], …] vytažený podél osy x
  function extrudeX(prof, x0, x1, bevel) {
    const sh = new THREE.Shape(prof.map(function (p) { return new THREE.Vector2(-p[0], p[1]); }));
    const bv = bevel || 0;
    const g = new THREE.ExtrudeGeometry(sh, { depth: Math.max(0.0001, x1 - x0 - 2 * bv), bevelEnabled: bv > 0, bevelThickness: bv, bevelSize: bv, bevelOffset: -bv, bevelSegments: 2 });
    g.rotateY(Math.PI / 2);            // (tvar x → -z, hloubka → +x)
    g.translate(x0 + bv, 0, 0);
    return weldSoft(g);
  }

  // trubka body v prostoru
  function tube(pts, r, seg, sides, closed) {
    const c = new THREE.CatmullRomCurve3(pts.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); }), !!closed);
    return new THREE.TubeGeometry(c, seg || pts.length * 6, r, sides || 8, !!closed);
  }

  // převrátí souřadnice obrázku: u = vodorovně, v = svisle (nápis čitelný z druhé strany)
  function flip(g, u, v) { const a = g.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, u ? 1 - a.getX(i) : a.getX(i), v ? 1 - a.getY(i) : a.getY(i)); return g; }
  // soustružený díl: profil [poloměr, výška podél osy] postavený na bod p ve směru n
  function turned(prof, p, n, seg) {
    const g = new THREE.LatheGeometry(prof.map(function (q) { return new THREE.Vector2(Math.max(0.0001, q[0]), q[1]); }), seg || 32);
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), n)).setPosition(p[0], p[1], p[2]));
    return g;
  }

  function at(g, x, y, z, rx, ry, rz, sx, sy, sz) {
    const m = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)),
      new THREE.Vector3(sx || 1, sy || sx || 1, sz || sx || 1));
    g.applyMatrix4(m);
    return g;
  }

  // profilovaná vzpěra: průřez jako křídlo (oblé čelo dopředu, ostrá hrana dozadu) tažený po oblouku pts.
  // chord(t) = délka průřezu po směru jízdy, thick(t) = tloušťka
  function strut(pts, chord, thick, n, m) {
    const c = new THREE.CatmullRomCurve3(pts.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); }));
    const P = new THREE.Vector3(), T = new THREE.Vector3(), C = new THREE.Vector3(), N = new THREE.Vector3();
    return weldSoft(grid(n, m, function (i, j) {
      const t = i / (n - 1), a = j / (m - 1) * Math.PI * 2, x = Math.cos(a);
      c.getPoint(t, P); c.getTangent(t, T);
      C.set(0, 0, 1).addScaledVector(T, -T.z).normalize(); N.crossVectors(T, C);
      const f = x * chord(t) / 2, h = Math.sin(a) * (0.62 + 0.38 * x) * thick(t) / 2;
      return [P.x + C.x * f + N.x * h, P.y + C.y * f + N.y * h, P.z + C.z * f + N.z * h];
    }, true));
  }

  // Levé vnější zrcátko: kapkovitý kryt, rámeček, sklo, blikač a raménko z ramene dveří. Pravé vznikne zrcadlením.
  // Kryt se měří ve vlastních osách (x ven, y nahoru, z dopředu) a pak se natočí k řidiči.
  function wingMirror() {
    const HW = 0.100, HH = 0.060, LEN = 0.125, BACK = -0.036;
    const place = function (g) { return at(g, 0.93, 1.005, 0.50, 0, 0.12, 0.05); };
    const edge = function (a, k) {   // obrys: zaoblený obdélník, ven od auta nižší
      const c = Math.cos(a), s = Math.sin(a), q = function (v) { return Math.sign(v) * Math.pow(Math.abs(v), 0.55); }, x = q(c) * HW;
      return [x * k, q(s) * HH * (1 - 0.16 * x / HW) * k];
    };
    const skin = function (t, a, lift) {   // t 0 = hrana u skla, 1 = špička vpředu
      const k = Math.pow(Math.max(0, 1 - Math.pow(t, 2.3)), 0.5) + (lift || 0), p = edge(a, k);
      return [p[0] - 0.014 * t, p[1] - 0.004 * t, BACK + LEN * t + (lift || 0) * 0.05];
    };
    const ring = function (rows, flip) { return grid(rows.length, 49, function (i, j) { const p = edge(j / 48 * Math.PI * 2, rows[i][0]); return [p[0], p[1], rows[i][1]]; }, flip); };
    const shell = weldSoft(grid(18, 49, function (i, j) { return skin(1 - Math.pow(1 - i / 17, 1.5), j / 48 * Math.PI * 2); }, false));
    const bezel = ring([[1.0, BACK], [0.965, BACK - 0.004], [0.925, BACK - 0.002], [0.915, BACK + 0.006]], false);
    // sklo jako vějíř; u0–u1 je výřez obrazu, který zrcátko ukazuje; side −1 = pravé
    const glass = function (u0, u1, side) {
      const g = grid(5, 49, function (i, j) { const p = edge(j / 48 * Math.PI * 2, 0.925 * i / 4); return [p[0], p[1], BACK + 0.003]; }, true), P = g.attributes.position, U = g.attributes.uv;
      for (let i = 0; i < P.count; i++) U.setXY(i, u0 + (u1 - u0) * (0.5 + side * P.getX(i) / (2 * HW)), 0.5 + P.getY(i) / (2 * HH));
      return side > 0 ? place(g) : mirrorX(place(g));
    };
    const line = [];
    for (let i = 0; i <= 14; i++) { const p = skin(0.16 + 0.62 * i / 14, 0.12, 0.012); line.push(p); }
    const flare = function (t, a, b, c) { return b + (a - b) * Math.pow(1 - t, 3) + (c - b) * Math.pow(t, 3); };   // k oběma koncům se rozšiřuje
    const arm = strut([[0.772, 0.858, 0.520], [0.808, 0.880, 0.520], [0.848, 0.913, 0.526], [0.880, 0.958, 0.532]],
      function (t) { return flare(t, 0.205, 0.084, 0.092); }, function (t) { return flare(t, 0.085, 0.026, 0.050); }, 22, 25);
    return { shell: place(shell), bezel: place(bezel), glass: glass, amber: place(tube(line, 0.0042, 24, 8)), arm: arm };
  }

  // sběrač dílů: add(materiál, geometrie…), both() přidá i zrcadlový díl; build() vrátí jednu síť na materiál
  function Parts() {
    const m = new Map();
    const self = {
      add: function (mat) {
        if (!m.has(mat)) m.set(mat, []);
        for (let i = 1; i < arguments.length; i++) m.get(mat).push(plain(arguments[i]));
        return self;
      },
      both: function (mat) {
        for (let i = 1; i < arguments.length; i++) { const g = plain(arguments[i]); self.add(mat, g, mirrorX(g)); }
        return self;
      },
      build: function (parent) {
        const out = [];
        m.forEach(function (list, mat) {
          const mesh = new THREE.Mesh(merge(list), mat);
          parent.add(mesh); out.push(mesh);
        });
        return out;
      }
    };
    return self;
  }

  function canvasTex(w, h, draw, rx, ry) {
    const cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    draw(cv.getContext('2d'), w, h);
    const t = new THREE.CanvasTexture(cv);
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 4;
    if (rx) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rx, ry || rx); }
    return t;
  }

  // karbon: keprová vazba 2/2
  function carbonTex(rx, ry) {
    return canvasTex(64, 64, function (g) {
      for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) {
        const up = ((x + y) % 4) < 2, gr = up ? g.createLinearGradient(x * 8, 0, x * 8 + 8, 0) : g.createLinearGradient(0, y * 8, 0, y * 8 + 8);
        gr.addColorStop(0, up ? '#24272b' : '#101113'); gr.addColorStop(0.5, up ? '#3a3e44' : '#1b1d20'); gr.addColorStop(1, up ? '#24272b' : '#101113');
        g.fillStyle = gr; g.fillRect(x * 8, y * 8, 8, 8);
      }
    }, rx, ry);
  }

  // Okolí pro odlesky laku, chromu a mokré silnice. look = lineární barvy oblohy { top, horizon, glow, sun 0–1 }.
  function envMap(renderer, sun, look) {
    const css = function (c, k) { return '#' + c.clone().multiplyScalar(k).convertLinearToSRGB().getHexString(); };
    const lum = Math.min(1, (look.horizon.r + look.horizon.g + look.horizon.b) / 1.8);
    const t = canvasTex(512, 256, function (g, w, h) {
      const s = g.createLinearGradient(0, 0, 0, h * 0.52);
      s.addColorStop(0, css(look.top, 1)); s.addColorStop(0.55, css(look.top.clone().lerp(look.horizon, 0.55), 1)); s.addColorStop(1, css(look.horizon, 1));
      g.fillStyle = s; g.fillRect(0, 0, w, h * 0.52);
      const e = g.createLinearGradient(0, h * 0.5, 0, h);
      e.addColorStop(0, css(new THREE.Color(0.11, 0.17, 0.05), lum)); e.addColorStop(0.18, css(new THREE.Color(0.05, 0.055, 0.045), lum)); e.addColorStop(1, css(new THREE.Color(0.012, 0.012, 0.014), lum));
      g.fillStyle = e; g.fillRect(0, h * 0.5, w, h * 0.5);
      let r = 7;
      const rnd = function () { r = r * 16807 % 2147483647; return r / 2147483647; };
      for (let x = 0; x < w; x += 14 + rnd() * 34) {
        const bh = 8 + rnd() * 24, bw = 10 + rnd() * 22;
        g.fillStyle = css(rnd() < 0.6 ? new THREE.Color(0.5, 0.47, 0.42) : new THREE.Color(0.22, 0.13, 0.10), lum); g.fillRect(x, h * 0.505 - bh, bw, bh);
      }
      const u = (Math.atan2(sun.z, sun.x) / (2 * Math.PI) + 0.5) * w, v = (0.5 - Math.asin(sun.y) / Math.PI) * h, c = look.glow.clone().convertLinearToSRGB();
      const rgb = [c.r, c.g, c.b].map(function (q) { return Math.round(Math.min(1, q) * 255); }).join(',');
      const sg = g.createRadialGradient(u, v, 1, u, v, 46);
      sg.addColorStop(0, 'rgba(255,255,255,' + look.sun + ')'); sg.addColorStop(0.14, 'rgba(' + rgb + ',' + look.sun * 0.95 + ')'); sg.addColorStop(1, 'rgba(' + rgb + ',0)');
      g.fillStyle = sg; g.fillRect(0, 0, w, h);
    });
    t.mapping = THREE.EquirectangularReflectionMapping;
    const gen = new THREE.PMREMGenerator(renderer);
    const rt = gen.fromEquirectangular(t);
    t.dispose(); gen.dispose();
    return rt;
  }

  // Čtyři kola: pivot zatáčí a pruží, spin se točí. list = [strana, x, z, vpředu, vzor kola, třmen]
  function wheels(root, y, list, tire, calliper) {
    return list.map(function (w) {
      const s = w[0], pivot = new THREE.Group(), spin = new THREE.Group(), face = w[4].clone(), holder = new THREE.Group(), cal = new THREE.Mesh(w[5], calliper);
      pivot.position.set(s * w[1], y, w[2]);
      if (s < 0) { face.rotation.y = Math.PI; holder.rotation.y = Math.PI; }
      face.traverse(function (o) { if (o.isMesh && o.material === tire) o.castShadow = true; });
      cal.rotation.x = (w[3] && !w[6] ? -1 : 1) * s * 1.35;   // w[6] = třmen i vpředu na přední straně kola
      spin.add(face); holder.add(cal); pivot.add(spin, holder); root.add(pivot);
      return { pivot: pivot, spin: spin, front: w[3] };
    });
  }
  // V pohledu z kabiny auto zvenku nekreslíme, karoserie ale dál vrhá stín na silnici.
  function insideSwitch(shells, parts, wheelList) {
    const ghost = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }), own = shells.map(function (m) { return m.material; });
    return function (on) {
      parts.forEach(function (m) { m.visible = !on; });
      wheelList.forEach(function (w) { w.pivot.visible = !on; });
      shells.forEach(function (m, i) { m.material = on ? ghost : own[i]; });
    };
  }

  return {
    lin: lin, curve: curve, smooth: smooth, grid: grid, mirrorX: mirrorX, merge: merge, weld: weld, weldSoft: weldSoft, round: round, inset: inset, inside: inside,
    lifted: lifted, patch: patch, ribbon: ribbon, rbox: rbox, extrudeX: extrudeX, tube: tube, flip: flip, turned: turned, strut: strut, wingMirror: wingMirror, at: at, Parts: Parts, wheels: wheels, insideSwitch: insideSwitch,
    canvasTex: canvasTex, carbonTex: carbonTex, envMap: envMap
  };
})();
