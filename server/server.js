// the need for zlin: malý server bez závislostí. Servíruje hru ze složky ../public a ukládá tabulku top časů.
//   node server/server.js                      (port z PORT, výchozí 8080)
// Proměnné prostředí: PORT, DATA_FILE (výchozí ./data/times.json), ADMIN_TOKEN (pro vynulování), MIN_SECONDS (výchozí 20).
// Rozhraní:  GET /api/times        -> [{id,name,ms,ts}] nejlepších 10 (ms = čas v sekundách)
//            POST /api/times       {name, ms} -> {id, rows}
//            DELETE /api/times     hlavička Authorization: Bearer <ADMIN_TOKEN> -> vynuluje tabulku
//            /api/times_nad, /api/times_brouk, /api/times_nad_brouk, /api/times_dodavka, /api/times_nad_dodavka,
//            /api/times_kombi, /api/times_nad_kombi   totéž pro druhou trať a ostatní auta (soubory vedle DATA_FILE)
//            /api/times_splits     mezičasy rekordů: GET ?board=eq.<tabulka>&ref=eq.<id> -> [{splits}], POST {board, ref, splits}
// Vrací se 10 nejlepších, uložených zůstává až 1000 časů v každé tabulce.
// Poznámka: čas posílá prohlížeč, server proto kontroluje jen rozumné meze a četnost. Před podvodem nechrání.
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const PORT = Number(process.env.PORT) || 8080;
const PUBLIC = path.join(__dirname, '..', 'public');
const DATA_FILE = process.env.DATA_FILE || path.join(__dirname, '..', 'data', 'times.json');
const ADMIN_TOKEN = process.env.ADMIN_TOKEN || '';
const MIN_SECONDS = Number(process.env.MIN_SECONDS) || 20;
const TOP = 10;
const KEEP = 1000;
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain; charset=utf-8', '.png': 'image/png', '.woff2': 'font/woff2', '.jpg': 'image/jpeg' };
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET,POST,DELETE,OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Authorization',
  'Access-Control-Max-Age': '86400'
};
const SECURITY = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' https:; worker-src 'self'; frame-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'"
};

function openTable(file) {
  let rows = [];
  try { rows = JSON.parse(fs.readFileSync(file, 'utf8')); } catch { rows = []; }
  if (!Array.isArray(rows)) rows = [];
  const tidy = function () { rows = rows.sort(function (a, b) { return a.ms - b.ms || a.ts - b.ts; }).slice(0, KEEP); };
  const save = function () {
    fs.mkdirSync(path.dirname(file), { recursive: true });
    const tmp = file + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(rows));
    fs.renameSync(tmp, file);
  };
  tidy();
  return {
    top: function () { return rows.slice(0, TOP); },
    find: function (id) { return rows.find(function (r) { return r.id === id; }); },
    add: function (entry) { rows.push(entry); tidy(); save(); },
    clear: function () { rows = []; save(); }
  };
}
const TABLES = {};
['', '_nad', '_brouk', '_nad_brouk', '_dodavka', '_nad_dodavka', '_kombi', '_nad_kombi'].forEach(function (t) { TABLES['/api/times' + t] = openTable(t ? DATA_FILE.replace(/(\.json)?$/, t.replace(/_/g, '-') + '.json') : DATA_FILE); });
const SPLITS_FILE = DATA_FILE.replace(/(\.json)?$/, '-splits.json');
let splitsOf = {};
try { splitsOf = JSON.parse(fs.readFileSync(SPLITS_FILE, 'utf8')) || {}; } catch { splitsOf = {}; }
const POST_GAP_MS = 8000;
const lastPost = new Map();

function send(res, code, body, headers) {
  res.writeHead(code, Object.assign({ 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' }, SECURITY, headers));
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
}
function readBody(req) {
  return new Promise(function (resolve, reject) {
    let size = 0;
    const chunks = [];
    req.on('data', function (c) { size += c.length; if (size > 2048) { reject(new Error('large')); req.destroy(); } else chunks.push(c); });
    req.on('end', function () { resolve(Buffer.concat(chunks).toString('utf8')); });
    req.on('error', reject);
  });
}
function clean(name) { return String(name || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 16) || 'Hráč'; }

function sendApi(res, code, body, headers) {
  send(res, code, body, Object.assign({}, CORS, headers));
}

async function api(req, res, table) {
  if (req.method === 'GET') return sendApi(res, 200, table.top());
  if (req.method === 'POST') {
    const ip = String(req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
    const now = Date.now();
    if (lastPost.size > 1000) lastPost.forEach(function (t, key) { if (now - t >= POST_GAP_MS) lastPost.delete(key); });
    if (now - (lastPost.get(ip) || 0) < POST_GAP_MS) return sendApi(res, 429, { error: 'moc rychle' });
    lastPost.set(ip, now);
    let data;
    try { data = JSON.parse(await readBody(req)); } catch { return sendApi(res, 400, { error: 'chybný požadavek' }); }
    const ms = Number(data && data.ms);
    if (!Number.isFinite(ms) || ms < MIN_SECONDS || ms > 3600) return sendApi(res, 400, { error: 'nepřijatelný čas' });
    const entry = { id: crypto.randomBytes(6).toString('hex'), name: clean(data.name), ms: Math.round(ms * 1000) / 1000, ts: now };
    table.add(entry);
    return sendApi(res, 200, { id: entry.id, rows: table.top() });
  }
  if (req.method === 'DELETE') {
    const given = Buffer.from(String(req.headers.authorization || '').replace(/^Bearer\s+/i, '')), token = Buffer.from(ADMIN_TOKEN);
    const ok = token.length > 0 && given.length === token.length && crypto.timingSafeEqual(given, token);
    if (!ok) return sendApi(res, 403, { error: 'zakázáno' });
    table.clear();
    return sendApi(res, 200, { ok: true });
  }
  sendApi(res, 405, { error: 'metoda není povolena' });
}

// Mezičasy smějí jen k uloženému času a jen jednou, víc záznamů než časů proto nevznikne.
async function splitsApi(req, res) {
  if (req.method === 'OPTIONS') return sendApi(res, 204, '');
  if (req.method === 'GET') {
    const q = new URL(req.url, 'http://x').searchParams, key = String(q.get('board')).replace(/^eq\./, '') + '/' + String(q.get('ref')).replace(/^eq\./, '');
    return sendApi(res, 200, Object.prototype.hasOwnProperty.call(splitsOf, key) ? [{ splits: splitsOf[key] }] : []);
  }
  if (req.method !== 'POST') return sendApi(res, 405, { error: 'metoda není povolena' });
  let d;
  try { d = JSON.parse(await readBody(req)) || {}; } catch { return sendApi(res, 400, { error: 'chybný požadavek' }); }
  const api = '/api/' + d.board, row = Object.prototype.hasOwnProperty.call(TABLES, api) && TABLES[api].find(d.ref), key = d.board + '/' + d.ref;
  const ok = row && Array.isArray(d.splits) && d.splits.length > 0 && d.splits.length <= 10 && d.splits.every(function (t, i) { return typeof t === 'number' && t > (i ? d.splits[i - 1] : 0) && t < row.ms; });
  if (!ok) return sendApi(res, 400, { error: 'nepřijatelné mezičasy' });
  if (Object.prototype.hasOwnProperty.call(splitsOf, key)) return sendApi(res, 409, { error: 'už jsou uložené' });
  splitsOf[key] = d.splits;
  fs.mkdirSync(path.dirname(SPLITS_FILE), { recursive: true });
  fs.writeFileSync(SPLITS_FILE, JSON.stringify(splitsOf));
  return sendApi(res, 201, {});
}

http.createServer(function (req, res) {
  let url;
  try { url = decodeURIComponent((req.url || '/').split('?')[0]); } catch { return send(res, 400, { error: 'chybná adresa' }); }
  if (url === '/api/times_splits') return splitsApi(req, res).catch(function () { sendApi(res, 500, { error: 'chyba serveru' }); });
  if (Object.prototype.hasOwnProperty.call(TABLES, url)) {
    if (req.method === 'OPTIONS') return sendApi(res, 204, '');
    return api(req, res, TABLES[url]).catch(function () { sendApi(res, 500, { error: 'chyba serveru' }); });
  }
  const rel = url === '/' ? '/index.html' : url;
  const file = path.join(PUBLIC, path.normalize(rel));
  if (!file.startsWith(PUBLIC + path.sep) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) return send(res, 404, 'Nenalezeno', { 'Content-Type': 'text/plain; charset=utf-8' });
  const ext = path.extname(file);
  const cache = ext === '.html' || rel === '/sw.js' || ext === '.webmanifest' ? 'no-cache' : 'public, max-age=86400';
  send(res, 200, fs.readFileSync(file), { 'Content-Type': TYPES[ext] || 'application/octet-stream', 'Cache-Control': cache });
}).listen(PORT, function () { console.log('the need for zlin běží na http://localhost:' + PORT); });
