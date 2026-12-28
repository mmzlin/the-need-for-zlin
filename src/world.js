// Svět: sídliště na svahu nad údolím, město v údolí s Baťovým mrakodrapem, silnice, stromy, keře, oblaka.
// Měřítko: 1 jednotka = 1 metr. Sever je −z, jih je +z. Svah klesá k jihu, město leží v údolí na jihu.

const WORLD_HALF = 450;
const HM_CELL = 3;                              // rozestup bodů výškového pole v metrech
const HM_N = (WORLD_HALF * 2) / HM_CELL + 1;    // počet bodů na stranu (301)

// Osové body silnice (x, z). Trasa jde shora ze sídliště dolů do údolí k cíli.
// Trasa: sjezd z ulice Okružní na horní hraně sídliště, serpentiny po svahu a výjezd do údolí k centru.
// Cíl leží u Baťova mrakodrapu.
const ROAD_CTRL = [
  [-40, -250],
  [-14, -214], [18, -186], [40, -150], [26, -116],
  [-24, -92], [-60, -58], [-34, -22],
  [12, 8], [52, 40], [66, 80],
  [36, 118], [4, 146], [-8, 176],
  [24, 212], [62, 246], [96, 280], [118, 312]
];

// Kopce a údolní prohlubně (gaussovské vyvýšeniny): x, z, poloměr, výška.
const BUMPS = [
  { x: -160, z: -70, r: 75, h: 20 },
  { x: 150, z: 110, r: 85, h: 24 },
  { x: -185, z: 205, r: 62, h: 16 },
  { x: 205, z: -140, r: 95, h: 22 },
  { x: -40, z: 40, r: 50, h: 10 },
  { x: 260, z: -260, r: 110, h: 26 },
  { x: -300, z: -120, r: 120, h: 18 },
  { x: 300, z: 200, r: 90, h: -10 }
];

// Základní výška terénu bez silnice. Svah je strmý nahoře, údolí na jihu je rovné.
function rawH(x, z) {
  const zz = z < 180 ? z * 0.075 : 180 * 0.075 + (z - 180) * 0.02;
  let h = 70 - zz;
  h += 9 * Math.sin(x * 0.011 + 1.3) * Math.cos(z * 0.012);
  h += 4 * Math.sin(x * 0.034 + z * 0.021);
  h += 1.8 * Math.sin(x * 0.093) * Math.cos(z * 0.081 + 2);
  h += 12 * Math.sin(x * 0.0065 + 0.6) * Math.cos(z * 0.0055 + 1.1);
  for (let i = 0; i < BUMPS.length; i++) {
    const b = BUMPS[i];
    const dx = x - b.x;
    const dz = z - b.z;
    h += b.h * Math.exp(-(dx * dx + dz * dz) / (2 * b.r * b.r));
  }
  return h;
}

// Vzorkovaná silnice: 720 bodů (1 m) s x, z a výškou.
// ROAD_SHIFT je počet bodů přidaných před původní začátek, ROAD_CORE_N je délka původní trasy.
let ROAD = [];
let ROAD_SHIFT = 0;
let ROAD_CORE_N = 0;
(function buildRoadPath() {
  const curve = new THREE.CatmullRomCurve3(
    ROAD_CTRL.map(function (p) { return new THREE.Vector3(p[0], 0, p[1]); }),
    false,
    'centripetal'
  );
  // Prodloužení trati (cca +10 s jízdy): za původním cílovým úsekem silnice objíždí Baťův mrakodrap zleva
  // a pokračuje údolím na východ. Původní body se nemění, vzorkování zůstává po ~1,09 m, takže se nezmění
  // indexy všech dosavadních objektů.
  const EXT = [[150, 318], [190, 316], [236, 306], [282, 288], [322, 262]];
  const full = new THREE.CatmullRomCurve3(
    ROAD_CTRL.concat(EXT).map(function (p) { return new THREE.Vector3(p[0], 0, p[1]); }),
    false,
    'centripetal'
  );
  const total = Math.round(720 * full.getLength() / curve.getLength());
  ROAD = full.getSpacedPoints(total).map(function (p) {
    return { x: p.x, z: p.z, y: rawH(p.x, p.z) };
  });
  ROAD_CORE_N = ROAD.length;
  // Před startem a za cílem pokračuje silnice ještě několik desítek metrů,
  // aby trať nezačínala a nekončila useknutým koncem.
  const LEAD_M = 56;
  function leadPoints(fromEnd) {
    const a = fromEnd ? ROAD[ROAD.length - 2] : ROAD[1];
    const b = fromEnd ? ROAD[ROAD.length - 1] : ROAD[0];
    let tx = b.x - a.x;
    let tz = b.z - a.z;
    const step = Math.hypot(tx, tz) || 1;
    tx /= step;
    tz /= step;
    const count = Math.max(1, Math.round(LEAD_M / step));
    const extra = [];
    for (let k = 1; k <= count; k++) {
      const x = b.x + tx * step * k;
      const z = b.z + tz * step * k;
      extra.push({ x: x, z: z, y: rawH(x, z) });
    }
    return extra;
  }
  const before = leadPoints(false).reverse();
  const after = leadPoints(true);
  ROAD_SHIFT = before.length;
  ROAD = before.concat(ROAD, after);
})();

// Centrální park s vodním biotopem (podle kudyznudy.cz: park 11 ha, biotop kolem 1000 m2 s kamennými zídkami).
// Rovná plošina pod silnicí; jezírko tvoří dva překrývající se kruhy.
const PARK = (function () {
  const i = 318 + ROAD_SHIFT;
  const a = ROAD[i - 1];
  const b = ROAD[i + 1];
  let tx = b.x - a.x;
  let tz = b.z - a.z;
  const L = Math.hypot(tx, tz);
  tx /= L;
  tz /= L;
  const cx = ROAD[i].x + (-tz) * 58;
  const cz = ROAD[i].z + tx * 58;
  const level = rawH(cx, cz) - 0.1;
  return {
    idx: i, cx: cx, cz: cz, tx: tx, tz: tz, level: level, flatR: 40, blend: 20,
    ponds: [
      { x: cx - tx * 5 - tz * 0, z: cz - tz * 5 + tx * 0, r: 14 },
      { x: cx + tx * 12 + (-tz) * 3, z: cz + tz * 12 + tx * 3, r: 10 }
    ]
  };
})();

function inPark(x, z, margin) {
  return Math.hypot(x - PARK.cx, z - PARK.cz) < PARK.flatR + margin;
}

// Výškové pole. Kolem silnice se terén srovná do roviny a plynule přechází do okolního terénu.
const HM = new Float32Array(HM_N * HM_N);
// Vzdálenost od nejbližšího bodu silnice v metrech (pro poznání jízdy po trávě).
const HMR = new Float32Array(HM_N * HM_N);
(function buildHeightField() {
  const bestD2 = new Float32Array(HM_N * HM_N).fill(Infinity);
  const bestY = new Float32Array(HM_N * HM_N);
  const R = 6;
  for (let s = 0; s < ROAD.length; s++) {
    const p = ROAD[s];
    const ci = Math.round((p.x + WORLD_HALF) / HM_CELL);
    const cj = Math.round((p.z + WORLD_HALF) / HM_CELL);
    const j0 = Math.max(0, cj - R);
    const j1 = Math.min(HM_N - 1, cj + R);
    const i0 = Math.max(0, ci - R);
    const i1 = Math.min(HM_N - 1, ci + R);
    for (let j = j0; j <= j1; j++) {
      const nz = -WORLD_HALF + j * HM_CELL;
      for (let i = i0; i <= i1; i++) {
        const nx = -WORLD_HALF + i * HM_CELL;
        const dx = nx - p.x;
        const dz = nz - p.z;
        const d2 = dx * dx + dz * dz;
        const k = j * HM_N + i;
        if (d2 < bestD2[k]) {
          bestD2[k] = d2;
          bestY[k] = p.y;
        }
      }
    }
  }
  for (let j = 0; j < HM_N; j++) {
    for (let i = 0; i < HM_N; i++) {
      const k = j * HM_N + i;
      const raw = rawH(-WORLD_HALF + i * HM_CELL, -WORLD_HALF + j * HM_CELL);
      let h = raw;
      let dRoad = 999;
      if (bestD2[k] < Infinity) {
        dRoad = Math.sqrt(bestD2[k]);
        const t = Math.min(1, Math.max(0, (dRoad - 6) / 9));
        const w = t * t * (3 - 2 * t);
        h = bestY[k] * (1 - w) + raw * w;
      }
      const dpk = Math.hypot(-WORLD_HALF + i * HM_CELL - PARK.cx, -WORLD_HALF + j * HM_CELL - PARK.cz);
      if (dpk < PARK.flatR + PARK.blend) {
        const tp = Math.min(1, Math.max(0, (dpk - PARK.flatR) / PARK.blend));
        const wp = tp * tp * (3 - 2 * tp);
        const parkH = PARK.level * (1 - wp) + h * wp;
        // Plošina parku nesmí podkopat krajnici. Do 7 m od osy zůstává výška silnice, pak se terén svažuje do parku.
        const shelf = Math.min(1, Math.max(0, (dRoad - 7) / 7));
        const ss = shelf * shelf * (3 - 2 * shelf);
        h = h * (1 - ss) + parkH * ss;
      }
      HM[k] = h;
      HMR[k] = bestD2[k] < Infinity ? Math.sqrt(bestD2[k]) : 999;
    }
  }
})();

// Výška terénu v libovolném bodě: bilineární interpolace výškového pole.
function heightAt(x, z) {
  let fx = (x + WORLD_HALF) / HM_CELL;
  let fz = (z + WORLD_HALF) / HM_CELL;
  fx = Math.min(HM_N - 1.001, Math.max(0, fx));
  fz = Math.min(HM_N - 1.001, Math.max(0, fz));
  const i = Math.floor(fx);
  const j = Math.floor(fz);
  const tx = fx - i;
  const tz = fz - j;
  const k = j * HM_N + i;
  const h0 = HM[k] * (1 - tx) + HM[k + 1] * tx;
  const h1 = HM[k + HM_N] * (1 - tx) + HM[k + HM_N + 1] * tx;
  return h0 * (1 - tz) + h1 * tz;
}

// Vzdálenost od silnice v metrech v libovolném bodě (bilineární interpolace).
function roadDistAt(x, z) {
  let fx = (x + WORLD_HALF) / HM_CELL;
  let fz = (z + WORLD_HALF) / HM_CELL;
  fx = Math.min(HM_N - 1.001, Math.max(0, fx));
  fz = Math.min(HM_N - 1.001, Math.max(0, fz));
  const i = Math.floor(fx);
  const j = Math.floor(fz);
  const tx = fx - i;
  const tz = fz - j;
  const k = j * HM_N + i;
  const d0 = HMR[k] * (1 - tx) + HMR[k + 1] * tx;
  const d1 = HMR[k + HM_N] * (1 - tx) + HMR[k + HM_N + 1] * tx;
  return d0 * (1 - tz) + d1 * tz;
}

// Kolize: kruhy (stromy) a orientované kvádry (bloky, město, mrakodrap).
const OBSTACLES = [];
const CHECKPOINTS = [];

function nearRoad(x, z, radius) {
  const r2 = radius * radius;
  for (let i = 0; i < ROAD.length; i += 2) {
    const dx = x - ROAD[i].x;
    const dz = z - ROAD[i].z;
    if (dx * dx + dz * dz < r2) return true;
  }
  return false;
}

function inBoxes(x, z, margin) {
  for (let i = 0; i < OBSTACLES.length; i++) {
    const o = OBSTACLES[i];
    if (o.type !== 'box') continue;
    const dx = x - o.cx;
    const dz = z - o.cz;
    const lx = dx * o.ux + dz * o.uz;
    const lz = -dx * o.uz + dz * o.ux;
    if (Math.abs(lx) < o.hw + margin && Math.abs(lz) < o.hd + margin) return true;
  }
  return false;
}

// Pás podél silnice. hA a hB jsou odsazení od osy, yOff je výška nad terénem.
function makeRibbon(hA, hB, yOff, material, uvScale) {
  return makeRibbonRange(0, ROAD.length - 1, hA, hB, yOff, material, uvScale);
}

// Úsek pásu podél silnice mezi vzorky i0 a i1 (přechody, značení). Souřadnice v: vzdálenost od i0 dělená vScale.
function makeRibbonRange(i0, i1, hA, hB, yOff, material, vScale) {
  const n = i1 - i0 + 1;
  const pos = new Float32Array(n * 2 * 3);
  const uv = new Float32Array(n * 2 * 2);
  let dist = 0;
  for (let k = 0; k < n; k++) {
    const i = i0 + k;
    const r = ROAD[i];
    const a = ROAD[Math.max(0, i - 1)];
    const b = ROAD[Math.min(ROAD.length - 1, i + 1)];
    let tx = b.x - a.x;
    let tz = b.z - a.z;
    const L = Math.hypot(tx, tz) || 1;
    tx /= L;
    tz /= L;
    const px = -tz;
    const pz = tx;
    if (k > 0) dist += Math.hypot(r.x - ROAD[i - 1].x, r.z - ROAD[i - 1].z);
    const y = r.y + yOff;
    pos.set([r.x + px * hA, y, r.z + pz * hA, r.x + px * hB, y, r.z + pz * hB], k * 6);
    uv.set([0, dist / vScale, 1, dist / vScale], k * 4);
  }
  const idx = [];
  for (let k = 0; k < n - 1; k++) {
    idx.push(2 * k, 2 * k + 2, 2 * k + 1, 2 * k + 1, 2 * k + 2, 2 * k + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  return mesh;
}

// Obrubník: svislá hrana od vozovky a vodorovná horní ploška. side = strana silnice (1 vpravo, −1 vlevo).
function makeCurb(side, material) {
  const prof = [[3.47, 0.18], [3.49, 0.325], [3.52, 0.345], [3.66, 0.345], [3.67, 0.28]], n = ROAD.length, pos = [], uv = [], idx = [];
  let dist = 0;
  for (let i = 0; i < n; i++) {
    const f = roadFrame(i);
    if (i) dist += Math.hypot(f.x - ROAD[i - 1].x, f.z - ROAD[i - 1].z);
    prof.forEach(function (p, k) { pos.push(f.x + f.px * side * p[0], f.y + p[1], f.z + f.pz * side * p[0]); uv.push(k / 4, dist); });
    if (i < n - 1) for (let k = 0; k < 4; k++) { const a = i * 5 + k, b = a + 5; if (side > 0) idx.push(a, a + 1, b, a + 1, b + 1, b); else idx.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  return mesh;
}

function roadFrame(i) {
  const a = ROAD[Math.max(0, i - 1)];
  const b = ROAD[Math.min(ROAD.length - 1, i + 1)];
  let tx = b.x - a.x;
  let tz = b.z - a.z;
  const L = Math.hypot(tx, tz) || 1;
  tx /= L;
  tz /= L;
  // (px, pz) je pravá strana ve směru jízdy
  return { x: ROAD[i].x, y: ROAD[i].y, z: ROAD[i].z, tx: tx, tz: tz, px: -tz, pz: tx, yaw: Math.atan2(tx, tz) };
}

// Úhel mezi směry silnice ve dvou vzorcích, kladný = doleva.
function roadTurn(i0, i1) {
  const a = roadFrame(i0);
  const b = roadFrame(i1);
  return Math.atan2(a.tx * b.tz - a.tz * b.tx, a.tx * b.tx + a.tz * b.tz);
}

// Vrcholy ostrých zatáček. Podle nich stojí svodidla, brzdné pruhy i krajnice.
function sharpBends() {
  const n = ROAD.length;
  const bend = function (i) { return roadTurn(Math.max(2, i - 14), Math.min(n - 3, i + 14)); };
  const out = [];
  let last = -100;
  for (let i = 50; i < n - 50; i += 6) {
    const angle = bend(i);
    const size = Math.abs(angle);
    if (size < 0.62 || size < Math.abs(bend(i - 12)) || size < Math.abs(bend(i + 12)) || i - last < 46) continue;
    last = i;
    out.push({ i: i, angle: angle });
  }
  return out;
}

function smoothBand(a, b, x) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}

// Terén: síť podle výškového pole, barvy podle výšky, sklonu a blízkosti města.
// Údolí je svěží trávník, hřbety jsou tmavší les, strmé svahy jsou suché a hliněné, město je šedozelené.
function buildTerrain(scene, material) {
  const seg = HM_N - 1;
  const geo = new THREE.PlaneGeometry(WORLD_HALF * 2, WORLD_HALF * 2, seg, seg);
  geo.rotateX(-Math.PI / 2);
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    p.setY(i, heightAt(p.getX(i), p.getZ(i)));
  }
  geo.computeVertexNormals();
  const nrm = geo.attributes.normal;
  const col = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    const steep = 1 - nrm.getY(i);
    const soil = smoothBand(0.025, 0.12, steep);
    const forest = smoothBand(70, 110, y);
    const urban = smoothBand(205, 235, z) * (1 - smoothBand(280, 330, Math.abs(x)));
    const patch = 0.90 + 0.13 * Math.sin(x * 0.047 + z * 0.031) * Math.cos(z * 0.043 - x * 0.017);
    let r = 1.12;
    let g = 1.14;
    let b = 0.98;
    r += (0.78 - r) * forest; g += (0.92 - g) * forest; b += (0.78 - b) * forest;
    r += (1.34 - r) * soil * 0.8; g += (1.06 - g) * soil * 0.8; b += (0.86 - b) * soil * 0.8;
    r += (1.06 - r) * urban * 0.6; g += (1.02 - g) * urban * 0.6; b += (0.96 - b) * urban * 0.6;
    col[i * 3] = r * patch;
    col[i * 3 + 1] = g * patch;
    col[i * 3 + 2] = b * patch;
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mesh = new THREE.Mesh(geo, material);
  mesh.receiveShadow = true;
  scene.add(mesh);
}

// Bloky: v horní části (Jižní svahy) panelové domy v pastelových barvách, dole u centra cihlové domy
// ve stylu Baťových čtvrtí. Každý blok se na svahu opírá o terén a nezasahuje do silnice.
function footprintClear(cx, cz, tx, tz, W, D, margin) {
  const px = -tz;
  const pz = tx;
  for (let a = -1; a <= 1.01; a += 0.5) {
    for (let b = -1; b <= 1; b += 2) {
      const x = cx + tx * a * W / 2 + px * b * D / 2;
      const z = cz + tz * a * W / 2 + pz * b * D / 2;
      if (roadDistAt(x, z) < margin) return false;
    }
  }
  return true;
}

function buildBlocks(scene, mats) {
  const rnd = seededRandom(2026);
  const roofMat = mats.roof;
  const facadeTex = makeFacadeTexture();
  const brickTints = [0xffffff, 0xf6e6d6, 0xe9d2c0, 0xdfd6d0].map(function (c) { return facadeMaterial(facadeTex, c); });
  const panels = [0, 1, 2].map(makePanelTexture);
  // [fasáda, barva domu, barva výplně balkónů]
  const panelTints = [
    [0, 0xf0d9a0, 0xb8793a], [1, 0xe6b79c, 0xf0e4d2], [2, 0xf4f1ea, 0x8f6a4a], [0, 0xc9d4bc, 0x7d9270], [1, 0xc3d5df, 0x4f7088],
    [0, 0xf1e9d8, 0x9c4238], [2, 0xeee6d6, 0x6f7f88], [1, 0xecd58c, 0x8c6a34]
  ].map(function (c) { const m = facadeMaterial(panels[c[0]], c[1]); m.userData.rail = c[2]; return m; });
  const n = ROAD.length;
  for (let i = 14; i < n - 14; i += 24) {
    if (rnd() < 0.16) continue;
    const upper = i < 500;
    const f = roadFrame(i);
    const side = rnd() < 0.5 ? 1 : -1;
    let W = upper ? 30 + rnd() * 24 : 16 + rnd() * 7;
    const D = upper ? 11.5 : 10 + rnd() * 2;
    const floors = upper ? 5 + Math.floor(rnd() * 6) : 3 + Math.floor(rnd() * 2);
    const floorH = upper ? 2.8 : 3.2;
    const off = side * (12 + D / 2);
    let cx = f.x + f.px * off;
    let cz = f.z + f.pz * off;
    while (W > 14 && !footprintClear(cx, cz, f.tx, f.tz, W, D, 9)) W -= 6;
    if (W <= 14 || !footprintClear(cx, cz, f.tx, f.tz, W, D, 9)) continue;
    if (inPark(cx, cz, 6) || inBoxes(cx, cz, W / 2 + 2)) continue;

    let lo = Infinity;
    let hi = -Infinity;
    [-W / 2, 0, W / 2].forEach(function (du) {
      [-D / 2, D / 2].forEach(function (dd) {
        const hgt = heightAt(cx + f.tx * du + f.px * dd, cz + f.tz * du + f.pz * dd);
        lo = Math.min(lo, hgt);
        hi = Math.max(hi, hgt);
      });
    });
    const H = floors * floorH;
    const bottom = lo - 0.6;
    const top = hi + H;
    const total = top - bottom;

    const geo = new THREE.BoxGeometry(W, total, D);
    const uv = geo.attributes.uv;
    const bay = upper ? 6 : 4;
    for (let v = 0; v < uv.count; v++) {
      const face = Math.floor(v / 4);
      let su = 1;
      let sv = 1;
      if (face < 2) { su = Math.max(1, Math.round(D / bay)); sv = total / floorH; }
      else if (face >= 4) { su = Math.max(1, Math.round(W / bay)); sv = total / floorH; }
      else { uv.setXY(v, uv.getX(v) * W / 6, uv.getY(v) * D / 6); continue; }
      uv.setXY(v, uv.getX(v) * su, uv.getY(v) * sv + (bottom - hi) / floorH);   // podlaží sedí od terénu nahoru
    }
    const tints = upper ? panelTints : brickTints;
    const facade = tints[Math.floor(rnd() * tints.length)];
    const mesh = new THREE.Mesh(geo, [facade, facade, roofMat, roofMat, facade, facade]);
    mesh.position.set(cx, (top + bottom) / 2, cz);
    mesh.rotation.y = Math.atan2(-f.tz, f.tx);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    addRoofAndBalconies(mesh, upper, side, W, D, total, floors, floorH, hi, top, bottom, facade.userData.rail);

    OBSTACLES.push({ type: 'box', cx: cx, cz: cz, ux: f.tx, uz: f.tz, hw: W / 2, hd: D / 2 });
  }
  flushBalconies(scene);
}

// Střechy paneláků mají strojovnu a anténu, baťovské domky komín. Balkony jsou jen u paneláků, nad autem.
const BALCONIES = [];
const roofConcrete = new THREE.MeshLambertMaterial({ color: 0xc9c3b6 });
const roofMetal = new THREE.MeshLambertMaterial({ color: 0x5c6166 });
const chimneyMat = new THREE.MeshLambertMaterial({ color: 0x8d4d3a });

function addRoofAndBalconies(mesh, upper, side, W, D, total, floors, floorH, hi, top, bottom, railColor) {
  if (upper) {
    const core = new THREE.Mesh(new THREE.BoxGeometry(5.4, 2.5, 3.6), roofConcrete);
    core.position.set(-W * 0.16, total / 2 + 1.25, 0);
    core.castShadow = true;
    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 2.8, 5), roofMetal);
    mast.position.set(W * 0.28, total / 2 + 1.4, D * 0.1);
    mast.castShadow = true;
    const para = new THREE.Mesh(new THREE.BoxGeometry(W * 0.94, 0.42, 0.14), roofConcrete);
    para.position.set(0, total / 2 + 0.21, -side * (D / 2 - 0.1));
    mesh.add(core, mast, para);
    mesh.updateMatrixWorld(true);
    const baseY = hi - (top + bottom) / 2;
    // balkóny přesně před lodžiemi z textury; na zadní stěně běží osy opačně
    const bays = Math.max(1, Math.round(W / 6));
    for (let b = 0; b < bays; b++) {
      const lx = side * (W / 2 - (b + LOGGIA_U) * W / bays);
      for (let fl = 1; fl < floors; fl++) stampBalcony(mesh, lx, baseY + fl * floorH, -side * D / 2, side, railColor);
    }
  } else {
    const chim = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.5, 0.7), chimneyMat);
    chim.position.set(W * 0.18, total / 2 + 0.75, -D * 0.12);
    chim.castShadow = true;
    mesh.add(chim);
  }
  const doorMat = new THREE.MeshLambertMaterial({ color: upper ? 0x3d4a52 : 0x5a3424 });
  const pipeMat = new THREE.MeshLambertMaterial({ color: 0x8d9094 });
  const faceZ = -side * (D / 2 + 0.04);
  mesh.updateMatrixWorld(true);
  function standOnGround(obj, lx, lz, lift) {
    const wp = new THREE.Vector3(lx, 0, lz);
    mesh.localToWorld(wp);
    const local = mesh.worldToLocal(new THREE.Vector3(wp.x, heightAt(wp.x, wp.z) + lift, wp.z));
    obj.position.set(lx, local.y, lz);
  }
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.15, 0.08), doorMat);
  standOnGround(door, 0, faceZ, 1.08);
  mesh.add(door);
  const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.12), new THREE.MeshLambertMaterial({ color: 0xe6d3a0, emissive: 0x3a2e12 }));
  standOnGround(lamp, 0.85, faceZ, 2.35);
  mesh.add(lamp);
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.08, 0.72), roofConcrete);
  standOnGround(canopy, 0, faceZ - side * 0.28, 2.28);
  mesh.add(canopy);
  const step = new THREE.Mesh(new THREE.BoxGeometry(1.45, 0.12, 0.48), roofConcrete);
  standOnGround(step, 0, faceZ - side * 0.22, 0.06);
  mesh.add(step);
  if (upper) {
    const ac = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.42, 0.28), roofMetal);
    standOnGround(ac, W * 0.22, faceZ, 1.55);
    mesh.add(ac);
  }
  const plinth = new THREE.Mesh(new THREE.BoxGeometry(Math.min(W * 0.9, 16), 0.42, 0.1), roofConcrete);
  standOnGround(plinth, 0, faceZ, 0.21);
  mesh.add(plinth);
  const pipeH = Math.min(total - 0.6, floors * floorH - 0.3);
  [-W / 2 + 0.14, W / 2 - 0.14].forEach(function (px) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, pipeH, 6), pipeMat);
    standOnGround(pipe, px, faceZ, pipeH / 2);
    mesh.add(pipe);
  });
}

function stampBalcony(mesh, lx, ly, lz, side, color) {
  const p = new THREE.Vector3(lx, ly, lz);
  mesh.localToWorld(p);
  const q = mesh.getWorldQuaternion(new THREE.Quaternion());
  if (side > 0) q.multiply(new THREE.Quaternion(0, 1, 0, 0));
  BALCONIES.push({ x: p.x, y: p.y, z: p.z, q: q, color: color });
}

// Kvádry slité do jedné geometrie: [šířka, výška, hloubka, x, y, z, jas]. Jas 0 = barva prvku, jinak šedý beton.
function makeBoxes(list) {
  const pos = [], nrm = [], uv = [], col = [], idx = [];
  list.forEach(function (b) {
    const g = new THREE.BoxGeometry(b[0], b[1], b[2]), P = g.attributes.position, N = g.attributes.normal, o = pos.length / 3;
    for (let i = 0; i < P.count; i++) {
      pos.push(P.getX(i) + b[3], P.getY(i) + b[4], P.getZ(i) + b[5]); nrm.push(N.getX(i), N.getY(i), N.getZ(i)); uv.push(0, 0); col.push(b[6], b[6], b[6]);
    }
    for (let i = 0; i < g.index.count; i++) idx.push(o + g.index.getX(i));
  });
  return meshFrom(pos, nrm, uv, col, idx);
}

function flushBalconies(scene) {
  const m = new THREE.Vector3(1, 1, 1), P = new THREE.Vector3();
  const add = function (geo, tinted) {
    plant(scene, geo, new THREE.MeshLambertMaterial({ vertexColors: true }), BALCONIES, function (b, mat, c) {
      mat.compose(P.set(b.x, b.y, b.z), b.q, m);
      return tinted ? c.setHex(b.color).convertSRGBToLinear() : c.setRGB(1, 1, 1);
    }, false);
  };
  add(makeBoxes([[2.36, 0.16, 1.05, 0, -0.08, 0.5, 0.42], [2.42, 0.05, 0.07, 0, 1.02, 1.0, 0.16]]), false);          // deska a madlo
  add(makeBoxes([[2.30, 0.82, 0.05, 0, 0.50, 0.99, 1], [0.04, 0.82, 0.92, -1.14, 0.50, 0.52, 0.8], [0.04, 0.82, 0.92, 1.14, 0.50, 0.52, 0.8]]), true);
}

// Alej podél chodníku: menší listnáče v trávě mezi chodníkem a domy. Kmen má kolizi, koruna ne.
function buildAvenue(scene, mats) {
  const rnd = seededRandom(4401);
  const list = [];
  const n = ROAD.length;
  for (let i = 18; i < n - 24; i += 18) {
    [-1, 1].forEach(function (side) {
      const f = roadFrame(Math.min(n - 2, i + (side < 0 ? 9 : 0)));
      const lat = side * (7.35 + rnd() * 0.45);
      const x = f.x + f.px * lat;
      const z = f.z + f.pz * lat;
      const d = roadDistAt(x, z);
      if (d < 6.3 || d > 10.5 || inPark(x, z, 2) || inBoxes(x, z, 1.8)) return;
      list.push({ x: x, z: z, y: heightAt(x, z), s: 0.88 + rnd() * 0.3, rot: rnd() * 6.28, tint: rnd(), kind: 'alej' });
      OBSTACLES.push({ type: 'circle', x: x, z: z, r: 0.16 });
    });
  }
  plantTrees(scene, mats, list);
}

// Kanály v jízdní stopě. Leží na asfaltu, bez kolize.
function buildCovers(scene) {
  const spots = [];
  for (let i = 24; i < ROAD.length - 24; i += 34) spots.push(i);
  const geo = new THREE.CircleGeometry(0.36, 24);
  const mat = new THREE.MeshLambertMaterial({
    map: makeCoverTexture(),
    polygonOffset: true,
    polygonOffsetFactor: -3,
    polygonOffsetUnits: -3
  });
  const mesh = new THREE.InstancedMesh(geo, mat, spots.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const pos = new THREE.Vector3();
  const sc = new THREE.Vector3(1, 1, 1);
  const e = new THREE.Euler(-Math.PI / 2, 0, 0, 'YXZ');
  spots.forEach(function (i, k) {
    const f = roadFrame(i);
    const side = k % 2 ? 1 : -1;
    pos.set(f.x + f.px * side * 1.15, f.y + 0.215, f.z + f.pz * side * 1.15);
    e.y = f.yaw;
    q.setFromEuler(e);
    m.compose(pos, q, sc);
    mesh.setMatrixAt(k, m);
  });
  mesh.frustumCulled = false;
  mesh.receiveShadow = false;
  mesh.instanceMatrix.needsUpdate = true;
  scene.add(mesh);
}

// Baťův mrakodrap: obdélníkový štíhlý blok se 16 podlažími, plochou střechou se zelenou terasou
// a dvěma výtahovými jádry na severní straně. Výška 77,5 m, architekt Vladimír Karfík (1936–1938).
function buildTower(scene, mats, tx, tz) {
  const W = 22;
  const D = 20;
  const H = 77.5;
  const base = heightAt(tx, tz);
  const geo = new THREE.BoxGeometry(W, H, D);
  const uv = geo.attributes.uv;
  for (let v = 0; v < uv.count; v++) {
    const face = Math.floor(v / 4);
    let su = 1;
    let sv = 1;
    if (face < 2) { su = 3; sv = 16; }
    else if (face >= 4) { su = 4; sv = 16; }
    uv.setXY(v, uv.getX(v) * su, uv.getY(v) * sv);
  }
  const body = new THREE.Mesh(geo, [mats.towerGlass, mats.towerGlass, mats.towerRoof, mats.towerConcrete, mats.towerGlass, mats.towerGlass]);
  body.position.set(tx, base - 1 + H / 2, tz);
  body.castShadow = true;
  scene.add(body);

  [-5.5, 5.5].forEach(function (dx) {
    const core = new THREE.Mesh(new THREE.BoxGeometry(5, H + 8, 5), mats.towerConcrete);
    core.position.set(tx + dx, base - 1 + (H + 8) / 2, tz - D / 2 - 2.5);
    core.castShadow = true;
    scene.add(core);
    OBSTACLES.push({ type: 'box', cx: tx + dx, cz: tz - D / 2 - 2.5, ux: 1, uz: 0, hw: 2.5, hd: 2.5 });
  });

  OBSTACLES.push({ type: 'box', cx: tx, cz: tz, ux: 1, uz: 0, hw: W / 2, hd: D / 2 });

  const doorZ = tz + D / 2 + 0.08;
  const doorGround = heightAt(tx, doorZ);
  const canopyMat = new THREE.MeshLambertMaterial({ color: 0x6f6a64 });
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.28, 2.4), canopyMat);
  canopy.position.set(tx, doorGround + 3.35, tz + D / 2 + 1.1);
  canopy.castShadow = true;
  scene.add(canopy);
  const doorMat = new THREE.MeshPhongMaterial({ color: 0x1c3344, shininess: 90 });
  const door = new THREE.Mesh(new THREE.BoxGeometry(3.2, 2.8, 0.12), doorMat);
  door.position.set(tx, doorGround + 1.4, doorZ);
  scene.add(door);
  const step = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.16, 1.1), new THREE.MeshLambertMaterial({ color: 0xcfc8ba }));
  step.position.set(tx, doorGround + 0.08, doorZ + 0.7);
  scene.add(step);
  [-3.2, 3.2].forEach(function (dx) {
    const poleZ = tz + D / 2 + 6.5;
    const poleGround = heightAt(tx + dx, poleZ);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 7.2, 8), new THREE.MeshLambertMaterial({ color: 0xc8c3b9 }));
    pole.position.set(tx + dx, poleGround + 3.6, poleZ);
    scene.add(pole);
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.9), new THREE.MeshLambertMaterial({ color: dx < 0 ? 0xc8161d : 0x1d4e89, side: THREE.DoubleSide }));
    flag.position.set(tx + dx + 0.78, poleGround + 6.6, poleZ);
    scene.add(flag);
  });
  const antenna = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 8, 6), mats.towerConcrete);
  antenna.position.set(tx, base + H + 4, tz);
  scene.add(antenna);
}

// Město v údolí: několik desítek bloků různé výšky a barvy, instancované do jednoho volání.
function buildCity(scene, mats) {
  const rnd = seededRandom(333);
  const palette = [0xf1ead9, 0xe6d3b0, 0xd7b98f, 0xc8c2b8, 0xb9c3c6, 0xe9e1cf, 0xcfa07a];
  const cells = [];
  for (let k = 0; k < 900 && cells.length < 170; k++) {
    const x = -260 + rnd() * 560;
    const z = 228 + rnd() * 205;
    if (nearRoad(x, z, 30) || inBoxes(x, z, 6) || inPark(x, z, 6)) continue;
    const w = 8 + rnd() * 8;
    const d = 8 + rnd() * 6;
    const tall = rnd() < 0.12;
    const h = tall ? 26 + rnd() * 18 : 9 + rnd() * 12;
    const color = palette[Math.floor(rnd() * palette.length)];
    if (Math.hypot(x, z) > 392) continue;   // dál už stojí kopce na obzoru
    cells.push({ x: x, z: z, w: w, d: d, h: h, y: heightAt(x, z), color: color });
    OBSTACLES.push({ type: 'box', cx: x, cz: z, ux: 1, uz: 0, hw: w / 2, hd: d / 2 });
  }
  // stěny domů v jedné síti; okna mají všude stejnou velikost, počet os a podlaží se řídí rozměry domu
  const vp = [], vn = [], vu = [], vc = [], vi = [];
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), sc = new THREE.Vector3(), col = new THREE.Color();
  cells.forEach(function (c, k) {
    const x0 = c.x - c.w / 2, x1 = c.x + c.w / 2, z0 = c.z - c.d / 2, z1 = c.z + c.d / 2, y0 = c.y - 2.5, y1 = c.y - 0.5 + c.h;
    const v1 = Math.max(2, Math.round(c.h / 3)), v0 = v1 - v1 * (y1 - y0) / (c.h - 0.5), shift = k % 4;
    col.setHex(c.color).convertSRGBToLinear();
    [[x0, z1, x1, z1, 0, 1, c.w], [x1, z1, x1, z0, 1, 0, c.d], [x1, z0, x0, z0, 0, -1, c.w], [x0, z0, x0, z1, -1, 0, c.d]].forEach(function (w) {
      const o = vp.length / 3, u = Math.max(2, Math.round(w[6] / 3));
      vp.push(w[0], y0, w[1], w[2], y0, w[3], w[2], y1, w[3], w[0], y1, w[1]);
      vu.push(shift, v0 + shift, shift + u, v0 + shift, shift + u, v1 + shift, shift, v1 + shift);
      for (let i = 0; i < 4; i++) { vn.push(w[4], 0, w[5]); vc.push(col.r, col.g, col.b); }
      vi.push(o, o + 1, o + 2, o, o + 2, o + 3);
    });
  });
  const mesh = new THREE.Mesh(meshFrom(vp, vn, vu, vc, vi), mats.city);
  mesh.receiveShadow = true;
  scene.add(mesh);

  const roofMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0x6a5c54 }), Math.max(1, cells.length));
  cells.forEach(function (c, i) {
    sc.set(c.w + 0.35, 0.28, c.d + 0.35);
    pos.set(c.x, c.y - 0.5 + c.h + 0.12, c.z);
    m.compose(pos, q, sc);
    roofMesh.setMatrixAt(i, m);
  });
  roofMesh.frustumCulled = false;
  roofMesh.castShadow = true;
  roofMesh.instanceMatrix.needsUpdate = true;
  scene.add(roofMesh);

  const unitMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial({ color: 0x8d8680 }), Math.max(1, cells.length));
  cells.forEach(function (c, i) {
    sc.set(1.6, 0.7, 1.2);
    pos.set(c.x + c.w * 0.18, c.y - 0.5 + c.h + 0.55, c.z - c.d * 0.12);
    m.compose(pos, q, sc);
    unitMesh.setMatrixAt(i, m);
  });
  unitMesh.frustumCulled = false;
  unitMesh.castShadow = true;
  unitMesh.instanceMatrix.needsUpdate = true;
  scene.add(unitMesh);

  const awningCols = [0xb5492b, 0x2f5f8a, 0x3f6a32, 0xc4a15a];
  cells.forEach(function (c, i) {
    if (!nearRoad(c.x, c.z, 58) || c.h > 22) return;
    let best = 0;
    let bd = 1e9;
    for (let s = 0; s < ROAD.length; s += 8) {
      const d = (ROAD[s].x - c.x) * (ROAD[s].x - c.x) + (ROAD[s].z - c.z) * (ROAD[s].z - c.z);
      if (d < bd) { bd = d; best = s; }
    }
    const f = roadFrame(best);
    const towardX = f.x - c.x;
    const towardZ = f.z - c.z;
    const useX = Math.abs(towardX) > Math.abs(towardZ);
    const sign = useX ? Math.sign(towardX) || 1 : Math.sign(towardZ) || 1;
    const faceX = useX ? sign * (c.w / 2) : 0;
    const faceZ = useX ? 0 : sign * (c.d / 2);
    const yaw = useX ? (sign > 0 ? Math.PI / 2 : -Math.PI / 2) : (sign > 0 ? 0 : Math.PI);
    const awning = new THREE.Mesh(new THREE.BoxGeometry(Math.min(4.2, (useX ? c.d : c.w) * 0.45), 0.08, 1.15), new THREE.MeshLambertMaterial({ color: awningCols[i % awningCols.length] }));
    awning.position.set(c.x + faceX + (useX ? sign * 0.55 : 0), c.y + 2.55, c.z + faceZ + (useX ? 0 : sign * 0.55));
    awning.rotation.y = yaw;
    scene.add(awning);
    const shop = new THREE.Mesh(new THREE.BoxGeometry(Math.min(3.4, (useX ? c.d : c.w) * 0.38), 2.1, 0.08), new THREE.MeshPhongMaterial({ color: 0x2a3844, shininess: 60 }));
    shop.position.set(c.x + faceX + (useX ? sign * 0.05 : 0), c.y + 1.15, c.z + faceZ + (useX ? 0 : sign * 0.05));
    shop.rotation.y = yaw;
    scene.add(shop);
  });
}

// Stromy v krajině: lípy, javory, habry, břízy a smrky.
function buildTrees(scene, mats) {
  const rnd = seededRandom(77);
  const list = [];
  for (let k = 0; k < 1100 && list.length < 420; k++) {
    const x = (rnd() * 2 - 1) * 430;
    const z = (rnd() * 2 - 1) * 430;
    if (nearRoad(x, z, 9) || inBoxes(x, z, 2.5) || inPark(x, z, 4)) continue;
    list.push({
      x: x,
      z: z,
      y: heightAt(x, z),
      s: 0.85 + rnd() * 0.5,
      rot: rnd() * Math.PI * 2,
      kind: rnd() < 0.36 ? 'smrk' : ['lipa', 'javor', 'habr', 'briza'][Math.floor(rnd() * 4)],
      coneR: 1.6 + rnd() * 0.6,
      coneH: 6 + rnd() * 3,
      tint: rnd()
    });
    OBSTACLES.push({ type: 'circle', x: x, z: z, r: 0.3 * list[list.length - 1].s });
  }
  plantTrees(scene, mats, list);
}

// Keře volně v krajině, bez kolize.
function buildShrubs(scene, mats) {
  const rnd = seededRandom(1212), list = [];
  for (let k = 0; k < 1600 && list.length < 380; k++) {
    const x = (rnd() * 2 - 1) * 380, z = (rnd() * 2 - 1) * 380;
    if (nearRoad(x, z, 8.5) || inBoxes(x, z, 1) || inPark(x, z, 3)) continue;
    const s = 0.8 + rnd() * 1.1;
    list.push({ x: x, y: heightAt(x, z), z: z, rot: rnd() * 6.28, w: s * 1.2, h: s * 0.95, tint: rnd() });
  }
  plantShrubs(scene, mats, list);
}

// Okolí trati: keře za chodníkem, vyšší tráva, kameny a zábradlí na vnější straně ostrých zatáček.
// Chodník samotný zůstává volný, bez laviček, košů, patníků a hydrantů.
function buildRoadside(scene, mats) {
  const rnd = seededRandom(2601);
  const hedges = [];
  const n = ROAD.length;
  for (let i = 24; i < n - 24; i += 10) {
    [-1, 1].forEach(function (side) {
      const f = roadFrame(i);
      const lat = side * (7.0 + rnd() * 0.7);
      const x = f.x + f.px * lat;
      const z = f.z + f.pz * lat;
      if (rnd() < 0.46 || roadDistAt(x, z) < 6.7 || inBoxes(x, z, 1.2) || inPark(x, z, 2)) return;
      const s = 0.8 + rnd() * 0.35;
      hedges.push({ x: x, z: z, y: heightAt(x, z), rot: f.yaw + Math.PI / 2, w: 0.92 * s, h: 0.8 * s, tint: rnd() });
    });
  }
  plantShrubs(scene, mats, hedges);
  plantVerge(scene, mats);

  const rocks = [];
  for (let k = 0; k < 220 && rocks.length < 70; k++) {
    const x = (rnd() * 2 - 1) * 280;
    const z = (rnd() * 2 - 1) * 280;
    if (nearRoad(x, z, 11) || inBoxes(x, z, 2) || inPark(x, z, 3)) continue;
    rocks.push({ x: x, z: z, y: heightAt(x, z), s: 0.35 + rnd() * 0.55, rot: rnd() * Math.PI });
  }
  function placeInstanced(list, geo, mat, yLift, scaleFn) {
    if (!list.length) return;
    const mesh = new THREE.InstancedMesh(geo, mat, list.length);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const pos = new THREE.Vector3();
    const sc = new THREE.Vector3();
    list.forEach(function (it, i) {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), it.rot || 0);
      scaleFn(sc, it);
      pos.set(it.x, it.y + yLift * (it.s || 1), it.z);
      m.compose(pos, q, sc);
      mesh.setMatrixAt(i, m);
    });
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.needsUpdate = true;
    scene.add(mesh);
  }
  placeInstanced(rocks, new THREE.IcosahedronGeometry(0.45, 1), new THREE.MeshLambertMaterial({ color: 0x8a8478 }), 0.16, function (sc, it) { sc.set(it.s * 1.3, it.s * 0.7, it.s); });

  const grateMat = new THREE.MeshLambertMaterial({ map: makeCoverTexture() });
  const grateSpots = [];
  for (let i = 20; i < n - 20; i += 18) {
    [-1, 1].forEach(function (side) {
      const f = roadFrame(i);
      grateSpots.push({ x: f.x + f.px * side * 3.2, z: f.z + f.pz * side * 3.2, y: f.y, yaw: f.yaw });
    });
  }
  if (grateSpots.length) {
    const grates = new THREE.InstancedMesh(new THREE.BoxGeometry(0.34, 0.03, 0.40), grateMat, grateSpots.length);
    const gm = new THREE.Matrix4();
    const gq = new THREE.Quaternion();
    const gp = new THREE.Vector3();
    const gs = new THREE.Vector3(1, 1, 1);
    grateSpots.forEach(function (g, i) {
      gq.setFromAxisAngle(new THREE.Vector3(0, 1, 0), g.yaw);
      gp.set(g.x, g.y + 0.215, g.z);
      gm.compose(gp, gq, gs);
      grates.setMatrixAt(i, gm);
    });
    grates.frustumCulled = false;
    grates.instanceMatrix.needsUpdate = true;
    scene.add(grates);
  }

  const railMat = new THREE.MeshLambertMaterial({ color: 0xb7b1a4 });
  sharpBends().forEach(function (turn) {
    const i = turn.i;
    const outside = turn.angle > 0 ? 1 : -1;
    for (let k = -8; k <= 10; k += 2) {
      const f = roadFrame(Math.max(4, Math.min(n - 5, i + k)));
      const x = f.x + f.px * outside * 6.15;
      const z = f.z + f.pz * outside * 6.15;
      if (inBoxes(x, z, 0.8)) continue;
      const y = heightAt(x, z);
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.85, 0.08), railMat);
      post.position.set(x, y + 0.42, z);
      scene.add(post);
    }
    for (let k = -8; k < 10; k += 2) {
      const f0 = roadFrame(Math.max(4, Math.min(n - 5, i + k)));
      const f1 = roadFrame(Math.max(4, Math.min(n - 5, i + k + 2)));
      const x0 = f0.x + f0.px * outside * 6.15, z0 = f0.z + f0.pz * outside * 6.15;
      const x1 = f1.x + f1.px * outside * 6.15, z1 = f1.z + f1.pz * outside * 6.15;
      const len = Math.hypot(x1 - x0, z1 - z0);
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, len), railMat);
      rail.position.set((x0 + x1) / 2, (heightAt(x0, z0) + heightAt(x1, z1)) / 2 + 0.72, (z0 + z1) / 2);
      rail.rotation.y = Math.atan2(x1 - x0, z1 - z0);
      scene.add(rail);
    }
  });
}

// Vzdálené kopce v kruhu kolem města, zakrývají okraj světa.
function buildHorizon(scene, mat) {
  const rnd = seededRandom(909);
  const hills = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 24, 14), mat, 44);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const pos = new THREE.Vector3();
  const sc = new THREE.Vector3();
  for (let i = 0; i < 44; i++) {
    const ang = (i / 44) * Math.PI * 2;
    let rr = 520 + rnd() * 40;
    const radius = 120 + rnd() * 60;
    pos.set(Math.cos(ang) * rr, 40, Math.sin(ang) * rr);
    // Kopec nesmí stát v prodloužené silnici za cílem ani před startem.
    let nearest = Infinity, nx = 0, nz = 0;
    for (let s = 0; s < ROAD.length; s += 2) {
      const d = Math.hypot(ROAD[s].x - pos.x, ROAD[s].z - pos.z);
      if (d < nearest) { nearest = d; nx = ROAD[s].x; nz = ROAD[s].z; }
    }
    const need = radius + 120;
    if (nearest < need) {
      let ox = pos.x - nx, oz = pos.z - nz;
      const ol = Math.hypot(ox, oz) || 1;
      pos.x = nx + ox / ol * need;
      pos.z = nz + oz / ol * need;
    }
    sc.set(radius, radius * 0.5, radius);
    m.compose(pos, q, sc);
    hills.setMatrixAt(i, m);
  }
  hills.frustumCulled = false;
  scene.add(hills);
}

// Materiály světa, aby počasí mohlo ztmavit mokrou vozovku.
let WORLD_MATS = null;

// Trávník: k podrobné dlaždici se přimíchá tatáž textura ve větším měřítku, aby z dálky nebylo vidět opakování.
function terrainMaterial(map) {
  const mat = new THREE.MeshLambertMaterial({ map: map, vertexColors: true });
  if (LIGHT_WORLD) return mat;
  mat.onBeforeCompile = function (sh) {
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', [
      'vec3 near = mapTexelToLinear(texture2D(map, vUv)).rgb;',
      'vec3 wide = mapTexelToLinear(texture2D(map, vUv * vec2(0.071, 0.083) + 0.13)).rgb;',
      'float patchy = dot(wide, vec3(0.3333)) / 0.0625;',
      'diffuseColor.rgb *= mix(near, wide, 0.25) * clamp(0.40 + 0.60 * patchy, 0.5, 1.7);'
    ].join('\n'));
  };
  return mat;
}

// Barvy materiálů jsou zapsané v sRGB, osvětlení ale počítá lineárně. Bez převodu je všechno vybledlé a přesvícené.
function toLinearColors(scene) {
  const done = new Set();
  scene.traverse(function (o) {
    if (!o.isMesh) return;
    (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) {
      if (done.has(m) || m.isMeshBasicMaterial || !m.color) return;
      done.add(m);
      m.color.convertSRGBToLinear();
      if (m.emissive) m.emissive.convertSRGBToLinear();
    });
  });
}

// Hlavní sestavení světa. Volá se jednou z game.js.
function buildWorld(scene) {
  const mats = {
    terrain: terrainMaterial(makeGrassTexture()),
    road: new THREE.MeshStandardMaterial({ map: makeAsphaltTexture(), roughness: 1, metalness: 0, side: THREE.DoubleSide }),
    pavement: new THREE.MeshLambertMaterial({ map: makePavementTexture(), side: THREE.DoubleSide }),
    curb: new THREE.MeshLambertMaterial({ color: 0xa8a49a }),
    roof: new THREE.MeshLambertMaterial({ map: makeRoofTexture() }),
    bark: new THREE.MeshLambertMaterial({ map: makeBarkTexture() }),
    birch: new THREE.MeshLambertMaterial({ map: makeBirchTexture() }),
    leaves: foliageMaterial(makeLeafTexture(), 0.42, '0.035 * (0.4 + position.y * 0.6)'),
    conifer: foliageMaterial(makeNeedleTexture(), 0.40, '0.05 * position.y * length(position.xz)'),
    blades: foliageMaterial(makeBladeTexture(), 0.45, '0.16 * position.y'),
    horizon: new THREE.MeshLambertMaterial({ map: makeForestTexture() }),
    city: facadeMaterial(makeCityTexture()),
    towerGlass: facadeMaterial(makeTowerTexture()),
    towerRoof: new THREE.MeshLambertMaterial({ color: 0x6f8a5a }),
    towerConcrete: new THREE.MeshLambertMaterial({ color: 0xc4bcaa }),
    wet: makeWetTexture()
  };
  mats.city.vertexColors = true;
  WORLD_MATS = mats;

  buildTerrain(scene, mats.terrain);
  scene.add(makeRibbon(-3.5, 3.5, 0.2, mats.road, 16));
  scene.add(makeRibbon(3.6, 5.6, 0.3, mats.pavement, 4));
  scene.add(makeRibbon(-5.6, -3.6, 0.3, mats.pavement, 4));
  scene.add(makeCurb(1, mats.curb), makeCurb(-1, mats.curb));
  buildLandmarks(scene, mats);
  buildBlocks(scene, mats);
  buildAvenue(scene, mats);
  buildCovers(scene);
  buildTower(scene, mats, 140, 345);
  buildCity(scene, mats);
  buildTrees(scene, mats);
  buildShrubs(scene, mats);
  buildStreetFurniture(scene);
  buildRoadside(scene, mats);
  buildGates(scene);
  buildHorizon(scene, mats.horizon);
  const start = buildStartGantry(scene);
  toLinearColors(scene);
  batchStatic(scene);
  return start;
}
