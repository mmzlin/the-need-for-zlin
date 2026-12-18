// Jízdní efekty: výfuk, kouř pneumatik, prach mimo silnici, stopy smyku a jiskry při nárazu.
// Vše je předalokované. Náhodu řídí vlastní seed, ať se obraz při stejném průběhu nemění.
const Fx = (function () {
  const SMOKE_N = 96;
  const SPARK_N = 32;
  const SKID_N = 140;

  let seed = 20261215;
  function rnd() {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  }

  const _v = new THREE.Vector3();
  const skidX = new Float32Array(6);
  const skidZ = new Float32Array(6);
  let smoke, sparks, skid, skidCursor, exhaustAcc, tireAcc, lastGear, lastGas;
  const lastSkid = [
    { x: 0, z: 0, on: false },
    { x: 0, z: 0, on: false }
  ];

  function makeCloud() {
    const c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    const g = c.getContext('2d');
    const grd = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    grd.addColorStop(0, 'rgba(255,255,255,0.9)');
    grd.addColorStop(0.45, 'rgba(255,255,255,0.35)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, 64, 64);
    const tex = new THREE.CanvasTexture(c);
    tex.needsUpdate = true;
    return tex;
  }

  function makeSystem(count, blending, gravity) {
    const pos = new Float32Array(count * 3);
    const col = new Float32Array(count * 3);
    const life = new Float32Array(count);
    const size = new Float32Array(count);
    const size0 = new Float32Array(count);
    const vel = new Float32Array(count * 3);
    const maxL = new Float32Array(count);
    const age = new Float32Array(count);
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
      vertexShader: [
        'attribute float aLife;',
        'attribute float aSize;',
        'attribute vec3 color;',
        'varying float vLife;',
        'varying vec3 vColor;',
        'void main() {',
        '  vLife = aLife;',
        '  vColor = color;',
        '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
        '  gl_PointSize = aSize * (150.0 / max(1.0, -mv.z));',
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
        '  float a = smoothstep(0.5, 0.08, d) * vLife;',
        '  gl_FragColor = vec4(vColor, a);',
        '}'
      ].join('\n')
    });
    const points = new THREE.Points(geo, mat);
    points.frustumCulled = false;
    points.renderOrder = 3;
    let cursor = 0;
    return {
      pos: pos, col: col, life: life, size: size, size0: size0, vel: vel, maxL: maxL, age: age,
      geo: geo, points: points, gravity: gravity, count: count,
      spawn: function (x, y, z, vx, vy, vz, r, g, b, sz, dur) {
        const i = cursor;
        cursor = (cursor + 1) % count;
        const i3 = i * 3;
        pos[i3] = x; pos[i3 + 1] = y; pos[i3 + 2] = z;
        vel[i3] = vx; vel[i3 + 1] = vy; vel[i3 + 2] = vz;
        col[i3] = r; col[i3 + 1] = g; col[i3 + 2] = b;
        size0[i] = sz; size[i] = sz;
        maxL[i] = dur; age[i] = 0; life[i] = 1;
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
          life[i] = (1 - u) * (1 - u);
          size[i] = size0[i] * (1 + u * 1.8);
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

  function create(scene) {
    smoke = makeSystem(SMOKE_N, THREE.NormalBlending, -0.35);
    sparks = makeSystem(SPARK_N, THREE.AdditiveBlending, -9);
    skid = makeSkids();
    scene.add(smoke.points);
    scene.add(sparks.points);
    scene.add(skid.mesh);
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
    clearSkids();
  }

  function popExhaust(car, pose) {
    if (!sparks || !car) return;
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
    fadeSkids(h);
    if (!alive || !car || !veh) return;
    const root = car.root;

    const gas = inp.gas ? 1 : 0;
    exhaustAcc += h * (1.5 + gas * 7 + veh.rpm / 2800);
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
    if (drift && !airborne) tireAcc += h * (8 + slide * 2);
    else tireAcc = Math.max(0, tireAcc - h * 4);
    const wheels = car.wheels;
    let tireSpawned = 0;
    while (tireAcc >= 1 && tireSpawned < 4) {
      tireAcc -= 1;
      tireSpawned++;
      for (let w = 0; w < wheels.length; w++) {
        const wheel = wheels[w];
        if (wheel.front && onRoad && !inp.hand) continue;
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
        if (wheels[w].front) continue;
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
