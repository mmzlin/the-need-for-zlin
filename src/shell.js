// Obal pro prohlížeč a pro nativní aplikaci. Ve webu zaregistruje službu pro běh bez sítě.
// V aplikaci (Capacitor vloží window.Capacitor) schová systémovou lištu. Umí zatřást, celou obrazovku a podržet otočení.
window.ZLIN_SHELL = (function () {
  var plugins = {};
  var booted = false;

  function native() {
    try {
      return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
    } catch (err) {
      return false;
    }
  }

  function plugin(name) {
    if (!native() || !window.Capacitor.registerPlugin) return null;
    if (plugins[name]) return plugins[name];
    try {
      plugins[name] = window.Capacitor.registerPlugin(name);
    } catch (err) {
      plugins[name] = null;
    }
    return plugins[name];
  }

  function haptic(style) {
    var h = plugin('Haptics');
    if (!h || !h.impact) {
      if (navigator.vibrate) navigator.vibrate(style === 'HEAVY' ? 45 : style === 'MEDIUM' ? 25 : 10);
      return;
    }
    h.impact({ style: style || 'LIGHT' }).catch(function () { /* zařízení vibrace nemá */ });
  }

  function ready() {
    if (booted) return;
    booted = true;
    var bar = plugin('StatusBar');
    if (bar) {
      if (bar.setOverlaysWebView) bar.setOverlaysWebView({ overlay: true }).catch(function () {});
      if (bar.hide) bar.hide().catch(function () {});
    }
    var splash = plugin('SplashScreen');
    if (splash && splash.hide) splash.hide().catch(function () {});
  }

  // Při řízení náklonem se obraz nesmí otočit. Kde to systém nedovolí (Safari), nestane se nic.
  function holdOrientation(on) {
    var orient = plugin('ScreenOrientation');
    var so = window.screen && window.screen.orientation;
    try {
      if (orient) {
        (on ? orient.lock({ orientation: so ? so.type : 'landscape' }) : orient.unlock()).catch(function () {});
      } else if (so && on && so.lock) {
        so.lock(so.type).catch(function () { /* prohlížeč chce nejdřív celou obrazovku */ });
      } else if (so && !on && so.unlock) so.unlock();
    } catch (err) { /* otočení zůstane na systému */ }
  }

  function canFullscreen() {
    return !native() && !!(document.fullscreenEnabled || document.webkitFullscreenEnabled);
  }
  function isFullscreen() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  function setFullscreen(on) {
    var root = document.documentElement;
    var fn = on ? (root.requestFullscreen || root.webkitRequestFullscreen) : (document.exitFullscreen || document.webkitExitFullscreen);
    if (!canFullscreen() || !fn || on === isFullscreen()) return Promise.resolve();
    try {
      return Promise.resolve(fn.call(on ? root : document)).catch(function () { /* odmítnuto */ });
    } catch (err) { return Promise.resolve(); }
  }
  // Android v prohlížeči: celá obrazovka se zapne s první jízdou, lišty by jinak braly místo.
  // Chrome na velkých tabletech se hlásí jako počítačový Linux, pozná se podle hlavního ovládání prstem.
  function wantsFullscreen() {
    var installed = window.matchMedia && matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches;
    return canFullscreen() && !installed && (/Android/.test(navigator.userAgent) ||
      (/Linux/.test(navigator.userAgent) && matchMedia('(pointer: coarse)').matches));
  }

  if (!native() && 'serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () { /* bez mezipaměti, hra stejně běží */ });
    });
  }

  return {
    native: native, haptic: haptic, ready: ready, holdOrientation: holdOrientation,
    canFullscreen: canFullscreen, isFullscreen: isFullscreen, setFullscreen: setFullscreen, wantsFullscreen: wantsFullscreen
  };
})();
