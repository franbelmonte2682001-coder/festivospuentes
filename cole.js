// Calendario escolar: los días sin cole que añade cada municipio con sus fiestas locales, y el aviso para el calendario del móvil.
// Entra por la misma puerta que dia.js (app.js llama a window.DiasEmpresa en las páginas con data-empresa).
window.DiasEmpresa = function (H) {
  var caja = document.querySelector('[data-cole]'); if (!caja) return;
  var C = JSON.parse(document.getElementById('cole-d').textContent), out = document.getElementById('cole-res'), bt = document.getElementById('cole-ics'), el = H.el, extra = [], sitio = '';
  var iso = function (x) { return C.y + '-' + x.md; }, dia = function (s) { return Date.parse(s + 'T00:00:00Z') / 864e5; };
  var sinCole = function (s) { var w = new Date(s + 'T00:00:00Z').getUTCDay(); return w === 0 || w === 6 || C.libres.some(function (r) { return s >= r[0] && s <= r[1]; }); };
  var pinta = function (D, l) {
    H.guarda('dr-lugar', l.id); out.textContent = ''; sitio = l.n;
    var ds = H.anioDe(D, H.festivosDe(D, l)), hoy = new Date(), h = hoy.getFullYear() + '-' + ('0' + (hoy.getMonth() + 1)).slice(-2) + '-' + ('0' + hoy.getDate()).slice(-2);
    var mios = ds.filter(function (x) { return x.f && iso(x) <= C.fin && !sinCole(iso(x)); }); extra = mios.map(function (x) { return [iso(x), iso(x), 'Fiesta en ' + l.n]; });
    var libre = function (i) { var x = ds[i]; return !!x && iso(x) <= C.fin && (sinCole(iso(x)) || mios.indexOf(x) >= 0); };
    var cab = el('p', null, 'mi-donde'); cab.appendChild(el('strong', l.n)); out.appendChild(cab);
    if (!mios.length) out.appendChild(el('p', 'Sus fiestas locales no quitan ningún día de clase de enero a junio.'));
    mios.forEach(function (x) {
      var a = x.i, b = x.i; while (libre(a - 1)) a--; while (libre(b + 1)) b++;
      out.appendChild(el('p', (iso(x) < h ? 'No hubo' : 'No hay') + ' clase el ' + H.largo(x) + (b - a > 1 ? ': ' + (b - a + 1) + ' días seguidos.' : '.')));
    });
    var e = el('a', 'Festivos de ' + l.n); e.href = l.u; var p = el('p'); p.appendChild(e); out.appendChild(p);
  };
  // avisos del calendario: los días sin clase de la comunidad, los del municipio elegido y el último día
  bt.addEventListener('click', function () {
    var ymd = function (s, n) { return new Date((dia(s) + (n || 0)) * 864e5).toISOString().slice(0, 10).replace(/-/g, ''); };
    var t = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Dias en rojo//Sin cole//ES', 'CALSCALE:GREGORIAN'], ya = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
    C.dias.concat(extra).concat(C.ult ? [[C.fin, C.fin, 'Último día de clase']] : []).forEach(function (d, k) {
      t.push('BEGIN:VEVENT', 'UID:cole-' + d[0] + '-' + k + '-' + C.id + '@festivospuentes.com', 'DTSTAMP:' + ya, 'DTSTART;VALUE=DATE:' + ymd(d[0]), 'DTEND;VALUE=DATE:' + ymd(d[1], 1), 'SUMMARY:' + (d[2] === 'Último día de clase' ? d[2] : 'Sin cole: ' + d[2]).replace(/([,;\\])/g, '\\$1'), 'TRANSP:TRANSPARENT', 'END:VEVENT');
    });
    H.baja(new Blob([t.concat('END:VCALENDAR').join('\r\n') + '\r\n'], { type: 'text/calendar' }), 'dias-sin-cole-' + H.slug(sitio || C.n) + '.ics');
  });
  var box = caja.querySelector('[data-busca]'); if (!box) return;
  var hecho = false, prepara = function (ya) {
    if (hecho) return; hecho = true;
    H.cargar(caja.getAttribute('data-src')).then(function (D) {
      var vale = function (l) { return l.c === C.c && l.p && (!C.solo || C.solo.indexOf(l.id) >= 0); };
      H.buscador(box, { l: D.l.filter(vale), orden: D.orden }, function (l) { pinta(D, l); });
      if (ya && D.porId[ya] && vale(D.porId[ya])) pinta(D, D.porId[ya]);
    }).catch(function () { hecho = false; out.textContent = 'No se han podido cargar los municipios. Recarga la página.'; });
  };
  var g = H.lee('dr-lugar'); if (g && g.indexOf(C.pre + '-') === 0) prepara(g);
  box.querySelector('input').addEventListener('focus', function () { prepara(); });
};
