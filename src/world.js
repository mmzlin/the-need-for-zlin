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
  const n = ROAD.length;
  const pos = new Float32Array(n * 2 * 3);
  const uv = new Float32Array(n * 2 * 2);
  let dist = 0;
  for (let i = 0; i < n; i++) {
    const r = ROAD[i];
    const a = ROAD[Math.max(0, i - 1)];
    const b = ROAD[Math.min(n - 1, i + 1)];
    let tx = b.x - a.x;
    let tz = b.z - a.z;
    const L = Math.hypot(tx, tz) || 1;
    tx /= L;
    tz /= L;
    const px = -tz;
    const pz = tx;
    if (i > 0) dist += Math.hypot(r.x - ROAD[i - 1].x, r.z - ROAD[i - 1].z);
    const y = r.y + yOff;
    pos.set([r.x + px * hA, y, r.z + pz * hA, r.x + px * hB, y, r.z + pz * hB], i * 6);
    uv.set([0, dist / uvScale, 1, dist / uvScale], i * 4);
  }
  const idx = [];
  for (let i = 0; i < n - 1; i++) {
    const a = 2 * i;
    const b = 2 * i + 1;
    const c = 2 * i + 2;
    const d = 2 * i + 3;
    idx.push(a, c, b, b, c, d);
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
    const patch = 0.92 + 0.08 * Math.sin(x * 0.047 + z * 0.031) * Math.cos(z * 0.043 - x * 0.017);
    let r = 0.9;
    let g = 1.0;
    let b = 0.66;
    r += (0.66 - r) * forest; g += (0.8 - g) * forest; b += (0.55 - b) * forest;
    r += (0.66 - r) * soil; g += (0.56 - g) * soil; b += (0.42 - b) * soil;
    r += (0.74 - r) * urban * 0.6; g += (0.78 - g) * urban * 0.6; b += (0.7 - b) * urban * 0.6;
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

function buildBlocks(scene, facadeTex, roofMat, panelTex) {
  const rnd = seededRandom(2026);
  const brickTints = [0xffffff, 0xf2e2c8, 0xe8c9a6, 0xd9b38f, 0xdcdde0].map(function (c) {
    return new THREE.MeshLambertMaterial({ map: facadeTex, color: c });
  });
  const panelTints = [0xf3e3b8, 0xeac3a6, 0xc9ddc4, 0xd4e0e8, 0xf0d58a, 0xe8d0dc, 0xf4f1ea].map(function (c) {
    return new THREE.MeshLambertMaterial({ map: panelTex, color: c });
  });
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
      if (face < 2) { su = D / bay; sv = total / floorH; }
      else if (face >= 4) { su = W / bay; sv = total / floorH; }
      uv.setXY(v, uv.getX(v) * su, uv.getY(v) * sv);
    }
    const tints = upper ? panelTints : brickTints;
    const facade = tints[Math.floor(rnd() * tints.length)];
    const mesh = new THREE.Mesh(geo, [facade, facade, roofMat, roofMat, facade, facade]);
    mesh.position.set(cx, (top + bottom) / 2, cz);
    mesh.rotation.y = Math.atan2(-f.tz, f.tx);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    scene.add(mesh);
    addRoofAndBalconies(mesh, upper, side, W, D, total, floors, floorH, hi, top, bottom);

    OBSTACLES.push({ type: 'box', cx: cx, cz: cz, ux: f.tx, uz: f.tz, hw: W / 2, hd: D / 2 });
  }
  flushBalconies(scene);
}

// Střechy paneláků mají strojovnu a anténu, baťovské domky komín. Balkony jsou jen u paneláků, nad autem.
const BALCONY_SLABS = [];
const BALCONY_RAILS = [];
const BALCONY_FLOWERS = [];
const roofConcrete = new THREE.MeshLambertMaterial({ color: 0xc9c3b6 });
const roofMetal = new THREE.MeshLambertMaterial({ color: 0x5c6166 });
const chimneyMat = new THREE.MeshLambertMaterial({ color: 0x8d4d3a });

function addRoofAndBalconies(mesh, upper, side, W, D, total, floors, floorH, hi, top, bottom) {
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
    const zSlab = -side * (D / 2 + 0.55);
    const zRail = -side * (D / 2 + 1.05);
    for (let lx = -W * 0.34; lx <= W * 0.34; lx += 7.5) {
      for (let fl = 1; fl < floors; fl++) {
        const ly = baseY + fl * floorH - 0.15;
        stampBalcony(mesh, BALCONY_SLABS, lx, ly, zSlab);
        stampBalcony(mesh, BALCONY_RAILS, lx, ly + 0.38, zRail);
        stampBalcony(mesh, BALCONY_FLOWERS, lx, ly + 0.52, zRail);
      }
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
  [-W * 0.46, W * 0.46].forEach(function (px) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, pipeH, 6), pipeMat);
    standOnGround(pipe, px, faceZ, pipeH / 2);
    mesh.add(pipe);
  });
}

function stampBalcony(mesh, list, lx, ly, lz) {
  const p = new THREE.Vector3(lx, ly, lz);
  mesh.localToWorld(p);
  list.push({ x: p.x, y: p.y, z: p.z, q: mesh.getWorldQuaternion(new THREE.Quaternion()) });
}

function flushBalconies(scene) {
  function add(list, sx, sy, sz, mat) {
    if (!list.length) return;
    const geo = new THREE.BoxGeometry(sx, sy, sz);
    const mesh = new THREE.InstancedMesh(geo, mat, list.length);
    const m = new THREE.Matrix4();
    const pos = new THREE.Vector3();
    const sc = new THREE.Vector3(1, 1, 1);
    list.forEach(function (it, i) {
      pos.set(it.x, it.y, it.z);
      m.compose(pos, it.q, sc);
      mesh.setMatrixAt(i, m);
    });
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.needsUpdate = true;
    scene.add(mesh);
  }
  add(BALCONY_SLABS, 2.6, 0.12, 1.15, roofConcrete);
  add(BALCONY_RAILS, 2.6, 0.55, 0.08, roofMetal);
  add(BALCONY_FLOWERS, 1.8, 0.2, 0.28, new THREE.MeshLambertMaterial({ color: 0x3f6a32 }));
}

// Koruna s nerovným obrysem. Stejný tvar se otáčí, takže stromy nejsou stejné koule.
function makeCanopyGeometry() {
  const geo = new THREE.IcosahedronGeometry(1, 1);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const lump = 0.68 + 0.42 * Math.abs(Math.sin(x * 5.2 + y * 3.7 + z * 6.1));
    const bite = 0.9 + 0.12 * Math.sin(x * 11.0 - z * 8.0);
    const belly = y < -0.05 ? 0.78 : 1;
    pos.setXYZ(i, x * lump * bite, y * lump * belly * 0.86, z * lump * bite);
  }
  geo.computeVertexNormals();
  return geo;
}

// Jehličnan: kužel s roztřepeným okrajem a mírně svěšenými spodními větvemi.
function makeFirGeometry() {
  const geo = new THREE.ConeGeometry(1, 1, 12, 5);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    let x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i);
    const r = Math.hypot(x, z);
    if (r > 0.001) {
      const a = Math.atan2(z, x);
      const jag = 0.74 + 0.32 * Math.abs(Math.sin(a * 6 + y * 8));
      x *= jag;
      z *= jag;
      if (y < 0) y -= (1 - jag) * 0.12;
    }
    pos.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  return geo;
}

const TREE_UP = new THREE.Vector3(0, 1, 0);
const TREE_DIR = new THREE.Vector3();
const TREE_BQ = new THREE.Quaternion();
const TREE_BP = new THREE.Vector3();
const TREE_BS = new THREE.Vector3();

function setBranchMatrix(m, x, y, z, yaw, rise, len, thick) {
  TREE_DIR.set(Math.sin(yaw) * Math.cos(rise), Math.sin(rise), Math.cos(yaw) * Math.cos(rise));
  TREE_BQ.setFromUnitVectors(TREE_UP, TREE_DIR);
  TREE_BP.set(x + TREE_DIR.x * len * 0.5, y + TREE_DIR.y * len * 0.5, z + TREE_DIR.z * len * 0.5);
  TREE_BS.set(thick, len, thick);
  m.compose(TREE_BP, TREE_BQ, TREE_BS);
}

function finishTreeMeshes(scene, meshes) {
  meshes.forEach(function (mesh) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    scene.add(mesh);
  });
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
      list.push({ x: x, z: z, y: heightAt(x, z), s: 0.82 + rnd() * 0.22, rot: rnd() * Math.PI, tint: rnd() });
      OBSTACLES.push({ type: 'circle', x: x, z: z, r: 0.16 });
    });
  }
  if (!list.length) return;
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.09, 0.17, 2.9, 10), mats.bark, list.length);
  const roots = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.3, 0.22, 8), mats.bark, list.length);
  const branches = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.045, 0.08, 1, 6), mats.bark, list.length * 3);
  const canopy = makeCanopyGeometry();
  const crowns = new THREE.InstancedMesh(canopy, mats.leaves, list.length);
  const crownsB = new THREE.InstancedMesh(canopy, mats.leaves, list.length);
  const crownsC = new THREE.InstancedMesh(canopy, mats.leaves, list.length * 2);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const pos = new THREE.Vector3();
  const sc = new THREE.Vector3();
  const col = new THREE.Color();
  list.forEach(function (t, idx) {
    q.setFromAxisAngle(up, t.rot);
    sc.set(t.s, t.s, t.s);
    pos.set(t.x, t.y + 1.45 * t.s, t.z);
    m.compose(pos, q, sc);
    trunks.setMatrixAt(idx, m);
    sc.set(t.s, t.s, t.s);
    pos.set(t.x, t.y + 0.1 * t.s, t.z);
    m.compose(pos, q, sc);
    roots.setMatrixAt(idx, m);
    for (let b = 0; b < 3; b++) {
      const yaw = t.rot + b * 2.15;
      setBranchMatrix(m, t.x, t.y + 1.7 * t.s, t.z, yaw, 0.58, 1.25 * t.s, 1.35 * t.s);
      branches.setMatrixAt(idx * 3 + b, m);
    }
    sc.set(1.42 * t.s, 1.18 * t.s, 1.42 * t.s);
    pos.set(t.x, t.y + 3.45 * t.s, t.z);
    m.compose(pos, q, sc);
    crowns.setMatrixAt(idx, m);
    crowns.setColorAt(idx, col.setHSL(0.26 + t.tint * 0.06, 0.48, 0.32 + t.tint * 0.1));
    sc.set(0.88 * t.s, 0.7 * t.s, 0.88 * t.s);
    pos.set(t.x + Math.cos(t.rot) * 0.55 * t.s, t.y + 3.95 * t.s, t.z + Math.sin(t.rot) * 0.55 * t.s);
    m.compose(pos, q, sc);
    crownsB.setMatrixAt(idx, m);
    crownsB.setColorAt(idx, col.setHSL(0.24 + t.tint * 0.05, 0.5, 0.3 + t.tint * 0.1));
    for (let lobe = 0; lobe < 2; lobe++) {
      const a = t.rot + 1.2 + lobe * 2.4;
      sc.set(0.68 * t.s, 0.54 * t.s, 0.68 * t.s);
      pos.set(t.x + Math.cos(a) * 0.78 * t.s, t.y + 3.2 * t.s, t.z + Math.sin(a) * 0.78 * t.s);
      m.compose(pos, q, sc);
      const id = idx * 2 + lobe;
      crownsC.setMatrixAt(id, m);
      crownsC.setColorAt(id, col.setHSL(0.23 + t.tint * 0.05, 0.46, 0.26 + t.tint * 0.08));
    }
  });
  finishTreeMeshes(scene, [trunks, roots, branches, crowns, crownsB, crownsC]);
}

// Kanály v jízdní stopě. Leží na asfaltu, bez kolize.
function buildCovers(scene) {
  const spots = [];
  for (let i = 24; i < ROAD.length - 24; i += 34) spots.push(i);
  const geo = new THREE.RingGeometry(0.16, 0.4, 16);
  const mat = new THREE.MeshBasicMaterial({
    color: 0x2c2e32,
    side: THREE.DoubleSide,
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
    if (face < 2) { su = D / 6.15; sv = H / 4.84; }
    else if (face >= 4) { su = W / 6.15; sv = H / 4.84; }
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
  canopyMat.color.convertSRGBToLinear();
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(8.4, 0.28, 2.4), canopyMat);
  canopy.position.set(tx, doorGround + 3.35, tz + D / 2 + 1.1);
  canopy.castShadow = true;
  scene.add(canopy);
  const doorMat = new THREE.MeshPhongMaterial({ color: 0x1c3344, shininess: 90 });
  doorMat.color.convertSRGBToLinear();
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
    cells.push({ x: x, z: z, w: w, d: d, h: h, y: heightAt(x, z), color: palette[Math.floor(rnd() * palette.length)] });
    OBSTACLES.push({ type: 'box', cx: x, cz: z, ux: 1, uz: 0, hw: w / 2, hd: d / 2 });
  }
  const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mats.city, Math.max(1, cells.length));
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const pos = new THREE.Vector3();
  const sc = new THREE.Vector3();
  const col = new THREE.Color();
  cells.forEach(function (c, i) {
    sc.set(c.w, c.h, c.d);
    pos.set(c.x, c.y - 0.5 + c.h / 2, c.z);
    m.compose(pos, q, sc);
    mesh.setMatrixAt(i, m);
    mesh.setColorAt(i, col.setHex(c.color));
  });
  mesh.frustumCulled = false;
  mesh.receiveShadow = true;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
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

// Stromy: instancované kmeny, koruny a jehličnany (tři volání celkem).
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
      conifer: rnd() < 0.4,
      crownR: 2.2 + rnd() * 1.2,
      coneR: 1.6 + rnd() * 0.6,
      coneH: 6 + rnd() * 3,
      tint: rnd()
    });
    OBSTACLES.push({ type: 'circle', x: x, z: z, r: 0.3 * list[list.length - 1].s });
  }
  const nDecid = list.filter(function (t) { return !t.conifer; }).length;
  const nCon = list.length - nDecid;

  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.34, 3.7, 10), mats.bark, Math.max(1, list.length));
  const roots = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.4, 0.58, 0.32, 8), mats.bark, Math.max(1, list.length));
  const branches = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.055, 0.1, 1, 6), mats.bark, Math.max(1, nDecid * 3));
  const canopy = makeCanopyGeometry();
  const crowns = new THREE.InstancedMesh(canopy, mats.leaves, Math.max(1, nDecid));
  const crownsB = new THREE.InstancedMesh(canopy, mats.leaves, Math.max(1, nDecid));
  const crownsC = new THREE.InstancedMesh(canopy, mats.leaves, Math.max(1, nDecid * 2));
  const cones = new THREE.InstancedMesh(makeFirGeometry(), mats.conifer, Math.max(1, nCon * 4));
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const pos = new THREE.Vector3();
  const sc = new THREE.Vector3();
  const col = new THREE.Color();
  let ic = 0;
  let id = 0;
  let ib = 0;
  list.forEach(function (t, idx) {
    q.setFromAxisAngle(up, t.rot);
    sc.set(t.s, t.s * (t.conifer ? 1.15 : 1), t.s);
    pos.set(t.x, t.y + (t.conifer ? 1.85 : 1.85) * t.s, t.z);
    m.compose(pos, q, sc);
    trunks.setMatrixAt(idx, m);
    sc.set(t.s, t.s, t.s);
    pos.set(t.x, t.y + 0.14 * t.s, t.z);
    m.compose(pos, q, sc);
    roots.setMatrixAt(idx, m);
    if (t.conifer) {
      for (let layer = 0; layer < 4; layer++) {
        const shrink = 1 - layer * 0.2;
        sc.set(t.coneR * t.s * shrink, t.coneH * t.s * 0.38, t.coneR * t.s * shrink);
        pos.set(
          t.x + Math.cos(t.rot + layer) * 0.08 * t.s,
          t.y + (2.15 + layer * t.coneH * 0.22 + t.coneH * 0.16) * t.s,
          t.z + Math.sin(t.rot + layer) * 0.08 * t.s
        );
        q.setFromAxisAngle(up, t.rot + layer * 0.4);
        m.compose(pos, q, sc);
        cones.setMatrixAt(ic, m);
        cones.setColorAt(ic, col.setHSL(0.34 + t.tint * 0.03, 0.4, 0.16 + layer * 0.02 + t.tint * 0.04));
        ic++;
      }
      q.setFromAxisAngle(up, t.rot);
    } else {
      for (let b = 0; b < 3; b++) {
        setBranchMatrix(m, t.x, t.y + 2.15 * t.s, t.z, t.rot + b * 2.05, 0.52, 1.7 * t.s, 1.25 * t.s);
        branches.setMatrixAt(ib, m);
        ib++;
      }
      sc.set(t.crownR * t.s, t.crownR * t.s * 0.84, t.crownR * t.s);
      pos.set(t.x, t.y + 4.55 * t.s, t.z);
      m.compose(pos, q, sc);
      crowns.setMatrixAt(id, m);
      crowns.setColorAt(id, col.setHSL(0.24 + t.tint * 0.08, 0.5, 0.34 + t.tint * 0.12));
      sc.set(t.crownR * t.s * 0.58, t.crownR * t.s * 0.48, t.crownR * t.s * 0.58);
      pos.set(t.x + Math.cos(t.rot) * 0.7 * t.s, t.y + 5.25 * t.s, t.z + Math.sin(t.rot) * 0.7 * t.s);
      m.compose(pos, q, sc);
      crownsB.setMatrixAt(id, m);
      crownsB.setColorAt(id, col.setHSL(0.22 + t.tint * 0.07, 0.52, 0.3 + t.tint * 0.12));
      for (let lobe = 0; lobe < 2; lobe++) {
        const a = t.rot + 0.8 + lobe * 2.3;
        sc.set(t.crownR * t.s * 0.46, t.crownR * t.s * 0.38, t.crownR * t.s * 0.46);
        pos.set(t.x + Math.cos(a) * t.crownR * 0.42 * t.s, t.y + 4.05 * t.s, t.z + Math.sin(a) * t.crownR * 0.42 * t.s);
        m.compose(pos, q, sc);
        crownsC.setMatrixAt(id * 2 + lobe, m);
        crownsC.setColorAt(id * 2 + lobe, col.setHSL(0.21 + t.tint * 0.06, 0.48, 0.26 + t.tint * 0.1));
      }
      id++;
    }
  });
  crowns.visible = nDecid > 0;
  crownsB.visible = nDecid > 0;
  crownsC.visible = nDecid > 0;
  branches.visible = nDecid > 0;
  cones.visible = nCon > 0;
  cones.count = ic;
  branches.count = ib;
  crownsC.count = id * 2;
  finishTreeMeshes(scene, [trunks, roots, branches, crowns, crownsB, crownsC, cones]);
}

// Keře a živé ploty: nízké kulové tvary u silnic a domů, bez kolize.
function buildShrubs(scene, mats) {
  const rnd = seededRandom(1212);
  const count = 480;
  const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 5), mats.shrub, count);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const pos = new THREE.Vector3();
  const sc = new THREE.Vector3();
  const col = new THREE.Color();
  let placed = 0;
  for (let k = 0; k < 1600 && placed < count; k++) {
    const x = (rnd() * 2 - 1) * 380;
    const z = (rnd() * 2 - 1) * 380;
    if (nearRoad(x, z, 6) || inBoxes(x, z, 1) || inPark(x, z, 3)) continue;
    const s = 0.8 + rnd() * 1.1;
    sc.set(s * 1.2, s * 0.7, s * 1.2);
    pos.set(x, heightAt(x, z) + s * 0.25, z);
    q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rnd() * Math.PI);
    m.compose(pos, q, sc);
    mesh.setMatrixAt(placed, m);
    mesh.setColorAt(placed, col.setHSL(0.26 + rnd() * 0.1, 0.45, 0.22 + rnd() * 0.12));
    placed++;
  }
  mesh.count = placed;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  mesh.instanceMatrix.needsUpdate = true;
  if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
  scene.add(mesh);
}

// Okolí trati: živé ploty, lavičky a nízký plot na vnější straně ostrých zatáček.
function makeGrassClump() {
  const pos = [];
  const idx = [];
  for (let p = 0; p < 3; p++) {
    const a = (p / 3) * Math.PI;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const base = pos.length / 3;
    const w = 0.2;
    const h = 0.4;
    pos.push(-c * w, 0, -s * w, c * w, 0, s * w, c * w * 0.35, h, s * w * 0.35, -c * w * 0.35, h, -s * w * 0.35);
    idx.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

function buildRoadside(scene, mats) {
  const rnd = seededRandom(2601);
  const hedges = [];
  const benches = [];
  const n = ROAD.length;
  for (let i = 24; i < n - 24; i += 10) {
    [-1, 1].forEach(function (side) {
      const f = roadFrame(i);
      const lat = side * (6.55 + rnd() * 0.25);
      const x = f.x + f.px * lat;
      const z = f.z + f.pz * lat;
      if (roadDistAt(x, z) < 6.1 || inBoxes(x, z, 1.2) || inPark(x, z, 2)) return;
      if (rnd() < 0.28) return;
      hedges.push({ x: x, z: z, y: heightAt(x, z), yaw: f.yaw, s: 0.85 + rnd() * 0.35 });
    });
  }
  for (let i = 40; i < n - 40; i += 64) {
    const f = roadFrame(i);
    const side = (i / 64) % 2 ? 1 : -1;
    const x = f.x + f.px * side * 6.7;
    const z = f.z + f.pz * side * 6.7;
    if (inBoxes(x, z, 1.4) || inPark(x, z, 2) || roadDistAt(x, z) < 6.2) continue;
    benches.push({ x: x, z: z, y: heightAt(x, z), yaw: f.yaw + (side > 0 ? Math.PI : 0) });
  }
  if (hedges.length) {
    const mesh = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), mats.shrub, hedges.length);
    const m = new THREE.Matrix4();
    const q = new THREE.Quaternion();
    const pos = new THREE.Vector3();
    const sc = new THREE.Vector3();
    const col = new THREE.Color();
    hedges.forEach(function (h, i) {
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), h.yaw);
      sc.set(1.15 * h.s, 0.42 * h.s, 0.7 * h.s);
      pos.set(h.x, h.y + 0.32 * h.s, h.z);
      m.compose(pos, q, sc);
      mesh.setMatrixAt(i, m);
      mesh.setColorAt(i, col.setHSL(0.27, 0.42, 0.26 + (i % 5) * 0.015));
    });
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    scene.add(mesh);
  }

  const bollards = [];
  const tufts = [];
  const rocks = [];
  for (let i = 16; i < n - 16; i += 7) {
    [-1, 1].forEach(function (side) {
      const f = roadFrame(i);
      const bx = f.x + f.px * side * 5.75;
      const bz = f.z + f.pz * side * 5.75;
      if (roadDistAt(bx, bz) > 5.4 && roadDistAt(bx, bz) < 6.3 && !inBoxes(bx, bz, 0.6) && !inPark(bx, bz, 1)) {
        bollards.push({ x: bx, z: bz, y: heightAt(bx, bz) });
      }
      const tx = f.x + f.px * side * (6.9 + rnd() * 1.4);
      const tz = f.z + f.pz * side * (6.9 + rnd() * 1.4);
      if (roadDistAt(tx, tz) > 6.4 && !inBoxes(tx, tz, 0.8) && !inPark(tx, tz, 1) && rnd() > 0.25) {
        tufts.push({ x: tx, z: tz, y: heightAt(tx, tz), s: 0.7 + rnd() * 0.6, rot: rnd() * Math.PI });
      }
    });
  }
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
  placeInstanced(bollards, new THREE.CylinderGeometry(0.07, 0.09, 0.72, 7), new THREE.MeshLambertMaterial({ color: 0xe4e0d6 }), 0.36, function (sc) { sc.set(1, 1, 1); });
  placeInstanced(tufts, makeGrassClump(), new THREE.MeshLambertMaterial({ color: 0x5d7d38, side: THREE.DoubleSide }), 0.02, function (sc, it) { sc.set(it.s, it.s, it.s); });
  placeInstanced(rocks, new THREE.IcosahedronGeometry(0.45, 0), new THREE.MeshLambertMaterial({ color: 0x8a8478 }), 0.16, function (sc, it) { sc.set(it.s * 1.3, it.s * 0.7, it.s); });

  const wood = new THREE.MeshLambertMaterial({ color: 0x8a6844 });
  const iron = new THREE.MeshLambertMaterial({ color: 0x3c4044 });
  benches.forEach(function (b) {
    const g = new THREE.Group();
    g.position.set(b.x, b.y, b.z);
    g.rotation.y = b.yaw;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.07, 0.42), wood);
    seat.position.y = 0.42;
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.38, 0.06), wood);
    back.position.set(0, 0.66, -0.18);
    [-0.6, 0.6].forEach(function (lx) {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.42, 0.36), iron);
      leg.position.set(lx, 0.21, 0);
      g.add(leg);
    });
    g.add(seat, back);
    scene.add(g);
    const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.55, 8), iron);
    bin.position.set(b.x + Math.cos(b.yaw) * 1.05, b.y + 0.28, b.z - Math.sin(b.yaw) * 1.05);
    scene.add(bin);
  });

  const hydrantMat = new THREE.MeshLambertMaterial({ color: 0xb4332a });
  for (let i = 48; i < n - 48; i += 86) {
    const f = roadFrame(i);
    const side = (i / 86) % 2 ? 1 : -1;
    const x = f.x + f.px * side * 6.35;
    const z = f.z + f.pz * side * 6.35;
    if (inBoxes(x, z, 0.8) || inPark(x, z, 1) || roadDistAt(x, z) < 6.0) continue;
    const y = heightAt(x, z);
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.62, 8), hydrantMat);
    body.position.set(x, y + 0.31, z);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), hydrantMat);
    cap.position.set(x, y + 0.66, z);
    scene.add(body, cap);
  }
  const grateMat = new THREE.MeshLambertMaterial({ color: 0x3a3d40 });
  const grateSpots = [];
  for (let i = 20; i < n - 20; i += 18) {
    [-1, 1].forEach(function (side) {
      const f = roadFrame(i);
      grateSpots.push({ x: f.x + f.px * side * 3.28, z: f.z + f.pz * side * 3.28, y: f.y, yaw: f.yaw });
    });
  }
  if (grateSpots.length) {
    const grates = new THREE.InstancedMesh(new THREE.BoxGeometry(0.42, 0.03, 0.22), grateMat, grateSpots.length);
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
  function bend(i) {
    const a = roadFrame(Math.max(2, i - 14));
    const b = roadFrame(Math.min(n - 3, i + 14));
    return Math.atan2(a.tx * b.tz - a.tz * b.tx, a.tx * b.tx + a.tz * b.tz);
  }
  let last = -100;
  for (let i = 50; i < n - 50; i += 6) {
    const a = Math.abs(bend(i));
    if (a < 0.62) continue;
    if (a < Math.abs(bend(i - 12)) || a < Math.abs(bend(i + 12))) continue;
    if (i - last < 46) continue;
    last = i;
    const outside = bend(i) > 0 ? 1 : -1;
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
  }
}

// Vzdálené kopce v kruhu kolem města, zakrývají okraj světa.
function buildHorizon(scene, mat) {
  const rnd = seededRandom(909);
  const hills = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 10, 8), mat, 44);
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

// Oblaka: měkké plošky v pásu nad obzorem, natočené ke kameře v herní smyčce.
const CLOUDS = [];
function buildClouds(scene, mat) {
  const rnd = seededRandom(4242);
  for (let i = 0; i < 26; i++) {
    const ang = rnd() * Math.PI * 2;
    const rr = 160 + rnd() * 180;
    const w = 90 + rnd() * 80;
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.42), mat);
    plane.position.set(Math.cos(ang) * rr, 138 + rnd() * 32, Math.sin(ang) * rr);
    plane.renderOrder = -1;
    scene.add(plane);
    CLOUDS.push(plane);
  }
}

function faceClouds(camera) {
  for (let i = 0; i < CLOUDS.length; i++) {
    const c = CLOUDS[i];
    c.lookAt(camera.position.x, c.position.y, camera.position.z);
  }
}

// Materiály světa, aby počasí mohlo ztmavit mokrou vozovku.
let WORLD_MATS = null;

// Hlavní sestavení světa. Volá se jednou z game.js.
function buildWorld(scene) {
  const mats = {
    terrain: new THREE.MeshLambertMaterial({ map: makeGrassTexture(), vertexColors: true }),
    road: new THREE.MeshLambertMaterial({ map: makeAsphaltTexture(), side: THREE.DoubleSide }),
    pavement: new THREE.MeshLambertMaterial({ map: makePavementTexture(), side: THREE.DoubleSide }),
    roof: new THREE.MeshLambertMaterial({ color: 0x6f625a }),
    bark: new THREE.MeshLambertMaterial({ map: makeBarkTexture() }),
    birch: new THREE.MeshLambertMaterial({ map: makeBirchTexture() }),
    leaves: new THREE.MeshLambertMaterial({ map: makeLeafTexture(104) }),
    conifer: new THREE.MeshLambertMaterial({ map: makeNeedleTexture() }),
    shrub: new THREE.MeshLambertMaterial({ color: 0x4f6e35 }),
    horizon: new THREE.MeshLambertMaterial({ color: 0x6f8a7a }),
    cloud: new THREE.MeshBasicMaterial({ map: makeCloudTexture(), transparent: true, depthWrite: false, opacity: 0.95, side: THREE.DoubleSide }),
    city: new THREE.MeshLambertMaterial({ map: makeCityTexture() }),
    towerGlass: new THREE.MeshLambertMaterial({ map: makeTowerTexture() }),
    towerRoof: new THREE.MeshLambertMaterial({ color: 0x7f9a6a }),
    towerConcrete: new THREE.MeshLambertMaterial({ color: 0xc8c3b9 })
  };
  WORLD_MATS = mats;

  buildTerrain(scene, mats.terrain);
  scene.add(makeRibbon(-3.5, 3.5, 0.2, mats.road, 8));
  scene.add(makeRibbon(3.6, 5.6, 0.3, mats.pavement, 4));
  scene.add(makeRibbon(-5.6, -3.6, 0.3, mats.pavement, 4));
  const curbMat = new THREE.MeshLambertMaterial({ color: 0xcfc8ba });
  scene.add(makeRibbon(3.42, 3.68, 0.31, curbMat, 2));
  scene.add(makeRibbon(-3.68, -3.42, 0.31, curbMat, 2));
  buildLandmarks(scene, mats);
  buildBlocks(scene, makeFacadeTexture(), mats.roof, makePanelTexture());
  buildAvenue(scene, mats);
  buildCovers(scene);
  buildTower(scene, mats, 140, 345);
  buildCity(scene, mats);
  buildTrees(scene, mats);
  buildShrubs(scene, mats);
  buildStreetFurniture(scene, mats);
  buildRoadside(scene, mats);
  buildGates(scene);
  buildHorizon(scene, mats.horizon);
  buildClouds(scene, mats.cloud);
  return buildStartGantry(scene);
}
