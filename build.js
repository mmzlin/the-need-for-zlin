// Sestaví složku public/ z projektových zdrojů: node build.js <složka-se-zdroji>
// Výstup: index.html, game.min.js (všechny skripty hry spojené a zminifikované), three.min.js (lokální kopie r128),
//         config.js, ikony, manifest, stránky soukromí a podpory, sw.js.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const esbuild = require('esbuild');

const SRC = path.resolve(process.argv[2] || 'src');
const OUT = path.join(__dirname, 'public');
const SITE = path.join(__dirname, 'site');
const SITE_URL = 'https://mmzlin.github.io/the-need-for-zlin/';   // kanonická adresa, náhled odkazu musí být absolutní
const WEB = path.join(__dirname, 'assets', 'web');
const THREE = process.argv[3] || path.join(__dirname, 'vendor', 'three.min.js');
const ORDER = ['track', 'cars', 'naddata', 'nadnet', 'textures', 'textures2', 'nature', 'sky', 'walls', 'world', 'nadtex', 'nadworld', 'batch', 'landmarks', 'signs', 'gates', 'carkit', 'carbody', 'racekit', 'car', 'broukbody', 'brouk', 'slicebody', 'dodavkabody', 'dodavka', 'kombibody', 'kombi', 'interior', 'broukin', 'dodavkain', 'kombiin', 'physics', 'engine', 'sound', 'board', 'shell', 'fx', 'weather', 'controls', 'tilt', 'quality', 'game'];
const DESC = 'the need for zlin: 3D závod v ulicích Zlína. Dvě tratě, čtyři auta, semafor, kontrolní brány a sdílené tabulky nejlepších časů.';

if (!fs.existsSync(path.join(WEB, 'icon-512.png'))) {
  throw new Error('Chybí assets/web. Nejdřív spusťte: bash scripts/render-brand.sh');
}

fs.mkdirSync(OUT, { recursive: true });
fs.writeFileSync(path.join(OUT, '.nojekyll'), '');
const joined = ORDER.map(function (n) { return fs.readFileSync(path.join(SRC, n + '.js'), 'utf8'); }).join('\n;\n');
const min = esbuild.transformSync(joined, { minify: true, target: 'es2019', legalComments: 'none' });
fs.writeFileSync(path.join(OUT, 'game.min.js'), min.code);
fs.copyFileSync(THREE, path.join(OUT, 'three.min.js'));

const html = fs.readFileSync(path.join(SRC, 'index.html'), 'utf8');
const style = html.match(/<style>([\s\S]*?)<\/style>/)[1].replace(/\.\.\/assets\/web\//g, '');
const body = html.slice(html.indexOf('</style>') + 8, html.indexOf('<script')).trim();

// Verze vychází z obsahu: stejné zdroje dají stejnou verzi, každá změna novou. Zapisuje se do adres skriptů i do sw.js.
const version = crypto.createHash('sha256');
[path.join(OUT, 'game.min.js'), THREE, path.join(SRC, 'index.html'), __filename].forEach(function (f) { version.update(fs.readFileSync(f)); });
[SITE, WEB].forEach(function (dir) { fs.readdirSync(dir).sort().forEach(function (n) { version.update(fs.readFileSync(path.join(dir, n))); }); });
const BUILD_ID = version.digest('hex').slice(0, 12);

const page = '<!doctype html>\n<html lang="cs">\n<head>\n<meta charset="utf-8">\n' +
  '<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">\n' +
  '<title>the need for zlin</title>\n' +
  '<meta name="description" content="' + DESC + '">\n' +
  '<meta name="theme-color" content="#23272b">\n' +
  '<meta name="mobile-web-app-capable" content="yes">\n' +
  '<meta name="apple-mobile-web-app-capable" content="yes">\n' +
  '<meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">\n' +
  '<meta name="apple-mobile-web-app-title" content="NFZ">\n' +
  '<meta property="og:type" content="website">\n<meta property="og:title" content="the need for zlin">\n' +
  '<meta property="og:description" content="' + DESC + '">\n<meta property="og:url" content="' + SITE_URL + '">\n<meta property="og:image" content="' + SITE_URL + 'og.jpg">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n<meta name="twitter:card" content="summary_large_image">\n' +
  '<link rel="canonical" href="' + SITE_URL + '">\n' +
  '<link rel="preload" href="saira-italic.woff2" as="font" type="font/woff2" crossorigin>\n' +
  '<link rel="icon" href="favicon.svg" type="image/svg+xml">\n' +
  '<link rel="apple-touch-icon" href="apple-touch-icon.png">\n' +
  '<link rel="manifest" href="manifest.webmanifest">\n' +
  '<style>\nhtml,body{margin:0;height:100%}\n' + style.trim() + '\n</style>\n</head>\n<body>\n' + body + '\n' +
  '<script src="config.js?v=' + BUILD_ID + '"></script>\n<script src="three.min.js?v=' + BUILD_ID + '"></script>\n<script src="game.min.js?v=' + BUILD_ID + '"></script>\n</body>\n</html>\n';
fs.writeFileSync(path.join(OUT, 'index.html'), page);

const cfgSrc = path.join(SITE, 'config.js');
const cfgOut = path.join(OUT, 'config.js');
if (fs.existsSync(cfgSrc)) {
  fs.copyFileSync(cfgSrc, cfgOut);
} else if (!fs.existsSync(cfgOut)) {
  fs.writeFileSync(cfgOut,
    '// api "" = jen zařízení. api "https://…" je sdílená tabulka všech hráčů.\n' +
    '// publisher a contact vyplňte před zveřejněním.\n' +
    'window.ZLIN_CONFIG = {\n  api: "",\n  anon: "",\n  publisher: "",\n  contact: ""\n};\n');
}
fs.writeFileSync(path.join(OUT, 'favicon.svg'), '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="#b5492b"/><g transform="translate(0 18) scale(1)"><path fill="#fff" d="M4 31c0-2 1-3 3-3.5l8-1.6 9-6.5c1-.7 2-1 3.2-1h9c1.4 0 2.6.5 3.6 1.4L43 23l11 2.2c3 .6 5 2.2 5 4.8v1c0 .6-.4 1-1 1H55a6 6 0 0 0-12 0H22a6 6 0 0 0-12 0H5c-.6 0-1-.4-1-1z" transform="translate(0 -14)"/></g></svg>\n');
fs.writeFileSync(path.join(OUT, 'manifest.webmanifest'), JSON.stringify({
  name: 'the need for zlin',
  short_name: 'NFZ',
  description: DESC,
  lang: 'cs',
  dir: 'ltr',
  start_url: './',
  scope: './',
  display: 'fullscreen',
  orientation: 'any',
  background_color: '#23272b',
  theme_color: '#23272b',
  categories: ['games'],
  icons: [
    { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
    { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
    { src: 'icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' }
  ]
}, null, 2) + '\n');
fs.writeFileSync(path.join(OUT, 'robots.txt'), 'User-agent: *\nAllow: /\n');
fs.writeFileSync(path.join(OUT, '_headers'), [
  '/*',
  '  X-Content-Type-Options: nosniff',
  '  Referrer-Policy: no-referrer',
  '  Permissions-Policy: camera=(), microphone=(), geolocation=()',
  "  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; media-src 'self' blob:; connect-src 'self' https:; worker-src 'self'; frame-src 'self'; base-uri 'self'; form-action 'self'; frame-ancestors 'self'",
  '/*.html',
  '  Cache-Control: no-cache',
  '/sw.js',
  '  Cache-Control: no-cache',
  '/*.webmanifest',
  '  Cache-Control: no-cache',
  '/*.js',
  '  Cache-Control: public, max-age=86400',
  ''
].join('\n'));

const sw = fs.readFileSync(path.join(SITE, 'sw.js'), 'utf8');
if (sw.indexOf('__VERSION__') < 0) throw new Error('V site/sw.js chybí __VERSION__.');
fs.writeFileSync(path.join(OUT, 'sw.js'), sw.replace('__VERSION__', BUILD_ID));

['privacy.html', 'support.html', 'doc.css', 'legal.js'].forEach(function (name) {
  fs.copyFileSync(path.join(SITE, name), path.join(OUT, name));
});
fs.readdirSync(WEB).forEach(function (name) {
  fs.copyFileSync(path.join(WEB, name), path.join(OUT, name));
});
console.log('verze ' + BUILD_ID + ', hotovo:', fs.readdirSync(OUT).join(', '));
