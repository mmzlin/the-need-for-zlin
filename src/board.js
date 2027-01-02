// Tabulky časů (10 nejrychlejších jízd). Adresa z window.ZLIN_CONFIG.api je jedna pro všechna zařízení,
// každá dvojice trať + auto má na serveru vlastní tabulku. Když ji server ještě nemá, časy čekají v zařízení a odešlou se později.
// Pole "ms" nese čas v sekundách. Bez api zůstane tabulka jen v tomto zařízení.
// Mezičasy z kontrolních bran jsou na serveru v tabulce times_splits jen k rekordům: nahraje je zařízení, na kterém rekord padl.

const Board = (function () {
  const NAME_KEY = 'zlin-js-name';
  const TOP = 10;
  const POLL_MS = 5000;
  const OTHERS_MS = 30000;
  const SUBMIT_GAP_MS = 8000;
  const TIMEOUT_MS = 10000;
  const MISSING_MS = 60000;   // jak často zkoušet, jestli už server tabulku má
  const SPLITS_MS = 30000;    // jak často se ptát na mezičasy rekordu, které ještě nikdo nenahrál
  const MIN_S = 20, MAX_S = 3600;   // stejné meze hlídá server (server/times.sql)
  let api = null;
  let anon = '';
  let poll = 0;
  let lastSubmit = 0;
  let noSplitsUntil = 0;   // server tabulku mezičasů nemá, další pokus po tomto čase
  const listeners = [];
  const settled = [];

  function emit() { listeners.forEach(function (fn) { try { fn(); } catch { /* posluchač nesmí rozbít tabulku */ } }); }

  function cleanName(n) {
    const s = String(n || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 16);
    return s || 'Hráč';
  }

  function goodSplits(list, ms) {
    return Array.isArray(list) && list.length > 0 && list.length <= 10 && list.every(function (t, i) { return typeof t === 'number' && t > (i ? list[i - 1] : 0) && t < ms; });
  }

  function remoteFetch(url, opts) {
    const o = Object.assign({ cache: 'no-store' }, opts || {});
    o.headers = Object.assign({ Accept: 'application/json' }, o.headers || {});
    if (anon) o.headers.apikey = anon;
    const abort = new AbortController();
    const timer = setTimeout(function () { abort.abort(); }, TIMEOUT_MS);
    o.signal = abort.signal;
    return fetch(url, o).then(function (r) {
      if (!r.ok) {
        const err = new Error('HTTP ' + r.status);
        err.status = r.status;
        throw err;
      }
      const ct = r.headers.get('content-type') || '';
      if (ct.indexOf('json') >= 0) return r.json();
      return r.text().then(function (t) { try { return JSON.parse(t); } catch { return t; } });
    }).finally(function () { clearTimeout(timer); });
  }

  // Jedna tabulka: slot.key je přípona klíčů v zařízení, slot.table název tabulky na serveru.
  function makeTable(slot) {
    const key = slot.key, table = slot.table;
    const KEY = 'zlin-js-top-v2' + key, IDS_KEY = 'zlin-js-ids' + key, PENDING_KEY = 'zlin-js-pending' + key, RECORD_KEY = 'zlin-js-record' + key;
    const OWN_KEY = 'zlin-js-bestms-v2' + key, OWN_SPLITS_KEY = 'zlin-js-splits-v2' + key, LEAD_KEY = 'zlin-js-leader' + key;
    let known = null;   // nejlepší čas na serveru
    let local = [];
    let remoteRows = null;
    let remoteError = false;
    let missingUntil = 0;   // server tuhle tabulku nemá, další pokus po tomto čase
    let myIds = [];
    let pending = [];
    let canStore = true;
    let flushing = null;
    let lead = null;        // držitel rekordu: { id, ms, name, splits, sent }, splits = null, dokud je nikdo nenahrál
    let askSplitsAt = 0;

    // Tabulka v zařízení se před každou změnou načte znovu, mohla ji mezitím změnit jiná karta prohlížeče.
    function loadLocal() {
      if (!canStore) return;
      try {
        const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
        local = Array.isArray(raw) ? raw.filter(function (r) { return r && typeof r.ms === 'number' && r.ms > 0; }).slice(0, TOP) : [];
      } catch { local = []; }
    }
    function saveLocal() {
      try { localStorage.setItem(KEY, JSON.stringify(local)); } catch { canStore = false; }
    }

    function remoteMode() { return !!api && !missingUntil; }

    function sync() {
      return remoteLoad().then(function () {
        if (remoteError || missingUntil) return null;
        queueLocal();
        return flush();
      }).then(function (out) { leadSplits(); return out; });
    }

    // Časy zajeté dřív, než měla trať sdílenou tabulku, se jednou zařadí k odeslání. V zařízení zůstávají.
    function queueLocal() {
      loadLocal();
      const old = key ? local.filter(function (r) { return !r.up && r.ms >= MIN_S && r.ms <= MAX_S; }) : [];
      if (!old.length) return;
      const list = loadPending();
      savePending(list.concat(old.filter(function (r) { return !list.some(function (p) { return p.ts === r.ts; }); })
        .map(function (r) { return { name: cleanName(r.name), ms: r.ms, ts: r.ts || Date.now() }; })));
      old.forEach(function (r) { r.up = true; });
      saveLocal();
    }

    function timesUrl(query) {
      return api + '/' + table + (query || '');
    }

    function remoteLoad() {
      if (!api || Date.now() < missingUntil) return Promise.resolve();
      return remoteFetch(timesUrl('?select=id,name,ms,ts&order=ms.asc,ts.asc&limit=' + TOP)).then(function (d) {
        remoteRows = Array.isArray(d) ? d : [];
        keepRecord(remoteRows.length ? remoteRows[0].ms : 0);
        keepLead(remoteRows[0]);
        remoteError = false;
        missingUntil = 0;
        emit();
      }).catch(function (e) {
        if (e.status === 404) missingUntil = Date.now() + MISSING_MS;
        else remoteError = true;
        emit();
      });
    }

    // Rekord = nejlepší čas ze všech hráčů. Poslední známý zůstává v zařízení, aby ho menu ukázalo hned a i bez spojení.
    function keepRecord(ms) {
      known = ms;
      try { localStorage.setItem(RECORD_KEY, String(ms)); } catch { /* bez úložiště */ }
    }
    // Čas v sekundách, 0 = ještě nikdo nejel, null = zatím se neví.
    function record() {
      if (!remoteMode()) return local.length ? local[0].ms : 0;
      if (known !== null) return known;
      let saved = null;
      try { saved = localStorage.getItem(RECORD_KEY); } catch { /* bez úložiště */ }
      return saved === null || !isFinite(saved) ? null : Number(saved);
    }

    // Nejlepší jízda tohoto hráče na tomto zařízení, i když ji do tabulky nezapsal.
    function ownBest() {
      try {
        const ms = parseFloat(localStorage.getItem(OWN_KEY)) || 0, splits = JSON.parse(localStorage.getItem(OWN_SPLITS_KEY) || 'null');
        return { ms: ms, splits: ms && goodSplits(splits, ms) ? splits : null };
      } catch { return { ms: 0, splits: null }; }
    }
    function keepOwn(ms, splits) {
      try { localStorage.setItem(OWN_KEY, String(ms)); localStorage.setItem(OWN_SPLITS_KEY, JSON.stringify(splits)); } catch { /* bez úložiště */ }
    }

    function saveLead() { try { localStorage.setItem(LEAD_KEY, JSON.stringify(lead)); } catch { /* bez úložiště */ } }
    function keepLead(top) {
      if (!top) { lead = null; saveLead(); return; }
      if (lead && lead.id === String(top.id) && lead.ms === top.ms) return;
      lead = { id: String(top.id), ms: top.ms, name: cleanName(top.name), splits: null, sent: false };
      askSplitsAt = 0;
      saveLead();
    }
    // Řádek rekordu v místní tabulce, když ho zajelo tohle zařízení.
    function isMine(row) {
      return myIds.indexOf(String(row.id)) >= 0 || local.some(function (r) { return r.ts === row.ts && Math.abs(r.ms - row.ms) < 0.001; });
    }
    function mySplits(row) {
      if (!isMine(row)) return null;
      const here = local.find(function (r) { return Math.abs(r.ms - row.ms) < 0.001 && goodSplits(r.splits, r.ms); });
      if (here) return here.splits;
      const own = ownBest();
      return Math.abs(own.ms - row.ms) < 0.001 ? own.splits : null;
    }
    // Stáhne mezičasy rekordu. Když na serveru ještě nejsou a rekord je odsud, nahraje je.
    async function leadSplits() {
      const top = remoteRows && remoteRows[0], now = lead;
      if (!top || !now || now.id !== String(top.id) || (now.splits && now.sent)) return;
      loadLocal();
      const mine = mySplits(top);
      if (mine && !now.splits) { now.splits = mine; saveLead(); }
      if (Date.now() < Math.max(askSplitsAt, noSplitsUntil)) return;
      askSplitsAt = Date.now() + SPLITS_MS;
      try {
        const found = await remoteFetch(api + '/times_splits?select=splits&board=eq.' + table + '&ref=eq.' + encodeURIComponent(now.id) + '&limit=1');
        if (Array.isArray(found) && found[0] && goodSplits(found[0].splits, now.ms)) now.splits = found[0].splits;
        else if (mine) {
          await remoteFetch(api + '/times_splits', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ board: table, ref: top.id, splits: mine }) });
        } else return;
        now.sent = true;
        if (lead === now) saveLead();
      } catch (e) {
        if (e.status === 404) noSplitsUntil = Date.now() + MISSING_MS;   // jinak se to zkusí znovu příště
      }
    }

    // Rekord všech hráčů, bez serveru nejlepší čas v zařízení. null = nikdo nejel nebo se zatím neví.
    function leader() {
      if (!remoteMode()) return local.length ? { ms: local[0].ms, name: cleanName(local[0].name), mine: true } : null;
      if (!lead) return null;
      const top = remoteRows && remoteRows[0];
      return { ms: lead.ms, name: lead.name, mine: top ? isMine(top) : myIds.indexOf(lead.id) >= 0 };
    }
    // S čím se v branách porovnává mezičas: rekord všech hráčů. Dokud jeho mezičasy nikdo nenahrál, vlastní nejlepší jízda.
    function target() {
      if (remoteMode() && lead && goodSplits(lead.splits, lead.ms)) return { kind: 'record', ms: lead.ms, splits: lead.splits };
      const own = ownBest();
      return own.splits ? { kind: 'own', ms: own.ms, splits: own.splits } : null;
    }

    function rows() {
      let list;
      if (remoteMode()) {
        list = (remoteRows || []).map(function (r) {
          return { name: cleanName(r.name), ms: r.ms, ts: r.ts || 0, mine: myIds.indexOf(String(r.id)) >= 0 };
        });
      } else {
        list = local.map(function (r) { return { name: cleanName(r.name), ms: r.ms, ts: r.ts || 0, mine: true }; });
      }
      list.sort(function (a, b) { return a.ms - b.ms || a.ts - b.ts; });
      return list.slice(0, TOP);
    }

    function qualifies(ms) {
      const r = rows();
      return r.length < TOP || ms < r[r.length - 1].ms;
    }

    // Fronta neodeslaných časů. Přežije zavření hry a odešle se, jakmile server odpoví.
    function loadPending() {
      if (!canStore) return pending;
      try {
        const raw = JSON.parse(localStorage.getItem(PENDING_KEY) || '[]');
        pending = Array.isArray(raw) ? raw.filter(function (p) { return p && typeof p.ms === 'number' && typeof p.ts === 'number'; }) : [];
      } catch { /* bez úložiště drží frontu jen paměť */ }
      return pending;
    }
    function savePending(list) {
      pending = list;
      try { localStorage.setItem(PENDING_KEY, JSON.stringify(list)); } catch { canStore = false; }
    }
    function dropPending(ts) {
      savePending(loadPending().filter(function (p) { return p.ts !== ts; }));
    }

    function rememberMine(id) {
      myIds.push(id);
      try { localStorage.setItem(IDS_KEY, JSON.stringify(myIds.slice(-50))); } catch { /* bez úložiště */ }
    }

    function settle(entry, state, id) {
      dropPending(entry.ts);
      const at = id && remoteRows ? remoteRows.findIndex(function (r) { return String(r.id) === id; }) : -1;
      const out = { state: state, rank: at >= 0 ? at + 1 : 0, ts: entry.ts };
      emit();
      settled.forEach(function (fn) { try { fn(out); } catch { /* posluchač nesmí rozbít tabulku */ } });
      return out;
    }

    // Odešle nejstarší čekající čas. Vrací výsledek, nebo null, když nic neodešlo.
    async function sendOldest() {
      const entry = loadPending()[0];
      if (!entry || Date.now() - lastSubmit < SUBMIT_GAP_MS) return null;
      if (entry.tried) {
        // Minulý pokus mohl na server dojít a ztratila se jen odpověď. Podruhé se pak neposílá.
        await remoteLoad();
        if (remoteError) return null;
        const there = (remoteRows || []).find(function (r) {
          return r.name === entry.name && Math.abs(r.ms - entry.ms) < 0.001 && r.ts >= entry.ts;
        });
        if (there) {
          rememberMine(String(there.id));
          return settle(entry, 'saved', String(there.id));
        }
      }
      lastSubmit = Date.now();
      savePending(loadPending().map(function (p) { return p.ts === entry.ts ? Object.assign({}, p, { tried: true }) : p; }));
      let res;
      try {
        const headers = { 'Content-Type': 'application/json' };
        if (anon) headers.Prefer = 'return=representation';
        res = await remoteFetch(timesUrl(), {
          method: 'POST',
          headers: headers,
          body: JSON.stringify({ name: entry.name, ms: entry.ms, ts: entry.ts })
        });
      } catch (e) {
        // Server čas odmítl natrvalo. Všechno ostatní (síť, limit, výpadek) zkusíme znovu.
        if (e.status === 400 || e.status === 422) return settle(entry, 'rejected');
        remoteError = true;
        emit();
        return null;
      }
      const row = Array.isArray(res) ? res[0] : res;
      const id = row && row.id != null ? String(row.id) : '';
      if (id) rememberMine(id);
      dropPending(entry.ts);
      await remoteLoad();
      return settle(entry, 'saved', id);
    }

    // Najednou odesílá jen jedno volání a jen jedna karta prohlížeče.
    function flush() {
      if (!api || !loadPending().length) return Promise.resolve(null);
      if (!flushing) {
        const run = navigator.locks
          ? navigator.locks.request('zlin-times', { ifAvailable: true }, function (lock) { return lock ? sendOldest() : null; })
          : sendOldest();
        flushing = Promise.resolve(run).catch(function () { return null; }).then(function (out) { flushing = null; return out; });
      }
      return flushing;
    }

    // Vrací { state: 'saved' | 'queued' | 'rejected', rank, ts }.
    async function submit(name, ms, splits) {
      const nm = cleanName(name);
      try { localStorage.setItem(NAME_KEY, nm); } catch { /* bez úložiště */ }
      const ts = Date.now();
      if (api) {
        if (ms < MIN_S || ms > MAX_S) return { state: 'rejected', rank: 0, ts: ts };
        savePending(loadPending().concat({ name: nm, ms: ms, ts: ts }));
      }
      // kopie v zařízení zůstává i po odeslání
      loadLocal();
      local.push(Object.assign({ name: nm, ms: ms, ts: ts, up: !!api }, goodSplits(splits, ms) ? { splits: splits } : {}));
      local.sort(function (a, b) { return a.ms - b.ms || a.ts - b.ts; });
      local = local.slice(0, TOP);
      saveLocal();
      if (remoteMode()) {
        emit();
        const out = await flush();
        leadSplits();
        return out && out.ts === ts ? out : { state: 'queued', rank: 0, ts: ts };
      }
      emit();
      const list = rows();
      const at = list.findIndex(function (r) { return r.ts === ts && r.ms === ms; });
      return { state: 'saved', rank: at + 1, ts: ts };
    }

    function reset() {
      local = [];
      saveLocal();
      try { localStorage.removeItem(OWN_KEY); localStorage.removeItem(OWN_SPLITS_KEY); } catch { /* bez úložiště */ }
      emit();
    }

    function status() {
      if (!remoteMode()) return 'local';
      if (remoteRows) return remoteError ? 'stale' : 'shared';
      return remoteError ? 'error' : 'loading';
    }

    loadLocal();
    try { myIds = JSON.parse(localStorage.getItem(IDS_KEY) || '[]').map(String); } catch { myIds = []; }
    try { lead = JSON.parse(localStorage.getItem(LEAD_KEY) || 'null'); } catch { lead = null; }
    if (!lead || typeof lead.ms !== 'number' || typeof lead.id !== 'string') lead = null;
    loadPending();
    return { rows: rows, qualifies: qualifies, submit: submit, reset: reset, status: status, refresh: remoteLoad, record: record, sync: sync, leader: leader, target: target, ownBest: ownBest, keepOwn: keepOwn,
      pending: function () { return remoteMode() ? pending.length : 0; } };
  }

  // Tabulky vznikají podle nabídky tratí a aut, hra se ptá vždy na tu vybranou.
  const slotOf = function (t, c) { return { key: t.key + c.key, table: t.table + c.table }; };
  const tables = {};
  function tableOf(t, c) {
    const slot = slotOf(t, c);
    return tables[slot.table] || (tables[slot.table] = makeTable(slot));
  }
  function each(fn) { Object.keys(TRACKS).forEach(function (t) { Object.keys(CARS).forEach(function (c) { fn(tableOf(TRACKS[t], CARS[c])); }); }); }
  function now() { return tableOf(TRACK, CAR); }
  // Vybraná tabulka se obnovuje pořád, ostatní občas: kvůli rekordům v menu a časům, které ještě čekají na odeslání.
  let othersAt = 0;
  function tick() {
    const mine = now(), done = mine.sync();
    if (Date.now() >= othersAt) {
      othersAt = Date.now() + OTHERS_MS;
      each(function (t) { if (t !== mine) t.sync(); });
    }
    return done;
  }

  async function init() {
    try { localStorage.removeItem('zlin-js-best'); } catch { /* bez úložiště */ }
    const cfg = window.ZLIN_CONFIG;
    if (cfg && typeof cfg.api === 'string' && cfg.api) {
      api = cfg.api.replace(/\/+$/, '');
      anon = typeof cfg.anon === 'string' ? cfg.anon.trim() : '';
      emit();
      await tick();
      if (poll) return;
      poll = setInterval(function () { if (!document.hidden) tick(); }, POLL_MS);
      window.addEventListener('online', tick);
    } else emit();
  }

  return {
    init: init,
    rows: function () { return now().rows(); },
    qualifies: function (ms) { return now().qualifies(ms); },
    submit: function (name, ms, splits) { return now().submit(name, ms, splits); },
    leader: function () { return now().leader(); },
    target: function () { return now().target(); },
    ownBest: function () { return now().ownBest(); },
    keepOwn: function (ms, splits) { now().keepOwn(ms, splits); },
    reset: async function () { now().reset(); },
    canReset: function () { return !api; },
    status: function () { return now().status(); },
    refresh: function () { return now().refresh(); },
    pending: function () { return now().pending(); },
    record: function (t, c) { return tableOf(t, c || CAR).record(); },
    onSettled: function (fn) { settled.push(fn); },
    onChange: function (fn) { listeners.push(fn); },
    lastName: function () { try { return localStorage.getItem(NAME_KEY) || ''; } catch { return ''; } }
  };
})();
