// Jízdní efekty: výfuk, kouř pneumatik, prach mimo silnici, stopy smyku, jiskry při nárazu a kapající nafta.
// Vše je předalokované. Náhodu řídí vlastní seed, ať se obraz při stejném průběhu nemění.
const Fx = (function () {
  const SMOKE_N = 96;
  const SPARK_N = 32;
  const SOOT_N = 200;
  const SKID_N = 140;
  const DRIP_N = 24;    // kapky nafty ve vzduchu
  const SPOT_N = 420;   // skvrny po nich na zemi; nejstarší se přepisují

  let seed = 20261215;
  function rnd() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  const _v = new THREE.Vector3();
  const skidX = new Float32Array(6);
  const skidZ = new Float32Array(6);
  let smoke, sparks, soot, skid, skidCursor, exhaustAcc, tireAcc, lastGear, lastGas, puff = 0, sootAcc = 0;
  let leak, dripAcc = 0;
  const lastSkid = [
    { x: 0, z: 0, on: false },
    { x: 0, z: 0, on: false }
  ];

  // more: grow = kolikrát částice naroste, fade = jak rychle bledne, drag = odpor vzduchu,
  // world = velikost v metrech (jinak v bodech obrazu), taková částice těsně před kamerou zmizí, ať nezakryje výhled
  function makeSystem(count, blending, gravity, more) {
    const O = Object.assign({ grow: 1.8, fade: 2, drag: 0, world: false }, more);
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const life = new Float32Array(count);
    const size = new Float32Array(count);
    const size0 = new Float32Array(count);
    const vel = new Float32Array(count * 3);
    const maxL = new Float32Array(count);
    const age = new Float32Array(count);
    const power = new Float32Array(count);
    for (let i = 0; i < count; i++) pos[i * 3 + 1] = -80;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aLife', new THREE.BufferAttribute(life, 1));
    geo.setAttribute('aSize', new THREE.BufferAttribute(size, 1));
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: blending,
      fog: false,
      toneMapped: blending !== THREE.AdditiveBlending,
      uniforms: { uHalf: { value: 300 } },
      vertexShader: [
        'attribute float aLife;',
        'attribute float aSize;',
        'attribute vec3 color;',
        'uniform float uHalf;',
        'varying float vLife;',
        'varying vec3 vColor;',
        'void main() {',
        '  vLife = aLife;',
        '  vColor = color;',
        '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
        O.world ? '  gl_PointSize = aSize * projectionMatrix[1][1] * uHalf / max(0.5, -mv.z); vLife *= smoothstep(1.2, 5.0, -mv.z);'
          : '  gl_PointSize = aSize * (150.0 / max(1.0, -mv.z));',
        '  gl_Position = projectionMatrix * mv;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'varying float vLife;',
        'varying vec3 vColor;',
        'void main() {',
        '  vec2 p = gl_PointCoord - vec2(0.5);',
        '  float d = length(p);',
        '  if (d > 0.5 || vLife < 0.02) discard;',
        O.world ? '  float n = fract(vColor.r * 971.0) * 40.0; d += sin(p.x * 19.0 + n) * sin(p.y * 16.0 + n * 1.7) * 0.055;' : '',   // potrhané okraje oblaku
        '  float a = smoothstep(0.5, 0.08, d) * vLife;',
        O.world ? '  gl_FragColor = vec4(vColor + vec3(0.085, 0.082, 0.078) * clamp(0.35 - p.y * 1.8, 0.0, 1.0), a);' : '  gl_FragColor = vec4(vColor, a);',   // shora na něj svítí obloha
        '}'
      ].join('\n')
    });
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    points.renderOrder = 3;
    if (O.world) points.onBeforeRender = function (renderer) {   // výška obrazu, do kterého se právě kreslí (displej nebo zpětné zrcátko)
      const target = renderer.getRenderTarget();
      mat.uniforms.uHalf.value = (target ? target.height : renderer.domElement.height) / 2;
      mat.uniformsNeedUpdate = true;
    };
    let cursor = 0;
    return {
      points: points,
      spawn: function (x, y, z, vx, vy, vz, r, g, b, sz, dur, strength) {
        const i = cursor;
        cursor = (cursor + 1) % count;
        const i3 = i * 3;
        pos[i3] = x; pos[i3 + 1] = y; pos[i3 + 2] = z;
        vel[i3] = vx; vel[i3 + 1] = vy; vel[i3 + 2] = vz;
        col[i3] = r; col[i3 + 1] = g; col[i3 + 2] = b;
        size0[i] = sz; size[i] = sz;
        power[i] = strength || 1;
        maxL[i] = dur; age[i] = 0; life[i] = power[i];
      },
      step: function (dt) {
        for (let i = 0; i < count; i++) {
          if (maxL[i] <= 0) continue;
          age[i] += dt;
          const u = age[i] / maxL[i];
          const i3 = i * 3;
          if (u >= 1) {
            maxL[i] = 0; life[i] = 0; pos[i3 + 1] = -80;
            continue;
          }
          pos[i3] += vel[i3] * dt;
          pos[i3 + 1] += vel[i3 + 1] * dt;
          pos[i3 + 2] += vel[i3 + 2] * dt;
          vel[i3 + 1] += gravity * dt;
          if (O.drag) { const k = Math.exp(-O.drag * dt); vel[i3] *= k; vel[i3 + 1] *= k; vel[i3 + 2] *= k; }
          life[i] = Math.pow(1 - u, O.fade) * power[i];
          size[i] = size0[i] * (1 + u * O.grow);
        }
        geo.attributes.position.needsUpdate = true;
        geo.attributes.color.needsUpdate = true;
        geo.attributes.aLife.needsUpdate = true;
        geo.attributes.aSize.needsUpdate = true;
      },
      clear: function () {
        for (let i = 0; i < count; i++) {
          maxL[i] = 0; life[i] = 0; pos[i * 3 + 1] = -80;
        }
        geo.attributes.position.needsUpdate = true;
        geo.attributes.aLife.needsUpdate = true;
      }
    };
  }

  function makeSkids() {
    const pos = new Float32Array(SKID_N * 18);
    const fade = new Float32Array(SKID_N * 6);
    const slotFade = new Float32Array(SKID_N);
    for (let i = 0; i < pos.length; i += 3) pos[i + 1] = -80;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aFade', new THREE.BufferAttribute(fade, 1));
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      vertexShader: 'attribute float aFade; varying float vFade; void main(){ vFade = aFade; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying float vFade; void main(){ if (vFade < 0.03) discard; gl_FragColor = vec4(0.07, 0.06, 0.05, vFade); }'
    });
    const mesh = new THREE.Mesh(geo, mat);
    mesh.frustumCulled = false;
    mesh.renderOrder = 2;
    return { pos: pos, fade: fade, slotFade: slotFade, geo: geo, mesh: mesh };
  }

  function writeSkid(slot, x, y, z, yaw, strength) {
    const hx = Math.cos(yaw) * 0.075;
    const hz = -Math.sin(yaw) * 0.075;
    const fx = Math.sin(yaw) * 0.32;
    const fz = Math.cos(yaw) * 0.32;
    const x0 = x - fx, z0 = z - fz, x1 = x + fx, z1 = z + fz;
    skidX[0] = x0 - hx; skidZ[0] = z0 - hz;
    skidX[1] = x0 + hx; skidZ[1] = z0 + hz;
    skidX[2] = x1 + hx; skidZ[2] = z1 + hz;
    skidX[3] = x0 - hx; skidZ[3] = z0 - hz;
    skidX[4] = x1 + hx; skidZ[4] = z1 + hz;
    skidX[5] = x1 - hx; skidZ[5] = z1 - hz;
    const base = slot * 6;
    for (let k = 0; k < 6; k++) {
      const vi = (base + k) * 3;
      skid.pos[vi] = skidX[k];
      skid.pos[vi + 1] = y;
      skid.pos[vi + 2] = skidZ[k];
      skid.fade[base + k] = strength;
    }
    skid.slotFade[slot] = strength;
  }

  // Netěsná nádrž: za jízdy odkapává nafta, padá s setrvačností auta a na zemi po ní zůstane mastná skvrna
  function makeLeak() {
    const R = 0.036;
    const drop = new THREE.SphereGeometry(R, 10, 10);
    const p = drop.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i) / R;
      if (y > 0) { const k = 1 - y * y * 0.85; p.setXYZ(i, p.getX(i) * k, p.getY(i) * 2.8, p.getZ(i) * k); }   // nahoře špička
    }
    drop.computeVertexNormals();
    const drops = new THREE.InstancedMesh(drop, new THREE.MeshLambertMaterial({ color: Kit.lin(0xf0b838), emissive: Kit.lin(0x7a5408) }), DRIP_N);
    drops.frustumCulled = false;
    const pos = new Float32Array(SPOT_N * 18);
    const uv = new Float32Array(SPOT_N * 12);
    const seedAt = new Float32Array(SPOT_N * 6);
    const corner = [0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1];
    for (let i = 1; i < pos.length; i += 3) pos[i] = -80;
    for (let i = 0; i < SPOT_N; i++) uv.set(corner, i * 12);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    geo.setAttribute('aSeed', new THREE.BufferAttribute(seedAt, 1));
    const mat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -3,
      polygonOffsetUnits: -3,
      vertexShader: 'attribute float aSeed; varying vec2 vP; varying float vSeed; void main(){ vP = uv * 2.0 - 1.0; vSeed = aSeed; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: [
        'varying vec2 vP;',
        'varying float vSeed;',
        'void main() {',
        '  float a = atan(vP.y, vP.x);',
        '  float r = length(vP) * (1.0 + 0.17 * sin(a * 3.0 + vSeed) + 0.11 * sin(a * 7.0 + vSeed * 2.3));',
        '  float blot = smoothstep(0.80, 0.58, r);',
        '  float splash = smoothstep(0.15, 0.08, length(vP - 0.80 * vec2(cos(vSeed * 3.0), sin(vSeed * 3.0))));',
        '  float alpha = max(blot, splash) * 0.82;',
        '  if (alpha < 0.03) discard;',
        '  vec3 sheen = 0.5 + 0.5 * cos(6.283 * (r * 2.1 + vec3(0.0, 0.33, 0.67)));',   // duhový lesk mastné skvrny
        '  gl_FragColor = vec4(mix(vec3(0.030, 0.023, 0.012), sheen * 0.22, 0.55 * smoothstep(0.32, 0.62, r) * blot), alpha);',
        '}'
      ].join('\n')
    });
    const spots = new THREE.Mesh(geo, mat);
    spots.frustumCulled = false;
    spots.renderOrder = 2;
    const air = [];
    for (let i = 0; i < DRIP_N; i++) air.push({ on: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 });
    return { drops: drops, spots: spots, geo: geo, pos: pos, seed: seedAt, air: air, next: 0, spot: 0, m: new THREE.Matrix4() };
  }

  function stain(x, z, yaw, long, wide, surfaceAt) {
    const i = leak.spot;
    leak.spot = (i + 1) % SPOT_N;
    const fx = Math.sin(yaw) * long, fz = Math.cos(yaw) * long, sx = Math.cos(yaw) * wide, sz = -Math.sin(yaw) * wide;
    const at = [-1, -1, 1, -1, 1, 1, -1, -1, 1, 1, -1, 1], id = rnd() * 6.283;
    for (let k = 0; k < 6; k++) {
      const u = at[k * 2], v = at[k * 2 + 1];
      const px = x + sx * u + fx * v, pz = z + sz * u + fz * v;
      leak.pos.set([px, surfaceAt(px, pz) + 0.038, pz], (i * 6 + k) * 3);   // každý roh zvlášť, ať skvrna leží i ve svahu
      leak.seed[i * 6 + k] = id;
    }
    leak.geo.attributes.position.needsUpdate = true;
    leak.geo.attributes.aSeed.needsUpdate = true;
  }

  function stepDrips(h, surfaceAt) {
    for (let i = 0; i < DRIP_N; i++) {
      const d = leak.air[i];
      if (d.on) {
        d.vy -= 9.8 * h;
        const k = Math.exp(-0.8 * h);   // vzduch kapku brzdí, takže za autem lehce zaostává
        d.vx *= k; d.vz *= k;
        d.x += d.vx * h; d.y += d.vy * h; d.z += d.vz * h;
        if (d.y <= surfaceAt(d.x, d.z) + 0.04) {
          d.on = false;
          const sp = Math.hypot(d.vx, d.vz), wide = 0.11 + rnd() * 0.09;
          stain(d.x, d.z, sp > 0.5 ? Math.atan2(d.vx, d.vz) : 0, wide * (1 + Math.min(sp, 30) * 0.035), wide, surfaceAt);   // v rychlosti se rozstříkne do délky
        }
      }
      if (d.on) leak.m.makeTranslation(d.x, d.y, d.z); else leak.m.makeScale(0, 0, 0);
      leak.drops.setMatrixAt(i, leak.m);
    }
    leak.drops.instanceMatrix.needsUpdate = true;
  }

  function drip(h, car, veh) {
    if (veh.speed < 0.8) return;
    dripAcc += h * (5 + Math.min(veh.speed, 35) * 0.3);
    if (dripAcc < 1) return;
    dripAcc = rnd() * 0.5;   // kapky nepadají jako metronom
    const d = leak.air[leak.next];
    leak.next = (leak.next + 1) % DRIP_N;
    _v.set(car.leak.x + (rnd() - 0.5) * 0.07, car.leak.y, car.leak.z + (rnd() - 0.5) * 0.07);
    car.root.localToWorld(_v);
    d.on = true;
    d.x = _v.x; d.y = _v.y; d.z = _v.z;
    d.vx = veh.vx * 0.96; d.vy = -0.2; d.vz = veh.vz * 0.96;
  }

  function clearLeak() {
    if (!leak) return;
    for (let i = 0; i < DRIP_N; i++) leak.air[i].on = false;
    for (let i = 1; i < leak.pos.length; i += 3) leak.pos[i] = -80;
    leak.geo.attributes.position.needsUpdate = true;
    leak.spot = leak.next = dripAcc = 0;
    stepDrips(0, function () { return 0; });
  }

  function create(scene) {
    smoke = makeSystem(SMOKE_N, THREE.NormalBlending, -0.35);
    sparks = makeSystem(SPARK_N, THREE.AdditiveBlending, -9);
    soot = makeSystem(SOOT_N, THREE.NormalBlending, 0.7, { grow: 4.2, fade: 1.35, drag: 1.5, world: true });
    skid = makeSkids();
    scene.add(soot.points);
    scene.add(smoke.points);
    scene.add(sparks.points);
    scene.add(skid.mesh);
    leak = makeLeak();
    scene.add(leak.spots);
    scene.add(leak.drops);
    clearLeak();
    skidCursor = 0;
    exhaustAcc = 0;
    tireAcc = 0;
    lastGear = 1;
    lastGas = 0;
    return Fx;
  }

  function clearSkids() {
    if (!skid) return;
    for (let i = 0; i < SKID_N; i++) skid.slotFade[i] = 0;
    for (let i = 0; i < skid.fade.length; i++) skid.fade[i] = 0;
    for (let i = 0; i < skid.pos.length; i += 3) skid.pos[i + 1] = -80;
    skid.geo.attributes.position.needsUpdate = true;
    skid.geo.attributes.aFade.needsUpdate = true;
    lastSkid[0].on = false;
    lastSkid[1].on = false;
  }

  function reset() {
    exhaustAcc = 0;
    tireAcc = 0;
    lastGear = 1;
    lastGas = 0;
    if (smoke) smoke.clear();
    if (sparks) sparks.clear();
    if (soot) soot.clear();
    puff = sootAcc = 0;
    clearSkids();
    clearLeak();
  }

  function popExhaust(car, pose) {
    if (!sparks || !car) return;
    if (car.soot) { puff = 1; return; }   // diesel nestřílí, jen odfoukne saze
    for (let e = 0; e < car.exhaust.length; e++) {
      const p = car.exhaust[e];
      _v.set(p.x, p.y, p.z);
      car.root.localToWorld(_v);
      const back = 2.2;
      sparks.spawn(
        _v.x, _v.y, _v.z,
        -Math.sin(pose.th) * back, 0.35, -Math.cos(pose.th) * back,
        1, 0.42, 0.12,
        0.18, 0.14
      );
      smoke.spawn(
        _v.x, _v.y, _v.z,
        -Math.sin(pose.th) * 1.2, 0.4, -Math.cos(pose.th) * 1.2,
        0.45, 0.28, 0.16,
        0.34, 0.4
      );
    }
  }

  // Starý diesel: při sešlápnutí plynu, rozjezdu a po přeřazení vyvalí hustý černý oblak, pod plynem kouří pořád
  // a na volnoběh jen šedivě čoudí. Oblak se za vozem rozplývá, kus cesty ho auto strhává s sebou.
  function diesel(h, car, veh, gas, pose) {
    if (gas && !lastGas) puff = 1;
    puff = Math.max(puff * Math.exp(-h * 0.9), gas * Math.min(1, veh.wspin * 1.6));
    const load = gas * (0.62 + 0.38 * puff), sx = Math.sin(pose.th), cz = Math.cos(pose.th);
    sootAcc += h * (5 + load * (68 + veh.speed * 1.4));   // rychlejší auto roztáhne oblak na delší kus cesty
    for (let n = 0; sootAcc >= 1 && n < 6; n++) {
      sootAcc -= 1;
      const p = car.exhaust[0], back = 1.2 + gas * 1.6 + rnd() * 0.9, tow = 0.24 + rnd() * 0.06, shade = 0.16 - 0.15 * load + rnd() * 0.02;
      _v.set(p.x, p.y, p.z - rnd() * veh.speed * h);   // rozložené po dráze, ať za rychlým autem nejsou mezery
      car.root.localToWorld(_v);
      soot.spawn(
        _v.x, _v.y, _v.z,
        veh.vx * tow - sx * back + (rnd() - 0.5) * 0.9, 0.35 + rnd() * 0.7, veh.vz * tow - cz * back + (rnd() - 0.5) * 0.9,
        shade, shade * 0.96, shade * 0.92,
        0.26 + load * 0.16 + rnd() * 0.08,
        0.7 + load * 0.8 + rnd() * 0.5,
        0.18 + load * 0.50
      );
    }
  }

  function burst(x, y, z, speed) {
    if (!sparks) return;
    const n = Math.max(4, Math.min(12, Math.round(speed * 0.7)));
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2;
      const sp = 1.5 + rnd() * (2 + speed * 0.25);
      sparks.spawn(
        x, y, z,
        Math.cos(a) * sp, 1.2 + rnd() * 3.5, Math.sin(a) * sp,
        1, 0.62 + rnd() * 0.3, 0.18,
        0.08 + rnd() * 0.06,
        0.12 + rnd() * 0.16
      );
    }
  }

  function dropSkid(which, x, z, y, yaw) {
    const prev = lastSkid[which];
    const dx = x - prev.x, dz = z - prev.z;
    if (prev.on && dx * dx + dz * dz < 0.09) return;
    prev.x = x; prev.z = z; prev.on = true;
    writeSkid(skidCursor, x, y, z, yaw, 0.72);
    skidCursor = (skidCursor + 1) % SKID_N;
    skid.geo.attributes.position.needsUpdate = true;
    skid.geo.attributes.aFade.needsUpdate = true;
  }

  function fadeSkids(dt) {
    const k = Math.exp(-dt * 0.055);
    let dirty = false;
    for (let i = 0; i < SKID_N; i++) {
      if (skid.slotFade[i] < 0.03) continue;
      skid.slotFade[i] *= k;
      const f = skid.slotFade[i];
      const base = i * 6;
      for (let v = 0; v < 6; v++) skid.fade[base + v] = f;
      dirty = true;
    }
    if (dirty) skid.geo.attributes.aFade.needsUpdate = true;
  }

  function update(dt, car, veh, inp, pose, surfaceAt, onRoad, alive) {
    if (!smoke) return;
    const h = Math.min(dt, 0.05);
    smoke.step(h);
    sparks.step(h);
    soot.step(h);
    fadeSkids(h);
    stepDrips(h, surfaceAt);
    if (!alive || !car || !veh) return;
    if (car.leak) drip(h, car, veh);
    const root = car.root;

    const gas = inp.gas ? 1 : 0;
    exhaustAcc += car.soot ? 0 : h * (1.5 + gas * 7 + veh.rpm / 2800);
    if (car.soot) diesel(h, car, veh, gas, pose);
    let spawned = 0;
    while (exhaustAcc >= 1 && spawned < 3) {
      exhaustAcc -= 1;
      spawned++;
      for (let e = 0; e < car.exhaust.length; e++) {
        const p = car.exhaust[e];
        _v.set(p.x, p.y, p.z);
        root.localToWorld(_v);
        const back = 0.8 + gas * 1.4 + rnd() * 0.4;
        const fx = -Math.sin(pose.th) * back;
        const fz = -Math.cos(pose.th) * back;
        const warm = gas ? 0.22 : 0.12;
        smoke.spawn(
          _v.x, _v.y, _v.z,
          fx + (rnd() - 0.5) * 0.35, 0.45 + rnd() * 0.35, fz + (rnd() - 0.5) * 0.35,
          warm, warm * 0.85, warm * 0.7,
          0.28 + gas * 0.12,
          0.45 + rnd() * 0.35
        );
      }
    }

    const slide = Math.abs(veh.vl || 0);
    const drift = (slide > 2.3 && veh.speed > 6) || (inp.hand && veh.speed > 5) || veh.wspin > 0.4;
    const airborne = veh.air > 0.08;
    const pulls = !!car.frontDrive && veh.wspin > 0.4 && slide <= 2.3 && !inp.hand;   // s předním pohonem se protáčejí přední kola
    if (drift && !airborne) tireAcc += h * (8 + slide * 2);
    else tireAcc = Math.max(0, tireAcc - h * 4);
    const wheels = car.wheels;
    let tireSpawned = 0;
    while (tireAcc >= 1 && tireSpawned < 4) {
      tireAcc -= 1;
      tireSpawned++;
      for (let w = 0; w < wheels.length; w++) {
        const wheel = wheels[w];
        if (wheel.front !== pulls && onRoad && !inp.hand) continue;
        wheel.pivot.getWorldPosition(_v);
        const y = surfaceAt(_v.x, _v.z) + 0.08;
        if (onRoad) {
          smoke.spawn(
            _v.x, y, _v.z,
            (rnd() - 0.5) * 0.8, 0.35 + rnd() * 0.4, (rnd() - 0.5) * 0.8,
            0.55, 0.55, 0.52,
            0.28 + rnd() * 0.12,
            0.55 + rnd() * 0.3
          );
        } else {
          smoke.spawn(
            _v.x, y, _v.z,
            (rnd() - 0.5) * 1.1, 0.5 + rnd() * 0.6, (rnd() - 0.5) * 1.1,
            0.62, 0.5, 0.32,
            0.4 + rnd() * 0.2,
            0.7 + rnd() * 0.35
          );
        }
      }
    }

    if (onRoad && drift && !airborne) {
      let which = 0;
      for (let w = 0; w < wheels.length; w++) {
        if (wheels[w].front !== pulls) continue;
        wheels[w].pivot.getWorldPosition(_v);
        const travel = veh.speed > 1 ? Math.atan2(veh.vx, veh.vz) : pose.th;
        dropSkid(which, _v.x, _v.z, surfaceAt(_v.x, _v.z) + 0.045, travel);
        which++;
      }
    } else {
      lastSkid[0].on = false;
      lastSkid[1].on = false;
    }

    if (veh.gear > lastGear && gas && veh.speed > 6) popExhaust(car, pose);
    else if (lastGas && !gas && veh.rpm > 3400 && veh.speed > 8) popExhaust(car, pose);
    lastGear = veh.gear || 1;
    lastGas = gas;
  }

  return { create: create, update: update, burst: burst, reset: reset };
})();
