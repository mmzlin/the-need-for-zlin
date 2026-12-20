// Přizpůsobení displeji: zorné pole podle poměru stran a ostrost podle toho, co zařízení stíhá.
const Quality = (function () {
  const RAD = Math.PI / 180;

  // Svislé zorné pole. Na úzkém displeji se otevře, aby bylo do stran vidět aspoň minWide stupňů.
  function fitFov(fov, aspect, minWide) {
    const need = 2 * Math.atan(Math.tan(minWide * RAD / 2) / aspect) / RAD;
    return Math.min(92, Math.max(fov, need));
  }

  // Strop ostrosti: hustota displeje, nejvýš 2, a na dotykových zařízeních i celkový počet bodů.
  function ceiling(width, height, density, isTouch) {
    const q = Math.min(density || 1, 2);
    return isTouch ? Math.min(q, Math.sqrt(3e6 / Math.max(1, width * height))) : q;
  }

  // Hlídač plynulosti. Měří po úsecích 1,5 s: když hra nestíhá, ubere ostrost, když má dlouho rezervu, přidá.
  // Když ubrání až na minimum nepomohlo (úsporný režim iPhonu drží 30 snímků vždy), ostrost vrátí a dál ji nechá být.
  const SPAN = 1500, SLOW = 21, SMOOTH = 18.7, DOWN = 0.75, UP = 1.2;
  function governor(opts) {
    const min = opts.min || 0.75;
    let max = Math.max(min, opts.max);
    let q = Math.min(max, Math.max(min, opts.start || max));
    let sum = 0, n = 0, calm = 0, locked = false;
    let before = null;        // { q, ms } z doby, než začalo ubírání
    let raisedFrom = 0;

    function feed(ms) {
      if (ms > 250) { sum = 0; n = 0; return q; }   // návrat z pozadí, zásek při načítání
      sum += ms; n++;
      if (sum < SPAN) return q;
      const mean = sum / n;
      sum = 0; n = 0;
      if (locked) return q;
      if (mean > SLOW) {
        calm = 0;
        if (raisedFrom) { max = q = raisedFrom; raisedFrom = 0; return q; }   // přidání neprošlo, výš už nezkoušet
        if (!before) before = { q: q, ms: mean };
        if (q > min) q = Math.max(min, q * DOWN);
        else {
          if (mean > before.ms * 0.9) q = before.q;
          locked = true;
        }
        return q;
      }
      before = null;
      raisedFrom = 0;
      if (mean < SMOOTH && q < max) {
        if (++calm >= 4) { calm = 0; raisedFrom = q; q = Math.min(max, q * UP); }
      } else calm = 0;
      return q;
    }
    return {
      feed: feed,
      value: function () { return q; },
      setMax: function (m) { max = Math.max(min, m); q = Math.min(q, max); return q; }
    };
  }

  return { fitFov: fitFov, ceiling: ceiling, governor: governor };
})();
