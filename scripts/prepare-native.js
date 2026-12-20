// Po `npx cap add` srovná Android s požadavkem Google Play (targetSdk 36)
// a doplní do iOS povinné texty: šifrování a důvod čtení náklonu.
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.join(__dirname, '..');
const gradle = path.join(root, 'android', 'variables.gradle');
const plist = path.join(root, 'ios', 'App', 'App', 'Info.plist');

if (fs.existsSync(gradle)) {
  const before = fs.readFileSync(gradle, 'utf8');
  const next = before
    .replace(/compileSdkVersion\s*=\s*\d+/, 'compileSdkVersion = 36')
    .replace(/targetSdkVersion\s*=\s*\d+/, 'targetSdkVersion = 36');
  if (next === before) {
    console.log('android/variables.gradle beze změny (zkontrolujte targetSdk ručně, má být 36)');
  } else {
    fs.writeFileSync(gradle, next);
    console.log('android: compileSdk a targetSdk nastaveny na 36');
  }
} else {
  console.log('android/ ještě není. Až bude Android Studio, spusťte npm run native:add');
}

if (fs.existsSync(plist)) {
  const motion = 'Náklon telefonu slouží jen k řízení auta, když si v jízdě zvolíte řízení náklonem. Údaj zůstává v telefonu.';
  const has = function (key) {
    try {
      execFileSync('plutil', ['-extract', key, 'raw', '-o', '-', plist], { stdio: 'pipe' });
      return true;
    } catch (err) {
      return false;
    }
  };
  const flag = function (key) {
    const op = has(key) ? '-replace' : '-insert';
    execFileSync('plutil', [op, key, '-bool', 'NO', plist], { stdio: 'inherit' });
  };
  flag('ITSAppUsesNonExemptEncryption');
  if (!has('NSMotionUsageDescription')) {
    execFileSync('plutil', ['-insert', 'NSMotionUsageDescription', '-string', motion, plist], { stdio: 'inherit' });
  }
  const full = has('UIRequiresFullScreen') ? '-replace' : '-insert';
  execFileSync('plutil', [full, 'UIRequiresFullScreen', '-bool', 'YES', plist], { stdio: 'inherit' });
  const sides = ['UIInterfaceOrientationPortrait', 'UIInterfaceOrientationLandscapeLeft', 'UIInterfaceOrientationLandscapeRight'];
  ['UISupportedInterfaceOrientations', 'UISupportedInterfaceOrientations~ipad'].forEach(function (key) {
    const op = has(key) ? '-replace' : '-insert';
    execFileSync('plutil', [op, key, '-json', JSON.stringify(/ipad$/.test(key) ? sides.concat('UIInterfaceOrientationPortraitUpsideDown') : sides), plist], { stdio: 'inherit' });
  });
  console.log('ios: na výšku i na šířku, bez celoobrazovkového dělení na iPadu, důvod náklonu, bez nestandardního šifrování');
} else {
  console.log('ios/ ještě není. Až bude Xcode, spusťte npm run native:add');
}
