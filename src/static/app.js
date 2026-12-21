(function () {
  'use strict';
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];

  // Próximo festivo
  var fx = document.getElementById('fx'), prox = document.getElementById('prox');
  if (fx && prox) {
    try {
      var L = JSON.parse(fx.textContent), n = new Date(), hoy = Date.UTC(n.getFullYear(), n.getMonth(), n.getDate());
      for (var i = 0; i < L.length; i++) {
        var p = L[i][0].split('-'), d = Date.UTC(+p[0], +p[1] - 1, +p[2]), f = Math.round((d - hoy) / 864e5);
        if (f < 0) continue;
        prox.textContent = f === 0 ? 'Hoy es festivo: ' + L[i][1] + '.'
          : 'Próximo festivo: ' + L[i][2] + ', ' + L[i][1] + '. ' + (f === 1 ? 'Falta 1 día.' : 'Faltan ' + f + ' días.');
        prox.hidden = false;
        break;
      }
    } catch (e) { /* sin aviso */ }
  }

  // Selector de comunidad
  var ir = document.querySelector('[data-ir]');
  if (ir) ir.addEventListener('change', function () { if (ir.value) location.href = ir.value; });

  // Imprimir
  var bi = document.querySelectorAll('[data-imprimir]');
  for (var b = 0; b < bi.length; b++) bi[b].addEventListener('click', function () { window.print(); });

  // Calculadora de días laborables
  var cd = document.getElementById('calc-datos'), form = document.querySelector('[data-calc]');
  if (cd && form) {
    var D = JSON.parse(cd.textContent), ter = document.getElementById('c-ter'), ini = document.getElementById('c-ini'),
      fin = document.getElementById('c-fin'), sab = document.getElementById('c-sab'), out = document.getElementById('c-out');
    var el = function (tag, txt, cls) { var x = document.createElement(tag); if (txt != null) x.textContent = txt; if (cls) x.className = cls; return x; };
    var parse = function (v) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN; };
    var calc = function () {
      out.textContent = '';
      var a = parse(ini.value), z = parse(fin.value), lugar = null;
      for (var i = 0; i < D.l.length; i++) if (D.l[i].id === ter.value) lugar = D.l[i];
      if (lugar && lugar.p) {
        var f0 = {}, k0;
        for (var j = 0; j < D.l.length; j++) if (D.l[j].id === lugar.p) for (k0 in D.l[j].f) f0[k0] = D.l[j].f[k0];
        for (k0 in lugar.f) f0[k0] = lugar.f[k0];
        lugar = { id: lugar.id, f: f0 };
      }
      if (!lugar || isNaN(a) || isNaN(z)) { out.appendChild(el('p', 'Elige las dos fechas.')); return; }
      if (new Date(a).getUTCFullYear() !== D.y || new Date(z).getUTCFullYear() !== D.y) { out.appendChild(el('p', 'Las dos fechas tienen que ser de ' + D.y + '.')); return; }
      if (z < a) { out.appendChild(el('p', 'La fecha final es anterior a la inicial. Cámbialas de orden.')); return; }
      var lab = 0, nat = 0, finde = 0, fest = [];
      for (var t = a; t <= z; t += 864e5) {
        var d = new Date(t), w = d.getUTCDay(), md = ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2), f = lugar.f[md];
        nat++;
        var descanso = w === 0 || (w === 6 && !sab.checked);
        if (f) fest.push(DIAS[w] + ' ' + d.getUTCDate() + ' de ' + MESES[d.getUTCMonth()] + ': ' + f);
        if (descanso) finde++;
        if (!f && !descanso) lab++;
      }
      out.appendChild(el('span', String(lab), 'gr'));
      out.appendChild(el('p', (lab === 1 ? 'día laborable' : 'días laborables') + ' en ' + nat + (nat === 1 ? ' día natural' : ' días naturales') + ', contando ' + finde + (sab.checked ? ' domingos' : ' sábados y domingos') + ' y ' + fest.length + (fest.length === 1 ? ' festivo.' : ' festivos.')));
      if (fest.length) { var ul = el('ul'); for (var k = 0; k < fest.length; k++) ul.appendChild(el('li', fest[k].charAt(0).toUpperCase() + fest[k].slice(1))); out.appendChild(ul); }
    };
    [ter, ini, fin, sab].forEach(function (x) { x.addEventListener('input', calc); x.addEventListener('change', calc); });
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    calc();
  }
})();
