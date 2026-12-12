// Tabulka časů (až 50 jízd). Nejdřív server z window.ZLIN_CONFIG.api, jinak jen toto zařízení.
// Při chybě sdílené tabulky se hra vrací k localStorage. Pole "ms" nese čas v sekundách.

const Board = (function () {
  const KEY = 'zlin-js-top-v2';
  const NAME_KEY = 'zlin-js-name';
  const IDS_KEY = 'zlin-js-ids';
  const TOP = 50;
  let local = [];
  let sharedFailed = false;
  let api = null;
  let remoteRows = null;
  let myIds = [];
  let poll = 0;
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

  function remoteMode() { return !!(api && !sharedFailed); }

  function stopPoll() {
    if (poll) { clearInterval(poll); poll = 0; }
  }

  function remoteFetch(path, opts) {
    const o = Object.assign({ cache: 'no-store' }, opts || {});
    return fetch(api + path, o).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    });
  }
  function remoteLoad() {
    return remoteFetch('/times').then(function (d) {
      remoteRows = Array.isArray(d) ? d : [];
      sharedFailed = false;
      emit();
    }).catch(function () {
      if (remoteRows === null) {
        sharedFailed = true;
        stopPoll();
      }
      emit();
    });
  }

  function rows() {
    let list;
    if (remoteMode() && remoteRows) {
      list = remoteRows.map(function (r) { return { name: cleanName(r.name), ms: r.ms, ts: r.ts || 0, mine: myIds.indexOf(r.id) >= 0 }; });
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
        stopPoll();
      }
    }
    local.push({ name: nm, ms: ms, ts: ts });
    local.sort(function (a, b) { return a.ms - b.ms || a.ts - b.ts; });
    local = local.slice(0, TOP);
    saveLocal();
    emit();
    const list = rows();
    for (let i = 0; i < list.length; i++) if (list[i].ts === ts && list[i].ms === ms) return i + 1;
    return 0;
  }

  function canReset() { return !remoteMode(); }

  async function reset() {
    local = [];
    saveLocal();
    emit();
  }

  function status() {
    if (remoteMode()) return remoteRows ? 'shared' : 'loading';
    return 'local';
  }

  async function init() {
    loadLocal();
    emit();
    const cfg = window.ZLIN_CONFIG;
    if (cfg && typeof cfg.api === 'string' && cfg.api) {
      api = cfg.api.replace(/\/+$/, '');
      try { myIds = JSON.parse(localStorage.getItem(IDS_KEY) || '[]'); } catch { myIds = []; }
      await remoteLoad();
      if (!sharedFailed) poll = setInterval(remoteLoad, 15000);
    }
  }

  return {
    init: init, rows: rows, qualifies: qualifies, submit: submit, reset: reset, canReset: canReset, status: status,
    onChange: function (fn) { listeners.push(fn); },
    lastName: function () { try { return localStorage.getItem(NAME_KEY) || ''; } catch { return ''; } }
  };
})();
