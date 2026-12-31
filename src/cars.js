// Auta na výběr. Každé má vlastní model, kabinu, jízdní vlastnosti, zvuk a na každé trati vlastní tabulku časů.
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
  }
};
let CAR = (function () {
  let want = '';
  try { want = new URLSearchParams(location.search).get('auto') || localStorage.getItem('zlin-js-auto') || ''; } catch { /* mimo prohlížeč nebo bez úložiště */ }
  return Object.prototype.hasOwnProperty.call(CARS, want) ? CARS[want] : CARS.kupe;
})();
// Auto se mění hned, bez načítání stránky. Model a zbytek vymění game.js.
function switchCar(id) {
  if (!CARS[id] || CARS[id] === CAR) return false;
  CAR = CARS[id];
  try { localStorage.setItem('zlin-js-auto', id); } catch { /* bez úložiště platí do zavření */ }
  return true;
}
