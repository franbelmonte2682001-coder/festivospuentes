/* Planificador de vacaciones de Días en rojo.
   Dado el calendario de un lugar y un número de días de vacaciones, elige qué días laborables pedir
   para encadenar el máximo descanso. Lo usan la página del planificador (en el navegador) y build.js
   (en Node) para escribir los ejemplos de cada página. Sin dependencias. */
(function (root) {
  'use strict';

  // tipos de día: 'f' festivo, 'w' fin de semana (o domingo si el sábado es laborable), 'l' laborable
  function tipos(dias, sabadoLaborable) {
    return dias.map(function (d) {
      if (d.f) return 'f';
      if (d.w === 0 || (d.w === 6 && !sabadoLaborable)) return 'w';
      return 'l';
    });
  }

  // ganancia = días de descanso que se añaden a las escapadas (los ya contados no vuelven a contar)
  // modo 'escapadas': máximo descanso nuevo por cada día pedido (muchos puentes y fines de semana largos)
  // modo 'viajes': además premia el largo del tramo que resulta (pocas vacaciones, pero largas), hasta 16 días;
  // un viaje que ya tiene días pedidos no se alarga más allá de 16 (mejor empezar otro)
  var TOPE = 16;
  function puntua(modo, ganancia, tramo, coste, alarga) {
    var p = ganancia / coste;
    if (modo !== 'viajes') return p;
    if (alarga && tramo > TOPE) return -1;
    return p * Math.min(tramo, TOPE);
  }

  // bloqueados: días laborables que no se pueden pedir (escapadas que la persona ha quitado); cortan los tramos
  function planificar(tipo, dias, modo, fijos, bloqueados) {
    var n = tipo.length, vac = new Array(n), no = new Array(n), r = dias, i;
    for (i = 0; i < n; i++) { vac[i] = false; no[i] = false; }
    if (bloqueados) for (i = 0; i < bloqueados.length; i++) if (tipo[bloqueados[i]] === 'l') no[bloqueados[i]] = true;
    if (fijos) for (i = 0; i < fijos.length; i++) if (tipo[fijos[i]] === 'l' && !vac[fijos[i]] && !no[fijos[i]]) { vac[fijos[i]] = true; r--; }
    var libre = function (k) { return k >= 0 && k < n && ((tipo[k] !== 'l') || vac[k]); };
    var lejos = new Array(n);
    while (r > 0) {
      // distancia de cada día al día pedido más cercano: en caso de empate, mejor repartir por el año
      var ult = -1e9;
      for (i = 0; i < n; i++) { if (vac[i]) ult = i; lejos[i] = i - ult; }
      ult = 1e9;
      for (i = n - 1; i >= 0; i--) { if (vac[i]) ult = i; lejos[i] = Math.min(lejos[i], ult - i); }
      var mejor = null;
      var mira = function (desde, hasta, tramo, ganancia) {
        var coste = hasta - desde + 1, p = puntua(modo, ganancia, tramo, coste, ganancia < tramo), d = lejos[desde];
        if (p <= 0) return;
        if (!mejor || p > mejor.p + 1e-9 || (Math.abs(p - mejor.p) < 1e-9 && (tramo > mejor.tramo || (tramo === mejor.tramo && d > mejor.d))))
          mejor = { desde: desde, hasta: hasta, tramo: tramo, p: p, d: d };
      };
      for (i = 0; i < n;) {
        if (libre(i) || no[i]) { i++; continue; }
        var s = i, e = i;
        while (e + 1 < n && !libre(e + 1) && !no[e + 1]) e++;
        var L = 0, R = 0, vL = false, vR = false; // un día bloqueado al lado no cuenta como descanso: libre() es falso
        while (libre(s - 1 - L)) { if (vac[s - 1 - L]) vL = true; L++; }
        while (libre(e + 1 + R)) { if (vac[e + 1 + R]) vR = true; R++; }
        var g = e - s + 1, yaL = vL ? L : 0, yaR = vR ? R : 0;
        if (g <= r && (L || R)) mira(s, e, L + g + R, L + g + R - yaL - yaR);
        for (var k = 1; k <= Math.min(r, g - 1); k++) {
          if (L) mira(s, s + k - 1, L + k, L + k - yaL);
          if (R) mira(e - k + 1, e, R + k, R + k - yaR);
        }
        i = e + 1;
      }
      if (!mejor) break;
      for (i = mejor.desde; i <= mejor.hasta; i++) vac[i] = true;
      r -= mejor.hasta - mejor.desde + 1;
    }
    return vac;
  }

  // tramos de descanso que contienen algún día pedido: [{a, b, len, pedir: [índices]}]
  function escapadas(tipo, vac) {
    var n = tipo.length, out = [], i = 0;
    while (i < n) {
      if (tipo[i] === 'l' && !vac[i]) { i++; continue; }
      var a = i, pedir = [];
      while (i < n && (tipo[i] !== 'l' || vac[i])) { if (vac[i]) pedir.push(i); i++; }
      if (pedir.length) out.push({ a: a, b: i - 1, len: i - a, pedir: pedir });
    }
    return out;
  }

  var API = { tipos: tipos, planificar: planificar, escapadas: escapadas };
  root.DiasPlan = API;
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
})(typeof window !== 'undefined' ? window : this);
