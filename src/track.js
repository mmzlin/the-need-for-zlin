// Výběr trati. Svět se staví jednou při načtení, změna trati proto stránku načte znovu.
// Adresa ?trat=2 má přednost před uloženou volbou.
const TRACKS = {
  svahy: {
    id: 'svahy', number: '1', key: '', nav: 'Okružní → centrum',
    title: '1. etapa: Jižní svahy.',
    text: 'Sjezd z ulice Okružní serpentinami po jižních svazích do centra Zlína. Projeďte pěti kontrolními branami až do cíle u Baťova mrakodrapu.'
  },
  nad: {
    id: 'nad', number: '2', key: '-nad', nav: 'Nad Stráněmi',
    title: '2. etapa: Nad Stráněmi.',
    text: 'Skutečné ulice od slepého konce Nad Stráněmi přes Slunečnou, Okružní a Družstevní, pak kolem univerzity zpátky. Cíl je u č. p. 4686.',
    // silnější vůz: šest stupňů, 200 km/h, k tomu lepší pneumatiky a brzdy
    tune: { top: 55.56, reach: 70, power: 1.75, traction: 1.62, brake: 16, drag: 0.0009, grip: 1.3, gears: [12, 20, 28.5, 37.5, 46.5, 55.56] }
  }
};
const TRACK = (function () {
  let want = typeof TRACK_FORCE === 'string' ? TRACK_FORCE : '';
  try {
    const n = new URLSearchParams(location.search).get('trat');
    want = want || (n === '2' ? 'nad' : n === '1' ? 'svahy' : localStorage.getItem('zlin-js-trat')) || '';
  } catch { /* mimo prohlížeč nebo bez úložiště */ }
  return Object.prototype.hasOwnProperty.call(TRACKS, want) ? TRACKS[want] : TRACKS.svahy;
})();
function switchTrack(id) {
  if (id === TRACK.id || !TRACKS[id]) return false;
  let stored = false;
  try { localStorage.setItem('zlin-js-trat', id); stored = localStorage.getItem('zlin-js-trat') === id; } catch { /* bez úložiště rozhodne adresa */ }
  const u = new URL(location.href);
  u.searchParams.delete('trat');
  if (!stored) u.searchParams.set('trat', TRACKS[id].number);
  if (u.href === location.href) location.reload(); else location.replace(u.href);
  return true;
}
