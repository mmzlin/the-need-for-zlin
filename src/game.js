// Hra: scéna, ovládání, odpočet na semaforu, závod s bránami, tabulka časů, kamera a HUD.
// Fyzika je v physics.js, svět ve world.js a navazujících souborech. Předpokládá THREE r128.

(function init() {
  const $ = function (id) { return document.getElementById(id); };
  const canvas = $('c');
  const frame = $('frame');
  const el = {
    spd: $('spd'), gear: $('gear'), rev: $('rev'), time: $('time'), cp: $('cp'),
    cluster: $('cluster'), slip: $('slip'), delta: $('delta'), route: $('route'), hitwash: $('hitwash'), hud: $('hud'),
    surface: $('surface'), guide: $('guide'), guideArrow: $('guideArrow'), guideM: $('guideM'),
    bend: $('bend'), bendArrow: $('bendArrow'), bendTxt: $('bendTxt'), pace: $('pace'),
    toast: $('toast'), count: $('count'), start: $('start'), done: $('done'), result: $('result'),
    go: $('go'), again: $('again'), touch: $('touch'), boardOv: $('boardOv'), pause: $('pause'),
    boardClose: $('boardClose'), nameRow: $('nameRow'), nameIn: $('nameIn'), saveBtn: $('saveBtn'), rankLine: $('rankLine'),
    setOv: $('setOv'), stage: $('stage'), doneTitle: $('doneTitle'), finalTime: $('finalTime'), doneActs: $('doneActs'),
    legalOv: $('legalOv'), legalFrame: $('legalFrame'), legalClose: $('legalClose')
  };

  function setLegal(doc) {
    if (!doc) {
      el.legalOv.hidden = true;
      el.legalFrame.removeAttribute('src');
      return;
    }
    el.legalFrame.src = doc;
    el.legalOv.hidden = false;
  }
  document.querySelectorAll('[data-doc]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      btn.blur();
      setLegal(btn.getAttribute('data-doc'));
    });
  });
  el.legalClose.addEventListener('click', function () { el.legalClose.blur(); setLegal(false); });

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
  } catch {
    if (window.ZLIN_SHELL) window.ZLIN_SHELL.ready();
    el.doneTitle.textContent = 'Hru tu nejde spustit';
    el.result.textContent = 'Prohlížeč nepodporuje WebGL nebo ho má vypnutý. Zkuste jiný prohlížeč nebo novější zařízení.';
    el.nameRow.hidden = el.doneActs.hidden = true;
    el.done.hidden = false;
    el.start.hidden = true;
    return;
  }

  const COARSE = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches);
  function qualityCeiling() { return Quality.ceiling(frame.clientWidth, frame.clientHeight, window.devicePixelRatio, COARSE); }
  const savedQuality = (function () { try { return parseFloat(localStorage.getItem('zlin-js-quality')) || 0; } catch { return 0; } })();
  const governor = Quality.governor({ max: qualityCeiling(), start: COARSE ? savedQuality || 1.5 : 0 });
  let quality = governor.value();
  renderer.setPixelRatio(quality);
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  // Scéna, obloha a mlha
  const scene = new THREE.Scene();
  const SUN_DIR = new THREE.Vector3(0.72, 0.42, -0.55).normalize();
  scene.fog = new THREE.Fog(0xffffff, 200, 760);   // barvu a dosah určuje weather.js

  const skyMat = Sky.create(scene, SUN_DIR);

  const hemi = new THREE.HemisphereLight(0xcfe3f2, 0x6b5a48, 0.95);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffd6a0, 2.05);
  sun.castShadow = true;
  sun.shadow.mapSize.set(COARSE ? 1024 : 2048, COARSE ? 1024 : 2048);
  const sc = sun.shadow.camera;
  sc.left = -38; sc.right = 38; sc.top = 38; sc.bottom = -38; sc.near = 20; sc.far = 380;
  sun.shadow.bias = -0.0006;
  sun.shadow.normalBias = 0.03;
  scene.add(sun);
  scene.add(sun.target);
  const rim = new THREE.DirectionalLight(0xb7d4ea, 0.42);
  rim.position.set(-SUN_DIR.x * 30, 18, -SUN_DIR.z * 30);
  scene.add(rim);

  const START = buildWorld(scene);
  Weather.create({ scene: scene, sky: skyMat, hemi: hemi, sun: sun, rim: rim, renderer: renderer, sunDir: SUN_DIR, surfaceAt: function (x, z) { return surfaceAt(x, z); } });
  // odlesky odpovídají aktuální obloze, při změně počasí se přepočítají
  const skyLook = function () {
    const u = skyMat.uniforms;
    return { top: u.uTop.value, horizon: u.uHorizon.value, glow: u.uSunColor.value, sun: u.uDisc.value };
  };
  let envRT = Kit.envMap(renderer, SUN_DIR, skyLook());
  const headlights = [-1, 1].map(function () { return new THREE.SpotLight(0xfff3d0, 0.22, 26, 0.38, 0.65, 1.4); });
  // zpětná zrcátka: malý obraz světa za autem, na dotykových zařízeních jen odlesk oblohy
  const mirrorRT = COARSE ? null : new THREE.WebGLRenderTarget(384, 96, { stencilBuffer: false });
  const mirrorCam = new THREE.PerspectiveCamera(15, 4, 3, 420);
  const mirrorTurn = new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.03, 0, 0));
  let mirrorTick = 0;
  // Vybrané auto: model a kabina. Postaví se, až když je potřeba, a zůstanou připravené pro další výměnu.
  const GARAGE = { kupe: [makeCar, Interior], brouk: [makeBrouk, BroukInterior], dodavka: [makeDodavka, DodavkaInterior], kombi: [makeKombi, KombiInterior] };
  // odkud se na auto dívá kamera: odstup a výška za vozem, střed záběru a potřebné místo v menu (m), poloha zpětné kamery; vysoké auto má vlastní
  const VIEW = { back: 8.5, up: 3.4, look: 0.62, frame: [5.4, 2.3], mirror: [0, 1.15, -2.2] };
  const rigs = {};
  let carModel = null, cockpit = null, view = VIEW;
  let lastBrake = null, lastReverse = null;   // co právě svítí vzadu, null = nastavit znovu
  function shine(rig) {   // odlesky podle aktuální oblohy
    const mats = new Set([rig.model.paint, rig.model.mats.paintPlain]);
    [rig.model.root, rig.cockpit && rig.cockpit.scene].forEach(function (root) {
      if (root) root.traverse(function (o) { if (o.isMesh) (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) { if (m.envMap) mats.add(m); }); });
    });
    mats.forEach(function (m) { m.envMap = envRT.texture; });
  }
  function buildCockpit() {
    const rig = rigs[CAR.id], m = rig.model;
    if (!rig.cockpit) {
      rig.cockpit = GARAGE[CAR.id][1].build({ mirrorTex: mirrorRT && mirrorRT.texture, env: envRT.texture, road: ROAD, bodyGeo: m.bodyGeo, cabinGeo: m.cabin.geometry, skin: m.skin, paint: m.paint, plain: m.mats.paintPlain, stripe: m.mats.stripe });
      sharpen(rig.cockpit.scene);
    }
    cockpit = rig.cockpit;
  }
  function useCar() {
    if (carModel) scene.remove(carModel.root);
    if (!rigs[CAR.id]) {
      rigs[CAR.id] = { model: GARAGE[CAR.id][0](envRT.texture), cockpit: null };
      sharpen(rigs[CAR.id].model.root);
    }
    const rig = rigs[CAR.id];
    carModel = rig.model;
    cockpit = rig.cockpit;
    view = Object.assign({}, VIEW, carModel.view);
    shine(rig);
    scene.add(carModel.root);
    headlights.forEach(function (l, i) {
      const s = i ? 1 : -1;
      l.position.set(s * carModel.lamps.x, carModel.lamps.y, carModel.lamps.z);
      l.target.position.set(s * 0.12, 0.05, 16);
      carModel.root.add(l, l.target);
    });
    lastBrake = lastReverse = null;
    Physics.use(CAR, TRACK.id);
    Sound.setVoice(CAR.voice);
  }
  const cabinLight = { sun: sun, hemi: hemi, rain: 0 };
  function matchWeather() {
    const old = envRT, road = WORLD_MATS.road, wet = !!road.roughnessMap;
    envRT = Kit.envMap(renderer, SUN_DIR, skyLook());
    shine(rigs[CAR.id]);
    if (!!road.envMap !== wet) road.needsUpdate = true;   // suchá silnice se obejde bez odlesků, kreslí se rychleji
    road.envMap = wet ? envRT.texture : null;
    old.dispose();
    const dim = Weather.dim();
    headlights.forEach(function (l) { l.intensity = 0.15 + dim * 1.5; l.distance = 26 + dim * 14; });
    cabinLight.rain = Weather.rain();
  }
  const MAX_ANISO = Math.min(8, renderer.capabilities.getMaxAnisotropy()), sharp = new Set();
  function sharpen(root) {   // textury zůstanou ostré i z ostrého úhlu
    root.traverse(function (o) {
      if (!o.material) return;
      (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) {
        if (!m.map || sharp.has(m.map)) return;
        sharp.add(m.map);
        m.map.anisotropy = MAX_ANISO;
      });
    });
  }
  useCar();
  Weather.onApply = matchWeather;
  matchWeather();
  const shadowTex = Kit.canvasTex(64, 128, function (g, w, h) {   // měkký stín pod autem: tmavý střed, plynulé okraje
    const im = g.createImageData(w, h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = Math.max(0, Math.abs(x / (w - 1) - 0.5) - 0.24) / 0.26, dy = Math.max(0, Math.abs(y / (h - 1) - 0.5) - 0.34) / 0.16;
      const a = Math.max(0, 1 - Math.hypot(dx, dy));
      im.data[(y * w + x) * 4 + 3] = 255 * a * a * (3 - 2 * a);
    }
    g.putImageData(im, 0, 0);
  });
  const contact = new THREE.Mesh(
    new THREE.PlaneGeometry(1, 1),
    new THREE.MeshBasicMaterial({ color: 0x000000, map: shadowTex, transparent: true, opacity: 0.6, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -12 })
  );
  const FLAT = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0));
  contact.renderOrder = 1;
  scene.add(contact);
  Fx.create(scene);
  sharpen(scene);
  const camera = new THREE.PerspectiveCamera(60, 1, 0.5, 1500);

  // Stav
  const ENV = { heightAt: heightAt, roadDistAt: roadDistAt };
  const veh = Physics.createVehicle();
  const prev = { x: 0, z: 0, th: 0 };
  const pose = { x: 0, z: 0, th: 0 };
  const vis = { pitch: 0, roll: 0 };
  const inp = { left: false, right: false, gas: false, brake: false, hand: false, axis: 0 };
  const keys = {};
  const touch = {};
  const GAME_KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
  const STEP = 1 / 240;
  const CAM_LABELS = ['Blízko', 'Dál', 'Kabina'];

  let started = false, racing = false, finished = false;
  let countdown = 0;
  let simT = 0, acc = 0, passed = 0;
  const CP_N = CHECKPOINTS.filter(function (c) { return !c.finish; }).length;
  let toastTimer = 0, countTimer = 0, missCool = 0;
  const inCabin = function () { return camMode === 2 && started; };   // v hlavním menu je auto vždy vidět zvenku
  let camMode = 0, camYaw = 0, camInitialized = false, shakeTime = 0;
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let trauma = 0, hitstop = 0, fovKick = 0, squash = 1, impactT = 0;
  let shownGear = '1', gearTimer = 0;
  let splits = [];
  let target = null;   // jízda, se kterou se v branách porovnává mezičas
  let lastRun = null;
  let waitingTs = 0;   // čas, který po dojezdu čeká na odeslání

  function startPose(at) {
    const i = at || 16 + ROAD_SHIFT;
    const a = ROAD[i - 1];
    const b = ROAD[i + 1];
    Physics.resetVehicle(veh, ROAD[i].x, ROAD[i].z, Math.atan2(b.x - a.x, b.z - a.z));
    prev.x = veh.x; prev.z = veh.z; prev.th = veh.th;
    vis.pitch = 0; vis.roll = 0;
    cabPitch = NaN;
    camYaw = veh.th;
    camInitialized = false;
  }

  function beep(freq, dur, vol) {
    try { Sound.beep(freq, dur, vol); } catch { /* zvuk není k dispozici */ }
  }

  // Stejný údaj může být v liště i v nabídce pauzy.
  function show(name, text) {
    document.querySelectorAll('[data-show="' + name + '"]').forEach(function (n) { n.textContent = text; });
  }

  function showSoundState() {
    show('sound', Sound.isMuted() ? 'Vypnuto' : Sound.blocked() ? 'Klepněte' : 'Zapnuto');
  }
  Sound.onChange(showSoundState);
  // Zvuk motoru a kabina se připraví v klidu na úvodní obrazovce, aby start jízdy nečekal.
  let prepT = 0;
  function prepareCar() {
    clearTimeout(prepT);
    prepT = setTimeout(function () { buildCockpit(); EngineVoice.prepare(); }, 900);
  }
  prepareCar();

  function haptic(style) {
    try { if (window.ZLIN_SHELL) window.ZLIN_SHELL.haptic(style); } catch { /* bez vibrací */ }
  }

  function noise1(t, s) {
    const x = Math.sin(t * 12.9898 + s * 78.233) * 43758.5453;
    return (x - Math.floor(x)) * 2 - 1;
  }
  function addTrauma(amount) { trauma = Math.min(1, trauma + amount); }
  function punch(amount, flash) {
    addTrauma(amount);
    if (flash) impactT = Math.max(impactT, flash);
  }

  function toggleSound() {
    Sound.ensure();
    Sound.toggle();
    showSoundState();
  }

  ['pointerdown', 'touchstart', 'keydown'].forEach(function (ev) {
    window.addEventListener(ev, function () { Sound.ensure(); }, { capture: true });
  });

  // Ovládání
  function typing(e) { return e.target && /^(INPUT|TEXTAREA)$/.test(e.target.tagName); }
  window.addEventListener('keydown', function (e) {
    if (typing(e) || e.metaKey || e.ctrlKey) return;   // Cmd+R a podobné patří prohlížeči
    if (GAME_KEYS.indexOf(e.code) !== -1) e.preventDefault();
    keys[e.code] = true;
    if (e.repeat) return;
    if (e.code === 'KeyC') cycleCam();
    if (e.code === 'KeyR') restart();
    if (e.code === 'KeyT') toggleBoard();
    if (e.code === 'KeyM') toggleSound();
    if (e.code === 'KeyP') togglePause();
    Sound.ensure();
    if (e.code === 'Enter' && e.target === document.body && !el.start.hidden && [el.legalOv, el.setOv, el.boardOv].every(function (n) { return n.hidden; })) el.go.click();
    if (e.code === 'Escape') {
      if (!el.legalOv.hidden) setLegal(false);
      else if (!el.setOv.hidden) closeSettings();
      else if (!el.boardOv.hidden) setBoard(false);
      else togglePause();
    }
  });
  window.addEventListener('keyup', function (e) {
    if (typing(e)) return;
    keys[e.code] = false;
    if (e.code === 'Space') e.preventDefault();
  });
  window.addEventListener('blur', function () {
    Object.keys(keys).forEach(function (k) { keys[k] = false; });
    pads.release();
  });

  const pads = Controls.create(touch);
  el.touch.querySelectorAll('.pad').forEach(pads.bind);

  // Dotyková zařízení: řízení náklonem, nebo tlačítky. Plyn a brzdy jsou na tlačítkách vždycky.
  const tilt = Tilt.create();
  let tilting = false;       // náklon právě řídí
  let sensor = 'unknown';    // unknown | ask (prohlížeč se zeptá na svolení) | yes = data už chodí | no
  let sensorAt = 0;          // kdy naposledy přišla data
  const STEER_KEY = 'zlin-js-steer', SENS_KEY = 'zlin-js-tilt';
  function recall(key) { try { return localStorage.getItem(key) || ''; } catch { return ''; } }
  function remember(key, value) { try { localStorage.setItem(key, value); } catch { /* bez úložiště */ } }
  let wanted = recall(STEER_KEY);   // '' = hráč si ještě nevybral
  tilt.level(recall(SENS_KEY));
  let hasTouch = false;
  function enableTouchUI() {
    if (hasTouch) return;
    hasTouch = true;
    document.body.classList.add('has-touch');
    probeSensor();
  }
  if (window.matchMedia && matchMedia('(pointer: coarse)').matches) enableTouchUI();
  window.addEventListener('touchstart', enableTouchUI, { passive: true, once: true });
  document.addEventListener('gesturestart', function (e) { e.preventDefault(); });
  frame.addEventListener('contextmenu', function (e) { e.preventDefault(); });

  function screenAngle() {
    const a = screen.orientation && typeof screen.orientation.angle === 'number' ? screen.orientation.angle : (window.orientation || 0);
    return ((a % 360) + 360) % 360;
  }
  function onOrient(e) {
    if (e.beta === null || e.gamma === null || e.beta === undefined) return;
    sensorAt = performance.now();
    if (sensor !== 'yes') { sensor = 'yes'; showControlMode(); }
    if (tilting) tilt.feed(Tilt.up(e.beta, e.gamma, screenAngle()), sensorAt, !racing || resumeT > 0);
  }
  // Má zařízení čidlo? iPhone a iPad to prozradí až po svolení, Android obvykle začne posílat data hned.
  function probeSensor() {
    const DOE = window.DeviceOrientationEvent;
    if (!DOE) sensor = 'no';
    else {
      window.addEventListener('deviceorientation', onOrient);
      if (typeof DOE.requestPermission === 'function') sensor = 'ask';
      else setTimeout(function () { if (sensor === 'unknown') { sensor = 'no'; showControlMode(); } }, 2500);
    }
    showControlMode();
  }
  // Náklon je na telefonech a tabletech s čidlem výchozí. Notebook s dotykovým displejem začíná na tlačítkách.
  function plansTilt() {
    return hasTouch && (sensor === 'yes' || sensor === 'ask') && (wanted ? wanted === 'tilt' : COARSE);
  }
  function showControlMode() {
    const on = started ? tilting : tilting || plansTilt();
    show('steer', on ? 'Náklon' : 'Tlačítka');
    show('sens', tilt.level().name);
    document.querySelectorAll('[data-steer]').forEach(function (b) { b.setAttribute('aria-pressed', String((b.getAttribute('data-steer') === 'tilt') === on)); });
    document.querySelectorAll('[data-need=sensor]').forEach(function (b) { b.hidden = sensor === 'no'; });
    document.querySelectorAll('[data-need=tilt]').forEach(function (b) { b.hidden = !on; });
    if (window.ZLIN_SHELL) window.ZLIN_SHELL.holdOrientation(tilting);
    document.body.classList.toggle('tilting', tilting);
    $('steerBtns').hidden = tilting;
    $('tilt').hidden = $('tiltBrakes').hidden = !tilting;
  }
  // Vrací '' když je náklon zapnutý, jinak důvod, proč zůstávají tlačítka.
  async function setTilt(on) {
    pads.release();
    if (!on) {
      tilting = false;
      showControlMode();
      return '';
    }
    try {
      const DOE = window.DeviceOrientationEvent;
      if (!DOE) throw new Error('Zařízení nemá gyroskop, zůstávají tlačítka');
      if (sensor !== 'yes' && typeof DOE.requestPermission === 'function' && await DOE.requestPermission() !== 'granted') {   // musí běžet z klepnutí
        throw new Error('zamítnuto');
      }
    } catch (err) {
      showControlMode();
      return /gyroskop/.test(err.message) ? err.message : 'Pohyb zařízení není povolený, zůstávají tlačítka. ' + (/Android/.test(navigator.userAgent)
        ? 'Povolíte ho v prohlížeči v nastavení stránky, Pohybová čidla.' : 'Safari se zeptá znovu, až ho zavřete a otevřete.');
    }
    tilt.reset();
    window.addEventListener('deviceorientation', onOrient);
    tilting = true;
    showControlMode();
    const asked = performance.now();
    setTimeout(function () {
      if (tilting && sensorAt < asked) {
        sensor = 'no';
        setTilt(false);
        showToast('Zařízení neposílá data z gyroskopu, zůstávají tlačítka', 3200);
      }
    }, 2000);
    return '';
  }
  const TILT_HELP = 'Natáčejte zařízení jako volant · volant dole srovná střed';
  async function chooseSteer(on) {
    Sound.ensure();
    wanted = on ? 'tilt' : 'buttons';
    remember(STEER_KEY, wanted);
    if (!started) {   // na úvodní obrazovce jde jen o volbu, zapne se s jízdou
      showControlMode();
      return;
    }
    const why = await setTilt(on);
    if (on) showToast(why || TILT_HELP, 3400);
  }
  $('tilt').addEventListener('click', function () { tilt.center(); haptic('LIGHT'); showToast('Střed srovnán', 900); });
  // Otočení displeje uprostřed jízdy: prsty ztratí tlačítka, proto se hra zastaví a počká.
  let wide = window.innerWidth > window.innerHeight;
  function onTurn() {
    const now = window.innerWidth > window.innerHeight;
    if (now === wide || typing({ target: document.activeElement })) return;   // klávesnice taky mění výšku
    wide = now;
    tilt.reset();
    if (hasTouch) pause();
    if (tilting && paused) showToast('Displej se otočil. Na plný rejd stačí menší natočení.', 3600);
  }
  const tiltWheel = $('tiltWheel');

  // Displej zůstane svítit (kde to systém dovolí)
  function keepAwake() {
    try { if (navigator.wakeLock) navigator.wakeLock.request('screen').catch(function () { /* nepovoleno */ }); } catch { /* bez wake lock */ }
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && started) keepAwake(); });

  function readInput() {
    inp.axis = tilting ? tilt.axis() : 0;
    if (tilting) tiltWheel.style.transform = 'rotate(' + (-inp.axis * 110).toFixed(1) + 'deg)';
    inp.left = !!(keys.ArrowLeft || keys.KeyA || touch.left);
    inp.right = !!(keys.ArrowRight || keys.KeyD || touch.right);
    inp.gas = !!(keys.ArrowUp || keys.KeyW || touch.gas);
    inp.brake = !!(keys.ArrowDown || keys.KeyS || touch.brake);
    inp.hand = !!(keys.Space || touch.hand);
  }

  function cycleCam() {
    camMode = (camMode + 1) % CAM_LABELS.length;
    show('cam', CAM_LABELS[camMode]);
    carModel.setInside(inCabin());
    redraw = 2;   // i v pauze
  }

  // Na dotykovém displeji hláška sedí těsně pod panely, ať jsou jakkoli vysoké. V nabídce je nahoře.
  function placeToast() {
    const panels = hasTouch && document.body.classList.contains('riding');
    el.toast.style.top = panels ? Math.round(el.hud.getBoundingClientRect().bottom - frame.getBoundingClientRect().top + 8) + 'px' : '';
  }
  function showToast(text, ms) {
    el.toast.textContent = text;
    el.toast.hidden = false;
    placeToast();
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.toast.hidden = true; }, ms || 2200);
  }

  function showCount(text, ms, go) {
    el.count.textContent = text;
    el.count.classList.toggle('go', !!go);
    el.count.hidden = false;
    el.count.style.animation = 'none';
    void el.count.offsetWidth;
    el.count.style.animation = '';
    clearTimeout(countTimer);
    countTimer = setTimeout(function () { el.count.hidden = true; }, ms);
  }

  function formatTime(t, digits) {
    const d = digits || 1;
    return Math.floor(t / 60) + ':' + (t % 60).toFixed(d).padStart(d + 3, '0');
  }

  // Tabulka časů: stejný obsah ve všech panelech
  function renderBoard() {
    const rows = Board.rows();
    const st = Board.status();
    document.querySelectorAll('.board-list').forEach(function (ol) {
      ol.textContent = '';
      if (!rows.length) {
        const li = document.createElement('li');
        li.className = 'empty';
        li.textContent = 'Zatím žádný čas. Buďte první.';
        ol.appendChild(li);
        return;
      }
      rows.forEach(function (r, i) {
        const li = document.createElement('li');
        if (r.mine && st !== 'local') li.className = 'mine';   // v místní tabulce jsou vlastní všechny
        const rk = document.createElement('span');
        rk.className = 'rk';
        rk.textContent = String(i + 1);
        const nm = document.createElement('span');
        nm.className = 'nm';
        nm.textContent = r.name;
        const tm = document.createElement('span');
        tm.className = 'tm';
        tm.textContent = formatTime(r.ms, 2);
        li.append(rk, nm, tm);
        ol.appendChild(li);
      });
    });
    const note = st === 'shared' ? 'Sdílená tabulka všech hráčů.' :
      st === 'stale' ? 'Sdílená tabulka všech hráčů. Teď bez spojení, zkouším znovu.' :
      st === 'loading' ? 'Načítám tabulku všech hráčů…' :
      st === 'error' ? 'Tabulku teď nejde stáhnout. Zkouším znovu.' :
      Board.canReset() ? 'Tabulka jen v tomto zařízení. Sdílení potřebuje server hry.' : 'Časy se zatím ukládají jen v tomto zařízení. Do sdílené tabulky se nahrají, jakmile bude připravená.';
    const waiting = Board.pending() ? ' Neodeslané časy: ' + Board.pending() : '';
    document.querySelectorAll('.board-note').forEach(function (n) { n.textContent = note + waiting; });
  }
  // Za jízdy se skrytá tabulka nepřekresluje, seznam se obnoví při otevření.
  Board.onChange(function () {
    if (!el.start.hidden || !el.done.hidden || !el.boardOv.hidden) renderBoard();
    if (!el.start.hidden) showRecords();
  });

  // Pětkrát Shift (do 3 s) vynuluje místní tabulku. Sdílenou tabulku na serveru to nemění.
  const shiftTaps = [];
  window.addEventListener('keydown', function (e) {
    if (e.code !== 'ShiftLeft' && e.code !== 'ShiftRight') return;
    if (e.repeat || typing(e)) return;
    const now = performance.now();
    shiftTaps.push(now);
    while (shiftTaps.length && now - shiftTaps[0] > 3000) shiftTaps.shift();
    if (shiftTaps.length >= 5) {
      shiftTaps.length = 0;
      if (!Board.canReset()) return;
      Board.reset().then(function () {
        target = null;
        showRecords();
        renderBoard();
        showToast('Tabulka vynulována', 1800);
      });
    }
  });

  function setBoard(open) {
    if (el.boardOv.hidden === !open) return;
    el.boardOv.hidden = !open;
    if (open) {
      renderBoard();
      Board.refresh();
      if (riding() && !paused) { freeze(); boardFroze = true; }
    } else if (boardFroze) resume();
  }
  function toggleBoard() { setBoard(el.boardOv.hidden); }

  // Pauza. Zastaví čas i fyziku, po návratu chvíli počká, než se prsty vrátí na tlačítka.
  const RESUME_S = 1.8;
  let paused = false, boardFroze = false, resumeT = 0, redraw = 0;
  function riding() { return started && !finished; }
  function syncMode() { document.body.classList.toggle('riding', riding() && !paused); }
  function freeze() {
    paused = true;
    resumeT = 0;
    redraw = 2;
    Object.keys(keys).forEach(function (k) { keys[k] = false; });
    pads.release();
    Sound.silence();
    el.count.hidden = true;
    el.toast.hidden = true;
    syncMode();
  }
  function pause() {
    if (!riding() || !el.pause.hidden) return;
    if (!paused) freeze();
    boardFroze = false;
    el.pause.hidden = false;
  }
  function resume() {
    if (!paused || glLost) return;
    paused = boardFroze = false;
    el.pause.hidden = el.setOv.hidden = true;
    if (racing) resumeT = RESUME_S;
    tilt.reset();
    syncMode();
  }
  function togglePause() { if (el.pause.hidden) pause(); else resume(); }
  function waitToResume(dt) {
    const before = Math.ceil(resumeT / RESUME_S * 3);
    if (resumeT === RESUME_S) showCount('3', 560);
    resumeT -= dt;
    const left = Math.ceil(resumeT / RESUME_S * 3);
    if (left !== before && left > 0) showCount(String(left), 560);
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) pause(); });

  // Telefon může hře sebrat grafiku (málo paměti, dlouho na pozadí). Three.js ji po návratu nahraje znovu.
  let glLost = false;
  canvas.addEventListener('webglcontextlost', function (e) {
    e.preventDefault();
    glLost = true;
    pause();
    showToast('Systém hře odebral grafiku, obnovuji…', 60000);
  });
  canvas.addEventListener('webglcontextrestored', function () {
    glLost = false;
    matchWeather();   // odlesky oblohy se počítají v grafice, po obnovení by zůstaly černé
    redraw = 2;
    showToast('Grafika je zpět', 1600);
  });

  function showFullscreen() { show('full', window.ZLIN_SHELL && window.ZLIN_SHELL.isFullscreen() ? 'Zapnuto' : 'Vypnuto'); }
  if (window.ZLIN_SHELL && window.ZLIN_SHELL.canFullscreen()) {
    document.querySelectorAll('[data-act="full"]').forEach(function (n) { n.hidden = false; });
    ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (ev) { document.addEventListener(ev, function () {
      showFullscreen();
      if (!window.ZLIN_SHELL.isFullscreen()) pause();   // gesto zpět v Androidu nejdřív ukončí celou obrazovku
    }); });
  }
  // Než je trať postavená (při načtení a po výběru jiné), menu stojí bez scény a nejde spustit jízda.
  function setLoading(on) {
    frame.classList.toggle('loading', on);
    el.go.disabled = on;
    el.go.textContent = on ? 'Připravuji trať' : 'Závodit';
  }
  const ACTIONS = {
    cam: cycleCam,
    sound: toggleSound,
    steer: function () { chooseSteer(!(started ? tilting : plansTilt())); },
    sens: function () { remember(SENS_KEY, tilt.nextLevel().key); showControlMode(); },
    board: function () { setBoard(true); },
    pause: pause,
    resume: resume,
    restart: restart,
    menu: toMenu,
    settings: function () { el.setOv.hidden = false; el.setOv.querySelector('.card').scrollTop = 0; },
    sky: function () {
      const was = Weather.id() + Weather.timeId();
      for (let i = 0; i < 8 && Weather.id() + Weather.timeId() === was; i++) Weather.shuffle();
    },
    full: function () { window.ZLIN_SHELL.setFullscreen(!window.ZLIN_SHELL.isFullscreen()); }
  };
  document.querySelectorAll('[data-track]').forEach(function (b) {
    const id = b.getAttribute('data-track');
    b.setAttribute('aria-pressed', String(id === TRACK.id));
    b.addEventListener('click', function () {
      if (!switchTrack(id)) return;
      document.querySelectorAll('[data-track]').forEach(function (o) { o.disabled = true; o.setAttribute('aria-pressed', String(o === b)); });
      setLoading(true);
    });
  });
  document.querySelectorAll('[data-car]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (!switchCar(b.getAttribute('data-car'))) return;
      useCar();
      carModel.setInside(false);
      startPose(SHOW.at);
      showCar();
      prepareCar();
      Board.refresh();
    });
  });
  // Vše, co se v menu a v cíli mění s autem: stisknutá karta, tabulka a rekordy.
  function showCar() {
    document.querySelectorAll('[data-car]').forEach(function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-car') === CAR.id)); });
    document.querySelectorAll('[data-top]').forEach(function (n) { n.textContent = Math.round(CAR.tune[n.getAttribute('data-top')].top * 3.6); });
    show('pair', TRACK.name + ', ' + CAR.name);
    showRecords();
    renderBoard();
  }
  document.querySelectorAll('[data-text]').forEach(function (n) { n.textContent = TRACK[n.getAttribute('data-text')]; });
  document.querySelectorAll('[data-only]').forEach(function (n) { n.hidden = n.getAttribute('data-only') !== TRACK.id; });
  document.querySelectorAll('[data-steer]').forEach(function (b) {
    b.addEventListener('click', function () { b.blur(); chooseSteer(b.getAttribute('data-steer') === 'tilt'); });
  });
  document.querySelectorAll('[data-act]').forEach(function (btn) {
    btn.addEventListener('click', function () { btn.blur(); ACTIONS[btn.getAttribute('data-act')](); });
  });

  // Klávesnice telefonu překryje spodek obrazovky a Safari navíc posune výřez stránky dolů.
  // Karta se proto drží jen viditelné části; když je nízká, zůstane v ní samotné jméno s tlačítkem.
  let noRoom = 0;
  function fitKeyboard() {
    clearTimeout(noRoom);
    const vv = window.visualViewport;
    const typing = !!vv && hasTouch && document.activeElement === el.nameIn;
    const below = typing ? Math.max(0, window.innerHeight - vv.height - vv.offsetTop) : 0;
    const above = typing ? Math.max(0, vv.offsetTop) : 0;
    frame.style.setProperty('--keyboard', below > 60 ? Math.round(below) + 'px' : '0px');
    frame.style.setProperty('--shift', Math.round(above) + 'px');
    el.done.classList.toggle('typing', typing && vv.height < 170);
    if (!typing) return;
    if (vv.height < 40) noRoom = setTimeout(askUpright, 350);
    const card = el.nameRow.closest('.card');
    const c = card.getBoundingClientRect(), r = el.nameRow.getBoundingClientRect();
    card.scrollTop += (r.top + r.bottom - c.top - c.bottom) / 2;
  }
  // iPhone na šířku s otevřenými panely nechá nad klávesnicí jen pár bodů a psané jméno by nebylo vidět.
  function askUpright() {
    el.nameIn.blur();
    showToast('Na jméno tu není místo, otočte telefon na výšku', 4000);
  }
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', fitKeyboard);
    window.visualViewport.addEventListener('scroll', fitKeyboard);
  }
  el.nameIn.addEventListener('focus', fitKeyboard);
  el.nameIn.addEventListener('blur', function () { fitKeyboard(); window.scrollTo(0, 0); });
  el.boardClose.addEventListener('click', function () { setBoard(false); });
  function closeSettings() { el.setOv.hidden = true; }
  $('setClose').addEventListener('click', closeSettings);

  // Brány kontrolních bodů
  function resetGates() {
    passed = 0;
    splits = [];
    CHECKPOINTS.forEach(function (c) { setGatePassed(c, false); });
    if (NadNet) showArrows(0);
  }

  function closeAll() {
    [el.start, el.done, el.boardOv, el.setOv, el.pause, el.toast, el.count].forEach(function (n) { n.hidden = true; });
    setLegal(false);
  }
  function resetRun() {
    startPose();
    resetGates();
    simT = 0; acc = 0; countdown = 0;
    racing = false; finished = false;
    waitingTs = 0; lastRun = null;
    seqIdx = -1;
    squash = 1; trauma = 0; hitstop = 0; fovKick = 0; impactT = 0;
    shownGear = '1';
    el.gear.textContent = '1';
    el.gear.classList.remove('shift');
    el.delta.textContent = '—';
    el.delta.className = 'delta';
    el.hitwash.style.opacity = '0';
    Fx.reset();
    START.setStage(0, 'START');
    paused = boardFroze = false;
    resumeT = 0;
    tilt.reset();
    closeAll();
    el.cp.textContent = '0 / ' + CP_N;
  }
  function restart() {
    if (!cockpit) buildCockpit();
    if (started) Weather.shuffle();   // z hlavního menu se jede v počasí, které je v něm vidět
    resetRun();
    started = true;
    camera.clearViewOffset();
    carModel.setInside(inCabin());
    el.hud.hidden = false;
    syncMode();
    target = Board.target();
    showToast('Připravte se', 1200);
  }
  // Zpátky do hlavního menu. Trať zůstává postavená, jen auto stojí znovu na startu.
  function toMenu() {
    if (!started) return;
    Weather.shuffle();
    resetRun();
    started = false;
    startPose(SHOW.at);
    if (tilting) setTilt(false); else showControlMode();
    carModel.setInside(false);
    el.hud.hidden = true;
    syncMode();
    showRecords();
    renderBoard();
    el.start.hidden = false;
    el.start.querySelector('.card').scrollTop = 0;
  }
  function showRecords() {
    document.querySelectorAll('[data-best]').forEach(function (n) {
      const t = Board.record(TRACKS[n.getAttribute('data-best')]);
      n.textContent = t === 0 ? 'Zatím bez času' : CAR.record + ' ' + (t ? '' : '–');
      if (t) n.appendChild(document.createElement('b')).textContent = formatTime(t, 2);
    });
  }
  el.go.addEventListener('pointerdown', function () { Sound.ensure(); });
  let starting = false;
  el.go.addEventListener('click', async function () {
    if (starting) return;
    Sound.ensure();
    el.go.blur(); beep(440, 0.05, 0.02); keepAwake();
    if (plansTilt()) {   // iPhone se tu zeptá na svolení; odpočet počká na odpověď
      starting = true;
      const ask = setTilt(true);
      const why = sensor === 'ask' ? await ask : '';
      starting = false;
      setTimeout(function () { showToast(why || TILT_HELP, 3400); }, 1300);
    }
    restart();
    showControlMode();
    if (hasTouch && window.ZLIN_SHELL && window.ZLIN_SHELL.wantsFullscreen()) {
      window.ZLIN_SHELL.setFullscreen(true).then(function () { if (tilting) window.ZLIN_SHELL.holdOrientation(true); });
    }
    setTimeout(function () {
      showSoundState();
      if (Sound.blocked()) showToast('Zvuk prohlížeč zablokoval. Klepněte na Zvuk, nebo vypněte ztlumení karty.', 4200);
    }, 500);
  });
  el.again.addEventListener('click', function () { el.again.blur(); restart(); });

  function onGatePass(c) {
    haptic('LIGHT');
    setGatePassed(c, true);
    if (c.finish) {
      beep(880, 0.18, 0.07);
      finish();
      return;
    }
    passed++;
    if (NadNet) showArrows(passed);
    splits.push(simT);
    el.cp.textContent = passed + ' / ' + CP_N;
    let delta = '';
    if (passed === 1) target = Board.target();   // rekord mohl dorazit až po startu, během jízdy se už nemění
    if (target && typeof target.splits[passed - 1] === 'number') {
      const d = simT - target.splits[passed - 1];
      const txt = (d <= 0 ? '−' : '+') + Math.abs(d).toFixed(2) + ' s ' + (target.kind === 'record' ? 'na rekord' : 'na váš čas');
      delta = ' · ' + txt;
      el.delta.textContent = txt;
      el.delta.className = 'delta ' + (d <= 0 ? 'up' : 'down');
    }
    beep(620, 0.12, 0.08);
    showToast('Kontrolní bod ' + passed + ' z ' + CP_N + ' · ' + formatTime(simT) + delta);
  }

  function checkGates(x0, z0, x1, z1) {
    if (finished) return;
    const c = CHECKPOINTS[passed];
    if (!c) return;
    const r = crossedGate(c, x0, z0, x1, z1);
    if (r === 'pass') onGatePass(c);
    else if (r === 'miss' && missCool <= 0) {
      missCool = 2;
      showToast((c.finish ? 'Cíl' : 'Bránu ' + c.label) + ' jste minuli. Vraťte se a projeďte mezi sloupy.', 2600);
    }
  }

  // Nejdřív srovnání s rekordem všech hráčů, potom s vlastním nejlepším časem.
  function resultText(t, best, lead) {
    const gap = function (b) { return Math.abs(t - b).toFixed(2) + ' s'; }, out = [];
    if (lead && t < lead.ms) out.push('Nový rekord, o ' + gap(lead.ms) + ' lepší než ' + (lead.mine ? 'váš dosavadní.' : 'dosavadní (' + lead.name + ').'));
    else if (lead) out.push('Na rekord ' + formatTime(lead.ms, 2) + ' (' + (lead.mine ? 'váš' : lead.name) + ') chybělo ' + gap(lead.ms) + '.');
    if (!best) out.push('Váš první čas s tímto autem na této trati.');
    else if (t < best) { if (!lead || t >= lead.ms) out.push('Nový osobní rekord, zlepšení o ' + gap(best) + '.'); }
    else if (t - best < 0.005) out.push('Vyrovnali jste svůj nejlepší čas.');
    else if (!lead || Math.abs(best - lead.ms) >= 0.001) out.push('Na osobní rekord ' + formatTime(best, 2) + ' chybělo ' + gap(best) + '.');
    return out.join(' ');
  }
  function finish() {
    haptic('MEDIUM');
    finished = true;
    syncMode();
    el.toast.hidden = el.hud.hidden = true;
    lastRun = simT;
    const best = Board.ownBest().ms;
    const text = resultText(simT, best, Board.leader());
    if (!best || simT < best) Board.keepOwn(simT, splits);
    el.doneTitle.textContent = TRACK.name;
    el.finalTime.textContent = formatTime(simT, 2);
    el.result.textContent = text;
    const q = Board.qualifies(simT);
    showNameRow(q);
    el.rankLine.textContent = q ? 'Máte čas do tabulky. Zapište se.' : 'Do tabulky to tentokrát nestačí.';
    el.saveBtn.disabled = false;
    el.saveBtn.textContent = 'Uložit čas';
    if (!el.nameIn.value) el.nameIn.value = Board.lastName();
    renderBoard();
    el.done.hidden = false;
    el.done.querySelector('.card').scrollTop = 0;
    if (q && !hasTouch) setTimeout(function () { try { el.nameIn.focus(); } catch { /* bez fokusu */ } }, 50);
  }

  // Dokud se čas nezapíše, je hlavní tlačítko Uložit čas, potom Jet znovu.
  function showNameRow(on) {
    el.nameRow.hidden = !on;
    el.again.classList.toggle('plain', on);
  }
  function saveRun() {
    if (lastRun === null) return;
    el.saveBtn.disabled = true;
    el.nameIn.blur();
    const t = lastRun;
    lastRun = null;
    Board.submit(el.nameIn.value, t, splits.slice()).then(function (out) {
      showNameRow(false);
      el.rankLine.textContent = saveText(out);
      if (out.state === 'queued') waitingTs = out.ts;
      renderBoard();
      const own = out.rank && el.done.querySelectorAll('.board-list li')[out.rank - 1];
      if (own) { own.classList.add('mine'); own.scrollIntoView({ block: 'nearest' }); }
    });
  }
  function saveText(out) {
    if (out.state === 'queued') return 'Čas čeká na odeslání. Do sdílené tabulky se zapíše sám, jakmile to půjde.';
    if (out.state === 'rejected') return 'Tabulka tento čas nepřijala.';
    return out.rank ? 'Uloženo, jste ' + out.rank + '. v tabulce.' : 'Uloženo.';
  }
  // Čas z fronty dorazil na server až později.
  Board.onSettled(function (out) {
    if (waitingTs !== out.ts) return;
    waitingTs = 0;
    el.rankLine.textContent = saveText(out);
  });
  el.saveBtn.addEventListener('click', saveRun);
  el.nameIn.addEventListener('keydown', function (e) { if (e.key === 'Enter') saveRun(); });

  // Náraz: lampa se zhoupne, kamera se zatřese
  function onHit(o, speed) {
    hitLamp(o, speed);
    Sound.thud(Math.min(0.55, 0.08 + speed / 30));
    punch(Math.min(0.62, speed / 20), Math.min(0.7, speed / 16));
    if (speed > 7) hitstop = Math.max(hitstop, Math.min(0.06, 0.028 + speed / 500));
    const hx = o.type === 'circle' ? o.x : o.cx;
    const hz = o.type === 'circle' ? o.z : o.cz;
    Fx.burst(hx, heightAt(hx, hz) + 0.45, hz, speed);
    if (speed > 9) { haptic('HEAVY'); showToast('Náraz', 700); }
  }

  function stepOnce() {
    prev.x = veh.x; prev.z = veh.z; prev.th = veh.th;
    Physics.step(veh, inp, STEP, ENV);
    Physics.collide(veh, OBSTACLES, onHit);
    const B = WORLD_HALF - 6;
    if (Math.abs(veh.x) > B) { veh.x = Math.sign(veh.x) * B; veh.vx *= 0.2; }
    if (Math.abs(veh.z) > B) { veh.z = Math.sign(veh.z) * B; veh.vz *= 0.2; }
    if (veh.landV > 2.2) {
      punch(Math.min(0.5, veh.landV / 14), Math.min(0.45, veh.landV / 12));
      fovKick = Math.min(7, Math.max(fovKick, veh.landV * 0.55));
      squash = Math.max(0.9, Math.min(squash, 1 - veh.landV * 0.012));
      if (veh.landV > 5) hitstop = Math.max(hitstop, 0.04);
      Sound.thud(Math.min(0.5, 0.1 + veh.landV / 18));
    }
    simT += STEP;
    checkGates(prev.x, prev.z, veh.x, veh.z);
  }

  function interpolatePose(alpha) {
    pose.x = prev.x + (veh.x - prev.x) * alpha;
    pose.z = prev.z + (veh.z - prev.z) * alpha;
    pose.th = prev.th + (veh.th - prev.th) * alpha;
  }

  const wheelPos = new THREE.Vector3();
  // Skutečný povrch, po kterém kola jedou: vozovka leží 0,2 m a chodník 0,3 m nad výškovým polem terénu.
  let hintIdx = 0;
  function roadLateral(x, z) {
    const n = ROAD.length;
    let best = Infinity, bi = hintIdx;
    for (let pass = 0; pass < 2 && best > 9; pass++) {
      // druhá trať jede kus ulice dvakrát, hledá se proto jen mezi poslední projetou a příští bránou
      const from = NadNet && passed ? CHECKPOINTS[passed - 1].idx - 40 : 0;
      const to = NadNet && CHECKPOINTS[passed] ? CHECKPOINTS[passed].idx + 40 : n - 1;
      const lo = pass === 0 ? Math.max(0, hintIdx - 30) : Math.max(0, from);
      const hi = pass === 0 ? Math.min(n - 1, hintIdx + 30) : Math.min(n - 1, to);
      const stp = pass === 0 ? 1 : 3;
      for (let i = lo; i <= hi; i += stp) {
        const dx = x - ROAD[i].x, dz = z - ROAD[i].z;
        const d2 = dx * dx + dz * dz;
        if (d2 < best) { best = d2; bi = i; }
      }
    }
    hintIdx = bi;
    return Math.sqrt(best);
  }
  function surfaceAt(x, z) {
    const d = roadLateral(x, z);
    if (NadNet) return NadNet.surfaceAt(x, z);
    const i = hintIdx, n = ROAD.length;
    const p = ROAD[i];
    // výška osy vozovky v kolmém průmětu na úsečku mezi sousedními vzorky (příčný profil vozovky je rovný)
    const q = ROAD[Math.min(n - 1, i + 1)], r = ROAD[Math.max(0, i - 1)];
    let nx = q.x - r.x, nz = q.z - r.z;
    const nl = Math.hypot(nx, nz) || 1;
    nx /= nl; nz /= nl;
    const t = ((x - p.x) * nx + (z - p.z) * nz);
    const o = t > 0 ? q : r;
    const seg = Math.hypot(o.x - p.x, o.z - p.z) || 1;
    const yAxis = p.y + (o.y - p.y) * Math.min(1, Math.abs(t) / seg);
    const lift = 0.2 + 0.1 * smoothBand(3.35, 3.75, d);
    const w = 1 - smoothBand(5.55, 5.95, d);
    return heightAt(x, z) * (1 - w) + (yAxis + lift) * w;
  }
  function groundAt(lx, lz) {
    const fx = Math.sin(pose.th), fz = Math.cos(pose.th);
    return surfaceAt(pose.x + Math.cos(pose.th) * lx + fx * lz, pose.z - Math.sin(pose.th) * lx + fz * lz);
  }

  // Odpružení: karoserie sleduje terén přes pružinu s tlumením, kola kopírují povrch v rozsahu zdvihu
  const susp = { y: NaN, v: 0, px: 0, pz: 0 };
  const travel = [0, 0, 0, 0];
  let snapWheels = false;

  function updateVisuals(dt) {
    const A = carModel.axle, TW = A.track, soft = Physics.tuning.lean;
    const hFL = groundAt(TW, A.front), hFR = groundAt(-TW, A.front);
    const hRL = groundAt(TW, A.rear), hRR = groundAt(-TW, A.rear);
    const pitchGround = -Math.atan2((hFL + hFR) / 2 - (hRL + hRR) / 2, A.front - A.rear);
    const rollGround = Math.atan2((hFL + hRL) / 2 - (hFR + hRR) / 2, TW * 2);
    const k = 1 - Math.exp(-dt * 16);
    const dive = Math.max(-0.04, Math.min(0.05, -veh.ax * 0.005)) * soft;
    const lean = Math.max(-0.04, Math.min(0.04, veh.ay * 0.006)) * soft;
    const pitchT = veh.air > 0.04 ? -Math.atan2(veh.vy, Math.max(6, veh.u)) * 0.8 : pitchGround + dive;
    vis.pitch += (pitchT - vis.pitch) * k;
    vis.roll += (rollGround + lean - vis.roll) * k;

    // výška karoserie: tlumená pružina (kritické tlumení ~ 0,85), po teleportu se přichytí
    const target = (hFL + hFR + hRL + hRR) / 4 + 0.015 - carModel.drop;   // závodní podvozek je snížený
    const jumped = Math.hypot(pose.x - susp.px, pose.z - susp.pz) > 3;
    susp.px = pose.x; susp.pz = pose.z;
    if (isNaN(susp.y) || jumped || Math.abs(target - susp.y) > 1.2) { susp.y = target; susp.v = 0; for (let ti = 0; ti < 4; ti++) travel[ti] = 0; snapWheels = true; }
    Physics.settle(susp, target, dt);
    carModel.root.position.set(pose.x, susp.y, pose.z);
    carModel.root.rotation.set(vis.pitch, pose.th, vis.roll);
    carModel.root.updateMatrixWorld(true);
    // každé kolo drží povrch: zdvih -0,12 (propad) až +0,11 (stlačení, součástí je statické snížení); co nezvládne zdvih, doplní zvednutí karoserie
    let lift = 0, maxNeed = -1e9;
    const flying = veh.air > 0.05;
    for (let wi = 0; wi < carModel.wheels.length; wi++) {
      const w = carModel.wheels[wi];
      w.pivot.position.y = A.radius;
      w.pivot.updateMatrixWorld(true);
      w.pivot.getWorldPosition(wheelPos);
      const need = surfaceAt(wheelPos.x, wheelPos.z) + 0.006 - (wheelPos.y - A.radius);
      maxNeed = Math.max(maxNeed, need);
      let want = flying ? -0.08 : need;
      if (need > 0.11 && !flying) lift = Math.max(lift, need - 0.11);
      want = Math.max(-0.12, Math.min(0.11, want));
      if (snapWheels) travel[wi] = want; else travel[wi] += (want - travel[wi]) * (1 - Math.exp(-Math.min(dt, 0.05) * 40));
      w.pivot.position.y = A.radius + travel[wi];
    }
    snapWheels = false;
    const drop = flying ? 0 : Math.max(-0.5, Math.min(0, maxNeed + 0.12));
    carModel.root.position.y += lift + drop + veh.air;
    carModel.wheels.forEach(function (w) {
      w.spin.rotation.x = w.front ? veh.spinF : veh.spinR;
      if (w.front) w.pivot.rotation.y = veh.delta;
    });
    squash += (1 - squash) * (1 - Math.exp(-Math.min(dt, 0.05) * 14));
    carModel.root.scale.set(1, squash, 1);
    contact.scale.set(carModel.shadow[0], carModel.shadow[1], 1);
    contact.position.set(pose.x, surfaceAt(pose.x, pose.z) + 0.04, pose.z);
    contact.quaternion.copy(carModel.root.quaternion).multiply(FLAT);
    contact.material.opacity = veh.air > 0.35 ? 0.15 : 0.62;
    contact.visible = veh.air < 1.4;

    const brakeOn = (inp.brake && veh.u > 0.3) || inp.hand;
    if (brakeOn !== lastBrake) {
      lastBrake = brakeOn;
      carModel.tailMats.forEach(function (m) { m.emissive.setHex(brakeOn ? 0xff2a1a : 0x3a0606); });
    }
    const reverseOn = !!veh.reverse;
    if (reverseOn !== lastReverse) {
      lastReverse = reverseOn;
      carModel.reverseMat.emissiveIntensity = reverseOn ? 2.4 : 0.35;
    }
  }

  let fov = 60;   // na displej se přepočte až v updateCamera
  const camTarget = new THREE.Vector3();
  const camLook = new THREE.Vector3();

  // Kabina se v pohledu zevnitř nenaklání s karoserií, ale míří na viditelný okraj silnice před autem.
  // Jinak by před hřebenem mířila do nebe a palubní deska by zakryla cestu za ním.
  const cabQuat = new THREE.Quaternion();
  const cabTilt = new THREE.Euler();
  let cabPitch = NaN;   // sklon kabiny ve světě, kladný = dolů
  function roadEdgePitch(eye) {
    const fx = Math.sin(pose.th), fz = Math.cos(pose.th);
    const near = ROAD[hintIdx];
    const q = ROAD[Math.min(ROAD.length - 1, hintIdx + 1)], r = ROAD[Math.max(0, hintIdx - 1)];
    // mimo silnici, napříč a v protisměru se bere terén přímo před autem
    const along = Math.hypot(near.x - eye.x, near.z - eye.z) < 7 && (q.x - r.x) * fx + (q.z - r.z) * fz > 1;
    let top = -Math.PI / 2;
    for (let d = 6; d <= 45; d += 3) {
      const p = along ? ROAD[Math.min(ROAD.length - 1, hintIdx + d)] : null;
      const x = p ? p.x : eye.x + fx * d, z = p ? p.z : eye.z + fz * d;
      const dist = Math.max(4, Math.hypot(x - eye.x, z - eye.z));
      top = Math.max(top, Math.atan2(heightAt(x, z) + 0.2 - eye.y, dist));
    }
    return -top;
  }
  function levelCabin(dt) {
    cockpit.update(dt, veh, inp, pose, carModel.root.quaternion, SUN_DIR, cabinLight);
    carModel.root.updateMatrixWorld(true);
    carModel.root.localToWorld(camTarget.copy(cockpit.eye));
    const want = roadEdgePitch(camTarget);
    if (isNaN(cabPitch)) cabPitch = want;
    cabPitch += (want - cabPitch) * (1 - Math.exp(-dt * 8));
    cabPitch = Math.max(vis.pitch - 0.1, Math.min(vis.pitch + 0.3, cabPitch));
    // interiér má vlastní scénu, takže se s ním natáčí jen kamera světa (otáčí se kolem očí řidiče)
    cabQuat.setFromEuler(cabTilt.set(cabPitch - vis.pitch, 0, 0)).premultiply(carModel.root.quaternion);
  }
  // Hlavní menu: auto stojí na hezkém místě trati (TRACK.show), na start se přesune až s jízdou. Kamera pomalu přejíždí před autem a drží ho uprostřed volného pole vedle nabídek.
  const MENU_FOV = 30, SHOW = TRACK.show;
  let menuT = 0;
  function menuCamera(dt) {
    const f = frame.getBoundingClientRect(), s = el.stage.getBoundingClientRect(), W = f.width, H = f.height;
    if (!W || !H) return;
    if (!reduceMotion) menuT += dt;
    const room = Math.min(s.width / view.frame[0], s.height / view.frame[1]);   // bodů na metr, aby se auto vešlo celé
    const dist = Math.max(6.5, Math.min(17 * view.frame[0] / VIEW.frame[0], H / (2 * Math.tan(MENU_FOV * Math.PI / 360) * Math.max(room, 1))));
    const a = pose.th + SHOW.angle + 0.16 * Math.sin(menuT * 0.2), py = carModel.root.position.y;
    camera.position.set(pose.x + Math.sin(a) * dist, 0, pose.z + Math.cos(a) * dist);
    camera.position.y = Math.max(py + 0.9 + dist * 0.07, heightAt(camera.position.x, camera.position.z) + 0.7);
    camera.lookAt(camLook.set(pose.x, py + view.look, pose.z));
    camera.fov = MENU_FOV;
    camera.setViewOffset(W, H, f.left + W / 2 - s.left - s.width / 2, f.top + H / 2 - s.top - s.height / 2, W, H);
  }
  function updateCamera(dt) {
    const px = pose.x, pz = pose.z, py = carModel.root.position.y;
    const speedFov = Math.min(18, veh.speed * 0.22 + Math.max(0, veh.speed - 30) * 0.22);
    fovKick *= Math.exp(-dt * 5);
    const kick = (inp.gas && racing ? 2.4 : 0) + fovKick;
    if (!started) menuCamera(dt);
    else if (inCabin()) {
      levelCabin(dt);
      camera.position.copy(camTarget);
      camera.quaternion.copy(cabQuat).multiply(cockpit.look);
      fov = 62 + speedFov * 0.35 + kick * 0.6;
      camInitialized = false;
    } else {
      cabPitch = NaN;
      let dyaw = pose.th - camYaw;
      dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw));
      camYaw += dyaw * (1 - Math.exp(-dt * 4.5));
      const fx = Math.sin(camYaw), fz = Math.cos(camYaw);
      const D = camMode === 0 ? view.back : 16;
      const H = camMode === 0 ? view.up : 6.5;
      camTarget.set(px - fx * D, py + H, pz - fz * D);
      const floor = heightAt(camTarget.x, camTarget.z) + 1.5;
      if (camTarget.y < floor) camTarget.y = floor;
      if (!camInitialized) { camera.position.copy(camTarget); camInitialized = true; }
      camera.position.lerp(camTarget, 1 - Math.exp(-dt * 7 * Math.max(1, veh.speed / 34)));   // při vyšší rychlosti nezůstává pozadu
      camLook.set(px + fx * 4, py + 1.1, pz + fz * 4);
      camera.lookAt(camLook);
      fov += ((60 + speedFov + kick) - fov) * (1 - Math.exp(-dt * 3));
    }
    START.makeWay(camera.position);
    if (started) camera.fov = Quality.fitFov(fov, camera.aspect, camMode === 2 ? 62 : 50);
    trauma = Math.max(0, trauma - 1.35 * dt);
    shakeTime += dt;
    const sh = trauma * trauma;
    if (sh > 0.0008) {
      const f = shakeTime * 32;
      camera.position.x += 0.28 * sh * noise1(f, 1);
      camera.position.y += 0.16 * sh * noise1(f, 2);
      camera.rotation.z += 0.035 * sh * noise1(f, 3);
    }
    if (impactT > 0) {
      impactT = Math.max(0, impactT - dt * 2.4);
      el.hitwash.style.opacity = String(impactT);
    } else if (el.hitwash.style.opacity !== '0') el.hitwash.style.opacity = '0';
    const pace = (!reduceMotion && started && !finished) ? Math.max(0, Math.min(1, (veh.speed - 12) / 18)) : 0;
    el.pace.style.opacity = pace > 0.02 ? pace.toFixed(3) : '0';
    camera.updateProjectionMatrix();
    sun.position.set(px + SUN_DIR.x * 200, SUN_DIR.y * 200, pz + SUN_DIR.z * 200);
    sun.target.position.set(px, 0, pz);
  }

  let hudAcc = 0;
  function updateHud(dt) {
    hudAcc += dt;
    if (hudAcc < 0.08) return;
    hudAcc = 0;
    el.spd.textContent = String(Math.max(0, Math.round(veh.speed * 3.6)));
    const g = veh.reverse ? 'R' : String(veh.gear);
    if (g !== shownGear) {
      if (shownGear && racing) {
        el.gear.classList.add('shift');
        fovKick = Math.min(5, fovKick + 1.8);
        clearTimeout(gearTimer);
        gearTimer = setTimeout(function () { el.gear.classList.remove('shift'); }, 180);
      }
      shownGear = g;
      el.gear.textContent = g;
    }
    const slipN = Math.max(inp.hand && veh.speed > 6 ? 0.5 : 0, Math.min(1, (Math.abs(veh.vl) - 1.1) / 5.2));
    el.slip.style.transform = 'scaleX(' + slipN + ')';
    el.cluster.classList.toggle('sliding', slipN > 0.42);
    if (ROAD.length > 1) el.route.style.width = Math.max(0, Math.min(100, hintIdx / (ROAD.length - 1) * 100)) + '%';
    const gate = CHECKPOINTS[passed];
    const lateral = roadDistAt(pose.x, pose.z);
    const offRoad = lateral > 6.2;
    const shoulder = lateral > 3.7 && !offRoad;
    const live = started && !finished;
    el.cluster.classList.toggle('offroad', offRoad && live);
    el.cluster.classList.toggle('shoulder', shoulder && live);
    el.surface.hidden = !(live && (offRoad || shoulder));
    el.surface.textContent = offRoad ? 'Mimo silnici' : 'Krajnice';
    el.surface.classList.toggle('deep', offRoad);
    if (live && (gate || offRoad || shoulder)) {
      let gx, gz;
      if (offRoad || shoulder) {
        const j = Math.min(ROAD.length - 1, hintIdx + 12);
        gx = ROAD[j].x;
        gz = ROAD[j].z;
      } else {
        gx = gate.x;
        gz = gate.z;
      }
      const dx = gx - pose.x;
      const dz = gz - pose.z;
      const dist = Math.hypot(dx, dz);
      let rel = Math.atan2(dx, dz) - pose.th;
      rel = Math.atan2(Math.sin(rel), Math.cos(rel));
      el.guideArrow.style.transform = 'rotate(' + (rel * 180 / Math.PI) + 'deg)';
      el.guideM.textContent = (dist < 10 ? dist.toFixed(0) : String(Math.round(dist))) + ' m';
      el.guide.hidden = false;
    } else el.guide.hidden = true;
    let bendAng = 0;
    let bendAt = 0;
    // rychlý vůz potřebuje vědět o zatáčce dřív: kolik vzorků trati zabere dobrzdění na 50 km/h
    const needs = NadNet ? Math.max(0, (veh.speed * veh.speed - 190) / (2 * Physics.tuning.brake) / 1.09 - 14) : 0, brakeNow = veh.speed > 16;
    if (racing && !finished) { const b = bendAhead(hintIdx, 34 + needs); bendAng = b.angle; bendAt = b.at; }
    if (Math.abs(bendAng) > 0.5) {
      const left = bendAng < 0;
      el.bendArrow.style.transform = 'rotate(' + (left ? -90 : 90) + 'deg)';
      el.bendTxt.textContent = brakeNow && bendAt < 22 + needs ? 'Brzdi' : (left ? 'Vlevo' : 'Vpravo');
      el.bend.classList.toggle('hard', Math.abs(bendAng) > 0.85 || (brakeNow && bendAt < 22 + needs));
      el.bend.hidden = false;
    } else el.bend.hidden = true;
    el.rev.style.width = Math.min(100, Math.max(0, (veh.rpm - 900) / (Physics.SPEC.redline - 900) * 100)) + '%';
    el.rev.classList.toggle('hot', veh.rpm > Physics.SPEC.redline - 600);
    el.time.textContent = formatTime(simT);
  }

  function resize() {
    const w = Math.max(1, frame.clientWidth);
    const h = Math.max(1, frame.clientHeight);
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    if (started) camera.fov = Quality.fitFov(fov, camera.aspect, camMode === 2 ? 62 : 50);
    camera.updateProjectionMatrix();
    redraw = 2;
    if (!el.toast.hidden) placeToast();
  }
  function setQuality(q) {
    if (q === quality) return;
    quality = q;
    renderer.setPixelRatio(q);
    resize();
    try { localStorage.setItem('zlin-js-quality', q.toFixed(2)); } catch { /* bez úložiště */ }
  }
  function onResize() {
    onTurn();
    resize();
    setQuality(governor.setMax(qualityCeiling()));
  }

  if ('ResizeObserver' in window) new ResizeObserver(onResize).observe(frame);
  window.addEventListener('resize', onResize);
  resize();

  // Odpočet: tma, červená (3), červená (2), červená a žlutá (1), zelená
  const SEQ = [
    { t: 0.0, stage: 0, text: 'START', big: '', f: 0 },
    { t: 0.8, stage: 1, text: '  3  ', big: '3', f: 520 },
    { t: 1.8, stage: 1, text: '  2  ', big: '2', f: 520 },
    { t: 2.8, stage: 2, text: '  1  ', big: '1', f: 520 },
    { t: 3.8, stage: 3, text: ' JEĎ! ', big: 'JEĎ!', f: 880 }
  ];
  let seqIdx = -1;
  function runCountdown(dt) {
    countdown += dt;
    let idx = 0;
    for (let i = 0; i < SEQ.length; i++) if (countdown >= SEQ[i].t) idx = i;
    if (idx !== seqIdx) {
      seqIdx = idx;
      const s = SEQ[idx];
      START.setStage(s.stage, s.text);
      if (s.big) showCount(s.big, s.stage === 3 ? 1100 : 900, s.stage === 3);
      if (s.f) beep(s.f, s.stage === 3 ? 0.55 : 0.18, 0.07);
      if (s.stage === 3) { haptic('LIGHT'); racing = true; acc = 0; simT = 0; }
    }
  }

  startPose(SHOW.at);
  START.setStage(0, 'START');
  el.cp.textContent = '0 / ' + CP_N;
  interpolatePose(1);
  updateVisuals(0);
  updateCamera(1);
  Board.init();
  showCar();
  setLoading(false);

  if (location.hash === '#debug') {
    window.__g = { scene: scene, camera: camera, renderer: renderer, veh: veh, THREE: THREE, ROAD: ROAD, CHECKPOINTS: CHECKPOINTS, OBSTACLES: OBSTACLES, get carModel() { return carModel; }, START: START, Board: Board, inp: inp, keys: keys, get cockpit() { return cockpit; }, useCar: function (id) { document.querySelector('[data-car=' + id + ']').click(); buildCockpit(); }, draw: drawFrame,
      place: function (idx) { const a = ROAD[idx - 1], b = ROAD[idx + 1]; Physics.resetVehicle(veh, ROAD[idx].x, ROAD[idx].z, Math.atan2(b.x - a.x, b.z - a.z)); prev.x = veh.x; prev.z = veh.z; camYaw = veh.th; camInitialized = false; started = true; racing = true; },
      weather: function () { return Weather.id(); },
      time: function () { return Weather.timeId(); },
      setWeather: function (id) { Weather.apply(id); },
      setTime: function (id) { Weather.apply(null, id); },
      pause: pause, resume: resume, toast: showToast, quality: function () { return quality; },
      state: function () { return { paused: paused, started: started, racing: racing, finished: finished, passed: passed, simT: simT, lights: seqIdx }; },
      show: function (at, angle) { SHOW.at = at; SHOW.angle = angle; startPose(at); menuT = 0; },
      step: function (n) { for (let i = 0; i < n; i++) stepOnce(); } };
  }

  // Pohled z kabiny má dva průchody: svět a přes něj interiér se smazanou hloubkou, takže ho nic neořezává.
  function drawFrame() {
    if (inCabin() && mirrorRT && mirrorTick++ % 3 === 0) {
      mirrorCam.position.fromArray(view.mirror).applyQuaternion(carModel.root.quaternion).add(carModel.root.position);
      mirrorCam.quaternion.copy(carModel.root.quaternion).multiply(mirrorTurn);
      renderer.shadowMap.autoUpdate = false;
      Weather.mirrorFog(true);
      renderer.setRenderTarget(mirrorRT);
      renderer.render(scene, mirrorCam);
      renderer.setRenderTarget(null);
      Weather.mirrorFog(false);
      renderer.shadowMap.autoUpdate = true;
    }
    renderer.render(scene, camera);
    if (!inCabin()) return;
    cockpit.camera.fov = camera.fov;
    cockpit.camera.aspect = camera.aspect;
    cockpit.camera.updateProjectionMatrix();
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(cockpit.scene, cockpit.camera);
    renderer.autoClear = true;
  }

  let last = performance.now();
  let shellShown = false;
  function frameLoop(now) {
    const frameMs = Math.max(0, now - last);
    const dt = Math.min(0.05, frameMs / 1000);
    last = now;
    if (paused || glLost) {
      // zastavený obraz se kreslí jen po změně velikosti nebo pohledu
      if (redraw > 0 && !glLost) { redraw--; updateVisuals(0); updateCamera(0.016); drawFrame(); }
      requestAnimationFrame(frameLoop);
      return;
    }
    readInput();
    missCool -= dt;
    let alpha = 1;
    if (started && !finished) {
      if (!racing) {
        runCountdown(dt);
        if (!racing) { Physics.hold(veh, inp, dt); prev.x = veh.x; prev.z = veh.z; prev.th = veh.th; }
      }
      if (resumeT > 0) waitToResume(dt);
      else if (racing) {
        if (hitstop > 0) hitstop -= dt;
        const simDt = hitstop > 0 ? dt * 0.08 : dt;
        acc += simDt;
        let n = 0;
        while (acc >= STEP && n < 40 && !finished) { stepOnce(); acc -= STEP; n++; }
        if (n >= 40) acc = 0;
        alpha = finished ? 1 : Math.min(1, acc / STEP);
      }
    } else if (finished) {
      // po dojezdu auto dobrzdí samo
      Physics.step(veh, { left: false, right: false, gas: false, brake: veh.u > 0.8, hand: false, axis: 0 }, Math.min(dt, 0.02), ENV);
      if (NadNet && veh.speed > 1.2) { const k = Math.max(0, 1 - 14 * dt / veh.speed); veh.vx *= k; veh.vz *= k; }   // za cílem je slepý konec ulice, dojezd musí být kratší
      if (veh.speed < 1.2) { veh.vx *= 0.8; veh.vz *= 0.8; }
      Physics.collide(veh, OBSTACLES, null);
      prev.x = veh.x; prev.z = veh.z; prev.th = veh.th;
    }
    interpolatePose(alpha);
    updateVisuals(dt);
    Fx.update(dt, carModel, veh, inp, pose, surfaceAt, roadDistAt(pose.x, pose.z) < 5.6, started && !finished);
    updateLamps(dt);
    if (riding() && resumeT <= 0) {
      const lateral = roadDistAt(veh.x, veh.z);
      const edge = lateral <= 3.6 ? 0 : lateral >= 6.4 ? 1 : (lateral - 3.6) / 2.8;
      Sound.update(veh, inp, dt, lateral < 5.6, edge, inCabin());
    } else Sound.silence();
    updateCamera(dt);
    Weather.update(dt, camera);
    showNear(camera);
    updateHud(dt);
    setQuality(governor.feed(frameMs));
    drawFrame();
    if (!shellShown && window.ZLIN_SHELL) { shellShown = true; window.ZLIN_SHELL.ready(); }
    requestAnimationFrame(frameLoop);
  }
  requestAnimationFrame(frameLoop);
})();
