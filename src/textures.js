// Procedurální textury: tráva, asfalt, chodník, fasády s okny, kůra, listí a jehličí.
// Vše se kreslí do canvasu, takže soubor nepotřebuje žádné obrázky.

function seededRandom(seed) {
  let s = seed >>> 0;
  return function () {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function canvasTexture(w, h, draw, repeatX, repeatY) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d');
  draw(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  t.encoding = THREE.sRGBEncoding;
  if (repeatX !== undefined) t.repeat.set(repeatX, repeatY);
  return t;
}

// Bod kreslený i přes okraj dlaždice, aby na sebe opakovaná textura navazovala beze švu.
function wrapDraw(w, h, x, y, r, draw) {
  for (let ox = -1; ox <= 1; ox++) for (let oy = -1; oy <= 1; oy++) {
    const px = x + ox * w, py = y + oy * h;
    if (px > -r && px < w + r && py > -r && py < h + r) draw(px, py);
  }
}

// Měkké skvrny (špína, vlhko, vybledlá místa).
function stains(g, w, h, rnd, count, r0, r1, rgb, alpha) {
  for (let i = 0; i < count; i++) {
    const r = r0 + rnd() * (r1 - r0), a = alpha * (0.4 + rnd() * 0.6);
    wrapDraw(w, h, rnd() * w, rnd() * h, r, function (x, y) {
      const grd = g.createRadialGradient(x, y, 0, x, y, r);
      grd.addColorStop(0, 'rgba(' + rgb + ',' + a + ')');
      grd.addColorStop(1, 'rgba(' + rgb + ',0)');
      g.fillStyle = grd;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    });
  }
}

// Drobné zrno povrchu.
function grain(g, w, h, rnd, count, size, light, dark) {
  for (let i = 0; i < count; i++) {
    g.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,' + light + ')' : 'rgba(0,0,0,' + dark + ')';
    const k = size * (0.5 + rnd());
    g.fillRect(rnd() * w, rnd() * h, k, k);
  }
}

// Cihlové zdivo s vazbou, kolísavou barvou cihel a maltou.
function brickwork(g, x0, y0, w, h, rnd, bw, bh, rgb) {
  g.fillStyle = 'rgb(150,136,120)';
  g.fillRect(x0, y0, w, h);
  g.save();
  g.beginPath(); g.rect(x0, y0, w, h); g.clip();
  for (let row = 0; row * bh < h; row++) {
    for (let x = row % 2 ? -bw / 2 : 0; x < w; x += bw) {
      const k = 0.78 + rnd() * 0.36, warm = (rnd() - 0.5) * 16;
      g.fillStyle = 'rgb(' + Math.round(rgb[0] * k + warm) + ',' + Math.round(rgb[1] * k) + ',' + Math.round(rgb[2] * k) + ')';
      g.fillRect(x0 + x + 0.6, y0 + row * bh + 0.6, bw - 1.3, bh - 1.3);
      g.fillStyle = 'rgba(255,225,200,0.10)';
      g.fillRect(x0 + x + 0.6, y0 + row * bh + 0.6, bw - 1.3, 1);
    }
  }
  g.restore();
}

// Okno: ostění se stínem, rám, sklo s odrazem oblohy, záclona nebo žaluzie. glow = plátno rozsvícených oken.
function paintWindow(g, glow, rnd, x, y, w, h, o) {
  const f = o.frame || 5, panes = o.panes || 2;
  g.fillStyle = 'rgba(20,16,12,0.42)';
  g.fillRect(x - 3, y - 4, w + 6, h + 5);
  g.fillStyle = o.color || '#e9e7e0';
  g.fillRect(x, y, w, h);
  const pw = (w - f * (panes + 1)) / panes;
  const lit = rnd() < (o.lit === undefined ? 0.4 : o.lit), blind = rnd(), warm = rnd();
  for (let i = 0; i < panes; i++) {
    const px = x + f + i * (pw + f), py = y + f, ph = h - 2 * f;
    const sky = g.createLinearGradient(px, py, px + pw * 0.4, py + ph);
    sky.addColorStop(0, '#a9c0cd'); sky.addColorStop(0.36, '#6b8492'); sky.addColorStop(0.64, '#3a4c58'); sky.addColorStop(1, '#283640');
    g.fillStyle = sky;
    g.fillRect(px, py, pw, ph);
    if (blind < 0.34) {   // záclona
      g.fillStyle = 'rgba(232,228,216,0.50)';
      const cw = pw * (0.28 + warm * 0.2);
      g.fillRect(i ? px + pw - cw : px, py, cw, ph);
      g.fillStyle = 'rgba(120,112,98,0.25)';
      for (let k = 0; k < cw; k += 5) g.fillRect((i ? px + pw - cw : px) + k, py, 1.5, ph);
    } else if (blind < 0.56) {   // stažené žaluzie
      const bh = ph * (0.25 + warm * 0.6);
      g.fillStyle = 'rgba(214,208,194,0.86)';
      g.fillRect(px, py, pw, bh);
      g.fillStyle = 'rgba(90,84,74,0.35)';
      for (let k = 3; k < bh; k += 5) g.fillRect(px, py + k, pw, 1.4);
    }
    g.fillStyle = 'rgba(255,255,255,0.13)';   // šikmý odraz
    g.beginPath();
    g.moveTo(px + pw * 0.12, py); g.lineTo(px + pw * 0.52, py); g.lineTo(px + pw * 0.16, py + ph * 0.6); g.lineTo(px, py + ph * 0.6); g.lineTo(px, py + ph * 0.2);
    g.closePath(); g.fill();
    if (glow && lit) {
      const c = warm < 0.7 ? [255, 190 + warm * 40, 112] : [214, 226, 255];
      const l = glow.createLinearGradient(0, py, 0, py + ph);
      l.addColorStop(0, 'rgb(' + c.map(function (v) { return Math.round(v * 0.95); }).join(',') + ')');
      l.addColorStop(1, 'rgb(' + c.map(function (v) { return Math.round(v * 0.55); }).join(',') + ')');
      glow.fillStyle = l;
      glow.fillRect(px, py, pw, ph);
    }
  }
  g.fillStyle = 'rgba(0,0,0,0.28)';   // stín nadpraží na skle
  g.fillRect(x + f, y + f, w - 2 * f, 4);
  if (o.sill !== false) {
    g.fillStyle = o.sillColor || '#b9b4a8';
    g.fillRect(x - 6, y + h, w + 12, 5);
    g.fillStyle = 'rgba(0,0,0,0.26)';
    g.fillRect(x - 5, y + h + 5, w + 10, 4);
  }
}

// Fasáda: barevná textura a k ní textura světla z oken, obě se stejným opakováním (cols × rows modulů).
function facadePair(w, h, cols, rows, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const glow = c.getContext('2d');
  glow.fillStyle = '#000000';
  glow.fillRect(0, 0, w, h);
  const map = canvasTexture(w, h, function (g) { draw(g, glow); }, 1 / cols, 1 / rows);
  const light = new THREE.CanvasTexture(c);
  light.wrapS = light.wrapT = THREE.RepeatWrapping;
  light.encoding = THREE.sRGBEncoding;
  light.repeat.set(1 / cols, 1 / rows);
  return { map: map, glow: light };
}

// Materiál fasády. Okna se rozsvěcejí podle denní doby a počasí (weather.js mění emissiveIntensity).
const WINDOW_MATS = [];
function facadeMaterial(tex, color) {
  const m = new THREE.MeshLambertMaterial({ map: tex.map, emissiveMap: tex.glow, emissive: 0xffffff, emissiveIntensity: 0, color: color === undefined ? 0xffffff : color });
  WINDOW_MATS.push(m);
  return m;
}

// Tráva: hustá stébla v několika odstínech, jetel, suchá místa a pár kvítků. Dlaždice je 12 × 12 m.
function makeGrassTexture() {
  return canvasTexture(1024, 1024, function (g, w, h) {
    const rnd = seededRandom(7);
    g.fillStyle = '#4c5f2c';
    g.fillRect(0, 0, w, h);
    stains(g, w, h, rnd, 60, 60, 190, '92,104,46', 0.5);
    stains(g, w, h, rnd, 46, 40, 150, '38,58,24', 0.5);
    stains(g, w, h, rnd, 24, 30, 100, '136,122,66', 0.4);
    g.lineCap = 'round';
    for (let i = 0; i < 30000; i++) {
      const top = i / 30000, dry = rnd() < 0.07;
      const hue = dry ? 48 + rnd() * 12 : 74 + rnd() * 26, sat = dry ? 34 : 30 + rnd() * 18, l = 15 + top * 14 + rnd() * 11;
      const len = 5 + rnd() * 11, lean = (rnd() - 0.5) * 9;
      g.strokeStyle = 'hsla(' + hue + ',' + sat + '%,' + (dry ? l + 14 : l) + '%,0.85)';
      g.lineWidth = 0.8 + rnd() * 1.3;
      wrapDraw(w, h, rnd() * w, rnd() * h, 14, function (x, y) {
        g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + lean * 0.2, y - len * 0.6, x + lean, y - len); g.stroke();
      });
    }
    for (let i = 0; i < 260; i++) {
      const x = rnd() * w, y = rnd() * h;
      g.fillStyle = 'hsla(' + (92 + rnd() * 16) + ',34%,' + (24 + rnd() * 10) + '%,0.8)';
      for (let q = 0; q < 3; q++) { const a = q * 2.1 + rnd(); g.beginPath(); g.arc(x + Math.cos(a) * 3, y + Math.sin(a) * 3, 2.6, 0, 7); g.fill(); }
    }
    for (let i = 0; i < 70; i++) {
      g.fillStyle = rnd() < 0.6 ? 'rgba(238,234,214,0.8)' : 'rgba(226,196,70,0.85)';
      g.beginPath(); g.arc(rnd() * w, rnd() * h, 1.2 + rnd() * 1.2, 0, 7); g.fill();
    }
  }, 75, 75);
}

// Asfalt: zrno kameniva, vyjeté stopy, praskliny zalité zálivkou, záplaty a ošoupané značení.
// Dlaždice je celá šířka vozovky (7 m) × 16 m délky.
function makeAsphaltTexture() {
  return canvasTexture(512, 1024, function (g, w, h) {
    const rnd = seededRandom(19);
    g.fillStyle = '#55565a';
    g.fillRect(0, 0, w, h);
    stains(g, w, h, rnd, 40, 40, 150, '36,36,40', 0.30);
    stains(g, w, h, rnd, 26, 40, 130, '122,120,114', 0.20);
    [0.17, 0.36, 0.64, 0.83].forEach(function (u) {   // vyjeté stopy kol
      const grd = g.createLinearGradient((u - 0.075) * w, 0, (u + 0.075) * w, 0);
      grd.addColorStop(0, 'rgba(30,30,33,0)'); grd.addColorStop(0.5, 'rgba(30,30,33,0.26)'); grd.addColorStop(1, 'rgba(30,30,33,0)');
      g.fillStyle = grd;
      g.fillRect((u - 0.075) * w, 0, 0.15 * w, h);
    });
    // záplaty po výkopech
    [[0.10, 0.60, 0.24, 0.16]].forEach(function (p) {
      g.fillStyle = 'rgba(52,52,56,0.42)';
      g.fillRect(p[0] * w, p[1] * h, p[2] * w, p[3] * h);
      g.strokeStyle = 'rgba(24,24,26,0.5)'; g.lineWidth = 2;
      g.strokeRect(p[0] * w, p[1] * h, p[2] * w, p[3] * h);
    });
    grain(g, w, h, rnd, 26000, 1.5, 0.12, 0.20);
    for (let i = 0; i < 1500; i++) {   // jednotlivá zrna štěrku
      const l = 88 + rnd() * 70;
      g.fillStyle = 'rgba(' + l + ',' + l + ',' + (l - 4) + ',0.55)';
      g.fillRect(rnd() * w, rnd() * h, 1.6 + rnd(), 1.4 + rnd());
    }
    for (let k = 0; k < 6; k++) {   // praskliny
      let x = rnd() * w, y = rnd() * h, a = rnd() * 6.3;
      g.strokeStyle = k < 2 ? 'rgba(26,26,28,0.55)' : 'rgba(30,30,32,0.42)';
      g.lineWidth = k < 2 ? 2 : 1.1;
      g.beginPath(); g.moveTo(x, y);
      for (let q = 0; q < 16; q++) { a += (rnd() - 0.5) * 0.9; x += Math.cos(a) * 14; y += Math.sin(a) * 14; g.lineTo(x, y); }
      g.stroke();
    }
    g.fillStyle = 'rgba(26,24,20,0.30)';   // prach u krajnic
    g.fillRect(0, 0, 9, h); g.fillRect(w - 9, 0, 9, h);
    const paint = '#dcdad0';
    g.fillStyle = paint;
    g.fillRect(13, 0, 10, h); g.fillRect(w - 23, 0, 10, h);
    for (let y = 0; y < h; y += h / 2) g.fillRect(w / 2 - 5, y + 40, 10, 210);
    for (let i = 0; i < 2600; i++) {   // ošoupaná barva
      const u = rnd(), x = u < 0.33 ? 13 : u < 0.66 ? w - 23 : w / 2 - 5;
      g.fillStyle = 'rgba(74,74,77,' + (0.35 + rnd() * 0.5) + ')';
      g.fillRect(x + rnd() * 10, rnd() * h, 1 + rnd() * 2.4, 1 + rnd() * 2.6);
    }
  }, 1, 1);
}

// Louže: kde je číslo (zelený kanál) nízké, tam se mokrý asfalt leskne jako hladina.
function makeWetTexture() {
  return canvasTexture(256, 512, function (g, w, h) {
    const rnd = seededRandom(61);
    g.fillStyle = 'rgb(255,168,255)';
    g.fillRect(0, 0, w, h);
    stains(g, w, h, rnd, 60, 14, 60, '255,96,255', 0.7);
    stains(g, w, h, rnd, 18, 16, 52, '255,14,255', 1);
    [0.17, 0.36, 0.64, 0.83].forEach(function (u) {
      const grd = g.createLinearGradient((u - 0.06) * w, 0, (u + 0.06) * w, 0);
      grd.addColorStop(0, 'rgba(255,60,255,0)'); grd.addColorStop(0.5, 'rgba(255,60,255,0.6)'); grd.addColorStop(1, 'rgba(255,60,255,0)');
      g.fillStyle = grd; g.fillRect((u - 0.06) * w, 0, 0.12 * w, h);
    });
  }, 1, 1);
}

// Chodník: betonové desky 50 × 50 cm, každá trochu jiná, ve spárách mech. Dlaždice je 2 × 4 m.
function makePavementTexture() {
  return canvasTexture(512, 1024, function (g, w, h) {
    const rnd = seededRandom(31), k = 128;
    g.fillStyle = '#4a4a3e';
    g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += k) for (let x = 0; x < w; x += k) {
      const l = 128 + rnd() * 26, warm = rnd() * 8;
      g.fillStyle = 'rgb(' + Math.round(l + warm) + ',' + Math.round(l + warm * 0.4) + ',' + Math.round(l - 8) + ')';
      g.fillRect(x + 2, y + 2, k - 4, k - 4);
      g.fillStyle = 'rgba(255,255,255,0.16)'; g.fillRect(x + 2, y + 2, k - 4, 2); g.fillRect(x + 2, y + 2, 2, k - 4);
      g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(x + 2, y + k - 4, k - 4, 2); g.fillRect(x + k - 4, y + 2, 2, k - 4);
      if (rnd() < 0.12) {   // prasklá deska
        g.strokeStyle = 'rgba(40,38,34,0.6)'; g.lineWidth = 1.6;
        g.beginPath(); g.moveTo(x + 6, y + rnd() * k); g.lineTo(x + k * 0.5, y + rnd() * k); g.lineTo(x + k - 6, y + rnd() * k); g.stroke();
      }
    }
    stains(g, w, h, rnd, 46, 18, 90, '60,56,48', 0.28);
    grain(g, w, h, rnd, 15000, 1.7, 0.10, 0.14);
    for (let i = 0; i < 500; i++) {
      const along = rnd() < 0.5, a = Math.floor(rnd() * 8) * k, b = rnd() * h;
      g.fillStyle = 'hsla(' + (76 + rnd() * 24) + ',30%,' + (20 + rnd() * 12) + '%,0.7)';
      if (along) g.fillRect(a % w - 1, b, 3, 3 + rnd() * 6); else g.fillRect(b % w, a - 1, 3 + rnd() * 6, 3);
    }
  }, 1, 1);
}

// Cihlový dům baťovské čtvrti: betonový skelet, režné zdivo a bílá okna. 2 osy po 4 m × 2 podlaží po 3,2 m.
function makeFacadeTexture() {
  return facadePair(1024, 820, 2, 2, function (g, glow) {
    const rnd = seededRandom(43), bw = 512, fh = 410;
    for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) {
      const x = c * bw, y = r * fh;
      brickwork(g, x, y, bw, fh, rnd, 32, 10, [142, 72, 52]);
      stains(g, 1024, 820, rnd, 4, 60, 150, '40,24,18', 0.22);
      g.fillStyle = '#b5ab99';   // věnec a sloupek skeletu
      g.fillRect(x, y, bw, 34); g.fillRect(x, y, 26, fh); g.fillRect(x + bw - 26, y, 26, fh);
      g.fillStyle = 'rgba(0,0,0,0.30)';
      g.fillRect(x + 26, y + 34, bw - 52, 7); g.fillRect(x + 26, y + 34, 5, fh - 34);
      g.fillStyle = 'rgba(255,255,255,0.18)'; g.fillRect(x, y, bw, 3);
      [70, 272].forEach(function (wx) { paintWindow(g, glow, rnd, x + wx, y + 118, 170, 196, { frame: 8, panes: 2, color: '#e6e0d0', sillColor: '#aaa08e' }); });
    }
    grain(g, 1024, 820, rnd, 9000, 1.8, 0.06, 0.10);
  });
}

// Baťův mrakodrap (budova 21): železobetonový skelet 6,15 × 4,84 m, cihelné parapety a trojice oken. 2 × 2 moduly.
function makeTowerTexture() {
  return facadePair(1024, 806, 2, 2, function (g, glow) {
    const rnd = seededRandom(21), bw = 512, fh = 403;
    for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) {
      const x = c * bw, y = r * fh;
      brickwork(g, x, y, bw, fh, rnd, 21, 7, [146, 78, 58]);
      g.fillStyle = '#c9c0ae';
      g.fillRect(x, y, bw, 46); g.fillRect(x, y, 34, fh); g.fillRect(x + bw - 34, y, 34, fh);
      g.fillStyle = 'rgba(0,0,0,0.32)'; g.fillRect(x + 34, y + 46, bw - 68, 8); g.fillRect(x + 34, y + 46, 6, fh - 46);
      g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(x, y, bw, 3);
      for (let k = 0; k < 3; k++) paintWindow(g, glow, rnd, x + 44 + k * 143, y + 58, 138, 212, { frame: 6, panes: 2, color: '#d9d4c6', lit: 0.5, sillColor: '#b8ae9c' });
    }
    stains(g, 1024, 806, rnd, 24, 60, 170, '60,48,38', 0.16);
    grain(g, 1024, 806, rnd, 8000, 1.8, 0.05, 0.08);
  });
}

// Omítnuté městské domy: 4 osy po 3 m × 4 podlaží po 3 m, okna se závěsy, balkónové dveře, zatékání pod parapety.
function makeCityTexture() {
  return facadePair(1024, 1024, 4, 4, function (g, glow) {
    const rnd = seededRandom(88), k = 256;
    g.fillStyle = '#d8d4ca';
    g.fillRect(0, 0, 1024, 1024);
    stains(g, 1024, 1024, rnd, 40, 70, 220, '120,108,90', 0.20);
    grain(g, 1024, 1024, rnd, 22000, 2, 0.10, 0.07);
    for (let r = 0; r < 4; r++) {
      g.fillStyle = 'rgba(90,80,66,0.35)'; g.fillRect(0, r * k, 1024, 4);
      g.fillStyle = 'rgba(255,255,255,0.30)'; g.fillRect(0, r * k + 4, 1024, 5);
      for (let c = 0; c < 4; c++) {
        const x = c * k + 62, y = r * k + 60, tall = rnd() < 0.18;
        g.fillStyle = 'rgba(255,255,255,0.34)'; g.fillRect(x - 13, y - 13, 158, (tall ? 176 : 150) + 13);   // šambrána
        paintWindow(g, glow, rnd, x, y, 132, tall ? 176 : 142, { frame: 7, panes: 2, color: rnd() < 0.7 ? '#efece4' : '#6b4a32' });
        if (!tall) {
          const st = g.createLinearGradient(0, y + 150, 0, y + 196);
          st.addColorStop(0, 'rgba(70,62,50,0.26)'); st.addColorStop(1, 'rgba(70,62,50,0)');
          g.fillStyle = st; g.fillRect(x + 8 + rnd() * 30, y + 150, 30 + rnd() * 50, 46);
        }
      }
    }
  });
}

// Kůra: rozbrázděné svislé pláty, světlé hřbety, tmavé praskliny a trocha lišejníku.
function makeBarkTexture() {
  return canvasTexture(256, 512, function (g, w, h) {
    const rnd = seededRandom(5);
    g.fillStyle = '#4b3d31';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 420; i++) {
      const l = 22 + rnd() * 22, len = 40 + rnd() * 110, wd = 5 + rnd() * 11, lean = (rnd() - 0.5) * 14;
      wrapDraw(w, h, rnd() * w, rnd() * h, 130, function (x, y) {
        g.fillStyle = 'hsl(' + (24 + rnd() * 10) + ',' + (14 + rnd() * 12) + '%,' + l + '%)';
        g.beginPath(); g.moveTo(x, y - len / 2);
        g.quadraticCurveTo(x + wd, y, x + lean, y + len / 2); g.quadraticCurveTo(x - wd, y, x, y - len / 2); g.fill();
      });
    }
    for (let i = 0; i < 120; i++) {
      g.strokeStyle = 'rgba(18,13,10,0.65)'; g.lineWidth = 1 + rnd() * 2.4;
      const len = 40 + rnd() * 90, b = (rnd() - 0.5) * 16;
      wrapDraw(w, h, rnd() * w, rnd() * h, 100, function (x, y) { g.beginPath(); g.moveTo(x, y - len / 2); g.quadraticCurveTo(x + b, y, x - b * 0.4, y + len / 2); g.stroke(); });
    }
    stains(g, w, h, rnd, 16, 12, 44, '112,122,84', 0.35);
    grain(g, w, h, rnd, 5000, 1.6, 0.08, 0.14);
  }, 1, 1);
}

// Březová kůra: světlý kmen s tmavými vodorovnými znaky.
function makeBirchTexture() {
  return canvasTexture(128, 256, function (g, w, h) {
    const rnd = seededRandom(17);
    g.fillStyle = '#e7e1d4';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 70; i++) {
      g.fillStyle = 'rgba(214,206,190,0.7)';
      g.fillRect(rnd() * w, rnd() * h, 8 + rnd() * 18, 2 + rnd() * 4);
    }
    for (let i = 0; i < 46; i++) {
      const y = rnd() * h;
      g.fillStyle = rnd() > 0.3 ? '#2a2622' : '#5a5348';
      g.fillRect(rnd() * w, y, 10 + rnd() * 28, 1.4 + rnd() * 2.2);
    }
    for (let i = 0; i < 12; i++) {
      g.fillStyle = 'rgba(70,62,52,0.45)';
      g.beginPath();
      g.ellipse(rnd() * w, rnd() * h, 3 + rnd() * 4, 5 + rnd() * 6, 0, 0, Math.PI * 2);
      g.fill();
    }
  }, 1, 2);
}

// Listí: atlas 2 × 2. Tři pole jsou chomáče listů s průhledným okolím, čtvrté je hustá výplň pro vnitřek koruny.
function makeLeafTexture() {
  return canvasTexture(1024, 1024, function (g, w, h) {
    const rnd = seededRandom(104), k = 512;
    g.clearRect(0, 0, w, h);
    const leaf = function (x, y, a, len, l, hue) {
      g.save(); g.translate(x, y); g.rotate(a);
      g.fillStyle = 'hsl(' + hue + ',' + (34 + rnd() * 14) + '%,' + l + '%)';
      g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(len * 0.42, -len * 0.34, len, 0); g.quadraticCurveTo(len * 0.42, len * 0.34, 0, 0); g.fill();
      g.strokeStyle = 'hsla(' + hue + ',30%,' + (l + 12) + '%,0.6)'; g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(2, 0); g.lineTo(len * 0.9, 0); g.stroke();
      g.restore();
    };
    [[0, 0], [1, 0], [0, 1]].forEach(function (q) {
      const cx = q[0] * k + k / 2, cy = q[1] * k + k / 2;
      g.save();
      g.beginPath(); g.rect(q[0] * k + 6, q[1] * k + 6, k - 12, k - 12); g.clip();
      g.strokeStyle = '#4a3a28'; g.lineWidth = 5;
      for (let b = 0; b < 7; b++) { const a = b / 7 * 6.28 + rnd(); g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx + Math.cos(a) * 170, cy + Math.sin(a) * 170); g.stroke(); }
      for (let i = 0; i < 520; i++) {
        const t = i / 520, a = rnd() * 6.28, r = Math.pow(rnd(), 0.62) * (212 - 40 * t) * (0.82 + 0.18 * Math.sin(a * 5 + q[0] * 2 + q[1]));
        leaf(cx + Math.cos(a) * r, cy + Math.sin(a) * r, a + (rnd() - 0.5) * 2.2, 26 + rnd() * 20, 15 + t * 19 + rnd() * 8, 80 + rnd() * 26);
      }
      g.restore();
    });
    g.save();
    g.beginPath(); g.rect(k, k, k, k); g.clip();
    g.fillStyle = '#1d2a14'; g.fillRect(k, k, k, k);
    for (let i = 0; i < 1500; i++) leaf(k + rnd() * k, k + rnd() * k, rnd() * 6.28, 22 + rnd() * 18, 11 + i / 1500 * 14 + rnd() * 6, 82 + rnd() * 24);
    g.restore();
  }, 1, 1);
}

// Smrkové větve: levá polovina je větev s jehličím na průhledném pozadí (špička nahoře), pravá hustá výplň.
function makeNeedleTexture() {
  return canvasTexture(1024, 512, function (g, w, h) {
    const rnd = seededRandom(29);
    g.clearRect(0, 0, w, h);
    g.lineCap = 'round';
    const spray = function (x0, y0, x1, y1, len, n) {
      const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), a = Math.atan2(dy, dx);
      g.strokeStyle = '#3d3022'; g.lineWidth = 4; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
      for (let i = 0; i < n; i++) {
        const t = rnd(), s = rnd() < 0.5 ? 1 : -1, b = a + s * (0.55 + rnd() * 0.6), q = len * (1 - t * 0.5) * (0.6 + rnd() * 0.5);
        g.strokeStyle = 'hsl(' + (118 + rnd() * 34) + ',' + (20 + rnd() * 14) + '%,' + (13 + rnd() * 18) + '%)'; g.lineWidth = 2 + rnd() * 1.6;
        g.beginPath(); g.moveTo(x0 + dx * t, y0 + dy * t); g.lineTo(x0 + dx * t + Math.cos(b) * q, y0 + dy * t + Math.sin(b) * q); g.stroke();
      }
      return l;
    };
    g.save(); g.beginPath(); g.rect(4, 4, 504, 504); g.clip();
    spray(256, 508, 256, 24, 60, 520);
    for (let k = 0; k < 9; k++) { const y = 480 - k * 50, r = 232 * (1 - k / 11); [-1, 1].forEach(function (s) { spray(256, y, 256 + s * r, y - r * 0.55, 42, 190); }); }
    g.restore();
    g.save(); g.beginPath(); g.rect(512, 0, 512, 512); g.clip();
    g.fillStyle = '#141d14'; g.fillRect(512, 0, 512, 512);
    for (let i = 0; i < 2600; i++) {
      const x = 512 + rnd() * 512, y = rnd() * 512, a = rnd() * 3.14;
      g.strokeStyle = 'hsl(' + (118 + rnd() * 34) + ',20%,' + (9 + rnd() * 13) + '%)'; g.lineWidth = 2.4;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * 16, y + Math.sin(a) * 16); g.stroke();
    }
    g.restore();
  }, 1, 1);
}

// Trsy trávy: čtyři varianty stébel vedle sebe na průhledném pozadí.
function makeBladeTexture() {
  return canvasTexture(1024, 256, function (g, w, h) {
    const rnd = seededRandom(233);
    g.clearRect(0, 0, w, h);
    for (let k = 0; k < 4; k++) {
      for (let i = 0; i < 54; i++) {
        const t = i / 54, x = k * 256 + 40 + rnd() * 176, top = 14 + rnd() * 120 + Math.abs(x - k * 256 - 128) * 0.5, lean = (rnd() - 0.5) * 74, bw = 4 + rnd() * 5;
        const tip = Math.max(k * 256 + 5, Math.min(k * 256 + 251, x + lean)), dry = rnd() < 0.12;
        const grd = g.createLinearGradient(0, h, 0, top);
        grd.addColorStop(0, 'hsl(' + (dry ? 60 : 82) + ',34%,' + (22 + t * 5) + '%)');
        grd.addColorStop(1, 'hsl(' + (dry ? 48 : 76 + rnd() * 20) + ',' + (34 + rnd() * 12) + '%,' + (dry ? 52 : 35 + t * 13) + '%)');
        g.fillStyle = grd;
        g.beginPath(); g.moveTo(x - bw, h); g.quadraticCurveTo(x - bw * 0.4, (h + top) / 2, tip, top); g.quadraticCurveTo(x + bw * 0.9, (h + top) / 2, x + bw, h); g.fill();
      }
      if (k === 3) for (let i = 0; i < 9; i++) {   // luční kvítí
        const x = k * 256 + 40 + rnd() * 176, y = 30 + rnd() * 80;
        g.strokeStyle = '#4d6a2c'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (rnd() - 0.5) * 20, h); g.stroke();
        g.fillStyle = i % 3 ? '#e9e4cf' : '#dcb93a';
        for (let q = 0; q < 7; q++) { const a = q / 7 * 6.28; g.beginPath(); g.ellipse(x + Math.cos(a) * 6, y + Math.sin(a) * 6, 4.6, 3, a, 0, 7); g.fill(); }
        g.fillStyle = '#c99a24'; g.beginPath(); g.arc(x, y, 3.6, 0, 7); g.fill();
      }
    }
  });
}

// Zalesněné kopce na obzoru: koruny stromů shora, sem tam louka.
function makeForestTexture() {
  return canvasTexture(512, 512, function (g, w, h) {
    const rnd = seededRandom(717);
    g.fillStyle = '#33452a'; g.fillRect(0, 0, w, h);
    stains(g, w, h, rnd, 9, 30, 80, '104,120,62', 0.8);
    for (let i = 0; i < 5200; i++) {
      const x = rnd() * w, y = rnd() * h, r = 3 + rnd() * 5, fir = rnd() < 0.4, l = (fir ? 13 : 19) + rnd() * 11;
      if (rnd() < 0.5) continue;
      wrapDraw(w, h, x, y, 12, function (px, py) {
        g.fillStyle = 'rgba(12,20,12,0.5)'; g.beginPath(); g.arc(px + 1.5, py + 2.5, r, 0, 7); g.fill();
        g.fillStyle = 'hsl(' + (fir ? 128 : 84 + (i % 23)) + ',' + (fir ? 20 : 31) + '%,' + l + '%)'; g.beginPath(); g.arc(px, py, r, 0, 7); g.fill();
        g.fillStyle = 'rgba(210,220,150,0.12)'; g.beginPath(); g.arc(px - r * 0.3, py - r * 0.35, r * 0.5, 0, 7); g.fill();
      });
    }
  }, 9, 5);
}
