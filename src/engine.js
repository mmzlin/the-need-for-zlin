// Hlas motoru: smyčky spočítané z modelu výfuku. Každá řada válců má vlastní svod a koncovku.
// Výbuch = tlakový pulz a turbulence, ty projdou svodem (vlna se vrací s opačným znaménkem), propojkou mezi řadami,
// tlumičem (pevné rezonance) a nakonec přebuzením. Pro každé otáčky je smyčka v tahu a smyčka bez plynu, sound.js mezi nimi prolíná.
const EngineVoice = (function () {
  const RATE = 32000;
  // layers = otáčky smyček, fire = zážehy obou řad ve dvou otáčkách hřídele, body = rezonance tlumiče [Hz, Q, síla],
  // pipe = zpoždění svodů, hold = délka pulzu, rough = nerovnoměrnost válců, drive = přebuzení v tahu,
  // gain = hlasitost proti ostatním, knock = kovový klepot vznětového spalování [síla, Hz], s otáčkami slábne; motor s ním bez plynu nestřílí, jen ztichne
  const VOICES = {
    // V8 s křížovým hřídelem
    v8: { layers: [900, 1500, 2300, 3300, 4500, 5700, 6900], fire: [[0, 0.25, 0.375, 0.75], [0.125, 0.5, 0.625, 0.875]],
      body: [[92, 1.1, 1.5], [178, 1.8, 1.0], [395, 1.6, 0.6], [860, 1.6, 0.7], [1750, 1.4, 0.55]], pipe: [0.0057, 0.0064], hold: 0.0008, rough: 0.56, drive: 1.05, mix: 0.24, cross: 0.0031 },
    // plochý čtyřválec chlazený vzduchem, pořadí 1-4-3-2: řady zapalují po dvojicích, odtud nepravidelné bublání;
    // krátké svody a skoro prázdné tlumiče dají ostřejší a plechovější tón
    boxer: { layers: [950, 1600, 2450, 3500, 4750, 6100, 7400], fire: [[0, 0.75], [0.25, 0.5]],
      body: [[112, 1.1, 0.75], [236, 1.7, 1.2], [540, 1.5, 2.1], [1080, 1.5, 2.0], [2250, 1.2, 1.5]], pipe: [0.0041, 0.0047], hold: 0.0006, rough: 0.34, drive: 1.5, mix: 0.16, cross: 0.0024 },
    // řadový čtyřválec s turbem: pravidelné zážehy do jedné roury, hluboký tón a tvrdé klepání, točí jen do 4 800
    diesel: { layers: [820, 1200, 1700, 2350, 3100, 3950, 4800], fire: [[0, 0.25, 0.5, 0.75], [0, 0.25, 0.5, 0.75]],
      body: [[74, 1.0, 1.7], [148, 1.5, 1.5], [390, 1.5, 0.9], [1180, 1.7, 1.0], [2350, 1.5, 0.7]], pipe: [0.0071, 0.0078], hold: 0.0005, rough: 0.26, drive: 1.15, mix: 0.34, cross: 0.0017, knock: [0.95, 1650], gain: 0.7 },
    // moderní 2.0 se vstřikováním common rail a filtrem částic: klidnější a kulatější chod, klepot jen jemný a výš,
    // bručivý střed a tlumené koncovky
    tdi: { layers: [830, 1250, 1800, 2500, 3300, 4100, 4900], fire: [[0, 0.25, 0.5, 0.75], [0, 0.25, 0.5, 0.75]],
      body: [[86, 1.0, 1.5], [172, 1.6, 1.7], [355, 1.6, 1.0], [940, 1.5, 0.6], [2100, 1.5, 0.35]], pipe: [0.0064, 0.0069], hold: 0.0007, rough: 0.11, drive: 0.9, mix: 0.36, cross: 0.0017, knock: [0.46, 2250], gain: 0.66 }
  };
  let name = 'v8', V = VOICES.v8;
  const store = {};

  function random(seed) { let s = seed; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

  function render(rpm, on) {
    const rnd = random(rpm * 2 + (on ? 1 : 7919)), FIRE = V.fire, BODY = V.body, cycles = Math.max(14, Math.round(rpm / 120 * 1.1));
    const N = Math.round(cycles * 120 / rpm * RATE), out = [];
    const raw = FIRE.map(function (fire, bank) {
      const e = new Float32Array(N), hold = V.hold + 0.75 / rpm, len = Math.min(N, Math.floor(RATE * hold * 7));
      const own = fire.map(function () { return (1 - V.rough / 2 + rnd() * V.rough) * (bank ? 0.84 : 1); });   // žádné dva válce netáhnou stejně
      for (let c = 0; c < cycles; c++) fire.forEach(function (p, k) {
        let amp = own[k] * (0.94 + rnd() * 0.12);
        if (!on && V.knock) amp *= 0.72 + rnd() * 0.3;
        else if (!on) { const q = rnd(); amp *= q < 0.14 ? 0.15 : q > 0.94 ? 2.3 : 0.55 + rnd() * 0.6; }   // bez plynu motor vynechává a střílí
        const t0 = Math.floor((c + p + (rnd() - 0.5) * (on ? 0.006 : 0.016)) / cycles * N) + N;
        for (let i = 0; i < len; i++) {
          const t = i / RATE, env = (1 - Math.exp(-t / 0.00022)) * Math.exp(-t / hold);
          const back = -0.34 * Math.exp(-Math.pow((t - hold * 3.1) / (hold * 0.9), 2));   // podtlak za pulzem
          const ring = V.knock ? V.knock[0] * Math.min(1, 1300 / rpm) * Math.exp(-t / 0.0013) * Math.sin(2 * Math.PI * V.knock[1] * (bank ? 1.13 : 1) * t) * (0.6 + rnd() * 0.8) : 0;
          e[(t0 + i) % N] += amp * (env + back + env * (rnd() * 2 - 1) * (on ? 0.42 : 0.24) + ring);
        }
      });
      // svod: odražená vlna, zvukem laděný podle délky, u každé řady jiné
      const D = Math.round(RATE * V.pipe[bank]), g = on ? 0.52 : 0.6, y = new Float32Array(N);
      let lp = 0;
      for (let pass = 0; pass < 2; pass++) for (let n = 0; n < N; n++) { lp += (y[(n - D + N) % N] - lp) * 0.42; y[n] = e[n] - g * lp; }
      return y;
    });
    const cross = Math.round(RATE * V.cross);
    for (let b = 0; b < 2; b++) {
      const own = raw[b], other = raw[1 - b], y = new Float32Array(N);
      const F = BODY.map(function (f) {   // pásmové propusti
        const w = 2 * Math.PI * f[0] * (b ? 1.04 : 0.97) / RATE, al = Math.sin(w) / (2 * f[1]), a0 = 1 + al;
        return { b0: al / a0, a1: -2 * Math.cos(w) / a0, a2: (1 - al) / a0, k: f[2] * (on || f[0] < 600 ? 1 : 0.45), x1: 0, x2: 0, y1: 0, y2: 0 };
      });
      let hx = 0, hy = 0;
      for (let pass = 0; pass < 2; pass++) for (let n = 0; n < N; n++) {   // druhý průchod naváže na první, smyčka nemá šev
        const x0 = own[n] + V.mix * other[(n - cross + N) % N];
        hy = 0.9935 * (hy + x0 - hx); hx = x0;   // bez stejnosměrné složky
        let s = hy * (on ? 0.75 : 0.3);
        for (let q = 0; q < F.length; q++) {
          const f = F[q], v = f.b0 * (hy - f.x2) - f.a1 * f.y1 - f.a2 * f.y2;
          f.x2 = f.x1; f.x1 = hy; f.y2 = f.y1; f.y1 = v; s += v * f.k;
        }
        y[n] = s;
      }
      let sum = 0;
      for (let n = 0; n < N; n++) sum += y[n] * y[n];
      const lift = (on ? V.drive : 0.55) / Math.sqrt(sum / N + 1e-9);
      sum = 0;
      for (let n = 0; n < N; n++) { const v = Math.tanh(y[n] * lift + 0.3) - Math.tanh(0.3); y[n] = v; sum += v * v; }
      const level = 0.24 * (V.gain || 1) / Math.sqrt(sum / N + 1e-9);
      for (let n = 0; n < N; n++) y[n] *= level;
      out.push(y);
    }
    return out;
  }

  function get(rpm, on) { const k = name + rpm + (on ? 'a' : 'b'); return store[k] || (store[k] = render(rpm, on)); }
  // připraví smyčky po jedné mezi snímky, ať první klepnutí na start nečeká
  function prepare() {
    const todo = [], mine = name;
    V.layers.forEach(function (r) { todo.push([r, true], [r, false]); });
    (function next() { const q = todo.shift(); if (q && mine === name) { get(q[0], q[1]); setTimeout(next, 30); } })();
  }
  function use(voice) { name = voice; V = VOICES[voice]; }
  return { RATE: RATE, layers: function () { return V.layers; }, get: get, prepare: prepare, use: use };
})();
if (typeof module !== 'undefined') module.exports = EngineVoice;
