// Tabulka top časů. Tři zdroje, v tomto pořadí:
//  1. runtime schopnost db (publikace jako Artifact): kolekce "times", jeden dokument na hráče, reset smí jen vlastník;
//  2. vlastní server: window.ZLIN_CONFIG.api = adresa API (viz server/server.js v nasazovacím balíčku);
//  3. jen tento prohlížeč (localStorage).
// Při chybě sdílené varianty se hra vrací k lokální tabulce. Pole "ms" nese čas v sekundách.

const Board = (function () {
  const KEY = 'zlin-js-top-v2';
  const NAME_KEY = 'zlin-js-name';
  const IDS_KEY = 'zlin-js-ids';
  const TOP = 7;
  let local = [];
  let docs = {};            // uid -> { name, runs: [{ms, ts}] }
  let db = null;
  let uid = null;
  let owner = false;
  let sharedLive = false;   // přišel první snímek sdílených dat
  let sharedFailed = false; // zápis nebo čtení selhalo, použije se lokální tabulka
  let api = null;           // adresa vlastního serveru (volitelně)
  let remoteRows = null;    // poslední seznam ze serveru
  let myIds = [];           // ID mých časů na serveru (zvýraznění)
  let loadTimer = 0;
  let slow = false;
  const listeners = [];

  function emit() { listeners.forEach(function (fn) { try { fn(); } catch { /* posluchač nesmí rozbít tabulku */ } }); }

  function loadLocal() {
    try {
      localStorage.removeItem('zlin-js-best');
      const raw = JSON.parse(localStorage.getItem(KEY) || '[]');
      local = Array.isArray(raw) ? raw.filter(function (r) { return r && typeof r.ms === 'number' && r.ms > 0; }).slice(0, TOP) : [];
    } catch { local = []; }
  }
  function saveLocal() {
    try { localStorage.setItem(KEY, JSON.stringify(local)); } catch { /* bez úložiště */ }
  }

  function cleanName(n) {
    const s = String(n || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 16);
    return s || 'Hráč';
  }

  function sharedMode() { return !!(db && uid && !sharedFailed); }
  function remoteMode() { return !!(api && !sharedFailed); }

  function remoteFetch(path, opts) {
    return fetch(api + path, opts).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }
  function remoteLoad() {
    return remoteFetch('/times').then(function (d) {
      remoteRows = Array.isArray(d) ? d : [];
      emit();
    }).catch(function () { if (remoteRows === null) { sharedFailed = true; emit(); } });
  }

  function rows() {
    let list = [];
    if (remoteMode() && remoteRows) {
      list = remoteRows.map(function (r) { return { name: cleanName(r.name), ms: r.ms, ts: r.ts || 0, mine: myIds.indexOf(r.id) >= 0 }; });
    } else if (sharedMode()) {
      Object.keys(docs).forEach(function (id) {
        const d = docs[id];
        (d.runs || []).forEach(function (r) {
          if (r && typeof r.ms === 'number') list.push({ name: cleanName(r.name || d.name), ms: r.ms, ts: r.ts || 0, mine: id === uid });
        });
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

  async function submit(name, ms) {
    const nm = cleanName(name);
    try { localStorage.setItem(NAME_KEY, nm); } catch { /* bez úložiště */ }
    const ts = Date.now();
    if (remoteMode()) {
      try {
        const res = await remoteFetch('/times', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: nm, ms: ms }) });
        if (res && res.id) { myIds.push(res.id); try { localStorage.setItem(IDS_KEY, JSON.stringify(myIds.slice(-50))); } catch { /* bez úložiště */ } }
        remoteRows = Array.isArray(res && res.rows) ? res.rows : remoteRows;
        emit();
        const at = remoteRows ? remoteRows.findIndex(function (r) { return res && r.id === res.id; }) : -1;
        return at >= 0 ? at + 1 : 0;
      } catch {
        sharedFailed = true;
      }
    }
    if (sharedMode()) {
      try {
        const ref = db.collection('times').doc(uid);
        const own = docs[uid] && docs[uid].runs ? docs[uid].runs.slice() : [];
        own.push({ ms: ms, ts: ts, name: nm });
        own.sort(function (a, b) { return a.ms - b.ms; });
        await ref.set({ name: nm, runs: own.slice(0, TOP), upd: ts });
        docs[uid] = { name: nm, runs: own.slice(0, TOP) };
        emit();
      } catch {
        sharedFailed = true;
      }
    }
    if (!sharedMode()) {
      local.push({ name: nm, ms: ms, ts: ts });
      local.sort(function (a, b) { return a.ms - b.ms || a.ts - b.ts; });
      local = local.slice(0, TOP);
      saveLocal();
      emit();
    }
    const list = rows();
    for (let i = 0; i < list.length; i++) if (list[i].ts === ts && list[i].ms === ms) return i + 1;
    return 0;
  }

  function canReset() { return remoteMode() ? false : sharedMode() ? owner : true; }

  async function reset() {
    local = [];
    saveLocal();
    if (sharedMode() && owner) {
      const ids = Object.keys(docs);
      for (let i = 0; i < ids.length; i++) {
        try { await db.collection('times').doc(ids[i]).delete(); } catch { break; }
      }
    }
    emit();
  }

  function status() {
    if (remoteMode()) return remoteRows ? 'shared' : 'loading';
    if (sharedMode()) return sharedLive ? 'shared' : (slow ? 'slow' : 'loading');
    return 'local';
  }

  async function init() {
    loadLocal();
    emit();
    if (!window.claude || typeof window.claude.use !== 'function') {
      const cfg = window.ZLIN_CONFIG;
      if (cfg && typeof cfg.api === 'string' && cfg.api) {
        api = cfg.api.replace(/\/+$/, '');
        try { myIds = JSON.parse(localStorage.getItem(IDS_KEY) || '[]'); } catch { myIds = []; }
        await remoteLoad();
        setInterval(remoteLoad, 60000);
      }
      return;
    }
    try {
      const user = await window.claude.use('user');
      db = await window.claude.use('db');
      if (!db || !user) { db = null; return; }
      uid = await user.id();
      owner = !!(await user.isOwner());
      if (!uid) { db = null; return; }
      loadTimer = setTimeout(function () { slow = true; emit(); }, 10000);
      db.collection('times').onSnapshot(function (snap) {
        clearTimeout(loadTimer);
        slow = false;
        sharedLive = true;
        docs = {};
        snap.docs.forEach(function (d) {
          const data = d.data();
          if (data && typeof data === 'object') docs[d.id] = { name: data.name, runs: Array.isArray(data.runs) ? data.runs : [] };
        });
        emit();
      }, function () {
        clearTimeout(loadTimer);
        sharedFailed = true;
        emit();
      });
      emit();
    } catch {
      db = null;
    }
  }

  return {
    init: init, rows: rows, qualifies: qualifies, submit: submit, reset: reset, canReset: canReset, status: status,
    onChange: function (fn) { listeners.push(fn); },
    lastName: function () { try { return localStorage.getItem(NAME_KEY) || ''; } catch { return ''; } }
  };
})();
