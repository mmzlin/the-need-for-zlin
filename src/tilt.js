// Řízení náklonem: z čidla polohy (gyroskop a akcelerometr) spočítá, o kolik je zařízení natočené proti výchozímu
// držení. Zařízení se drží jako volant, na výšku i na šířku, vzpřímeně, šikmo i položené skoro naplocho.
const Tilt = (function () {
  const RAD = Math.PI / 180;
  const DEAD = 1.4 * RAD;     // klid kolem středu, ruka se vždycky trochu chvěje
  const CURVE = 1.25;         // u středu jemněji, ke kraji víc
  const SETTLE = 0.35;        // s, jak rychle se střed přizpůsobí držení, dokud se nejede
  const LEVELS = [            // natočení pro plný rejd
    { key: 'jemna', name: 'Jemná', full: 36 * RAD },
    { key: 'stredni', name: 'Střední', full: 26 * RAD },
    { key: 'ostra', name: 'Ostrá', full: 18 * RAD }
  ];

  // Směr „nahoru“ v osách obrazovky: x doprava, y nahoru, z k hráči. angle = natočení obrazu 0, 90, 180, 270.
  function up(beta, gamma, angle) {
    const b = beta * RAD, g = gamma * RAD;
    const x = -Math.cos(b) * Math.sin(g), y = Math.sin(b), z = Math.cos(b) * Math.cos(g);
    return angle === 90 ? [-y, x, z] : angle === 180 ? [-x, -y, z] : angle === 270 ? [y, -x, z] : [x, y, z];
  }

  // Natočení proti výchozímu směru, kladné doleva. Při držení ve vzduchu je to otočení v rovině obrazovky,
  // u zařízení položeného naplocho náklon do strany. Mezi tím se plynule přechází.
  function angleFrom(u0, u) {
    const lift = Math.min(Math.hypot(u0[0], u0[1]), Math.hypot(u[0], u[1]));
    const t = Math.min(1, Math.max(0, (lift - 0.25) / 0.3)), w = t * t * (3 - 2 * t);
    const wheel = w > 0 ? Math.atan2(u[0] * u0[1] - u[1] * u0[0], u[0] * u0[0] + u[1] * u0[1]) : 0;
    const flat = Math.asin(Math.max(-1, Math.min(1, u[0]))) - Math.asin(Math.max(-1, Math.min(1, u0[0])));
    return wheel * w + flat * (1 - w);
  }

  function response(angle, full) {
    const m = Math.min(1, Math.max(0, (Math.abs(angle) - DEAD) / (full - DEAD)));
    return m === 0 ? 0 : Math.sign(angle) * Math.pow(m, CURVE);
  }

  function create() {
    let zero = null, last = null, seen = 0, smooth = 0, level = 1;
    return {
      // follow = true, dokud auto stojí na startu: střed jde za tím, jak hráč zařízení zrovna drží
      feed: function (u, now, follow) {
        const dt = Math.min(0.1, Math.max(0.001, (now - seen) / 1000));
        seen = now; last = u;
        if (!zero) { zero = u.slice(); smooth = 0; return; }
        if (follow) {
          const k = 1 - Math.exp(-dt / SETTLE), n = zero.map(function (v, i) { return v + (u[i] - v) * k; });
          const l = Math.hypot(n[0], n[1], n[2]) || 1;
          zero = n.map(function (v) { return v / l; });
        }
        // v klidu filtr tlumí chvění, při rychlém pohybu skoro nezpožďuje
        const a = angleFrom(zero, u), rate = Math.abs(a - smooth) / dt;
        smooth += (a - smooth) * (1 - Math.exp(-2 * Math.PI * (3 + 5 * rate) * dt));
      },
      center: function () { zero = last ? last.slice() : null; smooth = 0; },
      reset: function () { zero = null; smooth = 0; },
      axis: function () { return response(smooth, LEVELS[level].full); },
      angle: function () { return smooth; },
      level: function (key) {
        const i = LEVELS.findIndex(function (l) { return l.key === key; });
        if (i >= 0) level = i;
        return LEVELS[level];
      },
      nextLevel: function () { level = (level + 1) % LEVELS.length; return LEVELS[level]; }
    };
  }

  return { create: create, up: up, angleFrom: angleFrom, response: response, LEVELS: LEVELS };
})();
