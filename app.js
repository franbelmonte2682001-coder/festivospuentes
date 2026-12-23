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
  var quieto = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  // La web es de 2027, pero hasta fin de año aún queda la Navidad de 2026 (fiesta nacional, viernes 25 de diciembre).
  var ANTES = [['2026-12-25', 'Natividad del Señor', 'viernes 25 de diciembre']];
  var utcDe = function (iso) { var p = iso.split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]); };
  // cifra que sube (o baja) hasta su valor
  function cuentaNum(nodo, a, b) {
    nodo.textContent = String(b);
    if (quieto || a === b || !window.requestAnimationFrame) return;
    var t0 = null, ms = Math.min(950, 300 + Math.abs(b - a) * 22);
    var paso = function (t) {
      if (t0 === null) t0 = t;
      var k = Math.min(1, (t - t0) / ms), e = 1 - Math.pow(1 - k, 3);
      nodo.textContent = String(Math.round(a + (b - a) * e));
      if (k < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  }

  // ---------- datos de todos los lugares (un solo archivo, se pide una vez) ----------
  // El archivo pequeño (lugares-AÑO.min.json) se convierte aquí en la lista completa: { id, n, c, p, f, u }
  function descomprimir(M) {
    var l = [], base = {}, k = 0;
    M.b.forEach(function (x) { base[x[0].id] = x[0]; });
    var hasta = function (fin) {
      for (; k < fin; k++) {
        var cc = base[M.m[k][0]], p = M.m[k][1];
        M.m[k][2].forEach(function (x) {
          var f = {}, corto = x[2] || x[0].normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
          x[1].split(' ').forEach(function (d) { f[d.slice(0, 2) + '-' + d.slice(2, 4)] = M.g[+d.slice(4) || 0]; });
          l.push({ id: cc.id + '-' + corto, n: x[0], c: cc.n, p: p, f: f, u: cc.u + corto + '/' });
        });
      }
    };
    M.b.forEach(function (x) { hasta(x[1]); l.push(x[0]); });
    hasta(M.m.length);
    return { y: M.y, l: l };
  }
  var cache = {};
  function cargar(src) {
    if (!cache[src]) cache[src] = fetch(src.replace(/\.json$/, '.min.json')).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); }).then(descomprimir)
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

  // ---------- taco de calendario: se arrancan las hojas desde hoy hasta el próximo festivo ----------
  var hoyUTC = (function () { var n = new Date(); return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()); })();
  function Taco(box) {
    var relojes = [], meta = null;
    var para = function () { relojes.forEach(clearTimeout); relojes = []; };
    var hojaDe = function (t, roja, nombre) {
      var d = new Date(t), h = el('div', null, 'tc-h' + (roja ? ' tc-r' : ''));
      h.appendChild(el('span', MESES[d.getUTCMonth()], 'tc-m'));
      h.appendChild(el('span', String(d.getUTCDate()), 'tc-d'));
      h.appendChild(el('span', roja ? nombre : DIAS[d.getUTCDay()], 'tc-s'));
      return h;
    };
    function ir(t, nombre) {
      para(); meta = [t, nombre]; box.textContent = ''; box.classList.remove('tc-llega');
      var n = Math.round((t - hoyUTC) / 864e5);
      if (n < 0) { box.hidden = true; return; }
      var fechas = [];
      if (n <= 24) for (var k = 0; k <= n; k++) fechas.push(hoyUTC + k * 864e5);
      else { for (var j = 0; j < 24; j++) fechas.push(hoyUTC + Math.round(j * n / 24) * 864e5); fechas.push(t); }
      var pila = el('div', null, 'tc-pila');
      var hojas = fechas.map(function (f, k) { var h = hojaDe(f, k === fechas.length - 1, nombre); h.style.zIndex = String(fechas.length - k); pila.appendChild(h); return h; });
      box.appendChild(pila); box.hidden = false;
      if (quieto || hojas.length === 1) { hojas.slice(0, -1).forEach(function (h) { h.remove(); }); box.classList.add('tc-llega'); return; }
      var paso = 0, espera = 430;
      var arranca = function () {
        var h = hojas[paso]; h.classList.add('tc-fuera');
        relojes.push(setTimeout(function () { h.remove(); }, 750));
        paso++;
        if (paso < hojas.length - 1) { espera = Math.max(75, espera * 0.8); relojes.push(setTimeout(arranca, espera)); }
        else relojes.push(setTimeout(function () { box.classList.add('tc-llega'); }, 280));
      };
      relojes.push(setTimeout(arranca, 900));
    }
    box.addEventListener('click', function () { if (meta) ir(meta[0], meta[1]); });
    return { ir: ir };
  }
  var tacoBox = document.getElementById('taco'), taco = tacoBox ? Taco(tacoBox) : null, tacoNac = null;

  // ---------- próximo festivo (portada y páginas de cada lugar) ----------
  var fx = document.getElementById('fx'), prox = document.getElementById('prox');
  if (fx && prox) {
    try {
      var L = ANTES.concat(JSON.parse(fx.textContent));
      for (var i = 0; i < L.length; i++) {
        var tF = utcDe(L[i][0]), f = Math.round((tF - hoyUTC) / 864e5);
        if (f < 0) continue;
        prox.textContent = f === 0 ? 'Hoy es festivo: ' + L[i][1] + '.'
          : 'Próximo festivo: ' + L[i][2] + ', ' + L[i][1] + '. ' + (f === 1 ? 'Falta 1 día.' : 'Faltan ' + f + ' días.');
        prox.hidden = false;
        tacoNac = [tF, L[i][1]];
        break;
      }
    } catch (e) { /* sin aviso */ }
  }
  var tacoGuardado = !!(document.querySelector('[data-mi]') && lee('dr-lugar')); // en la portada, si hay un lugar guardado, el taco espera a sus festivos
  if (taco && tacoNac && !tacoGuardado) taco.ir(tacoNac[0], tacoNac[1]);

  // ---------- portada: «¿Cuándo es tu próximo festivo?» ----------
  var mi = document.querySelector('[data-mi]');
  if (mi) {
    var miRes = document.getElementById('mi-res'), miBox = mi.querySelector('[data-busca]'), miSrc = mi.getAttribute('data-src');
    var pinta = function (D, l) {
      miRes.textContent = '';
      var f = festivosDe(D, l), dias = anioDe(D, f), hoy = null, sig = null;
      for (var a0 = 0; a0 < ANTES.length && !sig; a0++) {
        var t0 = utcDe(ANTES[a0][0]), d0 = Math.round((t0 - hoyUTC) / 864e5), x0 = new Date(t0);
        var px = { w: x0.getUTCDay(), d: x0.getUTCDate(), m: x0.getUTCMonth(), f: ANTES[a0][1] };
        if (d0 === 0) hoy = px;
        if (d0 > 0) sig = { x: px, dt: d0, t: t0 };
      }
      for (var i = 0; i < dias.length && !sig; i++) {
        if (!dias[i].f) continue;
        var dt = Math.round((Date.UTC(D.y, 0, 1 + i) - hoyUTC) / 864e5);
        if (dt === 0) hoy = dias[i];
        if (dt > 0) { sig = { x: dias[i], dt: dt, t: Date.UTC(D.y, 0, 1 + i) }; break; }
      }
      var cab = el('p', null, 'mi-donde'); cab.appendChild(el('strong', l.n)); if (l.c) cab.appendChild(document.createTextNode(' · ' + l.c));
      var otro = el('button', 'Cambiar', 'mi-cambia'); otro.type = 'button';
      otro.addEventListener('click', function () { guarda('dr-lugar', null); miRes.textContent = ''; mi.classList.remove('mi-con'); if (prox) prox.hidden = false; if (taco && tacoNac) taco.ir(tacoNac[0], tacoNac[1]); mi.querySelector('input').focus(); });
      cab.appendChild(otro); miRes.appendChild(cab);
      if (hoy) miRes.appendChild(el('p', 'Hoy es festivo: ' + hoy.f + '.', 'mi-hoy'));
      if (sig) {
        var c = el('p', null, 'mi-cuenta');
        var miN = el('span', String(sig.dt), 'mi-n'); c.appendChild(miN); cuentaNum(miN, 0, sig.dt);
        c.appendChild(el('span', sig.dt === 1 ? 'día para tu próximo festivo' : 'días para tu próximo festivo', 'mi-u'));
        miRes.appendChild(c);
        miRes.appendChild(el('p', cap(largo(sig.x)) + ': ' + sig.x.f + '.', 'mi-cual'));
      } else if (!hoy) miRes.appendChild(el('p', 'No quedan festivos este año.'));
      var acc = el('p', null, 'acciones');
      var a1 = el('a', 'Ver su calendario', 'boton'); a1.href = l.u;
      var a2 = el('a', 'Planificar mis vacaciones', 'boton boton-2'); a2.href = '/planificador-vacaciones-' + D.y + '/?l=' + encodeURIComponent(l.id);
      acc.appendChild(a1); acc.appendChild(a2); miRes.appendChild(acc);
      mi.classList.add('mi-con'); if (prox) prox.hidden = true;
      if (taco) { if (sig) taco.ir(sig.t, sig.x.f); else if (hoy) taco.ir(hoyUTC, hoy.f); }
    };
    var listo = null;
    var prepara = function () {
      if (!listo) listo = cargar(miSrc).then(function (D) { buscador(miBox, D, function (l) { guarda('dr-lugar', l.id); pinta(D, l); }); return D; });
      return listo;
    };
    mi.querySelector('input').addEventListener('focus', prepara, { once: true });
    var guardado = lee('dr-lugar');
    if (guardado) prepara().then(function (D) { if (D.porId[guardado]) pinta(D, D.porId[guardado]); else if (taco && tacoNac) taco.ir(tacoNac[0], tacoNac[1]); }).catch(function () { if (taco && tacoNac) taco.ir(tacoNac[0], tacoNac[1]); });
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
    var muni = null, caja = form.querySelector('[data-busca]');
    if (caja) buscador(caja, D, function (l) { muni = l; var dentro = (function (x) { while (x && x.p && x.id !== x.p) x = D.porId[x.p]; return x; })(l); if (ter.querySelector('option[value="' + (l.p || l.id) + '"]')) ter.value = l.p || l.id; else if (dentro) ter.value = dentro.id; caja.querySelector('input').placeholder = l.n; calc(); });
    ter.addEventListener('change', function () { muni = null; if (caja) { var q = caja.querySelector('input'); q.value = ''; q.placeholder = 'Escribe tu municipio'; } });
    var parse = function (v) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN; };
    var calc = function () {
      out.textContent = '';
      var a = parse(ini.value), z = parse(fin.value), l = muni || D.porId[ter.value];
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
      var gr = el('span', String(lab), 'gr'); out.appendChild(gr); cuentaNum(gr, calc.prev || 0, lab); calc.prev = lab;
      out.appendChild(el('p', (lab === 1 ? 'día laborable' : 'días laborables') + ' en ' + nat + (nat === 1 ? ' día natural' : ' días naturales') + ', contando ' + finde + (sab.checked ? ' domingos' : ' sábados y domingos') + ' y ' + fest.length + (fest.length === 1 ? ' festivo.' : ' festivos.')));
      if (fest.length) { var ul = el('ul'); for (var k = 0; k < fest.length; k++) ul.appendChild(el('li', cap(fest[k]))); out.appendChild(ul); }
    };
    [ter, ini, fin, sab].forEach(function (x) { x.addEventListener('input', calc); x.addEventListener('change', calc); });
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    calc();
  }).catch(function () { var o = document.getElementById('c-out'); if (o) o.textContent = 'No se han podido cargar los festivos. Recarga la página.'; });

  // ---------- calculadora de plazos administrativos (artículo 30 de la Ley 39/2015) ----------
  var fp = document.querySelector('[data-plazo]');
  if (fp) cargar(fp.getAttribute('data-src')).then(function (D) {
    var ter = document.getElementById('p-ter'), ini = document.getElementById('p-ini'), num = document.getElementById('p-n'),
      uni = document.getElementById('p-u'), out = document.getElementById('p-out');
    var DIA = 864e5, MIN = Date.UTC(D.y - 1, 11, 9), MAX = Date.UTC(D.y, 11, 31), muni = null;
    var caja = fp.querySelector('[data-busca]');
    if (caja) buscador(caja, D, function (l) { muni = l; var dentro = (function (x) { while (x && x.p && x.id !== x.p) x = D.porId[x.p]; return x; })(l); if (ter.querySelector('option[value="' + (l.p || l.id) + '"]')) ter.value = l.p || l.id; else if (dentro) ter.value = dentro.id; caja.querySelector('input').placeholder = l.n; calc(); });
    var EXTRA = {}; EXTRA[(D.y - 1) + '-12-25'] = 'Natividad del Señor'; // del calendario de días inhábiles del año anterior
    var parse = function (v) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN; };
    var txt = function (t) { var d = new Date(t); return DIAS[d.getUTCDay()] + ' ' + d.getUTCDate() + ' de ' + MESES[d.getUTCMonth()] + ' de ' + d.getUTCFullYear(); };
    var calc = function () {
      out.textContent = '';
      var l = muni || D.porId[ter.value], a = parse(ini.value), n = parseInt(num.value, 10), u = uni.value;
      if (!l || isNaN(a)) { out.appendChild(el('p', 'Elige la fecha de la notificación.')); return; }
      if (a < MIN || a > MAX) { out.appendChild(el('p', 'La fecha tiene que estar entre el 9 de diciembre de ' + (D.y - 1) + ' y el 31 de diciembre de ' + D.y + '.')); return; }
      if (!(n >= 1 && n <= 365)) { out.appendChild(el('p', 'Escribe un plazo de 1 a 365.')); return; }
      if (u === 'm' && n > 12) { out.appendChild(el('p', 'Para meses, escribe un plazo de 1 a 12.')); return; }
      var fm = festivosDe(D, l);
      var fiesta = function (t) { var d = new Date(t); if (d.getUTCFullYear() === D.y) return fm[pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate())] || null; return EXTRA[d.toISOString().slice(0, 10)] || null; };
      var inhabil = function (t) { var w = new Date(t).getUTCDay(); return w === 0 || w === 6 || !!fiesta(t); };
      var fin, saltados = [], findes = 0, nota = '';
      if (u === 'h') {
        var c = 0; fin = a;
        while (c < n) { fin += DIA; if (fin > MAX) break; if (inhabil(fin)) { if (fiesta(fin) && new Date(fin).getUTCDay() % 6) saltados.push(fin); else findes++; } else c++; }
      } else {
        if (u === 'n') fin = a + n * DIA;
        else { var d0 = new Date(a), y = d0.getUTCFullYear(), m = d0.getUTCMonth() + n, dd = d0.getUTCDate(); var ult = new Date(Date.UTC(y, m + 1, 0)).getUTCDate(); fin = Date.UTC(y, m, Math.min(dd, ult)); if (dd > ult) nota = 'Ese mes no tiene día ' + dd + ', así que vence el último día del mes. '; }
        if (fin <= MAX && inhabil(fin)) { var f0 = fin; while (fin <= MAX && inhabil(fin)) fin += DIA; nota += 'El ' + txt(f0) + ' es inhábil' + (fiesta(f0) ? ' (' + fiesta(f0) + ')' : '') + ', así que el plazo pasa al siguiente día hábil.'; }
      }
      if (fin > MAX) { out.appendChild(el('p', 'El plazo acaba en ' + (D.y + 1) + ' y todavía no tenemos su calendario de días inhábiles.')); return; }
      out.appendChild(el('p', 'Último día del plazo:', 'p-lab'));
      var gr = el('span', cap(txt(fin)), 'gr gr-f'); out.appendChild(gr);
      var ul = el('ul');
      ul.appendChild(el('li', 'Empieza a contar el ' + txt(a + DIA) + '.'));
      if (u === 'h') ul.appendChild(el('li', 'Se saltan ' + findes + (findes === 1 ? ' día de fin de semana' : ' días de fin de semana') + (saltados.length ? ' y ' + saltados.length + (saltados.length === 1 ? ' festivo: ' : ' festivos: ') + lista(saltados.map(function (t) { return 'el ' + txt(t).replace(/ de \d{4}$/, '') + ' (' + fiesta(t) + ')'; })) : ' y ningún festivo') + '.'));
      else ul.appendChild(el('li', u === 'n' ? 'Los días naturales cuentan todos, también sábados, domingos y festivos.' : 'Los meses se cuentan de fecha a fecha.'));
      if (nota) ul.appendChild(el('li', nota));
      ul.appendChild(el('li', 'Lugar: ' + nombreDe(l) + (l.p ? ', con sus fiestas locales.' : '.')));
      out.appendChild(ul);
    };
    [ini, num, uni].forEach(function (x) { x.addEventListener('input', calc); x.addEventListener('change', calc); });
    ter.addEventListener('change', function () { muni = null; if (caja) caja.querySelector('input').placeholder = 'Escribe tu municipio'; calc(); });
    fp.addEventListener('submit', function (e) { e.preventDefault(); });
    var hoyIso = new Date(hoyUTC).toISOString().slice(0, 10);
    if (hoyUTC >= MIN && hoyUTC <= MAX) ini.value = hoyIso;
    calc();
  }).catch(function () { var o = document.getElementById('p-out'); if (o) o.textContent = 'No se han podido cargar los festivos. Recarga la página.'; });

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

    var ultimo = null, prevTotal = 0;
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
      var plN = el('span', String(total), 'pl-n'); plN.setAttribute('aria-hidden', 'true'); cifra.appendChild(plN);
      cifra.appendChild(el('span', String(total) + ' ', 'salto-l')); cuentaNum(plN, prevTotal, total); prevTotal = total;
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
      if (navigator.share) {
        var bSh = el('button', 'Compartir el plan', 'boton boton-2'); bSh.type = 'button';
        bSh.addEventListener('click', function () {
          navigator.share({ title: document.title, text: total + ' días de descanso pidiendo ' + usados + ' días de vacaciones en ' + l.n + ' (' + D.y + ')', url: location.origin + enlace() }).catch(function () {});
        });
        acc.appendChild(bSh);
      }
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
    var filas = [].slice.call(sec.querySelectorAll('table.locales tbody tr')).map(function (tr) { return { tr: tr, t: norm(tr.cells[0].textContent) }; })
      .concat([].slice.call(sec.querySelectorAll('ul.munis-l li')).map(function (li) { var a = li.querySelector('a'); return { tr: li, t: norm((a || li).textContent) }; }));
    var tablas = [].slice.call(sec.querySelectorAll('table.locales'));
    var listas = [].slice.call(sec.querySelectorAll('ul.munis-l'));
    var t0;
    var aplica = function () {
      var q = norm(inp.value.trim()), n = 0;
      filas.forEach(function (f) { var ok = !q || f.t.indexOf(q) >= 0; f.tr.classList.toggle('oculto', !ok); if (ok) n++; });
      tablas.forEach(function (tb) {
        var hay = !!tb.querySelector('tbody tr:not(.oculto)'), caja = tb.closest('.scroll'), h3 = caja && caja.previousElementSibling;
        if (caja) caja.classList.toggle('oculto', !hay);
        if (h3 && h3.tagName === 'H3') h3.classList.toggle('oculto', !hay);
      });
      listas.forEach(function (ul) {
        var hay = !!ul.querySelector('li:not(.oculto)'), prev = ul.previousElementSibling;
        ul.classList.toggle('oculto', !hay);
        while (prev && prev.tagName !== 'H3') { if (prev.classList.contains('prov-n')) prev.classList.toggle('oculto', !hay); prev = prev.previousElementSibling; }
        if (prev) prev.classList.toggle('oculto', !hay);
      });
      cuenta.textContent = q ? (n ? (n === 1 ? '1 municipio' : n + ' municipios') : 'Ningún municipio con ese nombre en la lista. Puede que todavía no lo hayamos añadido.') : '';
    };
    inp.addEventListener('input', function () { clearTimeout(t0); t0 = setTimeout(aplica, 120); });
  })();

  // ---------- días de clase que quedan (páginas del calendario escolar) ----------
  [].forEach.call(document.querySelectorAll('[data-quedan]'), function (n) {
    var o; try { o = JSON.parse(n.getAttribute('data-quedan')); } catch (e) { return; }
    var fin = utcDe(o.fin), fest = {}, k = 0;
    o.fest.forEach(function (f) { fest[utcDe(f)] = 1; });
    var libres = o.libres.map(function (r) { return [utcDe(r[0]), utcDe(r[1])]; });
    for (var t = Math.max(hoyUTC, utcDe('2026-09-01')); t <= fin; t += 864e5) {
      var w = new Date(t).getUTCDay();
      if (w === 0 || w === 6 || fest[t]) continue;
      if (libres.some(function (r) { return t >= r[0] && t <= r[1]; })) continue;
      k++;
    }
    var q = n.querySelector('.q-n'), tx = n.querySelector('.q-t');
    if (q) cuentaNum(q, 0, k);
    if (tx && k === 1) tx.textContent = tx.textContent.replace('días de clase quedan', 'día de clase queda');
    if (tx && k === 0) { q.textContent = '¡0!'; tx.textContent = 'Se acabó el curso: felices vacaciones.'; }
  });

  // ---------- cuentas atrás: «faltan N días» con la fecha del visitante ----------
  [].forEach.call(document.querySelectorAll('[data-falta]'), function (n) {
    var li = n.closest('li'), fin = n.getAttribute('data-falta-fin');
    var d = Math.round((utcDe(n.getAttribute('data-falta')) - hoyUTC) / 864e5), u = (li && li.querySelector('[data-falta-u]')) || document.querySelector('[data-falta-u="' + n.getAttribute('data-falta') + '"]');
    if (d < 0 && fin && utcDe(fin) >= hoyUTC) { n.textContent = 'Ahora'; n.classList.add('fa-hoy'); if (u) u.textContent = ''; return; }
    if (d < 0) { if (li) li.hidden = true; return; }
    if (d === 0) { n.textContent = '¡Hoy!'; n.classList.add('fa-hoy'); if (u) u.textContent = ''; return; }
    cuentaNum(n, 0, d); if (u) u.textContent = d === 1 ? 'día' : 'días';
  });

  // ---------- ¿es festivo hoy? ----------
  var hoyBox = document.querySelector('[data-hoy]');
  if (hoyBox) cargar(hoyBox.getAttribute('data-src')).then(function (D) {
    var res = document.getElementById('hoy-res'), tit = document.getElementById('hoy-t'), mio = document.getElementById('hoy-mio');
    var comunidades = D.l.filter(function (x) { return !x.c; });
    var fechaTxt = function (t) { var d = new Date(t); return DIAS[d.getUTCDay()] + ' ' + d.getUTCDate() + ' de ' + MESES[d.getUTCMonth()] + ' de ' + d.getUTCFullYear(); };
    var mdDe = function (t) { var d = new Date(t); return pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()); };
    var antesDe = function (t) { for (var k = 0; k < ANTES.length; k++) if (utcDe(ANTES[k][0]) === t) return ANTES[k][1]; return null; };
    var dia = function (t, etiqueta) {
      var bloque = el('div', null, 'hoy-dia'), y = new Date(t).getUTCFullYear(), md = mdDe(t);
      bloque.appendChild(el('h3', cap(etiqueta) + ', ' + fechaTxt(t)));
      if (y !== D.y) {
        var a = antesDe(t);
        bloque.appendChild(el('p', a ? 'Es festivo en toda España: ' + a + '.' : 'No es festivo nacional. Nuestro calendario es de ' + D.y + ': de ' + y + ' solo tenemos las fiestas nacionales que quedan.', a ? 'hoy-si' : 'hoy-no'));
        return bloque;
      }
      var si = [], nombres = {};
      comunidades.forEach(function (c) { var f = festivosDe(D, c)[md]; if (f) { si.push(c); nombres[f] = (nombres[f] || []).concat(c.n); } });
      var locales = D.l.filter(function (x) { return x.c && x.p && x.f && x.f[md]; });
      var zonas = D.l.filter(function (x) { if (!x.c || x.p || !x.f[md]) return false; var cc = comunidades.filter(function (c) { return c.n === x.c; })[0]; return !cc || !cc.f[md]; });
      if (!si.length && !locales.length && !zonas.length) { bloque.appendChild(el('p', 'No es festivo en ninguna comunidad.', 'hoy-no')); return bloque; }
      if (si.length === comunidades.length) bloque.appendChild(el('p', 'Es festivo en toda España: ' + Object.keys(nombres)[0] + '.', 'hoy-si'));
      else if (si.length) Object.keys(nombres).forEach(function (n) { bloque.appendChild(el('p', n + ': festivo en ' + lista(nombres[n]) + '.', 'hoy-si')); });
      else bloque.appendChild(el('p', 'No es festivo en ninguna comunidad entera.', 'hoy-no'));
      zonas.forEach(function (z) { var pz = el('p', null, 'hoy-si'); pz.appendChild(document.createTextNode(z.f[md] + ': festivo en ')); var az = el('a', z.n); az.href = z.u; pz.appendChild(az); pz.appendChild(document.createTextNode('.')); bloque.appendChild(pz); });
      if (locales.length) {
        var p = el('p', null, 'hoy-loc'); p.appendChild(document.createTextNode('Fiesta local en ' + locales.length + (locales.length === 1 ? ' municipio' : ' municipios') + ': '));
        locales.slice(0, 40).forEach(function (x, k) { var a = el('a', x.n); a.href = x.u; p.appendChild(a); p.appendChild(document.createTextNode(k < Math.min(40, locales.length) - 1 ? ', ' : (locales.length > 40 ? ' y ' + (locales.length - 40) + ' más.' : '.'))); });
        bloque.appendChild(p);
      }
      return bloque;
    };
    res.textContent = ''; tit.textContent = 'Hoy y mañana';
    res.appendChild(dia(hoyUTC, 'hoy')); res.appendChild(dia(hoyUTC + 864e5, 'mañana'));
    var pintaMio = function (l) {
      mio.textContent = ''; guarda('dr-lugar', l.id);
      var f = festivosDe(D, l), y0 = new Date(hoyUTC).getUTCFullYear();
      var estado = function (t) { var y = new Date(t).getUTCFullYear(); return y === D.y ? f[mdDe(t)] || null : antesDe(t); };
      var fuera = new Date(hoyUTC).getUTCFullYear() !== D.y, fuera2 = new Date(hoyUTC + 864e5).getUTCFullYear() !== D.y;
      var h = estado(hoyUTC), m = estado(hoyUTC + 864e5);
      var cab = el('p', null, 'mi-donde'); cab.appendChild(el('strong', l.n)); if (l.c) cab.appendChild(document.createTextNode(' · ' + l.c)); mio.appendChild(cab);
      mio.appendChild(el('p', h ? 'Hoy es festivo: ' + h + '.' : (fuera ? 'Hoy no es festivo nacional (de ' + new Date(hoyUTC).getUTCFullYear() + ' no tenemos sus fiestas locales).' : 'Hoy no es festivo.'), h ? 'hoy-si' : 'hoy-no'));
      mio.appendChild(el('p', m ? 'Mañana es festivo: ' + m + '.' : (fuera2 ? 'Mañana no es festivo nacional.' : 'Mañana no es festivo.'), m ? 'hoy-si' : 'hoy-no'));
      var sig = null;
      for (var k = 0; k < ANTES.length && !sig; k++) { var ta = utcDe(ANTES[k][0]); if (ta > hoyUTC + 864e5) sig = [ta, ANTES[k][1]]; }
      if (!sig) { var dias = anioDe(D, f); for (var i = 0; i < dias.length; i++) { var t = Date.UTC(D.y, 0, 1 + i); if (dias[i].f && t > hoyUTC + 864e5) { sig = [t, dias[i].f]; break; } } }
      if (sig) { var n = Math.round((sig[0] - hoyUTC) / 864e5); mio.appendChild(el('p', 'Próximo festivo: ' + fechaTxt(sig[0]).replace(/ de \d{4}$/, '') + ', ' + sig[1] + '. Faltan ' + n + ' días.')); if (taco) taco.ir(sig[0], sig[1]); }
      var a = el('a', 'Ver su calendario', 'boton'); a.href = l.u; var pa = el('p', null, 'acciones'); pa.appendChild(a); mio.appendChild(pa);
    };
    buscador(hoyBox.querySelector('[data-busca]'), D, pintaMio);
    var g = lee('dr-lugar'); if (g && D.porId[g]) pintaMio(D.porId[g]);
  }).catch(function () { var o = document.getElementById('hoy-res'); if (o) o.textContent = 'No se han podido cargar los festivos. Recarga la página.'; });

  // ---------- días entre dos fechas ----------
  var ent = document.querySelector('[data-entre]');
  if (ent) (function () {
    var a = document.getElementById('e-ini'), b = document.getElementById('e-fin'), ult = document.getElementById('e-ult'), out = document.getElementById('e-out');
    var parse = function (v) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : NaN; };
    var prev = 0;
    var calc = function () {
      out.textContent = '';
      var x = parse(a.value), y = parse(b.value);
      if (isNaN(x) || isNaN(y)) { out.appendChild(el('p', 'Elige las dos fechas.')); return; }
      if (y < x) { var t = x; x = y; y = t; }
      var dif = Math.round((y - x) / 864e5), tot = dif + (ult.checked ? 1 : 0), lv = 0, fs = 0;
      var desde = ult.checked ? x : x + 864e5;
      for (var d = desde; d <= y; d += 864e5) { var w = new Date(d).getUTCDay(); if (w === 0 || w === 6) fs++; else lv++; }
      var gr = el('span', String(tot), 'gr'); out.appendChild(gr); cuentaNum(gr, prev, tot); prev = tot;
      out.appendChild(el('p', (tot === 1 ? 'día' : 'días') + (ult.checked ? ', contando los dos días.' : ' de diferencia.')));
      var ul = el('ul');
      ul.appendChild(el('li', Math.floor(tot / 7) + ' semanas' + (tot % 7 ? ' y ' + (tot % 7) + (tot % 7 === 1 ? ' día' : ' días') : '')));
      ul.appendChild(el('li', lv + ' de lunes a viernes y ' + fs + (fs === 1 ? ' de fin de semana' : ' de fin de semana (sábados y domingos)')));
      ul.appendChild(el('li', 'Unos ' + (Math.round(tot / 30.44 * 10) / 10).toString().replace('.', ',') + ' meses, ' + (tot * 24).toLocaleString('es-ES') + ' horas'));
      out.appendChild(ul);
    };
    [a, b, ult].forEach(function (z) { z.addEventListener('input', calc); z.addEventListener('change', calc); });
    ent.addEventListener('submit', function (e) { e.preventDefault(); });
    if (!a.value || parse(a.value) < Date.UTC(2000, 0, 1)) a.value = new Date(hoyUTC).toISOString().slice(0, 10);
    a.value = new Date(hoyUTC).toISOString().slice(0, 10);
    calc();
  })();

  // ---------- calendarios: los festivos se sellan en rojo al llegar a ellos ----------
  if (!quieto && 'IntersectionObserver' in window) {
    var hojasCal = [].slice.call(document.querySelectorAll('.hoja')).filter(function (h) { return !h.closest('[data-plan]'); });
    var obs = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('ve'); obs.unobserve(e.target); } });
    }, { threshold: 0.12 });
    hojasCal.forEach(function (h) {
      var cs = h.querySelectorAll('.mes td.f, .mes td.fp, .mes td.p');
      if (!cs.length) return;
      var hueco = Math.min(70, 2200 / cs.length);
      for (var k = 0; k < cs.length; k++) cs[k].style.animationDelay = Math.round(150 + k * hueco) + 'ms';
      h.classList.add('sellos'); obs.observe(h);
    });
  }

  // ---------- tocar un día del calendario enseña qué fiesta es ----------
  var burbuja = null, burbujaT = null;
  var quitaBurbuja = function () { if (burbuja) { burbuja.remove(); burbuja = null; } clearTimeout(burbujaT); };
  document.addEventListener('click', function (e) {
    var td = e.target.closest && e.target.closest('.mes td[title]');
    quitaBurbuja();
    if (!td) return;
    var r = td.getBoundingClientRect();
    burbuja = el('div', td.getAttribute('title'), 'burbuja'); burbuja.setAttribute('role', 'status');
    document.body.appendChild(burbuja);
    var w = burbuja.offsetWidth, x = r.left + r.width / 2 + window.scrollX, min = window.scrollX + 8 + w / 2, max = window.scrollX + document.documentElement.clientWidth - 8 - w / 2;
    var xc = Math.max(min, Math.min(max, x));
    burbuja.style.left = xc + 'px'; burbuja.style.top = (r.top + window.scrollY) + 'px';
    burbuja.style.setProperty('--flecha', (x - xc) + 'px');
    burbujaT = setTimeout(quitaBurbuja, 4000);
  });
  window.addEventListener('resize', quitaBurbuja);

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
