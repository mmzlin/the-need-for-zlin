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
let ROAD = [];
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
})();

// Centrální park s vodním biotopem (podle kudyznudy.cz: park 11 ha, biotop kolem 1000 m2 s kamennými zídkami).
// Rovná plošina pod silnicí; jezírko tvoří dva překrývající se kruhy.
const PARK = (function () {
  const i = 318;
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
      }
    }
  } else {
    const chim = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.5, 0.7), chimneyMat);
    chim.position.set(W * 0.18, total / 2 + 0.75, -D * 0.12);
    chim.castShadow = true;
    mesh.add(chim);
  }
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
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.11, 0.16, 2.6, 6), mats.bark, list.length);
  const crowns = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 8, 6), mats.leaves, list.length);
  const shrubs = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 6, 5), mats.shrub, list.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const pos = new THREE.Vector3();
  const sc = new THREE.Vector3();
  const col = new THREE.Color();
  list.forEach(function (t, idx) {
    q.setFromAxisAngle(up, t.rot);
    sc.set(t.s, t.s, t.s);
    pos.set(t.x, t.y + 1.3 * t.s, t.z);
    m.compose(pos, q, sc);
    trunks.setMatrixAt(idx, m);
    sc.set(1.55 * t.s, 1.25 * t.s, 1.55 * t.s);
    pos.set(t.x, t.y + 3.15 * t.s, t.z);
    m.compose(pos, q, sc);
    crowns.setMatrixAt(idx, m);
    crowns.setColorAt(idx, col.setHSL(0.26 + t.tint * 0.06, 0.48, 0.32 + t.tint * 0.1));
    sc.set(0.55 * t.s, 0.32 * t.s, 0.55 * t.s);
    pos.set(t.x, t.y + 0.22, t.z);
    m.compose(pos, q, sc);
    shrubs.setMatrixAt(idx, m);
    shrubs.setColorAt(idx, col.setHSL(0.28, 0.42, 0.28 + t.tint * 0.08));
  });
  [trunks, crowns, shrubs].forEach(function (mesh) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    scene.add(mesh);
  });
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

  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.22, 0.3, 3.2, 6), mats.bark, Math.max(1, list.length));
  const crowns = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 9, 7), mats.leaves, Math.max(1, nDecid));
  const cones = new THREE.InstancedMesh(new THREE.ConeGeometry(1, 1, 8), mats.conifer, Math.max(1, nCon));
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  const pos = new THREE.Vector3();
  const sc = new THREE.Vector3();
  const col = new THREE.Color();
  let ic = 0;
  let id = 0;
  list.forEach(function (t, idx) {
    q.setFromAxisAngle(up, t.rot);
    sc.setScalar(t.s);
    pos.set(t.x, t.y + 1.6 * t.s, t.z);
    m.compose(pos, q, sc);
    trunks.setMatrixAt(idx, m);
    if (t.conifer) {
      sc.set(t.coneR * t.s, t.coneH * t.s, t.coneR * t.s);
      pos.set(t.x, t.y + (3.0 + t.coneH * 0.5) * t.s, t.z);
      m.compose(pos, q, sc);
      cones.setMatrixAt(ic, m);
      cones.setColorAt(ic, col.setHSL(0.36 + t.tint * 0.03, 0.4, 0.2 + t.tint * 0.06));
      ic++;
    } else {
      sc.set(t.crownR * t.s, t.crownR * t.s * 0.9, t.crownR * t.s);
      pos.set(t.x, t.y + 4.4 * t.s, t.z);
      m.compose(pos, q, sc);
      crowns.setMatrixAt(id, m);
      crowns.setColorAt(id, col.setHSL(0.24 + t.tint * 0.08, 0.5, 0.36 + t.tint * 0.14));
      id++;
    }
  });
  crowns.visible = nDecid > 0;
  cones.visible = nCon > 0;
  [trunks, crowns, cones].forEach(function (mesh) {
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    scene.add(mesh);
  });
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
    const rr = 520 + rnd() * 40;
    const radius = 120 + rnd() * 60;
    pos.set(Math.cos(ang) * rr, 40, Math.sin(ang) * rr);
    sc.set(radius, radius * 0.5, radius);
    m.compose(pos, q, sc);
    hills.setMatrixAt(i, m);
  }
  hills.frustumCulled = false;
  scene.add(hills);
}

// Oblaka: vertikální plošky s měkkou texturou, rozmístěné kolem světa ve výšce.
function buildClouds(scene, mat) {
  const rnd = seededRandom(4242);
  for (let i = 0; i < 18; i++) {
    const ang = rnd() * Math.PI * 2;
    const rr = 360 + rnd() * 180;
    const w = 150 + rnd() * 120;
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.5), mat);
    plane.position.set(Math.cos(ang) * rr, 170 + rnd() * 70, Math.sin(ang) * rr);
    plane.rotation.y = rnd() * Math.PI * 2;
    scene.add(plane);
  }
}

// Hlavní sestavení světa. Volá se jednou z game.js.
function buildWorld(scene) {
  const mats = {
    terrain: new THREE.MeshLambertMaterial({ map: makeGrassTexture(), vertexColors: true }),
    road: new THREE.MeshLambertMaterial({ map: makeAsphaltTexture(), side: THREE.DoubleSide }),
    pavement: new THREE.MeshLambertMaterial({ map: makePavementTexture(), side: THREE.DoubleSide }),
    roof: new THREE.MeshLambertMaterial({ color: 0x6f625a }),
    bark: new THREE.MeshLambertMaterial({ map: makeBarkTexture() }),
    leaves: new THREE.MeshLambertMaterial({ map: makeLeafTexture(104) }),
    conifer: new THREE.MeshLambertMaterial({ color: 0x2f4d3a }),
    shrub: new THREE.MeshLambertMaterial({ color: 0x4f6e35 }),
    horizon: new THREE.MeshLambertMaterial({ color: 0x6f8a7a }),
    cloud: new THREE.MeshBasicMaterial({ map: makeCloudTexture(), transparent: true, depthWrite: false, opacity: 0.92 }),
    city: new THREE.MeshLambertMaterial({ map: makeCityTexture() }),
    towerGlass: new THREE.MeshLambertMaterial({ map: makeTowerTexture() }),
    towerRoof: new THREE.MeshLambertMaterial({ color: 0x7f9a6a }),
    towerConcrete: new THREE.MeshLambertMaterial({ color: 0xc8c3b9 })
  };

  buildTerrain(scene, mats.terrain);
  scene.add(makeRibbon(-3.5, 3.5, 0.2, mats.road, 8));
  scene.add(makeRibbon(3.6, 5.6, 0.3, mats.pavement, 4));
  scene.add(makeRibbon(-5.6, -3.6, 0.3, mats.pavement, 4));
  buildLandmarks(scene, mats);
  buildBlocks(scene, makeFacadeTexture(), mats.roof, makePanelTexture());
  buildAvenue(scene, mats);
  buildCovers(scene);
  buildTower(scene, mats, 140, 345);
  buildCity(scene, mats);
  buildTrees(scene, mats);
  buildShrubs(scene, mats);
  buildStreetFurniture(scene, mats);
  buildGates(scene);
  buildHorizon(scene, mats.horizon);
  buildClouds(scene, mats.cloud);
  return buildStartGantry(scene);
}
