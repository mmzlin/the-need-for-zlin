// Denní doba a počasí: při načtení a před každou další jízdou se nezávisle vylosuje čas dne a stav oblohy.
// Nikdy nepadne totéž dvakrát po sobě. Adresa s ?pocasi= nebo ?doba= losování vypne.
// Tma se nepoužívá. V podvečer je slunce těsně nad obzorem, svítí lampy, okna i světla auta.
// Osy světa: +x je východ, +z jih. Slunce jde od východu přes jih na západ.
const Weather = (function () {
  const TIMES = {
    rano: {
      label: 'Ráno', sunDir: [0.88, 0.25, 0.10], top: 0x3f76b4, horizon: 0xf3cfae, glow: 0xffc890, light: 0xffc796, cloud: 0xffe9d6, shade: 0x9a9db4,
      sun: 1.75, sky: 0x9db8dc, ground: 0x6b5f4c, hemi: 0.62, rim: 0.22, exposure: 1.10, dim: 0.22, haze: 0.45
    },
    dopoledne: {
      label: 'Dopoledne', sunDir: [0.62, 0.62, 0.34], top: 0x2466b8, horizon: 0xc4dcf0, glow: 0xfff0d0, light: 0xfff0da, cloud: 0xffffff, shade: 0xa4b0c2,
      sun: 2.25, sky: 0xb4d0f0, ground: 0x6a6450, hemi: 0.66, rim: 0.22, exposure: 1.06, dim: 0, haze: 0.22
    },
    poledne: {
      label: 'Poledne', sunDir: [0.10, 0.90, 0.40], top: 0x1c5cb0, horizon: 0xb6d6f0, glow: 0xffffff, light: 0xfffaf0, cloud: 0xffffff, shade: 0xa8b4c4,
      sun: 2.45, sky: 0xbcd8f4, ground: 0x706a54, hemi: 0.70, rim: 0.18, exposure: 1.0, dim: 0, haze: 0.16
    },
    odpoledne: {
      label: 'Odpoledne', sunDir: [-0.60, 0.50, 0.36], top: 0x2f69ae, horizon: 0xe2dcc8, glow: 0xffe2ac, light: 0xffe2b4, cloud: 0xfff6e6, shade: 0xa6a8b4,
      sun: 2.2, sky: 0xb8cce4, ground: 0x74664e, hemi: 0.62, rim: 0.22, exposure: 1.06, dim: 0, haze: 0.30
    },
    podvecer: {
      label: 'Podvečer', sunDir: [-0.90, 0.17, -0.06], top: 0x35528e, horizon: 0xf8a666, glow: 0xff9a48, light: 0xffa262, cloud: 0xffc69c, shade: 0x7c6f8c,
      sun: 1.85, sky: 0x8d96c0, ground: 0x6a5244, hemi: 0.50, rim: 0.26, exposure: 1.08, dim: 0.85, haze: 0.55
    }
  };
  const TIME_IDS = ['rano', 'dopoledne', 'poledne', 'odpoledne', 'podvecer'];
  const TIME_ALIAS = { rano: 'rano', dopoledne: 'dopoledne', dopo: 'dopoledne', poledne: 'poledne', odpoledne: 'odpoledne', odpo: 'odpoledne', podvecer: 'podvecer' };

  // grey: jak moc obloha zešedne, light: jas zatažené oblohy, cover: pokrytí mraky, wet: mokrý povrch, dim: kolik se svítí
  const PRESETS = {
    jasno: { label: 'Jasno', grey: 0, light: 1, sun: 1, hemi: 1, cover: 0.30, soft: 0.16, high: 0.55, haze: 0, fall: 7, fogNear: 180, fogFar: 900, rain: 0, wet: 0, wind: 0.30, dim: 0, storm: false },
    polojasno: { label: 'Polojasno', grey: 0.10, light: 0.96, sun: 0.86, hemi: 1.06, cover: 0.54, soft: 0.20, high: 0.8, haze: 0.05, fall: 7, fogNear: 160, fogFar: 820, rain: 0, wet: 0, wind: 0.55, dim: 0, storm: false },
    zatazeno: { label: 'Zataženo', grey: 0.84, light: 0.66, sun: 0.20, hemi: 1.32, cover: 0.92, soft: 0.50, high: 1, haze: 0.25, fall: 6, fogNear: 110, fogFar: 640, rain: 0, wet: 0, wind: 0.65, dim: 0.10, storm: false },
    mlha: { label: 'Mlha', grey: 0.80, light: 0.74, sun: 0.16, hemi: 1.30, cover: 0.90, soft: 0.6, high: 0, haze: 1, fall: 1.1, fogNear: 6, fogFar: 135, rain: 0, wet: 0.35, wind: 0.10, dim: 0.55, storm: false },
    mrholeni: { label: 'Mrholení', grey: 0.88, light: 0.54, sun: 0.13, hemi: 1.18, cover: 0.96, soft: 0.5, high: 0, haze: 0.6, fall: 4, fogNear: 50, fogFar: 400, rain: 0.32, wet: 0.7, wind: 0.50, dim: 0.30, storm: false },
    dest: { label: 'Déšť', grey: 0.92, light: 0.42, sun: 0.09, hemi: 1.06, cover: 1.0, soft: 0.45, high: 0, haze: 0.7, fall: 3.4, fogNear: 34, fogFar: 300, rain: 0.75, wet: 1, wind: 0.95, dim: 0.55, storm: false },
    bourka: { label: 'Bouřka', grey: 0.95, light: 0.26, sun: 0.05, hemi: 0.86, cover: 1.04, soft: 0.34, high: 0, haze: 0.6, fall: 3.4, fogNear: 30, fogFar: 270, rain: 1, wet: 1, wind: 1.6, dim: 0.85, storm: true }
  };
  const IDS = ['jasno', 'polojasno', 'zatazeno', 'mlha', 'mrholeni', 'dest', 'bourka'];
  const DROPS = 2400, SPLASHES = 220;

  let current = PRESETS.jasno, currentId = 'jasno', currentTime = TIMES.dopoledne, currentTimeId = 'dopoledne';
  let exposure = 1, o = null, drift = 0;
  let rain = null, rainPos = null, splash = null, splashPos = null, splashNext = 0, bolt = null;
  let flash = 0, flashWait = 6, thunderWait = 0;
  const calm = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const flashEl = typeof document !== 'undefined' ? document.getElementById('stormflash') : null;
  const labelEls = typeof document !== 'undefined' ? document.querySelectorAll('[data-show="weather"]') : [];
  const timeEls = typeof document !== 'undefined' ? document.querySelectorAll('[data-show="doba"]') : [];

  function lin(hex) { return new THREE.Color(hex).convertSRGBToLinear(); }
  function mix(a, b, t) { return a + (b - a) * t; }

  // Náhodná položka jiná než minulá. Minulou si pamatuje i přes nové načtení stránky.
  function pickOther(ids, key) {
    let lastId = null;
    try { lastId = sessionStorage.getItem(key); } catch { /* bez úložiště */ }
    const pool = ids.filter(function (id) { return id !== lastId; });
    const id = pool[(Math.random() * pool.length) | 0];
    try { sessionStorage.setItem(key, id); } catch { /* bez úložiště */ }
    return id;
  }

  function pickWeather() {
    const asked = new URLSearchParams(location.search).get('pocasi');
    if (asked && PRESETS[asked]) return asked;
    return pickOther(IDS, 'zlin-js-pocasi');
  }

  function pickTime() {
    const asked = new URLSearchParams(location.search).get('doba');
    if (asked && TIME_ALIAS[asked]) return TIME_ALIAS[asked];
    return pickOther(TIME_IDS, 'zlin-js-doba');
  }

  // ---- déšť: kapky v krabici kolem kamery a cákance na zemi kolem ní ----
  function buildRain() {
    rainPos = new Float32Array(DROPS * 6);
    for (let i = 0; i < DROPS; i++) resetDrop(i, true);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    rain = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: 0xaab6c0, transparent: true, opacity: 0.3, depthWrite: false }));
    rain.frustumCulled = false;
    rain.renderOrder = 4;
    o.scene.add(rain);
    splashPos = new Float32Array(SPLASHES * 3);
    const sg = new THREE.BufferGeometry();
    sg.setAttribute('position', new THREE.BufferAttribute(splashPos, 3));
    splash = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xc2ccd4, size: 0.16, map: makeGlowTexture(), transparent: true, opacity: 0.4, depthWrite: false }));
    splash.frustumCulled = false;
    splash.renderOrder = 4;
    o.scene.add(splash);
  }

  function resetDrop(i, anywhere) {
    const k = i * 6, x = (Math.random() - 0.5) * 34, z = (Math.random() - 0.5) * 34, y = anywhere ? Math.random() * 22 - 6 : 10 + Math.random() * 6;
    rainPos[k] = x; rainPos[k + 1] = y; rainPos[k + 2] = z;
  }

  function moveRain(dt, camera) {
    const speed = 11 + current.rain * 9, lean = current.wind * 0.16, len = 0.16 + current.rain * 0.42;
    const n = Math.round(DROPS * (0.35 + 0.65 * current.rain)), c = camera.position;
    const mx = rain.userData.x === undefined ? 0 : c.x - rain.userData.x, mz = rain.userData.z === undefined ? 0 : c.z - rain.userData.z;
    rain.userData.x = c.x; rain.userData.z = c.z;
    rain.position.copy(c);
    for (let i = 0; i < n; i++) {
      const k = i * 6;
      // krabice jede s kamerou, kapky ale zůstávají na místě ve světě, proto se posouvají proti jízdě
      let x = rainPos[k] - mx + lean * speed * dt, y = rainPos[k + 1] - speed * dt, z = rainPos[k + 2] - mz;
      if (x > 17) x -= 34; else if (x < -17) x += 34;
      if (z > 17) z -= 34; else if (z < -17) z += 34;
      if (y < -8) y += 18 + Math.random() * 4;
      rainPos[k] = x; rainPos[k + 1] = y; rainPos[k + 2] = z;
      rainPos[k + 3] = x - lean * len; rainPos[k + 4] = y + len; rainPos[k + 5] = z;
    }
    rain.geometry.setDrawRange(0, n * 2);
    rain.geometry.attributes.position.needsUpdate = true;
    splashNext -= dt;
    if (splashNext <= 0) {
      splashNext = 0.05;
      const m = Math.round(SPLASHES * current.rain);
      camera.getWorldDirection(dir);
      for (let i = 0; i < m; i++) {
        const a = Math.random() * 6.28, r = 2 + Math.random() * 13, x = c.x + dir.x * 10 + Math.cos(a) * r, z = c.z + dir.z * 10 + Math.sin(a) * r;
        splashPos[i * 3] = x; splashPos[i * 3 + 1] = (o.surfaceAt || heightAt)(x, z) + 0.05; splashPos[i * 3 + 2] = z;
      }
      splash.geometry.setDrawRange(0, m);
      splash.geometry.attributes.position.needsUpdate = true;
    }
  }
  const dir = new THREE.Vector3();

  // ---- blesk: klikatá čára z mraků k obzoru ----
  function strike(camera) {
    camera.getWorldDirection(dir);
    const a = Math.atan2(dir.x, dir.z) + (Math.random() - 0.5) * 1.1, D = 230, bx = camera.position.x + Math.sin(a) * D, bz = camera.position.z + Math.cos(a) * D;
    const rx = Math.cos(a), rz = -Math.sin(a), pos = [];
    const arm = function (x, y, w, end) {
      while (y > end) {
        const nx = x + (Math.random() - 0.5) * 15, ny = y - 6 - Math.random() * 9;
        [[x, y, -w], [x, y, w], [nx, ny, w * 0.85], [x, y, -w], [nx, ny, w * 0.85], [nx, ny, -w * 0.85]].forEach(function (p) { pos.push(bx + rx * (p[0] + p[2]), p[1], bz + rz * (p[0] + p[2])); });
        if (w > 0.35 && Math.random() < 0.22) arm(nx, ny, w * 0.45, ny - 34);
        x = nx; y = ny; w *= 0.94;
      }
    };
    arm(0, camera.position.y + 130, 0.62, camera.position.y - 25);
    if (!bolt) {
      bolt = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: new THREE.Color(9, 10, 13), fog: false, side: THREE.DoubleSide }));
      bolt.frustumCulled = false;
      o.scene.add(bolt);
    }
    bolt.geometry.dispose();
    bolt.geometry = new THREE.BufferGeometry();
    bolt.geometry.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  }

  // Three r128 přimíchává mlhu až po tónové křivce. Aby na obzoru splynula s oblohou, musí mít barvu, kterou má
  // obloha na displeji: stejný výpočet (ACES a sRGB) jako v grafice.
  const fogBase = new THREE.Color();
  function onScreen(c, e) {
    const k = e / 0.6, r = c.r * k, g = c.g * k, b = c.b * k;
    const fit = function (v) { return (v * (v + 0.0245786) - 0.000090537) / (v * (0.983729 * v + 0.4329510) + 0.238081); };
    const x = fit(0.59719 * r + 0.35458 * g + 0.04823 * b), y = fit(0.07600 * r + 0.90834 * g + 0.01566 * b), z = fit(0.02840 * r + 0.13383 * g + 0.83777 * b);
    const cl = function (v) { return Math.max(0, Math.min(1, v)); };
    return new THREE.Color(cl(1.60475 * x - 0.53108 * y - 0.07367 * z), cl(-0.10208 * x + 1.10813 * y - 0.00605 * z), cl(-0.00327 * x - 0.07276 * y + 1.07602 * z)).convertLinearToSRGB();
  }
  function setExposure(e) {
    o.renderer.toneMappingExposure = e;
    o.scene.fog.color.copy(onScreen(fogBase, e));
  }

  // ---- nastavení scény ----
  function apply(id, timeId) {
    if (id && PRESETS[id]) currentId = id;
    if (timeId && TIME_ALIAS[timeId]) currentTimeId = TIME_ALIAS[timeId];
    current = PRESETS[currentId];
    currentTime = TIMES[currentTimeId];
    const w = current, t = currentTime, u = o.sky.uniforms;
    const greyTop = lin(0x8e979f).multiplyScalar(w.light), greyHor = lin(0xc3c8ca).multiplyScalar(w.light);
    // i pod mraky zůstává ráno a večer znát odstín doby
    greyTop.lerp(lin(t.top).multiplyScalar(w.light), 0.16);
    greyHor.lerp(lin(t.horizon).multiplyScalar(w.light), 0.34);
    const horizon = lin(t.horizon).lerp(greyHor, w.grey);

    o.sunDir.set(t.sunDir[0], t.sunDir[1], t.sunDir[2]).normalize();
    u.uSunDir.value = o.sunDir;
    u.uTop.value.copy(lin(t.top)).lerp(greyTop, w.grey);
    u.uHorizon.value.copy(horizon);
    u.uSunColor.value.copy(lin(t.glow));
    u.uGlow.value = 1 - w.grey * 0.86;
    u.uDisc.value = Math.max(0, 1 - w.grey * 1.25);
    u.uCloud.value.copy(lin(t.cloud)).lerp(greyHor, w.grey).multiplyScalar(mix(1.05, 0.95, w.grey));
    u.uShade.value.copy(lin(t.shade)).lerp(greyTop.clone().multiplyScalar(w.storm ? 0.42 : 0.62), w.grey);
    u.uCover.value = w.cover; u.uSoft.value = w.soft; u.uHigh.value = w.high;
    u.uHaze.value = Math.min(1, t.haze + w.haze); u.uFall.value = w.fall;

    fogBase.copy(horizon);
    o.scene.fog.near = w.fogNear;
    o.scene.fog.far = w.fogFar * (1 - 0.25 * t.haze);
    o.sun.intensity = t.sun * w.sun;
    o.sun.color.copy(lin(t.light)).lerp(lin(0xdfe4e8), w.grey);
    o.hemi.intensity = t.hemi * 1.42 * w.hemi * mix(1, Math.pow(w.light, 0.55), w.grey);
    o.hemi.color.copy(lin(t.sky)).lerp(lin(0xd2d8dc), w.grey);
    o.hemi.groundColor.copy(lin(t.ground)).lerp(lin(0x8a8a84), w.grey * 0.6);
    o.rim.intensity = t.rim * 2.1 * (1 - w.grey * 0.7);
    o.rim.position.set(-o.sunDir.x * 30, 18, -o.sunDir.z * 30);
    exposure = t.exposure * mix(1, 1.04, w.grey);
    setExposure(exposure);

    const dim = Math.min(1, t.dim + w.dim);   // kolik toho svítí: okna, lampy, světlomety
    WIND.power.value = w.wind;
    WINDOW_MATS.forEach(function (m) { m.emissiveIntensity = dim * 0.62; });
    LAMP_LIGHT.emissiveIntensity = dim > 0.4 ? 1.5 + dim : 0.05;
    LAMP_HALO.opacity = dim > 0.4 ? 0.20 + dim * 0.32 : 0;
    LAMP_HALO.visible = dim > 0.4;
    wetGround(w.wet);
    if (!rain) buildRain();
    rain.visible = splash.visible = w.rain > 0;
    rain.material.opacity = 0.16 + w.rain * 0.20;
    rain.material.color.copy(horizon).multiplyScalar(1.25);
    splash.material.color.copy(horizon).multiplyScalar(1.1);
    labelEls.forEach(function (n) { n.textContent = w.label; });
    timeEls.forEach(function (n) { n.textContent = t.label; });
    flash = 0; thunderWait = 0; flashWait = 2.5 + Math.random() * 4;
    if (bolt) bolt.visible = false;
    if (flashEl) flashEl.style.opacity = '0';
    if (typeof Sound !== 'undefined' && Sound.setRain) Sound.setRain(w.rain);
    if (api.onApply) api.onApply();
  }

  // Mokrá silnice ztmavne a v kalužích zrcadlí oblohu.
  function wetGround(wet) {
    if (!WORLD_MATS) return;
    const road = WORLD_MATS.road, k = 1 - wet * 0.46, map = wet > 0.2 ? WORLD_MATS.wet : null;
    road.color.setRGB(k, k, k * 1.02);
    road.roughness = wet > 0.2 ? mix(1.1, 0.62, wet) : 1;
    road.envMapIntensity = wet * 1.05;
    if (road.roughnessMap !== map) { road.roughnessMap = map; road.needsUpdate = true; }
    const p = 1 - wet * 0.36;
    WORLD_MATS.pavement.color.setRGB(p, p, p);
    WORLD_MATS.curb.color.set(0xa8a49a).convertSRGBToLinear().multiplyScalar(p);
  }

  function create(opts) {
    o = opts;
    shuffle();
  }

  function shuffle() { apply(pickWeather(), pickTime()); }

  function update(dt, camera) {
    WIND.time.value += dt;
    drift += dt * (0.0010 + current.wind * 0.0016);
    o.sky.uniforms.uDrift.value.set(drift, drift * 0.35);
    if (rain && rain.visible) moveRain(dt, camera);
    if (typeof Sound !== 'undefined' && Sound.setRain) Sound.setRain(current.rain);
    if (!current.storm) return;
    if (flash > 0) {
      flash = Math.max(0, flash - dt);
      const on = flash > 0.17 || (flash > 0 && flash < 0.10);   // dvojité bliknutí
      setExposure(exposure * (on ? (calm ? 1.25 : 2.3) : 1));
      if (flashEl) flashEl.style.opacity = on && !calm ? '0.12' : '0';
      if (bolt) bolt.visible = flash > 0;
    } else {
      flashWait -= dt;
      if (flashWait <= 0) {
        flash = 0.28;
        flashWait = 4 + Math.random() * 7;
        thunderWait = 0.35 + Math.random() * 1.4;
        strike(camera);
      }
    }
    if (thunderWait > 0) {
      thunderWait -= dt;
      if (thunderWait <= 0 && typeof Sound !== 'undefined' && Sound.thunder) Sound.thunder();
    }
  }

  const api = {
    create: create,
    apply: apply,
    shuffle: shuffle,
    update: update,
    onApply: null,
    // zrcátko se kreslí bez tónování, mlha v něm proto potřebuje původní barvu
    mirrorFog: function (on) { o.scene.fog.color.copy(on ? fogBase : onScreen(fogBase, o.renderer.toneMappingExposure)); },
    dim: function () { return Math.min(1, currentTime.dim + current.dim); },
    rain: function () { return current.rain; },
    id: function () { return currentId; },
    timeId: function () { return currentTimeId; },
    label: function () { return current.label; },
    timeLabel: function () { return currentTime.label; },
    ids: IDS.slice(),
    times: TIME_IDS.slice()
  };
  return api;
})();
