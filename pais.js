// Calculadora de días hábiles de las páginas de cada país. Los festivos van dentro de la página.
(function () {
  var form = document.querySelector('[data-pais]'); if (!form) return;
  var D = JSON.parse(document.getElementById('pais-d').textContent), DIA = 864e5;
  var id = function (x) { return document.getElementById(x); }, ini = id('h-ini'), fin = id('h-fin'), num = id('h-n'), sab = id('h-sab'), out = id('h-out');
  var DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'], MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var parse = function (v) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN; };
  var md = function (t) { return new Date(t).toISOString().slice(5, 10); }, anio = function (t) { return new Date(t).getUTCFullYear(); };
  var largo = function (t) { var d = new Date(t); return DIAS[d.getUTCDay()] + ' ' + d.getUTCDate() + ' de ' + MESES[d.getUTCMonth()]; };
  var modo = function () { return form.querySelector('input[name="h-modo"]:checked').value; };
  var habil = function (t) { var w = new Date(t).getUTCDay(); return w !== 0 && (w !== 6 || sab.checked) && !D.f[md(t)]; };
  var p = function (t, c) { var e = document.createElement(c ? 'span' : 'p'); if (c) e.className = c; e.textContent = t; out.appendChild(e); };
  var calc = function () {
    var suma = modo() === 'suma', a = parse(ini.value), t, n = 0, fs = [];
    id('h-p-fin').hidden = suma; id('h-p-n').hidden = !suma; out.textContent = '';
    if (isNaN(a) || anio(a) !== D.y) { p('Elige una fecha de ' + D.y + '.'); return; }
    var pasa = function (x) { var w = new Date(x).getUTCDay(); if (D.f[md(x)] && w !== 0 && (w !== 6 || sab.checked)) fs.push(largo(x) + ' (' + D.f[md(x)] + ')'); };
    if (suma) {
      var k = Math.floor(+num.value); if (!(k >= 1 && k <= 250)) { p('Escribe un número de días del 1 al 250.'); return; }
      for (t = a; n < k;) { t += DIA; if (anio(t) !== D.y) { p('Se pasa de ' + D.y + ': los ' + D.p + ' del año siguiente todavía no están aquí.'); return; } if (habil(t)) n++; else pasa(t); }
      var r = largo(t); p(r.charAt(0).toUpperCase() + r.slice(1), 'gr gr-f'); p('Es el día hábil número ' + k + ', contando desde el siguiente al ' + largo(a) + '.');
    } else {
      var z = parse(fin.value);
      if (isNaN(z) || anio(z) !== D.y) { p('Elige dos fechas de ' + D.y + '.'); return; }
      if (z < a) { p('La fecha final es anterior a la inicial.'); return; }
      for (t = a; t <= z; t += DIA) if (habil(t)) n++; else pasa(t);
      p(String(n), 'gr'); p((n === 1 ? 'día hábil' : 'días hábiles') + ', contando el primero y el último.');
    }
    if (fs.length) p('No cuentan: ' + fs.join(', ') + '.');
  };
  form.addEventListener('input', calc); form.addEventListener('change', calc); form.addEventListener('submit', function (e) { e.preventDefault(); }); calc();
})();
