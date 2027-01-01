// «¿Es festivo en tu municipio?» de las páginas de un día suelto y de Carnaval.
// app.js llama a window.DiasEmpresa con sus herramientas en las páginas que llevan data-empresa: aquí se usa esa misma
// puerta para no tocar app.js (cambiarlo cambia todas las páginas). Esta página nunca carga empresa.js.
window.DiasEmpresa = function (H) {
  var caja = document.querySelector('[data-dias]'); if (!caja) return;
  var out = document.getElementById('dia-res'), mds = caja.getAttribute('data-dias').split(','), el = H.el;
  H.cargar(caja.getAttribute('data-src')).then(function (D) {
    var pinta = function (l) {
      H.guarda('dr-lugar', l.id); out.textContent = '';
      var ds = H.anioDe(D, H.festivosDe(D, l)), libre = function (i) { var x = ds[i]; return !!x && (!!x.f || x.w === 0 || x.w === 6); };
      var p = function (t, c) { out.appendChild(el('p', t, c)); };
      var cab = el('p', null, 'mi-donde'); cab.appendChild(el('strong', l.n)); if (l.c) cab.appendChild(document.createTextNode(' · ' + l.c)); out.appendChild(cab);
      var mios = ds.filter(function (x) { return mds.indexOf(x.md) >= 0; }), si = mios.filter(function (x) { return x.f; });
      if (si.length) {
        si.forEach(function (x) { p('Sí, el ' + H.largo(x) + ' es festivo: ' + x.f + '.', 'hoy-si'); });
        // descanso: los días libres seguidos y el hueco más corto (uno o dos días) que lo une con otro tramo libre
        var a = si[0].i, b = a; while (libre(a - 1)) a--; while (libre(b + 1)) b++;
        var mejor = null, mira = function (x, y, pide) { if (!mejor || pide.length < mejor.p.length || (pide.length === mejor.p.length && y - x > mejor.y - mejor.x)) mejor = { x: x, y: y, p: pide }; };
        for (var n = 1; n <= 2; n++) {
          if (libre(a - n - 1) && a - n >= 0) { var x0 = a - n - 1; while (libre(x0 - 1)) x0--; mira(x0, b, ds.slice(a - n, a)); }
          if (libre(b + n + 1)) { var y0 = b + n + 1; while (libre(y0 + 1)) y0++; mira(a, y0, ds.slice(b + 1, b + n + 1)); }
        }
        var tramo = function (x, y) { return 'del ' + (ds[x].m === ds[y].m ? H.DIAS[ds[x].w] + ' ' + ds[x].d : H.largo(ds[x])) + ' al ' + H.largo(ds[y]); };
        if (b - a > 1) p('Son ' + (b - a + 1) + ' días seguidos sin pedir nada, ' + tramo(a, b) + '.');
        if (mejor) p('Si pides ' + H.lista(mejor.p.map(function (q) { return 'el ' + H.largo(q); })) + ', descansas ' + (mejor.y - mejor.x + 1) + ' días seguidos, ' + tramo(mejor.x, mejor.y) + '.');
      } else {
        p(mios.length > 1 ? 'No, aquí ninguno de esos días es festivo.' : 'No, aquí el ' + H.largo(mios[0]) + ' no es festivo.', 'hoy-no');
        var loc = l.c && l.p ? ds.filter(function (x) { return l.f[x.md]; }) : [];
        if (loc.length) p('Sus fiestas locales: ' + H.lista(loc.map(function (x) { return 'el ' + H.largo(x); })) + '.');
        else if (!l.c) p('Mira también tu municipio: puede tenerlo como fiesta local.');
      }
      var e = el('a', 'Ver su calendario', 'boton'); e.href = l.u; var pe = el('p', null, 'acciones'); pe.appendChild(e); out.appendChild(pe);
    };
    H.buscador(caja.querySelector('[data-busca]'), D, pinta);
    var g = H.lee('dr-lugar'); if (g && D.porId[g]) pinta(D.porId[g]);
  }).catch(function () { out.textContent = 'No se han podido cargar los festivos. Recarga la página.'; });
};
