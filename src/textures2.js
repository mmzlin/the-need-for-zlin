// Další procedurální textury: panelové domy, Baťova cihla a okna, dopravní značení, přechod, SPZ, kámen.
// Předpokládá canvasTexture a seededRandom z textures.js.

// Panelový dům: 2 osy po 6 m × 3 podlaží po 2,8 m. V každé ose je okno a lodžie, za kterou je balkónové okno.
// style 0 = zateplená fasáda s barevným pruhem, 1 = lodžie s tmavším polem, 2 = původní beton s viditelnými spárami.
const LOGGIA_U = 0.70;   // střed lodžie v ose, podle něj se osazují balkóny
function makePanelTexture(style) {
  return facadePair(1024, 717, 2, 3, function (g, glow) {
    const rnd = seededRandom(91 + style * 17), W = 1024, H = 717, bw = 512, fh = 239;
    const raw = style === 2;
    g.fillStyle = raw ? '#b9b5aa' : '#e2dfd6';
    g.fillRect(0, 0, W, H);
    stains(g, W, H, rnd, raw ? 60 : 26, 40, 190, raw ? '84,78,66' : '130,122,106', raw ? 0.26 : 0.16);
    grain(g, W, H, rnd, raw ? 30000 : 14000, 1.8, 0.10, raw ? 0.13 : 0.07);
    for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) {
      const x = c * bw, y = r * fh;
      if (style === 0) { g.fillStyle = 'rgba(96,88,76,0.30)'; g.fillRect(x + 22, y + 62, 232, 132); }   // tmavší meziokenní pole
      if (style === 1) { g.fillStyle = 'rgba(120,104,84,0.34)'; g.fillRect(x + 262, y, 200, fh); }
      if (raw) {   // tmelené spáry panelů
        g.fillStyle = 'rgba(60,56,48,0.62)'; g.fillRect(x, y, 3, fh); g.fillRect(x + 258, y, 3, fh); g.fillRect(x, y, bw, 4);
        g.fillStyle = 'rgba(255,255,255,0.22)'; g.fillRect(x + 3, y + 4, bw - 6, 2);
      } else { g.fillStyle = 'rgba(70,64,54,0.20)'; g.fillRect(x, y, bw, 2); }
      paintWindow(g, glow, rnd, x + 48, y + 66, 176, 122, { frame: 7, panes: 2, color: '#f0eee8' });
      // lodžie: hluboký stín, dveře s oknem
      const lx = x + 262, lw = 194, ly = y + 16, lh = fh - 18;
      g.fillStyle = raw ? '#6d6a62' : '#8a857a'; g.fillRect(lx, ly, lw, lh);
      const sh = g.createLinearGradient(0, ly, 0, ly + lh);
      sh.addColorStop(0, 'rgba(12,12,14,0.74)'); sh.addColorStop(0.5, 'rgba(12,12,14,0.34)'); sh.addColorStop(1, 'rgba(12,12,14,0.22)');
      g.fillStyle = sh; g.fillRect(lx, ly, lw, lh);
      paintWindow(g, glow, rnd, lx + 22, ly + 36, 62, 176, { frame: 6, panes: 1, color: '#dedbd2', sill: false });
      paintWindow(g, glow, rnd, lx + 90, ly + 36, 84, 104, { frame: 6, panes: 1, color: '#dedbd2', sill: false });
      if (rnd() < 0.4) {   // prádlo
        ['#b8c4d0', '#c98a78', '#dcd8c8', '#7d8f9c'].forEach(function (col, q) { g.fillStyle = col; g.fillRect(lx + 26 + q * 38, ly + 104 + rnd() * 6, 28, 40 + rnd() * 16); });
      }
    }
  });
}

// Baťova továrna: železobetonový skelet 6,15 × 4,2 m, režné zdivo a tabulková ocelová okna. 2 osy × 2 podlaží.
function makeBataFactoryTexture() {
  return facadePair(1024, 700, 2, 2, function (g, glow) {
    const rnd = seededRandom(615), bw = 512, fh = 350;
    for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) {
      const x = c * bw, y = r * fh;
      brickwork(g, x, y, bw, fh, rnd, 21, 7, [148, 74, 54]);
      g.fillStyle = '#bcb3a2'; g.fillRect(x, y, bw, 38); g.fillRect(x, y, 30, fh); g.fillRect(x + bw - 30, y, 30, fh);
      g.fillStyle = 'rgba(0,0,0,0.32)'; g.fillRect(x + 30, y + 38, bw - 60, 8); g.fillRect(x + 30, y + 38, 6, fh - 38);
      const wx = x + 48, wy = y + 60, ww = bw - 96, wh = 190, cols = 8, rows = 4;
      g.fillStyle = 'rgba(16,12,10,0.5)'; g.fillRect(wx - 5, wy - 5, ww + 10, wh + 8);
      const lit = rnd() < 0.55;
      for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
        const px = wx + i * ww / cols + 2, py = wy + j * wh / rows + 2, pw = ww / cols - 4, ph = wh / rows - 4, k = rnd();
        g.fillStyle = k < 0.08 ? '#93a4a6' : 'hsl(' + (200 + rnd() * 12) + ',' + (14 + rnd() * 10) + '%,' + (40 - j * 6 + rnd() * 9) + '%)';
        g.fillRect(px, py, pw, ph);
        g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.moveTo(px, py); g.lineTo(px + pw * 0.6, py); g.lineTo(px, py + ph * 0.7); g.fill();
        if (lit) { glow.fillStyle = 'rgb(' + Math.round(210 + k * 40) + ',' + Math.round(170 + k * 34) + ',' + Math.round(104 + k * 30) + ')'; glow.fillRect(px, py, pw, ph); }
      }
      g.fillStyle = '#b3aa99'; g.fillRect(wx - 10, wy + wh + 4, ww + 20, 10);
      g.fillStyle = 'rgba(0,0,0,0.28)'; g.fillRect(wx - 8, wy + wh + 14, ww + 16, 6);
    }
    stains(g, 1024, 700, rnd, 30, 50, 170, '38,24,18', 0.24);
  });
}

// Baťův domek: režné zdivo, dvě okna v přízemí a dvě v patře, okenice a popínavý břečťan. Celá stěna 8 × 6,4 m.
function makeBataHouseTexture() {
  return facadePair(1024, 820, 1, 1, function (g, glow) {
    const rnd = seededRandom(1935);
    brickwork(g, 0, 0, 1024, 820, rnd, 32, 9, [144, 70, 50]);
    stains(g, 1024, 820, rnd, 16, 60, 200, '40,24,18', 0.22);
    g.fillStyle = '#b9b0a0'; g.fillRect(0, 0, 1024, 26); g.fillRect(0, 790, 1024, 30);
    g.fillStyle = 'rgba(0,0,0,0.3)'; g.fillRect(0, 26, 1024, 7);
    [[150, 110], [650, 110], [150, 500], [650, 500]].forEach(function (p) {
      paintWindow(g, glow, rnd, p[0], p[1], 224, 210, { frame: 10, panes: 2, color: '#ece7da', lit: 0.6 });
    });
    for (let i = 0; i < 900; i++) {
      const y = 820 - Math.pow(rnd(), 1.4) * 560, x = 1024 - Math.pow(rnd(), 1.8) * 190 * (0.4 + y / 820);
      g.fillStyle = 'hsl(' + (88 + rnd() * 24) + ',30%,' + (14 + rnd() * 16) + '%)';
      g.beginPath(); g.ellipse(x, y, 8 + rnd() * 6, 6 + rnd() * 4, rnd() * 3, 0, 7); g.fill();
    }
  });
}

// Střecha: asfaltové pásy se svary a skvrnami. Dlaždice je 6 × 6 m.
function makeRoofTexture() {
  return canvasTexture(256, 256, function (g, w, h) {
    const rnd = seededRandom(808);
    g.fillStyle = '#5b5751'; g.fillRect(0, 0, w, h);
    stains(g, w, h, rnd, 26, 14, 70, '130,124,112', 0.3); stains(g, w, h, rnd, 18, 14, 60, '30,30,30', 0.35);
    grain(g, w, h, rnd, 6000, 1.4, 0.10, 0.14);
    g.fillStyle = 'rgba(24,24,24,0.55)';
    for (let x = 0; x < w; x += 43) g.fillRect(x, 0, 2, h);
    g.fillRect(0, 90, w, 2);
  }, 1, 1);
}

// Sokl domů: šedá omítka se skvrnami od vody a spárami po 1,5 m. Dlaždice je 3 × 3 m, nahoře je okapní hrana.
function makeSoklTexture() {
  return canvasTexture(512, 512, function (g, w, h) {
    const rnd = seededRandom(1212);
    g.fillStyle = '#b4afa5'; g.fillRect(0, 0, w, h);
    stains(g, w, h, rnd, 34, 40, 150, '92,84,70', 0.22); stains(g, w, h, rnd, 14, 30, 90, '214,208,196', 0.22);
    grain(g, w, h, rnd, 15000, 1.7, 0.12, 0.13);
    for (let i = 0; i < 46; i++) {
      const x = rnd() * w, len = 50 + rnd() * 170, s = g.createLinearGradient(0, 0, 0, len);
      s.addColorStop(0, 'rgba(66,60,50,0.24)'); s.addColorStop(1, 'rgba(66,60,50,0)');
      g.fillStyle = s; g.fillRect(x, 0, 4 + rnd() * 14, len);
    }
    g.fillStyle = 'rgba(50,46,40,0.34)'; g.fillRect(0, 0, 3, h); g.fillRect(w / 2, 0, 3, h);
    g.fillStyle = 'rgba(255,255,255,0.30)'; g.fillRect(0, 0, w, 8);
    g.fillStyle = 'rgba(30,28,24,0.45)'; g.fillRect(0, 8, w, 7);
  }, 1, 1);
}

// Sklepní okénko s mříží.
function makeCellarTexture() {
  return canvasTexture(128, 64, function (g, w, h) {
    g.fillStyle = '#8d897f'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1b2126'; g.fillRect(8, 8, w - 16, h - 16);
    g.fillStyle = 'rgba(150,170,184,0.22)'; g.fillRect(8, 8, w - 16, 14);
    g.fillStyle = '#5d6266'; for (let x = 24; x < w - 12; x += 16) g.fillRect(x, 8, 3, h - 16);
  }, 1, 1);
}

// Litinový poklop kanálu s protiskluzovým vzorem.
function makeCoverTexture() {
  return canvasTexture(128, 128, function (g, w, h) {
    g.fillStyle = '#3f4043'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#5d5e61';
    for (let y = 0; y < 9; y++) for (let x = 0; x < 9; x++) { if ((x + y) % 2) continue; g.fillRect(8 + x * 13, 8 + y * 13, 10, 10); }
    g.strokeStyle = '#2a2b2d'; g.lineWidth = 7; g.beginPath(); g.arc(64, 64, 50, 0, 7); g.stroke();
    g.strokeStyle = '#6d6e70'; g.lineWidth = 5; g.beginPath(); g.arc(64, 64, 59, 0, 7); g.stroke();
  }, 1, 1);
}

// Červeno-bílé pruhy obrubníku v zatáčce. Jedna dlaždice jsou dva pruhy.
function makeKerbTexture() {
  return canvasTexture(32, 64, function (g, w, h) {
    g.fillStyle = '#d43328';
    g.fillRect(0, 0, w, h / 2);
    g.fillStyle = '#f3efe6';
    g.fillRect(0, h / 2, w, h / 2);
    g.fillStyle = 'rgba(0,0,0,0.12)';
    g.fillRect(0, 0, 3, h);
    g.fillRect(w - 3, 0, 3, h);
  }, 1, 1);
}

// Kámen na zídku biotopu.
function makeStoneTexture() {
  return canvasTexture(128, 128, function (g, w, h) {
    const rnd = seededRandom(404);
    g.fillStyle = '#8f8a7e';
    g.fillRect(0, 0, w, h);
    for (let row = 0; row < 4; row++) {
      let x = -rnd() * 30;
      while (x < w) {
        const bw = 26 + rnd() * 34;
        const l = 52 + rnd() * 22;
        g.fillStyle = 'hsl(' + (36 + rnd() * 10) + ',' + (6 + rnd() * 8) + '%,' + l + '%)';
        g.fillRect(x + 1.5, row * 32 + 1.5, bw - 3, 29);
        x += bw;
      }
    }
  }, 2, 1);
}

// Pruhy přechodu pro chodce, přes šířku silnice (u) je 14 pruhů po 0,5 m; mezery jsou průhledné.
function makeZebraTexture() {
  return canvasTexture(224, 16, function (g, w, h) {
    const rnd = seededRandom(66);
    g.clearRect(0, 0, w, h);
    for (let i = 0; i < 28; i += 2) {
      g.fillStyle = 'rgba(236,234,226,0.96)';
      g.fillRect(i * 8, 0, 8, h);
    }
    for (let i = 0; i < 160; i++) {
      g.fillStyle = 'rgba(80,80,76,0.35)';
      g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1);
    }
  }, 1, 1);
}

// Měkká záře pro světla (sprite se sčítacím mícháním).
function makeGlowTexture() {
  return canvasTexture(128, 128, function (g, w, h) {
    const grd = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    grd.addColorStop(0, 'rgba(255,255,255,1)');
    grd.addColorStop(0.18, 'rgba(255,255,255,0.75)');
    grd.addColorStop(0.5, 'rgba(255,255,255,0.18)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(0, 0, w, h);
  }, 1, 1);
}

// Česká SPZ: bílá s modrým pruhem EU a zlínským kódem kraje (Z).
function makePlateTexture(text) {
  return canvasTexture(256, 64, function (g, w, h) {
    g.fillStyle = '#f4f3ee';
    g.fillRect(0, 0, w, h);
    g.strokeStyle = '#1b1b1b';
    g.lineWidth = 3;
    g.strokeRect(2, 2, w - 4, h - 4);
    g.fillStyle = '#1c3f9c';
    g.fillRect(4, 4, 34, h - 8);
    g.fillStyle = '#f4d44a';
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      g.fillRect(21 + Math.cos(a) * 11 - 1, 20 + Math.sin(a) * 11 - 1, 2.5, 2.5);
    }
    g.fillStyle = '#ffffff';
    g.font = 'bold 14px Arial, Helvetica, sans-serif';
    g.textAlign = 'center';
    g.fillText('CZ', 21, 54);
    g.fillStyle = '#141414';
    g.font = 'bold 40px Arial, Helvetica, sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, 148, 34);
  }, 1, 1);
}

function plainTexture(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.anisotropy = 8;
  t.encoding = THREE.sRGBEncoding;
  return t;
}

function fitText(g, text, maxW, size, weight) {
  let s = size;
  g.font = (weight || 'bold') + ' ' + s + 'px Arial, Helvetica, sans-serif';
  while (g.measureText(text).width > maxW && s > 10) {
    s -= 2;
    g.font = (weight || 'bold') + ' ' + s + 'px Arial, Helvetica, sans-serif';
  }
  return s;
}

// Tabulka s názvem ulice: modrá s bílým rámečkem (zvykem v českých městech).
function makeStreetSignTexture(name, sub) {
  return plainTexture(512, 128, function (g, w, h) {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#12489a';
    g.fillRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#ffffff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    fitText(g, name, w - 70, 76, 'bold');
    g.fillText(name, w / 2, sub ? 52 : 64);
    if (sub) {
      g.font = 'bold 26px Arial, Helvetica, sans-serif';
      g.fillText(sub, w / 2, 100);
    }
  });
}

// Hnědá turistická tabule (cíl, památka).
function makeBrownSignTexture(text, sub) {
  return plainTexture(512, 160, function (g, w, h) {
    g.fillStyle = '#ffffff';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#6b3a1c';
    g.fillRect(8, 8, w - 16, h - 16);
    g.fillStyle = '#ffffff';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    fitText(g, text, w - 60, 62, 'bold');
    g.fillText(text, w / 2, sub ? 62 : 80);
    if (sub) {
      g.font = '28px Arial, Helvetica, sans-serif';
      g.fillText(sub, w / 2, 112);
    }
  });
}

function trianglePath(g, cx, cy, s) {
  const r = s * 0.5;
  const rad = s * 0.08;
  g.beginPath();
  g.moveTo(cx, cy - r);
  g.lineTo(cx + r * 0.95, cy + r * 0.78);
  g.lineTo(cx - r * 0.95, cy + r * 0.78);
  g.closePath();
  g.lineJoin = 'round';
  g.lineWidth = rad;
}

// Značky: limit rychlosti, výstražné zatáčky, přechod, zastávka.
function makeRoadSignTexture(kind) {
  return plainTexture(256, 256, function (g, w, h) {
    g.clearRect(0, 0, w, h);
    const cx = 128, cy = 128;
    if (kind === 'limit50') {
      g.fillStyle = '#c4161c';
      g.beginPath(); g.arc(cx, cy, 120, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffffff';
      g.beginPath(); g.arc(cx, cy, 88, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#111';
      g.font = 'bold 104px Arial, Helvetica, sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText('50', cx, cy + 6);
    } else if (kind === 'curveL' || kind === 'curveR') {
      trianglePath(g, cx, cy + 8, 250);
      g.fillStyle = '#c4161c'; g.fill();
      g.save(); g.translate(cx, cy + 22); g.scale(0.74, 0.74); g.translate(-cx, -cy - 22);
      trianglePath(g, cx, cy + 22, 250);
      g.fillStyle = '#ffffff'; g.fill();
      g.restore();
      const dir = kind === 'curveL' ? -1 : 1;
      g.strokeStyle = '#111'; g.lineWidth = 15; g.lineCap = 'butt';
      g.beginPath();
      g.moveTo(cx - dir * 6, cy + 92);
      g.lineTo(cx - dir * 6, cy + 20);
      g.quadraticCurveTo(cx - dir * 6, cy - 14, cx + dir * 34, cy - 22);
      g.stroke();
      g.fillStyle = '#111';
      g.beginPath();
      g.moveTo(cx + dir * 54, cy - 22);
      g.lineTo(cx + dir * 24, cy - 48);
      g.lineTo(cx + dir * 24, cy + 4);
      g.closePath(); g.fill();
    } else if (kind === 'zebra') {
      g.fillStyle = '#ffffff';
      g.fillRect(10, 10, 236, 236);
      g.fillStyle = '#1651a5';
      g.fillRect(18, 18, 220, 220);
      trianglePath(g, cx, cy + 6, 200);
      g.fillStyle = '#ffffff'; g.fill();
      g.fillStyle = '#111';
      g.beginPath(); g.arc(cx + 4, cy - 22, 11, 0, Math.PI * 2); g.fill();
      g.strokeStyle = '#111'; g.lineWidth = 11; g.lineCap = 'round';
      g.beginPath(); g.moveTo(cx + 2, cy - 8); g.lineTo(cx - 6, cy + 30); g.lineTo(cx - 16, cy + 62); g.stroke();
      g.beginPath(); g.moveTo(cx - 6, cy + 30); g.lineTo(cx + 14, cy + 62); g.stroke();
      g.beginPath(); g.moveTo(cx - 18, cy + 8); g.lineTo(cx + 2, cy - 4); g.lineTo(cx + 26, cy + 14); g.stroke();
      g.fillStyle = '#111'; g.fillRect(20, 214, 216, 4);
    } else if (kind === 'stop') {
      g.fillStyle = '#ffffff';
      g.fillRect(10, 10, 236, 236);
      g.fillStyle = '#1651a5';
      g.fillRect(18, 18, 220, 220);
      g.fillStyle = '#ffffff';
      g.fillRect(52, 54, 152, 108);
      g.fillStyle = '#1651a5';
      g.fillRect(64, 66, 128, 44);
      g.fillStyle = '#ffffff';
      g.beginPath(); g.arc(88, 168, 15, 0, Math.PI * 2); g.arc(168, 168, 15, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#1651a5';
      g.beginPath(); g.arc(88, 168, 7, 0, Math.PI * 2); g.arc(168, 168, 7, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#ffffff';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = 'bold 28px Arial, Helvetica, sans-serif';
      g.fillText('ZASTÁVKA', cx, 210);
    }
  });
}
