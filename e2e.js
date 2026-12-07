const { chromium } = require('playwright');
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  const logs = []; page.on('pageerror', e => logs.push('PAGEERROR ' + e.message)); page.on('console', m => { if (m.type() === 'error') logs.push(m.text()); });
  const failed = []; page.on('requestfailed', r => failed.push(r.url()));
  await page.goto('http://localhost:8200/#debug'); await page.waitForTimeout(3000);
  console.log('stav tabulky:', await page.evaluate(() => __g.Board.status()), 'řádků', await page.evaluate(() => __g.Board.rows().length));
  await page.evaluate(() => document.querySelectorAll('.overlay').forEach(o => o.hidden = true));
  const res = await page.evaluate(async () => { const g = __g; g.place(9); for (const c of g.CHECKPOINTS) { g.place(c.idx - 6); g.veh.vx = 8 * Math.sin(g.veh.th); g.veh.vz = 8 * Math.cos(g.veh.th); g.step(320); } return JSON.stringify(g.state()); });
  console.log(res);
  await page.waitForTimeout(500);
  await page.fill('#nameIn', 'Martin'); await page.click('#saveBtn'); await page.waitForTimeout(800);
  console.log('po uložení:', await page.evaluate(() => JSON.stringify(__g.Board.rows())), await page.evaluate(() => __g.Board.status()));
  const api = await (await fetch('http://localhost:8200/api/times')).json();
  console.log('server:', JSON.stringify(api));
  const del403 = (await fetch('http://localhost:8200/api/times', { method: 'DELETE' })).status;
  console.log('DELETE bez tokenu:', del403);
  console.log('chyby:', logs.join(' | ') || '(žádné)', 'selhalé požadavky:', failed.join(',') || '(žádné)');
  // og obrázek: čistá scéna
  await page.evaluate(() => { document.querySelectorAll('.overlay,.hud,#count,#toast').forEach(o => o.hidden = true); __g.place(60); });
  await page.waitForTimeout(1500);
  await page.screenshot({ path: 'public/og.png' });
  await browser.close();
})();
