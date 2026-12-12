// Zvuk: WAV smyčky přes HTMLAudio (Dia a Chromium často nechají AudioContext ve suspended)
// a syntetický V8 jako záloha, když soubory chybí. Odemčení musí být ve stejném gestu jako klepnutí.
const Sound = (function () {
  let ac = null, master = null, ready = false, muted = false, unlocking = false, watched = false;
  const banks = [];
  let wind = null, squeal = null, intake = null, noiseBuf = null;
  let lastThr = 0, popCool = 0, lastGear = 1;
  const MASTER = 0.6;
  const listeners = [];
  const tags = {};
  const LOOP_NAMES = ['idle', 'on'];
  const SHOT_NAMES = ['beep', 'go', 'hit', 'gate'];
  let samplesOk = false, sampleLive = false, tagsTried = false;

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
  function curve(k) {
    const n = 1024, c = new Float32Array(n);
    for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.tanh(x * k) / Math.tanh(k); }
    return c;
  }
  function pulseWave(positions) {
    const N = 64;
    const re = new Float32Array(N + 1), im = new Float32Array(N + 1);
    for (let n = 1; n <= N; n++) {
      let r = 0, q = 0;
      positions.forEach(function (p) { r += Math.cos(2 * Math.PI * n * p); q -= Math.sin(2 * Math.PI * n * p); });
      const env = 1 / (1 + Math.pow(n / 9, 2));
      re[n] = r * env / n * 2.2;
      im[n] = q * env / n * 2.2;
    }
    return ac.createPeriodicWave(re, im);
  }

  function kick() {
    if (!ac || ac.state === 'closed') return;
    if (ac.state === 'suspended' || ac.state === 'interrupted') {
      const p = ac.resume();
      if (p && p.catch) p.catch(function () { /* bez gesta, nebo karta ztlumená */ });
    }
  }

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

  function watch() {
    if (!ac || watched) return;
    watched = true;
    ac.addEventListener('statechange', function () { emit(); });
  }

  function panNode(value) {
    try {
      if (!ac.createStereoPanner) return null;
      const p = ac.createStereoPanner();
      p.pan.value = value;
      return p;
    } catch { return null; }
  }

  function makeTag(file, loop) {
    const a = new Audio(file);
    a.preload = 'auto';
    a.loop = !!loop;
    a.playsInline = true;
    a.setAttribute('playsinline', '');
    a.setAttribute('webkit-playsinline', '');
    a.volume = 0;
    a.style.display = 'none';
    try { document.body.appendChild(a); } catch { /* bez DOM */ }
    return a;
  }

  function loadTags() {
    if (tagsTried) return;
    tagsTried = true;
    try {
      LOOP_NAMES.forEach(function (k) { tags[k] = makeTag('audio/engine-' + k + '.wav', true); });
      SHOT_NAMES.forEach(function (k) { tags[k] = makeTag('audio/' + k + '.wav', false); });
      samplesOk = true;
    } catch {
      samplesOk = false;
    }
  }

  function unlockTags() {
    if (!samplesOk) return;
    if (sampleLive) {
      if (muted) return;
      LOOP_NAMES.forEach(function (k) {
        if (tags[k] && tags[k].paused) {
          const p = tags[k].play();
          if (p && p.catch) p.catch(function () {});
        }
      });
      return;
    }
    LOOP_NAMES.concat(SHOT_NAMES).forEach(function (k) {
      const a = tags[k];
      if (!a) return;
      try {
        a.muted = true;
        const p = a.play();
        if (p && p.then) {
          p.then(function () {
            sampleLive = true;
            if (LOOP_NAMES.indexOf(k) >= 0) {
              a.muted = !!muted;
            } else {
              a.pause();
              try { a.currentTime = 0; } catch { /* iOS */ }
              a.muted = !!muted;
            }
            emit();
          }).catch(function () { /* autoplay */ });
        } else {
          sampleLive = true;
          a.muted = !!muted;
        }
      } catch { /* bez HTMLAudio */ }
    });
  }

  function cue(name, vol) {
    return playOne(name, vol);
  }

  function playOne(name, vol) {
    if (muted || !samplesOk || !tags[name]) return false;
    const src = tags[name];
    try {
      const a = src.cloneNode();
      a.loop = false;
      a.muted = false;
      a.volume = Math.max(0, Math.min(1, vol == null ? 0.35 : vol));
      const p = a.play();
      if (p && p.catch) p.catch(function () { /* gesto */ });
      sampleLive = true;
      return true;
    } catch { return false; }
  }

  function buildBanks() {
    const L = [0, 0.25, 0.375, 0.75], R = [0.125, 0.5, 0.625, 0.875];
    [[L, -0.65], [R, 0.65]].forEach(function (cfg) {
      const osc = ac.createOscillator();
      try { osc.setPeriodicWave(pulseWave(cfg[0])); } catch { osc.type = 'sawtooth'; }
      osc.frequency.value = 12;
      const body = ac.createOscillator();
      body.type = 'triangle'; body.frequency.value = 24;
      const bodyG = ac.createGain(); bodyG.gain.value = 0.12;
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.2; lp.frequency.value = 600;
      const shaper = ac.createWaveShaper(); shaper.curve = curve(2.4);
      try { shaper.oversample = 'none'; } catch { /* bez oversample */ }
      const drive = ac.createGain(); drive.gain.value = 1.2;
      const pipe = ac.createBiquadFilter(); pipe.type = 'peaking'; pipe.frequency.value = 140; pipe.gain.value = 5; pipe.Q.value = 1.1;
      const out = ac.createGain(); out.gain.value = 0.0;
      const pan = panNode(cfg[1]);
      osc.connect(drive); body.connect(bodyG); bodyG.connect(drive);
      drive.connect(shaper); shaper.connect(lp); lp.connect(pipe); pipe.connect(out);
      if (pan) { out.connect(pan); pan.connect(master); } else out.connect(master);
      const nz = noiseSrc();
      const nf = ac.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 900; nf.Q.value = 0.8;
      const ng = ac.createGain(); ng.gain.value = 0;
      nz.connect(nf); nf.connect(ng);
      if (pan) { const pan2 = panNode(cfg[1]); if (pan2) { ng.connect(pan2); pan2.connect(master); } else ng.connect(master); } else ng.connect(master);
      osc.start(); body.start(); nz.start();
      banks.push({ osc: osc, body: body, lp: lp, out: out, drive: drive, nf: nf, ng: ng });
    });
  }

  function buildSimple() {
    const osc = ac.createOscillator();
    osc.type = 'sawtooth'; osc.frequency.value = 40;
    const out = ac.createGain(); out.gain.value = 0;
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 800;
    const drive = ac.createGain(); drive.gain.value = 1;
    const nf = ac.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 900; nf.Q.value = 0.8;
    const ng = ac.createGain(); ng.gain.value = 0;
    osc.connect(drive); drive.connect(lp); lp.connect(out); out.connect(master);
    osc.start();
    banks.push({ osc: osc, body: osc, lp: lp, out: out, drive: drive, nf: nf, ng: ng });
  }

  function buildFx() {
    wind = { n: noiseSrc(), f: ac.createBiquadFilter(), g: ac.createGain() };
    wind.f.type = 'bandpass'; wind.f.frequency.value = 700; wind.f.Q.value = 0.5; wind.g.gain.value = 0;
    wind.n.connect(wind.f); wind.f.connect(wind.g); wind.g.connect(master); wind.n.start();

    squeal = { n: noiseSrc(), f: ac.createBiquadFilter(), g: ac.createGain() };
    squeal.f.type = 'bandpass'; squeal.f.frequency.value = 1900; squeal.f.Q.value = 7; squeal.g.gain.value = 0;
    squeal.n.connect(squeal.f); squeal.f.connect(squeal.g); squeal.g.connect(master); squeal.n.start();

    intake = { n: noiseSrc(), f: ac.createBiquadFilter(), g: ac.createGain() };
    intake.f.type = 'bandpass'; intake.f.frequency.value = 500; intake.f.Q.value = 1.4; intake.g.gain.value = 0;
    intake.n.connect(intake.f); intake.f.connect(intake.g); intake.g.connect(master); intake.n.start();
  }

  function ensureSynth() {
    if (ac && ac.state !== 'closed') {
      kick();
      if (!ready && !unlocking) {
        unlocking = true;
        try {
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
          if (!banks.length) { try { buildBanks(); } catch { banks.length = 0; buildSimple(); } }
          if (!wind) buildFx();
          ready = true;
          emit();
        } catch { ready = false; }
        unlocking = false;
      }
      return ac;
    }
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    try {
      try { ac = new Ctor({ latencyHint: 'interactive' }); } catch { ac = new Ctor(); }
    } catch { ac = null; return null; }
    watch();
    kick();
    try {
      noiseBuf = makeNoise();
      master = ac.createGain();
      master.gain.value = muted ? 0 : MASTER;
      try {
        const comp = ac.createDynamicsCompressor();
        comp.threshold.value = -14; comp.ratio.value = 5; comp.attack.value = 0.005; comp.release.value = 0.2;
        master.connect(comp); comp.connect(ac.destination);
      } catch { master.connect(ac.destination); }
      tick();
      try { buildBanks(); } catch { banks.length = 0; buildSimple(); }
      buildFx();
      ready = true;
    } catch {
      ready = false;
    }
    emit();
    return ac;
  }

  function ensure() {
    loadTags();
    unlockTags();
    ensureSynth();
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
    if (playOne('hit', Math.min(1, 0.35 + (vol || 0.2)))) return;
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
    const v = vol || 0.07;
    if (playOne(freq >= 700 ? 'go' : 'beep', Math.min(1, v * 6))) return;
    if (!ac) return;
    const play = function () {
      if (!ac || ac.state === 'closed') return;
      try {
        const o = ac.createOscillator();
        const g = ac.createGain();
        const t = ac.currentTime;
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

  function setTag(name, vol, rate) {
    const a = tags[name];
    if (!a) return;
    const v = muted ? 0 : Math.max(0, Math.min(1, vol));
    const r = Math.max(0.6, Math.min(1.8, rate || 1));
    try {
      a.muted = muted || v < 0.002;
      a.volume = v;
      a.playbackRate = r;
      if (v > 0.002 && a.paused) {
        const p = a.play();
        if (p && p.catch) p.catch(function () {});
      }
    } catch { /* HTMLAudio */ }
  }

  function update(v, inp, dt, onRoad) {
    ensure();
    const thr = inp.gas ? 1 : 0;
    const rpm = Math.max(800, v.rpm);
    if (samplesOk) {
      const idleVol = 0.16 + 0.14 * (1 - thr) * Math.min(1, rpm / 2800);
      const onVol = 0.04 + 0.52 * thr * Math.min(1, rpm / 4200);
      setTag('idle', idleVol, 0.82 + (rpm - 800) / 5200);
      setTag('on', onVol, 0.72 + (rpm - 800) / 3800);
    }
    if (!ready) return;
    if (ac.state === 'suspended' || ac.state === 'interrupted') kick();
    const t = ac.currentTime;
    const cyc = rpm / 120;
    const load = thr * 0.75 + 0.25;
    const synthMul = samplesOk ? 0.18 : 1;
    banks.forEach(function (b, i) {
      b.osc.frequency.setTargetAtTime(cyc, t, 0.03);
      if (b.body !== b.osc) b.body.frequency.setTargetAtTime(cyc * 4, t, 0.03);
      b.lp.frequency.setTargetAtTime(380 + rpm * 0.55 + thr * 1400, t, 0.05);
      b.drive.gain.setTargetAtTime(0.9 + thr * 1.6, t, 0.06);
      b.out.gain.setTargetAtTime((0.1 + 0.25 * load + (rpm - 900) / 6000 * 0.12) * (i ? 1 : 0.97) * synthMul, t, 0.05);
      if (b.nf && b.ng && b.nf.frequency) {
        b.nf.frequency.setTargetAtTime(600 + rpm * 0.45, t, 0.05);
        b.ng.gain.setTargetAtTime((0.012 + 0.05 * thr * (rpm / 7000)) * synthMul, t, 0.05);
      }
    });
    if (!wind) return;
    const sp = v.speed || 0;
    wind.g.gain.setTargetAtTime(Math.min(0.2, sp * sp * 0.00018), t, 0.15);
    wind.f.frequency.setTargetAtTime(500 + sp * 25, t, 0.2);
    intake.g.gain.setTargetAtTime(thr * 0.03 * (rpm / 6000), t, 0.06);
    intake.f.frequency.setTargetAtTime(300 + rpm * 0.5, t, 0.1);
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
    if (lastThr > 0.5 && thr === 0 && rpm > 3200) { burst(0.12, 0.35, 220, 1.2); popCool = 0.12; for (let k = 1; k <= 3; k++) setTimeout(function () { burst(0.08, 0.22 + Math.random() * 0.12, 180 + Math.random() * 200, 1.4); }, 90 * k + Math.random() * 60); }
    else if (thr === 0 && rpm > 3000 && sp > 6 && popCool <= 0 && Math.random() < dt * 5) { burst(0.07, 0.18, 200 + Math.random() * 250, 1.4); popCool = 0.15; }
    if (v.gear !== lastGear && thr > 0 && v.gear > lastGear) burst(0.1, 0.16, 260, 1);
    lastGear = v.gear;
    lastThr = thr;
  }

  function setMuted(m) {
    muted = m;
    if (master && ac) master.gain.setTargetAtTime(m ? 0 : MASTER, ac.currentTime, 0.05);
    LOOP_NAMES.forEach(function (k) {
      if (!tags[k]) return;
      tags[k].muted = m;
      if (m) tags[k].volume = 0;
    });
    emit();
  }
  function toggle() { ensure(); setMuted(!muted); return muted; }
  function silence() {
    setTag('idle', 0, 1);
    setTag('on', 0, 1);
    if (!ready) return;
    const t = ac.currentTime;
    banks.forEach(function (b) { b.out.gain.setTargetAtTime(0, t, 0.1); if (b.ng) b.ng.gain.setTargetAtTime(0, t, 0.1); });
    if (wind) { wind.g.gain.setTargetAtTime(0, t, 0.1); squeal.g.gain.setTargetAtTime(0, t, 0.1); intake.g.gain.setTargetAtTime(0, t, 0.1); }
  }

  function blocked() {
    if (muted) return false;
    if (sampleLive) return false;
    return !!(ac && (ac.state === 'suspended' || ac.state === 'interrupted'));
  }

  document.addEventListener('visibilitychange', function () {
    if (!document.hidden) {
      kick();
      if (samplesOk && !muted) {
        LOOP_NAMES.forEach(function (k) {
          if (tags[k] && tags[k].paused && tags[k].volume > 0.002) {
            const p = tags[k].play();
            if (p && p.catch) p.catch(function () {});
          }
        });
      }
    }
  });

  return {
    ensure: ensure, update: update, thud: thud, burst: burst, beep: beep, cue: cue, toggle: toggle, silence: silence,
    isMuted: function () { return muted; }, ctx: function () { return ac; }, blocked: blocked,
    onChange: function (fn) { listeners.push(fn); }, state: function () { return ac ? ac.state : 'none'; }
  };
})();
