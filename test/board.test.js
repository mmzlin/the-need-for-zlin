const test = require('node:test');
const assert = require('node:assert');
const vm = require('vm');
const { read, storage } = require('./helpers');

// Server naoko: drží řádky, umí vypadnout, ztratit odpověď nebo odmítnout. net.rows je tabulka vybrané trati a auta,
// ostatní jsou v net.side podle jména.
function setup(opts) {
  const o = opts || {};
  const net = o.net || { rows: [], mode: 'ok', posts: 0 };
  net.side = net.side || {};
  const main = 'times' + (o.track === 'nad' ? '_nad' : '') + (o.car ? '_' + o.car : '');
  const rowsOf = function (url) { const t = url.match(/test\/(\w+)/)[1]; return t === main ? net.rows : net.side[t] || (net.side[t] = []); };
  const clock = { now: 1e12 };
  const store = o.store || storage();
  const D = class extends Date { static now() { return clock.now; } };
  const ticks = [];
  const reply = function (status, body) {
    return { ok: status < 400, status: status, headers: { get: function () { return 'application/json'; } }, json: async function () { return body; } };
  };
  const ctx = vm.createContext({
    console: console, Date: D, AbortController: AbortController, setTimeout: setTimeout, clearTimeout: clearTimeout,
    localStorage: store, location: { search: '' }, URLSearchParams: URLSearchParams, navigator: {}, document: { hidden: false },
    setInterval: function (fn) { ticks.push(fn); return 1; }, clearInterval: function () {},
    fetch: async function (url, req) {
      if (net.mode === 'offline') throw new TypeError('offline');
      net.urls = (net.urls || []).concat(req.method + ' ' + url);
      if (net.mode === 'missing' || (net.noSplits && /times_splits/.test(url))) return reply(404, {});
      if (/times_splits/.test(url)) {
        const all = net.splits = net.splits || [];
        if (req.method === 'POST') { all.push(JSON.parse(req.body)); return reply(201, {}); }
        const q = new URL(url).searchParams;
        return reply(200, all.filter(function (r) { return 'eq.' + r.board === q.get('board') && 'eq.' + r.ref === q.get('ref'); }));
      }
      const rows = rowsOf(url);
      if (req.method !== 'POST') return reply(200, rows.slice().sort(function (a, b) { return a.ms - b.ms; }));
      net.posts++;
      if (net.mode === 'reject') return reply(400, {});
      if (net.mode === 'down') return reply(503, {});
      const row = Object.assign({ id: rows.length + 1 }, JSON.parse(req.body));
      rows.push(row);
      if (net.mode === 'lost') throw new TypeError('odpověď se ztratila');
      return reply(201, [row]);
    }
  });
  ctx.window = { ZLIN_CONFIG: o.local ? {} : { api: 'https://example.test', anon: 'k' }, addEventListener: function () {} };
  ctx.TRACK_FORCE = o.track || 'svahy';
  if (o.car) store.setItem('zlin-js-auto', o.car);
  ['track', 'cars'].forEach(function (n) { vm.runInContext(read('src/' + n + '.js'), ctx); });
  vm.runInContext(read('src/board.js'), ctx);
  const G = vm.runInContext('({ Board, TRACKS, CARS, switchCar })', ctx), Board = G.Board;
  const settle = function () { return new Promise(function (r) { setTimeout(r, 5); }); };
  return {
    Board: Board, net: net, store: store, TRACKS: G.TRACKS, CARS: G.CARS, switchCar: G.switchCar,
    later: async function (ms) { clock.now += ms || 9000; ticks.forEach(function (fn) { fn(); }); await settle(); }
  };
}

test('uložený čas vrátí pořadí', async function () {
  const s = setup({ net: { rows: [{ id: 9, name: 'A', ms: 30, ts: 1 }], mode: 'ok', posts: 0 } });
  await s.Board.init();
  const out = await s.Board.submit('Martin', 45);
  assert.deepStrictEqual([out.state, out.rank], ['saved', 2]);
  assert.strictEqual(s.Board.pending(), 0);
});

test('čas při výpadku počká a odešle se právě jednou', async function () {
  const s = setup();
  await s.Board.init();
  s.net.mode = 'offline';
  assert.strictEqual((await s.Board.submit('A', 45)).state, 'queued');
  await s.later();
  assert.strictEqual(s.Board.pending(), 1);
  s.net.mode = 'ok';
  await s.later();
  await s.later();
  assert.strictEqual(s.Board.pending(), 0);
  assert.strictEqual(s.net.rows.length, 1);
});

test('fronta přežije zavření hry', async function () {
  const a = setup();
  await a.Board.init();
  a.net.mode = 'offline';
  await a.Board.submit('A', 45);
  a.net.mode = 'ok';
  const b = setup({ store: a.store, net: a.net });
  await b.Board.init();
  assert.strictEqual(a.net.rows.length, 1);
  assert.strictEqual(b.Board.pending(), 0);
});

test('ztracená odpověď nevytvoří dvojí zápis', async function () {
  const s = setup();
  await s.Board.init();
  s.net.mode = 'lost';
  assert.strictEqual((await s.Board.submit('A', 45)).state, 'queued');
  s.net.mode = 'ok';
  await s.later();
  assert.strictEqual(s.net.rows.length, 1);
  assert.strictEqual(s.Board.pending(), 0);
});

test('dva rychlé zápisy po sobě dorazí oba', async function () {
  const s = setup();
  await s.Board.init();
  assert.strictEqual((await s.Board.submit('A', 45)).state, 'saved');
  assert.strictEqual((await s.Board.submit('A', 46)).state, 'queued');
  await s.later();
  assert.strictEqual(s.net.rows.length, 2);
});

test('odmítnutý čas se neopakuje, chyba serveru ano', async function () {
  const s = setup();
  await s.Board.init();
  assert.strictEqual((await s.Board.submit('A', 5)).state, 'rejected');
  assert.strictEqual(s.net.posts, 0);
  s.net.mode = 'reject';
  assert.strictEqual((await s.Board.submit('A', 45)).state, 'rejected');
  assert.strictEqual(s.Board.pending(), 0);
  await s.later();
  s.net.mode = 'down';
  assert.strictEqual((await s.Board.submit('A', 45)).state, 'queued');
});

test('druhá trať má na serveru vlastní tabulku a hráči si časy vidí', async function () {
  const a = setup({ track: 'nad' });
  await a.Board.init();
  await a.Board.submit('A', 58);
  assert.deepStrictEqual(a.net.urls.filter(function (u) { return /^POST/.test(u); }), ['POST https://example.test/times_nad']);   // bez mezičasů se do times_splits nic neposílá
  const b = setup({ track: 'nad', net: a.net });
  await b.Board.init();
  assert.deepStrictEqual([b.Board.status(), b.Board.rows()[0].name, b.Board.rows()[0].mine], ['shared', 'A', false]);
});

test('dřívější časy z druhé trati se nahrají jednou a v zařízení zůstanou', async function () {
  const store = storage();
  const old = [{ name: 'Filip', ms: 58.5, ts: 11 }, { name: 'Vilém', ms: 61, ts: 12 }];
  store.setItem('zlin-js-top-v2-nad', JSON.stringify(old));
  const s = setup({ track: 'nad', store: store });
  await s.Board.init();
  for (let i = 0; i < 4; i++) await s.later();
  assert.deepStrictEqual(s.net.rows.map(function (r) { return [r.name, r.ms, r.ts]; }), [['Filip', 58.5, 11], ['Vilém', 61, 12]]);
  const again = setup({ track: 'nad', store: store, net: s.net });
  await again.Board.init();
  await again.later();
  assert.strictEqual(s.net.rows.length, 2);
  assert.strictEqual(JSON.parse(store.getItem('zlin-js-top-v2-nad')).length, 2);
});

test('dokud server tabulku nemá, časy počkají v zařízení a pak se odešlou', async function () {
  const s = setup({ track: 'nad', net: { rows: [], mode: 'missing', posts: 0 } });
  await s.Board.init();
  const out = await s.Board.submit('Jáchym', 59);
  assert.deepStrictEqual([out.state, out.rank, s.Board.status(), s.Board.rows().length], ['saved', 1, 'local', 1]);
  assert.strictEqual(s.Board.canReset(), false);
  s.net.mode = 'ok';
  await s.later(61000);
  await s.later();
  assert.deepStrictEqual([s.Board.status(), s.net.rows.length, s.Board.pending()], ['shared', 1, 0]);
});

test('rekord trati je nejlepší čas všech hráčů, i bez spojení', async function () {
  const s = setup({ track: 'nad', net: { rows: [{ id: 1, name: 'Eva', ms: 55.5, ts: 1 }, { id: 2, name: 'A', ms: 60, ts: 2 }], mode: 'ok', posts: 0 } });
  assert.strictEqual(s.Board.record(s.TRACKS.nad), 0);   // než se ví o serveru, platí prázdná místní tabulka
  await s.Board.init();
  assert.strictEqual(s.Board.record(s.TRACKS.nad), 55.5);
  const off = setup({ track: 'nad', store: s.store, net: { rows: [], mode: 'offline', posts: 0 } });
  await off.Board.init();
  assert.strictEqual(off.Board.record(off.TRACKS.nad), 55.5);
  assert.strictEqual(off.Board.record(off.TRACKS.svahy), 0);
});

const five = function (t) { return [1, 2, 3, 4, 5].map(function (k) { return t * k / 6; }); };
const plain = function (v) { return JSON.parse(JSON.stringify(v)); };

test('mezičas se porovnává s rekordem všech hráčů, ne s vlastní nejlepší jízdou', async function () {
  const a = setup();
  await a.Board.init();
  await a.Board.submit('Ondra', 36, five(36));
  await a.later();
  assert.deepStrictEqual(a.net.splits, [{ board: 'times', ref: 1, splits: five(36) }]);
  const b = setup({ net: a.net });
  b.Board.keepOwn(40, five(40));
  await b.Board.init();
  await b.later();
  assert.deepStrictEqual(plain(b.Board.target()), { kind: 'record', ms: 36, splits: five(36) });
  assert.deepStrictEqual(plain(b.Board.leader()), { ms: 36, name: 'Ondra', mine: false });
  // nový rekord od jiného hráče nahradí ten starý a jeho mezičasy se nepomíchají
  b.Board.keepOwn(35, five(35));
  assert.strictEqual((await b.Board.submit('Martin', 35, five(35))).rank, 1);
  await b.later();
  await a.later();
  await a.later(31000);
  assert.deepStrictEqual([a.Board.target().ms, a.Board.target().splits[0], a.Board.leader().name, a.net.splits.length], [35, 35 / 6, 'Martin', 2]);
  // bez spojení zůstane poslední známý rekord
  const off = setup({ store: a.store, net: { rows: [], mode: 'offline', posts: 0 } });
  await off.Board.init();
  assert.deepStrictEqual([off.Board.target().kind, off.Board.target().ms], ['record', 35]);
});

test('mezičasy dřívějšího rekordu doplní zařízení, na kterém padl', async function () {
  const rows = [{ id: 7, name: 'Ondra', ms: 36, ts: 50 }, { id: 8, name: 'Martin', ms: 38, ts: 60 }];
  const net = { rows: rows, mode: 'ok', posts: 0 };
  const me = setup({ net: net, store: storage({ 'zlin-js-ids': '["8"]', 'zlin-js-bestms-v2': '38', 'zlin-js-splits-v2': JSON.stringify(five(38)) }) });
  await me.Board.init();
  await me.later();
  assert.deepStrictEqual([me.Board.target().kind, (net.splits || []).length], ['own', 0]);   // k cizímu rekordu nic nenahraje
  const holder = setup({ net: net, store: storage({ 'zlin-js-ids': '["7"]', 'zlin-js-bestms-v2': '36', 'zlin-js-splits-v2': JSON.stringify(five(36)) }) });
  await holder.Board.init();
  await holder.later();
  assert.deepStrictEqual(net.splits, [{ board: 'times', ref: 7, splits: five(36) }]);
  await me.later(31000);
  assert.deepStrictEqual([me.Board.target().kind, me.Board.target().ms], ['record', 36]);
  for (let i = 0; i < 4; i++) await holder.later(31000);
  assert.strictEqual(net.splits.length, 1);
});

test('dokud server mezičasy neumí, časy fungují dál a pak se mezičasy doplní', async function () {
  const s = setup({ net: { rows: [], mode: 'ok', posts: 0, noSplits: true } });
  await s.Board.init();
  assert.deepStrictEqual([(await s.Board.submit('A', 36, five(36))).state, s.Board.status()], ['saved', 'shared']);
  await s.later();
  assert.strictEqual(s.Board.target().kind, 'record');   // vlastní rekord zná zařízení i bez serveru
  s.net.noSplits = false;
  await s.later(61000);
  assert.strictEqual(s.net.splits.length, 1);
  s.net.splits[0].splits = [5, 4, 3];   // vadná data ze serveru se nepoužijí
  const b = setup({ net: s.net });
  await b.Board.init();
  await b.later();
  assert.strictEqual(b.Board.target(), null);
});

test('každé auto má na každé trati vlastní tabulku a výměna auta je nemíchá', async function () {
  const s = setup({ net: { rows: [{ id: 1, name: 'Eva', ms: 40, ts: 1 }], mode: 'ok', posts: 0, side: { times_brouk: [{ id: 7, name: 'Děda', ms: 44, ts: 1 }] } } });
  await s.Board.init();
  await s.later();
  assert.deepStrictEqual([s.Board.rows()[0].name, s.Board.record(s.TRACKS.svahy), s.Board.record(s.TRACKS.svahy, s.CARS.brouk), s.Board.record(s.TRACKS.nad, s.CARS.brouk)], ['Eva', 40, 44, 0]);
  assert.strictEqual(s.switchCar('brouk'), true);
  assert.strictEqual(s.Board.rows()[0].name, 'Děda');
  assert.strictEqual((await s.Board.submit('Martin', 43)).rank, 1);
  assert.deepStrictEqual([s.net.rows.length, s.net.side.times_brouk.length, s.Board.record(s.TRACKS.svahy)], [1, 2, 43]);
  s.switchCar('kupe');
  assert.deepStrictEqual([s.Board.rows().length, s.Board.record(s.TRACKS.svahy)], [1, 40]);
  const keys = [];
  Object.values(s.TRACKS).forEach(function (t) { Object.values(s.CARS).forEach(function (c) { keys.push(t.key + c.key + '|' + t.table + c.table); }); });
  assert.deepStrictEqual(keys, ['|times', '-brouk|times_brouk', '-dodavka|times_dodavka', '-kombi|times_kombi', '-nad|times_nad', '-nad-brouk|times_nad_brouk', '-nad-dodavka|times_nad_dodavka', '-nad-kombi|times_nad_kombi']);   // kupé drží původní klíče i tabulky
});

test('čas zajetý autem, na které už nejsem přepnutý, se přesto odešle do jeho tabulky', async function () {
  const s = setup({ car: 'brouk' });
  await s.Board.init();
  s.net.mode = 'offline';
  assert.strictEqual((await s.Board.submit('A', 47)).state, 'queued');
  s.switchCar('kupe');
  s.net.mode = 'ok';
  await s.later(31000);
  await s.later(31000);
  assert.deepStrictEqual([s.net.rows.length, (s.net.side.times || []).length], [1, 0]);
});

test('dvě otevřené karty nezařadí starý čas dvakrát a neztratí čas té druhé', async function () {
  const store = storage({ 'zlin-js-top-v2-brouk': JSON.stringify([{ name: 'Děda', ms: 48, ts: 5 }]) });
  const net = { rows: [], mode: 'missing', posts: 0 };
  const a = setup({ car: 'brouk', store: store, net: net }), b = setup({ car: 'brouk', store: store, net: net });
  await a.Board.init();
  await b.Board.init();
  assert.strictEqual(a.Board.record(a.TRACKS.svahy), 48);   // server tabulku nemá, platí ta v zařízení
  await a.Board.submit('A', 46);
  await b.later(500);
  await b.Board.submit('B', 47);
  assert.deepStrictEqual(JSON.parse(store.getItem('zlin-js-top-v2-brouk')).map(function (r) { return r.name; }), ['A', 'B', 'Děda']);
  net.mode = 'ok';
  for (let k = 0; k < 6; k++) { await a.later(70000); await b.later(70000); }
  assert.deepStrictEqual(net.rows.map(function (r) { return r.name; }).sort(), ['A', 'B', 'Děda']);
});

test('výměna auta přepíše starou volbu v adrese', function () {
  const ctx = vm.createContext({ URL: URL, URLSearchParams: URLSearchParams, localStorage: storage(), location: { href: 'https://x.test/?auto=brouk&trat=1', search: '?auto=brouk&trat=1' } });
  ctx.history = { replaceState: function (a, b, u) { ctx.location.href = u; } };
  vm.runInContext(read('src/cars.js'), ctx);
  assert.strictEqual(vm.runInContext('CAR.id', ctx), 'brouk');
  vm.runInContext("switchCar('kupe')", ctx);
  assert.strictEqual(ctx.location.href, 'https://x.test/?trat=1');
  ctx.localStorage.setItem = function () { throw new Error('plné'); };
  vm.runInContext("switchCar('brouk')", ctx);
  assert.strictEqual(ctx.location.href, 'https://x.test/?trat=1&auto=brouk');   // bez úložiště volbu nese adresa
});

test('staré místní časy první trati se do sdílené tabulky nepřidávají', async function () {
  const store = storage();
  store.setItem('zlin-js-top-v2', JSON.stringify([{ name: 'Starý', ms: 30, ts: 5 }]));
  const s = setup({ store: store });
  await s.Board.init();
  await s.later();
  assert.strictEqual(s.net.rows.length, 0);
});

test('bez serveru zůstane tabulka v zařízení', async function () {
  const s = setup({ local: true });
  await s.Board.init();
  const out = await s.Board.submit('<b>Dlouhé jméno hráče</b>', 45);
  assert.deepStrictEqual([out.state, out.rank], ['saved', 1]);
  assert.ok(s.Board.rows()[0].name.length <= 16 && !/[<>]/.test(s.Board.rows()[0].name));
});
