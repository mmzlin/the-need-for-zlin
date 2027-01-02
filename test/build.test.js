const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { ROOT, ORDER, read } = require('./helpers');

const page = read('public/index.html');
const version = (page.match(/game\.min\.js\?v=(\w+)/) || [])[1];

test('stránka i mezipaměť mají stejnou verzi', function () {
  assert.ok(version);
  assert.ok(read('public/sw.js').includes("'nfz-" + version + "'"));
});

test('všechny odkazované soubory v public/ jsou', function () {
  const refs = Array.from(page.matchAll(/(?:src|href|data-doc)="([^":#]+?)(?:\?[^"]*)?"/g), function (m) { return m[1]; });
  const manifest = JSON.parse(read('public/manifest.webmanifest')).icons.map(function (i) { return i.src; });
  const share = page.match(/og:image" content="https:[^"]*\/(nahled-\w+\.jpg)"/)[1];
  refs.concat(manifest, 'og.jpg', share).forEach(function (f) { assert.ok(fs.existsSync(path.join(ROOT, 'public', f)), f); });
});

test('vývojová stránka načítá stejné skripty ve stejném pořadí jako build', function () {
  const dev = Array.from(read('src/index.html').matchAll(/<script src="(\w+)\.js">/g), function (m) { return m[1]; });
  assert.deepStrictEqual(dev, ORDER);
  assert.deepStrictEqual(fs.readdirSync(path.join(ROOT, 'src')).filter(function (f) { return /\.js$/.test(f); }).sort(), ORDER.map(function (n) { return n + '.js'; }).sort());
});

test('každé auto má na každé trati kartu v menu, naladění i tabulku v databázi a na serveru', function () {
  const ctx = vm.createContext({});
  ['track', 'cars'].forEach(function (n) { vm.runInContext(read('src/' + n + '.js'), ctx); });
  const G = vm.runInContext('({ TRACKS, CARS })', ctx), sql = read('server/times.sql'), html = read('src/index.html');
  const own = read('server/server.js').match(/\[([^\]]*)\]\.forEach\(function \(t\) \{ TABLES/)[1].match(/'\w*'/g).map(function (s) { return 'times' + s.slice(1, -1); });
  const wanted = [], garage = read('src/game.js').match(/const GARAGE = \{(.*)\};/)[1], engine = read('src/engine.js');
  Object.values(G.CARS).forEach(function (c) { assert.ok(garage.includes(c.id + ': [') && engine.includes(c.voice + ': { layers'), c.id); });
  Object.values(G.TRACKS).forEach(function (t) {
    assert.ok(html.includes('data-track="' + t.id + '"') && html.includes('data-best="' + t.id + '"'), t.id);
    Object.values(G.CARS).forEach(function (c) {
      assert.ok(html.includes('data-car="' + c.id + '"'), c.id);
      assert.ok(c.tune[t.id].top > 0 && html.includes('data-top="' + t.id + '"'), c.id + ' ' + t.id);
      wanted.push(t.table + c.table);
    });
  });
  assert.strictEqual(new Set(wanted).size, wanted.length);
  assert.deepStrictEqual(own.slice().sort(), wanted.slice().sort());
  wanted.forEach(function (t) {
    ['create table if not exists public.' + t + ' (', 'alter table public.' + t + ' enable row level security', 'create policy ' + t + '_select on public.' + t + ' ',
      'create policy ' + t + '_insert on public.' + t + ' ', 'create trigger ' + t + '_trim_ai after insert on public.' + t + '\n'].forEach(function (s) { assert.ok(sql.includes(s), s); });
  });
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
