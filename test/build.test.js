const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { ROOT, read } = require('./helpers');

const page = read('public/index.html');
const version = (page.match(/game\.min\.js\?v=(\w+)/) || [])[1];

test('stránka i mezipaměť mají stejnou verzi', function () {
  assert.ok(version);
  assert.ok(read('public/sw.js').includes("'nfz-" + version + "'"));
});

test('všechny odkazované soubory v public/ jsou', function () {
  const refs = Array.from(page.matchAll(/(?:src|href|data-doc)="([^":#]+?)(?:\?[^"]*)?"/g), function (m) { return m[1]; });
  const manifest = JSON.parse(read('public/manifest.webmanifest')).icons.map(function (i) { return i.src; });
  refs.concat(manifest, 'og.jpg').forEach(function (f) { assert.ok(fs.existsSync(path.join(ROOT, 'public', f)), f); });
});

test('vývojová stránka načítá stejné skripty jako build', function () {
  const order = read('build.js').match(/ORDER = \[(.*?)\]/)[1].match(/\w+/g);
  const dev = Array.from(read('src/index.html').matchAll(/<script src="(\w+)\.js">/g), function (m) { return m[1]; });
  assert.deepStrictEqual(dev.slice().sort(), order.slice().sort());
});

test('po první návštěvě běží hra i bez sítě', async function () {
  const on = {};
  const cache = new Map();
  const strip = function (u) { return new URL(u, 'https://x.test/hra/').pathname; };
  const caches = {
    open: async function () {
      return { addAll: async function (list) { list.forEach(function (r) { cache.set(strip(r.url), r.url); }); }, put: async function () {} };
    },
    keys: async function () { return []; },
    match: async function (req, o) {
      const u = new URL(req.url || req, 'https://x.test/hra/');
      return !u.search || (o && o.ignoreSearch) ? cache.get(u.pathname) : undefined;
    }
  };
  vm.runInNewContext(read('public/sw.js'), {
    self: { addEventListener: function (n, fn) { on[n] = fn; }, skipWaiting: function () {}, location: { origin: 'https://x.test' }, clients: {} },
    caches: caches, URL: URL, Promise: Promise, Error: Error,
    Request: function (url) { this.url = new URL(url, 'https://x.test/hra/').href; },
    fetch: async function () { throw new TypeError('offline'); }
  });
  let job;
  on.install({ waitUntil: function (p) { job = p; } });
  await job;
  const files = ['', 'game.min.js?v=' + version, 'three.min.js?v=' + version, 'config.js?v=' + version, 'privacy.html'];
  for (const f of files) {
    let out;
    on.fetch({ request: { method: 'GET', mode: 'cors', url: 'https://x.test/hra/' + f }, respondWith: function (p) { out = p; } });
    assert.ok(await out, f);
  }
});
