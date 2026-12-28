// Semana Blanca y vuelta al cole: elegir dónde estudian los hijos y ver las fechas y qué días sin cole se trabaja.
(function () {
  var sel = document.getElementById('b-donde'); if (!sel) return;
  var D = JSON.parse(document.getElementById('blanca-d').textContent), out = document.getElementById('b-out');
  var p = function (t, c) { var e = document.createElement(c ? 'span' : 'p'); if (c) e.className = c; e.textContent = t; out.appendChild(e); return e; };
  var enlace = function (t, h, c) { var a = document.createElement('a'); a.href = h; a.className = c; a.textContent = t; return a; };
  var ymd = function (s, n) { var d = new Date(Date.parse(s) + (n || 0) * 864e5); return d.toISOString().slice(0, 10).replace(/-/g, ''); };
  // cada aviso del calendario: [desde, hasta, texto]
  var ics = function (x) {
    var avisos = x.v ? [[x.v, x.v, 'Vuelta al cole']] : x.i.map(function (d) { return [d[0], d[1], 'Sin cole: ' + d[2]]; });
    var ahora = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''), t = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Dias en rojo//Semana Blanca//ES', 'CALSCALE:GREGORIAN'];
    avisos.forEach(function (d) { t.push('BEGIN:VEVENT', 'UID:sincole-' + d[0] + '-' + x.id + '@festivospuentes.com', 'DTSTAMP:' + ahora, 'DTSTART;VALUE=DATE:' + ymd(d[0]), 'DTEND;VALUE=DATE:' + ymd(d[1], 1), 'SUMMARY:' + d[2].replace(/([,;\\])/g, '\\$1'), 'TRANSP:TRANSPARENT', 'END:VEVENT'); });
    return t.concat('END:VCALENDAR').join('\r\n') + '\r\n';
  };
  var pinta = function () {
    var x = D[sel.value]; out.textContent = ''; out.hidden = !x; if (!x) return;
    if (x.v) {
      var n = Math.ceil((Date.parse(x.v + 'T00:00:00') - Date.now()) / 864e5);
      p(x.t, 'gr gr-f'); p(n > 1 ? 'Faltan ' + n + ' días.' : n === 1 ? 'Es mañana.' : n === 0 ? 'Es hoy.' : 'Ya han vuelto.');
      if (x.w) p('No hay cole, pero se trabaja: ' + x.w + '.');
      p(x.e);
    } else if (x.m) { p('Aquí cada colegio pone su fecha.'); p(x.m); }
    else if (!x.i) { p('Aquí no hay días sin clase fijados para todos en febrero.'); p('Tu colegio o tu municipio pueden poner alguno, sobre todo en Carnaval. Pregunta en el centro.'); }
    else {
      p(x.n + ' días seguidos', 'gr gr-f'); p(x.t);
      p(x.w ? 'No hay cole, pero se trabaja: ' + x.w + '.' : 'Todos los días sin cole son también festivos.');
    }
    var b = document.createElement('p'); b.className = 'acciones';
    if (x.i || x.v) { var a = enlace('Añadir a mi calendario', URL.createObjectURL(new Blob([ics(x)], { type: 'text/calendar' })), 'boton'); a.download = x.v ? 'vuelta-al-cole.ics' : 'dias-sin-cole-febrero.ics'; b.appendChild(a); b.appendChild(document.createTextNode(' ')); }
    var q = enlace('Calendario del curso en PDF', x.pdf, 'boton boton-2'); q.setAttribute('download', ''); b.appendChild(q); out.appendChild(b);
  };
  sel.addEventListener('change', pinta); pinta();
})();
