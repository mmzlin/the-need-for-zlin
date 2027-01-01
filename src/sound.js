// Zvuk: motor vybraného auta ze smyček v engine.js (prolínají se podle otáček a plynu), sání, kvílení převodů,
// řazení s přerušením tahu, střílení do výfuku, ozvěna mezi domy, vítr, valení a pískání pneumatik, rány při nárazu a dopadu.
// AudioContext v Chromiu (včetně Dia) vzniká ve stavu suspended, dokud ho ve stejném gestu nespustí resume().
const Sound = (function () {
  let ac = null, master = null, ready = false, muted = false, unlocking = false;
  let engine = null, engineEcho = null, voiceName = 'v8';
  let wind = null, squeal = null, roll = null, rainFx = null, rainLevel = 0, noiseBuf = null, quiet = false;
  let lastThr = 0, popCool = 0, lastGear = 1, rumbleCool = 0;
  const MASTER = 0.55;
  const listeners = [];

  function emit() {
    listeners.forEach(function (fn) { try { fn(); } catch { /* posluchač nesmí rozbít zvuk */ } });
  }

  function makeNoise() {
    const len = Math.max(1, Math.floor((ac.sampleRate || 44100) * 2));
    const b = ac.createBuffer(1, len, ac.sampleRate || 44100);
    const d = b.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  function noiseSrc() {
    const s = ac.createBufferSource();
    s.buffer = noiseBuf; s.loop = true;
    return s;
  }

  function kick() {
    if (!ac || ac.state === 'closed' || document.hidden) return;
    if (ac.state === 'suspended' || ac.state === 'interrupted') {
      const p = ac.resume();
      if (p && p.catch) p.catch(function () { /* bez gesta, nebo karta ztlumená */ });
    }
  }

  // Krátký tichý buffer v tom samém gestu: některé Chromium forky (Dia) Web Audio pustí až po start() na zdroji.
  function tick() {
    if (!ac) return;
    try {
      const n = Math.max(1, Math.floor((ac.sampleRate || 44100) * 0.03));
      const b = ac.createBuffer(1, n, ac.sampleRate || 44100);
      const s = ac.createBufferSource();
      const g = ac.createGain();
      g.gain.value = 0.0001;
      s.buffer = b;
      s.connect(g);
      g.connect(master || ac.destination);
      s.start();
    } catch { /* starší engine */ }
  }

  function panNode(value) {
    try {
      if (!ac.createStereoPanner) return null;
      const p = ac.createStereoPanner();
      p.pan.value = value;
      return p;
    } catch { return null; }
  }

  // Jiné auto: starý motor se odpojí, nový se sestaví s první jízdou ze smyček, které si hra mezitím připraví.
  function setVoice(voice) {
    if (voice === voiceName) return;
    voiceName = voice;
    EngineVoice.use(voice);
    if (!engine) return;
    const old = engine;
    engine = null;
    old.bus.gain.setTargetAtTime(0, ac.currentTime, 0.02);
    setTimeout(function () {
      const stop = function (n) { try { n.stop(); n.disconnect(); } catch { /* už stojí */ } };
      if (old.layers) old.layers.forEach(function (l) { stop(l.on.src); stop(l.off.src); });
      if (old.simple) stop(old.simple);
      if (old.roar) { stop(old.roar.n); old.roar.g.disconnect(); }
      if (old.whine) old.whine.forEach(function (w) { stop(w.o); });
      if (old.fan) { stop(old.fan.n); old.fan.g.disconnect(); }
      if (old.turbo) { stop(old.turbo.o); stop(old.turbo.air.n); old.turbo.air.g.disconnect(); }
      old.bus.disconnect();
      if (old.boom) { old.cut.disconnect(); old.boom.disconnect(); }
    }, 150);
  }

  // Trvalý šum přes pásmovou propust, hlasitost řídí update().
  function noiseBand(freq, q) {
    const c = { n: noiseSrc(), f: ac.createBiquadFilter(), g: ac.createGain() };
    c.f.type = 'bandpass'; c.f.frequency.value = freq; c.f.Q.value = q; c.g.gain.value = 0;
    c.n.connect(c.f); c.f.connect(c.g); c.g.connect(master); c.n.start();
    return c;
  }

  // Smyčky motoru: pro každé otáčky jedna v tahu a jedna bez plynu. Všechny běží pořád, mění se jen hlasitost a rychlost.
  function buildEngine() {
    const bus = ac.createGain(); bus.gain.value = 0;
    const cut = ac.createGain();                                   // přerušení tahu při řazení a omezovač
    const wall = ac.createBiquadFilter(); wall.type = 'lowpass'; wall.frequency.value = 16000; wall.Q.value = 0.4;   // karoserie, když se jede z kabiny
    const boom = ac.createBiquadFilter(); boom.type = 'lowshelf'; boom.frequency.value = 130; boom.gain.value = 2;
    bus.connect(cut); cut.connect(wall); wall.connect(boom); boom.connect(master);
    const layers = EngineVoice.layers().map(function (rpm) {
      const half = [true, false].map(function (on) {
        const d = EngineVoice.get(rpm, on), b = ac.createBuffer(2, d[0].length, EngineVoice.RATE), src = ac.createBufferSource(), g = ac.createGain();
        b.getChannelData(0).set(d[0]); b.getChannelData(1).set(d[1]);
        g.gain.value = 0;
        src.buffer = b; src.loop = true; src.connect(g); g.connect(bus);
        src.start(0, Math.random() * b.duration);
        return { src: src, g: g };
      });
      return { rpm: rpm, on: half[0], off: half[1] };
    });
    const roar = noiseBand(210, 2.2);   // sání: hluboký řev, jen v tahu
    // přímé ozubení závodní převodovky: dva tóny podle rychlosti (sériové auto nehvízdá)
    const whine = (voiceName === 'tdi' ? [] : [1, 2.76]).map(function (k) {
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = k === 1 ? 'triangle' : 'sine'; o.frequency.value = 60 * k; g.gain.value = 0;
      o.connect(g); g.connect(master); o.start();
      return { o: o, g: g, k: k };
    });
    // vzduchem chlazený motor: hukot ventilátoru a cvakání ventilů
    const fan = voiceName === 'boxer' ? noiseBand(650, 5) : null;
    // turbo dieselu: pískání kompresoru a šum nasávaného vzduchu, rozbíhá se se zpožděním
    let turbo = null;
    if (voiceName === 'diesel' || voiceName === 'tdi') {
      // sériový přeplňovaný diesel: pískání jde výš, je jemnější a po ubrání plynu neodfukuje
      turbo = { o: ac.createOscillator(), g: ac.createGain(), air: noiseBand(3200, 6), spool: 0, stock: voiceName === 'tdi' };
      turbo.o.type = 'sine'; turbo.o.frequency.value = 1800; turbo.g.gain.value = 0;
      turbo.o.connect(turbo.g); turbo.g.connect(master); turbo.o.start();
    }
    // krátká ozvěna mezi domy
    try {
      const n = Math.floor(ac.sampleRate * 0.42), ir = ac.createBuffer(2, n, ac.sampleRate), conv = ac.createConvolver(), send = ac.createGain();
      for (let c = 0; c < 2; c++) {
        const d = ir.getChannelData(c);
        let lp = 0;
        for (let i = Math.floor(ac.sampleRate * 0.012); i < n; i++) { lp += ((Math.random() * 2 - 1) - lp) * 0.35; d[i] = lp * Math.exp(-i / ac.sampleRate * 11); }
        [0.031, 0.052, 0.083].forEach(function (t, q) { d[Math.floor((t + c * 0.007) * ac.sampleRate)] += 0.5 / (q + 1); });
      }
      conv.buffer = ir; send.gain.value = 0.2;
      cut.connect(send); send.connect(conv); conv.connect(master);
      engineEcho = send;
    } catch { engineEcho = null; }
    engine = { bus: bus, cut: cut, wall: wall, boom: boom, layers: layers, roar: roar, whine: whine, fan: fan, turbo: turbo, rpm: 900, load: 0, blip: 0, limit: 0 };
  }

  // Nouzový motor, kdyby smyčky nešly vytvořit.
  function buildSimple() {
    const osc = ac.createOscillator(), lp = ac.createBiquadFilter(), bus = ac.createGain();
    osc.type = 'sawtooth'; osc.frequency.value = 40; lp.type = 'lowpass'; lp.frequency.value = 700; bus.gain.value = 0;
    osc.connect(lp); lp.connect(bus); bus.connect(master); osc.start();
    engine = { bus: bus, simple: osc, rpm: 900, load: 0, blip: 0, limit: 0 };
  }
  function makeEngine() { try { buildEngine(); } catch { buildSimple(); } }

  // Výstřel do výfuku: krátká rána s hloubkou, prasknutím a dozvukem v tlumiči. Diesel nestřílí.
  function pop(vol, when) {
    if (!ready || !engine || engine.turbo) return;
    const t = ac.currentTime + (when || 0), pan = panNode(Math.random() < 0.5 ? -0.45 : 0.45), out = ac.createGain();
    out.gain.value = vol;
    if (pan) { out.connect(pan); pan.connect(master); } else out.connect(master);
    if (engineEcho) out.connect(engineEcho);
    const hit = function (type, freq, q, level, dur) {
      const n = noiseSrc(), f = ac.createBiquadFilter(), g = ac.createGain();
      f.type = type; f.frequency.value = freq; f.Q.value = q;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(level, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      n.connect(f); f.connect(g); g.connect(out); n.start(t, Math.random()); n.stop(t + dur + 0.02);
    };
    const k = 0.8 + Math.random() * 0.5;
    hit('bandpass', 210 * k, 1.1, 1.5, 0.11); hit('bandpass', 620 * k, 1.6, 0.8, 0.06); hit('highpass', 2400, 0.5, 0.28, 0.018);
    const o = ac.createOscillator(), og = ac.createGain();
    o.frequency.setValueAtTime(120 * k, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.09);
    og.gain.setValueAtTime(0.7, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.11);
    o.connect(og); og.connect(out); o.start(t); o.stop(t + 0.13);
  }

  function buildFx() {
    wind = noiseBand(700, 0.5);
    squeal = noiseBand(1900, 7);
    roll = noiseBand(500, 1.4);
    rainFx = noiseBand(1400, 0.45);
  }

  function applyRain() {
    rainFx.g.gain.setTargetAtTime(rainLevel * 0.11, ac.currentTime, 0.2);
    rainFx.f.frequency.setTargetAtTime(900 + rainLevel * 900, ac.currentTime, 0.25);
  }
  function setRain(level) {
    if (level === rainLevel) return;
    rainLevel = level;
    if (rainFx) applyRain();
  }

  function thunder() {
    if (!ready) return;
    burst(0.9, 0.42, 48, 0.35);
    thud(0.28);
  }

  // Hlavní hlasitost s kompresorem, motor a okolní zvuky. Když se něco nepovede, další gesto to zkusí znovu.
  function start() {
    noiseBuf = noiseBuf || makeNoise();
    if (!master) {
      master = ac.createGain();
      master.gain.value = muted ? 0 : MASTER;
      try {
        const comp = ac.createDynamicsCompressor();
        comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = 0.005; comp.release.value = 0.2;
        master.connect(comp); comp.connect(ac.destination);
      } catch { master.connect(ac.destination); }
    }
    tick();
    if (!engine) makeEngine();
    if (!rainFx) { buildFx(); applyRain(); }
    ready = true;
  }

  function ensure() {
    if (!ac || ac.state === 'closed') {
      const Ctor = window.AudioContext || window.webkitAudioContext;
      if (!Ctor) return null;
      try {
        try { ac = new Ctor({ latencyHint: 'interactive' }); } catch { ac = new Ctor(); }
      } catch { ac = null; return null; }
      master = engine = engineEcho = wind = squeal = roll = rainFx = noiseBuf = null;
      ready = false;
      ac.addEventListener('statechange', emit);
    }
    kick();
    if (!ready && !unlocking) {
      unlocking = true;
      try { start(); } catch { ready = false; }
      unlocking = false;
      emit();
    }
    return ac;
  }

  function burst(dur, vol, freq, q) {
    if (!ready) return;
    const t = ac.currentTime;
    const s = noiseSrc();
    const f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q || 1;
    const g = ac.createGain();
    g.gain.setValueAtTime(Math.max(0.0001, vol), t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(); s.stop(t + dur + 0.05);
  }

  function thud(vol) {
    if (!ready) return;
    const t = ac.currentTime;
    const o = ac.createOscillator(); o.type = 'sine';
    o.frequency.setValueAtTime(110, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.25);
    const g = ac.createGain(); g.gain.setValueAtTime(Math.max(0.0001, vol), t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.35);
    burst(0.18, vol * 0.8, 600, 0.6);
  }

  function beep(freq, dur, vol) {
    ensure();
    if (!ac) return;
    const play = function () {
      if (!ac || ac.state === 'closed') return;
      try {
        const o = ac.createOscillator();
        const g = ac.createGain();
        const t = ac.currentTime;
        const v = vol || 0.07;
        o.type = 'square';
        o.frequency.value = freq;
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(v, t + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(g);
        g.connect(master || ac.destination);
        o.start(t);
        o.stop(t + dur + 0.02);
      } catch { /* bez pípnutí */ }
    };
    if (ac.state === 'suspended' || ac.state === 'interrupted') {
      const p = ac.resume();
      if (p && p.then) p.then(play).catch(function () {});
      else play();
      return;
    }
    play();
  }

  function updateEngine(v, thr, dt, t, inside) {
    const E = engine, sp = v.speed || 0;
    // řazení nahoru: na chvíli bez tahu a výstřel, dolů: meziplyn
    if (v.gear !== lastGear) {
      if (v.gear > lastGear && thr > 0) {
        if (E.cut) { E.cut.gain.cancelScheduledValues(t); E.cut.gain.setTargetAtTime(0.16, t, 0.008); E.cut.gain.setTargetAtTime(1, t + 0.07, 0.022); }
        pop(0.34, 0.035);
      } else if (v.gear < lastGear && sp > 5) { E.blip = 0.16; if (Math.random() < 0.6) pop(0.2, 0.12); }
      lastGear = v.gear;
    }
    E.blip = Math.max(0, E.blip - dt);
    const want = Math.max(Physics.SPEC.idle - 20, v.rpm) + (E.blip > 0 ? 750 : 0) + (sp < 0.5 && !thr ? Math.sin(t * 7.3) * 18 + Math.sin(t * 3.1) * 14 : 0);
    E.rpm += (want - E.rpm) * (1 - Math.exp(-dt * 22));
    const load = E.blip > 0 ? 0.8 : thr;
    E.load += (load - E.load) * (1 - Math.exp(-dt * (load > E.load ? 26 : 13)));
    const rpm = E.rpm, red = Physics.SPEC.redline, high = Math.min(1, (rpm - 900) / (red - 900));
    // omezovač otáček: rychlé vynechávání zážehů
    E.limit = rpm > red + 50 && thr ? E.limit + dt : 0;
    const chop = E.limit > 0.05 && Math.floor(E.limit * 26) % 2 ? 0.35 : 1;
    const loud = (0.46 + 0.6 * E.load + 0.4 * high) * (inside ? 0.86 : 1) * chop;
    E.bus.gain.setTargetAtTime(E.simple ? loud * 0.3 : loud, t, chop < 1 ? 0.006 : 0.03);
    if (E.simple) { E.simple.frequency.setTargetAtTime(rpm / 30, t, 0.03); return; }
    const L = E.layers, on = Math.sin(E.load * Math.PI / 2), off = Math.cos(E.load * Math.PI / 2);
    let k = 0;
    while (k < L.length - 2 && rpm > L[k + 1].rpm) k++;
    const x = Math.max(0, Math.min(1, (rpm - L[k].rpm) / (L[k + 1].rpm - L[k].rpm)));
    L.forEach(function (l, i) {
      const w = i === k ? Math.cos(x * Math.PI / 2) : i === k + 1 ? Math.sin(x * Math.PI / 2) : 0;
      l.on.g.gain.setTargetAtTime(w * on, t, 0.018); l.off.g.gain.setTargetAtTime(w * off * 0.6, t, 0.018);
      if (Math.abs(i - k) > 2) return;
      const rate = Math.max(0.4, Math.min(2.2, rpm / l.rpm));
      l.on.src.playbackRate.setTargetAtTime(rate, t, 0.012); l.off.src.playbackRate.setTargetAtTime(rate, t, 0.012);
    });
    const stock = voiceName === 'tdi';   // sériová kabina je odhlučněná a výfuk tlumí i zvenku
    E.wall.frequency.setTargetAtTime(inside ? (stock ? 850 + 900 * E.load : 1500 + 1500 * E.load) : stock ? 3800 + 4200 * E.load : 6500 + 9000 * E.load, t, 0.06);
    E.boom.gain.setTargetAtTime(inside ? 5 : 2, t, 0.1);
    if (engineEcho) engineEcho.gain.setTargetAtTime(inside ? 0.05 : 0.2, t, 0.1);
    E.roar.f.frequency.setTargetAtTime(150 + rpm * 0.072, t, 0.04);
    E.roar.g.gain.setTargetAtTime(E.load * (0.05 + 0.16 * high) * (inside ? 1.5 : 0.7) * (stock ? 0.4 : 1), t, 0.05);
    if (E.fan) {
      E.fan.f.frequency.setTargetAtTime(380 + rpm * 0.30, t, 0.05);
      E.fan.g.gain.setTargetAtTime((0.030 + 0.085 * high) * (inside ? 1.4 : 1), t, 0.06);
    }
    if (E.turbo) {
      const T = E.turbo, want = Math.min(1, high * 1.35) * E.load, before = T.spool;
      T.spool += (want - T.spool) * (1 - Math.exp(-dt * (want > T.spool ? 2.4 : 5)));
      if (!T.stock && !thr && lastThr > 0.5 && before > 0.35) burst(0.34, 0.13 * before, 3000, 0.7);   // odfouknutí při ubrání plynu
      const s = T.spool, f = T.stock ? 2100 + 6100 * s : 1500 + 5200 * s, soft = T.stock ? 0.62 : 1;
      T.o.frequency.setTargetAtTime(f, t, 0.04); T.g.gain.setTargetAtTime(0.017 * soft * s * s * (inside ? 1.3 : 1), t, 0.05);
      T.air.f.frequency.setTargetAtTime(f * 0.8, t, 0.05); T.air.g.gain.setTargetAtTime(0.075 * soft * s * (inside ? 1.4 : 1), t, 0.06);
    }
    E.whine.forEach(function (w) {
      const f = (90 + sp * 31) * w.k;
      w.o.frequency.setTargetAtTime(f, t, 0.03);
      w.g.gain.setTargetAtTime(Math.min(1, sp / 22) * (w.k === 1 ? 0.011 : 0.005) * (0.45 + 0.55 * E.load) * (inside ? 1.5 : 1), t, 0.06);
    });
  }

  // v: vozidlo, inp: vstupy, dt, onRoad: jede po vozovce, edge: jízda po krajnici 0–1, inside: pohled z kabiny
  function update(v, inp, dt, onRoad, edge, inside) {
    if (!ready) { ensure(); if (!ready) return; }
    if (ac.state === 'suspended' || ac.state === 'interrupted') kick();
    quiet = false;
    const t = ac.currentTime;
    const thr = inp.gas ? 1 : 0;
    const rpm = Math.max(800, v.rpm);
    if (!engine) makeEngine();
    updateEngine(v, thr, dt, t, !!inside);
    if (!wind) return;
    const sp = v.speed || 0;
    const dirt = onRoad ? 0 : Math.min(0.06, sp * 0.004);
    wind.g.gain.setTargetAtTime(Math.min(0.15, sp * sp * 0.00008 + dirt), t, 0.15);
    wind.f.frequency.setTargetAtTime(500 + sp * 25, t, 0.2);
    // valení pneumatik po asfaltu
    roll.g.gain.setTargetAtTime(v.air > 0.05 ? 0 : Math.min(0.075, sp * 0.0021) * (onRoad ? 1 : 1.5), t, 0.08);
    roll.f.frequency.setTargetAtTime((onRoad ? 170 : 110) + sp * 7, t, 0.1);
    let sq = 0;
    if (!v.air) {
      const slide = Math.abs(v.vl || 0);
      sq = Math.max(0, Math.min(1, (slide - 2.2) / 4)) * Math.min(1, sp / 8);
      if (inp.hand && sp > 8) sq = Math.max(sq, 0.5);
      if (!onRoad) sq *= 0.3;
    }
    squeal.g.gain.setTargetAtTime(sq * 0.07, t, 0.05);
    squeal.f.frequency.setTargetAtTime(1500 + sp * 20, t, 0.1);

    popCool -= dt;
    rumbleCool -= dt;
    const rim = edge || 0;
    if (rim > 0.4 && sp > 6 && rumbleCool <= 0) {
      burst(0.045, 0.045 * rim, 78, 0.55);
      rumbleCool = 0.11;
    }
    // ubrání plynu ve vysokých otáčkách: série výstřelů, pak občas další
    if (lastThr > 0.5 && thr === 0 && rpm > 3400) {
      const n = 2 + Math.floor(Math.random() * 4);
      for (let k = 0; k < n; k++) pop(0.42 * (1 - k * 0.13) * (0.7 + Math.random() * 0.5), 0.05 + k * 0.065 + Math.random() * 0.05);
      popCool = 0.45;
    } else if (thr === 0 && rpm > 3000 && sp > 6 && popCool <= 0 && Math.random() < dt * 4) { pop(0.16 + Math.random() * 0.16); popCool = 0.14; }
    lastThr = thr;
  }

  function setMuted(m) {
    muted = m;
    if (master && ac) master.gain.setTargetAtTime(m ? 0 : MASTER, ac.currentTime, 0.05);
    emit();
  }
  function toggle() { ensure(); setMuted(!muted); return muted; }
  function silence() {
    if (!ready || quiet) return;
    quiet = true;
    const t = ac.currentTime;
    if (engine) {
      engine.bus.gain.setTargetAtTime(0, t, 0.1);
      if (engine.roar) engine.roar.g.gain.setTargetAtTime(0, t, 0.1);
      if (engine.whine) engine.whine.forEach(function (w) { w.g.gain.setTargetAtTime(0, t, 0.1); });
      if (engine.fan) engine.fan.g.gain.setTargetAtTime(0, t, 0.1);
      if (engine.turbo) { engine.turbo.g.gain.setTargetAtTime(0, t, 0.1); engine.turbo.air.g.gain.setTargetAtTime(0, t, 0.1); }
    }
    if (wind) { wind.g.gain.setTargetAtTime(0, t, 0.1); squeal.g.gain.setTargetAtTime(0, t, 0.1); roll.g.gain.setTargetAtTime(0, t, 0.1); }
  }

  function blocked() {
    if (muted) return false;
    return !!(ac && (ac.state === 'suspended' || ac.state === 'interrupted'));
  }

  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) { kick(); return; }
    // Na pozadí by motor hučel dál: snímky se zastaví, ale zvuk v Androidu ne.
    if (ac && ac.state === 'running') { const p = ac.suspend(); if (p && p.catch) p.catch(function () {}); }
  });

  return {
    ensure: ensure, update: update, setVoice: setVoice, thud: thud, beep: beep, toggle: toggle, silence: silence,
    setRain: setRain, thunder: thunder,
    isMuted: function () { return muted; }, ctx: function () { return ac; }, blocked: blocked,
    onChange: function (fn) { listeners.push(fn); }
  };
})();
