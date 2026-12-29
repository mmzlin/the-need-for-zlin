// Dotykové ovládání. Skupina tlačítek se chová jako jedna plocha: rozhoduje nejbližší tlačítko, takže stačí
// prst posunout z plynu na brzdu nebo zleva doprava a není potřeba ho zvedat. Každý prst se sleduje zvlášť.
const Controls = (function () {
  const STICK = 4;   // o kolik px musí být sousední tlačítko blíž, než se prst přepne

  function distance(r, x, y) {
    return Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
  }

  // rects: [{ key, left, top, right, bottom }], current: tlačítko, které prst drží teď
  function nearest(rects, x, y, current) {
    let best = null, bestD = Infinity;
    rects.forEach(function (r) {
      const d = distance(r, x, y) - (r.key === current ? STICK : 0);
      if (d < bestD) { bestD = d; best = r.key; }
    });
    return best;
  }

  // state: objekt, do kterého se zapisuje true/false podle klíčů tlačítek
  function create(state) {
    const fingers = new Map();   // pointerId -> { key, rects }
    const buttons = [];

    function sync() {
      const held = new Set();
      fingers.forEach(function (f) { held.add(f.key); });
      buttons.forEach(function (b) {
        state[b.key] = held.has(b.key);
        b.node.classList.toggle('on', state[b.key]);
      });
    }

    function bind(pad) {
      const own = Array.from(pad.querySelectorAll('[data-k]')).map(function (node) {
        return { key: node.getAttribute('data-k'), node: node };
      });
      own.forEach(function (b) { buttons.push(b); state[b.key] = false; });

      pad.addEventListener('pointerdown', function (e) {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        e.preventDefault();
        const rects = own.map(function (b) {
          const r = b.node.getBoundingClientRect();
          return { key: b.key, left: r.left, top: r.top, right: r.right, bottom: r.bottom, wide: r.width };
        }).filter(function (r) { return r.wide > 0; });   // schovaná tlačítka se nepočítají
        if (!rects.length) return;
        fingers.set(e.pointerId, { key: nearest(rects, e.clientX, e.clientY), rects: rects });
        try { pad.setPointerCapture(e.pointerId); } catch { /* prst už je pryč */ }
        sync();
      });
      pad.addEventListener('pointermove', function (e) {
        const f = fingers.get(e.pointerId);
        if (!f) return;
        const key = nearest(f.rects, e.clientX, e.clientY, f.key);
        if (key !== f.key) { f.key = key; sync(); }
      });
      const lift = function (e) { if (fingers.delete(e.pointerId)) sync(); };
      ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (name) { pad.addEventListener(name, lift); });
      // Safari by jinak z okraje listovalo zpět, přibližovalo dvojím klepnutím nebo ukázalo lupu.
      pad.addEventListener('touchstart', function (e) { if (e.cancelable) e.preventDefault(); }, { passive: false });
    }

    return { bind: bind, release: function () { fingers.clear(); sync(); } };
  }

  return { create: create, nearest: nearest };
})();
