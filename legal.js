(function () {
  if (window.top !== window.self) document.documentElement.classList.add('framed');
  var cfg = window.ZLIN_CONFIG || {};
  var publisher = document.getElementById('publisher');
  var contact = document.getElementById('contact');
  if (publisher) {
    var name = String(cfg.publisher || '').trim();
    publisher.textContent = name || 'Doplňte jméno a adresu vydavatele do config.js, pole publisher. Bez toho stránku nezveřejňujte.';
    publisher.classList.toggle('missing', !name);
  }
  if (contact) {
    var mail = String(cfg.contact || '').trim();
    var ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail);
    contact.textContent = '';
    if (ok) {
      var link = document.createElement('a');
      link.href = 'mailto:' + mail;
      link.textContent = mail;
      contact.appendChild(link);
      contact.classList.remove('missing');
    } else {
      contact.textContent = 'Doplňte e-mail vydavatele do config.js, pole contact. Bez toho stránku nezveřejňujte.';
      contact.classList.add('missing');
    }
  }
})();
