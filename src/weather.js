// Denní doba a počasí: při načtení a před každou další jízdou se nezávisle vylosuje čas dne a stav oblohy.
// Nikdy nepadne totéž dvakrát po sobě. Adresa s ?pocasi= nebo ?doba= losování vypne.
// Tma se nepoužívá. Podvečer zůstává denní, jen s nízkým teplým sluncem.
const Weather = (function () {
  const TIMES = {
    rano: {
      label: 'Ráno', sunDir: [0.84, 0.30, -0.46],
      top: 0x4d82b4, horizon: 0xf0d0b0, sunColor: 0xffd4a4, sunLight: 0xffd0a0,
      sun: 1.62, hemi: 0.9, hemiSky: 0xd7e6f2, hemiGround: 0x6d5c4a, rim: 0.34,
      exposure: 1.06, fog: 0xe6d4c4, cloud: 0xfff4ea
    },
    dopoledne: {
      label: 'Dopoledne', sunDir: [0.58, 0.62, -0.52],
      top: 0x3a78b8, horizon: 0xd7e8f4, sunColor: 0xfff1d2, sunLight: 0xfff0d8,
      sun: 2.05, hemi: 1.02, hemiSky: 0xd4e7f4, hemiGround: 0x6b5a48, rim: 0.38,
      exposure: 1.12, fog: 0xd6e5ef, cloud: 0xffffff
    },
    poledne: {
      label: 'Poledne', sunDir: [0.18, 0.94, -0.28],
      top: 0x2d6eae, horizon: 0xc9e2f2, sunColor: 0xfff8ea, sunLight: 0xfff7ee,
      sun: 2.35, hemi: 1.1, hemiSky: 0xdcecf6, hemiGround: 0x71604c, rim: 0.3,
      exposure: 1.16, fog: 0xd0e2ee, cloud: 0xffffff
    },
    odpoledne: {
      label: 'Odpoledne', sunDir: [-0.52, 0.58, 0.46],
      top: 0x3d74ae, horizon: 0xe4e0d2, sunColor: 0xffe6bc, sunLight: 0xffe4b8,
      sun: 1.95, hemi: 1.0, hemiSky: 0xd8e4ee, hemiGround: 0x6e5c48, rim: 0.36,
      exposure: 1.1, fog: 0xdcdfdc, cloud: 0xfff8f0
    },
    podvecer: {
      label: 'Podvečer', sunDir: [-0.82, 0.28, 0.48],
      top: 0x3a628c, horizon: 0xf0c090, sunColor: 0xffc888, sunLight: 0xffc080,
      sun: 1.48, hemi: 0.86, hemiSky: 0xe4d2c4, hemiGround: 0x6a5340, rim: 0.32,
      exposure: 1.04, fog: 0xe8cbb0, cloud: 0xffe6d0
    }
  };
  const TIME_IDS = ['rano', 'dopoledne', 'poledne', 'odpoledne', 'podvecer'];
  const TIME_ALIAS = { rano: 'rano', dopoledne: 'dopoledne', dopo: 'dopoledne', poledne: 'poledne', odpoledne: 'odpoledne', odpo: 'odpoledne', podvecer: 'podvecer' };

  const PRESETS = {
    jasno: {
      label: 'Jasno', skyMix: 0, sunMul: 1, hemiMul: 1, rimMul: 1, exposureMul: 1,
      fogMix: 0.12, fog: 0xd7e6f0, fogNear: 250, fogFar: 840, clouds: 0.28, cloudMix: 0.1, cloud: 0xffffff, rain: 0, storm: false
    },
    polojasno: {
      label: 'Polojasno', skyMix: 0.24, sunMul: 0.78, hemiMul: 0.94, rimMul: 0.86, exposureMul: 0.97,
      fogMix: 0.28, fog: 0xd5dbe0, fogNear: 200, fogFar: 720, clouds: 0.82, cloudMix: 0.35, cloud: 0xf4f1ea, rain: 0, storm: false
    },
    zatazeno: {
      label: 'Zataženo', skyMix: 0.78, sunMul: 0.28, hemiMul: 0.84, rimMul: 0.55, exposureMul: 0.92,
      fogMix: 0.7, fog: 0xb3bbc2, fogNear: 150, fogFar: 540, clouds: 1, cloudMix: 0.85, cloud: 0xc3c8cd, rain: 0, storm: false
    },
    mlha: {
      label: 'Mlha', skyMix: 0.72, sunMul: 0.22, hemiMul: 0.9, rimMul: 0.4, exposureMul: 0.96,
      fogMix: 0.82, fog: 0xc3c7c9, fogNear: 42, fogFar: 250, clouds: 0.55, cloudMix: 0.8, cloud: 0xd4d7d9, rain: 0, storm: false
    },
    mrholeni: {
      label: 'Mrholení', skyMix: 0.8, sunMul: 0.26, hemiMul: 0.78, rimMul: 0.48, exposureMul: 0.9,
      fogMix: 0.74, fog: 0xa4adb3, fogNear: 110, fogFar: 380, clouds: 1, cloudMix: 0.88, cloud: 0xb0b6bb, rain: 0.38, storm: false
    },
    dest: {
      label: 'Déšť', skyMix: 0.88, sunMul: 0.2, hemiMul: 0.7, rimMul: 0.4, exposureMul: 0.86,
      fogMix: 0.84, fog: 0x8c959c, fogNear: 78, fogFar: 310, clouds: 1, cloudMix: 0.92, cloud: 0x979ea4, rain: 0.78, storm: false
    },
    bourka: {
      label: 'Bouřka', skyMix: 0.94, sunMul: 0.12, hemiMul: 0.52, rimMul: 0.28, exposureMul: 0.78,
      fogMix: 0.9, fog: 0x596269, fogNear: 58, fogFar: 240, clouds: 1, cloudMix: 0.95, cloud: 0x676f76, rain: 1, storm: true
    }
  };
  const IDS = ['jasno', 'polojasno', 'zatazeno', 'mlha', 'mrholeni', 'dest', 'bourka'];
  const OVER_TOP = 0x5d6770;
  const OVER_HORIZON = 0xaeb6bc;

  let current = PRESETS.jasno;
  let currentId = 'jasno';
  let currentTime = TIMES.dopoledne;
  let currentTimeId = 'dopoledne';
  let lookExposure = 1.12;
  let sky = null, hemi = null, sun = null, rim = null, renderer = null, scene = null, sunDir = null;
  let rain = null, rainPos = null, rainCount = 0;
  const viewClouds = [];
  const cloudDir = new THREE.Vector3();
  const cloudRight = new THREE.Vector3();
  let flash = 0, flashWait = 6, thunderWait = 0;
  const flashEl = typeof document !== 'undefined' ? document.getElementById('stormflash') : null;
  const labelEls = typeof document !== 'undefined' ? document.querySelectorAll('[data-show="weather"]') : [];
  const timeEls = typeof document !== 'undefined' ? document.querySelectorAll('[data-show="doba"]') : [];

  function fogColor(color) {
    return new THREE.Color(Math.pow(color.r, 2.2), Math.pow(color.g, 2.2), Math.pow(color.b, 2.2));
  }

  function mixHex(a, b, t) {
    return new THREE.Color(a).lerp(new THREE.Color(b), t);
  }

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

  function ensureRain() {
    if (rain) return;
    rainCount = 1400;
    rainPos = new Float32Array(rainCount * 6);
    for (let i = 0; i < rainCount; i++) resetDrop(i, true);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
    rain = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({
      color: 0xd5dee6, transparent: true, opacity: 0.42, depthWrite: false
    }));
    rain.frustumCulled = false;
    rain.renderOrder = 2;
    scene.add(rain);
  }

  function resetDrop(i, anywhere) {
    const o = i * 6;
    const x = (Math.random() - 0.5) * 46;
    const y = anywhere ? Math.random() * 28 : 16 + Math.random() * 12;
    const z = (Math.random() - 0.5) * 46;
    const len = 0.55 + Math.random() * 0.7;
    rainPos[o] = x; rainPos[o + 1] = y; rainPos[o + 2] = z;
    rainPos[o + 3] = x + 0.08; rainPos[o + 4] = y - len; rainPos[o + 5] = z + 0.04;
  }

  function ensureViewClouds() {
    if (viewClouds.length || typeof CLOUDS === 'undefined' || !CLOUDS.length) return;
    for (let i = 0; i < 5; i++) {
      const plane = new THREE.Mesh(new THREE.PlaneGeometry(56 + i * 6, 20 + (i % 3) * 3), CLOUDS[0].material);
      plane.renderOrder = -1;
      plane.frustumCulled = false;
      scene.add(plane);
      viewClouds.push(plane);
    }
  }

  function placeViewClouds(camera) {
    if (!viewClouds.length) return;
    camera.getWorldDirection(cloudDir);
    cloudRight.set(-cloudDir.z, 0, cloudDir.x).normalize();
    for (let i = 0; i < viewClouds.length; i++) {
      const cloud = viewClouds[i];
      const side = (i - 2) * 22;
      const ahead = 150 + (i % 3) * 20;
      cloud.position.copy(camera.position)
        .addScaledVector(cloudDir, ahead)
        .addScaledVector(cloudRight, side);
      cloud.position.y = camera.position.y + 28 + (i % 3) * 3;
      cloud.lookAt(camera.position);
    }
  }

  function applyClouds(preset, cloudColor) {
    ensureViewClouds();
    if (typeof CLOUDS === 'undefined') return;
    const shown = Math.round(CLOUDS.length * preset.clouds);
    const low = preset.clouds > 0.5;
    for (let i = 0; i < CLOUDS.length; i++) {
      const cloud = CLOUDS[i];
      if (cloud.userData.baseY == null) cloud.userData.baseY = cloud.position.y;
      cloud.visible = i < shown;
      cloud.position.y = low ? 72 + (i % 6) * 7 : cloud.userData.baseY;
      cloud.material.opacity = 0.28 + preset.clouds * 0.67;
      cloud.material.color.copy(cloudColor);
    }
    const viewOpacity = preset.clouds < 0.4 ? 0 : 0.55 + preset.clouds * 0.4;
    viewClouds.forEach(function (cloud, i) {
      cloud.visible = preset.clouds >= 0.4 && (preset.clouds > 0.9 || i < 3);
      cloud.material.opacity = Math.max(cloud.material.opacity, viewOpacity);
    });
  }

  function applyGround(preset) {
    if (typeof WORLD_MATS === 'undefined' || !WORLD_MATS) return;
    const wet = preset.rain > 0.2;
    WORLD_MATS.road.color.setHex(wet ? 0x8d9296 : 0xffffff);
    WORLD_MATS.pavement.color.setHex(wet ? 0xb7bbbe : 0xffffff);
  }

  function applySun() {
    if (!sunDir) return;
    sunDir.set(currentTime.sunDir[0], currentTime.sunDir[1], currentTime.sunDir[2]).normalize();
    if (sky) sky.uniforms.uSunDir.value = sunDir;
    if (rim) rim.position.set(-sunDir.x * 30, 18, -sunDir.z * 30);
  }

  function apply(id, timeId) {
    if (id && PRESETS[id]) currentId = id;
    if (timeId && TIME_ALIAS[timeId]) currentTimeId = TIME_ALIAS[timeId];
    current = PRESETS[currentId];
    currentTime = TIMES[currentTimeId];
    const weather = current;
    const time = currentTime;
    const top = mixHex(time.top, OVER_TOP, weather.skyMix);
    const horizon = mixHex(time.horizon, OVER_HORIZON, weather.skyMix * 0.92);
    const sunGlow = mixHex(time.sunColor, 0xd5dbe0, weather.skyMix);
    const fog = mixHex(time.fog, weather.fog, weather.fogMix);
    const cloud = mixHex(time.cloud, weather.cloud, weather.cloudMix);
    lookExposure = Math.max(0.78, time.exposure * weather.exposureMul);

    sky.uniforms.uTop.value.copy(top);
    sky.uniforms.uHorizon.value.copy(horizon);
    sky.uniforms.uSunColor.value.copy(sunGlow);
    applySun();
    sun.intensity = Math.max(0.16, time.sun * weather.sunMul);
    sun.color.copy(mixHex(time.sunLight, 0xe4e8ec, weather.skyMix));
    hemi.intensity = time.hemi * weather.hemiMul;
    hemi.color.copy(mixHex(time.hemiSky, 0xb7c0c6, weather.skyMix * 0.8));
    hemi.groundColor.setHex(time.hemiGround);
    rim.intensity = time.rim * weather.rimMul;
    renderer.toneMappingExposure = lookExposure;
    scene.fog.color.copy(fogColor(fog));
    scene.fog.near = weather.fogNear;
    scene.fog.far = weather.fogFar;
    applyClouds(weather, cloud);
    applyGround(weather);
    ensureRain();
    rain.visible = weather.rain > 0;
    rain.material.opacity = 0.22 + weather.rain * 0.38;
    labelEls.forEach(function (n) { n.textContent = weather.label; });
    timeEls.forEach(function (n) { n.textContent = time.label; });
    flash = 0;
    thunderWait = 0;
    flashWait = 3 + Math.random() * 5;
    if (flashEl) flashEl.style.opacity = '0';
    if (typeof Sound !== 'undefined' && Sound.setRain) Sound.setRain(weather.rain);
  }

  function create(opts) {
    scene = opts.scene;
    sky = opts.sky;
    hemi = opts.hemi;
    sun = opts.sun;
    rim = opts.rim;
    renderer = opts.renderer;
    sunDir = opts.sunDir;
    shuffle();
  }

  function shuffle() { apply(pickWeather(), pickTime()); }

  function update(dt, camera) {
    placeViewClouds(camera);
    if (rain && rain.visible) {
      const fall = (16 + current.rain * 18) * dt;
      const wind = (1.2 + current.rain * 2.4) * dt;
      rain.position.copy(camera.position);
      for (let i = 0; i < rainCount; i++) {
        const o = i * 6;
        rainPos[o + 1] -= fall;
        rainPos[o + 4] -= fall;
        rainPos[o] += wind;
        rainPos[o + 3] += wind;
        if (rainPos[o + 1] < -4) resetDrop(i, false);
      }
      rain.geometry.attributes.position.needsUpdate = true;
    }
    if (typeof Sound !== 'undefined' && Sound.setRain) Sound.setRain(current.rain);
    if (!current.storm) {
      if (flashEl && flashEl.style.opacity !== '0') flashEl.style.opacity = '0';
      return;
    }
    if (flash > 0) {
      flash = Math.max(0, flash - dt);
      const on = flash > 0.08 || (flash > 0 && flash < 0.04);
      renderer.toneMappingExposure = lookExposure + (on ? 1.35 : 0);
      if (flashEl) flashEl.style.opacity = on ? '0.55' : '0';
      if (flash === 0) renderer.toneMappingExposure = lookExposure;
    } else {
      flashWait -= dt;
      if (flashWait <= 0) {
        flash = 0.16;
        flashWait = 4 + Math.random() * 7;
        thunderWait = 0.35 + Math.random() * 1.4;
      }
    }
    if (thunderWait > 0) {
      thunderWait -= dt;
      if (thunderWait <= 0 && typeof Sound !== 'undefined' && Sound.thunder) Sound.thunder();
    }
  }

  return {
    create: create,
    apply: apply,
    shuffle: shuffle,
    update: update,
    id: function () { return currentId; },
    timeId: function () { return currentTimeId; },
    label: function () { return current.label; },
    timeLabel: function () { return currentTime.label; },
    ids: IDS.slice(),
    times: TIME_IDS.slice()
  };
})();
