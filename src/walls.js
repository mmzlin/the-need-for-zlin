// Usazení domů do svahu. Podlaží se počítají od nejvyššího místa terénu kolem domu. Kde svah klesá,
// přibývají dolů další řady oken, ale jen celé a jen nad zemí. Zbytek stěny je betonový sokl bez oken.
const SOKL = 0.45;       // nejnižší sokl pod přízemím
const ROW_CLEAR = 0.30;  // o kolik musí být řada oken nad terénem

const HOUSES = [];        // všechny usazené domy, pro kontrolu v testech

function shellPart() { return { pos: [], nrm: [], uv: [], col: [], idx: [] }; }

function partMesh(p, mat) {
  const m = new THREE.Mesh(meshFrom(p.pos, p.nrm, p.uv, p.col.length ? p.col : null, p.idx), mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

// h = { cx, cz, tx, tz, W, D, floors, floorH, bayW (nebo bayWs pro každou stěnu), shift, tint, soklTint }. Doplní base (výška přízemí), lo a faces:
// 0 čelo +z, 1 bok +x, 2 zadní −z, 3 bok −x; u každé stěny osy zleva doprava při pohledu zvenku.
function settleHouse(h) {
  const a = h.W / 2, b = h.D / 2;
  const at = function (x, z) { return heightAt(h.cx + h.tx * x - h.tz * z, h.cz + h.tz * x + h.tx * z); };
  h.at = at;
  h.faces = [[-a, b, a, b, 0, 1], [a, b, a, -b, 1, 0], [a, -b, -a, -b, 0, -1], [-a, -b, -a, b, -1, 0]].map(function (w, k) {
    const len = Math.hypot(w[2] - w[0], w[3] - w[1]), n = Math.max(h.minBays || 1, Math.round(len / (h.bayWs ? h.bayWs[k] : h.bayW))), bays = [];
    for (let i = 0; i < n; i++) {
      let hi = -Infinity, lo = Infinity;
      const steps = Math.max(2, Math.ceil(len / n / 0.75));
      for (let s = 0; s <= steps; s++) for (let out = 0; out <= 0.8; out += 0.4) {
        const t = (i + s / steps) / n, g = at(w[0] + (w[2] - w[0]) * t + w[4] * out, w[1] + (w[3] - w[1]) * t + w[5] * out);
        hi = Math.max(hi, g); lo = Math.min(lo, g);
      }
      bays.push({ hi: hi, lo: lo, row: 0 });
    }
    return { w: w, n: n, bays: bays, flip: !!(h.flips && h.flips[k]) };
  });
  h.base = -Infinity; h.lo = Infinity;
  h.faces.forEach(function (f) { f.bays.forEach(function (c) { h.base = Math.max(h.base, c.hi + SOKL); h.lo = Math.min(h.lo, c.lo); }); });
  h.faces.forEach(function (f) { f.bays.forEach(function (c) { while (h.base + (c.row - 1) * h.floorH >= c.hi + ROW_CLEAR) c.row--; }); });
  h.H = h.floors * h.floorH;
  h.top = h.base + h.H;
  HOUSES.push(h);
  return h;
}

// Stěny domu do sítí walls, sokl a cellar (sklepní okénka). Souřadnice jsou od středu domu ve výšce base, posunuté o ox, oy, oz.
function shellInto(h, walls, sokl, cellar, ox, oy, oz) {
  const quad = function (p, w, t0, t1, y0, y1, out, u0, u1, v0, v1, tint) {
    const o = p.pos.length / 3, X = function (t) { return ox + w[0] + (w[2] - w[0]) * t + w[4] * out; }, Z = function (t) { return oz + w[1] + (w[3] - w[1]) * t + w[5] * out; };
    p.pos.push(X(t0), oy + y0, Z(t0), X(t1), oy + y0, Z(t1), X(t1), oy + y1, Z(t1), X(t0), oy + y1, Z(t0));
    p.uv.push(u0, v0, u1, v0, u1, v1, u0, v1);
    for (let i = 0; i < 4; i++) { p.nrm.push(w[4], 0, w[5]); if (tint) p.col.push(tint.r, tint.g, tint.b); }
    p.idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  };
  const sh = h.shift || 0;
  h.faces.forEach(function (f) {
    const w = f.w, n = f.n, len = Math.hypot(w[2] - w[0], w[3] - w[1]);
    // flip = zrcadlově otočená kresba stěny (druhé nároží téhož domu)
    quad(walls, w, 0, 1, 0, h.H, 0, sh + (f.flip ? n : 0), sh + (f.flip ? 0 : n), sh, sh + h.floors, h.tint);
    f.bays.forEach(function (c, i) {
      const y = c.row * h.floorH, t0 = i / n, t1 = (i + 1) / n, bottom = h.lo - h.base - 0.8;
      if (c.row < 0) quad(walls, w, t0, t1, y, 0, 0, sh + (f.flip ? n - i : i), sh + (f.flip ? n - i - 1 : i + 1), sh + c.row, sh, h.tint);
      quad(sokl, w, t0, t1, bottom, y, 0, t0 * len / 3, t1 * len / 3, (bottom - y) / 3, 0, h.soklTint);
      if (h.base + y - c.hi > 1.25) {
        const mid = (i + 0.7) / n, half = 0.42 / len;
        quad(cellar, w, mid - half, mid + half, y - 0.80, y - 0.36, 0.02, 0, 1, 0, 1, null);
      }
    });
  });
}

// Samostatný dům jako skupina s počátkem ve středu půdorysu ve výšce přízemí. Osa x běží podél silnice.
// wallMat může být pole čtyř materiálů, pro každou stěnu jiný.
function buildHouse(scene, mats, h, wallMat, roofMat, soklMat) {
  settleHouse(h);
  const walls = shellPart(), sokl = shellPart(), cellar = shellPart(), g = new THREE.Group();
  if (Array.isArray(wallMat)) {
    h.faces.forEach(function (f, k) {
      const own = shellPart();
      shellInto(Object.assign({}, h, { faces: [f] }), own, sokl, cellar, 0, 0, 0);
      g.add(partMesh(own, wallMat[k]));
    });
  } else {
    shellInto(h, walls, sokl, cellar, 0, 0, 0);
    g.add(partMesh(walls, wallMat));
  }
  g.add(partMesh(sokl, soklMat));
  if (cellar.idx.length) { const m = partMesh(cellar, mats.cellar); m.castShadow = false; g.add(m); }
  const roof = new THREE.PlaneGeometry(h.W, h.D), uv = roof.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * h.W / 6, uv.getY(i) * h.D / 6);
  roof.rotateX(-Math.PI / 2);
  const top = new THREE.Mesh(roof, roofMat);
  top.position.y = h.H;
  top.receiveShadow = true;
  g.add(top);
  g.position.set(h.cx, h.base, h.cz);
  g.rotation.y = Math.atan2(-h.tz, h.tx);
  scene.add(g);
  g.updateMatrixWorld(true);
  h.group = g;
  OBSTACLES.push({ type: 'box', cx: h.cx, cz: h.cz, ux: h.tx, uz: h.tz, hw: h.W / 2, hd: h.D / 2 });
  return h;
}

// Místo pro vchod: hladký pás stěny od země k nejbližší hraně podlaží, takže dveře nepřekrývají okna.
// dir = +1 čelo, −1 zadní stěna. Vrací výšku země u dveří v souřadnicích domu.
function addPorch(h, dir, lx, width, need, mat) {
  let g = -Infinity, low = Infinity;
  for (let s = -1; s <= 1; s += 0.5) for (let out = 0; out <= 1.2; out += 0.4) {
    const y = h.at(lx + s * width / 2, dir * (h.D / 2 + out)) - h.base;
    if (Math.abs(s) < 1) g = Math.max(g, y);
    low = Math.min(low, y);
  }
  const end = Math.ceil((g + need) / h.floorH) * h.floorH, bottom = low - 0.5;
  const geo = new THREE.BoxGeometry(width, end - bottom, 0.14), uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * width / 3, (uv.getY(i) - 1) * (end - bottom) / 3);
  const m = new THREE.Mesh(geo, mat);
  m.position.set(lx, (end + bottom) / 2, dir * (h.D / 2 + 0.05));
  m.castShadow = true;
  m.receiveShadow = true;
  h.group.add(m);
  return g;
}
