// Model auta: sportovní kupé vlastního návrhu. Tvar dává carbody.js, tady vznikají materiály, světla, skla, spáry,
// nárazníky, kola a jednoduchý interiér s řidičem viditelný přes skla. Kokpit pro pohled z kabiny je v interior.js.
// Souřadnice: +z dopředu, +x vlevo, y nahoru; počátek leží na vozovce pod středem vozu.

function carWheel(M) {
  const P = Kit.Parts();
  const lathe = function (pts, seg) {   // body [poloměr, x]; osa kola je x, +x ven
    const g = new THREE.LatheGeometry(pts.map(function (p) { return new THREE.Vector2(p[0], p[1]); }), seg || 40);
    g.rotateZ(-Math.PI / 2);
    return g;
  };
  // pneumatika se zaobleným ramenem a dvěma obvodovými drážkami
  P.add(M.tire, Kit.weldSoft(lathe([[0.222, -0.092], [0.236, -0.105], [0.272, -0.112], [0.303, -0.106], [0.319, -0.088], [0.322, -0.05], [0.322, -0.04], [0.314, -0.038], [0.314, -0.026], [0.322, -0.024],
    [0.322, 0.024], [0.314, 0.026], [0.314, 0.038], [0.322, 0.04], [0.322, 0.05], [0.319, 0.088], [0.303, 0.106], [0.272, 0.112], [0.236, 0.105], [0.222, 0.092]], 30)));
  const side = new THREE.RingGeometry(0.236, 0.302, 48, 1), uv = side.attributes.uv, sp = side.attributes.position;
  for (let i = 0; i < uv.count; i++) {
    const a = Math.atan2(sp.getY(i), sp.getX(i)), r = Math.hypot(sp.getX(i), sp.getY(i));
    uv.setXY(i, 0.5 + r / 0.61 * Math.cos(a), 0.5 + r / 0.61 * Math.sin(a));
  }
  P.add(M.sidewall, Kit.at(side, 0.1135, 0, 0, 0, Math.PI / 2, 0));
  // ráfek: vnější límec, hluboká mísa a tmavé dno
  P.add(M.alloy, Kit.weldSoft(lathe([[0.206, 0.02], [0.212, 0.072], [0.222, 0.09], [0.234, 0.108], [0.238, 0.104], [0.236, 0.094]], 30)));
  P.add(M.dark, lathe([[0.205, 0.024], [0.203, 0.0], [0.203, -0.09]], 28), lathe([[0.205, 0.024], [0.203, 0.0], [0.203, -0.09]].reverse(), 28));
  // pět dvojitých paprsků prohnutých k náboji
  for (let k = 0; k < 5; k++) [-1, 1].forEach(function (s) {
    const N = 7, pos = [], idx = [];
    for (let i = 0; i <= N; i++) {
      const t = i / N, r = 0.038 + 0.186 * t, w = 0.0125 - 0.003 * t + 0.004 * t * t, c = s * (0.012 + 0.026 * t + 0.016 * t * t);
      const x = 0.052 + 0.036 * Math.pow(t, 1.5), d = 0.03 - 0.01 * t;
      [[c - w, x - 0.004], [c - w * 0.55, x + 0.004], [c + w * 0.55, x + 0.004], [c + w, x - 0.004], [c + w, x - d], [c - w, x - d]].forEach(function (q) { pos.push(q[1], r, q[0]); });
      if (i < N) for (let j = 0; j < 6; j++) { const a = i * 6 + j, b = i * 6 + (j + 1) % 6; idx.push(a, a + 6, b, b, a + 6, b + 6); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2));
    g.setIndex(idx);
    g.rotateX(k / 5 * Math.PI * 2);
    P.add(M.alloy, Kit.weldSoft(g));
  });
  P.add(M.alloy, Kit.weldSoft(lathe([[0.056, 0.02], [0.054, 0.05], [0.046, 0.058], [0.03, 0.058]], 24)));
  P.add(M.dark, Kit.at(new THREE.CylinderGeometry(0.031, 0.031, 0.012, 20), 0.055, 0, 0, 0, 0, -Math.PI / 2));
  P.add(M.paintPlain, Kit.at(new THREE.CylinderGeometry(0.015, 0.015, 0.004, 6), 0.062, 0, 0, 0, 0, -Math.PI / 2));
  for (let k = 0; k < 5; k++) {
    const a = (k + 0.5) / 5 * Math.PI * 2;
    P.add(M.steel, Kit.at(new THREE.CylinderGeometry(0.0065, 0.0065, 0.012, 6), 0.06, Math.cos(a) * 0.043, Math.sin(a) * 0.043, 0, 0, -Math.PI / 2));
  }
  P.add(M.dark, Kit.at(new THREE.CylinderGeometry(0.003, 0.003, 0.03, 6), 0.092, 0.2, 0, 0.0, 0, -Math.PI / 2));   // ventilek
  // vrtaný brzdový kotouč
  P.add(M.rotor, Kit.at(new THREE.CircleGeometry(0.168, 40), 0.018, 0, 0, 0, Math.PI / 2, 0));
  P.add(M.steel, Kit.at(new THREE.CylinderGeometry(0.168, 0.168, 0.024, 40, 1, true), 0.005, 0, 0, 0, 0, Math.PI / 2));
  return P;
}

function makeCar(envMap) {
  const env = envMap || null, B = CarBody, lin = Kit.lin;
  const root = new THREE.Group();
  root.rotation.order = 'YXZ';

  function std(hex, rough, metal, more) {
    return new THREE.MeshStandardMaterial(Object.assign({ color: lin(hex), roughness: rough, metalness: metal, envMap: env, envMapIntensity: 0.8 }, more || {}));
  }
  const paintDef = { color: lin(0x9c0610), metalness: 0.0, roughness: 0.55, clearcoat: 1, clearcoatRoughness: 0.06, envMap: env, envMapIntensity: 0.7, side: THREE.DoubleSide };
  const paint = new THREE.MeshPhysicalMaterial(paintDef);
  const M = {
    paintPlain: paint,
    gloss: std(0x08090a, 0.12, 0.1),
    trim: std(0x17181a, 0.62, 0),
    dark: std(0x070708, 0.9, 0, { envMapIntensity: 0.15 }),
    gap: new THREE.MeshBasicMaterial({ color: lin(0x120304) }),
    chrome: std(0xdfe3e8, 0.14, 1, { envMapIntensity: 1.1 }),
    steel: std(0x9aa0a6, 0.32, 0.9),
    alloy: std(0xb9bec4, 0.26, 0.85, { side: THREE.DoubleSide }),
    tire: new THREE.MeshLambertMaterial({ color: lin(0x26262a) }),
    glass: std(0x0b1114, 0.04, 0.0, { transparent: true, opacity: 0.66, envMapIntensity: 1.0, depthWrite: false }),
    lens: std(0xffffff, 0.05, 0.0, { transparent: true, opacity: 0.16, envMapIntensity: 1.2, depthWrite: false }),
    lamp: std(0xfff6e0, 0.15, 0.1, { emissive: lin(0xffeec4), emissiveIntensity: 1.5 }),
    drl: new THREE.MeshBasicMaterial({ color: 0xf6fbff }),
    amber: std(0xff8a1a, 0.3, 0, { emissive: lin(0xc25400), emissiveIntensity: 0.55 }),
    reflector: std(0x9c0d10, 0.25, 0.2, { emissive: lin(0x500406), emissiveIntensity: 0.5 }),
    tail: std(0xa01014, 0.25, 0, { emissive: lin(0x3a0606), emissiveIntensity: 1.6 }),
    tailRun: new THREE.MeshBasicMaterial({ color: lin(0xff2a22) }),
    reverse: std(0xc9ccce, 0.2, 0.1, { emissive: lin(0xfff4e0), emissiveIntensity: 0.35 }),
    mirror: std(0xcfe0ea, 0.03, 1, { envMapIntensity: 1.2 }),
    carbon: std(0xffffff, 0.34, 0.1, { envMapIntensity: 0.45, map: Kit.carbonTex(14, 14) }),
    mesh: std(0xffffff, 0.55, 0.3, {
      map: Kit.canvasTex(64, 74, function (g, w, h) {   // voština sání
        g.fillStyle = '#030304'; g.fillRect(0, 0, w, h);
        g.strokeStyle = '#34383d'; g.lineWidth = 5;
        [[32, 18.5], [0, 55.5], [64, 55.5], [32, 92.5], [0, -18.5], [64, -18.5]].forEach(function (c) {
          g.beginPath();
          for (let k = 0; k <= 6; k++) { const a = k / 6 * Math.PI * 2 + Math.PI / 6; g[k ? 'lineTo' : 'moveTo'](c[0] + 36.9 * Math.cos(a), c[1] + 24.6 * Math.sin(a)); }
          g.stroke();
        });
      }, 1, 1)
    }),
    rotor: std(0xffffff, 0.34, 0.7, {
      map: Kit.canvasTex(256, 256, function (g) {
        g.fillStyle = '#777b80'; g.fillRect(0, 0, 256, 256);
        for (let r = 60; r < 128; r += 3) { g.strokeStyle = r % 2 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.12)'; g.beginPath(); g.arc(128, 128, r, 0, 7); g.stroke(); }
        g.fillStyle = '#141516';
        for (let k = 0; k < 24; k++) for (let q = 0; q < 3; q++) { const a = (k + q * 0.33) / 24 * Math.PI * 2, r = 76 + q * 17; g.beginPath(); g.arc(128 + Math.cos(a) * r, 128 + Math.sin(a) * r, 3.6, 0, 7); g.fill(); }
        g.fillStyle = '#4a4d51'; g.beginPath(); g.arc(128, 128, 58, 0, 7); g.fill();
      })
    }),
    sidewall: new THREE.MeshLambertMaterial({
      map: Kit.canvasTex(512, 512, function (g) {
        g.fillStyle = '#222225'; g.fillRect(0, 0, 512, 512);
        g.strokeStyle = '#2c2c2e'; g.lineWidth = 3;
        [204, 246].forEach(function (r) { g.beginPath(); g.arc(256, 256, r, 0, 7); g.stroke(); });
        g.fillStyle = '#d9d6cc'; g.font = 'bold 30px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        ['JIŽNÍ SVAHY', 'ZLÍN 760 05'].forEach(function (t, q) {
          for (let i = 0; i < t.length; i++) {
            const a = q * Math.PI + (i - (t.length - 1) / 2) * 0.112;
            g.save(); g.translate(256, 256); g.rotate(a); g.fillText(t[i], 0, -226); g.restore();
          }
        });
      })
    }),
    calliper: std(0xe0a21a, 0.35, 0.1),
    seat: std(0x222327, 0.8, 0), seatRed: std(0x9c1118, 0.75, 0), suit: std(0x23406e, 0.85, 0), helmet: std(0xf2f0ea, 0.2, 0), cage: std(0x3a3d41, 0.4, 0.3)
  };

  const P = Kit.Parts();          // vnější díly
  const sF = function (x) { return B.sOfX(x, false); }, sR = function (x) { return B.sOfX(x, true); }, sZ = B.sOfZ;
  const S = B.onSkirt, T = B.onTop, CS = B.onCabSide, CT = B.onCabTop;

  // ---- karoserie ----
  const bodyGeo = B.bodyGeometry(), bp = bodyGeo.attributes.position, cols = new Float32Array(bp.count * 3);
  for (let i = 0; i < bp.count; i++) {   // zastínění spodku a lemů blatníků
    const f = 0.55 + 0.45 * Kit.smooth(0.16, 0.5, bp.getY(i));
    cols[i * 3] = cols[i * 3 + 1] = cols[i * 3 + 2] = f;
  }
  bodyGeo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const bodyPaint = new THREE.MeshPhysicalMaterial(Object.assign({ vertexColors: true }, paintDef));
  const body = new THREE.Mesh(bodyGeo, bodyPaint);
  body.castShadow = true;
  root.add(body);
  const cabin = new THREE.Mesh(B.cabinGeometry(), paint);
  cabin.castShadow = true;
  root.add(cabin);

  // podvozek a vnitřky blatníků
  P.add(M.dark, Kit.at(new THREE.BoxGeometry(1.5, 0.02, 1.9), 0, 0.2, -0.15), Kit.at(new THREE.BoxGeometry(1.1, 0.02, 0.98), 0, 0.2, 1.45), Kit.at(new THREE.BoxGeometry(1.1, 0.02, 0.9), 0, 0.2, -1.6));
  B.WZ.forEach(function (z) {
    const a0 = -Math.PI / 2 - 0.42, arc = Math.PI + 0.84, wide = function (y) { return y < 0.36 ? 0.80 : 0.872; };
    const tub = Kit.grid(26, 2, function (i, j) { const a = a0 + arc * i / 25, r = B.AR + 0.004; const y = B.AY + Math.cos(a) * r; return [j ? wide(y) : 0.5, y, z + Math.sin(a) * r]; }, true);
    const tub2 = Kit.grid(26, 2, function (i, j) { const a = a0 + arc * i / 25, r = B.AR + 0.004; const y = B.AY + Math.cos(a) * r; return [j ? wide(y) : 0.5, y, z + Math.sin(a) * r]; }, false);
    P.both(M.dark, tub, tub2, Kit.at(new THREE.CircleGeometry(B.AR, 26), 0.5, B.AY, z, 0, Math.PI / 2, 0));
    // lem blatníku
    const lip = [];
    for (let k = 0; k <= 22; k++) { const a = Math.PI * k / 22, zz = z + Math.cos(a) * (B.AR + 0.001), p = B.skirt(sZ(zz), B.AY + Math.sin(a) * (B.AR + 0.001)); lip.push([p[0] - 0.006, p[1], p[2]]); }
    P.both(M.trim, Kit.tube(lip, 0.009, 44, 6));
  });

  // ---- příď ----
  const uvScale = function (g, sx, sy) { const u = g.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * sx, u.getY(i) * sy); return g; };
  const lowerIn = Kit.round([[-sF(0.47), 0.43], [sF(0.47), 0.43], [sF(0.36), 0.25], [-sF(0.36), 0.25]], 0.035);
  P.add(M.gloss, Kit.patch(S, lowerIn, 0.003, 2));
  P.add(M.mesh, uvScale(Kit.patch(S, Kit.inset(lowerIn, 0.016), 0.006, 2), 22, 4.2));
  P.add(M.trim, Kit.ribbon(S, [[-sF(0.41), 0.34], [sF(0.41), 0.34]], 0.016, 0.014));
  const slot = Kit.round([[-sF(0.40), 0.565], [sF(0.40), 0.565], [sF(0.37), 0.525], [-sF(0.37), 0.525]], 0.018);
  P.add(M.gloss, Kit.patch(S, slot, 0.003, 2));
  P.add(M.mesh, uvScale(Kit.patch(S, Kit.inset(slot, 0.008), 0.005, 2), 20, 1));
  const cornIn = Kit.round([[sF(0.565), 0.44], [sF(0.79), 0.455], [sF(0.80), 0.30], [sF(0.60), 0.255], [sF(0.53), 0.29]], 0.03);
  P.both(M.gloss, Kit.patch(S, cornIn, 0.003, 2));
  P.both(M.mesh, uvScale(Kit.patch(S, Kit.inset(cornIn, 0.014), 0.005, 2), 9, 4));
  P.both(M.drl, Kit.ribbon(S, [[sF(0.79), 0.435], [sF(0.795), 0.325]], 0.011, 0.012));
  // rozdělovač z karbonu
  const lipLine = [];
  for (let i = -30; i <= 30; i++) { const s = i / 30 * (sF(0.83)), p = B.plan(Math.abs(s)); lipLine.push([Math.sign(s) * (p.x + p.nx * 0.018), p.z + p.nz * 0.035]); }
  P.add(M.carbon, Kit.weldSoft(Kit.grid(lipLine.length, 6, function (i, j) {
    const q = lipLine[i], pr = [[0.86, 0.206], [1, 0.206], [1, 0.206], [1, 0.19], [1, 0.19], [0.86, 0.19]][j];
    return [q[0] * (pr[0] < 1 ? 0.93 : 1), pr[1], q[1] - (pr[0] < 1 ? 0.16 : 0)];
  }, true)));
  // světlomety: tmavé pouzdro, dvě čočky, denní svícení a krycí sklo
  const lampO = Kit.round([[sF(0.455), 0.60], [sF(0.62), 0.655], [sF(0.80), 0.70], [sF(0.80) + 0.13, 0.735], [sF(0.80) + 0.09, 0.665], [sF(0.80), 0.61], [sF(0.62), 0.548], [sF(0.48), 0.552]], 0.022);
  P.both(M.gloss, Kit.patch(S, lampO, 0.003, 3));
  P.both(M.drl, Kit.ribbon(S, [[sF(0.485), 0.563], [sF(0.62), 0.560], [sF(0.80), 0.622], [sF(0.80) + 0.075, 0.672]], 0.010, 0.007));
  [[0.575, 0.605, 0.029], [0.695, 0.628, 0.031]].forEach(function (l) {
    const p = S(sF(l[0]), l[1], 0.0), n = new THREE.Vector3(p[3], 0.05, p[5]).normalize(), q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), n);
    const put = function (g, o) { g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(q)); g.translate(p[0] + n.x * o, p[1], p[2] + n.z * o); return g; };
    P.both(M.chrome, put(new THREE.TorusGeometry(l[2], 0.0045, 8, 26), 0.007));
    const sph = new THREE.SphereGeometry(l[2] * 0.93, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2);
    sph.rotateX(Math.PI / 2); sph.scale(1, 1, 0.45);
    P.both(M.lamp, put(sph, 0.004));
  });
  P.both(M.amber, Kit.ribbon(S, [[sF(0.80) + 0.06, 0.700], [sF(0.80) + 0.108, 0.716]], 0.012, 0.008));
  P.both(M.gap, Kit.ribbon(S, lampO, 0.006, 0.002, true));
  // kapota: spáry, průduchy, znak, ostřikovače
  P.both(M.gap, Kit.ribbon(T, [[0.0, 1.86], [0.34, 1.835], [0.50, 1.74], [0.575, 1.5], [0.62, 1.15], [0.64, 0.98]], 0.007, 0.0015));
  const vent = Kit.round([[0.22, 1.42], [0.40, 1.37], [0.43, 1.18], [0.27, 1.23]], 0.025);
  P.both(M.gloss, Kit.patch(T, vent, 0.002, 2));
  for (let k = 0; k < 4; k++) P.both(M.trim, Kit.ribbon(T, [[0.247 + k * 0.012, 1.375 - k * 0.042], [0.395 + k * 0.009, 1.335 - k * 0.042]], 0.012, 0.009));
  const badge = function (p, tilt) {
    const g = new THREE.CylinderGeometry(0.036, 0.038, 0.008, 6); g.rotateX(tilt); g.translate(p[0] + p[3] * 0.004, p[1] + p[4] * 0.004, p[2] + p[5] * 0.004);
    const h = new THREE.CylinderGeometry(0.027, 0.027, 0.011, 6); h.rotateX(tilt); h.translate(p[0] + p[3] * 0.004, p[1] + p[4] * 0.004, p[2] + p[5] * 0.004);
    P.add(M.chrome, Kit.weldSoft(g)); P.add(M.gloss, Kit.weldSoft(h));
  };
  badge(T(0, 1.955, 0), 0.42);
  P.both(M.trim, Kit.at(Kit.rbox(0.03, 0.012, 0.02, 0.005), 0.28, T(0.28, 1.06, 0.004)[1], 1.06));
  // ---- boky ----
  const door = [[0.52, 0.25], [0.60, 0.45], [0.60, 0.70], [0.54, 0.84]], doorR = [[-0.62, 0.845], [-0.66, 0.70], [-0.60, 0.45], [-0.50, 0.25]];
  const toS = function (l) { return l.map(function (p) { return [sZ(p[0]), p[1]]; }); };
  P.both(M.gap, Kit.ribbon(S, toS(door), 0.007, 0.0015), Kit.ribbon(S, toS(doorR), 0.007, 0.0015), Kit.ribbon(S, toS([[0.52, 0.25], [0, 0.243], [-0.50, 0.25]]), 0.006, 0.0015));
  P.both(M.gap, Kit.ribbon(S, toS([[1.56, 0.60], [1.62, 0.70]]), 0.006, 0.0015), Kit.ribbon(S, toS([[-1.86, 0.50], [-1.93, 0.78]]), 0.006, 0.0015));
  P.both(M.gloss, Kit.patch(S, Kit.round(toS([[-0.36, 0.782], [-0.57, 0.788], [-0.57, 0.752], [-0.36, 0.746]]), 0.017), 0.002, 2));
  P.both(paint, Kit.at(Kit.rbox(0.016, 0.018, 0.185, 0.007), S(sZ(-0.465), 0.768, 0.017)[0], 0.768, -0.465, 0, 0.01, 0));
  // průduch za předním kolem
  const gill = Kit.round(toS([[0.735, 0.66], [0.655, 0.685], [0.635, 0.47], [0.74, 0.43]]), 0.02);
  P.both(M.gloss, Kit.patch(S, gill, 0.003, 2));
  [0.62, 0.575, 0.53].forEach(function (y) { P.both(M.trim, Kit.ribbon(S, toS([[0.728, y - 0.01], [0.652, y + 0.008]]), 0.014, 0.009)); });
  // karbonový práh
  P.both(M.carbon, Kit.weldSoft(Kit.grid(24, 5, function (i, j) {
    const z = 0.74 - 1.75 * i / 23, x = B.skirt(sZ(z), 0.25)[0], q = [[-0.03, 0.236], [0.022, 0.226], [0.026, 0.216], [0.022, 0.19], [-0.05, 0.186]][j];
    return [x + q[0], q[1] + 0.012 * Kit.smooth(0.5, 0.74, z), z];
  }, true)));
  // víčko nádrže jen na pravém boku
  const fuel = [];
  for (let k = 0; k < 28; k++) { const a = k / 28 * Math.PI * 2; fuel.push([sZ(-1.02) + Math.cos(a) * 0.07, 0.80 + Math.sin(a) * 0.062]); }
  P.add(M.gap, Kit.mirrorX(Kit.ribbon(S, fuel, 0.006, 0.002, true)));
  P.both(M.amber, Kit.patch(S, Kit.round(toS([[0.80, 0.758], [0.73, 0.762], [0.725, 0.742], [0.795, 0.738]]), 0.008), 0.004, 1));
  // nápis na dveřích (na pravém boku se otočí, aby šel číst)
  const textTex = function (t, w, h, font, fg) {
    return Kit.canvasTex(w, h, function (g) { g.fillStyle = fg; g.font = font; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, w / 2, h / 2 + 2, w - 8); });
  };
  const deco = function (map, rough) { return std(0xffffff, rough || 0.4, 0, { map: map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); };
  M.decal = deco(textTex('the need for zlin', 1024, 96, 'italic 900 74px Arial, Helvetica, sans-serif', '#f4f1e8'));
  const dl = Kit.patch(S, toS([[0.42, 0.345], [-0.44, 0.345], [-0.44, 0.272], [0.42, 0.272]]), 0.004, 3), dr = Kit.mirrorX(dl), du = dr.attributes.uv;
  for (let i = 0; i < du.count; i++) du.setX(i, 1 - du.getX(i));
  P.add(M.decal, dl, dr);

  // ---- kabina: rámečky, skla, stěrače, střecha ----
  const front = B.WIN.front, rear = B.WIN.rear, sideW = B.WIN.side;
  P.add(M.gloss, Kit.patch(CT, Kit.inset(front, -0.008), 0.004, 3, Kit.inset(front, 0.05)), Kit.patch(CT, Kit.inset(rear, -0.008), 0.004, 3, Kit.inset(rear, 0.05)));
  P.add(M.glass, Kit.patch(CT, Kit.inset(front, 0.045), 0.003, 3), Kit.patch(CT, Kit.inset(rear, 0.045), 0.003, 3));
  P.both(M.gloss, Kit.patch(CS, Kit.inset(sideW, -0.006), 0.004, 3, Kit.inset(sideW, 0.032)));
  P.both(M.gloss, Kit.patch(CS, [[-0.40, 0.95], [-0.47, 0.95], [-0.52, 1.205], [-0.45, 1.215]], 0.0045, 2));
  P.both(M.glass, Kit.patch(CS, Kit.inset(sideW, 0.028), 0.003, 3));
  P.both(M.chrome, Kit.ribbon(CS, [[0.62, 0.930], [-0.4, 0.938], [-1.02, 0.957], [-1.125, 1.022]], 0.011, 0.007));
  // pruh na horní hraně čelního skla
  M.strip = deco(Kit.canvasTex(1024, 96, function (g, w, h) {
    g.fillStyle = 'rgba(8,9,10,0.96)'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#f4f1e8'; g.font = '900 66px Arial, Helvetica, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    'ZLÍN'.split('').forEach(function (c, i) { g.fillText(c, w / 2 + (i - 1.5) * 150, h / 2 + 4); });
  }));
  const strip = Kit.patch(CT, [[-0.47, 0.395], [0.47, 0.395], [0.44, 0.30], [-0.44, 0.30]], 0.006, 3), su = strip.attributes.uv;
  for (let i = 0; i < su.count; i++) su.setY(i, 1 - su.getY(i));
  P.add(M.strip, strip);
  [[0.42, 0.915, -0.10, 0.865], [-0.08, 0.915, -0.52, 0.875]].forEach(function (w) {   // stěrače
    const a = CT(w[0], w[1], 0.018), b = CT(w[2], w[3], 0.016), c = CT((w[0] + w[2]) / 2, (w[1] + w[3]) / 2, 0.022);
    P.add(M.trim, Kit.tube([a, c, b], 0.0055, 10, 5), Kit.at(new THREE.CylinderGeometry(0.014, 0.016, 0.022, 10), a[0], a[1], a[2]));
  });
  for (let k = 0; k < 7; k++) P.add(M.gap, Kit.ribbon(CT, [[-0.40, -0.90 - k * 0.078], [0.40, -0.90 - k * 0.078]], 0.0022, 0.005));   // vyhřívání zadního skla
  const finP = CT(0, -0.62, 0);
  P.add(M.gloss, Kit.weldSoft(Kit.grid(12, 9, function (i, j) {   // anténa „ploutev“
    const t = i / 11, a = j / 8 * Math.PI, h = 0.052 * Math.pow(t, 0.8) * (1 - Math.pow(t, 9)), w = 0.022 * Math.sqrt(Math.max(0, Math.sin(Math.PI * Math.min(1, t * 0.9 + 0.08))));
    return [Math.cos(a) * w * (1 - 0.7 * Math.sin(a)), finP[1] - 0.012 + Math.sin(a) * h + 0.004, finP[2] + 0.09 - t * 0.2];
  }, true)));
  // zrcátka
  const mir = new THREE.SphereGeometry(1, 20, 14), mp = mir.attributes.position;
  for (let i = 0; i < mp.count; i++) {
    const x = mp.getX(i), y = mp.getY(i), z = mp.getZ(i), q = function (v, e) { return Math.sign(v) * Math.pow(Math.abs(v), e); };
    mp.setXYZ(i, q(x, 0.7) * 0.098, q(y, 0.7) * 0.058 * (1 + 0.12 * x), Math.max(-0.035, q(z, 0.85) * 0.085));
  }
  mir.computeVertexNormals();
  P.both(paint, Kit.at(mir, 0.93, 1.005, 0.50, 0, 0.12, 0.05));
  P.both(M.gloss, Kit.at(Kit.rbox(0.13, 0.022, 0.05, 0.01), 0.815, 0.955, 0.50, 0, 0, 0.42));
  P.both(M.mirror, Kit.at(new THREE.PlaneGeometry(0.155, 0.082), 0.928, 1.006, 0.462, 0, Math.PI + 0.12, 0));
  P.both(M.amber, Kit.at(Kit.rbox(0.075, 0.009, 0.01, 0.004), 0.955, 0.995, 0.583, 0, 0.28, 0.05));

  // ---- záď ----
  const L = B.LEN, tl = Kit.round([[sR(0.30), 0.795], [sR(0.30), 0.86], [sR(0.60), 0.878], [sR(0.80), 0.885], [sR(0.80) - 0.16, 0.868], [sR(0.80) - 0.10, 0.80], [sR(0.80), 0.765], [sR(0.55), 0.772]], 0.018);
  P.both(M.gloss, Kit.patch(S, tl, 0.003, 3));
  P.add(M.gloss, Kit.patch(S, [[sR(0.31), 0.80], [L, 0.80], [L, 0.855], [sR(0.31), 0.855]], 0.003, 2), Kit.mirrorX(Kit.patch(S, [[sR(0.31), 0.80], [L, 0.80], [L, 0.855], [sR(0.31), 0.855]], 0.003, 2)));
  P.both(M.tailRun, Kit.ribbon(S, [[sR(0.02), 0.846], [sR(0.33), 0.847], [sR(0.62), 0.863], [sR(0.80), 0.870], [sR(0.80) - 0.11, 0.857]], 0.010, 0.008));
  for (let k = 0; k < 5; k++) {   // segmenty brzdových světel
    const a = 0.415 + k * 0.078, y = 0.787 + (k === 0 ? 0.004 : 0);
    P.both(M.tail, Kit.patch(S, Kit.round([[sR(a), y], [sR(a + 0.062), y], [sR(a + 0.066), y + 0.052], [sR(a + 0.006), y + 0.050]], 0.008), 0.008, 2));
  }
  P.both(M.reverse, Kit.patch(S, Kit.round([[sR(0.325), 0.79], [sR(0.40), 0.79], [sR(0.404), 0.833], [sR(0.325), 0.831]], 0.008), 0.008, 1));
  P.both(M.gap, Kit.ribbon(S, tl, 0.005, 0.002, true));
  // spára víka kufru, hrana spoileru, třetí brzdové světlo
  P.both(M.gap, Kit.ribbon(T, [[0.60, -1.60], [0.64, -1.80], [0.665, -2.02]], 0.007, 0.0015), Kit.ribbon(S, [[sR(0.665), 0.93], [sR(0.655), 0.885]], 0.007, 0.0015), Kit.ribbon(S, [[sR(0.30), 0.79], [sR(0.285), 0.60], [sR(0.24), 0.572], [L, 0.572]], 0.006, 0.0015));
  const wing = Kit.weldSoft(Kit.grid(41, 6, function (i, j) {
    const x = -0.76 + 1.52 * i / 40, u = Math.abs(x) / 0.76, z = -2.115 + 0.17 * Math.pow(u, 3), e = 1 - Math.pow(u, 8), q = [[0.16, 0.0], [0.06, 0.018], [-0.035, 0.05], [-0.042, 0.043], [-0.03, 0.028], [0.02, -0.02]][j];
    return [x, 0.985 - 0.03 * u * u + q[1] * (0.35 + 0.65 * e), z + q[0] * (0.5 + 0.5 * e)];
  }, true));
  P.add(M.carbon, wing);
  P.add(M.tail, Kit.at(Kit.rbox(0.42, 0.012, 0.012, 0.004), 0, 1.0, -2.143));
  // značka s osvětlením, znak, nápisy
  const plateMat = std(0xffffff, 0.45, 0, { map: makePlateTexture('1Z2 3456') });
  P.add(M.gloss, Kit.patch(S, Kit.round([[L - 0.0001, 0.735], [sR(0.30), 0.735], [sR(0.275), 0.585], [L - 0.0001, 0.585]], 0.0), 0.002, 2), Kit.mirrorX(Kit.patch(S, Kit.round([[L - 0.0001, 0.735], [sR(0.30), 0.735], [sR(0.275), 0.585], [L - 0.0001, 0.585]], 0.0), 0.002, 2)));
  P.add(plateMat, Kit.at(new THREE.PlaneGeometry(0.50, 0.112), 0, 0.655, S(L, 0.655, 0)[2] - 0.014, 0, Math.PI, 0));
  P.add(M.trim, Kit.at(Kit.rbox(0.53, 0.138, 0.012, 0.006), 0, 0.655, S(L, 0.655, 0)[2] - 0.006), Kit.at(Kit.rbox(0.30, 0.014, 0.025, 0.006), 0, 0.735, S(L, 0.735, 0)[2] - 0.012));
  P.both(M.lamp, Kit.at(new THREE.BoxGeometry(0.03, 0.004, 0.012), 0.09, 0.727, S(L, 0.735, 0)[2] - 0.016));
  P.add(plateMat, Kit.at(new THREE.PlaneGeometry(0.50, 0.112), 0, 0.352, S(0, 0.352, 0)[2] + 0.034));
  P.add(M.trim, Kit.at(Kit.rbox(0.53, 0.138, 0.02, 0.006), 0, 0.352, S(0, 0.352, 0)[2] + 0.022));
  badge(S(L, 0.905, 0), Math.PI / 2 + 0.05);
  M.script = deco(textTex('ZLÍN', 256, 64, 'italic 900 52px Arial, Helvetica, sans-serif', '#dfe3e8'), 0.25);
  const sc = S(sR(0.52), 0.70, 0.006);
  P.add(M.script, Kit.at(new THREE.PlaneGeometry(0.16, 0.04), sc[0], sc[1], sc[2], 0, Math.atan2(sc[3], sc[5]), 0));
  // spodní nárazník: difuzor, odrazky, výfuky
  const dif = Kit.round([[L - 0.0001, 0.40], [sR(0.60), 0.40], [sR(0.72), 0.33], [sR(0.70), 0.215], [L - 0.0001, 0.215]], 0);
  P.both(M.carbon, uvScale(Kit.patch(S, dif, 0.004, 3), 0.5, 0.2));
  [0, 0.13, 0.26].forEach(function (x) {
    const p0 = S(sR(Math.max(0.001, x)), 0.30, 0)[2];
    const f = Kit.extrudeX([[p0 + 0.10, 0.185], [p0 - 0.045, 0.20], [p0 - 0.012, 0.365], [p0 + 0.02, 0.38], [p0 + 0.10, 0.3]], x - 0.006, x + 0.006, 0);
    if (x) P.both(M.trim, f); else P.add(M.trim, f);
  });
  P.both(M.reflector, Kit.patch(S, Kit.round([[sR(0.66), 0.468], [sR(0.80), 0.474], [sR(0.80), 0.446], [sR(0.67), 0.442]], 0.008), 0.004, 2));
  P.both(M.gap, Kit.ribbon(S, [[L, 0.505], [sR(0.5), 0.505], [sR(0.78), 0.515]], 0.005, 0.0015));
  [0.415, 0.525].forEach(function (x) {
    const pr = [[0.040, 0], [0.047, 0.004], [0.049, 0.012], [0.046, 0.09], [0.046, 0.16]], inn = [[0.041, 0.0], [0.039, 0.10], [0.0, 0.10]];
    const g = new THREE.LatheGeometry(pr.map(function (p) { return new THREE.Vector2(p[0], p[1]); }), 24), h = new THREE.LatheGeometry(inn.slice().reverse().map(function (p) { return new THREE.Vector2(p[0], p[1]); }), 24);
    P.both(M.steel, Kit.at(g, x, 0.292, -2.215, Math.PI / 2, 0, 0));
    P.both(M.dark, Kit.at(h, x, 0.292, -2.214, Math.PI / 2, 0, 0), Kit.at(new THREE.CircleGeometry(0.062, 20), x, 0.292, S(sR(x), 0.292, 0.006)[2], 0, Math.PI, 0));
  });
  [0.30, 0.62].forEach(function (x) { const p = S(sR(x), 0.545, 0.002); P.both(M.trim, Kit.at(new THREE.CircleGeometry(0.011, 12), p[0], p[1], p[2], 0, Math.atan2(p[3], p[5]), 0)); });

  // ---- interiér viditelný přes skla ----
  P.add(M.dark, Kit.at(new THREE.BoxGeometry(1.46, 0.02, 2.0), 0, 0.42, -0.3), Kit.at(Kit.rbox(1.38, 0.2, 0.34, 0.06), 0, 0.85, 0.66), Kit.at(new THREE.BoxGeometry(1.4, 0.45, 0.03), 0, 0.66, -1.22), Kit.at(new THREE.BoxGeometry(1.2, 0.02, 0.5), 0, 0.875, -1.2));
  P.both(M.dark, Kit.at(new THREE.BoxGeometry(0.03, 0.40, 2.0), 0.74, 0.645, -0.28));
  [1, -1].forEach(function (sd) {
    const x = sd * 0.36, z = -0.42;
    P.add(M.seat, Kit.at(Kit.rbox(0.46, 0.13, 0.5, 0.05), x, 0.52, z + 0.22), Kit.at(Kit.rbox(0.44, 0.62, 0.12, 0.05), x, 0.82, z - 0.10, -0.2), Kit.at(Kit.rbox(0.25, 0.18, 0.1, 0.045), x, 1.13, z - 0.175, -0.2),
      Kit.at(Kit.rbox(0.09, 0.5, 0.17, 0.04), x + 0.2, 0.80, z - 0.04, -0.2), Kit.at(Kit.rbox(0.09, 0.5, 0.17, 0.04), x - 0.2, 0.80, z - 0.04, -0.2));
    P.add(M.seatRed, Kit.at(new THREE.BoxGeometry(0.03, 0.62, 0.004), x + 0.08, 0.84, z - 0.166, -0.2), Kit.at(new THREE.BoxGeometry(0.03, 0.62, 0.004), x - 0.08, 0.84, z - 0.166, -0.2));
  });
  // řidič: helma s hledím, trup a ruce na volantu
  P.add(M.suit, Kit.at(new THREE.SphereGeometry(1, 16, 12), 0.36, 0.84, -0.36, -0.1, 0, 0, 0.2, 0.28, 0.13),
    Kit.tube([[0.54, 0.98, -0.36], [0.60, 0.82, -0.12], [0.49, 0.88, 0.16]], 0.048, 14, 8), Kit.tube([[0.18, 0.98, -0.36], [0.12, 0.82, -0.12], [0.23, 0.88, 0.16]], 0.048, 14, 8));
  P.add(M.helmet, Kit.at(new THREE.SphereGeometry(1, 22, 16), 0.36, 1.105, -0.34, 0, 0, 0, 0.122, 0.132, 0.145));
  P.add(M.gloss, Kit.at(new THREE.SphereGeometry(1, 22, 10, Math.PI * 0.12, Math.PI * 0.76, Math.PI * 0.36, Math.PI * 0.25), 0.36, 1.105, -0.336, 0, 0, 0, 0.125, 0.135, 0.149));
  P.add(M.seatRed, Kit.at(new THREE.TorusGeometry(0.1335, 0.012, 6, 28, Math.PI), 0.36, 1.105, -0.34, 0, Math.PI / 2, 0));
  P.add(M.trim, Kit.at(new THREE.TorusGeometry(0.175, 0.014, 8, 28), 0.36, 0.875, 0.19, -0.4));
  // ochranný oblouk
  P.add(M.cage, Kit.tube([[0.63, 0.45, -0.70], [0.62, 0.92, -0.70], [0.52, 1.13, -0.70], [0.36, 1.19, -0.70], [-0.36, 1.19, -0.70], [-0.52, 1.13, -0.70], [-0.62, 0.92, -0.70], [-0.63, 0.45, -0.70]], 0.019, 60, 8),
    Kit.tube([[0.50, 1.12, -0.70], [-0.60, 0.62, -0.70]], 0.016, 8, 8), Kit.tube([[0.44, 1.15, -0.70], [0.46, 0.86, -1.25]], 0.016, 8, 8), Kit.tube([[-0.44, 1.15, -0.70], [-0.46, 0.86, -1.25]], 0.016, 8, 8));
  P.add(M.mirror, Kit.at(Kit.rbox(0.2, 0.055, 0.015, 0.006), 0, 1.20, 0.27));

  const extra = P.build(root);
  extra.forEach(function (m) { if (m.material === M.glass || m.material === M.lens) m.renderOrder = 2; });

  // ---- kola ----
  const proto = new THREE.Group();
  const wp = carWheel(M);
  wp.build(proto);
  const cal = (function () {   // brzdový třmen
    const g = [];
    for (let i = 0; i <= 8; i++) g.push(i / 8);
    return Kit.weldSoft(Kit.grid(9, 7, function (i, j) {
      const a = -0.5 + g[i], q = [[0.118, 0.022], [0.118, 0.044], [0.175, 0.046], [0.187, 0.03], [0.187, -0.02], [0.118, -0.03], [0.118, 0.022]][j];
      return [q[1], Math.cos(a) * q[0], Math.sin(a) * q[0]];
    }, false));
  })();
  M.calliper.side = THREE.DoubleSide;
  const wheels = [];
  [[1, 1.15, true], [-1, 1.15, true], [1, -1.45, false], [-1, -1.45, false]].forEach(function (w) {
    const pivot = new THREE.Group(), spin = new THREE.Group(), faceOut = proto.clone(), holder = new THREE.Group();
    pivot.position.set(w[0] * 0.80, 0.322, w[1]);
    if (w[0] < 0) { faceOut.rotation.y = Math.PI; holder.rotation.y = Math.PI; }
    faceOut.traverse(function (o) { if (o.isMesh && o.material === M.tire) o.castShadow = true; });
    spin.add(faceOut);
    const c = new THREE.Mesh(cal, M.calliper);
    c.rotation.x = (w[1] > 0 ? -1 : 1) * w[0] * 1.35;
    holder.add(c);
    pivot.add(spin, holder);
    root.add(pivot);
    wheels.push({ pivot: pivot, spin: spin, front: w[2] });
  });

  const pivots = wheels.map(function (w) { return w.pivot; });
  // v pohledu z kabiny auto zvenku nekreslíme, karoserie ale dál vrhá stín na silnici
  const ghost = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
  function setInside(on) {
    extra.forEach(function (m) { m.visible = !on; });
    pivots.forEach(function (p) { p.visible = !on; });
    body.material = on ? ghost : bodyPaint;
    cabin.material = on ? ghost : paint;
  }
  return {
    root: root, cabin: cabin, wheels: wheels, tailMats: [M.tail], reverseMat: M.reverse, setInside: setInside, paint: bodyPaint, bodyGeo: bodyGeo, mats: M,
    exhaust: [{ x: -0.47, y: 0.292, z: -2.24 }, { x: 0.47, y: 0.292, z: -2.24 }]
  };
}
