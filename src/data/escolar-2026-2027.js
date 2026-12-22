// Calendario escolar del curso 2026-2027, solo de comunidades cuya orden oficial hemos leído.
// Formato de cada comunidad (la clave es el id de la comunidad):
//   fuentes: [{ texto, url }]  la orden oficial (o una copia fiel publicada por otra administración)
//   aplica:  a qué enseñanzas se refiere la lista de días sin clase
//   etapas:  [[enseñanza, empiezan (o null si la orden leída no lo dice), acaban]]
//   sinClase: [[desde, hasta, qué, tipo]]  tipo: 'nav' (Navidad) o 'ss' (Semana Santa)
//   zonas:   [[nombre, [[desde, hasta, qué]]]]  días que cambian según la provincia
//   minimos: true si la orden solo fija mínimos y cada colegio pone sus fechas
//   notas:   lo que falta (fiestas locales, días de libre disposición…)
// Los festivos de 2027 de cada comunidad se añaden solos desde los datos del calendario laboral.
// Regla: si un dato no está claro en la orden, no se pone.
module.exports = {
  madrid: {
    fuentes: [{ texto: 'Orden 2034/2026, de 25 de mayo, de la Consejera de Educación, Ciencia y Universidades (BOCM núm. 131, de 4 de junio de 2026)', url: 'https://www.bocm.es/boletin/CM_Orden_BOCM/2026/06/04/BOCM-20260604-13.PDF' }],
    aplica: 'En Infantil, Primaria, Educación Especial, ESO, Bachillerato y FP.',
    etapas: [
      ['Segundo ciclo de Infantil, Primaria y Educación Especial', '2026-09-07', '2027-06-18'],
      ['ESO, Bachillerato y Formación Profesional', '2026-09-08', '2027-06-18'],
      ['Primer ciclo de Infantil (escuelas infantiles y casas de niños)', '2026-09-07', '2027-07-30'],
      ['Escuelas Oficiales de Idiomas', '2026-09-08', '2027-06-25'],
      ['Educación de Personas Adultas', '2026-09-21', '2027-06-18'],
    ],
    sinClase: [
      ['2026-10-12', '2026-10-12', 'Fiesta Nacional'],
      ['2026-11-02', '2026-11-02', 'Todos los Santos (trasladado al lunes)'],
      ['2026-12-07', '2026-12-08', 'Puente de la Constitución y la Inmaculada'],
      ['2026-12-23', '2027-01-08', 'Vacaciones de Navidad (del 23 de diciembre al 6 de enero) y días no lectivos 7 y 8 de enero', 'nav'],
      ['2027-02-12', '2027-02-15', 'Días no lectivos (viernes 12 y lunes 15 de febrero)'],
      ['2027-03-19', '2027-03-29', 'Vacaciones de Semana Santa (del 20 al 28 de marzo) y días no lectivos 19 y 29 de marzo', 'ss'],
    ],
    notas: 'Además, no hay clase en las fiestas locales de cada municipio. Los colegios concertados pueden cambiar uno de los días no lectivos por la fiesta de su patrón.',
  },

  cataluna: {
    fuentes: [{ texto: "Ordre EDF/66/2026, de 22 d'abril, del Departament d'Educació i Formació Professional (DOGC núm. 9653, de 27 de abril de 2026). Copia publicada por la Paeria de Lleida", url: 'https://educacio.paeria.cat/ca/escolaritzacio/copy_of_calendari-escolar/ordre-edf662026-de-22-dabril-per-la-qual-sestableix-el-calendari-escolar-dels-cursos-2026-2027-2027-2028-2028-2029.pdf' }],
    aplica: 'En Infantil, Primaria, ESO y Bachillerato.',
    etapas: [
      ['Segundo ciclo de Infantil, Primaria y ESO', '2026-09-08', '2027-06-21'],
      ['1.º de Bachillerato', '2026-09-08', '2027-06-17'],
    ],
    sinClase: [
      ['2026-09-11', '2026-09-11', 'Diada Nacional de Catalunya'],
      ['2026-10-12', '2026-10-12', 'Fiesta Nacional'],
      ['2026-12-08', '2026-12-08', 'Inmaculada'],
      ['2026-12-22', '2027-01-07', 'Vacaciones de Navidad', 'nav'],
      ['2027-03-20', '2027-03-29', 'Vacaciones de Semana Santa', 'ss'],
    ],
    notas: 'Además, cada escuela elige 4 días de libre disposición y no hay clase en las 2 fiestas locales de cada municipio. La FP empieza como tarde el 14 de septiembre, según el centro.',
  },

  'comunidad-valenciana': {
    fuentes: [{ texto: 'Resolución de 15 de junio de 2026, de la Dirección General de Centros Docentes (DOGV núm. 10387, de 18 de junio de 2026). Copia publicada por el Ayuntamiento de Alicante', url: 'https://www.alicante.es/sites/default/files/documentos/202607/calendario-escolar-26-27.pdf' }],
    aplica: 'En Infantil, Primaria, ESO, Bachillerato y FP.',
    etapas: [
      ['Infantil, Primaria, ESO, Bachillerato y FP', '2026-09-09', '2027-06-18'],
      ['Educación de Personas Adultas y enseñanzas de música, danza y artes', '2026-09-14', '2027-06-11'],
      ['Enseñanzas deportivas', '2026-09-21', '2027-06-18'],
      ['Escuelas Oficiales de Idiomas', '2026-09-28', '2027-06-18'],
    ],
    sinClase: [
      ['2026-10-09', '2026-10-09', 'Día de la Comunitat Valenciana'],
      ['2026-10-12', '2026-10-12', 'Fiesta Nacional'],
      ['2026-12-08', '2026-12-08', 'Inmaculada'],
      ['2026-12-22', '2027-01-06', 'Vacaciones de Navidad', 'nav'],
      ['2027-03-19', '2027-03-19', 'San José'],
      ['2027-03-25', '2027-04-05', 'Vacaciones de Pascua', 'ss'],
    ],
    notas: 'Además, cada municipio puede fijar hasta 3 días no lectivos y no hay clase en sus fiestas locales.',
  },

  galicia: {
    fuentes: [{ texto: 'Orden de 4 de junio de 2026 por la que se aprueba el calendario escolar para el curso 2026/27 (DOG núm. 110, de 15 de junio de 2026). Copia publicada por el Concello da Coruña', url: 'https://www.coruna.gal/descarga/1453921314408/orden-de-14-de-junio_calendario-escolar-2026_27.pdf' }],
    aplica: 'En Infantil, Primaria, ESO, Bachillerato y FP.',
    etapas: [
      ['Infantil, Primaria, ESO, Bachillerato y primeros cursos de FP', '2026-09-09', '2027-06-21'],
    ],
    sinClase: [
      ['2026-10-12', '2026-10-12', 'Fiesta Nacional'],
      ['2026-12-07', '2026-12-08', 'Día do Ensino (7) e Inmaculada (8)'],
      ['2026-12-22', '2027-01-07', 'Vacaciones de Navidad', 'nav'],
      ['2027-02-08', '2027-02-10', 'Entroido (Carnaval)'],
      ['2027-03-19', '2027-03-29', 'Vacaciones de Semana Santa (del 22 al 29 de marzo) y San José, el 19', 'ss'],
    ],
    notas: 'En los segundos cursos de FP las clases acaban el 15 de junio de 2027. Cada centro puede pedir 1 o 2 días no lectivos más y no hay clase en las fiestas locales de cada municipio.',
  },

  'castilla-y-leon': {
    fuentes: [{ texto: 'Orden EDU/478/2026, de 25 de mayo, de la Consejería de Educación (BOCYL de 28 de mayo de 2026)', url: 'https://www.educa.jcyl.es/es/informacion/calendario-escolar-2026-2027.ficheros/1894435-Calendario_Escolar_2026_2027.pdf' }],
    aplica: 'En Infantil, Primaria, ESO, Bachillerato y FP.',
    etapas: [
      ['Infantil, Primaria y Educación Especial', '2026-09-09', '2027-06-24'],
      ['ESO', '2026-09-15', '2027-06-24'],
      ['1.º de Bachillerato y FP', '2026-09-15', '2027-06-17'],
      ['2.º de Bachillerato', '2026-09-15', '2027-05-21'],
    ],
    sinClase: [
      ['2026-10-12', '2026-10-12', 'Fiesta Nacional'],
      ['2026-10-30', '2026-10-30', 'Día del Docente'],
      ['2026-11-02', '2026-11-02', 'Todos los Santos (trasladado al lunes)'],
      ['2026-12-07', '2026-12-08', 'Puente de la Constitución y la Inmaculada'],
      ['2026-12-23', '2027-01-10', 'Vacaciones de Navidad', 'nav'],
      ['2027-02-08', '2027-02-09', 'Carnaval'],
      ['2027-03-20', '2027-03-30', 'Vacaciones de Semana Santa', 'ss'],
      ['2027-04-23', '2027-04-23', 'Fiesta de Castilla y León'],
    ],
    notas: 'Además, no hay clase en las fiestas locales de cada municipio.',
  },

  'pais-vasco': {
    minimos: true,
    fuentes: [{ texto: 'Resolución de la Viceconsejera de Políticas Educativas sobre el calendario escolar del curso 2026-2027, de 21 de abril de 2026', url: 'https://www.euskadi.eus/contenidos/informacion/cee_organizacioncentros_calend/es_def/adjuntos/2026_2027/Resolucion-calendario-Primaria-2026_27-cast-.pdf' }],
    aplica: 'Lo mínimo que deben respetar todos los colegios de Infantil y Primaria.',
    etapas: [
      ['Infantil y Primaria', '2026-09-07', '2027-06-18'],
    ],
    sinClase: [
      ['2026-10-12', '2026-10-12', 'Fiesta Nacional'],
      ['2026-12-08', '2026-12-08', 'Inmaculada'],
      ['2026-12-24', '2027-01-06', 'Vacaciones de Navidad (como mínimo)', 'nav'],
      ['2027-03-25', '2027-03-29', 'Vacaciones de Semana Santa (como mínimo)', 'ss'],
    ],
    notas: 'Cada colegio aprueba su propio calendario respetando estos mínimos, así que sus vacaciones pueden empezar antes o acabar después. Pregunta en tu centro las fechas exactas.',
  },

  aragon: {
    fuentes: [{ texto: 'Resolución de 29 de abril de 2025, del Director General de Planificación, Centros y Formación Profesional, que aprueba los calendarios de los cursos 2025-2026 y 2026-2027 (BOA núm. 88, de 12 de mayo de 2025)', url: 'https://conservatoriodetarazona.catedu.es/wp-content/uploads/sites/117/2025/05/Calendario-escolar-cusrsos-25-26-y-26-27.pdf' }],
    aplica: 'En Infantil, Primaria, ESO, Bachillerato y FP.',
    etapas: [
      ['Infantil, Primaria, Educación Especial y ESO', '2026-09-08', '2027-06-18'],
      ['Bachillerato', '2026-09-09', '2027-06-18'],
      ['FP presencial', '2026-09-10', '2027-06-18'],
      ['Educación de Personas Adultas', '2026-09-14', '2027-06-18'],
    ],
    sinClase: [
      ['2026-10-12', '2026-10-12', 'Fiesta Nacional'],
      ['2026-11-02', '2026-11-02', 'Todos los Santos (trasladado al lunes)'],
      ['2026-12-07', '2026-12-08', 'Puente de la Constitución y la Inmaculada'],
      ['2026-12-23', '2027-01-06', 'Vacaciones de Navidad', 'nav'],
      ['2027-03-25', '2027-04-02', 'Vacaciones de Semana Santa', 'ss'],
      ['2027-04-23', '2027-04-23', 'San Jorge, Día de Aragón'],
    ],
    zonas: [
      ['Provincia de Huesca', [['2027-02-18', '2027-02-19', 'Días no lectivos'], ['2027-05-03', '2027-05-03', 'Día no lectivo']]],
      ['Provincia de Teruel', [['2027-02-18', '2027-02-19', 'Días no lectivos'], ['2027-04-26', '2027-04-26', 'Día no lectivo']]],
      ['Provincia de Zaragoza', [['2026-10-13', '2026-10-14', 'Días no lectivos'], ['2027-05-03', '2027-05-03', 'Día no lectivo']]],
    ],
    notas: 'Además, no hay clase en las fiestas locales de cada municipio.',
  },

  murcia: {
    fuentes: [{ texto: 'Resolución de 8 de junio de 2026, de la Dirección General de Centros Educativos e Infraestructuras (BORM núm. 132, de 11 de junio de 2026)', url: 'https://www.borm.es/services/anuncio/ano/2026/numero/2748/pdf?id=843430' }],
    aplica: 'En Infantil, Primaria, ESO, Bachillerato y FP.',
    etapas: [
      ['Infantil, Primaria y Educación Especial', '2026-09-08', '2027-06-22'],
      ['ESO, FP Básica, Bachillerato y Educación de Personas Adultas', '2026-09-10', '2027-06-21'],
      ['FP de grado medio y superior', '2026-09-14', '2027-06-21'],
    ],
    sinClase: [
      ['2026-10-12', '2026-10-12', 'Fiesta Nacional'],
      ['2026-12-08', '2026-12-08', 'Inmaculada'],
      ['2026-12-23', '2027-01-06', 'Vacaciones de Navidad (del 24 de diciembre al 6 de enero) y día no lectivo 23 de diciembre', 'nav'],
      ['2027-03-22', '2027-03-29', 'Vacaciones de Semana Santa', 'ss'],
    ],
    notas: 'Además, cada municipio tiene 2 fiestas locales y 3 días no lectivos más, y cada enseñanza tiene un día sin clase por la fiesta de su patrón.',
  },

  canarias: {
    fuentes: [
      { texto: 'Resolución de 17 de marzo de 2026, que establece el calendario escolar del curso 2026-2027 (BOC núm. 61, de 30 de marzo de 2026)', url: 'https://www.gobiernodecanarias.org/boc/2026/061/1025.html' },
      { texto: 'Resolución de 10 de abril de 2026, que corrige las fechas de Navidad (BOC núm. 75, de 20 de abril de 2026)', url: 'https://www.gobiernodecanarias.org/boc/2026/075/1240.html' },
      { texto: 'Calendario escolar 2026/2027 de la Consejería de Educación (gráfico orientativo)', url: 'https://www.gobiernodecanarias.org/cmsgob1/export/sites/educacion/web/_galerias/descargas/otros/calendario_escolar_26_27.pdf' },
    ],
    aplica: 'En los colegios e institutos de todas las islas.',
    etapas: [
      ['Infantil, Primaria, ESO y 1.º de Bachillerato', null, '2027-06-22'],
    ],
    sinClase: [
      ['2026-12-07', '2026-12-08', 'Día del Enseñante y del Estudiante (7) e Inmaculada (8)'],
      ['2026-12-23', '2027-01-08', 'Vacaciones de Navidad', 'nav'],
      ['2027-03-22', '2027-03-26', 'Vacaciones de Semana Santa', 'ss'],
    ],
    notas: 'Además, no hay clase en la fiesta de tu isla ni en las fiestas locales de tu municipio, y cada centro puede fijar hasta 4 días no lectivos más.',
  },

  cantabria: {
    fuentes: [{ texto: 'Orden EDU/10/2026, de 24 de marzo, de la Consejería de Educación, Formación Profesional y Universidades (BOC núm. 75, de 21 de abril de 2026). Copia del boletín', url: 'https://www.laboral-social.com/sites/laboral-social.com/files/calendario-escolar-cantabria-2026-2027.pdf' }],
    aplica: 'En Infantil, Primaria, ESO, Bachillerato y FP.',
    etapas: [
      ['Infantil, Primaria y Educación Especial', '2026-09-08', '2027-06-23'],
      ['ESO, Bachillerato y FP', '2026-09-09', '2027-06-24'],
    ],
    sinClase: [
      ['2026-10-12', '2026-10-12', 'Fiesta Nacional'],
      ['2026-11-02', '2026-11-06', 'Semana sin clase de noviembre'],
      ['2026-12-08', '2026-12-08', 'Inmaculada'],
      ['2026-12-23', '2027-01-08', 'Vacaciones de Navidad', 'nav'],
      ['2027-02-10', '2027-02-12', 'Días no lectivos de febrero'],
      ['2027-03-22', '2027-03-26', 'Semana sin clase de Semana Santa', 'ss'],
      ['2027-05-03', '2027-05-04', 'Días no lectivos de mayo'],
    ],
    notas: 'Además, no hay clase en las fiestas locales de cada municipio.',
  },

  asturias: {
    fuentes: [{ texto: 'Resolución de 13 de mayo de 2026, de la Consejería de Educación (BOPA núm. 103, de 1 de junio de 2026)', url: 'https://www.asturias.es/bopa/2026/06/01/2026-04361.pdf' }],
    aplica: 'En Infantil, Primaria, ESO y Bachillerato.',
    etapas: [
      ['Infantil, Primaria, ESO y Bachillerato', '2026-09-09', '2027-06-23'],
      ['Formación Profesional', '2026-09-14', '2027-06-18'],
    ],
    sinClase: [
      ['2026-10-12', '2026-10-12', 'Fiesta Nacional'],
      ['2026-10-30', '2026-10-30', 'Día no lectivo'],
      ['2026-11-03', '2026-11-04', 'Días no lectivos'],
      ['2026-12-08', '2026-12-08', 'Inmaculada'],
      ['2026-12-23', '2027-01-10', 'Vacaciones de Navidad', 'nav'],
      ['2027-02-08', '2027-02-09', 'Antroxu (Carnaval)'],
      ['2027-03-22', '2027-03-28', 'Vacaciones de Semana Santa', 'ss'],
      ['2027-04-30', '2027-05-03', 'Días no lectivos (viernes 30 de abril y lunes 3 de mayo)'],
    ],
    notas: 'Además, no hay clase en las fiestas locales de cada municipio.',
  },

  extremadura: {
    fuentes: [{ texto: 'Resolución de 15 de junio de 2026, por la que se aprueba el calendario escolar del curso 2026/2027 (DOE núm. 116, de 18 de junio de 2026)', url: 'https://doe.juntaex.es/pdfs/doe/2026/1160o/26061567.pdf' }],
    aplica: 'En Infantil, Primaria, Educación Especial, ESO, Bachillerato y FP.',
    etapas: [
      ['Infantil, Primaria, Educación Especial y ESO', '2026-09-10', '2027-06-18'],
      ['1.º de Bachillerato', '2026-09-11', '2027-06-17'],
      ['2.º de Bachillerato', '2026-09-11', '2027-05-07'],
      ['FP de grado medio y superior', '2026-09-10', '2027-06-04'],
    ],
    sinClase: [
      ['2026-10-12', '2026-10-12', 'Fiesta Nacional'],
      ['2026-11-02', '2026-11-02', 'Día no lectivo'],
      ['2026-12-07', '2026-12-08', 'Puente de la Constitución y la Inmaculada'],
      ['2026-12-23', '2027-01-07', 'Vacaciones de Navidad', 'nav'],
      ['2027-01-29', '2027-01-29', 'Día del Docente'],
      ['2027-02-08', '2027-02-09', 'Carnaval'],
      ['2027-03-22', '2027-03-29', 'Vacaciones de Semana Santa', 'ss'],
    ],
    notas: 'Además, no hay clase en las fiestas locales de cada municipio.',
  },

  'castilla-la-mancha': {
    fuentes: [{ texto: 'Orden 79/2026, de 26 de mayo, de la Consejería de Educación, Cultura y Deportes (DOCM núm. 104, de 3 de junio de 2026), con las fechas que recoge la resolución provincial de Ciudad Real', url: 'https://educacion.castillalamancha.es/sites/default/files/2026-06/RESOLUCI%C3%93N%20CALENDARIO%20ESCOLAR%20PROVINCIAL%20CIUDAD%20REAL%2026-27.pdf' }],
    aplica: 'En Infantil, Primaria, ESO, Bachillerato y FP de toda la comunidad.',
    etapas: [
      ['Infantil, Primaria, Educación Especial y ESO', '2026-09-08', '2027-06-22'],
      ['Bachillerato (2.º acaba según las fechas de la PAU)', '2026-09-08', '2027-06-22'],
      ['Formación Profesional y Educación de Personas Adultas', '2026-09-08', '2027-06-22'],
      ['Escuelas Oficiales de Idiomas', '2026-09-23', '2027-06-22'],
    ],
    sinClase: [
      ['2026-11-20', '2026-11-20', 'Día de la Enseñanza'],
      ['2026-12-08', '2026-12-08', 'Inmaculada'],
      ['2026-12-23', '2027-01-08', 'Vacaciones de Navidad', 'nav'],
      ['2027-03-22', '2027-03-29', 'Vacaciones de Semana Santa', 'ss'],
    ],
    notas: 'Cada provincia añade sus propios días sin clase (en Ciudad Real, por ejemplo, el 8 y el 9 de febrero y el 28 de mayo de 2027) y cada municipio tiene 2 fiestas locales. Consulta la resolución de tu provincia en la web de la Consejería.',
  },

  baleares: {
    fuentes: [{ texto: 'Resolución del consejero de Educación y Universidades de 27 de marzo de 2026 (BOIB núm. 41, de 31 de marzo de 2026), modificada por la de 25 de junio de 2026 (BOIB núm. 82), en la web de la Conselleria', url: 'https://www.caib.es/sites/planificacioicentres/es/calendari_escolar_2023-2024/' }],
    aplica: 'En Infantil, Primaria, Educación Especial, ESO y Bachillerato.',
    etapas: [
      ['Infantil, Primaria, Educación Especial, ESO y Bachillerato', '2026-09-10', '2027-06-18'],
      ['2.º de Bachillerato', '2026-09-10', '2027-05-20'],
    ],
    sinClase: [
      ['2026-10-12', '2026-10-12', 'Fiesta Nacional'],
      ['2026-12-08', '2026-12-08', 'Inmaculada'],
      ['2026-12-23', '2027-01-06', 'Vacaciones de Navidad', 'nav'],
      ['2027-02-26', '2027-02-26', 'Fiesta escolar unificada'],
      ['2027-03-25', '2027-04-04', 'Vacaciones de Pascua', 'ss'],
    ],
    notas: 'Además, cada centro puede fijar 2 días festivos de libre disposición y no hay clase en las fiestas locales de cada municipio.',
  },

  melilla: {
    fuentes: [{ texto: 'Resolución del Director General de Planificación y Gestión Educativa del Ministerio de Educación, Formación Profesional y Deportes por la que se establece el calendario escolar 2026-2027 en Melilla (firmada el 10 de junio de 2026)', url: 'https://www.educacionfpydeportes.gob.es/gl/dam/jcr:97a96fff-bae7-4388-a5ec-bb6b7e564abc/resolucion-calendario-escolar-26-27.pdf' }],
    aplica: 'En los centros sostenidos con fondos públicos.',
    etapas: [
      ['Infantil, Primaria, Educación Especial, ESO y Bachillerato', '2026-09-09', '2027-06-23'],
      ['FP presencial y Artes Plásticas y Diseño', '2026-09-14', '2027-06-23'],
      ['Educación de Personas Adultas, Escuelas Oficiales de Idiomas y Música', '2026-09-24', '2027-06-23'],
    ],
    sinClase: [
      ['2026-09-17', '2026-09-17', 'Día de Melilla'],
      ['2026-09-21', '2026-09-21', 'Día de libre disposición'],
      ['2026-10-12', '2026-10-12', 'Fiesta Nacional'],
      ['2026-11-02', '2026-11-02', 'Día de libre disposición'],
      ['2026-12-07', '2026-12-08', 'Lunes siguiente al Día de la Constitución e Inmaculada'],
      ['2026-12-23', '2027-01-08', 'Vacaciones de Navidad (del 23 de diciembre al 7 de enero) y día de libre disposición 8 de enero', 'nav'],
      ['2027-03-09', '2027-03-09', 'Final del Ramadán'],
      ['2027-03-22', '2027-04-02', 'Vacaciones de Semana Santa (del 22 al 26 de marzo) y días de libre disposición del 29 de marzo al 2 de abril', 'ss'],
      ['2027-05-17', '2027-05-17', 'Fiesta del Sacrificio (Eid al-Adha)'],
    ],
    notas: 'Es el calendario de los centros sostenidos con fondos públicos de Melilla.',
  },

  ceuta: {
    fuentes: [{ texto: 'Calendario escolar 2026-2027 de la Dirección Provincial del Ministerio de Educación, Formación Profesional y Deportes en Ceuta (publicado el 12 de junio de 2026)', url: 'https://www.educacionfpydeportes.gob.es/dam/jcr:a9cf685a-32f4-480f-8878-c06cae54fc37/26-070-01-calendario-escolar-26-27-v1-2.pdf' }],
    aplica: 'En los centros docentes no universitarios de Ceuta.',
    etapas: [
      ['Infantil, Primaria, Educación Especial, ESO y Bachillerato', '2026-09-08', '2027-06-23'],
      ['Formación Profesional, Escuela Oficial de Idiomas y Artes Plásticas', '2026-09-10', '2027-06-23'],
      ['Educación de Personas Adultas', '2026-09-23', '2027-06-23'],
    ],
    sinClase: [
      ['2026-09-02', '2026-09-02', 'Día de Ceuta'],
      ['2026-10-12', '2026-10-12', 'Fiesta Nacional'],
      ['2026-11-02', '2026-11-03', 'Días de libre disposición'],
      ['2026-12-07', '2026-12-08', 'Día de libre disposición e Inmaculada'],
      ['2026-12-23', '2027-01-08', 'Vacaciones de Navidad (del 23 de diciembre al 7 de enero) y día de libre disposición 8 de enero', 'nav'],
      ['2027-02-12', '2027-02-12', 'Día de libre disposición'],
      ['2027-03-10', '2027-03-10', 'Día festivo'],
      ['2027-03-22', '2027-04-02', 'Vacaciones de Semana Santa (del 22 al 26 de marzo) y días de libre disposición del 29 de marzo al 2 de abril', 'ss'],
      ['2027-05-17', '2027-05-18', 'Fiesta del Sacrificio (17) y día de libre disposición (18)'],
    ],
    // Datos leídos del PDF oficial (calendario en imagen): el color de cada día se sacó de los rectángulos del propio PDF con pdf.js. Inicio 8 sep, fin 23 jun y 2-3 nov y 7-8 dic contrastados con El Faro de Ceuta.
    notas: 'Es el calendario de los centros docentes no universitarios de Ceuta.',
  },

  // Andalucía: cada Delegación Territorial aprueba el calendario de su provincia (Decreto 301/2009).
  'andalucia-almeria': {
    ccaa: 'andalucia', provincia: 'Almería', slug: 'almeria',
    fuentes: [{ texto: 'Resolución de la Delegación Territorial de Desarrollo Educativo y Formación Profesional en Almería por la que se aprueba el calendario escolar del curso 2026-2027', url: 'https://www.juntadeandalucia.es/educacion/portales/documents/1183913/3343033/Resoluci%C3%B3n_calendario_escolar_26_27_Almer%C3%ADa(F).pdf/fb0a8b29-7d79-13a6-dd6d-caf9340047ef' }],
    aplica: 'En Infantil, Primaria, Educación Especial, ESO, Bachillerato y FP de la provincia.',
    etapas: [
      ['Segundo ciclo de Infantil, Primaria y Educación Especial', '2026-09-10', '2027-06-22'],
      ['ESO y 1.º de Bachillerato', '2026-09-15', '2027-06-22'],
      ['2.º de Bachillerato', '2026-09-15', '2027-05-24'],
    ],
    sinClase: [
      ['2026-10-09', '2026-10-09', 'Día no lectivo provincial'],
      ['2026-10-30', '2026-10-30', 'Día no lectivo provincial'],
      ['2026-12-23', '2027-01-06', 'Vacaciones de Navidad (del 24 de diciembre al 6 de enero) y día no lectivo 23 de diciembre', 'nav'],
      ['2027-02-26', '2027-02-26', 'Día de la Comunidad Educativa'],
      ['2027-03-22', '2027-03-29', 'Vacaciones de Semana Santa (del 21 al 28 de marzo) y día no lectivo 29 de marzo', 'ss'],
      ['2027-04-30', '2027-04-30', 'Día no lectivo provincial'],
    ],
    notas: 'Las fiestas locales de cada municipio tampoco son lectivas. Si una cae en día de clase, el colegio puede pedir cambiarla por uno de los días no lectivos provinciales (9 y 30 de octubre, 23 de diciembre, 26 de febrero, 29 de marzo y 30 de abril), así que esos días pueden variar en tu municipio.',
  },
  'andalucia-cadiz': {
    ccaa: 'andalucia', provincia: 'Cádiz', slug: 'cadiz',
    fuentes: [{ texto: 'Calendario escolar 2026-2027 de la provincia de Cádiz, anexo a la resolución de la Delegación Territorial de Desarrollo Educativo y Formación Profesional en Cádiz (29 de mayo de 2026)', url: 'https://www.juntadeandalucia.es/educacion/portales/documents/1197071/0/CALENDARIO%20ESCOLAR%202026_2027.pdf/a55f8427-74f2-8211-eca1-20044826ba52?version=1.0' }],
    aplica: 'En Infantil, Primaria, Educación Especial, ESO, Bachillerato y FP de la provincia.',
    etapas: [
      ['Segundo ciclo de Infantil, Primaria y Educación Especial', '2026-09-10', '2027-06-23'],
      ['ESO, Bachillerato y FP', '2026-09-15', '2027-06-23'],
    ],
    sinClase: [
      ['2026-12-23', '2027-01-08', 'Vacaciones de Navidad', 'nav'],
      ['2027-03-22', '2027-03-28', 'Vacaciones de Semana Santa', 'ss'],
      ['2027-04-30', '2027-04-30', 'Día de la Comunidad Educativa'],
    ],
    notas: 'Además, no hay clase en las fiestas locales y cada localidad puede tener sus propios días no lectivos, que pide su Ayuntamiento.',
  },
  'andalucia-cordoba': {
    ccaa: 'andalucia', provincia: 'Córdoba', slug: 'cordoba',
    fuentes: [{ texto: 'Resolución de la Delegación Territorial de Desarrollo Educativo y Formación Profesional en Córdoba por la que se aprueban el calendario y la jornada escolar del curso 2026-2027 (firmada el 21 de mayo de 2026)', url: 'https://www.juntadeandalucia.es/educacion/portales/documents/1197067/4486666/Resoluci%C3%B3n%20Calendario%20Escolar%202026_2027(F).pdf/92aee8f6-6e23-e2c8-0f0e-a118ecf2e271?version=1.0' }],
    aplica: 'En Infantil, Primaria, Educación Especial, ESO, Bachillerato y FP de la provincia.',
    etapas: [
      ['Segundo ciclo de Infantil, Primaria y Educación Especial', '2026-09-10', '2027-06-22'],
      ['ESO, 1.º de Bachillerato y FP', '2026-09-15', '2027-06-22'],
      ['2.º de Bachillerato', '2026-09-15', '2027-05-21'],
    ],
    sinClase: [
      ['2026-12-23', '2027-01-07', 'Vacaciones de Navidad (del 23 de diciembre al 6 de enero) y día no lectivo provincial 7 de enero', 'nav'],
      ['2027-02-26', '2027-02-26', 'Día de la Comunidad Educativa'],
      ['2027-03-22', '2027-03-28', 'Vacaciones de Semana Santa', 'ss'],
    ],
    notas: 'Además, no hay clase en las fiestas locales y cada Ayuntamiento puede pedir hasta 3 días no lectivos.',
  },
  'andalucia-granada': {
    ccaa: 'andalucia', provincia: 'Granada', slug: 'granada',
    fuentes: [{ texto: 'Resolución de 27 de mayo de 2026 de la Delegación Territorial de Desarrollo Educativo y Formación Profesional en Granada (calendario escolar 2026-2027)', url: 'https://www.juntadeandalucia.es/educacion/portales/documents/1197087/4286700/Resoluci%C3%B3n%2027%20mayo%202026%20calendario%20escolar%20curso%202026-2027%20Granada%20-%20con%20anexos.pdf/f7a1efc3-e16c-b891-4179-8c29ab1288cf?version=1.0' }],
    aplica: 'En Infantil, Primaria, Educación Especial, ESO, Bachillerato y FP de la provincia.',
    etapas: [
      ['Segundo ciclo de Infantil, Primaria y Educación Especial', '2026-09-10', '2027-06-22'],
      ['ESO y 1.º de Bachillerato', '2026-09-15', '2027-06-22'],
      ['2.º de Bachillerato', '2026-09-15', '2027-05-24'],
    ],
    sinClase: [
      ['2026-12-23', '2027-01-06', 'Vacaciones de Navidad', 'nav'],
      ['2027-02-26', '2027-02-26', 'Día de la Comunidad Educativa'],
      ['2027-03-22', '2027-03-28', 'Vacaciones de Semana Santa', 'ss'],
      ['2027-05-28', '2027-05-28', 'Día no lectivo provincial'],
    ],
    notas: 'Además, no hay clase en las fiestas locales y cada municipio puede fijar hasta 3 días no lectivos.',
  },
  'andalucia-huelva': {
    ccaa: 'andalucia', provincia: 'Huelva', slug: 'huelva',
    fuentes: [{ texto: 'Resolución de 29 de mayo de 2026 de la Delegación Territorial en Huelva por la que se aprueba el calendario escolar del curso 2026/2027', url: 'https://www.juntadeandalucia.es/educacion/portales/documents/1197074/4609198/Resoluci%C3%B3n%20calendario%20Huelva%2026-27.pdf/4338f98f-b951-7f3a-7921-052dcc0a1ffb?version=1.0' }],
    aplica: 'En Infantil, Primaria, Educación Especial, ESO, Bachillerato y FP de la provincia.',
    etapas: [
      ['Segundo ciclo de Infantil, Primaria y Educación Especial', '2026-09-10', '2027-06-22'],
      ['ESO y 1.º de Bachillerato', '2026-09-15', '2027-06-22'],
      ['2.º de Bachillerato', '2026-09-15', '2027-05-21'],
    ],
    sinClase: [
      ['2026-12-23', '2027-01-07', 'Vacaciones de Navidad', 'nav'],
      ['2027-02-26', '2027-02-26', 'Día de la Comunidad Educativa'],
      ['2027-03-22', '2027-03-28', 'Vacaciones de Semana Santa', 'ss'],
    ],
    notas: 'Además, cada Consejo Escolar Municipal puede fijar hasta 5 días vacacionales locales, contando las 2 fiestas locales.',
  },
  'andalucia-jaen': {
    ccaa: 'andalucia', provincia: 'Jaén', slug: 'jaen',
    fuentes: [{ texto: 'Resolución de la Delegación Territorial de Desarrollo Educativo y Formación Profesional en Jaén sobre el calendario escolar 2026/2027 (firmada el 27 de mayo de 2026). Copia publicada por FeUSO Andalucía', url: 'https://feusoandalucia.es/wp-content/uploads/2026/06/Resolucion_Calendario_escolar-26_27F.pdf' }],
    aplica: 'En Infantil, Primaria, Educación Especial, ESO, Bachillerato y FP de la provincia.',
    etapas: [
      ['Segundo ciclo de Infantil, Primaria y Educación Especial', '2026-09-10', '2027-06-22'],
      ['ESO, 1.º de Bachillerato y FP', '2026-09-15', '2027-06-22'],
      ['2.º de Bachillerato', '2026-09-15', '2027-05-21'],
    ],
    sinClase: [
      ['2026-12-23', '2027-01-07', 'Vacaciones de Navidad', 'nav'],
      ['2027-02-26', '2027-02-26', 'Día de la Comunidad Educativa'],
      ['2027-03-22', '2027-03-26', 'Vacaciones de Semana Santa', 'ss'],
    ],
    notas: 'Además, cada municipio tiene 3 días de libre disposición, y entre ellos se cuentan las fiestas locales que caigan en día de clase.',
  },
  'andalucia-malaga': {
    ccaa: 'andalucia', provincia: 'Málaga', slug: 'malaga',
    fuentes: [{ texto: 'Resolución de 20 de mayo de 2026 de la Delegación Territorial de Desarrollo Educativo y Formación Profesional en Málaga (calendario escolar 2026/2027)', url: 'https://www.juntadeandalucia.es/educacion/portales/documents/2854624/4501041/RESOLUCION%20CALENDARIO%20ESCOLAR%202026_27%20MALAGA.pdf/6f0af8f4-b17b-3b67-2797-e53eb85376e9' }],
    aplica: 'En Infantil, Primaria, Educación Especial, ESO, Bachillerato y FP de la provincia.',
    etapas: [
      ['Segundo ciclo de Infantil, Primaria y Educación Especial', '2026-09-10', '2027-06-24'],
      ['ESO y 1.º de Bachillerato', '2026-09-15', '2027-06-24'],
      ['2.º de Bachillerato', '2026-09-15', '2027-05-24'],
    ],
    sinClase: [
      ['2026-12-23', '2027-01-06', 'Vacaciones de Navidad', 'nav'],
      ['2027-02-22', '2027-02-26', 'Semana Blanca (el 26 es el Día de la Comunidad Educativa)'],
      ['2027-03-22', '2027-03-28', 'Vacaciones de Semana Santa', 'ss'],
    ],
    notas: 'Además, no hay clase en las fiestas locales de cada municipio, hasta un máximo de 2 días.',
  },
  'andalucia-sevilla': {
    ccaa: 'andalucia', provincia: 'Sevilla', slug: 'sevilla',
    fuentes: [{ texto: 'Resolución del Delegado Territorial de Desarrollo Educativo y Formación Profesional en Sevilla por la que se aprueban el calendario y la jornada escolar del curso 2026/2027 (firmada el 28 de mayo de 2026)', url: 'https://www.juntadeandalucia.es/educacion/portales/documents/1176698/3340178/RESOL%20CALEND%2026_27(F).pdf/8c2fd440-3e04-a1c5-d497-2170af36e265' }],
    aplica: 'En Infantil, Primaria, Educación Especial, ESO, Bachillerato y FP de la provincia.',
    etapas: [
      ['Segundo ciclo de Infantil, Primaria y Educación Especial', '2026-09-10', '2027-06-23'],
      ['ESO y 1.º de Bachillerato', '2026-09-15', '2027-06-23'],
      ['2.º de Bachillerato', '2026-09-15', '2027-05-24'],
    ],
    sinClase: [
      ['2026-12-24', '2027-01-08', 'Vacaciones de Navidad (del 24 de diciembre al 7 de enero) y día no lectivo provincial 8 de enero', 'nav'],
      ['2027-02-26', '2027-02-26', 'Día de la Comunidad Educativa'],
      ['2027-03-22', '2027-03-28', 'Vacaciones de Semana Santa', 'ss'],
    ],
    notas: 'Además, no hay clase en las fiestas locales y cada Consejo Escolar Municipal puede acordar hasta 2 días de libre disposición.',
  },

  'la-rioja': {
    fuentes: [{ texto: 'Resolución 34/2026, de 14 de abril, de la Consejería de Educación y Empleo, por la que se establece el calendario escolar del curso 2026/2027 (BOR núm. 71, de 16 de abril de 2026)', url: 'https://ias1.larioja.org/boletin/Bor_Boletin_visor_Servlet?referencia=39905505-1-PDF-576591' }],
    aplica: 'En Infantil, Primaria, Educación Especial, ESO, Bachillerato y FP.',
    etapas: [
      ['Infantil, Primaria y Educación Especial', '2026-09-09', '2027-06-22'],
      ['ESO y FP', '2026-09-09', '2027-06-22'],
    ],
    sinClase: [
      ['2026-10-12', '2026-10-12', 'Fiesta Nacional'],
      ['2026-12-07', '2026-12-08', 'Puente de la Constitución y la Inmaculada'],
      ['2026-12-23', '2027-01-06', 'Vacaciones de Navidad', 'nav'],
      ['2027-02-26', '2027-02-26', 'Día de la Comunidad Educativa'],
      ['2027-03-25', '2027-04-04', 'Vacaciones de Semana Santa', 'ss'],
    ],
    notas: 'En Bachillerato, cada centro fija el calendario de mayo y junio según las pruebas finales. Además, no hay clase en las fiestas locales de cada municipio.',
  },

  navarra: {
    finHasta: '2027-06-22', // Infantil y Primaria: cada colegio acaba entre el 18 y el 22 de junio
    fuentes: [{ texto: 'Resolución 143/2026, de 31 de marzo, del director general de Educación y Formación Profesional, con las instrucciones para el calendario del curso 2026-2027 (BON núm. 77, de 21 de abril de 2026)', url: 'https://bon.navarra.es/es/anuncio/-/texto/2026/77/6' }],
    aplica: 'Comunes a todos los colegios e institutos de Infantil, Primaria, Educación Especial, ESO y Bachillerato.',
    etapas: [
      ['Infantil, Primaria y Educación Especial', null, '2027-06-18'],
      ['ESO', null, '2027-06-18'],
    ],
    sinClase: [
      ['2026-10-12', '2026-10-12', 'Fiesta Nacional'],
      ['2026-11-02', '2026-11-02', 'Todos los Santos (trasladado al lunes)'],
      ['2026-12-03', '2026-12-03', 'Día de Navarra'],
      ['2026-12-08', '2026-12-08', 'Inmaculada'],
      ['2026-12-23', '2027-01-10', 'Vacaciones de Navidad', 'nav'],
      ['2027-03-25', '2027-04-04', 'Vacaciones de Semana Santa', 'ss'],
    ],
    notas: 'Además, cada centro tiene libre la fiesta de su localidad, el día del patrón (27 de noviembre, que puede moverse) y hasta 5 días no lectivos que elige él. El 22 de diciembre y el 24 de marzo solo hay clase por la mañana. Infantil y Primaria empezaron entre el 4 y el 8 de septiembre, según el colegio; la ESO, el 4 de septiembre.',
  },
};
