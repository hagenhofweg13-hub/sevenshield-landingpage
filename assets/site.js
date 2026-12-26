// Gemeinsames Skript aller Produktseiten.

// Beim Öffnen per Doppelklick (file://) die Verweise auf lokale Dateien umbiegen.
// Auf dem Server passiert hier nichts.
(function () {
  if (location.protocol !== 'file:') return;
  var root = document.querySelector('script[data-root]').getAttribute('data-root');
  document.querySelectorAll('a[href]').forEach(function (a) {
    var h = a.getAttribute('href').replace(/^https:\/\/sevenshield\.de\//, '/');
    if (h.charAt(0) !== '/') return;
    var p = h.split('#'), path = p[0].slice(1);
    if (path === '' || path.slice(-1) === '/') path += 'index.html';
    a.setAttribute('href', root + path + (p[1] ? '#' + p[1] : ''));
  });
})();

// Bühne: Schnitt mit Maus, Finger oder Pfeiltasten verschieben.
(function () {
  var stage = document.querySelector('.stage');
  if (!stage) return;
  var input = stage.querySelector('input');
  var code = stage.querySelector('.st-code');

  if (code) {
    // Zufallszeichen als Darstellung, keine echte Verschlüsselung.
    var hex = code.getAttribute('data-kind') === 'hex';
    var abc = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
    var bytes = crypto.getRandomValues(new Uint8Array(1500)), out = '';
    for (var i = 0; i < bytes.length; i++) {
      out += hex ? (bytes[i] < 16 ? '0' : '') + bytes[i].toString(16).toUpperCase() + ' ' : abc[bytes[i] % 64];
    }
    code.textContent = out;
  }

  // An den Rändern läuft der Schnitt weiter hinaus, damit eine Seite ganz frei wird.
  function show(v) {
    var x = v < 12 ? 12 - (12 - v) * 4.75 : v > 88 ? 88 + (v - 88) * 4.75 : v;
    stage.style.setProperty('--p', x);
  }
  var running = false;
  input.addEventListener('input', function () { running = false; show(+input.value); });
  input.addEventListener('pointerdown', function () { running = false; });

  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  // Einmaliger Lauf, sobald die Vorführung im Bild ist.
  var end = +input.value, t0 = null;
  running = true;
  show(100);
  function step(t) {
    if (!running) return;
    if (t0 === null) t0 = t;
    var k = Math.min(1, Math.max(0, (t - t0 - 300) / 1500));
    show(100 + (end - 100) * (1 - Math.pow(1 - k, 3)));
    if (k < 1) requestAnimationFrame(step); else running = false;
  }
  var seen = new IntersectionObserver(function (e) {
    if (!e[0].isIntersecting) return;
    seen.disconnect();
    requestAnimationFrame(step);
  }, { threshold: .4 });
  seen.observe(stage);
})();

// Verkaufsstart von SevenShield. Das Datum steht nur hier (Format JJJJ-MM-TT,
// umgeschaltet wird um Mitternacht deutscher Zeit). Ab dann erscheinen alle
// Elemente mit data-from-launch, die mit data-until-launch verschwinden.
// Lokale Vorschau: index.html?heute=2027-01-19 (wirkt nur bei file://).
(function () {
  var LAUNCH = '2027-01-18';
  function midnight(s) {
    var p = s.split('-'), m = +p[1], offset = (m >= 4 && m <= 10) ? 2 : 1;
    return Date.UTC(+p[0], m - 1, +p[2], -offset);
  }
  var now = Date.now();
  var test = location.protocol === 'file:' && /[?&]heute=(\d{4}-\d\d-\d\d)/.exec(location.search);
  if (test) now = midnight(test[1]);
  var left = midnight(LAUNCH) - now;
  var days = Math.ceil(left / 86400000);

  if (left <= 0) {
    document.querySelectorAll('[data-until-launch]').forEach(function (e) { e.hidden = true; });
    document.querySelectorAll('[data-from-launch]').forEach(function (e) { e.hidden = false; });
  }
  // Countdown: große Zahl mit Text daneben, ab dem Starttag nur noch Text.
  var el = document.getElementById('launch');
  if (!el) return;
  if (days < 1) {
    el.textContent = el.getAttribute(days === 0 ? 'data-today' : 'data-now');
    if (days === 0) el.className = 'eyebrow launch-day';
    return;
  }
  function part(tag, text) {
    var n = document.createElement(tag);
    n.textContent = text;
    return n;
  }
  var label = part('span', el.getAttribute(days === 1 ? 'data-one' : 'data-many') + ' ');
  label.appendChild(part('small', el.getAttribute('data-date')));
  el.textContent = '';
  el.className = 'countdown';
  el.append(part('b', days), ' ', label);
})();

// PDF-Links laden herunter, auch in Safari, das "download" oft ignoriert.
document.querySelectorAll('[data-force-download]').forEach(function (link) {
  link.addEventListener('click', function (event) {
    if (location.protocol === 'file:') return;
    event.preventDefault();
    var url = link.getAttribute('href');
    fetch(url).then(function (r) {
      if (!r.ok) throw new Error('Download fehlgeschlagen');
      return r.blob();
    }).then(function (blob) {
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = link.getAttribute('download') || url.split('/').pop();
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    }).catch(function () { location.href = url; });
  });
});
