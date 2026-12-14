// Tabulka časů (až 50 jízd). Adresa z window.ZLIN_CONFIG.api je jedna pro všechna zařízení.
// Pole "ms" nese čas v sekundách. Bez api zůstane tabulka jen v tomto zařízení.

const Board = (function () {
  const KEY = 'zlin-js-top-v2';
  const NAME_KEY = 'zlin-js-name';
  const IDS_KEY = 'zlin-js-ids';
  const TOP = 50;
  const POLL_MS = 5000;
  let local = [];
  let api = null;
  let anon = '';
  let remoteRows = null;
  let remoteError = false;
  let myIds = [];
  let poll = 0;
  let lastSubmit = 0;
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

  function remoteMode() { return !!api; }

  function stopPoll() {
    if (poll) { clearInterval(poll); poll = 0; }
  }

  function startPoll() {
    if (!api || poll) return;
    poll = setInterval(remoteLoad, POLL_MS);
  }

  function timesUrl(query) {
    return api + '/times' + (query || '');
  }

  function remoteFetch(url, opts) {
    const o = Object.assign({ cache: 'no-store' }, opts || {});
    o.headers = Object.assign({ Accept: 'application/json' }, o.headers || {});
    if (anon) o.headers.apikey = anon;
    return fetch(url, o).then(function (r) {
      if (!r.ok) {
        const err = new Error('HTTP ' + r.status);
        err.status = r.status;
        throw err;
      }
      const ct = r.headers.get('content-type') || '';
      if (ct.indexOf('json') >= 0) return r.json();
      return r.text().then(function (t) { try { return JSON.parse(t); } catch { return t; } });
    });
  }

  function remoteLoad() {
    if (!api) return Promise.resolve();
    return remoteFetch(timesUrl('?select=id,name,ms,ts&order=ms.asc,ts.asc&limit=50')).then(function (d) {
      remoteRows = Array.isArray(d) ? d : [];
      remoteError = false;
      emit();
    }).catch(function () {
      remoteError = true;
      emit();
    });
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

  async function submit(name, ms) {
    const nm = cleanName(name);
    try { localStorage.setItem(NAME_KEY, nm); } catch { /* bez úložiště */ }
    const ts = Date.now();
    if (remoteMode()) {
      if (ts - lastSubmit < 8000) return 0;
      lastSubmit = ts;
      try {
        const headers = { 'Content-Type': 'application/json', Accept: 'application/json' };
        if (anon) headers.Prefer = 'return=representation';
        const res = await remoteFetch(timesUrl(), {
          method: 'POST',
          headers: headers,
          body: JSON.stringify({ name: nm, ms: ms, ts: ts })
        });
        let newId = null;
        const row = Array.isArray(res) ? res[0] : res;
        if (row && row.id != null) newId = String(row.id);
        else if (res && res.id) newId = String(res.id);
        await remoteLoad();
        if (newId) {
          myIds.push(newId);
          try { localStorage.setItem(IDS_KEY, JSON.stringify(myIds.slice(-50))); } catch { /* bez úložiště */ }
        }
        const at = remoteRows ? remoteRows.findIndex(function (r) { return String(r.id) === newId; }) : -1;
        return at >= 0 ? at + 1 : 0;
      } catch (e) {
        remoteError = true;
        emit();
        return 0;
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
    if (!remoteMode()) return 'local';
    if (remoteRows) return remoteError ? 'stale' : 'shared';
    return remoteError ? 'error' : 'loading';
  }

  async function init() {
    loadLocal();
    emit();
    const cfg = window.ZLIN_CONFIG;
    if (cfg && typeof cfg.api === 'string' && cfg.api) {
      api = cfg.api.replace(/\/+$/, '');
      anon = typeof cfg.anon === 'string' ? cfg.anon.trim() : '';
      try { myIds = JSON.parse(localStorage.getItem(IDS_KEY) || '[]').map(String); } catch { myIds = []; }
      await remoteLoad();
      startPoll();
    }
  }

  return {
    init: init, rows: rows, qualifies: qualifies, submit: submit, reset: reset, canReset: canReset, status: status,
    refresh: remoteLoad,
    onChange: function (fn) { listeners.push(fn); },
    lastName: function () { try { return localStorage.getItem(NAME_KEY) || ''; } catch { return ''; } }
  };
})();
