// Semana Blanca: elegir dónde estudian los hijos y ver qué días no hay clase y cuáles de ellos se trabaja.
(function () {
  var sel = document.getElementById('b-donde'); if (!sel) return;
  var D = JSON.parse(document.getElementById('blanca-d').textContent), out = document.getElementById('b-out');
  var p = function (t, c) { var e = document.createElement(c ? 'span' : 'p'); if (c) e.className = c; e.textContent = t; out.appendChild(e); return e; };
  var enlace = function (t, h, c) { var a = document.createElement('a'); a.href = h; a.className = c; a.textContent = t; return a; };
  var ymd = function (s, n) { var d = new Date(Date.parse(s) + (n || 0) * 864e5); return d.toISOString().slice(0, 10).replace(/-/g, ''); };
  var ics = function (x) {
    var ahora = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, ''), t = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Dias en rojo//Semana Blanca//ES', 'CALSCALE:GREGORIAN'];
    x.i.forEach(function (d) { t.push('BEGIN:VEVENT', 'UID:sincole-' + d[0] + '-' + x.id + '@festivospuentes.com', 'DTSTAMP:' + ahora, 'DTSTART;VALUE=DATE:' + ymd(d[0]), 'DTEND;VALUE=DATE:' + ymd(d[1], 1), 'SUMMARY:' + ('Sin cole: ' + d[2]).replace(/([,;\\])/g, '\\$1'), 'TRANSP:TRANSPARENT', 'END:VEVENT'); });
    return t.concat('END:VCALENDAR').join('\r\n') + '\r\n';
  };
  var pinta = function () {
    var x = D[sel.value]; out.textContent = ''; out.hidden = !x; if (!x) return;
    if (!x.i) { p('Aquí no hay días sin clase fijados para todos en febrero.'); p('Tu colegio o tu municipio pueden poner alguno, sobre todo en Carnaval. Pregunta en el centro.'); }
    else {
      p(x.n + ' días seguidos', 'gr gr-f'); p(x.t);
      p(x.w ? 'No hay cole, pero se trabaja: ' + x.w + '.' : 'Todos los días sin cole son también festivos.');
    }
    var b = document.createElement('p'); b.className = 'acciones';
    if (x.i) { var a = enlace('Añadir a mi calendario', URL.createObjectURL(new Blob([ics(x)], { type: 'text/calendar' })), 'boton'); a.download = 'dias-sin-cole-febrero.ics'; b.appendChild(a); b.appendChild(document.createTextNode(' ')); }
    var q = enlace('Calendario del curso en PDF', x.pdf, 'boton boton-2'); q.setAttribute('download', ''); b.appendChild(q); out.appendChild(b);
  };
  sel.addEventListener('change', pinta); pinta();
})();
