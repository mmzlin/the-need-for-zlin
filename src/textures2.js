// Další procedurální textury: panelové domy, Baťova cihla a okna, dopravní značení, přechod, SPZ, kámen.
// Předpokládá canvasTexture a seededRandom z textures.js.

function drawBrickField(g, x0, y0, w, h, rnd, base, rowH, brickW) {
  g.fillStyle = base;
  g.fillRect(x0, y0, w, h);
  for (let row = 0; row * rowH < h; row++) {
    const off = row % 2 ? brickW / 2 : 0;
    for (let x = -off; x < w; x += brickW) {
      const sh = 0.88 + rnd() * 0.2;
      g.fillStyle = 'rgb(' + Math.round(158 * sh) + ',' + Math.round(74 * sh) + ',' + Math.round(50 * sh) + ')';
      const bx = Math.max(0, x + 1);
      const bw = Math.min(brickW - 2, w - bx);
      if (bw > 0) g.fillRect(x0 + bx, y0 + row * rowH + 1, bw, rowH - 2);
    }
  }
}

// Panelový dům: jedno podlaží a jedna okenní osa (6 m x 2,8 m). Světlý betonový panel se spárami, plastové okno
// a lodžie s barevným parapetem. Barvu domu dodá materiál, proto je základ téměř bílý.
function makePanelTexture() {
  return canvasTexture(256, 128, function (g, w, h) {
    const rnd = seededRandom(91);
    g.fillStyle = '#f1efe9';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 2600; i++) {
      g.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.18)' : 'rgba(60,55,45,0.07)';
      g.fillRect(rnd() * w, rnd() * h, 1 + rnd() * 2, 1 + rnd() * 2);
    }
    // spáry panelů
    g.fillStyle = 'rgba(70,64,54,0.38)';
    g.fillRect(0, 0, 2, h);
    g.fillRect(w - 2, 0, 2, h);
    g.fillRect(0, h - 3, w, 3);
    g.fillRect(w * 0.5 - 1, 0, 2, h * 0.16);
    // okno
    const wx = 26, wy = 24, ww = 84, wh = 74;
    g.fillStyle = 'rgba(50,45,38,0.35)';
    g.fillRect(wx - 3, wy - 3, ww + 6, wh + 8);
    g.fillStyle = '#fbfaf6';
    g.fillRect(wx, wy, ww, wh);
    const gl = g.createLinearGradient(wx, wy, wx, wy + wh);
    gl.addColorStop(0, '#8fb0c2');
    gl.addColorStop(0.5, '#4f6f82');
    gl.addColorStop(1, '#2c4050');
    g.fillStyle = gl;
    g.fillRect(wx + 5, wy + 5, ww / 2 - 8, wh - 10);
    g.fillRect(wx + ww / 2 + 3, wy + 5, ww / 2 - 8, wh - 10);
    g.fillStyle = 'rgba(255,255,255,0.28)';
    g.fillRect(wx + 9, wy + 9, 8, 26);
    // lodžie s tmavým pozadím a kovovým zábradlím
    const lx = 140, ly = 16, lw = 100, lh = 92;
    g.fillStyle = 'rgba(40,36,32,0.55)';
    g.fillRect(lx, ly, lw, lh);
    g.fillStyle = 'rgba(85,100,112,0.9)';
    g.fillRect(lx + 14, ly + 12, lw - 28, lh - 40);
    g.fillStyle = 'rgba(255,255,255,0.18)';
    g.fillRect(lx + 20, ly + 16, 10, 36);
    g.fillStyle = '#d9d4c6';
    g.fillRect(lx - 3, ly + lh - 24, lw + 6, 26);
    g.fillStyle = 'rgba(70,64,54,0.55)';
    for (let x = lx; x < lx + lw; x += 9) g.fillRect(x, ly + lh - 22, 2, 20);
    g.fillRect(lx - 3, ly + lh - 24, lw + 6, 3);
  }, 1, 1);
}

// Baťova továrna: železobetonový skelet 6,15 x 4,2 m vyplněný cihlou, pásová okna s ocelovými rámy.
function makeBataFactoryTexture() {
  return canvasTexture(256, 176, function (g, w, h) {
    const rnd = seededRandom(615);
    drawBrickField(g, 0, 0, w, h, rnd, '#8e4630', 7, 15);
    // stropní deska
    g.fillStyle = '#cdc7ba';
    g.fillRect(0, 0, w, 14);
    g.fillStyle = 'rgba(0,0,0,0.25)';
    g.fillRect(0, 14, w, 3);
    // okenní pás: ocelové rámy s tabulkami
    const x0 = 30, x1 = w - 30, y0 = 24, y1 = 120;
    g.fillStyle = '#d9d3c4';
    g.fillRect(x0 - 5, y0 - 5, x1 - x0 + 10, y1 - y0 + 10);
    const gl = g.createLinearGradient(0, y0, 0, y1);
    gl.addColorStop(0, '#9db7c4');
    gl.addColorStop(0.5, '#587386');
    gl.addColorStop(1, '#2f414f');
    g.fillStyle = gl;
    g.fillRect(x0, y0, x1 - x0, y1 - y0);
    g.fillStyle = '#2e3a40';
    const cols = 4;
    const rows = 3;
    for (let c = 0; c <= cols; c++) g.fillRect(x0 + c * (x1 - x0) / cols - 1.5, y0, 3, y1 - y0);
    for (let r = 0; r <= rows; r++) g.fillRect(x0, y0 + r * (y1 - y0) / rows - 1.5, x1 - x0, 3);
    g.fillStyle = 'rgba(255,255,255,0.18)';
    g.fillRect(x0 + 6, y0 + 6, 18, 24);
    // betonový parapet
    g.fillStyle = '#cdc7ba';
    g.fillRect(x0 - 8, y1 + 5, x1 - x0 + 16, 8);
    // sloupy skeletu na okrajích
    g.fillStyle = '#a2402b';
    g.fillRect(0, 17, 14, h - 17);
    g.fillRect(w - 14, 17, 14, h - 17);
  }, 1, 1);
}

// Baťův domek: cihlová stěna se dvěma okny v přízemí a dvěma v patře, bílé rámy.
function makeBataHouseTexture() {
  return canvasTexture(256, 208, function (g, w, h) {
    const rnd = seededRandom(1935);
    drawBrickField(g, 0, 0, w, h, rnd, '#8a432d', 8, 16);
    g.fillStyle = '#cfc8b8';
    g.fillRect(0, h * 0.5 - 5, w, 8);
    [[34, 22], [150, 22], [34, 122], [150, 122]].forEach(function (p) {
      g.fillStyle = 'rgba(30,14,8,0.4)';
      g.fillRect(p[0] - 5, p[1] - 4, 78, 76);
      g.fillStyle = '#efe9da';
      g.fillRect(p[0] - 3, p[1] - 3, 74, 70);
      const gl = g.createLinearGradient(0, p[1], 0, p[1] + 64);
      gl.addColorStop(0, '#7f9fb0');
      gl.addColorStop(1, '#2b3d4a');
      g.fillStyle = gl;
      g.fillRect(p[0] + 3, p[1] + 3, 62, 58);
      g.fillStyle = '#efe9da';
      g.fillRect(p[0] + 33, p[1] + 3, 3, 58);
      g.fillRect(p[0] + 3, p[1] + 30, 62, 3);
      g.fillStyle = '#cfc8b8';
      g.fillRect(p[0] - 8, p[1] + 64, 90, 7);
    });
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
