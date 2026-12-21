// Festivos de 2027. Fuente: Resolución de 8 de octubre de 2026, de la Dirección General de Trabajo
// (BOE núm. 254, de 13 de octubre de 2026, BOE-A-2026-21254). Comprobado contra el anexo el 17-12-2026.
// Tipos: N = nacional, A = autonómica, I = insular, L = local.

const T = [
  // código, slug, nombre, "de …", "en …"
  ['AND', 'andalucia', 'Andalucía', 'de Andalucía', 'en Andalucía'],
  ['ARA', 'aragon', 'Aragón', 'de Aragón', 'en Aragón'],
  ['AST', 'asturias', 'Asturias', 'de Asturias', 'en Asturias'],
  ['BAL', 'baleares', 'Baleares', 'de Baleares', 'en Baleares'],
  ['CAN', 'canarias', 'Canarias', 'de Canarias', 'en Canarias'],
  ['CNT', 'cantabria', 'Cantabria', 'de Cantabria', 'en Cantabria'],
  ['CLM', 'castilla-la-mancha', 'Castilla-La Mancha', 'de Castilla-La Mancha', 'en Castilla-La Mancha'],
  ['CYL', 'castilla-y-leon', 'Castilla y León', 'de Castilla y León', 'en Castilla y León'],
  ['CAT', 'cataluna', 'Cataluña', 'de Cataluña', 'en Cataluña'],
  ['EXT', 'extremadura', 'Extremadura', 'de Extremadura', 'en Extremadura'],
  ['GAL', 'galicia', 'Galicia', 'de Galicia', 'en Galicia'],
  ['MAD', 'madrid', 'Comunidad de Madrid', 'de la Comunidad de Madrid', 'en la Comunidad de Madrid'],
  ['MUR', 'murcia', 'Región de Murcia', 'de la Región de Murcia', 'en la Región de Murcia'],
  ['NAV', 'navarra', 'Navarra', 'de Navarra', 'en Navarra'],
  ['PVA', 'pais-vasco', 'País Vasco', 'del País Vasco', 'en el País Vasco'],
  ['RIO', 'la-rioja', 'La Rioja', 'de La Rioja', 'en La Rioja'],
  ['VAL', 'comunidad-valenciana', 'Comunidad Valenciana', 'de la Comunidad Valenciana', 'en la Comunidad Valenciana'],
  ['CEU', 'ceuta', 'Ceuta', 'de Ceuta', 'en Ceuta'],
  ['MEL', 'melilla', 'Melilla', 'de Melilla', 'en Melilla'],
].map(([code, slug, nombre, de, en]) => ({ code, slug, nombre, de, en }));

const ALL = T.map(t => t.code);
const salvo = (...x) => ALL.filter(c => !x.includes(c));

// Una fila por cada fila del anexo del BOE.
const F = [
  ['01-01', 'Año Nuevo', 'N', ALL],
  ['01-06', 'Epifanía del Señor', 'N', ALL],
  ['03-01', 'Día de Andalucía', 'A', ['AND']],
  ['03-01', 'Día de les Illes Balears', 'A', ['BAL']],
  ['03-10', 'Fiesta del Eid Fitr', 'A', ['MEL']],
  ['03-19', 'San José', 'N', ['GAL', 'MAD', 'MUR', 'NAV', 'VAL']],
  ['03-25', 'Jueves Santo', 'N', salvo('CAT', 'VAL')],
  ['03-26', 'Viernes Santo', 'N', ALL],
  ['03-29', 'Lunes de Pascua', 'A', ['BAL', 'CAT', 'NAV', 'PVA', 'RIO', 'VAL']],
  ['04-23', 'San Jorge / Día de Aragón', 'A', ['ARA']],
  ['04-23', 'Fiesta de Castilla y León', 'A', ['CYL']],
  ['05-01', 'Fiesta del Trabajo', 'N', ALL],
  ['05-17', 'Día de las Letras Gallegas', 'A', ['GAL']],
  ['05-17', 'Eidul Adha (Fiesta del Sacrificio)', 'A', ['CEU']],
  ['05-17', 'Aid Al Adha (Fiesta del Sacrificio)', 'A', ['MEL']],
  ['05-27', 'Corpus Christi', 'A', ['CLM']],
  ['05-31', 'Día de Castilla-La Mancha', 'A', ['CLM']],
  ['06-09', 'Día de la Región de Murcia', 'A', ['MUR']],
  ['06-09', 'Día de La Rioja', 'A', ['RIO']],
  ['06-24', 'San Juan', 'A', ['CAT']],
  ['07-28', 'Día de las Instituciones de Cantabria', 'A', ['CNT']],
  ['08-05', 'Nuestra Señora de África', 'A', ['CEU']],
  ['08-16', 'Lunes siguiente a la Asunción de la Virgen', 'N', ['AND', 'ARA', 'AST', 'CAN', 'CYL', 'MAD']],
  ['09-08', 'Día de Asturias', 'A', ['AST']],
  ['09-08', 'Día de Extremadura', 'A', ['EXT']],
  ['09-11', 'Fiesta Nacional de Cataluña', 'A', ['CAT']],
  ['09-15', 'La Bien Aparecida', 'A', ['CNT']],
  ['10-07', 'Aniversario del primer Gobierno de Euskadi', 'A', ['PVA']],
  ['10-09', 'Día de la Comunitat Valenciana', 'A', ['VAL']],
  ['10-11', 'Festivo en sustitución del 15 de agosto', 'A', ['EXT']],
  ['10-12', 'Fiesta Nacional de España', 'N', ALL],
  ['11-01', 'Todos los Santos', 'N', ALL],
  ['12-06', 'Día de la Constitución Española', 'N', ALL],
  ['12-08', 'Inmaculada Concepción', 'N', ALL],
  ['12-25', 'Natividad del Señor', 'N', ALL],
];

// Notas aclaratorias 1 y 2 del anexo del BOE.
const ZONAS = [
  { parent: 'CAN', slug: 'tenerife', nombre: 'Tenerife', de: 'de Tenerife', en: 'en Tenerife', tipo: 'isla', add: [['02-02', 'Virgen de la Candelaria', 'I']] },
  { parent: 'CAN', slug: 'gran-canaria', nombre: 'Gran Canaria', de: 'de Gran Canaria', en: 'en Gran Canaria', tipo: 'isla', add: [['09-08', 'Nuestra Señora del Pino', 'I']] },
  { parent: 'CAN', slug: 'la-palma', nombre: 'La Palma', de: 'de La Palma', en: 'en La Palma', tipo: 'isla', add: [['08-05', 'Nuestra Señora de las Nieves', 'I']] },
  { parent: 'CAN', slug: 'lanzarote', nombre: 'Lanzarote y La Graciosa', de: 'de Lanzarote y La Graciosa', en: 'en Lanzarote y La Graciosa', tipo: 'isla', add: [['09-15', 'Nuestra Señora de los Volcanes', 'I']] },
  { parent: 'CAN', slug: 'fuerteventura', nombre: 'Fuerteventura', de: 'de Fuerteventura', en: 'en Fuerteventura', tipo: 'isla', add: [['09-17', 'Nuestra Señora de la Peña', 'I']] },
  { parent: 'CAN', slug: 'el-hierro', nombre: 'El Hierro', de: 'de El Hierro', en: 'en El Hierro', tipo: 'isla', add: [['09-24', 'Nuestra Señora de los Reyes', 'I']] },
  { parent: 'CAN', slug: 'la-gomera', nombre: 'La Gomera', de: 'de La Gomera', en: 'en La Gomera', tipo: 'isla', add: [['10-04', 'Nuestra Señora de Guadalupe', 'I']] },
  { parent: 'CAT', slug: 'valle-de-aran', nombre: 'Valle de Arán', de: 'del Valle de Arán', en: 'en el Valle de Arán', tipo: 'territorio', remove: ['03-29'], add: [['06-17', 'Fiesta de Arán', 'A']] },
];

const FUENTE_BOE = {
  texto: 'Resolución de 8 de octubre de 2026, de la Dirección General de Trabajo (BOE núm. 254, de 13 de octubre de 2026)',
  url: 'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-21254',
};

module.exports = { YEAR: 2027, COMPROBADO: '2026-12-17', T, ALL, F, ZONAS, FUENTE_BOE };
