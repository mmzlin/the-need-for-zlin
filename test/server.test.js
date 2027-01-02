const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const http = require('http');
const os = require('os');
const path = require('path');
const { spawn } = require('child_process');
const { ROOT } = require('./helpers');

const PORT = 18000 + process.pid % 1000;
const BASE = 'http://127.0.0.1:' + PORT;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'zlin-'));
let proc;

function raw(p) {
  return new Promise(function (resolve, reject) {
    http.get({ port: PORT, host: '127.0.0.1', path: p }, function (r) { r.resume(); resolve(r.statusCode); }).on('error', reject);
  });
}
function post(body, ip) {
  return fetch(BASE + '/api/times', { method: 'POST', body: body, headers: { 'X-Forwarded-For': ip } });
}

test.before(async function () {
  proc = spawn(process.execPath, [path.join(ROOT, 'server/server.js')], {
    env: Object.assign({}, process.env, { PORT: String(PORT), DATA_FILE: path.join(dir, 'times.json'), ADMIN_TOKEN: 'test' })
  });
  await new Promise(function (resolve, reject) { proc.stdout.once('data', resolve); proc.once('exit', reject); });
});
test.after(function () { proc.kill(); fs.rmSync(dir, { recursive: true, force: true }); });

test('vadná adresa server neshodí a ven ze složky se nedostane', async function () {
  assert.strictEqual(await raw('/%'), 400);
  assert.strictEqual(await raw('/..%2fpackage.json'), 404);
  assert.strictEqual(await raw('/'), 200);
});

test('zápis hlídá meze, četnost a pořadí', async function () {
  assert.strictEqual((await post('{"name":"A","ms":5}', '1.1.1.1')).status, 400);
  assert.strictEqual((await post('nesmysl', '1.1.1.2')).status, 400);
  assert.strictEqual((await post('{"name":"B","ms":50}', '1.1.1.3')).status, 200);
  assert.strictEqual((await post('{"name":"B","ms":51}', '1.1.1.3')).status, 429);
  assert.strictEqual((await post('{"name":"C","ms":40}', '1.1.1.4')).status, 200);
  const rows = await (await fetch(BASE + '/api/times')).json();
  assert.deepStrictEqual(rows.map(function (r) { return r.name; }), ['C', 'B']);
});

test('Brouk a dodávka mají na obou tratích vlastní tabulky', async function () {
  let n = 0;
  for (const t of ['times_brouk', 'times_nad_brouk', 'times_dodavka', 'times_nad_dodavka', 'times_kombi', 'times_nad_kombi']) {
    const res = await fetch(BASE + '/api/' + t, { method: 'POST', body: JSON.stringify({ name: t, ms: 49 }), headers: { 'X-Forwarded-For': '4.4.4.' + n++ } });
    assert.strictEqual(res.status, 200);
    assert.deepStrictEqual((await (await fetch(BASE + '/api/' + t)).json()).map(function (r) { return r.name; }), [t.slice(0, 16)]);
  }
  assert.ok((await (await fetch(BASE + '/api/times')).json()).every(function (r) { return !/^times/.test(r.name); }));
});

test('tabulka drží jen 10 nejrychlejších časů', async function () {
  for (let i = 0; i < 12; i++) {
    assert.strictEqual((await post(JSON.stringify({ name: 'H' + i, ms: 30 + i }), '2.2.2.' + i)).status, 200);
  }
  const rows = await (await fetch(BASE + '/api/times')).json();
  assert.strictEqual(rows.length, 10);
  assert.deepStrictEqual(rows.map(function (r) { return r.ms; }), [30, 31, 32, 33, 34, 35, 36, 37, 38, 39]);
  assert.strictEqual((await post('{"name":"Pomalý","ms":90}', '2.2.3.1')).status, 200);
  assert.ok((await (await fetch(BASE + '/api/times')).json()).every(function (r) { return r.ms < 40; }));
});

test('každá trať má vlastní časy', async function () {
  const res = await fetch(BASE + '/api/times_nad', { method: 'POST', body: '{"name":"Nad","ms":58}', headers: { 'X-Forwarded-For': '3.3.3.3' } });
  assert.strictEqual(res.status, 200);
  const nad = await (await fetch(BASE + '/api/times_nad')).json(), first = await (await fetch(BASE + '/api/times')).json();
  assert.deepStrictEqual(nad.map(function (r) { return r.name; }), ['Nad']);
  assert.ok(first.length === 10 && first.every(function (r) { return r.name !== 'Nad'; }));
  assert.strictEqual(await raw('/api/neco'), 404);
});

test('mazat jde jen se správným heslem', async function () {
  const del = function (token) { return fetch(BASE + '/api/times', { method: 'DELETE', headers: { Authorization: 'Bearer ' + token } }); };
  assert.strictEqual((await del('spat')).status, 403);
  assert.strictEqual((await del('test')).status, 200);
  assert.deepStrictEqual(await (await fetch(BASE + '/api/times')).json(), []);
});

test('mezičasy jen k uloženému času, jednou a jen rozumné', async function () {
  const id = (await (await post('{"name":"M","ms":45}', '7.7.7.1')).json()).id;
  const put = function (body) { return fetch(BASE + '/api/times_splits', { method: 'POST', body: JSON.stringify(body) }).then(function (r) { return r.status; }); };
  const get = async function (ref) { return (await fetch(BASE + '/api/times_splits?select=splits&board=eq.times&ref=eq.' + ref + '&limit=1')).json(); };
  assert.deepStrictEqual(await get(id), []);
  assert.strictEqual(await put({ board: 'times', ref: 'nic', splits: [1, 2] }), 400);
  assert.strictEqual(await put({ board: 'jina', ref: id, splits: [1, 2] }), 400);
  assert.strictEqual(await put({ board: 'times', ref: id, splits: [9, 5] }), 400);
  assert.strictEqual(await put({ board: 'times', ref: id, splits: [9, 50] }), 400);
  assert.strictEqual(await put({ board: 'times', ref: id, splits: [9, 18, 27] }), 201);
  assert.strictEqual(await put({ board: 'times', ref: id, splits: [1, 2, 3] }), 409);
  assert.deepStrictEqual(await get(id), [{ splits: [9, 18, 27] }]);
});
