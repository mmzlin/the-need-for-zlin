// Tvar kombi střední třídy po faceliftu (sportovní provedení RS): rozvor 2,578 m, délka 4,60 m, šířka 1,77 m, výška 1,45 m,
// převis vpředu 0,93 m, kola 225/40 R18. Splývavá kapota, šikmé čelní sklo, dlouhá střecha a skloněné páté dveře.
// Skořepinu z řezů skládá slicebody.js. Souřadnice: +z dopředu, +x vlevo, y nahoru; počátek uprostřed délky vozu.
const KombiBody = (function () {
  const WF = 1.370, WR = -1.208, WY = 0.316, AY = 0.322, ARCH = 0.355, BELT = 1.000;
  // řez: výška, čelo uprostřed (z), kde se bok začíná stáčet dopředu (z), plnost oblouku čela, půl šířky, záď (z)
  const CUTS = [
    [0.190, 2.205, 1.66, 2.70, 0.832, -2.110],
    [0.250, 2.268, 1.61, 2.70, 0.860, -2.175],
    [0.340, 2.292, 1.57, 2.70, 0.872, -2.215],
    [0.450, 2.300, 1.55, 2.70, 0.879, -2.245],
    [0.560, 2.296, 1.53, 2.65, 0.884, -2.250],
    [0.650, 2.276, 1.49, 2.60, 0.884, -2.250],
    [0.730, 2.240, 1.44, 2.50, 0.884, -2.232],
    [0.800, 2.140, 1.37, 2.45, 0.884, -2.224],
    [0.870, 1.915, 1.28, 2.45, 0.883, -2.216],
    [0.925, 1.640, 1.18, 2.50, 0.875, -2.206],
    [0.965, 1.420, 1.08, 2.65, 0.861, -2.192],
    [BELT, 1.225, 0.99, 2.80, 0.846, -2.176],
    [1.060, 1.085, 0.86, 2.90, 0.821, -2.120],
    [1.150, 0.905, 0.70, 3.00, 0.787, -2.012],
    [1.260, 0.690, 0.50, 3.00, 0.746, -1.850],
    [1.350, 0.505, 0.32, 3.00, 0.710, -1.665],
    [1.398, 0.385, 0.20, 3.00, 0.684, -1.505],
    [1.430, 0.215, 0.01, 3.00, 0.636, -1.305],
    [1.447, -0.040, -0.30, 3.00, 0.510, -1.120],
    [1.456, -0.340, -0.62, 3.00, 0.300, -0.935],
    [1.459, -0.500, -0.56, 3.00, 0.0001, -0.840]
  ];
  const sym = function (l) { return l.concat(l.slice().reverse().filter(function (p) { return p[0] > 0; }).map(function (p) { return [-p[0], p[1]]; })); };
  // boční okna v rovině (z, y), čelní a zadní (x, y), světla a maska (délka po obvodu od středu čela, y)
  const win = {
    door: Kit.round([[-0.075, 1.032], [0.860, 1.020], [0.925, 1.050], [0.420, 1.318], [0.235, 1.362], [-0.075, 1.370]], 0.028),
    slide: Kit.round([[-1.010, 1.040], [-0.175, 1.032], [-0.175, 1.371], [-0.900, 1.362]], 0.030),   // zadní dveře
    back: Kit.round([[-1.835, 1.066], [-1.150, 1.044], [-1.012, 1.316], [-1.068, 1.352], [-1.380, 1.336], [-1.560, 1.298], [-1.858, 1.118]], 0.028),
    front: Kit.round(sym([[0, 1.016], [0.400, 1.020], [0.660, 1.034], [0.750, 1.058], [0.612, 1.355], [0.530, 1.388], [0.300, 1.398], [0, 1.402]]), 0.030),
    rear: Kit.round(sym([[0, 1.068], [0.570, 1.076], [0.662, 1.106], [0.590, 1.338], [0.525, 1.364], [0, 1.372]]), 0.048),
    lamp: Kit.round([[0.410, 0.634], [0.402, 0.722], [0.505, 0.750], [0.760, 0.790], [0.975, 0.818], [1.040, 0.796], [0.935, 0.712], [0.775, 0.636], [0.590, 0.608]], 0.022),
    grille: Kit.round(sym([[0, 0.572], [0.268, 0.578], [0.352, 0.706], [0.322, 0.750], [0, 0.762]]), 0.026),
    mouth: Kit.round(sym([[0, 0.262], [0.500, 0.272], [0.565, 0.430], [0.420, 0.470], [0, 0.468]]), 0.030),
    fog: Kit.round([[0.660, 0.278], [0.930, 0.300], [0.945, 0.462], [0.700, 0.478], [0.630, 0.430]], 0.030)
  };
  // lemy blatníků: plech se kolem kol lehce vyklene
  function flare(z, y) {
    let f = 0;
    [WF, WR].forEach(function (c) { const r = Math.hypot(z - c, y - AY) - ARCH; if (r > -0.08 && r < 0.20) f = Math.max(f, 0.020 * Math.exp(-Math.pow((r - 0.012) / 0.052, 2))); });
    return f;
  }
  return SliceBody({
    WF: WF, WR: WR, WY: WY, ARCH: ARCH, AY: AY, CREASE: BELT,
    cuts: CUTS, tailN: 4.4, tail: 0.27, split: 11, topFrom: 6, mid: 0.72, flare: flare,
    steps: [3, 4, 4, 4, 4, 3, 3, 3, 3, 2, 2, 3, 4, 4, 3, 2, 2, 2, 2, 2],
    win: win,
    zones: function (WIN, h) {
      const zone = h.zone, zy = h.zy, xy = h.xy, sy = h.sy, sideP = h.side, frontP = h.front, rearP = h.rear, wrapP = h.wrap;
      return [
        zone(WIN.door, zy, sideP, function (p) { return p[0] > 0.5 && p[2] > -0.12 && p[2] < 0.98 && p[1] > 0.99 && p[1] < 1.40; }),
        zone(WIN.slide, zy, sideP, function (p) { return p[0] > 0.5 && p[2] > -1.06 && p[2] < -0.12 && p[1] > 0.99 && p[1] < 1.40; }),
        zone(WIN.back, zy, sideP, function (p) { return p[0] > 0.5 && p[2] > -1.92 && p[2] < -0.99 && p[1] > 1.01 && p[1] < 1.40; }),
        zone(WIN.front, xy, frontP, function (p) { return p[2] > 0.25 && p[1] > 0.99 && p[1] < 1.43 && p[0] < 0.79; }),
        zone(WIN.rear, xy, rearP, function (p) { return p[2] < -1.35 && p[1] > 1.04 && p[1] < 1.41 && p[0] < 0.72; }),
        zone(WIN.lamp, sy, wrapP, function (p) { return p[2] > 1.6 && p[1] > 0.57 && p[1] < 0.86 && p[3] > 0.36; }),
        zone(WIN.grille, sy, wrapP, function (p) { return p[2] > 2.0 && p[1] > 0.53 && p[1] < 0.80 && p[3] < 0.39; }),
        zone(WIN.mouth, sy, wrapP, function (p) { return p[2] > 1.9 && p[1] > 0.23 && p[1] < 0.50 && p[3] < 0.60; }),
        zone(WIN.fog, sy, wrapP, function (p) { return p[2] > 1.6 && p[1] > 0.24 && p[1] < 0.52 && p[3] > 0.60 && p[3] < 0.98; })
      ];
    }
  });
})();
