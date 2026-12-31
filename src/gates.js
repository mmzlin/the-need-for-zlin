// Brány kontrolních bodů (je nutné opravdu projet mezi sloupy) a startovní semafor s LED tabulí.

function drawGateBanner(canvas, label, passed, finish) {
  const g = canvas.getContext('2d');
  const w = canvas.width;
  const h = canvas.height;
  g.clearRect(0, 0, w, h);
  g.fillStyle = passed ? '#2f8f4e' : (finish ? '#17191c' : '#d6532c');
  g.fillRect(0, 0, w, h);
  if (finish && !passed) {
    for (let i = 0; i < 16; i++) {
      for (let j = 0; j < 3; j++) {
        g.fillStyle = (i + j) % 2 ? '#f2f2f2' : '#17191c';
        g.fillRect(i * (w / 16), j * 12, w / 16, 12);
      }
    }
  }
  g.fillStyle = 'rgba(255,255,255,0.92)';
  g.fillRect(6, finish && !passed ? 40 : 6, w - 12, 3);
  g.fillStyle = '#ffffff';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.font = 'bold 54px Arial, Helvetica, sans-serif';
  g.fillText(passed ? '✓ ' + label : label, w / 2, h / 2 + (finish && !passed ? 18 : 4));
}

function buildGates(scene) {
  const n = ROAD_CORE_N;
  const base = ROAD_SHIFT;
  const idxs = NadNet ? NadNet.gates : [base + Math.floor(n * 0.15), base + Math.floor(n * 0.31), base + Math.floor(n * 0.47), base + Math.floor(n * 0.63), base + Math.floor(n * 0.8), base + n - 58];
  const post = new THREE.MeshPhongMaterial({ color: 0xe8e4d8, shininess: 40 });
  const beamMat = new THREE.MeshPhongMaterial({ color: 0x2b2e33, shininess: 30 });
  idxs.forEach(function (idx, k) {
    const f = roadFrame(idx);
    const finish = k === idxs.length - 1;
    const side = NadNet ? NadNet.gateSide(idx) : 4.6;   // na široké Okružní stojí sloupy dál od sebe
    const label = finish ? 'CÍL' : String(k + 1);
    const grp = new THREE.Group();
    grp.position.set(f.x, f.y, f.z);
    grp.rotation.y = f.yaw + Math.PI;
    [-1, 1].forEach(function (s) {
      const px = f.x + f.px * s * side;
      const pz = f.z + f.pz * s * side;
      const py = heightAt(px, pz) - f.y;
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 6.2, 10), post);
      p.position.set(s * side * -1, py + 3.1, 0);
      p.castShadow = true;
      grp.add(p);
      OBSTACLES.push({ type: 'circle', x: px, z: pz, r: 0.24 });
    });
    const beam = new THREE.Mesh(new THREE.BoxGeometry(side * 2 + 0.6, 0.45, 0.45), beamMat);
    beam.position.set(0, 6.1, 0);
    beam.castShadow = true;
    grp.add(beam);
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 80;
    drawGateBanner(canvas, label, false, finish);
    const tex = new THREE.CanvasTexture(canvas);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    const banner = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 1.2), new THREE.MeshBasicMaterial({ map: tex, side: NadNet ? THREE.FrontSide : THREE.DoubleSide }));
    banner.position.set(0, 5.1, 0.05);
    grp.add(banner);
    if (NadNet) {   // ulicí se jede i zpátky, z rubu proto není zrcadlový nápis
      const back = new THREE.Mesh(new THREE.PlaneGeometry(3.8, 1.2), beamMat);
      back.position.set(0, 5.1, 0.04); back.rotation.y = Math.PI;
      grp.add(back);
    }
    scene.add(grp);
    CHECKPOINTS.push({
      idx: idx, x: f.x, y: f.y, z: f.z, tx: f.tx, tz: f.tz, rx: f.px, rz: f.pz, half: side - 0.7,
      label: label, finish: finish, canvas: canvas, tex: tex
    });
  });
}

function setGatePassed(c, passed) {
  drawGateBanner(c.canvas, c.label, passed, c.finish);
  c.tex.needsUpdate = true;
}

// Test průjezdu: úsečka pohybu středu auta v jednom kroku protne rovinu brány shora (ve směru jízdy)
// a průsečík leží mezi sloupy (c.half je polovina průjezdné šířky). Vrací 'pass', 'miss' (projeto mimo brány) nebo null.
function crossedGate(c, x0, z0, x1, z1) {
  const s0 = (x0 - c.x) * c.tx + (z0 - c.z) * c.tz;
  const s1 = (x1 - c.x) * c.tx + (z1 - c.z) * c.tz;
  if (!(s0 < 0 && s1 >= 0)) return null;
  const t = s0 / (s0 - s1);
  const px = x0 + (x1 - x0) * t;
  const pz = z0 + (z1 - z0) * t;
  const lat = (px - c.x) * c.rx + (pz - c.z) * c.rz;
  return Math.abs(lat) <= c.half ? 'pass' : 'miss';
}

// Startovní semafor: portál s dvěma signálními hlavicemi (zadní deska, stínítka, záře) a LED tabulí s odpočtem.
function buildStartGantry(scene) {
  const idx = 23 + ROAD_SHIFT;
  const f = roadFrame(idx);
  const checkerTex = canvasTexture(64, 16, function (g) {
    for (let r = 0; r < 2; r++) {
      for (let i = 0; i < 8; i++) {
        g.fillStyle = (i + r) % 2 ? '#141414' : '#f2f2f2';
        g.fillRect(i * 8, r * 8, 8, 8);
      }
    }
  }, 1, 1);
  const line = makeRibbonRange(idx, idx + 2, -3.5, 3.5, 0.28, new THREE.MeshLambertMaterial({ map: checkerTex, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }), 2.2);
  scene.add(line);

  const concrete = new THREE.MeshPhongMaterial({ color: 0x9d988f, shininess: 20 });
  const dark = new THREE.MeshPhongMaterial({ color: 0x24272c, shininess: 40 });
  const white = new THREE.MeshLambertMaterial({ color: 0xf2f2f0 });

  [-1, 1].forEach(function (s) {
    const x = f.x + f.px * 4.9 * s;
    const z = f.z + f.pz * 4.9 * s;
    const y = heightAt(x, z);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.24, 7, 10), concrete);
    p.position.set(x, y + 3.5, z);
    p.castShadow = true;
    scene.add(p);
    OBSTACLES.push({ type: 'circle', x: x, z: z, r: 0.24 });
  });
  const beam = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.55, 0.55), dark);
  beam.rotation.y = f.yaw;
  beam.position.set(f.x, f.y + 6.7, f.z);
  beam.castShadow = true;
  scene.add(beam);

  const ON = { red: 0xff3a2a, yellow: 0xffc40a, green: 0x37ff62 };
  const OFF = { red: 0x2e0d09, yellow: 0x2b2407, green: 0x082a10 };
  const lens = {};
  const glow = {};
  ['red', 'yellow', 'green'].forEach(function (k) {
    lens[k] = new THREE.MeshBasicMaterial({ color: OFF[k] });
    glow[k] = new THREE.SpriteMaterial({ map: makeGlowTexture(), color: ON[k], transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 });
  });

  function addHead(lateral) {
    const grp = new THREE.Group();
    grp.position.set(f.x + f.px * lateral, f.y + 4.3, f.z + f.pz * lateral);
    grp.rotation.y = f.yaw + Math.PI;
    const border = new THREE.Mesh(new THREE.BoxGeometry(1.62, 4.0, 0.08), white);
    border.position.z = -0.08;
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.5, 3.88, 0.12), dark);
    back.position.z = 0;
    grp.add(border, back);
    [['red', 1.25], ['yellow', 0], ['green', -1.25]].forEach(function (it) {
      const l = new THREE.Mesh(new THREE.CircleGeometry(0.4, 24), lens[it[0]]);
      l.position.set(0, it[1], 0.08);
      grp.add(l);
      const visor = new THREE.Mesh(new THREE.CylinderGeometry(0.47, 0.47, 0.42, 20, 1, true), new THREE.MeshLambertMaterial({ color: 0x15171a, side: THREE.DoubleSide }));
      visor.rotation.x = Math.PI / 2;
      visor.position.set(0, it[1], 0.26);
      grp.add(visor);
      const s = new THREE.Sprite(glow[it[0]]);
      s.scale.set(1.35, 1.35, 1);
      s.position.set(0, it[1], 0.55);
      grp.add(s);
    });
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.5, 0.12), dark);
    arm.position.set(0, 2.2, -0.05);
    grp.add(arm);
    scene.add(grp);
  }
  addHead(-2.9);
  addHead(2.9);

  // LED tabule uprostřed
  const ledCanvas = document.createElement('canvas');
  ledCanvas.width = 256;
  ledCanvas.height = 96;
  const ledTex = new THREE.CanvasTexture(ledCanvas);
  ledTex.encoding = THREE.sRGBEncoding;
  function drawLed(text, color) {
    const g = ledCanvas.getContext('2d');
    g.fillStyle = '#050607';
    g.fillRect(0, 0, 256, 96);
    g.fillStyle = color;
    g.font = 'bold 66px "Courier New", monospace';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.shadowColor = color;
    g.shadowBlur = 14;
    g.fillText(text, 128, 52);
    g.shadowBlur = 0;
    ledTex.needsUpdate = true;
  }
  drawLed('START', '#ff9a1a');
  const boardGrp = new THREE.Group();
  boardGrp.position.set(f.x, f.y + 5.2, f.z);
  boardGrp.rotation.y = f.yaw + Math.PI;
  const frame = new THREE.Mesh(new THREE.BoxGeometry(3.7, 1.45, 0.25), dark);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(3.5, 1.3), new THREE.MeshBasicMaterial({ map: ledTex }));
  face.position.z = 0.13;
  boardGrp.add(frame, face);
  scene.add(boardGrp);

  // stage: 0 zhasnuto, 1 červená, 2 červená+žlutá, 3 zelená
  function setStage(stage, text) {
    const on = { red: stage === 1 || stage === 2, yellow: stage === 2, green: stage === 3 };
    ['red', 'yellow', 'green'].forEach(function (k) {
      lens[k].color.setHex(on[k] ? ON[k] : OFF[k]);
      glow[k].opacity = on[k] ? 0.42 : 0;
    });
    const col = stage === 3 ? '#37ff62' : stage === 0 ? '#ff9a1a' : '#ff3a2a';
    drawLed(text, col);
  }
  setStage(0, 'START');
  // Kamera za vozem projíždí ve výšce tabule. Než k ní dojede, tabule se vysune nahoru, ať na okamžik nezakryje cestu.
  function makeWay(cam) {
    const d = Math.hypot(cam.x - f.x, cam.z - f.z), t = cam.y > f.y + 2.6 ? Math.max(0, Math.min(1, (14 - d) / 7)) : 0;
    boardGrp.position.y = f.y + 5.2 + 3.4 * t * t * (3 - 2 * t);
  }
  return { setStage: setStage, makeWay: makeWay, board: boardGrp };
}
