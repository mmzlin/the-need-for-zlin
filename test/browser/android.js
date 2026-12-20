// Věci jen pro Android Chrome. Spouští se v Chromiu s emulací telefonu (DevTools, Pixel). Vrací seznam chyb.
// Celá obrazovka, otočení, vibrace a klávesnice jsou nahrazené záznamem volání: v emulaci je nemá kdo provést.
window.checkAndroid = async function () {
  const errors = [];
  const ok = function (cond, text) { if (!cond) errors.push(text); };
  const wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  const holder = document.createElement('iframe');
  holder.style.cssText = 'position:fixed;left:0;top:0;border:0;z-index:99;width:412px;height:780px';
  holder.allow = 'fullscreen';
  holder.src = location.pathname + '?pocasi=jasno&doba=poledne#debug';
  document.body.appendChild(holder);
  await new Promise(function (r) { holder.onload = r; });
  const win = holder.contentWindow, doc = holder.contentDocument;
  while (!win.__g) await wait(50);
  const g = win.__g;
  const $ = function (q) { return doc.querySelector(q); };
  const log = [];
  let full = null;
  const change = function () { doc.dispatchEvent(new win.Event('fullscreenchange')); };
  Object.defineProperty(doc, 'fullscreenEnabled', { configurable: true, get: function () { return true; } });
  Object.defineProperty(doc, 'fullscreenElement', { configurable: true, get: function () { return full; } });
  doc.documentElement.requestFullscreen = function () { log.push('full'); full = doc.documentElement; change(); return Promise.resolve(); };
  doc.exitFullscreen = function () { log.push('exit'); full = null; change(); return Promise.resolve(); };
  win.screen.orientation.lock = function (type) { log.push('lock ' + type); return Promise.resolve(); };
  win.screen.orientation.unlock = function () { log.push('unlock'); };
  win.navigator.vibrate = function (ms) { log.push('vibrate ' + ms); return true; };
  win.dispatchEvent(new win.Event('touchstart'));

  ok(/Android/.test(win.navigator.userAgent), 'prohlížeč se nehlásí jako Android, zapněte emulaci telefonu');
  $('#go').click();
  await wait(100);
  ok(log.indexOf('full') >= 0, 'první jízda nezapnula celou obrazovku');

  // gesto zpět nejdřív ukončí celou obrazovku: jízda se má zastavit
  g.place(60);
  await wait(200);
  full = null; change();
  ok(g.state().paused && !$('#pause').hidden, 'konec celé obrazovky jízdu nezastavil');
  log.length = 0;
  $('#pause [data-act=restart]').click();
  await wait(100);
  ok(log.indexOf('full') < 0, 'nová jízda vnucuje celou obrazovku, kterou hráč zavřel');

  // náklon podrží otočení, tlačítka ho zase pustí
  win.DeviceOrientationEvent = function () {};
  g.pause();
  $('#pause [data-act=steer]').click();
  await wait(50);
  ok(log.some(function (l) { return /^lock (portrait|landscape)/.test(l); }), 'náklon nezamkl otočení: ' + log);
  $('#pause [data-act=steer]').click();
  await wait(50);
  ok(log.indexOf('unlock') >= 0, 'vypnutý náklon otočení neuvolnil');
  win.ZLIN_SHELL.haptic('HEAVY');
  ok(log.indexOf('vibrate 45') >= 0, 'nevibruje');
  g.resume();

  // klávesnice překryje spodek: jméno i tlačítko musí zůstat nad ní
  const vv = win.visualViewport;
  for (const size of [[412, 780, 330], [360, 640, 290], [780, 390, 205], [640, 338, 180], [800, 1220, 420], [1220, 800, 400]]) {
    holder.style.width = size[0] + 'px'; holder.style.height = size[1] + 'px';
    await wait(150);
    $('#pause').hidden = true;
    $('#done').hidden = false; $('#nameRow').hidden = false;
    $('#result').textContent = 'Čas 1:52.43. Nejlepší jízda na tomto zařízení.';
    $('#rankLine').textContent = 'Dostanete se do tabulky. Zadejte jméno.';
    Object.defineProperty(vv, 'height', { configurable: true, get: function () { return size[1] - size[2]; } });
    $('#nameIn').focus();
    vv.dispatchEvent(new win.Event('resize'));
    await wait(150);
    const card = $('#done .card').getBoundingClientRect();
    ['#nameIn', '#saveBtn'].forEach(function (q) {
      const r = $(q).getBoundingClientRect();
      if (r.top < card.top - 0.5 || r.bottom > Math.min(size[1] - size[2], card.bottom) + 0.5) errors.push('klávesnice ' + size + ': ' + q + ' je schované, ' + Math.round(r.top) + '–' + Math.round(r.bottom));
    });
    delete vv.height;
    $('#nameIn').blur();
    vv.dispatchEvent(new win.Event('resize'));   // okno bez fokusu událost blur neposílá
    await wait(50);
    ok(win.getComputedStyle($('#frame')).getPropertyValue('--keyboard').trim() === '0px', 'po zavření klávesnice zůstalo prázdné místo');
    $('#done').hidden = true;
  }
  holder.remove();
  return errors;
};
