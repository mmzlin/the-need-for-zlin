// Obal pro prohlížeč a pro nativní aplikaci. Ve webu zaregistruje službu pro běh bez sítě.
// V aplikaci (Capacitor vloží window.Capacitor) zamkne šířku, schová systémovou lištu a umí zatřást.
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
    if (!h || !h.impact) return;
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
    var orient = plugin('ScreenOrientation');
    if (orient && orient.lock) orient.lock({ orientation: 'landscape' }).catch(function () {});
    var splash = plugin('SplashScreen');
    if (splash && splash.hide) splash.hide().catch(function () {});
  }

  if (!native() && 'serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function () { /* bez mezipaměti, hra stejně běží */ });
    });
  }

  return { native: native, haptic: haptic, ready: ready };
})();
