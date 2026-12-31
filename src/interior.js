// Kokpit pro pohled z kabiny. Je to samostatná scéna v souřadnicích vozu (+z dopředu, +x vlevo, y nahoru), kterou hra
// vykreslí přes svět až po vymazání hloubky: nic se neořezává a interiér sedí v obraze i v kopci nebo při skoku.
// Sloupky, střecha a kapota jsou tytéž plochy jako zvenku (CarBody), takže tvar uvnitř odpovídá karoserii.
// Společné díly všech kabin (stěrače a déšť, rukavice, mapa, zrcátko, pohyb za jízdy) jsou v Interior.kit, další kabiny v broukin.js a dodavkain.js.
const Interior = (function () {
  const EYE = [0.36, 1.20, -0.34], PITCH = -0.155, DX = 0.36;

  function noiseTex(base, spread, rep) {   // jemné zrno kůže a plastu
    return Kit.canvasTex(128, 128, function (g) {
      const im = g.createImageData(128, 128);
      let s = 11;
      for (let i = 0; i < 128 * 128; i++) {
        s = s * 16807 % 2147483647;
        const v = (s / 2147483647 - 0.5) * spread;
        im.data[i * 4] = base[0] + v; im.data[i * 4 + 1] = base[1] + v; im.data[i * 4 + 2] = base[2] + v; im.data[i * 4 + 3] = 255;
      }
      g.putImageData(im, 0, 0);
    }, rep, rep);
  }

  function speedMax() { return Physics.tuning.top > 34 ? 220 : 140; }   // rozsah tachometru podle naladění vozu
  function dialTex(kind) {
    const SPEED_MAX = speedMax();
    return Kit.canvasTex(512, 512, function (g) {
      const c = 256, A0 = 225 * Math.PI / 180, SW = 270 * Math.PI / 180, max = kind === 'speed' ? SPEED_MAX : 8, red = 6.8;
      const ang = function (v) { return A0 - v / max * SW; };
      const f = g.createRadialGradient(c, c, 40, c, c, 256);
      f.addColorStop(0, '#16181b'); f.addColorStop(0.8, '#0a0b0c'); f.addColorStop(1, '#050506');
      g.fillStyle = f; g.fillRect(0, 0, 512, 512);
      if (kind === 'tach') { g.strokeStyle = '#d8171c'; g.lineWidth = 20; g.beginPath(); g.arc(c, c, 218, -ang(red), -ang(8)); g.stroke(); }
      g.strokeStyle = 'rgba(255,255,255,0.35)'; g.lineWidth = 3; g.beginPath(); g.arc(c, c, 232, -A0, -A0 + SW); g.stroke();
      const major = kind === 'speed' ? 20 : 1, n = kind === 'speed' ? SPEED_MAX / 5 : 40;
      for (let i = 0; i <= n; i++) {
        const v = max * i / n, m = Math.abs(v / major - Math.round(v / major)) < 1e-6, half = kind === 'speed' ? i % 2 === 0 : i * 2 % 5 === 0 && !m;
        const a = ang(v), x = Math.cos(a), y = -Math.sin(a), hot = kind === 'tach' && v >= red - 1e-6;
        g.strokeStyle = hot ? '#ffb0a8' : '#f4f3ee'; g.lineWidth = m ? 9 : 4;
        g.beginPath(); g.moveTo(c + x * 230, c + y * 230); g.lineTo(c + x * (m ? 194 : half ? 204 : 213), c + y * (m ? 194 : half ? 204 : 213)); g.stroke();
        if (m) {
          g.fillStyle = hot ? '#ff5a4a' : '#f4f3ee'; g.font = 'bold ' + (kind === 'speed' ? (SPEED_MAX > 140 ? 34 : 44) : 56) + 'px Arial, Helvetica, sans-serif';
          g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(String(Math.round(v)), c + x * 152, c + y * 152);
        }
      }
      g.fillStyle = '#ff9a3c'; g.font = 'bold 30px Arial, Helvetica, sans-serif'; g.textAlign = 'center';
      g.fillText(kind === 'speed' ? 'km/h' : '×1000/min', c, c + 118);
    });
  }

  // navigace: skutečný půdorys trasy z ROAD; vrací i převod do souřadnic displeje
  const SCREEN = { bg: ['#13283a', '#0a1620'], grid: 'rgba(120,170,200,0.10)', path: ['#06101a', '#ff7a3d', '#ffd0b0'], head: '#08131c', title: '#ffffff', sub: '#7fb4d0' };
  function navMap(road, look) {
    const L = look || SCREEN;
    const W = 512, H = 320, pad = 34, top = 58;
    let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
    road.forEach(function (p) { x0 = Math.min(x0, p.x); x1 = Math.max(x1, p.x); z0 = Math.min(z0, p.z); z1 = Math.max(z1, p.z); });
    const rot = (z1 - z0) > (x1 - x0), a = rot ? z1 - z0 : x1 - x0, b = rot ? x1 - x0 : z1 - z0;
    const k = Math.min((W - 2 * pad) / a, (H - top - pad) / b);
    const to = function (x, z) {
      const u = rot ? z - (z0 + z1) / 2 : (x0 + x1) / 2 - x, v = rot ? x - (x0 + x1) / 2 : (z0 + z1) / 2 - z;
      return [W / 2 + u * k, top + (H - top - 14) / 2 + v * k];
    };
    const tex = Kit.canvasTex(W, H, function (g) {
      const bg = g.createLinearGradient(0, 0, 0, H);
      bg.addColorStop(0, L.bg[0]); bg.addColorStop(1, L.bg[1]);
      g.fillStyle = bg; g.fillRect(0, 0, W, H);
      g.strokeStyle = L.grid; g.lineWidth = 2;
      for (let i = -8; i < 16; i++) { g.beginPath(); g.moveTo(i * 46, top); g.lineTo(i * 46 + 120, H); g.stroke(); g.beginPath(); g.moveTo(0, top + i * 30); g.lineTo(W, top + i * 30 - 40); g.stroke(); }
      const path = function (w, c) { g.strokeStyle = c; g.lineWidth = w; g.lineJoin = g.lineCap = 'round'; g.beginPath(); road.forEach(function (p, i) { const q = to(p.x, p.z); g[i ? 'lineTo' : 'moveTo'](q[0], q[1]); }); g.stroke(); };
      path(17, L.path[0]); path(10, L.path[1]); path(3, L.path[2]);
      const e = to(road[road.length - 1].x, road[road.length - 1].z);
      g.fillStyle = '#ffffff'; g.beginPath(); g.arc(e[0], e[1], 11, 0, 7); g.fill(); g.fillStyle = '#c3101c'; g.beginPath(); g.arc(e[0], e[1], 6, 0, 7); g.fill();
      g.fillStyle = L.head; g.fillRect(0, 0, W, top - 10);
      g.fillStyle = L.title; g.font = 'bold 30px Arial, Helvetica, sans-serif'; g.textBaseline = 'middle'; g.fillText(TRACK.nav, 18, 25);
      g.fillStyle = L.sub; g.textAlign = 'right'; g.font = '24px Arial, Helvetica, sans-serif'; g.fillText('Zlín', W - 18, 25);
    });
    return { tex: tex, to: function (x, z) { const q = to(x, z); return [q[0] / W - 0.5, 0.5 - q[1] / H]; } };
  }

  // Stěrače a kapky na čelním skle: každý stěrač je pásek po skle, v dešti kývá; kapky přibývají a stírání je smývá.
  // onGlass(a, b, odstup) = bod na skle, arms = [a, b, délka ramene]
  function rainGlass(o) {
    const wipers = o.arms.map(function (w) {
      const N = 9, idx = [];
      for (let k = 0; k < N; k++) for (let q = 0; q < 3; q++) { const a = k * 3 + q, b = k * 3 + (q + 1) % 3; idx.push(a, a + 3, b, b, a + 3, b + 3); }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((N + 1) * 9), 3));
      g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array((N + 1) * 9).fill(0.577), 3));
      g.setIndex(idx);
      const m = new THREE.Mesh(g, o.mat);
      m.frustumCulled = false;
      o.scene.add(m);
      return function (angle) {
        const c = Math.cos(angle), t = Math.sin(angle), P3 = g.attributes.position;
        for (let k = 0; k <= N; k++) {
          const l = w[2] * k / N, r = 0.0056 - 0.0028 * k / N, x = w[0] - c * l, z = w[1] - t * l * 0.96;
          const a = o.onGlass(x - t * r, z + c * r, 0.006), b = o.onGlass(x + t * r, z - c * r, 0.006), d = o.onGlass(x, z, 0.013);
          P3.setXYZ(k * 3, a[0], a[1], a[2]); P3.setXYZ(k * 3 + 1, b[0], b[1], b[2]); P3.setXYZ(k * 3 + 2, d[0], d[1], d[2]);
        }
        P3.needsUpdate = true;
      };
    });
    wipers.forEach(function (w) { w(0.09); });
    const drops = Kit.canvasTex(1024, 512, function (g, w, h) {
      let r = 31;
      const rnd = function () { r = r * 16807 % 2147483647; return r / 2147483647; };
      g.clearRect(0, 0, w, h);
      for (let i = 0; i < 620; i++) {
        const x = rnd() * w, y = rnd() * h, s = 1.6 + Math.pow(rnd(), 3) * 7;
        const d = g.createRadialGradient(x - s * 0.2, y + s * 0.3, s * 0.1, x, y, s);
        d.addColorStop(0, 'rgba(235,242,248,0.62)'); d.addColorStop(0.6, 'rgba(150,164,176,0.28)'); d.addColorStop(0.9, 'rgba(30,36,42,0.42)'); d.addColorStop(1, 'rgba(30,36,42,0)');
        g.fillStyle = d; g.beginPath(); g.ellipse(x, y, s, s * 1.2, 0, 0, 7); g.fill();
        if (s > 6.4) { g.fillStyle = 'rgba(205,216,226,0.16)'; g.fillRect(x - s * 0.3, y - s * 9, s * 0.6, s * 9); }
      }
    });
    drops.wrapS = drops.wrapT = THREE.RepeatWrapping;
    const wetGlass = new THREE.Mesh(o.pane, new THREE.MeshBasicMaterial({ map: drops, transparent: true, opacity: 0, depthWrite: false, side: THREE.DoubleSide }));
    wetGlass.renderOrder = 3;
    wetGlass.visible = false;
    o.scene.add(wetGlass);
    const st = { wipe: 0, drops: 0 };
    return function (dt, wet) {
      if (wet > 0 || st.wipe > 0) {   // stěrače doběhnou vždycky až dolů
        const before = st.wipe;
        st.wipe += dt * (0.55 + wet * 0.75);
        if (st.wipe >= 1) { st.wipe = wet > 0 ? st.wipe % 1 : 0; drops.offset.set(Math.random(), Math.random()); }
        const sweep = 0.5 - 0.5 * Math.cos(Math.min(1, st.wipe * 1.35) * Math.PI * 2);
        wipers.forEach(function (w) { w(0.09 + sweep * 1.42); });
        if (before < 0.37 && st.wipe >= 0.37) st.drops = 0.12;
        st.drops = Math.min(1, st.drops + dt * wet * 0.9);
      } else st.drops = 0;
      wetGlass.visible = st.drops > 0.02;
      wetGlass.material.opacity = st.drops * 0.75;
    };
  }

  // Rukavice na volantu (prsty kolem věnce, dlaň, palec) a předloktí, která míří k loktům.
  // at(úhel) = bod na věnci, elbow = [střed x, rozpětí, y, z]
  function gloves(o) {
    const hands = [];
    [1, -1].forEach(function (s) {
      const a = s > 0 ? o.angle : Math.PI - o.angle, H = Kit.Parts(), q = new THREE.Group(), p = o.at(a);
      for (let k = 0; k < 4; k++) H.add(o.glove, Kit.at(new THREE.TorusGeometry(0.0265, 0.0098, 9, 18, Math.PI * 1.35), 0, (k - 1.5) * 0.0195, 0, Math.PI / 2, 0, 0).applyMatrix4(new THREE.Matrix4().makeRotationY(Math.PI * 0.62)));
      H.add(o.glove, Kit.at(new THREE.SphereGeometry(1, 18, 14), 0.028, -0.006, -0.018, 0, 0.5, 0, 0.020, 0.043, 0.030), Kit.tube([[0.026, 0.02, -0.03], [0.002, 0.038, -0.031], [-0.02, 0.046, -0.022]], 0.0105, 12, 9), Kit.at(new THREE.SphereGeometry(0.0105, 10, 8), -0.02, 0.046, -0.022));
      H.add(o.trim, Kit.at(Kit.rbox(0.004, 0.05, 0.016, 0.0018), 0.046, -0.004, -0.026, 0, 0.5, 0));
      H.build(q); q.position.set(p[0], p[1], 0); q.rotation.z = a; q.scale.setScalar(1.06); if (s < 0) q.scale.y *= -1;
      q.traverse(function (m) { if (m.isMesh && s < 0) { m.material = m.material.clone(); m.material.side = THREE.DoubleSide; } });
      o.steer.add(q);
      const wrist = new THREE.Object3D(); wrist.position.set(0.052, -0.012, -0.055); q.add(wrist);
      const arm = new THREE.Group(), A = Kit.Parts();
      A.add(o.suit, Kit.at(new THREE.CylinderGeometry(0.033, 0.047, 0.9, 16, 1), 0, 0, 0.55, Math.PI / 2, 0, 0)); A.add(o.cuff, Kit.at(new THREE.CylinderGeometry(0.0375, 0.0385, 0.02, 16, 1), 0, 0, 0.118, Math.PI / 2, 0, 0));
      A.add(o.glove, Kit.at(new THREE.CylinderGeometry(0.029, 0.036, 0.13, 16, 1), 0, 0, 0.045, -Math.PI / 2 + Math.PI, 0, 0));
      A.build(arm); o.scene.add(arm);
      hands.push({ wrist: wrist, arm: arm, elbow: new THREE.Vector3(o.elbow[0] + s * o.elbow[1], o.elbow[2], o.elbow[3]) });
    });
    return hands;
  }

  // natočí díl k řidiči (ry do strany, rx nahoru) a posadí ho na místo
  function facing(g, x, y, z, ry, rx) { return g.applyMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, 0, 'YXZ')).setPosition(x, y, z)); }
  function mirrorPane(w, h, u0, u1, v0, v1) {   // obraz je stranově převrácený jako v opravdovém zrcátku
    const g = new THREE.PlaneGeometry(w, h), u = g.attributes.uv;
    for (let i = 0; i < u.count; i++) u.setXY(i, u1 + (u0 - u1) * u.getX(i), v0 + (v1 - v0) * u.getY(i));
    return g;
  }

  // Pohyb kabiny za jízdy: hlava řidiče, volant, budíky, páky, diody, mapa, světlo a déšť.
  const GATE = { 1: [0.10, 0.13], 2: [0.10, -0.13], 3: [0, 0.13], 4: [0, -0.13], 5: [-0.10, 0.13], 6: [-0.10, -0.13], R: [-0.10, -0.13] };
  function motion(o) {
    const E = new THREE.Vector3(), Q = new THREE.Quaternion(), eul = new THREE.Euler(0, 0, 0, 'YXZ'), v = new THREE.Vector3(), w = new THREE.Vector3(), inv = new THREE.Quaternion();
    const st = { sx: 0, sz: 0, yaw: 0, gx: 0, gz: 0, hb: 0 };
    return {
      scene: o.scene, camera: o.camera,
      eye: E, look: Q,
      update: function (dt, veh, inp, pose, rootQ, sunDir, light) {
        const k = 1 - Math.exp(-dt * 7), cl = function (x, a) { return Math.max(-a, Math.min(a, x)); };
        st.sx += (cl(veh.ay * 0.0035, 0.028) - st.sx) * k; st.sz += (cl(-veh.ax * 0.004, 0.035) - st.sz) * k; st.yaw += (cl(veh.delta * 0.32, 0.14) - st.yaw) * k;
        E.set(o.eye[0] + st.sx, o.eye[1] - Math.abs(st.sz) * 0.15, o.eye[2] + st.sz);
        eul.set(o.pitch, Math.PI + st.yaw, 0); Q.setFromEuler(eul);
        o.camera.position.copy(E); o.camera.quaternion.copy(Q);
        o.steer.rotation.z = -veh.delta * 3;
        o.dials.speed.turn(veh.speed * 3.6); o.dials.tach.turn(veh.rpm / 1000);
        const gear = veh.reverse ? 'R' : String(veh.gear);
        if (o.drawGear) o.drawGear(gear);
        const g = GATE[gear] || [0, 0], kg = 1 - Math.exp(-dt * 16);
        st.gx += (g[0] - st.gx) * kg; st.gz += (g[1] - st.gz) * kg; o.shift.rotation.set(st.gz, 0, -st.gx);
        st.hb += ((inp.hand ? 1 : 0) - st.hb) * kg; o.handbrake.rotation.x = -0.12 - 0.42 * st.hb;
        const lit = Math.round((veh.rpm / 1000 - 4.4) / 2.5 * o.leds.length);
        o.leds.forEach(function (m, i) { m.material.color.copy(i < lit ? m.userData.on : m.userData.off); });
        const n = o.map.to(pose.x, pose.z); o.map.dot.position.x = n[0] * o.map.w; o.map.dot.position.y = n[1] * o.map.h;
        inv.copy(rootQ).invert(); v.copy(sunDir).applyQuaternion(inv);
        o.sun.position.copy(v).multiplyScalar(5); o.sun.intensity = 0.25 + 1.05 * Math.max(0, Math.min(1, 0.45 + v.z * 0.8));
        o.rain(dt, light ? light.rain : 0);
        if (light) {   // stejné počasí a denní doba jako venku
          o.sun.color.copy(light.sun.color); o.sun.intensity *= light.sun.intensity / 2.05;
          o.amb.color.copy(light.hemi.color); o.amb.intensity = 0.3 + 0.75 * light.hemi.intensity;
        }
        o.base.updateMatrixWorld(true);
        o.hands.forEach(function (h) { h.wrist.getWorldPosition(w); h.arm.position.copy(w); h.arm.lookAt(h.elbow); });
      }
    };
  }

  function build(o) {
    const env = o.env || null, lin = Kit.lin, B = CarBody, scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(62, 1, 0.04, 12);
    const std = function (hex, rough, metal, more) { return new THREE.MeshStandardMaterial(Object.assign({ color: lin(hex), roughness: rough, metalness: metal, envMap: env, envMapIntensity: 0.5 }, more || {})); };
    const M = {
      dash: std(0xffffff, 0.86, 0, { map: noiseTex([64, 65, 70], 30, 9), side: THREE.DoubleSide, envMapIntensity: 0.35 }),
      dashLow: std(0xffffff, 0.9, 0, { map: noiseTex([46, 47, 51], 22, 9), side: THREE.DoubleSide, envMapIntensity: 0.3 }),
      leather: std(0xffffff, 0.62, 0, { map: noiseTex([32, 32, 35], 20, 5), envMapIntensity: 0.45 }),
      suede: std(0xffffff, 0.98, 0, { map: noiseTex([36, 36, 39], 40, 6), envMapIntensity: 0.2 }),
      red: std(0xa3141b, 0.7, 0), gloss: std(0x070809, 0.12, 0.1, { envMapIntensity: 0.8, side: THREE.DoubleSide }), black: std(0x0b0c0d, 0.75, 0, { side: THREE.DoubleSide, envMapIntensity: 0.25 }),
      alu: std(0xb6bbc1, 0.3, 0.9, { envMapIntensity: 0.9 }), dkmetal: std(0x4c5055, 0.38, 0.85),
      carbon: std(0xffffff, 0.24, 0.1, { map: Kit.carbonTex(9, 9), side: THREE.DoubleSide, envMapIntensity: 0.75 }),
      head: std(0xffffff, 0.98, 0, { map: noiseTex([150, 147, 142], 30, 8), side: THREE.BackSide, envMapIntensity: 0.5 }),
      glove: std(0xffffff, 0.8, 0, { map: noiseTex([34, 35, 38], 30, 3), envMapIntensity: 0.25 }), suit: std(0x27497c, 0.9, 0, { envMapIntensity: 0.25 }), white: std(0xe9e6de, 0.6, 0),
      stitch: std(0xffffff, 0.8, 0, { map: Kit.canvasTex(32, 4, function (g) { g.fillStyle = '#23070a'; g.fillRect(0, 0, 32, 4); g.fillStyle = '#e0262e'; g.fillRect(4, 0, 21, 4); }) }),
      mirror: std(0xaebfca, 0.02, 1, { envMapIntensity: 1.2 }), lamp: new THREE.MeshBasicMaterial({ color: lin(0xff4a2e) }), glow: new THREE.MeshBasicMaterial({ color: lin(0xd8e8f2) })
    };
    const P = Kit.Parts();
    const stitch = function (pts, n) {   // přerušovaný prošev podél křivky
      const g = Kit.tube(pts, 0.0017, n || 40, 5), u = g.attributes.uv, c = new THREE.CatmullRomCurve3(pts.map(function (p) { return new THREE.Vector3(p[0], p[1], p[2]); })), l = c.getLength() / 0.011;
      for (let i = 0; i < u.count; i++) u.setX(i, u.getX(i) * l);
      return g;
    };
    M.stitch.map.wrapS = M.stitch.map.wrapT = THREE.RepeatWrapping;

    // ---- plášť: strop a sloupky zevnitř, rámečky oken, kapota ----
    const CT = B.onCabTop, CS = B.onCabSide, W = B.WIN;
    // zevnitř je strop o kus výš než zvenku: přesná výška by z pohledu řidiče zakryla třetinu obrazu
    const tall = function (g) { const y = g.attributes.position; for (let i = 0; i < y.count; i++) if (y.getY(i) > 0.92) y.setY(i, 0.92 + (y.getY(i) - 0.92) * 1.38); g.computeVertexNormals(); return g; };
    scene.add(new THREE.Mesh(tall(o.cabinGeo.clone()), M.head));
    P.add(M.black, tall(Kit.patch(CT, Kit.inset(W.front, -0.035), -0.006, 3, Kit.inset(W.front, 0.03))));
    P.both(M.black, tall(Kit.patch(CS, Kit.inset(W.side, -0.008), -0.004, 3, Kit.inset(W.side, 0.032))));
    P.both(M.black, tall(Kit.patch(CS, [[-0.39, 0.93], [-0.49, 0.93], [-0.53, 1.21], [-0.43, 1.22]], -0.006, 2)));
    const hoodGeo = o.bodyGeo.clone(), hi = hoodGeo.index.array, hp = hoodGeo.attributes.position, keep = [];
    const ahead = function (i) { return hp.getZ(i) + 0.24 * hp.getX(i) * hp.getX(i) > 0.972 && hp.getY(i) > 0.6; };
    for (let k = 0; k < hi.length; k += 3) if (ahead(hi[k]) && ahead(hi[k + 1]) && ahead(hi[k + 2])) keep.push(hi[k], hi[k + 1], hi[k + 2]);
    hoodGeo.setIndex(keep);
    const hood = new THREE.Mesh(hoodGeo, o.paint);
    hood.position.y = 0.012;
    scene.add(hood);
    // závodní pruhy na kapotě jsou vidět i přes čelní sklo
    if (o.stripe) RaceKit.hoodStripes().forEach(function (g) { const m = new THREE.Mesh(g, o.stripe); m.position.y = 0.0135; scene.add(m); });
    const cowl = [];
    for (let i = 0; i <= 24; i++) { const c = CT(-0.68 + 1.36 * i / 24, 0.968, -0.006); cowl.push([c[0], c[1] - 0.004, c[2]]); }
    P.add(M.black, Kit.tube(cowl, 0.021, 70, 8));
    const T = B.onTop, vent = Kit.round([[0.22, 1.42], [0.40, 1.37], [0.43, 1.18], [0.27, 1.23]], 0.025);
    P.both(M.gloss, Kit.at(Kit.patch(T, vent, 0.004, 2), 0, 0.012, 0));
    const onGlass = function (x, z0, off) { const p = CT(x, z0, off); return [p[0], p[1] > 0.92 ? 0.92 + (p[1] - 0.92) * 1.38 : p[1], p[2]]; };
    const rain = rainGlass({ scene: scene, mat: M.black, onGlass: onGlass, arms: [[0.42, 0.915, 0.53], [-0.08, 0.915, 0.46]], pane: tall(Kit.patch(CT, Kit.inset(W.front, 0.03), 0.004, 2)) });

    // ---- palubní deska: tažený profil přes celou šířku ----
    const prof = [[0.99, 0.80], [0.985, 0.918], [0.93, 0.912], [0.80, 0.905], [0.66, 0.912], [0.55, 0.908], [0.475, 0.892], [0.445, 0.868], [0.442, 0.845], [0.462, 0.80], [0.49, 0.765]];
    const pz = Kit.curve(prof.map(function (p, i) { return [i, p[0]]; })), py = Kit.curve(prof.map(function (p, i) { return [i, p[1]]; }));
    const bow = function (x) { return 0.07 * Kit.smooth(0.05, -0.25, x) - 0.05 * Math.pow(Math.abs(x) / 0.78, 4); };   // u spolujezdce ustupuje
    const notch = function (x) { return 0.15 * Kit.smooth(0.212, 0.198, Math.abs(x - DX)); };
    const dashPt = function (x, t) { const f = Kit.smooth(0, 5, t); return [x, py(t), Math.max(pz(t), pz(t) < 0.62 ? 0.44 + notch(x) : 0) + bow(x) * f - (1 - f) * 0.24 * x * x]; };
    P.add(M.dash, Kit.grid(125, 41, function (i, j) { return dashPt(-0.78 + 1.56 * i / 124, j / 40 * 10); }, true));
    // spodní díl (kolena) a karbonový pás s chromovou linkou
    P.add(M.dashLow, Kit.grid(33, 12, function (i, j) { const x = -0.78 + 1.56 * i / 32, t = j / 11; return [x, 0.768 - 0.36 * t, 0.485 + bow(x) + 0.03 + 0.16 * t * t]; }, true));
    P.add(M.carbon, Kit.grid(33, 8, function (i, j) { const x = -0.76 + 0.66 * i / 32, p = dashPt(x, 8.0 + 1.45 * j / 7); return [x, p[1], p[2] - 0.006 - 0.004 * Math.sin(j / 7 * Math.PI)]; }, true));
    [7.95, 9.5].forEach(function (t) { const l = []; for (let i = 0; i <= 14; i++) { const p = dashPt(-0.76 + 0.66 * i / 14, t); l.push([p[0], p[1], p[2] - 0.006]); } P.add(M.alu, Kit.tube(l, 0.0028, 40, 6)); });
    const sl = []; for (let i = 0; i <= 20; i++) { const p = dashPt(-0.76 + 0.90 * i / 20, 5.75); sl.push([p[0], p[1] + 0.002, p[2]]); }
    P.add(M.stitch, stitch(sl, 90));
    // nápis před spolujezdcem a obrys schránky
    const label = function (t, w, h, font, c) { return new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: Kit.canvasTex(w, h, function (g) { g.fillStyle = c; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, w / 2, h / 2 + 2); }) }); };
    M.name = label('the need for zlin', 512, 64, 'italic 900 48px Arial, Helvetica, sans-serif', '#d9dce0');
    const np = dashPt(-0.44, 8.8);
    P.add(M.name, Kit.at(new THREE.PlaneGeometry(0.21, 0.026), np[0], np[1] + 0.002, np[2] - 0.026, 0.32, Math.PI, 0));
    P.add(M.black, Kit.tube([[-0.22, 0.745, 0.571], [-0.23, 0.60, 0.60], [-0.45, 0.59, 0.60], [-0.68, 0.60, 0.585], [-0.69, 0.745, 0.555]], 0.003, 40, 5));

    // kulaté výdechy s lamelami
    const vent3 = function (x, y, z, ry, r) {
      const q = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(-0.12, ry, 0, 'YXZ')).setPosition(x, y, z);
      const add = function (m, g) { g.applyMatrix4(q); P.add(m, g); };
      add(M.alu, new THREE.TorusGeometry(r, 0.0055, 10, 36));
      add(M.black, Kit.at(new THREE.CircleGeometry(r, 30), 0, 0, 0.012, 0, Math.PI, 0));
      for (let k = -2; k <= 2; k++) add(M.dkmetal, Kit.at(new THREE.BoxGeometry(2 * Math.sqrt(Math.max(0, r * r - k * k * r * r * 0.13)) - 0.006, 0.0025, 0.016), 0, k * r * 0.36, 0.002, 0.35));
      add(M.alu, Kit.at(new THREE.CylinderGeometry(0.008, 0.008, 0.012, 14), 0, 0, -0.004, Math.PI / 2));
    };
    vent3(0.70, 0.845, 0.395, 0.25, 0.038); vent3(-0.70, 0.845, 0.445, -0.2, 0.038); vent3(0.085, 0.842, 0.437, 0.1, 0.034); vent3(-0.215, 0.842, 0.495, 0.1, 0.034);

    // ---- přístrojový štít ----
    const hoodW = 0.205, bin = function (x) { return Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x - DX) / hoodW, 4)), 0.5); };
    const hoodTop = function (inner) { return Kit.grid(31, 9, function (i, j) {
      const x = DX - hoodW + 2 * hoodW * i / 30, b = bin(x), t = j / 8, z = 0.425 + 0.30 * t;
      return [x, 0.862 + (0.108 - (inner ? 0.007 : 0) - 0.045 * Math.pow(t, 1.8)) * b, z + (inner ? 0.003 : 0)];
    }, !inner); };
    P.add(M.suede, hoodTop(false)); P.add(M.black, hoodTop(true));
    const rimL = []; for (let i = 0; i <= 30; i++) { const x = DX - hoodW + 2 * hoodW * i / 30; rimL.push([x, 0.862 + 0.1045 * bin(x), 0.426]); }
    P.add(M.leather, Kit.tube(rimL, 0.0055, 60, 8)); P.add(M.stitch, stitch(rimL.slice(2, 29).map(function (p) { return [p[0], p[1] + 0.0052, p[2] + 0.008]; }), 80));
    const face = Kit.round([[DX - 0.196, 0.762], [DX + 0.196, 0.762], [DX + 0.196, 0.925], [DX - 0.196, 0.925]], 0.03), fs = new THREE.Shape(face.map(function (p) { return new THREE.Vector2(-p[0], p[1]); }));
    P.add(M.gloss, Kit.at(new THREE.ShapeGeometry(fs), 0, 0, 0, 0, Math.PI, 0).translate(0, 0, 0.566));
    [1, -1].forEach(function (q) { P.add(M.black, Kit.at(new THREE.BoxGeometry(0.008, 0.13, 0.16), DX + q * 0.203, 0.83, 0.51)); });
    P.add(M.black, Kit.at(new THREE.BoxGeometry(0.40, 0.012, 0.15), DX, 0.768, 0.505));
    const dials = {};
    const makeDial = function (kind, x) {
      const g = new THREE.Group(), R = 0.061;
      g.position.set(x, 0.843, 0.553); g.rotation.set(0.20, Math.PI, 0, 'YXZ');
      g.add(new THREE.Mesh(new THREE.CircleGeometry(R, 48), new THREE.MeshBasicMaterial({ map: dialTex(kind) })));
      const ring = new THREE.Mesh(new THREE.TorusGeometry(R + 0.002, 0.0038, 10, 52), M.alu); ring.position.z = 0.003; g.add(ring);
      const needle = new THREE.Group(), sh = new THREE.Shape();
      sh.moveTo(-0.0022, -0.014); sh.lineTo(0.0022, -0.014); sh.lineTo(0.0008, 0.053); sh.lineTo(-0.0008, 0.053); sh.closePath();
      const n = new THREE.Mesh(new THREE.ShapeGeometry(sh), M.lamp); n.position.z = 0.004;
      const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.0085, 0.0095, 0.006, 20), M.black); cap.rotation.x = Math.PI / 2; cap.position.z = 0.006;
      needle.add(n, cap); g.add(needle); scene.add(g);
      const max = kind === 'speed' ? speedMax() : 8;
      return { needle: needle, turn: function (v) { needle.rotation.z = (225 - Math.min(max, v) / max * 270 - 90) * Math.PI / 180; } };
    };
    dials.tach = makeDial('tach', DX + 0.098); dials.speed = makeDial('speed', DX - 0.098);
    // zařazený stupeň mezi budíky
    const gearCv = document.createElement('canvas'); gearCv.width = 128; gearCv.height = 192;
    const gearTex = new THREE.CanvasTexture(gearCv); gearTex.encoding = THREE.sRGBEncoding;
    const gearM = new THREE.Mesh(new THREE.PlaneGeometry(0.044, 0.066), new THREE.MeshBasicMaterial({ map: gearTex }));
    gearM.position.set(DX, 0.862, 0.560); gearM.rotation.y = Math.PI; scene.add(gearM);
    let shownG = null;
    const drawGear = function (t) {
      if (t === shownG) return;
      shownG = t;
      const g = gearCv.getContext('2d');
      g.fillStyle = '#0a0d10'; g.fillRect(0, 0, 128, 192); g.fillStyle = t === 'R' ? '#ff6a4a' : '#ffffff'; g.font = 'bold 118px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 64, 84);
      g.fillStyle = '#ff9a3c'; g.font = 'bold 22px Arial, Helvetica, sans-serif'; g.fillText('RYCHL.', 64, 168);
      gearTex.needsUpdate = true;
    };
    drawGear('1');
    // řadicí diody na hraně štítu
    const leds = [];
    for (let k = 0; k < 9; k++) {
      const x = DX + 0.072 - k * 0.018, m = new THREE.Mesh(new THREE.SphereGeometry(0.0046, 10, 8), new THREE.MeshBasicMaterial({ color: 0x151515 }));
      m.position.set(x, 0.9545, 0.4225); m.userData.on = lin(k < 4 ? 0x35ff5a : k < 7 ? 0xffd21e : 0xff2a1e); m.userData.off = lin(0x1c1e20); m.material.color.copy(m.userData.off); scene.add(m); leds.push(m);
    }

    // ---- volant ----
    const base = new THREE.Group(); base.position.set(DX, 0.860, 0.245); base.rotation.x = 0.36; scene.add(base);
    const steer = new THREE.Group(); base.add(steer);
    const S = Kit.Parts(), R = 0.178, flat = -0.138;
    const ringPt = function (a, r) { r = r || R; return [Math.cos(a) * r, Math.max(flat - (R - r) * 0.6, Math.sin(a) * r), 0]; };
    const arc = function (a0, a1, r, th, m, seg) { const l = []; for (let i = 0; i <= 26; i++) l.push(ringPt(a0 + (a1 - a0) * i / 26, r)); S.add(m, Kit.tube(l, th, seg || 40, 12)); };
    arc(-0.62, 0.72, R, 0.0172, M.leather); arc(Math.PI - 0.72, Math.PI + 0.62, R, 0.0172, M.leather);     // úchopy
    arc(0.70, Math.PI - 0.70, R, 0.0155, M.suede, 60); arc(Math.PI + 0.60, Math.PI * 2 - 0.60, R, 0.0155, M.suede, 60);
    S.add(M.red, Kit.at(new THREE.CylinderGeometry(0.0168, 0.0168, 0.02, 18), 0, R, 0, 0, 0, Math.PI / 2));                  // značka středu
    [[-0.60, 0.70], [Math.PI - 0.70, Math.PI + 0.60]].forEach(function (q) { q.forEach(function (a) { const p = ringPt(a); S.add(M.dkmetal, Kit.at(new THREE.TorusGeometry(0.0172, 0.0016, 6, 18), p[0], p[1], 0, 0, Math.PI / 2, 0).applyMatrix4(new THREE.Matrix4())); }); });
    const spoke = function (pts) { const sh = new THREE.Shape(Kit.round(pts, 0.012).map(function (p) { return new THREE.Vector2(p[0], p[1]); })); const g = new THREE.ExtrudeGeometry(sh, { depth: 0.004, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2 }); return Kit.weldSoft(g); };
    [1, -1].forEach(function (s) {
      S.add(M.dkmetal, spoke([[s * 0.04, 0.030], [s * 0.165, 0.022], [s * 0.168, -0.020], [s * 0.05, -0.034]]));
      S.add(M.dkmetal, spoke([[s * 0.036, -0.03], [s * 0.012, -0.045], [s * 0.030, -0.137], [s * 0.052, -0.137]]));
      [[0.085, 0.004, M.red], [0.112, 0.003, M.white], [0.0985, -0.014, M.black]].forEach(function (b) { S.add(b[2], Kit.at(new THREE.CylinderGeometry(0.0072, 0.008, 0.008, 16), s * b[0], b[1], -0.005, Math.PI / 2)); });
      S.add(M.gloss, Kit.at(Kit.rbox(0.036, 0.075, 0.004, 0.0015), s * 0.118, 0.012, 0.032, 0, 0, s * -0.25));               // pádla
    });
    const hubP = []; for (let k = 0; k < 40; k++) { const a = k / 40 * Math.PI * 2, q = 0.054 * (1 + 0.07 * Math.cos(3 * a + Math.PI / 2)); hubP.push(new THREE.Vector2(Math.cos(a) * q, Math.sin(a) * q)); }
    S.add(M.leather, Kit.at(Kit.weldSoft(new THREE.ExtrudeGeometry(new THREE.Shape(hubP), { depth: 0.018, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.007, bevelSegments: 4, curveSegments: 1 })), 0, 0, -0.020));
    S.add(M.alu, Kit.at(new THREE.CylinderGeometry(0.0205, 0.0205, 0.004, 6), 0, 0, -0.029, Math.PI / 2)); S.add(M.red, Kit.at(new THREE.CylinderGeometry(0.0155, 0.0155, 0.006, 6), 0, 0, -0.029, Math.PI / 2));
    const hands = gloves({ scene: scene, steer: steer, glove: M.glove, trim: M.red, suit: M.suit, cuff: M.white, at: ringPt, angle: 0.16, elbow: [DX, 0.30, 0.60, -0.36] });
    S.build(steer);
    P.add(M.leather, Kit.at(new THREE.CylinderGeometry(0.034, 0.044, 0.22, 20), DX, 0.795, 0.375, Math.PI / 2 - 0.36));
    [1, -1].forEach(function (s) { P.add(M.black, Kit.tube([[DX + s * 0.03, 0.80, 0.33], [DX + s * 0.13, 0.812, 0.325], [DX + s * 0.185, 0.82, 0.32]], 0.0065, 12, 8)); });

    // ---- středový panel: navigace, ovladače ----
    const cs = new THREE.Group(); cs.position.set(-0.075, 0.955, 0.44); cs.rotation.set(0.12, -0.24, 0, 'YXZ'); scene.add(cs);
    const C = Kit.Parts();
    C.add(M.gloss, Kit.rbox(0.262, 0.168, 0.016, 0.007)); C.add(M.alu, Kit.at(Kit.rbox(0.268, 0.174, 0.008, 0.0038), 0, 0, 0.006)); C.build(cs);
    const nav = navMap(o.road), scr = new THREE.Mesh(new THREE.PlaneGeometry(0.244, 0.1525), new THREE.MeshBasicMaterial({ map: nav.tex }));
    scr.position.z = -0.0085; scr.rotation.y = Math.PI; cs.add(scr);
    const dot = new THREE.Mesh(new THREE.CircleGeometry(0.0052, 18), new THREE.MeshBasicMaterial({ color: 0xffffff })), dot2 = new THREE.Mesh(new THREE.CircleGeometry(0.0034, 18), new THREE.MeshBasicMaterial({ color: lin(0x1f8fff) }));
    dot.position.z = 0.0006; dot2.position.z = 0.0004; dot.add(dot2); scr.add(dot);
    P.add(M.black, Kit.at(Kit.rbox(0.09, 0.06, 0.05, 0.01), -0.07, 0.905, 0.54));
    // svislý panel s otočnými ovladači a páčkami
    P.add(M.carbon, Kit.grid(9, 9, function (i, j) { const x = -0.205 + 0.28 * i / 8, t = j / 8; return [x, 0.785 - 0.20 * t, 0.452 + 0.03 * t - 0.012 * Math.sin(i / 8 * Math.PI)]; }, true));
    [-0.145, -0.065, 0.015].forEach(function (x) {
      P.add(M.alu, Kit.at(new THREE.CylinderGeometry(0.0235, 0.0255, 0.012, 30), x, 0.742, 0.437, Math.PI / 2)); P.add(M.black, Kit.at(new THREE.CylinderGeometry(0.019, 0.021, 0.026, 26), x, 0.742, 0.430, Math.PI / 2));
      P.add(M.glow, Kit.at(new THREE.BoxGeometry(0.0022, 0.011, 0.002), x, 0.751, 0.4165));
    });
    for (let k = 0; k < 5; k++) {
      const x = -0.150 + k * 0.034;
      P.add(M.dkmetal, Kit.at(new THREE.CylinderGeometry(0.007, 0.007, 0.006, 12), x, 0.688, 0.447, Math.PI / 2)); P.add(k === 4 ? M.red : M.alu, Kit.at(new THREE.CylinderGeometry(0.0028, 0.004, 0.026, 10), x, 0.694, 0.436, Math.PI / 2 + 0.5));
    }
    P.add(M.alu, Kit.at(new THREE.TorusGeometry(0.018, 0.0028, 8, 26), 0.045, 0.69, 0.446)); P.add(M.red, Kit.at(new THREE.CylinderGeometry(0.016, 0.017, 0.012, 24), 0.045, 0.69, 0.445, Math.PI / 2));

    // ---- konzole, řadicí páka, ruční brzda ----
    P.add(M.dashLow, Kit.at(Kit.rbox(0.25, 0.34, 0.95, 0.03), -0.05, 0.43, 0.02)); P.add(M.carbon, Kit.at(new THREE.BoxGeometry(0.19, 0.004, 0.62), -0.05, 0.602, 0.13));
    P.both(M.stitch, stitch([[0.068, 0.598, 0.46], [0.068, 0.598, -0.4]], 60).translate(-0.05 + 0.0, 0, 0));
    const shift = new THREE.Group(); shift.position.set(-0.035, 0.60, 0.20); scene.add(shift);
    const G = Kit.Parts();
    const boot = []; for (let i = 0; i <= 10; i++) boot.push(new THREE.Vector2(0.056 - 0.046 * Math.pow(i / 10, 0.7) + 0.004 * Math.sin(i * 2.4), i / 10 * 0.085));
    G.add(M.leather, new THREE.LatheGeometry(boot, 22)); G.add(M.alu, Kit.at(new THREE.CylinderGeometry(0.0058, 0.0068, 0.12, 12), 0, 0.135, 0), Kit.at(new THREE.SphereGeometry(0.025, 22, 16), 0, 0.208, 0, 0, 0, 0, 1, 1.12, 1)); G.add(M.red, Kit.at(new THREE.TorusGeometry(0.0247, 0.002, 6, 26), 0, 0.200, 0, Math.PI / 2));
    G.build(shift); P.add(M.alu, Kit.at(new THREE.TorusGeometry(0.060, 0.004, 8, 32), -0.035, 0.604, 0.20, Math.PI / 2));
    const hb = new THREE.Group(); hb.position.set(0.04, 0.60, 0.05); scene.add(hb);
    const HB = Kit.Parts(); HB.add(M.alu, Kit.at(new THREE.CylinderGeometry(0.007, 0.009, 0.20, 12), 0, 0.10, 0)); HB.add(M.suede, Kit.at(new THREE.CylinderGeometry(0.0145, 0.0145, 0.095, 16), 0, 0.225, 0)); HB.add(M.red, Kit.at(new THREE.CylinderGeometry(0.009, 0.009, 0.012, 14), 0, 0.279, 0)); HB.build(hb);

    // ---- dveře: horní lem, výplň, klika, opěrka, reproduktor ----
    P.both(M.dash, Kit.grid(25, 10, function (i, j) {
      const z = 0.98 - 1.7 * i / 24, q = [[0.80, 0.918], [0.772, 0.930], [0.745, 0.926], [0.728, 0.905], [0.722, 0.86], [0.728, 0.80], [0.738, 0.72], [0.735, 0.62], [0.72, 0.50], [0.715, 0.36]][j];
      return [q[0] - 0.02 * Kit.smooth(0.55, 0.98, z), q[1], z];
    }, true));
    P.both(M.stitch, stitch([[0.742, 0.927, 0.50], [0.744, 0.927, 0.0], [0.744, 0.927, -0.6]], 70));
    P.both(M.leather, Kit.at(Kit.rbox(0.075, 0.045, 0.46, 0.018), 0.705, 0.70, 0.02)); P.both(M.carbon, Kit.at(new THREE.BoxGeometry(0.006, 0.055, 0.62), 0.722, 0.79, 0.08));
    P.both(M.alu, Kit.tube([[0.72, 0.815, 0.30], [0.690, 0.822, 0.275], [0.690, 0.822, 0.18], [0.72, 0.815, 0.155]], 0.006, 24, 8));
    P.both(M.dkmetal, Kit.at(new THREE.TorusGeometry(0.062, 0.004, 8, 30), 0.722, 0.565, 0.28, 0, Math.PI / 2)); P.both(M.black, Kit.at(new THREE.CircleGeometry(0.06, 26), 0.722, 0.565, 0.28, 0, -Math.PI / 2));
    [0.10, 0.05].forEach(function (z) { P.add(M.black, Kit.at(Kit.rbox(0.022, 0.009, 0.03, 0.004), 0.70, 0.727, z)); });
    P.add(M.black, Kit.at(new THREE.BoxGeometry(1.5, 0.02, 2.2), 0, 0.30, 0), Kit.at(new THREE.BoxGeometry(1.5, 0.5, 0.02), 0, 0.55, 0.72));
    [[0.46, 0.055, 0.075], [0.36, 0.06, 0.075], [0.245, 0.055, 0.11]].forEach(function (p) { P.add(M.alu, Kit.at(Kit.rbox(p[1], p[2], 0.01, 0.004), p[0], 0.44, 0.52, 0.5)); });   // pedály

    // ---- zrcátka ----
    const back = new THREE.MeshBasicMaterial({ color: 0xffffff, map: o.mirrorTex || null });
    const live = !!o.mirrorTex;
    P.add(M.black, facing(Kit.rbox(0.232, 0.066, 0.026, 0.012), 0, 1.325, 0.235, -0.34, 0.12));
    // vnitřní zrcátko visí na raménku s kloubem a patkou přilepenou nahoře na skle
    const topZ = Math.min.apply(null, W.front.map(function (p) { return p[1]; })), foot = onGlass(0, topZ + 0.045, -0.004), up0 = onGlass(0, topZ + 0.075, -0.004), lean = Math.atan2(foot[1] - up0[1], up0[2] - foot[2]);
    P.add(M.black, Kit.at(Kit.rbox(0.062, 0.016, 0.085, 0.007), 0, (foot[1] + up0[1]) / 2 - 0.006, (foot[2] + up0[2]) / 2 - 0.004, lean), Kit.at(new THREE.SphereGeometry(0.015, 16, 12), 0, 1.338, 0.252),
      Kit.strut([[0, 1.338, 0.252], [0, 1.338 + (foot[1] - 1.338) * 0.45, 0.252 + (foot[2] - 0.252) * 0.25], [0, foot[1] - 0.004, (foot[2] + up0[2]) / 2]], function (t) { return 0.024 + 0.030 * t * t; }, function (t) { return 0.018 + 0.016 * t * t; }, 12, 17));
    P.add(live ? back : M.mirror, facing(mirrorPane(0.216, 0.051, 0, 1, 0, 1).rotateY(Math.PI).translate(0, 0, -0.0138), 0, 1.325, 0.235, -0.34, 0.12));
    const wm = Kit.wingMirror(), glass = live ? back : M.mirror;
    P.both(o.plain, wm.shell, wm.arm); P.both(M.black, wm.bezel); P.add(glass, wm.glass(0.52, 0.88, 1), wm.glass(0.12, 0.48, -1));
    P.build(scene);

    // ---- světlo ----
    const amb = new THREE.HemisphereLight(0xdfeaf2, 0x9a8f80, 1.05);
    scene.add(amb);
    const sun = new THREE.DirectionalLight(0xffdcae, 1.0);
    scene.add(sun, sun.target);

    return motion({ scene: scene, camera: camera, eye: EYE, pitch: PITCH, steer: steer, base: base, dials: dials, drawGear: drawGear, shift: shift, handbrake: hb, leds: leds, hands: hands,
      map: { to: nav.to, dot: dot, w: 0.244, h: 0.1525 }, rain: rain, sun: sun, amb: amb });
  }
  return { build: build, kit: { noiseTex: noiseTex, navMap: navMap, rainGlass: rainGlass, gloves: gloves, mirrorPane: mirrorPane, facing: facing, motion: motion } };
})();
