// Genera la web estática en dist/. Sin dependencias: `node build.js`.
const fs = require('fs');
const path = require('path');
const { YEAR, COMPROBADO, T, ALL, F, ZONAS, FUENTE_BOE } = require('./data/festivos-2027.js');
const ESCOLAR = require('./data/escolar-2026-2027.js'); // calendario escolar del curso 2026-2027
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
      const [nombre, ...fechas] = linea.split('|');
      g.municipios.push({ nombre, zona, nucleos: [], locales: fechas.map(x => { const k = x.match(/^(\d\d-\d\d)(?: ([LMXJVSD]))?(?: (.+))?$/); if (!k) throw new Error(`${f}: no entiendo «${linea}»`); return [k[1], k[2] ? LETRA[k[2]] : null, k[3] || null]; }) });
    }
  }
  for (const k of ['parent', 'comprobado', 'fuente', 'url']) if (!g[k]) throw new Error(`${f}: falta la cabecera ${k}`);
  g.fuente = { texto: g.fuente, url: g.url };
  return g;
});

const SITE = (process.env.SITE_URL || process.env.URL || 'https://festivospuentes.com').replace(/\/$/, '');
const NETLIFY_APP = 'https://calendario-laboral-festivos.netlify.app'; // dirección antigua: se redirige al dominio propio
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
  return xs.slice(0, -1).join(', ') + (/^(i|hi)/i.test(ult) ? ' e ' : ' y ') + ult;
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

function analizar(fm) {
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
  if (festivos.some(x => x.w === 0)) throw new Error('Hay un festivo en domingo: revisar datos');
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
function donde(codes) {
  if (codes.length === ALL.length) return 'Toda España';
  const nombres = cs => cs.map(c => porCodigo.get(c).nombre);
  if (codes.length >= 13) return 'Toda España salvo ' + lista(nombres(ALL.filter(c => !codes.includes(c))));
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
  return '<div class="hoja"><div class="anillas" aria-hidden="true"></div><div class="meses">' + MESES.map((_, m) => tablaMes(m, celda)).join('') + '</div></div>';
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
const leyenda = extra => `<ul class="leyenda"><li><span class="k f">1</span> Festivo</li>${extra || ''}<li><span class="k p">1</span> Día para pedir y hacer puente</li><li><span class="k w">1</span> Sábado y domingo</li></ul>`;

function tablaFestivos(l) {
  let h = '<div class="scroll"><table class="datos"><thead><tr><th scope="col">Fecha</th><th scope="col">Fiesta</th><th scope="col">Ámbito</th></tr></thead><tbody>';
  for (const x of l.an.festivos) h += `<tr><td><time datetime="${iso(x.i)}">${cap(largo(x.i))}</time></td><td>${esc(x.fest.nombre)}</td><td><span class="amb amb-${x.fest.tipo}">${TIPO[x.fest.tipo]}</span></td></tr>`;
  return h + '</tbody></table></div>';
}
function fichaPlan(p) {
  const pide = p.k === 1 ? `Pide ${listaDias(p.pedir)}` : `Pide ${plural(p.k, 'día', 'días')}: ${listaDias(p.pedir)}`;
  return `<li><span class="n">${p.len}</span><span class="u">días seguidos</span><p><strong>${pide}.</strong> Descansas ${rango(p.a, p.b)}.</p></li>`;
}
function bloquePuentes(l) {
  const an = l.an; let h = '';
  h += an.puentes.length
    ? `<ol class="planes">${an.puentes.map(fichaPlan).join('')}</ol>`
    : '<p>Este año ningún festivo deja un solo día laborable entre medias.</p>';
  if (an.mas.length) h += `<h3>Con dos o tres días de vacaciones</h3><ol class="planes">${an.mas.map(fichaPlan).join('')}</ol>`;
  h += `<h3>Fines de semana largos sin pedir nada</h3><ul class="largos">${an.largos.map(r => `<li>${cap(rango(r.a, r.b))}: ${r.len} días.</li>`).join('')}</ul>`;
  return h;
}
function tablaLaborables(l) {
  let h = '<div class="scroll"><table class="datos num"><thead><tr><th scope="col">Mes</th><th scope="col">Días laborables</th><th scope="col">Festivos entre semana</th></tr></thead><tbody>';
  MESES.forEach((mes, m) => {
    const fs_ = l.an.festivos.filter(x => x.m === m && x.w >= 1 && x.w <= 5);
    h += `<tr><td><a href="/festivos-${YEAR}/${mes}/">${cap(mes)}</a></td><td>${l.an.labMes[m]}</td><td>${fs_.length ? fs_.map(x => x.d).join(', ') : '—'}</td></tr>`;
  });
  return h + `</tbody><tfoot><tr><th scope="row">Todo ${YEAR}</th><td>${l.an.labTotal}</td><td>${l.an.entreSemana}</td></tr></tfoot></table></div>`;
}
const fxJson = l => `<script type="application/json" id="fx">${JSON.stringify(l.an.festivos.map(x => [iso(x.i), x.fest.nombre, largo(x.i)]))}</script>`;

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
const RUTA_BLANCA = `/semana-blanca-${YEAR}/`, RUTA_QUEDAN = '/cuantos-dias-de-clase-quedan/';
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
const RUTA_ESC = '/calendario-escolar-2026-2027/', RUTA_HOY = '/es-festivo-hoy/', RUTA_CARNAVAL = `/carnaval-${YEAR}/`, RUTA_ENTRE = '/dias-entre-fechas/', RUTA_FALTA = '/cuanto-falta/', RUTA_FINDE = `/festivos-en-sabado-o-domingo-${YEAR}/`;
// [ruta, nombre, nombre corto (barra de abajo en el móvil), icono, prefijos de las páginas que cuentan como esa sección]
const NAV = [
  ['/', 'Calendario', 'Calendario', '<rect x="3.5" y="5" width="17" height="15.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>', [BASE]],
  [RUTA_PLAN, 'Planificador', 'Planificar', '<rect x="3.5" y="7.5" width="17" height="12.5"/><path d="M9 7.5V4.5h6v3M3.5 12.5h17"/>', []],
  [`/puentes-${YEAR}/`, 'Puentes', 'Puentes', '<path d="M2 18.5h20M2 12c3.6 0 6-5 10-5s6.4 5 10 5M6 18.5v-7M12 18.5V7M18 18.5v-7"/>', [`/puentes-${YEAR}/`]],
  [`/dias-laborables-${YEAR}/`, 'Días laborables', 'Laborables', '<rect x="5" y="3.5" width="14" height="17"/><path d="M8.5 7.5h7M8.5 12h2M13.5 12h2M8.5 16h2M13.5 16h2"/>', []],
  [`/festivos-${YEAR}/`, 'Mes a mes', 'Meses', '<path d="M3.5 3.5h7v7h-7zM13.5 3.5h7v7h-7zM3.5 13.5h7v7h-7zM13.5 13.5h7v7h-7z"/>', [`/festivos-${YEAR}/`]],
];
const navItem = ruta => ([p, t, c, ico, pre]) => {
  const cur = p === ruta ? ' aria-current="page"' : pre.some(x => ruta.startsWith(x)) ? ' aria-current="true"' : '';
  return `<li><a href="${p}"${cur}><svg class="nv-i" viewBox="0 0 24 24" aria-hidden="true">${ico}</svg><span class="nl">${t}</span>${c !== t ? `<span class="nc">${c}</span>` : ''}</a></li>`;
};
const paginas = [];

// enlace al calendario escolar desde una página del calendario laboral: [ruta, «de …»] o null
function enlaceEscolar(l) {
  const cc = l.kind === 'ccaa' ? l : l.parent;
  if (ESCOLAR[cc.id]) return [`${RUTA_ESC}${cc.slug}/`, cc.de];
  const provs = Object.values(ESCOLAR).filter(e => e.ccaa === cc.id); if (!provs.length) return null;
  const e = l.grupo && provs.find(x => x.provincia === l.grupo);
  return e ? [`${RUTA_ESC}${cc.slug}/${e.slug}/`, 'de ' + e.provincia] : [`${RUTA_ESC}${cc.slug}/`, cc.de];
}
function pagina({ ruta, titulo, desc, cuerpo, migas, clase, scripts, ldExtra }) {
  const canon = url(ruta);
  const ld = migas && migas.length ? `<script type="application/ld+json">${JSON.stringify({
    '@context': 'https://schema.org', '@type': 'BreadcrumbList',
    itemListElement: [['Inicio', '/'], ...migas].map(([name, p], i) => ({ '@type': 'ListItem', position: i + 1, name, item: url(p) })),
  })}</script>` : `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'WebSite', name: MARCA, url: url('/'), inLanguage: 'es-ES' })}</script>`;
  const html = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="google-adsense-account" content="ca-${ADSENSE}">
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${canon}">
<meta property="og:type" content="website">
<meta property="og:locale" content="es_ES">
<meta property="og:site_name" content="${MARCA}">
<meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(desc)}">
<meta property="og:url" content="${canon}">
<meta property="og:image" content="${url('/compartir.png')}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Días en rojo: calendario laboral 2027 con festivos, puentes y fiestas locales">
<meta name="twitter:card" content="summary_large_image">
<meta name="theme-color" content="#1b2a41">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/icono-180.png">
<link rel="manifest" href="/manifest.webmanifest">
<meta name="apple-mobile-web-app-title" content="Días en rojo">
<link rel="stylesheet" href="/estilos.css">
${ld}${(ldExtra || []).map(o => `<script type="application/ld+json">${JSON.stringify(o)}</script>`).join('')}
</head>
<body${clase ? ` class="${clase}"` : ''}>
<a class="salto" href="#contenido">Ir al contenido</a>
<header class="cab">
<div class="ancho cab-in">
<a class="marca" href="/"><span class="marca-dia" aria-hidden="true">1</span>${MARCA}</a>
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
<p class="pie-n">${MARCA} es una web independiente: no es una página oficial ni depende de ninguna administración. Los festivos salen del Boletín Oficial del Estado y de los boletines autonómicos y municipales. Antes de reservar un viaje o pedir vacaciones, confirma el calendario de tu empresa.</p>
<p class="pie-n pie-mas">Lo más buscado: <a href="${RUTA_HOY}">¿Es festivo hoy?</a> <a href="${RUTA_FL}">Fiestas locales ${YEAR}</a> <a href="${RUTA_ESC}">Calendario escolar 2026-2027</a> <a href="/puentes-${YEAR}/semana-santa/">Semana Santa ${YEAR}</a> <a href="${RUTA_CARNAVAL}">Carnaval ${YEAR}</a> <a href="${RUTA_CAL}">Calendario ${YEAR} para imprimir</a> <a href="/puentes-${YEAR}/">Puentes ${YEAR}</a> <a href="${RUTA_PLAN}">Planificador de vacaciones</a> <a href="${RUTA_FALTA}">¿Cuánto falta?</a> <a href="${RUTA_ENTRE}">Días entre dos fechas</a> <a href="/dias-inhabiles-${YEAR}/">Días inhábiles ${YEAR}</a> <a href="/san-jose-${YEAR}/">San José</a> <a href="/san-juan-${YEAR}/">San Juan</a> <a href="/16-de-agosto-${YEAR}/">16 de agosto</a> <a href="${RUTA_FINDE}">Festivos en sábado</a> <a href="/festivos-${YEAR}/">Festivos mes a mes</a></p>
<p class="pie-inst" hidden><button class="boton instalar" type="button">Añadir ${MARCA} a la pantalla de inicio</button></p>
<p class="pie-n"><a href="/fuentes/">Fuentes y método</a> <a href="/aviso-legal/">Aviso legal y privacidad</a> <a href="/datos/festivos-${YEAR}.json">Datos en JSON</a></p>
</div>
</footer>
${(scripts || []).map(x => `<script src="${x}" defer></script>`).join('')}<script src="/app.js" defer></script>
</body>
</html>
`;
  paginas.push({ ruta, html });
}

const selector = actual => `<form class="elige" action="/" method="get"><label for="ir">Ver el calendario de</label> <select id="ir" data-ir><option value="/"${!actual ? ' selected' : ''}>Toda España</option>${CCAAS.map(l => `<option value="${l.path}"${actual === l ? ' selected' : ''}>${esc(l.nombre)}</option>${l.hijos.filter(h => h.kind === 'zona' || h === actual).map(h => `<option value="${h.path}"${actual === h ? ' selected' : ''}>&nbsp;&nbsp;${esc(h.nombre)}</option>`).join('')}`).join('')}</select></form>`;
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
  for (const t of [`Calendario laboral ${YEAR} ${de}: festivos y puentes`, `Calendario laboral ${YEAR} ${de}`, `Festivos ${YEAR} ${de}`]) if (t.length <= 62) return t;
  return `Festivos ${YEAR} ${de}`;
};
const descLugar = (l, an) => {
  const pu = plural(an.puentes.length, 'puente', 'puentes');
  if (l.kind !== 'muni') {
    const d = `Los ${l.fm.size} festivos de ${YEAR} ${l.en}, ${pu} y ${an.labTotal} días laborables, con el calendario mes a mes. Datos del BOE.`;
    return d.length <= 158 ? d : `Los ${l.fm.size} festivos de ${YEAR} ${l.en}, ${pu} y ${an.labTotal} días laborables. Datos del BOE.`;
  }
  const fl = an.festivos.filter(x => l.propios.includes(x.md));
  const fechas = n => lista(fl.map(x => corto(x.i) + (n && !x.fest.sinNombre ? ` (${x.fest.nombre})` : '')));
  const en = enUnico(l);
  const ops = [
    `Fiestas locales ${YEAR} ${en}: ${fechas(true)}. Sus ${l.fm.size} festivos, ${pu} y ${an.labTotal} días laborables, con calendario mes a mes.`,
    `Fiestas locales ${YEAR} ${en}: ${fechas(false)}. Sus ${l.fm.size} festivos, ${pu} y ${an.labTotal} días laborables, con calendario mes a mes.`,
    `Fiestas locales ${YEAR} ${en}: ${fechas(false)}. Sus ${l.fm.size} festivos, ${pu} y ${an.labTotal} días laborables.`,
  ];
  return ops.find(d => d.length <= 158) || ops[2];
};
const busca = (id, ph) => `<div class="busca" data-busca><label class="salto-l" for="${id}-q">Municipio, isla o comunidad</label><input id="${id}-q" type="search" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="false" aria-controls="${id}-lista" aria-autocomplete="list" placeholder="${esc(ph)}"><ul id="${id}-lista" class="busca-l" role="listbox" hidden></ul></div>`;
const comprobadoTxt = f => { const [a, m, d] = f.split('-'); return `${+d} de ${MESES[+m - 1]} de ${a}`; };

// ---------- portada ----------
(function portada() {
  const comunes = new Map(F.filter(f => f[3].length === ALL.length).map(f => [f[0], f[1]]));
  const parcial = new Map();
  for (const [md, nombre, , cs] of F) if (cs.length !== ALL.length) parcial.set(md, [...(parcial.get(md) || []), `${nombre}: ${donde(cs)}`]);
  const celda = x => comunes.has(x.md) ? { cls: 'f', title: comunes.get(x.md) + ' (toda España)' }
    : parcial.has(x.md) ? { cls: 'fp', title: parcial.get(x.md).join(' · ') } : null;
  const varian = F.filter(f => f[2] === 'N' && f[3].length !== ALL.length);
  const cuerpo = `<section class="portada">
<div class="ancho">
<h1>Calendario laboral ${YEAR}</h1>
<p class="entrada">Los festivos de cada comunidad, los puentes y los días laborables de ${YEAR}, sacados del BOE. Elige tu comunidad y verás su calendario completo.</p>
<div class="cuenta"><div class="taco" id="taco" aria-hidden="true" title="Toca para verlo otra vez" hidden></div><p id="prox" class="prox" hidden></p></div>
${selector(null)}
<div class="mi" data-mi data-src="${RUTA_DATOS}">
<p class="mi-t">¿Cuándo es tu próximo festivo?</p>
${busca('mi', 'Escribe tu municipio o tu comunidad')}
<div class="mi-res" id="mi-res" aria-live="polite"></div>
</div>
</div>
</section>
<div class="ancho">
${planificador(celda)}
${leyenda('<li><span class="k fp">1</span> Festivo solo en algunas comunidades</li>')}
<p class="acciones"><button type="button" class="boton" data-imprimir>Imprimir el calendario</button> <a class="boton boton-2" href="${RUTA_CAL}">Calendario ${YEAR} en PDF</a></p>

<section id="lo-mas"><h2>Lo más consultado</h2>
<ul class="momentos">${[
    [`/puentes-${YEAR}/semana-santa/`, `Semana Santa ${YEAR}`, 'Fechas, festivos de cada comunidad y qué días pedir'],
    [RUTA_CAL, `Calendario ${YEAR} en PDF`, 'Para imprimir, de España y de cada comunidad'],
    [RUTA_PLAN, 'Planificador de vacaciones', 'Qué días pedir para descansar más'],
    [`/puentes-${YEAR}/`, `Puentes de ${YEAR}`, 'Reyes, el Pilar, Todos los Santos, diciembre…'],
    [RUTA_FL, `Fiestas locales ${YEAR}`, 'Las 2 fiestas de cada municipio, por provincias'],
    [`/dias-laborables-${YEAR}/`, `Días laborables ${YEAR}`, 'Por comunidad y calculadora entre dos fechas'],
    [RUTA_HOY, '¿Es festivo hoy?', 'Hoy y mañana en tu comunidad y tu municipio'],
    [RUTA_ESC, 'Calendario escolar 2026-2027', 'Navidad, vuelta al cole y Semana Santa en los colegios'],
    [RUTA_CARNAVAL, `Carnaval ${YEAR}`, 'Fechas y municipios donde es fiesta'],
    [RUTA_FINDE, 'Festivos en sábado o domingo', 'Cuáles son y si te deben un día libre'],
    [RUTA_FALTA, '¿Cuánto falta?', 'Para Navidad, Reyes, Semana Santa y el verano'],
    [RUTA_ENTRE, 'Días entre dos fechas', 'Calculadora para cualquier año'],
    [`/dias-inhabiles-${YEAR}/`, `Días inhábiles ${YEAR}`, 'Calendario del BOE y calculadora de plazos'],
  ].map(([h, t, d]) => `<li><a href="${h}"><span class="mo-n">${esc(t)}</span><span class="mo-d">${esc(d)}</span></a></li>`).join('')}</ul>
</section>

<section id="ciudades"><h2>Calendario laboral ${YEAR} de las ciudades más buscadas</h2>
<p>Con sus 2 fiestas locales. Tu municipio, en el buscador de arriba o en la página de tu comunidad.</p>
<ul class="ciudades">${['madrid-madrid-capital', 'cataluna-barcelona', 'comunidad-valenciana-valencia', 'andalucia-sevilla', 'aragon-zaragoza', 'andalucia-malaga', 'murcia-murcia-capital', 'baleares-palma-de-mallorca', 'canarias-las-palmas-de-gran-canaria', 'pais-vasco-bilbao', 'comunidad-valenciana-alicante', 'andalucia-cordoba', 'galicia-vigo', 'asturias-gijon', 'cataluna-l-hospitalet-de-llobregat', 'galicia-a-coruna', 'andalucia-granada', 'comunidad-valenciana-elche', 'pais-vasco-vitoria-gasteiz', 'asturias-oviedo', 'castilla-y-leon-valladolid', 'castilla-y-leon-burgos', 'castilla-y-leon-salamanca', 'castilla-y-leon-avila', 'castilla-y-leon-zamora', 'castilla-y-leon-palencia', 'castilla-y-leon-soria', 'castilla-y-leon-segovia', 'castilla-la-mancha-albacete', 'castilla-la-mancha-ciudad-real', 'castilla-la-mancha-cuenca', 'castilla-la-mancha-puertollano', 'castilla-la-mancha-guadalajara', 'castilla-la-mancha-toledo', 'castilla-la-mancha-talavera-de-la-reina', 'navarra-pamplona-iruna', 'cataluna-badalona', 'murcia-cartagena', 'cataluna-terrassa', 'andalucia-jerez-de-la-frontera', 'cataluna-sabadell', 'canarias-santa-cruz-de-tenerife', 'pais-vasco-donostia-san-sebastian', 'madrid-mostoles', 'madrid-alcala-de-henares', 'andalucia-almeria', 'madrid-fuenlabrada', 'madrid-leganes', 'cantabria-santander', 'comunidad-valenciana-castellon-de-la-plana', 'madrid-getafe', 'la-rioja-logrono', 'extremadura-badajoz', 'andalucia-huelva', 'andalucia-marbella', 'cataluna-lleida', 'cataluna-tarragona', 'andalucia-cadiz', 'cataluna-mataro', 'cataluna-girona', 'cataluna-reus', 'aragon-huesca', 'aragon-teruel', 'extremadura-caceres', 'andalucia-jaen', 'galicia-lugo', 'galicia-ourense'].map(id => LUGARES.find(l => l.id === id)).filter(Boolean).map(l => `<li><a href="${l.path}">${esc(l.nombre.replace(/ capital$/, ''))}</a></li>`).join('')}</ul>
</section>

<section id="comunes">
<h2>Los 9 festivos de toda España en ${YEAR}</h2>
<p>Estos nueve días son fiesta en las diecisiete comunidades, en Ceuta y en Melilla. Dos caen en sábado: el 1 de mayo y el 25 de diciembre.</p>
<div class="scroll"><table class="datos"><thead><tr><th scope="col">Fecha</th><th scope="col">Fiesta</th></tr></thead><tbody>
${[...comunes].map(([md, n]) => { const i = IDX.get(md); return `<tr><td><time datetime="${iso(i)}">${cap(largo(i))}</time></td><td>${esc(n)}</td></tr>`; }).join('\n')}
</tbody></table></div>
</section>

<section id="varian">
<h2>Festivos que dependen de la comunidad</h2>
<p>San José, el Jueves Santo y el lunes siguiente a la Asunción son fiestas nacionales que cada comunidad puede mantener o cambiar por otra propia. El 15 de agosto cae en domingo: unas comunidades pasan el descanso al lunes 16 y otras lo sustituyen por otro día. El Lunes de Pascua es una fiesta autonómica.</p>
<div class="scroll"><table class="datos"><thead><tr><th scope="col">Fecha</th><th scope="col">Fiesta</th><th scope="col">Dónde es festivo</th></tr></thead><tbody>
${varian.map(([md, n, , cs]) => { const i = IDX.get(md); return `<tr><td class="nb">${cap(largo(i))}</td><td>${esc(n)}</td><td>${esc(donde(cs))}</td></tr>`; }).join('\n')}
<tr><td class="nb">${cap(largo(IDX.get('03-29')))}</td><td>Lunes de Pascua (autonómica)</td><td>${esc(donde(F.find(f => f[0] === '03-29')[3]))}</td></tr>
</tbody></table></div>
</section>

<section id="comunidades">
<h2>Calendario de cada comunidad</h2>
<p>Cada comunidad tiene 12 festivos: los 9 comunes y 3 que elige (en Canarias, 2 y la fiesta de cada isla). A esos 12 se suman 2 fiestas locales de cada municipio. Junto a cada nombre van las fechas de sus fiestas propias.</p>
<ul class="fichas">
${CCAAS.map(l => {
    const propios = l.an.festivos.filter(x => !comunes.has(x.md));
    return `<li><a href="${l.path}">${esc(l.nombre)}</a><span>${propios.map(x => `${x.d} de ${MESES[x.m].slice(0, 3)}`).join(', ')}</span>${l.hijos.length ? `<span class="hijos">${l.hijos.filter(h => h.kind === 'zona').map(h => `<a href="${h.path}">${esc(h.nombre)}</a>`).concat((m => m.length > 3 ? [`<a href="${l.path}#locales">${m.length} municipios con sus fiestas locales</a>`] : m.map(h => `<a href="${h.path}">${esc(h.nombre)}</a>`))(l.hijos.filter(h => h.kind === 'muni'))).join(', ')}</span>` : ''}</li>`;
  }).join('\n')}
</ul>
</section>

<section id="puentes">
<h2>Los puentes de ${YEAR} en toda España</h2>
<ol class="planes">${ccaa('MAD').an.puentes.filter(p => CCAAS.filter(l => l.code !== 'EXT').every(l => l.an.puentes.some(q => q.pedir[0] === p.pedir[0] && q.len === p.len))).map(fichaPlan).join('')}</ol>
<p>El del 11 de octubre vale para toda España salvo Extremadura, donde ese lunes ya es festivo. Hay más puentes que solo existen en una comunidad: están todos en <a href="/puentes-${YEAR}/">puentes de ${YEAR}</a>.</p>
</section>

<section>
<h2>Cuántos días laborables tiene ${YEAR}</h2>
<p>${YEAR} tiene 365 días: 261 de lunes a viernes y 104 sábados y domingos. Quitando los festivos que caen entre semana quedan entre ${Math.min(...CCAAS.map(l => l.an.labTotal))} y ${Math.max(...CCAAS.map(l => l.an.labTotal))} días laborables según la comunidad, antes de restar las 2 fiestas locales. En <a href="/dias-laborables-${YEAR}/">días laborables de ${YEAR}</a> está el detalle por comunidad y una calculadora para contar los días entre dos fechas.</p>
</section>
<p class="nota">Fuente: <a href="${FUENTE_BOE.url}" rel="noopener">${esc(FUENTE_BOE.texto)}</a>. Datos comprobados el ${comprobadoTxt(COMPROBADO)}.</p>
</div>
<script type="application/json" id="fx">${JSON.stringify([...comunes].map(([md, n]) => [iso(IDX.get(md)), n, largo(IDX.get(md))]))}</script>`;
  pagina({ ruta: '/', titulo: `Calendario laboral ${YEAR}: festivos y puentes por comunidad`, desc: `Calendario laboral de ${YEAR} en España: los 9 festivos comunes, los de cada comunidad autónoma, los puentes del año y los días laborables. Datos del BOE.`, cuerpo, clase: 'inicio' });
})();

// ---------- páginas de cada lugar ----------
function siNo(l, md, pregunta, fiesta) {
  const f = l.fm.get(md); const i = IDX.get(md);
  // en la página de una comunidad, los municipios que tienen ese día como fiesta local
  const loc = f || l.kind !== 'ccaa' ? [] : (l.hijos || []).filter(h => h.kind === 'muni' && h.propios.includes(md)).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es'));
  const enl = loc.slice(0, 12).map(h => `<a href="${h.path}">${esc(h.nombre)}</a>`);
  const extra = !loc.length ? '' : loc.length === 1 ? ` Solo es fiesta local en ${enl[0]}.` : ` Sí es fiesta local en ${loc.length} municipios: ${loc.length > 12 ? enl.join(', ') + ` y ${loc.length - 12} más` : lista(enl)}.`;
  return `<div class="pr"><h3>${pregunta}</h3><p>${f ? `Sí. El ${largo(i)} es festivo ${l.en}${fiesta ? '' : ` (${esc(f.nombre)})`}.` : `No. El ${largo(i)} es laborable ${l.en}.${extra}`}</p></div>`;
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
    if (w === 6) uso = 'Cae en sábado: quien descansa los fines de semana no gana un día libre.';
    else if (b - a + 1 >= 3) uso = `Se junta con otros días de descanso: ${b - a + 1} seguidos, ${rango(a, b)}.`;
    else if (w === 2) uso = `Pidiendo el lunes ${DAYS[i - 1].d} salen 4 días seguidos.`;
    else if (w === 4) uso = `Pidiendo el viernes ${DAYS[i + 1].d} salen 4 días seguidos.`;
    else uso = 'Queda suelto a mitad de semana.';
    const igual = vec.filter(x => x.propios.includes(md)).sort(antesGrandes);
    const quien = !igual.length ? `Es el único municipio ${donde_} con fiesta local ese día.` : `También es fiesta local en ${lista(igual.slice(0, 6).map(enl).concat(igual.length > 6 ? [plural(igual.length - 6, 'municipio más', 'municipios más')] : []))}.`;
    return `<li><strong>${cap(largo(i))}.</strong> ${uso} ${quien}</li>`;
  });
  const g = [l, ...vec].sort(antesGrandes)[0];
  let dif = '';
  if (g !== l && ES_GRANDE.has(g)) {
    const mias = l.propios.filter(md => !g.fm.has(md)), suyas = g.propios.filter(md => !l.fm.has(md));
    const f = ms => lista(ms.map(md => `el ${largo(IDX.get(md))}`));
    dif = !mias.length && !suyas.length ? `<p>Si vives aquí y trabajas en ${enl(g)}, los festivos son los mismos en los dos sitios.</p>` : `<p>Si vives aquí y trabajas en ${enl(g)}, o al revés, normalmente cuentan los festivos del lugar de trabajo:${mias.length ? ` ${f(mias)} ${mias.length > 1 ? 'son fiesta' : 'es fiesta'} ${l.en} y no ${g.en}` : ''}${mias.length && suyas.length ? ';' : ''}${suyas.length ? ` ${f(suyas)} ${suyas.length > 1 ? 'son fiesta' : 'es fiesta'} ${g.en} y no ${l.en}` : ''}.</p>`;
  }
  return `<section id="locales-uso"><h2>Las fiestas locales ${l.de}, una a una</h2><ul>${fechas.join('')}</ul>${dif}</section>`;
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
  const cambia = `<section id="cambios-2026"><h2>Qué cambia respecto a 2026 ${l.en}</h2>
<p>En ${YEAR} caen de lunes a viernes ${es27} festivos${es27 === es26 ? ', los mismos que en 2026' : `; en 2026 fueron ${es26}`}. Eso deja ${l.an.labTotal} días laborables${dif === 0 ? ', igual que el año anterior' : `, ${plural(Math.abs(dif), 'día', 'días')} ${dif > 0 ? 'más' : 'menos'} que en 2026`}, sin contar las fiestas locales${l.code === 'CAN' ? ' ni la de cada isla' : ''}.</p>
<div class="scroll"><table class="datos"><thead><tr><th scope="col">Fiesta</th><th scope="col">2026</th><th scope="col">${YEAR}</th></tr></thead><tbody>${filas.map(f => f.html).join('')}</tbody></table></div>
<p class="nota">Festivos de 2026: <a href="${FUENTE_2026.url}" rel="noopener">${esc(FUENTE_2026.texto)}</a>.</p></section>`;
  const vec = VECINAS[l.code].split(' ').map(c => CCAAS.find(x => x.code === c));
  const lineas = vec.map(v => {
    const aqui = de27.filter(x => !v.fm.has(x.md)), alli = v.an.festivos.filter(x => !l.fm.has(x.md)), t = xs => lista(xs.map(x => corto(x.i)));
    return `<tr><td><a href="${v.path}">${esc(v.nombre)}</a></td><td>${aqui.length ? cap(t(aqui)) : 'Ninguno'}</td><td>${alli.length ? cap(t(alli)) : 'Ninguno'}</td></tr>`;
  });
  const isla = l.code === 'CAN' || l.code === 'BAL' || l.code === 'CEU' || l.code === 'MEL';
  const vecinas = `<section id="vecinas"><h2>Diferencias con ${isla ? 'otras comunidades' : 'las comunidades vecinas'}</h2>
<p>Te sirve si trabajas o tienes clientes al otro lado, o si buscas un sitio que esté abierto (o más tranquilo) cuando aquí es fiesta.</p>
<div class="scroll"><table class="datos"><thead><tr><th scope="col">Comunidad</th><th scope="col">Festivo aquí y no allí</th><th scope="col">Festivo allí y no aquí</th></tr></thead><tbody>${lineas.join('')}</tbody></table></div></section>`;
  const munis = l.hijos.filter(h => h.kind === 'muni');
  if (!munis.length) return cambia + '\n' + vecinas;
  const gr = GRANDES.filter(g => g.parent === l).slice(0, 12);
  const ciudades = gr.length > 1 ? `<section id="ciudades"><h2>Fiestas locales de las ciudades más grandes ${l.de}</h2>
<div class="scroll"><table class="datos"><thead><tr><th scope="col">Ciudad</th><th scope="col">Fiestas locales de ${YEAR}</th><th scope="col">Días laborables</th></tr></thead><tbody>${gr.map(g => `<tr><td><a href="${g.path}">${esc(g.nombre.replace(/ capital$/, ''))}</a></td><td>${cap(g.propios.map(md => largo(IDX.get(md))).join(' y '))}</td><td class="c">${g.an.labTotal}</td></tr>`).join('')}</tbody></table></div>
<p>Los días laborables son de lunes a viernes, con las fiestas locales ya restadas. Orden por habitantes (INE, 2026).</p></section>` : '';
  const rep = new Map(); for (const h of munis) for (const md of h.propios) rep.set(md, [...(rep.get(md) || []), h]);
  const top = [...rep].sort((a, b) => b[1].length - a[1].length || (a[0] < b[0] ? -1 : 1)).filter(x => x[1].length > 1).slice(0, 5);
  const fechas = top.length > 2 ? `<section id="fechas-repetidas"><h2>Los días con más pueblos de fiesta ${l.en}</h2>
<p>De los ${munis.length.toLocaleString('es-ES')} municipios comprobados, estas son las fechas de fiesta local que más se repiten:</p>
<ol class="rep">${top.map(([md, hs]) => { const g = [...hs].sort(antesGrandes).slice(0, 3); return `<li><b>${cap(largo(IDX.get(md)))}</b>: ${hs.length} municipios, entre ellos ${lista(g.map(h => `<a href="${h.path}">${esc(h.nombre)}</a>`))}</li>`; }).join('')}</ol></section>` : '';
  return [ciudades, cambia, vecinas, fechas].filter(Boolean).join('\n');
}
for (const l of LUGARES) {
  const an = l.an; const p = l.parent;
  const nNac = an.festivos.filter(x => x.fest.tipo === 'N').length;
  const nAut = an.festivos.filter(x => x.fest.tipo === 'A').length;
  const propios = l.kind === 'ccaa' ? [] : an.festivos.filter(x => l.propios.includes(x.md));
  let entrada;
  if (l.kind === 'ccaa' && l.code === 'CAN') entrada = `En ${YEAR} hay 11 festivos comunes a todas las islas Canarias y uno más propio de cada isla. De los 11 comunes, ${an.entreSemana} caen entre semana y ${an.enSabado} en sábado. A ellos se suman las 2 fiestas locales de cada municipio.`;
  else if (l.kind === 'ccaa') entrada = `En ${YEAR} hay ${l.fm.size} festivos ${l.en}: ${nNac} nacionales y ${plural(nAut, 'autonómico', 'autonómicos')}. ${an.entreSemana} caen entre semana y ${an.enSabado} en sábado. A ellos se suman las 2 fiestas locales de cada municipio.`;
  else if (l.kind === 'muni') entrada = `${l.nombre}${l.grupo && l.grupo !== l.nombre ? (l.rotulo === 'comarca' ? `, en la comarca ${esc(l.grupoDe)},` : `, en la provincia de ${esc(l.grupo)},`) : ''} tiene 14 festivos en ${YEAR}: los 12 ${(l.base || p).de} y 2 fiestas locales, ${lista(propios.map(x => x.fest.sinNombre ? `el ${largo(x.i)}` : `${esc(x.fest.nombre)} (${largo(x.i)})`))}. ${an.entreSemana} de los 14 caen entre semana.${l.nucleos.length ? ' ' + l.nucleos.map((n, k) => `${k ? 'en' : 'En'} ${esc(n.nombre)}${k ? ',' : ', las fiestas locales son'} el ${n.fechas.map(md => largo(IDX.get(md))).join(' y el ')}`).join('; ') + '.' : ''}`;
  else if (l.tipo === 'isla') entrada = `${l.nombre} tiene 12 festivos en ${YEAR}: los 11 comunes a toda Canarias y la fiesta insular, ${esc(propios[0].fest.nombre)}, el ${largo(propios[0].i)}. A ellos se suman las 2 fiestas locales de cada municipio.`;
  else entrada = `El ${l.nombre} tiene 12 festivos en ${YEAR}. Son los de Cataluña con un cambio: el Lunes de Pascua (29 de marzo) se sustituye por la ${esc(propios[0].fest.nombre)}, el ${largo(propios[0].i)}. A ellos se suman las 2 fiestas locales de cada municipio.`;

  // Enlaces relacionados: las islas y territorios siempre; de los municipios, solo los 8 siguientes por orden (el resto está en la tabla de su comunidad)
  const hermanos = l.kind === 'ccaa' ? l.hijos : p.hijos;
  const zonasRel = hermanos.filter(h => h.kind === 'zona' && h !== l);
  const munisP = hermanos.filter(h => h.kind === 'muni');
  let munisRel = [];
  // De los municipios: los 5 más grandes de su provincia (o comunidad) y los 3 siguientes por orden, para que todos reciban enlaces.
  if (l.kind === 'muni') { const z = POR_ZONA.get(zonaDe(l)), k = z.indexOf(l); munisRel = z.filter(x => x !== l && ES_GRANDE.has(x)).sort(antesGrandes).slice(0, 5); for (let j = 1; j < z.length && munisRel.length < 8; j++) { const x = z[(k + j) % z.length]; if (!munisRel.includes(x)) munisRel.push(x); } }
  const otros = zonasRel.concat(munisRel);
  const pvDe = provDe(l);
  const provPag = pvDe && gruposProvTodos().some(x => x.nombre === pvDe) ? `<p><a href="${rutaProv(pvDe)}">Fiestas locales ${YEAR} de todos los municipios de la provincia de ${esc(pvDe)}</a></p>` : '';
  const todosMunis = (l.kind === 'muni' && munisP.length > munisRel.length + 1 ? `<p><a href="${p.path}#locales">Ver los ${munisP.length} municipios ${p.de} con sus fiestas locales</a></p>` : '') + provPag;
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
    const compacto = munis.length > 400;
    const conPagina = new Set(gruposProvTodos().map(x => x.nombre));
    const fechasCortas = h => h.an.festivos.filter(x => h.propios.includes(x.md)).map(x => `${DAYS[x.i].d} ${MESES[DAYS[x.i].m].slice(0, 3)}`).join(' y ');
    const provsCom = porComarca ? gruposProvTodos().filter(x => x.porComarca && x.parent === (l.kind === 'ccaa' ? l : p)).sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')) : [];
    const enlProvCom = provsCom.length ? `<p>Las fechas de cada municipio, en una tabla por provincia: ${lista(provsCom.map(x => `<a href="${rutaProv(x.nombre)}">${esc(x.nombre)}</a> (${x.lugares.length})`))}.</p>` : '';
    const bloqueProv = g => { const ms = munis.filter(h => h.grupo === g); const enl = !porComarca && conPagina.has(g) ? `<p class="prov-n">${plural(ms.length, 'municipio', 'municipios')}. <a href="${rutaProv(g)}">Fiestas locales de la provincia de ${esc(g)}</a>${compacto ? ', con las fechas de cada uno' : ''}.</p>` : ''; return `<h3 id="prov-${slugify(g)}">${porComarca ? '' : 'Provincia de '}${esc(g)}</h3>${enl}${compacto ? `<ul class="munis-l">${ms.map(h => `<li><a href="${h.path}">${esc(h.nombre)}</a> ${fechasCortas(h)}</li>`).join('')}</ul>` : tablaMunis(ms)}`; };
    const tablas = provs.length > 1 ? `${enlProvCom}<p>Por ${porComarca ? 'comarca' : 'provincia'}: ${lista(provs.map(g => `<a href="#prov-${slugify(g)}">${esc(g)}</a>`))}.</p>${provs.map(bloqueProv).join('')}` : tablaMunis(munis);
    locales = `<section id="locales"><h2>Fiestas locales ${l.en}</h2>
<p>Cada ayuntamiento fija 2 fiestas locales, que se publican en el boletín oficial de la comunidad o de la provincia. ${munis.length ? `De momento tenemos comprobado${munis.length > 1 ? 's' : ''} ${plural(munis.length, 'municipio', 'municipios')} ${l.de}. Pulsa en el tuyo para ver su calendario completo, con sus puentes y sus días laborables.` : 'No están en este calendario hasta que las comprobamos una a una en su boletín.'}</p>
${munis.length ? `${munis.length > 12 ? `<div class="filtra" data-filtra><label for="filtra-q">Busca tu municipio en la lista</label><input id="filtra-q" type="search" autocomplete="off" spellcheck="false" placeholder="Escribe el nombre"><p class="filtra-n" aria-live="polite"></p></div>` : ''}${tablas}<p class="nota">${[...new Map(munis.map(h => [h.fuente.url + h.fuente.texto, h.fuente])).values()].map(f => `Fuente de las fiestas locales: <a href="${f.url}" rel="noopener">${esc(f.texto)}</a>.`).join(' ')}${fuera.length ? ` Todavía no ${fuera.length > 1 ? 'están' : 'está'} ${lista(fuera.map(esc))}: allí las fiestas cambian según la parroquia o la localidad, el ayuntamiento todavía no las ha comunicado o alguna fecha del boletín necesita confirmación.` : ''}</p>` : `<p>Todavía no hemos añadido municipios ${l.de}.</p>`}</section>`;
  }
  const islas = l.kind === 'ccaa' && l.hijos.some(h => h.tipo === 'isla')
    ? `<section id="islas"><h2>La fiesta de cada isla</h2><div class="scroll"><table class="datos"><thead><tr><th scope="col">Isla</th><th scope="col">Fecha</th><th scope="col">Fiesta</th></tr></thead><tbody>${l.hijos.filter(h => h.tipo === 'isla').map(h => { const x = h.an.festivos.find(y => h.propios.includes(y.md)); return `<tr><td><a href="${h.path}">${esc(h.nombre)}</a></td><td class="nb">${cap(largo(x.i))}</td><td>${esc(x.fest.nombre)}</td></tr>`; }).join('')}</tbody></table></div></section>` : '';
  const aran = l.kind === 'ccaa' && l.code === 'CAT' ? `<p>En el <a href="${l.hijos.find(h => h.slug === 'valle-de-aran').path}">Valle de Arán</a> el Lunes de Pascua se sustituye por la Fiesta de Arán, el jueves 17 de junio.</p>` : '';

  const cuerpo = `<section class="portada">
<div class="ancho">
<h1>Calendario laboral ${YEAR} ${l.de}</h1>
<p class="entrada">${entrada}</p>
${fraseCatala(l, propios)}
<div class="cuenta"><div class="taco" id="taco" aria-hidden="true" title="Toca para verlo otra vez" hidden></div><p id="prox" class="prox" hidden></p></div>
${selector(l)}
</div>
</section>
<div class="ancho">
${planificador(celdaLugar(l))}
${leyenda(an.festivos.some(x => x.fest.tipo === 'L' || x.fest.tipo === 'I') ? `<li><span class="k f fl">1</span> Fiesta ${l.kind === 'muni' ? 'local' : 'insular'}</li>` : '')}
<p class="acciones"><button type="button" class="boton" data-imprimir>Imprimir el calendario</button>${l.kind === 'ccaa' ? ` <a class="boton boton-2" href="${pdfDe(l)}" download>Descargar en PDF</a>` : ''} <a class="boton boton-2" href="/ics/festivos-${YEAR}-${l.id}.ics" download>Añadir los festivos a mi calendario (.ics)</a></p>
${(e => e ? `<p class="aviso-esc">¿Hay niños en casa? Mira el <a href="${e[0]}">calendario escolar 2026-2027 ${esc(e[1])}</a>: vacaciones de Navidad, Semana Santa y días sin clase.</p>` : '')(enlaceEscolar(l))}

<section id="festivos">
<h2>Festivos de ${YEAR} ${l.en}</h2>
${tablaFestivos(l)}
${aran}
</section>
${l.kind === 'muni' ? coincidencias(l) : ''}${l.kind === 'ccaa' ? propioCcaa(l) : ''}
${islas}
<section id="puentes">
<h2>Puentes de ${YEAR} ${l.en}</h2>
<p>Un puente es un día laborable que queda entre un festivo y el fin de semana. Pidiendo ese día encadenas varios de descanso.${l.kind === 'muni' ? '' : ' Las fiestas locales de tu municipio pueden crear alguno más.'}</p>
${bloquePuentes(l)}
${(pl => `<h3>Si tienes 5 días de vacaciones</h3>
<p>Bien colocados, 5 días de vacaciones ${l.en} dan <strong>${pl.total} días de descanso</strong> en ${plural(pl.es.length, 'escapada', 'escapadas')}: ${lista(pl.es.map(tramoTxt))}.${l.kind === 'muni' ? '' : ' Con las fiestas locales de tu municipio el plan puede cambiar.'}</p>
<p class="acciones"><a class="boton" href="${RUTA_PLAN}?l=${l.id}">Planifica tus vacaciones ${l.en}</a></p>`)(planDe(l, 5))}
</section>

<section id="laborables">
<h2>Días laborables de ${YEAR} ${l.en}</h2>
<p>De lunes a viernes, sin contar festivos, ${YEAR} tiene <strong>${an.labTotal} días laborables</strong> ${l.en}${l.kind === 'muni' ? '' : l.code === 'CAN' ? ', antes de restar la fiesta de cada isla y las 2 fiestas locales' : `, antes de restar las 2 fiestas locales (${an.labTotal - 2} si las dos caen entre semana)`}. Si en tu empresa se trabaja los sábados, usa la <a href="/dias-laborables-${YEAR}/#calculadora">calculadora de días laborables</a>. Para los plazos de un trámite con la Administración, mira los <a href="/dias-inhabiles-${YEAR}/${(l.kind === 'ccaa' ? l : (function up(x) { return x.kind === 'ccaa' ? x : up(x.parent); })(l)).slug}/">días inhábiles ${YEAR} ${esc((l.kind === 'ccaa' ? l : (function up(x) { return x.kind === 'ccaa' ? x : up(x.parent); })(l)).en)}</a>.</p>
${tablaLaborables(l)}
</section>
${locales}
<section id="preguntas">
<h2>Preguntas frecuentes</h2>
${siNo(l, '03-25', `¿Es festivo el Jueves Santo de ${YEAR} ${l.en}?`, true)}
${siNo(l, '03-29', `¿Es festivo el Lunes de Pascua de ${YEAR} ${l.en}?`, true)}
${siNo(l, '03-19', `¿Es festivo San José ${l.en} en ${YEAR}?`, true)}
${siNo(l, '08-16', `¿Es festivo el lunes 16 de agosto de ${YEAR} ${l.en}?`, false)}
<div class="pr"><h3>¿Qué pasa con el 1 de mayo y el 25 de diciembre, que caen en sábado?</h3><p>Siguen siendo festivos ese sábado y no pasan a otro día: solo se traslada al lunes el descanso de las fiestas que caen en domingo. Si te corresponde otro día de descanso a cambio depende de tu convenio: lo explicamos en <a href="${RUTA_FINDE}">festivos en sábado o domingo</a>.</p></div>
</section>
${otros.length ? `<section><h2>${l.kind === 'ccaa' ? (l.code === 'CAN' ? 'Calendario de cada isla' : 'Otros calendarios ' + l.de) : `Otros calendarios ${p.de}`}</h2><ul class="enl">${(l.kind === 'ccaa' ? [] : [p]).concat(otros).map(h => `<li><a href="${h.path}">Calendario laboral ${YEAR} ${h.de}</a></li>`).join('')}</ul>${todosMunis}</section>` : (l.kind !== 'ccaa' ? `<section><h2>Otros calendarios</h2><ul class="enl"><li><a href="${p.path}">Calendario laboral ${YEAR} ${p.de}</a></li></ul></section>` : '')}
<p class="nota">Fuente: <a href="${FUENTE_BOE.url}" rel="noopener">${esc(FUENTE_BOE.texto)}</a>.${fuenteLocal} Datos comprobados el ${comprobadoTxt(l.comprobado || COMPROBADO)}.</p>
</div>
${fxJson(l)}`;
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
  { slug: 'semana-santa', core: '03-26', max: 5, corto: 'Semana Santa', h1: `Semana Santa ${YEAR}`, fiesta: 'el Viernes Santo', cae: `En ${YEAR} el Domingo de Resurrección es el 28 de marzo: el Jueves Santo cae el 25 y el Viernes Santo el 26.` },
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
const INI = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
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
const rindeTxt = o => o.k ? `<span class="rinde"><b>${o.k}</b> ${o.k === 1 ? 'pedido' : 'pedidos'} <i aria-hidden="true">→</i> <b>${o.len}</b> libres</span>` : `<span class="rinde"><b>0</b> pedidos <i aria-hidden="true">→</i> <b>${o.len}</b> libres</span>`;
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
  const fila = g => `<tr><td>${cap(listaDias(g.p.pedir).replace(/^el /, ''))}</td><td>${cap(rango(g.p.a, g.p.b))}</td><td class="c">${g.p.len}</td><td>${esc(donde(g.codes))}</td></tr>`;
  const tabla = fs_ => `<div class="scroll"><table class="datos"><thead><tr><th scope="col">Día que hay que pedir</th><th scope="col">Descanso</th><th scope="col">Días</th><th scope="col">Dónde</th></tr></thead><tbody>${fs_.map(fila).join('\n')}</tbody></table></div>`;
  const extra = LUGARES.filter(l => l.kind === 'zona').map(l => {
    const base = new Set((l.base || l.parent).an.planes.map(p => p.pedir.join('-') + '|' + p.a + '|' + p.b));
    const nuevos = l.an.planes.filter(p => !base.has(p.pedir.join('-') + '|' + p.a + '|' + p.b));
    return nuevos.length ? `<li><a href="${l.path}">${esc(l.nombre)}</a>: ${nuevos.map(p => `pidiendo ${listaDias(p.pedir)}, ${p.len} días (${rango(p.a, p.b)})`).join('; ')}.</li>` : '';
  }).join('');
  const largosG = new Map();
  for (const l of CCAAS) for (const r of l.an.largos) { const k = r.a + '|' + r.b; if (!largosG.has(k)) largosG.set(k, { r, codes: [] }); largosG.get(k).codes.push(l.code); }
  const unDia = filas.filter(g => g.p.k === 1);
  const mejor = unDia.slice().sort((x, y) => y.p.len - x.p.len || x.p.pedir[0] - y.p.pedir[0])[0];
  const consejos = mejor ? `<section><h2>Cómo aprovechar los puentes de ${YEAR}</h2>
<p>En ${YEAR} hay ${plural(unDia.length, 'combinación', 'combinaciones')} en las que basta pedir un solo día para unir un festivo con el fin de semana. La más larga da ${mejor.p.len} días seguidos de descanso (${rango(mejor.p.a, mejor.p.b)}) y vale en ${esc(donde(mejor.codes))}.</p>
<p>Antes de pedir el día, mira tres cosas: las dos fiestas locales de tu municipio, que pueden crear un puente más; el calendario laboral de tu empresa, y tu convenio colectivo, que a veces da libres días como el 24 y el 31 de diciembre.</p>
<p>Las vacaciones se fijan de común acuerdo con la empresa, y tienes derecho a conocer las fechas al menos dos meses antes de empezar a disfrutarlas (<a href="https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430#a38" rel="noopener">artículo 38 del Estatuto de los Trabajadores</a>). Por eso conviene pedir pronto los puentes de primavera y de verano.</p>
<p>Si trabajas a turnos o los fines de semana, estos puentes no te sirven tal cual: están calculados para una jornada de lunes a viernes. Para probar tus propias fechas, usa el <a href="${RUTA_PLAN}">planificador de vacaciones</a>.</p></section>` : '';
  const cuerpo = `<section class="portada"><div class="ancho">
<h1>Puentes de ${YEAR}</h1>
<p class="entrada">Qué día pedir para encadenar descansos en ${YEAR}, comunidad por comunidad. Calculado con los festivos nacionales y autonómicos del BOE, sin las fiestas locales.</p>
</div></section>
<div class="ancho">
<section><h2>Los puentes grandes de ${YEAR}, uno a uno</h2>
<ul class="momentos">${MOMENTOS.map(mo => `<li><a href="${mo.ruta}"><span class="mo-n">${esc(mo.corto)}</span><span class="mo-d">Hasta <b>${mo.tope.len}</b> días seguidos pidiendo ${plural(mo.tope.k, 'día', 'días')}</span></a></li>`).join('')}</ul>
<p>Cada página dice qué días pedir en cada comunidad según cuántos días de vacaciones quieras gastar.</p></section>
<section><h2>Puentes pidiendo un solo día</h2>
<p>Un día laborable entre un festivo y el fin de semana, o entre dos festivos.</p>
${tabla(filas.filter(g => g.p.k === 1))}</section>
<section><h2>Con dos o tres días de vacaciones</h2>
<p>Semanas en las que pidiendo dos o tres días seguidos de trabajo se juntan seis días libres o más.</p>
${tabla(filas.filter(g => g.p.k > 1))}</section>
${extra ? `<section><h2>Puentes propios de las islas y del Valle de Arán</h2><ul class="enl enl-t">${extra}</ul><p>Las fiestas locales crean más puentes en cada municipio. Están en la página de cada uno: elige tu comunidad y busca tu municipio en su lista.</p></section>` : ''}
<section><h2>Fines de semana largos sin pedir nada</h2>
<div class="scroll"><table class="datos"><thead><tr><th scope="col">Descanso</th><th scope="col">Días</th><th scope="col">Dónde</th></tr></thead><tbody>
${[...largosG.values()].sort((x, y) => x.r.a - y.r.a).map(g => `<tr><td>${cap(rango(g.r.a, g.r.b))}</td><td class="c">${g.r.len}</td><td>${esc(donde(g.codes))}</td></tr>`).join('\n')}
</tbody></table></div></section>
${consejos}
<p class="nota">Fuente: <a href="${FUENTE_BOE.url}" rel="noopener">${esc(FUENTE_BOE.texto)}</a>. Los puentes se calculan para una jornada de lunes a viernes.</p>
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
  const fecha = x => `<span class="fl-l">${cap(largo(x.i))}</span>${x.fest.sinNombre ? '' : `<span class="fl-n">, ${esc(x.fest.nombre)}</span>`}`;
  const tabla = ms => `<div class="scroll"><table class="datos locales"><thead><tr><th scope="col">Municipio</th><th scope="col">Primera fiesta local</th><th scope="col">Segunda fiesta local</th></tr></thead><tbody>${ms.map(h => `<tr><td><a href="${h.path}">${esc(h.nombre)}</a>${h.rotulo === 'comarca' && h.grupo ? `<span class="com"> (${esc(h.grupo)})</span>` : ''}</td>${flDe(h).map(x => `<td>${fecha(x)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;
  const filtro = `<div class="filtra" data-filtra><label for="filtra-q">Busca tu municipio</label><input id="filtra-q" type="search" autocomplete="off" spellcheck="false" placeholder="Escribe el nombre"><p class="filtra-n" aria-live="polite"></p></div>`;
  const listaRep = rs => `<ol class="rep">${rs.map(e => `<li><b>${cap(largo(e.i))}</b>${e.nombre ? ` (${esc(e.nombre)})` : ''}: fiesta local en ${plural(e.n, 'municipio', 'municipios')}</li>`).join('')}</ol>`;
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
<p class="entrada">Las dos fiestas locales de ${YEAR} de ${plural(munis.length, 'municipio', 'municipios')} de la provincia de ${esc(pr.nombre)}, tal como las publica el boletín oficial. Busca el tuyo en la tabla${pr.porComarca ? ' (entre paréntesis, su comarca)' : ''}.</p>
</div></section>
<div class="ancho">
<section><h2>Las fechas que más se repiten</h2>
<p>En la provincia de ${esc(pr.nombre)} la fiesta local más repetida es el ${largo(rs[0].i)}${rs[0].nombre ? `, ${esc(rs[0].nombre)}` : ''}: la celebran ${plural(rs[0].n, 'municipio', 'municipios')}. ${cap(MESES[mesTop[0][0]])} es el mes con más fiestas locales (${mesTop[0][1]} de ${total}), seguido de ${MESES[mesTop[1][0]]} (${mesTop[1][1]}).</p>
${listaRep(rs)}
<p>${plural(lv, 'municipio tiene', 'municipios tienen')} al menos una fiesta local en lunes o en viernes, así que allí hay un fin de semana largo sin pedir ningún día.</p></section>
<section id="locales"><h2>Fiestas locales de cada municipio</h2>
${munis.length > 12 ? filtro : ''}${tabla(munis)}
<p class="nota">${fuentes.map(f => `Fuente: <a href="${f.url}" rel="noopener">${esc(f.texto)}</a>.`).join(' ')}${pr.porComarca ? ` El boletín ordena los municipios por comarcas; la provincia de cada uno es la de la <a href="https://www.ine.es/daco/daco42/codmun/codmun00i.htm" rel="noopener">relación de municipios del INE</a>.` : ''}${fuera.length ? ` Faltan ${lista(fuera.map(esc))}: el ayuntamiento no las ha comunicado o alguna fecha del boletín necesita confirmación.` : ''} Pulsa en un municipio para ver su calendario laboral completo, con sus puentes y sus días laborables.</p></section>
<section><h2>Más calendarios</h2><ul class="enl">
<li><a href="${pr.parent.path}">Calendario laboral ${YEAR} ${pr.parent.de}</a></li>
${hermanas.map(o => `<li><a href="${rutaProv(o.nombre)}">Fiestas locales de la provincia de ${esc(o.nombre)}</a></li>`).join('')}
<li><a href="${RUTA_FL}">Fiestas locales ${YEAR} en toda España</a></li>
<li><a href="/puentes-${YEAR}/">Puentes de ${YEAR}</a></li></ul></section>
</div>`;
    const t1 = `Fiestas locales ${YEAR} en la provincia de ${pr.nombre}`;
    const d1 = `Las 2 fiestas locales de ${YEAR} de ${plural(munis.length, 'municipio', 'municipios')} de la provincia de ${pr.nombre}, del boletín oficial. La más repetida: ${corto(rs[0].i)}${rs[0].nombre ? ` (${rs[0].nombre})` : ''}.`;
    pagina({ ruta: pr.ruta, titulo: t1.length <= 62 ? t1 : `Fiestas locales ${YEAR}: provincia de ${pr.nombre}`, desc: d1.length <= 158 ? d1 : `Las 2 fiestas locales de ${YEAR} de ${plural(munis.length, 'municipio', 'municipios')} de la provincia de ${pr.nombre}, sacadas del boletín oficial.`, cuerpo, migas: [[`Fiestas locales ${YEAR}`, RUTA_FL], [`Provincia de ${pr.nombre}`, pr.ruta]] });
  }
  // portada de las fiestas locales
  const conPag = provs.filter(p => p.ruta);
  const todos = LUGARES.filter(l => l.kind === 'muni');
  const rsE = repetidas(todos, 10), lvE = puenteLV(todos);
  const sinProv = CCAAS.filter(c => c.hijos.some(h => h.kind === 'muni') && !conPag.some(p => p.parent === c));
  const cuerpo = `<section class="portada"><div class="ancho">
<h1>Fiestas locales ${YEAR}</h1>
<p class="entrada">Las dos fiestas locales de ${YEAR} de ${todos.length.toLocaleString('es-ES')} municipios de España, comprobadas una a una en el boletín oficial de cada provincia o comunidad.</p>
</div></section>
<div class="ancho">
<section><h2>Fiestas locales por provincia</h2>
${CCAAS.filter(c => conPag.some(p => p.parent === c)).map(c => `<h3>${esc(c.nombre)}</h3><ul class="enl">${conPag.filter(p => p.parent === c).map(p => `<li><a href="${p.ruta}">Provincia de ${esc(p.nombre)}</a> (${p.munis.length})</li>`).join('')}</ul>`).join('\n')}
${sinProv.length ? `<h3>Comunidades de una provincia y comarcas</h3><ul class="enl">${sinProv.map(c => `<li><a href="${c.path}#locales">${esc(c.nombre)}</a> (${c.hijos.filter(h => h.kind === 'muni').length})</li>`).join('')}</ul>` : ''}
<p>Todavía faltan algunos municipios cuyo ayuntamiento no ha comunicado sus fiestas o que tienen fechas distintas en cada pueblo: los añadimos en cuanto salen y los comprobamos en el boletín.</p></section>
<section><h2>Las fiestas locales más repetidas de España en ${YEAR}</h2>
${listaRep(rsE)}
<p>${plural(lvE, 'municipio tiene', 'municipios tienen')} al menos una fiesta local en lunes o en viernes en ${YEAR}: un fin de semana largo sin gastar vacaciones.</p></section>
<section><h2>Qué es una fiesta local</h2>
<p>En España hay como máximo 14 fiestas laborales al año, retribuidas y no recuperables, y dos de ellas son locales (<a href="https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430#a37" rel="noopener">artículo 37.2 del Estatuto de los Trabajadores</a>). Las propone el pleno de cada ayuntamiento, las aprueba la autoridad laboral de la comunidad autónoma y se publican en el boletín oficial de la comunidad o de la provincia.</p>
<p>Las fiestas locales valen para quien trabaja en ese municipio, aunque viva en otro. Por eso en una misma empresa puede haber centros con festivos distintos.</p></section>
<p class="nota">Fuente: los boletines oficiales de cada provincia y comunidad, citados en la página de cada provincia y de cada municipio.</p>
</div>`;
  pagina({ ruta: RUTA_FL, titulo: `Fiestas locales ${YEAR}: todas las provincias de España`, desc: `Las 2 fiestas locales de ${YEAR} de ${todos.length.toLocaleString('es-ES')} municipios de España, por provincias, sacadas del boletín oficial. Las fechas que más se repiten y qué es una fiesta local.`, cuerpo, migas: [[`Fiestas locales ${YEAR}`, RUTA_FL]] });
})();


// ---------- páginas de cada puente grande ----------
const sinEtiquetas = h => h.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>');
const faqLd = qs => ({ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: qs.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: sinEtiquetas(a) } })) });
const faqHtml = (qs, titulo) => `<section class="faq"><h2>${titulo || 'Preguntas frecuentes'}</h2>${qs.map(([q, a]) => `<h3>${esc(q)}</h3><p>${a}</p>`).join('')}</section>`;
function extraSemanaSanta(mo) {
  const fechas = [['03-21', 'Domingo de Ramos'], ['03-25', 'Jueves Santo'], ['03-26', 'Viernes Santo'], ['03-28', 'Domingo de Resurrección'], ['03-29', 'Lunes de Pascua']];
  const cols = [['03-19', 'San José'], ['03-25', 'Jueves Santo'], ['03-26', 'Viernes Santo'], ['03-29', 'Lunes de Pascua']];
  const con = md => CCAAS.filter(l => l.fm.has(md)).map(l => l.code);
  const sin = md => CCAAS.filter(l => !l.fm.has(md)).map(l => l.nombre);
  const fila = l => { const n = cols.filter(([md]) => l.fm.has(md)).length; return `<tr><td><a href="${l.path}">${esc(l.nombre)}</a></td>${cols.map(([md]) => l.fm.has(md) ? '<td><span class="si">Festivo</span></td>' : '<td><span class="no">Laborable</span></td>').join('')}<td class="c">${n}</td></tr>`; };
  const js = con('03-25'), vs = con('03-26'), lp = con('03-29'), sj = con('03-19');
  const r = mo.record;
  // municipios que tienen como fiesta local un día que en su comunidad es laborable
  const locales = md => LUGARES.filter(m => m.kind === 'muni' && m.propios.includes(md)).sort((a, b) => a.parent.nombre.localeCompare(b.parent.nombre, 'es') || a.nombre.localeCompare(b.nombre, 'es'));
  const ejemplos = (ms, n) => { const grandes = ['cataluna-terrassa', 'comunidad-valenciana-valencia', 'aragon-caspe', 'aragon-monzon', 'aragon-binefar']; const top = [...ms.filter(m => grandes.includes(m.id)), ...ms.filter(m => !grandes.includes(m.id))].slice(0, n); return lista(top.map(m => m.nombre)); };
  const jsLoc = locales('03-25'), lpLoc = locales('03-29');
  const listaLoc = ms => { const porCa = new Map(); for (const m of ms) { if (!porCa.has(m.parent)) porCa.set(m.parent, []); porCa.get(m.parent).push(m); } return [...porCa].map(([c, xs]) => `<p><strong>${esc(c.nombre)}</strong> (${xs.length}): ${xs.map(m => `<a href="${m.path}">${esc(m.nombre)}</a>`).join(', ')}.</p>`).join(''); };
  const qs = [
    [`¿Cuándo es la Semana Santa de ${YEAR}?`, `Va del domingo 21 de marzo, Domingo de Ramos, al domingo 28 de marzo, Domingo de Resurrección. El Jueves Santo es el 25 de marzo, el Viernes Santo el 26 y el Lunes de Pascua el 29.`],
    [`¿Es festivo el Jueves Santo en ${YEAR}?`, js.length === ALL.length ? 'Sí, en toda España.' : `Sí, en ${esc(donde(js).replace(/^Toda/, 'toda'))}. En ${esc(lista(sin('03-25')))} es un día laborable${jsLoc.length ? `, salvo en ${jsLoc.length} municipios que lo tienen como fiesta local, como ${esc(ejemplos(jsLoc, 3))}` : ''}.`],
    [`¿Es festivo el Viernes Santo?`, vs.length === ALL.length ? `Sí. El viernes 26 de marzo es festivo en toda España.` : `Es festivo en ${esc(donde(vs))}.`],
    [`¿Dónde es festivo el Lunes de Pascua de ${YEAR}?`, `El lunes 29 de marzo es festivo en ${esc(lista(lp.map(c => porCodigo.get(c).nombre)))}. En el resto de España es laborable, salvo en los municipios que lo tienen como fiesta local${lpLoc.length ? ` (${lpLoc.length} en nuestra lista, como ${esc(ejemplos(lpLoc, 3))})` : ''}.`],
    [`¿Por qué la Semana Santa cambia de fecha cada año?`, `Porque depende de la luna. El Domingo de Resurrección es el primer domingo después de la primera luna llena de la primavera, así que puede caer entre el 22 de marzo y el 25 de abril. En ${YEAR} cae pronto, el 28 de marzo.`],
    [`¿Cuántos días seguidos puedo descansar en Semana Santa de ${YEAR}?`, (() => {
      const porK = new Map(), menos = [];
      for (const g of mo.grupos) { const o = g.ops.find(z => z.len >= r.len); if (o) { if (!porK.has(o.k)) porK.set(o.k, []); porK.get(o.k).push(...g.ls); } else menos.push(...g.ls); }
      const partes = [...porK].sort((a, b) => a[0] - b[0]).map(([k, ls]) => `${ls.length > 8 ? 'en ' + donde(ls.map(l => l.code)).replace(/^Toda/, 'toda') : 'en ' + lista(ls.map(l => l.nombre))}, pidiendo ${plural(k, 'día', 'días')}`);
      const mx = menos.length ? ` En ${lista(menos.map(l => l.nombre))} el máximo es algo menor: ${menos.map(l => { const g = mo.grupos.find(z => z.ls.includes(l)), o = g.ops[g.ops.length - 1]; return `${o.len} días pidiendo ${o.k}`; }).filter((v, i, xs) => xs.indexOf(v) === i).join(' o ')}.` : '';
      return esc(`Hasta ${r.len} días seguidos: ${partes.join('; ')}.`) + esc(mx) + ' En la lista de abajo están los días que hay que pedir en cada comunidad.';
    })()],
  ];
  if (sj.length) qs.splice(4, 0, [`¿Se junta San José con la Semana Santa?`, `En ${YEAR} San José cae en viernes, el 19 de marzo, una semana antes del Viernes Santo. Es festivo en ${esc(lista(sj.map(c => porCodigo.get(c).nombre)))}. Allí, pidiendo los días de entre semana que quedan en medio, se pueden juntar los dos fines de semana y la Semana Santa.`]);
  const html = `<section><h2>Fechas de la Semana Santa de ${YEAR}</h2>
<ul class="fechas-ss">${fechas.map(([md, n]) => { const i = IDX.get(md); return `<li${['03-25', '03-26'].includes(md) ? ' class="fs-rojo"' : ''}><span class="fs-d">${DAYS[i].d}</span><span class="fs-m">${DIAS[DAYS[i].w]} · ${MESES[DAYS[i].m]}</span><span class="fs-n">${n}</span></li>`; }).join('')}</ul>
</section>
<section><h2>Qué días son festivos en cada comunidad</h2>
<p>El Viernes Santo es fiesta en toda España. El Jueves Santo y el Lunes de Pascua dependen de cada comunidad, y San José cae este año la semana anterior.</p>
<div class="scroll"><table class="datos ss"><thead><tr><th scope="col">Comunidad</th>${cols.map(([md, n]) => `<th scope="col">${n} <span class="ss-f">${DAYS[IDX.get(md)].d} mar</span></th>`).join('')}<th scope="col">Días de fiesta</th></tr></thead><tbody>${CCAAS.map(fila).join('')}</tbody></table></div>
</section>${jsLoc.length || lpLoc.length ? `
<section id="locales-ss"><h2>Municipios donde es fiesta local</h2>
<p>Algunos municipios toman como fiesta local un día de Semana Santa que en su comunidad es laborable. Estos son los que tenemos comprobados en los boletines oficiales.</p>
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
      return [...m.values()].sort((a, b) => a.i - b.i).map(z => `${cap(largo(z.i))} (${esc(z.n)}) es festivo en ${esc(donde(z.cs).replace(/^Toda/, 'toda'))}.`).join(' ');
    })();
    const resumen = g0.ls.length === CCAAS.length ? 'En toda España' : (g0.ls.length >= 13 ? `En ${donde(g0.ls.map(l => l.code)).replace(/^Toda/, 'toda')}` : `En ${lista(g0.ls.map(l => l.nombre))}`);
    const tarjeta = gr => {
      const ult = gr.ops[gr.ops.length - 1], l = gr.ls[0];
      if (!ult) return `<article class="mom-g">
<h3>${lista(gr.ls.map(z => `<a href="${z.path}">${esc(z.nombre)}</a>`))}</h3>
<p class="mom-no">${esc(mo.sinPuente || `No hay puente: ni pidiendo ${mo.max} días se alarga el descanso.`)}</p>
</article>`;
      const fest = []; for (let i = ult.a; i <= ult.b; i++) { const f = l.fm.get(DAYS[i].md); if (f) fest.push(`${largo(i)} (${esc(f.nombre)})`); }
      return `<article class="mom-g">
<h3>${gr.ls.length === CCAAS.length ? 'Toda España' : lista(gr.ls.map(z => `<a href="${z.path}">${esc(z.nombre)}</a>`))}</h3>
${regla(l, ult)}
<p class="mom-f">${fest.length ? `${fest.length === 1 ? 'Festivo' : 'Festivos'}: ${lista(fest)}.` : ''}</p>
<ol class="mom-op">${gr.ops.map(o => `<li>${rindeTxt(o)}<p>${o.k ? `<strong>Pide ${pedidosTxt(o.pedir)}.</strong> ` : '<strong>Sin pedir nada.</strong> '}Descansas ${rango(o.a, o.b)}.</p></li>`).join('')}</ol>
</article>`;
    };
    const otros = MOMENTOS.filter(z => z !== mo);
    const cuerpo = `<section class="portada portada-mo"><div class="ancho">
<h1>${esc(mo.h1)}</h1>
<p class="entrada">${cae} ${resumen}, pidiendo ${plural(t.k, 'día', 'días')} descansas ${plural(t.len, 'día', 'días')} seguidos, ${rango(t.a, t.b)}.</p>
${regla(g0.ls[0], t, true)}
<ul class="leyenda leyenda-o"><li><span class="k f">1</span> Festivo</li><li><span class="k p">1</span> Día que pides</li><li><span class="k w">1</span> Sábado y domingo</li></ul>
</div></section>
<div class="ancho">
${traslado ? `<p class="aviso-mo">${traslado}</p>` : ''}
${extra ? extra.html : ''}
<section><h2>Qué días pedir en cada comunidad</h2>
<p>Cada fila suma un día más de vacaciones. Solo aparece cuando ese día de más te da más descanso.</p>
<div class="mom-gs">${mo.grupos.map(tarjeta).join('\n')}</div>
</section>
${extra ? faqHtml(extra.qs) : ''}
<section class="mom-tu"><h2>¿Y en tu pueblo?</h2>
<p>Las fiestas locales cambian las cuentas: si tu municipio tiene fiesta esos días, el puente puede ser más largo. El planificador ya las tiene en cuenta en los municipios comprobados.</p>
<p class="acciones"><a class="boton" href="${RUTA_PLAN}">Abrir el planificador</a> <a class="boton boton-2" href="/puentes-${YEAR}/">Todos los puentes de ${YEAR}</a></p>
</section>
<nav class="mom-otros" aria-label="Otros puentes de ${YEAR}"><h2>Otros puentes de ${YEAR}</h2><ul class="momentos">${otros.map(z => `<li><a href="${z.ruta}"><span class="mo-n">${esc(z.corto)}</span><span class="mo-d">Hasta <b>${z.tope.len}</b> días pidiendo ${plural(z.tope.k, 'día', 'días')}</span></a></li>`).join('')}</ul></nav>
<p class="nota">Fuente: <a href="${FUENTE_BOE.url}" rel="noopener">${esc(FUENTE_BOE.texto)}</a>. Calculado para una jornada de lunes a viernes, con los festivos nacionales y autonómicos; sin fiestas locales ni insulares.</p>
</div>`;
    const titulo = mo.slug === 'semana-santa' ? `Semana Santa ${YEAR}: fechas, festivos y qué días pedir` : `${mo.h1}: qué días pedir en cada comunidad`;
    const desc = mo.slug === 'semana-santa'
      ? `La Semana Santa de ${YEAR} va del 21 al 28 de marzo. Qué días son festivos en cada comunidad (Jueves Santo, Viernes Santo y Lunes de Pascua) y qué días pedir para descansar hasta ${mo.record.len} días seguidos.`
      : `${cae} Qué días de vacaciones pedir en cada comunidad para alargar el puente: hasta ${t.len} días seguidos pidiendo ${plural(t.k, 'día', 'días')}.`;
    pagina({ ruta: mo.ruta, titulo, desc, cuerpo, clase: 'mom', migas: [[`Puentes ${YEAR}`, `/puentes-${YEAR}/`], [mo.corto, mo.ruta]], ldExtra: extra ? [faqLd(extra.qs)] : [] });
  }
})();

// ---------- calendario 2027 para imprimir (página y hojas para los PDF) ----------
// Hoja A4 apaisada para imprimir (local/pdfs.py la convierte en PDF; no se enlaza ni se indexa)
function hojaA4({ titulo, h1, sub, celda, fests, meses = MESES.map((_, m) => m), pie, css = '' }) {
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="robots" content="noindex"><title>${esc(titulo)}</title><style>
@page{size:A4 landscape;margin:8mm 10mm 7mm}
*{box-sizing:border-box}
body{margin:0;font-family:Inter,"DejaVu Sans",sans-serif;color:#1b2a41;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.cab{display:flex;align-items:flex-end;justify-content:space-between;border-bottom:2.5pt solid #1b2a41;padding-bottom:2.2mm;margin-bottom:3.5mm}
h1{font:800 24pt/1 "Inter Display",Inter,sans-serif;margin:0;letter-spacing:-.01em}
h1 span{color:#d7263d}
.sub{font-size:9.5pt;color:#4a5870;margin-top:1.2mm}
.marca{display:flex;align-items:center;gap:2mm;font:700 10pt/1 Inter,sans-serif}
.marca b{display:grid;place-items:center;width:6mm;height:6mm;background:#d7263d;color:#fff;font-size:8pt}
.marca small{display:block;font-weight:500;color:#4a5870;font-size:7.5pt;margin-top:.8mm}
.meses{display:grid;grid-template-columns:repeat(6,1fr);gap:6mm 5mm}
table{width:100%;border-collapse:collapse;table-layout:fixed;font-variant-numeric:tabular-nums}
caption{text-align:left;font:700 12.5pt/1 "Inter Display",Inter,sans-serif;padding:0 0 1.5mm;border-bottom:1.3pt solid #1b2a41;margin-bottom:.8mm}
th{font:600 6.8pt/1 Inter,sans-serif;color:#8793a6;padding:1.2mm 0 .8mm}
td{text-align:center;font:600 10pt/1 Inter,sans-serif;height:7.6mm;padding:0}
td.w,th.w{color:#8793a6}
td.f{background:#d7263d;color:#fff;box-shadow:inset 0 0 0 .5pt #fff}
td.f.fl{background:#fff;color:#a81528;box-shadow:inset 0 0 0 1.1pt #d7263d}
td.fp{background:#fde8eb;color:#a81528;box-shadow:inset 0 0 0 .8pt #d7263d}
abbr{text-decoration:none}
.fs{margin-top:5mm;column-count:3;column-gap:6mm;font-size:8pt;line-height:1.42;border-top:.6pt solid #d6dce6;padding-top:2.5mm}
.fs p{margin:0;break-inside:avoid}
.fs b{display:inline-block;min-width:23mm}
.pie{margin-top:3mm;font-size:7pt;color:#4a5870;display:flex;justify-content:space-between;gap:6mm}
${css}</style></head><body>
<div class="cab"><div><h1>${h1}</h1><div class="sub">${esc(sub)}</div></div><div class="marca"><b>1</b><div>${MARCA}<small>festivospuentes.com</small></div></div></div>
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
  const entrada = `${YEAR} empieza en ${DIAS[ini.w]} y acaba en ${DIAS[fin.w]}, ${bis ? 'es bisiesto' : 'no es bisiesto'} y tiene ${N_DIAS} días: ${DAYS.filter(x => x.w >= 1 && x.w <= 5).length} de lunes a viernes y ${DAYS.filter(x => x.w === 0 || x.w === 6).length} sábados y domingos. Aquí lo tienes con los festivos, para verlo o descargarlo en PDF.`;
  const cuerpo = `<section class="portada"><div class="ancho">
<h1>Calendario ${YEAR}</h1>
<p class="entrada">${entrada}</p>
<p class="acciones"><a class="boton boton-pdf" href="${pdfDe(null)}" download>Descargar el calendario ${YEAR} en PDF</a></p>
</div></section>
<div class="ancho">
${planificador(celdaEsp)}
${leyenda('<li><span class="k fp">1</span> Festivo solo en algunas comunidades</li>').replace('<li><span class="k p">1</span> Día para pedir y hacer puente</li>', '')}
<section id="pdf"><h2>Calendario ${YEAR} en PDF de cada comunidad</h2>
<p>Una hoja A4 apaisada con los 12 meses y los festivos nacionales y autonómicos de cada comunidad, lista para imprimir. Las fiestas locales de tu municipio están en su página.</p>
<ul class="pdfs"><li><a href="${pdfDe(null)}" download>Toda España</a></li>${CCAAS.map(l => `<li><a href="${pdfDe(l)}" download>${esc(l.nombre)}</a></li>`).join('')}</ul>
</section>
<section><h2>Semanas de ${YEAR}</h2>
<p>${YEAR} tiene ${semanas} semanas. La semana 1 empieza el ${largo(sem1.i)}, porque las semanas se cuentan de lunes a domingo y la primera es la que tiene el primer jueves del año. Los días anteriores, del ${corto(0)} al ${corto(sem1.i - 1)}, son de la última semana de ${YEAR - 1}.</p>
</section>
<section><h2>Festivos de ${YEAR} en toda España</h2>
<div class="scroll"><table class="datos"><thead><tr><th scope="col">Fecha</th><th scope="col">Fiesta</th></tr></thead><tbody>
${[...comunes].map(([md, n]) => { const i = IDX.get(md); return `<tr><td><time datetime="${iso(i)}">${cap(largo(i))}</time></td><td>${esc(n)}</td></tr>`; }).join('\n')}
</tbody></table></div>
<p>Cada comunidad suma sus propios festivos, y cada municipio dos fiestas locales. Míralos en el <a href="/">calendario laboral ${YEAR}</a> de tu comunidad o mes a mes en <a href="/festivos-${YEAR}/">festivos de ${YEAR}</a>.</p>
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
  const filas = [...porDia].sort((a, b) => (a[0] < b[0] ? -1 : 1)).map(([md, m]) => { const i = IDX.get(md); return `<tr><td class="nb"><time datetime="${iso(i)}">${cap(largo(i))}</time></td><td>${[...m].map(([n, ls]) => `${esc(n)}: ${esc(dondeL(ls))}`).join('<br>')}</td></tr>`; }).join('\n');
  const cuerpo = `<section class="portada"><div class="ancho">
<h1>¿Es festivo hoy?</h1>
<p class="entrada">Mira si hoy o mañana es fiesta en tu comunidad o en tu municipio, y cuándo es el próximo festivo. Con los festivos nacionales y autonómicos del BOE y las fiestas locales de los municipios que ya hemos comprobado.</p>
<div class="cuenta"><div class="taco" id="taco" aria-hidden="true" title="Toca para verlo otra vez" hidden></div><p id="prox" class="prox" hidden></p></div>
</div></section>
<div class="ancho">
<section class="hoy" data-hoy data-src="${RUTA_DATOS}">
<h2 id="hoy-t">Hoy</h2>
<div id="hoy-res" aria-live="polite"><noscript><p>Esta página necesita JavaScript para saber qué día es hoy. Mientras tanto, abajo están todos los festivos de ${YEAR} día a día.</p></noscript></div>
<div class="hoy-lugar"><p class="mi-t">¿Y en tu municipio?</p>${busca('hoy', 'Escribe tu municipio o tu comunidad')}<div id="hoy-mio" aria-live="polite"></div></div>
</section>
<section><h2>Festivos de ${YEAR} día a día</h2>
<p>Los festivos nacionales, autonómicos e insulares de ${YEAR}. A estos se suman las dos fiestas locales de cada municipio, que están en su página.</p>
<div class="scroll"><table class="datos"><thead><tr><th scope="col">Fecha</th><th scope="col">Fiesta y dónde</th></tr></thead><tbody>
${filas}
</tbody></table></div>
</section>
${faqHtml([
    ['¿Cómo sé si hoy es festivo en mi trabajo?', `Si hoy es festivo nacional o de tu comunidad, lo es para casi todas las empresas. Las fiestas locales dependen del municipio donde está tu centro de trabajo, no de donde vives. Tu convenio o tu empresa pueden tener días distintos, así que en caso de duda pregunta en tu empresa.`],
    ['¿Qué pasa si un festivo cae en domingo?', `Cada comunidad decide si lo pasa al lunes. En ${YEAR}, el 15 de agosto cae en domingo: ${esc(lista(CCAAS.filter(l => l.fm.has('08-16')).map(l => l.nombre)))} lo pasan al lunes 16.`],
    ['¿Abren las tiendas en festivo?', 'Depende de cada comunidad y municipio, que fijan los domingos y festivos de apertura del comercio. Los supermercados suelen cerrar en las fiestas nacionales más señaladas, como el 1 de enero o el 25 de diciembre.'],
  ])}
<p class="nota">Fuente: <a href="${FUENTE_BOE.url}" rel="noopener">${esc(FUENTE_BOE.texto)}</a> y los boletines de cada comunidad (en <a href="/fuentes/">fuentes y método</a>).</p>
</div>
${FX_NAC}`;
  pagina({ ruta: RUTA_HOY, titulo: '¿Es festivo hoy? Mira si hoy o mañana es fiesta en tu comunidad', desc: `Comprueba si hoy o mañana es festivo en tu comunidad y en tu municipio, y cuándo es el próximo festivo. Con todos los festivos de ${YEAR} día a día.`, cuerpo, migas: [['¿Es festivo hoy?', RUTA_HOY]], ldExtra: [faqLd([['¿Cómo sé si hoy es festivo en mi trabajo?', 'Si hoy es festivo nacional o de tu comunidad, lo es para casi todas las empresas. Las fiestas locales dependen del municipio donde está tu centro de trabajo.']])] });
})();

(function carnaval() {
  const P = pascua, lun = P - 48, mar = P - 47, mie = P - 46, jue = P - 52, dom = P - 49;
  const esCarnaval = n => /carnaval|entroido|entroiro|antroxu|carnestoltes|piñata|martes de/i.test(n) && /carnaval|entroido|entroiro|antroxu|carnestoltes/i.test(n);
  const con = MUNIS_ALL.map(l => ({ l, ds: l.propios.filter(md => !l.fm.get(md).sinNombre && esCarnaval(l.fm.get(md).nombre)) })).filter(x => x.ds.length);
  const sinNombre9 = MUNIS_ALL.filter(l => l.propios.some(md => md === DAYS[mar].md && l.fm.get(md).sinNombre));
  const porCom = new Map(); for (const x of con) { const c = x.l.parent; if (!porCom.has(c)) porCom.set(c, []); porCom.get(c).push(x); }
  const fechas = [[jue, 'Jueves Lardero'], [dom, 'Domingo de Carnaval'], [lun, 'Lunes de Carnaval'], [mar, 'Martes de Carnaval'], [mie, 'Miércoles de Ceniza']];
  const n9 = con.filter(x => x.ds.includes(DAYS[mar].md)).length;
  const cuerpo = `<section class="portada"><div class="ancho">
<h1>Carnaval ${YEAR}</h1>
<p class="entrada">En ${YEAR} el martes de Carnaval es el ${corto(mar)} y el Miércoles de Ceniza, el ${corto(mie)}. El Carnaval no es fiesta nacional ni autonómica, pero ${con.length} municipios de los que ya hemos comprobado lo tienen como fiesta local.</p>
</div></section>
<div class="ancho">
<section><h2>Fechas del Carnaval de ${YEAR}</h2>
<ul class="fechas-ss">${fechas.map(([i, n]) => `<li${i === mar ? ' class="fs-rojo"' : ''}><span class="fs-d">${DAYS[i].d}</span><span class="fs-m">${DIAS[DAYS[i].w]} · ${MESES[DAYS[i].m]}</span><span class="fs-n">${n}</span></li>`).join('')}</ul>
<p>El Carnaval acaba el martes anterior al Miércoles de Ceniza, que es 46 días antes del Domingo de Resurrección. Como en ${YEAR} la Pascua cae pronto, el ${corto(P)}, el Carnaval también llega pronto.</p>
</section>
<section><h2>Dónde es festivo el Carnaval en ${YEAR}</h2>
<p>Municipios con alguna fiesta local de Carnaval en ${YEAR} (${n9} de ellos el martes ${DAYS[mar].d} de febrero). Pulsa en el tuyo para ver su calendario completo.</p>
${[...porCom].sort((a, b) => b[1].length - a[1].length).map(([c, xs]) => `<h3>${esc(c.nombre)} <span class="cuantos">${plural(xs.length, 'municipio', 'municipios')}</span></h3>
<ul class="carn">${xs.sort((a, b) => a.l.nombre.localeCompare(b.l.nombre, 'es')).map(x => `<li><a href="${x.l.path}">${esc(x.l.nombre)}</a> <span>${x.ds.map(md => { const i = IDX.get(md); return `${DIAS[DAYS[i].w]} ${DAYS[i].d} ${MESES[DAYS[i].m].slice(0, 3)}`; }).join(' y ')}</span></li>`).join('')}</ul>`).join('\n')}
${sinNombre9.length ? `<p>Además, ${plural(sinNombre9.length, 'municipio tiene', 'municipios tienen')} fiesta local el martes ${DAYS[mar].d} de febrero sin que el boletín diga de qué fiesta se trata: ${lista(sinNombre9.map(l => `<a href="${l.path}">${esc(l.nombre)}</a>`))}.</p>` : ''}
</section>
<section><h2>¿Hay clase en Carnaval?</h2>
<p>Depende de la comunidad: en Galicia, Asturias, Castilla y León, Extremadura y Cantabria los colegios cierran algún día de febrero, y en Málaga hay una Semana Blanca entera. Lo tienes todo en <a href="${RUTA_BLANCA}">Semana Blanca ${YEAR} y días sin clase de febrero</a>.</p>
</section>
<section><h2>El puente de Carnaval</h2>
<p>Si en tu municipio es festivo el martes ${DAYS[mar].d} de febrero, pidiendo el lunes ${DAYS[lun].d} descansas 4 días seguidos, ${rango(mar - 3, mar)}. Si también tienes libre el miércoles, pidiendo además el jueves y el viernes juntas 9 días, ${rango(mar - 3, mar + 5)}.</p>
<p class="acciones"><a class="boton" href="${RUTA_PLAN}">Planificar mis vacaciones</a></p>
</section>
${faqHtml([
    [`¿Cuándo es el Carnaval de ${YEAR}?`, `El martes de Carnaval de ${YEAR} es el ${largo(mar)}. Los días grandes suelen ser el fin de semana anterior y el lunes y martes de Carnaval, del ${DAYS[jue].d} al ${DAYS[mar].d} de febrero. El Miércoles de Ceniza, ${corto(mie)}, empieza la Cuaresma. Cada ciudad fija las fechas de sus fiestas y desfiles.`],
    [`¿Es festivo el martes de Carnaval?`, `No en toda España. Es fiesta local en los municipios que lo eligen como una de sus dos fiestas locales: en ${YEAR}, ${n9} de los municipios que tenemos comprobados, sobre todo en Galicia, Canarias y Asturias.`],
    ['¿Por qué el Carnaval cambia de fecha cada año?', 'Porque depende de la Semana Santa: el Carnaval termina justo antes del Miércoles de Ceniza, 46 días antes del Domingo de Resurrección, y la Pascua cambia cada año según la luna.'],
  ])}
<p class="nota">Fuente: los boletines oficiales de cada comunidad con las fiestas locales de ${YEAR} (en <a href="/fuentes/">fuentes y método</a>). Solo están los municipios que ya hemos añadido; faltan los que no han comunicado sus fiestas o tienen fechas distintas en cada pueblo.</p>
</div>`;
  pagina({ ruta: RUTA_CARNAVAL, titulo: `Carnaval ${YEAR}: fechas y dónde es festivo`, desc: `En ${YEAR} el martes de Carnaval es el ${corto(mar)}. Las fechas del Carnaval de ${YEAR} y los ${con.length} municipios donde es fiesta local, con su puente.`, cuerpo, migas: [[`Carnaval ${YEAR}`, RUTA_CARNAVAL]], ldExtra: [faqLd([[`¿Cuándo es el Carnaval de ${YEAR}?`, `El martes de Carnaval de ${YEAR} es el ${largo(mar)} y el Miércoles de Ceniza, el ${largo(mie)}.`]])] });
})();

// ---------- un festivo suelto: dónde es fiesta (comunidades y municipios), con su puente ----------
const DIAS_SUELTOS = [
  { ruta: `/san-jose-${YEAR}/`, md: '03-19', nombre: 'San José', corto: 'San José', intro: 'San José es fiesta en algunas comunidades y, en otras, en los municipios que lo eligen como fiesta local.' },
  { ruta: `/san-juan-${YEAR}/`, md: '06-24', nombre: 'San Juan', corto: 'San Juan', intro: 'San Juan es fiesta en toda Cataluña y, en el resto de España, solo en los municipios que lo eligen como fiesta local.' },
  { ruta: `/1-de-marzo-${YEAR}/`, md: '03-01', nombre: 'el 1 de marzo', corto: '1 de marzo', frase: `El 1 de marzo de ${YEAR} cae en lunes.`, intro: 'Es fiesta en Andalucía (Día de Andalucía) y en Baleares (Día de les Illes Balears).' },
  { ruta: `/23-de-abril-${YEAR}/`, md: '04-23', nombre: 'el 23 de abril', corto: '23 de abril', frase: `El 23 de abril de ${YEAR} cae en viernes.`, intro: 'Es fiesta en Aragón (San Jorge, Día de Aragón) y en Castilla y León (Fiesta de Castilla y León).' },
  { ruta: `/17-de-mayo-${YEAR}/`, md: '05-17', nombre: 'el 17 de mayo', corto: '17 de mayo', frase: `El 17 de mayo de ${YEAR} cae en lunes.`, intro: `Es el Día de las Letras Gallegas en Galicia y, en ${YEAR}, la Fiesta del Sacrificio en Ceuta y Melilla. En otras comunidades es fiesta local en muchos municipios, como Barcelona.` },
  { ruta: `/16-de-agosto-${YEAR}/`, md: '08-16', nombre: 'el 16 de agosto', corto: '16 de agosto', frase: `El 16 de agosto de ${YEAR} cae en lunes.`, intro: `En ${YEAR} el 15 de agosto, la Asunción, cae en domingo. Seis comunidades pasan la fiesta al lunes 16; en el resto, el 16 solo es festivo en los municipios que lo tienen como fiesta local.` },
  { ruta: `/corpus-christi-${YEAR}/`, md: '05-27', nombre: 'el Corpus Christi', corto: 'Corpus Christi', frase: `El Corpus Christi de ${YEAR} es el jueves 27 de mayo.`, intro: 'Es fiesta en Castilla-La Mancha y, en otras comunidades, en los municipios que lo tienen como fiesta local.' },
  { ruta: `/9-de-junio-${YEAR}/`, md: '06-09', nombre: 'el 9 de junio', corto: '9 de junio', frase: `El 9 de junio de ${YEAR} cae en miércoles.`, intro: 'Es el Día de la Región de Murcia y el Día de La Rioja.' },
  { ruta: `/8-de-septiembre-${YEAR}/`, md: '09-08', nombre: 'el 8 de septiembre', corto: '8 de septiembre', frase: `El 8 de septiembre de ${YEAR} cae en miércoles.`, intro: 'Es el Día de Asturias y el Día de Extremadura. En otras comunidades muchos municipios lo tienen como fiesta local.' },
  { ruta: `/11-de-octubre-${YEAR}/`, md: '10-11', nombre: 'el 11 de octubre', corto: '11 de octubre', frase: `El 11 de octubre de ${YEAR} cae en lunes.`, intro: 'Es fiesta en Extremadura, que pasa a este día la fiesta del 15 de agosto (en 2027 cae en domingo). Con el 12 de octubre, allí sale un puente de 4 días.' },
  { ruta: `/san-prudencio-${YEAR}/`, md: '04-28', nombre: 'San Prudencio', corto: 'San Prudencio', intro: 'San Prudencio, patrón de Álava, es fiesta local el 28 de abril en todos los municipios de Álava que tenemos comprobados y en algunos más de otras provincias.' },
  { ruta: `/7-de-octubre-${YEAR}/`, md: '10-07', nombre: 'el 7 de octubre', corto: '7 de octubre', frase: `El 7 de octubre de ${YEAR} cae en jueves.`, intro: `En ${YEAR} es fiesta en el País Vasco: el aniversario del primer Gobierno de Euskadi.` },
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
  const esRegional = reg.length === 1 ? `Es festivo <a href="${reg[0].path}">${esc(reg[0].en)}</a>, en toda la comunidad.` : reg.length ? `Es festivo en ${lista(reg.map(l => `<a href="${l.path}">${esc(l.nombre)}</a>`))}.` : `No es festivo en ninguna comunidad entera.`;
  const preguntas = [
    [`¿Es festivo ${D.nombre} en ${YEAR}?`, `${frase} ${sinEtiquetas(esRegional)}${munis.length ? (reg.length ? ` Además, es fiesta local en ${plural(munis.length, 'municipio', 'municipios')} de otras comunidades que tenemos comprobados.` : ` Es fiesta local en ${plural(munis.length, 'municipio', 'municipios')} de los que tenemos comprobados.`) : ''}`],
    [`¿Hay puente ${D.corto === '16 de agosto' ? 'el 16 de agosto' : 'en ' + D.corto} de ${YEAR}?`, puente],
    [`¿Dónde no es festivo?`, `En las comunidades que no aparecen arriba, ${D.nombre} es laborable, salvo en los municipios que lo tienen como fiesta local. Mira el calendario de tu municipio para salir de dudas.`],
  ];
  const cuerpo = `<section class="portada"><div class="ancho">
<h1>${esc(cap(D.corto))} ${YEAR}: dónde es festivo</h1>
<p class="entrada">${esc(frase)} ${esc(D.intro)}</p>
</div></section>
<div class="ancho">
<section><h2>Comunidades donde es festivo</h2>
<p>${esRegional}</p>
${zonas.length ? `<p>También en ${lista(zonas.map(z => `<a href="${z.path}">${esc(z.nombre)}</a>`))}.</p>` : ''}
<p>${puente}</p>
<p class="acciones"><a class="boton" href="${RUTA_PLAN}">Planificar mis vacaciones</a> <a class="boton boton-2" href="/puentes-${YEAR}/">Todos los puentes de ${YEAR}</a></p>
</section>
${munis.length ? `<section><h2>Municipios donde es fiesta local</h2>
<p>${munis.length === 1 ? 'Un municipio de los que tenemos comprobados en su boletín oficial tiene' : `${munis.length} municipios de los que tenemos comprobados en su boletín oficial tienen`} ${D.nombre} como una de sus dos fiestas locales.</p>
${[...porCom].sort((a, b) => b[1].length - a[1].length).map(([c, xs]) => `<h3>${esc(c.nombre)} <span class="cuantos">${plural(xs.length, 'municipio', 'municipios')}</span></h3>
<p>${xs.sort((a, b) => a.nombre.localeCompare(b.nombre, 'es')).map(m => `<a href="${m.path}">${esc(m.nombre)}</a>`).join(', ')}.</p>`).join('\n')}
</section>` : ''}
${faqHtml(preguntas)}
<p class="nota">Fuente: <a href="${FUENTE_BOE.url}" rel="noopener">${esc(FUENTE_BOE.texto)}</a> y los boletines oficiales con las fiestas locales de ${YEAR} (en <a href="/fuentes/">fuentes y método</a>). Faltan las fiestas locales de los municipios que aún no las han comunicado.</p>
</div>`;
  pagina({ ruta: D.ruta, titulo: `¿Es festivo ${D.nombre} en ${YEAR}? Dónde es fiesta`, desc: `${cap(D.nombre)} de ${YEAR} cae en ${DIAS[d.w]}. Comunidades donde es festivo${munis.length ? `, los ${munis.length} municipios donde es fiesta local` : ''} y cómo hacer puente.`, cuerpo, migas: [[`${cap(D.corto)} ${YEAR}`, D.ruta]], ldExtra: [faqLd(preguntas)] });
}

(function diasEntreFechas() {
  const ej = [[`${YEAR}-01-01`, `${YEAR}-12-31`], [`${YEAR}-03-22`, `${YEAR}-03-28`], [`${YEAR}-07-01`, `${YEAR}-08-31`]];
  const ejTxt = ([a, b]) => { const ia = IDX.get(a.slice(5)), ib = IDX.get(b.slice(5)); const n = ib - ia; let lv = 0; for (let i = ia; i <= ib; i++) if (DAYS[i].w >= 1 && DAYS[i].w <= 5) lv++; return `<li>Del ${largo(ia)} al ${largo(ib)}: ${n} días de diferencia (${n + 1} contando los dos), ${lv} de lunes a viernes.</li>`; };
  const cuerpo = `<section class="portada"><div class="ancho">
<h1>Días entre dos fechas</h1>
<p class="entrada">Cuenta los días que hay entre dos fechas: días naturales, semanas, días de lunes a viernes y fines de semana. Sirve para cualquier año.</p>
</div></section>
<div class="ancho">
<section class="calc-wrap"><h2>Calculadora</h2>
<form class="calc entre" data-entre>
<p><label for="e-ini">Desde</label><input type="date" id="e-ini" value="${HOY}"></p>
<p><label for="e-fin">Hasta</label><input type="date" id="e-fin" value="${YEAR}-12-31"></p>
<p class="chk"><input type="checkbox" id="e-ult" checked><label for="e-ult">Contar los dos días, el primero y el último</label></p>
<div class="res" id="e-out" aria-live="polite"><noscript><p>La calculadora necesita JavaScript.</p></noscript></div>
</form>
<p>Para restar también los festivos de tu comunidad o tu municipio, usa la <a href="/dias-laborables-${YEAR}/">calculadora de días laborables</a>.</p>
</section>
<section><h2>Algunos ejemplos de ${YEAR}</h2><ul>${ej.map(ejTxt).join('')}</ul></section>
${faqHtml([
    ['¿Se cuenta el primer día?', 'Depende de para qué. Para un plazo («de aquí a 30 días») se cuenta desde el día siguiente. Para unas vacaciones o una estancia se cuentan los dos días, el de llegada y el de salida. Con la casilla eliges una u otra forma.'],
    ['¿Cuántos días laborables hay entre dos fechas?', `La calculadora cuenta los días de lunes a viernes. Para quitar también los festivos de tu comunidad o tu municipio en ${YEAR}, usa la calculadora de días laborables.`],
  ])}
</div>`;
  pagina({ ruta: RUTA_ENTRE, titulo: 'Días entre dos fechas: calculadora de días naturales y de lunes a viernes', desc: 'Calcula cuántos días hay entre dos fechas: días naturales, semanas, días de lunes a viernes y fines de semana. Gratis y para cualquier año.', cuerpo, migas: [['Días entre dos fechas', RUTA_ENTRE]] });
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
<p class="entrada">Los días que faltan para Navidad, Reyes, Carnaval, Semana Santa, el verano y los puentes de ${YEAR}, contados desde hoy.</p>
<div class="cuenta"><div class="taco" id="taco" aria-hidden="true" title="Toca para verlo otra vez" hidden></div><p id="prox" class="prox" hidden></p></div>
</div></section>
<div class="ancho">
<ul class="faltas">${ev.map(([f, n, cu, h]) => `<li><span class="fa-n" data-falta="${f}">${faltan(f)}</span><span class="fa-u" data-falta-u="${f}">días</span><span class="fa-t">${h ? `<a href="${h}">${esc(n)}</a>` : esc(n)}</span><span class="fa-f">${esc(cu)}</span></li>`).join('')}</ul>
<p class="nota">El número de días se calcula con la fecha de tu móvil u ordenador. El 21 de junio es el día en que empieza el verano en ${YEAR}.</p>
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
    const extra = q => /^Vacaciones de (Navidad|Semana Santa|Pascua)$/.test(q) ? '' : ` ${cap(q)}.`;
    const finGr = new Map(); for (const [n, , b] of E.etapas) { if (!finGr.has(b)) finGr.set(b, []); finGr.get(b).push(n); }
    const finTxt = 'Las clases acaban ' + [...finGr.entries()].map(([b, ns]) => `el ${fTxt(b, true)} en ${ense(lista(ns))}`).join('; ') + '.';
    const qs = M ? [
      [`¿Cuándo son las vacaciones de Navidad en los colegios ${N.de}?`, `Cada colegio fija las suyas, pero todos tienen que dar como mínimo estas: no hay clase ${tramo(nav[0], nav[1])}. Pregunta en tu centro qué día exacto se vuelve.`],
      [`¿Cuándo son las vacaciones de Semana Santa de ${YEAR} ${N.en}?`, `Como mínimo, ${tramo(ss[0], ss[1])}. Cada colegio puede alargarlas.`],
      [`¿Cuándo acaba el curso 2026-2027 ${N.en}?`, `Las clases de Infantil y Primaria acaban como tarde el ${fTxt(fin, true)}. Cada colegio fija su último día.`],
    ] : [
      [`¿Cuándo son las vacaciones de Navidad en los colegios ${N.de}?`, `El último día de clase es el ${fTxt(uNav, true)}. No hay clase ${tramo(nav[0], nav[1])}, ${nDias(nav[0], nav[1])} días seguidos, y se vuelve al colegio el ${fTxt(vNav, true)}.${extra(nav[2])}`],
      [`¿Cuándo son las vacaciones de Semana Santa de ${YEAR} ${N.en}?`, `No hay clase ${tramo(ss[0], ss[1])}, ${nDias(ss[0], ss[1])} días seguidos, y se vuelve el ${fTxt(vSs, true)}.${extra(ss[2])}`],
      [`¿Cuándo acaba el curso 2026-2027 ${N.en}?`, E.finHasta ? `Cada colegio elige su último día de clase de ${E.etapas[0][0]}, ${finFrase(E, fin)}. ${E.etapas.slice(1).map(([n, , b]) => `En ${n}, el ${fTxt(b, true)}.`).join(' ')}` : finTxt],
    ];
    const conInicio = E.etapas.every(e => e[1]);
    const zonas = (E.zonas || []).map(([n, fs]) => [n, quedan(fs)]).filter(z => z[1].length);
    const entrada = M
      ? `Cada colegio ${N.de} fija su propio calendario, pero todos deben respetar unos mínimos: las clases acaban como tarde el ${fTxt(fin, true)}, y como mínimo no hay clase ${tramo(nav[0], nav[1])} en Navidad y ${tramo(ss[0], ss[1])} en Semana Santa.`
      : `${E.finHasta ? `Cada colegio elige su último día de clase, ${finFrase(E, fin)}, en` : `Las clases acaban ${finFrase(E, fin)} en`} ${ense(E.etapas[0][0])}. En Navidad no hay clase ${tramo(nav[0], nav[1])} y se vuelve el ${fTxt(vNav)}; en Semana Santa, ${tramo(ss[0], ss[1])}.`;
    const cuerpo = `<section class="portada"><div class="ancho">
<h1>Calendario escolar 2026-2027 ${esc(N.de)}</h1>
<p class="entrada">${esc(entrada)}</p>
${(() => { if (id !== 'cataluna') return ''; const f = s => { const [, m, d] = s.split('-').map(Number); return `${d} ${CA_MESOS[m - 1]}`; }; const t = (a, b) => a.slice(5, 7) === b.slice(5, 7) ? `del ${+a.slice(8)} al ${f(b)}` : `del ${f(a)} al ${f(b)}`; return `<p class="ca" lang="ca">Calendari escolar 2026-2027 de Catalunya: les vacances de Nadal són ${t(nav[0], nav[1])}, i les de Setmana Santa, ${t(ss[0], ss[1])}. Les classes acaben el ${f(fin)} de ${fin.slice(0, 4)}.</p>`; })()}
${M ? '' : `<p class="quedan" data-quedan='${quedanJson}'>${E.finHasta ? '<span class="q-a">Al menos</span> ' : ''}<span class="q-n">${lectivosQuedan}</span> <span class="q-t">días de clase quedan hasta el fin de curso${P ? ` en la provincia de ${esc(P)}` : ''}, sin contar las fiestas locales. <a href="${RUTA_QUEDAN}">Ver otras comunidades</a>.</span></p>`}
${hayPdf ? `<p class="acciones"><a class="boton boton-pdf" href="${pdfEsc}" download>Descargar en PDF para imprimir</a></p>` : ''}
</div></section>
<div class="ancho">
<section><h2>Días sin clase que quedan</h2>
<p>${esc(E.aplica)} Los que ya han pasado no aparecen.</p>
${listaUl(filas)}
${zonas.length ? `<h3>Según la provincia</h3>${zonas.map(([n, fs]) => `<h4>${esc(n)}</h4>${listaUl(fs)}`).join('\n')}` : ''}
<p>${esc(E.notas)} Mira las fiestas locales de tu municipio en el <a href="${l.path}">calendario laboral ${YEAR} ${esc(l.de)}</a>.</p>
</section>
${!M && puentes.length ? `<section><h2>Puentes y vacaciones que quedan</h2>
<p>Días seguidos sin colegio, contando sábados, domingos y festivos. Sirven para planear una escapada en familia.</p>
<div class="scroll"><table class="datos"><thead><tr><th scope="col">Fechas</th><th scope="col">Días sin clase</th><th scope="col">Por qué</th></tr></thead><tbody>
${puentes.map(([a, b, n, ms]) => `<tr><td>${esc(cap(tramoCorto(a, b)))}</td><td class="nb">${n} días</td><td>${esc(lista(ms))}</td></tr>`).join('\n')}
</tbody></table></div>
</section>` : ''}
${!M && nConciliar ? `<section><h2>Días sin cole en los que se trabaja</h2>
<p>De aquí al fin de curso hay <strong>${plural(nConciliar, 'día laborable', 'días laborables')} sin clase</strong> ${esc(N.en)}: días en los que los niños no tienen cole pero la mayoría de los padres trabajan. Apúntalos para pedir el día, buscar un campamento o repartirlos en casa:</p>
<ul class="dias-conc">${conciliar.map(([a, b, n]) => `<li><b>${esc(cap(tramoCorto(a, b)))}</b> ${plural(n, 'día laborable', 'días laborables')}</li>`).join('')}</ul>
<p>Sin contar las fiestas locales: si una cae en esas fechas, ese día tampoco se trabaja. Para cuadrarlo con tus vacaciones, usa el <a href="${RUTA_PLAN}?l=${l.id}">planificador de vacaciones</a>.</p>
</section>` : ''}
<section><h2>Inicio y final de las clases</h2>
<div class="scroll"><table class="datos"><thead><tr><th scope="col">Enseñanza</th>${conInicio ? `<th scope="col">${M ? 'Empiezan como pronto' : 'Empezaron'}</th>` : ''}<th scope="col">${M ? 'Acaban como tarde' : 'Acaban'}</th></tr></thead><tbody>
${E.etapas.map(([n, a, b], i) => `<tr><td>${esc(n)}</td>${conInicio ? `<td class="nb">${fTxt(a, true)}</td>` : ''}<td class="nb">${i === 0 && E.finHasta ? cap(finFrase(E, b)) + ', según el colegio' : fTxt(b, true)}</td></tr>`).join('\n')}
</tbody></table></div>
</section>
${faqHtml(qs)}
<p class="nota">Fuente: ${E.fuentes.map(f => `<a href="${f.url}" rel="noopener">${esc(f.texto)}</a>`).join('; ')}. Cada colegio puede tener días propios: confírmalos con tu centro antes de reservar un viaje.</p>
<p>${P ? `<a href="${RUTA_ESC}${l.slug}/">Calendario escolar de las otras provincias de ${esc(l.nombre)}</a>. ` : ''}<a href="${RUTA_ESC}">Calendario escolar 2026-2027 de otras comunidades</a>.</p>
</div>`;
    const desc = M
      ? `Calendario escolar 2026-2027 ${N.de}: mínimos de Navidad y Semana Santa y último día de clase. Cada colegio fija sus fechas; aquí tienes lo que obliga a todos.`
      : `Calendario escolar 2026-2027 ${N.de}: Navidad ${tramoCorto(nav[0], nav[1])}, Semana Santa ${tramoCorto(ss[0], ss[1])} y fin de curso ${E.finHasta ? finFrase(E, fin, false) : `el ${fCorta(fin)}`}. Con la orden oficial.`;
    pagina({ ruta, titulo: `Calendario escolar 2026-2027 ${N.de}: vacaciones y días sin clase`, desc, cuerpo, migas: P ? [['Calendario escolar 2026-2027', RUTA_ESC], [l.nombre, `${RUTA_ESC}${l.slug}/`], [P, ruta]] : [['Calendario escolar 2026-2027', RUTA_ESC], [l.nombre, ruta]], ldExtra: [faqLd(qs)] });
    datos.push({ l, N, P, E, ruta, M, nav, ss, vNav, uNav, vSs, fin, sinNav: nDias(mas(uNav, 1), mas(vNav, -1)), pdf: hayPdf ? pdfEsc : null, quedanJson, lectivosQuedan });
  }

  // comunidades cuyo calendario va por provincias (Andalucía): página con la tabla de sus provincias
  for (const l of CCAAS) {
    const ps = datos.filter(d => d.P && d.l === l); if (!ps.length) continue;
    const ruta = `${RUTA_ESC}${l.slug}/`;
    const otros = d => d.E.sinClase.filter(x => !x[3] && fUTC(x[1]) >= hoyUTC).map(x => tramoCorto(x[0], x[1])).join(', ') || 'Ninguno';
    const porV = new Map(); for (const d of ps) { if (!porV.has(d.vNav)) porV.set(d.vNav, []); porV.get(d.vNav).push(d.P); }
    const qs = [
      [`¿Cuándo se vuelve al colegio después de Navidad ${l.en}?`, [...porV.entries()].sort((x, y) => fUTC(x[0]) - fUTC(y[0])).map(([v, ns]) => `El ${fTxt(v, true)} en ${lista(ns)}`).join('. ') + '.'],
      [`¿Por qué cambia el calendario escolar de una provincia a otra?`, `${cap(l.en.replace(/^en /, 'en '))} cada Delegación Territorial de Educación aprueba el calendario de su provincia, dentro de unas reglas comunes. Por eso cambian la Navidad, el último día de clase y algunos días sueltos.`],
    ];
    const cuerpo = `<section class="portada"><div class="ancho">
<h1>Calendario escolar 2026-2027 ${esc(l.de)}</h1>
<p class="entrada">${esc(cap(l.en))} cada provincia tiene su propio calendario escolar. Aquí tienes la Navidad, la vuelta al cole, Semana Santa y el último día de clase de las ${ps.length}, sacados de la resolución de cada Delegación Territorial.</p>
</div></section>
<div class="ancho">
<div class="scroll"><table class="datos esc-tabla"><thead><tr><th scope="col">Provincia</th><th scope="col">Navidad (sin clase)</th><th scope="col">Vuelta a clase</th><th scope="col">Semana Santa</th><th scope="col">Otros días sin clase</th><th scope="col">Fin de curso</th></tr></thead><tbody>
${ps.map(d => `<tr><td><a href="${d.ruta}">${esc(d.P)}</a></td><td>${tramoCorto(d.nav[0], d.nav[1])}</td><td class="nb">${cap(fTxt(d.vNav))}</td><td>${tramoCorto(d.ss[0], d.ss[1])}</td><td>${esc(otros(d))}</td><td class="nb">${finCorto(d.E, d.fin)}</td></tr>`).join('\n')}
</tbody></table></div>
<p class="nota">El fin de curso es el de Infantil y Primaria. Además, cada municipio tiene sus fiestas locales y, según la provincia, algunos días no lectivos propios.</p>
${faqHtml(qs)}
<p><a href="${RUTA_ESC}">Calendario escolar 2026-2027 de otras comunidades</a>. Los festivos para el trabajo están en el <a href="${l.path}">calendario laboral ${YEAR} ${esc(l.de)}</a>.</p>
</div>`;
    pagina({ ruta, titulo: `Calendario escolar 2026-2027 ${l.de} por provincias`, desc: `Calendario escolar 2026-2027 ${l.de}: Navidad, vuelta al cole, Semana Santa y fin de curso en cada provincia, con la resolución de su Delegación Territorial.`, cuerpo, migas: [['Calendario escolar 2026-2027', RUTA_ESC], [l.nombre, ruta]], ldExtra: [faqLd(qs)] });
  }
  // portada del calendario escolar: tabla comparativa y vuelta al cole tras Navidad
  const exactas = datos.filter(d => !d.M);
  const porVuelta = new Map();
  for (const d of exactas) { if (!porVuelta.has(d.vNav)) porVuelta.set(d.vNav, []); porVuelta.get(d.vNav).push(d.N.corto); }
  const vueltas = [...porVuelta.entries()].sort((x, y) => fUTC(x[0]) - fUTC(y[0]));
  const minimas = datos.filter(d => d.M).map(d => d.N.corto);
  const qs = [
    ['¿Cuándo se vuelve al colegio después de Navidad?', vueltas.map(([v, ns]) => `El ${fTxt(v, true)} en ${lista(ns)}`).join('. ') + '.' + (minimas.length ? ` En ${lista(minimas)} lo decide cada colegio.` : '')],
    ['¿Dónde hay más días sin clase en Navidad?', (() => { const m = Math.max(...exactas.map(d => d.sinNav)), n = Math.min(...exactas.map(d => d.sinNav)); const de = v => lista(exactas.filter(d => d.sinNav === v).map(d => d.N.corto)); return `Contando fines de semana y festivos, desde el último día de clase hasta la vuelta: ${m} días seguidos en ${de(m)}, y ${n} en ${de(n)}.`; })()],
  ];
  const cuerpo = `<section class="portada"><div class="ancho">
<h1>Calendario escolar 2026-2027</h1>
<p class="entrada">Vacaciones de Navidad y Semana Santa, vuelta al cole y fin de curso de cada comunidad, sacados de su orden oficial. Toca una comunidad para ver todos sus días sin clase.</p>
</div></section>
<div class="ancho">
<div class="scroll"><table class="datos esc-tabla"><thead><tr><th scope="col">Comunidad</th><th scope="col">Navidad (sin clase)</th><th scope="col">Vuelta a clase</th><th scope="col">Semana Santa</th><th scope="col">Fin de curso</th></tr></thead><tbody>
${[...datos].sort((x, y) => (x.l.nombre + (x.P || '')).localeCompare(y.l.nombre + (y.P || ''), 'es')).map(d => `<tr><td><a href="${d.ruta}">${esc(d.P ? `${d.P} (${d.l.nombre})` : d.l.nombre)}</a></td><td>${d.M ? 'Mínimo ' : ''}${tramoCorto(d.nav[0], d.nav[1])}</td><td class="nb">${d.M ? 'Según el colegio' : cap(fTxt(d.vNav))}</td><td>${d.M ? 'Mínimo ' : ''}${tramoCorto(d.ss[0], d.ss[1])}</td><td class="nb">${d.M ? 'Como tarde el ' : ''}${finCorto(d.E, d.fin)}</td></tr>`).join('\n')}
</tbody></table></div>
<p class="nota">¿Cuántos días de clase quedan? Míralo en la <a href="${RUTA_QUEDAN}">cuenta atrás del fin de curso</a>. ¿Buscas los días libres de febrero? Están en <a href="${RUTA_BLANCA}">Semana Blanca ${YEAR}</a>. El fin de curso es el de Infantil y Primaria. En Andalucía cada provincia tiene su calendario. En la página de cada comunidad están las demás enseñanzas, los puentes y los días sin clase que quedan.</p>
${(ps => ps.length ? `<section id="pdf"><h2>Calendario escolar 2026-2027 en PDF</h2>
<p>Una hoja A4 apaisada de enero a junio, con los días sin clase en rojo, lista para imprimir y poner en la nevera.</p>
<ul class="pdfs">${ps.map(d => `<li><a href="${d.pdf}" download>${esc(d.P ? `${d.P} (${d.l.nombre})` : d.l.nombre)}</a></li>`).join('')}</ul>
</section>` : '')([...datos].filter(d => d.pdf).sort((x, y) => (x.l.nombre + (x.P || '')).localeCompare(y.l.nombre + (y.P || ''), 'es')))}
${faqHtml(qs)}
${(f => f.length ? `<p>Todavía nos ${f.length === 1 ? 'falta' : 'faltan'} ${lista(f)}: ${f.length === 1 ? 'la añadiremos' : 'las añadimos'} cuando comprobemos su orden oficial. ` : '<p>')(CCAAS.filter(c => !ESCOLAR[c.id] && !Object.values(ESCOLAR).some(e => e.ccaa === c.id)).map(c => c.nombre))}¿Buscas los días de fiesta para el trabajo? Están en el <a href="/">calendario laboral ${YEAR}</a>.</p>
</div>`;
  pagina({ ruta: RUTA_ESC, titulo: 'Calendario escolar 2026-2027 por comunidades: Navidad, Semana Santa y PDF', desc: 'Calendario escolar 2026-2027: vacaciones de Navidad, vuelta al cole, Semana Santa y fin de curso en cada comunidad, con PDF para imprimir.', cuerpo, migas: [['Calendario escolar 2026-2027', RUTA_ESC]], ldExtra: [faqLd(qs)] });


  // ¿Cuántos días de clase quedan? Cuenta atrás del fin de curso en cada comunidad (se actualiza con la fecha del visitante)
  (function diasDeClase() {
    const ds = [...datos].filter(d => !d.M).sort((x, y) => (x.l.nombre + (x.P || '')).localeCompare(y.l.nombre + (y.P || ''), 'es'));
    const fijos = ds.filter(d => !d.E.finHasta);
    const primero = [...fijos].sort((x, y) => fUTC(x.fin) - fUTC(y.fin))[0], ultimo = [...fijos].sort((x, y) => fUTC(y.fin) - fUTC(x.fin))[0];
    const qs = [
      ['¿Cuándo acaba el curso 2026-2027?', `Depende de la comunidad. En Infantil y Primaria, lo más pronto es el ${fTxt(primero.fin, true)} (${lista(fijos.filter(d => d.fin === primero.fin).map(d => d.N.corto))}) y lo más tarde, el ${fTxt(ultimo.fin, true)} (${lista(fijos.filter(d => d.fin === ultimo.fin).map(d => d.N.corto))}).${ds.some(d => d.E.finHasta) ? ` En ${lista(ds.filter(d => d.E.finHasta).map(d => d.N.corto))} cada colegio elige su último día.` : ''}`],
      ['¿Cómo se cuentan los días de clase que quedan?', 'Contamos de lunes a viernes desde hoy hasta el último día de clase de Infantil y Primaria, y quitamos las vacaciones, los días no lectivos y los festivos de la comunidad. No están descontadas las fiestas locales de cada municipio ni los días propios que, en algunas comunidades, fija cada provincia o cada colegio: resta los que te toquen.'],
    ];
    const cuerpo = `<section class="portada"><div class="ancho">
<h1>¿Cuántos días de clase quedan?</h1>
<p class="entrada">La cuenta atrás para el fin de curso 2026-2027 en cada comunidad: días de clase que quedan desde hoy, ya sin las vacaciones ni los festivos. Se actualiza solo cada día.</p>
</div></section>
<div class="ancho">
<div class="scroll"><table class="datos esc-tabla"><thead><tr><th scope="col">Dónde</th><th scope="col">Días de clase que quedan</th><th scope="col">Último día</th></tr></thead><tbody>
${ds.map(d => `<tr><td><a href="${d.ruta}">${esc(d.P ? `${d.P} (${d.l.nombre})` : d.l.nombre)}</a></td><td class="nb" data-quedan='${d.quedanJson}'>${d.E.finHasta ? 'Al menos ' : ''}<strong class="q-n">${d.lectivosQuedan}</strong></td><td class="nb">${d.E.finHasta ? finCorto(d.E, d.fin) : cap(fTxt(d.fin))}</td></tr>`).join('\n')}
</tbody></table></div>
<p class="nota">El último día es el de Infantil y Primaria. En ESO, Bachillerato y FP puede ser otro: míralo en la página de tu comunidad. En el País Vasco cada colegio fija su calendario.</p>
${faqHtml(qs)}
<p>Más cuentas atrás: <a href="${RUTA_FALTA}">¿cuánto falta para Navidad, Reyes o el verano?</a> Y todas las fechas del curso en el <a href="${RUTA_ESC}">calendario escolar 2026-2027</a>.</p>
</div>`;
    pagina({ ruta: RUTA_QUEDAN, titulo: '¿Cuántos días de clase quedan? Cuenta atrás del fin de curso 2027', desc: 'Cuántos días de clase quedan hasta el fin de curso 2026-2027 en cada comunidad y provincia, sin vacaciones ni festivos. Se actualiza cada día.', cuerpo, migas: [['¿Cuántos días de clase quedan?', RUTA_QUEDAN]], ldExtra: [faqLd(qs)] });
  })();
  // Semana Blanca y días sin clase de febrero (del 1 de febrero al 1 de marzo de 2027)
  (function semanaBlanca() {
    const F0 = `${YEAR}-02-01`, F1 = `${YEAR}-03-01`;
    const enV = x => x[1] >= F0 && x[0] <= F1;
    const fila = (nombre, ruta, l, entradas) => {
      const festF = l.an.festivos.map(x => [iso(x.i), x]).filter(([d, x]) => d >= F0 && d <= F1 && DAYS[x.i].w >= 1 && DAYS[x.i].w <= 5).map(([d, x]) => [d, d, x.fest.nombre]);
      const items = [...entradas.filter(enV), ...festF.filter(f => !entradas.some(e => f[0] >= e[0] && f[0] <= e[1]))].sort((a, b) => fUTC(a[0]) - fUTC(b[0]));
      if (!items.length) return null;
      const libre = d => finde(d) || items.some(([a, b]) => d >= a && d <= b);
      let mejor = null;
      for (const [a0] of items) { let a = a0, b = a0; while (libre(mas(a, -1))) a = mas(a, -1); while (libre(mas(b, 1))) b = mas(b, 1); const n = nDias(a, b); if (!mejor || n > mejor[2]) mejor = [a, b, n]; }
      return { nombre, ruta, items, mejor };
    };
    const filas = [], sinFeb = [];
    for (const d of [...datos].sort((x, y) => (x.l.nombre + (x.P || '')).localeCompare(y.l.nombre + (y.P || ''), 'es'))) {
      if (d.M) continue;
      const nombre = d.P ? `${d.P} (${d.l.nombre})` : d.l.nombre;
      const zs = (d.E.zonas || []).filter(([, fs]) => fs.some(enV));
      if (zs.length) { for (const [zn, fs] of d.E.zonas) { const f = fila(`${zn.replace(/^Provincia de /, '')} (${d.l.nombre})`, d.ruta, d.l, [...d.E.sinClase, ...fs]); if (f) filas.push(f); else sinFeb.push(`${zn.replace(/^Provincia de /, '')} (${d.l.nombre})`); } continue; }
      const f = fila(nombre, d.ruta, d.l, d.E.sinClase); if (f) filas.push(f); else sinFeb.push(nombre);
    }
    const blancas = filas.filter(f => f.items.some(x => /Semana Blanca/.test(x[2])));
    const top = [...filas].sort((a, b) => b.mejor[2] - a.mejor[2]);
    const qs = [
      [`¿Cuándo es la Semana Blanca de ${YEAR}?`, blancas.length ? `${lista(blancas.map(f => f.nombre))}: no hay clase ${lista(blancas.map(f => tramo(...f.items.find(x => /Semana Blanca/.test(x[2])).slice(0, 2))))}. Con el fin de semana y los festivos que quedan pegados se juntan ${blancas[0].mejor[2]} días seguidos sin colegio, ${tramo(blancas[0].mejor[0], blancas[0].mejor[1])}.` : 'Este curso ninguna comunidad tiene una semana entera sin clase en febrero.'],
      [`¿Qué comunidades tienen días sin clase en febrero de ${YEAR}?`, `De las que hemos comprobado: ${lista(filas.map(f => f.nombre))}. ${sinFeb.length ? `En ${lista(sinFeb)} no hay ningún día sin clase común en febrero, aunque cada colegio o municipio puede tener los suyos.` : ''}`],
      [`¿Dónde es más largo el descanso de febrero?`, `${top[0].nombre}, con ${top[0].mejor[2]} días seguidos sin clase (${tramo(top[0].mejor[0], top[0].mejor[1])}), contando el fin de semana.`],
    ];
    const cuerpo = `<section class="portada"><div class="ancho">
<h1>Semana Blanca ${YEAR}</h1>
<p class="entrada">${blancas.length ? `La única Semana Blanca completa de este curso es la de ${lista(blancas.map(f => f.nombre))}: ${tramo(...blancas[0].items.find(x => /Semana Blanca/.test(x[2])).slice(0, 2))}.` : ''} Aquí tienes también los días sin clase de febrero y el 1 de marzo en cada comunidad, sacados de su calendario escolar oficial.</p>
</div></section>
<div class="ancho">
<div class="scroll"><table class="datos esc-tabla"><thead><tr><th scope="col">Dónde</th><th scope="col">Días sin clase</th><th scope="col">Descanso más largo</th></tr></thead><tbody>
${filas.map(f => `<tr><td><a href="${f.ruta}">${esc(f.nombre)}</a></td><td>${f.items.map(([a, b, q]) => `${esc(cap(tramoCorto(a, b)))}: ${esc(q)}`).join('<br>')}</td><td class="nb">${f.mejor[2]} días (${tramoCorto(f.mejor[0], f.mejor[1])})</td></tr>`).join('\n')}
</tbody></table></div>
<p class="nota">El descanso más largo cuenta los sábados y domingos que quedan pegados. Además, cada municipio tiene sus fiestas locales: en muchos de Galicia, Canarias y Asturias el martes de Carnaval, 9 de febrero, es fiesta local (lo tienes en <a href="${RUTA_CARNAVAL}">Carnaval ${YEAR}</a>).</p>
${sinFeb.length ? `<p>Sin días sin clase comunes en febrero: ${esc(lista(sinFeb))}.</p>` : ''}
${faqHtml(qs)}
<p><a href="${RUTA_ESC}">Calendario escolar 2026-2027 completo de cada comunidad</a>.</p>
</div>`;
    pagina({ ruta: RUTA_BLANCA, titulo: `Semana Blanca ${YEAR}: fechas y días sin clase de febrero por comunidad`, desc: `Semana Blanca ${YEAR}: fechas oficiales, días sin clase de febrero en cada comunidad y provincia y el descanso más largo que se puede hacer.`, cuerpo, migas: [[`Semana Blanca ${YEAR}`, RUTA_BLANCA]], ldExtra: [faqLd(qs)] });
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
<p class="entrada">Cuántos días de trabajo tiene ${YEAR} en cada comunidad y una calculadora para contar los días laborables entre dos fechas.</p>
</div></section>
<div class="ancho">
<section id="calculadora"><h2>Calculadora de días laborables entre dos fechas</h2>
<form class="calc" data-calc data-src="${RUTA_DATOS}">
<p><label for="c-ter">Comunidad</label>${opcionesCcaa('c-ter', 'madrid')}</p>
<div class="busca p-busca" data-busca><label for="c-q">Municipio (opcional, suma sus fiestas locales)</label><input id="c-q" type="search" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="false" aria-controls="c-q-lista" aria-autocomplete="list" placeholder="Escribe tu municipio"><ul id="c-q-lista" class="busca-l" role="listbox" hidden></ul></div>
<p><label for="c-ini">Desde</label><input type="date" id="c-ini" min="${YEAR}-01-01" max="${YEAR}-12-31" value="${YEAR}-01-01"></p>
<p><label for="c-fin">Hasta</label><input type="date" id="c-fin" min="${YEAR}-01-01" max="${YEAR}-12-31" value="${YEAR}-01-31"></p>
<p class="chk"><input type="checkbox" id="c-sab"><label for="c-sab">En mi empresa el sábado es laborable</label></p>
<div class="res" id="c-out" aria-live="polite"></div>
</form>
<p>Cuenta los dos días que eliges, el primero y el último. No incluye las fiestas locales salvo que elijas un municipio de la lista. Para saber hasta cuándo tienes para un trámite con la Administración, usa la <a href="/dias-inhabiles-${YEAR}/#calculadora">calculadora de plazos en días hábiles</a>.</p>
</section>
<section><h2>Días laborables de ${YEAR} por comunidad</h2>
<p>${YEAR} tiene 261 días de lunes a viernes. La tabla resta los festivos nacionales y autonómicos que caen entre semana. A cada municipio le faltan por restar sus 2 fiestas locales, si no caen en fin de semana.</p>
<div class="scroll"><table class="datos num"><thead><tr><th scope="col">Comunidad</th><th scope="col">Festivos entre semana</th><th scope="col">Días laborables</th>${MESES.map(m => `<th scope="col"><abbr title="${cap(m)}">${cap(m.slice(0, 3))}</abbr></th>`).join('')}</tr></thead><tbody>
${CCAAS.map(l => `<tr><td><a href="${l.path}">${esc(l.nombre)}</a></td><td>${l.an.entreSemana}</td><td><strong>${l.an.labTotal}</strong></td>${l.an.labMes.map(n => `<td>${n}</td>`).join('')}</tr>`).join('\n')}
</tbody></table></div>
<p>En Canarias hay que restar además la fiesta de cada isla.</p></section>
<section><h2>Cómo contamos</h2>
<p>Día laborable aquí es cualquier día de lunes a viernes que no sea festivo. Es la cuenta que sirve para una jornada de lunes a viernes. Tu convenio puede contar de otra manera, por ejemplo incluyendo los sábados: marca la casilla de la calculadora si es tu caso.</p></section>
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
  const calc = def => `<section id="calculadora" class="calc-wrap"><h2>Calculadora de plazos administrativos</h2>
<form class="calc plazo" data-plazo data-src="${RUTA_DATOS}">
<p><label for="p-ter">Comunidad</label>${opcionesCcaa('p-ter', def)}</p>
<div class="busca p-busca" data-busca><label for="p-q">Municipio (opcional, suma sus fiestas locales)</label><input id="p-q" type="search" autocomplete="off" spellcheck="false" role="combobox" aria-expanded="false" aria-controls="p-q-lista" aria-autocomplete="list" placeholder="Escribe tu municipio"><ul id="p-q-lista" class="busca-l" role="listbox" hidden></ul></div>
<p><label for="p-ini">Día en que te notifican o se publica</label><input type="date" id="p-ini" min="2026-12-09" max="${YEAR}-12-31" value="${HOY >= '2026-12-09' && HOY <= `${YEAR}-12-31` ? HOY : `${YEAR}-01-04`}"></p>
<p class="p-n"><label for="p-n">Plazo</label><span><input type="number" id="p-n" min="1" max="365" value="10" inputmode="numeric"> <select id="p-u" aria-label="Unidad del plazo"><option value="h" selected>días hábiles</option><option value="n">días naturales</option><option value="m">meses</option></select></span></p>
<div class="res" id="p-out" aria-live="polite"><noscript><p>La calculadora necesita JavaScript.</p></noscript></div>
</form>
<p>Cuenta como dice el artículo 30 de la Ley 39/2015: empieza el día siguiente a la notificación y se salta los sábados, los domingos y los festivos del lugar que elijas. Si eliges un municipio, también sus 2 fiestas locales. Comprueba siempre lo que dice tu notificación: algunos plazos tienen reglas propias, como los de los juzgados.</p>
</section>`;
  const reglas = [
    ['¿Qué es un día inhábil?', 'Es un día que no cuenta para los plazos que te da la Administración: para presentar un recurso, unas alegaciones, una solicitud o un documento que te piden. Son inhábiles todos los sábados, los domingos y los festivos.'],
    ['¿Cómo se cuenta un plazo de 10 días hábiles?', 'Se empieza a contar el día siguiente a la notificación o la publicación, y se cuentan solo los días de lunes a viernes que no son festivo. El último de esos días es el último para presentar. La calculadora lo hace por ti.'],
    ['¿Y un plazo de un mes?', 'Se cuenta de fecha a fecha: si te notifican el 15 de marzo, acaba el 15 de abril. Si ese mes no tiene ese día (un 31, por ejemplo), acaba el último día del mes. Si el último día es inhábil, el plazo pasa al primer día hábil siguiente.'],
    ['¿Son inhábiles los sábados?', 'Sí. Desde el 2 de octubre de 2016, con la Ley 39/2015, los sábados ya no cuentan en los plazos por días hábiles.'],
    ['¿Agosto es inhábil?', `No para los trámites con la Administración: en ${YEAR} solo son inhábiles sus sábados, sus domingos y los festivos de agosto (el 16 en seis comunidades y el 5 en Ceuta). En los juzgados las reglas son otras.`],
    [`¿Son inhábiles el 24 y el 31 de diciembre de ${YEAR}?`, `No. Caen en viernes y no aparecen en el calendario del BOE, así que cuentan como hábiles para los plazos. El 25 de diciembre de ${YEAR} cae en sábado.`],
    ['¿Cuentan las fiestas locales?', 'Sí, en ese municipio. Cada comunidad fija en su propio calendario los días inhábiles de sus ayuntamientos. Además, si un día es inhábil donde vives y hábil donde está el organismo, o al revés, se toma como inhábil (artículo 30.6 de la Ley 39/2015). Elige tu municipio en la calculadora para contarlas.'],
    ['¿Y si presento por internet en un día inhábil?', 'El registro electrónico está abierto todos los días a todas horas. Pero, para los plazos por días hábiles, lo que presentas un día inhábil cuenta como presentado a primera hora del siguiente día hábil (artículo 31 de la Ley 39/2015). En el registro electrónico vale el calendario de la sede del organismo.'],
  ];
  const tablaCcaa = `<div class="scroll"><table class="datos"><thead><tr><th scope="col">Comunidad</th><th scope="col">Inhábiles entre semana</th><th scope="col">Días propios de la comunidad</th><th scope="col">Días hábiles</th></tr></thead><tbody>
${CCAAS.map(l => { const propios = inhDe(l).filter(i => !nac.includes(i)); return `<tr><td><a href="${RUTA_INH}${l.slug}/">${esc(l.nombre)}</a></td><td class="nb">${inhDe(l).length}</td><td>${propios.map(fechaCorta).join(', ')}</td><td class="nb"><strong>${l.an.labTotal}</strong></td></tr>`; }).join('\n')}
</tbody></table></div>`;
  const cuerpo = `<section class="portada"><div class="ancho">
<h1>Días inhábiles ${YEAR}</h1>
<p class="entrada">El calendario oficial de días inhábiles de ${YEAR} para contar los plazos administrativos: los de toda España, los de cada comunidad y una calculadora que te dice el último día de tu plazo.</p>
</div></section>
<div class="ancho">
${calc('madrid')}
<section><h2>Días inhábiles en toda España en ${YEAR}</h2>
<p>Todos los sábados y domingos del año y estos ${nac.length} días:</p>
<ul class="largos">${nac.map(i => `<li><time datetime="${iso(i)}">${cap(largo(i))}</time>: ${esc(DAYS[i] && F.find(f => f[0] === DAYS[i].md)[1])}</li>`).join('')}</ul>
<p>El 1 de mayo y el 25 de diciembre de ${YEAR} caen en sábado, que ya es inhábil. A estos días se suman los festivos de cada comunidad.</p>
</section>
<section><h2>Días inhábiles de cada comunidad en ${YEAR}</h2>
<p>Días de lunes a viernes que no cuentan para los plazos en cada comunidad, contando los de toda España, y los días hábiles que quedan en el año. Toca tu comunidad para ver su calendario.</p>
${tablaCcaa}
<p>${NOTAS_INHABILES.CAN} ${NOTAS_INHABILES.CAT} En cada municipio hay que sumar sus fiestas locales.</p>
</section>
${faqHtml(reglas, 'Cómo se cuentan los plazos')}
<p class="nota">Fuente: <a href="${FUENTE_INHABILES.url}" rel="noopener">${esc(FUENTE_INHABILES.texto)}</a>, comprobada con las fiestas laborales de ${YEAR} del BOE. Las reglas de los plazos son las del artículo 30 de la <a href="https://www.boe.es/buscar/act.php?id=BOE-A-2015-10565#a30" rel="noopener">Ley 39/2015</a>. Esta página es informativa: ante la duda, pregunta al organismo que lleva tu trámite.</p>
</div>`;
  pagina({ ruta: RUTA_INH, titulo: `Días inhábiles ${YEAR}: calendario oficial y calculadora de plazos`, desc: `Calendario de días inhábiles de ${YEAR} del BOE para plazos administrativos: los de toda España, los de cada comunidad y calculadora de plazos en días hábiles.`, cuerpo, migas: [[`Días inhábiles ${YEAR}`, RUTA_INH]], ldExtra: [faqLd(reglas)] });

  for (const l of CCAAS) {
    const ids = inhDe(l), propios = ids.filter(i => !nac.includes(i));
    const celda = x => { const f = l.fm.get(x.md); return f && x.w >= 1 && x.w <= 5 ? { cls: 'f', title: `Inhábil: ${f.nombre}` } : null; };
    const hijosMuni = l.hijos.some(h => h.kind === 'muni');
    const preguntas = [
      [`¿Qué días son inhábiles en ${YEAR} ${l.en}?`, `Todos los sábados y domingos y ${plural(ids.length, 'día', 'días')} entre semana: ${lista(ids.map(i => `el ${largo(i)}`))}.${NOTAS_INHABILES[l.code] ? ' ' + NOTAS_INHABILES[l.code] : ''}`],
      [`¿Cuántos días hábiles tiene ${YEAR} ${l.en}?`, `${l.an.labTotal} días, de lunes a viernes y sin festivos. En cada municipio hay que restar además sus fiestas locales que caigan entre semana.`],
      ['¿Cómo se cuenta un plazo de días hábiles?', 'Desde el día siguiente a la notificación, saltando sábados, domingos y festivos. El último día hábil de la cuenta es el último para presentar. Usa la calculadora de esta página.'],
    ];
    const cuerpoC = `<section class="portada"><div class="ancho">
<h1>Días inhábiles ${YEAR} ${esc(l.en)}</h1>
<p class="entrada">${cap(l.en)}, en ${YEAR} no cuentan para los plazos administrativos los sábados, los domingos y ${plural(ids.length, 'día', 'días')} entre semana${propios.length ? `, ${plural(propios.length, 'propio', 'propios')} de la comunidad` : ''}. Quedan ${l.an.labTotal} días hábiles en el año.</p>
</div></section>
<div class="ancho">
${planificador(celda)}
<ul class="leyenda"><li><span class="k f">1</span> Inhábil por festivo</li><li><span class="k w">1</span> Sábado y domingo, también inhábiles</li></ul>
<section><h2>Los días inhábiles entre semana</h2>
<div class="scroll"><table class="datos"><thead><tr><th scope="col">Fecha</th><th scope="col">Fiesta</th><th scope="col">Dónde</th></tr></thead><tbody>
${ids.map(i => `<tr><td><time datetime="${iso(i)}">${cap(largo(i))}</time></td><td>${esc(l.fm.get(DAYS[i].md).nombre)}</td><td>${nac.includes(i) ? 'Toda España' : esc(l.nombre)}</td></tr>`).join('\n')}
</tbody></table></div>
${NOTAS_INHABILES[l.code] ? `<p>${NOTAS_INHABILES[l.code]}</p>` : ''}
<p>Las fiestas locales también son inhábiles en su municipio.${hijosMuni ? ` Las de cada municipio están en el <a href="${l.path}">calendario laboral ${YEAR} ${esc(l.de)}</a>.` : ` Míralas en el <a href="${l.path}">calendario laboral ${YEAR} ${esc(l.de)}</a>.`}</p>
</section>
${calc(l.id)}
<section><h2>Días hábiles por mes</h2>
<div class="scroll"><table class="datos num"><thead><tr><th scope="col">Mes</th><th scope="col">Días hábiles</th><th scope="col">Inhábiles entre semana</th></tr></thead><tbody>
${MESES.map((m, k) => `<tr><td>${cap(m)}</td><td>${l.an.labMes[k]}</td><td>${ids.filter(i => DAYS[i].m === k).length}</td></tr>`).join('\n')}
</tbody></table></div>
</section>
${faqHtml(preguntas)}
<p>Días inhábiles de otras comunidades: ${CCAAS.filter(c => c !== l).map(c => `<a href="${RUTA_INH}${c.slug}/">${esc(c.nombre)}</a>`).join(', ')}.</p>
<p class="nota">Fuente: <a href="${FUENTE_INHABILES.url}" rel="noopener">${esc(FUENTE_INHABILES.texto)}</a>. Las reglas de los plazos son las del artículo 30 de la Ley 39/2015. Esta página es informativa: ante la duda, pregunta al organismo que lleva tu trámite.</p>
</div>`;
    pagina({ ruta: `${RUTA_INH}${l.slug}/`, titulo: `Días inhábiles ${YEAR} ${l.en}: calendario y plazos`, desc: `Días inhábiles de ${YEAR} ${l.en} para plazos administrativos según el BOE: ${ids.length} entre semana más sábados y domingos, ${l.an.labTotal} días hábiles y calculadora de plazos.`, cuerpo: cuerpoC, migas: [[`Días inhábiles ${YEAR}`, RUTA_INH], [l.nombre, `${RUTA_INH}${l.slug}/`]], ldExtra: [faqLd(preguntas)] });
  }
})();

// ---------- planificador de vacaciones ----------
(function planificadorVacaciones() {
  const def = LUGARES.find(l => l.id === 'madrid-madrid-capital') || ccaa('MAD');
  const filas = CCAAS.map(c => ({ c, p5: planDe(c, 5), p10: planDe(c, 10, 'viajes') }));
  const mejor = pl => pl.es.reduce((m, e) => (!m || e.len > m.len ? e : m), null);
  const top = [...filas].sort((a, b) => b.p5.total - a.p5.total)[0];
  const cuerpo = `<section class="portada pl-portada"><div class="ancho">
<h1>Planificador de vacaciones ${YEAR}</h1>
<p class="entrada">Dinos dónde trabajas y cuántos días de vacaciones quieres repartir. Te decimos qué días pedir para encadenar el máximo descanso con los festivos de tu calendario, incluidas las 2 fiestas locales de tu municipio.</p>
</div></section>
<div class="ancho">
<section id="planificador" class="pl" data-plan data-src="${RUTA_DATOS}" data-def="${def.id}" data-def-n="${esc(def.nombre)}">
<form class="pl-form" action="${RUTA_PLAN}" method="get">
<div class="pl-campo pl-donde"><p class="pl-l">Dónde trabajas</p>${busca('pl', 'Escribe tu municipio o tu comunidad')}<p class="pl-elegido" id="pl-elegido">${esc(def.nombre)}</p></div>
<div class="pl-campo"><label class="pl-l" for="pl-d">Días de vacaciones para repartir</label><div class="pl-dias"><input type="range" id="pl-d" name="d" min="1" max="30" value="5"><output id="pl-dn" for="pl-d">5</output></div><p class="pl-ayuda">Solo cuentan los días laborables que pides.</p></div>
<fieldset class="pl-campo pl-modo"><legend class="pl-l">Cómo los quieres</legend>
<label><input type="radio" name="m" value="escapadas" checked> Muchas escapadas cortas</label>
<label><input type="radio" name="m" value="viajes"> Pocos viajes largos</label></fieldset>
<p class="chk pl-campo"><input type="checkbox" id="pl-s" name="s" value="1"><label for="pl-s">En mi trabajo el sábado es laborable</label></p>
</form>
<div class="pl-res" id="pl-res" aria-live="polite"><noscript><p>El planificador funciona en tu navegador y necesita JavaScript. Mientras tanto, en la página de tu comunidad están sus puentes de ${YEAR} y un plan con 5 días de vacaciones.</p></noscript></div>
</section>

<section id="como">
<h2>Cómo elige los días</h2>
<p>El planificador mira tu calendario día a día: los fines de semana, los festivos nacionales y autonómicos y, si eliges un municipio, sus 2 fiestas locales. Después prueba todas las formas de usar tus días de vacaciones y se queda, una a una, con las que más descanso añaden por cada día pedido. Un día que une un festivo con el fin de semana vale mucho; uno suelto en mitad de la semana, poco.</p>
<p>Con <strong>muchas escapadas cortas</strong> busca puentes y fines de semana de 3, 4 o 5 días repartidos por el año. Con <strong>pocos viajes largos</strong> prefiere juntar los días alrededor de los festivos para salir una o dos semanas seguidas.</p>
<p>Puedes tocar cualquier día laborable del calendario para pedirlo o quitarlo, y el planificador recalcula tus escapadas. Cuando te guste el plan, guárdalo en tu calendario o copia el enlace para enseñárselo a quien viaja contigo.</p>
</section>

<section id="comunidades">
<h2>Cuánto descansas con 5 días de vacaciones en cada comunidad</h2>
<p>Así queda el mejor reparto de 5 días de vacaciones en ${YEAR} con los festivos de cada comunidad, sin contar las fiestas locales. ${esc(top.c.nombre)} es donde más rinden: ${top.p5.total} días de descanso. Con 10 días y pocos viajes largos, la columna de la derecha muestra el viaje más largo que se puede hacer.</p>
<div class="scroll"><table class="datos"><thead><tr><th scope="col">Comunidad</th><th scope="col">Descanso con 5 días</th><th scope="col">Escapadas</th><th scope="col">El viaje más largo con 10 días</th></tr></thead><tbody>
${filas.map(({ c, p5, p10 }) => { const m = mejor(p10); return `<tr><td><a href="${RUTA_PLAN}?l=${c.id}">${esc(c.nombre)}</a></td><td class="c">${p5.total} días</td><td>${p5.es.length}</td><td>${m ? `<span class="sa">${m.len} días, ${rango(m.a, m.b)}</span><span class="sm">${m.len} días: ${DAYS[m.a].d} ${MESES[DAYS[m.a].m].slice(0, 3)}–${DAYS[m.b].d} ${MESES[DAYS[m.b].m].slice(0, 3)}</span>` : '—'}</td></tr>`; }).join('\n')}
</tbody></table></div>
<p>En Canarias falta sumar la fiesta de cada isla. El calendario de cada comunidad y de cada municipio tiene su propio plan con 5 días: en las páginas de los municipios ya cuenta sus fiestas locales.</p>
</section>

<section id="puentes-grandes">
<h2>Los puentes grandes de ${YEAR}, uno a uno</h2>
<p>Qué días pedir en cada comunidad para alargar cada uno, según cuántos días de vacaciones quieras gastar.</p>
<ul class="momentos">${MOMENTOS.map(mo => `<li><a href="${mo.ruta}"><span class="mo-n">${esc(mo.corto)}</span><span class="mo-d">Hasta <b>${mo.tope.len}</b> días seguidos pidiendo ${plural(mo.tope.k, 'día', 'días')}</span></a></li>`).join('')}</ul>
</section>

<section id="antes">
<h2>Antes de pedir los días</h2>
<p>Las fechas de vacaciones se acuerdan con la empresa, según el convenio y el calendario laboral de cada centro de trabajo, que puede tener días distintos a los oficiales. Pide con tiempo los días de los puentes más buscados, como Semana Santa o diciembre: suelen ser los primeros en llenarse. Y comprueba siempre el calendario de tu empresa antes de reservar un viaje.</p>
</section>
<p class="nota">Festivos: <a href="${FUENTE_BOE.url}" rel="noopener">${esc(FUENTE_BOE.texto)}</a> y los boletines de cada comunidad para las fiestas locales (están en <a href="/fuentes/">fuentes y método</a>).</p>
</div>`;
  pagina({ ruta: RUTA_PLAN, titulo: `Planificador de vacaciones ${YEAR}: qué días pedir para descansar más`, desc: `Elige tu municipio y cuántos días de vacaciones tienes: te decimos qué días pedir en ${YEAR} para encadenar puentes y festivos y descansar el máximo.`, cuerpo, clase: 'plan', scripts: ['/plan.js'], migas: [[`Planificador de vacaciones ${YEAR}`, RUTA_PLAN]] });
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
  return `<section><h2>Dónde hay fiesta local en ${mes} de ${YEAR}</h2>
<p>${nM.toLocaleString('es-ES')} municipios tienen alguna de sus 2 fiestas locales en ${mes}. Los días en que coinciden más:</p>
<ol class="rep">${top.map(([i, ls]) => `<li><b>${cap(largo(i))}</b>: ${plural(ls.length, 'municipio', 'municipios')}, ${ls.length > 1 ? 'entre ellos ' : ''}${lista([...ls].sort(antesGrandes).slice(0, 4).map(enl))}</li>`).join('')}</ol>
${gr.length ? `<h3>Ciudades de más de 20.000 habitantes con fiesta en ${mes}</h3>
<div class="scroll"><table class="datos"><thead><tr><th scope="col">Fecha</th><th scope="col">Ciudades</th></tr></thead><tbody>${gr.map(([i, ls]) => `<tr><td class="nb">${cap(largo(i))}</td><td>${ls.map(enl).join(', ')}</td></tr>`).join('')}</tbody></table></div>` : ''}
<p>¿Buscas otro municipio? Están todos en <a href="${RUTA_FL}">fiestas locales ${YEAR}</a>, por provincias.</p></section>`;
}
(function meses() {
  MESES.forEach((mes, m) => {
    const filas = filasMes(m);
    const comunes = new Set(F.filter(f => f[3].length === ALL.length).map(f => f[0]));
    const algun = new Map(); filas.forEach(f => { const md = DAYS[f.i].md; algun.set(md, [...(algun.get(md) || []), `${f.nombre}: ${f.donde}`]); });
    const celda = x => comunes.has(x.md) ? { cls: 'f', title: algun.get(x.md).join(' · ') } : algun.has(x.md) ? { cls: 'fp', title: algun.get(x.md).join(' · ') } : null;
    const nacionales = filas.filter(f => f.donde === 'Toda España');
    const dias = DAYS.filter(x => x.m === m);
    const lv = dias.filter(x => x.w >= 1 && x.w <= 5).length;
    const entrada = nacionales.length
      ? `En ${mes} de ${YEAR} ${nacionales.length === 1 ? 'hay un festivo' : `hay ${nacionales.length} festivos`} en toda España: ${lista(nacionales.map(f => `${esc(f.nombre)} (${largo(f.i)})`))}.${filas.length > nacionales.length ? ' Además hay fiestas en algunas comunidades, islas o municipios.' : ''}`
      : `En ${mes} de ${YEAR} no hay ningún festivo común a toda España. ${filas.length ? 'Sí hay fiesta en algunas comunidades, islas o municipios.' : 'Tampoco hay festivos autonómicos.'}`;
    const cuerpo = `<section class="portada"><div class="ancho">
<h1>Festivos de ${mes} de ${YEAR}</h1>
<p class="entrada">${entrada}</p>
</div></section>
<div class="ancho">
<div class="hoja hoja-1"><div class="anillas" aria-hidden="true"></div>${tablaMes(m, celda, true)}</div>
${leyenda('<li><span class="k fp">1</span> Festivo solo en algunas comunidades</li>').replace('<li><span class="k p">1</span> Día para pedir y hacer puente</li>', '')}
<section><h2>Qué días son festivos en ${mes} y dónde</h2>
${filas.length ? `<div class="scroll"><table class="datos"><thead><tr><th scope="col">Fecha</th><th scope="col">Fiesta</th><th scope="col">Ámbito</th><th scope="col">Dónde</th></tr></thead><tbody>
${filas.map(f => `<tr><td class="nb"><time datetime="${iso(f.i)}">${cap(largo(f.i))}</time></td><td>${(sp => sp ? `<a href="${sp.ruta}">${esc(f.nombre)}</a>` : esc(f.nombre))(DIAS_SUELTOS.find(D => D.md === DAYS[f.i].md))}</td><td><span class="amb amb-${f.tipo}">${TIPO[f.tipo]}</span></td><td>${f.enlace ? `<a href="${f.enlace}">${esc(f.donde)}</a>` : esc(f.donde)}</td></tr>`).join('\n')}
</tbody></table></div>` : '<p>Ninguno de ámbito nacional, autonómico o insular. Puede haber fiestas locales en tu municipio.</p>'}
</section>
${localesDelMes(m)}
<section><h2>Días laborables de ${mes} de ${YEAR} por comunidad</h2>
<p>${cap(mes)} tiene ${dias.length} días, ${lv} de ellos de lunes a viernes. ${(a => { const b = lv - nacionales.filter(f => DAYS[f.i].w >= 1 && DAYS[f.i].w <= 5).length; return `Con los festivos comunes a toda España quedan ${b} laborables${a === b ? ', los mismos que en ' + mes + ' de 2026' : `; en ${mes} de 2026 fueron ${a}`}.`; })(lab26(m))} Por comunidad, sin contar las fiestas locales:</p>
<div class="scroll"><table class="datos num"><thead><tr><th scope="col">Comunidad</th><th scope="col">Días laborables</th><th scope="col">Festivos entre semana</th></tr></thead><tbody>
${CCAAS.map(l => { const fs_ = l.an.festivos.filter(x => x.m === m && x.w >= 1 && x.w <= 5); return `<tr><td><a href="${l.path}">${esc(l.nombre)}</a></td><td>${l.an.labMes[m]}</td><td>${fs_.length ? fs_.map(x => x.d).join(', ') : '—'}</td></tr>`; }).join('\n')}
</tbody></table></div></section>
<nav class="pasos" aria-label="Otros meses">${m > 0 ? `<a href="/festivos-${YEAR}/${MESES[m - 1]}/">Festivos de ${MESES[m - 1]}</a>` : '<span></span>'}${m < 11 ? `<a href="/festivos-${YEAR}/${MESES[m + 1]}/">Festivos de ${MESES[m + 1]}</a>` : '<span></span>'}</nav>
<p class="nota">Fuente: <a href="${FUENTE_BOE.url}" rel="noopener">${esc(FUENTE_BOE.texto)}</a>.</p>
</div>`;
    pagina({ ruta: `/festivos-${YEAR}/${mes}/`, titulo: `Festivos de ${mes} de ${YEAR}: qué días y en qué comunidades`, desc: `Los festivos de ${mes} de ${YEAR} en España y en cada comunidad autónoma, con el calendario del mes y los días laborables. Datos del BOE.`, cuerpo, migas: [['Mes a mes', `/festivos-${YEAR}/`], [cap(mes), `/festivos-${YEAR}/${mes}/`]] });
  });
  const comunesF = F.filter(f => f[3].length === ALL.length);
  const qsF = [
    [`¿Cuántos festivos hay en ${YEAR}?`, `14 en cada municipio: 12 de la comunidad (${comunesF.length} de ellos, iguales en toda España) y 2 fiestas locales. Es el máximo que permite la ley.`],
    [`¿Es festivo el Jueves Santo de ${YEAR}?`, 'El jueves 25 de marzo es festivo en toda España menos en Cataluña y la Comunidad Valenciana, que tienen fiesta el Lunes de Pascua (29 de marzo).'],
    [`¿Cuál es el puente más largo de ${YEAR} para toda España?`, `El de diciembre: pidiendo el martes 7 descansas 5 días seguidos, del sábado 4 al miércoles 8. Están todos en <a href="/puentes-${YEAR}/">puentes de ${YEAR}</a>.`],
    ['¿Cómo sé las fiestas locales de mi municipio?', `Las publica el boletín oficial de tu comunidad o provincia. Aquí están las de ${LUGARES.filter(l => l.kind === 'muni').length.toLocaleString('es-ES')} municipios: <a href="${RUTA_FL}">fiestas locales ${YEAR}</a>.`],
  ];
  const cuerpo = `<section class="portada"><div class="ancho">
<h1>Festivos ${YEAR} en España</h1>
<p class="entrada">En ${YEAR} hay ${comunesF.length} festivos en toda España: ${lista(comunesF.map(f => largo(IDX.get(f[0])).replace(/^\S+ /, '')))}. Cada comunidad tiene 12 en total, y cada municipio añade 2 fiestas locales: 14 días al año.</p>
</div></section>
<div class="ancho">
<section><h2>Festivos nacionales de ${YEAR}</h2>
<p>Son fiesta en todas las comunidades, en Ceuta y en Melilla.</p>
<div class="scroll"><table class="datos"><thead><tr><th scope="col">Fecha</th><th scope="col">Fiesta</th></tr></thead><tbody>
${comunesF.map(f => `<tr><td class="nb"><time datetime="${iso(IDX.get(f[0]))}">${cap(largo(IDX.get(f[0])))}</time></td><td>${esc(f[1])}</td></tr>`).join('\n')}
</tbody></table></div>
<p>${cap(lista(comunesF.filter(f => DAYS[IDX.get(f[0])].w === 6).map(f => largo(IDX.get(f[0])).replace(/^\S+ /, 'el '))))} caen en sábado: <a href="${RUTA_FINDE}">qué pasa con los festivos en sábado o domingo</a>.</p>
</section>
<section><h2>Festivos de cada comunidad en ${YEAR}</h2>
<p>Los que se suman a los ${comunesF.length} de toda España. Pulsa en la tuya para ver su calendario, sus puentes y las fiestas de tu municipio.</p>
<div class="scroll"><table class="datos"><thead><tr><th scope="col">Comunidad</th><th scope="col">Sus otros festivos</th></tr></thead><tbody>
${CCAAS.map(c => `<tr><td><a href="${c.path}">${esc(c.nombre)}</a></td><td>${c.an.festivos.filter(x => !comunesF.some(f => f[0] === x.md)).map(x => `${corto(x.i)} (${esc(x.fest.nombre)})`).join(', ')}${c.code === 'CAN' ? ' y la fiesta de cada isla' : ''}</td></tr>`).join('\n')}
</tbody></table></div></section>
<section><h2>Festivos de ${YEAR} mes a mes</h2>
<p>Entra en un mes para ver su calendario y sus días laborables.</p>
<div class="scroll"><table class="datos"><thead><tr><th scope="col">Mes</th><th scope="col">Festivos en toda España</th><th scope="col">Festivos en alguna comunidad o isla</th></tr></thead><tbody>
${MESES.map((mes, m) => { const fl = filasMes(m); const nac = fl.filter(f => f.donde === 'Toda España'); const res = [...new Set(fl.filter(f => f.donde !== 'Toda España').map(f => DAYS[f.i].d))]; return `<tr><td><a href="/festivos-${YEAR}/${mes}/">${cap(mes)}</a></td><td>${nac.length ? nac.map(f => `${DAYS[f.i].d} (${esc(f.nombre)})`).join(', ') : '—'}</td><td>${res.length ? 'Días ' + res.join(', ') : '—'}</td></tr>`; }).join('\n')}
</tbody></table></div></section>
<section><h2>Días que solo son fiesta en algunos sitios</h2>
<p>Dónde es festivo cada uno, comunidad a comunidad y en los municipios que lo tienen como fiesta local:</p>
<ul class="ciudades">${[...DIAS_SUELTOS].sort((a, b) => IDX.get(a.md) - IDX.get(b.md)).map(D => `<li><a href="${D.ruta}">${esc(cap(D.corto))}</a></li>`).join('')}<li><a href="/puentes-${YEAR}/semana-santa/">Jueves Santo y Lunes de Pascua</a></li><li><a href="${RUTA_CARNAVAL}">Carnaval</a></li></ul>
</section>
${faqHtml(qsF)}
<p class="nota">Fuente: <a href="${FUENTE_BOE.url}" rel="noopener">${esc(FUENTE_BOE.texto)}</a>.</p>
</div>`;
  pagina({ ruta: `/festivos-${YEAR}/`, titulo: `Festivos ${YEAR} en España: nacionales y por comunidad`, desc: `Todos los festivos de ${YEAR}: los ${comunesF.length} de toda España, los de cada comunidad autónoma y mes a mes, con los que caen en sábado. Datos del BOE.`, cuerpo, migas: [[`Festivos ${YEAR}`, `/festivos-${YEAR}/`]], ldExtra: [faqLd(qsF)] });
})();

// ---------- festivos en sábado o domingo ----------
(function finde() {
  const sab = F.filter(f => DAYS[IDX.get(f[0])].w === 6).map(f => f[1] === 'Natividad del Señor' ? [f[0], 'Navidad', ...f.slice(2)] : f);
  const deTodos = sab.filter(f => f[3].length === ALL.length), deAlgunos = sab.filter(f => f[3].length !== ALL.length);
  const muSab = LUGARES.filter(l => l.kind === 'muni').map(l => [l, l.propios.filter(md => DAYS[IDX.get(md)].w === 6)]).filter(x => x[1].length);
  const muDos = muSab.filter(x => x[1].length === 2);
  const nMun = LUGARES.filter(l => l.kind === 'muni').length;
  const lunesAgosto = F.find(f => f[0] === '08-16'), con16 = CCAAS.filter(c => lunesAgosto[3].includes(c.code)), sin16 = CCAAS.filter(c => !lunesAgosto[3].includes(c.code));
  const enSab = c => c.an.festivos.filter(x => x.w === 6);
  const grandes = ['madrid-madrid-capital', 'cataluna-barcelona', 'comunidad-valenciana-valencia', 'andalucia-sevilla', 'aragon-zaragoza', 'andalucia-malaga', 'murcia-murcia-capital', 'baleares-palma-de-mallorca', 'pais-vasco-bilbao', 'comunidad-valenciana-alicante', 'castilla-y-leon-valladolid', 'galicia-vigo', 'asturias-gijon', 'navarra-pamplona-iruna', 'madrid-alcobendas'].map(id => LUGARES.find(l => l.id === id)).filter(Boolean);
  const ET = 'https://www.boe.es/buscar/act.php?id=BOE-A-2015-11430#a37', SAN = 'https://www.laboral-social.com/sites/laboral-social.com/files/88-2026-anonimizada.pdf';
  const qs = [
    ['¿Los festivos que caen en sábado se pasan al lunes?', `No. La ley solo obliga a pasar al lunes el descanso de las fiestas que caen en domingo (<a href="${ET}" rel="noopener">artículo 37.2 del Estatuto de los Trabajadores</a>). Un festivo en sábado se queda en sábado.`],
    [`¿Qué festivos caen en sábado en ${YEAR}?`, `En toda España, ${lista(deTodos.map(f => `${esc(f[1])} (${largo(IDX.get(f[0]))})`))}. ${deAlgunos.length ? `Además, ${lista(deAlgunos.map(f => `${esc(f[1])} (${largo(IDX.get(f[0]))}), en ${esc(donde(f[3]))}`))}. ` : ''}También hay fiestas locales en sábado en ${muSab.length.toLocaleString('es-ES')} municipios.`],
    ['Trabajo de lunes a viernes, ¿me deben un día si el festivo cae en sábado?', 'Depende de tu convenio y de tu empresa. La Audiencia Nacional dijo que sí en mayo de 2026 para las empresas de atención telefónica, pero esa sentencia admite recurso ante el Supremo y no vale sin más para todo el mundo. Míralo en tu convenio o pregunta a los representantes de los trabajadores.'],
    [`¿El 15 de agosto de ${YEAR} es festivo?`, `Cae en domingo. El descanso pasa al lunes 16 de agosto en ${lista(con16.map(c => esc(c.nombre)))}. Las demás comunidades han puesto otra fiesta en su lugar.`],
  ];
  const cuerpo = `<section class="portada"><div class="ancho">
<h1>Festivos en sábado o domingo en ${YEAR}</h1>
<p class="entrada">En ${YEAR} caen en sábado ${deTodos.length} festivos de toda España: ${lista(deTodos.map(f => `${esc(f[1])} (${largo(IDX.get(f[0]))})`))}. No se pasan al lunes. El 15 de agosto cae en domingo, y ese sí se cambia: por el lunes 16 o por otra fiesta, según la comunidad.</p>
</div></section>
<div class="ancho">
<section><h2>Qué festivos caen en sábado</h2>
<div class="scroll"><table class="datos"><thead><tr><th scope="col">Fecha</th><th scope="col">Fiesta</th><th scope="col">Dónde</th></tr></thead><tbody>
${sab.map(f => `<tr><td class="nb"><time datetime="${iso(IDX.get(f[0]))}">${cap(largo(IDX.get(f[0])))}</time></td><td>${esc(f[1])}</td><td>${esc(donde(f[3]))}</td></tr>`).join('\n')}
<tr><td>Varias fechas</td><td>Fiestas locales</td><td>${muSab.length.toLocaleString('es-ES')} de los ${nMun.toLocaleString('es-ES')} municipios comprobados tienen al menos una en sábado${muDos.length ? `, y ${muDos.length.toLocaleString('es-ES')}, las dos` : ''}</td></tr>
</tbody></table></div>
</section>
<section><h2>Cuántos festivos caen entre semana en cada comunidad</h2>
<p>De los 12 festivos de cada comunidad, estos son los que dan un día libre a quien trabaja de lunes a viernes. Faltan por sumar las 2 fiestas locales de cada municipio${CCAAS.some(c => c.an.festivos.length !== 12) ? ' y, en Canarias, la fiesta de cada isla' : ''}.</p>
<div class="scroll"><table class="datos"><thead><tr><th scope="col">Comunidad</th><th scope="col">De lunes a viernes</th><th scope="col">En sábado</th></tr></thead><tbody>
${CCAAS.map(c => `<tr><td><a href="${c.path}">${esc(c.nombre)}</a></td><td class="c">${c.an.festivos.filter(x => x.w >= 1 && x.w <= 5).length}</td><td>${enSab(c).map(x => corto(x.i)).join(', ')}</td></tr>`).join('\n')}
</tbody></table></div>
</section>
<section><h2>Y en las ciudades grandes, con sus fiestas locales</h2>
<div class="scroll"><table class="datos"><thead><tr><th scope="col">Ciudad</th><th scope="col">Festivos de lunes a viernes</th><th scope="col">Fiestas locales</th></tr></thead><tbody>
${grandes.map(l => `<tr><td><a href="${l.path}">${esc(l.nombre.replace(/ capital$/, ''))}</a></td><td class="c">${l.an.festivos.filter(x => x.w >= 1 && x.w <= 5).length} de ${l.an.festivos.length}</td><td>${l.propios.map(md => largo(IDX.get(md))).join(' y ')}</td></tr>`).join('\n')}
</tbody></table></div>
<p>Si tu municipio no está en la tabla, búscalo en las <a href="${RUTA_FL}">fiestas locales de ${YEAR}</a>.</p>
</section>
<div class="texto">
<section><h2>Qué pasa si un festivo cae en domingo</h2>
<p>El descanso pasa al lunes siguiente. Lo dice el <a href="${ET}" rel="noopener">artículo 37.2 del Estatuto de los Trabajadores</a>. Las comunidades pueden cambiar ese lunes por una fiesta propia, y por eso el lunes 16 de agosto de ${YEAR} no es festivo en todas partes.</p>
<p><strong>Es festivo el lunes 16 de agosto en:</strong> ${lista(con16.map(c => `<a href="${c.path}">${esc(c.nombre)}</a>`))}.</p>
<p><strong>No lo es en:</strong> ${lista(sin16.map(c => `<a href="${c.path}">${esc(c.nombre)}</a>`))}. Más detalles en la página del <a href="/16-de-agosto-${YEAR}/">16 de agosto</a>.</p>
</section>
<section><h2>Qué pasa si un festivo cae en sábado</h2>
<p>La ley no lo pasa al lunes. Si te corresponde o no un día libre a cambio depende de cómo trabajas:</p>
<ul>
<li><strong>Trabajas a turnos o de lunes a domingo</strong> y el festivo coincide con tu día de descanso: el Tribunal Supremo ha dicho en varias sentencias (la 570/2022 y la 372/2025, entre otras) que hay que compensar ese festivo.</li>
<li><strong>Trabajas de lunes a viernes</strong> y descansas todos los sábados: no hay una respuesta única. En 1993 el Supremo dijo que no en el caso de una empresa. El 19 de mayo de 2026 la Audiencia Nacional reconoció un día de descanso más en las empresas de atención telefónica (<a href="${SAN}" rel="noopener">sentencia 88/2026</a>). Esa sentencia no era firme: se podía recurrir ante el Tribunal Supremo. En ella se citan también las del Supremo.</li>
<li><strong>Tu convenio dice otra cosa mejor:</strong> manda el convenio. Muchos fijan las horas de trabajo del año, y la empresa reparte los días libres en su calendario laboral.</li>
</ul>
<p>Para saber qué te toca a ti, mira el calendario laboral de tu empresa y tu convenio, y pregunta a los representantes de los trabajadores o a un abogado laboralista. Esta página da información general, no asesoramiento.</p>
</section>
</div>
${faqHtml(qs)}
<p class="nota">Fuentes: <a href="${FUENTE_BOE.url}" rel="noopener">${esc(FUENTE_BOE.texto)}</a>, <a href="${ET}" rel="noopener">Estatuto de los Trabajadores</a> (BOE) y <a href="${SAN}" rel="noopener">sentencia 88/2026 de la Audiencia Nacional</a>. Consultado el 23 de diciembre de 2026.</p>
</div>`;
  pagina({ ruta: RUTA_FINDE, titulo: `Festivos en sábado ${YEAR}: ¿se pasan al lunes?`, desc: `Qué festivos de ${YEAR} caen en sábado o domingo, cuáles se pasan al lunes en cada comunidad y cuándo te deben un día libre a cambio.`, cuerpo, migas: [[`Festivos ${YEAR}`, `/festivos-${YEAR}/`], ['Festivos en sábado o domingo', RUTA_FINDE]], ldExtra: [faqLd(qs)] });
})();

// ---------- fuentes y aviso legal ----------
pagina({
  ruta: '/fuentes/', titulo: `Fuentes y método · ${MARCA}`, desc: `De dónde salen los festivos de ${MARCA}, cómo se calculan los puentes y los días laborables y cuándo se comprobaron los datos.`, migas: [['Fuentes y método', '/fuentes/']],
  cuerpo: `<section class="portada"><div class="ancho"><h1>Fuentes y método</h1><p class="entrada">De dónde sale cada fecha y cómo hacemos las cuentas.</p></div></section>
<div class="ancho texto">
<h2>Festivos nacionales y autonómicos</h2>
<p>Salen del anexo de la <a href="${FUENTE_BOE.url}" rel="noopener">${esc(FUENTE_BOE.texto)}</a>, referencia BOE-A-2026-21254. Ese anexo recoge las fiestas que cada comunidad y las ciudades de Ceuta y Melilla comunicaron al Ministerio de Trabajo. Las fiestas insulares de Canarias y el cambio del Valle de Arán están en las notas 1 y 2 del mismo anexo.</p>
<p>La web se genera con un programa que lee esa tabla y se niega a publicar si algo no cuadra: cada comunidad debe sumar 12 festivos (11 en Canarias, más el insular), ninguno puede caer en domingo y los puentes de referencia deben coincidir con el calendario.</p>
<h2>Fiestas locales</h2>
<p>Cada municipio tiene 2 fiestas locales que publica el boletín de su comunidad o provincia. Solo añadimos un municipio cuando hemos visto sus dos fechas en una publicación oficial, y enlazamos esa publicación en su página. Municipios añadidos hasta ahora:</p>
<ul>${[...GRUPOS.reduce((m, g) => { const k = g.parent.code + ' ' + g.fuente.url; const x = m.get(k); if (x) { x.nombres.push(g.nombre); x.n += g.lugares.length; } else m.set(k, { ...g, nombres: [g.nombre], n: g.lugares.length, porComarca: g.lugares.some(l => l.rotulo === 'comarca') }); return m; }, new Map()).values()].map(g => `<li><strong>${esc(g.parent.nombre)}${g.porComarca ? ` (${g.nombres.length} comarcas)` : g.nombres.filter(Boolean).length ? ` (${esc(lista(g.nombres.filter(Boolean)))})` : ''}</strong>, ${plural(g.n, 'municipio', 'municipios')}: <a href="${g.fuente.url}" rel="noopener">${esc(g.fuente.texto)}</a>. Comprobado el ${comprobadoTxt(g.comprobado)}. <a href="${g.parent.path}#locales">Ver la lista</a>.</li>`).join('')}</ul>
<p>Al cargar cada municipio el programa comprueba que la fecha existe, que no es ya festivo de su comunidad, que no cae en domingo y, cuando el boletín da el día de la semana, que coincide con el calendario. Cuando un boletín da fiestas distintas según la localidad y deja claro cuáles son las del núcleo que da nombre al municipio, el calendario es el de ese núcleo; en algunos municipios la página indica también las fechas de los demás núcleos. Si no queda claro, o una fecha no se lee bien, el municipio se queda fuera hasta poder confirmarlo.</p>
<h2>Puentes y días laborables</h2>
<p>Se calculan para una jornada de lunes a viernes. Un puente es un día laborable que queda solo entre dos días de descanso. Día laborable es cualquier día de lunes a viernes que no sea festivo. Si tu convenio cuenta los sábados o tiene otro calendario, tus cuentas serán distintas.</p>
<h2>Última comprobación</h2>
<p>Los datos nacionales y autonómicos se comprobaron contra el BOE el ${comprobadoTxt(COMPROBADO)}. Si ves un error, el calendario oficial es siempre el del boletín.</p>
</div>` });
pagina({
  ruta: '/aviso-legal/', titulo: `Aviso legal y privacidad · ${MARCA}`, desc: `Aviso legal y privacidad de ${MARCA}: web independiente, sin cookies ni recogida de datos personales.`, migas: [['Aviso legal y privacidad', '/aviso-legal/']],
  cuerpo: `<section class="portada"><div class="ancho"><h1>Aviso legal y privacidad</h1></div></section>
<div class="ancho texto">
<h2>Qué es esta web</h2>
<p>${MARCA} es una web informativa e independiente. No es una página oficial y no tiene relación con el Boletín Oficial del Estado ni con ninguna administración. La información es general: el calendario que vale para tu trabajo es el oficial y el de tu empresa.</p>
<h2>Titular</h2>
<p>El titular de ${MARCA} (festivospuentes.com) es Francisco Belmonte.</p>
<h2>Datos personales y cookies</h2>
<p>Esta web no pide datos personales, no tiene formularios de registro y no usa cookies. La calculadora funciona en tu navegador y no envía las fechas a ningún sitio. El alojamiento (GitHub Pages, de GitHub) registra datos técnicos de cada visita, como la dirección IP, para poder servir las páginas.</p>
<h2>Publicidad</h2>
<p>Ahora mismo la web no muestra publicidad. Está en revisión para mostrar anuncios de Google AdSense. Antes de que aparezca el primer anuncio, esta página explicará qué cookies se usan, y la web te preguntará si las aceptas o las rechazas.</p>
<h2>Contenido</h2>
<p>Las fechas de los festivos son datos públicos de los boletines oficiales. Puedes reutilizar los <a href="/datos/festivos-${YEAR}.json">datos en JSON</a> citando la fuente.</p>
</div>` });

// ---------- escritura ----------
fs.rmSync(OUT, { recursive: true, force: true });
const escribir = (rel, contenido) => { const f = path.join(OUT, rel); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, contenido); };
for (const p of paginas) escribir(path.join(p.ruta, 'index.html'), p.html);
for (const f of fs.readdirSync(path.join(__dirname, 'static'))) fs.copyFileSync(path.join(__dirname, 'static', f), (fs.mkdirSync(OUT, { recursive: true }), path.join(OUT, f)));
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
  return { y: YEAR, b, m, g: nombres };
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
const huella = html => require('crypto').createHash('sha1').update([/<title>[\s\S]*?<\/title>/, /<meta name="description"[^>]*>/, /<main id="contenido">[\s\S]*<\/main>/].map(r => (html.match(r) || [''])[0]).join('\n').replaceAll(HOY, '')).digest('hex').slice(0, 10);
const ANTES = fs.existsSync(ARCHIVO_CAMBIOS) ? JSON.parse(fs.readFileSync(ARCHIVO_CAMBIOS, 'utf8')) : {};
const CAMBIOS = Object.fromEntries(paginas.map(p => { const h = huella(p.html), a = ANTES[p.ruta]; return [p.ruta, a && a[0] === h ? a : [h, HOY]]; }));
fs.writeFileSync(ARCHIVO_CAMBIOS, '{\n' + Object.entries(CAMBIOS).map(([r, v]) => `${JSON.stringify(r)}:${JSON.stringify(v)}`).join(',\n') + '\n}\n');
// Mapa del sitio: las páginas principales y los municipios de 20.000 habitantes o más. Los municipios pequeños NO van en el mapa desde el
// 24 dic 2026: Google había leído unas 900 páginas y solo había aceptado 13, así que se le señala primero lo que más se busca.
// Siguen publicados y enlazados desde su provincia y su comunidad. sitemap.xml es el índice.
const mapa = ps => `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${ps.map(p => `<url><loc>${url(p.ruta)}</loc><lastmod>${CAMBIOS[p.ruta][1]}</lastmod></url>`).join('\n')}\n</urlset>\n`;
const RUTAS_MUNI = new Set(LUGARES.filter(l => l.kind === 'muni').map(l => l.path)), PAG = new Map(paginas.map(p => [p.ruta, p]));
const MAPAS = [['sitemap-principal.xml', paginas.filter(p => !RUTAS_MUNI.has(p.ruta))], ['sitemap-ciudades.xml', GRANDES.map(l => PAG.get(l.path))]];
if (GRANDES.length < 400 || MAPAS.some(x => x[1].some(p => !p))) throw new Error('Mapa del sitio incompleto');
for (const [f, ps] of MAPAS) escribir(f, mapa(ps));
escribir('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${MAPAS.map(([f, ps]) => `<sitemap><loc>${url('/' + f)}</loc><lastmod>${ps.map(p => CAMBIOS[p.ruta][1]).sort().pop()}</lastmod></sitemap>`).join('\n')}\n</sitemapindex>\n`);
escribir('robots.txt', `User-agent: *\nAllow: /\nDisallow: /src/\nDisallow: /imprimir/\n\nSitemap: ${url('/sitemap.xml')}\n`);
escribir('ads.txt', `google.com, ${ADSENSE}, DIRECT, f08c47fec0942fa0\n`);
// Clave de IndexNow (Bing y otros buscadores): el archivo debe estar en la raíz con la clave dentro.
const INDEXNOW = '8439c60864db50fff2c14624ba8fed85';
escribir(`${INDEXNOW}.txt`, INDEXNOW);
escribir('_headers', `/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  X-Frame-Options: SAMEORIGIN\n/estilos.css\n  Cache-Control: public, max-age=3600\n/app.js\n  Cache-Control: public, max-age=3600\n/ics/*\n  Content-Type: text/calendar; charset=utf-8\n/src/*\n  X-Robots-Tag: noindex\n  Cache-Control: no-store\n`);
escribir('_redirects', `${SITE !== NETLIFY_APP ? `${NETLIFY_APP}/* ${SITE}/:splat 301!\n` : ''}${BASE} / 301\n`);
// En GitHub Pages no hay _redirects: la carpeta de los calendarios lleva a la portada.
if (!paginas.some(x => x.ruta === BASE)) escribir(BASE.slice(1) + 'index.html', `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="robots" content="noindex"><link rel="canonical" href="${url('/')}"><meta http-equiv="refresh" content="0; url=/"><title>${MARCA}</title></head><body><p><a href="/">Ir al calendario laboral ${YEAR}</a></p></body></html>\n`);
// Copia del código en /src/: la siguiente publicación solo manda los archivos que cambian (herramientas/publicar.js).
const FUENTES = ['build.js', 'netlify.toml'].concat(...['data', 'static', 'herramientas'].map(d => fs.readdirSync(path.join(__dirname, d)).sort().map(f => `${d}/${f}`)));
for (const f of FUENTES) { const d = path.join(OUT, 'src', f); fs.mkdirSync(path.dirname(d), { recursive: true }); fs.copyFileSync(path.join(__dirname, f), d); }
escribir('src/manifest.json', JSON.stringify({ archivos: FUENTES }));
console.log(`OK: ${paginas.length} páginas, ${LUGARES.length} calendarios, sitio ${SITE}`);
