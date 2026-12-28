const test = require('node:test');
const assert = require('node:assert');
const { loadWorld } = require('./helpers');

const W = loadWorld();

function drive(limit) {
  const v = W.Physics.createVehicle();
  const R = W.ROAD;
  const env = { heightAt: W.heightAt, roadDistAt: W.roadDistAt };
  const i0 = 16 + W.ROAD_SHIFT;
  W.Physics.resetVehicle(v, R[i0].x, R[i0].z, Math.atan2(R[i0 + 1].x - R[i0 - 1].x, R[i0 + 1].z - R[i0 - 1].z));
  const wrap = function (a) { return Math.atan2(Math.sin(a), Math.cos(a)); };
  let h = i0, passed = 0, t = 0, hits = 0;
  while (passed < W.CHECKPOINTS.length && t < 240) {
    let best = Infinity, at = h;
    for (let i = Math.max(0, h - 10); i < Math.min(R.length, h + 40); i++) {
      const d = Math.hypot(R[i].x - v.x, R[i].z - v.z);
      if (d < best) { best = d; at = i; }
    }
    h = at;
    const p = R[Math.min(R.length - 1, h + 6 + Math.round(v.speed * 0.45))];
    const axis = Math.max(-1, Math.min(1, wrap(Math.atan2(p.x - v.x, p.z - v.z) - v.th) * 3));
    const x = v.x, z = v.z;
    W.Physics.step(v, { left: false, right: false, hand: false, axis: axis, gas: v.speed < limit, brake: v.speed > limit + 2 }, 1 / 240, env);
    W.Physics.collide(v, W.OBSTACLES, function () { hits++; });
    if (W.crossedGate(W.CHECKPOINTS[passed], x, z, v.x, v.z) === 'pass') passed++;
    t += 1 / 240;
  }
  return { passed: passed, t: t, hits: hits, v: v };
}

test('trať má pět bran a cíl, v pořadí', function () {
  assert.strictEqual(W.CHECKPOINTS.length, 6);
  assert.ok(W.CHECKPOINTS[5].finish);
  W.CHECKPOINTS.forEach(function (c, i) { if (i) assert.ok(c.idx > W.CHECKPOINTS[i - 1].idx); });
});

test('na vozovce nestojí žádná překážka', function () {
  W.OBSTACLES.forEach(function (o) {
    if (o.type === 'circle') assert.ok(W.roadDistAt(o.x, o.z) - o.r > 3.6, 'sloup u silnice ' + o.x + ', ' + o.z);
  });
});

test('trať jde projet od startu do cíle bez nárazu', function () {
  const r = drive(15);
  assert.strictEqual(r.passed, 6);
  assert.strictEqual(r.hits, 0);
  assert.ok(r.t > 20 && r.t < 120, 'čas ' + r.t);
});

test('brána se počítá jen mezi sloupy a ve směru jízdy', function () {
  const c = W.CHECKPOINTS[0];
  const at = function (along, side) { return [c.x + c.tx * along + c.rx * side, c.z + c.tz * along + c.rz * side]; };
  const go = function (a, b) { return W.crossedGate(c, a[0], a[1], b[0], b[1]); };
  assert.strictEqual(go(at(-1, 0), at(1, 0)), 'pass');
  assert.strictEqual(go(at(-1, 6), at(1, 6)), 'miss');
  assert.strictEqual(go(at(1, 0), at(-1, 0)), null);
});

test('dávkování nic nezahodí a ubere objekty', function () {
  const stats = function (scene) {
    let tris = 0, meshes = 0;
    scene.traverse(function (o) {
      if (!o.isMesh) return;
      if (!o.isInstancedMesh) meshes++;
      const g = o.geometry;
      tris += (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1);
    });
    return { tris: tris, meshes: meshes };
  };
  const plain = loadWorld({ noBatch: true });
  const a = stats(plain.scene), b = stats(W.scene);
  assert.strictEqual(b.tris, a.tris);
  assert.ok(b.meshes < a.meshes, a.meshes + ' -> ' + b.meshes);
  assert.strictEqual(W.OBSTACLES.length, plain.OBSTACLES.length);
});

test('okna žádného domu nezasahují do terénu', function () {
  const w = loadWorld({ noBatch: true });
  const P = new w.THREE.Vector3(), Q = new w.THREE.Vector3(), N = new w.THREE.Vector3();
  let walls = 0;
  const buried = [];
  w.scene.updateMatrixWorld(true);
  w.scene.traverse(function (o) {
    if (!o.isMesh || !(Array.isArray(o.material) ? o.material : [o.material]).some(function (m) { return m.emissiveMap; })) return;
    const pos = o.geometry.attributes.position, nrm = o.geometry.attributes.normal, idx = o.geometry.index;
    for (let i = 0; i < idx.count; i += 3) {
      // spodní hrana každého trojúhelníku stěny, vzorkovaná po půl metru
      const v = [0, 1, 2].map(function (k) { return idx.getX(i + k); });
      N.fromBufferAttribute(nrm, v[0]).transformDirection(o.matrixWorld);
      if (Math.abs(N.y) > 0.5) continue;
      const pts = v.map(function (k) { return P.fromBufferAttribute(pos, k).applyMatrix4(o.matrixWorld).clone(); }).sort(function (a, b) { return a.y - b.y; });
      if (pts[1].y - pts[0].y > 0.01) continue;
      walls++;
      const steps = Math.ceil(pts[0].distanceTo(pts[1]) * 2);
      for (let s = 0; s <= steps; s++) {
        Q.lerpVectors(pts[0], pts[1], s / steps).addScaledVector(N, 0.1);
        if (w.heightAt(Q.x, Q.z) > Q.y) { buried.push([Q.x, Q.z]); break; }
      }
    }
  });
  assert.ok(walls > 500, 'stěn s okny je jen ' + walls);
  assert.strictEqual(buried.length, 0, buried.length + ' z ' + walls + ' stěn má okna v zemi');
});
