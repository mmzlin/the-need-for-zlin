// Fasády druhé trati, kreslené podle skutečných domů v ulicích Nad Stráněmi, Slunečná, Okružní a Družstevní.
// Míry v metrech: x zleva doprava při pohledu zvenku, y od podlahy podlaží nahoru.
const NAD_COL = { orange: '#c57048', brick: '#ab5a43', light: '#d6d2c7', beige: '#d9cfb8', grey: '#c3beb1', concrete: '#b7b1a3', white: '#ebe8df', red: '#8e2f26' };

// Plátno široké wide m s řadami podlaží. Pruh oken svítí v noci (glow má poloviční rozlišení, stačí to).
function nadFacade(px, py, wide, floorH, cols, rows, draw) {
  const light = document.createElement('canvas');
  light.width = px / 2; light.height = py / 2;
  const glow = light.getContext('2d');
  glow.fillStyle = '#000000'; glow.fillRect(0, 0, px / 2, py / 2);
  glow.scale(0.5, 0.5);
  const map = canvasTexture(px, py, function (g) {
    const kx = px / wide, fh = py / rows, ky = fh / floorH, rnd = seededRandom(px + rows * 7 + Math.round(wide * 13));
    const Y = function (r, y) { return py - r * fh - y * ky; };
    const T = {
      g: g, glow: glow, rnd: rnd, rows: rows, px: px, py: py,
      rect: function (r, x, y, w, h, c) { g.fillStyle = c; g.fillRect(x * kx, Y(r, y + h), w * kx, h * ky); },
      win: function (r, x, y, w, h, o) { paintWindow(g, glow, rnd, x * kx, Y(r, y + h), w * kx, h * ky, Object.assign({ frame: Math.max(3, 0.07 * kx), panes: 2, color: '#efede6' }, o)); },
      // pásek cihelného obkladu: tenké vodorovné spáry a kolísavý odstín řad
      brick: function (r, x, y, w, h, c) {
        const x0 = x * kx, y0 = Y(r, y + h), W = w * kx, H = h * ky, step = Math.max(3, 0.085 * ky);
        g.fillStyle = c; g.fillRect(x0, y0, W, H);
        g.save(); g.beginPath(); g.rect(x0, y0, W, H); g.clip();
        const bw = Math.max(7, 0.25 * kx), gap = Math.max(0.8, step * 0.14);
        for (let row = 0, q = 0; q < H; q += step, row++) for (let b = row % 2 ? -bw / 2 : 0; b < W; b += bw) {   // vazba po cihlách
          const k = rnd() - 0.5;
          g.fillStyle = k > 0 ? 'rgba(255,206,170,' + k * 0.36 + ')' : 'rgba(44,14,8,' + -k * 0.42 + ')'; g.fillRect(x0 + b, y0 + q, bw, step);
          g.fillStyle = 'rgba(214,190,170,0.20)'; g.fillRect(x0 + b, y0 + q, gap, step);
        }
        g.fillStyle = 'rgba(62,38,30,0.30)';
        for (let q = 0; q < H; q += step) g.fillRect(x0, y0 + q, W, gap);
        g.restore();
      },
      // stín pod balkónem nebo převisem, y je jeho horní hrana
      shade: function (r, x, y, w, h, a) {
        const s = g.createLinearGradient(0, Y(r, y), 0, Y(r, y - h));
        s.addColorStop(0, 'rgba(14,10,10,' + a + ')'); s.addColorStop(1, 'rgba(14,10,10,0)');
        g.fillStyle = s; g.fillRect(x * kx, Y(r, y), w * kx, h * ky);
      },
      plaster: function (c, amount) {
        g.fillStyle = c; g.fillRect(0, 0, px, py);
        stains(g, px, py, rnd, amount || 26, 40, 190, '110,100,84', 0.13);
        grain(g, px, py, rnd, 9000, 1.7, 0.08, 0.07);
      }
    };
    draw(T);
    // zatékání pod parapety a prach od země
    for (let i = 0; i < 26; i++) { const x = rnd() * px, y = rnd() * py, l = 20 + rnd() * 60, s = g.createLinearGradient(0, y, 0, y + l); s.addColorStop(0, 'rgba(60,52,42,0.10)'); s.addColorStop(1, 'rgba(60,52,42,0)'); g.fillStyle = s; g.fillRect(x, y, 6 + rnd() * 12, l); }
  }, 1 / cols, 1 / rows);
  const lt = new THREE.CanvasTexture(light);
  lt.wrapS = lt.wrapT = THREE.RepeatWrapping; lt.encoding = THREE.sRGBEncoding; lt.repeat.set(1 / cols, 1 / rows);
  return { map: map, glow: lt };
}

// Bodový dům, 8 řad: 0 přízemí, 1–5 patra, 6 a 7 suterén ve svahu (textura se pod přízemím opakuje odshora).
const nadGround = function (r) { return r === 0 || r > 5; };

// Lodžie za balkónovým pásem: oranžová zadní stěna, balkónová okna a dveře, dělicí příčky.
function nadLoggia(T, r, x0, x1, back) {
  T.rect(r, x0, 0, x1 - x0, 2.8, back);
  const n = Math.round((x1 - x0) / 3.5), w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) {
    const x = x0 + i * w;
    T.win(r, x + 0.35, 0.1, 0.8, 2.2, { panes: 1, sill: false });
    T.win(r, x + 1.25, 0.9, 1.6, 1.4, { panes: 2, sill: false });
    if (i) T.rect(r, x - 0.06, 0, 0.12, 2.8, '#d9d5cb');
    if (T.rnd() < 0.35) ['#c8d2da', '#b7705c', '#e8e2cf'].forEach(function (c, q) { T.rect(r, x + 1.3 + q * 0.42, 0.75 + T.rnd() * 0.1, 0.32, 0.6, c); });
  }
  T.shade(r, x0, 2.8, x1 - x0, 2.3, 0.66);
}

// Jižní stěna: u Nad Stráněmi celá v oranžovém obkladu, jinde světlá omítka s cihlovým nárožím a přízemím. 21 m.
function makeNadBlockFront(orange) {
  return nadFacade(1024, 1024, 21, 2.8, 6, 8, function (T) {
    T.plaster(NAD_COL.light);
    for (let r = 0; r < 8; r++) {
      const low = nadGround(r);
      if (orange) T.brick(r, 0, 0, 21, 2.8, NAD_COL.orange);
      else { if (low) T.brick(r, 0, 0, 21, 2.8, NAD_COL.brick); else T.brick(r, 0, 0, 2.6, 2.8, NAD_COL.brick); }
      if (low) {
        T.win(r, 5.0, 0.9, 1.1, 1.3, { panes: 1 }); T.win(r, 7.6, 0.8, 2.1, 1.5); T.win(r, 11.6, 0.8, 2.1, 1.5); T.win(r, 14.6, 0.9, 1.1, 1.3, { panes: 1 });
        T.rect(r, 7.35, 0, 0.12, 2.8, 'rgba(80,30,20,0.5)'); T.rect(r, 13.9, 0, 0.12, 2.8, 'rgba(80,30,20,0.5)');
        T.win(r, 18.2, 0.9, 1.5, 1.35);
        if (r === 0) T.shade(r, 4.4, 2.8, 12.6, 1.1, 0.5);
      } else {
        nadLoggia(T, r, 4.4, 17.0, orange ? '#c4623a' : '#c9855c');
        T.win(r, 18.2, 0.9, 1.5, 1.35);
        T.rect(r, 0, 2.77, 21, 0.03, 'rgba(60,30,20,0.25)');
      }
    }
  });
}

// Boční stěna 26 m. bands = strana s balkóny a vchodem, jinak jen okna. Nároží u jižní stěny je v cihle.
function makeNadBlockSide(bands) {
  return nadFacade(1024, 1024, 26, 2.8, 8, 8, function (T) {
    T.plaster(bands ? NAD_COL.beige : NAD_COL.light);
    for (let r = 0; r < 8; r++) {
      const low = nadGround(r);
      if (low) T.brick(r, 0, 0, 26, 2.8, NAD_COL.brick); else T.brick(r, 0, 0, bands ? 1.4 : 3.2, 2.8, NAD_COL.brick);
      if (bands) {
        T.brick(r, 8.2, 0, 0.55, 2.8, '#87432f');
        [[2.3, 1.9], [5.6, 1.3], [9.6, 1.9]].forEach(function (w) { T.win(r, w[0], 0.9, w[1], 1.4); });
        T.win(r, 23.2, 0.9, 1.6, 1.4);
        if (!low) nadLoggia(T, r, 12.2, 22.6, '#d2c4a8');
        else if (r === 0) {
          T.shade(0, 12.2, 2.8, 10.4, 1.2, 0.5);
          T.rect(0, 15.6, 0, 3.2, 2.45, '#4b3630'); T.win(0, 16.1, 0.05, 2.2, 2.25, { panes: 2, sill: false, color: '#d8d6cf', lit: 1 });
          T.win(0, 12.8, 0.9, 1.5, 1.4); T.win(0, 20.0, 0.9, 1.9, 1.4);
        } else { T.win(r, 13.2, 1.5, 1.0, 0.6, { panes: 1 }); T.win(r, 20.0, 1.5, 1.0, 0.6, { panes: 1 }); }
      } else {
        [[4.6, 1.9], [8.0, 1.2], [11.4, 1.9], [15.0, 1.2], [18.4, 1.9], [22.6, 1.4]].forEach(function (w) {
          if (low) T.win(r, w[0], 1.3, Math.min(1.2, w[1]), 0.7, { panes: 1 }); else T.win(r, w[0], 0.9, w[1], 1.4, { panes: w[1] > 1.4 ? 2 : 1 });
        });
        T.rect(r, 13.6, 0, 0.09, 2.8, '#9a978f');   // okapový svod
      }
      if (!low) T.rect(r, 0, 0, 26, 0.03, 'rgba(70,62,50,0.16)');
    }
  });
}

// Deskový dům: světle šedá omítka, střídavě dvojité a jednoduché okno. base = cihlové přízemí s malými okénky a průchody.
function makeNadSlab(base) {
  return nadFacade(1024, 1024, 11.6, 2.8, 4, 4, function (T) {
    T.plaster(NAD_COL.grey, 34);
    for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) {
      const x = c * 2.9, wide = c % 2 === 0, w = wide ? 1.95 : 1.05;
      if (base && r === 0) {
        if (!c) T.brick(0, 0, 0, 11.6, 2.8, NAD_COL.brick);
        if (c === 1) { T.rect(0, x + 0.4, 0, 1.9, 2.35, '#2b2523'); T.rect(0, x + 0.55, 0, 1.0, 2.15, '#6d6a64'); T.win(0, x + 0.6, 0.05, 0.9, 2.05, { panes: 1, sill: false, color: '#8e2f26', lit: 1 }); T.rect(0, x + 0.1, 2.4, 2.5, 0.14, '#8f8b82'); } else { T.win(0, x + 0.7, 1.25, 0.5, 0.62, { panes: 1 }); T.win(0, x + 1.6, 1.25, 0.5, 0.62, { panes: 1 }); }
        continue;
      }
      T.rect(r, x + (2.9 - w) / 2 - 0.05, 0.86, w + 0.1, 0.05, '#e8e5dc');
      T.win(r, x + (2.9 - w) / 2, 0.92, w, 1.42, { panes: wide ? 2 : 1 });
    }
  });
}

// Západní deskové domy na Družstevní: betonová mříž, lodžie s oranžovou stěnou a světlými parapety. 3 osy po 3,35 m.
function makeNadLoggiaGrid() {
  return nadFacade(1024, 1024, 10.05, 2.8, 3, 4, function (T) {
    T.plaster('#cfcabf');
    for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) {
      const x = c * 3.35 + 0.16, w = 3.03;
      T.rect(r, x, 0.2, w, 2.42, '#cc7f56');
      T.win(r, x + 0.2, 0.95, 1.45, 1.35, { sill: false }); T.win(r, x + 1.95, 0.25, 0.82, 2.05, { panes: 1, sill: false });
      T.shade(r, x, 2.62, w, 1.9, 0.72);
      T.rect(r, x, 0.2, 0.22, 2.42, 'rgba(20,14,12,0.30)');
      T.rect(r, x - 0.05, 0.12, w + 0.1, 0.86, r % 3 === 1 && c === 1 ? '#c9cfd2' : '#d6d1c5'); T.rect(r, x - 0.05, 0.94, w + 0.1, 0.05, '#7f7b72');
      T.rect(r, x - 0.05, 0.08, w + 0.1, 0.05, 'rgba(30,24,20,0.45)');
    }
  });
}

// Štít téhož domu: béžové panely se spárami, prosklený pás schodiště a po stranách malá okna. 23,5 m, 8 řad.
function makeNadGable() {
  return nadFacade(1024, 1024, 23.5, 2.8, 6, 8, function (T) {
    T.plaster(NAD_COL.beige, 34);
    for (let r = 0; r < 8; r++) {
      for (let x = 0; x < 23; x += 3.9) T.rect(r, x, 0, 0.05, 2.8, 'rgba(84,72,54,0.42)');
      T.rect(r, 0, 0, 23.5, 0.05, 'rgba(84,72,54,0.42)');
      T.rect(r, 10.7, 0, 2.2, 2.8, '#cfd0ca'); T.win(r, 10.8, 0.06, 2.0, 2.68, { panes: 2, sill: false, lit: 0.9 });
      [2.0, 6.6, 15.6, 20.4].forEach(function (x) { T.win(r, x, 0.95, 1.2, 1.35, { panes: 1 }); });
    }
  });
}

// Segment, vnější oblouk za balkóny: betonová stěna, okno a balkónové dveře v každé ose. 2 osy po 3,3 m, 2 podlaží.
function makeNadSegmentOuter() {
  return nadFacade(1024, 896, 6.6, 2.9, 2, 2, function (T) {
    T.plaster('#cfcabd');
    for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) {
      const x = c * 3.3;
      T.win(r, x + 0.35, 0.85, 1.55, 1.45, { sill: false }); T.win(r, x + 2.05, 0.1, 0.85, 2.2, { panes: 1, sill: false });
      if ((r + c) % 2) T.rect(r, x + 0.35, 1.75, 1.55, 0.5, 'rgba(236,228,206,0.75)');   // stažená žaluzie
      T.shade(r, x, 2.9, 3.3, 2.3, 0.6);
    }
  });
}

// Segment, vnitřní strana: šachovnice cihlových a betonových polí, v betonovém je vždy jedno okno. 2 osy po 3,2 m, 2 podlaží.
function makeNadSegmentInner() {
  return nadFacade(1024, 928, 6.4, 2.9, 2, 2, function (T) {
    T.plaster('#bdb7a8', 40);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 2; c++) {
      const x = c * 3.2;
      if ((r + c) % 2) T.brick(r, x, 0, 3.2, 2.9, NAD_COL.orange); else T.win(r, x + 0.95, 0.95, 1.3, 1.3, { panes: 1 });
      T.rect(r, x, 0, 0.05, 2.9, 'rgba(60,52,44,0.45)'); T.rect(r, x, 0, 3.2, 0.05, 'rgba(60,52,44,0.45)');
    }
  });
}

// Segment, přízemí: cihla, betonový překlad, výkladce a vchody. 3 osy po 3,3 m, výška 4 m.
function makeNadSegmentBase() {
  return nadFacade(1536, 620, 9.9, 4, 3, 1, function (T) {
    T.brick(0, 0, 0, 9.9, 4, NAD_COL.orange);
    T.win(0, 0.45, 1.0, 2.4, 1.6, { panes: 3, lit: 0.9 }); T.win(0, 7.05, 0.8, 2.4, 1.9, { panes: 2, lit: 0.9 });
    T.rect(0, 3.75, 0, 2.4, 2.75, '#d9a13c'); T.win(0, 3.95, 0.05, 2.0, 2.45, { panes: 2, sill: false, lit: 1 });
    [0, 3.3, 6.6].forEach(function (x) { T.rect(0, x - 0.02, 0, 0.3, 4, '#a9a294'); });
    T.rect(0, 0, 3.3, 9.9, 0.7, '#aaa395'); T.rect(0, 0, 3.27, 9.9, 0.05, 'rgba(30,24,20,0.5)');
  });
}

// Segment, schodišťové křídlo: cihla s prosklenou věží v betonovém rámu. Osa 11,5 m, 2 podlaží.
function makeNadSegmentCore() {
  return nadFacade(1024, 512, 11.5, 2.9, 1, 2, function (T) {
    for (let r = 0; r < 2; r++) {
      T.brick(r, 0, 0, 11.5, 2.9, NAD_COL.orange);
      T.rect(r, 3.4, 0, 4.2, 2.9, '#c4beb0'); T.win(r, 3.75, 0.1, 3.5, 2.7, { panes: 3, sill: false, color: '#e6e4dc', lit: 0.8 }); T.rect(r, 3.75, 1.35, 3.5, 0.08, '#e6e4dc');
      T.win(r, 0.9, 0.95, 1.5, 1.3); T.win(r, 8.9, 0.95, 1.5, 1.3);
      T.rect(r, 0, 0, 11.5, 0.05, 'rgba(60,40,30,0.45)');
    }
  });
}

// Cihelný obklad beze spárování oken: štíty, nároží, nákupní centrum, trafostanice. Dlaždice 3 × 3 m.
function makeNadBrick() {
  return nadFacade(512, 512, 3, 3, 1, 1, function (T) { T.brick(0, 0, 0, 3, 3, NAD_COL.brick); }).map;
}

// Patro řadového domu, 9 m: tři okna, vlevo a uprostřed s tmavým rámem, u druhé varianty bílá s žaluziemi. Barvu dává materiál.
function makeNadRowUpper() {
  return nadFacade(2048, 320, 18, 2.95, 6, 1, function (T) {
    T.plaster('#efebe2');
    [['#5a3626', 0], ['#eceae4', 9]].forEach(function (v) {
      T.win(0, v[1] + 1.3, 0.85, 1.9, 1.5, { color: v[0], panes: 2, lit: 0.8 }); T.win(0, v[1] + 4.35, 0.85, 1.0, 1.5, { color: v[0], panes: 1 }); T.win(0, v[1] + 6.7, 0.85, 1.7, 1.4, { color: v[0], panes: 2 });
      T.rect(0, v[1] + 8.95, 0, 0.05, 2.95, 'rgba(70,60,48,0.5)');
    });
    T.rect(0, 0, 0, 18, 0.05, 'rgba(60,50,40,0.4)');
  });
}

// Přízemí řadového domu, 9 × 3 m, dvě varianty nad sebou: cihla, garáž, dveře, okno.
function makeNadRowGround() {
  return nadFacade(1024, 684, 9, 3, 1, 2, function (T) {
    [['#7c4a2e', '#4c2f22', '#5a3626'], ['#8c3528', '#6b4632', '#eceae4']].forEach(function (c, r) {
      T.brick(r, 0, 0, 9, 3, '#b8694a');
      T.rect(r, 0.95, 0, 2.7, 2.25, '#2e211b'); T.rect(r, 1.05, 0, 2.5, 2.15, c[0]);
      for (let q = 0; q < 9; q++) T.rect(r, 1.05, q * 0.24, 2.5, 0.03, 'rgba(20,10,6,0.45)');
      T.rect(r, 4.6, 0, 1.15, 2.25, '#2e211b'); T.rect(r, 4.68, 0, 0.99, 2.17, c[1]); T.win(r, 4.95, 0.95, 0.45, 0.95, { panes: 1, frame: 4, color: c[1], sill: false, lit: 0.9 });
      T.win(r, 6.9, 0.85, 1.6, 1.35, { color: c[2] });
      T.rect(r, 6.1, 1.2, 0.3, 0.4, '#1f1d1c'); T.rect(r, 3.95, 1.5, 0.35, 0.5, '#d9d6cc');   // schránka a tabulka s číslem
      T.rect(r, 0, 0, 9, 0.12, '#8b8577');
    });
  });
}

// Garáže terasových domů u silnice: dřevěná vrata mezi betonovými sloupky pod tmavou římsou. 18,4 × 2,8 m, dvě varianty.
function makeNadGarages() {
  return nadFacade(2048, 620, 18.4, 2.8, 1, 2, function (T) {
    const wood = ['#8a3f22', '#a85c2a', '#5b2c1d', '#b0632e', '#93421f', '#9c5226'];
    for (let r = 0; r < 2; r++) {
      T.rect(r, 0, 0, 18.4, 2.8, '#a59e90');
      stains(T.g, T.px, T.py, T.rnd, 10, 40, 140, '60,54,46', 0.2);
      const n = r ? 5 : 6, w = 18.0 / 6;
      for (let i = 0; i < n; i++) {
        const x = 0.35 + i * w, c = wood[(i * 2 + r * 3 + (i > 2 ? 1 : 0)) % 6];
        T.rect(r, x - 0.06, 0, 2.62, 2.3, '#33261e'); T.rect(r, x, 0.05, 2.5, 2.18, c);
        for (let q = 0; q < 16; q++) { T.rect(r, x + q * 0.156, 0.05, 0.02, 2.18, 'rgba(30,12,4,0.5)'); T.rect(r, x + q * 0.156 + 0.03, 0.05, 0.1, 2.18, T.rnd() > 0.5 ? 'rgba(255,190,120,' + T.rnd() * 0.16 + ')' : 'rgba(30,10,2,' + T.rnd() * 0.22 + ')'); }
        T.rect(r, x + 1.24, 0.05, 0.03, 2.18, '#241510');
        T.rect(r, x, 0.05, 2.5, 0.35, 'rgba(20,12,8,0.28)');
      }
      if (r) { T.rect(1, 15.5, 0, 2.6, 2.4, '#e4e0d4'); T.rect(1, 15.8, 0, 0.95, 2.1, '#6a4a35'); T.win(1, 17.0, 0.95, 0.9, 1.1, { panes: 1 }); }
      T.rect(r, 0, 2.38, 18.4, 0.42, '#3a3835'); T.rect(r, 0, 2.36, 18.4, 0.05, '#8f8b82');
      T.shade(r, 0, 2.38, 18.4, 0.8, 0.5);
    }
  });
}

// Tělo terasového domu: světlá omítka, široká dřevěná okna a balkónové dveře. 4 osy po 3,4 m.
function makeNadTerraceWall() {
  return nadFacade(1024, 420, 13.6, 2.8, 4, 2, function (T) {
    T.plaster('#ece8de');
    for (let r = 0; r < 2; r++) {
      T.win(r, 0.5, 0.85, 2.3, 1.45, { color: '#7a4a2e', panes: 3 }); T.win(r, 3.8, 0.1, 0.9, 2.2, { color: '#7a4a2e', panes: 1, sill: false }); T.win(r, 4.8, 0.85, 1.5, 1.45, { color: '#7a4a2e' });
      T.win(r, 7.6, 0.95, 1.2, 1.3, { color: '#e6e3da', panes: 1 }); T.win(r, 10.6, 0.85, 2.3, 1.45, { color: r ? '#e6e3da' : '#7a4a2e', panes: 2 });
      T.rect(r, 0, 0, 13.6, 0.04, 'rgba(70,60,48,0.25)');
    }
  });
}

// Fakulta aplikované informatiky, věž 29 m: oranžová omítka, okna po dvojicích a uprostřed prosklený pás. side = šedobéžový bok.
function makeNadUniTower(side) {
  return nadFacade(1024, 1024, 29, 3.85, 6, 8, function (T) {
    T.plaster(side ? '#cbc9b9' : '#dc7a34', 18);
    for (let r = 0; r < 8; r++) {
      const glass = { panes: 2, sill: false, color: '#c9ccca', lit: 0.7 };
      if (side) { [1.4, 5.0, 8.6, 18.6, 22.2, 25.8].forEach(function (x) { T.win(r, x, 1.1, 1.8, 1.6, { color: '#8d9490' }); }); T.rect(r, 11.6, 0, 5.8, 3.85, '#dc7a34'); T.win(r, 12.4, 1.1, 1.8, 1.6, { color: '#8d9490' }); T.win(r, 14.9, 1.1, 1.8, 1.6, { color: '#8d9490' }); T.rect(r, 0, 0, 29, 0.05, 'rgba(60,60,50,0.3)'); continue; }
      [1.2, 3.9, 23.2, 25.9].forEach(function (x) { T.win(r, x, 1.1, 1.9, 1.7, { color: '#8d9490' }); });
      if (r < 7) { T.win(r, 7.6, 0.08, 5.0, 3.7, Object.assign({}, glass, { panes: 3 })); T.rect(r, 7.6, 1.9, 5.0, 0.12, '#b9bcb8'); T.win(r, 17.0, 0.08, 5.0, 3.7, Object.assign({}, glass, { panes: 3 })); T.rect(r, 17.0, 1.9, 5.0, 0.12, '#b9bcb8'); } else { T.win(r, 7.6, 1.2, 5.0, 1.4, Object.assign({}, glass, { panes: 3 })); T.win(r, 17.0, 1.2, 5.0, 1.4, Object.assign({}, glass, { panes: 3 })); }
      T.win(r, 13.2, 0, 3.2, 3.85, Object.assign({}, glass, { color: '#5f757c' })); T.rect(r, 13.2, 1.25, 3.2, 0.09, '#5f757c'); T.rect(r, 13.2, 2.6, 3.2, 0.09, '#5f757c');
    }
  });
}

// Rotunda fakulty: oranžová stěna, velké prosklené pole, pás oken pod střechou a betonové pilíře. 19,3 × 9,7 m.
function makeNadRotunda() {
  return nadFacade(1024, 512, 19.3, 9.7, 1, 1, function (T) {
    T.plaster('#de7b35', 14);
    T.rect(0, 0, 8.2, 19.3, 1.5, '#4a4d4f');
    for (let i = 0; i < 8; i++) T.win(0, i * 2.41 + 0.08, 8.25, 2.25, 0.95, { panes: 2, sill: false, color: '#a8adad', lit: 0.8 });
    T.rect(0, 5.4, 1.0, 9.2, 7.0, '#3d4549');
    for (let c = 0; c < 4; c++) for (let q = 0; q < 3; q++) T.win(0, 5.55 + c * 2.26, 1.12 + q * 2.3, 2.1, 2.14, { panes: 1, sill: false, color: '#7c8588', lit: 0.75 });
    T.rect(0, 0.3, 0, 0.75, 8.2, '#aaa79f'); T.rect(0, 1.05, 0, 0.12, 8.2, 'rgba(20,16,14,0.35)');
    T.rect(0, 0, 0, 19.3, 0.35, '#8b8880');
  });
}

// Obchodní centrum: cihla, dole výkladce mezi bílými sloupky, nahoře úzká okna. Osa 6 m, dvě podlaží po 3,5 m.
function makeNadShops() {
  return nadFacade(1024, 896, 9, 3.5, 3, 2, function (T) {
    for (let r = 0; r < 2; r++) T.brick(r, 0, 0, 9, 3.5, '#c0704c');
    T.rect(0, 0.3, 0, 5.6, 2.75, '#24282b');
    for (let c = 0; c < 3; c++) T.win(0, 0.42 + c * 1.84, 0.1, 1.7, 2.55, { panes: 1, sill: false, color: '#d5d6d2', lit: 1 });
    T.rect(0, 0.1, 0, 0.26, 2.9, '#e8e6df'); T.rect(0, 5.85, 0, 0.26, 2.9, '#e8e6df');
    T.shade(0, 0.1, 2.9, 6, 0.8, 0.5);
    T.win(0, 6.9, 1.5, 1.4, 0.7, { panes: 2 });
    T.rect(1, 0, 0, 9, 0.35, '#77797a'); T.rect(1, 0, 3.05, 9, 0.45, '#83888b');
    T.win(1, 0.8, 1.2, 1.0, 1.0, { panes: 1 }); T.win(1, 2.2, 1.2, 1.0, 1.0, { panes: 1 }); T.win(1, 3.6, 1.2, 1.0, 1.0, { panes: 1 }); T.win(1, 6.6, 1.2, 1.6, 1.0);
  });
}
