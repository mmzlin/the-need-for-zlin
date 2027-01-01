const test = require('node:test');
const assert = require('node:assert');
const { loadWorld } = require('./helpers');

const W = loadWorld();

function drive(W, limit) {
  const v = W.Physics.createVehicle();
  const R = W.ROAD;
  const env = { heightAt: W.heightAt, roadDistAt: W.roadDistAt }, places = [];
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
    W.Physics.collide(v, W.OBSTACLES, function () { hits++; places.push([Math.round(v.x), Math.round(v.z)]); });
    if (W.crossedGate(W.CHECKPOINTS[passed], x, z, v.x, v.z) === 'pass') passed++;
    t += 1 / 240;
  }
  return { passed: passed, t: t, hits: hits, places: places, v: v };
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
  const r = drive(W, 15);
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

function buriedWindows(w) {
  const P = new w.THREE.Vector3(), Q = new w.THREE.Vector3(), N = new w.THREE.Vector3();
  let walls = 0;
  const buried = [];
  w.scene.updateMatrixWorld(true);
  w.scene.traverse(function (o) {
    if (o.userData.door) return;   // vrata a dveře začínají u země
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
  return { walls: walls, buried: buried };
}

test('okna žádného domu nezasahují do terénu', function () {
  ['svahy', 'nad'].forEach(function (track) {
    const r = buriedWindows(loadWorld({ noBatch: true, track: track }));
    assert.ok(r.walls > 500, track + ': stěn s okny je jen ' + r.walls);
    assert.strictEqual(r.buried.length, 0, track + ': ' + r.buried.length + ' z ' + r.walls + ' stěn má okna v zemi ' + JSON.stringify(r.buried.slice(0, 5)));
  });
});

// ---- druhá trať, Nad Stráněmi

const N = loadWorld({ track: 'nad' });

test('druhá trať vede skutečnými ulicemi a brány jsou v pořadí', function () {
  assert.strictEqual(N.CHECKPOINTS.length, 6);
  N.CHECKPOINTS.forEach(function (c, i) { if (i) assert.ok(c.idx > N.CHECKPOINTS[i - 1].idx); });
  const near = function (x, z) { return Math.min.apply(null, N.ROAD.map(function (p) { return Math.hypot(p.x - x, p.z - z); })); };
  [[-65, 24], [21, -138], [-62, -168], [-200, -241], [-265, -100], [-200, 23.5], [104, -20]].forEach(function (p) { assert.ok(near(p[0], p[1]) < 4, 'mimo trasu ' + p); });
  assert.ok(Math.abs(N.CHECKPOINTS[5].x - 205) < 4, 'cíl má být u č. p. 4686');
});

test('na vozovce ani na chodníku druhé trati nic nestojí v cestě', function () {
  const poles = N.OBSTACLES.filter(function (o) { return o.type === 'circle' && N.roadDistAt(o.x, o.z) - o.r <= 3.6; });
  assert.strictEqual(poles.length, 0);
  N.OBSTACLES.forEach(function (o) {
    if (o.type !== 'box') return;
    N.ROAD.forEach(function (p) {
      const dx = p.x - o.cx, dz = p.z - o.cz, a = Math.max(0, Math.abs(dx * o.ux + dz * o.uz) - o.hw), b = Math.max(0, Math.abs(-dx * o.uz + dz * o.ux) - o.hd);
      assert.ok(Math.hypot(a, b) > 3.6, 'překážka u trati ' + o.cx + ', ' + o.cz);
    });
  });
});

test('druhá trať jde projet od startu do cíle bez nárazu', function () {
  [11, 14].forEach(function (limit) {
    const r = drive(N, limit);
    assert.strictEqual(r.passed, 6);
    assert.strictEqual(r.hits, 0, 'nárazy ' + JSON.stringify(r.places.slice(0, 4)));
  });
});

test('terén nikde nevykukuje nad vozovkou druhé trati', function () {
  N.ROAD.forEach(function (p) { assert.ok(N.heightAt(p.x, p.z) < p.y + 0.15, 'terén nad silnicí ' + p.x + ', ' + p.z); });
});

test('směr zatáčky na značkách odpovídá trati', function () {
  [W, N].forEach(function (w) {
    w.sharpBends().forEach(function (t) {
      // kam se trať odchýlí od původního směru: vpravo je při pohledu po směru jízdy (−tz, tx)
      const a = w.ROAD[t.i - 16], b = w.ROAD[t.i - 12], c = w.ROAD[t.i + 16], tx = b.x - a.x, tz = b.z - a.z;
      const right = (c.x - a.x) * -tz + (c.z - a.z) * tx > 0;
      assert.strictEqual(t.angle > 0, right, 'zatáčka u vzorku ' + t.i);
      assert.strictEqual(w.curveDirection(t.i), right ? 'curveR' : 'curveL');
    });
  });
});

test('značení na vozovce se nepřekrývá', function () {
  const solid = N.NAD_ARROWS.map(function (a) {   // body uvnitř trojúhelníků každé šipky
    const p = a.mesh.geometry.attributes.position, x = a.mesh.geometry.index.array, out = [];
    for (let i = 0; i < x.length; i += 3) for (let u = 0; u <= 4; u++) for (let v = 0; v <= 4 - u; v++) {
      const w = [u / 4, v / 4, 1 - (u + v) / 4];
      out.push([0, 1, 2].reduce(function (s, k) { return s + w[k] * p.getX(x[i + k]); }, 0), [0, 1, 2].reduce(function (s, k) { return s + w[k] * p.getZ(x[i + k]); }, 0));
    }
    return out;
  });
  const gap = function (a, b) { let d = Infinity; for (let i = 0; i < a.length; i += 2) for (let j = 0; j < b.length; j += 2) d = Math.min(d, Math.hypot(a[i] - b[j], a[i + 1] - b[j + 1])); return d; };
  for (let i = 0; i < solid.length; i++) for (let j = i + 1; j < solid.length; j++) assert.ok(gap(solid[i], solid[j]) > 0.25, 'šipky ' + i + ' a ' + j);
  N.NAD_ZEBRAS.forEach(function (z) {
    solid.forEach(function (s, k) {
      for (let i = 0; i < s.length; i += 2) {
        const f = N.NadNet.frame(z.s, z.i + 2), dx = s[i] - f.x, dz = s[i + 1] - f.z;
        assert.ok(!(Math.abs(dx * f.px + dz * f.pz) < z.s.hw && Math.abs(dx * f.tx + dz * f.tz) < 2.2), 'šipka ' + k + ' na přechodu');
      }
    });
  });
});

test('šipky na vozovce jsou před každou zatáčkou a leží na silnici', function () {
  N.scene.updateMatrixWorld(true);
  N.NAD_ARROWS.forEach(function (a) {
    const p = a.mesh.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) assert.ok(N.roadDistAt(p.getX(i), p.getZ(i)) < 3.6, 'šipka mimo vozovku ' + p.getX(i) + ', ' + p.getZ(i));
  });
  N.sharpBends().forEach(function (t) {
    const q = N.ROAD[t.i - 30];
    assert.ok(N.NAD_ARROWS.some(function (a) { const p = a.mesh.geometry.attributes.position; return Math.hypot(p.getX(0) - q.x, p.getZ(0) - q.z) < 6; }), 'chybí šipka před zatáčkou ' + t.i);
  });
});

test('naladění vozu: první trať zůstává na 120 km/h, druhá je rychlejší', function () {
  const flat = { heightAt: function () { return 0; }, roadDistAt: function () { return 0; } };
  const top = function (w, seconds) {
    const v = w.Physics.createVehicle();
    w.Physics.resetVehicle(v, 0, 0, 0);
    for (let i = 0; i < seconds * 240; i++) { w.Physics.step(v, { gas: true }, 1 / 240, flat); assert.ok(v.rpm <= 7001); }
    return [v.speed * 3.6, v.gear];
  };
  const a = top(W, 40), b = top(N, 40);
  assert.ok(a[0] > 110 && a[0] <= 120.1, 'první trať ' + a[0]);
  assert.ok(b[0] > 185 && b[0] <= 200.1, 'druhá trať ' + b[0]);
  assert.strictEqual(b[1], 6);
  assert.ok(top(N, 6)[0] > top(W, 6)[0] * 1.35, 'zrychlení druhé trati je málo vyšší');
});

test('Brouk, dodávka i kombi projedou obě tratě bez nárazu a drží svoje maximum', function () {
  const flat = { heightAt: function () { return 0; }, roadDistAt: function () { return 0; } };
  [[W, 'svahy', 105, 4, 'brouk'], [N, 'nad', 175, 4, 'brouk'], [W, 'svahy', 105, 5, 'dodavka'], [N, 'nad', 155, 5, 'dodavka'], [W, 'svahy', 215, 6, 'kombi'], [N, 'nad', 215, 6, 'kombi']].forEach(function (q) {
    const w = q[0], P = w.Physics, car = w.CARS[q[4]];
    P.use(car, q[1]);
    try {
      const r = drive(w, 15);
      assert.deepStrictEqual([r.passed, r.hits], [6, 0], q[4] + ' ' + q[1] + ' ' + JSON.stringify(r.places.slice(0, 3)));
      const v = P.createVehicle();
      P.resetVehicle(v, 0, 0, 0);
      for (let k = 0; k < 40 * 240; k++) { P.step(v, { gas: true }, 1 / 240, flat); assert.ok(v.rpm <= P.SPEC.redline + 201); }
      assert.ok(v.speed > q[2] / 3.6 && v.speed <= car.tune[q[1]].top + 0.1, q[4] + ' ' + q[1] + ' ' + v.speed * 3.6);
      assert.strictEqual(v.gear, q[3]);
      // smyk na ruční brzdu se dá vyrovnat a auto nezůstane v hodinách
      for (let k = 0; k < 0.5 * 240; k++) P.step(v, { left: true, hand: true }, 1 / 240, flat);
      for (let k = 0; k < 4 * 240; k++) P.step(v, { brake: true }, 1 / 240, flat);
      assert.ok(isFinite(v.x) && v.speed < 30);
    } finally { P.use(w.CARS.kupe, q[1]); }
  });
});

test('dodávka táhne předkem: protáčí přední kola, plyn v zatáčce ji tlačí ven a ubrání ji stočí', function () {
  const flat = { heightAt: function () { return 0; }, roadDistAt: function () { return 0; } }, P = N.Physics;
  const turn = function (gas) {   // stočení za sekundu v zatáčce při stejné rychlosti
    const v = P.createVehicle();
    P.resetVehicle(v, 0, 0, 0);
    v.vz = 15; v.u = 15; v.prevGas = 1;
    for (let i = 0; i < 240; i++) { P.step(v, { left: true, gas: gas }, 1 / 240, flat); const k = 15 / Math.max(1, v.speed); v.vx *= k; v.vz *= k; }
    return v.th;
  };
  try {
    P.use(N.CARS.dodavka, 'nad');
    const v = P.createVehicle();
    P.resetVehicle(v, 0, 0, 0);
    for (let i = 0; i < 120; i++) P.step(v, { gas: true }, 1 / 240, flat);
    assert.ok(v.spinF > v.spinR + 1, 'přední ' + v.spinF + ', zadní ' + v.spinR);
    const push = turn(true), tuck = turn(false);
    P.use(N.CARS.brouk, 'nad');
    const rear = turn(true), off = turn(false);
    assert.ok(push < tuck && rear > off, [push, tuck, rear, off].join(' '));
  } finally { P.use(N.CARS.kupe, 'nad'); }
});

test('sériové kombi má na obou tratích stejný výkon a zrychlí jako skutečné', function () {
  const flat = { heightAt: function () { return 0; }, roadDistAt: function () { return 0; } }, P = N.Physics, car = N.CARS.kombi;
  assert.deepStrictEqual(car.tune.svahy, car.tune.nad);
  try {
    P.use(car, 'nad');
    const v = P.createVehicle();
    P.resetVehicle(v, 0, 0, 0);
    let s = 0;
    while (v.speed < 100 / 3.6 && s < 20) { P.step(v, { gas: true }, 1 / 240, flat); s += 1 / 240; }
    assert.ok(s > 8.1 && s < 8.9, 'z 0 na 100 za ' + s);   // továrně 8,5 s
    assert.strictEqual(Math.round(car.tune.nad.top * 3.6), 224);
  } finally { P.use(N.CARS.kupe, 'nad'); }
});

test('výměna auta vrátí vlastnosti kupé přesně tam, kde byly', function () {
  const before = JSON.stringify([N.Physics.tuning, N.Physics.SPEC]);
  N.Physics.use(N.CARS.brouk, 'nad');
  assert.notStrictEqual(JSON.stringify([N.Physics.tuning, N.Physics.SPEC]), before);
  N.Physics.use(N.CARS.kupe, 'nad');
  assert.strictEqual(JSON.stringify([N.Physics.tuning, N.Physics.SPEC]), before);
});

test('smyčky motoru navazují beze švu a nepřebuzují', function () {
  const E = require('../src/engine.js');
  ['boxer', 'diesel', 'tdi', 'v8'].forEach(function (voice) { E.use(voice); [0, 3, 6].map(function (i) { return E.layers()[i]; }).forEach(function (rpm) {
    [true, false].forEach(function (on) {
      E.get(rpm, on).forEach(function (d) {
        let peak = 0, step = 0;
        for (let i = 1; i < d.length; i++) { peak = Math.max(peak, Math.abs(d[i])); step = Math.max(step, Math.abs(d[i] - d[i - 1])); }
        assert.ok(peak > 0.2 && peak < 1, rpm + ' špička ' + peak);
        assert.ok(Math.abs(d[0] - d[d.length - 1]) <= step, rpm + ' lupne ve smyčce');
      });
    });
  }); });
});

test('výhled na zatáčku funguje na celé trati i v cíli', function () {
  [W, N].forEach(function (w) {
    for (let i = 0; i < w.ROAD.length; i++) [34, 60, 120, 400].forEach(function (reach) {
      const b = w.bendAhead(i, reach);
      assert.ok(isFinite(b.angle) && b.at <= reach);
    });
  });
});

test('styly v index.html mají spárované závorky', function () {
  const css = require('fs').readFileSync(require('path').join(__dirname, '../src/index.html'), 'utf8').match(/<style>([\s\S]*?)<\/style>/)[1].replace(/\/\*[\s\S]*?\*\//g, '');
  let depth = 0;
  css.split('').forEach(function (c) { if (c === '{') depth++; else if (c === '}') depth--; assert.ok(depth >= 0, 'závorka navíc'); });
  assert.equal(depth, 0);
});
