// Procedurální textury: tráva, asfalt, fasáda s balkony, okna mrakodrapu, oblaky, kůra a listí.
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

// Tráva: několik odstínů, světlé a tmavé skvrny, vyschlé trsy.
function makeGrassTexture() {
  return canvasTexture(512, 512, function (g, w, h) {
    const rnd = seededRandom(7);
    g.fillStyle = '#6e8f47';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 30000; i++) {
      const x = rnd() * w;
      const y = rnd() * h;
      const l = 26 + rnd() * 24;
      const hue = 78 + rnd() * 28;
      g.fillStyle = 'hsl(' + hue + ', ' + (34 + rnd() * 20) + '%, ' + l + '%)';
      g.fillRect(x, y, 1 + rnd() * 1.6, 1 + rnd() * 2.4);
    }
    for (let i = 0; i < 70; i++) {
      const x = rnd() * w;
      const y = rnd() * h;
      const r = 6 + rnd() * 20;
      const grd = g.createRadialGradient(x, y, 0, x, y, r);
      grd.addColorStop(0, 'rgba(176,160,82,0.32)');
      grd.addColorStop(1, 'rgba(176,160,82,0)');
      g.fillStyle = grd;
      g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }, 40, 40);
}

// Asfalt s přerušovanou středovou čarou, plnými okraji a záplatami.
// Jedna dlaždice odpovídá 8 metrům délky silnice, u je přes šířku 0..1.
function makeAsphaltTexture() {
  return canvasTexture(256, 256, function (g, w, h) {
    const rnd = seededRandom(19);
    g.fillStyle = '#4b4c50';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 12000; i++) {
      g.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.08)' : 'rgba(0,0,0,0.14)';
      g.fillRect(rnd() * w, rnd() * h, 1 + rnd(), 1 + rnd());
    }
    // záplaty a tmavší pruhy od kol
    g.fillStyle = 'rgba(30,30,34,0.22)';
    g.fillRect(w * 0.20, 0, w * 0.18, h);
    g.fillRect(w * 0.60, 0, w * 0.18, h);
    g.fillStyle = 'rgba(70,70,74,0.35)';
    g.fillRect(w * 0.62, h * 0.4, 46, 30);
    g.fillStyle = '#f6f3ea';
    g.fillRect(w * 0.02, 0, 8, h);
    g.fillRect(w - w * 0.02 - 8, 0, 8, h);
    g.fillStyle = 'rgba(18,16,14,0.55)';
    g.fillRect(w * 0.02 + 8, 0, 3, h);
    g.fillRect(w - w * 0.02 - 11, 0, 3, h);
    for (let y = 0; y < h; y += 128) {
      g.fillRect(w * 0.5 - 3, y, 6, 64);
    }
    g.strokeStyle = 'rgba(0,0,0,0.28)';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, 60);
    g.lineTo(w, 64);
    g.stroke();
  }, 1, 1);
}

// Chodník: betonové desky se spárami.
function makePavementTexture() {
  return canvasTexture(256, 256, function (g, w, h) {
    const rnd = seededRandom(31);
    g.fillStyle = '#b3ad9f';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 4000; i++) {
      g.fillStyle = rnd() > 0.5 ? 'rgba(255,255,255,0.12)' : 'rgba(0,0,0,0.1)';
      g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 2, 2 + rnd() * 2);
    }
    g.strokeStyle = 'rgba(70,66,58,0.5)';
    g.lineWidth = 2;
    g.strokeRect(0, 0, w, h);
    g.strokeRect(0, 0, w / 2, h / 2);
  }, 1, 1);
}

// Fasáda: pálená cihla s pásky, balkonový pás pod každým podlažím a okno s ostěním a parapetem.
// Jeden obrazec odpovídá jedné okenní ose (4 m) a jednomu podlaží (3,2 m).
function makeFacadeTexture() {
  return canvasTexture(256, 256, function (g, w, h) {
    const rnd = seededRandom(43);
    g.fillStyle = '#a4553a';
    g.fillRect(0, 0, w, h);
    const rowH = 8;
    const brickW = 16;
    for (let row = 0; row * rowH < h; row++) {
      const offset = row % 2 ? brickW / 2 : 0;
      for (let x = -offset; x < w; x += brickW) {
        const shade = 0.9 + rnd() * 0.16;
        g.fillStyle = 'rgb(' + Math.round(166 * shade) + ',' + Math.round(86 * shade) + ',' + Math.round(58 * shade) + ')';
        g.fillRect(x + 1, row * rowH + 1, brickW - 2, rowH - 2);
      }
    }
    // světlé pásky z pálených pásů (strap brick)
    g.fillStyle = 'rgba(222,200,160,0.7)';
    g.fillRect(0, 0, 12, h);
    g.fillRect(w - 12, 0, 12, h);
    // balkonová deska a stín pod ní
    g.fillStyle = '#cfc6b6';
    g.fillRect(0, 196, w, 9);
    g.fillStyle = 'rgba(40,20,10,0.35)';
    g.fillRect(0, 205, w, 6);
    // okno: ostění, sklo s gradientem, příčky, parapet
    const wx = 88, wy = 70, ww = 80, wh = 104;
    g.fillStyle = 'rgba(40,20,12,0.45)';
    g.fillRect(wx - 9, wy - 8, ww + 18, wh + 14);
    g.fillStyle = '#e8dfcf';
    g.fillRect(wx - 6, wy - 6, ww + 12, wh + 10);
    const grd = g.createLinearGradient(wx, wy, wx, wy + wh);
    grd.addColorStop(0, '#6f8ea0');
    grd.addColorStop(0.55, '#3d5566');
    grd.addColorStop(1, '#22313c');
    g.fillStyle = grd;
    g.fillRect(wx, wy, ww, wh);
    g.fillStyle = '#e8dfcf';
    g.fillRect(wx + ww / 2 - 2, wy, 4, wh);
    g.fillRect(wx, wy + wh / 2 - 2, ww, 4);
    g.fillStyle = 'rgba(255,255,255,0.22)';
    g.fillRect(wx + 6, wy + 6, 12, wh / 2 - 16);
    g.fillStyle = '#c9bca6';
    g.fillRect(wx - 12, wy + wh + 4, ww + 24, 7);
  }, 1, 1);
}

// Okna mrakodrabu: jedno podlaží (4,84 m) a jeden modul (6,15 m) se třemi okenními osami.
// Pás parapetu dole, prosklený pás nahoře s příčkami.
function makeTowerTexture() {
  return canvasTexture(256, 256, function (g, w, h) {
    g.fillStyle = '#d8d4cb';
    g.fillRect(0, 0, w, h);
    const gl = g.createLinearGradient(0, 14, 0, 196);
    gl.addColorStop(0, '#9fb6c2');
    gl.addColorStop(0.5, '#56707e');
    gl.addColorStop(1, '#2f414c');
    g.fillStyle = gl;
    g.fillRect(6, 14, w - 12, 182);
    g.fillStyle = '#d8d4cb';
    [0, 1, 2, 3].forEach(function (k) {
      g.fillRect(6 + k * ((w - 12) / 3) - 3, 14, 6, 182);
    });
    g.fillStyle = 'rgba(255,255,255,0.18)';
    for (let k = 0; k < 3; k++) {
      g.fillRect(14 + k * 83, 22, 14, 120);
    }
    g.fillStyle = '#c8c3b9';
    g.fillRect(0, 200, w, 56);
    g.fillStyle = 'rgba(0,0,0,0.12)';
    g.fillRect(0, 200, w, 4);
  }, 1, 1);
}

// Fasáda obytných a administrativních budov města: okna v mřížce, bílá omítka.
function makeCityTexture() {
  return canvasTexture(128, 128, function (g, w, h) {
    g.fillStyle = '#f2efe8';
    g.fillRect(0, 0, w, h);
    for (let row = 0; row < 4; row++) {
      for (let col = 0; col < 3; col++) {
        const x = 12 + col * 38;
        const y = 10 + row * 30;
        g.fillStyle = '#4a5d6a';
        g.fillRect(x, y, 22, 18);
        g.fillStyle = 'rgba(255,255,255,0.25)';
        g.fillRect(x + 2, y + 2, 7, 6);
      }
    }
  }, 1, 1);
}

// Oblak: měkké bílé skvrny s průhledným pozadím.
function makeCloudTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const g = c.getContext('2d');
  const rnd = seededRandom(555);
  for (let i = 0; i < 18; i++) {
    const x = 40 + rnd() * 176;
    const y = 50 + rnd() * 30 - Math.abs(x - 128) * 0.1;
    const r = 22 + rnd() * 30;
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, 'rgba(255,255,255,0.85)');
    grd.addColorStop(0.6, 'rgba(255,255,255,0.45)');
    grd.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = grd;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const t = new THREE.CanvasTexture(c);
  t.encoding = THREE.sRGBEncoding;
  return t;
}

// Kůra stromů.
function makeBarkTexture() {
  return canvasTexture(64, 128, function (g, w, h) {
    const rnd = seededRandom(5);
    g.fillStyle = '#5b4632';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 160; i++) {
      g.fillStyle = rnd() > 0.5 ? '#3f2f20' : '#7a5f44';
      g.fillRect(rnd() * w, rnd() * h, 2, 6 + rnd() * 14);
    }
  }, 1, 2);
}

// Listí: světlé a tmavé tečky pro kulovité koruny.
function makeLeafTexture(hueBase) {
  return canvasTexture(128, 128, function (g, w, h) {
    const rnd = seededRandom(hueBase | 0);
    g.fillStyle = 'hsl(' + hueBase + ', 42%, 34%)';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 1600; i++) {
      g.fillStyle = 'hsl(' + (hueBase + rnd() * 24 - 12) + ', ' + (35 + rnd() * 25) + '%, ' + (22 + rnd() * 30) + '%)';
      g.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 3, 2 + rnd() * 3);
    }
  }, 1, 1);
}
