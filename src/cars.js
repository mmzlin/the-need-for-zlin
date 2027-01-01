// Auta na výběr. Každé má vlastní model, kabinu, jízdní vlastnosti, zvuk a na každé trati vlastní tabulku časů.
// Adresa ?auto=brouk má přednost před uloženou volbou.
// key a table se přidávají za klíče úložiště a název tabulky trati; kupé má obojí prázdné, aby platily dosavadní časy.
// base = vlastnosti vozu, tune = naladění pro jednotlivé tratě
// (význam čísel popisuje physics.js, top je nejvyšší rychlost v m/s).
const CARS = {
  kupe: {
    id: 'kupe', key: '', table: '', name: 'Kupé V8', record: 'Rekord kupé', voice: 'v8',
    base: {},
    tune: {
      svahy: { top: 33.33 },
      // silnější vůz: šest stupňů, 200 km/h, k tomu lepší pneumatiky a brzdy
      nad: { top: 55.56, reach: 70, power: 1.75, traction: 1.62, brake: 16, drag: 0.0009, grip: 1.3, gears: [12, 20, 28.5, 37.5, 46.5, 55.56] }
    }
  },
  brouk: {
    id: 'brouk', key: '-brouk', table: '_brouk', name: 'Brouk 1500', record: 'Rekord Brouka', voice: 'boxer',
    // motor za zadní nápravou: výborný záběr z místa, kratší rozvor, ochotný zadek, měkčí náklony, čtyři dlouhé stupně
    base: { wheelBase: 2.4, radius: 0.312, halfWidth: 0.85, halfLength: 1.93, redline: 7400, idle: 950, oversteer: 0.33, liftOff: 0.24, steer: 1.05, lean: 1.55 },
    tune: {
      svahy: { top: 33.33, power: 0.96, traction: 1.12, reach: 37, brake: 10.4, drag: 0.0016, grip: 1.04, gears: [10, 17.5, 25.5, 33.33] },
      nad: { top: 51.4, reach: 63, power: 1.6, traction: 1.72, brake: 14.8, drag: 0.001, grip: 1.23, gears: [15, 26.5, 38.5, 51.4] }
    }
  },
  dodavka: {
    id: 'dodavka', key: '-dodavka', table: '_dodavka', name: 'Dodávka TD', record: 'Rekord dodávky', voice: 'diesel',
    // přední pohon, dlouhý rozvor, vysoké těžiště a těžká karoserie: plyn v zatáčce ji tlačí ven, ubrání ji stočí; diesel táhne odspodu a točí jen do 4 800
    base: { wheelBase: 2.933, radius: 0.33, halfWidth: 1.0, halfLength: 2.42, redline: 4800, idle: 820, launch: 1900, front: 1, oversteer: -0.1, liftOff: 0.24, steer: 1.04, lean: 1.75 },
    tune: {
      svahy: { top: 33.33, power: 0.86, traction: 1, reach: 36.5, brake: 10, drag: 0.002, grip: 1, gears: [8.5, 14.5, 21.5, 28, 33.33] },
      nad: { top: 45.84, reach: 57, power: 1.34, traction: 1.44, brake: 13.6, drag: 0.0013, grip: 1.16, gears: [11, 19.5, 28.5, 37.5, 45.84] }
    }
  },
  kombi: (function () {
    // sériové RS: 2.0 TDI 125 kW a 350 Nm, šest stupňů, přední pohon, 224 km/h, z 0 na 100 za 8,5 s. Na obou tratích stejné.
    const serie = { top: 62.22, reach: 74, power: 0.55, traction: 1.2, brake: 10.8, drag: 0.0002, grip: 1.14, gears: [12.5, 22.5, 33, 43.5, 53, 62.22] };
    return {
      id: 'kombi', key: '-kombi', table: '_kombi', name: 'Kombi RS', record: 'Rekord kombi', voice: 'tdi',
      base: { wheelBase: 2.578, radius: 0.318, halfWidth: 0.89, halfLength: 2.30, redline: 4900, idle: 830, launch: 2000, front: 1, oversteer: -0.14, liftOff: 0.2, steer: 1, lean: 0.85 },
      tune: { svahy: serie, nad: serie }
    };
  })()
};
let CAR = (function () {
  let want = '';
  try { want = new URLSearchParams(location.search).get('auto') || localStorage.getItem('zlin-js-auto') || ''; } catch { /* mimo prohlížeč nebo bez úložiště */ }
  return Object.prototype.hasOwnProperty.call(CARS, want) ? CARS[want] : CARS.kupe;
})();
// Auto se mění hned, bez načítání stránky. Model a zbytek vymění game.js.
function switchCar(id) {
  if (!Object.prototype.hasOwnProperty.call(CARS, id) || CARS[id] === CAR) return false;
  CAR = CARS[id];
  let stored = false;
  try { localStorage.setItem('zlin-js-auto', id); stored = localStorage.getItem('zlin-js-auto') === id; } catch { /* bez úložiště rozhodne adresa */ }
  // adresa má při načtení přednost, stará volba v ní by se po změně trati vrátila
  try {
    const u = new URL(location.href);
    u.searchParams.delete('auto');
    if (!stored) u.searchParams.set('auto', id);
    if (u.href !== location.href) history.replaceState(null, '', u.href);
  } catch { /* mimo prohlížeč */ }
  return true;
}
