// Genera la web estática en dist/. Sin dependencias: `node build.js`.
const fs = require('fs');
const path = require('path');
const { YEAR, COMPROBADO, T, ALL, F, ZONAS, FUENTE_BOE } = require('./data/festivos-2027.js');
const ESCOLAR = require('./data/escolar-2026-2027.js'); // calendario escolar del curso 2026-2027
const PAISES = require('./data/paises.js'); // festivos de otros países, con la regla de su ley
const PLAN = require('./static/plan.js'); // el mismo planificador que usa la página del planificador
// Fiestas locales: un archivo por boletín, data/locales-AAAA-*.txt. Cabecera «# clave: valor» (parent, comprobado, fuente, url);
// una línea por municipio «Nombre|MM-DD[ letra del día][ nombre de la fiesta]|MM-DD…»; «! Nombre» = municipio que se deja fuera.
// «> Núcleo|MM-DD|MM-DD» debajo de un municipio = núcleo suyo con otras fiestas locales; se cuenta en la página del municipio.
const LETRA = { L: 'lunes', M: 'martes', X: 'miércoles', J: 'jueves', V: 'viernes', S: 'sábado', D: 'domingo' };
const MUNIS = fs.readdirSync(path.join(__dirname, 'data')).filter(f => f.startsWith(`locales-${YEAR}-`) && f.endsWith('.txt')).sort().map(f => {
  const g = { archivo: f, municipios: [], fuera: [] }; let zona = null; // «@ slug» = isla o territorio de las líneas que siguen
  for (const linea of fs.readFileSync(path.join(__dirname, 'data', f), 'utf8').split('\n').map(s => s.trim()).filter(Boolean)) {
    const cab = linea.match(/^# (\w+): (.+)$/);
    if (cab) g[cab[1]] = cab[2];
    else if (linea.startsWith('! ')) g.fuera.push(linea.slice(2));
    else if (linea.startsWith('@ ')) zona = linea.slice(2);
    else if (linea.startsWith('> ')) {
      const [nucleo, ...ds] = linea.slice(2).split('|'); const mu = g.municipios[g.municipios.length - 1];
      if (!mu || !nucleo || ds.length !== 2 || !ds.every(d => /^\d\d-\d\d$/.test(d))) throw new Error(`${f}: no entiendo «${linea}»`);
      mu.nucleos.push({ nombre: nucleo, fechas: ds });
    }
    else {
      const [nom, ...fechas] = linea.split('|'), [, nombre, slug] = nom.match(/^(.+?)(?: \{([a-z0-9-]+)\})?$/); // «Nombre {direccion}» = nombre corregido que conserva su dirección
      g.municipios.push({ nombre, slug, zona, nucleos: [], locales: fechas.map(x => { const k = x.match(/^(\d\d-\d\d)(?: ([LMXJVSD]))?(?: (.+))?$/); if (!k) throw new Error(`${f}: no entiendo «${linea}»`); return [k[1], k[2] ? LETRA[k[2]] : null, k[3] || null]; }) });
    }
  }
  for (const k of ['parent', 'comprobado', 'fuente', 'url']) if (!g[k]) throw new Error(`${f}: falta la cabecera ${k}`);
  g.fuente = { texto: g.fuente, url: g.url };
  return g;
});

const SITE = (process.env.SITE_URL || process.env.URL || 'https://festivospuentes.com').replace(/\/$/, '');
const NETLIFY_APP = 'https://calendario-laboral-festivos.netlify.app'; // dirección antigua: se redirige al dominio propio
// Contador de visitas sin cookies (Fran: «Solo el contador», 25 dic 2026). Para quitarlo: CONTADOR = '' y su párrafo del aviso legal.
const CONTADOR = `<script type="module" src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token": "9e9bc7a6849941d1a2170de9de0815ab"}'></script>`;
const ADSENSE = 'pub-3888206236683945'; // cuenta de AdSense de Fran: meta de verificación y ads.txt (de momento sin anuncios ni cookies)
const MARCA = 'Días en rojo';
const OUT = path.join(__dirname, 'dist');
const HOY = new Date().toISOString().slice(0, 10);

const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const TIPO = { N: 'Nacional', A: 'Autonómica', I: 'Insular', L: 'Local' };
const N_DIAS = 365;

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const pad = n => String(n).padStart(2, '0');
const plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
function lista(xs) {
  if (xs.length <= 1) return xs.join('');
  const ult = xs[xs.length - 1];
  return xs.slice(0, -1).join(', ') + (/^h?i(?![aeouáéóú])/i.test(ult.replace(/^(<[^>]+>)+/, '')) ? ' e ' : ' y ') + ult;
}

// ---------- calendario base ----------
const DAYS = [];
for (let i = 0; i < N_DIAS; i++) {
  const d = new Date(Date.UTC(YEAR, 0, 1 + i));
  DAYS.push({ i, m: d.getUTCMonth(), d: d.getUTCDate(), w: d.getUTCDay(), md: pad(d.getUTCMonth() + 1) + '-' + pad(d.getUTCDate()) });
}
if (DAYS[N_DIAS - 1].md !== '12-31') throw new Error('Año con otra longitud');
const IDX = new Map(DAYS.map(x => [x.md, x.i]));
const largo = i => `${DIAS[DAYS[i].w]} ${DAYS[i].d} de ${MESES[DAYS[i].m]}`;
const corto = i => `${DAYS[i].d} de ${MESES[DAYS[i].m]}`;
const iso = i => `${YEAR}-${DAYS[i].md}`;
function rango(a, b) {
  return DAYS[a].m === DAYS[b].m
    ? `del ${DIAS[DAYS[a].w]} ${DAYS[a].d} al ${largo(b)}`
    : `del ${largo(a)} al ${largo(b)}`;
}
function listaDias(idx) {
  const mismoMes = idx.every(i => DAYS[i].m === DAYS[idx[0]].m);
  if (!mismoMes) return lista(idx.map(i => 'el ' + largo(i)));
  return lista(idx.map(i => `el ${DIAS[DAYS[i].w]} ${DAYS[i].d}`)) + ' de ' + MESES[DAYS[idx[0]].m];
}

// ---------- festivos por lugar ----------
const porCodigo = new Map(T.map(t => [t.code, t]));
function mapaBase(code) {
  const m = new Map();
  for (const [md, nombre, tipo, cs] of F) {
    if (!cs.includes(code)) continue;
    if (m.has(md)) throw new Error(`Festivo repetido ${md} en ${code}`);
    m.set(md, { nombre, tipo });
  }
  return m;
}
function ordenar(m) { return new Map([...m].sort((a, b) => (a[0] < b[0] ? -1 : 1))); }

function analizar(fm, domingos) { // domingos: en otros países hay festivos que caen en domingo y no se mueven
  const days = DAYS.map(x => ({ ...x, fest: fm.get(x.md) || null }));
  for (const x of days) x.free = x.w === 0 || x.w === 6 || !!x.fest;
  const runs = [];
  for (let i = 0; i < N_DIAS;) {
    if (!days[i].free) { i++; continue; }
    let j = i; while (j + 1 < N_DIAS && days[j + 1].free) j++;
    runs.push({ a: i, b: j }); i = j + 1;
  }
  const planes = [];
  for (const r of runs) {
    let cur = r.b; const pedir = [];
    for (;;) {
      const s = cur + 1; if (s >= N_DIAS) break;
      let e = s; while (e + 1 < N_DIAS && !days[e + 1].free) e++;
      if (e + 1 >= N_DIAS) break;
      if (pedir.length + (e - s + 1) > 3) break;
      for (let j = s; j <= e; j++) pedir.push(j);
      let b = e + 1; while (b + 1 < N_DIAS && days[b + 1].free) b++;
      cur = b;
      const len = b - r.a + 1, k = pedir.length;
      if (k === 1 || (k === 2 && len >= 6) || (k === 3 && len >= 9)) planes.push({ k, pedir: [...pedir], a: r.a, b, len });
    }
  }
  planes.sort((x, y) => x.pedir[0] - y.pedir[0] || x.k - y.k);
  const largos = runs.filter(r => r.b - r.a + 1 >= 3).map(r => ({ ...r, len: r.b - r.a + 1 }));
  const labMes = Array(12).fill(0);
  for (const x of days) if (x.w >= 1 && x.w <= 5 && !x.fest) labMes[x.m]++;
  const festivos = days.filter(x => x.fest);
  if (!domingos && festivos.some(x => x.w === 0)) throw new Error('Hay un festivo en domingo: revisar datos');
  return {
    days, planes, largos, labMes, festivos,
    puentes: planes.filter(p => p.k === 1),
    mas: planes.filter(p => p.k > 1),
    labTotal: labMes.reduce((a, b) => a + b, 0),
    entreSemana: festivos.filter(x => x.w >= 1 && x.w <= 5).length,
    enSabado: festivos.filter(x => x.w === 6).length,
  };
}

const BASE = `/calendario-laboral-${YEAR}/`;
const LUGARES = [];
for (const t of T) {
  const fm = ordenar(mapaBase(t.code));
  LUGARES.push({ kind: 'ccaa', id: t.slug, code: t.code, slug: t.slug, nombre: t.nombre, de: t.de, en: t.en, path: BASE + t.slug + '/', fm, hijos: [] });
}
const ccaa = code => LUGARES.find(l => l.kind === 'ccaa' && l.code === code);
for (const z of ZONAS) {
  const p = ccaa(z.parent); const fm = mapaBase(z.parent);
  (z.remove || []).forEach(k => { if (!fm.delete(k)) throw new Error('No existe ' + k); });
  z.add.forEach(([md, nombre, tipo]) => { if (fm.has(md)) throw new Error('Choque ' + md); fm.set(md, { nombre, tipo }); });
  const l = { kind: 'zona', tipo: z.tipo, id: p.slug + '-' + z.slug, slug: z.slug, nombre: z.nombre, de: z.de, en: z.en, parent: p, path: p.path + z.slug + '/', fm: ordenar(fm), propios: z.add.map(a => a[0]), quita: z.remove || [] };
  p.hijos.push(l); LUGARES.push(l);
}
const slugify = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const GRUPOS = [];
for (const g of MUNIS) {
  const p = ccaa(g.parent); const grupo = { parent: p, fuente: g.fuente, comprobado: g.comprobado, lugares: [], fuera: g.fuera, nombre: g.grupo || null }; // «# grupo: Provincia» en la cabecera del archivo
  GRUPOS.push(grupo);
  for (const mu of g.municipios) {
    const base = mu.zona ? LUGARES.find(x => x.kind === 'zona' && x.parent === p && x.slug === mu.zona) : null;
    if (mu.zona && !base) throw new Error(`${mu.nombre}: no existe la zona ${mu.zona}`);
    const fm = base ? new Map(base.fm) : mapaBase(g.parent); const slug = mu.slug || slugify(mu.nombre);
    if (mu.locales.length !== 2) throw new Error('Cada municipio lleva 2 fiestas locales: ' + mu.nombre);
    mu.locales.forEach(([md, dia, nombre]) => {
      if (!IDX.has(md)) throw new Error(`Fecha ${md} en ${mu.nombre}`);
      const real = DIAS[DAYS[IDX.get(md)].w];
      if (dia && real !== dia) throw new Error(`${mu.nombre}: el ${md} es ${real} y el boletín dice ${dia}`);
      if (real === 'domingo') throw new Error(`${mu.nombre}: el ${md} cae en domingo; revisar el boletín`);
      if (fm.has(md)) throw new Error(`${mu.nombre}: el ${md} ya es festivo de la comunidad`);
      fm.set(md, { nombre: nombre || 'Fiesta local', tipo: 'L', sinNombre: !nombre });
    });
    const comunes = base ? new Map(base.fm) : mapaBase(g.parent);
    for (const n of mu.nucleos) for (const md of n.fechas) {
      if (!IDX.has(md)) throw new Error(`Fecha ${md} en ${n.nombre} (${mu.nombre})`);
      if (DIAS[DAYS[IDX.get(md)].w] === 'domingo') throw new Error(`${n.nombre} (${mu.nombre}): el ${md} cae en domingo; revisar el boletín`);
      if (comunes.has(md)) throw new Error(`${n.nombre} (${mu.nombre}): el ${md} ya es festivo de la comunidad`);
    }
    if (p.hijos.some(h => h.slug === slug)) throw new Error('Municipio repetido: ' + slug);
    const l = { kind: 'muni', tipo: 'municipio', id: p.slug + '-' + slug, slug, nombre: mu.nombre, de: mu.de || 'de ' + mu.nombre, en: mu.en || 'en ' + mu.nombre, parent: p, path: p.path + slug + '/', fm: ordenar(fm), propios: mu.locales.map(a => a[0]), quita: [], fuente: g.fuente, comprobado: g.comprobado, base, nucleos: mu.nucleos, grupo: g.grupo || null, rotulo: g.rotulo || 'provincia', grupoDe: g.grupode || null };
    p.hijos.push(l); LUGARES.push(l); grupo.lugares.push(l);
  }
}
// provincia de los municipios que el boletín agrupa por comarcas (Cataluña), según la lista del INE
const PROV_COMARCA = new Map(fs.readFileSync(path.join(__dirname, 'data', 'provincias-cataluna.txt'), 'utf8').split('\n').filter(s => s && !s.startsWith('#')).map(s => s.split('|')));
for (const g of GRUPOS) {
  if (!g.lugares.some(l => l.rotulo === 'comarca')) continue;
  for (const l of g.lugares) { l.prov = PROV_COMARCA.get(l.nombre); if (!l.prov) throw new Error('Sin provincia en provincias-cataluna.txt: ' + l.nombre); }
  for (const n of g.fuera) if (!PROV_COMARCA.has(n)) throw new Error('Sin provincia en provincias-cataluna.txt: ' + n);
}
for (const l of LUGARES) l.an = analizar(l.fm);

// ---------- comprobaciones de los datos ----------
(function comprobar() {
  const err = m => { throw new Error('Comprobación de datos: ' + m); };
  for (const l of LUGARES) {
    const n = l.fm.size;
    const esperado = l.kind === 'muni' ? 14 : (l.kind === 'ccaa' && l.code === 'CAN' ? 11 : 12);
    if (n !== esperado) err(`${l.nombre} tiene ${n} festivos y deberían ser ${esperado}`);
  }
  const comunes = F.filter(f => f[3].length === ALL.length);
  if (comunes.length !== 9) err('Deben ser 9 festivos comunes');
  // Días de la semana que da el propio BOE o el calendario: 1-ene viernes, 12-oct martes, 25-dic sábado.
  const dw = md => DAYS[IDX.get(md)].w;
  if (dw('01-01') !== 5 || dw('10-12') !== 2 || dw('12-25') !== 6 || dw('08-16') !== 1) err('Días de la semana');
  // Festivos entre semana (10 en general; 9 en Cataluña, C. Valenciana y Canarias sin la fiesta insular).
  for (const l of LUGARES.filter(l => l.kind === 'ccaa')) {
    const esp = ['CAT', 'VAL', 'CAN'].includes(l.code) ? 9 : 10;
    if (l.an.entreSemana !== esp) err(`${l.nombre}: ${l.an.entreSemana} festivos entre semana, esperados ${esp}`);
  }
  const p = (code, md) => ccaa(code).an.puentes.find(x => DAYS[x.pedir[0]].md === md);
  const debe = (code, md, len) => { const x = p(code, md); if (!x || x.len !== len) err(`Puente ${md} en ${code}: ${x ? x.len : 'no sale'}, esperado ${len}`); };
  debe('CLM', '05-28', 5); debe('CAT', '06-25', 4); debe('CEU', '08-06', 4); debe('PVA', '10-08', 4);
  for (const t of T) { debe(t.code, '12-07', 5); if (t.code !== 'EXT') debe(t.code, '10-11', 4); }
  if (p('EXT', '10-11')) err('Extremadura no tiene puente el 11 de octubre (es festivo)');
  if (!ccaa('PVA').an.mas.some(x => x.k === 2 && x.len === 6)) err('País Vasco: 6 días con 2 pedidos');
  if (ccaa('MAD').an.labTotal !== 251) err('Madrid: laborables L-V ' + ccaa('MAD').an.labTotal);
})();

// ---------- piezas de HTML ----------
const url = p => SITE + p;
// «la Comunidad de Madrid», «el País Vasco»: el nombre como se dice dentro de una frase
const conArt = l => l.en.replace(/^en /, '');
function donde(codes, frase) {
  if (codes.length === ALL.length) return 'Toda España';
  const nombres = cs => cs.map(c => frase ? conArt(ccaa(c)) : porCodigo.get(c).nombre);
  if (codes.length >= 13) return 'Toda España salvo ' + lista(ALL.filter(c => !codes.includes(c)).map(c => conArt(ccaa(c))));
  return lista(nombres(codes));
}

function tablaMes(m, celda, grande) {
  let h = `<table class="mes${grande ? ' mes-g' : ''}"><caption>${cap(MESES[m])}</caption><thead><tr>`;
  ['L', 'M', 'X', 'J', 'V', 'S', 'D'].forEach((x, i) => { h += `<th scope="col"${i > 4 ? ' class="w"' : ''}><abbr title="${cap(DIAS[(i + 1) % 7])}">${x}</abbr></th>`; });
  h += '</tr></thead><tbody><tr>';
  const ds = DAYS.filter(x => x.m === m);
  const hueco = (ds[0].w + 6) % 7;
  for (let k = 0; k < hueco; k++) h += '<td></td>';
  let col = hueco;
  for (const x of ds) {
    if (col === 7) { h += '</tr><tr>'; col = 0; }
    const c = celda(x) || {};
    const cls = [c.cls || '', x.w === 0 || x.w === 6 ? 'w' : ''].filter(Boolean).join(' ');
    h += `<td${cls ? ` class="${cls}"` : ''}${c.title ? ` title="${esc(c.title)}"` : ''}>${x.d}</td>`;
    col++;
  }
  while (col++ < 7) h += '<td></td>';
  return h + '</tr></tbody></table>';
}
function planificador(celda) {
  return '<div class="hoja"><div class="meses">' + MESES.map((_, m) => tablaMes(m, celda)).join('') + '</div></div>';
}
function celdaLugar(l) {
  const pedir = new Set(l.an.puentes.map(p => p.pedir[0]));
  return x => {
    const f = l.fm.get(x.md);
    if (f) return { cls: 'f' + (f.tipo === 'L' || f.tipo === 'I' ? ' fl' : ''), title: `${f.nombre} (${TIPO[f.tipo].toLowerCase()})` };
    if (pedir.has(x.i)) return { cls: 'p', title: 'Día para pedir y hacer puente' };
    return null;
  };
}
const LEY_ALGUNAS = '<li><span class="k fp">1</span> Festivo solo en algunas comunidades</li>';
const leyenda = (extra, puente) => `<ul class="leyenda"><li><span class="k f">1</span> Festivo</li>${extra || ''}${puente ? '<li><span class="k p">1</span> Si lo pides, haces puente</li>' : ''}</ul>`;

const fechaTabla = i => `<time datetime="${iso(i)}">${cap(DIAS[DAYS[i].w].slice(0, 3))} ${DAYS[i].d} de ${MESES[DAYS[i].m]}</time>`;
// Los que caen en sábado o domingo van en gris. Solo se dice de quién es la fiesta cuando no es de toda España.
function tablaFestivos(l) {
  const de = x => x.fest.tipo === 'N' || x.fest.sinNombre ? '' : ` <span class="amb amb-${x.fest.tipo}">${TIPO[x.fest.tipo].toLowerCase()}</span>`;
  return `<div class="scroll"><table class="datos fest"><thead><tr><th scope="col">Fecha</th><th scope="col">Fiesta</th></tr></thead><tbody>${l.an.festivos.map(x => `<tr${x.w === 0 || x.w === 6 ? ' class="finde"' : ''}><td class="nb">${fechaTabla(x.i)}</td><td>${esc(x.fest.nombre)}${de(x)}</td></tr>`).join('')}</tbody></table></div>`;
}
// «Lun 4 y mar 5 de enero», «20 al 28 de marzo»: en las tablas de puentes van cortas para que quepan en una línea
const pideCorto = idx => {
  const dia = i => `${DIAS[DAYS[i].w].slice(0, 3)} ${DAYS[i].d}`, z = idx[idx.length - 1];
  if (idx.length > 2 && z - idx[0] === idx.length - 1) return cap(`${dia(idx[0])}${DAYS[idx[0]].m === DAYS[z].m ? '' : ` de ${MESES[DAYS[idx[0]].m]}`} a ${dia(z)} de ${MESES[DAYS[z].m]}`);
  const ms = [...new Set(idx.map(i => DAYS[i].m))];
  return cap(lista(ms.map(m => `${lista(idx.filter(i => DAYS[i].m === m).map(dia))} de ${MESES[m]}`)));
};
const descansoCorto = (a, b) => DAYS[a].m === DAYS[b].m ? `${DAYS[a].d} al ${DAYS[b].d} de ${MESES[DAYS[b].m]}` : `${DAYS[a].d} de ${MESES[DAYS[a].m]} al ${DAYS[b].d} de ${MESES[DAYS[b].m]}`;
function tablaPuentes(ps) {
  return `<div class="scroll"><table class="datos pu"><thead><tr><th scope="col">Pides</th><th scope="col">Descansas</th><th scope="col">Días</th></tr></thead><tbody>${ps.map(p => `<tr><td>${p.pedir.length ? pideCorto(p.pedir) : 'Nada'}</td><td>${descansoCorto(p.a, p.b)}</td><td class="c">${p.len}</td></tr>`).join('')}</tbody></table></div>`;
}
function tablaLaborables(l) {
  let h = '<table class="datos num"><thead><tr><th scope="col">Mes</th><th scope="col">Días laborables</th><th scope="col">Festivos entre semana</th></tr></thead><tbody>';
  MESES.forEach((mes, m) => {
    const fs_ = l.an.festivos.filter(x => x.m === m && x.w >= 1 && x.w <= 5);
    h += `<tr><td><a href="/festivos-${YEAR}/${mes}/">${cap(mes)}</a></td><td>${l.an.labMes[m]}</td><td>${fs_.map(x => x.d).join(', ')}</td></tr>`;
  });
  return h + `</tbody><tfoot><tr><th scope="row">Todo ${YEAR}</th><td>${l.an.labTotal}</td><td>${l.an.entreSemana}</td></tr></tfoot></table>`;
}
const pliega = (titulo, html) => `<details class="mas"><summary>${titulo}</summary>${html}</details>`;

function ics(l) {
  const L = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Dias en rojo//Festivos ' + YEAR + '//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', `X-WR-CALNAME:Festivos ${YEAR} ${l.de}`];
  for (const x of l.an.festivos) {
    const fin = new Date(Date.UTC(YEAR, x.m, x.d + 1));
    L.push('BEGIN:VEVENT', `UID:${YEAR}${pad(x.m + 1)}${pad(x.d)}-${l.id}@diasenrojo`, `DTSTAMP:${COMPROBADO.replace(/-/g, '')}T000000Z`,
      `DTSTART;VALUE=DATE:${YEAR}${pad(x.m + 1)}${pad(x.d)}`, `DTEND;VALUE=DATE:${fin.getUTCFullYear()}${pad(fin.getUTCMonth() + 1)}${pad(fin.getUTCDate())}`,
      `SUMMARY:${x.fest.nombre.replace(/([,;])/g, '\\$1')} (festivo)`, 'TRANSP:TRANSPARENT', 'END:VEVENT');
  }
  L.push('END:VCALENDAR');
  return L.join('\r\n') + '\r\n';
}

// ---------- planes de vacaciones (ejemplos fijos en cada página) ----------
function planDe(l, n, modo) {
  const tipo = PLAN.tipos(l.an.days.map(x => ({ w: x.w, f: x.fest ? 1 : null })), false);
  const es = PLAN.escapadas(tipo, PLAN.planificar(tipo, n, modo || 'escapadas'));
  return { es, total: es.reduce((t, e) => t + e.len, 0), pedidos: es.reduce((t, e) => t + e.pedir.length, 0) };
}
function pedidosTxt(idx) {
  const g = []; let a = idx[0], b = idx[0];
  for (let k = 1; k <= idx.length; k++) {
    if (k < idx.length && idx[k] === b + 1) { b = idx[k]; continue; }
    g.push(a === b ? 'el ' + largo(a) : rango(a, b));
    if (k < idx.length) a = b = idx[k];
  }
  return lista(g);
}
const tramoTxt = e => `${rango(e.a, e.b)} (${plural(e.len, 'día', 'días')}, pidiendo ${pedidosTxt(e.pedir)})`;

// ---------- plantilla ----------
const CCAAS = LUGARES.filter(l => l.kind === 'ccaa');
const RUTA_PLAN = `/planificador-vacaciones-${YEAR}/`;
const RUTA_DATOS = `/datos/lugares-${YEAR}.json`;
const RUTA_CAL = `/calendario-${YEAR}/`;
const pdfDe = l => `/pdf/calendario-${YEAR}-${l ? l.slug : 'espana'}.pdf`;
const RUTA_BLANCA = `/semana-blanca-${YEAR}/`, RUTA_QUEDAN = '/cuantos-dias-de-clase-quedan/', RUTA_VUELTA = `/vuelta-al-cole-enero-${YEAR}/`,
  RUTA_SSCOLE = `/vacaciones-escolares-semana-santa-${YEAR}/`, RUTA_FINCURSO = `/fin-de-curso-${YEAR}/`;
const RUTA_FL = `/fiestas-locales-${YEAR}/`;
const gruposProv = () => GRUPOS.filter(g => g.nombre && g.lugares.length && g.lugares[0].rotulo !== 'comarca');
const rutaProv = nombre => `${RUTA_FL}${slugify(nombre)}/`;
// provincias con página propia: las de los boletines provinciales y las que salen de juntar comarcas (Cataluña)
let provTodas = null;
const gruposProvTodos = () => {
  if (provTodas) return provTodas;
  const m = new Map();
  const de = (k, g) => { if (!m.has(k)) m.set(k, { nombre: k, parent: g.parent, fuente: g.fuente, comprobado: g.comprobado, lugares: [], fuera: [], porComarca: true }); return m.get(k); };
  for (const g of GRUPOS) {
    if (!g.lugares.some(l => l.rotulo === 'comarca')) continue;
    for (const l of g.lugares) de(l.prov, g).lugares.push(l);
    for (const n of g.fuera) de(PROV_COMARCA.get(n), g).fuera.push(n);
  }
  return (provTodas = [...gruposProv(), ...m.values()]);
};
const provDe = l => l.kind === 'muni' ? (l.rotulo === 'comarca' ? l.prov : l.grupo) : null;
let csvMasPuentes = '';
const RUTA_MASP = `/municipios-con-mas-puentes-${YEAR}/`, CSV_MASP = `/datos/puentes-por-municipio-${YEAR}.csv`;
const RUTA_ESC = '/calendario-escolar-2026-2027/', RUTA_HOY = '/es-festivo-hoy/', RUTA_CARNAVAL = `/carnaval-${YEAR}/`, RUTA_ENTRE = '/dias-entre-fechas/', RUTA_FALTA = '/cuanto-falta/', RUTA_EMPRESA = `/calendario-laboral-empresa-${YEAR}/`, RUTA_FINDE = `/festivos-en-sabado-o-domingo-${YEAR}/`;
// [ruta, nombre, nombre corto (barra de abajo en el móvil), prefijos de las páginas que cuentan como esa sección]
const NAV = [
  ['/', 'Calendario', 'Calendario', [BASE]],
  [RUTA_PLAN, 'Planificador', 'Planificar', []],
  [`/puentes-${YEAR}/`, 'Puentes', 'Puentes', [`/puentes-${YEAR}/`]],
  [`/dias-laborables-${YEAR}/`, 'Días laborables', 'Laborables', []],
  [`/festivos-${YEAR}/`, 'Mes a mes', 'Meses', [`/festivos-${YEAR}/`]],
];
const navItem = ruta => ([p, t, c, pre]) => {
  const cur = p === ruta ? ' aria-current="page"' : pre.some(x => ruta.startsWith(x)) ? ' aria-current="true"' : '';
  return `<li><a href="${p}"${cur}><span class="nl">${t}</span>${c !== t ? `<span class="nc">${c}</span>` : ''}</a></li>`;
};
const paginas = [], escribirDespues = [];
const versionDe = f => require('crypto').createHash('md5').update(fs.readFileSync(path.join(__dirname, 'static', f))).digest('hex').slice(0, 8);
const V_CSS = process.env.V_CSS || versionDe('estilos.css'), V_JS = process.env.V_JS || versionDe('app.js'), V_EMPRESA = versionDe('empresa.js'), V_PAIS = versionDe('pais.js'), V_BLANCA = versionDe('blanca.js'), V_DIA = versionDe('dia.js'), V_COLE = versionDe('cole.js');

// enlace al calendario escolar desde una página del calendario laboral: [ruta, «de …»] o null
function enlaceEscolar(l) {
  const cc = l.kind === 'ccaa' ? l : l.parent;
  if (ESCOLAR[cc.id]) return [`${RUTA_ESC}${cc.slug}/`, cc.de];
  const provs = Object.values(ESCOLAR).filter(e => e.ccaa === cc.id); if (!provs.length) return null;
  const e = l.grupo && provs.find(x => x.provincia === l.grupo);
  return e ? [`${RUTA_ESC}${cc.slug}/${e.slug}/`, 'de ' + e.provincia] : [`${RUTA_ESC}${cc.slug}/`, cc.de];
}
// Municipios que se quedan en la web pero fuera de Google. Fran dijo sí el 31 dic 2026 (AdSense: «Contenido de poco valor»). Para deshacerlo: SACAR_PUEBLOS=0. Se llena más abajo, junto a CELEBRA.
let FUERA = new Set();
function pagina({ ruta, titulo, desc, cuerpo, migas, clase, scripts, ldExtra, lang }) {
  const canon = url(ruta);
  const ld = migas && migas.length ? `<script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [['Inicio', '/'], ...migas].map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: url(p) })),
  })}</script>` : `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', name: MARCA, url: url('/'), inLanguage: 'es-ES' })}</script>`;
  cuerpo = cuerpo.replace(/<h1>[^<]*<\/h1>/, h => h.replace('2026-2027', '<span class="nb">2026-2027</span>'));
  const html = `<!doctype html>
<html lang="${lang || 'es'}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="google-adsense-account" content="ca-${ADSENSE}">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${canon}">
${FUERA.has(ruta) ? '<meta name="googlebot" content="noindex">\n' : ''}<meta property="og:type" content="website">
<meta property="og:locale" content="${(lang || 'es-ES').replace('-', '_')}">
<meta property="og:site_name" content="${MARCA}">
<meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${canon}">
<meta property="og:image" content="${url('/compartir.png')}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Días en rojo: calendario laboral 2027 con festivos, puentes y fiestas locales">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#ffffff">
<link rel="icon" href="/favicon.ico" sizes="48x48">
<link rel="icon" href="/icono-96.png" type="image/png" sizes="96x96">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/icono-180.png">
<link rel="manifest" href="/manifest.webmanifest">
<meta name="apple-mobile-web-app-title" content="Días en rojo">
<link rel="preload" href="/besley.woff2" as="font" type="font/woff2" crossorigin>
<link rel="preload" href="/franklin.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/estilos.css?v=${V_CSS}">
${ld}${(ldExtra || []).map(o => `<script type="application/ld+json">${JSON.stringify(o)}</script>`).join('')}
</head>
<body${clase ? ` class="${clase}"` : ''}>
<a class="salto" href="#contenido">Ir al contenido</a>
<header class="cab">
<div class="ancho cab-in">
<a class="marca" href="/">Días en <b>rojo</b></a>
<nav class="nav" aria-label="Secciones"><ul>${NAV.map(navItem(ruta)).join('')}</ul></nav>
</div>
</header>
<main id="contenido">
${migas && migas.length ? `<nav class="migas" aria-label="Estás en"><div class="ancho"><a href="/">Inicio</a>${migas.slice(0, -1).map(([n, p]) => ` <span aria-hidden="true">/</span> <a href="${p}">${esc(n)}</a>`).join('')} <span aria-hidden="true">/</span> <span>${esc(migas[migas.length - 1][0])}</span></div></nav>` : ''}
${cuerpo}
</main>
<footer class="pie">
<div class="ancho">
<p class="pie-t">Calendario laboral ${YEAR} por comunidad</p>
<ul class="pie-l">${CCAAS.map(l => `<li><a href="${l.path}">${esc(l.nombre)}</a></li>`).join('')}</ul>
<p class="pie-n">No somos una página oficial. Las fechas salen del BOE y de los boletines de cada comunidad y provincia; tu empresa puede tener otro calendario.</p>
<p class="pie-n pie-mas"><a href="${RUTA_HOY}">¿Es festivo hoy?</a> <a href="${RUTA_FL}">Fiestas locales ${YEAR}</a> <a href="${RUTA_ESC}">Calendario escolar 2026-2027</a> ${Date.now() < Date.UTC(YEAR, 0, 13) ? `<a href="${RUTA_VUELTA}">Vuelta al cole en enero</a> ` : ''}<a href="${RUTA_BLANCA}">Semana Blanca ${YEAR}</a> <a href="/puentes-${YEAR}/semana-santa/">Semana Santa ${YEAR}</a> <a href="${RUTA_CARNAVAL}">Carnaval ${YEAR}</a> <a href="${RUTA_CAL}">Calendario ${YEAR} para imprimir</a> <a href="/puentes-${YEAR}/">Puentes ${YEAR}</a> <a href="${RUTA_MASP}">Municipios con más puentes</a> <a href="${RUTA_PLAN}">Planificador de vacaciones</a> <a href="${RUTA_EMPRESA}">Calendario de empresa</a> <a href="${RUTA_FALTA}">¿Cuánto falta?</a> <a href="${RUTA_ENTRE}">Días entre dos fechas</a> <a href="/dias-inhabiles-${YEAR}/">Días inhábiles ${YEAR}</a> <a href="/san-jose-${YEAR}/">San José</a> <a href="/san-juan-${YEAR}/">San Juan</a> <a href="/16-de-agosto-${YEAR}/">16 de agosto</a> <a href="${RUTA_FINDE}">Festivos en sábado</a> <a href="/festivos-${YEAR}/">Festivos mes a mes</a></p>
<p class="pie-inst" hidden><button class="boton instalar" type="button">Añadir ${MARCA} a la pantalla de inicio</button></p>
<p class="pie-n"><a href="/fuentes/">Fuentes y método</a> <a href="/aviso-legal/">Aviso legal y privacidad</a> <a href="/aviso-legal/#contacto">Contacto: avisa de un error</a> <a href="/datos/festivos-${YEAR}.json">Datos en JSON</a></p>
</div>
</footer>
${(scripts || []).map(x => `<script src="${x}" defer></script>`).join('')}<script src="/app.js?v=${V_JS}" defer></script>
${CONTADOR}
</body>
</html>
`;
  paginas.push({ ruta, html });
}

const opcionesCcaa = (id, def) => `<select id="${id}">${CCAAS.map(c => { const zs = c.hijos.filter(h => h.kind === 'zona'); const o = `<option value="${c.id}"${c.id === def ? ' selected' : ''}>${esc(c.nombre)}</option>`; return zs.length ? `<optgroup label="${esc(c.nombre)}">${o}${zs.map(h => `<option value="${h.id}">${esc(h.nombre)}</option>`).join('')}</optgroup>` : o; }).join('')}</select>`;
const opcionesTer = (id, def) => `<select id="${id}">${CCAAS.map(c => { const o = `<option value="${c.id}"${c.id === def ? ' selected' : ''}>${esc(c.nombre)}${c.hijos.some(h => h.kind === 'muni') ? ' (sin fiestas locales)' : ''}</option>`; return c.hijos.length ? `<optgroup label="${esc(c.nombre)}">${o}${c.hijos.map(h => `<option value="${h.id}">${esc(h.nombre)}</option>`).join('')}</optgroup>` : o; }).join('')}</select>`;
// títulos y descripciones para el buscador: cortos, sin repetirse y con las fechas de las fiestas locales
let NOMBRES_REP = null;
const deUnico = l => {
  if (!NOMBRES_REP) { const c = new Map(); for (const x of LUGARES) if (x.kind === 'muni') c.set(x.nombre, (c.get(x.nombre) || 0) + 1); NOMBRES_REP = new Set([...c].filter(([, n]) => n > 1).map(([k]) => k)); }
  return l.kind === 'muni' && NOMBRES_REP.has(l.nombre) ? `${l.de} (${l.grupo || l.parent.nombre})` : l.de;
};
const enUnico = l => l.kind === 'muni' && deUnico(l) !== l.de ? `${l.en} (${l.grupo || l.parent.nombre})` : l.en;
const tituloLugar = l => {
  const de = deUnico(l);
  if (l.kind === 'muni') for (const t of [`Calendario laboral ${YEAR} ${de}: festivos y PDF`, `Calendario laboral ${YEAR} ${de} (PDF)`]) if (t.length <= 65) return t;
  for (const t of [`Calendario laboral ${YEAR} ${de}: festivos y puentes`, `Calendario laboral ${YEAR} ${de}`, `Festivos ${YEAR} ${de}`]) if (t.length <= 62) return t;
  return `Festivos ${YEAR} ${de}`;
};
const descLugar = (l, an) => {
  const pu = 'los puentes';
  if (l.kind !== 'muni') {
    const d = `Los ${l.fm.size} festivos de ${YEAR} ${l.en}, ${pu} y ${an.labTotal} días laborables, con el calendario mes a mes. Datos del BOE.`;
    return d.length <= 158 ? d : `Los ${l.fm.size} festivos de ${YEAR} ${l.en}, ${pu} y ${an.labTotal} días laborables. Datos del BOE.`;
  }
  const fl = an.festivos.filter(x => l.propios.includes(x.md));
  const fechas = n => lista(fl.map(x => corto(x.i) + (n && !x.fest.sinNombre ? ` (${x.fest.nombre})` : '')));
  const en = enUnico(l);
  const ops = [
    `Fiestas locales ${YEAR} ${en}: ${fechas(true)}. Sus ${l.fm.size} festivos, ${pu} y ${an.labTotal} días laborables. Calendario para imprimir en PDF.`,
    `Fiestas locales ${YEAR} ${en}: ${fechas(false)}. Sus ${l.fm.size} festivos, ${pu} y ${an.labTotal} días laborables. Calendario para imprimir en PDF.`,
    `Fiestas locales ${YEAR} ${en}: ${fechas(false)}. Sus ${l.fm.size} festivos, ${pu} y ${an.labTotal} días laborables.`,
  ];
  return ops.find(d => d.length <= 158) || ops[2];
};
const busca = (id, ph) => `<div class="busca" data-busca><label class="salto-l" for="${id}-q">Municipio, isla o comunidad</label><input id="${id}-q" type="search" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="false" aria-controls="${id}-lista" aria-autocomplete="list" placeholder="${esc(ph)}"><ul id="${id}-lista" class="busca-l" role="listbox" hidden></ul></div>`;
// ¿es festivo ese día en tu municipio? (static/dia.js); data-empresa es la puerta por la que app.js le pasa sus herramientas
const miDia = mds => `<section class="hoy" data-empresa data-dias="${mds.join(',')}" data-src="${RUTA_DATOS}"><h2>¿Es festivo en tu municipio?</h2>
<div class="hoy-lugar">${busca('dia', 'Escribe tu municipio')}<div id="dia-res" aria-live="polite" style="margin-top:1rem"></div></div>
</section>
`;
const comprobadoTxt = f => { const [a, m, d] = f.split('-'); return `${+d} de ${MESES[+m - 1]} de ${a}`; };

// ---------- portada ----------
(function portada() {
  const comunes = new Map(F.filter(f => f[3].length === ALL.length).map(f => [f[0], f[1]]));
  const parcial = new Map();
  for (const [md, nombre, , cs] of F) if (cs.length !== ALL.length) parcial.set(md, [...(parcial.get(md) || []), `${nombre}: ${donde(cs)}`]);
  const celda = x => comunes.has(x.md) ? { cls: 'f', title: comunes.get(x.md) + ' (toda España)' }
    : parcial.has(x.md) ? { cls: 'fp', title: parcial.get(x.md).join(' · ') } : null;
  const cuerpo = `<section class="portada">
<div class="ancho">
<h1>Calendario laboral ${YEAR}</h1>
<p class="entrada">Con las fiestas locales de ${LUGARES.filter(l => l.kind === 'muni').length.toLocaleString('es-ES')} municipios.</p>
<div class="cuenta"><div class="taco" id="taco" aria-hidden="true" title="Toca para verlo otra vez" hidden></div><p id="prox" class="prox" hidden></p></div>
<div class="mi" data-mi data-src="${RUTA_DATOS}">
<p class="mi-t">¿Dónde trabajas?</p>
${busca('mi', 'Escribe tu municipio o tu comunidad')}
<div class="mi-res" id="mi-res" aria-live="polite"></div>
</div>
</div>
</section>
<div class="ancho">
${planificador(celda)}
${leyenda(LEY_ALGUNAS)}
<p class="acciones"><button type="button" class="boton" data-imprimir>Imprimir</button> <a class="boton boton-2" href="${RUTA_CAL}">Calendario ${YEAR} en PDF</a></p>

<section id="comunidades">
<h2>Elige tu comunidad</h2>
<ul class="fichas">
${CCAAS.map(l => `<li><a href="${l.path}">${esc(l.nombre)}</a> <span>${l.an.festivos.filter(x => !comunes.has(x.md)).map(x => `${x.d} ${MESES[x.m].slice(0, 3)}`).join(', ')}</span></li>`).join('\n')}
</ul>
<p class="nota">Al lado, los festivos que no son de toda España.${ccaa('CAN') ? ' En Canarias falta el de cada isla.' : ''}</p>
</section>

<section id="ciudades"><h2>Calendario laboral ${YEAR} de tu ciudad</h2>
${(xs => `<ul class="ciudades">${xs.slice(0, 24).join('')}</ul>${pliega('Más ciudades', `<ul class="ciudades">${xs.slice(24).join('')}</ul>`)}`)(['madrid-madrid-capital', 'cataluna-barcelona', 'comunidad-valenciana-valencia', 'andalucia-sevilla', 'aragon-zaragoza', 'andalucia-malaga', 'murcia-murcia-capital', 'baleares-palma-de-mallorca', 'canarias-las-palmas-de-gran-canaria', 'pais-vasco-bilbao', 'comunidad-valenciana-alicante', 'andalucia-cordoba', 'galicia-vigo', 'asturias-gijon', 'cataluna-l-hospitalet-de-llobregat', 'galicia-a-coruna', 'andalucia-granada', 'comunidad-valenciana-elche', 'pais-vasco-vitoria-gasteiz', 'asturias-oviedo', 'castilla-y-leon-valladolid', 'castilla-y-leon-burgos', 'castilla-y-leon-salamanca', 'castilla-y-leon-avila', 'castilla-y-leon-zamora', 'castilla-y-leon-palencia', 'castilla-y-leon-soria', 'castilla-y-leon-segovia', 'castilla-la-mancha-albacete', 'castilla-la-mancha-ciudad-real', 'castilla-la-mancha-cuenca', 'castilla-la-mancha-puertollano', 'castilla-la-mancha-guadalajara', 'castilla-la-mancha-toledo', 'castilla-la-mancha-talavera-de-la-reina', 'navarra-pamplona-iruna', 'cataluna-badalona', 'murcia-cartagena', 'cataluna-terrassa', 'andalucia-jerez-de-la-frontera', 'cataluna-sabadell', 'canarias-santa-cruz-de-tenerife', 'pais-vasco-donostia-san-sebastian', 'madrid-mostoles', 'madrid-alcala-de-henares', 'andalucia-almeria', 'madrid-fuenlabrada', 'madrid-leganes', 'cantabria-santander', 'comunidad-valenciana-castellon-de-la-plana', 'madrid-getafe', 'la-rioja-logrono', 'extremadura-badajoz', 'andalucia-huelva', 'andalucia-marbella', 'cataluna-lleida', 'cataluna-tarragona', 'andalucia-cadiz', 'cataluna-mataro', 'cataluna-girona', 'cataluna-reus', 'aragon-huesca', 'aragon-teruel', 'extremadura-caceres', 'andalucia-jaen', 'galicia-lugo', 'galicia-ourense'].map(id => LUGARES.find(l => l.id === id)).filter(Boolean).map(l => `<li><a href="${l.path}">${esc(l.nombre.replace(/ capital$/, ''))}</a></li>`))}
</section>

<section id="festivos">
<h2>Festivos de ${YEAR}</h2>
<div class="scroll"><table class="datos fest"><thead><tr><th scope="col">Fecha</th><th scope="col">Fiesta</th></tr></thead><tbody>
${F.filter(f => f[3].length > 1).sort((a, b) => IDX.get(a[0]) - IDX.get(b[0])).map(([md, n, , cs]) => { const i = IDX.get(md), w = DAYS[i].w; return `<tr${w === 0 || w === 6 ? ' class="finde"' : ''}><td class="nb">${fechaTabla(i)}</td><td>${esc(n)}${cs.length === ALL.length ? '' : `<span class="solo">${esc(donde(cs))}</span>`}</td></tr>`; }).join('\n')}
</tbody></table></div>
</section>

<section id="puentes">
<h2>Puentes para casi todos</h2>
${tablaPuentes(ccaa('MAD').an.puentes.filter(p => CCAAS.filter(l => l.code !== 'EXT').every(l => l.an.puentes.some(q => q.pedir[0] === p.pedir[0] && q.len === p.len))))}
<p>En Extremadura el 11 de octubre ya es fiesta. Hay más en <a href="/puentes-${YEAR}/">puentes de ${YEAR}</a>.</p>
</section>

<section id="lo-mas"><h2>Más cosas</h2>
<ul class="lista-g">${[
    [RUTA_EMPRESA, 'Calendario para tu empresa'], [RUTA_PLAN, 'Planificador de vacaciones'], [`/puentes-${YEAR}/semana-santa/`, `Semana Santa ${YEAR}`], [`/dias-laborables-${YEAR}/`, 'Contar días laborables'],
    [RUTA_ESC, 'Calendario escolar'], [RUTA_VUELTA, 'Vuelta al cole en enero'], [RUTA_BLANCA, `Semana Blanca ${YEAR}`], [RUTA_SSCOLE, 'Semana Santa en los colegios'], [RUTA_FINCURSO, 'Fin de curso'], [RUTA_FL, 'Fiestas locales por provincia'], [RUTA_HOY, '¿Es festivo hoy?'], [RUTA_FINDE, 'Festivos que caen en sábado'],
    [`/dias-inhabiles-${YEAR}/`, 'Días inhábiles'], [RUTA_ENTRE, 'Días entre dos fechas'], [RUTA_CARNAVAL, `Carnaval ${YEAR}`], [RUTA_FALTA, '¿Cuánto falta?']].map(([h, n]) => `<li><a href="${h}">${n}</a></li>`).join('')}</ul>
</section>
<p class="nota">Fuente: <a href="${FUENTE_BOE.url}" rel="noopener">${esc(FUENTE_BOE.texto)}</a>. Datos comprobados el ${comprobadoTxt(COMPROBADO)}.</p>
</div>
<script type="application/json" id="fx">${JSON.stringify([...comunes].map(([md, n]) => [iso(IDX.get(md)), n, largo(IDX.get(md))]))}</script>`;
  pagina({ ruta: '/', titulo: `Calendario laboral ${YEAR}: festivos y puentes por comunidad`, desc: `Calendario laboral de ${YEAR} en España: los 9 festivos comunes, los de cada comunidad autónoma, los puentes del año y los días laborables. Datos del BOE.`, cuerpo, clase: 'inicio' });
})();

// ---------- páginas de cada lugar ----------
// Enlace a la otra web de Fran, Reparte Vacaciones (dijo que sí el 25 dic 2026). Una línea debajo de los festivos en municipios, islas, comunidades
// y /festivos-AÑO/; nunca en las escolares ni en las legales. En los municipios lleva nofollow: son miles y no se trata de fabricar enlaces.
const enlaceEquipo = (l = null) => l && l.kind === 'ccaa'
  ? `<p class="equipo">¿Organizas un equipo? En nuestra otra web hay un <a href="https://repartevacaciones.com/cuadrante-vacaciones-${YEAR}-excel">cuadrante de vacaciones ${YEAR}</a> en Excel y en PDF, con los festivos ${esc(l.de)}.</p>`
  : `<p class="equipo">¿Organizas un equipo? En nuestra otra web puedes <a href="https://repartevacaciones.com/"${l ? ' rel="nofollow"' : ''}>repartir sus vacaciones de ${YEAR}</a>.</p>`;
// Los días por los que más se pregunta y que aquí se trabajan
function noFiesta(l) {
  const ss = `/puentes-${YEAR}/semana-santa/`;
  const xs = [['03-19', 'San José', `/san-jose-${YEAR}/`], ['03-25', 'el Jueves Santo', ss], ['03-29', 'el Lunes de Pascua', ss], ['08-16', 'el lunes 16 de agosto', `/16-de-agosto-${YEAR}/`]].filter(([md]) => !l.fm.has(md));
  if (!xs.length) return '';
  return `<p>${cap(l.en)} se trabaja ${lista(xs.map(([md, n, ruta]) => {
    const loc = l.kind === 'ccaa' ? l.hijos.filter(h => h.kind === 'muni' && h.propios.includes(md)).length : 0;
    const par = [/16/.test(n) ? '' : corto(IDX.get(md)), loc ? `salvo en <a href="${ruta}">${plural(loc, 'municipio', 'municipios')}</a>` : ''].filter(Boolean).join(', ');
    return `<strong>${n}</strong>${par ? ` (${par})` : ''}`;
  }))}.</p>`;
}
// Una frase en catalán en las páginas de Cataluña, para quien busca «calendari laboral 2027» o «festius 2027»
const CA_DIES = ['diumenge', 'dilluns', 'dimarts', 'dimecres', 'dijous', 'divendres', 'dissabte'];
const CA_MESOS = ['de gener', 'de febrer', 'de març', "d'abril", 'de maig', 'de juny', 'de juliol', "d'agost", 'de setembre', "d'octubre", 'de novembre', 'de desembre'];
const caData = i => `el ${CA_DIES[DAYS[i].w]} ${DAYS[i].d} ${CA_MESOS[DAYS[i].m]}`;
const caDe = n => { const m = n.match(/^(El|Els|La|Les|L') ?(.+)$/); if (m && !/^Les$/.test(n)) return { El: 'del ', Els: 'dels ', La: 'de la ', Les: 'de les ', "L'": "de l'" }[m[1]] + m[2]; return /^[AEIOUÀÈÉÍÒÓÚaeiou]/.test(n) ? "d'" + n : 'de ' + n; };
function fraseCatala(l, propios) {
  if (l.kind === 'ccaa' && l.code === 'CAT') return `<p class="ca" lang="ca">Calendari laboral ${YEAR} de Catalunya: ${l.fm.size} festius, més les 2 festes locals de cada municipi. Busca el teu municipi a la llista.</p>`;
  if (l.kind !== 'muni' || l.parent.code !== 'CAT' || propios.length !== 2) return '';
  return `<p class="ca" lang="ca">Calendari laboral ${YEAR} ${esc(caDe(l.nombre))}: els 12 festius ${l.base ? "de la Val d'Aran" : 'de Catalunya'} i 2 festes locals, ${caData(propios[0].i)} i ${caData(propios[1].i)}.</p>`;
}
// ---------- municipios grandes y coincidencias entre municipios ----------
// Municipios de 20.000 habitantes o más (INE), en orden de población. Se emparejan por nombre; si hay varios con el mismo, solo con la provincia de NOMBRE_REPETIDO.
const claveNombre = n => { const m = n.match(/^(.*), (.*)$/); return slugify(m ? (m[2].endsWith("'") ? m[2] + m[1] : `${m[2]} ${m[1]}`) : n); };
const NOMBRE_REPETIDO = { Torrent: 'Valencia', Arroyomolinos: 'madrid', Cieza: 'murcia', Mieres: 'asturias' }, NOMBRE_NUESTRO = { Madrid: 'Madrid capital', Murcia: 'Murcia capital', Palma: 'Palma de Mallorca', Eivissa: 'Ibiza (Eivissa)', 'Ciutadella de Menorca': 'Ciutadella', Maó: 'Mahón (Maó)', Cangas: 'Cangas de Morrazo' };
const zonaDe = l => provDe(l) || l.parent.id;
const [GRANDES, SIN_EMPAREJAR] = (() => {
  const porClave = new Map();
  for (const l of LUGARES) if (l.kind === 'muni') for (const k of new Set([l.nombre, ...l.nombre.split('/')].map(claveNombre))) porClave.set(k, [...(porClave.get(k) || []), l]);
  const si = [], no = [];
  for (const n of fs.readFileSync(path.join(__dirname, 'data/municipios-grandes.txt'), 'utf8').split('\n').filter(x => x && x[0] !== '#').join('|').split('|')) {
    let c = [...new Set([NOMBRE_NUESTRO[n] || n, ...n.split('/')].flatMap(x => porClave.get(claveNombre(x)) || []))];
    if (NOMBRE_REPETIDO[n]) c = c.filter(l => slugify(zonaDe(l)) === slugify(NOMBRE_REPETIDO[n]));
    if (c.length === 1) si.push(c[0]); else no.push(`${n} (${c.map(l => l.id).join(', ') || 'no está'})`);
  }
  return [si, no];
})();
const ES_GRANDE = new Set(GRANDES);
if (process.env.VER) console.log('Grandes sin emparejar:', SIN_EMPAREJAR.length, SIN_EMPAREJAR.join(' | '), '\n', GRANDES.map(l => l.id).join(' '));
const ORDEN_GRANDE = new Map(GRANDES.map((l, i) => [l, i]));
const POR_ZONA = new Map();
for (const l of LUGARES) if (l.kind === 'muni') { const z = zonaDe(l); if (!POR_ZONA.has(z)) POR_ZONA.set(z, []); POR_ZONA.get(z).push(l); }
const antesGrandes = (a, b) => (ORDEN_GRANDE.get(a) ?? 1e4) - (ORDEN_GRANDE.get(b) ?? 1e4) || a.nombre.localeCompare(b.nombre, 'es');
// Lo que hace distinto al calendario de este municipio: para qué sirven sus dos fiestas, con quién las comparte y en qué se diferencia de la ciudad grande de su zona.
function coincidencias(l) {
  const vec = POR_ZONA.get(zonaDe(l)).filter(x => x !== l), pv = provDe(l), donde_ = pv ? `en la provincia de ${esc(pv)}` : l.parent.en;
  if (!vec.length) return '';
  const enl = x => `<a href="${x.path}">${esc(x.nombre)}</a>`, LIB = i => { const x = DAYS[i]; return !x || x.w === 0 || x.w === 6 || l.fm.has(x.md); };
  const fechas = l.propios.map(md => {
    const i = IDX.get(md), w = DAYS[i].w;
    let a = i, b = i; while (LIB(a - 1) && a > 0) a--; while (LIB(b + 1) && b < DAYS.length - 1) b++;
    let uso;
    if (w === 6) uso = 'Si no trabajas los sábados, no ganas día libre.';
    else if (b - a + 1 >= 3) uso = `${b - a + 1} días seguidos sin pedir nada, ${rango(a, b)}.`;
    else if (w === 2) uso = `Pidiendo el lunes ${DAYS[i - 1].d} salen 4 días seguidos.`;
    else if (w === 4) uso = `Pidiendo el viernes ${DAYS[i + 1].d} salen 4 días seguidos.`;
    else uso = 'Queda suelto entre semana.';
    const igual = vec.filter(x => x.propios.includes(md)).sort(antesGrandes);
    const quien = !igual.length ? `Nadie más lo celebra ${donde_}.` : `También en ${lista(igual.slice(0, 4).map(enl).concat(igual.length > 4 ? [plural(igual.length - 4, 'municipio más', 'municipios más')] : []))}.`;
    const c = (CELEBRA[l.id] || {})[md];
    return `<li><strong>${cap(largo(i))}.</strong> ${c ? `${esc(c.txt.replace(/\.$/, ''))} (<a href="${esc(c.url)}" rel="noopener">${c.quien || 'según el ayuntamiento'}</a>). ` : ''}${uso} ${quien}</li>`;
  });
  const g = [l, ...vec].sort(antesGrandes)[0];
  let dif = '';
  if (g !== l && ES_GRANDE.has(g)) {
    const mias = l.propios.filter(md => !g.fm.has(md)), suyas = g.propios.filter(md => !l.fm.has(md));
    const f = (ms, ni) => { const xs = ms.map(md => `el ${largo(IDX.get(md))}`); return ni ? xs.join(' ni ') : lista(xs); };
    dif = !mias.length && !suyas.length ? `<p>${enl(g)} tiene las mismas.</p>` : `<p>¿Trabajas en ${enl(g)}?${suyas.length ? ` Allí libras ${f(suyas)}` : ''}${mias.length ? `${suyas.length ? ', pero no' : ' Allí no libras'} ${f(mias, true)}` : ''}.</p>`;
  }
  return `<section id="locales-uso"><h2>Las 2 fiestas ${l.de}</h2><ul>${fechas.join('')}</ul>${dif}</section>`;
}
// ---------- municipios a fondo ----------
// Páginas con lo propio del municipio por delante (sus dos fiestas con su tira de días y los pueblos de al lado) y sin las tablas que son iguales en toda la comunidad.
// Lista en data/municipios-a-fondo.txt. Los que lindan con cada uno, en data/vecinos.json (límites del IGN, CC BY 4.0; lo hace herramientas/vecinos.py).
const INI = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
const A_FONDO = new Set(fs.readFileSync(path.join(__dirname, 'data/municipios-a-fondo.txt'), 'utf8').split('\n').map(x => x.trim()).filter(x => x && x[0] !== '#'));
const VECINOS = require('./data/vecinos.json'), POR_ID = new Map(LUGARES.map(l => [l.id, l]));
for (const id of A_FONDO) if (!POR_ID.has(id) || !(VECINOS[id] || []).some(v => POR_ID.has(v))) throw new Error('Municipio a fondo sin datos: ' + id);
// Qué día es en el calendario. No dice que el pueblo lo celebre por eso: el boletín catalán solo da la fecha.
const QUE_DIA = { '01-22': 'el día de San Vicente', '01-25': 'el día de la Conversión de San Pablo', '02-02': 'la Candelaria', '02-04': 'Jueves Lardero', '02-05': 'Santa Águeda', '02-08': 'lunes de Carnaval', '03-19': 'San José', '03-30': 'el martes de Pascua', '05-03': 'el día de la Santa Cruz', '05-07': 'el viernes después de la Ascensión', '05-11': 'San Anastasio', '05-17': 'lunes de Pentecostés, la Segunda Pascua', '05-20': 'San Baudilio', '05-28': 'el viernes siguiente al Corpus', '06-25': 'el día después de San Juan', '06-29': 'San Pedro', '07-16': 'la Virgen del Carmen', '07-24': 'Santa Cristina', '07-26': 'Santa Ana', '08-05': 'la Virgen de las Nieves', '08-06': 'el día de los santos Justo y Pastor', '08-10': 'San Lorenzo', '08-16': 'el lunes después de la Asunción', '08-20': 'San Bernardo', '08-30': 'San Félix', '08-31': 'San Ramón Nonato', '09-08': 'el día de la Natividad de la Virgen', '09-21': 'San Mateo', '09-24': 'la Mercè', '09-29': 'San Miguel', '10-11': 'la víspera de la Fiesta Nacional', '11-11': 'San Martín', '11-18': 'San Román', '12-07': 'la víspera de la Inmaculada', '12-14': 'San Nicasio' };
const CELEBRA = require('./data/que-se-celebra.js');
for (const [id, o] of Object.entries(CELEBRA)) for (const md of Object.keys(o)) if (!POR_ID.has(id) || !POR_ID.get(id).propios.includes(md)) throw new Error(`Fiesta que no cuadra: ${id} ${md}`);
if (process.env.SACAR_PUEBLOS !== '0') {
  // Se quedan: 20.000 habitantes o más, los que explican su fiesta, los a fondo y los que ya han traído clics de Google.
  const CON_CLICS = new Set(fs.readFileSync(path.join(__dirname, 'data/municipios-con-clics.txt'), 'utf8').split('\n').map(x => x.trim()).filter(x => x && x[0] !== '#'));
  for (const id of CON_CLICS) if (!POR_ID.has(id)) throw new Error('Municipio con clics que no existe: ' + id);
  const munis = LUGARES.filter(l => l.kind === 'muni'), queda = l => ES_GRANDE.has(l) || CELEBRA[l.id] || A_FONDO.has(l.id) || CON_CLICS.has(l.id);
  FUERA = new Set(munis.filter(l => !queda(l)).map(l => l.path));
  console.log(`Fuera de Google: ${FUERA.size} municipios; se quedan ${munis.length - FUERA.size}`);
}
function aFondo(l) {
  const enl = x => `<a href="${x.path}">${esc(x.nombre)}</a>`, pv = provDe(l), donde_ = pv ? `en la provincia de ${esc(pv)}` : l.parent.en;
  const lindan = VECINOS[l.id].map(v => POR_ID.get(v)).filter(Boolean).sort(antesGrandes), zona = POR_ZONA.get(zonaDe(l)).filter(x => x !== l).sort(antesGrandes);
  // 1. sus dos fiestas
  const bloques = [];
  for (const md of l.propios) {
    const i = IDX.get(md), o = DAYS[i].w === 6 ? null : opcionesMomento(l, i, 2)[0];
    const prev = bloques[bloques.length - 1];
    if (o && prev && prev.o && prev.o.a === o.a && prev.o.b === o.b) prev.mds.push(md); else bloques.push({ mds: [md], o });
  }
  const fiestas = bloques.map(({ mds, o }) => {
    const partes = [];
    for (const md of mds) { const f = l.fm.get(md), c = (CELEBRA[l.id] || {})[md]; if (c) partes.push(`${esc((mds.length > 1 ? c.txt.replace(/^Es /, `El ${DAYS[IDX.get(md)].d} es `) : c.txt).replace(/\.$/, ''))} (<a href="${c.url}" rel="noopener">${c.quien || 'según el ayuntamiento'}</a>).`); else if (f.sinNombre && QUE_DIA[md]) partes.push(mds.length > 1 ? `El ${DAYS[IDX.get(md)].d} es ${QUE_DIA[md]}.` : `Es ${QUE_DIA[md]}.`); }
    if (!o) partes.push('Cae en sábado: si no lo trabajas, no ganas día libre.');
    else partes.push(o.k ? `Pidiendo ${pedidosTxt(o.pedir)} salen <strong>${o.len} días seguidos</strong>.` : `Salen <strong>${o.len} días seguidos</strong> sin pedir nada.`);
    const libra = x => mds.some(md => x.propios.includes(md)), lado = lindan.filter(libra), otros = zona.filter(x => libra(x) && !lado.includes(x));
    if (lado.length) partes.push(`Al lado ${lado.length === 1 ? 'también libra' : 'también libran'} ${lista(lado.slice(0, 5).map(enl))}.`);
    if (otros.length) partes.push(otros.length <= 3 ? `${cap(donde_)} ${lado.length ? 'se suma' : 'también libra'}${otros.length > 1 ? 'n' : ''} ${lista(otros.map(enl))}.` : `${cap(donde_)} libran otros ${otros.length} municipios, como ${lista(otros.slice(0, 2).map(enl))}.`);
    if (!lado.length && !otros.length) partes.push(`No vemos otro municipio con esta fiesta ${donde_}.`);
    return `<h3>${cap(lista(mds.map(md => largo(IDX.get(md)))))}</h3>\n<p>${partes.join(' ')}</p>${o ? regla(l, o) : ''}`;
  });
  // 2. los que lindan y, si no está, la ciudad grande de la provincia
  const vec = lindan.slice(0, 8); if (zona.length && ES_GRANDE.has(zona[0]) && antesGrandes(zona[0], l) < 0 && !vec.includes(zona[0])) vec.push(zona[0]);
  const fechaCorta = md => { const x = DAYS[IDX.get(md)]; return `${x.d}\u00a0${MESES[x.m].slice(0, 3)}`; };
  const filas = vec.map(x => { const n = x.propios.filter(md => l.fm.has(md)).length;
    return `<tr><td>${enl(x)}</td><td>${x.propios.map(md => l.fm.has(md) ? `<b>${fechaCorta(md)}</b>` : fechaCorta(md)).join(' y ')}</td><td>${n === 2 ? 'Las dos' : n ? 'Una' : 'Ninguna'}</td></tr>`; });
  const mismas = vec.filter(x => x.propios.every(md => l.fm.has(md)));
  return `<section id="locales-uso"><h2>Qué dan de sí las fiestas ${l.de}</h2>
${fiestas.join('\n')}
</section>
<section id="cerca"><h2>Si trabajas en el pueblo de al lado</h2>
<p>${mismas.length ? `Con ${lista(mismas.map(x => esc(x.nombre)))} coinciden las dos fiestas.` : `Ninguno de estos libra los mismos dos días que ${esc(l.nombre)}.`} Vale la fiesta del sitio donde trabajas, no la de donde vives.</p>
<div class="scroll"><table class="datos"><thead><tr><th scope="col">Municipio</th><th scope="col">Fiestas locales</th><th scope="col">Coinciden</th></tr></thead><tbody>${filas.join('')}</tbody></table></div>
</section>`;
}
function puentesAFondo(l) {
  const p = l.parent;
  const menos = MESES.map((m, k) => [m, l.an.labMes[k], p.an.labMes[k]]).filter(x => x[1] !== x[2]);
  return `<section id="puentes">
<h2>Puentes y días laborables</h2>
<p>Además de los de sus fiestas, ${l.en} tienes los <a href="${p.path}#puentes">puentes de ${esc(p.nombre)}</a>. Con 5 días de vacaciones salen <strong>${planDe(l, 5).total} días de descanso</strong>: <a href="${RUTA_PLAN}?l=${l.id}">mira cuáles pedir</a>.</p>
<p>Se trabajan <strong>${l.an.labTotal} días</strong> de lunes a viernes.${menos.length ? ` ${cap(lista(menos.map((x, k) => k ? `${x[0]}, en ${x[1]}` : `${x[0]} se queda en ${x[1]}`)))}; el resto, <a href="${p.path}#laborables">como en toda ${esc(p.nombre)}</a>.` : ''}</p>
</section>`;
}
// ---------- lo propio de cada comunidad: ciudades, fechas locales, 2026 y vecinas ----------
const { F26, FUENTE_2026 } = require('./data/festivos-2026.js');
for (const c of CCAAS) { const n = F26.filter(f => f[2].includes(c.code)).length; if (n !== (c.code === 'CAN' ? 11 : 12)) throw new Error(`Festivos de 2026 en ${c.nombre}: ${n}`); }
const w26 = md => new Date(Date.UTC(2026, +md.slice(0, 2) - 1, +md.slice(3))).getUTCDay();
const largo26 = md => `${DIAS[w26(md)]} ${+md.slice(3)} de ${MESES[+md.slice(0, 2) - 1]}`;
const lab26 = (m, code) => { let n = 0; for (let d = 1; d <= new Date(Date.UTC(2026, m + 1, 0)).getUTCDate(); d++) { const md = `${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`, w = w26(md); if (w > 0 && w < 6 && !F26.some(f => f[0] === md && (code ? f[2].includes(code) : f[2].length === ALL.length))) n++; } return n; };
// La misma fiesta puede tener otro nombre o fecha de un año a otro (traslados al lunes)
const claveFiesta = n => /Asunci|15 de agosto/.test(n) ? 'asuncion' : /Sacrificio/.test(n) ? 'sacrificio' : slugify(n);
const MOVIL = new Set(['jueves-santo', 'viernes-santo', 'lunes-de-pascua', 'corpus-christi', 'sacrificio', 'fiesta-del-eid-fitr']);
const VECINAS = { AND: 'EXT CLM MUR', ARA: 'CAT VAL CLM CYL RIO NAV', AST: 'GAL CYL CNT', BAL: 'CAT VAL', CAN: 'AND MAD', CNT: 'AST CYL PVA', CLM: 'MAD CYL ARA VAL MUR AND EXT', CYL: 'GAL AST CNT PVA RIO ARA CLM MAD EXT', CAT: 'ARA VAL', EXT: 'CYL CLM AND', GAL: 'AST CYL', MAD: 'CLM CYL', MUR: 'VAL CLM AND', NAV: 'PVA RIO ARA', PVA: 'CNT CYL RIO NAV', RIO: 'PVA NAV ARA CYL', VAL: 'CAT ARA CLM MUR', CEU: 'AND MEL', MEL: 'AND CEU' };
function propioCcaa(l) {
  const de26 = F26.filter(f => f[2].includes(l.code)), de27 = l.an.festivos;
  const claves = new Map();
  for (const f of de26) claves.set(claveFiesta(f[1]), { a: f });
  for (const x of de27) { const k = claveFiesta(x.fest.nombre); claves.set(k, { ...(claves.get(k) || {}), b: x }); }
  const filas = [...claves].map(([k, { a, b }]) => {
    const nombre = k === 'asuncion' ? 'Asunción de la Virgen' : (b ? b.fest.nombre : a[1]);
    const falta = (md, w) => MOVIL.has(k) ? 'No es festivo' : w === 0 ? 'Cae en domingo' : 'No es festivo';
    const c26 = a ? cap(largo26(a[0])) : falta(b.md, w26(b.md)), c27 = b ? cap(largo(b.i)) + (k === 'asuncion' && b.md !== '08-16' ? ', en su lugar' : '') : falta(a[0], DAYS[IDX.get(a[0])].w);
    return { orden: b ? b.md : a[0], html: `<tr><td>${esc(nombre)}</td><td>${c26}</td><td>${c27}</td></tr>` };
  }).sort((x, y) => x.orden < y.orden ? -1 : 1);
  const es26 = de26.filter(f => w26(f[0]) > 0 && w26(f[0]) < 6).length, es27 = l.an.entreSemana;
  const tot26 = MESES.reduce((n, _, m) => n + lab26(m, l.code), 0), dif = l.an.labTotal - tot26;
  const cambia = `<section id="cambios-2026"><h2>Comparado con 2026</h2>
<p>${es27 === es26 ? `Los mismos festivos entre semana, ${es27}` : `${es27} festivos entre semana; en 2026 fueron ${es26}`}. Se trabaja ${dif === 0 ? 'lo mismo' : `${plural(Math.abs(dif), 'día', 'días')} ${dif > 0 ? 'más' : 'menos'}`}: ${l.an.labTotal} días.</p>
${pliega('Comparar fiesta a fiesta', `<table class="datos"><thead><tr><th scope="col">Fiesta</th><th scope="col">2026</th><th scope="col">${YEAR}</th></tr></thead><tbody>${filas.map(f => f.html).join('')}</tbody></table><p class="nota">Festivos de 2026: <a href="${FUENTE_2026.url}" rel="noopener">${esc(FUENTE_2026.texto)}</a>.</p>`)}</section>`;
  const vec = VECINAS[l.code].split(' ').map(c => CCAAS.find(x => x.code === c));
  const lineas = vec.map(v => {
    const aqui = de27.filter(x => !v.fm.has(x.md)), alli = v.an.festivos.filter(x => !l.fm.has(x.md)), t = xs => lista(xs.map(x => corto(x.i)));
    return `<tr><td><a href="${v.path}">${esc(v.nombre)}</a></td><td>${aqui.length ? cap(t(aqui)) : 'Ninguno'}</td><td>${alli.length ? cap(t(alli)) : 'Ninguno'}</td></tr>`;
  });
  const isla = l.code === 'CAN' || l.code === 'BAL' || l.code === 'CEU' || l.code === 'MEL';
  const vecinas = `<section id="vecinas"><h2>Si trabajas en ${isla ? 'otra comunidad' : 'la comunidad de al lado'}</h2>
<div class="scroll"><table class="datos"><thead><tr><th scope="col">Comunidad</th><th scope="col">Solo aquí</th><th scope="col">Solo allí</th></tr></thead><tbody>${lineas.join('')}</tbody></table></div></section>`;
  const munis = l.hijos.filter(h => h.kind === 'muni');
  if (!munis.length) return cambia + '\n' + vecinas;
  const gr = GRANDES.filter(g => g.parent === l).slice(0, 12);
  const ciudades = gr.length > 1 ? `<section id="ciudades"><h2>Ciudades ${l.de}</h2>
<div class="scroll"><table class="datos"><thead><tr><th scope="col">Ciudad</th><th scope="col">Fiestas locales de ${YEAR}</th><th scope="col">Días laborables</th></tr></thead><tbody>${gr.map(g => `<tr><td><a href="${g.path}">${esc(g.nombre.replace(/ capital$/, ''))}</a></td><td>${cap(g.propios.map(md => largo(IDX.get(md))).join(' y '))}</td><td class="c">${g.an.labTotal}</td></tr>`).join('')}</tbody></table></div></section>` : '';
  const rep = new Map(); for (const h of munis) for (const md of h.propios) rep.set(md, [...(rep.get(md) || []), h]);
  const top = [...rep].sort((a, b) => b[1].length - a[1].length || (a[0] < b[0] ? -1 : 1)).filter(x => x[1].length > 1).slice(0, 5);
  const fechas = top.length > 2 ? `<section id="fechas-repetidas"><h2>Los días con más pueblos de fiesta</h2>
<ol class="rep">${top.map(([md, hs]) => { const g = [...hs].sort(antesGrandes).slice(0, 3); return `<li><b>${cap(largo(IDX.get(md)))}</b>: ${hs.length} municipios, entre ellos ${lista(g.map(h => `<a href="${h.path}">${esc(h.nombre)}</a>`))}</li>`; }).join('')}</ol></section>` : '';
  return [ciudades, cambia, vecinas, fechas].filter(Boolean).join('\n');
}
for (const l of LUGARES) {
  const an = l.an; const p = l.parent;
  const propios = l.kind === 'ccaa' ? [] : an.festivos.filter(x => l.propios.includes(x.md));
  let entrada;
  if (l.kind === 'ccaa' && l.code === 'CAN') entrada = `11 festivos en todas las islas, uno propio de cada isla y 2 de cada municipio.`;
  else if (l.kind === 'ccaa') {
    const suyos = an.festivos.filter(x => x.fest.tipo === 'A').map(x => `${esc(x.fest.nombre)} (${largo(x.i)})`);
    entrada = `${l.fm.size} festivos y los 2 ${['CEU','MEL'].includes(l.code) ? 'de la ciudad' : 'de cada ayuntamiento'}.${suyos.length ? ` ${suyos.length > 1 ? 'Festivos autonómicos' : 'Festivo autonómico'}: ${lista(suyos)}.` : ''}`;
  } else if (l.kind === 'muni') {
    const sit = l.grupo && l.grupo !== l.nombre ? (l.rotulo === 'comarca' ? ` (comarca ${esc(l.grupoDe)})` : ` (${esc(l.grupo)})`) : '';
    entrada = `Fiestas locales${sit}: ${lista(propios.map(x => x.fest.sinNombre ? `<b>${largo(x.i)}</b>` : `<b>${largo(x.i)}</b> (${esc(x.fest.nombre)})`))}.${l.nucleos.length ? ' ' + l.nucleos.map((n, k) => `${k ? 'en' : 'En'} ${esc(n.nombre)}${k ? ',' : ', las fiestas locales son'} el ${n.fechas.map(md => largo(IDX.get(md))).join(' y el ')}`).join('; ') + '.' : ''}`;
  }
  else if (l.tipo === 'isla') entrada = `La fiesta de la isla: <b>${largo(propios[0].i)}</b> (${esc(propios[0].fest.nombre)}).`;
  else entrada = `En vez del Lunes de Pascua, <b>${largo(propios[0].i)}</b> (${esc(propios[0].fest.nombre)}).`;

  // Enlaces relacionados: las islas y territorios siempre; de los municipios, solo los 8 siguientes por orden (el resto está en la tabla de su comunidad)
  const hermanos = l.kind === 'ccaa' ? l.hijos : p.hijos;
  const zonasRel = hermanos.filter(h => h.kind === 'zona' && h !== l);
  const munisP = hermanos.filter(h => h.kind === 'muni');
  let munisRel = [];
  // De los municipios: los 3 más grandes de su provincia (o comunidad), otros 3 grandes que van rotando y los 3 siguientes por orden, para que todos reciban enlaces.
  if (l.kind === 'muni') { const z = POR_ZONA.get(zonaDe(l)), k = z.indexOf(l); const gz = z.filter(x => ES_GRANDE.has(x)).sort(antesGrandes), rot = gz.slice(3); munisRel = gz.slice(0, 3).filter(x => x !== l); for (let j = 0; j < rot.length && munisRel.length < 6; j++) { const x = rot[(k * 3 + j) % rot.length]; if (x !== l) munisRel.push(x); } for (let j = 1; j < z.length && munisRel.length < 9 && !A_FONDO.has(l.id); j++) { const x = z[(k + j) % z.length]; if (!munisRel.includes(x)) munisRel.push(x); } }
  const otros = zonasRel.concat(munisRel);
  const pvDe = provDe(l);
  const escLi = (e => e ? `<li><a href="${e[0]}">Calendario escolar ${esc(e[1])}</a></li>` : '')(enlaceEscolar(l));
  const provPag = pvDe && gruposProvTodos().some(x => x.nombre === pvDe) ? `<p><a href="${rutaProv(pvDe)}">Todas las fiestas locales de la provincia de ${esc(pvDe)}</a></p>` : '';
  const todosMunis = (!provPag && l.kind === 'muni' && munisP.length > munisRel.length + 1 ? `<p><a href="${p.path}#locales">Ver los ${munisP.length} municipios ${p.de} con sus fiestas locales</a></p>` : '') + provPag;
  const fuenteLocal = l.kind === 'muni' ? ` Fiestas locales: <a href="${l.fuente.url}" rel="noopener">${esc(l.fuente.texto)}</a>.` : '';
  let locales;
  if (l.kind === 'muni') locales = '';
  else {
    const munis = (l.kind === 'ccaa' ? l.hijos : p.hijos).filter(h => h.kind === 'muni' && (l.kind !== 'zona' || h.base === l));
    const fuera = l.kind === 'ccaa' ? GRUPOS.filter(g => g.parent === l).flatMap(g => g.fuera) : [];
    const fechaFl = x => `<span class="fl-l">${cap(largo(x.i))}</span><span class="fl-c" aria-hidden="true">${DIAS[DAYS[x.i].w].slice(0, 3)} ${DAYS[x.i].d} ${MESES[DAYS[x.i].m].slice(0, 3)}</span>${x.fest.sinNombre ? '' : `<span class="fl-n">, ${esc(x.fest.nombre)}</span>`}`;
    const tablaMunis = ms => `<div class="scroll"><table class="datos locales"><thead><tr><th scope="col">Municipio</th><th scope="col">Primera fiesta local</th><th scope="col">Segunda fiesta local</th></tr></thead><tbody>${ms.map(h => `<tr><td><a href="${h.path}">${esc(h.nombre)}</a>${h.base && l.kind === 'ccaa' ? ` (${esc(h.base.nombre)})` : ''}</td>${h.an.festivos.filter(x => h.propios.includes(x.md)).map(x => `<td>${fechaFl(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
    const provs = [...new Set(munis.map(h => h.grupo).filter(Boolean))];
    const porComarca = munis.some(h => h.rotulo === 'comarca');
    const conPagina = new Set(gruposProvTodos().map(x => x.nombre));
    const provsCom = porComarca ? gruposProvTodos().filter(x => x.porComarca && x.parent === (l.kind === 'ccaa' ? l : p)).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')) : [];
    const bloqueProv = g => `<h3 id="prov-${slugify(g)}">${esc(g)}</h3>${tablaMunis(munis.filter(h => h.grupo === g))}`;
    // Si cada provincia tiene su página, aquí solo van los enlaces: la lista entera está allí.
    const enlaces = provsCom.length ? provsCom.map(x => [x.nombre, x.lugares.length]) : provs.length > 1 && provs.every(g => conPagina.has(g)) ? provs.map(g => [g, munis.filter(h => h.grupo === g).length]) : null;
    const filtro = munis.length > 12 ? `<div class="filtra" data-filtra><label for="filtra-q">Busca en la lista</label><input id="filtra-q" type="search" autocomplete="off" spellcheck="false" placeholder="Escribe el nombre"><p class="filtra-n" aria-live="polite"></p></div>` : '';
    const lista_ = enlaces ? '' : `${filtro}${provs.length > 1 ? provs.map(bloqueProv).join('') : tablaMunis(munis)}`;
    const cuerpoL = enlaces ? `<ul class="lista-g">${enlaces.map(([g, n]) => `<li><a href="${rutaProv(g)}">${esc(g)}</a> <span>${n}</span></li>`).join('')}</ul>` : munis.length > 40 ? pliega(`Ver los ${munis.length} municipios`, lista_) : lista_;
    const deDonde = enlaces ? '' : [...new Map(munis.map(h => [h.fuente.url + h.fuente.texto, h.fuente])).values()].map(f => `Fuente: <a href="${f.url}" rel="noopener">${esc(f.texto)}</a>.`).join(' ');
    locales = munis.length ? `<section id="locales"><h2>Fiestas locales${enlaces ? ' por provincia' : ` ${l.en}`}</h2>
${cuerpoL}${deDonde || fuera.length ? `<p class="nota">${deDonde}${fuera.length ? ` Todavía sin fecha segura: ${lista(fuera.map(esc))}.` : ''}</p>` : ''}</section>` : '';
  }
  const islas = l.kind === 'ccaa' && l.hijos.some(h => h.tipo === 'isla')
    ? `<section id="islas"><h2>La fiesta de cada isla</h2><div class="scroll"><table class="datos"><thead><tr><th scope="col">Isla</th><th scope="col">Fecha</th><th scope="col">Fiesta</th></tr></thead><tbody>${l.hijos.filter(h => h.tipo === 'isla').map(h => { const x = h.an.festivos.find(y => h.propios.includes(y.md)); return `<tr><td><a href="${h.path}">${esc(h.nombre)}</a></td><td class="nb">${cap(largo(x.i))}</td><td>${esc(x.fest.nombre)}</td></tr>`; }).join('')}</tbody></table></div></section>` : '';
  const aran = l.kind === 'ccaa' && l.code === 'CAT' ? `<p>En el <a href="${l.hijos.find(h => h.slug === 'valle-de-aran').path}">Valle de Arán</a> el Lunes de Pascua se sustituye por la Fiesta de Arán, el jueves 17 de junio.</p>` : '';

  const cuerpo = `<section class="portada">
<div class="ancho">
<h1>Calendario laboral ${YEAR} ${deUnico(l)}</h1>
<p class="entrada">${entrada}</p>
${fraseCatala(l, propios)}
${l.kind === 'ccaa' ? '' : '<p class="acciones"><button type="button" class="boton" data-pdf>Descargar en PDF</button></p>'}
${l.kind === 'ccaa' ? `<div class="ir-a" data-ir-a data-src="${RUTA_DATOS}"><p class="mi-t">Busca tu municipio</p>${busca('ir', 'Escribe el nombre')}</div>` : ''}
</div>
</section>
<div class="ancho">
${planificador(celdaLugar(l))}
${leyenda(an.festivos.some(x => x.fest.tipo === 'L' || x.fest.tipo === 'I') ? `<li><span class="k f fl">1</span> Fiesta ${l.kind === 'muni' ? 'local' : 'insular'}</li>` : '', an.puentes.length)}
<p class="acciones"><button type="button" class="boton" data-imprimir>Imprimir</button>${l.kind === 'ccaa' ? ` <a class="boton boton-2" href="${pdfDe(l)}" download>Descargar en PDF</a>` : ''} <a class="boton boton-2" href="/ics/festivos-${YEAR}-${l.id}.ics" download>Añadir a mi calendario</a></p>
<p class="para-em">¿Es para colgarlo en el trabajo? <a href="${RUTA_EMPRESA}#${l.id}">Ponle el nombre, el horario y los cierres de tu empresa</a>.</p>
${A_FONDO.has(l.id) ? aFondo(l) : ''}
<section id="festivos">
<h2>Festivos de ${YEAR} ${l.en}</h2>
${tablaFestivos(l)}
${noFiesta(l)}
${enlaceEquipo(l)}
${aran}
</section>
${l.kind === 'muni' && !A_FONDO.has(l.id) ? coincidencias(l) : ''}${l.kind === 'ccaa' ? propioCcaa(l) : ''}
${islas}
${A_FONDO.has(l.id) ? puentesAFondo(l) : `<section id="puentes">
<h2>Puentes de ${YEAR} ${l.en}</h2>
${an.planes.length ? tablaPuentes(an.planes) : '<p>Este año, ninguno.</p>'}
<p>Con 5 días de vacaciones bien puestos puedes juntar <strong>${planDe(l, 5).total} días de descanso</strong>, contando los fines de semana. <a href="${RUTA_PLAN}?l=${l.id}">Mira cuáles pedir</a>.</p>
</section>

<section id="laborables">
<h2>Días laborables de ${YEAR} ${l.en}</h2>
<p><strong>${an.labTotal} días</strong> de lunes a viernes${l.kind === 'muni' ? '' : ', sin restar las fiestas locales'}.</p>
${pliega('Mes a mes', tablaLaborables(l))}
</section>`}
${locales}
${otros.length ? `<section><h2>${l.kind === 'ccaa' ? (l.code === 'CAN' ? 'Calendario de cada isla' : 'Otros calendarios ' + l.de) : `${l.kind === 'muni' ? 'Más municipios' : `Más ${p.de}`}`}</h2><ul class="lista-g">${(l.kind === 'ccaa' ? [] : [p]).concat(otros).map(h => `<li><a href="${h.path}">${esc(h.nombre)}</a></li>`).join('')}${escLi}</ul>${todosMunis}</section>` : (l.kind !== 'ccaa' ? `<section><h2>Otros calendarios</h2><ul class="lista-g"><li><a href="${p.path}">${esc(p.nombre)}</a></li>${escLi}</ul></section>` : `<section><h2>Y el colegio</h2><ul class="lista-g">${escLi}</ul></section>`)}
<p class="nota">Fuente: <a href="${FUENTE_BOE.url}" rel="noopener">${esc(FUENTE_BOE.texto)}</a>.${fuenteLocal} Datos comprobados el ${comprobadoTxt(l.comprobado || COMPROBADO)}.</p>
</div>`;
  pagina({
    ruta: l.path,
    titulo: tituloLugar(l),
    desc: descLugar(l, an),
    cuerpo,
    migas: l.kind === 'ccaa' ? [[l.nombre, l.path]] : [[p.nombre, p.path], [l.nombre, l.path]],
  });
}

// ---------- los puentes grandes, uno a uno ----------
// Para cada fiesta grande: en cada comunidad, el descanso más largo que contiene ese día pidiendo 0, 1, 2… días.
// Solo se enseña un número de días pedidos si descansas más que con uno menos.
const MOMENTOS = [
  { slug: 'puente-de-reyes', core: '01-06', max: 4, corto: 'Reyes', h1: `Puente de Reyes ${YEAR}`, fiesta: 'el Día de Reyes' },
  { slug: 'semana-santa', core: '03-26', max: 5, corto: 'Semana Santa', h1: `Semana Santa ${YEAR}`, fiesta: 'el Viernes Santo', cae: `Jueves Santo es el 25 de marzo; Viernes Santo, el 26.` },
  { slug: 'puente-de-agosto', core: '08-15', max: 4, corto: 'Agosto', h1: `Puente de agosto ${YEAR}`, fiesta: 'la Asunción', sinPuente: 'El 15 de agosto cae en domingo y aquí no se pasa al lunes, así que no hay puente.' },
  { slug: 'puente-del-pilar', core: '10-12', max: 4, corto: 'El Pilar', h1: `Puente del Pilar ${YEAR}`, fiesta: 'la Fiesta Nacional de España (el Pilar)' },
  { slug: 'puente-de-todos-los-santos', core: '11-01', max: 4, corto: 'Todos los Santos', h1: `Puente de Todos los Santos ${YEAR}`, fiesta: 'Todos los Santos' },
  { slug: 'puente-de-diciembre', core: '12-08', max: 4, corto: 'Diciembre', h1: `Puente de diciembre ${YEAR}`, fiesta: 'la Inmaculada Concepción' },
];
function opcionesMomento(l, c, max) {
  const d = l.an.days, mejor = [];
  for (let a = Math.max(0, c - 14); a <= c; a++) for (let b = c; b <= Math.min(N_DIAS - 1, c + 14); b++) {
    if (!d[a].free || !d[b].free) continue;
    if ((a > 0 && d[a - 1].free) || (b < N_DIAS - 1 && d[b + 1].free)) continue;
    const pedir = []; for (let i = a; i <= b; i++) if (!d[i].free) pedir.push(i);
    const k = pedir.length, len = b - a + 1;
    if (k <= max && (!mejor[k] || len > mejor[k].len)) mejor[k] = { k, a, b, len, pedir };
  }
  const out = []; let antes = 0;
  for (let k = 0; k <= max; k++) if (mejor[k] && mejor[k].len > antes) { if (k > 0 || mejor[k].len >= 3) out.push(mejor[k]); antes = mejor[k].len; } // sin pedir nada solo cuenta si es un fin de semana largo
  return out;
}
// Tira de días: el descanso más largo, con un día antes y otro después
function regla(l, o, grande) {
  const ped = new Set(o.pedir); let h = '';
  for (let i = Math.max(0, o.a - 1); i <= Math.min(N_DIAS - 1, o.b + 1); i++) {
    const x = DAYS[i], f = l.fm.get(x.md), fuera = i < o.a || i > o.b;
    const cls = [f ? 'f' : ped.has(i) ? 'p' : x.w === 0 || x.w === 6 ? 'w' : 'l', fuera ? 'fuera' : '', i === o.a || (i > o.a && DAYS[i].d === 1) ? 'mes-ini' : ''].filter(Boolean).join(' ');
    h += `<span class="${cls}"${f ? ` title="${esc(f.nombre)}"` : ''}><small>${INI[x.w]}</small>${x.d}${i === o.a || DAYS[i].d === 1 ? `<i>${MESES[x.m].slice(0, 3)}</i>` : ''}</span>`;
  }
  const leer = `${cap(rango(o.a, o.b))}: ${o.len} días seguidos${o.k ? `, pidiendo ${pedidosTxt(o.pedir)}` : ' sin pedir nada'}.`;
  return `<div class="regla${grande ? ' regla-g' : ''}" role="img" aria-label="${esc(leer)}">${h}</div>`;
}
for (const mo of MOMENTOS) {
  mo.ruta = `/puentes-${YEAR}/${mo.slug}/`;
  mo.c = IDX.get(mo.core);
  const g = new Map();
  for (const l of CCAAS) {
    const ops = opcionesMomento(l, mo.c, mo.max);
    const k = ops.map(o => `${o.k}:${o.a}-${o.b}:${o.pedir.join('.')}`).join('|');
    if (!g.has(k)) g.set(k, { ops, ls: [] });
    g.get(k).ls.push(l);
  }
  mo.grupos = [...g.values()].sort((x, y) => (y.ops.length ? 1 : 0) - (x.ops.length ? 1 : 0) || y.ls.length - x.ls.length || x.ls[0].nombre.localeCompare(y.ls[0].nombre, 'es'));
  mo.gE = mo.grupos.find(x => x.ops.some(o => o.k > 0)) || mo.grupos[0]; // el grupo que sale en la entrada: el más grande que tenga algo que pedir
  mo.tope = mo.gE.ops[mo.gE.ops.length - 1];
  mo.record = mo.grupos.flatMap(x => x.ops).reduce((m, o) => (o.len > m.len || (o.len === m.len && o.k < m.k) ? o : m));
}

// ---------- puentes ----------
(function puentes() {
  const grupos = new Map();
  for (const l of CCAAS) for (const p of l.an.planes) {
    const k = p.pedir.join('-') + '|' + p.a + '|' + p.b;
    if (!grupos.has(k)) grupos.set(k, { p, codes: [] });
    grupos.get(k).codes.push(l.code);
  }
  const filas = [...grupos.values()].sort((x, y) => x.p.pedir[0] - y.p.pedir[0] || x.p.k - y.p.k);
  const fila = g => `<tr><td>${pideCorto(g.p.pedir)}</td><td>${descansoCorto(g.p.a, g.p.b)}<span class="solo">${esc(donde(g.codes))}</span></td><td class="c">${g.p.len}</td></tr>`;
  const tabla = fs_ => `<div class="scroll"><table class="datos pu"><thead><tr><th scope="col">Pides</th><th scope="col">Descansas</th><th scope="col">Días</th></tr></thead><tbody>${fs_.map(fila).join('\n')}</tbody></table></div>`;
  const extra = LUGARES.filter(l => l.kind === 'zona').map(l => {
    const base = new Set((l.base || l.parent).an.planes.map(p => p.pedir.join('-') + '|' + p.a + '|' + p.b));
    const nuevos = l.an.planes.filter(p => !base.has(p.pedir.join('-') + '|' + p.a + '|' + p.b));
    return nuevos.length ? `<li><a href="${l.path}">${esc(l.nombre)}</a>: ${nuevos.map(p => `pidiendo ${listaDias(p.pedir)}, ${p.len} días (${rango(p.a, p.b)})`).join('; ')}.</li>` : '';
  }).join('');
  const largosG = new Map();
  for (const l of CCAAS) for (const r of l.an.largos) { const k = r.a + '|' + r.b; if (!largosG.has(k)) largosG.set(k, { r, codes: [] }); largosG.get(k).codes.push(l.code); }
  const cuerpo = `<section class="portada"><div class="ancho">
<h1>Puentes de ${YEAR}</h1>
<p class="entrada">Sin contar las fiestas de tu pueblo, que pueden darte alguno más.</p>
</div></section>
<div class="ancho">
<section><h2>Los grandes</h2>
<ul class="momentos">${MOMENTOS.map(mo => `<li><a href="${mo.ruta}"><span class="mo-n">${esc(mo.corto)}</span> <span class="mo-d">${mo.tope.len} días pidiendo ${mo.tope.k}</span></a></li>`).join('')}</ul></section>
<section><h2>Pidiendo un solo día</h2>
${tabla(filas.filter(g => g.p.k === 1))}</section>
<section><h2>Pidiendo dos o tres</h2>
${tabla(filas.filter(g => g.p.k > 1))}</section>
${extra ? `<section><h2>Solo en las islas y en el Valle de Arán</h2><ul class="enl enl-t">${extra}</ul></section>` : ''}
<section><h2>Fines de semana largos sin pedir nada</h2>
<div class="scroll"><table class="datos pu"><thead><tr><th scope="col">Descansas</th><th scope="col">Días</th></tr></thead><tbody>
${[...largosG.values()].sort((x, y) => x.r.a - y.r.a).map(g => `<tr><td>${descansoCorto(g.r.a, g.r.b)}<span class="solo">${esc(donde(g.codes))}</span></td><td class="c">${g.r.len}</td></tr>`).join('\n')}
</tbody></table></div></section>
<p><a class="alto" href="${RUTA_MASP}">¿Cuántos tiene tu municipio? Los que más y los que menos</a></p>
<p class="nota">Fuente: <a href="${FUENTE_BOE.url}" rel="noopener">${esc(FUENTE_BOE.texto)}</a>. Para quien trabaja de lunes a viernes.</p>
</div>`;
  pagina({ ruta: `/puentes-${YEAR}/`, titulo: `Puentes ${YEAR}: qué días pedir en cada comunidad`, desc: `Todos los puentes de ${YEAR} en España y en cada comunidad autónoma: qué día pedir, cuántos días seguidos descansas y dónde. Con los festivos del BOE.`, cuerpo, migas: [[`Puentes ${YEAR}`, `/puentes-${YEAR}/`]] });
})();

// ---------- fiestas locales por provincia ----------
(function fiestasLocales() {
  const flDe = h => h.an.festivos.filter(x => h.propios.includes(x.md));
  const repetidas = (munis, tope) => {
    const m = new Map();
    for (const h of munis) for (const x of flDe(h)) {
      if (!m.has(x.md)) m.set(x.md, { i: x.i, n: 0, nombres: new Map() });
      const e = m.get(x.md); e.n++;
      if (!x.fest.sinNombre) e.nombres.set(x.fest.nombre, (e.nombres.get(x.fest.nombre) || 0) + 1);
    }
    return [...m.values()].sort((a, b) => b.n - a.n || a.i - b.i).slice(0, tope).map(e => {
      const top = [...e.nombres].sort((a, b) => b[1] - a[1])[0];
      return { ...e, nombre: top && top[1] * 3 >= e.n ? top[0] : '' };
    });
  };
  const fecha = x => `<span class="fl-l">${cap(largo(x.i))}</span><span class="fl-c" aria-hidden="true">${DIAS[DAYS[x.i].w].slice(0, 3)} ${DAYS[x.i].d} ${MESES[DAYS[x.i].m].slice(0, 3)}</span>${x.fest.sinNombre ? '' : `<span class="fl-n">, ${esc(x.fest.nombre)}</span>`}`;
  const tabla = ms => `<div class="scroll"><table class="datos locales"><thead><tr><th scope="col">Municipio</th><th scope="col">Primera fiesta local</th><th scope="col">Segunda fiesta local</th></tr></thead><tbody>${ms.map(h => `<tr><td><a href="${h.path}">${esc(h.nombre)}</a>${h.rotulo === 'comarca' && h.grupo ? `<span class="com"> (${esc(h.grupo)})</span>` : ''}</td>${flDe(h).map(x => `<td>${fecha(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const filtro = `<div class="filtra" data-filtra><label for="filtra-q">Busca tu municipio</label><input id="filtra-q" type="search" autocomplete="off" spellcheck="false" placeholder="Escribe el nombre"><p class="filtra-n" aria-live="polite"></p></div>`;
  const listaRep = rs => `<ol class="rep">${rs.map(e => `<li><b>${cap(largo(e.i))}</b>${e.nombre ? ` (${esc(e.nombre)})` : ''}: ${plural(e.n, 'municipio', 'municipios')}</li>`).join('')}</ol>`;
  const porMes = munis => { const c = Array(12).fill(0); for (const h of munis) for (const x of flDe(h)) c[DAYS[x.i].m]++; return c; };
  const puenteLV = munis => munis.filter(h => flDe(h).some(x => DAYS[x.i].w === 1 || DAYS[x.i].w === 5)).length;
  const grupos = new Map();
  for (const g of gruposProvTodos()) { if (!grupos.has(g.nombre)) grupos.set(g.nombre, { nombre: g.nombre, parent: g.parent, gs: [], porComarca: !!g.porComarca }); grupos.get(g.nombre).gs.push(g); }
  const provs = [...grupos.values()].sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  for (const pr of provs) {
    const munis = pr.gs.flatMap(g => g.lugares).filter(h => h.kind === 'muni').sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
    if (!munis.length) continue;
    pr.munis = munis; pr.ruta = rutaProv(pr.nombre);
    const rs = repetidas(munis, 6), mes = porMes(munis), lv = puenteLV(munis);
    const total = mes.reduce((a, b) => a + b, 0);
    const mesTop = mes.map((n, k) => [k, n]).sort((a, b) => b[1] - a[1]);
    const fuentes = [...new Map(pr.gs.map(g => [g.fuente.url + g.fuente.texto, g.fuente])).values()];
    const fuera = pr.gs.flatMap(g => g.fuera);
    const hermanas = provs.filter(o => o.parent === pr.parent && o !== pr && o.gs.some(g => g.lugares.length));
    const cuerpo = `<section class="portada"><div class="ancho">
<h1>Fiestas locales ${YEAR} en la provincia de ${esc(pr.nombre)}</h1>
<p class="entrada">${plural(munis.length, 'municipio', 'municipios')}. La fecha que más se repite es el <b>${largo(rs[0].i)}</b>${rs[0].nombre ? `, ${esc(rs[0].nombre)}` : ''}: ${rs[0].n} la tienen.</p>
</div></section>
<div class="ancho">
<section id="locales">
${munis.length > 12 ? filtro : ''}${tabla(munis)}
<p class="nota">${fuentes.map(f => `Fuente: <a href="${f.url}" rel="noopener">${esc(f.texto)}</a>.`).join(' ')}${pr.porComarca ? ` El boletín ordena los municipios por comarcas; la provincia de cada uno es la de la <a href="https://www.ine.es/daco/daco42/codmun/codmun00i.htm" rel="noopener">relación de municipios del INE</a>.` : ''}${fuera.length ? ` Faltan ${lista(fuera.map(esc))}: el ayuntamiento no las ha comunicado o alguna fecha del boletín necesita confirmación.` : ''}</p></section>
<section><h2>Las fechas que más se repiten</h2>
${listaRep(rs)}
<p>${cap(MESES[mesTop[0][0]])} es el mes con más fiestas (${mesTop[0][1]}). ${plural(lv, 'municipio la tiene', 'municipios tienen alguna')} en lunes o en viernes.</p></section>
<section><h2>Más</h2><ul class="lista-g">
<li><a href="${pr.parent.path}">Calendario laboral ${YEAR} ${pr.parent.de}</a></li>
${hermanas.map(o => `<li><a href="${rutaProv(o.nombre)}">${esc(o.nombre)}</a></li>`).join('')}
<li><a href="${RUTA_FL}">Fiestas locales ${YEAR} en toda España</a></li>
</ul></section>
</div>`;
    const t1 = `Fiestas locales ${YEAR} en la provincia de ${pr.nombre}`;
    const d1 = `Las 2 fiestas locales de ${YEAR} de ${plural(munis.length, 'municipio', 'municipios')} de la provincia de ${pr.nombre}, del boletín oficial. La más repetida: ${corto(rs[0].i)}${rs[0].nombre ? ` (${rs[0].nombre})` : ''}.`;
    pagina({ ruta: pr.ruta, titulo: t1.length <= 62 ? t1 : `Fiestas locales ${YEAR}: provincia de ${pr.nombre}`, desc: d1.length <= 158 ? d1 : `Las 2 fiestas locales de ${YEAR} de ${plural(munis.length, 'municipio', 'municipios')} de la provincia de ${pr.nombre}, sacadas del boletín oficial.`, cuerpo, migas: [[`Fiestas locales ${YEAR}`, RUTA_FL], [`Provincia de ${pr.nombre}`, pr.ruta]] });
  }
  // portada de las fiestas locales
  const conPag = provs.filter(p => p.ruta);
  const todos = LUGARES.filter(l => l.kind === 'muni');
  const contados = Object.keys(CELEBRA).map(id => POR_ID.get(id)).sort((a, b) => a.parent.nombre.localeCompare(b.parent.nombre, 'es') || a.nombre.localeCompare(b.nombre, 'es'));
  const rsE = repetidas(todos, 10), lvE = puenteLV(todos);
  const sinProv = CCAAS.filter(c => c.hijos.some(h => h.kind === 'muni') && !conPag.some(p => p.parent === c));
  const cuerpo = `<section class="portada"><div class="ancho">
<h1>Fiestas locales ${YEAR}</h1>
<p class="entrada">Las de ${todos.length.toLocaleString('es-ES')} municipios, del boletín oficial de cada sitio.</p>
</div></section>
<div class="ancho">
<section><h2>Elige provincia</h2>
${CCAAS.filter(c => conPag.some(p => p.parent === c)).map(c => `<h3>${esc(c.nombre)}</h3><ul class="lista-g">${conPag.filter(p => p.parent === c).map(p => `<li><a href="${p.ruta}">${esc(p.nombre)}</a> <span>${p.munis.length}</span></li>`).join('')}</ul>`).join('\n')}
${sinProv.length ? `<h3>Comunidades de una provincia y comarcas</h3><ul class="lista-g">${sinProv.map(c => `<li><a href="${c.path}#locales">${esc(c.nombre)}</a> <span>${c.hijos.filter(h => h.kind === 'muni').length}</span></li>`).join('')}</ul>` : ''}
<p class="nota">Faltan los pueblos cuyas fechas oficiales aún no hemos podido confirmar.</p></section>
<section><h2>Las fechas que más se repiten</h2>
${listaRep(rsE)}
<p>${plural(lvE, 'municipio tiene', 'municipios tienen')} al menos una fiesta local en lunes o en viernes.</p></section>
<section><h2>Qué se celebra en cada uno</h2>
<p>El boletín casi nunca dice el motivo. En estos ${contados.length} municipios lo hemos buscado, sobre todo en la web de su ayuntamiento.</p>
${[...new Set(contados.map(x => x.parent))].map(c => { const xs = contados.filter(x => x.parent === c); return `<h3>${esc(c.nombre)}</h3>\n<p>${xs.map(x => `<a href="${x.path}">${esc(x.nombre)}</a>`).join(', ')}.</p>`; }).join('\n')}
</section>
<section><h2>Qué es una fiesta local</h2>
<p>Cada ayuntamiento elige 2 y completan las 14 del año (<a href="https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430#a37" rel="noopener">artículo 37.2 del Estatuto de los Trabajadores</a>). Cuentan las del municipio donde trabajas, no donde vives.</p></section>
<p class="nota">Fuente: los boletines oficiales de cada provincia y comunidad, citados en la página de cada provincia y de cada municipio.</p>
</div>`;
  pagina({ ruta: RUTA_FL, titulo: `Fiestas locales ${YEAR}: todas las provincias de España`, desc: `Las 2 fiestas locales de ${YEAR} de ${todos.length.toLocaleString('es-ES')} municipios de España, por provincias, sacadas del boletín oficial. Las fechas que más se repiten y qué es una fiesta local.`, cuerpo, migas: [[`Fiestas locales ${YEAR}`, RUTA_FL]] });
})();


// ---------- páginas de cada puente grande ----------
const sinEtiquetas = h => h.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const faqLd = qs => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: qs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: sinEtiquetas(a) } })) });
const faqHtml = (qs, titulo) => `<section class="faq"><h2>${titulo || 'Dudas que quedan'}</h2>${qs.map(([q, a]) => `<h3>${esc(q)}</h3><p>${a}</p>`).join('')}</section>`;
function extraSemanaSanta(mo) {
  const fechas = [['03-21', 'Domingo de Ramos'], ['03-25', 'Jueves Santo'], ['03-26', 'Viernes Santo'], ['03-28', 'Domingo de Resurrección'], ['03-29', 'Lunes de Pascua']];
  const cols = [['03-19', 'San José'], ['03-25', 'Jueves Santo'], ['03-26', 'Viernes Santo'], ['03-29', 'Lunes de Pascua']];
  const con = md => CCAAS.filter(l => l.fm.has(md)).map(l => l.code);
  const fila = l => { const n = cols.filter(([md]) => l.fm.has(md)).length; return `<tr><td><a href="${l.path}">${esc(l.nombre)}</a></td>${cols.map(([md]) => l.fm.has(md) ? '<td><span class="si">Sí</span></td>' : '<td><span class="no">No</span></td>').join('')}<td class="c">${n}</td></tr>`; };
  const sj = con('03-19');
  // municipios que tienen como fiesta local un día que en su comunidad es laborable
  const locales = md => LUGARES.filter(m => m.kind === 'muni' && m.propios.includes(md)).sort((a, b) => a.parent.nombre.localeCompare(b.parent.nombre, 'es') || a.nombre.localeCompare(b.nombre, 'es'));
  const jsLoc = locales('03-25'), lpLoc = locales('03-29');
  const listaLoc = ms => { const porCa = new Map(); for (const m of ms) { if (!porCa.has(m.parent)) porCa.set(m.parent, []); porCa.get(m.parent).push(m); } return [...porCa].map(([c, xs]) => pliega(`${esc(c.nombre)} <span>${xs.length}</span>`, `<p>${xs.map(m => `<a href="${m.path}">${esc(m.nombre)}</a>`).join(', ')}.</p>`)).join(''); };
  const qs = [
    [`¿Por qué la Semana Santa cambia de fecha cada año?`, `Porque depende de la luna. El Domingo de Resurrección es el primer domingo después de la primera luna llena de la primavera, así que puede caer entre el 22 de marzo y el 25 de abril. En ${YEAR} cae pronto, el 28 de marzo.`],
  ];
  if (sj.length) qs.unshift([`¿Se junta San José con la Semana Santa?`, `En ${YEAR} San José cae en viernes, el 19 de marzo, una semana antes del Viernes Santo. Es festivo en ${esc(lista(sj.map(c => conArt(ccaa(c)))))}.`]);
  const html = `<section><h2>Fechas de marzo</h2>
<ul class="fechas-ss">${fechas.map(([md, n]) => { const i = IDX.get(md); return `<li${['03-25', '03-26'].includes(md) ? ' class="fs-rojo"' : ''}><span class="fs-d">${DAYS[i].d}</span><span class="fs-n">${n}</span></li>`; }).join('')}</ul>
</section>
<section><h2>Dónde es festivo cada día</h2>
<div class="scroll"><table class="datos ss"><thead><tr><th scope="col">Comunidad</th>${cols.map(([md, n]) => `<th scope="col">${n} <span class="ss-f">${DAYS[IDX.get(md)].d} mar</span></th>`).join('')}<th scope="col">Días de fiesta</th></tr></thead><tbody>${CCAAS.map(fila).join('')}</tbody></table></div>
</section>${jsLoc.length || lpLoc.length ? `
<section id="locales-ss"><h2>Pueblos que lo tienen de fiesta local</h2>
${jsLoc.length ? `<h3>Jueves Santo, 25 de marzo</h3>${listaLoc(jsLoc)}` : ''}
${lpLoc.length ? `<h3>Lunes de Pascua, 29 de marzo</h3>${listaLoc(lpLoc)}` : ''}
` : ''}</section>`;
  return { html, qs };
}
const EXTRAS = { 'semana-santa': extraSemanaSanta };

(function momentos() {
  for (const mo of MOMENTOS) {
    const extra = EXTRAS[mo.slug] ? EXTRAS[mo.slug](mo) : null;
    const x = DAYS[mo.c], g0 = mo.gE, t = mo.tope;
    const cae = mo.cae ? mo.cae : x.w === 0 || x.w === 6
      ? `En ${YEAR} el ${corto(mo.c)} cae en ${DIAS[x.w]}.`
      : `En ${YEAR} ${mo.fiesta} cae en ${DIAS[x.w]}, ${corto(mo.c)}.`;
    const traslado = (() => { // festivos que una comunidad pone justo al lado del día central (el lunes siguiente, el jueves anterior…)
      const m = new Map();
      for (const l of CCAAS) for (let i = mo.c - 3; i <= mo.c + 3; i++) { if (i === mo.c || i < 0 || i >= N_DIAS) continue; const f = l.fm.get(DAYS[i].md); if (f && DAYS[i].w >= 1 && DAYS[i].w <= 5 && !F.some(z => z[0] === DAYS[i].md && z[3].length === ALL.length)) { const k = i + '|' + f.nombre; if (!m.has(k)) m.set(k, { i, n: f.nombre, cs: [] }); m.get(k).cs.push(l.code); } }
      return [...m.values()].sort((a, b) => a.i - b.i).map(z => `${cap(largo(z.i))} (${esc(z.n)}) es festivo en ${esc(donde(z.cs, true).replace(/^Toda/, 'toda'))}.`).join(' ');
    })();
    const tarjeta = gr => {
      const ult = gr.ops[gr.ops.length - 1], l = gr.ls[0];
      if (!ult) return `<article class="mom-g">
<h3>${lista(gr.ls.map(z => `<a href="${z.path}">${esc(z.nombre)}</a>`))}</h3>
<p class="mom-no">${esc(mo.sinPuente || `No hay puente: ni pidiendo ${mo.max} días se alarga el descanso.`)}</p>
</article>`;
      return `<article class="mom-g">
<h3>${gr.ls.length === CCAAS.length ? 'Toda España' : lista(gr.ls.map(z => `<a href="${z.path}">${esc(z.nombre)}</a>`))}</h3>
${regla(l, ult)}
${tablaPuentes(gr.ops)}
</article>`;
    };
    const otros = MOMENTOS.filter(z => z !== mo);
    const cuerpo = `<section class="portada portada-mo"><div class="ancho">
<h1>${esc(mo.h1)}</h1>
<p class="entrada">${cae} ${g0.ls.length === CCAAS.length ? 'Pidiendo' : cap(g0.ls[0].en) + ', pidiendo'} ${t.k}, descansas ${t.len}.</p>
</div></section>
<div class="ancho">
${regla(g0.ls[0], t, true)}
<ul class="leyenda leyenda-o"><li><span class="k f">1</span> Festivo</li><li><span class="k p">1</span> Día que pides</li><li><span class="k w">1</span> Sábado y domingo</li></ul>
${traslado && !extra ? `<p class="aviso-mo">${traslado}</p>` : ''}
${extra ? extra.html : ''}
<section><h2>Qué días pedir en cada comunidad</h2>
<div class="mom-gs">${mo.grupos.map(tarjeta).join('\n')}</div>
</section>
${extra ? faqHtml(extra.qs) : ''}
<p class="mom-tu">¿Tu pueblo tiene fiesta esos días? El <a href="${RUTA_PLAN}">planificador</a> ya la cuenta.</p>
<nav class="mom-otros" aria-label="Otros puentes de ${YEAR}"><h2>Otros puentes</h2><ul class="momentos">${otros.map(z => `<li><a href="${z.ruta}"><span class="mo-n">${esc(z.corto)}</span> <span class="mo-d">${z.tope.len} días pidiendo ${z.tope.k}</span></a></li>`).join('')}</ul></nav>
<p class="nota">Fuente: <a href="${FUENTE_BOE.url}" rel="noopener">${esc(FUENTE_BOE.texto)}</a>. De lunes a viernes, sin fiestas locales ni insulares.</p>
</div>`;
    const titulo = mo.slug === 'semana-santa' ? `Semana Santa ${YEAR}: fechas, festivos y qué días pedir` : `${mo.h1}: qué días pedir en cada comunidad`;
    const desc = mo.slug === 'semana-santa'
      ? `La Semana Santa de ${YEAR} va del 21 al 28 de marzo. Dónde son festivos el Jueves Santo y el Lunes de Pascua, y qué días pedir para descansar hasta ${mo.record.len} días seguidos.`
      : `${cae} Qué días pedir en cada comunidad: hasta ${t.len} días seguidos pidiendo ${plural(t.k, 'día', 'días')}.`;
    pagina({ ruta: mo.ruta, titulo, desc, cuerpo, clase: 'mom', migas: [[`Puentes ${YEAR}`, `/puentes-${YEAR}/`], [mo.corto, mo.ruta]], ldExtra: extra ? [faqLd(extra.qs)] : [] });
  }
})();

// ---------- calendario 2027 para imprimir (página y hojas para los PDF) ----------
// Hoja A4 apaisada para imprimir (local/pdfs.py la convierte en PDF; no se enlaza ni se indexa)
function hojaA4({ titulo, h1, sub, celda, fests, meses = MESES.map((_, m) => m), pie, css = '' }) {
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>${esc(titulo)}</title><style>
@page{size:A4 landscape;margin:8mm 10mm 7mm}
*{box-sizing:border-box}
@font-face{font-family:Besley;src:url(../besley.woff2);font-weight:400 900}@font-face{font-family:"Libre Franklin";src:url(../franklin.woff2);font-weight:100 900}
body{margin:0;font-family:"Libre Franklin",sans-serif;color:#1d1b1a;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.cab{display:flex;align-items:flex-end;justify-content:space-between;border-bottom:2.5pt solid #1d1b1a;padding-bottom:2.2mm;margin-bottom:3.5mm}
h1{font:900 26pt/1 Besley,serif;margin:0;letter-spacing:-.01em}
h1 span{color:#cf1f27}
.sub{font-size:9.5pt;color:#5a5653;margin-top:1.2mm}
.marca{display:flex;align-items:center;gap:2mm;font:700 12pt/1 Besley,serif}
.marca b{color:#cf1f27}
.marca small{display:block;font-weight:500;color:#5a5653;font-size:7.5pt;margin-top:.8mm}
.meses{display:grid;grid-template-columns:repeat(6,1fr);gap:6mm 5mm}
table{width:100%;border-collapse:collapse;table-layout:fixed;font-variant-numeric:lining-nums}
caption{text-align:left;font:700 12.5pt/1 Besley,serif;padding:0 0 1.5mm;margin-bottom:.2mm}
th{font:600 6.8pt/1 "Libre Franklin",sans-serif;color:#75706c;padding:1.2mm 0 .8mm}
td{text-align:center;font:500 10pt/1 Besley,serif;height:7.6mm;padding:0}
td.w,th.w{color:#75706c}
td.w:nth-child(7),th.w:last-child{color:#cf1f27}
td.f,td.f.w{font-weight:800;background:#cf1f27;color:#fff;box-shadow:inset 0 0 0 .5pt #fff}
td.f.fl{background:#fff;color:#a1141c;box-shadow:inset 0 0 0 1.1pt #cf1f27}
td.fp{background:#fbe6e3;color:#a1141c;box-shadow:inset 0 0 0 .8pt #cf1f27}
abbr{text-decoration:none}
.fs{margin-top:5mm;column-count:3;column-gap:6mm;font-size:8pt;line-height:1.42;border-top:.6pt solid #d6dce6;padding-top:2.5mm}
.fs p{margin:0;break-inside:avoid}
.fs b{display:inline-block;min-width:23mm}
.pie{margin-top:3mm;font-size:7pt;color:#4a5870;display:flex;justify-content:space-between;gap:6mm}
${css}</style></head><body>
<div class="cab"><div><h1>${h1}</h1><div class="sub">${esc(sub)}</div></div><div class="marca"><div>Días en <b>rojo</b><small>festivospuentes.com</small></div></div></div>
<div class="meses">${meses.map(m => tablaMes(m, celda)).join('')}</div>
<div class="fs">${fests.map(([i, n]) => `<p><b>${typeof i === 'number' ? `${cap(DIAS[DAYS[i].w].slice(0, 3))} ${DAYS[i].d} ${MESES[DAYS[i].m].slice(0, 3)}` : esc(i)}</b>${esc(n)}</p>`).join('')}</div>
<div class="pie"><span>${esc(pie[0])}</span><span>${esc(pie[1])}</span></div>
</body></html>
`;
}
const IMPRIMIR = []; // [ruta, html] de las hojas A4: se escriben con el resto al final
(function calendarioAnual() {
  const comunes = new Map(F.filter(f => f[3].length === ALL.length).map(f => [f[0], f[1]]));
  const parcial = new Map();
  for (const [md, nombre, , cs] of F) if (cs.length !== ALL.length) parcial.set(md, [...(parcial.get(md) || []), `${nombre}: ${donde(cs)}`]);
  const celdaEsp = x => comunes.has(x.md) ? { cls: 'f', title: comunes.get(x.md) + ' (toda España)' } : parcial.has(x.md) ? { cls: 'fp', title: parcial.get(x.md).join(' · ') } : null;
  const ini = DAYS[0], fin = DAYS[N_DIAS - 1];
  const bis = (YEAR % 4 === 0 && YEAR % 100 !== 0) || YEAR % 400 === 0;
  const jue1 = DAYS.find(x => x.w === 4), sem1 = DAYS[Math.max(0, jue1.i - 3)];
  const semanas = (() => { const d = new Date(Date.UTC(YEAR, 11, 28)); const t = new Date(Date.UTC(d.getUTCFullYear(), 0, 4)); return Math.round(((d - t) / 864e5 + ((t.getUTCDay() + 6) % 7)) / 7) + 1; })();
  const entrada = `${YEAR} empieza en ${DIAS[ini.w]} y acaba en ${DIAS[fin.w]}, ${bis ? 'es bisiesto' : 'no es bisiesto'} y tiene ${N_DIAS} días: ${DAYS.filter(x => x.w >= 1 && x.w <= 5).length} de lunes a viernes y ${DAYS.filter(x => x.w === 0 || x.w === 6).length} sábados y domingos.`;
  const cuerpo = `<section class="portada"><div class="ancho">
<h1>Calendario ${YEAR}</h1>
<p class="entrada">${entrada}</p>
<p class="acciones"><a class="boton boton-pdf" href="${pdfDe(null)}" download>Descargar en PDF</a></p>
</div></section>
<div class="ancho">
${planificador(celdaEsp)}
${leyenda(LEY_ALGUNAS)}
<section id="pdf"><h2>Calendario ${YEAR} en PDF, por comunidad</h2>
<ul class="pdfs"><li><a href="${pdfDe(null)}" download>Toda España</a></li>${CCAAS.map(l => `<li><a href="${pdfDe(l)}" download>${esc(l.nombre)}</a></li>`).join('')}</ul>
</section>
<section><h2>Semanas de ${YEAR}</h2>
<p>${YEAR} tiene ${semanas} semanas. La primera empieza el ${largo(sem1.i)}.</p>
</section>
<p class="nota">Fuente: <a href="${FUENTE_BOE.url}" rel="noopener">${esc(FUENTE_BOE.texto)}</a>.</p>
</div>`;
  pagina({ ruta: RUTA_CAL, titulo: `Calendario ${YEAR} con festivos para imprimir (PDF)`, desc: `Calendario de ${YEAR} con los festivos de España, mes a mes. Descárgalo gratis en PDF para imprimir, para toda España o para tu comunidad.`, cuerpo, migas: [[`Calendario ${YEAR}`, RUTA_CAL]] });

  // Hojas A4 que local/pdfs.py convierte en PDF (no se enlazan ni se indexan)
  const hoja = (titulo, sub, celda, fests) => hojaA4({ titulo, h1: `Calendario <span>${YEAR}</span>`, sub, celda, fests, pie: ['Festivos: BOE núm. 254, de 13 de octubre de 2026, y boletines autonómicos. Las 2 fiestas locales de cada municipio se suman a estas.', 'Comprueba siempre el calendario de tu empresa.'] });
  IMPRIMIR.push([`imprimir/calendario-${YEAR}-espana.html`, hoja(`Calendario ${YEAR} · España`, 'Festivos de toda España (en rosa, los que solo son fiesta en algunas comunidades)', celdaEsp,
    [...comunes].map(([md, n]) => [IDX.get(md), n]))]);
  for (const l of CCAAS) {
    const celda = x => { const f = l.fm.get(x.md); return f ? { cls: 'f' + (f.tipo === 'I' ? ' fl' : ''), title: f.nombre } : null; };
    IMPRIMIR.push([`imprimir/calendario-${YEAR}-${l.slug}.html`, hoja(`Calendario ${YEAR} · ${l.nombre}`, `Calendario laboral ${YEAR} ${l.de}: festivos nacionales y autonómicos${l.hijos.some(h => h.tipo === 'isla') ? ' (más la fiesta de cada isla)' : ''}`, celda, l.an.festivos.map(x => [x.i, x.fest.nombre]))]);
  }
})();

// ---------- páginas de utilidad: ¿es festivo hoy?, Carnaval, días entre fechas, cuánto falta ----------
const MUNIS_ALL = LUGARES.filter(l => l.kind === 'muni');
const FX_NAC = `<script type="application/json" id="fx">${JSON.stringify(F.filter(f => f[3].length === ALL.length).map(f => [iso(IDX.get(f[0])), f[1], largo(IDX.get(f[0]))]))}</script>`;
const isoUTC = s => { const [a, m, d] = s.split('-').map(Number); return Date.UTC(a, m - 1, d); };
const faltan = iso => Math.round((isoUTC(iso) - isoUTC(HOY)) / 864e5); // días desde el día del build (en la página lo recalcula app.js)
const pascua = (() => { // Domingo de Resurrección (algoritmo de Meeus/Jones/Butcher)
  const a = YEAR % 19, b = Math.floor(YEAR / 100), c = YEAR % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3);
  const h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, L = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * L) / 451);
  const mes = Math.floor((h + L - 7 * m + 114) / 31), dia = ((h + L - 7 * m + 114) % 31) + 1;
  return IDX.get(pad(mes) + '-' + pad(dia));
})();
if (DAYS[pascua].md !== '03-28') throw new Error('Pascua de ' + YEAR + ' distinta de la esperada: revisar');

(function esFestivoHoy() {
  // Festivos de 2027 día a día (nacionales, autonómicos e insulares) para el texto fijo de la página
  const porDia = new Map();
  for (const l of LUGARES.filter(z => z.kind === 'ccaa' || z.kind === 'zona')) for (const [md, f] of l.fm) {
    if (l.kind === 'zona' && !l.propios.includes(md)) continue;
    if (!porDia.has(md)) porDia.set(md, new Map());
    const k = f.nombre; if (!porDia.get(md).has(k)) porDia.get(md).set(k, []);
    porDia.get(md).get(k).push(l);
  }
  const dondeL = ls => { const cs = ls.filter(l => l.kind === 'ccaa').map(l => l.code); const zs = ls.filter(l => l.kind === 'zona'); return [cs.length ? donde(cs) : null, ...zs.map(z => z.nombre)].filter(Boolean).join(', '); };
  const filas = [...porDia].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([md, m]) => { const i = IDX.get(md); return `<tr><td class="nb">${fechaTabla(i)}</td><td>${[...m].map(([n, ls]) => `${esc(n)}: ${esc(dondeL(ls))}`).join('<br>')}</td></tr>`; }).join('\n');
  const cuerpo = `<section class="portada"><div class="ancho">
<h1>¿Es festivo hoy?</h1>
<p class="entrada">Hoy y mañana, en tu municipio.</p>
</div></section>
<div class="ancho">
<section class="hoy" data-hoy data-src="${RUTA_DATOS}">
<h2 id="hoy-t">Hoy</h2>
<div id="hoy-res" aria-live="polite"><noscript><p>Esta página necesita JavaScript para saber qué día es hoy. Mientras tanto, abajo están todos los festivos de ${YEAR} día a día.</p></noscript></div>
<div class="hoy-lugar"><p class="mi-t">¿Y en tu municipio?</p>${busca('hoy', 'Escribe tu municipio o tu comunidad')}<div id="hoy-mio" aria-live="polite"></div></div>
</section>
<section><h2>Todos los de ${YEAR}</h2>
<div class="scroll"><table class="datos"><thead><tr><th scope="col">Fecha</th><th scope="col">Fiesta y dónde</th></tr></thead><tbody>
${filas}
</tbody></table></div>
</section>
<p class="nota">Fuente: <a href="${FUENTE_BOE.url}" rel="noopener">${esc(FUENTE_BOE.texto)}</a> y los boletines de cada comunidad (en <a href="/fuentes/">fuentes y método</a>).</p>
</div>
${FX_NAC}`;
  pagina({ ruta: RUTA_HOY, titulo: '¿Es festivo hoy? Mira si hoy o mañana es fiesta en tu comunidad', desc: `Comprueba si hoy o mañana es festivo en tu comunidad y en tu municipio, y cuándo es el próximo festivo. Con todos los festivos de ${YEAR} día a día.`, cuerpo, migas: [['¿Es festivo hoy?', RUTA_HOY]] });
})();

(function carnaval() {
  const P = pascua, lun = P - 48, mar = P - 47, mie = P - 46, jue = P - 52, dom = P - 49;
  const esCarnaval = n => /carnaval|entroido|entroiro|antroxu|carnestoltes|piñata|martes de/i.test(n) && /carnaval|entroido|entroiro|antroxu|carnestoltes/i.test(n);
  const con = MUNIS_ALL.map(l => ({ l, ds: l.propios.filter(md => !l.fm.get(md).sinNombre && esCarnaval(l.fm.get(md).nombre)) })).filter(x => x.ds.length);
  const sinNombre9 = MUNIS_ALL.filter(l => l.propios.some(md => md === DAYS[mar].md && l.fm.get(md).sinNombre));
  const porCom = new Map(); for (const x of con) { const c = x.l.parent; if (!porCom.has(c)) porCom.set(c, []); porCom.get(c).push(x); }
  const fechas = [[jue, 'Jueves Lardero'], [dom, 'Domingo de Carnaval'], [lun, 'Lunes de Carnaval'], [mar, 'Martes de Carnaval'], [mie, 'Miércoles de Ceniza']];
  const cuerpo = `<section class="portada"><div class="ancho">
<h1>Carnaval ${YEAR}</h1>
<p class="entrada">El martes de Carnaval es el ${corto(mar)}. El Carnaval es fiesta local en ${con.length} municipios, casi siempre ese martes.</p>
</div></section>
<div class="ancho">
<section><h2>Fechas de febrero</h2>
<ul class="fechas-ss">${fechas.map(([i, n]) => `<li${i === mar ? ' class="fs-rojo"' : ''}><span class="fs-d">${DAYS[i].d}</span><span class="fs-n">${n}</span></li>`).join('')}</ul>
</section>
${miDia([jue, lun, mar, mie].map(i => DAYS[i].md))}<section><h2>Dónde es festivo</h2>
${[...porCom].sort((a, b) => b[1].length - a[1].length).map(([c, xs]) => `${pliega(`${esc(c.nombre)} <span>${xs.length}</span>`, `<ul class="carn">${xs.sort((a, b) => a.l.nombre.localeCompare(b.l.nombre, 'es')).map(x => `<li><a href="${x.l.path}">${esc(x.l.nombre)}</a> <span>${x.ds.map(md => { const i = IDX.get(md); return `${DIAS[DAYS[i].w]} ${DAYS[i].d} ${MESES[DAYS[i].m].slice(0, 3)}`; }).join(' y ')}</span></li>`).join('')}</ul>`)}`).join('\n')}
${sinNombre9.length ? pliega(`Fiesta local ese martes, sin decir cuál <span>${sinNombre9.length}</span>`, `<p>${sinNombre9.map(l => `<a href="${l.path}">${esc(l.nombre)}</a>`).join(', ')}.</p>`) : ''}
</section>
<section><h2>¿Hay clase en Carnaval?</h2>
<p>Depende de la comunidad. Está todo en <a href="${RUTA_BLANCA}">Semana Blanca y días sin clase de febrero</a>.</p>
</section>
<section><h2>El puente de Carnaval</h2>
<p>Si en tu municipio es festivo el martes ${DAYS[mar].d} de febrero, pidiendo el lunes ${DAYS[lun].d} descansas 4 días seguidos, ${rango(mar - 3, mar)}.</p>
</section>
<p class="nota">Fuente: los boletines oficiales de cada comunidad con las fiestas locales de ${YEAR} (en <a href="/fuentes/">fuentes y método</a>). Faltan los pueblos cuyas fechas oficiales aún no hemos podido confirmar.</p>
</div>`;
  pagina({ ruta: RUTA_CARNAVAL, titulo: `Carnaval ${YEAR}: fechas y dónde es festivo`, desc: `En ${YEAR} el martes de Carnaval es el ${corto(mar)}. Las fechas del Carnaval de ${YEAR} y los ${con.length} municipios donde es fiesta local, con su puente.`, cuerpo, scripts: [`/dia.js?v=${V_DIA}`], migas: [[`Carnaval ${YEAR}`, RUTA_CARNAVAL]] });
})();

// ---------- un festivo suelto: dónde es fiesta (comunidades y municipios), con su puente ----------
const DIAS_SUELTOS = [
  { ruta: `/7-de-enero-${YEAR}/`, md: '01-07', nombre: 'el 7 de enero', corto: '7 de enero', frase: `El 7 de enero de ${YEAR} cae en jueves.`, intro: 'Es el día después de Reyes y se trabaja en casi toda España. Solo es fiesta local en unos pocos municipios.', puente: `Reyes es el miércoles 6. Donde también es fiesta el 7, pidiendo el viernes 8 descansas 5 días seguidos, ${rango(5, 9)}.` },
  { ruta: `/san-jose-${YEAR}/`, md: '03-19', nombre: 'San José', corto: 'San José', intro: 'Es fiesta en cinco comunidades y, en otras, en los municipios que lo eligen como fiesta local.' },
  { ruta: `/san-juan-${YEAR}/`, md: '06-24', nombre: 'San Juan', corto: 'San Juan', intro: 'Es fiesta en toda Cataluña y, en el resto de España, solo en los municipios que lo eligen como fiesta local.' },
  { ruta: `/1-de-marzo-${YEAR}/`, md: '03-01', nombre: 'el 1 de marzo', corto: '1 de marzo', frase: `El 1 de marzo de ${YEAR} cae en lunes.`, intro: 'Es fiesta en Andalucía (Día de Andalucía) y en Baleares (Día de les Illes Balears).' },
  { ruta: `/23-de-abril-${YEAR}/`, md: '04-23', nombre: 'el 23 de abril', corto: '23 de abril', frase: `El 23 de abril de ${YEAR} cae en viernes.`, intro: 'Es fiesta en Aragón (San Jorge, Día de Aragón) y en Castilla y León (Fiesta de Castilla y León).' },
  { ruta: `/17-de-mayo-${YEAR}/`, md: '05-17', nombre: 'el 17 de mayo', corto: '17 de mayo', frase: `El 17 de mayo de ${YEAR} cae en lunes.`, intro: `Es el Día de las Letras Gallegas en Galicia y, en ${YEAR}, la Fiesta del Sacrificio en Ceuta y Melilla. En otras comunidades es fiesta local en muchos municipios, como Barcelona.` },
  { ruta: `/16-de-agosto-${YEAR}/`, md: '08-16', nombre: 'el 16 de agosto', corto: '16 de agosto', frase: `El 16 de agosto de ${YEAR} cae en lunes.`, intro: `El 15, la Asunción, cae en domingo. Seis comunidades pasan la fiesta al lunes 16; en el resto, el 16 solo es festivo en los municipios que lo tienen como fiesta local.` },
  { ruta: `/corpus-christi-${YEAR}/`, md: '05-27', nombre: 'el Corpus Christi', corto: 'Corpus Christi', frase: `El Corpus Christi de ${YEAR} es el jueves 27 de mayo.`, intro: 'Es fiesta en Castilla-La Mancha y, en otras comunidades, en los municipios que lo tienen como fiesta local.' },
  { ruta: `/9-de-junio-${YEAR}/`, md: '06-09', nombre: 'el 9 de junio', corto: '9 de junio', frase: `El 9 de junio de ${YEAR} cae en miércoles.`, intro: 'Es el Día de la Región de Murcia y el Día de La Rioja.' },
  { ruta: `/8-de-septiembre-${YEAR}/`, md: '09-08', nombre: 'el 8 de septiembre', corto: '8 de septiembre', frase: `El 8 de septiembre de ${YEAR} cae en miércoles.`, intro: 'Es el Día de Asturias y el Día de Extremadura. En otras comunidades muchos municipios lo tienen como fiesta local.' },
  { ruta: `/11-de-octubre-${YEAR}/`, md: '10-11', nombre: 'el 11 de octubre', corto: '11 de octubre', frase: `El 11 de octubre de ${YEAR} cae en lunes.`, intro: 'Es fiesta en Extremadura, que pasa a este día la fiesta del 15 de agosto, porque cae en domingo. Con el 12 de octubre, allí sale un puente de 4 días.' },
  { ruta: `/san-prudencio-${YEAR}/`, md: '04-28', nombre: 'San Prudencio', corto: 'San Prudencio', intro: 'Es el patrón de Álava: fiesta local en todos los municipios alaveses que tenemos comprobados y en unos pocos de otras provincias.' },
  { ruta: `/7-de-octubre-${YEAR}/`, md: '10-07', nombre: 'el 7 de octubre', corto: '7 de octubre', frase: `El 7 de octubre de ${YEAR} cae en jueves.`, intro: 'Es fiesta en el País Vasco: el aniversario del primer Gobierno de Euskadi.' },
];
for (const D of DIAS_SUELTOS) {
  const i = IDX.get(D.md), d = DAYS[i];
  const reg = CCAAS.filter(l => l.fm.has(D.md));
  const munis = LUGARES.filter(m => m.kind === 'muni' && m.propios.includes(D.md));
  const porCom = new Map(); for (const m of munis) { if (!porCom.has(m.parent)) porCom.set(m.parent, []); porCom.get(m.parent).push(m); }
  const zonas = LUGARES.filter(z => z.kind === 'zona' && z.fm.has(D.md) && !z.parent.fm.has(D.md));
  const fecha = `${DIAS[d.w]} ${d.d} de ${MESES[d.m]} de ${YEAR}`;
  const frase = D.frase || `${cap(D.nombre)} de ${YEAR} es el ${DIAS[d.w]} ${d.d} de ${MESES[d.m]}.`;
  const libres = reg[0] ? reg[0].an.days : null;
  const tramo = (() => { if (!libres) return null; let a = i, b = i; while (a > 0 && libres[a - 1].free) a--; while (b < N_DIAS - 1 && libres[b + 1].free) b++; return { a, b, len: b - a + 1 }; })();
  const puente = tramo && tramo.len >= 3 ? `Cae en ${DIAS[d.w]}: ${reg.length > 1 ? 'donde es festivo ' : reg[0].en + ' '}hay ${tramo.len} días seguidos sin trabajar, ${rango(tramo.a, tramo.b)}, sin pedir nada.`
    : d.w === 5 || d.w === 1 ? `Cae en ${DIAS[d.w]}, así que donde es festivo hay un fin de semana largo de 3 días, ${rango(d.w === 5 ? i : i - 2, d.w === 5 ? i + 2 : i)}, sin pedir nada.`
    : d.w === 4 ? `Cae en jueves: pidiendo el viernes ${DAYS[i + 1].d} descansas 4 días seguidos, ${rango(i, i + 3)}.`
    : d.w === 2 ? `Cae en martes: pidiendo el lunes ${DAYS[i - 1].d} descansas 4 días seguidos, ${rango(i - 3, i)}.`
    : d.w === 3 ? `Cae en miércoles: pidiendo dos días (el lunes y el martes, o el jueves y el viernes) descansas 5 días seguidos.` : `Cae en fin de semana.`;
  const esRegional = reg.length === 1 ? `Es festivo <a href="${reg[0].path}">${esc(reg[0].en)}</a>, en toda la comunidad.` : reg.length ? `Es festivo en ${lista(reg.map(l => `<a href="${l.path}">${esc(conArt(l))}</a>`))}.` : `No es festivo en ninguna comunidad entera.`;
  const cuerpo = `<section class="portada"><div class="ancho">
<h1>${esc(cap(D.corto))} ${YEAR}: dónde es festivo</h1>
<p class="entrada">${esc(frase)} ${esc(D.intro)}</p>
</div></section>
<div class="ancho">
${miDia([D.md])}<section><h2>Comunidades</h2>
<p>${esRegional}</p>
${zonas.length ? `<p>También en ${lista(zonas.map(z => `<a href="${z.path}">${esc(z.nombre)}</a>`))}.</p>` : ''}
<p>${D.puente || puente}</p>
${D.md === '01-07' ? `<p>En los colegios cambia: mira qué día es la <a href="${RUTA_VUELTA}">vuelta al cole en enero</a>.</p>\n` : ''}</section>
${munis.length ? `<section><h2>${plural(munis.length, 'municipio lo tiene', 'municipios lo tienen')} de fiesta local</h2>
${[...porCom].sort((a, b) => b[1].length - a[1].length).map(([c, xs]) => pliega(`${esc(c.nombre)} <span>${xs.length}</span>`, `<p>${xs.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')).map(m => `<a href="${m.path}">${esc(m.nombre)}</a>`).join(', ')}.</p>`)).join('\n')}
</section>` : ''}
<p class="nota">Fuente: <a href="${FUENTE_BOE.url}" rel="noopener">${esc(FUENTE_BOE.texto)}</a> y los boletines oficiales con las fiestas locales de ${YEAR} (en <a href="/fuentes/">fuentes y método</a>).</p>
</div>`;
  pagina({ ruta: D.ruta, titulo: `¿Es festivo ${D.nombre} en ${YEAR}? Dónde es fiesta`, desc: `${cap(D.nombre)} de ${YEAR} cae en ${DIAS[d.w]}. ${reg.length ? `Es festivo en ${lista(reg.map(conArt))}` : 'No es festivo en ninguna comunidad entera'}${munis.length ? `${reg.length ? ' y f' : ', pero sí f'}iesta local en ${plural(munis.length, 'municipio', 'municipios')}` : ''}. Mira dónde.`.replace(/la (Comunidad|Región) de /g, ''), cuerpo, scripts: [`/dia.js?v=${V_DIA}`], migas: [[`${cap(D.corto)} ${YEAR}`, D.ruta]] });
}

(function diasEntreFechas() {
  const ej = [[`${YEAR}-01-01`, `${YEAR}-12-31`], [`${YEAR}-03-22`, `${YEAR}-03-28`], [`${YEAR}-07-01`, `${YEAR}-08-31`]];
  const ejTxt = ([a, b]) => { const ia = IDX.get(a.slice(5)), ib = IDX.get(b.slice(5)); const n = ib - ia; let lv = 0; for (let i = ia; i <= ib; i++) if (DAYS[i].w >= 1 && DAYS[i].w <= 5) lv++; return `<li>Del ${largo(ia)} al ${largo(ib)}: ${n} días de diferencia (${n + 1} contando los dos), ${lv} de lunes a viernes.</li>`; };
  const cuerpo = `<section class="portada"><div class="ancho">
<h1>Días entre dos fechas</h1>
<p class="entrada">De cualquier año.</p>
</div></section>
<div class="ancho">
<section class="calc-wrap"><h2>Calculadora</h2>
<form class="calc entre" data-entre>
<p><label for="e-ini">Desde</label><input type="date" id="e-ini" value="${HOY}"></p>
<p><label for="e-fin">Hasta</label><input type="date" id="e-fin" value="${YEAR}-12-31"></p>
<p class="chk"><input type="checkbox" id="e-ult" checked><label for="e-ult">Contar los dos días, el primero y el último</label></p>
<div class="res" id="e-out" aria-live="polite"><noscript><p>La calculadora necesita JavaScript.</p></noscript></div>
</form>
<p>¿Quieres quitar los festivos? <a href="/dias-laborables-${YEAR}/">Contar días laborables</a>.</p>
</section>
<section><h2>Por ejemplo</h2><ul>${ej.map(ejTxt).join('')}</ul></section>
</div>`;
  pagina({ ruta: RUTA_ENTRE, titulo: 'Días entre dos fechas: calculadora de días naturales y laborables', desc: 'Calcula cuántos días hay entre dos fechas: días naturales, semanas, días de lunes a viernes y fines de semana. Gratis y para cualquier año.', cuerpo, migas: [['Días entre dos fechas', RUTA_ENTRE]] });
})();

(function cuantoFalta() {
  const nav = isoUTC(HOY) <= isoUTC(`${YEAR - 1}-12-25`) ? `${YEAR - 1}-12-25` : `${YEAR}-12-25`;
  const fin = isoUTC(HOY) <= isoUTC(`${YEAR - 1}-12-31`) ? `${YEAR - 1}-12-31` : `${YEAR}-12-31`;
  const d = md => `${YEAR}-${md}`;
  const ev = [
    [nav, 'Navidad', '25 de diciembre'], [fin, 'Nochevieja', '31 de diciembre'], [d('01-06'), 'Reyes', '6 de enero'],
    [d(DAYS[pascua - 47].md), 'Carnaval', `martes ${DAYS[pascua - 47].d} de febrero`, RUTA_CARNAVAL],
    [d('03-19'), 'Día del Padre', '19 de marzo'],
    [d(DAYS[pascua - 3].md), 'Semana Santa', `Jueves Santo, ${DAYS[pascua - 3].d} de marzo`, `/puentes-${YEAR}/semana-santa/`],
    [d(DAYS.find(x => x.m === 4 && x.w === 0).md), 'Día de la Madre', `domingo ${DAYS.find(x => x.m === 4 && x.w === 0).d} de mayo`],
    [d('06-21'), 'Verano', '21 de junio'], [d('08-15'), 'Puente de agosto', '15 de agosto', `/puentes-${YEAR}/puente-de-agosto/`],
    [d('10-12'), 'El Pilar', '12 de octubre', `/puentes-${YEAR}/puente-del-pilar/`], [d('12-08'), 'Puente de diciembre', '8 de diciembre', `/puentes-${YEAR}/puente-de-diciembre/`],
  ].filter(x => faltan(x[0]) >= 0).sort((a, b) => isoUTC(a[0]) - isoUTC(b[0]));
  const cuerpo = `<section class="portada"><div class="ancho">
<h1>¿Cuánto falta?</h1>
<p class="entrada">Contado desde hoy.</p>
</div></section>
<div class="ancho">
<ul class="faltas">${ev.map(([f, n, cu, h]) => `<li><span class="fa-n" data-falta="${f}">${faltan(f)}</span><span class="fa-u" data-falta-u="${f}">días</span><span class="fa-t">${h ? `<a href="${h}">${esc(n)}</a>` : esc(n)}</span><span class="fa-f">${esc(cu)}</span></li>`).join('')}</ul>
</div>
${FX_NAC}`;
  pagina({ ruta: RUTA_FALTA, titulo: '¿Cuánto falta para Navidad, Reyes, Semana Santa y el verano?', desc: `Cuenta atrás de los días que faltan para Navidad, Nochevieja, Reyes, Carnaval, Semana Santa, el verano y los puentes de ${YEAR}.`, cuerpo, migas: [['¿Cuánto falta?', RUTA_FALTA]] });
})();

// ---------- calendario escolar 2026-2027 (solo comunidades con su orden oficial leída: data/escolar-2026-2027.js) ----------
(function calendarioEscolar() {
  const fUTC = iso => { const [a, m, d] = iso.split('-').map(Number); return new Date(Date.UTC(a, m - 1, d)); };
  const isoDe = d => d.toISOString().slice(0, 10);
  const mas = (iso, n) => isoDe(new Date(fUTC(iso).getTime() + n * 864e5));
  const fTxt = (iso, anio) => { const d = fUTC(iso); return `${DIAS[d.getUTCDay()]} ${d.getUTCDate()} de ${MESES[d.getUTCMonth()]}${anio ? ' de ' + d.getUTCFullYear() : ''}`; };
  const fCorta = iso => { const d = fUTC(iso); return `${d.getUTCDate()} de ${MESES[d.getUTCMonth()]}`; };
  const nDias = (a, b) => Math.round((fUTC(b) - fUTC(a)) / 864e5) + 1;
  const mismoMes = (a, b) => a.slice(0, 7) === b.slice(0, 7);
  const diaSemNum = iso => { const d = fUTC(iso); return `${DIAS[d.getUTCDay()]} ${d.getUTCDate()}`; };
  const tramo = (a, b) => a === b ? fTxt(a, true) : mismoMes(a, b) ? `del ${diaSemNum(a)} al ${fTxt(b, true)}` : `del ${fTxt(a, fUTC(a).getUTCFullYear() !== fUTC(b).getUTCFullYear())} al ${fTxt(b, true)}`;
  const tramoCorto = (a, b) => a === b ? fCorta(a) : mismoMes(a, b) ? `del ${fUTC(a).getUTCDate()} al ${fCorta(b)}` : `del ${fCorta(a)} al ${fCorta(b)}`;
  const enDe = l => l.en.replace(/^en /, '');
  // fin de curso: «el viernes 18 de junio de 2027» o, si cada colegio elige (E.finHasta), «entre el viernes 18 y el martes 22 de junio de 2027»
  const finFrase = (E, fin, anio = true) => E.finHasta ? `entre el ${mismoMes(fin, E.finHasta) ? diaSemNum(fin) : fTxt(fin)} y el ${fTxt(E.finHasta, anio)}` : `el ${fTxt(fin, anio)}`;
  const finCorto = (E, fin) => E.finHasta ? `Entre el ${fUTC(fin).getUTCDate()} y el ${fCorta(E.finHasta)}` : fCorta(fin);
  const ense = n => n.replace(/^(Segundo|Primer) ciclo/, m => m.toLowerCase()); // «en segundo ciclo de Infantil…» dentro de una frase
  const finde = iso => { const w = fUTC(iso).getUTCDay(); return w === 0 || w === 6; };
  const hoyUTC = fUTC(HOY);
  const datos = [];
  for (const [id, E] of Object.entries(ESCOLAR)) {
    const l = CCAAS.find(c => c.id === (E.ccaa || id)); if (!l) throw new Error('Calendario escolar: no existe ' + id);
    const P = E.provincia || null;
    const N = P ? { nombre: P, de: 'de ' + P, en: 'en la provincia de ' + P, corto: 'la provincia de ' + P } : { nombre: l.nombre, de: l.de, en: l.en, corto: enDe(l) };
    const nav = E.sinClase.find(x => x[3] === 'nav'), ss = E.sinClase.find(x => x[3] === 'ss');
    if (!nav || !ss) throw new Error('Calendario escolar: falta Navidad o Semana Santa en ' + id);
    for (const x of [...E.sinClase, ...(E.zonas || []).flatMap(z => z[1])]) if (fUTC(x[0]) > fUTC(x[1])) throw new Error('Calendario escolar: fechas al revés en ' + id + ' ' + x[0]);
    const ruta = P ? `${RUTA_ESC}${l.slug}/${E.slug}/` : `${RUTA_ESC}${l.slug}/`;
    const fin = E.etapas[0][2];
    const festivos = new Set([...l.an.festivos.map(x => iso(x.i)), '2026-12-25']); // el 25 de diciembre de 2026 (nacional) aún no ha pasado
    const dentro = d => E.sinClase.some(([a, b]) => fUTC(d) >= fUTC(a) && fUTC(d) <= fUTC(b));
    const lectivo = d => !finde(d) && !dentro(d) && !festivos.has(d);
    const vuelta = b => { let d = mas(b, 1); while (!lectivo(d)) d = mas(d, 1); return d; };
    const ultimo = a => { let d = mas(a, -1); while (!lectivo(d)) d = mas(d, -1); return d; };
    // festivos de 2027 entre semana durante el curso que no caen ya dentro de un periodo sin clase
    const fest27 = l.an.festivos.filter(x => DAYS[x.i].w >= 1 && DAYS[x.i].w <= 5 && fUTC(iso(x.i)) <= fUTC(fin) && !dentro(iso(x.i)));
    const quedan = lista => lista.filter(x => fUTC(x[1]) >= hoyUTC).sort((x, y) => fUTC(x[0]) - fUTC(y[0]));
    const filas = quedan([...E.sinClase, ...fest27.map(x => [iso(x.i), iso(x.i), x.fest.nombre + ' (festivo de ' + YEAR + ')'])]);
    const listaUl = fs => `<ul class="faltas esc">${fs.map(([a, b, q]) => `<li><span class="fa-n" data-falta="${a}" data-falta-fin="${b}">${Math.max(0, Math.round((fUTC(a) - hoyUTC) / 864e5))}</span><span class="fa-u" data-falta-u="${a}">${Math.round((fUTC(a) - hoyUTC) / 864e5) === 1 ? 'día' : 'días'}</span><span class="fa-t">${esc(cap(tramo(a, b)))}</span><span class="fa-f">${esc(q)}${a !== b ? ` · ${nDias(a, b)} días` : ''}</span></li>`).join('')}</ul>`;
    const M = !!E.minimos;
    const vNav = vuelta(nav[1]), vSs = vuelta(ss[1]), uNav = ultimo(nav[0]);
    // días de clase que quedan y puentes escolares (bloques de 3 o más días sin clase)
    const libreDia = d => finde(d) || dentro(d) || festivos.has(d);
    const desde = HOY > '2026-09-01' ? HOY : '2026-09-01';
    let lectivosQuedan = 0; for (let d = desde; d <= fin; d = mas(d, 1)) if (!libreDia(d)) lectivosQuedan++;
    const puentes = [];
    for (let d = desde; d <= fin; d = mas(d, 1)) {
      if (!libreDia(d)) continue;
      let a = d, b = d; while (libreDia(mas(b, 1)) && mas(b, 1) <= fin) b = mas(b, 1);
      while (libreDia(mas(a, -1)) && mas(a, -1) >= '2026-09-01') a = mas(a, -1);
      const n = nDias(a, b);
      const motivos = [...new Set([...E.sinClase.filter(x => x[1] >= a && x[0] <= b).map(x => x[3] === 'nav' ? 'Navidad' : x[3] === 'ss' ? (/Pascua/.test(x[2]) ? 'Pascua' : 'Semana Santa') : x[2].replace(/ \(.*$/, '')), ...l.an.festivos.map(x => [iso(x.i), x]).filter(([f]) => f >= a && f <= b && !dentro(f)).map(([, x]) => x.fest.nombre)])];
      if (n >= 3 && motivos.length) puentes.push([a, b, n, motivos]);
      d = b;
    }
    // días sin cole que son laborables (para organizarse con los niños): de lunes a viernes, sin clase y sin ser festivo
    const conciliar = [];
    for (let d = desde; d <= fin; d = mas(d, 1)) if (!finde(d) && dentro(d) && !festivos.has(d)) {
      const ult = conciliar[conciliar.length - 1];
      let prev = mas(d, -1); while (finde(prev) || festivos.has(prev)) prev = mas(prev, -1);
      if (ult && ult[1] === prev) { ult[1] = d; ult[2]++; } else conciliar.push([d, d, 1]);
    }
    const nConciliar = conciliar.reduce((t, x) => t + x[2], 0);
    const quedanJson = JSON.stringify({ fin, libres: E.sinClase.map(x => [x[0], x[1]]), fest: [...festivos].filter(f => f >= '2027-01-01') });
    // hoja A4 de enero a junio (lo que queda de curso) para el PDF
    const slugPdf = P ? `${l.slug}-${E.slug}` : l.slug;
    const pdfEsc = `/pdf/calendario-escolar-2026-2027-${slugPdf}.pdf`;
    {
      const ENE = `${YEAR}-01-01`;
      const dm = iso => { const d = fUTC(iso); return `${d.getUTCDate()} ${MESES[d.getUTCMonth()].slice(0, 3)}`; };
      const corta = (a, b) => a === b ? `${cap(DIAS[fUTC(a).getUTCDay()].slice(0, 3))} ${dm(a)}` : mismoMes(a, b) ? `${fUTC(a).getUTCDate()}–${dm(b)}` : `${dm(a)}–${dm(b)}`;
      const enZona = (E.zonas || []).flatMap(([zn, fs]) => fs.map(f => [f[0], f[1], `${f[2]} (solo ${zn.replace(/^Provincia de /, 'provincia de ')})`]));
      const libres = [...E.sinClase, ...fest27.map(x => [iso(x.i), iso(x.i), x.fest.nombre])].filter(x => x[1] >= ENE);
      const celda = x => { const d = iso(x.i); const e = libres.find(([a, b]) => d >= a && d <= b); if (e) return { cls: 'f', title: e[2] }; const z = enZona.find(([a, b]) => d >= a && d <= b); if (z) return { cls: 'fp', title: z[2] }; if (d > (E.finHasta || fin) && d >= ENE) return { cls: 'fp', title: 'Vacaciones de verano' }; return null; };
      const lineas = [...libres, ...enZona.filter(x => x[1] >= ENE)].sort((x, y) => fUTC(x[0]) - fUTC(y[0])).map(([a, b, q]) => [corta(a, b), q]);
      if (!M) lineas.unshift(['Vuelta', `Vuelta a clase tras Navidad: ${fTxt(vNav)}`]);
      lineas.push(['Fin de curso', `${M ? 'Como tarde el' : E.finHasta ? 'Último día de clase, según el colegio:' : 'Último día de clase:'} ${E.finHasta ? finFrase(E, fin, false) : fTxt(fin)} (${E.etapas[0][0]})`]);
      IMPRIMIR.push([`imprimir/calendario-escolar-2026-2027-${slugPdf}.html`, hojaA4({ titulo: `Calendario escolar 2026-2027 · ${N.nombre}`, h1: 'Calendario escolar <span>2026-2027</span>', sub: `${N.nombre}: de enero a junio de ${YEAR}, lo que queda del curso. En rojo, los días sin clase${enZona.length ? '; en rosa, los que solo valen en parte del territorio y el verano' : '; en rosa, el verano'}.`, celda, fests: lineas, meses: [0, 1, 2, 3, 4, 5], pie: [`Fuente: ${E.fuentes[0].texto}.`, 'Las fiestas locales de tu municipio tampoco son lectivas. Confirma los días propios con tu colegio.'], css: 'td{height:10.5mm;font-size:10.5pt}caption{font-size:14pt}.meses{margin-top:2mm}.fs{column-count:2;font-size:9pt;margin-top:7mm}.fs b{min-width:26mm}' })]);
    }
    const hayPdf = fs.existsSync(path.join(__dirname, 'pdf', `calendario-escolar-2026-2027-${slugPdf}.pdf`));
    const conInicio = E.etapas.every(e => e[1]);
    const zonas = (E.zonas || []).map(([n, fs]) => [n, quedan(fs)]).filter(z => z[1].length);
    const entrada = M
      ? `Cada colegio ${N.de} fija su propio calendario, pero todos deben respetar unos mínimos: las clases acaban como tarde el ${fTxt(fin, true)}, y como mínimo no hay clase ${tramo(nav[0], nav[1])} en Navidad y ${tramo(ss[0], ss[1])} en Semana Santa.`
      // pasada la vuelta de Navidad, la primera frase pasa a ser la de Semana Santa; pasada esta, solo queda el fin de curso
      : `${hoyUTC <= fUTC(vNav) ? `Se vuelve de Navidad el ${fTxt(vNav)}. ` : hoyUTC <= fUTC(ss[1]) ? `Semana Santa: sin clase ${tramo(ss[0], ss[1])}. ` : ''}${E.finHasta ? `Cada colegio elige su último día, ${finFrase(E, fin)}` : `Las clases acaban ${finFrase(E, fin)}`}.`;
    // qué días sin clase añade cada municipio con sus fiestas locales (static/cole.js) y los de las ciudades grandes, a la vista
    const pueblos = M ? [] : l.hijos.filter(h => h.kind === 'muni' && (!P || h.grupo === P));
    if (P && !pueblos.length) throw new Error('Calendario escolar: sin municipios en ' + P);
    const localesCole = h => [...h.fm.keys()].filter(md => !l.fm.has(md) && `${YEAR}-${md}` <= fin && lectivo(`${YEAR}-${md}`));
    const ciudades = GRANDES.filter(g => pueblos.includes(g)).slice(0, 8);
    const conDia = ciudades.filter(c => localesCole(c).length), sinDia = ciudades.filter(c => !localesCole(c).length);
    const coleD = { id: id, n: N.nombre, y: YEAR, fin, ult: !E.finHasta, c: l.nombre, pre: l.slug, libres: [...E.sinClase.map(x => [x[0], x[1]]), ...[...festivos].map(f => [f, f])], dias: filas.map(([a, b, q]) => [a, b, q.replace(/ \(.*$/, '')]), ...(P ? { solo: pueblos.map(h => h.id) } : {}) };
    const tuPueblo = M ? '' : `<section data-empresa data-cole data-src="${RUTA_DATOS}">${pueblos.length ? `<h2>¿Y en tu municipio?</h2>
<p>Escríbelo y verás qué días sin clase añaden sus fiestas locales.</p>
${busca('cole', 'Tu municipio')}<div id="cole-res" aria-live="polite" style="margin-top:1rem"></div>` : ''}
<p class="acciones" style="margin-bottom:1.5rem"><button type="button" class="boton" id="cole-ics">Añadir los días sin cole a mi calendario</button></p>
${conDia.length ? `<div class="scroll"><table class="datos"><thead><tr><th scope="col">Ciudad</th><th scope="col">Sin clase por fiesta ${ciudades.some(c => c.base) ? 'local o de la isla' : 'local'}, de enero a junio</th></tr></thead><tbody>
${conDia.map(c => `<tr><td><a href="${c.path}">${esc(c.nombre)}</a></td><td>${cap(lista(localesCole(c).map(md => largo(IDX.get(md)))))}</td></tr>`).join('\n')}
</tbody></table></div>` : ''}
${sinDia.length ? `<p>En ${lista(sinDia.map(c => `<a href="${c.path}">${esc(c.nombre)}</a>`))} las fiestas locales no quitan ningún día de clase de enero a junio.</p>` : ''}
<script type="application/json" id="cole-d">${JSON.stringify(coleD).replace(/</g, '\\u003c')}</script>
</section>
`;
    const cuerpo = `<section class="portada"><div class="ancho">
<h1>Calendario escolar 2026-2027 ${esc(N.de)}</h1>
<p class="entrada">${esc(entrada)}</p>
${(() => { if (id !== 'cataluna') return ''; const f = s => { const [, m, d] = s.split('-').map(Number); return `${d} ${CA_MESOS[m - 1]}`; }; const t = (a, b) => a.slice(5, 7) === b.slice(5, 7) ? `del ${+a.slice(8)} al ${f(b)}` : `del ${f(a)} al ${f(b)}`; return `<p class="ca" lang="ca">Calendari escolar 2026-2027 de Catalunya: les vacances de Nadal són ${t(nav[0], nav[1])}, i les de Setmana Santa, ${t(ss[0], ss[1])}. Les classes acaben el ${f(fin)} de ${fin.slice(0, 4)}.</p>`; })()}
${M ? '' : `<p class="quedan" data-quedan='${quedanJson}'>${E.finHasta ? '<span class="q-a">Al menos</span> ' : ''}<span class="q-n">${lectivosQuedan}</span> <span class="q-t">días de clase quedan</span></p>`}
${hayPdf ? `<p class="acciones"><a class="boton boton-pdf" href="${pdfEsc}" download>Descargar en PDF</a></p>` : ''}
</div></section>
<div class="ancho">
<section><h2>Días sin clase que quedan</h2>
${listaUl(filas)}
${zonas.length ? `<h3>Según la provincia</h3>${zonas.map(([n, fs]) => `<h4>${esc(n)}</h4>${listaUl(fs)}`).join('\n')}` : ''}
<p>${esc(E.notas)} ${pueblos.length ? 'Las fiestas locales de todos los municipios están en el' : 'Mira las fiestas locales de tu municipio en el'} <a href="${l.path}">calendario laboral ${YEAR} ${esc(l.de)}</a>.</p>
</section>
${tuPueblo}${!M && puentes.length ? `<section><h2>Días seguidos sin colegio</h2>
<div class="scroll"><table class="datos"><thead><tr><th scope="col">Fechas</th><th scope="col">Días sin clase</th><th scope="col">Por qué</th></tr></thead><tbody>
${puentes.map(([a, b, n, ms]) => `<tr><td>${esc(cap(tramoCorto(a, b)))}</td><td class="nb">${n} días</td><td>${esc(lista(ms))}</td></tr>`).join('\n')}
</tbody></table></div>
</section>` : ''}
${!M && nConciliar ? `<section><h2>Sin cole, pero se trabaja</h2>
<p><strong>${plural(nConciliar, 'día laborable', 'días laborables')}</strong> hasta fin de curso:</p>
<ul class="dias-conc">${conciliar.map(([a, b, n]) => `<li><b>${esc(cap(tramoCorto(a, b)))}</b> ${plural(n, 'día laborable', 'días laborables')}</li>`).join('')}</ul>
<p>Cuádralos con tus vacaciones en el <a href="${RUTA_PLAN}?l=${l.id}">planificador</a>.</p>
</section>` : ''}
<section><h2>Inicio y final de las clases</h2>
<div class="scroll"><table class="datos"><thead><tr><th scope="col">Enseñanza</th>${conInicio ? `<th scope="col">${M ? 'Empiezan como pronto' : 'Empezaron'}</th>` : ''}<th scope="col">${M ? 'Acaban como tarde' : 'Acaban'}</th></tr></thead><tbody>
${E.etapas.map(([n, a, b], i) => `<tr><td>${esc(n)}</td>${conInicio ? `<td class="nb">${fTxt(a, true)}</td>` : ''}<td class="nb">${i === 0 && E.finHasta ? cap(finFrase(E, b)) + ', según el colegio' : fTxt(b, true)}</td></tr>`).join('\n')}
</tbody></table></div>
</section>
<p class="nota">Fuente: ${E.fuentes.map(f => `<a href="${f.url}" rel="noopener">${esc(f.texto)}</a>`).join('; ')}. ${esc(E.aplica)} Cada colegio puede tener días propios: pregunta en el tuyo.</p>
<p>${P ? `<a href="${RUTA_ESC}${l.slug}/">Calendario escolar de las otras provincias de ${esc(l.nombre)}</a>. ` : ''}<a href="${RUTA_ESC}">Calendario escolar 2026-2027 de otras comunidades</a>. Compara también la <a href="${RUTA_VUELTA}">vuelta al cole en enero</a> y la <a href="${RUTA_BLANCA}">Semana Blanca de ${YEAR}</a>.</p>
</div>`;
    const desc = M
      ? `Calendario escolar 2026-2027 ${N.de}: mínimos de Navidad y Semana Santa y último día de clase. Cada colegio fija sus fechas.`
      : `Calendario escolar ${N.de}: Navidad ${tramoCorto(nav[0], nav[1])}, Semana Santa ${tramoCorto(ss[0], ss[1])} y fin de curso ${E.finHasta ? finCorto(E, fin).toLowerCase() : `el ${fCorta(fin)}`}. `.trim();
    pagina({ ruta, titulo: (t => t.length <= 65 ? t : `Calendario escolar 2026-2027 ${N.de}`)(`Calendario escolar 2026-2027 ${N.de}: vacaciones y festivos`), desc, cuerpo, scripts: M ? [] : [`/cole.js?v=${V_COLE}`], migas: P ? [['Calendario escolar 2026-2027', RUTA_ESC], [l.nombre, `${RUTA_ESC}${l.slug}/`], [P, ruta]] : [['Calendario escolar 2026-2027', RUTA_ESC], [l.nombre, ruta]] });
    datos.push({ l, N, P, E, ruta, M, nav, ss, vNav, uNav, vSs, uSs: ultimo(ss[0]), fin, sinNav: nDias(mas(uNav, 1), mas(vNav, -1)), pdf: hayPdf ? pdfEsc : null, quedanJson, lectivosQuedan });
  }

  // comunidades cuyo calendario va por provincias (Andalucía): página con la tabla de sus provincias
  for (const l of CCAAS) {
    const ps = datos.filter(d => d.P && d.l === l); if (!ps.length) continue;
    const ruta = `${RUTA_ESC}${l.slug}/`;
    const otros = d => d.E.sinClase.filter(x => !x[3] && fUTC(x[1]) >= hoyUTC).map(x => tramoCorto(x[0], x[1])).join(', ') || 'Ninguno';
    const cuerpo = `<section class="portada"><div class="ancho">
<h1>Calendario escolar 2026-2027 ${esc(l.de)}</h1>
<p class="entrada">Cambia de una provincia a otra.</p>
</div></section>
<div class="ancho">
<div class="scroll"><table class="datos esc-tabla"><thead><tr><th scope="col">Provincia</th><th scope="col">Navidad (sin clase)</th><th scope="col">Vuelta a clase</th><th scope="col">Semana Santa</th><th scope="col">Otros días sin clase</th><th scope="col">Fin de curso</th></tr></thead><tbody>
${ps.map(d => `<tr><td><a href="${d.ruta}">${esc(d.P)}</a></td><td>${tramoCorto(d.nav[0], d.nav[1])}</td><td class="nb">${cap(fTxt(d.vNav))}</td><td>${tramoCorto(d.ss[0], d.ss[1])}</td><td>${esc(otros(d))}</td><td class="nb">${finCorto(d.E, d.fin)}</td></tr>`).join('\n')}
</tbody></table></div>
<p class="nota">El fin de curso es el de Infantil y Primaria. Además, cada municipio tiene sus fiestas locales y, según la provincia, algunos días no lectivos propios.</p>
<p><a href="${RUTA_ESC}">Calendario escolar 2026-2027 de otras comunidades</a>. Los festivos para el trabajo están en el <a href="${l.path}">calendario laboral ${YEAR} ${esc(l.de)}</a>.</p>
</div>`;
    pagina({ ruta, titulo: `Calendario escolar 2026-2027 ${l.de} por provincias`, desc: `Calendario escolar 2026-2027 ${l.de}: Navidad, vuelta al cole, Semana Santa y fin de curso en cada provincia, con la resolución de su Delegación Territorial.`, cuerpo, migas: [['Calendario escolar 2026-2027', RUTA_ESC], [l.nombre, ruta]] });
  }
  // portada del calendario escolar: tabla comparativa y vuelta al cole tras Navidad
  const cuerpo = `<section class="portada"><div class="ancho">
<h1>Calendario escolar 2026-2027</h1>
<p class="entrada">Navidad, Semana Santa y fin de curso en cada comunidad.</p>
</div></section>
<div class="ancho">
<div class="scroll"><table class="datos esc-tabla"><thead><tr><th scope="col">Comunidad</th><th scope="col">Navidad (sin clase)</th><th scope="col">Vuelta a clase</th><th scope="col">Semana Santa</th><th scope="col">Fin de curso</th></tr></thead><tbody>
${[...datos].sort((x, y) => (x.l.nombre + (x.P || '')).localeCompare(y.l.nombre + (y.P || ''), 'es')).map(d => `<tr><td><a href="${d.ruta}">${esc(d.P ? `${d.P} (${d.l.nombre})` : d.l.nombre)}</a></td><td>${d.M ? 'Mínimo ' : ''}${tramoCorto(d.nav[0], d.nav[1])}</td><td class="nb">${d.M ? 'Según el colegio' : cap(fTxt(d.vNav))}</td><td>${d.M ? 'Mínimo ' : ''}${tramoCorto(d.ss[0], d.ss[1])}</td><td class="nb">${d.M ? 'Como tarde el ' : ''}${finCorto(d.E, d.fin)}</td></tr>`).join('\n')}
</tbody></table></div>
<p>El fin de curso es el de Infantil y Primaria. Mira también <a href="${RUTA_QUEDAN}">cuántos días de clase quedan</a>, la <a href="${RUTA_VUELTA}">vuelta al cole en enero</a>, la <a href="${RUTA_BLANCA}">Semana Blanca</a>, las <a href="${RUTA_SSCOLE}">vacaciones de Semana Santa</a> y el <a href="${RUTA_FINCURSO}">fin de curso</a>.</p>
${(ps => ps.length ? `<section id="pdf"><h2>En PDF, para la nevera</h2>
<ul class="pdfs">${ps.map(d => `<li><a href="${d.pdf}" download>${esc(d.P ? `${d.P} (${d.l.nombre})` : d.l.nombre)}</a></li>`).join('')}</ul>
</section>` : '')([...datos].filter(d => d.pdf).sort((x, y) => (x.l.nombre + (x.P || '')).localeCompare(y.l.nombre + (y.P || ''), 'es')))}
${(f => f.length ? `<p>Todavía nos ${f.length === 1 ? 'falta' : 'faltan'} ${lista(f)}: ${f.length === 1 ? 'la añadiremos' : 'las añadimos'} cuando comprobemos su orden oficial. ` : '<p>')(CCAAS.filter(c => !ESCOLAR[c.id] && !Object.values(ESCOLAR).some(e => e.ccaa === c.id)).map(c => c.nombre))}</p>
</div>`;
  pagina({ ruta: RUTA_ESC, titulo: 'Calendario escolar 2026-2027 por comunidades, con PDF', desc: 'Calendario escolar 2026-2027: vacaciones de Navidad, vuelta al cole, Semana Santa y fin de curso en cada comunidad, con PDF para imprimir.', cuerpo, migas: [['Calendario escolar 2026-2027', RUTA_ESC]] });


  // ¿Cuántos días de clase quedan? Cuenta atrás del fin de curso en cada comunidad (se actualiza con la fecha del visitante)
  (function diasDeClase() {
    const ds = [...datos].filter(d => !d.M).sort((x, y) => (x.l.nombre + (x.P || '')).localeCompare(y.l.nombre + (y.P || ''), 'es'));
    const cuerpo = `<section class="portada"><div class="ancho">
<h1>¿Cuántos días de clase quedan?</h1>
<p class="entrada">Desde hoy, ya sin vacaciones ni festivos.</p>
</div></section>
<div class="ancho">
<div class="scroll"><table class="datos esc-tabla"><thead><tr><th scope="col">Dónde</th><th scope="col">Días de clase que quedan</th><th scope="col">Último día</th></tr></thead><tbody>
${ds.map(d => `<tr><td><a href="${d.ruta}">${esc(d.P ? `${d.P} (${d.l.nombre})` : d.l.nombre)}</a></td><td class="nb" data-quedan='${d.quedanJson}'>${d.E.finHasta ? 'Al menos ' : ''}<strong class="q-n">${d.lectivosQuedan}</strong></td><td class="nb">${d.E.finHasta ? finCorto(d.E, d.fin) : cap(fTxt(d.fin))}</td></tr>`).join('\n')}
</tbody></table></div>
<p class="nota">El último día es el de Infantil y Primaria. Sin restar las fiestas locales. En el País Vasco cada colegio fija el suyo.</p>
<p><a href="${RUTA_FINCURSO}">Fin de curso, también en ESO y Bachillerato</a> y <a href="${RUTA_ESC}">calendario escolar completo</a></p>
</div>`;
    pagina({ ruta: RUTA_QUEDAN, titulo: '¿Cuántos días de clase quedan? Cuenta atrás del curso 2026-2027', desc: 'Cuántos días de clase quedan hasta el fin de curso 2026-2027 en cada comunidad y provincia, sin vacaciones ni festivos. Se actualiza cada día.', cuerpo, migas: [['¿Cuántos días de clase quedan?', RUTA_QUEDAN]] });
  })();
  // Vuelta al cole tras Navidad: agrupada por día y con los días sin clase de cada sitio
  (function vueltaAlCole() {
    const nom = d => d.P ? `${d.P} (${d.l.nombre})` : d.l.nombre, enl = d => `<a href="${d.ruta}">${esc(nom(d))}</a>`;
    const ds = [...datos].sort((x, y) => nom(x).localeCompare(nom(y), 'es')), con = ds.filter(d => !d.M), sin = ds.filter(d => d.M);
    const dias = [...new Set(con.map(d => d.vNav))].sort();
    // una comunidad entera el mismo día se nombra una vez, no provincia a provincia
    const quien = v => {
      const vistos = new Set(), out = [];
      for (const d of con.filter(x => x.vNav === v)) {
        if (d.P && con.filter(x => x.l === d.l).every(x => x.vNav === v)) { if (!vistos.has(d.l)) { vistos.add(d.l); out.push([d.l.nombre, `<a href="${RUTA_ESC}${d.l.id}/">${esc(d.l.nombre)}</a>`]); } } else out.push([nom(d), enl(d)]);
      }
      return out.sort((a, b) => a[0].localeCompare(b[0], 'es'));
    };
    const faltan = CCAAS.filter(c => !ESCOLAR[c.id] && !Object.values(ESCOLAR).some(e => e.ccaa === c.id)).map(c => c.nombre);
    const grupos = dias.map(v => [v, quien(v)]), txt = grupos.map(([v, q]) => `${fTxt(v)}: ${lista(q.map(x => x[0]))}`).join('. ');
    // datos del selector: fecha, días de enero sin cole en los que se trabaja y a qué enseñanzas se aplica la orden
    const D = Object.fromEntries(ds.map(d => {
      const k = slugify(nom(d)), pdf = `/pdf/calendario-escolar-2026-2027-${d.ruta.slice(RUTA_ESC.length, -1).replace('/', '-')}.pdf`;
      if (d.M) return [k, { m: `Como mínimo, no hay clase hasta el ${fTxt(d.nav[1])}.`, pdf }];
      const cubrir = []; for (let x = `${YEAR}-01-01`; x < d.vNav; x = mas(x, 1)) if (!finde(x) && !d.l.an.festivos.some(f => iso(f.i) === x)) cubrir.push(x);
      return [k, { id: k, pdf, v: d.vNav, t: cap(fTxt(d.vNav)), w: lista(cubrir.map((x, i, t) => i < t.length - 1 ? diaSemNum(x) : fTxt(x))), e: d.E.aplica }];
    }));
    if (Object.keys(D).length !== ds.length) throw new Error('Vuelta al cole: dos sitios con el mismo nombre');
    const cuerpo = `<section class="portada"><div class="ancho">
<h1>Vuelta al cole en enero de ${YEAR}</h1>
<p class="entrada">${dias.length > 1 ? `Entre el ${diaSemNum(dias[0])} y el ${fTxt(dias[dias.length - 1])}, según la comunidad.` : `El ${fTxt(dias[0])}.`}</p>
</div></section>
<div class="ancho">
<section class="calc-wrap"><h2>¿Dónde va al cole?</h2>
<form class="calc"><p><label for="b-donde">Comunidad o provincia</label><select id="b-donde"><option value="">Elige</option>${ds.map(d => `<option value="${slugify(nom(d))}">${esc(nom(d))}</option>`).join('')}</select></p>
<div class="res" id="b-out" aria-live="polite" hidden></div></form>
<script type="application/json" id="blanca-d">${JSON.stringify(D)}</script></section>
${grupos.map(([v, q]) => `<section><h2>${cap(fTxt(v))}</h2><p>${lista(q.map(x => x[1]))}.</p></section>`).join('\n')}
<section><h2>Cuánto duran las vacaciones</h2>
<div class="scroll"><table class="datos fest"><thead><tr><th scope="col">Dónde</th><th scope="col">Sin clase</th><th scope="col">Días</th></tr></thead><tbody>
${con.map(d => `<tr><td>${enl(d)}</td><td>${[mas(d.uNav, 1), mas(d.vNav, -1)].map(x => `${fUTC(x).getUTCDate()} ${MESES[fUTC(x).getUTCMonth()].slice(0, 3)}`).join(' al ')}</td><td class="c">${d.sinNav}</td></tr>`).join('\n')}
</tbody></table></div></section>
${sin.length ? `<p>En el ${lista(sin.map(enl))} cada colegio pone su fecha.</p>` : ''}
<p class="nota">Días contados con los fines de semana. Fechas de Infantil y Primaria, sacadas de la orden oficial enlazada en cada página.${faltan.length ? ` ${faltan.length === 1 ? 'Falta' : 'Faltan'} ${lista(faltan)}.` : ''}</p>
<p>Lo siguiente: la <a href="${RUTA_BLANCA}">Semana Blanca y los días sin clase de febrero</a>.</p>
</div>`;
    pagina({ ruta: RUTA_VUELTA, titulo: `¿Cuándo empieza el cole en enero de ${YEAR}? Fecha por comunidad`, desc: `Vuelta al cole en enero de ${YEAR} en cada comunidad: ${mismoMes(dias[0], dias[dias.length - 1]) ? `entre el ${diaSemNum(dias[0])} y el ${fTxt(dias[dias.length - 1])}` : ''}. Con las fechas oficiales y lo que duran las vacaciones.`, cuerpo, scripts: [`/blanca.js?v=${V_BLANCA}`], migas: [['Calendario escolar 2026-2027', RUTA_ESC], ['Vuelta al cole en enero', RUTA_VUELTA]] });
    if (process.env.VER) console.log(txt);
  })();
  // Vacaciones de Semana Santa en los colegios
  (function semanaSantaCole() {
    const nom = d => d.P ? `${d.P} (${d.l.nombre})` : d.l.nombre, enl = d => `<a href="${d.ruta}">${esc(nom(d))}</a>`;
    const ds = [...datos].sort((x, y) => nom(x).localeCompare(nom(y), 'es')), con = ds.filter(d => !d.M), sin = ds.filter(d => d.M);
    const filas = con.map(d => { const a = mas(d.uSs, 1), b = mas(d.vSs, -1); return { d, a, b, n: nDias(a, b) }; });
    // las provincias de una comunidad con las mismas fechas van juntas en una fila
    const juntas = [], vistos = new Set();
    for (const f of filas) {
      const hs = filas.filter(x => x.d.l === f.d.l);
      if (hs.length > 1 && hs.every(x => x.a === f.a && x.b === f.b)) { if (!vistos.has(f.d.l)) { vistos.add(f.d.l); juntas.push({ ...f, txt: `<a href="${RUTA_ESC}${f.d.l.slug}/">${esc(f.d.l.nombre)}</a>`, k: f.d.l.nombre }); } } else juntas.push({ ...f, txt: enl(f.d), k: nom(f.d) });
    }
    juntas.sort((x, y) => x.k.localeCompare(y.k, 'es'));
    const antes = juntas.filter(f => f.a < `${YEAR}-03-24`), despues = juntas.filter(f => f.a >= `${YEAR}-03-24`), max = Math.max(...juntas.map(f => f.n));
    if (despues.some(f => f.a !== `${YEAR}-03-25`)) throw new Error('Semana Santa en los colegios: revisar el texto de entrada');
    const vs = [...new Set(juntas.map(f => f.d.vSs))].sort();
    const cuerpo = `<section class="portada"><div class="ancho">
<h1>Vacaciones escolares de Semana Santa ${YEAR}</h1>
<p class="entrada">Casi todos paran antes del Domingo de Ramos. ${cap(lista(despues.map(f => conArt(f.d.l))))} esperan al Jueves Santo y libran también la semana siguiente. Se vuelve a clase entre el ${mismoMes(vs[0], vs[vs.length - 1]) ? diaSemNum(vs[0]) : fTxt(vs[0])} y el ${fTxt(vs[vs.length - 1])}.</p>
</div></section>
<div class="ancho">
${[['Antes del Domingo de Ramos', antes], ['Desde el Jueves Santo', despues]].filter(x => x[1].length).map(([t, fs]) => `<section><h2>${t}</h2>
<div class="scroll"><table class="datos fest"><thead><tr><th scope="col">Dónde</th><th scope="col">Sin clase</th><th scope="col">Vuelven</th><th scope="col">Días</th></tr></thead><tbody>
${fs.map(f => `<tr><td>${f.txt}</td><td>${esc(cap(tramoCorto(f.a, f.b)))}</td><td class="nb">${esc(diaSemNum(f.d.vSs))}</td><td class="c">${f.n}</td></tr>`).join('\n')}
</tbody></table></div></section>`).join('\n')}
${sin.length ? `<p>En el ${lista(sin.map(enl))} cada colegio pone su fecha.</p>` : ''}
<p class="nota">Días contados con los fines de semana. Las fechas salen de la orden oficial enlazada en cada página.</p>
<p>¿Y en el trabajo? Mira <a href="/puentes-${YEAR}/semana-santa/">dónde son festivos el Jueves Santo y el Lunes de Pascua</a>. Después ya solo queda el <a href="${RUTA_FINCURSO}">fin de curso</a>.</p>
</div>`;
    if (process.env.VER) console.log(juntas.map(f => `${f.k}: ${f.a} a ${f.b}, vuelven ${f.d.vSs} (${f.n})`).join('\n'), max);
    pagina({ ruta: RUTA_SSCOLE, titulo: `Vacaciones escolares de Semana Santa ${YEAR} por comunidad`, desc: `Qué días no hay colegio en Semana Santa de ${YEAR} en cada comunidad y qué día se vuelve a clase, según el calendario escolar oficial.`, cuerpo, migas: [['Calendario escolar 2026-2027', RUTA_ESC], ['Semana Santa', RUTA_SSCOLE]] });
  })();
  // Fin de curso: último día de Infantil y Primaria, por fecha, y las etapas que acaban otro día
  (function finDeCurso() {
    const nom = d => d.P ? `${d.P} (${d.l.nombre})` : d.l.nombre, enl = d => `<a href="${d.ruta}">${esc(nom(d))}</a>`;
    const ds = [...datos].sort((x, y) => nom(x).localeCompare(nom(y), 'es')), con = ds.filter(d => !d.E.finHasta), sin = ds.filter(d => d.E.finHasta);
    const dias = [...new Set(con.map(d => d.fin))].sort();
    const quien = v => {
      const vistos = new Set(), out = [];
      for (const d of con.filter(x => x.fin === v)) {
        if (d.P && con.filter(x => x.l === d.l).every(x => x.fin === v)) { if (!vistos.has(d.l)) { vistos.add(d.l); out.push([d.l.nombre, `<a href="${RUTA_ESC}${d.l.slug}/">${esc(d.l.nombre)}</a>`]); } } else out.push([nom(d), enl(d)]);
      }
      return out.sort((a, b) => a[0].localeCompare(b[0], 'es'));
    };
    const bach = ds.map(d => [d, d.E.etapas.find(e => /^2\.º de Bachillerato$/.test(e[0]))]).filter(x => x[1]);
    const otras = ds.map(d => [d, d.E.etapas.filter(e => /ESO|1\.º de Bachillerato|^Bachillerato/.test(e[0]) && !/^2\.º/.test(e[0]) && e[2] !== d.fin)]).filter(x => x[1].length);
    const cuerpo = `<section class="portada"><div class="ancho">
<h1>Fin de curso ${YEAR}: cuándo acaba el colegio</h1>
<p class="entrada">Entre el ${diaSemNum(dias[0])} y el ${fTxt(dias[dias.length - 1])}, según la comunidad.</p>
</div></section>
<div class="ancho">
${dias.map(v => `<section><h2>${cap(fTxt(v))}</h2><p>${lista(quien(v).map(x => x[1]))}.</p></section>`).join('\n')}
${sin.map(d => `<p>En ${enl(d)}, ${finFrase(d.E, d.fin)}: lo fija cada colegio.</p>`).join('\n')}
<section><h2>En el instituto</h2>
<p>La ESO y el Bachillerato acaban casi siempre el mismo día que Primaria. Estos no:</p>
<div class="scroll"><table class="datos fest"><thead><tr><th scope="col">Dónde</th><th scope="col">Quién</th><th scope="col">Último día</th></tr></thead><tbody>
${otras.flatMap(([d, es]) => es.map(e => `<tr><td>${enl(d)}</td><td>${esc(e[0])}</td><td class="nb">${esc(fCorta(e[2]))}</td></tr>`)).join('\n')}
</tbody></table></div>
${bach.length ? pliega('2.º de Bachillerato, que acaba en mayo', `<p>En las demás comunidades la orden no le pone una fecha aparte.</p><table class="datos"><tbody>${bach.map(([d, e]) => `<tr><td>${enl(d)}</td><td class="nb">${esc(cap(fTxt(e[2])))}</td></tr>`).join('')}</tbody></table>`) : ''}
</section>
<p class="nota">Las fechas son el último día de clase de Infantil y Primaria según la orden oficial enlazada en cada página.</p>
<p>Si llevas la cuenta: <a href="${RUTA_QUEDAN}">cuántos días de clase quedan</a>.</p>
</div>`;
    if (process.env.VER) console.log(dias.map(v => `${v}: ${quien(v).map(x => x[0]).join(', ')}`).join('\n'));
    pagina({ ruta: RUTA_FINCURSO, titulo: `Fin de curso ${YEAR}: cuándo acaba el colegio por comunidad`, desc: `Último día de clase del curso 2026-2027 en cada comunidad: entre el ${diaSemNum(dias[0])} y el ${fTxt(dias[dias.length - 1])}. También ESO y Bachillerato.`, cuerpo, migas: [['Calendario escolar 2026-2027', RUTA_ESC], ['Fin de curso', RUTA_FINCURSO]] });
  })();
  // Semana Blanca y días sin clase de febrero (del 1 de febrero al 1 de marzo de 2027)
  (function semanaBlanca() {
    const F0 = `${YEAR}-02-01`, F1 = `${YEAR}-03-01`;
    const enV = x => x[1] >= F0 && x[0] <= F1, rango2 = (a, b) => `del ${fTxt(a)} al ${fTxt(b)}`;
    const fila = (nombre, ruta, l, entradas) => {
      const festF = l.an.festivos.map(x => [iso(x.i), x]).filter(([d, x]) => d >= F0 && d <= F1 && DAYS[x.i].w >= 1 && DAYS[x.i].w <= 5).map(([d, x]) => [d, d, x.fest.nombre]);
      const items = [...entradas.filter(enV), ...festF.filter(f => !entradas.some(e => f[0] >= e[0] && f[0] <= e[1]))].sort((a, b) => fUTC(a[0]) - fUTC(b[0]));
      if (!items.length) return null;
      const libre = d => finde(d) || items.some(([a, b]) => d >= a && d <= b);
      let mejor = null;
      for (const [a0] of items) { let a = a0, b = a0; while (libre(mas(a, -1))) a = mas(a, -1); while (libre(mas(b, 1))) b = mas(b, 1); const n = nDias(a, b); if (!mejor || n > mejor[2]) mejor = [a, b, n]; }
      // días de lunes a viernes sin clase que no son festivo: los que los padres tienen que cubrir
      const cubrir = []; for (const [a, b] of items) for (let d = a; d <= b; d = mas(d, 1)) if (!finde(d) && !l.an.festivos.some(x => iso(x.i) === d)) cubrir.push(d);
      return { nombre, ruta, items, mejor, cubrir };
    };
    const filas = [], sinFeb = [], opciones = [];
    const apunta = (nombre, ruta, f) => { opciones.push({ nombre, ruta, f }); if (f) filas.push(f); else sinFeb.push(nombre); };
    for (const d of [...datos].sort((x, y) => (x.l.nombre + (x.P || '')).localeCompare(y.l.nombre + (y.P || ''), 'es'))) {
      if (d.M) continue;
      const nombre = d.P ? `${d.P} (${d.l.nombre})` : d.l.nombre;
      const zs = (d.E.zonas || []).filter(([, fs]) => fs.some(enV));
      if (zs.length) { for (const [zn, fs] of d.E.zonas) { const n = `${zn.replace(/^Provincia de /, '')} (${d.l.nombre})`; apunta(n, d.ruta, fila(n, d.ruta, d.l, [...d.E.sinClase, ...fs])); } continue; }
      apunta(nombre, d.ruta, fila(nombre, d.ruta, d.l, d.E.sinClase));
    }
    const D = Object.fromEntries(opciones.map(({ nombre, ruta, f }) => {
      const id = ruta.slice(RUTA_ESC.length, -1).replace('/', '-'), pdf = `/pdf/calendario-escolar-2026-2027-${id}.pdf`, k = slugify(nombre);
      if (!f) return [k, { pdf }];
      return [k, { id: k, pdf, n: f.mejor[2], t: `${cap(rango2(f.mejor[0], f.mejor[1]))}.`, i: f.items.map(([a, b, q]) => [a, b, q.replace(/ \(.*\)$/, '')]), w: lista(f.cubrir.map((d, i, t) => i < t.length - 1 && mismoMes(d, t[t.length - 1]) ? diaSemNum(d) : fTxt(d))) }];
    }));
    if (Object.keys(D).length !== opciones.length) throw new Error('Semana Blanca: dos sitios con el mismo nombre');
    const blancas = filas.filter(f => f.items.some(x => /Semana Blanca/.test(x[2])));
    const cuerpo = `<section class="portada"><div class="ancho">
<h1>Semana Blanca ${YEAR}</h1>
<p class="entrada">${blancas.length ? `Semana entera solo en ${lista(blancas.map(f => f.nombre))}, ${tramoCorto(...blancas[0].items.find(x => /Semana Blanca/.test(x[2])).slice(0, 2))}.` : ''} En el resto, días sueltos o ninguno.</p>
</div></section>
<div class="ancho">
<section class="calc-wrap"><h2>¿Dónde va al cole?</h2>
<form class="calc"><p><label for="b-donde">Comunidad o provincia</label><select id="b-donde"><option value="">Elige</option>${opciones.map(o => `<option value="${slugify(o.nombre)}">${esc(o.nombre)}</option>`).join('')}</select></p>
<div class="res" id="b-out" aria-live="polite" hidden></div></form>
<script type="application/json" id="blanca-d">${JSON.stringify(D)}</script></section>
<h2>Todas las fechas</h2>
<div class="scroll"><table class="datos fest"><thead><tr><th scope="col">Dónde</th><th scope="col">Sin clase</th><th scope="col">Días</th></tr></thead><tbody>
${filas.map(f => `<tr><td><a href="${f.ruta}">${esc(f.nombre)}</a></td><td>${f.items.map(([a, b, q]) => `${esc(cap(tramoCorto(a, b)))}<span class="solo">${esc(q.replace(/ \(.*\)$/, ''))}</span>`).join('')}</td><td class="c">${f.mejor[2]}</td></tr>`).join('\n')}
</tbody></table></div>
<p class="nota">Los días son los del descanso más largo, con el fin de semana. En muchos pueblos también es fiesta el martes de Carnaval: <a href="${RUTA_CARNAVAL}">mira en cuáles</a>.</p>
${sinFeb.length ? `<p>No hay días sin clase fijados para todos en febrero en: ${esc(lista(sinFeb))}. Algunos colegios o municipios ponen los suyos, sobre todo en Carnaval.</p>` : ''}
<p>Antes viene la <a href="${RUTA_VUELTA}">vuelta al cole en enero</a> y después, las <a href="${RUTA_SSCOLE}">vacaciones de Semana Santa</a>. Todo junto, en el <a href="${RUTA_ESC}">calendario escolar de cada comunidad</a>.</p>
</div>`;
    pagina({ ruta: RUTA_BLANCA, titulo: `Semana Blanca ${YEAR}: cuándo es en cada comunidad`, desc: `Semana Blanca ${YEAR}: fechas oficiales, días sin clase de febrero en cada comunidad y provincia y el descanso más largo que se puede hacer.`, cuerpo, scripts: [`/blanca.js?v=${V_BLANCA}`], migas: [[`Semana Blanca ${YEAR}`, RUTA_BLANCA]] });
  })();
})();

// ---------- días laborables ----------
// Datos de todos los lugares para la calculadora, el planificador y la caja de la portada: /datos/lugares-AÑO.json
// l: [{ id, n: nombre, c: comunidad (si no es una), p: lugar del que hereda los festivos, f: { 'MM-DD': nombre }, u: ruta }]
const DATOS_LUGARES = { y: YEAR, l: CCAAS.flatMap(c => [c, ...c.hijos]).map(l => l.kind === 'muni'
  ? { id: l.id, n: l.nombre, c: l.parent.nombre, p: (l.base || l.parent).id, f: Object.fromEntries(l.propios.map(md => [md, l.fm.get(md).nombre])), u: l.path }
  : { id: l.id, n: l.nombre, ...(l.kind === 'ccaa' ? {} : { c: l.parent.nombre }), f: Object.fromEntries([...l.fm].map(([md, f]) => [md, f.nombre])), u: l.path }) };
(function laborables() {
  const cuerpo = `<section class="portada"><div class="ancho">
<h1>Días laborables de ${YEAR}</h1>
<p class="entrada">Cuéntalos entre dos fechas o míralos por comunidad.</p>
</div></section>
<div class="ancho">
<section id="calculadora"><h2>Entre dos fechas</h2>
<form class="calc" data-calc data-src="${RUTA_DATOS}">
<p><label for="c-ter">Comunidad</label>${opcionesCcaa('c-ter', 'madrid')}</p>
<div class="busca p-busca" data-busca><label for="c-q">Municipio, si quieres</label><input id="c-q" type="search" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="false" aria-controls="c-q-lista" aria-autocomplete="list" placeholder="Escribe tu municipio"><ul id="c-q-lista" class="busca-l" role="listbox" hidden></ul></div>
<p><label for="c-ini">Desde</label><input type="date" id="c-ini" min="${YEAR}-01-01" max="${YEAR}-12-31" value="${YEAR}-01-01"></p>
<p><label for="c-fin">Hasta</label><input type="date" id="c-fin" min="${YEAR}-01-01" max="${YEAR}-12-31" value="${YEAR}-01-31"></p>
<p class="chk"><input type="checkbox" id="c-sab"><label for="c-sab">En mi empresa el sábado es laborable</label></p>
<div class="res" id="c-out" aria-live="polite"></div>
</form>
<p>¿Eres la empresa? <a href="${RUTA_EMPRESA}">Haz su calendario laboral</a>, con horario y cierres.</p>
<p>Cuenta el primer día y el último. Para plazos de trámites, usa la de <a href="/dias-inhabiles-${YEAR}/#calculadora">días hábiles</a>.</p>
</section>
<section><h2>Por comunidad</h2>
<div class="scroll"><table class="datos num"><thead><tr><th scope="col">Comunidad</th><th scope="col">Festivos entre semana</th><th scope="col">Días laborables</th>${MESES.map(m => `<th scope="col"><abbr title="${cap(m)}">${cap(m.slice(0, 3))}</abbr></th>`).join('')}</tr></thead><tbody>
${CCAAS.map(l => `<tr><td><a href="${l.path}">${esc(l.nombre)}</a></td><td>${l.an.entreSemana}</td><td><strong>${l.an.labTotal}</strong></td>${l.an.labMes.map(n => `<td>${n}</td>`).join('')}</tr>`).join('\n')}
</tbody></table></div>
<p>De lunes a viernes. Faltan por restar las 2 fiestas de cada municipio y, en Canarias, la de cada isla.</p></section>
<p class="nota">Fuente: <a href="${FUENTE_BOE.url}" rel="noopener">${esc(FUENTE_BOE.texto)}</a>.</p>
</div>`;
  pagina({ ruta: `/dias-laborables-${YEAR}/`, titulo: `Días laborables ${YEAR}: calculadora y tabla por comunidad`, desc: `Cuántos días laborables tiene ${YEAR} en cada comunidad autónoma, mes a mes, y calculadora para contar los días laborables entre dos fechas con los festivos del BOE.`, cuerpo, migas: [[`Días laborables ${YEAR}`, `/dias-laborables-${YEAR}/`]] });
})();

// ---------- días inhábiles (plazos administrativos) ----------
const { INHABILES, FUENTE_INHABILES, NOTAS_INHABILES } = require('./data/inhabiles-2027.js');
const RUTA_INH = `/dias-inhabiles-${YEAR}/`;
(function inhabiles() {
  // los días del anexo del BOE tienen que ser los festivos entre semana de cada comunidad (dos boletines que se comprueban entre sí)
  const inhDe = l => INHABILES.filter(([, cs]) => cs === 'todas' || cs.includes(l.code)).map(([md]) => IDX.get(md));
  for (const l of CCAAS) {
    const a = inhDe(l).join(','), b = l.an.festivos.filter(x => x.w >= 1 && x.w <= 5).map(x => x.i).join(',');
    if (a !== b) throw new Error(`Días inhábiles distintos de los festivos en ${l.nombre}: ${a} / ${b}`);
  }
  const nac = INHABILES.filter(([, cs]) => cs === 'todas').map(([md]) => IDX.get(md));
  const fechaCorta = i => `${DAYS[i].d} ${MESES[DAYS[i].m].slice(0, 3)}`;
  const minLab = Math.min(...CCAAS.map(l => l.an.labTotal)), maxLab = Math.max(...CCAAS.map(l => l.an.labTotal));
  const calc = def => `<section id="calculadora" class="calc-wrap"><h2>¿Hasta cuándo tengo?</h2>
<form class="calc plazo" data-plazo data-src="${RUTA_DATOS}">
<p><label for="p-ter">Comunidad</label>${opcionesCcaa('p-ter', def)}</p>
<div class="busca p-busca" data-busca><label for="p-q">Municipio, si quieres</label><input id="p-q" type="search" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="false" aria-controls="p-q-lista" aria-autocomplete="list" placeholder="Escribe tu municipio"><ul id="p-q-lista" class="busca-l" role="listbox" hidden></ul></div>
<p><label for="p-ini">Día en que te notifican o se publica</label><input type="date" id="p-ini" min="2026-12-09" max="${YEAR}-12-31" value="${HOY >= '2026-12-09' && HOY <= `${YEAR}-12-31` ? HOY : `${YEAR}-01-04`}"></p>
<p class="p-n"><label for="p-n">Plazo</label><span><input type="number" id="p-n" min="1" max="365" value="10" inputmode="numeric"> <select id="p-u" aria-label="Unidad del plazo"><option value="h" selected>días hábiles</option><option value="n">días naturales</option><option value="m">meses</option></select></span></p>
<div class="res" id="p-out" aria-live="polite"><noscript><p>La calculadora necesita JavaScript.</p></noscript></div>
</form>
<p>Empieza el día siguiente a la notificación y se salta sábados, domingos y festivos. Los juzgados van por otras reglas: lee siempre tu notificación.</p>
</section>`;
  const reglas = [
    ['¿Cómo se cuenta un plazo de un mes?', 'Se cuenta de fecha a fecha: si te notifican el 15 de marzo, acaba el 15 de abril. Si ese mes no tiene ese día (un 31, por ejemplo), acaba el último día del mes. Si el último día es inhábil, el plazo pasa al primer día hábil siguiente.'],
    ['¿Son inhábiles los sábados?', 'Sí. Desde el 2 de octubre de 2016, con la Ley 39/2015, los sábados ya no cuentan en los plazos por días hábiles.'],
    ['¿Agosto es inhábil?', `No para los trámites con la Administración: en ${YEAR} solo son inhábiles sus sábados, sus domingos y los festivos de agosto (el 16 en seis comunidades y el 5 en Ceuta). En los juzgados las reglas son otras.`],
    ['¿Cuentan las fiestas locales?', 'Sí, en ese municipio. Cada comunidad fija en su propio calendario los días inhábiles de sus ayuntamientos. Además, si un día es inhábil donde vives y hábil donde está el organismo, o al revés, se toma como inhábil (artículo 30.6 de la Ley 39/2015). Elige tu municipio en la calculadora para contarlas.'],
    ['¿Y si presento por internet en un día inhábil?', 'El registro electrónico está abierto todos los días a todas horas. Pero, para los plazos por días hábiles, lo que presentas un día inhábil cuenta como presentado a primera hora del siguiente día hábil (artículo 31 de la Ley 39/2015). En el registro electrónico vale el calendario de la sede del organismo.'],
  ];
  const tablaCcaa = `<div class="scroll"><table class="datos"><thead><tr><th scope="col">Comunidad</th><th scope="col">Inhábiles entre semana</th><th scope="col">Días propios de la comunidad</th><th scope="col">Días hábiles</th></tr></thead><tbody>
${CCAAS.map(l => { const propios = inhDe(l).filter(i => !nac.includes(i)); return `<tr><td><a href="#calendario" data-c="${l.slug}">${esc(l.nombre)}</a></td><td class="nb">${inhDe(l).length}</td><td>${propios.map(fechaCorta).join(', ')}</td><td class="nb"><strong>${l.an.labTotal}</strong></td></tr>`; }).join('\n')}
</tbody></table></div>`;
  const inicial = CCAAS.find(l => l.id === 'madrid');
  const resumen = l => `Los sábados, los domingos y ${plural(inhDe(l).length, 'día', 'días')} entre semana. Quedan ${l.an.labTotal} días hábiles.`;
  const celdaDe = l => x => { const f = l.fm.get(x.md); return f && x.w >= 1 && x.w <= 5 ? { cls: 'f', title: `Inhábil: ${f.nombre}` } : null; };
  const cuerpo = `<section class="portada"><div class="ancho">
<h1>Días inhábiles ${YEAR}</h1>
<p class="entrada">Los días que no cuentan en los plazos de la Administración.</p>
</div></section>
<div class="ancho">
${calc('madrid')}
<section id="calendario" data-inh><h2>El calendario de tu comunidad</h2>
<p class="chk-ter"><label for="i-ter">Comunidad</label> <select id="i-ter">${CCAAS.map(l => `<option value="${l.slug}" data-id="${l.id}"${l === inicial ? ' selected' : ''}>${esc(l.nombre)}</option>`).join('')}</select></p>
<p id="i-res" aria-live="polite">${resumen(inicial)}</p>
${planificador(celdaDe(inicial))}
<ul class="leyenda"><li><span class="k f">1</span> Inhábil por festivo</li><li><span class="k w">1</span> Sábado y domingo, también inhábiles</li></ul>
<div class="scroll"><table class="datos"><thead><tr><th scope="col">Fecha</th><th scope="col">Fiesta</th><th scope="col">Dónde</th></tr></thead><tbody id="i-filas">${inhDe(inicial).map(i => `<tr><td>${fechaTabla(i)}</td><td>${esc(inicial.fm.get(DAYS[i].md).nombre)}</td><td>${nac.includes(i) ? 'Toda España' : esc(inicial.nombre)}</td></tr>`).join('')}</tbody></table></div>
<p>También las 2 fiestas de cada municipio: míralas en el <a id="i-cal" href="${inicial.path}">calendario ${esc(inicial.de)}</a>.</p>
${pliega('Días hábiles de cada mes', `<table class="datos num"><thead><tr><th scope="col">Mes</th><th scope="col">Días hábiles</th></tr></thead><tbody id="i-meses">${MESES.map((m, k) => `<tr><td>${cap(m)}</td><td>${inicial.an.labMes[k]}</td></tr>`).join('')}</tbody></table>`)}
<script type="application/json" id="i-datos">${JSON.stringify(Object.fromEntries(CCAAS.map(l => [l.slug, { n: l.nombre, r: resumen(l), c: l.path, de: `calendario ${l.de}`, m: l.an.labMes, f: inhDe(l).map(i => [DAYS[i].md, l.fm.get(DAYS[i].md).nombre, nac.includes(i) ? 1 : 0]) }]))).replace(/</g, '\\u003c')}</script>
</section>
<section><h2>Todas las comunidades</h2>
${tablaCcaa}
${pliega('En Canarias y en Arán', `<p>${NOTAS_INHABILES.CAN} ${NOTAS_INHABILES.CAT}</p>`)}
</section>
${faqHtml(reglas, 'Cómo se cuentan los plazos')}
<p class="nota">Fuente: <a href="${FUENTE_INHABILES.url}" rel="noopener">${esc(FUENTE_INHABILES.texto)}</a>, comprobada con las fiestas laborales de ${YEAR} del BOE. Las reglas de los plazos son las del artículo 30 de la <a href="https://www.boe.es/buscar/act.php?id=BOE-A-2015-10565#a30" rel="noopener">Ley 39/2015</a>. Ante la duda, pregunta al organismo de tu trámite.</p>
</div>`;
  pagina({ ruta: RUTA_INH, titulo: `Días inhábiles ${YEAR}: calendario oficial y calculadora de plazos`, desc: `Calendario de días inhábiles de ${YEAR} del BOE para plazos administrativos: los de toda España, los de cada comunidad y calculadora de plazos en días hábiles.`, cuerpo, migas: [[`Días inhábiles ${YEAR}`, RUTA_INH]], ldExtra: [faqLd(reglas)] });

})();

// ---------- planificador de vacaciones ----------
(function planificadorVacaciones() {
  const def = LUGARES.find(l => l.id === 'madrid-madrid-capital') || ccaa('MAD');
  // El tramo de descanso más largo que se puede juntar pidiendo como mucho k días
  const masLargo = (c, k) => {
    const d = c.an.days; let m = null, a = 0, coste = 0;
    for (let b = 0; b < d.length; b++) { if (!d[b].free) coste++; while (coste > k) if (!d[a++].free) coste--; if (!m || b - a + 1 > m.len) m = { a, b, len: b - a + 1 }; }
    return m;
  };
  const filas = CCAAS.map(c => ({ c, p5: planDe(c, 5), p10: masLargo(c, 10) }));
  const cuerpo = `<section class="portada pl-portada"><div class="ancho">
<h1>Planificador de vacaciones ${YEAR}</h1>
<p class="entrada">Coloca tus días donde más cunden, con las fiestas de tu municipio.</p>
</div></section>
<div class="ancho">
<section id="planificador" class="pl" data-plan data-src="${RUTA_DATOS}" data-def="${def.id}" data-def-n="${esc(def.nombre)}">
<form class="pl-form" action="${RUTA_PLAN}" method="get">
<div class="pl-campo pl-donde"><p class="pl-l">Dónde trabajas</p>${busca('pl', 'Escribe tu municipio o tu comunidad')}<p class="pl-elegido" id="pl-elegido">${esc(def.nombre)}</p></div>
<div class="pl-campo"><label class="pl-l" for="pl-d">Días de vacaciones para repartir</label><div class="pl-dias"><input type="range" id="pl-d" name="d" min="1" max="30" value="5"><output id="pl-dn" for="pl-d">5</output></div></div>
<fieldset class="pl-campo pl-modo"><legend class="pl-l">Cómo los quieres</legend>
<label><input type="radio" name="m" value="escapadas" checked> Muchas escapadas cortas</label>
<label><input type="radio" name="m" value="viajes"> Pocos viajes largos</label></fieldset>
<p class="chk pl-campo"><input type="checkbox" id="pl-s" name="s" value="1"><label for="pl-s">En mi trabajo el sábado es laborable</label></p>
</form>
<h2 class="salto-l">Tu plan</h2>
<div class="pl-res" id="pl-res" aria-live="polite"><noscript><p>El planificador necesita JavaScript.</p></noscript></div>
</section>

<section id="comunidades">
<h2>Lo que dan de sí 5 días</h2>
<div class="scroll"><table class="datos"><thead><tr><th scope="col">Comunidad</th><th scope="col">Descanso con 5 días</th><th scope="col">Escapadas</th><th scope="col">El viaje más largo con 10 días</th></tr></thead><tbody>
${filas.map(({ c, p5, p10 }) => { const m = p10; return `<tr><td><a href="${RUTA_PLAN}?l=${c.id}">${esc(c.nombre)}</a></td><td class="c">${p5.total} días</td><td>${p5.es.length}</td><td>${m ? `<span class="sa">${m.len} días, ${rango(m.a, m.b)}</span><span class="sm">${m.len} días: ${DAYS[m.a].d} ${MESES[DAYS[m.a].m].slice(0, 3)} al ${DAYS[m.b].d} ${MESES[DAYS[m.b].m].slice(0, 3)}</span>` : ''}</td></tr>`; }).join('\n')}
</tbody></table></div>
<p class="nota">Sin fiestas locales ni la de cada isla.</p>
</section>

<section id="puentes-grandes">
<h2>Los puentes grandes</h2>
<ul class="momentos">${MOMENTOS.map(mo => `<li><a href="${mo.ruta}"><span class="mo-n">${esc(mo.corto)}</span> <span class="mo-d">${mo.tope.len} días pidiendo ${mo.tope.k}</span></a></li>`).join('')}</ul>
</section>

<p class="nota">Festivos: <a href="${FUENTE_BOE.url}" rel="noopener">${esc(FUENTE_BOE.texto)}</a> y los boletines de cada comunidad para las fiestas locales (están en <a href="/fuentes/">fuentes y método</a>).</p>
</div>`;
  pagina({ ruta: RUTA_PLAN, titulo: `Planificador de vacaciones ${YEAR}: qué días pedir`, desc: `Elige tu municipio y cuántos días de vacaciones tienes: te decimos qué días pedir en ${YEAR} para encadenar puentes y festivos y descansar el máximo.`, cuerpo, clase: 'plan', scripts: ['/plan.js'], migas: [[`Planificador de vacaciones ${YEAR}`, RUTA_PLAN]] });
})();

// ---------- calendario laboral de empresa ----------
// Programas de fichar recomendados con comisión. VACÍO A PROPÓSITO: Fran tiene que decir que sí antes de apuntarse a ninguno o de poner un
// enlace de comisión (25 dic 2026). Cuando lo haya: [{ nombre, url, frase }]. La sección sale sola, con su aviso y rel="sponsored".
const RECOMENDADOS = [];
(function empresa() {
  const dia = (n, t) => `<label><input type="checkbox" name="em-t" value="${n}"${n > 0 && n < 6 ? ' checked' : ''}> ${t}</label>`;
  const comunes = new Map(F.filter(f => f[3].length === ALL.length).map(f => [f[0], f[1]]));
  const cuerpo = `<style>@media print{@page{size:A4 landscape;margin:9mm 11mm}}</style>
<section class="portada"><div class="ancho">
<h1>Calendario laboral de empresa ${YEAR}</h1>
<p class="entrada">Elige el municipio, pon el nombre y marca los cierres. Sale en una hoja para colgar.</p>
</div></section>
<div class="ancho">
<div class="em" data-empresa data-src="${RUTA_DATOS}">
<form class="em-form" onsubmit="return false">
<div><p class="pl-l">Municipio del centro de trabajo</p>${busca('em', 'Escribe tu municipio')}<p class="em-ok" id="em-elegido" aria-live="polite"></p>
<p class="em-av" id="em-falta" hidden>Aquí faltan las 2 fiestas del municipio. Elígelo en la lista o márcalas a mano.</p></div>
<p><label class="pl-l" for="em-n">Empresa</label><input type="text" id="em-n" maxlength="60" autocomplete="organization"></p>
<p><label class="pl-l" for="em-c">Centro de trabajo <span>(si tienes varios)</span></label><input type="text" id="em-c" maxlength="60" autocomplete="off"></p>
<p><label class="pl-l" for="em-logo">Logotipo</label><input type="file" id="em-logo" accept="image/*"> <button type="button" class="quitar" id="em-logo-q" hidden>Quitar</button><span class="em-ok" id="em-logo-av" role="status"></span></p>
<p><label class="pl-l" for="em-h">Horario</label><textarea id="em-h" rows="3" maxlength="300" placeholder="Lunes a jueves, de 8:00 a 17:00&#10;Viernes, de 8:00 a 14:00"></textarea></p>
<fieldset><legend class="pl-l">Días que se trabaja</legend><div class="em-dias">${dia(1, 'L')}${dia(2, 'M')}${dia(3, 'X')}${dia(4, 'J')}${dia(5, 'V')}${dia(6, 'S')}${dia(0, 'D')}</div></fieldset>
<fieldset><legend class="pl-l">Toca un día del calendario para marcarlo como</legend><div class="em-modo"><label><input type="radio" name="em-m" value="c" checked> Cerrado</label><label><input type="radio" name="em-m" value="r"> Jornada reducida</label><label id="em-ml" hidden><input type="radio" name="em-m" value="l"> Fiesta local</label></div>
<p class="em-tramo"><label>Del <input type="date" id="em-de" min="${YEAR}-01-01" max="${YEAR}-12-31"></label> <label>al <input type="date" id="em-a" min="${YEAR}-01-01" max="${YEAR}-12-31"></label> <button type="button" class="boton boton-2" id="em-tramo">Marcar</button></p><p class="em-ok" id="em-tramo-av" role="status"></p></fieldset>
<p class="em-horas"><label>Horas al día <input type="number" id="em-j" min="0" max="24" step="0.25" inputmode="decimal"></label> <label id="em-kc" hidden>En jornada reducida <input type="number" id="em-k" min="0" max="24" step="0.25" inputmode="decimal"></label></p>
</form>
<div class="em-hoja-c">
<p class="em-res" id="em-res" aria-live="polite"></p>
<p class="acciones"><button type="button" class="boton" id="em-pdf">Descargar en PDF</button> <button type="button" class="boton boton-2" id="em-imp">Imprimir</button> <button type="button" class="boton boton-2" id="em-borra">Empezar de cero</button></p>
<div class="hoja em-hoja" id="em-hoja"><div class="meses">${MESES.map((_, m) => tablaMes(m, x => comunes.has(x.md) ? { cls: 'f', title: comunes.get(x.md) } : null)).join('')}</div></div>
<p class="em-ok em-tras">Lo que escribes se queda en tu navegador. Para otro centro, cambia solo el municipio y descarga otra hoja.</p>
<noscript><p>Para rellenarlo hace falta JavaScript. Los calendarios ya hechos están en la <a href="/">portada</a>.</p></noscript>
</div>
</div>

<section id="ley">
<h2>Qué pide la ley</h2>
<ul class="enl enl-t">
<li>La empresa hace el calendario cada año y cuelga una copia a la vista en cada centro de trabajo (<a href="https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430#a34" rel="noopener">Estatuto de los Trabajadores, artículo 34.6</a>).</li>
<li>No tenerlo a la vista es una infracción leve, con multa de 70 a 750 euros (<a href="https://www.boe.es/buscar/act.php?id=BOE-A-2000-15060#a6" rel="noopener">Ley de Infracciones y Sanciones en el Orden Social, artículos 6.1 y 40.1</a>).</li>
<li>Si hay representantes de los trabajadores, tienen que poder dar su informe antes (<a href="https://www.boe.es/buscar/act.php?id=BOE-A-1995-21346" rel="noopener">Real Decreto 1561/1995, disposición adicional tercera</a>).</li>
</ul>
<p>Mira también tu convenio: fija las horas del año y puede pedir que consten turnos u horarios.</p>
</section>
${RECOMENDADOS.length ? `<section id="fichar"><h2>Programas para fichar</h2>
<ul class="enl enl-t">${RECOMENDADOS.map(x => `<li><a href="${x.url}" rel="sponsored nofollow noopener">${esc(x.nombre)}</a>. ${esc(x.frase)}</li>`).join('')}</ul>
<p class="nota">Son enlaces de publicidad: si contratas desde ellos, nos llevamos una comisión y tú pagas lo mismo.</p></section>
` : ''}<p class="nota">Festivos: <a href="${FUENTE_BOE.url}" rel="noopener">${esc(FUENTE_BOE.texto)}</a> y los boletines de cada comunidad y provincia (<a href="/fuentes/">fuentes y método</a>).</p>
</div>`;
  pagina({ ruta: RUTA_EMPRESA, titulo: `Calendario laboral de empresa ${YEAR} para rellenar (PDF)`, desc: `Haz el calendario laboral ${YEAR} de tu empresa: festivos de tu municipio, nombre, logotipo, horario y cierres. En PDF, gratis y sin registro.`, cuerpo, clase: 'empresa', scripts: [`/empresa.js?v=${V_EMPRESA}`], migas: [[`Calendario de empresa ${YEAR}`, RUTA_EMPRESA]] });
})();

// ---------- mes a mes ----------
const filasMes = m => {
  const filas = [];
  for (const [md, nombre, tipo, cs] of F) if (+md.slice(0, 2) === m + 1) filas.push({ i: IDX.get(md), nombre, tipo, donde: donde(cs) });
  for (const l of LUGARES.filter(l => l.kind === 'zona')) for (const md of l.propios) if (+md.slice(0, 2) === m + 1) filas.push({ i: IDX.get(md), nombre: l.fm.get(md).nombre, tipo: l.fm.get(md).tipo, donde: l.nombre, enlace: l.path });
  return filas.sort((a, b) => a.i - b.i);
};
const localesMes = m => {
  const g = new Map();
  for (const l of LUGARES.filter(l => l.kind === 'muni')) for (const md of l.propios) if (+md.slice(0, 2) === m + 1) { const k = md + l.parent.id; if (!g.has(k)) g.set(k, { i: IDX.get(md), c: l.parent, ls: [] }); g.get(k).ls.push(l); }
  return [...g.values()].sort((a, b) => a.i - b.i || a.c.nombre.localeCompare(b.c.nombre, 'es'));
};
// Fiestas locales de un mes: las fechas más repetidas y las ciudades grandes (la lista completa está en la página de cada provincia).
function localesDelMes(m) {
  const mes = MESES[m], porDia = new Map();
  for (const g of localesMes(m)) porDia.set(g.i, [...(porDia.get(g.i) || []), ...g.ls]);
  if (!porDia.size) return '';
  const nM = new Set([...porDia.values()].flat()).size, enl = l => `<a href="${l.path}">${esc(l.nombre.replace(/ capital$/, ''))}</a>`;
  const top = [...porDia].sort((a, b) => b[1].length - a[1].length || a[0] - b[0]).slice(0, 6);
  const gr = [...porDia].sort((a, b) => a[0] - b[0]).map(([i, ls]) => [i, ls.filter(l => ORDEN_GRANDE.has(l)).sort(antesGrandes)]).filter(x => x[1].length);
  return `<section><h2>Pueblos de fiesta</h2>
<p>${nM.toLocaleString('es-ES')} municipios tienen fiesta local en ${mes}. Los días con más:</p>
<ol class="rep">${top.map(([i, ls]) => `<li><b>${cap(largo(i))}</b>: ${plural(ls.length, 'municipio', 'municipios')}, ${ls.length > 3 ? 'como ' : ''}${lista([...ls].sort(antesGrandes).slice(0, 3).map(enl))}</li>`).join('')}</ol>
${gr.length ? pliega(`Ciudades de más de 20.000 habitantes, día a día`, `<table class="datos"><thead><tr><th scope="col">Fecha</th><th scope="col">Ciudades</th></tr></thead><tbody>${gr.map(([i, ls]) => `<tr><td class="nb">${fechaTabla(i)}</td><td>${ls.map(enl).join(', ')}</td></tr>`).join('')}</tbody></table>`) : ''}
<p><a class="alto" href="${RUTA_FL}">Todas las fiestas locales, por provincia</a></p></section>`;
}
// Días por los que mucha gente pregunta y que se trabajan, con los municipios donde sí son fiesta
const diasDuda = (h2, frase, mds) => `<section><h2>${h2}</h2>
<p>${frase}</p>
<div class="scroll"><table class="datos"><tbody>${mds.map(md => { const i = IDX.get(md), ms = LUGARES.filter(x => x.kind === 'muni' && x.propios.includes(md)).sort(antesGrandes); return `<tr><td class="nb">${fechaTabla(i)}</td><td>${ms.length ? `Fiesta en ${plural(ms.length, 'municipio', 'municipios')}${ms.length > 3 ? ', como' : ':'} ${lista(ms.slice(0, 3).map(x => `<a href="${x.path}">${esc(x.nombre)}</a>`))}` : 'En ninguno'}${md === '01-07' ? `. <a href="${DIAS_SUELTOS[0].ruta}">Mira en cuáles</a>` : ''}</td></tr>`; }).join('')}</tbody></table></div></section>
`;
(function meses() {
  MESES.forEach((mes, m) => {
    const filas = filasMes(m);
    const comunes = new Set(F.filter(f => f[3].length === ALL.length).map(f => f[0]));
    const algun = new Map(); filas.forEach(f => { const md = DAYS[f.i].md; algun.set(md, [...(algun.get(md) || []), `${f.nombre}: ${f.donde}`]); });
    const celda = x => comunes.has(x.md) ? { cls: 'f', title: algun.get(x.md).join(' · ') } : algun.has(x.md) ? { cls: 'fp', title: algun.get(x.md).join(' · ') } : null;
    const nacionales = filas.filter(f => f.donde === 'Toda España');
    const lv = DAYS.filter(x => x.m === m).filter(x => x.w >= 1 && x.w <= 5).length;
    const entrada = nacionales.length ? `En toda España: ${lista(nacionales.map(f => `${esc(f.nombre)} (<b>${largo(f.i)}</b>)`))}.` : filas.length ? `Ninguno en toda España; ${(ds => ds.length === 1 ? `solo en ${esc(ds[0])}` : 'sí en algunas comunidades')([...new Set(filas.map(f => f.donde))])}.` : 'Ninguno, salvo fiestas locales.';
    const cuerpo = `<section class="portada"><div class="ancho">
<h1>Festivos de ${mes} de ${YEAR}</h1>
<p class="entrada">${entrada}</p>
</div></section>
<div class="ancho">
<div class="hoja hoja-1">${tablaMes(m, celda, true)}</div>
${leyenda(filas.some(f => !comunes.has(DAYS[f.i].md)) ? LEY_ALGUNAS : '')}
<section><h2>Dónde son</h2>
${filas.length ? `<div class="scroll"><table class="datos"><thead><tr><th scope="col">Fecha</th><th scope="col">Fiesta</th><th scope="col">Dónde</th></tr></thead><tbody>
${filas.map(f => `<tr><td class="nb">${fechaTabla(f.i)}</td><td>${(sp => sp ? `<a href="${sp.ruta}">${esc(f.nombre)}</a>` : esc(f.nombre))(DIAS_SUELTOS.find(D => D.md === DAYS[f.i].md))}</td><td>${f.enlace ? `<a href="${f.enlace}">${esc(f.donde)}</a>` : esc(f.donde)}</td></tr>`).join('\n')}
</tbody></table></div>` : '<p>Solo hay fiestas locales.</p>'}
</section>
${localesDelMes(m)}
${m === 0 ? diasDuda('¿Y los días de alrededor de Reyes?', 'Se trabajan. Solo son fiesta local en algún municipio:', ['01-04', '01-05', '01-07', '01-08', '01-11']) : m === 2 ? diasDuda('¿Y los demás días de Semana Santa?', 'El Lunes, el Martes y el Miércoles Santo se trabajan, igual que el 30 y el 31 de marzo. Solo son fiesta local en algún municipio:', ['03-22', '03-23', '03-24', '03-30', '03-31']) : ''}<section><h2>Días laborables</h2>
<p>${(a => { const b = lv - nacionales.filter(f => DAYS[f.i].w >= 1 && DAYS[f.i].w <= 5).length; return `<strong>${b}</strong> sin contar los festivos de cada comunidad${a === b ? `, los mismos que en ${mes} de 2026` : `; en ${mes} de 2026 fueron ${a}`}.`; })(lab26(m))}</p>
${pliega('Por comunidad', `<table class="datos num"><thead><tr><th scope="col">Comunidad</th><th scope="col">Días laborables</th><th scope="col">Festivos entre semana</th></tr></thead><tbody>${CCAAS.map(l => `<tr><td><a href="${l.path}">${esc(l.nombre)}</a></td><td>${l.an.labMes[m]}</td><td>${l.an.festivos.filter(x => x.m === m && x.w >= 1 && x.w <= 5).map(x => x.d).join(', ')}</td></tr>`).join('')}</tbody></table>`)}</section>
<nav class="pasos" aria-label="Otros meses">${m > 0 ? `<a href="/festivos-${YEAR}/${MESES[m - 1]}/">Festivos de ${MESES[m - 1]}</a>` : '<span></span>'}${m < 11 ? `<a href="/festivos-${YEAR}/${MESES[m + 1]}/">Festivos de ${MESES[m + 1]}</a>` : '<span></span>'}</nav>
<p class="nota">Fuente: <a href="${FUENTE_BOE.url}" rel="noopener">${esc(FUENTE_BOE.texto)}</a>.</p>
</div>`;
    pagina({ ruta: `/festivos-${YEAR}/${mes}/`, titulo: `Festivos de ${mes} de ${YEAR}: qué días y en qué comunidades`, desc: `Los festivos de ${mes} de ${YEAR} en España y en cada comunidad autónoma, con el calendario del mes y los días laborables. Datos del BOE.`, cuerpo, migas: [['Mes a mes', `/festivos-${YEAR}/`], [cap(mes), `/festivos-${YEAR}/${mes}/`]] });
  });
  const comunesF = F.filter(f => f[3].length === ALL.length);
  const cuerpo = `<section class="portada"><div class="ancho">
<h1>Festivos ${YEAR} en España</h1>
<p class="entrada">${comunesF.length} en toda España, 3 más en cada comunidad y 2 en cada municipio.</p>
</div></section>
<div class="ancho">
<section><h2>En toda España</h2>
<div class="scroll"><table class="datos"><thead><tr><th scope="col">Fecha</th><th scope="col">Fiesta</th></tr></thead><tbody>
${comunesF.map(f => `<tr><td class="nb">${fechaTabla(IDX.get(f[0]))}</td><td>${esc(f[1])}</td></tr>`).join('\n')}
</tbody></table></div>
<p>${cap(lista(comunesF.filter(f => DAYS[IDX.get(f[0])].w === 6).map(f => largo(IDX.get(f[0])).replace(/^\S+ /, 'el '))))} caen en sábado: <a href="${RUTA_FINDE}">qué pasa con los festivos en sábado o domingo</a>.</p>
${enlaceEquipo()}
</section>
<section><h2>En cada comunidad</h2>
<div class="scroll"><table class="datos"><thead><tr><th scope="col">Comunidad</th><th scope="col">Sus otros festivos</th></tr></thead><tbody>
${CCAAS.map(c => `<tr><td><a href="${c.path}">${esc(c.nombre)}</a></td><td>${c.an.festivos.filter(x => !comunesF.some(f => f[0] === x.md)).map(x => `${corto(x.i)} (${esc(x.fest.nombre)})`).join(', ')}${c.code === 'CAN' ? ' y la fiesta de cada isla' : ''}</td></tr>`).join('\n')}
</tbody></table></div></section>
<section><h2>Mes a mes</h2>
<div class="scroll"><table class="datos"><thead><tr><th scope="col">Mes</th><th scope="col">Festivos en toda España</th><th scope="col">En alguna comunidad o isla</th></tr></thead><tbody>
${MESES.map((mes, m) => { const fl = filasMes(m); const nac = fl.filter(f => f.donde === 'Toda España'); const res = [...new Set(fl.filter(f => f.donde !== 'Toda España').map(f => DAYS[f.i].d))]; return `<tr><td><a href="/festivos-${YEAR}/${mes}/">${cap(mes)}</a></td><td>${nac.length ? nac.map(f => `${DAYS[f.i].d} (${esc(f.nombre)})`).join(', ') : ''}</td><td>${res.join(', ')}</td></tr>`; }).join('\n')}
</tbody></table></div></section>
<section><h2>¿Dónde es fiesta?</h2>
<ul class="ciudades">${[...DIAS_SUELTOS].sort((a, b) => IDX.get(a.md) - IDX.get(b.md)).map(D => `<li><a href="${D.ruta}">${esc(cap(D.corto))}</a></li>`).join('')}<li><a href="/puentes-${YEAR}/semana-santa/">Jueves Santo y Lunes de Pascua</a></li><li><a href="${RUTA_CARNAVAL}">Carnaval</a></li></ul>
</section>
<section><h2>En otros países</h2>
<ul class="ciudades">${PAISES.map(P => `<li><a href="${P.ruta}">${P.nombre}</a></li>`).join('')}</ul></section>
<p class="nota">Fuente: <a href="${FUENTE_BOE.url}" rel="noopener">${esc(FUENTE_BOE.texto)}</a>.</p>
</div>`;
  pagina({ ruta: `/festivos-${YEAR}/`, titulo: `Festivos ${YEAR} en España: nacionales y por comunidad`, desc: `Todos los festivos de ${YEAR}: los ${comunesF.length} de toda España, los de cada comunidad autónoma y mes a mes, con los que caen en sábado. Datos del BOE.`, cuerpo, migas: [[`Festivos ${YEAR}`, `/festivos-${YEAR}/`]] });
})();

// ---------- festivos en sábado o domingo ----------
(function finde() {
  const sab = F.filter(f => DAYS[IDX.get(f[0])].w === 6);
  const deTodos = sab.filter(f => f[3].length === ALL.length), deAlgunos = sab.filter(f => f[3].length !== ALL.length);
  const muSab = LUGARES.filter(l => l.kind === 'muni').map(l => [l, l.propios.filter(md => DAYS[IDX.get(md)].w === 6)]).filter(x => x[1].length);
  const muDos = muSab.filter(x => x[1].length === 2);
  const nMun = LUGARES.filter(l => l.kind === 'muni').length;
  const lunesAgosto = F.find(f => f[0] === '08-16'), con16 = CCAAS.filter(c => lunesAgosto[3].includes(c.code)), sin16 = CCAAS.filter(c => !lunesAgosto[3].includes(c.code));
  const enSab = c => c.an.festivos.filter(x => x.w === 6);
  const grandes = ['madrid-madrid-capital', 'cataluna-barcelona', 'comunidad-valenciana-valencia', 'andalucia-sevilla', 'aragon-zaragoza', 'andalucia-malaga', 'murcia-murcia-capital', 'baleares-palma-de-mallorca', 'pais-vasco-bilbao', 'comunidad-valenciana-alicante', 'castilla-y-leon-valladolid', 'galicia-vigo', 'asturias-gijon', 'navarra-pamplona-iruna', 'madrid-alcobendas'].map(id => LUGARES.find(l => l.id === id)).filter(Boolean);
  const ET = 'https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430#a37', SAN = 'https://www.laboral-social.com/sites/laboral-social.com/files/88-2026-anonimizada.pdf';
  const cuerpo = `<section class="portada"><div class="ancho">
<h1>Festivos en sábado o domingo en ${YEAR}</h1>
<p class="entrada">En ${YEAR} caen en sábado ${deTodos.length} festivos de toda España: ${lista(deTodos.map(f => `${esc(f[1])} (${largo(IDX.get(f[0]))})`))}. No se pasan al lunes. El 15 de agosto, que cae en domingo, sí se cambia.</p>
</div></section>
<div class="ancho">
<section><h2>Qué festivos caen en sábado</h2>
<div class="scroll"><table class="datos"><thead><tr><th scope="col">Fecha</th><th scope="col">Fiesta</th><th scope="col">Dónde</th></tr></thead><tbody>
${sab.map(f => `<tr><td class="nb">${fechaTabla(IDX.get(f[0]))}</td><td>${esc(f[1])}</td><td>${esc(donde(f[3]))}</td></tr>`).join('\n')}
<tr><td>Varias fechas</td><td>Fiestas locales</td><td>${muSab.length.toLocaleString('es-ES')} de los ${nMun.toLocaleString('es-ES')} municipios comprobados tienen al menos una en sábado${muDos.length ? `, y ${muDos.length.toLocaleString('es-ES')}, las dos` : ''}</td></tr>
</tbody></table></div>
</section>
<section><h2>Los que sí dan día libre</h2>
<div class="scroll"><table class="datos"><thead><tr><th scope="col">Comunidad</th><th scope="col">De lunes a viernes</th><th scope="col">En sábado</th></tr></thead><tbody>
${CCAAS.map(c => `<tr><td><a href="${c.path}">${esc(c.nombre)}</a></td><td class="c">${c.an.festivos.filter(x => x.w >= 1 && x.w <= 5).length}</td><td>${enSab(c).map(x => corto(x.i)).join(', ')}</td></tr>`).join('\n')}
</tbody></table></div>
</section>
<section><h2>En las ciudades, con sus fiestas locales</h2>
<div class="scroll"><table class="datos"><thead><tr><th scope="col">Ciudad</th><th scope="col">Festivos de lunes a viernes</th><th scope="col">Fiestas locales</th></tr></thead><tbody>
${grandes.map(l => `<tr><td><a href="${l.path}">${esc(l.nombre.replace(/ capital$/, ''))}</a></td><td class="c">${l.an.festivos.filter(x => x.w >= 1 && x.w <= 5).length} de ${l.an.festivos.length}</td><td>${l.propios.map(md => largo(IDX.get(md))).join(' y ')}</td></tr>`).join('\n')}
</tbody></table></div>
</section>
<div class="texto">
<section><h2>Qué pasa si un festivo cae en domingo</h2>
<p>El descanso pasa al lunes siguiente. Lo dice el <a href="${ET}" rel="noopener">artículo 37.2 del Estatuto de los Trabajadores</a>. Cada comunidad puede cambiarlo por otra fiesta.</p>
<p><strong>Es festivo el lunes 16 de agosto en:</strong> ${lista(con16.map(c => `<a href="${c.path}">${esc(c.nombre)}</a>`))}.</p>
<p><strong>No lo es en:</strong> ${lista(sin16.map(c => `<a href="${c.path}">${esc(c.nombre)}</a>`))}. <a href="/16-de-agosto-${YEAR}/">Municipios donde es fiesta local</a>.</p>
</section>
<section><h2>Qué pasa si un festivo cae en sábado</h2>
<p>No se pasa al lunes. Que te den otro día depende de cómo trabajas:</p>
<ul>
<li><strong>Trabajas a turnos o de lunes a domingo</strong> y el festivo coincide con tu día de descanso: el Tribunal Supremo ha dicho en varias sentencias (la 570/2022 y la 372/2025, entre otras) que hay que compensar ese festivo.</li>
<li><strong>Trabajas de lunes a viernes</strong> y descansas todos los sábados: no hay una respuesta única. En 1993 el Supremo dijo que no en el caso de una empresa. El 19 de mayo de 2026 la Audiencia Nacional reconoció un día de descanso más en las empresas de atención telefónica (<a href="${SAN}" rel="noopener">sentencia 88/2026</a>). Esa sentencia no era firme: se podía recurrir ante el Tribunal Supremo. En ella se citan también las del Supremo.</li>
<li><strong>Tu convenio dice otra cosa mejor:</strong> manda el convenio. Muchos fijan las horas de trabajo del año, y la empresa reparte los días libres en su calendario laboral.</li>
</ul>
<p>Mira tu convenio y pregunta a los representantes de los trabajadores. Esto es información general, no asesoramiento.</p>
</section>
</div>
<p class="nota">Fuentes: <a href="${FUENTE_BOE.url}" rel="noopener">${esc(FUENTE_BOE.texto)}</a>, <a href="${ET}" rel="noopener">Estatuto de los Trabajadores</a> (BOE) y <a href="${SAN}" rel="noopener">sentencia 88/2026 de la Audiencia Nacional</a>. Consultado el 23 de diciembre de 2026.</p>
</div>`;
  pagina({ ruta: RUTA_FINDE, titulo: `Festivos en sábado ${YEAR}: ¿se pasan al lunes?`, desc: `Qué festivos de ${YEAR} caen en sábado o domingo, cuáles se pasan al lunes en cada comunidad y cuándo te deben un día libre a cambio.`, cuerpo, migas: [[`Festivos ${YEAR}`, `/festivos-${YEAR}/`], ['Festivos en sábado o domingo', RUTA_FINDE]] });
})();

// ---------- municipios con más fines de semana largos ----------
(function masPuentes() {
  const M = LUGARES.filter(l => l.kind === 'muni'), n = l => l.an.largos.length;
  const com = l => { let q = l.parent; while (q.parent) q = q.parent; return q; };
  const nom = l => esc(l.nombre.replace(/ capital$/, '')), num = x => x.toLocaleString('es-ES');
  const max = Math.max(...M.map(n)), min = Math.min(...M.map(n)), top = M.filter(l => n(l) === max);
  const LETRAS = ['cero', 'uno', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez'];
  const ciudades = GRANDES.slice(0, 30).map((l, i) => [l, i]).sort((a, b) => n(b[0]) - n(a[0]) || a[1] - b[1]).map(x => x[0]);
  const dia = md => { const i = IDX.get(md); return `<span class="nb">${DIAS[DAYS[i].w].slice(0, 3)} ${DAYS[i].d} ${MESES[DAYS[i].m].slice(0, 3)}</span>`; };
  const porCom = CCAAS.map(c => { const m = M.filter(l => com(l) === c); if (!m.length) return null; const t = Math.max(...m.map(n)); return { c, m, t, min: Math.min(...m.map(n)), k: m.filter(l => n(l) === t).length }; }).filter(Boolean).sort((a, b) => b.t - a.t || b.k / b.m.length - a.k / a.m.length);
  if (porCom.reduce((a, x) => a + x.m.length, 0) !== M.length) throw new Error('Municipios sin comunidad en ' + RUTA_MASP);
  const zgz = M.find(l => l.id === 'aragon-zaragoza'), vit = M.find(l => l.id === 'pais-vasco-vitoria-gasteiz');
  const wd = l => l.propios.map(md => DIAS[DAYS[IDX.get(md)].w]);
  if (n(zgz) !== max || n(vit) !== min || wd(zgz).join() !== 'viernes,viernes' || wd(vit).join() !== 'miércoles,jueves') throw new Error('Cambian Zaragoza o Vitoria: revisar ' + RUTA_MASP);
  const cuerpo = `<section class="portada"><div class="ancho">
<h1>Los municipios con más puentes en ${YEAR}</h1>
<p class="entrada">En ${num(top.length)} municipios hay ${LETRAS[max]} fines de semana de tres días o más sin pedir vacaciones. En los que menos, ${LETRAS[min]}. Hemos mirado ${num(M.length)}.</p>
</div></section>
<div class="ancho">
<section><h2>Las 30 ciudades más grandes</h2>
<div class="scroll"><table class="datos"><thead><tr><th scope="col">Ciudad</th><th scope="col">Puentes</th><th scope="col">Sus fiestas locales</th></tr></thead><tbody>
${ciudades.map(l => `<tr><td><a href="${l.path}">${nom(l)}</a></td><td class="c">${n(l)}</td><td>${l.propios.map(dia).join(' y ')}</td></tr>`).join('\n')}
</tbody></table></div></section>
<section class="texto"><h2>Por qué unos tienen el doble</h2>
<p>Todos tienen 14 festivos. Lo que cambia es el día en que caen. Las dos fiestas locales de Zaragoza son en viernes: dos fines de semana largos más. Las de Vitoria caen en miércoles y jueves, y no suman ninguno.</p></section>
<section><h2>Comunidad por comunidad</h2>
<div class="scroll"><table class="datos"><thead><tr><th scope="col">Comunidad</th><th scope="col">El que más</th><th scope="col">El que menos</th><th scope="col">Cuántos llegan al máximo</th></tr></thead><tbody>
${porCom.map(x => `<tr><td><a href="${x.c.path}">${esc(x.c.nombre)}</a></td><td class="c">${x.t}</td><td class="c">${x.min}</td><td>${num(x.k)} de ${num(x.m.length)}</td></tr>`).join('\n')}
</tbody></table></div></section>
<section><h2>Los ${num(top.length)} municipios con ${LETRAS[max]}</h2>
${porCom.filter(x => x.t === max).map(x => pliega(`${esc(x.c.nombre)}: ${num(x.k)}`, `<ul class="ciudades">${x.m.filter(l => n(l) === max).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')).map(l => `<li><a href="${l.path}">${nom(l)}</a></li>`).join('')}</ul>`)).join('\n')}</section>
<section class="texto"><h2>Cómo está contado</h2>
<p>Para quien trabaja de lunes a viernes. Cuenta cada vez que se juntan tres días libres o más con los festivos nacionales, los de la comunidad y los dos locales. Semana Santa cuenta como uno. Faltan los municipios de los que no hemos visto las fechas en un boletín oficial.</p>
<p><a class="alto" href="${CSV_MASP}" download>Descargar la lista entera (CSV)</a></p>
<p>Puedes publicar estos datos si citas y enlazas ${MARCA}.</p></section>
<p class="nota">Fuentes: <a href="${FUENTE_BOE.url}" rel="noopener">${esc(FUENTE_BOE.texto)}</a> y los boletines de cada comunidad y provincia, <a href="/fuentes/">uno a uno</a>.</p>
</div>`;
  const q = t => /[;"\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
  csvMasPuentes = '\ufeff' + ['municipio;provincia;comunidad;fiesta local 1;fiesta local 2;fines de semana de 3 dias o mas', ...M.map(l => [l.nombre.replace(/ capital$/, ''), provDe(l) || com(l).nombre, com(l).nombre, ...[0, 1].map(k => l.propios[k] ? iso(IDX.get(l.propios[k])) : ''), n(l)].map(x => q(String(x))).join(';'))].join('\r\n') + '\r\n';
  pagina({ ruta: RUTA_MASP, titulo: `Los municipios con más puentes en ${YEAR}, por comunidad`, desc: `Qué municipios de España tienen más fines de semana largos en ${YEAR} sin pedir vacaciones: las 30 ciudades más grandes, cada comunidad y la lista completa.`, cuerpo, migas: [[`Puentes ${YEAR}`, `/puentes-${YEAR}/`], ['Municipios con más puentes', RUTA_MASP]] });
})();

// ---------- fuentes y aviso legal ----------
pagina({
  ruta: '/fuentes/', titulo: `Fuentes y método · ${MARCA}`, desc: `De dónde salen los festivos de ${MARCA}, cómo se calculan los puentes y los días laborables y cuándo se comprobaron los datos.`, migas: [['Fuentes y método', '/fuentes/']],
  cuerpo: `<section class="portada"><div class="ancho"><h1>Fuentes y método</h1><p class="entrada">De qué boletín sale cada fecha y cómo se hacen las cuentas.</p></div></section>
<div class="ancho texto">
<h2>Festivos nacionales y autonómicos</h2>
<p>Salen del anexo de la <a href="${FUENTE_BOE.url}" rel="noopener">${esc(FUENTE_BOE.texto)}</a>, referencia BOE-A-2026-21254. Ese anexo recoge las fiestas que cada comunidad y las ciudades de Ceuta y Melilla comunicaron al Ministerio de Trabajo. Las fiestas insulares de Canarias y el cambio del Valle de Arán están en las notas 1 y 2 del mismo anexo.</p>
<p>La web se genera con un programa que lee esa tabla y se niega a publicar si algo no cuadra: cada comunidad debe sumar 12 festivos (11 en Canarias, más el insular), ninguno puede caer en domingo y los puentes de referencia deben coincidir con el calendario.</p>
<h2>Fiestas locales</h2>
<p>Cada municipio tiene 2 fiestas locales que publica el boletín de su comunidad o provincia. Solo añadimos un municipio cuando hemos visto sus dos fechas en una publicación oficial, y enlazamos esa publicación en su página. Municipios añadidos hasta ahora:</p>
<ul>${[...GRUPOS.reduce((m, g) => { const k = g.parent.code + ' ' + g.fuente.url; const x = m.get(k); if (x) { x.nombres.push(g.nombre); x.n += g.lugares.length; } else m.set(k, { ...g, nombres: [g.nombre], n: g.lugares.length, porComarca: g.lugares.some(l => l.rotulo === 'comarca') }); return m; }, new Map()).values()].map(g => `<li><strong>${esc(g.parent.nombre)}${g.porComarca ? ` (${g.nombres.length} comarcas)` : g.nombres.filter(Boolean).length ? ` (${esc(lista(g.nombres.filter(Boolean)))})` : ''}</strong>, ${plural(g.n, 'municipio', 'municipios')}: <a href="${g.fuente.url}" rel="noopener">${esc(g.fuente.texto)}</a>. Comprobado el ${comprobadoTxt(g.comprobado)}. <a href="${g.parent.path}#locales">Ver la lista</a>.</li>`).join('')}</ul>
<p>Al cargar cada municipio el programa comprueba que la fecha existe, que no es ya festivo de su comunidad, que no cae en domingo y, cuando el boletín da el día de la semana, que coincide con el calendario. Cuando un boletín da fiestas distintas según la localidad y deja claro cuáles son las del núcleo que da nombre al municipio, el calendario es el de ese núcleo; en algunos municipios la página indica también las fechas de los demás núcleos. Si no queda claro, o una fecha no se lee bien, el municipio se queda fuera hasta poder confirmarlo.</p>
<p>Qué municipios lindan con cada uno sale de los límites del <a href="https://www.ign.es/" rel="noopener">Instituto Geográfico Nacional</a> (CC BY 4.0). Cuando un boletín no dice qué se celebra, solo lo contamos si lo dice el ayuntamiento, y lo enlazamos.</p>
<h2>Puentes y días laborables</h2>
<p>Se calculan para una jornada de lunes a viernes. Un puente es un día laborable que queda solo entre dos días de descanso. Día laborable es cualquier día de lunes a viernes que no sea festivo. Si tu convenio cuenta los sábados o tiene otro calendario, tus cuentas serán distintas.</p>
<h2>Última comprobación</h2>
<p>Los datos nacionales y autonómicos se comprobaron contra el BOE el ${comprobadoTxt(COMPROBADO)}. Si ves un error, el calendario oficial es siempre el del boletín.</p>
</div>` });
pagina({
  ruta: '/aviso-legal/', titulo: `Aviso legal y privacidad · ${MARCA}`, desc: `Aviso legal y privacidad de ${MARCA}: web independiente, sin cookies y con un contador de visitas que no te identifica.`, migas: [['Aviso legal y privacidad', '/aviso-legal/']],
  cuerpo: `<section class="portada"><div class="ancho"><h1>Aviso legal y privacidad</h1></div></section>
<div class="ancho texto">
<h2>Qué es esta web</h2>
<p>${MARCA} es una web informativa e independiente. No es una página oficial y no tiene relación con el Boletín Oficial del Estado ni con ninguna administración. La información es general: el calendario que vale para tu trabajo es el oficial y el de tu empresa.</p>
<h2>Titular</h2>
<p>El titular de ${MARCA} (festivospuentes.com) es Francisco Belmonte.</p>
<h2 id="contacto">Contacto</h2>
<p>Escribe a <a href="mailto:franbelmonte26@gmail.com">franbelmonte26@gmail.com</a>. Si ves una fecha mal, dinos el municipio y, si lo tienes, el enlace al boletín: lo miramos y lo corregimos.</p>
<h2>Datos personales y cookies</h2>
<p>Esta web no pide datos personales, no tiene formularios de registro y no usa cookies. La calculadora funciona en tu navegador y no envía las fechas a ningún sitio. Si eliges tu municipio, se recuerda solo en tu navegador; con «Cambiar» se borra. En el calendario de empresa, el nombre, el logotipo, el horario y los cierres también se quedan solo en tu navegador; «Empezar de cero» los borra. El alojamiento (GitHub Pages, de GitHub) registra datos técnicos de cada visita, como la dirección IP, para poder servir las páginas.</p>
<h2>Contador de visitas</h2>
<p>Contamos las visitas con Cloudflare Web Analytics para saber qué páginas son útiles. No usa cookies, no guarda nada en tu navegador y no te identifica. Para contar, tu navegador envía a Cloudflare datos técnicos: la página que ves, de dónde vienes, el tipo de navegador y de aparato, el país y lo que tarda en cargar. Como en cualquier conexión, Cloudflare recibe también tu dirección IP. Nosotros solo vemos totales. Más detalles en la <a href="https://www.cloudflare.com/privacypolicy/">política de privacidad de Cloudflare</a>.</p>
<h2>Publicidad</h2>
<p>Ahora mismo la web no muestra publicidad. Queremos mostrar anuncios de Google AdSense más adelante. Antes de que aparezca el primer anuncio, esta página explicará qué cookies se usan, y la web te preguntará si las aceptas o las rechazas.</p>
<h2>Contenido</h2>
<p>Las fechas de los festivos son datos públicos de los boletines oficiales. Puedes reutilizar los <a href="/datos/festivos-${YEAR}.json">datos en JSON</a> citando la fuente.</p>
</div>` });

// ---------- festivos en otros países (data/paises.js) ----------
(function paises() {
  const base = Date.UTC(YEAR, 0, 1), aMd = t => new Date(t).toISOString().slice(5, 10), deMd = md => Date.UTC(YEAR, +md.slice(0, 2) - 1, +md.slice(3)), DIA = 864e5;
  const domingo = base + (() => { const G = YEAR % 19, C = Math.floor(YEAR / 100), H = (C - Math.floor(C / 4) - Math.floor((8 * C + 13) / 25) + 19 * G + 15) % 30, I = H - Math.floor(H / 28) * (1 - Math.floor(29 / (H + 1)) * Math.floor((21 - G) / 11)), J = (YEAR + Math.floor(YEAR / 4) + I + 2 - C + Math.floor(C / 4)) % 7, L = I - J, m = 3 + Math.floor((L + 40) / 44), d = L + 28 - 31 * Math.floor(m / 4); return (Date.UTC(YEAR, m - 1, d) - base); })();
  const dia = md => new Date(deMd(md)).getUTCDay(), mas = (md, n) => aMd(deMd(md) + n * DIA);
  const R = { // las reglas de traslado de cada ley
    pascua: n => aMd(domingo + n * DIA),
    lunesSiguiente: md => mas(md, (8 - dia(md)) % 7), // Colombia
    lunesN: (m, n) => { const p = new Date(Date.UTC(YEAR, m, 1)).getUTCDay(); return aMd(Date.UTC(YEAR, m, 1 + (8 - p) % 7 + 7 * (n - 1))); }, // México
    lunesArgentina: md => { const w = dia(md); return w === 2 || w === 3 ? mas(md, 1 - w) : w === 4 || w === 5 ? mas(md, 8 - w) : md; },
    ecuador: md => mas(md, [1, 0, -1, 2, 1, 0, -1][dia(md)]), // un feriado suelto
    juevesN: (m, n) => { const p = new Date(Date.UTC(YEAR, m, 1)).getUTCDay(); return aMd(Date.UTC(YEAR, m, 1 + (11 - p) % 7 + 7 * (n - 1))); }, // Estados Unidos: Acción de Gracias
    federal: md => mas(md, { 6: -1, 0: 1 }[dia(md)] || 0), // Estados Unidos: el sábado pasa al viernes y el domingo al lunes
    lunesChile: md => { const w = dia(md); return w >= 2 && w <= 4 ? mas(md, 1 - w) : w === 5 ? mas(md, 3) : md; },
  };
  const cortoDe = md => `${+md.slice(3)} de ${MESES[+md.slice(0, 2) - 1]}`;
  for (const P of PAISES) {
    const mal = P.regla(R).sort().join(), bien = P.f.map(x => x[0]).join();
    if (mal !== bien) throw new Error(`${P.nombre}: las fechas no cuadran con su ley\n${mal}\n${bien}`);
  }
  for (const P of PAISES) {
    const fm = new Map(P.f.map(([md, nombre, era, marca]) => [md, { nombre, tipo: 'N', era, marca }])), an = analizar(fm, true), l = { id: 'pais-' + P.slug, de: 'de ' + P.nombre, an };
    escribirDespues.push([`ics/festivos-${YEAR}-${l.id}.ics`, ics(l)]);
    const celda = x => { const f = fm.get(x.md); return f ? { cls: 'f', title: f.nombre } : null; };
    const pide = P.vos ? 'Pedís' : 'Pides', descansa = P.vos ? 'Descansás' : 'Descansas';
    const conAlgo = an.planes.filter(p => p.len >= 4 && !an.planes.some(q => q !== p && q.a <= p.a && q.b >= p.b && q.k <= p.k));
    const labSab = an.labMes.map((n, m) => n + an.days.filter(x => x.m === m && x.w === 6 && !x.fest).length), total = a => a.reduce((x, y) => x + y, 0);
    const filas = an.festivos.map(x => `<tr${x.w === 0 || x.w === 6 ? ' class="finde"' : ''}><td class="nb">${fechaTabla(x.i)}</td><td>${esc(x.fest.nombre)}${x.fest.era ? ` <span class="amb">por el ${cortoDe(x.fest.era)}</span>` : x.fest.marca ? ` <span class="amb">${x.fest.marca}</span>` : ''}</td></tr>`).join('');
    const cuerpo = `<section class="portada"><div class="ancho">
<h1>${P.h1}</h1>
<p class="entrada">${P.entrada}</p>
<p class="acciones"><button type="button" class="boton" data-pdf data-pie="Fechas de la ley de ${P.nombre}, comprobadas el ${comprobadoTxt(P.comprobado)}.">Descargar en PDF</button></p>
</div></section>
<div class="ancho">
${planificador(celda)}
<ul class="leyenda"><li><span class="k f">1</span> ${cap(P.una)}</li></ul>
<p class="acciones"><button type="button" class="boton" data-imprimir>Imprimir</button> <a class="boton boton-2" href="/ics/festivos-${YEAR}-${l.id}.ics" download>Añadir a mi calendario</a></p>
<section id="festivos"><h2>Las ${P.f.length} fechas</h2>
<div class="scroll"><table class="datos fest"><thead><tr><th scope="col">Fecha</th><th scope="col">${cap(P.una)}</th></tr></thead><tbody>${filas}</tbody></table></div></section>
${P.propio}
<section><h2>Fines de semana largos</h2>
<p>Sin pedir ningún día:</p>
<ul class="largos">${an.largos.map(r => `<li>${cap(rango(r.a, r.b))}: ${r.len} días</li>`).join('')}</ul>
${conAlgo.length ? `<h3>Pidiendo pocos días</h3>${tablaPuentes(conAlgo).replace('>Pides<', `>${pide}<`).replace('>Descansas<', `>${descansa}<`)}` : ''}</section>
<section id="calculadora" class="calc-wrap"><h2>Calculadora de días hábiles</h2>
<form class="calc" data-pais>
<fieldset class="chk h-modo"><legend class="salto-l">Qué quieres calcular</legend><label><input type="radio" name="h-modo" value="entre" checked> Contar entre dos fechas</label> <label><input type="radio" name="h-modo" value="suma"> Sumar días hábiles</label></fieldset>
<p><label for="h-ini">Desde</label><input type="date" id="h-ini" min="${YEAR}-01-01" max="${YEAR}-12-31" value="${YEAR}-01-01"></p>
<p id="h-p-fin"><label for="h-fin">Hasta</label><input type="date" id="h-fin" min="${YEAR}-01-01" max="${YEAR}-12-31" value="${YEAR}-01-31"></p>
<p id="h-p-n" hidden><label for="h-n">Días hábiles</label><input type="number" id="h-n" min="1" max="250" value="15" inputmode="numeric"></p>
<p class="chk"><input type="checkbox" id="h-sab"><label for="h-sab">Contar también los sábados</label></p>
<div class="res" id="h-out" aria-live="polite"><noscript><p>La calculadora necesita JavaScript.</p></noscript></div>
</form>
<script type="application/json" id="pais-d">${JSON.stringify({ y: YEAR, p: P.varias, f: Object.fromEntries(P.f.map(x => [x[0], x[1]])) })}</script></section>
<section><h2>Días hábiles de cada mes</h2>
<div class="scroll"><table class="datos num"><thead><tr><th scope="col">Mes</th><th scope="col">Lunes a viernes</th><th scope="col">Lunes a sábado</th></tr></thead><tbody>${MESES.map((mes, m) => `<tr><td>${cap(mes)}</td><td>${an.labMes[m]}</td><td>${labSab[m]}</td></tr>`).join('')}</tbody><tfoot><tr><th scope="row">Todo ${YEAR}</th><td>${an.labTotal}</td><td>${total(labSab)}</td></tr></tfoot></table></div></section>
<section><h2>En otros países</h2>
<ul class="ciudades">${PAISES.filter(q => q !== P).map(q => `<li><a href="${q.ruta}">${q.nombre}</a></li>`).join('')}<li><a href="/festivos-${YEAR}/">España</a></li></ul></section>
<p class="nota">${P.fuentes} Comprobado el ${comprobadoTxt(P.comprobado)}. No es una página oficial.</p>
</div>`;
    pagina({ ruta: P.ruta, titulo: P.titulo, desc: P.desc, cuerpo, lang: P.lang, scripts: [`/pais.js?v=${V_PAIS}`], migas: [[`Festivos ${YEAR}`, `/festivos-${YEAR}/`], [P.nombre, P.ruta]] });
  }
})();

// ---------- escritura ----------
fs.rmSync(OUT, { recursive: true, force: true });
const escribir = (rel, contenido) => { const f = path.join(OUT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, contenido); };
escribir(CSV_MASP, csvMasPuentes);
for (const p of paginas) escribir(path.join(p.ruta, 'index.html'), p.html);
for (const f of fs.readdirSync(path.join(__dirname, 'static'))) fs.copyFileSync(path.join(__dirname, 'static', f), (fs.mkdirSync(OUT, { recursive: true }), path.join(OUT, f)));
for (const [r, t] of escribirDespues) escribir(r, t);
for (const l of LUGARES) escribir(`ics/festivos-${YEAR}-${l.id}.ics`, ics(l));
for (const [r, h] of IMPRIMIR) escribir(r, h);
// PDF hechos con local/pdfs.py a partir de dist/imprimir/ (se guardan en pdf/ y se copian aquí en cada build)
if (fs.existsSync(path.join(__dirname, 'pdf'))) for (const f of fs.readdirSync(path.join(__dirname, 'pdf'))) if (f.endsWith('.pdf')) { fs.mkdirSync(path.join(OUT, 'pdf'), { recursive: true }); fs.copyFileSync(path.join(__dirname, 'pdf', f), path.join(OUT, 'pdf', f)); }
escribir(RUTA_DATOS.slice(1), JSON.stringify(DATOS_LUGARES));
// Lo mismo en pequeño (lo lee app.js con descomprimir()): b = comunidades e islas completas; m = municipios por comunidad y lugar del que
// heredan, [nombre, fechas, id corto si no sale del nombre]; g = nombres de fiesta. El archivo grande se mantiene para quien ya lo use.
const cortoDe = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const DATOS_MINI = (() => {
  const nombres = [], num = n => { let i = nombres.indexOf(n); if (i < 0) i = nombres.push(n) - 1; return i; };
  const porNombre = Object.fromEntries(DATOS_LUGARES.l.filter(l => !l.c).map(l => [l.n, l]));
  const b = [], m = []; let g = null; num('Fiesta local');
  for (const l of DATOS_LUGARES.l) {
    if (!l.p) { b.push([l, m.length]); g = null; continue; }
    const cc = porNombre[l.c], corto = l.id.slice(cc.id.length + 1);
    if (!l.id.startsWith(cc.id + '-') || l.u !== cc.u + corto + '/') throw new Error('Ruta inesperada en los datos: ' + l.id);
    if (!g || g[0] !== cc.id || g[1] !== l.p) m.push(g = [cc.id, l.p, []]);
    const fila = [l.n, Object.entries(l.f).map(([md, n]) => md.replace('-', '') + (num(n) || '')).join(' ')];
    if (cortoDe(l.n) !== corto) fila.push(corto);
    g[2].push(fila);
  }
  // k = posición en la lista de las ciudades grandes, de mayor a menor: el buscador las pone primero
  const pos = new Map(DATOS_LUGARES.l.map((l, i) => [l.id, i]));
  return { y: YEAR, b, m, g: nombres, k: GRANDES.map(l => pos.get(l.id)).filter(i => i !== undefined), o: Object.entries(require('./data/otros-nombres.js')).map(([n, a]) => { const x = DATOS_LUGARES.l.filter(l => l.p && l.n === n); if (x.length !== 1) throw new Error('otros-nombres.js: ' + n); return [pos.get(x[0].id), a]; }) };
})();
escribir(RUTA_DATOS.slice(1).replace('.json', '.min.json'), JSON.stringify(DATOS_MINI));
escribir(`datos/festivos-${YEAR}.json`, JSON.stringify({
  anio: YEAR, fuente: FUENTE_BOE, comprobado: COMPROBADO,
  lugares: LUGARES.map(l => ({ id: l.id, nombre: l.nombre, tipo: l.kind === 'ccaa' ? 'comunidad' : l.tipo, pertenece_a: l.parent ? l.parent.id : null, url: url(l.path), festivos: l.an.festivos.map(x => ({ fecha: iso(x.i), dia: DIAS[x.w], nombre: x.fest.nombre, ambito: TIPO[x.fest.tipo].toLowerCase() })) })),
}, null, 1));
escribir('404.html', paginas.find(p => p.ruta === '/fuentes/').html
  .replace(/<title>.*?<\/title>/, `<title>Página no encontrada · ${MARCA}</title>`)
  .replace(/<link rel="canonical"[^>]*>\n/, '<meta name="robots" content="noindex">\n')
  .replace(/<main id="contenido">[\s\S]*<\/main>/, `<main id="contenido"><section class="portada"><div class="ancho"><h1>Esta página no existe</h1><p class="entrada">Puede que el enlace esté mal escrito. El calendario de cada comunidad está en la <a href="/">portada</a>.</p></div></section></main>`));
// Fecha del último cambio de cada página (para el mapa del sitio): data/cambios.json guarda la huella del título, la descripción y el
// contenido. La fecha solo avanza si cambia el texto; el menú, el pie y el día de hoy no cuentan.
const ARCHIVO_CAMBIOS = path.join(__dirname, 'data', 'cambios.json');
// Los renglones de ayuda y los botones tampoco cuentan: Google pide que la fecha solo cambie con cambios importantes.
const huella = html => require('crypto').createHash('sha1').update([/<title>[\s\S]*?<\/title>/, /<meta name="description"[^>]*>/, /<main id="contenido">[\s\S]*<\/main>/].map(r => (html.match(r) || [''])[0]).join('\n').replace(/<p class="(para-em|equipo|acciones)">[\s\S]*?<\/p>/g, '').replaceAll(HOY, '')).digest('hex').slice(0, 10);
const ANTES = fs.existsSync(ARCHIVO_CAMBIOS) ? JSON.parse(fs.readFileSync(ARCHIVO_CAMBIOS, 'utf8')) : {};
const CAMBIOS = Object.fromEntries(paginas.map(p => { const h = huella(p.html), a = ANTES[p.ruta]; return [p.ruta, a && (a[0] === h || process.env.MISMA_FECHA) ? [h, a[1]] : [h, HOY]]; }));
fs.writeFileSync(ARCHIVO_CAMBIOS, '{\n' + Object.entries(CAMBIOS).map(([r, v]) => `${JSON.stringify(r)}:${JSON.stringify(v)}`).join(',\n') + '\n}\n');
// Mapa del sitio, con todas las páginas en tres archivos: principales, ciudades de 20.000 habitantes o más y el resto de municipios.
// (El 24 dic 2026 los pueblos estuvieron unas horas fuera, por un informe de cobertura del día 21. Los datos de las últimas 24 horas
// dicen lo contrario: casi todas las visitas entran por fichas de municipio, así que van todas.) sitemap.xml es el índice.
const mapa = ps => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${ps.map(p => `<url><loc>${url(p.ruta)}</loc><lastmod>${CAMBIOS[p.ruta][1]}</lastmod></url>`).join('\n')}\n</urlset>\n`;
const RUTAS_MUNI = new Set(LUGARES.filter(l => l.kind === 'muni').map(l => l.path)), PAG = new Map(paginas.map(p => [p.ruta, p]));
const MAPAS = [['sitemap-principal.xml', paginas.filter(p => !RUTAS_MUNI.has(p.ruta))], ['sitemap-ciudades.xml', GRANDES.map(l => PAG.get(l.path))],
  ['sitemap-municipios.xml', (g => paginas.filter(p => RUTAS_MUNI.has(p.ruta) && !g.has(p.ruta) && !FUERA.has(p.ruta)))(new Set(GRANDES.map(l => l.path)))]];
if (GRANDES.length < 400 || MAPAS.some(x => x[1].some(p => !p)) || MAPAS.reduce((t, x) => t + x[1].length, 0) + FUERA.size !== paginas.length) throw new Error('Mapa del sitio incompleto');
for (const [f, ps] of MAPAS) escribir(f, mapa(ps));
escribir('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${MAPAS.map(([f, ps]) => `<sitemap><loc>${url('/' + f)}</loc><lastmod>${ps.map(p => CAMBIOS[p.ruta][1]).sort().pop()}</lastmod></sitemap>`).join('\n')}\n</sitemapindex>\n`);
// 31 dic 2026: Googlebot gastaba 1 de cada 4 lecturas en los .ics (7.464 archivos). Solo se le cierran a él: los calendarios de la gente siguen pudiendo leerlos.
escribir('robots.txt', `User-agent: *\nAllow: /\nDisallow: /src/\nDisallow: /imprimir/\n\nUser-agent: Googlebot\nAllow: /\nDisallow: /src/\nDisallow: /imprimir/\nDisallow: /ics/\n\nSitemap: ${url('/sitemap.xml')}\n`);
escribir('ads.txt', `google.com, ${ADSENSE}, DIRECT, f08c47fec0942fa0\n`);
// Clave de IndexNow (Bing y otros buscadores): el archivo debe estar en la raíz con la clave dentro.
const INDEXNOW = '8439c60864db50fff2c14624ba8fed85';
escribir(`${INDEXNOW}.txt`, INDEXNOW);
escribir('_headers', `/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: SAMEORIGIN\n/estilos.css\n  Cache-Control: public, max-age=3600\n/app.js\n  Cache-Control: public, max-age=3600\n/ics/*\n  Content-Type: text/calendar; charset=utf-8\n/src/*\n  X-Robots-Tag: noindex\n  Cache-Control: no-store\n`);
escribir('_redirects', `${SITE !== NETLIFY_APP ? `${NETLIFY_APP}/* ${SITE}/:splat 301!\n` : ''}${BASE} / 301\n`);
// En GitHub Pages no hay _redirects: la carpeta de los calendarios lleva a la portada.
if (!paginas.some(x => x.ruta === BASE)) escribir(BASE.slice(1) + 'index.html', `<!doctype html><html lang="es"><head><meta charset="utf-8"><link rel="canonical" href="${url('/')}"><meta http-equiv="refresh" content="0; url=/"><title>${MARCA}</title></head><body><p><a href="/">Ir al calendario laboral ${YEAR}</a></p></body></html>\n`);
// Hasta el 31 dic 2026 cada comunidad tenía su página (coincidían un 96 %). Las direcciones antiguas llevan a esta, con su comunidad elegida.
// Para volver atrás: local/build-antes-de-juntar-inhabiles-2026-12-31.js
for (const l of CCAAS) escribir(`${RUTA_INH.slice(1)}${l.slug}/index.html`, `<!doctype html><html lang="es"><head><meta charset="utf-8"><link rel="canonical" href="${url(RUTA_INH)}"><meta http-equiv="refresh" content="0; url=${RUTA_INH}#${l.slug}"><title>Días inhábiles ${YEAR} ${esc(l.en)}</title></head><body><p><a href="${RUTA_INH}#${l.slug}">Días inhábiles ${YEAR} ${esc(l.en)}</a></p></body></html>\n`);
// Copia del código en /src/: la siguiente publicación solo manda los archivos que cambian (herramientas/publicar.js).
const FUENTES = ['build.js', 'netlify.toml'].concat(...['data', 'static', 'herramientas'].map(d => fs.readdirSync(path.join(__dirname, d)).sort().map(f => `${d}/${f}`)));
for (const f of FUENTES) { const d = path.join(OUT, 'src', f); fs.mkdirSync(path.dirname(d), { recursive: true }); fs.copyFileSync(path.join(__dirname, f), d); }
escribir('src/manifest.json', JSON.stringify({ archivos: FUENTES }));
console.log(`OK: ${paginas.length} páginas, ${LUGARES.length} calendarios, sitio ${SITE}`);
