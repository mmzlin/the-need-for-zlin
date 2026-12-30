// Uliční mobiliář: lampy (pevné překážky, po nárazu se zhoupnou), značky a cedule, přechody pro chodce,
// zastávky trolejbusu a trolejové vedení. Zlín je trolejbusové město, na Jižní svahy jezdí trolejbusy z centra.

const LAMPS = [];
const LAMP_LIGHT = new THREE.MeshLambertMaterial({ color: 0xe4d8b8, emissive: 0xffd58a, emissiveIntensity: 0.05 });   // rozsvěcí je weather.js
const LAMP_HALO = new THREE.SpriteMaterial({ color: 0xffd9a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, visible: false });
const POLE_OFF = 5.95;   // sloupy stojí až za chodníkem, chodník zůstává průjezdný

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

// Lampa na místě (x, z), (dx, dz) míří nad silnici. globe = nízká lampa s mléčnou koulí, jinak výložník; k = výška proti běžné lampě.
let lampParts = null;
function addLamp(scene, x, z, dx, dz, globe, k) {
  if (!lampParts) {
    const pole = new THREE.MeshPhongMaterial({ color: 0x6c7075, shininess: 30 });
    const part = function (geo, y, z) { const m = new THREE.Mesh(geo, pole); m.position.set(0, y, z); m.updateMatrixWorld(true); return m; };
    LAMP_HALO.map = makeGlowTexture();
    lampParts = {
      pole: pole, housing: new THREE.MeshPhongMaterial({ color: 0x4a4d52, shininess: 40 }),
      mast: mergeMeshes([part(new THREE.CylinderGeometry(0.07, 0.11, 6.4, 8), 3.2, 0), part(new THREE.CylinderGeometry(0.18, 0.22, 0.28, 8), 0.14, 0), part(new THREE.BoxGeometry(0.09, 0.09, 2.5), 6.35, 1.25)]).geometry,
      low: mergeMeshes([part(new THREE.CylinderGeometry(0.05, 0.075, 4.1, 8), 2.05, 0), part(new THREE.CylinderGeometry(0.12, 0.15, 0.7, 8), 0.35, 0), part(new THREE.CylinderGeometry(0.13, 0.08, 0.12, 10), 4.12, 0)]).geometry
    };
  }
  const P = lampParts, g = new THREE.Group(), toward = new THREE.Group();   // výložník se svítidlem míří nad silnici
  g.position.set(x, heightAt(x, z), z);
  toward.rotation.y = Math.atan2(dx, dz);
  if (k) toward.scale.setScalar(k);
  const mast = new THREE.Mesh(globe ? P.low : P.mast, P.pole);
  mast.castShadow = true;
  const lamp = new THREE.Mesh(globe ? new THREE.SphereGeometry(0.27, 12, 5, 0, 6.2832, 0, 1.25) : new THREE.BoxGeometry(0.5, 0.14, 0.95), P.housing);
  const bulb = new THREE.Mesh(globe ? new THREE.SphereGeometry(0.25, 14, 10) : new THREE.BoxGeometry(0.4, 0.04, 0.75), LAMP_LIGHT);
  const halo = new THREE.Sprite(LAMP_HALO), off = globe ? 0 : 2.4;
  lamp.position.set(0, globe ? 4.42 : 6.3, off);
  bulb.position.set(0, globe ? 4.4 : 6.22, off);
  halo.position.set(0, globe ? 4.4 : 6.12, off);
  halo.scale.set(3.4, 3.4, 1);
  toward.add(mast, lamp, bulb, halo);
  g.add(toward);
  scene.add(g);
  const rec = { group: g, amp: 0, t: 0, dx: dz, dz: -dx };
  LAMPS.push(rec);
  OBSTACLES.push({ type: 'circle', x: x, z: z, r: 0.11, lamp: rec });
}

function buildLamps(scene) {
  const n = ROAD.length;
  for (let i = 10; i < n - 10; i += 34) {
    const f = roadFrame(i);
    const side = (i / 34) % 2 ? 1 : -1;
    addLamp(scene, f.x + f.px * side * POLE_OFF, f.z + f.pz * side * POLE_OFF, -f.px * side, -f.pz * side);
  }
}

// Značka nebo cedule na sloupku vedle silnice. off: vzdálenost od osy (kladně vpravo).
function addSign(scene, tex, w, h, idx, off, poleH) {
  const f = roadFrame(idx);
  off = Math.sign(off) * Math.max(POLE_OFF, Math.abs(off));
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
  return roadTurn(i - 10, i + 10) > 0 ? 'curveR' : 'curveL';
}

function buildZebra(scene, i0, mat) {
  const mesh = makeRibbonRange(i0, i0 + 4, -3.5, 3.5, 0.27, mat, 4.4);
  mesh.receiveShadow = false;
  scene.add(mesh);
}

// f a off: jiné místo než trať u vzorku idx (zastávka v ulici mimo závodní trasu, bez značek).
function buildBusStop(scene, idx, name, f, off) {
  const aside = !!f;
  f = f || roadFrame(idx);
  off = off || 7.4;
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
  if (aside) return;
  addSign(scene, makeRoadSignTexture('stop'), 0.9, 0.9, idx - 3, 5.6, 2.6);
  addSign(scene, makeStreetSignTexture(name, 'zastávka'), 1.5, 0.375, idx - 3, 5.6, 2.1);
}

// Trolejové vedení: sloupy s výložníkem nad osou silnice a dva dráty se zavěšením mezi sloupy.
// Bez dalších údajů vede nad závodní tratí. o = { poles: indexy sloupů, frame(i), off: vzdálenost sloupu, lanes: osy stop }.
function buildTrolleyWires(scene, o) {
  const pole = new THREE.MeshPhongMaterial({ color: 0x55595e, shininess: 25 });
  const n = ROAD.length;
  const frame = o ? o.frame : roadFrame, off = o ? o.off : POLE_OFF, lanes = o ? o.lanes : [0], reach = off + 0.15 - lanes[0];
  const poles = o ? o.poles : [];
  if (!o) for (let i = 27; i < n - 20; i += 34) poles.push(i);
  const verts = [];
  poles.forEach(function (i, k) {
    const f = frame(i);
    const x = f.x + f.px * off;
    const z = f.z + f.pz * off;
    const y = heightAt(x, z);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.15, 7.4, 8), pole);
    shaft.position.set(x, y + 3.7, z);
    shaft.castShadow = true;
    scene.add(shaft);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(o ? reach : 6.2, 0.09, 0.09), pole);
    arm.position.set(x - f.px * (o ? reach / 2 : 3.05), y + 6.5, z - f.pz * (o ? reach / 2 : 3.05));
    arm.rotation.y = Math.atan2(f.pz, -f.px);
    scene.add(arm);
    OBSTACLES.push({ type: 'circle', x: x, z: z, r: 0.15 });
    if (k < poles.length - 1) {
      const j = poles[k + 1];
      lanes.forEach(function (lane) { for (let side = -1; side <= 1; side += 2) {
        let prev = null;
        for (let s = i; s <= j; s += 3) {
          const t = (s - i) / (j - i);
          const sg = frame(s);
          const sag = 0.5 * Math.sin(Math.PI * t);
          const p = [sg.x + sg.px * (lane + side * 0.55 * (o ? 0.6 : 1)), sg.y + 6.5 - sag, sg.z + sg.pz * (lane + side * 0.55 * (o ? 0.6 : 1))];
          if (prev) verts.push(prev[0], prev[1], prev[2], p[0], p[1], p[2]);
          prev = p;
        }
      } });
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts), 3));
  scene.add(new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0x1e2124 })));
}

function buildStreetFurniture(scene) {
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
    color: new THREE.Color(0xc8401f).convertSRGBToLinear(),
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4
  });
  sharpBends().forEach(function (turn) {
    const i = turn.i;
    const at = Math.max(8, i - 20);
    for (let k = 0; k < 3; k++) {
      const mesh = makeRibbonRange(at + k * 4, at + k * 4 + 1, -2.55, 2.55, 0.27, mat, 1);
      mesh.receiveShadow = false;
      mesh.castShadow = false;
      mesh.renderOrder = 3;
      scene.add(mesh);
    }
  });
}

// Červeno-bílé krajnice v ostré zatáčce, na vnitřní straně. Souvislý pás sleduje oblouk, bez kolize.
function buildApexKerbs(scene) {
  const mat = new THREE.MeshLambertMaterial({
    map: makeKerbTexture(),
    side: THREE.DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -6,
    polygonOffsetUnits: -6
  });
  const n = ROAD.length;
  sharpBends().forEach(function (turn) {
    const i = turn.i;
    const left = turn.angle < 0;
    const h0 = left ? -3.42 : 2.42;
    const h1 = left ? -2.42 : 3.42;
    const i0 = Math.max(8, i - 16);
    const i1 = Math.min(n - 9, i + 18);
    const mesh = makeRibbonRange(i0, i1, h0, h1, 0.245, mat, 1.15);
    mesh.receiveShadow = false;
    mesh.castShadow = false;
    mesh.renderOrder = 3;
    scene.add(mesh);
  });
}
