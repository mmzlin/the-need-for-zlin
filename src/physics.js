// Fyzika auta: původní, osvědčený arkádový model (silnice drží, tráva brzdí, ruční brzda driftuje).
const Physics = (function () {
  const GRIP_NORMAL = 9.0;
  const GRIP_HAND = 2.4;
  const SPEC = { redline: 6800, idle: 900 };
  // Ladění vozu. top = nejvyšší rychlost v m/s, reach = rychlost, u které by došel výkon, gears = horní rychlosti stupňů.
  // Základ: 5 stupňů, maximum 120 km/h. Auto a trať si ho přeladí (CARS v cars.js).
  // oversteer = jak plyn v zatáčce vytáčí zadek (záporné = tlačí auto ven), liftOff = přetočení při ubrání plynu, steer = citlivost řízení, lean = náklony karoserie
  // front = 1: pohon předních kol, launch = otáčky, ve kterých při rozjezdu zabírá spojka
  const BASE = { top: 33.33, reach: 38, power: 1, traction: 1, brake: 11, drag: 0.0013, grip: 1.1, gears: [9, 15.5, 22, 28, 33.33],
    wheelBase: 2.6, radius: 0.318, halfWidth: 0.91, halfLength: 2.10, redline: 6800, idle: 900, oversteer: 0.24, liftOff: 0.1, steer: 1, lean: 1, front: 0, launch: 2700 };
  const T = Object.assign({}, BASE);
  function use(car, trackId) {
    Object.assign(T, BASE, car.base, car.tune[trackId]);
    SPEC.redline = T.redline; SPEC.idle = T.idle;
  }

  function clamp(x, a, b) { return Math.min(b, Math.max(a, x)); }
  function smoothBand(a, b, x) { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }

  function createVehicle() {
    return { x: 0, z: 0, th: 0, vx: 0, vz: 0, u: 0, vl: 0, speed: 0, delta: 0, yawRate: 0, ax: 0, ay: 0,
      spinF: 0, spinR: 0, gear: 1, reverse: false, rpm: SPEC.idle, impact: 0,
      y: NaN, vy: 0, air: 0, landV: 0, wspin: 0, lever: 0, vyF: 0, flying: false, gy: 0, prevGas: 0 };
  }
  function resetVehicle(v, x, z, th) {
    const f = createVehicle();
    Object.keys(f).forEach(function (k) { v[k] = f[k]; });
    v.x = x; v.z = z; v.th = th;
  }

  function updateDrive(v, inp, dt) {
    v.reverse = v.u < -0.5;
    const s = Math.abs(v.u), top = T.gears;
    let g = clamp(v.gear - 1, 0, top.length - 1);
    while (g < top.length - 1 && s > top[g]) g++;
    while (g > 0 && s < top[g - 1] * 0.86) g--;   // dolů se řadí až s odstupem, ať převodovka neskáče tam a zpátky
    v.gear = g + 1;
    // otáčky drží poměr k rychlosti kol, při rozjezdu prokluzuje spojka
    let target = Math.max(SPEC.idle, Math.pow(Math.min(1, s / top[g]), 1.45) * (SPEC.redline - 50));   // mocnina roztáhne rozsah, ať je řazení slyšet
    if (inp.gas && g === 0) target = Math.max(target, Math.min(T.launch + 1600, T.launch + s * 260));
    if (v.air > 0.05 && inp.gas) target += 1500;
    target = Math.min(SPEC.redline + 200, target + v.wspin * 1500);
    v.rpm += (target - v.rpm) * (1 - Math.exp(-dt * 11));
    const slip = v.air > 0.05 && inp.gas ? 40 : v.wspin * 45;   // protáčejí se jen poháněná kola
    v.spinF += (v.u / T.radius + T.front * slip) * dt;
    v.spinR += (v.u / T.radius + (1 - T.front) * slip) * dt;
  }

  // Auto s pohonem zadních kol (T.front = 1 předních). Řízení a tah jsou odvozené z osvědčeného arkádového modelu, nad ním leží
  // omezení přilnavosti zadní nápravy: výkon na zadní kola v zatáčce přetáčí, ruční brzda zadek uvolní,
  // při brzdění se zadek odlehčí a přední náprava podtáčí. S předním pohonem plyn v zatáčce tlačí auto ven, protáčená kola
  // hůř zatáčejí a zadek uvolní ubrání plynu nebo ruční brzda. Na hřebenech kopců se auto zvedne do vzduchu.
  function step(v, inp, dt, env) {
    const G = 9.81;
    if (isNaN(v.y)) { v.y = env.heightAt(v.x, v.z); v.gy = v.y; }
    const grounded = !v.flying;
    let fx = Math.sin(v.th), fz = Math.cos(v.th);
    const vf = v.vx * fx + v.vz * fz;
    const off = smoothBand(4.5, 7.0, env.roadDistAt(v.x, v.z));
    const vmax = T.reach + (18 - T.reach) * off;
    const slope = (env.heightAt(v.x + fx * 1.5, v.z + fz * 1.5) - env.heightAt(v.x - fx * 1.5, v.z - fz * 1.5)) / 3;
    const gas = inp.gas ? 1 : 0;
    const brakeN = inp.brake && vf > 0.3 ? 1 : 0;

    // podélná dynamika
    let a;
    if (grounded) {
      a = -G * slope;
      if (gas) {
        let aEng = T.power * 6.2 * (1 - Math.pow(Math.min(1, Math.max(0, vf) / vmax), 2.2)) + T.power * 2.4 * Math.max(0, 1 - vf / 9);
        const aTrac = 1.05 * T.traction * G * (0.55 + (T.front ? -0.05 : 0.05) * clamp(aEng / G, 0, 1)) * (1 - 0.45 * off) * (1 - 0.25 * clamp(Math.abs(v.vl) / 4, 0, 1));
        if (aEng > aTrac) { v.wspin += (clamp((aEng - aTrac) / 3, 0, 1) - v.wspin) * Math.min(1, dt * 10); aEng = aTrac * 0.95; }
        else v.wspin += (0 - v.wspin) * Math.min(1, dt * 6);
        a += aEng;
      } else v.wspin += (0 - v.wspin) * Math.min(1, dt * 6);
      if (inp.brake) a -= vf > 0.3 ? T.brake : 6.5 * (1 - clamp(-vf / 11, 0, 1));
      if (inp.hand && Math.abs(vf) > 0.5) a -= 2.5 * Math.sign(vf);
      if (vf > vmax) a -= 4 * (vf - vmax);
      a -= T.drag * vf * Math.abs(vf);
      if (Math.abs(vf) > 0.01) a -= (0.12 + 1.0 * off) * Math.sign(vf);
    } else {
      a = -T.drag * vf * Math.abs(vf);
      v.wspin += (0 - v.wspin) * Math.min(1, dt * 6);
    }
    let vfNew = Math.min(T.top, Math.max(-11, vf + a * dt));
    if (grounded && Math.abs(vfNew) < 0.05 && !inp.gas && !inp.brake) vfNew = 0;
    const dVf = vfNew - vf;
    v.vx += fx * dVf;
    v.vz += fz * dVf;

    // řízení: úhel kol klesá s rychlostí, při brzdění přední náprava podtáčí
    const target = inp.axis ? clamp(inp.axis, -1, 1) : (inp.left ? 1 : 0) - (inp.right ? 1 : 0);
    let maxSteer = 0.58 * T.steer / (1 + Math.abs(vfNew) / 22);
    maxSteer /= 1 + Math.pow(Math.max(0, Math.abs(vfNew) - 26) / 22, 2) * (T.top > 34 ? 1 : 0);   // nad 95 km/h klidnější řízení
    maxSteer *= 1 - 0.3 * T.front * v.wspin;
    maxSteer *= 1 - 0.18 * brakeN * clamp(Math.abs(vfNew) / 20, 0, 1);
    v.delta += (target * maxSteer - v.delta) * Math.min(1, dt * 12);
    v.lever += ((inp.hand ? 1 : 0) - v.lever) * Math.min(1, dt * (inp.hand ? 14 : 7));

    // stáčení: kinematická hodnota + přetáčivost při výkonu, ruční brzdě a puštění plynu v zatáčce
    const yawKin = (vfNew / T.wheelBase) * Math.tan(v.delta);
    const steerN = clamp(Math.abs(v.delta) / 0.22, 0, 1);
    const speedN = clamp((Math.abs(vfNew) - 4) / 12, 0, 1);
    let extra = T.oversteer * gas * speedN * (1 + 0.9 * v.wspin);
    extra += 0.42 * v.lever * clamp((Math.abs(vfNew) - 4) / 8, 0, 1);
    extra += T.liftOff * v.prevGas * (1 - gas) * speedN * (inp.brake ? 1.5 : 0.6);
    const yawTarget = grounded ? yawKin * (1 + extra * steerN) : v.yawRate * Math.exp(-0.6 * dt);
    v.yawRate += (yawTarget - v.yawRate) * Math.min(1, dt * (grounded ? 10 : 4));
    v.yawRate = clamp(v.yawRate, -2.6, 2.6);
    v.th += v.yawRate * dt;
    v.prevGas += (gas - v.prevGas) * Math.min(1, dt * 4);

    // boční přilnavost zadní nápravy
    fx = Math.sin(v.th); fz = Math.cos(v.th);
    const rx = Math.cos(v.th), rz = -Math.sin(v.th);
    const vfN = v.vx * fx + v.vz * fz;
    let vlN = v.vx * rx + v.vz * rz;
    if (grounded) {
      let grip = GRIP_NORMAL * (1 - 0.3 * off);
      if (!T.front) grip *= 1 - 0.22 * gas * steerN * speedN - 0.28 * v.wspin;   // tah ubírá zadním kolům přilnavost
      grip *= 1 - 0.08 * brakeN;
      grip *= T.grip;
      grip = grip + (GRIP_HAND - grip) * v.lever;
      grip = Math.max(grip, GRIP_HAND * 0.9);
      vlN *= Math.exp(-grip * dt);
    }
    v.vx = vfN * fx + vlN * rx;
    v.vz = vfN * fz + vlN * rz;
    v.u = vfN;
    v.vl = vlN;
    v.speed = Math.hypot(v.vx, v.vz);
    v.ax = a;
    v.ay = vfN * v.yawRate;
    v.x += v.vx * dt;
    v.z += v.vz * dt;

    // svislý pohyb: na hřebenu kopce se auto odlepí od země
    const gNew = env.heightAt(v.x, v.z);
    const vyG = (gNew - v.gy) / dt;
    v.landV = 0;
    if (grounded) {
      // vyF = svislá rychlost terénu s "pamětí" odpružení; když terén rychle klesá pod ni, auto se odlepí
      v.vyF += (vyG - v.vyF) * Math.min(1, dt * 6);
      if (v.speed > 9 && v.vyF - vyG > 1.0 && v.vyF > 0.8) {
        v.vy = Math.min(3.6, v.vyF * 0.66);
        v.y = gNew + 0.02;
        v.flying = true;
        v.vy -= G * dt;
      } else {
        v.y = gNew;
        v.vy = clamp(vyG, -12, 12) * 0.7;
      }
    } else {
      v.y += v.vy * dt;
      v.vy -= G * 1.25 * dt;
      if (v.y <= gNew) {
        v.landV = Math.max(0, -v.vy + vyG * 0.7);
        const loss = Math.min(0.12, v.landV * 0.012);
        v.vx *= 1 - loss; v.vz *= 1 - loss;
        v.y = gNew;
        v.vy = clamp(vyG, -12, 12) * 0.7;
        v.flying = false;
        v.vyF = vyG;
      }
    }
    v.air = Math.max(0, v.y - gNew);
    if (v.air > 3) { v.y = gNew + 3; v.vy = Math.min(v.vy, 0); v.air = 3; }
    v.gy = gNew;
    updateDrive(v, inp, dt);
  }

  // Stojí na místě při odpočtu.
  function hold(v, inp, dt) {
    v.vx = 0; v.vz = 0; v.u = 0; v.vl = 0; v.speed = 0; v.ax = 0; v.ay = 0; v.yawRate = 0; v.vy = 0; v.air = 0; v.wspin = 0; v.lever = 0; v.y = NaN; v.vyF = 0; v.flying = false;
    const target = inp.axis ? clamp(inp.axis, -1, 1) : (inp.left ? 1 : 0) - (inp.right ? 1 : 0);
    v.delta += (target * 0.5 - v.delta) * Math.min(1, dt * 12);
    const t = SPEC.idle + (inp.gas ? 2500 : 0);
    v.rpm += (t - v.rpm) * (1 - Math.exp(-dt * 6));
  }

  // Kolize: půdorys auta je obdélník karoserie, překážka má jen svůj vizuál.
  // Kruh = sloup/kmen, kvádr = dům. Náraz zpomalí auto na 40 %.
  function collide(v, obstacles, onHit) {
    const fx = Math.sin(v.th), fz = Math.cos(v.th);
    const rx = Math.cos(v.th), rz = -Math.sin(v.th);
    const cA = [[rx, rz], [fx, fz]], CAR_HW = T.halfWidth, CAR_HL = T.halfLength;
    const hA = [CAR_HW, CAR_HL];
    let hit = null;
    const sp = v.speed;
    for (let i = 0; i < obstacles.length; i++) {
      const o = obstacles[i];
      if (o.type === 'circle') {
        const dx = o.x - v.x, dz = o.z - v.z;
        if (Math.abs(dx) > 10 || Math.abs(dz) > 10) continue;
        const lx = dx * rx + dz * rz;
        const lz = dx * fx + dz * fz;
        const qx = Math.max(-CAR_HW, Math.min(CAR_HW, lx));
        const qz = Math.max(-CAR_HL, Math.min(CAR_HL, lz));
        const ex = lx - qx, ez = lz - qz;
        const d = Math.hypot(ex, ez);
        if (d < 1e-8) {
          const gapX = CAR_HW - Math.abs(lx), gapZ = CAR_HL - Math.abs(lz);
          let nx, nz, pen;
          if (gapX < gapZ) { nx = Math.sign(lx || 1); nz = 0; pen = o.r + gapX; }
          else { nx = 0; nz = Math.sign(lz || 1); pen = o.r + gapZ; }
          v.x -= (nx * rx + nz * fx) * pen;
          v.z -= (nx * rz + nz * fz) * pen;
          hit = o;
        } else if (d < o.r) {
          const pen = o.r - d, inv = 1 / d;
          const wx = ex * rx + ez * fx, wz = ex * rz + ez * fz;
          v.x -= wx * inv * pen;
          v.z -= wz * inv * pen;
          hit = o;
        }
      } else {
        const dx = o.cx - v.x, dz = o.cz - v.z;
        if (Math.abs(dx) > o.hw + o.hd + 6 || Math.abs(dz) > o.hw + o.hd + 6) continue;
        const cB = [[o.ux, o.uz], [-o.uz, o.ux]];
        const hB = [o.hw, o.hd];
        const axes = [cA[0], cA[1], cB[0], cB[1]];
        let minPen = Infinity, nx = 0, nz = 0, overlap = true;
        for (let a = 0; a < 4; a++) {
          const x = axes[a][0], z = axes[a][1];
          let rA = 0, rB = 0;
          for (let k = 0; k < 2; k++) {
            rA += hA[k] * Math.abs(cA[k][0] * x + cA[k][1] * z);
            rB += hB[k] * Math.abs(cB[k][0] * x + cB[k][1] * z);
          }
          const proj = dx * x + dz * z;
          const pen = rA + rB - Math.abs(proj);
          if (pen <= 0) { overlap = false; break; }
          if (pen < minPen) {
            minPen = pen;
            const s = proj < 0 ? 1 : -1;
            nx = s * x; nz = s * z;
          }
        }
        if (overlap) {
          v.x += nx * minPen;
          v.z += nz * minPen;
          hit = o;
        }
      }
    }
    v.impact = 0;
    if (hit) {
      v.vx *= 0.4; v.vz *= 0.4;
      v.impact = sp;
      if (onHit && sp > 1) onHit(hit, sp);
    }
  }

  // Odpružení karoserie: tlumená pružina k cílové výšce. Počítá se po krocích nejvýš 1/120 s,
  // jinak by se při 30 snímcích za sekundu (úsporný režim telefonu) rozkmitala a obraz se třásl.
  function settle(s, target, dt) {
    const w0 = 26, zeta = 1.0;
    let left = Math.min(Math.max(dt, 0), 0.1);
    while (left > 1e-6) {
      const h = Math.min(left, 1 / 120);
      s.v += (-w0 * w0 * (s.y - target) - 2 * zeta * w0 * s.v) * h;
      s.y += s.v * h;
      left -= h;
    }
    return s;
  }

  return { SPEC: SPEC, tuning: T, use: use, createVehicle: createVehicle, resetVehicle: resetVehicle, step: step, hold: hold, collide: collide, settle: settle };
})();
if (typeof CAR !== 'undefined') Physics.use(CAR, TRACK.id);
if (typeof module !== 'undefined') module.exports = Physics;
