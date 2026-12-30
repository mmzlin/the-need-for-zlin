// Kontrola rozvržení ve skutečném prohlížeči. Spouští ji scripts/webkit-check.swift (jádro Safari),
// jde vložit i do konzole na otevřené hře. Vrací seznam chyb, prázdný seznam = v pořádku.
window.checkLayout = async function (only) {
  const DEVICES = [
    // název, šířka, výška (na výšku), horní a dolní bezpečný okraj; na šířku je výřez po stranách
    ['malý Android', 320, 568, 0, 0], ['Galaxy S', 360, 640, 24, 0], ['iPhone SE', 375, 548, 0, 0],
    ['iPhone', 393, 660, 59, 34], ['iPhone Pro Max', 440, 956, 62, 34], ['Pixel', 412, 780, 30, 16],
    ['skládací', 344, 882, 24, 0], ['rozložený', 690, 829, 24, 0], ['iPad mini', 744, 1060, 24, 20],
    ['iPad', 820, 1106, 24, 20], ['iPad Pro 13', 1032, 1300, 24, 20], ['Android tablet', 800, 1220, 24, 0]
  ];
  const errors = [];
  const wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  const holder = document.createElement('iframe');
  holder.style.cssText = 'position:fixed;left:0;top:0;border:0;z-index:99;width:390px;height:700px';
  holder.src = location.pathname + '?pocasi=jasno&doba=poledne#debug';
  document.body.appendChild(holder);
  await new Promise(function (r) { holder.onload = r; });
  const win = holder.contentWindow, doc = holder.contentDocument;
  while (!win.__g) await wait(50);
  win.dispatchEvent(new win.Event('touchstart'));
  const $ = function (q) { return doc.querySelector(q); };
  const box = function (n) { return n.getBoundingClientRect(); };
  const seen = function (n) { const r = box(n); return r.width > 0 && r.height > 0; };
  const cross = function (a, b) { return a.left < b.right - 0.5 && b.left < a.right - 0.5 && a.top < b.bottom - 0.5 && b.top < a.bottom - 0.5; };

  for (const d of DEVICES) for (const wide of [false, true]) {
    const name = d[0] + (wide ? ' na šířku' : ' na výšku');
    if (only && name !== only) continue;
    const bar = wide && d[1] < 600 ? 22 : 0;   // lišta prohlížeče na šířku ubere výšku
    const W = wide ? d[2] : d[1], H = wide ? d[1] - bar : d[2];
    const inset = wide ? { top: 0, right: d[3], bottom: d[4] ? 21 : 0, left: d[3] } : { top: d[3], right: 0, bottom: d[4], left: 0 };
    const sized = new Promise(function (r) { win.addEventListener('resize', r, { once: true }); });
    holder.style.width = W + 'px';
    holder.style.height = H + 'px';
    Object.keys(inset).forEach(function (k) { doc.documentElement.style.setProperty('--safe-area-inset-' + k, inset[k] + 'px'); });
    await Promise.race([sized, wait(3000)]);   // otočení hru pozastaví, jízda smí začít až po něm
    const fail = function (text) { errors.push(name + ' (' + W + '×' + H + '): ' + text); };
    const inside = function (n, what) {
      const r = box(n);
      if (r.left < inset.left - 0.5 || r.top < inset.top - 0.5 || r.right > W - inset.right + 0.5 || r.bottom > H - inset.bottom + 0.5) {
        fail(what + ' mimo bezpečnou plochu ' + [r.left, r.top, r.right, r.bottom].map(Math.round));
      }
    };
    const card = function (id) {
      const c = $(id + ' .card');
      inside(c, id);
      if (c.scrollWidth > c.clientWidth + 1) fail(id + ' přetéká do strany');
      c.querySelectorAll('button:not(.link)').forEach(function (b) { if (seen(b) && box(b).height < 43.5) fail(id + ' malé tlačítko ' + b.textContent); });
    };

    // úvod
    doc.querySelectorAll('.overlay').forEach(function (o) { o.hidden = true; });
    $('#start').hidden = false;
    await wait(60);
    card('#start');
    inside($('#go'), 'Závodit');
    ['#start .tracks', '#start .steer-pick', '#start .bar'].forEach(function (q) { inside($(q), q); });

    // jízda s nejdelšími texty
    $('#go').click();
    win.__g.place(60);
    win.__g.resume();
    await wait(60);
    $('#time').textContent = '10:59.9'; $('#spd').textContent = '120'; $('#delta').textContent = '−12.34 s';
    $('#surface').hidden = $('#guide').hidden = $('#bend').hidden = false;
    $('#guideM').textContent = '1234 m'; $('#bendTxt').textContent = 'Vpravo';
    win.__g.toast('Bránu 3 jste minuli. Vraťte se a projeďte mezi sloupy.', 5000);
    const parts = ['#cluster', '.objective', '.hud-touch [data-act=pause]', '.hud-touch [data-act=cam]', '[data-k=left]', '[data-k=right]', '[data-k=hand]', '[data-k=brake]', '[data-k=gas]', '#toast'];
    parts.forEach(function (q, i) {
      const n = $(q);
      if (!seen(n)) { fail(q + ' není vidět'); return; }
      inside(n, q);
      if (n.scrollWidth > n.clientWidth + 1) fail(q + ' přetéká ' + n.scrollWidth + '>' + n.clientWidth);
      parts.slice(i + 1).forEach(function (p) { if (cross(box(n), box($(p)))) fail(q + ' překrývá ' + p); });
      const min = /data-k/.test(q) && !/hand/.test(q) ? 55 : /data-/.test(q) ? 40 : 0;
      if (min && Math.min(box(n).width, box(n).height) < min) fail(q + ' je malé');
    });
    const c = $('#c');
    const bent = function () { return Math.abs(c.width / c.height / (W / H) - 1) > 0.02; };
    for (let i = 0; i < 20 && bent(); i++) await wait(50);
    if (bent()) fail('obraz je deformovaný ' + c.width + '×' + c.height);

    // pauza, tabulka, cíl
    win.__g.pause();
    card('#pause');
    $('#pause [data-act=settings]').click();
    card('#setOv');
    $('#setOv').hidden = true;
    $('#pause [data-act=board]').click();
    card('#boardOv');
    inside($('#boardClose'), 'Zavřít');
    $('#boardOv').hidden = $('#pause').hidden = true;
    $('#done').hidden = false; $('#nameRow').hidden = false;
    $('#doneTitle').textContent = 'Nad Stráněmi'; $('#finalTime').textContent = '1:52.43';
    $('#result').textContent = 'Na osobní rekord 1:50.23 chybělo 2,20 s.';
    $('#rankLine').textContent = 'Máte čas do tabulky. Zapište se.';
    card('#done');
    inside($('#saveBtn'), 'Uložit čas');
    inside($('#again'), 'Jet znovu');
    inside($('#toMenu'), 'Hlavní menu');
    $('#done').hidden = true;
  }
  if (!only) holder.remove();
  return errors;
};
