// Zlínské prvky: Centrální park s vodním biotopem (Jižní svahy), hobití domy (Jižní Chlum),
// Baťovy cihlové továrny s komínem a Baťovy domky. Stavby jsou stylizované, ne přesné kopie.

// Kvádr se stěnami z textury (modul bayW x floorH), opřený o terén, s kolizí.
function addTexturedBox(scene, cx, cz, tx, tz, W, D, H, wallMat, roofMat, bayW, floorH) {
  const px = -tz;
  const pz = tx;
  let lo = Infinity;
  let hi = -Infinity;
  [-W / 2, 0, W / 2].forEach(function (du) {
    [-D / 2, D / 2].forEach(function (dd) {
      const h = heightAt(cx + tx * du + px * dd, cz + tz * du + pz * dd);
      lo = Math.min(lo, h);
      hi = Math.max(hi, h);
    });
  });
  const bottom = lo - 0.6;
  const top = hi + H;
  const total = top - bottom;
  const geo = new THREE.BoxGeometry(W, total, D);
  const uv = geo.attributes.uv;
  for (let v = 0; v < uv.count; v++) {
    const face = Math.floor(v / 4);
    let su = 1;
    let sv = 1;
    if (face < 2) { su = D / bayW; sv = total / floorH; }
    else if (face >= 4) { su = W / bayW; sv = total / floorH; }
    uv.setXY(v, uv.getX(v) * su, uv.getY(v) * sv);
  }
  const mesh = new THREE.Mesh(geo, [wallMat, wallMat, roofMat, roofMat, wallMat, wallMat]);
  mesh.position.set(cx, (top + bottom) / 2, cz);
  mesh.rotation.y = Math.atan2(-tz, tx);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
  OBSTACLES.push({ type: 'box', cx: cx, cz: cz, ux: tx, uz: tz, hw: W / 2, hd: D / 2 });
  return { mesh: mesh, top: top };
}

function buildPark(scene) {
  const lvl = PARK.level;
  const stone = new THREE.MeshLambertMaterial({ map: makeStoneTexture() });
  const water = new THREE.MeshPhongMaterial({ color: 0x3b7d8a, specular: 0xbfd8e0, shininess: 140, transparent: true, opacity: 0.9 });
  const wood = new THREE.MeshLambertMaterial({ color: 0x8b6a47 });
  const darkWood = new THREE.MeshLambertMaterial({ color: 0x5f4630 });

  // gravelová stezka kolem biotopu
  const pathMat = new THREE.MeshLambertMaterial({ color: 0xcdbf9f, side: THREE.DoubleSide });
  const ring = new THREE.Mesh(new THREE.RingGeometry(23, 25.6, 56), pathMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(PARK.cx + PARK.tx * 2, lvl + 0.06, PARK.cz + PARK.tz * 2);
  ring.receiveShadow = true;
  scene.add(ring);

  PARK.ponds.forEach(function (p, pi) {
    const disc = new THREE.Mesh(new THREE.CircleGeometry(p.r, 48), water);
    disc.rotation.x = -Math.PI / 2;
    disc.position.set(p.x, lvl + 0.18, p.z);
    scene.add(disc);
  });

  // kamenné zídky na okraji (instance po obvodu, mimo druhé jezírko)
  const segGeo = new THREE.BoxGeometry(1.9, 0.55, 0.65);
  const segs = [];
  PARK.ponds.forEach(function (p, pi) {
    const other = PARK.ponds[1 - pi];
    const count = Math.round(p.r * 3.4);
    for (let k = 0; k < count; k++) {
      const a = (k / count) * Math.PI * 2;
      const x = p.x + Math.cos(a) * (p.r + 0.3);
      const z = p.z + Math.sin(a) * (p.r + 0.3);
      if (Math.hypot(x - other.x, z - other.z) < other.r + 0.9) continue;
      segs.push({ x: x, z: z, a: a });
    }
  });
  const wall = new THREE.InstancedMesh(segGeo, stone, segs.length);
  const m = new THREE.Matrix4();
  const q = new THREE.Quaternion();
  const pos = new THREE.Vector3();
  const sc = new THREE.Vector3(1, 1, 1);
  const up = new THREE.Vector3(0, 1, 0);
  segs.forEach(function (s, i) {
    q.setFromAxisAngle(up, -s.a + Math.PI / 2);
    pos.set(s.x, lvl + 0.27, s.z);
    m.compose(pos, q, sc);
    wall.setMatrixAt(i, m);
    const ang = -s.a + Math.PI / 2;
    OBSTACLES.push({ type: 'box', cx: s.x, cz: s.z, ux: Math.cos(ang), uz: -Math.sin(ang), hw: 0.95, hd: 0.325 });
  });
  wall.castShadow = true;
  wall.receiveShadow = true;
  wall.frustumCulled = false;
  wall.instanceMatrix.needsUpdate = true;
  scene.add(wall);

  // rákos a vodní rostliny uvnitř jezírek
  const rnd = seededRandom(818);
  const reeds = new THREE.InstancedMesh(new THREE.ConeGeometry(0.07, 1.6, 4), new THREE.MeshLambertMaterial({ color: 0x7c8a3c }), 90);
  let placed = 0;
  for (let k = 0; k < 400 && placed < 90; k++) {
    const p = PARK.ponds[rnd() < 0.6 ? 0 : 1];
    const a = rnd() * Math.PI * 2;
    const r = p.r - 1.1 - rnd() * 1.2;
    const x = p.x + Math.cos(a) * r;
    const z = p.z + Math.sin(a) * r;
    const other = PARK.ponds[p === PARK.ponds[0] ? 1 : 0];
    if (Math.hypot(x - other.x, z - other.z) < other.r - 0.5) continue;
    q.setFromAxisAngle(up, rnd() * 3);
    pos.set(x, lvl + 0.8, z);
    sc.set(1, 0.7 + rnd() * 0.7, 1);
    m.compose(pos, q, sc);
    reeds.setMatrixAt(placed++, m);
  }
  reeds.count = placed;
  reeds.frustumCulled = false;
  reeds.instanceMatrix.needsUpdate = true;
  scene.add(reeds);

  // vyhlídková lávka přes užší část jezírka
  const A = PARK.ponds[0];
  const B = PARK.ponds[1];
  const mx = (A.x + B.x) / 2;
  const mz = (A.z + B.z) / 2;
  const ang = Math.atan2(B.z - A.z, B.x - A.x);
  const bridge = new THREE.Group();
  bridge.position.set(mx, lvl + 0.55, mz);
  bridge.rotation.y = -ang + Math.PI / 2;
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.14, 15), wood);
  deck.castShadow = true;
  bridge.add(deck);
  [-0.78, 0.78].forEach(function (x) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 15), darkWood);
    rail.position.set(x, 0.95, 0);
    bridge.add(rail);
    for (let z = -7; z <= 7; z += 3.5) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.95, 0.08), darkWood);
      post.position.set(x, 0.47, z);
      bridge.add(post);
    }
  });
  scene.add(bridge);

  // dřevěná lehátka kolem
  [0.3, 1.5, 2.6, 4.2, 5.4].forEach(function (a) {
    const r = 18.5;
    const x = PARK.cx + Math.cos(a) * r + PARK.tx * 3;
    const z = PARK.cz + Math.sin(a) * r + PARK.tz * 3;
    if (Math.hypot(x - A.x, z - A.z) < A.r + 2 || Math.hypot(x - B.x, z - B.z) < B.r + 2) return;
    const lounger = new THREE.Mesh(new THREE.BoxGeometry(0.8, 0.35, 1.9), wood);
    lounger.position.set(x, lvl + 0.2, z);
    lounger.rotation.y = a;
    lounger.castShadow = true;
    scene.add(lounger);
  });

  // lanová pyramida na dětském hřišti
  const gx = PARK.cx - PARK.tx * 6 + PARK.tz * 26;
  const gz = PARK.cz - PARK.tz * 6 - PARK.tx * 26;
  const gy = heightAt(gx, gz);
  const pyr = new THREE.Group();
  pyr.position.set(gx, gy, gz);
  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 6, 8), new THREE.MeshLambertMaterial({ color: 0xc8c3b0 }));
  mast.position.y = 3;
  pyr.add(mast);
  const ropeVerts = [];
  const N = 8;
  for (let k = 0; k < N; k++) {
    const a = (k / N) * Math.PI * 2;
    const bx = Math.cos(a) * 4.2;
    const bz = Math.sin(a) * 4.2;
    ropeVerts.push(0, 6, 0, bx, 0.1, bz);
    const a2 = ((k + 1) / N) * Math.PI * 2;
    for (let lv = 1; lv <= 3; lv++) {
      const t = lv / 4;
      ropeVerts.push(bx * t, 6 - 5.9 * t, bz * t, Math.cos(a2) * 4.2 * t, 6 - 5.9 * t, Math.sin(a2) * 4.2 * t);
    }
  }
  const rg = new THREE.BufferGeometry();
  rg.setAttribute('position', new THREE.BufferAttribute(new Float32Array(ropeVerts), 3));
  pyr.add(new THREE.LineSegments(rg, new THREE.LineBasicMaterial({ color: 0xd2552e })));
  scene.add(pyr);
  OBSTACLES.push({ type: 'circle', x: gx, z: gz, r: 0.14 });

  // břízy a javory v parku
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.14, 0.2, 5, 6), new THREE.MeshLambertMaterial({ color: 0xe6e2d6 }), 26);
  const crowns = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 9, 7), new THREE.MeshLambertMaterial({ map: makeLeafTexture(96) }), 26);
  let tn = 0;
  for (let k = 0; k < 200 && tn < 26; k++) {
    const a = rnd() * Math.PI * 2;
    const r = 27 + rnd() * 11;
    const x = PARK.cx + Math.cos(a) * r;
    const z = PARK.cz + Math.sin(a) * r;
    if (roadDistAt(x, z) < 11) continue;
    const y = heightAt(x, z);
    const s = 0.9 + rnd() * 0.5;
    q.setFromAxisAngle(up, rnd() * 3);
    sc.set(s, s, s);
    pos.set(x, y + 2.5 * s, z);
    m.compose(pos, q, sc);
    trunks.setMatrixAt(tn, m);
    sc.set(2.6 * s, 2.3 * s, 2.6 * s);
    pos.set(x, y + 6 * s, z);
    m.compose(pos, q, sc);
    crowns.setMatrixAt(tn, m);
    OBSTACLES.push({ type: 'circle', x: x, z: z, r: 0.2 * s });
    tn++;
  }
  trunks.count = tn;
  crowns.count = tn;
  [trunks, crowns].forEach(function (mesh) {
    mesh.castShadow = true;
    mesh.frustumCulled = false;
    mesh.instanceMatrix.needsUpdate = true;
    scene.add(mesh);
  });
}

// Hobití domy: zemí zakryté kopule s kulatými dveřmi a okny, zasazené do svahu nad silnicí.
function buildHobbitHouses(scene) {
  const grass = new THREE.MeshLambertMaterial({ color: 0x6f9a48 });
  const plaster = new THREE.MeshLambertMaterial({ color: 0xe4dcc4 });
  const doorMat = new THREE.MeshLambertMaterial({ color: 0x6b4423, side: THREE.DoubleSide });
  const glass = new THREE.MeshPhongMaterial({ color: 0x4d6b7a, shininess: 100, side: THREE.DoubleSide });
  const domeGeo = new THREE.SphereGeometry(1, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2);
  for (let k = 0; k < 5; k++) {
    const f = roadFrame(446 + k * 13);
    const dist = 26 + (k % 2) * 9;
    const x = f.x + f.px * dist;
    const z = f.z + f.pz * dist;
    if (roadDistAt(x, z) < 14) continue;
    const y = heightAt(x, z) - 0.2;
    const g = new THREE.Group();
    g.position.set(x, y, z);
    g.rotation.y = Math.atan2(-f.px, -f.pz);
    const dome = new THREE.Mesh(domeGeo, grass);
    dome.scale.set(5.6, 3.1, 4.8);
    dome.castShadow = true;
    g.add(dome);
    const face = new THREE.Mesh(new THREE.CircleGeometry(2.7, 24, 0, Math.PI), plaster);
    face.scale.set(1, 0.72, 1);
    face.position.set(0, 0, 4.2);
    g.add(face);
    const door = new THREE.Mesh(new THREE.CircleGeometry(0.85, 20), doorMat);
    door.position.set(0, 0.95, 4.23);
    g.add(door);
    [-1.5, 1.5].forEach(function (wx) {
      const win = new THREE.Mesh(new THREE.CircleGeometry(0.42, 16), glass);
      win.position.set(wx, 1.15, 4.23);
      g.add(win);
    });
    const chim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.32, 1.1, 8), new THREE.MeshLambertMaterial({ color: 0x8a8378 }));
    chim.position.set(1.4, 3.0, -0.5);
    g.add(chim);
    scene.add(g);
    const yaw = Math.atan2(-f.px, -f.pz);
    OBSTACLES.push({ type: 'box', cx: x, cz: z, ux: Math.cos(yaw), uz: -Math.sin(yaw), hw: 5.6, hd: 4.8 });
  }
}

// Baťovy továrny (železobetonový skelet 6,15 m s cihlovou výplní) a komín, řada Baťových domků.
function buildBataDistrict(scene, mats) {
  const factoryWall = new THREE.MeshLambertMaterial({ map: makeBataFactoryTexture() });
  const roofDark = new THREE.MeshLambertMaterial({ color: 0x5d5650 });
  [628, 664, 698].forEach(function (idx, k) {
    const f = roadFrame(idx);
    const W = 6.15 * (k === 1 ? 6 : 5);
    const D = 6.15 * 2;
    const floors = k === 1 ? 5 : 4;
    addTexturedBox(scene, f.x + f.px * 34, f.z + f.pz * 34, f.tx, f.tz, W, D, floors * 4.2, factoryWall, roofDark, 6.15, 4.2);
  });
  // komín
  const cf = roadFrame(648);
  const kx = cf.x + cf.px * 56;
  const kz = cf.z + cf.pz * 56;
  const chimney = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 2.1, 52, 14), new THREE.MeshLambertMaterial({ color: 0x8e4630 }));
  chimney.position.set(kx, heightAt(kx, kz) + 25, kz);
  chimney.castShadow = true;
  scene.add(chimney);
  const band = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 1.4, 1.2, 14), new THREE.MeshLambertMaterial({ color: 0xd9d3c4 }));
  band.position.set(kx, heightAt(kx, kz) + 50.5, kz);
  scene.add(band);
  OBSTACLES.push({ type: 'circle', x: kx, z: kz, r: 2.1 });

  // Baťovy domky: dvoupodlažní cihlové kostky s plochou střechou
  const houseWall = new THREE.MeshLambertMaterial({ map: makeBataHouseTexture() });
  const rnd = seededRandom(1936);
  for (let k = 0; k < 8; k++) {
    const idx = 584 + k * 12;
    const f = roadFrame(idx);
    const cx = f.x - f.px * 26;
    const cz = f.z - f.pz * 26;
    if (inBoxes(cx, cz, 5) || roadDistAt(cx, cz) < 12) continue;
    addTexturedBox(scene, cx, cz, f.tx, f.tz, 8 + (rnd() < 0.5 ? 0 : 0), 7.4, 6.4, houseWall, roofDark, 8, 6.4);
  }
}

function buildLandmarks(scene, mats) {
  buildBataDistrict(scene, mats);
  buildHobbitHouses(scene);
  buildPark(scene);
}
