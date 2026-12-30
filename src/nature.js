// Zeleň: listnaté stromy, břízy, smrky, keře a tráva u cesty. Koruny tvoří chomáče listů s průhledným okrajem
// kolem tmavšího jádra, takže mají skutečný obrys a jsou levnější než hladké koule. Všechno se jemně kýve ve větru.
// Telefony a tablety dostanou řidší trávu a jednodušší trávník.
const LIGHT_WORLD = typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
const WIND = { time: { value: 0 }, power: { value: 0.35 } };

// Materiál listí: normály ukazují ven z koruny z obou stran plošky, jinak by zadní strany listů byly černé.
function foliageMaterial(map, alphaTest, sway) {
  const mat = new THREE.MeshLambertMaterial({ map: map, alphaTest: alphaTest, side: THREE.DoubleSide, vertexColors: true });
  mat.onBeforeCompile = function (sh) {
    sh.uniforms.uTime = WIND.time;
    sh.uniforms.uWind = WIND.power;
    sh.fragmentShader = sh.fragmentShader.replace(/gl_FrontFacing/g, 'true');
    sh.vertexShader = 'uniform float uTime;\nuniform float uWind;\n' + sh.vertexShader.replace('#include <begin_vertex>', [
      '#include <begin_vertex>',
      '#ifdef USE_INSTANCING',
      '  float ph = instanceMatrix[3].x * 0.31 + instanceMatrix[3].z * 0.23;',
      '#else',
      '  float ph = 0.0;',
      '#endif',
      '  float sw = ' + sway + ' * uWind;',
      '  transformed.x += sw * (sin(uTime * 1.7 + ph) + 0.5 * sin(uTime * 4.3 + ph * 2.0 + position.y * 5.0));',
      '  transformed.z += sw * 0.7 * cos(uTime * 1.3 + ph * 1.4 + position.x * 3.0);'
    ].join('\n'));
  };
  mat.customProgramCacheKey = function () { return 'listi' + sway; };
  // stín kopíruje obrys listů, ne celé plošky
  mat.userData.depth = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: map, alphaTest: alphaTest, side: THREE.DoubleSide });
  return mat;
}

function meshFrom(pos, nrm, uv, col, idx) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nrm, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  if (col) g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  return g;
}

// Koruna v jednotkovém měřítku. blobs = [[x, y, z, r], …], count = počet chomáčů listí, card = jejich velikost.
function makeCrownGeometry(seed, blobs, count, card) {
  const rnd = seededRandom(seed), pos = [], nrm = [], uv = [], col = [], idx = [];
  let lo = 1e9, hi = -1e9;
  blobs.forEach(function (b) { lo = Math.min(lo, b[1] - b[3]); hi = Math.max(hi, b[1] + b[3]); });
  const shade = function (y, depth) { return (0.42 + 0.68 * smoothBand(lo, hi, y)) * depth; };
  const ico = new THREE.IcosahedronGeometry(1, 0).attributes.position;
  blobs.forEach(function (b) {   // plné jádro, aby koruna neprosvítala
    const o = pos.length / 3;
    for (let i = 0; i < ico.count; i++) {
      const x = ico.getX(i), y = ico.getY(i), z = ico.getZ(i), k = b[3] * 0.74, s = shade(b[1] + y * k, 0.72);
      pos.push(b[0] + x * k, b[1] + y * k, b[2] + z * k); nrm.push(x, y, z);
      uv.push(0.52 + 0.46 * (0.5 + 0.5 * Math.sin(x * 2.3 + z)), 0.02 + 0.46 * (0.5 + 0.5 * y));
      col.push(s, s, s); idx.push(o + i);
    }
  });
  let total = 0;
  blobs.forEach(function (b) { total += b[3] * b[3]; });
  const X = new THREE.Vector3(), Y = new THREE.Vector3(), D = new THREE.Vector3(), up = new THREE.Vector3();
  blobs.forEach(function (b, bi) {
    const n = Math.max(3, Math.round(count * b[3] * b[3] / total));
    for (let i = 0; i < n; i++) {
      const y = 1 - 2 * (i + 0.5) / n, a = i * 2.39996 + bi, r = Math.sqrt(1 - y * y);
      D.set(Math.cos(a) * r, y, Math.sin(a) * r);
      const k = b[3] * (0.72 + rnd() * 0.24), c = [b[0] + D.x * k, b[1] + D.y * k, b[2] + D.z * k];
      if (blobs.some(function (q, qi) { return qi !== bi && Math.hypot(c[0] - q[0], c[1] - q[1], c[2] - q[2]) < q[3] * 0.62; })) continue;
      const nx = c[0], ny = c[1] - lo * 0.4, nz = c[2], nl = Math.hypot(nx, ny, nz) || 1;
      up.set(rnd() - 0.5, rnd() - 0.5, rnd() - 0.5).normalize();
      D.x += (rnd() - 0.5) * 0.7; D.y += (rnd() - 0.5) * 0.7; D.z += (rnd() - 0.5) * 0.7; D.normalize();
      X.crossVectors(up, D).normalize(); Y.crossVectors(D, X);
      const s = card * (0.8 + rnd() * 0.45) * (0.7 + 0.3 * b[3]), q = Math.floor(rnd() * 3), u0 = q === 1 ? 0.5 : 0, v0 = q === 2 ? 0 : 0.5, o = pos.length / 3;
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (t) {
        const p = [c[0] + (X.x * t[0] + Y.x * t[1]) * s, c[1] + (X.y * t[0] + Y.y * t[1]) * s, c[2] + (X.z * t[0] + Y.z * t[1]) * s], l = shade(p[1], 0.88 + rnd() * 0.2);
        pos.push(p[0], p[1], p[2]); nrm.push(nx / nl, ny / nl, nz / nl); uv.push(u0 + 0.25 + t[0] * 0.232, v0 + 0.25 + t[1] * 0.232); col.push(l, l, l);
      });
      idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
  });
  return meshFrom(pos, nrm, uv, col, idx);
}

// Smrk: patra větví s jehličím, která se dolů rozšiřují a svěšují. Výška 1, poloměr spodního patra 1.
function makeSpruceGeometry(seed) {
  const rnd = seededRandom(seed), pos = [], nrm = [], uv = [], col = [], idx = [], TIERS = 9;
  const N = 7;
  for (let i = 0; i <= N; i++) {   // tmavé jádro
    const a = i / N * 6.2832;
    pos.push(Math.cos(a) * 0.46, 0.06, Math.sin(a) * 0.46, 0, 0.94, 0); nrm.push(Math.cos(a), 0.4, Math.sin(a), Math.cos(a), 0.4, Math.sin(a));
    uv.push(0.52 + i / N * 0.45, 0.02, 0.52 + i / N * 0.45, 0.98); col.push(0.36, 0.36, 0.36, 0.7, 0.7, 0.7);
    if (i < N) idx.push(i * 2, i * 2 + 1, i * 2 + 2);
  }
  for (let t = 0; t < TIERS; t++) {
    const f = t / (TIERS - 1), y = 0.09 + 0.83 * Math.pow(f, 0.92), r = 1.02 * Math.pow(1 - f, 0.86) + 0.07, n = Math.round(9 - 4 * f);
    for (let i = 0; i < n; i++) {
      const a = (i + (t % 2) * 0.5) / n * 6.2832 + rnd() * 0.3, len = r * (0.86 + rnd() * 0.26), w = len * (0.42 + 0.16 * f) + 0.03;
      const cx = Math.cos(a), cz = Math.sin(a), droop = 0.075 + 0.05 * (1 - f) + rnd() * 0.02, o = pos.length / 3, k = 0.52 + 0.5 * f;
      [[0, -1], [0, 1], [1, 1], [1, -1]].forEach(function (q) {
        pos.push(cx * q[0] * len - cz * q[1] * w, y + 0.06 * (1 - f * 0.6) - q[0] * droop - Math.abs(q[1]) * 0.018, cz * q[0] * len + cx * q[1] * w);
        nrm.push(cx * 0.62, 0.78, cz * 0.62); uv.push(0.25 + q[1] * 0.236, 0.02 + q[0] * 0.955);
        const l = k * (0.62 + 0.46 * q[0]); col.push(l, l, l);
      });
      idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
    }
  }
  return meshFrom(pos, nrm, uv, col, idx);
}

// Kmen s kořenovými náběhy, mírným prohnutím a čtyřmi větvemi, které končí uvnitř koruny. Výška 1 = nasazení koruny.
function makeTrunkGeometry(seed, limbs) {
  const rnd = seededRandom(seed), pos = [], nrm = [], uv = [], idx = [], SEG = 9;
  const tube = function (pts, vScale) {
    const o = pos.length / 3;
    pts.forEach(function (p, k) {
      for (let i = 0; i <= SEG; i++) {
        const a = i / SEG * 6.2832, flare = p[4] ? 1 + p[4] * Math.max(0, Math.cos(a * 4 + seed)) : 1;
        pos.push(p[0] + Math.cos(a) * p[3] * flare, p[1], p[2] + Math.sin(a) * p[3] * flare); nrm.push(Math.cos(a), 0.12, Math.sin(a)); uv.push(i / SEG, p[1] * vScale);
        if (k < pts.length - 1 && i < SEG) { const q = o + k * (SEG + 1) + i; idx.push(q, q + SEG + 1, q + 1, q + 1, q + SEG + 1, q + SEG + 2); }
      }
    });
  };
  const bx = (rnd() - 0.5) * 0.09, bz = (rnd() - 0.5) * 0.09;
  tube([[0, -0.08, 0, 0.115, 0.55], [0, 0.02, 0, 0.082, 0.4], [bx * 0.4, 0.14, bz * 0.4, 0.062, 0.1], [bx, 0.5, bz, 0.052], [bx * 0.6, 1.05, bz * 0.6, 0.034]], 1.6);
  for (let i = 0; i < limbs; i++) {
    const a = i / limbs * 6.2832 + rnd(), y = 0.56 + rnd() * 0.16, l = 0.26 + rnd() * 0.08;
    tube([[bx, y, bz, 0.03], [bx + Math.cos(a) * l * 0.5, y + 0.15, bz + Math.sin(a) * l * 0.5, 0.022], [bx + Math.cos(a) * l, y + 0.4, bz + Math.sin(a) * l, 0.011]], 1.6);
  }
  return meshFrom(pos, nrm, uv, null, idx);
}

// Trs trávy ze tří zkřížených plošek; normála míří vzhůru, aby splynul s trávníkem.
function makeTuftGeometry(variant) {
  const pos = [], nrm = [], uv = [], col = [], idx = [];
  for (let p = 0; p < 3; p++) {
    const a = p / 3 * Math.PI + 0.3, c = Math.cos(a), s = Math.sin(a), o = pos.length / 3, u = ((variant + p) % (variant === 3 ? 4 : 3)) / 4;
    [[-1, 0], [1, 0], [1, 1], [-1, 1]].forEach(function (q) {
      pos.push(c * q[0] * 0.5, q[1] * 0.62, s * q[0] * 0.5); nrm.push(0, 1, 0); uv.push(u + 0.125 + q[0] * 0.12, 0.012 + q[1] * 0.95);
      const l = q[1] ? 1.08 : 0.9; col.push(l, l, l);
    });
    idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  }
  return meshFrom(pos, nrm, uv, col, idx);
}

const CROWNS = {
  lipa: [[0, 0, 0, 0.72], [0.42, -0.14, 0.10, 0.48], [-0.38, -0.10, 0.24, 0.50], [-0.06, -0.16, -0.44, 0.48], [0.08, 0.42, 0.04, 0.46]],
  javor: [[0, -0.06, 0, 0.66], [0.34, 0.16, -0.22, 0.50], [-0.36, 0.06, -0.12, 0.50], [0.04, 0.02, 0.44, 0.46], [-0.04, 0.50, 0.02, 0.42], [0.10, -0.34, -0.05, 0.46]],
  habr: [[0, -0.12, 0, 0.62], [0.06, 0.34, 0.02, 0.52], [0.30, -0.30, 0.18, 0.40], [-0.30, -0.26, -0.12, 0.42], [-0.02, 0.70, 0, 0.32]],
  briza: [[0, -0.2, 0, 0.42], [0.20, 0.10, 0.08, 0.36], [-0.20, 0.16, -0.10, 0.36], [0.02, 0.52, 0.02, 0.32], [-0.10, -0.52, 0.16, 0.30], [0.16, -0.46, -0.16, 0.30]],
  ker: [[0, 0.04, 0, 0.56], [0.52, -0.06, 0.10, 0.42], [-0.50, -0.04, -0.08, 0.44]]
};

// Zapíše seznam prvků do instancí: place(prvek, matice) → barva nebo nic.
function plant(scene, geo, mat, list, place, shadow) {
  if (!list.length) return null;
  const mesh = new THREE.InstancedMesh(geo, mat, list.length), m = new THREE.Matrix4(), c = new THREE.Color();
  list.forEach(function (it, i) {
    const tint = place(it, m, c);
    mesh.setMatrixAt(i, m);
    if (tint) mesh.setColorAt(i, c);
  });
  mesh.castShadow = shadow !== false;
  mesh.receiveShadow = true;
  mesh.frustumCulled = false;
  if (mat.userData.depth) mesh.customDepthMaterial = mat.userData.depth;
  mesh.instanceMatrix.needsUpdate = true;
  scene.add(mesh);
  return mesh;
}

const PLANT_UP = new THREE.Vector3(0, 1, 0), PLANT_Q = new THREE.Quaternion(), PLANT_P = new THREE.Vector3(), PLANT_S = new THREE.Vector3();
function setPlant(m, x, y, z, rot, sx, sy, sz) {
  PLANT_Q.setFromAxisAngle(PLANT_UP, rot);
  m.compose(PLANT_P.set(x, y, z), PLANT_Q, PLANT_S.set(sx, sy, sz));
}

// Stromy ze seznamu { x, y, z, s, rot, tint, kind }. h = výška nasazení koruny, r = poloměr koruny v metrech při s = 1.
function plantTrees(scene, mats, list) {
  const kinds = { lipa: [3.5, 2.5, 0.95], javor: [3.6, 2.4, 0.95], habr: [3.3, 2.2, 1.15], briza: [4.4, 2.3, 1.35], alej: [2.75, 1.55, 1.0] };
  Object.keys(kinds).forEach(function (kind, ki) {
    const own = list.filter(function (t) { return t.kind === kind; });
    if (!own.length) return;
    const k = kinds[kind], crown = makeCrownGeometry(700 + ki, CROWNS[kind === 'alej' ? 'lipa' : kind], kind === 'briza' ? 84 : 74, kind === 'briza' ? 0.34 : 0.42);
    plant(scene, makeTrunkGeometry(40 + ki, 4), kind === 'briza' ? mats.birch : mats.bark, own, function (t, m) {
      const w = k[0] * t.s * (kind === 'briza' ? 0.72 : 1);
      setPlant(m, t.x, t.y, t.z, t.rot, w, k[0] * t.s, w);
    });
    plant(scene, crown, mats.leaves, own, function (t, m, c) {
      setPlant(m, t.x, t.y + (k[0] + k[1] * k[2] * 0.52) * t.s, t.z, t.rot, k[1] * t.s, k[1] * k[2] * t.s, k[1] * t.s);
      const v = 0.86 + t.tint * 0.34;
      return c.setRGB(v * (kind === 'briza' ? 1.16 : 0.94 + t.tint * 0.18), v * (kind === 'briza' ? 1.10 : 1), v * 0.88);
    });
  });
  const firs = list.filter(function (t) { return t.kind === 'smrk'; });
  plant(scene, new THREE.CylinderGeometry(0.1, 0.24, 2.4, 7), mats.bark, firs, function (t, m) { setPlant(m, t.x, t.y + 1.0 * t.s, t.z, t.rot, t.s, t.s, t.s); });
  plant(scene, makeSpruceGeometry(12), mats.conifer, firs, function (t, m, c) {
    setPlant(m, t.x, t.y + 0.35 * t.s, t.z, t.rot, t.coneR * 1.15 * t.s, t.coneH * 1.12 * t.s, t.coneR * 1.15 * t.s);
    const v = 0.9 + t.tint * 0.4;
    return c.setRGB(v * 0.96, v, v * (0.92 + t.tint * 0.16));
  });
}

// Keře ze seznamu { x, y, z, rot, w, h, tint }.
function plantShrubs(scene, mats, list) {
  plant(scene, makeCrownGeometry(333, CROWNS.ker, 30, 0.42), mats.leaves, list, function (b, m, c) {
    setPlant(m, b.x, b.y + b.h * 0.34, b.z, b.rot, b.w, b.h, b.w * 0.86);
    const v = 0.72 + b.tint * 0.42;
    return c.setRGB(v * (0.92 + b.tint * 0.2), v, v * 0.84);
  });
}

// Vyšší tráva a luční kvítí podél chodníků. Hustší u cesty, dál od ní řídne. to = kde na trati skončit.
function plantVerge(scene, mats, to) {
  const rnd = seededRandom(5150), sets = [[], [], []], n = to || ROAD.length;
  for (let i = 6; i < n - 6; i++) {
    const f = roadFrame(i);
    for (let k = 0; k < (LIGHT_WORLD ? 4 : 8); k++) {
      const side = rnd() < 0.5 ? -1 : 1, lat = side * (5.95 + Math.pow(rnd(), 1.7) * 11);
      const x = f.x + f.px * lat + (rnd() - 0.5), z = f.z + f.pz * lat + (rnd() - 0.5);
      if (roadDistAt(x, z) < 5.85 || inBoxes(x, z, 0.5) || inPark(x, z, -3)) continue;
      sets[rnd() < 0.09 ? 2 : rnd() < 0.5 ? 0 : 1].push({ x: x, y: heightAt(x, z), z: z, rot: rnd() * 6.28, s: 0.42 + rnd() * 0.56, tint: rnd() });
    }
  }
  sets.forEach(function (list, q) {
    plant(scene, makeTuftGeometry(q === 2 ? 3 : q), mats.blades, list, function (t, m, c) {
      setPlant(m, t.x, t.y - 0.03, t.z, t.rot, t.s * 1.35, t.s * (q === 2 ? 0.95 : 0.74), t.s * 1.35);
      const v = 0.80 + t.tint * 0.40;
      return c.setRGB(v * (0.94 + t.tint * 0.16), v, v * 0.86);
    }, false).userData.reach = 120;   // dál od kamery se stébla nekreslí
  });
}

// Drobnosti viditelné jen zblízka (tráva) se vypínají podle vzdálenosti od kamery.
const NEAR_ONLY = [];
function showNear(camera) {
  NEAR_ONLY.forEach(function (o) {
    const s = o.geometry.boundingSphere;
    o.visible = Math.hypot(s.center.x - camera.position.x, s.center.z - camera.position.z) < s.radius + o.userData.reach;
  });
}
