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
    // vlastní obvod čela, aby se stínování boků nerozlilo do rovné plochy
    for (let j = 0; j < M; j++) { const q = (si * M + j) * 3; pos.push(pos[q], pos[q + 1], pos[q + 2]); }
    for (let j = 0; j < M; j++) {
      const a = ci + 1 + j;
      const b = ci + 1 + (j + 1) % M;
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

// Plynulý průřez karoserie v místě z: mezi zadanými průřezy vede hladká křivka bez překmitu.
function sectionAt(st, z) {
  let i = 0;
  while (i < st.length - 2 && st[i + 1].z < z) i++;
  const a = st[i], b = st[i + 1], h = b.z - a.z;
  const t = Math.min(1, Math.max(0, (z - a.z) / h));
  const out = { z: z };
  ['w', 'yb', 'yt'].forEach(function (k) {
    const d = (b[k] - a[k]) / h;
    const slope = function (m) {
      if (m === 0 || m === st.length - 1) return d;
      const l = (st[m][k] - st[m - 1][k]) / (st[m].z - st[m - 1].z);
      const r = (st[m + 1][k] - st[m][k]) / (st[m + 1].z - st[m].z);
      return l * r <= 0 ? 0 : 2 * l * r / (l + r);
    };
    const t2 = t * t, t3 = t2 * t;
    out[k] = (2 * t3 - 3 * t2 + 1) * a[k] + (t3 - 2 * t2 + t) * h * slope(i) +
      (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * h * slope(i + 1);
  });
  return out;
}

function smoothStations(st, step) {
  const out = [];
  for (let i = 0; i < st.length - 1; i++) {
    const n = Math.max(1, Math.ceil((st[i + 1].z - st[i].z) / step));
    for (let k = 0; k < n; k++) out.push(sectionAt(st, st[i].z + (st[i + 1].z - st[i].z) * k / n));
  }
  out.push(sectionAt(st, st[st.length - 1].z));
  return out;
}

// Poloha povrchu: boční x pro danou výšku a horní y pro danou vzdálenost od osy.
function sideX(st, n, y, z) {
  const s = sectionAt(st, z), hh = (s.yt - s.yb) / 2;
  const v = Math.min(1, Math.abs(y - (s.yt + s.yb) / 2) / hh);
  return s.w * Math.pow(1 - Math.pow(v, n), 1 / n);
}
function topY(st, n, x, z) {
  const s = sectionAt(st, z), hh = (s.yt - s.yb) / 2;
  return (s.yt + s.yb) / 2 + hh * Math.pow(1 - Math.pow(Math.min(1, Math.abs(x) / s.w), n), 1 / n);
}

// Lišta nebo spára vedená přesně po zadaných bodech povrchu.
function strip(points, radius, mat) {
  const curve = new THREE.CatmullRomCurve3(points.map(function (q) { return new THREE.Vector3(q[0], q[1], q[2]); }));
  return new THREE.Mesh(new THREE.TubeGeometry(curve, Math.max(6, points.length * 2), radius, 6), mat);
}
function range(a, b, n, f) {
  const out = [];
  for (let i = 0; i <= n; i++) out.push(f(a + (b - a) * i / n));
  return out;
}

// Rozdělí plochy kabiny na střechu a sklo podle průřezu a úhlu, takže hrana střechy je rovná.
// Osmina kruhu od vodorovné osy (45°) je hrana, po které vedou i sloupky.
function splitRoof(geo, st, M, zFront, zRear) {
  const ia = geo.index.array, roof = [], glass = [];
  for (let k = 0; k < ia.length; k += 3) {
    const quad = Math.floor(k / 6), i = Math.floor(quad / M), j = quad % M;
    const isRoof = i < st.length - 1 && j >= M / 8 && j < M * 3 / 8 &&
      st[i].z > zRear - 1e-6 && st[i + 1].z < zFront + 1e-6;
    (isRoof ? roof : glass).push(ia[k], ia[k + 1], ia[k + 2]);
  }
  geo.setIndex(glass.concat(roof));
  geo.clearGroups();
  geo.addGroup(0, glass.length, 0);
  geo.addGroup(glass.length, roof.length, 1);
  return geo;
}

// Slije pevné díly skupiny se stejným materiálem do jedné sítě: vzhled stejný, ale grafika kreslí
// jedno volání na materiál místo jednoho na každý šroubek. Díly v keep zůstanou samostatné.
function mergeByMaterial(group, keep) {
  group.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(group.matrixWorld).invert();
  const byMat = new Map();
  (function walk(o) {
    if (keep && keep.has(o)) return;   // pohyblivý díl i s celým obsahem zůstává
    if (o.isMesh && !Array.isArray(o.material)) {
      const list = byMat.get(o.material);
      if (list) list.push(o); else byMat.set(o.material, [o]);
    }
    o.children.forEach(walk);
  })(group);
  const m = new THREE.Matrix4(), nm = new THREE.Matrix3(), p = new THREE.Vector3();
  byMat.forEach(function (meshes, mat) {
    if (meshes.length < 2) return;
    const withUv = meshes.every(function (o) { return o.geometry.attributes.uv; });
    let verts = 0, count = 0;
    meshes.forEach(function (o) {
      verts += o.geometry.attributes.position.count;
      count += o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count;
    });
    const pos = new Float32Array(verts * 3), nrm = new Float32Array(verts * 3);
    const uv = withUv ? new Float32Array(verts * 2) : null;
    const idx = new Uint32Array(count);
    let v0 = 0, i0 = 0, shadow = false;
    meshes.forEach(function (o) {
      const a = o.geometry.attributes, n = a.position.count;
      m.multiplyMatrices(inv, o.matrixWorld);
      nm.getNormalMatrix(m);
      for (let i = 0; i < n; i++) {
        p.fromBufferAttribute(a.position, i).applyMatrix4(m).toArray(pos, (v0 + i) * 3);
        p.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize().toArray(nrm, (v0 + i) * 3);
      }
      if (uv) uv.set(a.uv.array.subarray(0, n * 2), v0 * 2);
      const src = o.geometry.index, len = src ? src.count : n;
      for (let i = 0; i < len; i++) idx[i0 + i] = v0 + (src ? src.getX(i) : i);
      v0 += n;
      i0 += len;
      shadow = shadow || o.castShadow;
      o.parent.remove(o);
    });
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
    if (uv) geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setIndex(new THREE.BufferAttribute(idx, 1));
    const merged = new THREE.Mesh(geo, mat);
    merged.castShadow = shadow;
    group.add(merged);
  });
}

// Okolí pro odlesky na laku, skle a chromu: nebe, světlý horizont se siluetami domů a stromů a tmavší zem.
// Vykreslí se jednou do malé textury a předpočítá pro hladké i matné plochy.
function makeCarEnv(renderer) {
  if (!renderer || !THREE.PMREMGenerator) return null;
  const cv = document.createElement('canvas');
  cv.width = 256; cv.height = 128;
  const g = cv.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, 64);
  sky.addColorStop(0, '#2f6498'); sky.addColorStop(0.75, '#a9c6dc'); sky.addColorStop(1, '#f3e3c6');
  g.fillStyle = sky; g.fillRect(0, 0, 256, 64);
  const ground = g.createLinearGradient(0, 64, 0, 128);
  ground.addColorStop(0, '#77736a'); ground.addColorStop(1, '#3d3b37');
  g.fillStyle = ground; g.fillRect(0, 64, 256, 64);
  let seed = 7;
  const rnd = function () { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let x = 0; x < 256; x += 3 + rnd() * 9) {
    const h = 4 + rnd() * 16, w = 4 + rnd() * 12;
    g.fillStyle = rnd() < 0.5 ? '#4b5a4a' : '#6d6a66';
    g.fillRect(x, 64 - h, w, h);
  }
  const sunG = g.createRadialGradient(70, 26, 0, 70, 26, 26);
  sunG.addColorStop(0, 'rgba(255,248,225,1)'); sunG.addColorStop(1, 'rgba(255,248,225,0)');
  g.fillStyle = sunG; g.fillRect(40, 0, 60, 56);
  const tex = new THREE.CanvasTexture(cv);
  tex.encoding = THREE.sRGBEncoding;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromEquirectangular(tex).texture;
  pmrem.dispose();
  tex.dispose();
  return env;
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
  // tónované sklo je poloprůhledné: zvenku je vidět řidič, sedačky a palubní deska
  const glass = new THREE.MeshStandardMaterial({
    color: 0x1f3340, metalness: 0.2, roughness: 0.06, envMap: env, envMapIntensity: 0.8,
    transparent: true, opacity: 0.58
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

  // průřezy karoserie
  const WHEEL_Z = [1.15, -1.45], WHEEL_Y = 0.322, WELL_R = 0.39, WELL_X = 0.5, BODY_N = 5.4, CABIN_N = 2.8;
  const bodyStations = [
    { z: -2.10, w: 0.56, yb: 0.50, yt: 0.72 },
    { z: -2.03, w: 0.76, yb: 0.34, yt: 0.88 },
    { z: -1.80, w: 0.86, yb: 0.27, yt: 0.99 },
    { z: -1.20, w: 0.90, yb: 0.25, yt: 1.01 },
    { z: 0.00, w: 0.91, yb: 0.24, yt: 0.99 },
    { z: 1.00, w: 0.90, yb: 0.24, yt: 0.95 },
    { z: 1.60, w: 0.88, yb: 0.25, yt: 0.82 },
    { z: 1.95, w: 0.80, yb: 0.29, yt: 0.67 },
    { z: 2.10, w: 0.62, yb: 0.37, yt: 0.54 }
  ];
  const bodyX = function (y, z) { return sideX(bodyStations, BODY_N, y, z); };
  const bodyY = function (x, z) { return topY(bodyStations, BODY_N, x, z); };
  const bodyGeo = loftGeometry(smoothStations(bodyStations, 0.12), 56, BODY_N);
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
  // podběhy: lak se v kruhu kolem kola nekreslí, hrana je proto přesně kulatá; za ní je tmavá vložka
  bodyPaint.onBeforeCompile = function (sh) {
    sh.vertexShader = 'varying vec3 vCar;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvCar = position;');
    const holes = WHEEL_Z.map(function (z) {
      return 'distance(vCar.yz, vec2(' + WHEEL_Y.toFixed(3) + ', ' + z.toFixed(3) + ')) < ' + WELL_R.toFixed(3);
    }).join(' || ');
    sh.fragmentShader = 'varying vec3 vCar;\n' + sh.fragmentShader.replace('#include <clipping_planes_fragment>',
      '#include <clipping_planes_fragment>\nif (abs(vCar.x) > ' + WELL_X.toFixed(3) + ' && (' + holes + ')) discard;');
  };
  const body = new THREE.Mesh(bodyGeo, bodyPaint);
  body.castShadow = true;
  const exterior = new THREE.Group();
  exterior.add(body);
  root.add(exterior);

  // kabina sahá spodkem do karoserie, u pasu tak má skoro plnou šířku a navazuje na boky
  const cabinStations = [
    { z: -1.34, w: 0.60, yb: 0.84, yt: 1.04 },
    { z: -1.16, w: 0.70, yb: 0.82, yt: 1.29 },
    { z: -0.85, w: 0.745, yb: 0.80, yt: 1.44 },
    { z: -0.20, w: 0.75, yb: 0.80, yt: 1.47 },
    { z: 0.35, w: 0.74, yb: 0.80, yt: 1.45 },
    { z: 0.70, w: 0.71, yb: 0.82, yt: 1.29 },
    { z: 1.00, w: 0.62, yb: 0.84, yt: 1.01 }
  ];
  const cabinX = function (y, z) { return sideX(cabinStations, CABIN_N, y, z); };
  const cabinY = function (x, z) { return topY(cabinStations, CABIN_N, x, z); };
  const cabinDense = smoothStations(cabinStations, 0.1);
  const cabinGeo = splitRoof(loftGeometry(cabinDense, 48, CABIN_N), cabinDense, 48, 0.35, -0.85);
  // střecha zvenku lakovaná, zevnitř (přes okna) šedé čalounění místo rubu laku
  const roofPaint = paint.clone();
  roofPaint.side = THREE.FrontSide;
  const cabin = new THREE.Mesh(cabinGeo, [glass, roofPaint]);
  cabin.castShadow = true;
  const hidden = new THREE.MeshBasicMaterial({ visible: false });
  const headlinerMat = new THREE.MeshStandardMaterial({ color: 0x5f6368, roughness: 0.95, side: THREE.BackSide });
  const roofInner = new THREE.Mesh(cabinGeo, [hidden, headlinerMat]);
  roofInner.scale.setScalar(0.995);
  roofInner.position.y = 0.006;
  exterior.add(cabin, roofInner);

  // světla, mřížka, spodní lišta nárazníku
  // přední světlo: tmavé lesklé pouzdro mandlového tvaru a v něm dva svítící projektory
  const lensMat = new THREE.MeshStandardMaterial({ color: 0x2b3036, metalness: 0.65, roughness: 0.12, envMap: env, envMapIntensity: 0.9 });
  const tailLensMat = new THREE.MeshStandardMaterial({ color: 0x4a0709, metalness: 0.3, roughness: 0.15, envMap: env, envMapIntensity: 0.8 });
  const lampGeo = new THREE.SphereGeometry(1, 16, 10);
  const drlMat = new THREE.MeshBasicMaterial({ color: 0xe8f4ff });
  [-1, 1].forEach(function (s) {
    const lamp = new THREE.Group();
    lamp.position.set(s * 0.56, 0.615, 1.97);
    lamp.rotation.y = s * 0.35;
    const housing = new THREE.Mesh(lampGeo, lensMat);
    housing.scale.set(0.17, 0.06, 0.125);
    lamp.add(housing);
    [[-0.07, 0.034], [0.035, 0.038]].forEach(function (pr) {
      const proj = new THREE.Mesh(lampGeo, headMat);
      proj.scale.set(0.04, 0.036, 0.03);
      proj.position.set(s * pr[0], 0, 0.1);
      lamp.add(proj);
    });
    // denní svícení: světlý pruh na spodní hraně pouzdra (dřív leželo celé uvnitř karoserie)
    const drl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.012, 0.016), drlMat);
    drl.position.set(0, -0.042, 0.088);
    lamp.add(drl);
    exterior.add(lamp);
    // zadní světlo: tmavě rudé sklo, uvnitř pruh, který se při brzdění rozsvítí
    // zadní světla končí před rohem, kde se záď zužuje (dřív přečnívala z boku karoserie)
    const lens = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.11, 0.05), tailLensMat);
    lens.position.set(s * 0.52, 0.79, -2.08);
    lens.rotation.y = s * -0.16;
    const t = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.032, 0.02), tailMat);
    t.position.set(s * 0.52, 0.805, -2.102);
    t.rotation.y = s * -0.16;
    const tDot = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.028, 0.02), tailMat);
    tDot.position.set(s * 0.64, 0.765, -2.083);
    tDot.rotation.y = s * -0.16;
    exterior.add(lens, t, tDot);
  });
  // mřížka chladiče s voštinou a lesklým rámečkem
  const honey = canvasTexture(128, 32, function (g, w, h) {
    g.fillStyle = '#26282b'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#060607';
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 17; col++) {
        const x = col * 8 + (row % 2) * 4, y = row * 8 + 4;
        g.beginPath();
        for (let k = 0; k < 6; k++) { const a = k * Math.PI / 3; g.lineTo(x + Math.cos(a) * 3.3, y + Math.sin(a) * 3.3); }
        g.fill();
      }
    }
  }, 3, 1);
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.14, 0.04), [trim, trim, trim, trim, new THREE.MeshStandardMaterial({ map: honey, roughness: 0.7 }), trim]);
  grille.position.set(0, 0.475, 2.088);
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xd5d8dc, metalness: 0.6, roughness: 0.25, envMap: env, envMapIntensity: 0.6 });
  [[0.74, 0.016, 0, 0.068], [0.74, 0.016, 0, -0.083], [0.016, 0.15, 0.37, -0.008], [0.016, 0.15, -0.37, -0.008]].forEach(function (b) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(b[0], b[1], 0.02), frameMat);
    bar.position.set(b[2], 0.475 + b[3], 2.105);
    exterior.add(bar);
  });
  const intake = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.1, 0.06), trim);
  intake.position.set(0, 0.36, 2.06);
  const lipRear = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.08, 0.06), trim);
  lipRear.position.set(0, 0.4, -2.04);
  exterior.add(grille, intake, lipRear);
  const plateF = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.125), new THREE.MeshLambertMaterial({ map: makePlateTexture('1Z2 3456') }));
  plateF.position.set(0, 0.46, 2.119);
  const plateR = plateF.clone();
  plateR.position.set(0, 0.62, -2.106);
  plateR.rotation.y = Math.PI;
  exterior.add(plateF, plateR);
  const chrome = new THREE.MeshStandardMaterial({ color: 0xd5d8dc, metalness: 0.55, roughness: 0.28, envMap: env, envMapIntensity: 0.55, side: THREE.DoubleSide });
  const dark = new THREE.MeshBasicMaterial({ color: 0x050505 });
  [-1, 1].forEach(function (s) {
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.058, 0.14, 14, 1, true), chrome);
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(s * 0.46, 0.37, -2.13);
    const inner = new THREE.Mesh(new THREE.CircleGeometry(0.045, 14), dark);
    inner.rotation.y = Math.PI;
    inner.position.set(s * 0.46, 0.37, -2.1);
    exterior.add(pipe, inner);
  });
  const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.05, 0.22), trim);
  diffuser.position.set(0, 0.3, -2.0);
  const spoiler = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.035, 0.16), paint);
  spoiler.position.set(0, 1.02, -1.86);
  spoiler.rotation.x = 0.12;
  exterior.add(diffuser, spoiler);
  // boční detaily: spáry dveří, kliky, prahy, kryt palivové nádrže, boční odrazky, mlhovky a denní svícení
  const lineMat = new THREE.MeshBasicMaterial({ color: 0x4a0a0e });
  const handleMat = new THREE.MeshPhongMaterial({ color: 0x2a2c2f, specular: 0xaaaaaa, shininess: 80 });
  [-1, 1].forEach(function (s) {
    [-0.86, -0.06, 0.74].forEach(function (z) {
      exterior.add(strip(range(0.36, 0.9, 10, function (y) { return [s * bodyX(y, z), y, z]; }), 0.007, lineMat));
    });
    // práh přiléhá ke karoserii, která se dole zaobluje dovnitř
    const sill = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.7), trim);
    sill.position.set(s * 0.84, 0.31, -0.15);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.035, 0.17), handleMat);
    handle.position.set(s * 0.925, 0.8, 0.08);
    const handleR = handle.clone();
    handleR.position.z = -0.72;
    exterior.add(handleR);
    const fuel = new THREE.Mesh(new THREE.CircleGeometry(0.08, 12), handleMat);
    fuel.rotation.y = s * Math.PI / 2;
    fuel.position.set(s * (bodyX(0.82, -1.3) + 0.004), 0.82, -1.3);
    const marker = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.03, 0.07), new THREE.MeshBasicMaterial({ color: 0xffa21a }));
    marker.position.set(s * 0.875, 0.6, 1.62);
    exterior.add(sill, handle, fuel, marker);
    const fog = new THREE.Mesh(new THREE.CircleGeometry(0.045, 14), new THREE.MeshPhongMaterial({ color: 0xfff6dc, emissive: 0x403418 }));
    fog.position.set(s * 0.43, 0.45, 2.112);
    const fogRing = new THREE.Mesh(new THREE.TorusGeometry(0.052, 0.012, 6, 16), trim);
    fogRing.position.copy(fog.position);
    fogRing.rotation.y = fog.rotation.y;
    exterior.add(fogRing);
    exterior.add(fog);
  });
  // lem podběhů v barvě karoserie, pás oken a sloupky
  const wellMat = new THREE.MeshBasicMaterial({ color: 0x0b0b0c, side: THREE.DoubleSide });
  WHEEL_Z.forEach(function (zc) {
    [-1, 1].forEach(function (s) {
      const rimPoint = function (a) {
        const y = WHEEL_Y + Math.sin(a) * WELL_R, z = zc + Math.cos(a) * WELL_R;
        return [s * bodyX(y, z), y, z];
      };
      const arc = range(-0.14, Math.PI + 0.14, 36, rimPoint);
      exterior.add(strip(arc, 0.02, paint));
      // vložka podběhu: klenba od hrany laku dovnitř a zadní stěna
      const pos = [s * WELL_X, WHEEL_Y, zc], idx = [];
      arc.forEach(function (q) { pos.push(q[0], q[1], q[2], s * WELL_X, q[1], q[2]); });
      for (let i = 0; i < arc.length - 1; i++) {
        const o = 1 + i * 2;
        idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2, 0, o + 1, o + 3);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3));
      geo.setIndex(idx);
      geo.computeVertexNormals();
      exterior.add(new THREE.Mesh(geo, wellMat));
    });
  });
  // bod hrany střechy (45° průřezu): stejná čára pro A-, B- i C-sloupek
  const EDGE = Math.pow(Math.SQRT1_2, 2 / CABIN_N);
  const roofEdge = function (s, z) {
    const c = sectionAt(cabinStations, z);
    return [s * c.w * EDGE, (c.yb + c.yt) / 2 + (c.yt - c.yb) / 2 * EDGE, z];
  };
  // výška, ve které boční sklo vystupuje z karoserie
  const seamY = function (z) {
    let y = 0.85;
    while (y < 1.1 && bodyX(y, z) > cabinX(y, z) && y < sectionAt(bodyStations, z).yt) y += 0.002;
    return y;
  };
  [-1, 1].forEach(function (s) {
    exterior.add(strip(range(-1.2, 0.88, 24, function (z) { const y = seamY(z); return [s * cabinX(y, z), y, z]; }), 0.012, trim));
    exterior.add(strip(range(0.35, 0.97, 10, function (z) { return roofEdge(s, z); }), 0.02, trim));
    exterior.add(strip(range(-0.85, -1.31, 10, function (z) { return roofEdge(s, z); }), 0.02, trim));
    const topB = roofEdge(s, -0.3)[1];
    exterior.add(strip(range(seamY(-0.3), topB, 10, function (y) { return [s * cabinX(y, -0.3), y, -0.3]; }), 0.022, trim));
    // spáry kapoty
    exterior.add(strip(range(1.02, 1.8, 12, function (z) { return [s * 0.6, bodyY(0.6, z), z]; }), 0.007, lineMat));
  });
  // přední splitter
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.025, 0.12), trim);
  splitter.position.set(0, 0.315, 2.02);
  exterior.add(splitter);

  // stěrače a anténa
  const wiperMat = new THREE.MeshBasicMaterial({ color: 0x0a0a0b });
  [-0.44, 0.02].forEach(function (x0) {
    exterior.add(strip(range(x0, x0 + 0.4, 8, function (x) { const z = 0.95 - (x - x0) * 0.12; return [x, cabinY(x, z) + 0.006, z]; }), 0.006, wiperMat));
  });
  const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.28, 5), wiperMat);
  ant.position.set(-0.3, 1.565, -0.9);
  exterior.add(ant);
  // znak výrobce na kapotě a víku
  const badge = new THREE.Mesh(new THREE.CircleGeometry(0.045, 14), chrome);
  badge.rotation.x = -Math.PI / 2;
  badge.position.set(0, bodyY(0, 1.3) + 0.004, 1.3);
  const badgeR = badge.clone();
  badgeR.rotation.set(0.4, Math.PI, 0);
  badgeR.position.set(0, 0.9, -2.02);
  exterior.add(badge, badgeR);

  // záď, jak ji vidí kamera za autem: panel mezi výfuky, couvací světla, odrazky a třetí brzda
  const valance = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.16, 0.06), trim);
  valance.position.set(0, 0.4, -2.06);
  const deck = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.22, 0.04), paint);
  deck.position.set(0, 0.74, -2.02);
  exterior.add(valance, deck);
  const reverseMat = new THREE.MeshStandardMaterial({
    color: 0xf4f1ea, emissive: 0xc8c2b4, emissiveIntensity: 0.35, roughness: 0.4
  });
  const reflectorMat = new THREE.MeshStandardMaterial({
    color: 0xffb15a, emissive: 0x8a3d12, emissiveIntensity: 0.4, roughness: 0.45
  });
  [-1, 1].forEach(function (s) {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.41, 0.135, 0.1), trim);
    housing.position.set(s * 0.52, 0.79, -2.045);
    housing.rotation.y = s * -0.16;
    const rev = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.055, 0.025), reverseMat);
    rev.position.set(s * 0.38, 0.65, -2.112);   // na zadním čele, dřív bylo schované v karoserii
    const ref = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.045, 0.02), reflectorMat);
    ref.position.set(s * 0.66, 0.52, -2.045);
    exterior.add(housing, rev, ref);
  });
  const chmsl = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.018, 0.012), tailMat);
  chmsl.position.set(0, 1.012, -1.945);
  chmsl.rotation.x = 0.12;
  exterior.add(chmsl);
  [-0.42, 0.42].forEach(function (x) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.1, 0.07), paint);
    leg.position.set(x, 0.96, -1.8);
    exterior.add(leg);
  });
  [-0.22, 0, 0.22].forEach(function (x) {
    const fin = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.07, 0.16), trim);
    fin.position.set(x, 0.3, -1.96);
    exterior.add(fin);
  });

  // stěrač zadního okna a spára víka kufru leží přímo na povrchu
  exterior.add(strip(range(-0.12, 0.2, 8, function (x) { return [x, cabinY(x, -1.27) + 0.006, -1.27]; }), 0.006, wiperMat));
  exterior.add(strip(range(-0.62, 0.62, 20, function (x) { return [x, bodyY(x, -1.55), -1.55]; }), 0.007, lineMat));

  // vnější zpětná zrcátka: černá patka v rohu okna, rameno a aerodynamický kryt v barvě karoserie.
  // Kryt se zepředu zaobluje do kapky, vzadu je rovné sklo otočené dozadu k řidiči a pod ním oranžový blinkr.
  const housingGeo = loftGeometry([
    { z: -0.035, w: 0.105, yb: -0.058, yt: 0.058, n: 4 },
    { z: 0.0, w: 0.108, yb: -0.06, yt: 0.06, n: 4 },
    { z: 0.035, w: 0.1, yb: -0.054, yt: 0.054, n: 3.4 },
    { z: 0.062, w: 0.078, yb: -0.04, yt: 0.042, n: 3 },
    { z: 0.08, w: 0.042, yb: -0.02, yt: 0.024, n: 2.6 },
    { z: 0.087, w: 0.012, yb: -0.004, yt: 0.008, n: 2.4 }
  ], 20, 4);
  const glassGeo = loftGeometry([
    { z: 0, w: 0.092, yb: -0.047, yt: 0.047, n: 4 },
    { z: 0.002, w: 0.092, yb: -0.047, yt: 0.047, n: 4 }
  ], 20, 4);
  const mirrorMat = new THREE.MeshStandardMaterial({
    color: 0x9fb6c6, emissive: 0x3a4c58, emissiveIntensity: 1, metalness: 0.85, roughness: 0.08, envMap: env, envMapIntensity: 1
  });
  const blinkMat = new THREE.MeshStandardMaterial({ color: 0xffa12a, emissive: 0x7a3c08, emissiveIntensity: 0.6, roughness: 0.35 });
  const mirrors = [];
  [-1, 1].forEach(function (s) {
    const sail = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.09, 0.15), trim);
    sail.position.set(s * 0.718, 1.03, 0.68);
    sail.rotation.z = s * -0.22;
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.03, 0.05), trim);
    arm.position.set(s * 0.81, 1.02, 0.66);
    arm.rotation.z = s * 0.12;
    const unit = new THREE.Group();
    unit.position.set(s * 0.93, 1.05, 0.63);
    unit.rotation.y = s * 0.1;
    const housing = new THREE.Mesh(housingGeo, paint);
    housing.castShadow = true;
    const glassM = new THREE.Mesh(glassGeo, mirrorMat);
    glassM.position.z = -0.038;
    const blink = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.012, 0.03), blinkMat);
    blink.position.set(s * 0.02, -0.052, 0.035);
    blink.rotation.z = s * 0.12;
    unit.add(housing, glassM, blink);
    exterior.add(sail, arm, unit);
    mirrors.push(sail, arm, unit);
  });


  // interiér viditelný zvenku přes sklo: obložení pod okny, palubní deska, sedačky s opěrkami hlavy,
  // řidič v přilbě s rukama na volantu a strop. Je to jen to, co sahá nad hranu oken, zbytek schovává karoserie.
  const seatMat = new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.9, metalness: 0 });
  const innerMat = new THREE.MeshStandardMaterial({ color: 0x17181b, roughness: 0.85, metalness: 0 });
  const suitMat = new THREE.MeshStandardMaterial({ color: 0x1e3552, roughness: 0.8, metalness: 0 });
  const helmetMat = new THREE.MeshStandardMaterial({ color: 0xf1f0ec, roughness: 0.3, metalness: 0.05, envMap: env, envMapIntensity: 0.5 });
  const visorMat = new THREE.MeshStandardMaterial({ color: 0x0d1114, roughness: 0.12, metalness: 0.6, envMap: env, envMapIntensity: 1 });
  const ledge = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.03, 1.7), innerMat);
  ledge.position.set(0, 0.995, -0.2);
  const dashTop = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.07, 0.3), innerMat);
  dashTop.position.set(0, 1.01, 0.8);
  dashTop.rotation.x = 0.12;
  exterior.add(ledge, dashTop);
  [[0.32, -0.17], [-0.32, -0.17], [0.34, -0.74], [-0.34, -0.74]].forEach(function (sp) {
    const back = new THREE.Mesh(roundedSlab(0.46, 0.36, 0.08, 0.1), seatMat);
    back.position.set(sp[0], 1.06, sp[1] - 0.05);
    back.rotation.x = -0.2;
    const head = new THREE.Mesh(roundedSlab(0.24, 0.15, 0.05, 0.08), seatMat);
    head.position.set(sp[0], 1.3, sp[1] - 0.12);
    head.rotation.x = -0.2;
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.06, 0.02), innerMat);
    post.position.set(sp[0], 1.235, sp[1] - 0.07);
    exterior.add(back, head, post);
  });
  // řidič: oči odpovídají kameře z kabiny (EYE v game.js), ramena opřená o sedačku, ruce na volantu
  const torso = new THREE.Mesh(roundedSlab(0.4, 0.34, 0.1, 0.2), suitMat);
  torso.position.set(0.32, 1.0, -0.17);
  torso.rotation.x = -0.18;
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 0.1, 10), suitMat);
  neck.position.set(0.32, 1.15, -0.09);
  const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.118, 16, 12), helmetMat);
  helmet.scale.set(1, 1.05, 1.12);
  helmet.position.set(0.32, 1.255, -0.08);
  const visor = new THREE.Mesh(new THREE.SphereGeometry(0.121, 16, 8, Math.PI / 2 - 0.95, 1.9, 1.2, 0.62), visorMat);
  visor.scale.set(1, 1.05, 1.12);
  visor.position.copy(helmet.position);
  const stripe = new THREE.Mesh(new THREE.SphereGeometry(0.1195, 6, 12, 0, Math.PI * 2, 0, 1.2), paint);
  stripe.scale.set(0.22, 1.05, 1.12);
  stripe.position.copy(helmet.position);
  exterior.add(torso, neck, helmet, visor, stripe);
  [-1, 1].forEach(function (side) {
    const shoulder = new THREE.Vector3(0.32 + side * 0.17, 1.1, -0.12);
    const hand = new THREE.Vector3(0.32 + side * 0.13, 0.98, 0.42);
    const dir = hand.clone().sub(shoulder);
    const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.05, dir.length(), 8), suitMat);
    arm.position.copy(shoulder).add(hand).multiplyScalar(0.5);
    arm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
    const glove = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 6), innerMat);
    glove.position.copy(hand);
    exterior.add(arm, glove);
  });
  const rimTop = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.016, 6, 20, Math.PI), innerMat);
  rimTop.position.set(0.32, 0.9, 0.44);
  rimTop.rotation.x = 0.64;
  exterior.add(rimTop);

  // kola: pneumatika s oblým bokem, ráfek s pěti paprsky
  const tireGeo = new THREE.LatheGeometry([
    new THREE.Vector2(0.2, -0.1), new THREE.Vector2(0.29, -0.105), new THREE.Vector2(0.318, -0.07),
    new THREE.Vector2(0.322, 0), new THREE.Vector2(0.318, 0.07), new THREE.Vector2(0.29, 0.105), new THREE.Vector2(0.2, 0.1)
  ], 24);
  tireGeo.rotateZ(Math.PI / 2);
  const wheels = [];
  const barrelMat = new THREE.MeshStandardMaterial({ color: 0x2b2d30, metalness: 0.3, roughness: 0.6, side: THREE.DoubleSide });
  const rotorMat = new THREE.MeshStandardMaterial({ color: 0x8e9398, metalness: 0.55, roughness: 0.35 });
  const hubBackMat = new THREE.MeshStandardMaterial({ color: 0x141517, roughness: 0.9 });
  [[1, 1.15, true], [-1, 1.15, true], [1, -1.45, false], [-1, -1.45, false]].forEach(function (w) {
    const pivot = new THREE.Group();
    pivot.position.set(w[0] * 0.80, 0.322, w[1]);
    const spin = new THREE.Group();
    pivot.add(spin);
    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.castShadow = true;
    spin.add(tire);
    // tmavý okraj ráfku; středem mezi paprsky je vidět brzdový kotouč a třmen
    const disc = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.215, 24), barrelMat);
    disc.rotation.y = Math.PI / 2;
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
    const disc2 = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.022, 24), rotorMat);
    disc2.rotation.z = Math.PI / 2;
    disc2.position.x = w[0] * 0.04;
    const rotorHat = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.03, 16), hubBackMat);
    rotorHat.rotation.z = Math.PI / 2;
    rotorHat.position.x = w[0] * 0.055;
    spin.add(disc2, rotorHat);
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
    const lip = new THREE.Mesh(new THREE.TorusGeometry(0.198, 0.012, 6, 22), rimMat);
    lip.rotation.y = Math.PI / 2;
    lip.position.x = w[0] * 0.108;
    spin.add(cap, capFace, stripe, lip);
    root.add(pivot);
    wheels.push({ pivot: pivot, spin: spin, front: w[2] });
  });

  // interiér viditelný jen z kabiny: podlaha, zaoblená deska, volant se středem
  const cockpit = new THREE.Group();
  const padMat = new THREE.MeshStandardMaterial({ color: 0x2c2e32, roughness: 0.86, metalness: 0.02 });
  const floorMat = new THREE.MeshStandardMaterial({ color: 0x1a1b1e, roughness: 0.92, metalness: 0.02 });
  function roundedSlab(w, h, r, depth) {
    const s = new THREE.Shape();
    const x = -w / 2, y = -h / 2;
    s.moveTo(x + r, y);
    s.lineTo(x + w - r, y);
    s.quadraticCurveTo(x + w, y, x + w, y + r);
    s.lineTo(x + w, y + h - r);
    s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    s.lineTo(x + r, y + h);
    s.quadraticCurveTo(x, y + h, x, y + h - r);
    s.lineTo(x, y + r);
    s.quadraticCurveTo(x, y, x + r, y);
    return new THREE.ExtrudeGeometry(s, { depth: depth, bevelEnabled: true, bevelThickness: 0.018, bevelSize: 0.016, bevelSegments: 2, curveSegments: 6 });
  }
  const dashShape = new THREE.Shape();
  dashShape.moveTo(-0.84, -0.18);
  dashShape.lineTo(0.84, -0.18);
  dashShape.lineTo(0.84, 0.02);
  dashShape.quadraticCurveTo(0.84, 0.2, 0.64, 0.22);
  dashShape.lineTo(-0.64, 0.22);
  dashShape.quadraticCurveTo(-0.84, 0.2, -0.84, 0.02);
  dashShape.closePath();
  const dash = new THREE.Mesh(new THREE.ExtrudeGeometry(dashShape, {
    depth: 0.26, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 3, curveSegments: 8
  }), trim);
  dash.position.set(0, 0.8, 0.86);
  const skirt = new THREE.Mesh(roundedSlab(1.68, 0.34, 0.08, 0.18), trim);
  skirt.position.set(0, 0.52, 0.62);
  const pad = new THREE.Mesh(roundedSlab(1.42, 0.22, 0.06, 0.04), padMat);
  pad.rotation.x = -1.15;
  pad.position.set(0, 0.98, 1.02);
  const bin = new THREE.Mesh(roundedSlab(0.56, 0.12, 0.04, 0.08), trim);
  bin.position.set(0.34, 0.96, 0.86);
  bin.scale.set(1.35, 1.7, 1);
  const ventMat = new THREE.MeshStandardMaterial({ color: 0x121316, roughness: 0.7, metalness: 0.08 });
  [-0.42, 0.02, 0.62].forEach(function (x) {
    const vent = new THREE.Mesh(roundedSlab(0.16, 0.045, 0.012, 0.03), ventMat);
    vent.position.set(x, 0.9, 0.84);
    cockpit.add(vent);
  });
  const stack = new THREE.Mesh(roundedSlab(0.16, 0.18, 0.03, 0.06), trim);
  stack.position.set(-0.1, 0.9, 1.08);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 3.5), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0.34, 0.2);
  const tunnel = new THREE.Mesh(roundedSlab(0.28, 0.22, 0.05, 0.7), trim);
  tunnel.rotation.x = -Math.PI / 2;
  tunnel.position.set(0, 0.42, 0.15);
  cockpit.add(dash, skirt, pad, bin, stack, floor, tunnel);
  const mirrorGlass = new THREE.MeshStandardMaterial({ color: 0x9bb0be, metalness: 0.72, roughness: 0.12 });
  const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.022, 0.01), mirrorGlass);
  mirror.position.set(0.04, 1.472, 0.68);
  const mirrorStem = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.02, 0.01), trim);
  mirrorStem.position.set(0.04, 1.486, 0.70);
  const shifter = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.16, 8), trim);
  shifter.position.set(0.02, 0.52, 0.18);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 8), new THREE.MeshStandardMaterial({ color: 0x1c1d20, roughness: 0.4, metalness: 0.15 }));
  knob.position.set(0.02, 0.61, 0.18);
  const pedalMat = new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.55, metalness: 0.2 });
  const brakePedal = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.12, 0.02), pedalMat);
  brakePedal.position.set(0.28, 0.42, 0.72);
  brakePedal.rotation.x = -0.45;
  const gasPedal = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.14, 0.02), pedalMat);
  gasPedal.position.set(0.4, 0.41, 0.7);
  gasPedal.rotation.x = -0.55;
  cockpit.add(mirror, mirrorStem, shifter, knob, brakePedal, gasPedal);
  const linerMat = new THREE.MeshStandardMaterial({ color: 0x6a6e74, roughness: 0.94, metalness: 0.0, side: THREE.DoubleSide });
  const headliner = new THREE.Mesh(new THREE.PlaneGeometry(1.54, 1.70), linerMat);
  headliner.rotation.x = Math.PI / 2;
  headliner.position.set(0, 1.508, -0.11);
  const header = new THREE.Mesh(new THREE.BoxGeometry(1.50, 0.036, 0.06), trim);
  header.position.set(0, 1.484, 0.72);
  cockpit.add(headliner, header);
  [-0.75, 0.75].forEach(function (x) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 1.52), trim);
    rail.position.set(x, 1.492, -0.07);
    cockpit.add(rail);
  });
  [-0.38, 0.40].forEach(function (x) {
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.008, 0.09), linerMat);
    visor.position.set(x, 1.492, 0.66);
    cockpit.add(visor);
  });
  const doorHandleMat = new THREE.MeshStandardMaterial({ color: 0xc5c8cc, metalness: 0.42, roughness: 0.32 });
  const pillarUp = new THREE.Vector3(0, 1, 0);
  [-1, 1].forEach(function (side) {
    const base = new THREE.Vector3(side > 0 ? 0.72 : -0.40, 0.98, 1.14);
    const top = new THREE.Vector3(side > 0 ? 0.70 : -0.36, 1.535, 0.72);
    const dir = top.clone().sub(base);
    const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.046, dir.length(), 0.058), trim);
    pillar.position.copy(base).add(top).multiplyScalar(0.5);
    pillar.quaternion.setFromUnitVectors(pillarUp, dir.normalize());
    const door = new THREE.Mesh(roundedSlab(0.07, 0.78, 0.03, 1.22), trim);
    door.rotation.y = Math.PI / 2;
    const doorX = side > 0 ? 0.58 : -0.50;
    door.position.set(doorX, 0.62, 0.14);
    const belt = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.036, 1.16), trim);
    belt.position.set(doorX, 1.02, 0.12);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.06, 0.46), padMat);
    arm.position.set(doorX - side * 0.10, 0.84, 0.14);
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.03, 0.14), doorHandleMat);
    handle.position.set(doorX - side * 0.11, 0.92, 0.30);
    const windowRail = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.78), trim);
    windowRail.position.set(side > 0 ? 0.72 : -0.40, 1.48, 0.26);
    const rearPillar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.48, 0.045), trim);
    rearPillar.position.set(side > 0 ? 0.74 : -0.46, 1.23, -0.30);
    const kick = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.30, 1.28), trim);
    kick.position.set(doorX, 0.46, 0.10);
    cockpit.add(pillar, door, belt, arm, handle, windowRail, rearPillar, kick);
  });
  const hood = new THREE.Mesh(roundedSlab(1.28, 0.55, 0.08, 0.05), paint);
  hood.rotation.x = -1.35;
  hood.position.set(0, 0.8, 1.48);
  cockpit.add(hood);
  const wheelGroup = new THREE.Group();
  wheelGroup.position.set(0.32, 0.84, 0.46);
  wheelGroup.rotation.x = 0.64;
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.016, 10, 36), trim);
  const hubMat = new THREE.MeshStandardMaterial({ color: 0x2a2c30, roughness: 0.45, metalness: 0.2, side: THREE.DoubleSide });
  const hubDisc = new THREE.Mesh(new THREE.CircleGeometry(0.048, 24), hubMat);
  hubDisc.position.z = 0.014;
  const hubRing = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.006, 8, 20), trim);
  hubRing.position.z = 0.012;
  const hubMark = new THREE.Mesh(new THREE.CircleGeometry(0.016, 16), new THREE.MeshBasicMaterial({ color: 0xc8161d, side: THREE.DoubleSide }));
  hubMark.position.z = 0.018;
  wheelGroup.add(ring, hubDisc, hubRing, hubMark);
  const spokeMat = new THREE.MeshStandardMaterial({ color: 0x3a3d42, roughness: 0.48, metalness: 0.18 });
  [-Math.PI / 2, Math.PI / 6, Math.PI * 5 / 6].forEach(function (a) {
    const spoke = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.086, 0.014), spokeMat);
    spoke.position.set(Math.cos(a) * 0.088, Math.sin(a) * 0.088, 0.006);
    spoke.rotation.z = a + Math.PI / 2;
    wheelGroup.add(spoke);
  });
  const column = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.16, 12), trim);
  column.rotation.x = Math.PI / 2 - 0.64;
  column.position.set(0.32, 0.86, 0.58);
  cockpit.add(column, wheelGroup);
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
    grp.position.set(x, 0.96, 0.83);
    grp.rotation.order = 'YXZ';
    grp.rotation.y = Math.PI;
    grp.rotation.x = 0.12;
    grp.scale.setScalar(0.7);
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
    cockpit.add(grp);
    return { needle: needle, kind: kind };
  }
  const gauges = { tach: makeGauge('tach', 0.46), speed: makeGauge('speed', 0.22) };

  // z kabiny jsou zrcátka vidět v rozích bočních oken (karoserie je v tomto pohledu skrytá)
  mirrors.forEach(function (part) { cockpit.add(part.clone()); });
  cockpit.visible = false;
  root.add(cockpit);
  mergeByMaterial(exterior, new Set([body, cabin]));
  wheels.forEach(function (w) { mergeByMaterial(w.spin); });
  mergeByMaterial(cockpit, new Set([wheelGroup, gauges.tach.needle, gauges.speed.needle]));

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
    root: root, cabin: cabin, body: body, exterior: exterior, roof: new THREE.Group(), wheels: wheels, tailMats: [tailMat], reverseMat: reverseMat,
    cockpit: cockpit, steerWheel: wheelGroup, gauges: gauges,
    exhaust: [{ x: -0.46, y: 0.37, z: -2.18 }, { x: 0.46, y: 0.37, z: -2.18 }]
  };
}
