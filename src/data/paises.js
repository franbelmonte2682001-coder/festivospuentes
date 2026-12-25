// Festivos de 2027 en otros países. build.js vuelve a calcular cada fecha con la regla de su ley (`regla`): si no cuadran, no se publica.
// f: [fecha de descanso, nombre, fecha original si se traslada, marca]
const HOY = '2026-12-25';
module.exports = [
  {
    slug: 'colombia', ruta: '/festivos-colombia-2027/', nombre: 'Colombia', en: 'en Colombia', lang: 'es-CO', una: 'festivo', varias: 'festivos', comprobado: HOY,
    titulo: 'Festivos Colombia 2027: calendario, puentes y días hábiles',
    desc: 'Los 19 festivos de Colombia en 2027 con su fecha de descanso, los puentes, el nuevo festivo del 12 de julio y calculadora de días hábiles.',
    h1: 'Festivos en Colombia 2027',
    entrada: 'Son 19, y once caen en lunes. Tres caen en sábado y no se cambian: el 1 de mayo, el 7 de agosto y Navidad.',
    regla: (H) => [...['01-01', '05-01', '07-20', '08-07', '12-08', '12-25'], H.pascua(-3), H.pascua(-2),
      ...['01-06', '03-19', '06-29', '07-09', '08-15', '10-12', '11-01', '11-11', H.pascua(39), H.pascua(60), H.pascua(68)].map(H.lunesSiguiente)],
    f: [
      ['01-01', 'Año Nuevo'], ['01-11', 'Reyes Magos', '01-06'], ['03-22', 'San José', '03-19'], ['03-25', 'Jueves Santo'], ['03-26', 'Viernes Santo'],
      ['05-01', 'Día del Trabajo'], ['05-10', 'Ascensión del Señor', '05-06'], ['05-31', 'Corpus Christi', '05-27'], ['06-07', 'Sagrado Corazón de Jesús', '06-04'],
      ['07-05', 'San Pedro y San Pablo', '06-29'], ['07-12', 'Virgen de Chiquinquirá', '07-09'], ['07-20', 'Día de la Independencia'], ['08-07', 'Batalla de Boyacá'],
      ['08-16', 'Asunción de la Virgen', '08-15'], ['10-18', 'Día de la Diversidad Étnica y Cultural', '10-12'], ['11-01', 'Todos los Santos'],
      ['11-15', 'Independencia de Cartagena', '11-11'], ['12-08', 'Inmaculada Concepción'], ['12-25', 'Navidad'],
    ],
    propio: `<section><h2>El festivo nuevo de julio</h2>
<p>La <a href="https://normograma.mincultura.gov.co/mincultura/compilacion/docs/pdf/2026/leyes_pdf/LEY-2578-DE-2026.pdf" rel="noopener">Ley 2578 de 2026</a> hizo festivo el 9 de julio, día de la Virgen de Chiquinquirá. En 2027 cae en viernes y se descansa el lunes 12. El lunes anterior, 5 de julio, también es festivo: dos puentes seguidos.</p></section>
<section><h2>Semana Santa</h2>
<p>Son festivos el lunes 22 de marzo (San José), el Jueves Santo y el Viernes Santo. Si pides el martes y el miércoles, descansas nueve días, del 20 al 28 de marzo.</p></section>`,
    fuentes: 'Fuente: <a href="https://www.funcionpublica.gov.co/eva/gestornormativo/norma.php?i=4954" rel="noopener">Ley 51 de 1983</a> (los festivos y su paso al lunes siguiente) y <a href="https://normograma.mincultura.gov.co/mincultura/compilacion/docs/pdf/2026/leyes_pdf/LEY-2578-DE-2026.pdf" rel="noopener">Ley 2578 de 2026</a>.',
  },
  {
    slug: 'mexico', ruta: '/dias-festivos-mexico-2027/', nombre: 'México', en: 'en México', lang: 'es-MX', una: 'día festivo', varias: 'días festivos', comprobado: HOY,
    titulo: 'Días festivos 2027 en México: oficiales y puentes',
    desc: 'Los 8 días de descanso obligatorio de 2027 en México según la Ley Federal del Trabajo, los tres puentes, el 6 de junio electoral y calculadora de días hábiles.',
    h1: 'Días festivos en México 2027',
    entrada: 'Son 8 de descanso obligatorio. Tres son puente en lunes: 1 de febrero, 15 de marzo y 15 de noviembre.',
    regla: (H) => ['01-01', H.lunesN(1, 1), H.lunesN(2, 3), '05-01', '06-06', '09-16', H.lunesN(10, 3), '12-25'],
    f: [
      ['01-01', 'Año Nuevo'], ['02-01', 'Día de la Constitución', '02-05'], ['03-15', 'Natalicio de Benito Juárez', '03-21'], ['05-01', 'Día del Trabajo'],
      ['06-06', 'Jornada electoral'], ['09-16', 'Día de la Independencia'], ['11-15', 'Revolución Mexicana', '11-20'], ['12-25', 'Navidad'],
    ],
    propio: `<section><h2>El 6 de junio también cuenta</h2>
<p>Hay <a href="https://www.te.gob.mx/RepoJED/Calendarios/Calendario_Electoral_Federal.pdf" rel="noopener">elecciones federales</a>, y la ley hace de descanso obligatorio el día de la votación. Cae en domingo y no se pasa al lunes.</p></section>
<section><h2>Los que no son obligatorios</h2>
<p>El Jueves y el Viernes Santo (25 y 26 de marzo), el 5 de mayo, el 2 de noviembre y el 12 de diciembre no están en la ley. Se descansan solo si tu empresa o tu contrato lo dicen.</p></section>
<section><h2>Si te toca trabajar</h2>
<p>En un día de descanso obligatorio te corresponde tu salario del día y, además, el doble por haber trabajado (artículo 75).</p></section>`,
    fuentes: 'Fuente: artículos 74 y 75 de la <a href="https://www.diputados.gob.mx/LeyesBiblio/pdf/LFT.pdf" rel="noopener">Ley Federal del Trabajo</a> y <a href="https://www.te.gob.mx/RepoJED/Calendarios/Calendario_Electoral_Federal.pdf" rel="noopener">calendario electoral federal</a>.',
  },
  {
    slug: 'argentina', ruta: '/feriados-argentina-2027/', nombre: 'Argentina', en: 'en Argentina', lang: 'es-AR', una: 'feriado', varias: 'feriados', comprobado: HOY, vos: true,
    titulo: 'Feriados 2027 en Argentina: fechas y fines de semana largos',
    desc: 'Los feriados de Argentina en 2027 con sus traslados: Carnaval, Güemes el 21 de junio, San Martín el 16 de agosto, fines de semana largos y días hábiles.',
    h1: 'Feriados en Argentina 2027',
    entrada: 'Son 16 feriados nacionales. Tres se trasladan al lunes: 21 de junio, 16 de agosto y 11 de octubre.',
    regla: (H) => ['01-01', H.pascua(-48), H.pascua(-47), '03-24', H.pascua(-2), '04-02', '05-01', '05-25', '06-20', '07-09', '12-08', '12-25', ...['06-17', '08-17', '10-12', '11-20'].map(H.lunesArgentina)],
    f: [
      ['01-01', 'Año Nuevo'], ['02-08', 'Carnaval'], ['02-09', 'Carnaval'], ['03-24', 'Día de la Memoria'], ['03-26', 'Viernes Santo'], ['04-02', 'Día del Veterano y de los Caídos en Malvinas'],
      ['05-01', 'Día del Trabajador'], ['05-25', 'Revolución de Mayo'], ['06-20', 'Paso a la Inmortalidad del General Belgrano'], ['06-21', 'Paso a la Inmortalidad del General Güemes', '06-17'],
      ['07-09', 'Día de la Independencia'], ['08-16', 'Paso a la Inmortalidad del General San Martín', '08-17'], ['10-11', 'Día del Respeto a la Diversidad Cultural', '10-12'],
      ['11-20', 'Día de la Soberanía Nacional'], ['12-08', 'Inmaculada Concepción'], ['12-25', 'Navidad'],
    ],
    propio: `<section><h2>Lo que falta por fijar</h2>
<p>El Gobierno puede sumar hasta tres días no laborables con fines turísticos. A 25 de diciembre de 2026 no los encontramos publicados en el Boletín Oficial. También <a href="https://www.argentina.gob.ar/normativa/nacional/norma-416911/texto" rel="noopener">puede mover</a> el 20 de noviembre, que cae en sábado, al viernes 19 o al lunes 22.</p></section>
<section><h2>Semana Santa</h2>
<p>El Jueves Santo, 25 de marzo, es día no laborable y no feriado. El miércoles 24 y el viernes 26 sí son feriados, así que solo queda ese jueves entre los dos.</p></section>`,
    fuentes: 'Fuente: <a href="https://servicios.infoleg.gob.ar/infolegInternet/anexos/280000-284999/281835/norma.htm" rel="noopener">Ley 27.399</a> (feriados y traslados) y <a href="https://www.argentina.gob.ar/normativa/nacional/norma-416911/texto" rel="noopener">Decreto 614/2025</a>.',
  },
  {
    slug: 'chile', ruta: '/feriados-chile-2027/', nombre: 'Chile', en: 'en Chile', lang: 'es-CL', una: 'feriado', varias: 'feriados', comprobado: HOY,
    titulo: 'Feriados 2027 en Chile: calendario e irrenunciables',
    desc: 'Los 17 feriados de Chile en 2027, los 5 irrenunciables del comercio, el 17 de septiembre, los fines de semana largos y calculadora de días hábiles.',
    h1: 'Feriados en Chile 2027',
    entrada: 'Son 17 en todo el país. El 17 de septiembre cae en viernes y también es feriado: las Fiestas Patrias dan tres días seguidos.',
    regla: (H) => ['01-01', H.pascua(-2), H.pascua(-1), '05-01', '05-21', '06-21', '07-16', '08-15', '09-17', '09-18', '09-19', '10-31', '11-01', '12-08', '12-25', ...['06-29', '10-12'].map(H.lunesChile)],
    f: [
      ['01-01', 'Año Nuevo', '', 'irrenunciable'], ['03-26', 'Viernes Santo'], ['03-27', 'Sábado Santo'], ['05-01', 'Día del Trabajo', '', 'irrenunciable'], ['05-21', 'Glorias Navales'],
      ['06-21', 'Día de los Pueblos Indígenas'], ['06-28', 'San Pedro y San Pablo', '06-29'], ['07-16', 'Virgen del Carmen'], ['08-15', 'Asunción de la Virgen'],
      ['09-17', 'Fiestas Patrias'], ['09-18', 'Independencia Nacional', '', 'irrenunciable'], ['09-19', 'Glorias del Ejército', '', 'irrenunciable'], ['10-11', 'Encuentro de Dos Mundos', '10-12'],
      ['10-31', 'Día de las Iglesias Evangélicas'], ['11-01', 'Todos los Santos'], ['12-08', 'Inmaculada Concepción'], ['12-25', 'Navidad', '', 'irrenunciable'],
    ],
    propio: `<section><h2>Los irrenunciables</h2>
<p>El comercio cierra cinco días: 1 de enero, 1 de mayo, 18 y 19 de septiembre y 25 de diciembre. En 2027 solo el 1 de enero cae entre semana. Hay excepciones, como restaurantes, farmacias de turno y bencineras: las explica la <a href="https://www.dt.gob.cl/portal/1628/w3-article-95017.html" rel="noopener">Dirección del Trabajo</a>.</p></section>
<section><h2>Feriados de una sola zona</h2>
<p>El lunes 7 de junio en la Región de Arica y Parinacota, y el viernes 20 de agosto en Chillán y Chillán Viejo. No están contados en los 17.</p></section>`,
    fuentes: 'Fuente: <a href="https://obtienearchivo.bcn.cl/obtienearchivo?id=repositorio%2F10221%2F35744%2F1%2FDias_nacionales_en_Chile_ordenadas_por_tipo.pdf" rel="noopener">Biblioteca del Congreso Nacional</a>, <a href="https://dt.gob.cl/portal/1628/w3-article-60252.html" rel="noopener">Dirección del Trabajo</a> (traslados al lunes) y leyes <a href="https://www.bcn.cl/leychile/navegar?idNorma=1098384" rel="noopener">20.983</a> y <a href="https://www.bcn.cl/leychile/navegar?idLey=21357" rel="noopener">21.357</a>.',
  },
  {
    slug: 'peru', ruta: '/feriados-peru-2027/', nombre: 'Perú', en: 'en Perú', lang: 'es-PE', una: 'feriado', varias: 'feriados', comprobado: HOY,
    titulo: 'Feriados 2027 en Perú: calendario y días hábiles',
    desc: 'Los 16 feriados nacionales de Perú en 2027 según la ley vigente, los que podrían pasar al lunes, los feriados largos y calculadora de días hábiles.',
    h1: 'Feriados en Perú 2027',
    entrada: 'Son 16 con la ley de hoy. Hay un proyecto para pasar seis al lunes, pero todavía no está aprobado.',
    regla: (H) => ['01-01', H.pascua(-3), H.pascua(-2), '05-01', '06-07', '06-29', '07-23', '07-28', '07-29', '08-06', '08-30', '10-08', '11-01', '12-08', '12-09', '12-25'],
    f: [
      ['01-01', 'Año Nuevo'], ['03-25', 'Jueves Santo'], ['03-26', 'Viernes Santo'], ['05-01', 'Día del Trabajo'], ['06-07', 'Batalla de Arica y Día de la Bandera'], ['06-29', 'San Pedro y San Pablo'],
      ['07-23', 'Día de José Abelardo Quiñones'], ['07-28', 'Fiestas Patrias'], ['07-29', 'Fiestas Patrias'], ['08-06', 'Batalla de Junín'], ['08-30', 'Santa Rosa de Lima'], ['10-08', 'Combate de Angamos'],
      ['11-01', 'Todos los Santos'], ['12-08', 'Inmaculada Concepción'], ['12-09', 'Batalla de Ayacucho'], ['12-25', 'Navidad'],
    ],
    propio: `<section><h2>Los que podrían cambiar</h2>
<p>El Gobierno presentó en diciembre de 2026 un <a href="https://www.elperuano.pe/noticia/311278-que-feriados-cambiarian-de-fecha-en-2027-conoce-la-propuesta-del-gobierno-sobre-el-calendario-nacional" rel="noopener">proyecto de ley</a> para mover el descanso de estos seis. Si el Congreso no lo aprueba, valen las fechas del calendario.</p>
<div class="scroll"><table class="datos"><thead><tr><th scope="col">Feriado</th><th scope="col">Hoy</th><th scope="col">Con el proyecto</th></tr></thead><tbody>
<tr><td>San Pedro y San Pablo</td><td>Mar 29 de junio</td><td>Lun 5 de julio</td></tr><tr><td>José Abelardo Quiñones</td><td>Vie 23 de julio</td><td>Lun 26 de julio</td></tr><tr><td>Batalla de Junín</td><td>Vie 6 de agosto</td><td>Lun 9 de agosto</td></tr><tr><td>Combate de Angamos</td><td>Vie 8 de octubre</td><td>Lun 11 de octubre</td></tr><tr><td>Inmaculada Concepción</td><td>Mié 8 de diciembre</td><td>Lun 13 de diciembre</td></tr><tr><td>Batalla de Ayacucho</td><td>Jue 9 de diciembre</td><td>Mar 14 de diciembre</td></tr></tbody></table></div></section>`,
    fuentes: 'Fuente: <a href="https://leyes.congreso.gob.pe/Documentos/2021_2026/ADLP/Texto_Consolidado/31788-TXM.pdf" rel="noopener">Decreto Legislativo 713</a>, con el 23 de julio que añadió la <a href="https://elperuano.pe/noticia/217514-el-feriado-del-proximo-23-de-julio-sera-remunerado-revisa-aqui-el-impacto-laboral-de-la-ley-no-31822" rel="noopener">Ley 31822</a>.',
  },
];
