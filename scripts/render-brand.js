// Značka pro web, obchody a úvodní obrazovku: npm run icons (potřebuje balík playwright s Chromiem).
// Zdroje: assets/icon.svg (ikona) a assets/cover.jpg (snímek ze hry, všechna auta na první trati, 2400 × 1260).
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const uri = function (file, type) { return 'data:' + type + ';base64,' + fs.readFileSync(path.join(ROOT, file)).toString('base64'); };
const svg = fs.readFileSync(path.join(ROOT, 'assets/icon.svg'), 'utf8');
const cover = uri('assets/cover.jpg', 'image/jpeg');
const FONT = '@font-face{font-family:Saira;font-style:italic;font-weight:500 900;src:url(' + uri('assets/web/saira-italic.woff2', 'font/woff2') + ')}';
const page = function (css, html) { return '<!doctype html><meta charset="utf-8"><style>' + FONT + '*{margin:0}body{width:100vw;height:100vh;overflow:hidden;position:relative;background:#23272b}svg{display:block}' +
  'h1{position:absolute;font:italic 900 10px/0.84 Saira;letter-spacing:-0.015em;color:#fff}' + css + '</style>' + html; };
const MARK = '<h1>the need<br>for zlin</h1>';
const photo = function (font, left, top, at) {
  return page('body{background:radial-gradient(ellipse 62% 58% at 18% 12%,rgba(16,28,46,.74) 0%,rgba(16,28,46,.50) 55%,rgba(16,28,46,0) 100%),url(' + cover + ') ' + at + '/cover}h1{font-size:' + font + 'px;left:' + left + 'px;top:' + top + 'px;text-shadow:0 2px 18px rgba(10,16,24,.45)}', MARK);
};
// maskovaná ikona: systém může oříznout okraje, auto je proto menší
const icon = function (scale) { return page('svg{width:100vw;height:100vh;transform:scale(' + scale + ')}', svg.replace('<svg ', '<svg overflow="visible" ')); };

const JOBS = [
  ['assets/icon-only.png', 1024, 1024, icon(1)],
  ['assets/web/icon-512.png', 512, 512, icon(1)],
  ['assets/web/icon-192.png', 192, 192, icon(1)],
  ['assets/web/apple-touch-icon.png', 180, 180, icon(1)],
  ['assets/web/icon-maskable-512.png', 512, 512, icon(0.8)],
  ['assets/web/og.jpg', 1200, 630, photo(124, 52, 40, 'center')],
  ['assets/feature-graphic.png', 1024, 500, photo(104, 44, 34, 'center 70%')],
  ['assets/splash.png', 2732, 2732, page('svg{position:absolute;left:916px;top:760px;width:900px;height:900px;border-radius:200px}h1{font-size:230px;left:0;right:0;top:1780px;text-align:center}', svg.replace(/<path fill="#2e3338"[^>]*>/, '') + MARK)]
];

(async function () {
  const browser = await chromium.launch();
  for (const [file, w, h, html] of JOBS) {
    const tab = await browser.newPage({ viewport: { width: w, height: h } });
    await tab.setContent(html, { waitUntil: 'load' });
    await tab.evaluate(function () { return document.fonts.ready; });
    await tab.screenshot(Object.assign({ path: path.join(ROOT, file) }, /\.jpg$/.test(file) ? { type: 'jpeg', quality: 86 } : {}));
    await tab.close();
    console.log(file, w + '×' + h, Math.round(fs.statSync(path.join(ROOT, file)).size / 1024) + ' kB');
  }
  await browser.close();
})();
