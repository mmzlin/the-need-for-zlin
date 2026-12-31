// Zkouška chování na dotykovém zařízení ve skutečném prohlížeči. Vrací seznam chyb.
window.checkBehavior = async function () {
  const errors = [];
  const ok = function (cond, text) { if (!cond) errors.push(text); };
  const wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  const holder = document.createElement('iframe');
  holder.style.cssText = 'position:fixed;left:0;top:0;border:0;z-index:99;width:390px;height:700px';
  holder.src = location.pathname + '?pocasi=jasno&doba=poledne#debug';
  document.body.appendChild(holder);
  await new Promise(function (r) { holder.onload = r; });
  const win = holder.contentWindow, doc = holder.contentDocument;
  while (!win.__g) await wait(50);
  const g = win.__g;
  const $ = function (q) { return doc.querySelector(q); };
  win.dispatchEvent(new win.Event('touchstart'));
  const held = function () {
    return ['left', 'right', 'gas', 'brake', 'hand'].filter(function (k) { return $('[data-k=' + k + ']').classList.contains('on'); }).join('+');
  };
  const finger = function (type, id, key, dx, dy) {
    const node = $('[data-k=' + key + ']'), r = node.getBoundingClientRect();
    node.parentNode.dispatchEvent(new win.PointerEvent(type, {
      pointerId: id, pointerType: 'touch', bubbles: true, cancelable: true,
      clientX: r.left + r.width / 2 + (dx || 0), clientY: r.top + r.height / 2 + (dy || 0)
    }));
  };

  // odpočet: pauza ho zastaví, pokračování ho dokončí
  $('#go').click();
  await wait(1200);
  g.pause();
  const light = g.state().lights;
  await wait(1500);
  ok(g.state().lights === light && !g.state().racing, 'odpočet běží i v pauze');
  g.resume();
  for (let i = 0; i < 80 && !g.state().racing; i++) await wait(100);
  ok(g.state().racing, 'po pauze se odpočet nedokončil');

  // víc prstů a přejetí bez zvednutí
  finger('pointerdown', 11, 'gas');
  finger('pointerdown', 12, 'left');
  ok(held() === 'left+gas', 'dva prsty: ' + held());
  finger('pointermove', 12, 'right');
  ok(held() === 'right+gas', 'přejetí doprava: ' + held());
  finger('pointermove', 12, 'right', 40, -160);
  ok(held() === 'right+gas', 'prst mimo tlačítko pustil řízení: ' + held());
  finger('pointerdown', 13, 'gas', 5, 5);
  finger('pointerup', 13, 'gas');
  ok(held() === 'right+gas', 'druhý prst na plynu ho po zvednutí pustil: ' + held());
  finger('pointermove', 11, 'brake');
  ok(held() === 'right+brake', 'přejetí z plynu na brzdu: ' + held());
  finger('pointermove', 11, 'gas');
  finger('pointercancel', 12, 'right');
  ok(held() === 'gas', 'zrušený dotek drží řízení: ' + held());
  for (let i = 0; i < 60 && g.veh.speed <= 3; i++) await wait(100);   // vytížený počítač hru zpomalí
  ok(g.veh.speed > 3, 'auto na plyn nejede: ' + g.veh.speed);

  // pauza: čas i auto stojí, tlačítka jsou puštěná, po návratu se chvíli čeká
  $('.hud-touch [data-act=pause]').click();
  ok(held() === '', 'pauza nepustila tlačítka');
  const t = g.state().simT, x = g.veh.x;
  await wait(500);
  ok(g.state().simT === t && g.veh.x === x && !$('#pause').hidden, 'pauza nezastavila jízdu');
  $('#pause [data-act=resume]').click();
  await wait(500);
  ok(g.state().simT === t, 'po pauze čas běží hned');
  for (let i = 0; i < 40 && g.state().simT === t; i++) await wait(100);
  ok(g.state().simT > t, 'po pauze se jízda nerozjela');

  // otočení displeje
  holder.style.width = '844px'; holder.style.height = '370px';
  await wait(400);
  ok(g.state().paused && !$('#pause').hidden, 'otočení hru nezastavilo');
  ok(Math.abs(g.camera.aspect - 844 / 370) < 0.02, 'kamera se otočení nepřizpůsobila');
  g.resume();
  ok($('#pause').hidden, 'po otočení nejde pokračovat');

  // tabulka otevřená z pauzy se vrátí do pauzy
  g.pause();
  $('#pause [data-act=board]').click();
  $('#boardClose').click();
  ok(g.state().paused && !$('#pause').hidden, 'zavřená tabulka ztratila pauzu');

  // systém sebere a vrátí grafiku
  const lose = g.renderer.getContext().getExtension('WEBGL_lose_context');
  if (lose) {
    g.resume();
    lose.loseContext();
    await wait(300);
    ok(g.state().paused, 'ztráta grafiky hru nezastavila');
    lose.restoreContext();
    await wait(800);
    g.resume();
    await wait(2500);
    const gl = g.renderer.getContext(), px = new Uint8Array(4), seen = new Set();
    g.renderer.render(g.scene, g.camera);
    for (let i = 1; i < 12; i++) { gl.readPixels(gl.drawingBufferWidth * i / 12 | 0, gl.drawingBufferHeight * i / 12 | 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); seen.add(px.join()); }
    ok(!gl.isContextLost() && seen.size > 4, 'po návratu grafiky je obraz prázdný (' + seen.size + ')');
  }

  // náklon: svolení jako na iPhonu, směr na výšku, nula podle držení, návrat k tlačítkům
  let asked = 0;
  win.DeviceOrientationEvent = { requestPermission: function () { asked++; return Promise.resolve(asked > 1 ? 'granted' : 'denied'); } };
  const tilt = function (beta, gamma) {
    const e = new win.Event('deviceorientation');
    e.beta = beta; e.gamma = gamma;
    win.dispatchEvent(e);
  };
  const steer = function () { $('#pause [data-act=settings]').click(); $('#setOv [data-act=steer]').click(); $('#setClose').click(); return wait(100); };
  g.pause();
  await steer();
  ok($('[data-show=steer]').textContent === 'Tlačítka' && !$('#toast').hidden, 'odmítnutý náklon nenechal tlačítka');
  await steer();
  ok($('[data-show=steer]').textContent === 'Náklon', 'náklon se nezapnul');
  g.resume();
  tilt(45, 5); await wait(80);
  ok(g.inp.axis === 0 && !$('#tilt').hidden && $('#steerBtns').hidden, 'náklon nezačíná na nule: ' + g.inp.axis);
  tilt(45, -35); await wait(80);
  ok(g.inp.axis > 0.5, 'náklon doleva: ' + g.inp.axis);
  tilt(45, 45); await wait(80);
  ok(g.inp.axis < -0.5, 'náklon doprava: ' + g.inp.axis);
  g.pause();
  await steer();
  ok($('#tilt').hidden && !$('#steerBtns').hidden, 'náklon nejde vypnout');
  g.resume();

  // začít znovu z pauzy
  g.pause();
  $('#pause [data-act=restart]').click();
  ok(!g.state().paused && !g.state().racing && g.state().simT === 0 && $('#pause').hidden, 'začít znovu nefunguje');

  // pauza → hlavní menu → nová jízda
  const from = { x: g.veh.x, z: g.veh.z };
  g.pause();
  $('#pause [data-act=menu]').click();
  await wait(300);
  ok(!g.state().started && !$('#start').hidden && $('#pause').hidden && $('#hud').hidden && !doc.body.classList.contains('riding'), 'z pauzy se nejde vrátit do hlavního menu');
  ok(g.camera.view && g.camera.view.enabled, 'menu neukazuje auto');
  $('#go').click();
  await wait(200);
  ok(g.state().started && $('#start').hidden && !$('#hud').hidden && !g.camera.view.enabled, 'z hlavního menu nejde znovu závodit');
  const near = Math.hypot(g.veh.x - from.x, g.veh.z - from.z);
  ok(near < 2, 'po návratu z menu auto nestojí na startu: ' + near);

  // klávesnice v Safari: výřez se zmenší a navíc posune, jméno musí zůstat v něm
  holder.style.width = '750px'; holder.style.height = '292px';
  await wait(200);
  const view = win.visualViewport;
  const keyboard = function (top, height) {
    Object.defineProperty(view, 'offsetTop', { configurable: true, get: function () { return top; } });
    Object.defineProperty(view, 'height', { configurable: true, get: function () { return height; } });
    view.dispatchEvent(new win.Event('scroll'));
  };
  $('#toast').hidden = true;
  $('#done').hidden = false; $('#nameRow').hidden = false;
  $('#nameIn').focus();
  for (const v of [[47, 52], [90, 60], [0, 120], [30, 200]]) {
    keyboard(v[0], v[1]);
    await wait(60);
    ['#nameIn', '#saveBtn'].forEach(function (q) {
      const b = $(q).getBoundingClientRect();
      ok(b.height > 30 && b.top >= v[0] - 0.5 && b.bottom <= v[0] + v[1] + 0.5, 'klávesnice ' + v + ': ' + q + ' je mimo, ' + Math.round(b.top) + '–' + Math.round(b.bottom));
    });
  }
  await wait(400);
  ok(doc.activeElement === $('#nameIn') && $('#toast').hidden, 'klávesnice se zavřela, i když je místa dost');
  keyboard(47, 4);
  await wait(500);
  ok(doc.activeElement !== $('#nameIn') && !$('#toast').hidden, 'bez místa na psaní hra neporadila otočit telefon');
  ok(!$('#done').classList.contains('typing'), 'po psaní zůstala zkrácená karta');
  holder.remove();
  return errors;
};
