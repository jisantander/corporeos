// Qué se puede encontrar. x = metros al este, y = metros al norte del origen.
export const ORIGEN = {lon: -70.6200, lat: -33.4289, kx: 111320 * Math.cos(-33.4289 * Math.PI / 180), ky: 110900};
export const LIMITE = {x0: -1850, x1: 2300, y0: -2210, y1: 1860};
export const aMetros = (lat, lon) => [(lon - ORIGEN.lon) * ORIGEN.kx, (lat - ORIGEN.lat) * ORIGEN.ky];
export const aGrados = (x, y) => [ORIGEN.lat + y / ORIGEN.ky, ORIGEN.lon + x / ORIGEN.kx];

export const TIPOS = {
  corporeo: {nombre: 'Corpóreos', uno: 'Corpóreo', color: '#E6247A'},
  lugar: {nombre: 'Lugares', uno: 'Lugar', color: '#2F6FD0'},
  flora: {nombre: 'Flora', uno: 'Árbol', color: '#3E8E47'},
  fauna: {nombre: 'Fauna', uno: 'Ave', color: '#D9731A'},
  hoy: {nombre: 'Hoy', uno: 'La ciudad hoy', color: '#0E8F6E'}
};

// Los corpóreos, sus tiendas y sus cupones son inventados; los puntos del mapa son calles reales.
const corporeos = [
  {id: 'completo', nombre: 'Don Completo', sub: 'Fuente Don Completo', rar: 2, a: [82, 64, 91], cupon: '2x1 en completos italianos', en: [-33.4296, -70.6183]},
  {id: 'pollo', nombre: 'Pollo Lucho', sub: 'Pollos Lucho', rar: 1, a: [58, 77, 70], cupon: 'Papas fritas gratis con tu pollo', en: [-33.4274, -70.6190]},
  {id: 'empanada', nombre: 'Empanadín', sub: 'Empanadas La Tía', rar: 1, a: [49, 88, 66], cupon: 'La tercera empanada va de regalo', en: [-33.4309, -70.6229]},
  {id: 'sopaipilla', nombre: 'Doña Sopaipilla', sub: 'Sopaipillas Doña Rosa', rar: 2, a: [74, 81, 85], cupon: 'Sopaipilla con pebre a mitad de precio', en: [-33.4262, -70.6141]},
  {id: 'mote', nombre: 'Mote', sub: 'Mote El Mirador', rar: 2, a: [67, 59, 88], cupon: 'Vaso grande al precio del chico', en: [-33.4330, -70.6275]},
  {id: 'terremoto', nombre: 'Terremoto', sub: 'Bar El Sísmico', rar: 3, a: [95, 40, 99], cupon: 'Entrada liberada a la fonda', en: [-33.4327, -70.6340]}
];

const GUIA = ['Guía Patrimonial de Providencia', 'https://patrimonio.providencia.cl/provi/site/docs/20220524/20220524101157/guia_patrimonial.pdf'];
const lugares = [
  {id: 'marconi', nombre: 'Teatro Nescafé de las Artes', sub: 'Teatro', en: [-33.42852, -70.62064], dato: 'Antes de tener este nombre fue el Teatro Marconi y también el Teatro Providencia. Hoy recibe música, teatro y danza.', fuente: ['Diario Financiero', 'https://www.df.cl/tendencias/360/teatro-nescafe-de-las-artes-la-historia-detras-del-telon']},
  {id: 'aviacion', nombre: 'Fuente Bicentenario', sub: 'Plaza de la Aviación', en: [-33.43129, -70.62481], dato: 'Está junto al Monumento a la Aviación, que se levantó en 1980. Pasa de noche, cuando el agua está iluminada.', fuente: GUIA},
  {id: 'balmaceda', nombre: 'Parque Balmaceda', sub: 'Parque', en: [-33.43490, -70.62930], dato: 'Lo diseñó el paisajista austríaco Óscar Prager alrededor de 1929, a lo largo del Mapocho. El monumento al presidente Balmaceda llegó en 1949.', fuente: GUIA},
  {id: 'chascona', nombre: 'La Chascona', sub: 'Casa museo de Pablo Neruda', en: [-33.43114, -70.63441], dato: 'Neruda empezó a construirla en 1953 y la bautizó por el pelo rojo y enredado de Matilde Urrutia. «Chascona» viene del quechua.', fuente: ['Wikipedia', 'https://en.wikipedia.org/wiki/La_Chascona']},
  {id: 'schacht', nombre: 'Palacio Schacht', sub: 'Centro cultural', en: [-33.42522, -70.61227], dato: 'Fue una casa particular, obra del arquitecto Alberto Siegel. Desde 1978 es centro cultural de la municipalidad.', fuente: GUIA},
  {id: 'oriente', nombre: 'Teatro Oriente', sub: 'Teatro', en: [-33.42269, -70.61308], dato: 'Abrió el 17 de septiembre de 1935 como Teatro Olympo. En esos años era un cine con orquesta en vivo.', fuente: GUIA},
  {id: 'esculturas', nombre: 'Parque de las Esculturas', sub: 'Museo al aire libre', en: [-33.42045, -70.61314], dato: 'Se inauguró en diciembre de 1986 en la ribera del Mapocho. Lo idearon Germán Bannen, el escultor Federico Assler y el paisajista Jorge Oyarzún.', fuente: GUIA},
  {id: 'falabella', nombre: 'Palacio Falabella', sub: 'Municipalidad de Providencia', en: [-33.43204, -70.60961], dato: 'Fue la casa de Arnaldo Falabella, construida en los años veinte. La municipalidad la compró en 1946.', fuente: GUIA},
  {id: 'costanera', nombre: 'Gran Torre Costanera', sub: 'Rascacielos y mirador', en: [-33.41740, -70.60690], dato: 'Mide 300 metros y es el edificio más alto de Chile. Su mirador, en los pisos 61 y 62, abrió en 2015.', fuente: ['Wikipedia', 'https://en.wikipedia.org/wiki/Gran_Torre_Costanera']},
  {id: 'japones', nombre: 'Jardín Japonés', sub: 'Parque Metropolitano', en: [-33.41347, -70.61430], dato: 'Reabrió en 2019 después de dos años de obras y creció de 3.200 a 4.500 metros cuadrados, con caídas de agua y lagunas.', fuente: ['Ministerio de Vivienda', 'https://www.minvu.gob.cl/noticia/ministro-monckeberg-inaugura-renovado-jardin-japones-del-parque-metropolitano-de-santiago/']},
  {id: 'virgen', nombre: 'Virgen del San Cristóbal', sub: 'Santuario en la cumbre', en: [-33.42574, -70.63326], dato: 'La estatua mide unos 14 metros. El cerro sube cerca de 300 metros sobre la ciudad y su nombre mapuche es Tupahue.', fuente: ['Wikipedia', 'https://en.wikipedia.org/wiki/Cerro_San_Crist%C3%B3bal']}
];

const NUNOA = n => ['Municipalidad de Ñuñoa', 'https://www.nunoa.cl/app/uploads/2026/05/' + n + '.pdf'];
const MARCA = ['Marca Chile', 'https://www.marcachile.cl/15-native-trees-representative-of-chilean-flora/'];
// Sus puntos vienen de mapa/flora.json: son árboles reales con la especie registrada en OpenStreetMap.
const flora = [
  {id: 'jacaranda', nombre: 'Jacarandá', sub: 'Jacaranda mimosifolia · introducido', dato: 'Viene del noroeste argentino y Bolivia. A fines de primavera se llena de flores lilas y deja la vereda del mismo color.'},
  {id: 'platano', nombre: 'Plátano oriental', sub: 'Platanus · introducido', dato: 'Da buena parte de la sombra de Santiago. Reconócelo por la corteza que se descascara en manchas claras. Su polen es famoso entre los alérgicos.'},
  {id: 'quillay', nombre: 'Quillay', sub: 'Quillaja saponaria · nativo', dato: 'Su corteza tiene saponina, que hace espuma, y por eso se usa en champús y jabones. Conserva las hojas todo el año.', fuente: NUNOA('Quillay')},
  {id: 'espino', nombre: 'Espino', sub: 'Vachellia caven · nativo', dato: 'Es el árbol típico de los campos secos de la zona central. Tiene espinas largas y flores amarillas muy perfumadas.', fuente: NUNOA('Espino')},
  {id: 'palma', nombre: 'Palma chilena', sub: 'Jubaea chilensis · nativa', dato: 'Es la palmera que crece más al sur del mundo. Puede llegar a los 30 metros y vivir unos mil años.', fuente: MARCA},
  {id: 'pimiento', nombre: 'Pimiento', sub: 'Schinus molle · nativo del norte', dato: 'Tiene ramas que cuelgan y racimos de frutos rosados que huelen a pimienta. Aguanta muy bien la sequía.'},
  {id: 'peumo', nombre: 'Peumo', sub: 'Cryptocarya alba · nativo', dato: 'Crece en quebradas húmedas y sombrías, y puede vivir más de 400 años. Da un fruto rojo.', fuente: MARCA},
  {id: 'araucaria', nombre: 'Araucaria', sub: 'Araucaria araucana · nativa', dato: 'En el sur puede alcanzar los 50 metros. Su semilla, el piñón, es base de la alimentación mapuche-pehuenche.', fuente: MARCA}
];

const CORNELL = ['Laboratorio de Ornitología de Cornell', 'https://www.birds.cornell.edu/latam/wp-content/uploads/2021/09/Lista-corta_Parques-Urbanos_NorteChico_Chile.pdf'];
// Un ave no tiene dirección: cada punto es un parque sugerido para buscarla, no un avistamiento.
const fauna = [
  {id: 'chincol', nombre: 'Chincol', sub: 'Zonotrichia capensis · nativo', en: [-33.42803, -70.61707], dato: 'Reconócelo por el copete gris con rayas negras y el collar rojizo. En Chile se dice que canta «¿han visto a mi tío Agustín?».', fuente: CORNELL},
  {id: 'zorzal', nombre: 'Zorzal', sub: 'Turdus falcklandii · nativo', en: [-33.43385, -70.62750], dato: 'Corre por el pasto, se detiene en seco y escarba para sacar lombrices. Tiene el pico y las patas amarillas.', fuente: CORNELL},
  {id: 'cotorra', nombre: 'Cotorra argentina', sub: 'Myiopsitta monachus · introducida', en: [-33.42560, -70.62080], dato: 'Llegó como mascota y se quedó. Arma nidos enormes de ramas donde viven varias parejas.'},
  {id: 'tiuque', nombre: 'Tiuque', sub: 'Milvago chimango · nativo', en: [-33.42142, -70.61770], dato: 'Es una rapaz de ciudad. Come casi de todo y se posa en postes, árboles y antenas.', fuente: CORNELL},
  {id: 'picaflor', nombre: 'Picaflor chico', sub: 'Sephanoides sephaniodes · nativo', en: [-33.41479, -70.61973], dato: 'El macho tiene una corona rojiza que brilla según la luz. Búscalo donde haya flores con forma de tubo.', fuente: CORNELL},
  {id: 'queltehue', nombre: 'Queltehue', sub: 'Vanellus chilensis · nativo', en: [-33.44033, -70.61140], dato: 'Vigila de día y de noche, y grita apenas algo se acerca. Hace el nido en el suelo, así que míralo de lejos.', fuente: ['Municipalidad de Vitacura', 'https://vitacura.cl/descargas/parque/codigosqr/queltehue.pdf']}
];

export const HALLAZGOS = [];
for (const [tipo, lista] of Object.entries({corporeo: corporeos, lugar: lugares, flora, fauna}))
  lista.forEach((h, i) => HALLAZGOS.push({...h, tipo, n: i + 1, puntos: h.en ? [aMetros(...h.en)] : []}));

// ---------- la ciudad hoy: se lee, no se captura ----------
// REVISADO es el día en que se comprobaron estas noticias y funciones. Al pasar la fecha `hasta`, el hallazgo sale solo del mapa.
export const REVISADO = '2026-12-26';
const BRONCES = 'https://www.df.cl/empresas/medio-ambiente/protestas-contra-anglo-american-llegan-hasta-sus-oficinas-corporativas-en';
const hoy = [
  {id: 'mapocho', nombre: 'El Mapocho, verde', sub: 'Contaminación del río', hasta: '2027-01-31',
    dato: 'Desde el 25 de noviembre llegan al río descargas de la mina Los Bronces, de Anglo American. Un químico de la Universidad de Chile atribuye el tono verdoso al cobre disuelto. En diciembre el Ministerio de Salud decretó alerta sanitaria en la región.',
    alerta: 'No te acerques al río ni toques el agua. Esta ficha se lee desde cualquier parte.',
    nota: 'El brillo fluorescente es un efecto del juego: exagera el color real.',
    fuentes: [['TVN', 'https://www.tvn.cl/ntv/que-sucede/noticias-destacadas/derrame-minero-en-el-rio-mapocho-por-que-se-puso-verde-el-agua-'], ['Ministerio de Salud', 'https://www.minsal.cl/comunicado-de-prensa-como-ministerio-de-salud-hemos-decidido-decretar-alerta-sanitaria-en-la-region-metropolitana/']]},
  {id: 'protesta', nombre: 'Protesta por el Mapocho', sub: 'Ya ocurrió · 21 de diciembre de 2026', en: [-33.41327, -70.60376], hasta: '2027-01-31',
    dato: 'Más de mil personas se reunieron frente a las oficinas de Anglo American, según Diario Financiero. Pedían cerrar la mina y que la empresa pagara la recuperación del río. En la noche hubo cacerolazos en varios puntos de la capital.', fuentes: [['Diario Financiero', BRONCES]]},
  {id: 'plaza', nombre: 'Plaza Baquedano', sub: 'La marcha del 25 de octubre de 2019', en: [-33.43700, -70.63440],
    dato: 'Aquí se juntaron cerca de 1,2 millones de personas en la que se llamó «la marcha más grande de Chile». Muchos le dicen Plaza Italia, y sigue siendo punto de encuentro para protestar y para celebrar.', fuentes: [['BioBioChile', 'https://www.biobiochile.cl/noticias/nacional/region-metropolitana/2019/10/25/comienzan-a-concentrarse-manifestantes-en-plaza-italia-para-la-marcha-mas-grande-de-chile.shtml']]},
  {id: 'cartelera', nombre: 'Teatro Nescafé de las Artes', sub: 'Cartelera · Manuel Montt 032', en: [-33.42835, -70.62030],
    funciones: [['2026-12-26', '20:00', 'Inti Illimani'], ['2026-12-27', '19:00', 'Inti Illimani'], ['2027-01-02', '19:30', 'La Negra Ester'], ['2027-01-03', '19:00', 'La Negra Ester'], ['2027-01-06', '18:00', 'Festival Pez Records'], ['2027-01-26', '20:00', 'Dominic Miller'], ['2027-01-27', '20:30', 'Candelabro']],
    fuentes: [['Teatro Nescafé de las Artes', 'https://comunidad-delasartes.com/programacion/']]},
  {id: 'master', nombre: 'Sala Master', sub: 'Concierto · Miguel Claro 509', en: [-33.43430, -70.61965],
    funciones: [['2027-01-07', '20:00', 'Claudio Villanueva, guitarra flamenca']], fuentes: [['Showkit', 'https://showkit.cl/evento/claudio-villanueva-guitarra-flamenca-2027-01-07/']]},
  {id: 'rene', nombre: 'Bar de René', sub: 'Conciertos · Santa Isabel 0369', en: [-33.44669, -70.62639],
    funciones: [['2027-01-06', '', 'Definales y Rompeola'], ['2027-01-15', '21:00', 'Kumbia Ambassadors']], fuentes: [['Showkit', 'https://showkit.cl/conciertos/2027/']]}
];
export const fechaSantiago = (d = new Date()) => new Intl.DateTimeFormat('en-CA', {timeZone: 'America/Santiago', year: 'numeric', month: '2-digit', day: '2-digit'}).format(d);
export const HOY = hoy.map((h, i) => ({...h, tipo: 'hoy', n: i + 1, puntos: h.en ? [aMetros(...h.en)] : []}));
export const proximas = (h, f) => (h.funciones || []).filter(x => x[0] >= f);
export const vigente = (h, f) => h.funciones ? proximas(h, f).length > 0 : !h.hasta || h.hasta >= f;
export const POR_ID = Object.fromEntries([...HALLAZGOS, ...HOY].map(h => [h.id, h]));
