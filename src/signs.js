// Uliční mobiliář: lampy (pevné překážky, po nárazu se zhoupnou), značky a cedule, přechody pro chodce,
// zastávky trolejbusu a trolejové vedení. Zlín je trolejbusové město, na Jižní svahy jezdí trolejbusy z centra.

const LAMPS = [];

function updateLamps(dt) {
  for (let i = 0; i < LAMPS.length; i++) {
    const L = LAMPS[i];
    if (L.amp < 0.0005) {
      if (L.group.rotation.x !== 0 || L.group.rotation.z !== 0) { L.group.rotation.x = 0; L.group.rotation.z = 0; }
      continue;
    }
    L.t += dt;
    const a = L.amp * Math.exp(-L.t * 2.2) * Math.sin(L.t * 11);
    L.group.rotation.x = a * L.dx;
    L.group.rotation.z = a * L.dz;
    if (L.t > 4) L.amp = 0;
  }
}

function hitLamp(o, speed) {
  if (!o.lamp) return;
  o.lamp.amp = Math.min(0.14, 0.02 + speed * 0.006);
  o.lamp.t = 0;
}

function buildLamps(scene) {
  const pole = new THREE.MeshPhongMaterial({ color: 0x6c7075, shininess: 30 });
  const headMat = new THREE.MeshLambertMaterial({ color: 0xe4d2a4, emissive: 0x3d3214 });
  const housing = new THREE.MeshPhongMaterial({ color: 0x4a4d52, shininess: 40 });
  const n = ROAD.length;
  for (let i = 10; i < n - 10; i += 34) {
    const f = roadFrame(i);
    const side = (i / 34) % 2 ? 1 : -1;
    const x = f.x + f.px * side * 5.2;
    const z = f.z + f.pz * side * 5.2;
    const y = heightAt(x, z);
    const g = new THREE.Group();
    g.position.set(x, y, z);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 6.4, 8), pole);
    shaft.position.y = 3.2;
    shaft.castShadow = true;
    // výložník se svítidlem míří nad silnici
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.09, 1.7), pole);
    const toward = new THREE.Group();
    toward.rotation.y = Math.atan2(-f.px * side, -f.pz * side);
    arm.position.set(0, 6.35, 0.85);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.95), housing);
    lamp.position.set(0, 6.3, 1.65);
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.04, 0.75), headMat);
    bulb.position.set(0, 6.22, 1.65);
    toward.add(arm, lamp, bulb);
    g.add(shaft, toward);
    scene.add(g);
    const rec = { group: g, amp: 0, t: 0, dx: -f.pz * side, dz: f.px * side };
    LAMPS.push(rec);
    OBSTACLES.push({ type: 'circle', x: x, z: z, r: 0.11, lamp: rec });
  }
}

// Značka nebo cedule na sloupku vedle silnice. off: vzdálenost od osy (kladně vpravo).
function addSign(scene, tex, w, h, idx, off, poleH, round) {
  const f = roadFrame(idx);
  const x = f.x + f.px * off;
  const z = f.z + f.pz * off;
  const y = heightAt(x, z);
  const metal = new THREE.MeshPhongMaterial({ color: 0x8c9096, shininess: 40 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, poleH, 6), metal);
  pole.position.set(x, y + poleH / 2, z);
  scene.add(pole);
  const mat = new THREE.MeshLambertMaterial({ map: tex, transparent: true, alphaTest: 0.35 });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
  plane.position.set(x, y + poleH - h / 2 + 0.05, z);
  plane.rotation.y = f.yaw + Math.PI;
  scene.add(plane);
  OBSTACLES.push({ type: 'circle', x: x, z: z, r: 0.04 });
}

function curveDirection(i) {
  const a = roadFrame(i - 10);
  const b = roadFrame(i + 10);
  return a.tx * b.tz - a.tz * b.tx > 0 ? 'curveL' : 'curveR';
}

function buildZebra(scene, i0, mat) {
  const mesh = makeRibbonRange(i0, i0 + 4, -3.5, 3.5, 0.27, mat, 4.4);
  mesh.receiveShadow = false;
  scene.add(mesh);
}

function buildBusStop(scene, idx, name) {
  const f = roadFrame(idx);
  const off = 7.4;
  const cx = f.x + f.px * off;
  const cz = f.z + f.pz * off;
  const y = heightAt(cx, cz);
  const frame = new THREE.MeshPhongMaterial({ color: 0x3b4a58, shininess: 50 });
  const glass = new THREE.MeshPhongMaterial({ color: 0x9cc3d6, transparent: true, opacity: 0.38, shininess: 120 });
  const g = new THREE.Group();
  g.position.set(cx, y, cz);
  g.rotation.y = Math.atan2(-f.tz, f.tx);
  const roof = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.12, 1.5), frame);
  roof.position.set(0, 2.5, 0);
  const back = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.2, 0.05), glass);
  back.position.set(0, 1.3, 0.65);
  g.add(roof, back);
  [-1.7, 1.7].forEach(function (px) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.5, 0.08), frame);
    post.position.set(px, 1.25, 0.66);
    g.add(post);
  });
  const bench = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 0.4), new THREE.MeshLambertMaterial({ color: 0x8a6a45 }));
  bench.position.set(0, 0.5, 0.45);
  g.add(bench);
  g.traverse(function (m) { if (m.isMesh) m.castShadow = false; });
  scene.add(g);
  OBSTACLES.push({ type: 'box', cx: cx, cz: cz, ux: f.tx, uz: f.tz, hw: 1.8, hd: 0.75 });
  addSign(scene, makeRoadSignTexture('stop'), 0.9, 0.9, idx - 3, 5.6, 2.6);
  addSign(scene, makeStreetSignTexture(name, 'zastávka'), 1.5, 0.375, idx - 3, 5.6, 2.1);
}

// Trolejové vedení: sloupy s výložníkem nad osou silnice a dva dráty se zavěšením mezi sloupy.
function buildTrolleyWires(scene) {
  const pole = new THREE.MeshPhongMaterial({ color: 0x55595e, shininess: 25 });
  const n = ROAD.length;
  const poles = [];
  for (let i = 27; i < n - 20; i += 34) poles.push(i);
  const verts = [];
  poles.forEach(function (i, k) {
    const f = roadFrame(i);
    const x = f.x + f.px * 4.9;
    const z = f.z + f.pz * 4.9;
    const y = heightAt(x, z);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.15, 7.4, 8), pole);
    shaft.position.set(x, y + 3.7, z);
    shaft.castShadow = true;
    scene.add(shaft);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.09, 0.09), pole);
    arm.position.set(x - f.px * 2.5, y + 6.5, z - f.pz * 2.5);
    arm.rotation.y = Math.atan2(f.pz, -f.px);
    scene.add(arm);
    OBSTACLES.push({ type: 'circle', x: x, z: z, r: 0.15 });
    if (k < poles.length - 1) {
      const j = poles[k + 1];
      for (let side = -1; side <= 1; side += 2) {
        let prev = null;
        for (let s = i; s <= j; s += 3) {
          const t = (s - i) / (j - i);
          const sg = roadFrame(s);
          const sag = 0.5 * Math.sin(Math.PI * t);
          const p = [sg.x + sg.px * side * 0.55, ROAD[s].y + 6.5 - sag, sg.z + sg.pz * side * 0.55];
          if (prev) verts.push(prev[0], prev[1], prev[2], p[0], p[1], p[2]);
          prev = p;
        }
      }
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts), 3));
  scene.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0x1e2124 })));
}

function buildStreetFurniture(scene, mats) {
  buildLamps(scene);
  buildTrolleyWires(scene);

  const zebraMat = new THREE.MeshLambertMaterial({
    map: makeZebraTexture(), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3
  });
  [72, 342, 612].forEach(function (i) {
    buildZebra(scene, i, zebraMat);
    addSign(scene, makeRoadSignTexture('zebra'), 0.85, 0.85, i - 8, 5.4, 2.4);
  });

  addSign(scene, makeStreetSignTexture('Okružní', 'Zlín'), 1.7, 0.43, 6, 6.0, 2.6);
  addSign(scene, makeRoadSignTexture('limit50'), 0.8, 0.8, 22, 5.5, 2.4);
  addSign(scene, makeStreetSignTexture('Středová', 'Zlín'), 1.7, 0.43, 296, 6.0, 2.6);
  addSign(scene, makeBrownSignTexture('Centrální park', 'vodní biotop · hřiště'), 2.0, 0.63, 282, 6.4, 2.6);
  addSign(scene, makeBrownSignTexture('Hobití domy', 'Jižní Chlum'), 2.0, 0.63, 436, 6.4, 2.6);
  addSign(scene, makeStreetSignTexture('Podlesí', 'Zlín'), 1.7, 0.43, 520, -6.0, 2.6);

  [120, 264, 432, 552].forEach(function (c) {
    addSign(scene, makeRoadSignTexture(curveDirection(c)), 0.95, 0.95, c - 34, 5.4, 2.4);
  });

  buildBusStop(scene, 96, 'Okružní');
  buildBusStop(scene, 592, 'Dlouhá');
  buildBrakeBars(scene);
  buildApexKerbs(scene);
}

// Příčné pruhy před ostrou zatáčkou. Říkají, kde sundat nohu z plynu, dřív než je vrchol zatáčky v záběru.
function buildBrakeBars(scene) {
  const mat = new THREE.MeshBasicMaterial({
    color: 0xff5a3c,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4
  });
  const n = ROAD.length;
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
    const at = Math.max(8, i - 20);
    for (let k = 0; k < 3; k++) {
      const mesh = makeRibbonRange(at + k * 6, at + k * 6 + 4, -2.7, 2.7, 0.27, mat, 1);
      mesh.receiveShadow = false;
      mesh.castShadow = false;
      mesh.renderOrder = 3;
      scene.add(mesh);
    }
  }
}

// Červeno-bílé krajnice v ostré zatáčce, na vnitřní straně. Leží na asfaltu, bez kolize.
function buildApexKerbs(scene) {
  const red = new THREE.MeshBasicMaterial({
    color: 0xe23b2b,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -6,
    polygonOffsetUnits: -6
  });
  const white = new THREE.MeshBasicMaterial({
    color: 0xf4f1ea,
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -6,
    polygonOffsetUnits: -6
  });
  const n = ROAD.length;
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
    const left = bend(i) > 0;
    const h0 = left ? -3.32 : 2.5;
    const h1 = left ? -2.5 : 3.32;
    const at = Math.max(8, i - 2);
    for (let k = 0; k < 8; k++) {
      const mesh = makeRibbonRange(at + k * 2, at + k * 2 + 1, h0, h1, 0.23, k % 2 ? white : red, 1);
      mesh.receiveShadow = false;
      mesh.castShadow = false;
      mesh.renderOrder = 3;
      scene.add(mesh);
    }
  }
}
