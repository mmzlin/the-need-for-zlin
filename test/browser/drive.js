// Projede celou etapu na telefonu na výšku jen prsty na tlačítkách a uloží čas. Vrací seznam chyb.
window.checkDrive = async function () {
  const errors = [];
  const wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  const holder = document.createElement('iframe');
  holder.style.cssText = 'position:fixed;left:0;top:0;border:0;z-index:99;width:393px;height:660px';
  holder.src = location.pathname + '?pocasi=jasno&doba=poledne#debug';
  document.body.appendChild(holder);
  await new Promise(function (r) { holder.onload = r; });
  const win = holder.contentWindow, doc = holder.contentDocument;
  while (!win.__g) await wait(50);
  const g = win.__g, v = g.veh, R = g.ROAD;
  win.dispatchEvent(new win.Event('touchstart'));
  const down = {};
  const finger = function (key, on) {
    if (!!down[key] === on) return;
    down[key] = on;
    const node = doc.querySelector('[data-k=' + key + ']'), r = node.getBoundingClientRect();
    node.parentNode.dispatchEvent(new win.PointerEvent(on ? 'pointerdown' : 'pointerup', {
      pointerId: 20 + 'left right gas brake'.split(' ').indexOf(key), pointerType: 'touch', bubbles: true, cancelable: true,
      clientX: r.left + r.width / 2, clientY: r.top + r.height / 2
    }));
  };
  const wrap = function (a) { return Math.atan2(Math.sin(a), Math.cos(a)); };
  doc.getElementById('go').click();
  let h = 24;
  const began = performance.now();
  while (!g.state().finished && performance.now() - began < 85000) {
    let best = Infinity, at = h;
    for (let i = Math.max(0, h - 10); i < Math.min(R.length, h + 60); i++) {
      const d = Math.hypot(R[i].x - v.x, R[i].z - v.z);
      if (d < best) { best = d; at = i; }
    }
    h = at;
    const p = R[Math.min(R.length - 1, h + 7 + Math.round(v.speed * 0.4))];
    const e = wrap(Math.atan2(p.x - v.x, p.z - v.z) - v.th);
    finger('left', e > 0.04); finger('right', e < -0.04);
    finger('gas', v.speed < 19); finger('brake', v.speed > 22);
    await wait(16);
  }
  const s = g.state();
  if (!s.finished || s.passed !== 5) errors.push('jízda nedojela: ' + JSON.stringify(s));
  else {
    if (doc.activeElement === doc.getElementById('nameIn')) errors.push('po dojezdu vyskočí klávesnice');
    doc.getElementById('nameIn').value = 'Zkouška';
    doc.getElementById('saveBtn').click();
    await wait(1500);
    const said = doc.getElementById('rankLine').textContent;
    if (!/Uloženo/.test(said)) errors.push('čas se neuložil: ' + said);
    doc.getElementById('toMenu').click();
    await wait(300);
    if (g.state().started || doc.getElementById('start').hidden) errors.push('po zapsání času se nejde vrátit do hlavního menu');
    if (!/Rekord trati/.test(doc.querySelector('[data-best=svahy]').textContent)) errors.push('menu neukazuje rekord trati');
  }
  return errors;
};
