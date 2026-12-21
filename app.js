(function () {
  'use strict';
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  var pad = function (n) { return ('0' + n).slice(-2); };
  var el = function (tag, txt, cls) { var x = document.createElement(tag); if (txt != null) x.textContent = txt; if (cls) x.className = cls; return x; };
  var cap = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
  var norm = function (s) { return String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase(); };
  var guarda = function (k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } };
  var lee = function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };

  // ---------- datos de todos los lugares (un solo archivo, se pide una vez) ----------
  var cache = {};
  function cargar(src) {
    if (!cache[src]) cache[src] = fetch(src).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (D) { D.porId = {}; for (var i = 0; i < D.l.length; i++) D.porId[D.l[i].id] = D.l[i]; return D; });
    return cache[src];
  }
  // festivos de un lugar: los de su comunidad (o isla) más los suyos
  function festivosDe(D, l) {
    var f = {}, k, b = l.p ? D.porId[l.p] : null;
    if (b) for (k in b.f) f[k] = b.f[k];
    for (k in l.f) f[k] = l.f[k];
    return f;
  }
  function anioDe(D, f) {
    var dias = [];
    for (var i = 0; ; i++) {
      var d = new Date(Date.UTC(D.y, 0, 1 + i));
      if (d.getUTCFullYear() !== D.y) break;
      var md = pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate());
      dias.push({ i: i, m: d.getUTCMonth(), d: d.getUTCDate(), w: d.getUTCDay(), md: md, f: f[md] || null });
    }
    return dias;
  }
  var largo = function (x) { return DIAS[x.w] + ' ' + x.d + ' de ' + MESES[x.m]; };
  function rango(dias, a, b) {
    var x = dias[a], y = dias[b];
    return x.m === y.m ? 'del ' + DIAS[x.w] + ' ' + x.d + ' al ' + largo(y) : 'del ' + largo(x) + ' al ' + largo(y);
  }
  function lista(xs) { return xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + ' y ' + xs[xs.length - 1]; }
  function listaDias(dias, idx) {
    var mismo = idx.every(function (i) { return dias[i].m === dias[idx[0]].m; });
    if (!mismo) return lista(idx.map(function (i) { return 'el ' + largo(dias[i]); }));
    return lista(idx.map(function (i) { return 'el ' + DIAS[dias[i].w] + ' ' + dias[i].d; })) + ' de ' + MESES[dias[idx[0]].m];
  }
  // días pedidos agrupados: «el lunes 4 de enero y del lunes 15 al jueves 18 de marzo»
  function pedidos(dias, idx) {
    var g = [], a = idx[0], b = idx[0];
    for (var k = 1; k <= idx.length; k++) {
      if (k < idx.length && idx[k] === b + 1) { b = idx[k]; continue; }
      g.push(a === b ? 'el ' + largo(dias[a]) : rango(dias, a, b));
      if (k < idx.length) { a = b = idx[k]; }
    }
    return lista(g);
  }
  var nombreDe = function (l) { return l.n + (l.c ? ' (' + l.c + ')' : ''); };

  // ---------- buscador de municipios con lista de sugerencias ----------
  function buscador(box, D, alElegir) {
    var inp = box.querySelector('input'), ul = box.querySelector('ul'), act = -1, res = [];
    var idx = D.l.map(function (l) { return { l: l, n: norm(l.n), t: norm(l.n + ' ' + (l.c || '')) }; });
    function cierra() { ul.hidden = true; inp.setAttribute('aria-expanded', 'false'); inp.removeAttribute('aria-activedescendant'); act = -1; }
    function marca(k) {
      act = k;
      for (var j = 0; j < ul.children.length; j++) ul.children[j].setAttribute('aria-selected', j === k ? 'true' : 'false');
      if (k >= 0) inp.setAttribute('aria-activedescendant', ul.children[k].id); else inp.removeAttribute('aria-activedescendant');
    }
    function busca() {
      var q = norm(inp.value.trim());
      ul.textContent = ''; res = [];
      if (!q) { cierra(); return; }
      var a = [], b = [], c = [];
      for (var i = 0; i < idx.length; i++) {
        var x = idx[i];
        if (x.n.indexOf(q) === 0) a.push(x); else if (x.n.indexOf(' ' + q) >= 0 || x.n.indexOf('-' + q) >= 0) b.push(x); else if (x.t.indexOf(q) >= 0) c.push(x);
      }
      a.sort(function (x, y) { return x.n.length - y.n.length; });
      res = a.concat(b, c).slice(0, 8).map(function (x) { return x.l; });
      if (!res.length) { var v = el('li', 'No lo encontramos. Prueba con tu comunidad.', 'busca-no'); v.setAttribute('role', 'option'); v.setAttribute('aria-disabled', 'true'); ul.appendChild(v); }
      res.forEach(function (l, k) {
        var li = el('li'); li.id = ul.id + '-' + k; li.setAttribute('role', 'option');
        li.appendChild(el('span', l.n, 'busca-n'));
        if (l.c) li.appendChild(el('span', l.c, 'busca-c'));
        li.addEventListener('mousedown', function (e) { e.preventDefault(); elige(k); });
        ul.appendChild(li);
      });
      ul.hidden = false; inp.setAttribute('aria-expanded', 'true'); marca(res.length ? 0 : -1);
    }
    function elige(k) { var l = res[k]; if (!l) return; inp.value = ''; cierra(); inp.blur(); alElegir(l); }
    inp.addEventListener('input', busca);
    inp.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' && res.length) { e.preventDefault(); if (ul.hidden) busca(); else marca((act + 1) % res.length); }
      else if (e.key === 'ArrowUp' && res.length) { e.preventDefault(); marca((act - 1 + res.length) % res.length); }
      else if (e.key === 'Enter') { e.preventDefault(); if (act >= 0) elige(act); }
      else if (e.key === 'Escape') cierra();
    });
    inp.addEventListener('blur', function () { setTimeout(cierra, 120); });
  }

  // ---------- próximo festivo (portada y páginas de cada lugar) ----------
  var fx = document.getElementById('fx'), prox = document.getElementById('prox');
  var hoyUTC = (function () { var n = new Date(); return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()); })();
  if (fx && prox) {
    try {
      var L = JSON.parse(fx.textContent);
      for (var i = 0; i < L.length; i++) {
        var p = L[i][0].split('-'), f = Math.round((Date.UTC(+p[0], +p[1] - 1, +p[2]) - hoyUTC) / 864e5);
        if (f < 0) continue;
        prox.textContent = f === 0 ? 'Hoy es festivo: ' + L[i][1] + '.'
          : 'Próximo festivo: ' + L[i][2] + ', ' + L[i][1] + '. ' + (f === 1 ? 'Falta 1 día.' : 'Faltan ' + f + ' días.');
        prox.hidden = false;
        break;
      }
    } catch (e) { /* sin aviso */ }
  }

  // ---------- portada: «¿Cuándo es tu próximo festivo?» ----------
  var mi = document.querySelector('[data-mi]');
  if (mi) {
    var miRes = document.getElementById('mi-res'), miBox = mi.querySelector('[data-busca]'), miSrc = mi.getAttribute('data-src');
    var pinta = function (D, l) {
      miRes.textContent = '';
      var f = festivosDe(D, l), dias = anioDe(D, f), hoy = null, sig = null;
      for (var i = 0; i < dias.length; i++) {
        if (!dias[i].f) continue;
        var dt = Math.round((Date.UTC(D.y, 0, 1 + i) - hoyUTC) / 864e5);
        if (dt === 0) hoy = dias[i];
        if (dt > 0) { sig = { x: dias[i], dt: dt }; break; }
      }
      var cab = el('p', null, 'mi-donde'); cab.appendChild(el('strong', l.n)); if (l.c) cab.appendChild(document.createTextNode(' · ' + l.c));
      var otro = el('button', 'Cambiar', 'mi-cambia'); otro.type = 'button';
      otro.addEventListener('click', function () { guarda('dr-lugar', null); miRes.textContent = ''; mi.classList.remove('mi-con'); if (prox) prox.hidden = false; mi.querySelector('input').focus(); });
      cab.appendChild(otro); miRes.appendChild(cab);
      if (hoy) miRes.appendChild(el('p', 'Hoy es festivo: ' + hoy.f + '.', 'mi-hoy'));
      if (sig) {
        var c = el('p', null, 'mi-cuenta');
        c.appendChild(el('span', String(sig.dt), 'mi-n'));
        c.appendChild(el('span', sig.dt === 1 ? 'día para tu próximo festivo' : 'días para tu próximo festivo', 'mi-u'));
        miRes.appendChild(c);
        miRes.appendChild(el('p', cap(largo(sig.x)) + ': ' + sig.x.f + '.', 'mi-cual'));
      } else if (!hoy) miRes.appendChild(el('p', 'No quedan festivos este año.'));
      var acc = el('p', null, 'acciones');
      var a1 = el('a', 'Ver su calendario', 'boton'); a1.href = l.u;
      var a2 = el('a', 'Planificar mis vacaciones', 'boton boton-2'); a2.href = '/planificador-vacaciones-' + D.y + '/?l=' + encodeURIComponent(l.id);
      acc.appendChild(a1); acc.appendChild(a2); miRes.appendChild(acc);
      mi.classList.add('mi-con'); if (prox) prox.hidden = true;
    };
    var listo = null;
    var prepara = function () {
      if (!listo) listo = cargar(miSrc).then(function (D) { buscador(miBox, D, function (l) { guarda('dr-lugar', l.id); pinta(D, l); }); return D; });
      return listo;
    };
    mi.querySelector('input').addEventListener('focus', prepara, { once: true });
    var guardado = lee('dr-lugar');
    if (guardado) prepara().then(function (D) { if (D.porId[guardado]) pinta(D, D.porId[guardado]); }).catch(function () {});
  }

  // ---------- selector de comunidad ----------
  var ir = document.querySelector('[data-ir]');
  if (ir) ir.addEventListener('change', function () { if (ir.value) location.href = ir.value; });

  // ---------- imprimir ----------
  var bi = document.querySelectorAll('[data-imprimir]');
  for (var b = 0; b < bi.length; b++) bi[b].addEventListener('click', function () { window.print(); });

  // ---------- calculadora de días laborables ----------
  var form = document.querySelector('[data-calc]');
  if (form) cargar(form.getAttribute('data-src')).then(function (D) {
    var ter = document.getElementById('c-ter'), ini = document.getElementById('c-ini'),
      fin = document.getElementById('c-fin'), sab = document.getElementById('c-sab'), out = document.getElementById('c-out');
    var parse = function (v) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN; };
    var calc = function () {
      out.textContent = '';
      var a = parse(ini.value), z = parse(fin.value), l = D.porId[ter.value];
      if (!l || isNaN(a) || isNaN(z)) { out.appendChild(el('p', 'Elige las dos fechas.')); return; }
      if (new Date(a).getUTCFullYear() !== D.y || new Date(z).getUTCFullYear() !== D.y) { out.appendChild(el('p', 'Las dos fechas tienen que ser de ' + D.y + '.')); return; }
      if (z < a) { out.appendChild(el('p', 'La fecha final es anterior a la inicial. Cámbialas de orden.')); return; }
      var fm = festivosDe(D, l), lab = 0, nat = 0, finde = 0, fest = [];
      for (var t = a; t <= z; t += 864e5) {
        var d = new Date(t), w = d.getUTCDay(), md = pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()), f = fm[md];
        nat++;
        var descanso = w === 0 || (w === 6 && !sab.checked);
        if (f) fest.push(DIAS[w] + ' ' + d.getUTCDate() + ' de ' + MESES[d.getUTCMonth()] + ': ' + f);
        if (descanso) finde++;
        if (!f && !descanso) lab++;
      }
      out.appendChild(el('span', String(lab), 'gr'));
      out.appendChild(el('p', (lab === 1 ? 'día laborable' : 'días laborables') + ' en ' + nat + (nat === 1 ? ' día natural' : ' días naturales') + ', contando ' + finde + (sab.checked ? ' domingos' : ' sábados y domingos') + ' y ' + fest.length + (fest.length === 1 ? ' festivo.' : ' festivos.')));
      if (fest.length) { var ul = el('ul'); for (var k = 0; k < fest.length; k++) ul.appendChild(el('li', cap(fest[k]))); out.appendChild(ul); }
    };
    [ter, ini, fin, sab].forEach(function (x) { x.addEventListener('input', calc); x.addEventListener('change', calc); });
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    calc();
  }).catch(function () { var o = document.getElementById('c-out'); if (o) o.textContent = 'No se han podido cargar los festivos. Recarga la página.'; });

  // ---------- planificador de vacaciones ----------
  var pl = document.querySelector('[data-plan]');
  if (pl && window.DiasPlan) cargar(pl.getAttribute('data-src')).then(function (D) {
    var P = window.DiasPlan, out = document.getElementById('pl-res'), rng = document.getElementById('pl-d'), num = document.getElementById('pl-dn'),
      sab = document.getElementById('pl-s'), elegido = document.getElementById('pl-elegido'), form = pl.querySelector('form');
    var q = new URLSearchParams(location.search);
    var st = {
      l: D.porId[q.get('l')] || D.porId[lee('dr-lugar')] || D.porId[pl.getAttribute('data-def')],
      d: Math.min(30, Math.max(1, parseInt(q.get('d'), 10) || 5)),
      m: q.get('m') === 'viajes' ? 'viajes' : 'escapadas',
      s: q.get('s') === '1',
      v: q.get('v') ? q.get('v').split('.').map(function (x) { return parseInt(x, 36); }).filter(function (x) { return x >= 0 && x < 366; }) : null,
      x: q.get('x') ? q.get('x').split('.').map(function (x) { return parseInt(x, 36); }).filter(function (x) { return x >= 0 && x < 366; }) : [],
      anim: true,
    };
    rng.value = st.d; num.textContent = st.d; sab.checked = st.s;
    form.querySelector('input[value="' + st.m + '"]').checked = true;
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    buscador(pl.querySelector('[data-busca]'), D, function (l) { st.l = l; st.v = null; st.x = []; st.anim = true; guarda('dr-lugar', l.id); pinta(); });
    rng.addEventListener('input', function () { st.d = +rng.value; num.textContent = st.d; st.v = null; pinta(); });
    sab.addEventListener('change', function () { st.s = sab.checked; st.v = null; pinta(); });
    [].forEach.call(form.querySelectorAll('input[name=m]'), function (r) { r.addEventListener('change', function () { st.m = r.value; st.v = null; st.anim = true; pinta(); }); });

    var ultimo = null;
    function enlace() {
      var u = new URLSearchParams();
      u.set('l', st.l.id); u.set('d', st.d); if (st.m !== 'escapadas') u.set('m', st.m); if (st.s) u.set('s', '1');
      if (st.v) u.set('v', st.v.map(function (x) { return x.toString(36); }).join('.'));
      if (st.x.length) u.set('x', st.x.map(function (x) { return x.toString(36); }).join('.'));
      return location.pathname + '?' + u.toString();
    }
    function ics(dias, es) {
      var e = function (s) { return s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,'); };
      var ymd = function (i) { var d = new Date(Date.UTC(D.y, 0, 1 + i)); return d.getUTCFullYear() + pad(d.getUTCMonth() + 1) + pad(d.getUTCDate()); };
      var now = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
      var t = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Dias en rojo//Planificador de vacaciones//ES', 'CALSCALE:GREGORIAN'];
      es.forEach(function (x) {
        t.push('BEGIN:VEVENT', 'UID:vacaciones-' + D.y + '-' + x.a + '-' + x.b + '@festivospuentes.com', 'DTSTAMP:' + now,
          'DTSTART;VALUE=DATE:' + ymd(x.a), 'DTEND;VALUE=DATE:' + ymd(x.b + 1),
          'SUMMARY:' + e('Vacaciones: ' + x.len + ' días de descanso'),
          'DESCRIPTION:' + e('Días que pides en ' + st.l.n + ': ' + pedidos(dias, x.pedir) + '. Plan hecho con festivospuentes.com'),
          'TRANSP:TRANSPARENT', 'END:VEVENT');
      });
      t.push('END:VCALENDAR');
      return t.join('\r\n') + '\r\n';
    }
    function mesTabla(dias, m, tipo, vac, enEsc) {
      var t = el('table', null, 'mes pl-mes'), cap0 = el('caption', cap(MESES[m])); t.appendChild(cap0);
      var th = el('thead'), tr = el('tr');
      ['L', 'M', 'X', 'J', 'V', 'S', 'D'].forEach(function (x, k) { var h = el('th', x); h.scope = 'col'; if (k > 4) h.className = 'w'; tr.appendChild(h); });
      th.appendChild(tr); t.appendChild(th);
      var tb = el('tbody'); tr = el('tr');
      var ds = dias.filter(function (x) { return x.m === m; }), hueco = (ds[0].w + 6) % 7, col = hueco;
      for (var k = 0; k < hueco; k++) tr.appendChild(el('td'));
      ds.forEach(function (x) {
        if (col === 7) { tb.appendChild(tr); tr = el('tr'); col = 0; }
        var td = el('td'), tp = tipo[x.i], cls = [];
        if (tp === 'f') { cls.push('f'); td.title = x.f; }
        if (x.w === 0 || x.w === 6) cls.push('w');
        if (enEsc[x.i]) cls.push('e');
        if (tp === 'l') {
          var bt = el('button', String(x.d)); bt.type = 'button'; bt.setAttribute('data-i', x.i);
          bt.setAttribute('aria-pressed', vac[x.i] ? 'true' : 'false');
          bt.setAttribute('aria-label', cap(largo(x)) + (vac[x.i] ? ': lo pides de vacaciones' : ': laborable'));
          if (vac[x.i]) cls.push('p');
          td.appendChild(bt);
        } else td.textContent = String(x.d);
        if (cls.length) td.className = cls.join(' ');
        tr.appendChild(td); col++;
      });
      while (col++ < 7) tr.appendChild(el('td'));
      tb.appendChild(tr); t.appendChild(tb);
      return t;
    }
    function pinta() {
      var l = st.l; elegido.textContent = nombreDe(l);
      var dias = anioDe(D, festivosDe(D, l)), tipo = P.tipos(dias, st.s), vac;
      if (st.v) { vac = dias.map(function () { return false; }); st.v.forEach(function (i) { if (tipo[i] === 'l') vac[i] = true; }); }
      else vac = P.planificar(tipo, st.d, st.m, null, st.x);
      var es = P.escapadas(tipo, vac), total = 0, usados = 0, enEsc = [];
      es.forEach(function (x) { total += x.len; for (var i = x.a; i <= x.b; i++) enEsc[i] = true; });
      vac.forEach(function (v) { if (v) usados++; });
      ultimo = { dias: dias, es: es };
      history.replaceState(null, '', enlace());
      out.textContent = '';

      var cifra = el('div', null, 'pl-cifra');
      cifra.appendChild(el('span', String(total), 'pl-n'));
      var txt = el('p');
      txt.appendChild(el('strong', total === 1 ? 'día de descanso' : 'días de descanso'));
      txt.appendChild(document.createTextNode(' en ' + es.length + (es.length === 1 ? ' escapada' : ' escapadas') + ', pidiendo ' + usados + (usados === 1 ? ' día' : ' días') + ' de vacaciones en ' + l.n + '.'));
      if (st.v && usados !== st.d) txt.appendChild(el('span', ' Tenías ' + st.d + ' para repartir: ' + (usados > st.d ? 'te has pasado en ' + (usados - st.d) + '.' : 'te quedan ' + (st.d - usados) + '.'), 'pl-aviso'));
      if (st.x.length && !st.v) txt.appendChild(el('span', ' Sin las escapadas que has quitado.', 'pl-quitadas'));
      cifra.appendChild(txt); out.appendChild(cifra);

      // tu año de un vistazo: una línea por mes, una raya por día
      var tira = el('div', null, 'tira' + (st.anim ? ' tira-anim' : '')); tira.setAttribute('role', 'img');
      tira.setAttribute('aria-label', 'Tu año de un vistazo: ' + es.length + ' escapadas, ' + total + ' días de descanso');
      for (var m = 0; m < 12; m++) {
        var fila = el('div', null, 'tira-m'); fila.appendChild(el('span', MESES[m].slice(0, 3), 'tira-l'));
        var rayas = el('span', null, 'tira-d');
        dias.forEach(function (x) {
          if (x.m !== m) return;
          var k = tipo[x.i], c = vac[x.i] ? 'v' : k;
          var r = el('i', null, 't-' + c + (enEsc[x.i] ? ' t-e' : '')); r.style.setProperty('--k', x.i);
          rayas.appendChild(r);
        });
        fila.appendChild(rayas); tira.appendChild(fila);
      }
      out.appendChild(tira);
      var ley = el('ul', null, 'leyenda tira-ley');
      [['t-f', 'Festivo'], ['t-v', 'Día que pides'], ['t-w t-e', 'Descanso en una escapada'], ['t-w', 'Fin de semana']].forEach(function (x) { var li = el('li'); li.appendChild(el('i', null, x[0])); li.appendChild(document.createTextNode(x[1])); ley.appendChild(li); });
      out.appendChild(ley);
      st.anim = false;

      if (es.length) {
        out.appendChild(el('h3', 'Tus escapadas'));
        var ol = el('ol', null, 'planes');
        es.forEach(function (x) {
          var li = el('li'); li.appendChild(el('span', String(x.len), 'n')); li.appendChild(el('span', 'días seguidos', 'u'));
          var p = el('p'); p.appendChild(el('strong', 'Pide ' + (x.pedir.length === 1 ? '' : x.pedir.length + ' días: ') + pedidos(dias, x.pedir) + '.'));
          p.appendChild(document.createTextNode(' Descansas ' + rango(dias, x.a, x.b) + '.'));
          li.appendChild(p);
          var pie = el('p', null, 'pl-pie');
          var rd = el('span', null, 'rinde'); rd.title = 'Días que pides y días que descansas';
          rd.appendChild(el('b', String(x.pedir.length))); rd.appendChild(document.createTextNode(x.pedir.length === 1 ? ' pedido ' : ' pedidos '));
          var fl = el('i', '→'); fl.setAttribute('aria-hidden', 'true'); rd.appendChild(fl);
          rd.appendChild(document.createTextNode(' ')); rd.appendChild(el('b', String(x.len))); rd.appendChild(document.createTextNode(' libres'));
          pie.appendChild(rd);
          var qb = el('button', 'Quitar esta escapada', 'quitar'); qb.type = 'button';
          qb.setAttribute('aria-label', 'Quitar la escapada ' + rango(dias, x.a, x.b) + ' y repartir esos días en otra parte');
          qb.addEventListener('click', function () {
            if (st.v) st.v = st.v.filter(function (i) { return x.pedir.indexOf(i) < 0; });
            else for (var i = Math.max(0, x.a - 4); i <= Math.min(dias.length - 1, x.b + 4); i++) if (tipo[i] === 'l' && st.x.indexOf(i) < 0) st.x.push(i);
            st.anim = true; pinta();
            var h = out.querySelector('h3'); if (h) h.scrollIntoView({ block: 'start' });
          });
          pie.appendChild(qb); li.appendChild(pie); ol.appendChild(li);
        });
        out.appendChild(ol);
      }
      var acc = el('p', null, 'acciones');
      var bIcs = el('button', 'Guardar las escapadas en mi calendario', 'boton'); bIcs.type = 'button';
      bIcs.addEventListener('click', function () {
        var a = el('a'); a.href = URL.createObjectURL(new Blob([ics(ultimo.dias, ultimo.es)], { type: 'text/calendar' }));
        a.download = 'vacaciones-' + D.y + '-' + st.l.id + '.ics'; document.body.appendChild(a); a.click();
        setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      });
      var bLink = el('button', 'Copiar el enlace de este plan', 'boton boton-2'); bLink.type = 'button';
      bLink.addEventListener('click', function () {
        var u = location.origin + enlace();
        var ok = function () { bLink.textContent = 'Enlace copiado'; setTimeout(function () { bLink.textContent = 'Copiar el enlace de este plan'; }, 2500); };
        if (navigator.clipboard) navigator.clipboard.writeText(u).then(ok, function () { prompt('Copia este enlace:', u); });
        else prompt('Copia este enlace:', u);
      });
      if (es.length) acc.appendChild(bIcs);
      acc.appendChild(bLink);
      if (st.v || st.x.length) { var bRe = el('button', 'Volver al plan automático', 'boton boton-2'); bRe.type = 'button'; bRe.addEventListener('click', function () { st.v = null; st.x = []; st.anim = true; pinta(); }); acc.appendChild(bRe); }
      out.appendChild(acc);

      out.appendChild(el('h3', 'Ajusta tu plan a mano'));
      out.appendChild(el('p', 'Toca un día laborable para pedirlo o quitarlo. Los festivos van en rojo y los días que pides, en amarillo.', 'pl-ayuda'));
      var hoja = el('div', null, 'hoja pl-hoja'); hoja.appendChild(el('div', null, 'anillas'));
      var meses = el('div', null, 'meses');
      for (var mm = 0; mm < 12; mm++) meses.appendChild(mesTabla(dias, mm, tipo, vac, enEsc));
      hoja.appendChild(meses); out.appendChild(hoja);
      hoja.addEventListener('click', function (e) {
        var bt = e.target.closest && e.target.closest('button[data-i]'); if (!bt) return;
        var i = +bt.getAttribute('data-i'), cur = [];
        vac.forEach(function (v, k) { if (v) cur.push(k); });
        var j = cur.indexOf(i); if (j >= 0) cur.splice(j, 1); else cur.push(i);
        st.v = cur.sort(function (a, b) { return a - b; });
        var y = window.scrollY; pinta(); window.scrollTo(0, y);
        var nb = out.querySelector('button[data-i="' + i + '"]'); if (nb) nb.focus({ preventScroll: true });
      });
    }
    pinta();
  }).catch(function () { var o = document.getElementById('pl-res'); if (o) o.textContent = 'No se han podido cargar los festivos. Recarga la página.'; });

  // ---------- filtrar la lista de municipios de una comunidad ----------
  var fil = document.querySelector('[data-filtra]');
  if (fil) (function () {
    var inp = fil.querySelector('input'), cuenta = fil.querySelector('.filtra-n'), sec = fil.parentNode;
    var filas = [].slice.call(sec.querySelectorAll('table.locales tbody tr')).map(function (tr) { return { tr: tr, t: norm(tr.cells[0].textContent) }; });
    var tablas = [].slice.call(sec.querySelectorAll('table.locales'));
    var t0;
    var aplica = function () {
      var q = norm(inp.value.trim()), n = 0;
      filas.forEach(function (f) { var ok = !q || f.t.indexOf(q) >= 0; f.tr.classList.toggle('oculto', !ok); if (ok) n++; });
      tablas.forEach(function (tb) {
        var hay = !!tb.querySelector('tbody tr:not(.oculto)'), caja = tb.closest('.scroll'), h3 = caja && caja.previousElementSibling;
        if (caja) caja.classList.toggle('oculto', !hay);
        if (h3 && h3.tagName === 'H3') h3.classList.toggle('oculto', !hay);
      });
      cuenta.textContent = q ? (n ? (n === 1 ? '1 municipio' : n + ' municipios') : 'Ningún municipio con ese nombre en la lista. Puede que todavía no lo hayamos añadido.') : '';
    };
    inp.addEventListener('input', function () { clearTimeout(t0); t0 = setTimeout(aplica, 120); });
  })();

  // ---------- añadir la web a la pantalla de inicio (solo si el navegador lo ofrece) ----------
  var aviso = null, cajaInst = document.querySelector('.pie-inst');
  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault(); aviso = e;
    if (cajaInst) cajaInst.hidden = false;
  });
  if (cajaInst) cajaInst.querySelector('button').addEventListener('click', function () {
    if (!aviso) return;
    aviso.prompt();
    aviso.userChoice.then(function () { aviso = null; cajaInst.hidden = true; });
  });
  window.addEventListener('appinstalled', function () { if (cajaInst) cajaInst.hidden = true; });
})();
