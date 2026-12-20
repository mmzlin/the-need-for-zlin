// Kontrola před vydáním: npm run release:check. Nic nenahrává, jen řekne, co ještě chybí.
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync, spawnSync } = require('child_process');

const root = path.join(__dirname, '..');
const git = function (args) { return execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim(); };
const run = function (args) { return spawnSync(process.execPath, args, { cwd: root, encoding: 'utf8' }); };
const problems = [];

const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(path.join(root, 'site', 'config.js'), 'utf8'), ctx);
const cfg = ctx.window.ZLIN_CONFIG || {};
if (!/^https:\/\//.test(cfg.api || '')) problems.push('site/config.js: api není https adresa sdílené tabulky');
if (!String(cfg.publisher || '').trim()) problems.push('site/config.js: chybí publisher (jméno a adresa vydavatele)');
if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cfg.contact || '')) problems.push('site/config.js: chybí contact (e-mail)');

const build = run(['build.js', 'src']);
if (build.status !== 0) problems.push('build selhal:\n' + build.stderr);
const tests = run(['--test'].concat(fs.readdirSync(path.join(root, 'test')).filter(function (f) { return /\.test\.js$/.test(f); }).map(function (f) { return path.join('test', f); })));
if (tests.status !== 0) problems.push('testy neprošly, podrobnosti: npm test');
if (git(['status', '--porcelain'])) problems.push('v projektu jsou změny mimo commit (i čerstvý build musí být v commitu)');

if (problems.length) {
  console.error('Ještě nevydávat:\n- ' + problems.join('\n- '));
  process.exit(1);
}
console.log('Připraveno k vydání: ' + git(['rev-parse', '--short', 'HEAD']));
