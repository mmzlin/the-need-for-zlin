// Spustí zdroje hry v Node bez prohlížeče: skutečné Three.js, plátno jen naoko.
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const ROOT = path.join(__dirname, '..');
const read = function (p) { return fs.readFileSync(path.join(ROOT, p), 'utf8'); };
const ORDER = read('build.js').match(/ORDER = \[(.*?)\]/)[1].match(/\w+/g);   // pořadí skriptů jako v sestavené hře

function fakeCanvas() {
  const noop = function () { return { addColorStop: noop }; };
  const g = new Proxy({}, {
    get: function (t, k) {
      if (k in t) return t[k];
      if (k === 'measureText') return function (s) { return { width: String(s).length * 10 }; };
      return k === 'getImageData' || k === 'createImageData'
        ? function (a, b, w, h) { return { data: new Uint8ClampedArray((w || a) * (h || b) * 4) }; }
        : noop;
    },
    set: function (t, k, v) { t[k] = v; return true; }
  });
  return { width: 0, height: 0, style: {}, getContext: function () { return g; } };
}

function storage(data) {
  const map = new Map(Object.entries(data || {}));
  return {
    getItem: function (k) { return map.has(k) ? map.get(k) : null; },
    setItem: function (k, v) { map.set(k, String(v)); },
    removeItem: function (k) { map.delete(k); }
  };
}

function loadWorld(opts) {
  const ctx = vm.createContext({
    console: console,
    document: { createElement: fakeCanvas, createElementNS: fakeCanvas }
  });
  ctx.TRACK_FORCE = opts && opts.track || 'svahy';
  vm.runInContext(read('vendor/three.min.js'), ctx);
  ORDER.slice(0, ORDER.indexOf('gates') + 1).concat('physics').forEach(function (n) {
    vm.runInContext(read('src/' + n + '.js'), ctx, { filename: n + '.js' });
  });
  if (opts && opts.noBatch) vm.runInContext('batchStatic = function () {};', ctx);
  return vm.runInContext('const scene = new THREE.Scene(); buildWorld(scene);' +
    '({ CARS, THREE, scene, ROAD, ROAD_SHIFT, CHECKPOINTS, OBSTACLES, WORLD_HALF, Physics, heightAt, roadDistAt, crossedGate, sharpBends, curveDirection, bendAhead, NAD_ARROWS, NAD_ZEBRAS, NadNet })', ctx);
}

module.exports = { ROOT: ROOT, ORDER: ORDER, read: read, storage: storage, loadWorld: loadWorld };
