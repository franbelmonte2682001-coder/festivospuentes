// Festivos de 2026, para comparar con 2027. Fuente: Resolución de 17 de octubre de 2025, de la Dirección General de Trabajo
// (BOE núm. 259, de 28 de octubre de 2025, BOE-A-2025-21667), leída en boe.es el 24 dic 2026 (tabla del anexo, fila a fila).
const { ALL } = require('./festivos-2027.js');
const salvo = (...x) => ALL.filter(c => !x.includes(c));
const F26 = [
  ['01-01', 'Año Nuevo', ALL], ['01-06', 'Epifanía del Señor', ALL], ['02-28', 'Día de Andalucía', ['AND']], ['03-02', 'Día de les Illes Balears', ['BAL']],
  ['03-19', 'San José', ['GAL', 'MUR', 'NAV', 'PVA', 'VAL']], ['03-20', 'Fiesta del Eid Fitr', ['MEL']], ['04-02', 'Jueves Santo', salvo('CAT', 'VAL')], ['04-03', 'Viernes Santo', ALL],
  ['04-06', 'Lunes de Pascua', ['BAL', 'CLM', 'CAT', 'NAV', 'PVA', 'RIO', 'VAL']], ['04-23', 'San Jorge / Día de Aragón', ['ARA']], ['04-23', 'Fiesta de Castilla y León', ['CYL']],
  ['05-01', 'Fiesta del Trabajo', ALL], ['05-02', 'Fiesta de la Comunidad de Madrid', ['MAD']], ['05-27', 'Fiesta del Sacrificio', ['CEU', 'MEL']], ['05-30', 'Día de Canarias', ['CAN']],
  ['06-04', 'Corpus Christi', ['CLM']], ['06-09', 'Día de la Región de Murcia', ['MUR']], ['06-09', 'Día de La Rioja', ['RIO']], ['06-24', 'San Juan', ['CAT', 'GAL', 'VAL']],
  ['07-25', 'Santiago Apóstol', ['GAL', 'PVA']], ['07-28', 'Día de las Instituciones de Cantabria', ['CNT']], ['08-05', 'Nuestra Señora de África', ['CEU']], ['08-15', 'Asunción de la Virgen', ALL],
  ['09-02', 'Día de Ceuta', ['CEU']], ['09-08', 'Día de Asturias', ['AST']], ['09-08', 'Día de Extremadura', ['EXT']], ['09-11', 'Fiesta Nacional de Cataluña', ['CAT']], ['09-15', 'La Bien Aparecida', ['CNT']],
  ['10-09', 'Día de la Comunitat Valenciana', ['VAL']], ['10-12', 'Fiesta Nacional de España', ALL], ['11-02', 'Todos los Santos', ['AND', 'ARA', 'AST', 'CAN', 'CLM', 'CYL', 'EXT', 'MAD', 'NAV']],
  ['12-07', 'Día de la Constitución Española', salvo('BAL', 'CAN', 'CLM', 'CAT', 'GAL', 'NAV', 'PVA', 'VAL', 'CEU')], ['12-08', 'Inmaculada Concepción', ALL], ['12-25', 'Natividad del Señor', ALL], ['12-26', 'San Esteban', ['BAL', 'CAT']],
];
const FUENTE_2026 = { texto: 'Resolución de 17 de octubre de 2025 (BOE núm. 259, de 28 de octubre de 2025)', url: 'https://www.boe.es/diario_boe/txt.php?id=BOE-A-2025-21667' };
module.exports = { F26, FUENTE_2026 };
