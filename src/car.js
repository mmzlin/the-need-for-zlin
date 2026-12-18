// Model auta: zaoblená karoserie vytvořená proložením řady průřezů (superelipsy), prosklená kabina se střechou,
// kola s pneumatikou a ráfkem, světla, zrcátka, SPZ a interiér s volantem pro pohled z kabiny.
// Souřadnice: +z dopředu, +x vlevo, y nahoru; počátek leží v těžišti nad vozovkou.

function loftGeometry(stations, M, n) {
  const pos = [];
  const idx = [];
  stations.forEach(function (s) {
    const yc = (s.yb + s.yt) / 2;
    const hh = (s.yt - s.yb) / 2;
    for (let j = 0; j < M; j++) {
      const a = (j / M) * Math.PI * 2;
      const c = Math.cos(a);
      const si = Math.sin(a);
      const e = 2 / (s.n || n);
      pos.push(Math.sign(c) * Math.pow(Math.abs(c), e) * s.w, yc + Math.sign(si) * Math.pow(Math.abs(si), e) * hh, s.z);
    }
  });
  const S = stations.length;
  for (let i = 0; i < S - 1; i++) {
    for (let j = 0; j < M; j++) {
      const a = i * M + j;
      const b = i * M + (j + 1) % M;
      const c = (i + 1) * M + j;
      const d = (i + 1) * M + (j + 1) % M;
      idx.push(a, b, c, b, d, c);
    }
  }
  // čela: středový bod a vějíř
  [0, S - 1].forEach(function (si) {
    const s = stations[si];
    const ci = pos.length / 3;
    pos.push(0, (s.yb + s.yt) / 2, s.z);
    for (let j = 0; j < M; j++) {
      const a = si * M + j;
      const b = si * M + (j + 1) % M;
      if (si === 0) idx.push(ci, a, b);
      else idx.push(ci, b, a);
    }
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
  geo.setIndex(idx);
  // orientace ploch: normála první boční plochy musí mířit ven
  geo.computeVertexNormals();
  const nrm = geo.attributes.normal;
  const mid = Math.floor(S / 2) * M;
  const out = new THREE.Vector3(pos[mid * 3], pos[mid * 3 + 1] - (stations[Math.floor(S / 2)].yb + stations[Math.floor(S / 2)].yt) / 2, 0);
  const nv = new THREE.Vector3(nrm.getX(mid), nrm.getY(mid), nrm.getZ(mid));
  if (nv.dot(out) < 0) {
    const ia = geo.index.array;
    for (let k = 0; k < ia.length; k += 3) { const t = ia[k + 1]; ia[k + 1] = ia[k + 2]; ia[k + 2] = t; }
    geo.computeVertexNormals();
  }
  return geo;
}

// Rozdělí plochy kabiny na střechu (normála míří nahoru) a sklo.
function splitRoof(geo) {
  const ia = geo.index.array;
  const nrm = geo.attributes.normal;
  const roof = [];
  const glass = [];
  for (let k = 0; k < ia.length; k += 3) {
    const ny = (nrm.getY(ia[k]) + nrm.getY(ia[k + 1]) + nrm.getY(ia[k + 2])) / 3;
    (ny > 0.78 ? roof : glass).push(ia[k], ia[k + 1], ia[k + 2]);
  }
  geo.setIndex(glass.concat(roof));
  geo.clearGroups();
  geo.addGroup(0, glass.length, 0);
  geo.addGroup(glass.length, roof.length, 1);
  return geo;
}

function makeCar(envMap) {
  const env = envMap || null;
  const root = new THREE.Group();
  root.rotation.order = 'YXZ';
  const paint = new THREE.MeshPhysicalMaterial({
    color: 0xff3a32, metalness: 0.06, roughness: 0.42,
    clearcoat: 0.7, clearcoatRoughness: 0.24,
    envMap: env, envMapIntensity: 0.4, side: THREE.DoubleSide
  });
  const glass = new THREE.MeshStandardMaterial({
    color: 0x243844, metalness: 0.12, roughness: 0.08, envMap: env, envMapIntensity: 0.7
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1a1a1b, metalness: 0, roughness: 0.94 });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0x9aa1a8, metalness: 0.42, roughness: 0.38, envMap: env, envMapIntensity: 0.45
  });
  const trim = new THREE.MeshStandardMaterial({ color: 0x1c1e20, metalness: 0.04, roughness: 0.62 });
  const headMat = new THREE.MeshStandardMaterial({
    color: 0xfff1c4, emissive: 0xffe7a8, emissiveIntensity: 1.35, metalness: 0.05, roughness: 0.22
  });
  const tailMat = new THREE.MeshStandardMaterial({
    color: 0x8a1212, emissive: 0x3a0606, emissiveIntensity: 1, metalness: 0.15, roughness: 0.38
  });

  const bodyGeo = loftGeometry([
    { z: -2.10, w: 0.56, yb: 0.50, yt: 0.72 },
    { z: -2.03, w: 0.76, yb: 0.34, yt: 0.88 },
    { z: -1.80, w: 0.86, yb: 0.27, yt: 0.99 },
    { z: -1.20, w: 0.90, yb: 0.25, yt: 1.01 },
    { z: 0.00, w: 0.91, yb: 0.24, yt: 0.99 },
    { z: 1.00, w: 0.90, yb: 0.24, yt: 0.95 },
    { z: 1.60, w: 0.88, yb: 0.25, yt: 0.82 },
    { z: 1.95, w: 0.80, yb: 0.29, yt: 0.67 },
    { z: 2.10, w: 0.62, yb: 0.37, yt: 0.54 }
  ], 28, 5.4);
  // plastičtější tvar: tmavší spodek karoserie (stín od vozovky) a jemně ztmavená čela
  const bp = bodyGeo.attributes.position, cols = new Float32Array(bp.count * 3);
  for (let vi = 0; vi < bp.count; vi++) {
    const t = Math.min(1, Math.max(0, (bp.getY(vi) - 0.24) / 0.5));
    const sm = t * t * (3 - 2 * t);
    const end = Math.min(1, Math.abs(bp.getZ(vi)) / 2.1);
    const f = (0.74 + 0.26 * sm) * (1 - 0.08 * end * end);
    cols[vi * 3] = cols[vi * 3 + 1] = cols[vi * 3 + 2] = f;
  }
  bodyGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const bodyPaint = paint.clone();
  bodyPaint.vertexColors = true;
  const body = new THREE.Mesh(bodyGeo, bodyPaint);
  body.castShadow = true;
  root.add(body);

  const cabinGeo = splitRoof(loftGeometry([
    { z: -1.34, w: 0.60, yb: 0.96, yt: 1.04 },
    { z: -1.16, w: 0.70, yb: 0.96, yt: 1.29 },
    { z: -0.85, w: 0.745, yb: 0.97, yt: 1.44 },
    { z: -0.20, w: 0.75, yb: 0.97, yt: 1.47 },
    { z: 0.35, w: 0.74, yb: 0.97, yt: 1.45 },
    { z: 0.70, w: 0.71, yb: 0.96, yt: 1.29 },
    { z: 1.00, w: 0.62, yb: 0.95, yt: 1.01 }
  ], 24, 2.8));
  const cabin = new THREE.Mesh(cabinGeo, [glass, paint]);
  cabin.castShadow = true;
  root.add(cabin);

  // světla, mřížka, spodní lišta nárazníku
  [-1, 1].forEach(function (s) {
    const h = new THREE.Mesh(new THREE.SphereGeometry(1, 12, 8), headMat);
    h.scale.set(0.16, 0.055, 0.12);
    h.position.set(s * 0.56, 0.615, 1.97);
    h.rotation.y = s * 0.35;
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.1, 0.06), tailMat);
    t.position.set(s * 0.58, 0.86, -2.04);
    t.rotation.y = s * 0.12;
    root.add(h, t);
    const mirror = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 8), paint);
    mirror.scale.set(0.09, 0.075, 0.13);
    mirror.position.set(s * 0.93, 1.03, 0.52);
    root.add(mirror);
  });
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.15, 0.05), trim);
  grille.position.set(0, 0.52, 2.08);
  const intake = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.1, 0.06), trim);
  intake.position.set(0, 0.36, 2.06);
  const lipRear = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 0.06), trim);
  lipRear.position.set(0, 0.4, -2.04);
  root.add(grille, intake, lipRear);
  const plateF = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.125), new THREE.MeshLambertMaterial({ map: makePlateTexture('1Z2 3456') }));
  plateF.position.set(0, 0.46, 2.13);
  const plateR = plateF.clone();
  plateR.position.set(0, 0.62, -2.13);
  plateR.rotation.y = Math.PI;
  root.add(plateF, plateR);
  const chrome = new THREE.MeshStandardMaterial({ color: 0xd5d8dc, metalness: 0.55, roughness: 0.28, envMap: env, envMapIntensity: 0.55 });
  const dark = new THREE.MeshBasicMaterial({ color: 0x050505 });
  [-1, 1].forEach(function (s) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.14, 14, 1, true), chrome);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(s * 0.46, 0.37, -2.13);
    const inner = new THREE.Mesh(new THREE.CircleGeometry(0.045, 14), dark);
    inner.rotation.y = Math.PI;
    inner.position.set(s * 0.46, 0.37, -2.06);
    root.add(pipe, inner);
  });
  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.05, 0.22), trim);
  diffuser.position.set(0, 0.3, -2.0);
  const spoiler = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.035, 0.16), paint);
  spoiler.position.set(0, 1.02, -1.86);
  spoiler.rotation.x = 0.12;
  root.add(diffuser, spoiler);

  // boční detaily: spáry dveří, kliky, prahy, kryt palivové nádrže, boční odrazky, mlhovky a denní svícení
  const lineMat = new THREE.MeshBasicMaterial({ color: 0x4a0a0e });
  const handleMat = new THREE.MeshPhongMaterial({ color: 0x2a2c2f, specular: 0xaaaaaa, shininess: 80 });
  [-1, 1].forEach(function (s) {
    const x = s * 0.916;
    [-0.78, 0.5, 1.02].forEach(function (z) {
      const ln = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.5, 0.01), lineMat);
      ln.position.set(x, 0.62, z);
      root.add(ln);
    });
    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.05, 1.7), trim);
    sill.position.set(s * 0.915, 0.31, 0.12);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.035, 0.17), handleMat);
    handle.position.set(s * 0.925, 0.78, 0.2);
    const fuel = new THREE.Mesh(new THREE.CircleGeometry(0.08, 12), handleMat);
    fuel.rotation.y = s * Math.PI / 2;
    fuel.position.set(s * 0.918, 0.82, -1.3);
    const marker = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.03, 0.07), new THREE.MeshBasicMaterial({ color: 0xffa21a }));
    marker.position.set(s * 0.905, 0.6, 1.7);
    root.add(sill, handle, fuel, marker);
    const fog = new THREE.Mesh(new THREE.CircleGeometry(0.055, 12), new THREE.MeshPhongMaterial({ color: 0xfff6dc, emissive: 0x403418 }));
    fog.position.set(s * 0.58, 0.38, 2.075);
    fog.rotation.y = s * -0.1;
    const drl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.018, 0.02), new THREE.MeshBasicMaterial({ color: 0xe8f4ff }));
    drl.position.set(s * 0.58, 0.5, 2.0);
    drl.rotation.y = s * 0.35;
    root.add(fog, drl);
  });
  // blatníky: tmavé nadkolí s lemem v barvě karoserie, sloupky a pás oken, stopky zrcátek
  const archMat = new THREE.MeshBasicMaterial({ color: 0x050506 });
  [[1.15], [-1.45]].forEach(function (zz) {
    [-1, 1].forEach(function (s) {
      const arch = new THREE.Mesh(new THREE.CircleGeometry(0.385, 24, 0, Math.PI), archMat);
      arch.rotation.y = s * Math.PI / 2;
      arch.position.set(s * 0.872, 0.325, zz[0]);
      const lip = new THREE.Mesh(new THREE.TorusGeometry(0.4, 0.024, 6, 28, Math.PI), paint);
      lip.rotation.y = s * Math.PI / 2;
      lip.position.set(s * 0.872, 0.325, zz[0]);
      root.add(arch, lip);
    });
  });
  [-1, 1].forEach(function (s) {
    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.022, 2.05), trim);
    belt.position.set(s * 0.748, 0.975, -0.14);
    const bp = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.44, 0.06), trim);
    bp.position.set(s * 0.752, 1.2, -0.3);
    const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.025, 0.04), trim);
    stalk.position.set(s * 0.9, 1.0, 0.52);
    root.add(belt);
  });
  // přední splitter
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.025, 0.09), trim);
  splitter.position.set(0, 0.27, 2.05);
  root.add(splitter);

  // stěrače a anténa
  const wiperMat = new THREE.MeshBasicMaterial({ color: 0x0a0a0b });
  [0.22, 0.52].forEach(function (x) {
    const w = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.012, 0.014), wiperMat);
    w.position.set(x, 1.0, 1.01);
    w.rotation.y = 0.08;
    root.add(w);
  });
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.28, 5), wiperMat);
  ant.position.set(-0.3, 1.58, -0.9);
  root.add(ant);
  // znak výrobce na kapotě a víku
  const badge = new THREE.Mesh(new THREE.CircleGeometry(0.045, 14), chrome);
  badge.rotation.x = -Math.PI / 2;
  badge.position.set(0, 0.945, 1.3);
  const badgeR = badge.clone();
  badgeR.rotation.set(0.4, Math.PI, 0);
  badgeR.position.set(0, 0.9, -2.02);
  root.add(badge, badgeR);

  // záď, jak ji vidí kamera za autem: panel mezi výfuky, couvací světla, odrazky a třetí brzda
  const valance = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.06), paint);
  valance.position.set(0, 0.4, -2.06);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.22, 0.04), paint);
  deck.position.set(0, 0.74, -2.02);
  root.add(valance, deck);
  const reverseMat = new THREE.MeshStandardMaterial({
    color: 0xf4f1ea, emissive: 0xc8c2b4, emissiveIntensity: 0.35, roughness: 0.4
  });
  const reflectorMat = new THREE.MeshStandardMaterial({
    color: 0xffb15a, emissive: 0x8a3d12, emissiveIntensity: 0.4, roughness: 0.45
  });
  [-1, 1].forEach(function (s) {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.04), trim);
    housing.position.set(s * 0.58, 0.86, -2.01);
    const rev = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.055, 0.025), reverseMat);
    rev.position.set(s * 0.22, 0.7, -2.05);
    const ref = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.045, 0.02), reflectorMat);
    ref.position.set(s * 0.78, 0.52, -2.03);
    root.add(housing, rev, ref);
  });
  const chmsl = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.045, 0.02), tailMat);
  chmsl.position.set(0, 1.0, -1.95);
  root.add(chmsl);
  [-0.42, 0.42].forEach(function (x) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.1, 0.07), paint);
    leg.position.set(x, 0.96, -1.8);
    root.add(leg);
  });
  [-0.22, 0, 0.22].forEach(function (x) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.07, 0.16), trim);
    fin.position.set(x, 0.3, -1.96);
    root.add(fin);
  });

  // zadní okno: rám, vyhřívání a stěrač
  const rearWin = new THREE.Group();
  rearWin.position.set(0, 1.17, -1.15);
  rearWin.rotation.x = -0.62;
  const win = new THREE.Mesh(new THREE.PlaneGeometry(0.72, 0.32), glass);
  rearWin.add(win);
  [[0.78, 0.018, 0, 0.155], [0.018, 0.32, -0.37, 0], [0.018, 0.32, 0.37, 0], [0.78, 0.018, 0, -0.155]].forEach(function (b) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(b[0], b[1], 0.01), trim);
    bar.position.set(b[2], b[3], -0.006);
    rearWin.add(bar);
  });
  for (let i = 0; i < 4; i++) {
    const heat = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.004, 0.003), wiperMat);
    heat.position.set(0, -0.08 + i * 0.055, 0.008);
    rearWin.add(heat);
  }
  const rwiper = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.012, 0.008), wiperMat);
  rwiper.position.set(0.06, -0.14, 0.012);
  rwiper.rotation.z = 0.35;
  rearWin.add(rwiper);
  root.add(rearWin);
  const shut = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.012, 0.012), lineMat);
  shut.position.set(0, 0.98, -1.55);
  root.add(shut);

  // sklo zrcátka
  [-1, 1].forEach(function (s) {
    const mg = new THREE.Mesh(new THREE.PlaneGeometry(0.07, 0.045), dark);
    mg.position.set(s * 0.955, 1.03, 0.52);
    mg.rotation.y = s * Math.PI / 2;
    root.add(mg);
  });

  // kola: pneumatika s oblým bokem, ráfek s pěti paprsky
  const tireGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.2, -0.1), new THREE.Vector2(0.29, -0.105), new THREE.Vector2(0.318, -0.07),
    new THREE.Vector2(0.322, 0), new THREE.Vector2(0.318, 0.07), new THREE.Vector2(0.29, 0.105), new THREE.Vector2(0.2, 0.1)
  ], 24);
  tireGeo.rotateZ(Math.PI / 2);
  const wheels = [];
  [[1, 1.15, true], [-1, 1.15, true], [1, -1.45, false], [-1, -1.45, false]].forEach(function (w) {
    const pivot = new THREE.Group();
    pivot.position.set(w[0] * 0.80, 0.322, w[1]);
    const spin = new THREE.Group();
    pivot.add(spin);
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.castShadow = true;
    spin.add(tire);
    const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.215, 0.215, 0.03, 20), rimMat);
    disc.rotation.z = Math.PI / 2;
    disc.position.x = w[0] * 0.085;
    spin.add(disc);
    for (let k = 0; k < 5; k++) {
      const holder = new THREE.Group();
      const sp = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.2, 0.05), rimMat);
      sp.position.y = 0.1;
      holder.add(sp);
      holder.rotation.x = (k / 5) * Math.PI * 2;
      holder.position.x = w[0] * 0.1;
      spin.add(holder);
    }
    const disc2 = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.022, 20), new THREE.MeshPhongMaterial({ color: 0x6d7074, shininess: 60 }));
    disc2.rotation.z = Math.PI / 2;
    disc2.position.x = w[0] * 0.04;
    spin.add(disc2);
    for (let k = 0; k < 5; k++) {
      const nut = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.02, 6), trim);
      nut.rotation.z = Math.PI / 2;
      const an = (k / 5) * Math.PI * 2;
      nut.position.set(w[0] * 0.112, Math.cos(an) * 0.06, Math.sin(an) * 0.06);
      spin.add(nut);
    }
    const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.13, 0.07), new THREE.MeshPhongMaterial({ color: 0xc8161d, shininess: 70 }));
    caliper.position.set(w[0] * 0.07, 0.11, w[1] > 0 ? 0.13 : -0.13);
    pivot.add(caliper);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 10), trim);
    cap.rotation.z = Math.PI / 2;
    cap.position.x = w[0] * 0.105;
    const capFace = new THREE.Mesh(new THREE.CircleGeometry(0.028, 12), paint);
    capFace.rotation.y = w[0] > 0 ? Math.PI / 2 : -Math.PI / 2;
    capFace.position.x = w[0] * 0.128;
    const stripe = new THREE.Mesh(new THREE.TorusGeometry(0.3, 0.007, 5, 18), new THREE.MeshBasicMaterial({ color: 0xe6e1d6 }));
    stripe.rotation.y = Math.PI / 2;
    stripe.position.x = w[0] * 0.07;
    spin.add(cap, capFace, stripe);
    root.add(pivot);
    wheels.push({ pivot: pivot, spin: spin, front: w[2] });
  });

  // interiér viditelný jen z kabiny: palubní deska a volant na levé straně (řidič vlevo)
  const cockpit = new THREE.Group();
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.22, 0.45), trim);
  dash.position.set(0, 0.96, 0.78);
  const wheelGroup = new THREE.Group();
  wheelGroup.position.set(0.36, 1.0, 0.52);
  wheelGroup.rotation.x = -1.05;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.022, 8, 24), trim);
  const hubBar = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.025, 0.02), trim);
  wheelGroup.add(ring, hubBar);
  cockpit.add(dash, wheelGroup);
  // analogové přístroje: otáčkoměr a rychloměr (viditelné v pohledu z kabiny)
  function dialTexture(kind) {
    const S = 256, cv = document.createElement('canvas');
    cv.width = cv.height = S;
    const g = cv.getContext('2d');
    const cx = S / 2, cy = S / 2;
    const A0 = 225 * Math.PI / 180, SW = 270 * Math.PI / 180;
    const max = kind === 'speed' ? 140 : 8;
    const ang = function (v) { return A0 - (v / max) * SW; };
    g.fillStyle = '#9a9ea3'; g.beginPath(); g.arc(cx, cy, 126, 0, 7); g.fill();
    g.fillStyle = '#26282b'; g.beginPath(); g.arc(cx, cy, 118, 0, 7); g.fill();
    g.fillStyle = '#0b0c0e'; g.beginPath(); g.arc(cx, cy, 112, 0, 7); g.fill();
    if (kind === 'tach') {
      g.strokeStyle = '#d6232b'; g.lineWidth = 9; g.beginPath();
      g.arc(cx, cy, 100, -ang(8), -ang(6.8)); g.stroke();
    }
    const majorStep = kind === 'speed' ? 20 : 1, minorStep = kind === 'speed' ? 10 : 0.5;
    for (let v = 0; v <= max + 0.001; v += minorStep) {
      const major = Math.abs(v / majorStep - Math.round(v / majorStep)) < 1e-6;
      const a = ang(v), c0 = Math.cos(a), s0 = -Math.sin(a);
      const r1 = 108, r2 = major ? 88 : 98;
      g.strokeStyle = (kind === 'tach' && v >= 6.8) ? '#ff5a4d' : '#f2f2ee';
      g.lineWidth = major ? 4 : 2;
      g.beginPath(); g.moveTo(cx + c0 * r1, cy + s0 * r1); g.lineTo(cx + c0 * r2, cy + s0 * r2); g.stroke();
      if (major) {
        g.fillStyle = '#f2f2ee'; g.font = 'bold 22px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(String(Math.round(v)), cx + c0 * 66, cy + s0 * 66);
      }
    }
    g.fillStyle = '#ffb347'; g.font = 'bold 17px Arial, sans-serif'; g.textAlign = 'center';
    g.fillText(kind === 'speed' ? 'km/h' : 'x1000 /min', cx, cy + 46);
    const t = new THREE.CanvasTexture(cv);
    t.encoding = THREE.sRGBEncoding;
    t.anisotropy = 4;
    return t;
  }
  function makeGauge(kind, x) {
    const grp = new THREE.Group();
    grp.position.set(x, 1.19, 0.76);
    grp.scale.setScalar(0.85);
    const face = new THREE.Mesh(new THREE.CircleGeometry(0.1, 40), new THREE.MeshBasicMaterial({ map: dialTexture(kind) }));
    grp.add(face);
    const needle = new THREE.Group();
    const sh = new THREE.Shape();
    sh.moveTo(-0.004, -0.018); sh.lineTo(0.004, -0.018); sh.lineTo(0.0018, 0.082); sh.lineTo(-0.0018, 0.082); sh.closePath();
    const nm = new THREE.Mesh(new THREE.ShapeGeometry(sh), new THREE.MeshBasicMaterial({ color: 0xff3b2a }));
    nm.position.z = 0.003;
    const hub = new THREE.Mesh(new THREE.CircleGeometry(0.011, 14), new THREE.MeshBasicMaterial({ color: 0x1a1b1d }));
    hub.position.z = 0.005;
    needle.add(nm, hub);
    grp.add(needle);
    grp.lookAt(0.36, 1.2, 0.15);
    cockpit.add(grp);
    return { needle: needle, kind: kind };
  }
  const gauges = { tach: makeGauge('tach', 0.475), speed: makeGauge('speed', 0.245) };

  cockpit.visible = false;
  root.add(cockpit);

  // renderer vystupuje v sRGB, barvy materiálů zadané v sRGB je proto nutné převést na lineární
  const seen = new Set();
  root.traverse(function (o) {
    if (!o.isMesh) return;
    (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) {
      if (seen.has(m) || m.map) return;
      seen.add(m);
      m.color.convertSRGBToLinear();
      if (m.emissive) m.emissive.convertSRGBToLinear();
    });
  });
  return {
    root: root, cabin: cabin, roof: new THREE.Group(), wheels: wheels, tailMats: [tailMat],
    cockpit: cockpit, steerWheel: wheelGroup, gauges: gauges,
    exhaust: [{ x: -0.46, y: 0.37, z: -2.18 }, { x: 0.46, y: 0.37, z: -2.18 }]
  };
}
