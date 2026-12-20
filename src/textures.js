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
    g.fillStyle = '#6a8c44';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 30000; i++) {
      const x = rnd() * w;
      const y = rnd() * h;
      const l = 26 + rnd() * 24;
      const hue = 78 + rnd() * 28;
      g.fillStyle = 'hsl(' + hue + ', ' + (34 + rnd() * 20) + '%, ' + l + '%)';
      g.fillRect(x, y, 1 + rnd() * 1.6, 1 + rnd() * 2.4);
    }
    for (let i = 0; i < 1800; i++) {
      const x = rnd() * w, y = rnd() * h;
      g.strokeStyle = 'hsla(' + (86 + rnd() * 20) + ', 38%, ' + (22 + rnd() * 16) + '%, 0.45)';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (rnd() - 0.5) * 3, y - 3 - rnd() * 5);
      g.stroke();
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
    g.fillStyle = '#f4f0e4';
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
// Obrázek se počítá přímo do pole, ne přes canvas. Safari na ochranu soukromí přidává do čteného canvasu šum
// a na poloprůhledném oblaku z něj byly barevné tečky.
function makeCloudTexture() {
  const W = 256, H = 128;
  const rnd = seededRandom(555);
  const puffs = [];
  for (let i = 0; i < 18; i++) {
    const x = 40 + rnd() * 176;
    const y = 50 + rnd() * 30 - Math.abs(x - 128) * 0.1;
    puffs.push({ x: x, y: y, r: 22 + rnd() * 30, warm: false });
  }
  for (let i = 0; i < 8; i++) puffs.push({ x: 50 + rnd() * 156, y: 58 + rnd() * 18, r: 16 + rnd() * 18, warm: true });
  const data = new Uint8Array(W * H * 4);
  for (let py = 0; py < H; py++) {
    for (let px = 0; px < W; px++) {
      let a = 0, g = 255, b = 255;
      puffs.forEach(function (p) {
        const t = Math.hypot(px + 0.5 - p.x, py + 0.5 - p.y) / p.r;
        if (t >= 1) return;
        const pa = p.warm ? 0.7 * (1 - t) : t < 0.55 ? 0.98 - 0.26 * t / 0.55 : 0.72 * (1 - t) / 0.45;
        const out = pa + a * (1 - pa);
        const k = out > 0 ? pa / out : 0;   // podíl nové vrstvy na výsledné barvě
        g += ((p.warm ? 248 : 255) - g) * k;
        b += ((p.warm ? 236 : 255) - b) * k;
        a = out;
      });
      const o = ((H - 1 - py) * W + px) * 4;
      data[o] = 255; data[o + 1] = g; data[o + 2] = b; data[o + 3] = Math.round(a * 255);
    }
  }
  const t = new THREE.DataTexture(data, W, H, THREE.RGBAFormat);
  t.magFilter = THREE.LinearFilter;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.encoding = THREE.sRGBEncoding;
  t.needsUpdate = true;
  return t;
}

// Kůra stromů: svislé praskliny, světlejší hřbety a tmavší spodek kmene.
function makeBarkTexture() {
  return canvasTexture(128, 256, function (g, w, h) {
    const rnd = seededRandom(5);
    g.fillStyle = '#5a4330';
    g.fillRect(0, 0, w, h);
    for (let x = 0; x < w; x += 3) {
      const shade = 48 + rnd() * 28;
      g.fillStyle = 'hsl(28, 32%, ' + shade + '%)';
      g.fillRect(x, 0, 2 + rnd() * 2, h);
    }
    for (let i = 0; i < 90; i++) {
      const x = rnd() * w;
      g.strokeStyle = rnd() > 0.45 ? 'rgba(42,28,18,0.7)' : 'rgba(122,92,62,0.55)';
      g.lineWidth = 1 + rnd() * 1.6;
      g.beginPath();
      g.moveTo(x, rnd() * h);
      g.bezierCurveTo(x + rnd() * 8 - 4, h * 0.35, x + rnd() * 8 - 4, h * 0.7, x + rnd() * 6 - 3, h);
      g.stroke();
    }
    for (let i = 0; i < 18; i++) {
      g.fillStyle = 'rgba(36,24,16,0.55)';
      g.beginPath();
      g.ellipse(rnd() * w, rnd() * h, 2 + rnd() * 3, 3 + rnd() * 5, rnd(), 0, Math.PI * 2);
      g.fill();
    }
    const fade = g.createLinearGradient(0, h * 0.72, 0, h);
    fade.addColorStop(0, 'rgba(40,26,16,0)');
    fade.addColorStop(1, 'rgba(40,26,16,0.35)');
    g.fillStyle = fade;
    g.fillRect(0, 0, w, h);
  }, 1, 2);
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

// Listí: shluky listů s mezerami, aby koruna nepůsobila jako natřená koule.
function makeLeafTexture(hueBase) {
  return canvasTexture(256, 256, function (g, w, h) {
    const rnd = seededRandom(hueBase | 0);
    g.fillStyle = 'hsl(' + hueBase + ', 38%, 22%)';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 520; i++) {
      const x = rnd() * w, y = rnd() * h;
      const rw = 4 + rnd() * 8, rh = 2.2 + rnd() * 4.5;
      g.save();
      g.translate(x, y);
      g.rotate(rnd() * Math.PI);
      g.fillStyle = 'hsl(' + (hueBase + rnd() * 26 - 12) + ', ' + (36 + rnd() * 24) + '%, ' + (22 + rnd() * 26) + '%)';
      g.beginPath();
      g.ellipse(0, 0, rw, rh, 0, 0, Math.PI * 2);
      g.fill();
      g.restore();
    }
    for (let i = 0; i < 80; i++) {
      g.fillStyle = 'hsla(' + (hueBase - 8) + ', 30%, 14%, 0.35)';
      g.beginPath();
      g.ellipse(rnd() * w, rnd() * h, 6 + rnd() * 10, 4 + rnd() * 7, rnd(), 0, Math.PI * 2);
      g.fill();
    }
  }, 1, 1);
}

// Jehličí: krátké tahy ve tmavě zelených odstínech.
function makeNeedleTexture() {
  return canvasTexture(128, 128, function (g, w, h) {
    const rnd = seededRandom(29);
    g.fillStyle = '#24382c';
    g.fillRect(0, 0, w, h);
    for (let i = 0; i < 700; i++) {
      const x = rnd() * w, y = rnd() * h;
      g.strokeStyle = 'hsl(' + (128 + rnd() * 18) + ', ' + (28 + rnd() * 18) + '%, ' + (16 + rnd() * 16) + '%)';
      g.lineWidth = 1;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + rnd() * 5 - 2.5, y + 3 + rnd() * 4);
      g.stroke();
    }
  }, 2, 2);
}
