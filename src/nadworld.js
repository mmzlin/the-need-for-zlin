// Druhá trať: sídliště kolem ulic Nad Stráněmi, Slunečná, Okružní a Družstevní. Ulice, domy, stromy a parkoviště
// stojí na skutečných místech (naddata.js), vzhled domů vychází ze skutečnosti, fasády kreslí nadtex.js.
function buildNad(scene, mats) {
  mats.setts = mats.pavement.clone();
  mats.setts.color.setHex(0x86868a);
  nadStreets(scene, mats);
  nadLots(scene, mats);
  nadHouses(scene, mats);
  nadSegment(scene, mats);
  nadCampus(scene, mats);
  nadStreetLife(scene);
  nadGreen(scene, mats);
}

// ---------------------------------------------------------------- ulice

// Síť z řad bodů: rows = [[[x, y, z, u, v], …], …], všechny řady stejně dlouhé.
function gridMesh(rows, mat, shadow) {
  const pos = [], uv = [], idx = [], m = rows[0].length;
  rows.forEach(function (r, j) {
    r.forEach(function (p) { pos.push(p[0], p[1], p[2]); uv.push(p[3], p[4]); });
    if (j) for (let k = 0; k < m - 1; k++) { const a = (j - 1) * m + k, b = a + m; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const nrm = geo.attributes.normal;   // povrch je vždy lícem nahoru, i když řady běží pozpátku
  if (nrm.getY(0) + nrm.getY(nrm.count >> 1) < 0) {
    for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; }
    geo.setIndex(idx); geo.computeVertexNormals();
  }
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = shadow !== false;
  return mesh;
}

// Pás podél ulice mezi body i0 a i1. cols = [[odsazení od osy, u, zvednutí], …], drop(i) = snížení pod jinou vozovku.
function streetStrip(s, i0, i1, cols, yOff, mat, vScale, drop) {
  const rows = [];
  for (let q = i0; q < i1 + 2; q += 2) {   // po 2 m, konec přesně
    const i = Math.min(q, i1), f = NadNet.frame(s, i), low = drop ? drop(i) : 0;
    rows.push(cols.map(function (c) {
      const x = f.x + f.px * c[0], z = f.z + f.pz * c[0];
      return [x, NadNet.roadY(x, z) + yOff + (c[2] || 0) - low, z, c[1], i * s.step / vScale];
    }));
  }
  return gridMesh(rows, mat);
}

// Úseky strany ulice bez křižovatek.
function sideRuns(s, side) {
  const out = [];
  let from = -1;
  for (let i = 0; i < s.n; i++) {
    const cut = NadNet.isCut(s, side, i) && NadNet.isCut(s, side, Math.max(0, i - 1));
    if (!cut && from < 0) from = Math.max(0, i - 1);   // o vzorek dřív, ať na oblouk navazuje bez mezery
    if ((cut || i === s.n - 1) && from >= 0) { if (i - from > 1) out.push([from, i]); from = -1; }
  }
  return out;
}

const CURB_PROFILE = [[-0.03, 0, 0.18], [-0.01, 0.3, 0.325], [0.02, 0.4, 0.345], [0.16, 0.8, 0.345], [0.17, 1, 0.28]];

function nadStreets(scene, mats) {
  const N = NadNet;
  // dlouhé pásy se dělí po 100 m, aby se kreslilo jen to, co je v záběru
  const strip = function (s, i0, i1, cols, yOff, mat, vScale, drop) {
    for (let i = i0; i < i1; i += i1 - i < 130 ? 1e9 : 100) scene.add(streetStrip(s, i, i1 - i < 130 ? i1 : i + 100, cols, yOff, mat, vScale, drop));
  };
  N.list.forEach(function (s) {
    const last = s.n - 1;
    // konec ulice pod osou jiné ulice: asfalt vedlejší leží o kousek níž, aby se vozovky nepraly o stejnou výšku
    const under = [0, last].map(function (i) {
      return N.list.some(function (q) { return q !== s && q.x.some(function (x, k) { return k > 0 && k < q.n - 1 && Math.hypot(x - s.x[i], q.z[k] - s.z[i]) < 1.2; }); });
    });
    const drop = function (i) {
      const d = Math.min(under[0] ? i : 99, under[1] ? last - i : 99);
      return 0.035 * (1 - smoothBand(6, 10, d));
    };
    const wide = s.key === 'okruzni';
    const cols = wide
      ? [[-5.25, 0.03], [-1.75, 0.5], [0, 0.27], [1.75, 0.5], [5.25, 0.97]]          // tři pruhy s vodicími čarami
      : [[-s.hw, 0.06], [-s.hw / 2, 0.265], [0, 0.47]];   // místní ulice bez čar: dvě poloviny vynechají krajnici i střední čáru
    // na Okružní jsou v křižovatkách čáry přerušené
    if (wide) {
      const clean = [[-5.25, 0.10], [-3.5, 0.34], [-1.75, 0.10], [0, 0.34], [1.75, 0.10], [3.5, 0.34], [5.25, 0.10]];
      let from = 0;
      [[-139, -269.2], [-105.5, -204.8], [20.2, -147.5]].map(function (p) { return NadNet.nearestOn(s, p[0], p[1]).i; }).sort(function (a, b) { return a - b; }).concat(last + 99).forEach(function (i) {
        strip(s, from, Math.min(last, i - 11), cols, 0.2, mats.road, 16, drop);
        if (i < last) strip(s, i - 11, i + 11, clean, 0.2, mats.road, 16, drop);
        from = i + 11;
      });
    } else if (s.key === 'druz1') strip(s, 0, last, [[-s.hw, 0], [0, 4.5], [s.hw, 9]], 0.2, mats.setts, 1.55, drop);   // dlažba
    else strip(s, 0, last, cols, 0.2, mats.road, 16, drop);
    if (!wide && s.key !== 'druz1') strip(s, 0, last, [[0, 0.53], [s.hw / 2, 0.735], [s.hw, 0.94]], 0.2, mats.road, 16, drop);

    [['L', -1], ['R', 1]].forEach(function (q) {
      const side = q[1], park = s[q[0]] === 'a', e = s.hw + (park ? 2.42 : 0);
      sideRuns(s, q[0]).forEach(function (r) {
        if (park) strip(s, r[0], r[1], [[side * (s.hw - 0.02), 0.10], [side * (s.hw + 1.2), 0.22], [side * (s.hw + 2.42), 0.34]], 0.2, mats.road, 16);
        else strip(s, r[0], r[1], [[side * (s.hw + 0.12), 0], [side * (s.hw + 2.1), 1]], 0.3, mats.pavement, 4);
        strip(s, r[0], r[1], CURB_PROFILE.map(function (c) { return [side * (e + c[0]), c[1], c[2]]; }), 0, mats.curb, 1);
      });
    });
  });

  // zaoblené rohy křižovatek: asfalt pod obloukem, obrubník a chodník
  const kerbMat = new THREE.MeshLambertMaterial({ map: makeKerbTexture(), side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 });
  const turns = sharpBends();
  N.corners.forEach(function (c) {
    const n = Math.max(4, Math.ceil(Math.abs(c.da) * c.R / 0.7)), arc = Math.abs(c.da) * c.R;
    const ring = function (cols, yOff, mat, vScale) {
      const rows = [];
      for (let k = 0; k <= n; k++) {
        const t = c.a + c.da * k / n;
        rows.push(cols.map(function (q) {
          const x = c.x + Math.cos(t) * (c.R - q[0]), z = c.z + Math.sin(t) * (c.R - q[0]);
          return [x, N.roadY(x, z) + yOff + (q[2] || 0), z, q[1], k / n * arc / vScale];
        }));
      }
      return gridMesh(rows, mat);
    };
    const reach = Math.max(0.4, c.tip - c.R), cols = [], m = Math.ceil(reach / 0.9);
    for (let k = 0; k <= m; k++) cols.push([0.02 - reach * k / m, 0.10 + 0.24 * k / m]);
    scene.add(ring(cols, 0.18, mats.road, 16));
    scene.add(ring(CURB_PROFILE, 0, mats.curb, 1));
    if (c.paved) scene.add(ring([[0.12, 0], [2.1, 1]], 0.3, mats.pavement, 4));
    // vnitřek zatáčky na trati: červeno-bílý pruh jako na první etapě
    const apex = Math.abs(c.da) > 0.6 && turns.some(function (t) {   // jen na vnitřní straně
      const f = roadFrame(t.i), side = (c.x - f.x) * f.px + (c.z - f.z) * f.pz;
      return side * t.angle > 0 && Math.hypot(c.x - f.x, c.z - f.z) < 16;
    });
    if (apex) {
      NAD_PAINT.push(function (x, z) { const r = Math.hypot(x - c.x, z - c.z), t = Math.atan2(z - c.z, x - c.x) - c.a, u = Math.atan2(Math.sin(t), Math.cos(t)) / c.da; return r < c.R + 1.1 && u > -0.1 && u < 1.1; });
      const k = ring([[-0.95, 0], [-0.06, 1]], 0.25, kerbMat, 1.15); k.renderOrder = 3; k.receiveShadow = false; scene.add(k);
    }
  });
}

// ---- co už je na vozovce namalované. Další značení se na tahle místa nedává, aby se kresby nepřekrývaly.

const NAD_ZEBRAS = [];  // přechody { s: ulice, i: první vzorek }
const NAD_PAINT = [];   // funkce (x, z) → leží bod v této kresbě?

function paintTaken(points) { return points.some(function (p) { return NAD_PAINT.some(function (f) { return f(p[0], p[1]); }); }); }

// Pruh napříč ulicí s mezi body i0 a i1 (přechod, příčná čára).
function markStreet(s, i0, i1, margin) {
  NAD_PAINT.push(function (x, z) {
    for (let i = i0; i < i1; i++) {
      const f = NadNet.frame(s, i), dx = x - f.x, dz = z - f.z;
      if (Math.abs(dx * f.px + dz * f.pz) < s.hw + 0.3 && dx * f.tx + dz * f.tz > -margin && dx * f.tx + dz * f.tz < 1 + margin) return true;
    }
    return false;
  });
}

// ---- navigace na vozovce: žluté šipky vedou přes každou křižovatku

const NAD_ARROWS = [];   // { mesh, from, to }: vidět jen mezi projetými branami from a to, ulicí Nad Stráněmi se jede dvakrát

function showArrows(passed) { NAD_ARROWS.forEach(function (a) { a.mesh.visible = passed >= a.from && passed < a.to; }); }

// Křižovatky na trase, kde se nezatáčí, a přitom je kam odbočit.
function straightCrossings() {
  const turns = sharpBends();
  return [[-167, -259.3, 0], [-105.5, -204.8, 0], [-73.3, 24.4, NadNet.half]].map(function (p) { return NadNet.onRoute(p[0], p[1], p[2]); })
    .filter(function (i) { return !turns.some(function (t) { return Math.abs(t.i - i) < 26; }); });
}

function nadArrows(scene) {
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffc413).convertSRGBToLinear(), side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 });
  // bod na trase: s metrů po trase od vzorku i, l metrů vpravo od osy
  const at = function (i, s, l) {
    const t = Math.max(1, Math.min(ROAD.length - 2.01, i + s / 1.09)), k = Math.floor(t), u = t - k, a = roadFrame(k), b = roadFrame(k + 1);
    const x = a.x + (b.x - a.x) * u + (a.px + (b.px - a.px) * u) * l, z = a.z + (b.z - a.z) * u + (a.pz + (b.pz - a.pz) * u) * l;
    return [x, NadNet.roadY(x, z) + 0.275, z];
  };
  // Namaluje šipku, pokud je místo volné. long = protažení po směru jízdy, aby nebyla z nízkého pohledu zploštělá.
  const paint = function (i, side, long, build) {
    const pos = [], idx = [];
    // čtyřúhelník [s, l] rozdělený na dílky, aby ležel na vozovce i v oblouku
    build(function (a, b, c, d, parts) {
      const mix = function (p, r, t) { return [p[0] + (r[0] - p[0]) * t, p[1] + (r[1] - p[1]) * t]; };
      for (let q = 0; q < parts; q++) {
        const o = pos.length;
        [mix(a, d, q / parts), mix(b, c, q / parts), mix(b, c, (q + 1) / parts), mix(a, d, (q + 1) / parts)].forEach(function (p) { pos.push(at(i, p[0] * long, p[1] + side)); });
        idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
      }
    });
    const flat = pos.map(function (p) { return [p[0], p[2]]; }), leg = i > NadNet.half;
    if (paintTaken(flat)) return false;
    // další šipka ve stejném směru musí nechat mezeru
    NAD_PAINT.push(function (x, z) { return flat.some(function (p) { return Math.hypot(p[0] - x, p[1] - z) < 0.45; }); });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute([].concat.apply([], pos), 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute([].concat.apply([], pos.map(function () { return [0, 1, 0]; })), 3));
    geo.setIndex(idx);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 4;
    scene.add(mesh);
    NAD_ARROWS.push({ mesh: mesh, from: leg ? 3 : 0, to: i < 420 ? 2 : 99 });
    return true;
  };
  const chevron = function (quad) { [1, -1].forEach(function (d) { quad([0, d * 1.25], [0.95, d * 1.25], [2.1, 0], [1.15, 0], 4); }); };
  const straight = function (quad) { quad([0, -0.24], [0, 0.24], [3.6, 0.24], [3.6, -0.24], 4); quad([3.6, -0.95], [3.6, 0.95], [5.5, 0.02], [5.5, -0.02], 3); };
  // šipka s ohnutým dříkem, d = 1 vpravo, −1 vlevo
  const curved = function (d) {
    return function (quad) {
      const R = 1.15, n = 6, end = 1.3, arc = function (r, a) { return [2.6 + Math.sin(a) * r, d * (R - Math.cos(a) * r)]; };
      quad([0, -0.24], [0, 0.24], [2.6, 0.24], [2.6, -0.24], 3);
      for (let k = 0; k < n; k++) { const a = k / n * end, b = (k + 1) / n * end; quad(arc(R + 0.24, a), arc(R - 0.24, a), arc(R - 0.24, b), arc(R + 0.24, b), 1); }
      const c = arc(R, end), tx = Math.cos(end), tl = d * Math.sin(end), tip = [c[0] + tx * 1.7, c[1] + tl * 1.7];
      quad([c[0] - tl * 0.92, c[1] + tx * 0.92], [c[0] + tl * 0.92, c[1] - tx * 0.92], tip, tip, 1);
    };
  };
  // když na místě něco je, zkusí se kousek dřív
  const place = function (i, side, long, build) { for (let k = 0; k < 9; k++) if (paint(i - k, side, long, build)) return; };
  // v ulici Nad Stráněmi se jede oběma směry, šipky drží pravý pruh
  const lane = function (i) { return i < 320 || i > NadNet.once - 40 ? 1.2 : 0; };
  sharpBends().forEach(function (t) {
    // v křižovatce střed oblouku mezi přechody, před ní dvě velké šipky, za ní dvě na potvrzení
    [-1, 3, 7, 16, 20, -5, -9].forEach(function (k) { paint(t.i + k, 0, 1.3, chevron); });
    [-27, -42].forEach(function (k) { place(t.i + k, lane(t.i + k) - Math.sign(t.angle) * 0.45, 1.75, curved(Math.sign(t.angle))); });
  });
  straightCrossings().forEach(function (i) { [-10, -24].forEach(function (k) { place(i + k, lane(i), 1.5, straight); }); });
  showArrows(0);
}

function groundTop(x, z) { return NadNet.meshY(HM, HM_N, HM_CELL, WORLD_HALF, x, z); }

// Plocha kopírující terén (parkoviště). Síť po 1,68 m (šířka hladkého pruhu asfaltu v textuře), okraje se přitáhnou k obrysu.
function drapePolygon(poly, lift, mat, uMin, uMax) {
  const G = 1.68, inside = function (x, z) { return NadNet.inside(poly, x, z); };
  const snap = function (x, z) {
    let bd = Infinity, bx = x, bz = z;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const a = poly[j], dx = poly[i][0] - a[0], dz = poly[i][1] - a[1], t = Math.min(1, Math.max(0, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))), d = Math.hypot(a[0] + dx * t - x, a[1] + dz * t - z);
      if (d < bd) { bd = d; bx = a[0] + dx * t; bz = a[1] + dz * t; }
    }
    return [bx, bz, bd];
  };
  let x0 = Infinity, x1 = -Infinity, z0 = Infinity, z1 = -Infinity;
  poly.forEach(function (p) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); z0 = Math.min(z0, p[1]); z1 = Math.max(z1, p[1]); });
  const pos = [], uv = [], idx = [], seen = new Map();
  const nx = Math.ceil((x1 - x0) / G), nz = Math.ceil((z1 - z0) / G), cell = function (i, j) { return i >= 0 && j >= 0 && i < nx && j < nz && inside(x0 + (i + 0.5) * G, z0 + (j + 0.5) * G); };
  const vert = function (i, j) {
    const k = i * 4096 + j;
    if (seen.has(k)) return seen.get(k);
    let x = x0 + i * G, z = z0 + j * G;
    if (!(cell(i, j) && cell(i - 1, j) && cell(i, j - 1) && cell(i - 1, j - 1))) { const s = snap(x, z); x = s[0]; z = s[1]; }   // krajní bod sítě leží přesně na obrysu
    const w = (x - x0) / G;
    pos.push(x, groundTop(x, z) + (NadNet.isPaved(x, z) ? 0 : lift), z);   // pod vozovkou a chodníkem zůstane schované
    uv.push(uMin + (uMax - uMin) * Math.abs(((w % 2) + 2) % 2 - 1), z / 16);
    seen.set(k, pos.length / 3 - 1);
    return pos.length / 3 - 1;
  };
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) {
    if (!cell(i, j)) continue;
    const a = vert(i, j), b = vert(i + 1, j), c = vert(i + 1, j + 1), d = vert(i, j + 1);
    idx.push(a, d, b, b, d, c);
  }
  if (!idx.length) return null;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

function nadLots(scene, mats) {
  NAD_DATA.parking.forEach(function (p) { const m = drapePolygon(p, 0.12, mats.road, 0.10, 0.34); if (m) scene.add(m); });
  // vjezdy ke garážím: pás 3,4 m po terénu
  NAD_DATA.drives.forEach(function (d) {
    for (let k = 1; k < d.length; k++) {
      const a = d[k - 1], b = d[k], l = Math.hypot(b[0] - a[0], b[1] - a[1]), tx = (b[0] - a[0]) / l, tz = (b[1] - a[1]) / l, n = Math.max(2, Math.round(l / 1.2)), rows = [];
      for (let i = 0; i <= n; i++) {
        const t = -1.6 * (k > 1 ? 1 : 0) + (l + (k < d.length - 1 ? 1.6 : 0) + 1.6 * (k > 1 ? 1 : 0)) * i / n, cx = a[0] + tx * t, cz = a[1] + tz * t;
        if (roadDistAt(cx, cz) < 5.7) { rows.length = 0; continue; }
        rows.push([-1.7, 0, 1.7].map(function (o) { const x = cx - tz * o, z = cz + tx * o; return [x, groundTop(x, z) + 0.13 + k * 0.012, z, o ? 0.10 : 0.34, t / 16]; }));
      }
      if (rows.length > 1) scene.add(gridMesh(rows, mats.road));
    }
  });
}

// ---------------------------------------------------------------- domy

const NAD_BANDS = [];   // balkónové pásy přes celou šířku stěny

function nadBox(g, w, h, d, x, y, z, mat, shadow) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = shadow !== false;
  m.receiveShadow = true;
  g.add(m);
  return m;
}

// Balkónový pás na stěně face mezi x0 a x1 (podíl šířky stěny, 0 vlevo), od podlaží from. Níž nad zemí než 1,7 m se nekreslí.
function balconyBand(h, face, x0, x1, color, rail, from) {
  const f = h.faces[face], w = f.w, n = f.n, len = Math.hypot(w[2] - w[0], w[3] - w[1]);
  if (f.flip) { const t = x0; x0 = 1 - x1; x1 = 1 - t; }
  const mid = (x0 + x1) / 2, b0 = Math.floor(x0 * n + 0.01), b1 = Math.min(n, Math.ceil(x1 * n - 0.01));
  const q = h.group.getWorldQuaternion(new THREE.Quaternion()), turn = new THREE.Quaternion().setFromAxisAngle(PLANT_UP, Math.atan2(w[4], w[5]));
  let hi = -Infinity, low = 0;
  for (let b = b0; b < b1; b++) { hi = Math.max(hi, f.bays[b].hi); low = Math.min(low, f.bays[b].row); }
  for (let fl = from === undefined ? low : from; fl < h.floors; fl++) {
    if (h.base + fl * h.floorH - hi < 1.7) continue;
    const p = new THREE.Vector3(w[0] + (w[2] - w[0]) * mid, fl * h.floorH, w[1] + (w[3] - w[1]) * mid);
    h.group.localToWorld(p);
    NAD_BANDS.push({ x: p.x, y: p.y, z: p.z, q: q.clone().multiply(turn), w: len * (x1 - x0), color: color, rail: rail });
  }
}

function flushBands(scene) {
  const S = new THREE.Vector3(), P = new THREE.Vector3();
  const add = function (geo, key) {
    plant(scene, geo, new THREE.MeshLambertMaterial({ vertexColors: true }), NAD_BANDS, function (b, m, c) {
      m.compose(P.set(b.x, b.y, b.z), b.q, S.set(b.w, 1, 1));
      return c.setHex(b[key]).convertSRGBToLinear();
    }, true);
  };
  add(makeBoxes([[1, 0.16, 1.25, 0, -0.08, 0.6, 0.62], [1, 0.86, 0.09, 0, 0.45, 1.2, 1], [0.006, 2.5, 1.2, 0.497, 1.2, 0.6, 0.92], [0.006, 2.5, 1.2, -0.497, 1.2, 0.6, 0.92], [0.005, 2.6, 1.1, 0, 1.2, 0.55, 0.9]]), 'color');
  add(makeBoxes([[1, 0.05, 0.06, 0, 1.06, 1.2, 1]]), 'rail');
}

// Plochá střecha s atikou a výtahovou nástavbou.
function flatTop(h, mats, core) {
  const g = h.group, W = h.W, D = h.D, H = h.H, rim = nadMats.rim;
  nadBox(g, W + 0.24, 0.34, 0.22, 0, H + 0.12, D / 2, rim); nadBox(g, W + 0.24, 0.34, 0.22, 0, H + 0.12, -D / 2, rim);
  nadBox(g, 0.22, 0.34, D, W / 2, H + 0.12, 0, rim); nadBox(g, 0.22, 0.34, D, -W / 2, H + 0.12, 0, rim);
  if (core) {
    nadBox(g, 5.2, 2.3, 4.4, W * 0.08, H + 1.15, -D * 0.06, roofConcrete);
    nadBox(g, 0.06, 2.6, 0.06, -W * 0.22, H + 1.3, D * 0.12, roofMetal, false);
    [[-0.3, -0.25], [0.3, 0.2]].forEach(function (p) { nadBox(g, 0.7, 0.8, 0.7, W * p[0], H + 0.4, D * p[1], roofMetal); });
  }
}

let nadMats = null;
function nadPalette(mats) {
  const valley = makeFacadeTexture(), brick = makeNadBrick(), row = makeNadRowUpper(), terrace = makeNadTerraceWall(), slab = [makeNadSlab(false), makeNadSlab(true)];
  const flat = function (c) { return new THREE.MeshLambertMaterial({ map: mats.sokl.map, color: c }); }, plain = function (c) { return new THREE.MeshLambertMaterial({ color: c }); };
  const twoSided = function (m) { m.side = THREE.DoubleSide; return m; };
  const vivid = function (m, r, g, b) { m.color.setRGB(r, g, b); return m; };
  return {
    rim: plain(0x8b8e90), glass: new THREE.MeshPhongMaterial({ color: 0x31424e, shininess: 90 }), dark: plain(0x33373b), white: plain(0xeeeae0), fascia: plain(0x3b3936), green: plain(0x4c6a30),
    front: [facadeMaterial(makeNadBlockFront(false)), facadeMaterial(makeNadBlockFront(true))],
    entry: facadeMaterial(makeNadBlockSide(true)), side: facadeMaterial(makeNadBlockSide(false)),
    brick: new THREE.MeshLambertMaterial({ map: brick }), brickBoth: twoSided(new THREE.MeshLambertMaterial({ map: brick })), wine: twoSided(plain(0x8e2f26)), orangeBrick: vivid(new THREE.MeshLambertMaterial({ map: brick }), 1.14, 1.26, 1.14),
    slab: slab.map(function (t) { return facadeMaterial(t); }), slabWarm: facadeMaterial(slab[1], 0xfff0d8),
    grid: facadeMaterial(makeNadLoggiaGrid()), gable: facadeMaterial(makeNadGable()),
    segment: { outer: facadeMaterial(makeNadSegmentOuter()), inner: facadeMaterial(makeNadSegmentInner()), base: facadeMaterial(makeNadSegmentBase()), core: facadeMaterial(makeNadSegmentCore()) },
    row: [0xf0ddcb, 0xf3cf78, 0xdedad4, 0xf1e6cf, 0xe9c9b4, 0xd9dcd4, 0xf4dc9a, 0xe4e0da].map(function (c) { return facadeMaterial(row, c); }), rowGround: facadeMaterial(makeNadRowGround()),
    rowSide: [0xe6d5c4, 0xe6c26c, 0xd2cec8, 0xe4d9c4, 0xdcbfab, 0xccd0c8, 0xe6cf90, 0xd7d3cd].map(plain),
    garages: facadeMaterial(makeNadGarages()), terrace: [0xffffff, 0xf7efdc, 0xf0ece6].map(function (c) { return facadeMaterial(terrace, c); }),
    uni: [facadeMaterial(makeNadUniTower(false)), facadeMaterial(makeNadUniTower(true))], rotunda: facadeMaterial(makeNadRotunda()), shops: facadeMaterial(makeNadShops()),
    town: [0xf6f0e2, 0xf1e0ba, 0xfaf7f0, 0xecd9c8, 0xe3e4e0, 0xf3e7a8, 0xf2cfc4].map(function (c) { return facadeMaterial(mats.cityTex, c); }),
    valley: [0xffffff, 0xf0dcc8, 0xe4d2c4].map(function (c) { return facadeMaterial(valley, c); }),
    tile: [0x9a4a34, 0x7d4234, 0x5d5a58, 0xa85a3c, 0x6f4638].map(function (c) { return new THREE.MeshLambertMaterial({ map: mats.roof.map, color: c, side: THREE.DoubleSide }); }),
    orange: flat(0xe8843c), hall: flat(0xf4f3ee), grey: vivid(flat(0xffffff), 1.25, 1.21, 1.1), blue: flat(0x4d7ea8), ochre: flat(0xd9b77c), redRoof: flat(0xb5604f), balcony: twoSided(flat(0xffffff)), door: plain(0x4a2f28), louvre: plain(0x2d211d)
  };
}

// Kvádr s cihelným obkladem v měřítku textury (3 m).
function brickBox(g, w, h, d, x, y, z, mat) {
  const m = nadBox(g, w, h, d, x, y, z, mat), uv = m.geometry.attributes.uv, n = m.geometry.attributes.normal;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * (Math.abs(n.getX(i)) > 0.5 ? d : w) / 3, uv.getY(i) * (Math.abs(n.getY(i)) > 0.5 ? d : h) / 3);
  return m;
}

// bayWs = šířka osy pro každou stěnu, flips = zrcadlené stěny
function nadHouse(scene, mats, cx, cz, W, D, deg, floors, floorH, bayWs, wall, roof, sokl, flips) {
  const a = deg * Math.PI / 180;
  return buildHouse(scene, mats, { cx: cx, cz: cz, tx: Math.cos(a), tz: Math.sin(a), W: W, D: D, floors: floors, floorH: floorH, bayW: 6, bayWs: bayWs, flips: flips }, wall, roof || mats.roof, sokl || mats.sokl);
}

// Sedlová střecha s přesahem, hřeben podél delší strany.
function gableRoof(h, mat, gable, rise) {
  const along = h.W >= h.D, L = (along ? h.W : h.D) / 2 + 0.45, S = (along ? h.D : h.W) / 2, over = 0.45, k = rise / S, pos = [], nrm = [], uv = [], idx = [];
  const P = function (l, y, s, nx, ny, nz, u, v) { const p = along ? [l, y, s] : [s, y, -l], n = along ? [nx, ny, nz] : [nz, ny, -nx]; pos.push(p[0], p[1], p[2]); nrm.push(n[0], n[1], n[2]); uv.push(u, v); };
  const nl = Math.hypot(1, k);
  [1, -1].forEach(function (s) {
    const o = pos.length / 3, w = (S + over) * nl / 6;
    P(-L, -over * k, s * (S + over), 0, 1 / nl, s * k / nl, 0, 0); P(L, -over * k, s * (S + over), 0, 1 / nl, s * k / nl, L / 3, 0); P(L, rise, 0, 0, 1 / nl, s * k / nl, L / 3, w); P(-L, rise, 0, 0, 1 / nl, s * k / nl, 0, w);
    if (s > 0) idx.push(o, o + 1, o + 2, o, o + 2, o + 3); else idx.push(o, o + 2, o + 1, o, o + 3, o + 2);
  });
  const roof = new THREE.Mesh(meshFrom(pos, nrm, uv, null, idx), mat);
  roof.position.y = h.H + 0.06; roof.castShadow = true; roof.receiveShadow = true;
  const gp = [], gn = [], gu = [], gi = [];
  [1, -1].forEach(function (s) {
    const e = s * ((along ? h.W : h.D) / 2 - 0.02), o = gp.length / 3;
    [[-S, 0], [S, 0], [0, rise]].forEach(function (q) { const p = along ? [e, q[1], q[0]] : [q[0], q[1], -e]; gp.push(p[0], p[1], p[2]); if (along) gn.push(s, 0, 0); else gn.push(0, 0, -s); gu.push(q[0] / 3, q[1] / 3); });
    if (s > 0) gi.push(o, o + 2, o + 1); else gi.push(o, o + 1, o + 2);
  });
  const end = new THREE.Mesh(meshFrom(gp, gn, gu, null, gi), gable);
  end.position.y = h.H; end.castShadow = true;
  h.group.add(roof, end);
}

// Pásová okna kolem celého domu, v každém podlaží jeden pás skla s tenkými sloupky.
function ribbons(h, high) {
  const g = h.group;
  for (let fl = 0; fl < h.floors; fl++) {
    const y = (fl + 0.55) * h.floorH;
    [1, -1].forEach(function (d) {
      nadBox(g, h.W - 0.8, high, 0.08, 0, y, d * h.D / 2, nadMats.glass, false);
      nadBox(g, 0.08, high, h.D - 0.8, d * h.W / 2, y, 0, nadMats.glass, false);
      for (let x = -h.W / 2 + 0.4; x < h.W / 2; x += 1.8) nadBox(g, 0.09, high, 0.14, x, y, d * h.D / 2, nadMats.white, false);
      for (let z = -h.D / 2 + 0.4; z < h.D / 2; z += 1.8) nadBox(g, 0.14, high, 0.09, d * h.W / 2, y, z, nadMats.white, false);
    });
  }
}

// Barva obkladu podle skutečnosti: řada nad ulicí Nad Stráněmi má jižní stěny celé oranžové.
function orangeRow(x, z) { return x > -20 && z > -90 && z < 0; }

function nadBlock(scene, mats, M, cx, cz, W, D, deg, fl) {
  const W6 = W / 6, D8 = D / 8, west = cx > 20 && cz < -90;   // horní řada na Slunečné má balkóny a vchod na západ, k ulici
  const h = nadHouse(scene, mats, cx, cz, W, D, deg, fl, 2.8, [W6, D8, W6, D8], [M.front[orangeRow(cx, cz) ? 1 : 0], west ? M.side : M.entry, M.side, west ? M.entry : M.side], mats.roof, M.brick, [false, false, true, true]);
  balconyBand(h, 0, 4.4 / 21, 17 / 21, 0xf4f2ec, 0x8e2f26, 1);
  balconyBand(h, west ? 3 : 1, 12.2 / 26, 22.6 / 26, 0xf4f2ec, 0x8e2f26, 1);
  flatTop(h, mats, true);
}

function nadSlab(scene, mats, M, cx, cz, W, D, deg, fl) {
  const long = W >= D;
  if (cx < -285) {   // Družstevní dole: lodžie na východ a západ, béžové štíty se schodištěm
    const h = nadHouse(scene, mats, cx, cz, W, D, deg, fl, 2.8, [W / 6, 3.35, W / 6, 3.35], [M.gable, M.grid, M.gable, M.grid]);
    flatTop(h, mats, true);
    return;
  }
  // cihlové přízemí mají domy u Okružní a Dětské, nízké domy proti univerzitě jsou omítnuté až k zemi
  const low = cz > -150 && fl === 3 || (cz > -30 && cx < -90), wall = low ? M.slab[0] : cz < -230 ? M.slabWarm : M.slab[1];
  const h = nadHouse(scene, mats, cx, cz, W, D, deg, fl, 2.8, long ? [2.9, 3, 2.9, 3] : [3, 2.9, 3, 2.9], long ? [wall, M.brick, wall, M.brick] : [M.brick, wall, M.brick, wall], mats.roof, low ? M.brick : mats.sokl);
  flatTop(h, mats, true);
  [1, -1].forEach(function (d) {   // cihlový pás pod střechou
    if (long) brickBox(h.group, W + 0.08, 0.5, 0.1, 0, h.H - 0.22, d * D / 2, M.brick); else brickBox(h.group, 0.1, 0.5, D + 0.08, d * W / 2, h.H - 0.22, 0, M.brick);
  });
  if (Math.max(W, D) > 40) nadBox(h.group, long ? 4.6 : 3.6, 2.2, long ? 3.6 : 4.6, long ? W * 0.32 : 0, h.H + 1.1, long ? 0 : D * 0.32, roofConcrete);
}

// Trafostanice mezi bodovými domy proti č. p. 4690: cihlové přízemí s plechovými dveřmi, nad ním okrová nástavba s žaluziemi, plochá střecha.
function nadSubstation(scene, mats, M, cx, cz, W, D) {
  let hi = -Infinity, lo = Infinity;
  for (let x = -W / 2 - 0.5; x <= W / 2 + 0.5; x += 1) for (let z = -D / 2 - 0.5; z <= D / 2 + 0.5; z += 1) { const y = heightAt(cx + x, cz + z); hi = Math.max(hi, y); lo = Math.min(lo, y); }
  const base = Math.max(heightAt(cx - W / 2 - 0.6, cz + 1), hi - 0.9), g = new THREE.Group(), drop = base - lo + 0.3, west = -W / 2;
  g.position.set(cx, base, cz);
  brickBox(g, W, 2.4 + drop, D, 0, (2.4 - drop) / 2, 0, M.brick);
  nadBox(g, W + 0.5, 1.75, D + 0.5, 0, 3.27, 0, M.ochre);
  nadBox(g, W + 0.8, 0.22, D + 0.8, 0, 4.25, 0, M.dark);
  nadBox(g, 0.1, 1.15, D - 0.7, west - 0.24, 3.2, 0, M.louvre, false);
  for (let y = 2.75; y < 3.75; y += 0.16) nadBox(g, 0.05, 0.05, D - 0.7, west - 0.3, y, 0, M.door, false);
  [[-2.6, 1.3], [1.4, 2.2]].forEach(function (d) { nadBox(g, 0.1, 2.05, d[1], west - 0.02, 1.03, d[0], M.door, false); nadBox(g, 0.06, 0.34, 0.26, west - 0.06, 1.6, d[0], M.ochre, false); });
  [-2, 2].forEach(function (x) { nadBox(g, 1.2, 0.4, 0.1, x, 3.3, D / 2 + 0.24, M.louvre, false); });
  scene.add(g);
  OBSTACLES.push({ type: 'box', cx: cx, cz: cz, ux: 1, uz: 0, hw: W / 2, hd: D / 2 });
}

function nadHouses(scene, mats) {
  const M = nadMats = nadPalette(mats);
  NAD_DATA.houses.forEach(function (b) {
    const t = b[0], cx = b[1], cz = b[2], W = b[3], D = b[4], deg = b[5], fl = b[6], c = b[7];
    if (t === 'v') nadBlock(scene, mats, M, cx, cz, W, D, deg, Math.min(6, fl));
    else if (t === 'x') nadSubstation(scene, mats, M, cx, cz, W, D);
    else if (t === 's') nadSlab(scene, mats, M, cx, cz, W, D, deg, fl);
    else if (t === 'y') {   // nízká přístavba za Segmentem s červenou střechou
      const h = nadHouse(scene, mats, cx, cz, W, D, deg, fl, 4.4, [3, 3, 3, 3], M.orangeBrick, M.redRoof);
      flatTop(h, mats, false);
    } else if (t === 't') nadTerrace(scene, mats, M, cx, cz, deg, c);
    else if (t === 'r') nadRowHouse(scene, mats, M, cx, cz, W, D, deg, c);
    else if (t === 'h') {   // rodinné domky na stráni a v údolí
      const h = nadHouse(scene, mats, cx, cz, W, D, deg, fl, 2.9, [3.4, 3.4, 3.4, 3.4], c % 4 === 3 ? M.valley[c % 3] : M.town[c], mats.roof);
      if (W * D < 330) gableRoof(h, M.tile[(c + fl) % 5], M.white, Math.min(3.4, 0.38 * Math.min(W, D)));
      else flatTop(h, mats, false);
    } else if (t === 'n') {   // školky, školy, služby
      const h = nadHouse(scene, mats, cx, cz, W, D, deg, fl, 3.3, [3.6, 3.6, 3.6, 3.6], c === 6 ? M.hall : M.town[c]);
      flatTop(h, mats, false);
      if (c === 6) ribbons(h, 1.6);
    } else if (t === 'o') {   // obchodní centrum: cihla, výkladce, plechová římsa a nápis
      const h = nadHouse(scene, mats, cx, cz, W, D, deg, fl, 3.5, [3, 3, 3, 3], M.shops, mats.roof, M.orangeBrick);
      flatTop(h, mats, false);
      [1, -1].forEach(function (d) { nadBox(h.group, W + 0.9, 0.55, 0.7, 0, h.H - 0.1, d * D / 2, M.rim); nadBox(h.group, 0.7, 0.55, D + 0.9, d * W / 2, h.H - 0.1, 0, M.rim); });
      const sign = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.4), new THREE.MeshLambertMaterial({ map: makeStreetSignTexture(['OBCHODNÍ CENTRUM', 'POTRAVINY', 'PEKAŘSTVÍ', 'SLUŽBY'][c], 'Jižní Svahy') }));
      sign.position.set(-W * 0.18, h.H - 1.75, D / 2 + 0.09); h.group.add(sign);
    } else if (t === 'u') {   // věž fakulty: k ulici a dozadu oranžová, boky šedobéžové
      const h = nadHouse(scene, mats, cx, cz, W, D, deg, fl, 3.85, [W / 6, D / 6, W / 6, D / 6], [M.uni[0], M.uni[1], M.uni[0], M.uni[1]]);
      flatTop(h, mats, true);
    } else if (t === 'w') {   // křídla fakulty: šedobéžový beton a nízká pásová okna
      const h = nadHouse(scene, mats, cx, cz, W, D, deg, fl, 3.5, [5.4, 5.4, 5.4, 5.4], M.grey);
      flatTop(h, mats, false);
      ribbons(h, 1.15);
    } else if (t === 'i') {   // technologický park
      const h = nadHouse(scene, mats, cx, cz, W, D, deg, fl, 3.6, [4, 4, 4, 4], c ? M.hall : M.orange);
      flatTop(h, mats, false);
      ribbons(h, 1.5);
      nadBox(h.group, 3.2, h.H + 0.6, 0.3, W * 0.36, h.H / 2 + 0.3, -D / 2, c ? M.orange : M.blue);
    } else if (t === 'c') {   // velká bílá hala v údolí
      const h = nadHouse(scene, mats, cx, cz, W, D, deg, 1, 9, [60, 60, 60, 60], M.hall, mats.roof);
      nadBox(h.group, W + 0.3, 1.2, 0.3, 0, h.H - 0.8, -D / 2, M.orange);
      for (let i = -3; i <= 3; i++) nadBox(h.group, 3.4, 1.1, 2.6, i * W / 8, h.H + 0.55, (i % 2) * D * 0.18, roofMetal);
    } else if (t === 'k') {   // kostel s vysokou stanovou střechou
      const h = nadHouse(scene, mats, cx, cz, W, D, deg, 1, 4.2, [6, 6, 6, 6], M.hall);
      const tent = new THREE.Mesh(new THREE.ConeGeometry(W * 0.62, 15, 4, 1), M.tile[2]);
      tent.rotation.y = Math.PI / 4; tent.position.y = h.H + 7.5; tent.castShadow = true;
      h.group.add(tent);
      nadBox(h.group, 0.16, 3, 0.16, 0, h.H + 16.4, 0, roofMetal); nadBox(h.group, 1.4, 0.16, 0.16, 0, h.H + 16.9, 0, roofMetal);
    }
  });
  flushBalconies(scene);
  flushBands(scene);
}

// Terasový dům: u silnice jednopodlažní křídlo s řadou garáží, za ním tělo, které po svahu schodovitě klesá.
function nadTerrace(scene, mats, M, cx, cz, deg, c) {
  const a = (deg > 20 ? deg - 90 : deg) * Math.PI / 180, tx = Math.cos(a), tz = Math.sin(a);
  const part = function (lz, W, D, floors, mat) {
    return nadHouse(scene, mats, cx - tz * lz, cz + tx * lz, W, D, a * 180 / Math.PI, floors, 2.8, [3.4, 3.4, 3.4, 3.4], mat);
  };
  const bar = part(-16.9, 18.4, 6.6, 1, M.grey), g = bar.group;
  // vrata sahají od země pod římsu, střecha je přetažená dopředu
  let y = -Infinity;
  for (let x = -9; x <= 9; x += 1.5) y = Math.max(y, bar.at(x, -bar.D / 2 - 0.4) - bar.base);
  const doors = new THREE.PlaneGeometry(18.4, bar.H - y), uv = doors.attributes.uv;
  for (let i = 0; i < 4; i++) uv.setXY(i, uv.getX(i), c % 2 + uv.getY(i));
  const front = new THREE.Mesh(doors, M.garages);
  front.position.set(0, (bar.H + y) / 2, -bar.D / 2 - 0.05); front.rotation.y = Math.PI; front.receiveShadow = true; front.userData.door = true;
  g.add(front);
  nadBox(g, 19.2, 0.32, 7.6, 0, bar.H + 0.14, -0.35, M.fascia);
  nadBox(g, 1.1, 0.7, 1.1, -3.5, bar.H + 0.6, 0.4, roofConcrete);
  [[-5.8, 15.6], [5.6, 7.2], [11.8, 5.4], [17.3, 5.6]].forEach(function (p, k) {
    const h = part(p[0], 13.4, p[1], 2, M.terrace[c % 3]);
    flatTop(h, mats, false);
    if (!k) nadBox(h.group, 2.6, 1.3, 2.2, 1.5, h.H + 0.65, -2, roofConcrete);
    else {   // terasa: světlá zídka a zeleň v truhlících
      nadBox(h.group, 13.6, 0.75, 0.16, 0, h.H + 0.4, h.D / 2 - 0.05, M.white);
      [1, -1].forEach(function (s) { nadBox(h.group, 0.16, 0.75, h.D, s * 6.72, h.H + 0.4, 0, M.white); });
      nadBox(h.group, 4.2, 0.4, 0.5, -3.2 + k, h.H + 0.85, h.D / 2 - 0.45, M.green, false);
    }
    balconyBand(h, 1, 0.02, 0.98, 0xf3f0e8, 0x7a4a34);   // bílé pásy podél východní strany
  });
}

// Řadové domy č. p. 4686–4693: přízemí v oranžové cihle s garáží, dveřmi a oknem, patro každý v jiné omítce.
function nadRowHouse(scene, mats, M, cx, cz, W, D, deg, c) {
  const h = nadHouse(scene, mats, cx, cz, W, D, deg, 2, 2.95, [W / 3, D / 4, W / 3, D / 4], [M.row[c], M.rowSide[c], M.row[c], M.rowSide[c]], mats.roof, M.orangeBrick);
  flatTop(h, mats, false);
  const g = h.group, z = -D / 2, y = addPorch(h, -1, 0, W - 0.02, 2.3, M.orangeBrick), high = h.floorH - y;
  const plan = new THREE.PlaneGeometry(W - 0.02, high), uv = plan.attributes.uv, mirror = c % 3 === 1;
  for (let i = 0; i < 4; i++) uv.setXY(i, mirror ? 1 - uv.getX(i) : uv.getX(i), c % 2 + uv.getY(i));
  const front = new THREE.Mesh(plan, M.rowGround);
  front.position.set(0, y + high / 2, z - 0.14); front.rotation.y = Math.PI; front.receiveShadow = true; front.userData.door = true;
  g.add(front);
  nadBox(g, W * 0.62, 0.14, 1.15, (mirror ? -1 : 1) * W * 0.17, y + 2.5, z - 0.68, M.fascia);   // stříška nad garáží a dveřmi
  nadBox(g, W * 0.6, 0.9, 0.08, 0, h.floorH + 0.5, D / 2 + 1.1, M.glass, false);
  nadBox(g, W * 0.6, 0.14, 1.2, 0, h.floorH + 0.02, D / 2 + 0.58, roofConcrete);
}

// I. Segment: třináctipodlažní dům do oblouku, dominanta sídliště. Vnější hrana je skutečný půdorys z mapy.
// Ven míří souvislé balkóny, dovnitř šachovnice cihly a betonu, štíty jsou cihlové, v přízemí obchody.
function nadSegment(scene, mats) {
  const M = nadMats, S = M.segment, FH = 2.9, FLOORS = 12, GROUND = 4, DEPTH = 11, OUT = 1.45;   // OUT = hloubka balkónu
  const curve = new THREE.CatmullRomCurve3(NAD_DATA.segment.map(function (p) { return new THREE.Vector3(p[0], 0, p[1]); }), false, 'centripetal');
  curve.arcLengthDivisions = 400;
  const n = Math.round(curve.getLength() / 3.3), pts = curve.getSpacedPoints(n);
  const line = pts.map(function (p, i) {   // bod na vnější hraně a směr dovnitř
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)], l = Math.hypot(b.x - a.x, b.z - a.z);
    return { x: p.x, z: p.z, ix: (b.z - a.z) / l, iz: -(b.x - a.x) / l };
  });
  const at = function (i, off) { const q = line[i]; return [q.x + q.ix * off, q.z + q.iz * off]; };
  let base = -Infinity, low = Infinity;
  for (let i = 0; i <= n; i++) [0, DEPTH].forEach(function (off) { const p = at(i, off), y = heightAt(p[0], p[1]); base = Math.max(base, y); low = Math.min(low, y); });
  const first = base + GROUND, top = first + FLOORS * FH;
  // svislý nebo šikmý pás podél oblouku: řady [odsazení, výška, v], u = číslo osy
  // každá plocha profilu je samostatná síť, hrany betonu tak zůstanou ostré
  const band = function (rows, mat, uScale, flip) {
    for (let k = 0; k < rows.length - 1; k++) {
      const g = gridMesh(line.map(function (q, i) { return [rows[k], rows[k + 1]].map(function (r) { const p = at(i, r[0]); return [p[0], r[1], p[1], (flip ? n - i : i) * (uScale || 1), r[2]]; }); }), mat, true);
      g.castShadow = true;
      scene.add(g);
    }
  };
  // kresba stěny drží na podlaží, pod úroveň přízemí pokračuje beton
  const wall = function (off, inward, mat, y0, y1, rows) { band(inward ? [[off, y1, rows], [off, y0, 0]] : [[off, y0, 0], [off, y1, rows]], mat, 1, inward); };
  wall(OUT, false, S.outer, first, top, FLOORS); wall(DEPTH, true, S.inner, first, top, FLOORS);
  wall(OUT * 0.5, false, S.base, base, first, 1); wall(DEPTH, true, S.base, base, first, 1);
  wall(OUT * 0.5, false, mats.sokl, low - 1, base, 1); wall(DEPTH, true, mats.sokl, low - 1, base, 1);
  band([[OUT * 0.5 - 0.1, top + 0.02, 0], [DEPTH + 0.1, top + 0.02, 3]], mats.roof, 0.6);
  [[OUT - 0.1, 0.3], [DEPTH + 0.15, -0.3]].forEach(function (e) { band([[e[0], top - 0.35, 0], [e[0], top + 0.45, 1], [e[0] + e[1], top + 0.45, 1.2], [e[0] + e[1], top, 1.6]], M.balcony); });
  // balkóny: spodek desky, zábradelní panel a vínové madlo jedou souvisle celým obloukem
  for (let f = 0; f < FLOORS; f++) {
    const y = first + f * FH;
    band([[OUT + 0.05, y - 0.16, 0], [0, y - 0.16, 0.3], [0, y + 0.95, 0.9], [0.1, y + 0.95, 1], [0.1, y, 1.4], [OUT, y, 1.8]], M.balcony, 0.8);
    band([[-0.04, y + 1.0, 0], [-0.04, y + 1.09, 0.1], [0.09, y + 1.09, 0.2], [0.09, y + 1.0, 0.3]], M.wine);
  }
  // příčky mezi balkóny po dvou osách
  const fins = [];
  for (let i = 0; i <= n; i += 2) for (let f = 0; f < FLOORS; f++) fins.push({ i: i, y: first + f * FH });
  plant(scene, new THREE.BoxGeometry(0.1, FH - 0.2, OUT), M.balcony, fins, function (p, m) {
    const c = at(p.i, OUT / 2), q = line[p.i];
    m.makeRotationY(Math.atan2(q.ix, q.iz)).setPosition(c[0], p.y + FH / 2 - 0.1, c[1]);
  }, false);
  // cihlové štíty na obou koncích
  [0, n].forEach(function (i) {
    const a = at(i, OUT * 0.5), b = at(i, DEPTH), len = DEPTH - OUT * 0.5, rows = [[a, 0], [b, len / 3]].map(function (e) { return [[e[0][0], low - 1, e[0][1], e[1], 0], [e[0][0], top + 0.45, e[0][1], e[1], (top - low + 1.45) / 3]]; });
    const g = gridMesh(i ? rows : rows.reverse(), M.brickBoth); g.castShadow = true; scene.add(g);
  });
  // kolize a volné místo pro stromy: řada kvádrů podél oblouku
  for (let i = 0; i < n; i += 3) {
    const j = Math.min(n, i + 3), a = at(i, DEPTH / 2), b = at(j, DEPTH / 2), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    OBSTACLES.push({ type: 'box', cx: (a[0] + b[0]) / 2, cz: (a[1] + b[1]) / 2, ux: (b[0] - a[0]) / l, uz: (b[1] - a[1]) / l, hw: l / 2 + 0.6, hd: DEPTH / 2 + 0.2 });
  }
  // schodišťové křídlo na vnitřní straně přečnívá střechu, na střeše jsou strojovny a antény
  const core = nadHouse(scene, mats, -21.9, -274.6, 9.6, 46, -8.9, 15, FH, [11.5, 11.5, 11.5, 11.5], [M.brick, S.core, M.brick, S.core], mats.roof, mats.sokl);
  flatTop(core, mats, false);
  [0.3, 0.62, 0.88].forEach(function (t) {
    const i = Math.round(t * n), p = at(i, DEPTH / 2), g = new THREE.Group();
    g.position.set(p[0], top, p[1]); g.rotation.y = Math.atan2(line[i].ix, line[i].iz);
    nadBox(g, 6, 2.4, 3.6, 0, 1.2, 0.6, roofConcrete);
    [-2.2, 0.4, 2.4].forEach(function (x, k) { nadBox(g, 0.07, 3.2 + k * 0.7, 0.07, x, 3.8 + k * 0.35, 0.6, roofMetal, false); nadBox(g, 0.9, 0.05, 0.05, x, 4.6 + k * 0.6, 0.6, roofMetal, false); });
    scene.add(g);
  });
}

// Fakulta aplikované informatiky: prosklená rotunda, stožáry a prostranství u silnice.
function nadCampus(scene, mats) {
  const M = nadMats, cx = -218, cz = 57, R = 15.4;
  let hi = -Infinity, lo = Infinity;
  for (let a = 0; a < 6.3; a += 0.3) for (let r = R; r < R + 1; r += 0.5) { const y = heightAt(cx + Math.cos(a) * r, cz + Math.sin(a) * r); hi = Math.max(hi, y); lo = Math.min(lo, y); }
  const base = hi + 0.4, H = 9.68, drum = new THREE.CylinderGeometry(R, R, H, 48, 1, true), uv = drum.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setX(i, uv.getX(i) * 5);
  const add = function (geo, mat, y) { const m = new THREE.Mesh(geo, mat); m.position.set(cx, y, cz); m.castShadow = true; m.receiveShadow = true; scene.add(m); };
  add(drum, M.rotunda, base + H / 2);
  add(new THREE.CylinderGeometry(R + 0.05, R + 0.05, base - lo + 1, 48, 1, true), mats.sokl, (base + lo - 1) / 2);
  add(new THREE.CylinderGeometry(R + 1.3, R + 0.9, 0.7, 48), M.dark, base + H + 0.35);
  add(new THREE.CylinderGeometry(R * 0.36, R * 0.36, 1.7, 24), M.glass, base + H + 1.5);
  OBSTACLES.push({ type: 'circle', x: cx, z: cz, r: R });
  // stožáry s vlajkami
  [[-176, 0xf4f4f2, 0xc8161d], [-172.5, 0x1d4e89, 0x1d4e89], [-169, 0xe07b2a, 0xe07b2a]].forEach(function (p) {
    const z = 38, y = heightAt(p[0], z), g = new THREE.Group();
    g.position.set(p[0], y, z);
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 9, 8), roofMetal); mast.position.y = 4.5; g.add(mast);
    [0, 1].forEach(function (k) {
      const f = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.62), new THREE.MeshLambertMaterial({ color: p[1 + k], side: THREE.DoubleSide }));
      f.position.set(0.98, 8.5 - k * 0.62, 0); f.rotation.y = -0.18; g.add(f);
    });
    scene.add(g);
    OBSTACLES.push({ type: 'circle', x: p[0], z: z, r: 0.08 });
  });
}

// ---------------------------------------------------------------- lampy, trolej, semafory, cedule

function nadSpot(s, i, off) { const f = NadNet.frame(s, i); return { x: f.x + f.px * off, z: f.z + f.pz * off, f: f }; }

function nadStreetLife(scene) {
  const N = NadNet, S = N.streets, clear = function (x, z) { return roadDistAt(x, z) > 5.75 && !inBoxes(x, z, 0.5) && !CHECKPOINTS.concat(N.gates.map(function (i) { return ROAD[i]; })).some(function (c) { return Math.hypot(c.x - x, c.z - z) < 7; }); };
  const row = function (s, from, to, step, side, globe, k) {
    for (let i = from; i < to; i += step) {
      const off = side * (s.hw + ((side > 0 ? s.R : s.L) === 'a' ? 2.85 : 2.5)), p = nadSpot(s, i, off);
      if (clear(p.x, p.z)) addLamp(scene, p.x, p.z, -p.f.px * side, -p.f.pz * side, globe, k);
    }
  };
  row(S.nad, 16, S.nad.n - 8, 29, 1, true);
  row(S.slunecna, 26, S.slunecna.n - 14, 31, -1, true);
  row(S.druz1, 14, S.druz1.n - 10, 30, -1, false);
  row(S.druz2, 80, 330, 32, -1, false);
  row(S.slunecnaV, 20, S.slunecnaV.n - 6, 34, 1, true);
  row(S.okruzniB, 18, S.okruzniB.n - 6, 34, -1, true);

  // Okružní: vysoké šedé stožáry nesou trolej a na druhé straně stojí lampy
  const at = function (x, z) { let b = Infinity, k = 0; for (let i = 0; i < S.okruzni.n; i++) { const d = Math.hypot(S.okruzni.x[i] - x, S.okruzni.z[i] - z); if (d < b) { b = d; k = i; } } return k; };
  const cross = [at(20, -147), at(-139, -269), at(-105, -205)], poles = [];
  for (let i = 40; i < S.okruzni.n - 30; i += 31) {
    let k = i;
    while (cross.some(function (c) { return Math.abs(k - c) < 17; })) k++;
    const p = nadSpot(S.okruzni, k, S.okruzni.hw + 2.6);
    if (roadDistAt(p.x, p.z) > 5.6 && !inBoxes(p.x, p.z, 0.4) && (!poles.length || k - poles[poles.length - 1] > 12)) poles.push(k);
  }
  buildTrolleyWires(scene, { poles: poles, frame: function (i) { return N.frame(S.okruzni, i); }, off: S.okruzni.hw + 2.6, lanes: [-2.6, 2.6] });
  row(S.okruzni, 24, S.okruzni.n - 20, 38, -1, false, 1.35);

  // přechody
  const zebra = new THREE.MeshLambertMaterial({ map: makeZebraTexture(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  const walk = function (s, i) {
    const m = streetStrip(s, i, i + 4, [[-s.hw, 0], [0, s.hw / 7], [s.hw, s.hw / 3.5]], 0.25, zebra, 4.4);
    m.receiveShadow = false; scene.add(m);
    markStreet(s, i, i + 4, 0.7);
    NAD_ZEBRAS.push({ s: s, i: i });
  };
  zebra.map.wrapS = THREE.RepeatWrapping;
  walk(S.slunecna, S.slunecna.n - 17); walk(S.okruzni, cross[0] - 17); walk(S.okruzni, cross[0] + 13); walk(S.sportovni, 13);
  walk(S.druz1, 13); walk(S.okruzniB, 13); walk(S.slunecna, 12);

  // příčné čáry bran a startu
  N.gates.concat(23).forEach(function (i) { NAD_PAINT.push(function (x, z) { const f = roadFrame(i); return Math.abs((x - f.x) * f.tx + (z - f.z) * f.tz) < 1.6 && Math.hypot(x - f.x, z - f.z) < 7; }); });
  nadArrows(scene);

  nadSignals(scene, S, cross[0]);
  buildBusStop(scene, 0, '', N.frame(S.okruzni, at(66, -152)), 8.8);

  // názvy ulic a značky podél trati; idx = vzorek trasy
  const G = N.gates, turnAt = sharpBends().map(function (b) { return b.i; });
  const plate = function (name, idx, off) { addSign(scene, makeStreetSignTexture(name, 'Zlín'), 1.7, 0.43, idx, off, 2.6); };
  plate('Nad Stráněmi', 40, 6.2);
  addSign(scene, makeRoadSignTexture('limit50'), 0.8, 0.8, 58, 6.0, 2.4);
  plate('Slunečná', turnAt[0] + 22, 6.2);
  plate('Okružní', turnAt[1] + 24 > G[2] - 12 ? G[2] - 20 : turnAt[1] + 24, 8.2);
  plate('Družstevní', N.onRoute(-184, -250), -6.2);
  plate('Nad Stráněmi', G[4] - 22, 6.2);
  addSign(scene, makeBrownSignTexture('Univerzita T. Bati', 'fakulta informatiky'), 2.2, 0.69, G[4] - 48, 6.6, 2.7);
  plate('č. p. 4686–4693', G[5] - 12, 6.2);
  turnAt.forEach(function (i) { const w = N.gateSide(i - 30) > 5 ? 8.2 : 6; if (i > 50) addSign(scene, makeRoadSignTexture(curveDirection(i)), 0.95, 0.95, i - 30, w, 2.4); });

  // reklamní válec na rohu Okružní a Družstevní, stojí v trávě
  const cx = -147.5, cz = -252.5, y = heightAt(cx, cz);
  if (clear(cx, cz)) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 2.9, 20), nadMats.white); col.position.set(cx, y + 1.5, cz); col.castShadow = true;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.95, 0.6, 20), nadMats.dark); cap.position.set(cx, y + 3.25, cz);
    scene.add(col, cap);
    OBSTACLES.push({ type: 'circle', x: cx, z: cz, r: 0.78 });
  }

  // kanály v jízdní stopě a vpusti u obrubníku
  const spots = [];
  for (let i = 30; i < N.half - 20; i += 34) spots.push(i);
  for (let i = N.half + 30; i < N.once - 10; i += 34) spots.push(i);
  buildCovers(scene, spots.filter(function (i) {   // poklop nesmí ležet v šipce ani na přechodu
    const f = roadFrame(i);
    return !paintTaken([-1.8, -1.2, -0.6, 0, 0.6, 1.2, 1.8].reduce(function (all, l) { return all.concat([-0.4, 0.4].map(function (t) { return [f.x + f.px * l + f.tx * t, f.z + f.pz * l + f.tz * t]; })); }, []));
  }));
}

// Semafory na křižovatce Okružní × Slunečná. Do trati svítí zelená.
function nadSignals(scene, S, k) {
  const pole = new THREE.MeshPhongMaterial({ color: 0xc9ccc8, shininess: 30 }), box = new THREE.MeshLambertMaterial({ color: 0x17191c });
  const lamp = { red: new THREE.MeshBasicMaterial({ color: 0xff3b22 }), green: new THREE.MeshBasicMaterial({ color: 0x2fe07a }), off: new THREE.MeshBasicMaterial({ color: 0x1b1d1c }) };
  const put = function (s, i, off, yaw, on, arm) {
    const p = nadSpot(s, i, off), y = heightAt(p.x, p.z), g = new THREE.Group();
    if (roadDistAt(p.x, p.z) < 5.2) return;
    g.position.set(p.x, y, p.z); g.rotation.y = yaw;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, arm ? 5.9 : 3.3, 8), pole); mast.position.y = arm ? 2.95 : 1.65; g.add(mast);
    const heads = [[0.28, 2.65]];
    if (arm) { const b = new THREE.Mesh(new THREE.BoxGeometry(arm, 0.1, 0.1), pole); b.position.set(arm / 2, 5.8, 0); g.add(b); heads.push([arm - 0.3, 5.5]); }
    heads.forEach(function (h) {
      const c = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.98, 0.22), box); c.position.set(h[0], h[1], 0.06); g.add(c);
      ['red', 'mid', 'green'].forEach(function (n, q) {
        const l = new THREE.Mesh(new THREE.CircleGeometry(0.115, 14), n === on ? lamp[n] : lamp.off); l.position.set(h[0], h[1] + 0.31 - q * 0.31, 0.175); g.add(l);
      });
    });
    scene.add(g);
    OBSTACLES.push({ type: 'circle', x: p.x, z: p.z, r: 0.09 });
  };
  const face = function (s, i, back) { const f = NadNet.frame(s, i); return Math.atan2(f.tx * back, f.tz * back); };
  const sl = S.slunecna, ok = S.okruzni, sp = S.sportovni;
  put(sl, sl.n - 20, 5.75, face(sl, sl.n - 20, -1), 'green', 0);
  put(sl, sl.n - 20, -5.75, face(sl, sl.n - 20, -1), 'green', 0);
  put(ok, k - 19, 7.6, face(ok, k - 19, -1), 'red', 5.2);
  put(ok, k + 19, -7.6, face(ok, k + 19, 1), 'red', 5.2);
  put(sp, 19, -5.75, face(sp, 19, 1), 'red', 0);
}

// ---------------------------------------------------------------- zeleň

function nadGreen(scene, mats) {
  const N = NadNet, D = NAD_DATA.trees, rnd = seededRandom(2607), list = [], KIND = ['smrk', 'lipa', 'javor', 'habr', 'briza'], HIGH = { lipa: 8.6, javor: 8.4, habr: 8.4, briza: 10.6 };
  const near = function (x, z, r) { return N.gates.some(function (i) { return Math.hypot(ROAD[i].x - x, ROAD[i].z - z) < r; }) || Math.hypot(ROAD[23].x - x, ROAD[23].z - z) < r; };
  const add = function (x, z, h, kind) {
    const d = roadDistAt(x, z);
    if (d < 6.4 || inBoxes(x, z, 0.9) || N.onLot(x, z) || near(x, z, 6.5)) return;
    const t = { x: x, z: z, y: heightAt(x, z), s: 1, rot: rnd() * 6.28, tint: rnd(), kind: KIND[kind] };
    if (kind === 0) { t.coneH = h / 1.12; t.coneR = Math.max(1.1, Math.min(3.1, h * 0.17, d - 3.2)); }
    else t.s = Math.max(0.55, Math.min(h / HIGH[t.kind], d < 9 ? 1.5 : 2.2));
    if (LAMPS.some(function (l) { return Math.hypot(l.group.position.x - x, l.group.position.z - z) < (kind ? 1.6 : t.coneR + 0.6); })) return;
    list.push(t);
    OBSTACLES.push({ type: 'circle', x: x, z: z, r: kind === 0 ? 0.24 : 0.2 * t.s });
  };
  // na telefonu se vzdálený porost ve stráni proředí
  for (let i = 0; i < D.length; i += 4) if (!LIGHT_WORLD || i < 1332 || i % 8) add(D[i] / 10, D[i + 1] / 10, D[i + 2], D[i + 3]);
  // mimo změřený pruh řídký porost, aby okraj mapy nebyl holý
  for (let k = 0; k < 900 && list.length < (LIGHT_WORLD ? 560 : 700); k++) {
    const x = (rnd() * 2 - 1) * 440, z = (rnd() * 2 - 1) * 440;
    if ((Math.abs(x) < 335 && z > -325 && z < 125) || Math.hypot(x, z) > 470) continue;
    add(x, z, 7 + rnd() * 9, rnd() < 0.3 ? 0 : 1 + Math.floor(rnd() * 4));
  }
  // zeleň za slepým koncem Nad Stráněmi
  [[276, -58], [279, -53], [276, -48], [283, -61], [285, -47]].forEach(function (p, i) { add(p[0], p[1], 8 + i, i % 2 ? 0 : 1); });
  plantTrees(scene, mats, list);

  // dvě růžově kvetoucí třešně u fakulty
  const pink = [[-181, 41.5], [-163, 41.8]].map(function (p) { return { x: p[0], z: p[1], y: heightAt(p[0], p[1]), rot: rnd() * 6 }; });
  plant(scene, makeTrunkGeometry(77, 4), mats.bark, pink, function (t, m) { setPlant(m, t.x, t.y, t.z, t.rot, 2.6, 2.4, 2.6); });
  plant(scene, makeCrownGeometry(778, CROWNS.lipa, 70, 0.4), mats.leaves, pink, function (t, m, c) { setPlant(m, t.x, t.y + 3.4, t.z, t.rot, 2.0, 1.8, 2.0); return c.setRGB(9, 1.5, 9); });
  pink.forEach(function (t) { OBSTACLES.push({ type: 'circle', x: t.x, z: t.z, r: 0.18 }); });

  // živé ploty a keře za chodníky, volné keře na mezích
  const shrubs = [];
  N.list.forEach(function (s) {
    for (let i = 8; i < s.n - 6; i += 7) [-1, 1].forEach(function (side) {
      const p = nadSpot(s, i, side * (s.hw + 3.5 + rnd() * 1.1));
      if (rnd() < 0.55 || roadDistAt(p.x, p.z) < 6.75 || inBoxes(p.x, p.z, 1) || N.onLot(p.x, p.z) || near(p.x, p.z, 5)) return;
      const k = 0.8 + rnd() * 0.5;
      shrubs.push({ x: p.x, y: heightAt(p.x, p.z), z: p.z, rot: p.f.yaw + 1.57, w: 1.05 * k, h: 0.85 * k, tint: rnd() });
    });
  });
  for (let z = -60; z <= -47; z += 1.1) shrubs.push({ x: 272.6, y: heightAt(272.6, z), z: z, rot: 1.57, w: 1.0, h: 1.25, tint: rnd() });   // plot na slepém konci
  for (let k = 0; k < 900 && shrubs.length < (LIGHT_WORLD ? 300 : 480); k++) {
    const x = (rnd() * 2 - 1) * 330, z = -320 + rnd() * 440;
    if (roadDistAt(x, z) < 8 || inBoxes(x, z, 1) || N.onLot(x, z)) continue;
    const s = 0.8 + rnd() * 1.1;
    shrubs.push({ x: x, y: heightAt(x, z), z: z, rot: rnd() * 6.28, w: s * 1.2, h: s * 0.95, tint: rnd() });
  }
  plantShrubs(scene, mats, shrubs);
  plantVerge(scene, mats, N.once);
}
