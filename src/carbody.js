// Tvar karoserie jako matematická plocha: půdorys (obvod s od středu přídě po střed zádě), svislý profil boků,
// kapota s hřbety blatníků a prosklená kabina. Na stejné plochy se pak promítají spáry, světla i okna.
// Souřadnice: +z dopředu, +x vlevo, y nahoru.
const CarBody = (function () {
  const WZ = [1.15, -1.45], AY = 0.355, AR = 0.378;     // osy kol a poloměr výřezu blatníku
  const F0 = 2.10, FD = 0.44, R0 = -2.17, RD = 0.25;
  const SILL = 0.185;

  const wSide = Kit.curve([[-2.2, 0.84], [-1.45, 0.905], [-0.62, 0.878], [0, 0.872], [0.6, 0.878], [1.15, 0.902], [1.7, 0.862], [2.12, 0.80]]);
  const ySh = Kit.curve([[-2.2, 0.945], [-1.9, 0.95], [-1.45, 0.945], [-0.8, 0.905], [0, 0.872], [0.6, 0.868], [1.15, 0.845], [1.62, 0.775], [1.9, 0.705], [2.12, 0.64]]);
  const yMid = Kit.curve([[-2.2, 1.005], [-2.0, 0.985], [-1.6, 0.985], [-1.2, 0.98], [0, 0.95], [0.95, 0.925], [1.25, 0.878], [1.6, 0.805], [1.9, 0.722], [2.12, 0.648]]);
  const insF = Kit.curve([[0.16, 0.13], [0.195, 0.02], [0.215, 0.0], [0.235, 0.028], [0.26, 0.032], [0.42, 0.016], [0.47, 0.0], [0.53, 0.008], [0.6, 0.05], [0.66, 0.07]]);
  const insR = Kit.curve([[0.16, 0.2], [0.26, 0.075], [0.31, 0.03], [0.38, 0.0], [0.5, 0.004], [0.57, 0.03], [0.62, 0.05], [0.8, 0.052], [0.88, 0.025], [0.93, 0.0], [0.95, 0.012]]);

  function round01(u, a, b) { return 1 - Math.pow(Math.max(0, 1 - Math.pow(u, a)), 1 / b); }
  function planF(u) { const z = F0 - FD * round01(u, 2.7, 2.1); return [u * wSide(z), z]; }
  function planR(u) { const z = R0 + RD * round01(u, 3.6, 2.2); return [u * wSide(z), z]; }

  // hustá tabulka obvodu: s = délka po obvodu od středu přídě
  const tab = [];
  (function () {
    const N = 160;
    const push = function (x, z) {
      const q = tab[tab.length - 1];
      if (q && Math.hypot(x - q.x, z - q.z) < 1e-6) return;
      tab.push({ x: x, z: z, s: q ? q.s + Math.hypot(x - q.x, z - q.z) : 0 });
    };
    for (let i = 0; i <= N; i++) { const p = planF(1 - Math.pow(1 - i / N, 2.4)); push(p[0], p[1]); }
    const za = F0 - FD, zb = R0 + RD;
    for (let i = 1; i <= N; i++) { const z = za + (zb - za) * i / N; push(wSide(z), z); }
    for (let i = N; i >= 0; i--) { const p = planR(1 - Math.pow(1 - i / N, 2.4)); push(p[0], p[1]); }
    for (let i = 0; i < tab.length; i++) {
      const a = tab[Math.max(0, i - 2)], b = tab[Math.min(tab.length - 1, i + 2)];
      let nx = -(b.z - a.z), nz = b.x - a.x;
      const l = Math.hypot(nx, nz) || 1;
      nx /= l; nz /= l;
      if (i === 0) { nx = 0; nz = 1; }
      if (i === tab.length - 1) { nx = 0; nz = -1; }
      tab[i].nx = nx; tab[i].nz = nz;
    }
  })();
  const LEN = tab[tab.length - 1].s;

  function plan(s) {
    s = Math.max(0, Math.min(LEN, s));
    let a = 0, b = tab.length - 1;
    while (b - a > 1) { const m = (a + b) >> 1; if (tab[m].s <= s) a = m; else b = m; }
    const p = tab[a], q = tab[b], t = (s - p.s) / ((q.s - p.s) || 1);
    return { x: p.x + (q.x - p.x) * t, z: p.z + (q.z - p.z) * t, nx: p.nx + (q.nx - p.nx) * t, nz: p.nz + (q.nz - p.nz) * t };
  }
  function sOfZ(z) {   // obvod pro bod na boku
    let a = 0, b = tab.length - 1;
    while (b - a > 1) { const m = (a + b) >> 1; if (tab[m].z >= z) a = m; else b = m; }
    return tab[a].s + (tab[b].s - tab[a].s) * ((z - tab[a].z) / ((tab[b].z - tab[a].z) || 1));
  }
  function sOfX(x, rear) {   // obvod pro bod na přídi (rear = na zádi)
    let lo = rear ? LEN : 0, hi = rear ? LEN - 0.95 : 0.95;
    for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (plan(m).x < x) lo = m; else hi = m; }
    return (lo + hi) / 2;
  }

  function insS(y, z) {   // bok: práh, prolis dveří, hrana ramene a zaoblení nahoru
    const sh = ySh(z), cr = sh - 0.125;
    let i = 0;
    if (y < 0.3) i += 0.05 * Math.pow((0.3 - y) / 0.115, 1.6);
    if (y > 0.34 && y < cr) { const t = (y - 0.34) / (cr - 0.34); i += 0.03 * Math.pow(t, 0.7) * Math.pow(1 - t, 0.45) * 1.7 * Kit.smooth(1.0, 0.4, z) * Kit.smooth(-1.25, -0.8, z); }
    if (y > cr) { const t = (y - cr) / 0.125; i += 0.012 * t + 0.045 * t * t * t; }
    let fl = 0;
    WZ.forEach(function (c) {
      const r = Math.hypot(z - c, Math.max(0, y - AY)) - AR;
      if (r > -0.05) fl = Math.max(fl, 0.034 * Math.exp(-Math.pow(Math.max(0, r) / 0.085, 2)));
    });
    return i - fl;
  }
  function skirt(s, y) {
    const sg = s < 0 ? -1 : 1, p = plan(Math.abs(s)), w = p.nz * p.nz, end = p.nz > 0 ? insF : insR;
    const ins = insS(y, p.z) * (1 - w) + end(y) * w;
    return [sg * (p.x - p.nx * ins), y, p.z - p.nz * ins];
  }
  function ring(s) { return skirt(s, ySh(plan(Math.abs(s)).z)); }

  // horní plocha: u napříč (−1..1), z podél
  function crown(u, z) {
    const a = Math.min(1, Math.abs(u)), hoodF = Kit.smooth(0.85, 1.15, z) * Kit.smooth(2.12, 1.75, z);
    let y = yMid(z) + (ySh(z) - yMid(z)) * Math.pow(a, 3.2);
    y += hoodF * (0.026 * Math.exp(-Math.pow((a - 0.80) / 0.12, 2)) - 0.012 * Math.exp(-Math.pow((a - 0.56) / 0.12, 2)) + 0.012 * Kit.smooth(0.44, 0.36, a));
    y += 0.02 * Kit.smooth(-1.0, -1.45, z) * Kit.smooth(-2.1, -1.8, z) * Math.exp(-Math.pow((a - 0.84) / 0.12, 2));
    return y;
  }
  function top(x, z) {
    const u = x / (wSide(z) - insS(ySh(z), z));
    return [x, crown(u, z), z];
  }

  // ---- kabina ----
  const YB = 0.86, CN = 3.0;
  const cTop = Kit.curve([[-1.72, 0.955], [-1.3, 1.115], [-0.9, 1.25], [-0.45, 1.325], [-0.1, 1.338], [0.2, 1.305], [0.62, 1.112], [1.05, 0.885]]);
  const cW = Kit.curve([[-1.72, 0.60], [-1.2, 0.71], [-0.6, 0.755], [0.1, 0.768], [0.6, 0.752], [1.05, 0.71]]);
  const cK = Kit.curve([[-1.72, 0.16], [-1.0, 0.12], [-0.4, 0], [0, 0], [0.4, -0.16], [1.05, -0.24]]);
  function tum(y) { return 1 - 0.27 * Math.max(0, y - YB) / 0.47; }
  function cabX(z0, y) {
    const q = Math.max(0, Math.min(1, (y - YB) / (cTop(z0) - YB)));
    return cW(z0) * tum(y) * Math.pow(1 - Math.pow(q, CN), 1 / CN);
  }
  function cabY(x, z0) {
    let lo = YB, hi = cTop(z0);
    x = Math.abs(x);
    for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (cabX(z0, m) > x) lo = m; else hi = m; }
    return (lo + hi) / 2;
  }
  function cabTop(x, z0) { return [x, cabY(x, z0), z0 + cK(z0) * x * x]; }
  function cabSide(z, y) {
    let z0 = z, x = 0;
    for (let i = 0; i < 7; i++) { x = cabX(z0, y); z0 = z - cK(z0) * x * x; }
    return [x, y, z];
  }

  // obrysy oken: čelní a zadní v (x, z0), boční v (z, y)
  const WIN = {
    front: Kit.round([[-0.60, 0.985], [0.60, 0.985], [0.475, 0.265], [-0.475, 0.265]], 0.06),
    rear: Kit.round([[-0.455, -0.80], [0.455, -0.80], [0.475, -1.50], [-0.475, -1.50]], 0.07),
    side: Kit.round([[0.66, 0.935, 0.03], [0.53, 1.0, 0.05], [0.17, 1.19, 0.12], [-0.28, 1.232, 0.2], [-0.72, 1.178, 0.2], [-1.13, 1.03, 0.03], [-1.03, 0.965, 0.05], [-0.4, 0.945, 0.2]], 0.05)
  };

  function bodyGeometry() {
    const uL = [];
    for (let i = 0; i <= 26; i++) uL.push(1 - Math.pow(1 - i / 26, 1.9));
    // body boku: rovnoměrně + přesně na hranách výřezů
    let zs = [];
    const za = F0 - FD, zb = R0 + RD;
    for (let i = 0; i <= 56; i++) zs.push(za + (zb - za) * i / 56);
    WZ.forEach(function (c) {
      zs = zs.filter(function (z) { return Math.abs(z - c) > AR + 0.012 || Math.abs(z - za) < 1e-9 || Math.abs(z - zb) < 1e-9; });
      for (let k = 0; k <= 26; k++) zs.push(c + AR * Math.cos(k / 26 * Math.PI));
      zs.push(c + AR + 0.0004, c - AR - 0.0004);
    });
    zs.sort(function (a, b) { return b - a; });
    const sF = uL.map(function (u) { return sOfX(planF(u)[0] - (u === 1 ? 1e-7 : 0), false); });
    sF[0] = 0; sF[uL.length - 1] = sOfZ(za);
    const sR = uL.map(function (u) { return sOfX(planR(u)[0], true); });
    sR[0] = LEN; sR[uL.length - 1] = sOfZ(zb);
    const sS = zs.map(sOfZ);
    const S = sF.concat(sS.slice(1, -1)).concat(sR.slice().reverse());
    const NV = 26;
    const side = Kit.grid(S.length, NV, function (i, j) {
      const p = plan(S[i]), sh = ySh(p.z);
      let lo = SILL;
      WZ.forEach(function (c) { const d = Math.abs(p.z - c); if (d <= AR + 1e-6 && Math.abs(p.nz) < 0.7) lo = AY + Math.sqrt(Math.max(0, AR * AR - d * d)); });
      const t = j / (NV - 1);
      return skirt(S[i], lo + (sh - lo) * t);
    }, false);
    // horní plocha: sloupce u × podélné vzorky v
    const vs = zs.map(function (z) { return (z - zb) / (za - zb); });
    const Rf = sF.map(ring), Rr = sR.map(ring);
    const topG = Kit.grid(uL.length, vs.length, function (i, j) {
      const u = uL[i], v = vs[j], a = Rr[i], b = Rf[i];
      if (j === 0) return b;
      if (j === vs.length - 1) return a;
      if (i === uL.length - 1) return ring(sS[j]);
      const z = a[2] + (b[2] - a[2]) * v, hw = wSide(z) - insS(ySh(z), z);
      const f = Kit.smooth(0.72, 1, v), r = Kit.smooth(0.2, 0, v);
      const xf = b[0] - u * (wSide(b[2]) - insS(ySh(b[2]), b[2])), xr = a[0] - u * (wSide(a[2]) - insS(ySh(a[2]), a[2]));
      const yf = b[1] - crown(u, b[2]), yr = a[1] - crown(u, a[2]);
      return [u * hw + xf * f + xr * r, crown(u, z) + yf * Math.pow(f, 3) + yr * Math.pow(r, 3), z];
    }, true, function (a, b, c) {   // pod kabinou je otvor, aby byl vidět interiér
      const x = (a[0] + b[0] + c[0]) / 3, z = (a[2] + b[2] + c[2]) / 3;
      return !(z < 0.72 && z > -1.32 && x < cW(z) - 0.07);
    });
    const half = Kit.merge([side, topG]);
    return Kit.weld(Kit.merge([half, Kit.mirrorX(half)]));
  }

  function cabinGeometry() {
    const NZ = 96, NA = 72, par = [];
    const inF = Kit.inset(WIN.front, 0.012), inR = Kit.inset(WIN.rear, 0.012), inS = Kit.inset(WIN.side, 0.012);
    return Kit.weld(Kit.grid(NZ, NA, function (i, j) {
      const z0 = 1.05 + (-1.72 - 1.05) * i / (NZ - 1), a = j / (NA - 1) * Math.PI, c = Math.cos(a), h = cTop(z0) - YB;
      const y = YB + h * Math.pow(Math.max(0, Math.sin(a)), 2 / CN), x = Math.sign(c) * cW(z0) * tum(y) * Math.pow(Math.abs(c), 2 / CN);
      par.push([x, z0, y, z0 + cK(z0) * x * x]);
      return [x, y, z0 + cK(z0) * x * x];
    }, false, function (A, B, C, a, b, c) {
      const m = function (k) { return (par[a][k] + par[b][k] + par[c][k]) / 3; };
      const x = m(0), z0 = m(1), y = m(2), z = m(3), q = (y - YB) / (cTop(z0) - YB);
      if (Kit.inside(inF, x, z0) && q > 0.3 && z0 > 0.2) return false;
      if (Kit.inside(inR, x, z0) && q > 0.3 && z0 < -0.7) return false;
      if (Kit.inside(inS, z, y) && Math.abs(x) > 0.45) return false;
      return true;
    }));
  }

  return {
    WZ: WZ, AY: AY, AR: AR, LEN: LEN, SILL: SILL, WIN: WIN, plan: plan, sOfZ: sOfZ, sOfX: sOfX, skirt: skirt, ySh: ySh, wSide: wSide,
    // plochy s posunem po normále, vstup pro Kit.patch a Kit.ribbon
    onSkirt: Kit.lifted(skirt, function (p, nx, ny, nz) { return nx * p[0] + (Math.abs(p[2]) > 1.6 ? nz * p[2] : 0) > 0; }),
    onTop: Kit.lifted(top, function (p, nx, ny) { return ny > 0; }),
    onCabTop: Kit.lifted(cabTop, function (p, nx, ny) { return ny > 0; }),
    onCabSide: Kit.lifted(cabSide, function (p, nx) { return nx > 0; }),
    bodyGeometry: bodyGeometry, cabinGeometry: cabinGeometry
  };
})();
