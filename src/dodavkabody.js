// Tvar dodávky (osobní verze s okny, ročník 2000) jako jedna matematická plocha složená z vodorovných řezů:
// půdorys v každé výšce je oblouk čela, rovný bok a zaoblený roh zádě. Rozměry vycházejí z technických údajů
// (rozvor 2,93 m, délka 4,83 m, šířka 1,97 m, výška 1,97 m, převis vpředu 0,90 m).
// Souřadnice: +z dopředu, +x vlevo, y nahoru; počátek je na silnici uprostřed délky vozu.
const DodavkaBody = (function () {
  const CREASE = 0.615;
  // řez: výška, čelo uprostřed (z), kde se bok začíná stáčet dopředu (z), plnost oblouku čela, půl šířky, záď (z)
  const CUTS = [
    [0.270, 2.300, 1.55, 2.90, 0.936, -2.300],
    [0.360, 2.372, 1.50, 2.90, 0.958, -2.345],
    [0.480, 2.384, 1.46, 2.90, 0.973, -2.356],
    [CREASE, 2.378, 1.44, 2.90, 0.985, -2.361],
    [0.720, 2.367, 1.43, 2.90, 0.987, -2.362],
    [0.880, 2.344, 1.42, 2.90, 0.987, -2.360],
    [0.932, 2.316, 1.41, 2.90, 0.986, -2.358],
    [0.982, 2.252, 1.38, 2.88, 0.985, -2.356],
    [1.080, 2.120, 1.32, 2.88, 0.981, -2.352],
    [1.200, 1.960, 1.23, 2.95, 0.969, -2.345],
    [1.300, 1.826, 1.14, 3.10, 0.956, -2.338],
    [1.400, 1.690, 1.04, 3.28, 0.941, -2.329],
    [1.520, 1.520, 0.91, 3.45, 0.922, -2.317],
    [1.660, 1.325, 0.755, 3.58, 0.899, -2.300],
    [1.780, 1.155, 0.62, 3.60, 0.878, -2.283],
    [1.862, 1.028, 0.52, 3.60, 0.858, -2.266],
    [1.908, 0.925, 0.41, 3.50, 0.824, -2.236],
    [1.937, 0.795, 0.27, 3.40, 0.745, -2.165],
    [1.957, 0.590, 0.07, 3.30, 0.565, -1.990],
    [1.968, 0.360, -0.18, 3.00, 0.300, -1.760],
    [1.971, 0.120, -0.42, 3.00, 0.0001, -1.520]
  ];
  const sym = function (l) { return l.concat(l.slice().reverse().filter(function (p) { return p[0] > 0; }).map(function (p) { return [-p[0], p[1]]; })); };
  const win = {
    door: Kit.round([[0.395, 1.272], [0.800, 1.268], [0.930, 1.192], [1.275, 1.176], [1.345, 1.240], [0.850, 1.852], [0.395, 1.862]], 0.045),
    slide: Kit.round([[-0.845, 1.274], [0.215, 1.274], [0.215, 1.864], [-0.845, 1.866]], 0.045),
    back: Kit.round([[-2.075, 1.276], [-1.000, 1.276], [-1.000, 1.866], [-2.035, 1.860]], 0.055),
    front: Kit.round(sym([[0, 1.422], [0.36, 1.408], [0.62, 1.368], [0.815, 1.302], [0.842, 1.345], [0.738, 1.835], [0.660, 1.868], [0.30, 1.884], [0, 1.888]]), 0.04),
    rear: Kit.round(sym([[0, 1.236], [0.60, 1.236], [0.752, 1.248], [0.708, 1.790], [0.640, 1.822], [0, 1.832]]), 0.06),
    lamp: Kit.round([[0.462, 0.752], [0.470, 0.918], [0.700, 0.934], [0.960, 0.960], [1.030, 0.935], [0.985, 0.790], [0.930, 0.745]], 0.022),
    grille: Kit.round(sym([[0, 0.776], [0.385, 0.780], [0.400, 0.880], [0, 0.888]]), 0.022),
    mouth: [[-0.10, 0.352], [0.500, 0.352], [0.500, 0.463], [-0.10, 0.463]], fog: [[0.650, 0.352], [0.790, 0.352], [0.790, 0.463], [0.650, 0.463]]   // vstupy v nárazníku
  };
  return SliceBody({
    WF: 1.513, WR: -1.420, WY: 0.330, ARCH: 0.405, AY: 0.350, CREASE: CREASE,
    cuts: CUTS, tailN: 5.2, tail: 0.30, split: 3, mid: 0.95,
    steps: [2, 3, 3, 3, 4, 2, 2, 3, 3, 3, 3, 3, 4, 3, 3, 2, 3, 3, 3, 2],   // kroky sítě mezi sousedními řezy
    win: win,
    zones: function (WIN, h) {
      const zone = h.zone, zy = h.zy, xy = h.xy, sy = h.sy, sideP = h.side, frontP = h.front, rearP = h.rear, wrapP = h.wrap;
      return [
        zone(WIN.door, zy, sideP, function (p) { return p[0] > 0.6 && p[2] > 0.3 && p[2] < 1.45 && p[1] > 1.1 && p[1] < 1.92; }),
        zone(WIN.slide, zy, sideP, function (p) { return p[0] > 0.6 && p[2] > -0.95 && p[2] < 0.3 && p[1] > 1.2 && p[1] < 1.92; }),
        zone(WIN.back, zy, sideP, function (p) { return p[0] > 0.6 && p[2] > -2.2 && p[2] < -0.92 && p[1] > 1.2 && p[1] < 1.92; }),
        zone(WIN.front, xy, frontP, function (p) { return p[2] > 0.85 && p[1] > 1.26 && p[1] < 1.92 && p[0] < 0.86; }),
        zone(WIN.rear, xy, rearP, function (p) { return p[2] < -2.2 && p[1] > 1.18 && p[1] < 1.87 && p[0] < 0.79; }),
        zone(WIN.lamp, sy, wrapP, function (p) { return p[2] > 1.7 && p[1] > 0.7 && p[1] < 1.0 && p[3] > 0.42; }),
        zone(WIN.grille, sy, wrapP, function (p) { return p[2] > 2.0 && p[1] > 0.73 && p[1] < 0.93 && p[3] < 0.44; }),
        zone(WIN.mouth, sy, wrapP, function (p) { return p[2] > 2.0 && p[1] > 0.32 && p[1] < 0.50 && p[3] < 0.56; }),
        zone(WIN.fog, sy, wrapP, function (p) { return p[2] > 1.7 && p[1] > 0.32 && p[1] < 0.50 && p[3] > 0.58 && p[3] < 0.86; })
      ];
    }
  });
})();
