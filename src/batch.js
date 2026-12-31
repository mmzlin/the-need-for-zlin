// Dávkování statického světa. Vzhled nemění, jen šetří práci grafice:
// 1) drobné pevné díly se stejným materiálem se v jednom dílku mapy slijí do jedné sítě,
// 2) stěny domů se stejným materiálem se kreslí naráz,
// 3) instancované stromy, keře a město i síť terénu se rozdělí na dílky, aby se kreslilo jen to, co je v záběru.
// Volá se jednou, na konci buildWorld. Co se hýbe (lampy, tabule na startu), zůstává stranou.
const BATCH_CELL = 180;
const SPLIT_MIN_TRIS = 8000;   // menší skupiny je levnější kreslit vcelku

function cellKey(x, z) { return Math.floor(x / BATCH_CELL) + ':' + Math.floor(z / BATCH_CELL); }

function groupInto(map, key, item) {
  const list = map.get(key);
  if (list) list.push(item); else map.set(key, [item]);
}

// Geometrie se stejnými daty, ale vlastním rozsahem. Atributy se sdílejí, v paměti grafiky jsou jednou.
function shareGeometry(geo, index, sphere) {
  const out = new THREE.BufferGeometry();
  Object.keys(geo.attributes).forEach(function (name) { out.setAttribute(name, geo.attributes[name]); });
  out.setIndex(index);
  out.boundingSphere = sphere;
  return out;
}

function splitInstanced(mesh) {
  const cells = new Map();
  const size = mesh.userData.reach ? BATCH_CELL / 2 : BATCH_CELL;   // tráva má menší dílky, ať se dobře vypíná
  const m = new THREE.Matrix4();
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, m);
    groupInto(cells, Math.floor(m.elements[12] / size) + ':' + Math.floor(m.elements[14] / size), i);
  }
  mesh.geometry.computeBoundingSphere();
  const parts = [];
  cells.forEach(function (ids) {
    const box = new THREE.Box3();
    const ball = new THREE.Sphere();
    const geo = shareGeometry(mesh.geometry, mesh.geometry.index, null);
    const part = new THREE.InstancedMesh(geo, mesh.material, ids.length);
    ids.forEach(function (id, k) {
      mesh.getMatrixAt(id, m);
      part.setMatrixAt(k, m);
      ball.copy(mesh.geometry.boundingSphere).applyMatrix4(m);
      box.expandByPoint(ball.center.clone().addScalar(ball.radius));
      box.expandByPoint(ball.center.clone().addScalar(-ball.radius));
      if (mesh.instanceColor) {
        const c = new THREE.Color().fromArray(mesh.instanceColor.array, id * 3);
        part.setColorAt(k, c);
      }
    });
    geo.boundingSphere = box.getBoundingSphere(new THREE.Sphere());
    part.frustumCulled = true;   // r128 ho u instancí sám vypíná
    part.castShadow = mesh.castShadow;
    part.receiveShadow = mesh.receiveShadow;
    part.renderOrder = mesh.renderOrder;
    if (mesh.customDepthMaterial) part.customDepthMaterial = mesh.customDepthMaterial;
    if (mesh.userData.reach) { part.userData.reach = mesh.userData.reach; NEAR_ONLY.push(part); }
    parts.push(part);
  });
  return parts;
}

// Rozdělí velkou indexovanou síť (terén) podle polohy trojúhelníků.
function splitByCells(mesh) {
  const geo = mesh.geometry;
  const pos = geo.attributes.position;
  const idx = geo.index.array;
  const cells = new Map();
  for (let i = 0; i < idx.length; i += 3) {
    groupInto(cells, cellKey(pos.getX(idx[i]), pos.getZ(idx[i])), i);
  }
  const parts = [];
  cells.forEach(function (tris) {
    const own = new Uint32Array(tris.length * 3);
    const box = new THREE.Box3();
    const p = new THREE.Vector3();
    tris.forEach(function (start, k) {
      for (let v = 0; v < 3; v++) {
        own[k * 3 + v] = idx[start + v];
        box.expandByPoint(p.fromBufferAttribute(pos, idx[start + v]));
      }
    });
    const part = new THREE.Mesh(
      shareGeometry(geo, new THREE.BufferAttribute(own, 1), box.getBoundingSphere(new THREE.Sphere())),
      mesh.material
    );
    part.castShadow = mesh.castShadow;
    part.receiveShadow = mesh.receiveShadow;
    parts.push(part);
  });
  return parts;
}

function materialKey(mat) {
  return [
    mat.type, mat.color.getHex(), mat.emissive ? mat.emissive.getHex() : '', mat.specular ? mat.specular.getHex() : '',
    mat.shininess || '', mat.map ? mat.map.uuid : '', mat.emissiveMap ? mat.uuid : '', mat.alphaTest || 0, mat.side, mat.flatShading ? 1 : 0,
    mat === LAMP_LIGHT ? 1 : 0
  ].join('|');
}

function mergeMeshes(meshes) {
  let verts = 0, count = 0;
  meshes.forEach(function (o) {
    verts += o.geometry.attributes.position.count;
    count += o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count;
  });
  const pos = new Float32Array(verts * 3), nrm = new Float32Array(verts * 3), uv = new Float32Array(verts * 2);
  const idx = new Uint32Array(count);
  const p = new THREE.Vector3();
  const nm = new THREE.Matrix3();
  let v0 = 0, i0 = 0;
  meshes.forEach(function (o) {
    const a = o.geometry.attributes;
    const n = a.position.count;
    nm.getNormalMatrix(o.matrixWorld);
    for (let i = 0; i < n; i++) {
      p.fromBufferAttribute(a.position, i).applyMatrix4(o.matrixWorld).toArray(pos, (v0 + i) * 3);
      p.fromBufferAttribute(a.normal, i).applyMatrix3(nm).normalize().toArray(nrm, (v0 + i) * 3);
    }
    uv.set(a.uv.array, v0 * 2);
    const src = o.geometry.index;
    const len = src ? src.count : n;
    for (let i = 0; i < len; i++) idx[i0 + i] = v0 + (src ? src.getX(i) : i);
    v0 += n;
    i0 += len;
  });
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nrm, 3));
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  geo.setIndex(new THREE.BufferAttribute(idx, 1));
  const mesh = new THREE.Mesh(geo, meshes[0].material);
  mesh.castShadow = meshes[0].castShadow;
  mesh.receiveShadow = meshes[0].receiveShadow;
  return mesh;
}

// Dům má šest stěn, ale jen dva materiály. Stěny se seřadí podle materiálu, aby stačila dvě kreslení místo šesti.
function joinFaces(mesh) {
  const geo = mesh.geometry;
  const byMat = new Map();
  geo.groups.forEach(function (g) { groupInto(byMat, mesh.material[g.materialIndex], g); });
  if (byMat.size === geo.groups.length) return;
  const old = geo.index.array;
  const idx = [];
  const mats = [];
  geo.clearGroups();
  byMat.forEach(function (faces, mat) {
    const start = idx.length;
    faces.forEach(function (g) { for (let i = 0; i < g.count; i++) idx.push(old[g.start + i]); });
    geo.addGroup(start, idx.length - start, mats.length);
    mats.push(mat);
  });
  geo.setIndex(idx);
  mesh.material = mats;
}

function canMerge(o) {
  const m = o.material, a = o.geometry.attributes;
  return !m.transparent && !m.polygonOffset && !m.vertexColors && m.color && o.renderOrder === 0 &&
    !o.children.length && a.position && a.normal && a.uv;
}

function batchStatic(scene, movable) {
  scene.updateMatrixWorld(true);
  const moving = new Set(LAMPS.map(function (l) { return l.group; }).concat(movable));
  const groups = new Map();
  const instanced = [];
  const large = [];
  (function walk(node) {
    if (moving.has(node)) return;
    node.children.forEach(walk);
    if (node.isInstancedMesh) {
      const g = node.geometry;
      const tris = (g.index ? g.index.count : g.attributes.position.count) / 3 * node.count;
      if (tris > SPLIT_MIN_TRIS) instanced.push(node);
      return;
    }
    if (!node.isMesh) return;
    if (Array.isArray(node.material)) { joinFaces(node); return; }
    const geo = node.geometry;
    if (!geo.boundingSphere) geo.computeBoundingSphere();
    if (geo.boundingSphere.radius > BATCH_CELL) {
      if (geo.index && geo.index.count > 60000) large.push(node);
      return;
    }
    if (!canMerge(node)) return;
    const e = node.matrixWorld.elements;
    groupInto(groups, [cellKey(e[12], e[14]), materialKey(node.material), node.castShadow, node.receiveShadow].join('#'), node);
  })(scene);

  groups.forEach(function (list) {
    if (list.length < 2) return;
    scene.add(mergeMeshes(list));
    list.forEach(function (o) { o.parent.remove(o); o.geometry.dispose(); });
  });
  instanced.concat(large).forEach(function (o) {
    const parts = o.isInstancedMesh ? splitInstanced(o) : splitByCells(o);
    if (!parts.length) return;
    parts.forEach(function (part) { scene.add(part); });
    o.parent.remove(o);
  });
  // Nic z toho se už nepohne, matice se nemusí počítat každý snímek.
  scene.children.forEach(function (o) {
    if (o.isMesh) o.matrixAutoUpdate = false;
  });
}
