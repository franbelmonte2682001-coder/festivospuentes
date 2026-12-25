// Calendario laboral de empresa: se elige el municipio, se rellena y se imprime o se guarda en PDF.
// Todo pasa en el navegador: el nombre, el logotipo y los cierres no se envían a ningún sitio.
// app.js llama a DiasEmpresa(H) con sus utilidades (datos, buscador, fechas y el dibujante de PDF).
window.DiasEmpresa = function (H) {
  'use strict';
  var raiz = document.querySelector('[data-empresa]'), el = H.el, $ = function (id) { return document.getElementById(id); };
  var SIGNO = { c: 'Cerrado', r: 'Jornada reducida', l: 'Fiesta local' }, D = null, dias = [], ini = { t: [1, 2, 3, 4, 5] };
  var st = (function () { try { return JSON.parse(H.lee('dr-empresa')) || {}; } catch (e) { return {}; } })();
  st = { l: st.l || null, n: st.n || '', c: st.c || '', h: st.h || '', t: Array.isArray(st.t) ? st.t : ini.t.slice(), x: st.x || {}, j: st.j || '', k: st.k || '', g: st.g || null };
  var guardar = function () { H.guarda('dr-empresa', JSON.stringify(st)); };

  // ---------- cuentas ----------
  function lugar() { return st.l && D.porId[st.l] || null; }
  function comunes() { // sin municipio elegido, solo lo que es fiesta en toda España
    var bs = D.l.filter(function (l) { return !l.p; }), f = {};
    Object.keys(bs[0].f).forEach(function (md) { if (bs.every(function (b) { return b.f[md]; })) f[md] = bs[0].f[md]; });
    return f;
  }
  function calcula() {
    var l = lugar(); dias = H.anioDe(D, l ? H.festivosDe(D, l) : comunes());
    dias.forEach(function (x) {
      x.loc = !!(l && l.p && l.f[x.md]); x.tr = st.t.indexOf(x.w) >= 0; x.s = '';
      var m = st.x[x.md];
      if (x.f || !m) return;
      if (m === 'l') { x.f = 'Fiesta local'; x.loc = true; } else if (x.tr) x.s = m;
    });
  }
  var falta = function () { var l = lugar(); return !l || !l.p; }; // faltan las 2 fiestas del municipio
  function tramos(s) { // días marcados, juntando los que solo separa un día que no se trabaja
    var g = [], a = null;
    dias.forEach(function (x) {
      if (x.s === s) { if (a) a.b = x.i; else g.push(a = { a: x.i, b: x.i }); } else if (x.tr && !x.f) a = null;
    });
    return g.map(function (y) {
      var p = dias[y.a], q = dias[y.b];
      return y.a === y.b ? H.largo(p) : p.m === q.m ? 'del ' + p.d + ' al ' + q.d + ' de ' + H.MESES[p.m] : 'del ' + p.d + ' de ' + H.MESES[p.m] + ' al ' + q.d + ' de ' + H.MESES[q.m];
    });
  }
  var num = function (v) { var n = parseFloat(String(v).replace(',', '.')); return n > 0 && n <= 24 ? n : 0; };
  var miles = function (n) { return String(Math.round(n * 100) / 100).replace('.', ',').replace(/^(\d+)(\d{3})(?=,|$)/, '$1.$2'); };

  // ---------- la hoja ----------
  var hoja = $('em-hoja'), modo = function () { return raiz.querySelector('input[name=em-m]:checked').value; };
  function mes(m) {
    var t = el('table', null, 'mes em-mes'), tr = el('tr'), th = el('thead'), tb = el('tbody'); t.appendChild(el('caption', H.cap(H.MESES[m])));
    ['L', 'M', 'X', 'J', 'V', 'S', 'D'].forEach(function (x, k) { var h = el('th', x); h.scope = 'col'; if (k > 4) h.className = 'w'; tr.appendChild(h); });
    th.appendChild(tr); t.appendChild(th); tr = el('tr');
    var ds = dias.filter(function (x) { return x.m === m; }), col = (ds[0].w + 6) % 7;
    for (var k = 0; k < col; k++) tr.appendChild(el('td'));
    ds.forEach(function (x) {
      if (col === 7) { tb.appendChild(tr); tr = el('tr'); col = 0; }
      var td = el('td'), fijo = x.f && st.x[x.md] !== 'l';
      if (fijo) { td.textContent = x.d; td.title = x.f; } else {
        var b = el('button', String(x.d)); b.type = 'button'; b.setAttribute('data-md', x.md);
        b.setAttribute('aria-label', H.cap(H.largo(x)) + ': ' + (x.f ? 'fiesta local' : x.s ? SIGNO[x.s].toLowerCase() : x.tr ? 'se trabaja' : 'no se trabaja')); td.appendChild(b);
      }
      td.className = x.f ? 'f' + (x.loc ? ' fl' : '') : x.s ? 'em-' + x.s : x.tr ? '' : 'em-no';
      tr.appendChild(td); col++;
    });
    while (col++ < 7) tr.appendChild(el('td'));
    tb.appendChild(tr); t.appendChild(tb); return t;
  }
  var donde = function () { var l = lugar(); return l ? H.nombreDe(l) : 'Elige tu municipio'; };
  var listaFest = function () { return dias.filter(function (x) { return x.f; }); };
  var corto = function (x) { return H.cap(H.DIAS[x.w].slice(0, 3)) + ' ' + x.d + ' ' + H.MESES[x.m].slice(0, 3); };
  function bloque(t, ls, c) {
    var d = el('div', null, c), u = el('ul'); d.appendChild(el('p', t, 'em-t'));
    ls.forEach(function (x) { var li = el('li'); if (x.length === 2 && typeof x !== 'string') { li.appendChild(el('b', x[0])); li.appendChild(document.createTextNode(' ' + x[1])); } else li.textContent = x; u.appendChild(li); });
    d.appendChild(u); return d;
  }
  var horario = function () { return st.h.split('\n').map(function (s) { return s.trim(); }).filter(Boolean).slice(0, 8); };
  function marcas() { // cierres y jornada reducida, para la lista de abajo
    var r = [];
    ['c', 'r'].forEach(function (s) { var t = tramos(s); if (t.length) r.push([SIGNO[s] + ':', H.lista(t) + '.']); });
    return r;
  }
  function pinta() {
    calcula(); guardar(); hoja.textContent = '';
    var cab = el('div', null, 'em-cab');
    if (st.g) { var im = el('img'); im.src = st.g.u; im.alt = ''; im.width = st.g.w; im.height = st.g.h; cab.appendChild(im); }
    var tit = el('div'); tit.appendChild(el('p', st.n || 'Nombre de la empresa', 'em-n' + (st.n ? '' : ' em-vacio')));
    tit.appendChild(el('p', (st.c ? st.c + '. ' : '') + donde(), 'em-d')); cab.appendChild(tit);
    cab.appendChild(el('p', 'Calendario laboral ' + D.y, 'em-a')); hoja.appendChild(cab);
    var ms = el('div', null, 'meses'); for (var m = 0; m < 12; m++) ms.appendChild(mes(m)); hoja.appendChild(ms);
    var ley = el('ul', null, 'leyenda');
    [['f', 'Festivo', true], ['f fl', 'Fiesta local', dias.some(function (x) { return x.loc; })], ['em-c', 'Cerrado', tramos('c').length], ['em-r', 'Jornada reducida', tramos('r').length], ['em-no', 'No se trabaja', true]].forEach(function (x) {
      if (!x[2]) return; var li = el('li'); li.appendChild(el('span', '1', 'k ' + x[0])); li.appendChild(document.createTextNode(' ' + x[1])); ley.appendChild(li);
    });
    hoja.appendChild(ley);
    var pie = el('div', null, 'em-pie');
    pie.appendChild(bloque('Festivos', listaFest().map(function (x) { return [corto(x), x.f]; }), 'em-fs'));
    if (marcas().length) pie.appendChild(bloque('Cierres y horario especial', marcas()));
    if (horario().length) pie.appendChild(bloque('Horario', horario()));
    hoja.appendChild(pie); hoja.appendChild(el('p', 'Firma y sello de la empresa', 'em-firma'));

    var tr = dias.filter(function (x) { return x.tr && !x.f && x.s !== 'c'; }), red = tr.filter(function (x) { return x.s === 'r'; }).length, j = num(st.j), k = num(st.k), r = $('em-res');
    r.textContent = ''; r.appendChild(el('b', tr.length + ' días de trabajo'));
    if (j) r.appendChild(el('b', ' y ' + miles((tr.length - red) * j + red * (k || j)) + ' horas'));
    r.appendChild(document.createTextNode(' en el año, sin quitar las vacaciones de cada persona.' + (j && red && !k ? ' Faltan las horas de la jornada reducida.' : '')));
    $('em-elegido').textContent = lugar() ? donde() : ''; $('em-falta').hidden = !falta() || !lugar(); $('em-ml').hidden = !falta() && !Object.keys(st.x).some(function (y) { return st.x[y] === 'l'; });
    $('em-kc').hidden = !red;
    raiz.classList.toggle('em-sin', !lugar());
  }

  // ---------- PDF ----------
  function pdf() {
    var P = H.pdf(), M = 32, W = 842, y = 548, x0 = M, C = P.C, l = lugar();
    if (st.g) { var e = Math.min(130 / st.g.w, 44 / st.g.h), iw = st.g.w * e, ih = st.g.h * e; P.imagen(st.g.u, st.g.w, st.g.h, M, 561 - ih, iw, ih); x0 += iw + 14; }
    var anio = 'Calendario laboral ' + D.y, tam = 22, libre = W - M - x0 - P.ancho(anio, 16, true) - 20, nom = st.n || anio;
    while (P.ancho(nom, tam, true) > libre && tam > 9) tam--;
    P.txt(nom, x0, y - 4, tam, C.TINTA, true); if (st.n) P.txt(anio, W - M, y - 4, 16, C.ROJO, true, 'd');
    P.txt(P.corta((st.c ? st.c + '. ' : '') + donde(), W - M - x0, 10), x0, y - 20, 10, C.GRIS);
    y -= 32; P.caja(M, y, W - 2 * M, 1.6, C.TINTA); y -= 19;
    var cw = 16.8, ch = 19, paso = (W - 2 * M - 42 * cw) / 5 + 7 * cw, alto = 164;
    for (var m = 0; m < 12; m++) {
      var mx = M + (m % 6) * paso, my = y - Math.floor(m / 6) * alto, fila = 0;
      P.txt(H.cap(H.MESES[m]), mx + 3, my, 12, C.TINTA, true);
      'LMXJVSD'.split('').forEach(function (s, j) { P.txt(s, mx + (j + .5) * cw, my - 14, 7, j === 6 ? C.ROJO : C.GRIS, false, 'c'); });
      dias.forEach(function (x) {
        if (x.m !== m) return;
        var j = (x.w + 6) % 7; if (j === 0 && x.d > 1) fila++;
        var cx = mx + j * cw, cy = my - 31 - fila * ch;
        if (x.f) P.caja(cx + .8, cy - 5.2, cw - 1.6, ch - 2.4, C.ROJO, x.loc);
        else if (x.s === 'c') P.caja(cx + .8, cy - 5.2, cw - 1.6, ch - 2.4, '.8 .78 .75');
        else if (x.s === 'r') P.caja(cx + 2, cy - 4.6, cw - 4, 1.8, C.BOLI);
        P.txt(String(x.d), cx + cw / 2, cy, 10.5, x.f ? (x.loc ? C.ROJO : '1 1 1') : x.s === 'c' ? C.TINTA : x.s === 'r' ? C.BOLI : x.tr ? C.TINTA : '.62 .59 .57', !!(x.f || x.s), 'c');
      });
    }
    y -= 2 * alto - 4; P.caja(M, y, W - 2 * M, .6, C.GRIS); y -= 14;
    // abajo: festivos en dos columnas, cierres y horario
    var fs = listaFest(), n = Math.ceil(fs.length / 2), a = 185, pie = 36;
    P.txt('Festivos', M, y, 10, C.TINTA, true);
    fs.forEach(function (x, i) { var X = M + Math.floor(i / n) * a, Y = y - 13 - (i % n) * 11.4; P.txt(corto(x), X, Y, 8.5, x.loc ? C.ROJO : C.TINTA, true); P.txt(P.corta(x.f, a - 62, 8.5), X + 54, Y, 8.5); });
    var X2 = M + 2 * a + 10, w2 = 205, ls = [], cabe = Math.floor((y - 13 - pie) / 11.4);
    marcas().forEach(function (z) { P.parte((z[0] ? z[0] + ' ' : '') + z[1], w2, 8.5).forEach(function (q, i) { ls.push([q, z[0] && !i ? z[0] : '']); }); });
    if (ls.length) P.txt('Cierres y horario especial', X2, y, 10, C.TINTA, true);
    if (ls.length > cabe) { ls = ls.slice(0, cabe - 1); ls.push(['Y más días, marcados arriba.', '']); }
    ls.forEach(function (z, i) { var Y = y - 13 - i * 11.4; if (z[1]) { P.txt(z[1], X2, Y, 8.5, C.TINTA, true); P.txt(z[0].slice(z[1].length + 1), X2 + P.ancho(z[1] + ' ', 8.5, true), Y, 8.5); } else P.txt(z[0], X2, Y, 8.5); });
    var X3 = ls.length ? X2 + w2 + 12 : X2, hs = []; horario().forEach(function (s) { hs = hs.concat(P.parte(s, W - M - X3, 8.5)); });
    if (hs.length) { P.txt('Horario', X3, y, 10, C.TINTA, true); hs.slice(0, cabe).forEach(function (s, i) { P.txt(s, X3, y - 13 - i * 11.4, 8.5); }); }
    P.txt('Firma y sello', W - M - 150, pie + 4, 8, C.GRIS); P.caja(W - M - 150, pie, 150, .6, C.GRIS);
    var lx = M, lg = function (t, f) { f(lx, 22); P.txt(t, lx + 13, 24, 8, C.GRIS); lx += 13 + P.ancho(t, 8) + 14; };
    lg('Festivo', function (x, Y) { P.caja(x, Y, 9, 9, C.ROJO); });
    if (fs.some(function (x) { return x.loc; })) lg('Fiesta local', function (x, Y) { P.caja(x, Y, 9, 9, C.ROJO, true); });
    if (tramos('c').length) lg('Cerrado', function (x, Y) { P.caja(x, Y, 9, 9, '.8 .78 .75'); });
    if (tramos('r').length) lg('Jornada reducida', function (x, Y) { P.caja(x, Y + 1, 9, 1.8, C.BOLI); });
    P.txt('Hecho en festivospuentes.com', W - M, 24, 8, C.GRIS, false, 'd');
    return P.fin(anio + (st.n ? ' - ' + st.n : '') + (l ? ' - ' + l.n : ''));
  }

  // ---------- formulario ----------
  function logotipo(f) {
    var im = new Image(), u = URL.createObjectURL(f), av = $('em-logo-av');
    im.onerror = function () { URL.revokeObjectURL(u); av.textContent = 'No se puede leer esa imagen. Prueba con un JPG o un PNG.'; };
    im.onload = function () {
      var w = im.naturalWidth || 300, h = im.naturalHeight || 100, e = Math.min(1, 480 / w, 200 / h), c = document.createElement('canvas'), g = c.getContext('2d');
      c.width = Math.max(1, Math.round(w * e)); c.height = Math.max(1, Math.round(h * e)); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height);
      URL.revokeObjectURL(u); av.textContent = ''; st.g = { u: c.toDataURL('image/jpeg', .9), w: c.width, h: c.height }; $('em-logo-q').hidden = false; pinta();
    };
    im.src = u;
  }
  function rellena() {
    [['em-n', 'n'], ['em-c', 'c'], ['em-h', 'h'], ['em-j', 'j'], ['em-k', 'k']].forEach(function (x) { $(x[0]).value = st[x[1]]; });
    [].forEach.call(raiz.querySelectorAll('input[name=em-t]'), function (c) { c.checked = st.t.indexOf(+c.value) >= 0; }); $('em-logo-q').hidden = !st.g;
  }
  function marca(md, s) { if (st.x[md] === s) delete st.x[md]; else st.x[md] = s; }

  H.cargar(raiz.getAttribute('data-src')).then(function (datos) {
    D = datos;
    var h = decodeURIComponent(location.hash.slice(1)); if (D.porId[h]) st.l = h; else if (!st.l || !D.porId[st.l]) st.l = D.porId[H.lee('dr-lugar')] ? H.lee('dr-lugar') : null;
    rellena(); pinta();
    H.buscador(raiz.querySelector('[data-busca]'), D, function (l) {
      st.l = l.id; Object.keys(st.x).forEach(function (k) { if (st.x[k] === 'l') delete st.x[k]; });
      if (raiz.querySelector('input[name=em-m]:checked').value === 'l') raiz.querySelector('input[name=em-m][value=c]').checked = true;
      H.guarda('dr-lugar', l.id); if (location.hash) history.replaceState(null, '', location.pathname); pinta();
    });
    [['em-n', 'n'], ['em-c', 'c'], ['em-h', 'h'], ['em-j', 'j'], ['em-k', 'k']].forEach(function (x) { $(x[0]).addEventListener('input', function () { st[x[1]] = this.value; pinta(); }); });
    [].forEach.call(raiz.querySelectorAll('input[name=em-t]'), function (c) { c.addEventListener('change', function () { st.t = [].filter.call(raiz.querySelectorAll('input[name=em-t]'), function (y) { return y.checked; }).map(function (y) { return +y.value; }); pinta(); }); });
    $('em-logo').addEventListener('change', function () { if (this.files[0]) logotipo(this.files[0]); this.value = ''; });
    $('em-logo-q').addEventListener('click', function () { st.g = null; this.hidden = true; pinta(); });
    hoja.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('button[data-md]'); if (!b) return;
      var md = b.getAttribute('data-md'), s = modo(), x = dias.filter(function (y) { return y.md === md; })[0];
      if (st.x[md] === 'l') { delete st.x[md]; } else if (s === 'l' || x.tr) marca(md, s); else return;
      pinta(); var nb = hoja.querySelector('button[data-md="' + md + '"]'); if (nb) nb.focus({ preventScroll: true });
    });
    $('em-tramo').addEventListener('click', function () {
      var a = $('em-de').value, b = $('em-a').value || a, av = $('em-tramo-av'), s = modo() === 'l' ? 'c' : modo(), n = 0;
      if (!a || b < a || a.slice(0, 4) !== String(D.y) || b.slice(0, 4) !== String(D.y)) { av.textContent = 'Pon dos fechas de ' + D.y + ', la primera antes que la última.'; return; }
      dias.forEach(function (x) { if (x.tr && !x.f && x.md >= a.slice(5) && x.md <= b.slice(5)) { st.x[x.md] = s; n++; } });
      av.textContent = n ? n + (n === 1 ? ' día marcado.' : ' días marcados.') : 'Esos días ya no se trabaja.'; pinta();
    });
    var listo = function (f) { return function () { if (lugar()) return f(); var q = raiz.querySelector('[data-busca] input'); q.scrollIntoView({ block: 'center' }); q.focus(); $('em-elegido').textContent = 'Primero elige el municipio.'; }; };
    $('em-pdf').addEventListener('click', listo(function () { H.baja(pdf(), 'calendario-laboral-' + D.y + '-' + H.slug(st.n || lugar().n) + '.pdf'); }));
    $('em-imp').addEventListener('click', listo(function () { window.print(); }));
    $('em-borra').addEventListener('click', function () { st = { l: st.l, n: '', c: '', h: '', t: ini.t.slice(), x: {}, j: '', k: '', g: null }; rellena(); $('em-tramo-av').textContent = ''; pinta(); });
  }).catch(function (e) { hoja.textContent = 'No se han podido cargar los festivos. Recarga la página.'; if (window.console) console.error(e); });
};
