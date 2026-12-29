const test = require('node:test');
const assert = require('node:assert');
const vm = require('vm');
const { read } = require('./helpers');

const ctx = vm.createContext({ Math: Math });
vm.runInContext(read('src/controls.js') + read('src/tilt.js') + read('src/quality.js'), ctx);
const Controls = vm.runInContext('Controls', ctx);
const Tilt = vm.runInContext('Tilt', ctx);
const Quality = vm.runInContext('Quality', ctx);

test('prst patří nejbližšímu tlačítku a na hraně nepřeskakuje', function () {
  const rects = [{ key: 'left', left: 10, top: 500, right: 80, bottom: 570 }, { key: 'right', left: 90, top: 500, right: 160, bottom: 570 }];
  assert.strictEqual(Controls.nearest(rects, 40, 530), 'left');
  assert.strictEqual(Controls.nearest(rects, 150, 400), 'right');
  assert.strictEqual(Controls.nearest(rects, 86, 530, 'left'), 'left');
  assert.strictEqual(Controls.nearest(rects, 84, 530, 'right'), 'right');
  assert.strictEqual(Controls.nearest(rects, 91, 530, 'left'), 'right');
});

test('na úzkém displeji je vidět do stran, na širokém se nic nemění', function () {
  const across = function (fov, aspect) { return 2 * Math.atan(Math.tan(fov * Math.PI / 360) * aspect) * 180 / Math.PI; };
  assert.ok(across(Quality.fitFov(60, 0.5, 50), 0.5) > 49);
  assert.ok(Quality.fitFov(60, 0.3, 50) <= 92);
  assert.strictEqual(Quality.fitFov(60, 16 / 9, 50), 60);
  assert.strictEqual(Quality.fitFov(60, 2.16, 50), 60);
});

test('ostrost nepřekročí strop ani na velkém tabletu', function () {
  assert.strictEqual(Quality.ceiling(390, 844, 3, true), 2);
  const q = Quality.ceiling(1032, 1376, 2, true);
  assert.ok(q * q * 1032 * 1376 <= 3e6 + 1);
  assert.strictEqual(Quality.ceiling(1920, 1080, 2, false), 2);
});

function run(gov, frame, seconds) {
  for (let t = 0; t < seconds * 1000;) { const ms = frame(gov.value()); gov.feed(ms); t += ms; }
  return gov.value();
}
const vsync = function (ms) { return Math.ceil(ms / 16.7 - 0.01) * 16.7; };

test('slabá grafika ubere ostrost, dokud hra není plynulá, a nekmitá', function () {
  const gov = Quality.governor({ max: 2, start: 2 });
  const frame = function (q) { return vsync(4 + 9 * q * q); };
  const q = run(gov, frame, 30);
  assert.ok(frame(q) < 17, 'zůstalo ' + q);
  const later = new Set();
  for (let i = 0; i < 20; i++) later.add(run(gov, frame, 3));
  assert.strictEqual(later.size, 1);
});

test('rychlé zařízení se z opatrného začátku dostane na plnou ostrost', function () {
  assert.strictEqual(run(Quality.governor({ max: 2, start: 1.5 }), function () { return 16.7; }, 40), 2);
});

test('úsporný režim s 30 snímky ostrost nesebere', function () {
  assert.strictEqual(run(Quality.governor({ max: 2, start: 1.5 }), function () { return 33.4; }, 40), 1.5);
});

test('chvilkové zaseknutí ani návrat z pozadí nic nezmění', function () {
  const gov = Quality.governor({ max: 2, start: 2 });
  run(gov, function () { return 16.7; }, 3);
  gov.feed(90000); gov.feed(120);
  assert.strictEqual(run(gov, function () { return 16.7; }, 5), 2);
});

test('karoserie se neroztřese ani při 30 nebo 20 snímcích za sekundu', function () {
  const P = require('../src/physics.js');
  for (const fps of [120, 60, 30, 24, 20]) {
    const s = { y: 0.05, v: 0 };
    let late = 0;
    for (let i = 0; i < fps * 3; i++) {
      P.settle(s, 0, 1 / fps);
      if (i > fps) late = Math.max(late, Math.abs(s.y));
    }
    assert.ok(late < 0.002, fps + ' fps: karoserie kmitá o ' + (late * 100).toFixed(1) + ' cm');
  }
  const a = { y: 0.05, v: 0 }, b = { y: 0.05, v: 0 };
  for (let i = 0; i < 30; i++) P.settle(a, 0, 1 / 30);
  for (let i = 0; i < 60; i++) P.settle(b, 0, 1 / 60);
  assert.ok(Math.abs(a.y - b.y) < 0.002, 'pohyb závisí na počtu snímků');
});

// Zařízení držené v ruce: lean = zaklonění od svislice, wheel = natočení jako volant (kladné doleva), roll = náklon do strany.
// Vrací beta a gamma přesně tak, jak je hlásí prohlížeč, pro obraz otočený o angle.
function hold(lean, wheel, roll, angle) {
  const R = Math.PI / 180, l = lean * R, w = wheel * R, o = roll * R;
  let v = [Math.sin(w) * Math.cos(l), Math.cos(w) * Math.cos(l), Math.sin(l)];
  v = [v[0] * Math.cos(o) + v[2] * Math.sin(o), v[1], v[2] * Math.cos(o) - v[0] * Math.sin(o)];
  const d = angle === 90 ? [v[1], -v[0], v[2]] : angle === 180 ? [-v[0], -v[1], v[2]] : angle === 270 ? [-v[1], v[0], v[2]] : v;
  let beta = Math.asin(d[1]), gamma = Math.atan2(-d[0], d[2]);
  if (Math.abs(gamma) > Math.PI / 2) { gamma -= Math.sign(gamma) * Math.PI; beta = Math.sign(beta || 1) * Math.PI - beta; }   // gamma je v prohlížeči jen ±90°
  return Tilt.up(beta / R, gamma / R, angle);
}

test('náklon zatáčí stejně na výšku, na šířku i při různém zaklonění', function () {
  [0, 90, 180, 270].forEach(function (angle) {
    [0, 25, 45, 60].forEach(function (lean) {
      const zero = hold(lean, 0, 0, angle);
      [-30, -10, 10, 30].forEach(function (deg) {
        const a = Tilt.angleFrom(zero, hold(lean, deg, 0, angle)) * 180 / Math.PI;
        assert.ok(Math.abs(a - deg) < 1.5, 'obraz ' + angle + ', zaklonění ' + lean + ', natočení ' + deg + ': ' + a.toFixed(1));
      });
    });
    // skoro naplocho rozhoduje náklon do strany
    const a = Tilt.angleFrom(hold(88, 0, 0, angle), hold(88, 0, 20, angle)) * 180 / Math.PI;
    assert.ok(Math.abs(a - 20) < 3, 'naplocho: ' + a.toFixed(1));
  });
});

test('náklon: střed podle držení, klid uprostřed, plný rejd a plynulý průběh', function () {
  const t = Tilt.create();
  let now = 0;
  const feed = function (wheel, seconds, follow) { for (let i = 0; i < seconds * 60; i++) { now += 1000 / 60; t.feed(hold(40, wheel, 0, 90), now, follow); } return t.axis(); };
  assert.strictEqual(feed(12, 0.1, true), 0);           // hráč drží telefon trochu křivě
  feed(4, 2, true);                                      // a během odpočtu ho srovná
  assert.strictEqual(feed(4.8, 0.5, false), 0, 'chvění ruky zatáčí');
  assert.strictEqual(feed(4 + 30, 0.6, false), 1);
  assert.strictEqual(feed(4 - 30, 0.6, false), -1);
  let last = -1;
  for (let deg = -28; deg <= 28; deg += 1) { const a = feed(4 + deg, 0.5, false); assert.ok(a >= last - 1e-6 && a - last < 0.12, 'skok u ' + deg); last = a; }
  // z klidu do poloviny rejdu má reagovat do desetiny sekundy
  feed(4, 1, false);
  assert.ok(feed(4 + 20, 0.1, false) > 0.45, 'náklon se zpožďuje');
  t.center();
  assert.strictEqual(t.axis(), 0);
});
