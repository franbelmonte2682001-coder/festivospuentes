// Días inhábiles de 2027 a efectos de cómputo de plazos (Administración General del Estado).
// Fuente: Resolución de 5 de noviembre de 2026, de la Secretaría de Estado de Función Pública
// (BOE núm. 284, de 14 de noviembre de 2026, BOE-A-2026-23826). Anexo leído entero el 22-12-2026.
// Además de estos días, son inhábiles todos los sábados y domingos del año.
// 'todas' = en todo el territorio nacional; si no, códigos de comunidad (los de data/festivos-2027.js).
const INHABILES = [
  ['01-01', 'todas'],
  ['01-06', 'todas'],
  ['03-01', ['AND', 'BAL']],
  ['03-10', ['MEL']],
  ['03-19', ['GAL', 'MAD', 'MUR', 'VAL', 'NAV']],
  ['03-25', ['AND', 'ARA', 'AST', 'BAL', 'CAN', 'CNT', 'CLM', 'EXT', 'GAL', 'MUR', 'PVA', 'RIO', 'CYL', 'MAD', 'NAV', 'CEU', 'MEL']],
  ['03-26', 'todas'],
  ['03-29', ['BAL', 'CAT', 'PVA', 'RIO', 'NAV', 'VAL']],
  ['04-23', ['ARA', 'CYL']],
  ['05-17', ['GAL', 'CEU', 'MEL']],
  ['05-27', ['CLM']],
  ['05-31', ['CLM']],
  ['06-09', ['RIO', 'MUR']],
  ['06-24', ['CAT']],
  ['07-28', ['CNT']],
  ['08-05', ['CEU']],
  ['08-16', ['AND', 'ARA', 'AST', 'CAN', 'CYL', 'MAD']],
  ['09-08', ['AST', 'EXT']],
  ['09-15', ['CNT']],
  ['10-07', ['PVA']],
  ['10-11', ['EXT']],
  ['10-12', 'todas'],
  ['11-01', 'todas'],
  ['12-06', 'todas'],
  ['12-08', 'todas'],
];
const FUENTE_INHABILES = { texto: 'Resolución de 5 de noviembre de 2026, de la Secretaría de Estado de Función Pública, por la que se establece a efectos de cómputo de plazos, el calendario de días inhábiles en el ámbito de la Administración General del Estado para el año 2027 (BOE núm. 284, de 14 de noviembre de 2026)', url: 'https://www.boe.es/boe/dias/2026/11/14/pdfs/BOE-A-2026-23826.pdf' };
// Notas aclaratorias del anexo
const NOTAS_INHABILES = {
  CAN: 'Además, según el Decreto 115/2026 de Canarias, cada isla tiene su fiesta: El Hierro, 24 de septiembre; Fuerteventura, 17 de septiembre; Gran Canaria, 8 de septiembre; La Gomera, 4 de octubre; La Palma, 5 de agosto; Lanzarote y La Graciosa, 15 de septiembre; Tenerife, 2 de febrero.',
  CAT: 'En Arán, la fiesta del 29 de marzo (Lunes de Pascua) se cambia por el 17 de junio (Fiesta de Arán), según la Orden EMT/52/2026.',
};
module.exports = { INHABILES, FUENTE_INHABILES, NOTAS_INHABILES };
