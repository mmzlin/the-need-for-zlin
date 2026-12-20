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

function buildPark(scene, mats) {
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

  // lekníny na hladině
  const lily = new THREE.InstancedMesh(new THREE.CircleGeometry(0.38, 10), new THREE.MeshLambertMaterial({ color: 0x3f7a3a, side: THREE.DoubleSide }), 28);
  let ln = 0;
  PARK.ponds.forEach(function (p) {
    for (let k = 0; k < 14 && ln < 28; k++) {
      const a = rnd() * Math.PI * 2;
      const r = rnd() * (p.r - 2.2);
      q.setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2);
      pos.set(p.x + Math.cos(a) * r, lvl + 0.2, p.z + Math.sin(a) * r);
      sc.set(0.7 + rnd() * 0.6, 0.7 + rnd() * 0.6, 1);
      m.compose(pos, q, sc);
      lily.setMatrixAt(ln++, m);
    }
  });
  lily.count = ln;
  lily.frustumCulled = false;
  lily.instanceMatrix.needsUpdate = true;
  scene.add(lily);

  // lavičky a koše kolem stezky
  const iron = new THREE.MeshLambertMaterial({ color: 0x3c4044 });
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + 0.2;
    const x = PARK.cx + PARK.tx * 2 + Math.cos(a) * 27.2;
    const z = PARK.cz + PARK.tz * 2 + Math.sin(a) * 27.2;
    if (roadDistAt(x, z) < 10) continue;
    const g = new THREE.Group();
    g.position.set(x, lvl, z);
    g.rotation.y = a + Math.PI / 2;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.07, 0.42), wood);
    seat.position.y = 0.42;
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.38, 0.06), wood);
    back.position.set(0, 0.66, -0.18);
    g.add(seat, back);
    scene.add(g);
    const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.55, 8), iron);
    bin.position.set(x + Math.cos(a) * 1.1, lvl + 0.28, z + Math.sin(a) * 1.1);
    scene.add(bin);
  }

  // květinové záhony u stezky
  const bedMat = new THREE.MeshLambertMaterial({ color: 0x6a4a32 });
  const bloomMat = new THREE.MeshLambertMaterial({ color: 0xc45a6a });
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + 0.5;
    const x = PARK.cx + PARK.tx * 2 + Math.cos(a) * 21.4;
    const z = PARK.cz + PARK.tz * 2 + Math.sin(a) * 21.4;
    const bed = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.4, 0.22, 10), bedMat);
    bed.position.set(x, lvl + 0.12, z);
    scene.add(bed);
    const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6), bloomMat);
    bloom.scale.set(1, 0.35, 1);
    bloom.position.set(x, lvl + 0.32, z);
    scene.add(bloom);
  }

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
  const birchMat = (mats && mats.birch) || new THREE.MeshLambertMaterial({ map: makeBirchTexture() });
  const leafMat = (mats && mats.leaves) || new THREE.MeshLambertMaterial({ map: makeLeafTexture(96) });
  const barkMat = (mats && mats.bark) || new THREE.MeshLambertMaterial({ map: makeBarkTexture() });
  const trunks = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.1, 0.18, 5.4, 10), birchMat, 26);
  const roots = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.24, 0.34, 0.24, 8), barkMat, 26);
  const branches = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.04, 0.07, 1, 6), barkMat, 78);
  const canopy = makeCanopyGeometry();
  const crowns = new THREE.InstancedMesh(canopy, leafMat, 26);
  const crownsB = new THREE.InstancedMesh(canopy, leafMat, 26);
  const crownsC = new THREE.InstancedMesh(canopy, leafMat, 52);
  const col = new THREE.Color();
  let tn = 0;
  for (let k = 0; k < 200 && tn < 26; k++) {
    const a = rnd() * Math.PI * 2;
    const r = 27 + rnd() * 11;
    const x = PARK.cx + Math.cos(a) * r;
    const z = PARK.cz + Math.sin(a) * r;
    if (roadDistAt(x, z) < 11) continue;
    const y = heightAt(x, z);
    const s = 0.9 + rnd() * 0.5;
    const rot = rnd() * 3;
    const tint = rnd();
    q.setFromAxisAngle(up, rot);
    sc.set(s, s, s);
    pos.set(x, y + 2.7 * s, z);
    m.compose(pos, q, sc);
    trunks.setMatrixAt(tn, m);
    pos.set(x, y + 0.1 * s, z);
    m.compose(pos, q, sc);
    roots.setMatrixAt(tn, m);
    for (let b = 0; b < 3; b++) {
      setBranchMatrix(m, x, y + 3.15 * s, z, rot + b * 2.1, 0.55, 1.45 * s, 1.3 * s);
      branches.setMatrixAt(tn * 3 + b, m);
    }
    sc.set(2.35 * s, 2.05 * s, 2.35 * s);
    pos.set(x, y + 6.05 * s, z);
    m.compose(pos, q, sc);
    crowns.setMatrixAt(tn, m);
    crowns.setColorAt(tn, col.setHSL(0.25 + tint * 0.05, 0.46, 0.32 + tint * 0.08));
    sc.set(1.35 * s, 1.1 * s, 1.35 * s);
    pos.set(x + Math.cos(rot) * 0.55 * s, y + 6.85 * s, z + Math.sin(rot) * 0.55 * s);
    m.compose(pos, q, sc);
    crownsB.setMatrixAt(tn, m);
    crownsB.setColorAt(tn, col.setHSL(0.23 + tint * 0.05, 0.48, 0.28 + tint * 0.08));
    for (let lobe = 0; lobe < 2; lobe++) {
      const la = rot + 1.1 + lobe * 2.2;
      sc.set(1.05 * s, 0.86 * s, 1.05 * s);
      pos.set(x + Math.cos(la) * 0.85 * s, y + 5.7 * s, z + Math.sin(la) * 0.85 * s);
      m.compose(pos, q, sc);
      crownsC.setMatrixAt(tn * 2 + lobe, m);
      crownsC.setColorAt(tn * 2 + lobe, col.setHSL(0.22 + tint * 0.04, 0.44, 0.26 + tint * 0.07));
    }
    OBSTACLES.push({ type: 'circle', x: x, z: z, r: 0.2 * s });
    tn++;
  }
  trunks.count = tn;
  roots.count = tn;
  branches.count = tn * 3;
  crowns.count = tn;
  crownsB.count = tn;
  crownsC.count = tn * 2;
  finishTreeMeshes(scene, [trunks, roots, branches, crowns, crownsB, crownsC]);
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
    const path = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.06, 3.4), new THREE.MeshLambertMaterial({ color: 0xb7a888 }));
    path.position.set(0, 0.04, 6.1);
    g.add(path);
    const fenceMat = new THREE.MeshLambertMaterial({ color: 0x6d5336 });
    [-2.4, 2.4].forEach(function (fx) {
      const post = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.7, 0.08), fenceMat);
      post.position.set(fx, 0.35, 6.4);
      g.add(post);
    });
    const rail = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.06, 0.06), fenceMat);
    rail.position.set(0, 0.55, 6.4);
    g.add(rail);
    const lantern = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.22, 0.16), new THREE.MeshLambertMaterial({ color: 0xe2c27a, emissive: 0x3a2a10 }));
    lantern.position.set(1.15, 1.55, 4.28);
    g.add(lantern);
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
    const built = addTexturedBox(scene, f.x + f.px * 34, f.z + f.pz * 34, f.tx, f.tz, W, D, floors * 4.2, factoryWall, roofDark, 6.15, 4.2);
    const face = 34 - D / 2 - 0.08;
    const dx = f.x + f.px * face;
    const dz = f.z + f.pz * face;
    const doorY = Math.max(heightAt(dx, dz), heightAt(dx - f.px * 1.6, dz - f.pz * 1.6)) + 1.4;
    const yaw = Math.atan2(-f.px, -f.pz);
    const dockMat = new THREE.MeshLambertMaterial({ color: 0x2a241e });
    dockMat.color.convertSRGBToLinear();
    const dock = new THREE.Mesh(new THREE.BoxGeometry(3.4, 2.7, 0.14), dockMat);
    dock.position.set(dx, doorY, dz);
    dock.rotation.y = yaw;
    scene.add(dock);
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.16, 0.16), new THREE.MeshLambertMaterial({ color: 0xd8b23a }));
    stripe.position.set(dx, doorY + 1.15, dz);
    stripe.rotation.y = yaw;
    scene.add(stripe);
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.1, 1.2), roofDark);
    canopy.position.set(dx - f.px * 0.55, doorY + 1.5, dz - f.pz * 0.55);
    canopy.rotation.y = yaw;
    scene.add(canopy);
    const ramp = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.18, 1.6), new THREE.MeshLambertMaterial({ color: 0x8d8880 }));
    ramp.position.set(dx - f.px * 0.9, heightAt(dx - f.px * 0.9, dz - f.pz * 0.9) + 0.12, dz - f.pz * 0.9);
    ramp.rotation.y = yaw;
    scene.add(ramp);
    const crateMat = new THREE.MeshLambertMaterial({ color: 0x8a6844 });
    crateMat.color.convertSRGBToLinear();
    [-2.4, 2.6].forEach(function (lat, ci) {
      const cx = dx - f.px * 2.2 + f.tx * lat;
      const cz = dz - f.pz * 2.2 + f.tz * lat;
      const crate = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.7, 0.7), crateMat);
      crate.position.set(cx, heightAt(cx, cz) + 0.35, cz);
      crate.rotation.y = yaw;
      scene.add(crate);
      if (ci === 0) {
        const crate2 = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.55, 0.6), crateMat);
        crate2.position.set(cx, heightAt(cx, cz) + 0.98, cz);
        crate2.rotation.y = yaw + 0.2;
        scene.add(crate2);
      }
    });
    built.mesh.userData.dock = true;
  });
  // potrubí mezi továrnami a vodojem u komína
  const pipeMat = new THREE.MeshLambertMaterial({ color: 0x6d675f });
  const up = new THREE.Vector3(0, 1, 0);
  [[628, 664], [664, 698]].forEach(function (pair) {
    const a = roadFrame(pair[0]);
    const b = roadFrame(pair[1]);
    const ax = a.x + a.px * 28, az = a.z + a.pz * 28;
    const bx = b.x + b.px * 28, bz = b.z + b.pz * 28;
    const len = Math.hypot(bx - ax, bz - az);
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, len, 8), pipeMat);
    pipe.position.set((ax + bx) / 2, (heightAt(ax, az) + heightAt(bx, bz)) / 2 + 3.4, (az + bz) / 2);
    pipe.quaternion.setFromUnitVectors(up, new THREE.Vector3(bx - ax, 0, bz - az).normalize());
    scene.add(pipe);
  });
  const cf = roadFrame(648);
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 3.2, 12), new THREE.MeshLambertMaterial({ color: 0x8a8478 }));
  const txw = cf.x + cf.px * 48;
  const tzw = cf.z + cf.pz * 48;
  tank.position.set(txw, heightAt(txw, tzw) + 7.2, tzw);
  tank.castShadow = true;
  scene.add(tank);
  [-1.4, 1.4].forEach(function (ox) {
    [-1.4, 1.4].forEach(function (oz) {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 5.6, 6), pipeMat);
      leg.position.set(txw + ox, heightAt(txw, tzw) + 2.8, tzw + oz);
      scene.add(leg);
    });
  });
  OBSTACLES.push({ type: 'circle', x: txw, z: tzw, r: 2.3 });
  // komín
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
    const house = addTexturedBox(scene, cx, cz, f.tx, f.tz, 8, 7.4, 6.4, houseWall, roofDark, 8, 6.4);
    const chim = new THREE.Mesh(new THREE.BoxGeometry(0.55, 1.3, 0.55), new THREE.MeshLambertMaterial({ color: 0x8d4d3a }));
    chim.position.set(cx + f.tx * 1.6, house.top + 0.65, cz + f.tz * 1.6);
    scene.add(chim);
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.05, 0.08), new THREE.MeshLambertMaterial({ color: 0x4a2e1c }));
    const faceX = cx + f.px * 3.75;
    const faceZ = cz + f.pz * 3.75;
    door.position.set(faceX, heightAt(faceX, faceZ) + 1.05, faceZ);
    door.rotation.y = Math.atan2(f.px, f.pz);
    scene.add(door);
  }
}

function buildLandmarks(scene, mats) {
  buildBataDistrict(scene, mats);
  buildHobbitHouses(scene);
  buildPark(scene, mats);
}
