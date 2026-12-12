// Viñetas de historia: una escena breve con retrato y bocadillo al entrar en
// cada misión de campaña, antes de la preparación. Guion v2 (tono bélico):
// Vera narra por radio; Roque, sargento del convoy «Esperanza», responde en
// los capítulos 1-4 y las transmisiones interceptadas del Eclipse cierran los
// giros de los capítulos 5-6. El retrato es siempre el de Vera: las demás
// voces llegan por su radio y lo anuncian en su primera intervención.
// Solo lectura: no toca el motor ni las oleadas.

import {campaignChapters} from './campaign.mjs';

// Orden de campaña (sin el mapa libre 9): la numeración de misión 01-15.
export const CAMPAIGN_ORDER=[0,1,2,3,4,5,6,7,8,10,11,12,13,14,15];

const VERA='Vera, la operadora';
const ROQUE='Roque, sargento del convoy';
const ECLIPSE='Transmisión interceptada del Eclipse';

export const MAP_INTROS=[
 // Cap. 1 · El frente
 {map:0,panels:[
  {speaker:VERA,text:'Parte de guerra, día doce de la retirada. La columna de evacuados «Esperanza» sale del valle al amanecer: doscientos camiones, un solo escolta. Tú.'},
  {speaker:ROQUE,text:'Recibiendo, Vera. Aquí el sargento Roque, al mando del convoy. Crucé este puente cien veces en tiempos de paz. Hoy tiene pinta de no querer dejarnos pasar.'},
  {speaker:VERA,text:'Puente Verde es el primer cruce. Aguanta el puente hasta que pase el último camión. Si el convoy se detiene, no vuelve a arrancar.'},
  {speaker:VERA,text:'Cuando esto acabe, pregúntame por qué una operadora de radio dirige una evacuación. Hoy basta con que me oigas. Cambio.'},
 ]},
 {map:1,panels:[
  {speaker:VERA,text:'El convoy sube al Paso Helado. Hay familias atrapadas en la nieve y columnas enemigas bajando por las dos sendas del valle.'},
  {speaker:ROQUE,text:'Nieve hasta los ejes y gente esperando. Cierra las dos sendas, comandante. Que no llegue ni un soldado a los camiones.'},
 ]},
 {map:2,panels:[
  {speaker:VERA,text:'Última etapa del frente: el Oasis Bronce. El convoy lleva dos días bebiendo agua de lluvia. Ese manantial decide si llega a la costa.'},
  {speaker:VERA,text:'Sus exploradores conocen el atajo de la serpentina. No sale en los mapas viejos, así que creen que tú tampoco lo conoces.'},
  {speaker:ROQUE,text:'Mi gente llena las cantimploras en cuanto abras paso. Haz que el frente quede atrás de una vez.'},
 ]},
 // Cap. 2 · Marea y acero
 {map:3,panels:[
  {speaker:VERA,text:'El convoy ya huele el mar. El Dique Marea es la puerta de la costa, y el Eclipse lo sabe tan bien como nosotros.'},
  {speaker:VERA,text:'Cuando baje la marea se abrirá la compuerta: un tercer camino directo al bastión. El mar no avisa dos veces. Vigílalo.'},
 ]},
 {map:4,panels:[
  {speaker:VERA,text:'La Fundición Roja sigue encendida. Su acero blinda los camiones que nos quedan; sin ella, el convoy viaja hecho de papel.'},
  {speaker:VERA,text:'Dos vías separadas hasta el patio final. Y un aviso del último informe: su Coloso acelera al perder la mitad de la vida. No celebres pronto.'},
  {speaker:ROQUE,text:'Los herreros se negaron a irse. Dicen que mientras haya fuego hay bandera. No los dejes solos.'},
 ]},
 // Cap. 3 · Vías y barrancos
 {map:5,panels:[
  {speaker:VERA,text:'El convoy cambia los camiones por el tren correo. Si la Estación Delta cae, la ruta al mar se corta, y con ella la evacuación.'},
  {speaker:VERA,text:'Dos andenes y dos barreras, pero solo puedes cerrar una por oleada. La guerra es esto: elegir qué lado aguanta solo.'},
 ]},
 {map:6,panels:[
  {speaker:VERA,text:'El tren deja la vía en el Cañón del Eco. Dicen que aquí hasta las órdenes se oyen dos veces. El enemigo también escucha.'},
  {speaker:VERA,text:'Tres sendas bajan de la sierra. Guarda el derrumbe para cuando la columna esté agrupada en la garganta: la montaña dispara una sola vez.'},
  {speaker:ROQUE,text:'Mis hombres llaman a este sitio el confesionario. Lo que entra gritando sale en silencio. Haz que se cumpla.'},
 ]},
 // Cap. 4 · Cielo y costa
 {map:7,panels:[
  {speaker:VERA,text:'Desde el Aeródromo Alba salen los aviones que guían al convoy hasta el faro. Si cae la pista, el convoy navega ciego.'},
  {speaker:VERA,text:'La pista central es corta y llegarán pronto por ella. Prepara una defensa que reaccione rápido, porque ellos no van a esperar.'},
 ]},
 {map:8,panels:[
  {speaker:VERA,text:'Último embarque. En Faro de Sal zarpa la Esperanza. Aguanta hasta que salga el último barco y la costa será historia terminada.'},
  {speaker:VERA,text:'Dos dársenas y dos mecanismos que comparten carga. Y al final vendrá un Coloso: guarda algo para la despedida.'},
  {speaker:ROQUE,text:'Último camión a bordo, comandante. Cuando mires al mar esta noche, cada luz será una familia que sigue viva por tu culpa. Ha sido un honor.'},
  {speaker:VERA,text:'Una cosa más. La lente del faro lleva días marcando una señal que no es nuestra. Así nos encontraban siempre. Cuando zarpe el convoy, tú y yo vamos a seguirla.'},
 ]},
 // Cap. 5 · Tras la señal
 {map:10,panels:[
  {speaker:VERA,text:'El convoy está a salvo en el mar. Ahora toca responder a la pregunta de esta guerra: ¿cómo sabían siempre por dónde veníamos?'},
  {speaker:VERA,text:'La señal del faro apunta a esta estación de riego, los Jardines de Cristal. Algo transmite entre los invernaderos, y no es la lluvia.'},
  {speaker:VERA,text:'Tres canales en terraza bajan la ladera y solo los puentes los cruzan. Cubre el zigzag desde las curvas y corta la emisión.'},
 ]},
 {map:11,panels:[
  {speaker:VERA,text:'El registro del invernadero delata un relevo en las Salinas del Espejo. Nuestra expedición cruza por las calzadas: mantén abierto el paso hasta el embarcadero bajo.'},
  {speaker:VERA,text:'Tres pasarelas bajan al mismo embarcadero. Y cuidado con las Avispas: vuelan sobre las esclusas como si no existieran. Reserva Guardia o Tesla cerca del centro.'},
 ]},
 {map:12,panels:[
  {speaker:VERA,text:'Los carros del Eclipse salen cargados de las Minas del Trueno. Corta su mineral y busca el origen de la señal: la veta y la mentira nacen en el mismo sitio.'},
  {speaker:VERA,text:'El mineral baja por un tranvía de tres pisos. Y al final de la mina abren una salida aparte, la veta de ónice. No te fíes de la última bocana. Y escucha lo que capté anoche en su frecuencia.'},
  {speaker:ECLIPSE,text:'...confirman pérdida del sector cuatro... la operadora sigue viva... repito... la operadora sigue viva...'},
 ]},
 // Cap. 6 · El último bastión
 {map:13,panels:[
  {speaker:VERA,text:'En la mina encontramos su libro de claves. Esta red de antenas era mía, comandante. La construí para avisar de las tormentas. El Eclipse la usa para cazar convoyes. Escucha lo que capté ayer.'},
  {speaker:ECLIPSE,text:'...retiren todo de la red... si tocan las antenas, quemen el código...'},
  {speaker:VERA,text:'Las dos sendas se cruzan en el puente de la antena y se separan después. Espera columnas con escudo.'},
  {speaker:VERA,text:'Hoy no defendemos un puente: recuperamos una voz. Vamos a devolvérsela a todo el frente.'},
 ]},
 {map:14,panels:[
  {speaker:VERA,text:'La red vuelve a ser nuestra y ya habla: el último convoy enemigo carga en la Ciudadela. Si pasa el Astillero del Alba, tendrá refuerzos para un año.'},
  {speaker:VERA,text:'Dos muelles laterales y la rampa norte. Las grúas comparten una sola carga: decide cuándo gastarla, porque no habrá segunda.'},
 ]},
 {map:15,panels:[
  {speaker:VERA,text:'Empezó en un puente y acaba aquí. Sin su convoy, la Ciudadela del Eclipse abre sus dos puertas: es su última salida y su última noche.'},
  {speaker:VERA,text:'Las columnas giran por el anillo antes de entrar en la plaza. Aguanta el asedio. Si la red resiste, la guerra resiste. Ya ni cifran sus partes. Escucha.'},
  {speaker:ECLIPSE,text:'...que nadie se retire... el Eclipse no se apaga... repito... el Eclipse no se apaga...'},
  {speaker:VERA,text:'Por la Esperanza y por todos los que cruzaron el puente. Acabemos con el eclipse, comandante.'},
 ]},
];

// Cierre del arco: pantalla de victoria de la última misión de campaña
// (Ciudadela del Eclipse). El resumen de victoria del mapa ya cuenta lo
// práctico; esto es el cierre emocional de Vera y los civiles.
export const CAMPAIGN_EPILOGUE={map:15,speaker:VERA,text:'¿Lo oyes, comandante? Silencio. El primero en un año de guerra. En la costa encienden hoy las luces de las casas, y en alguna de ellas está la gente de la Esperanza. Yo recuperé mi voz; vosotros recuperasteis el camino a casa. Empezó en un puente y terminó aquí. Gracias, comandante.'};

// La viñeta solo abre en las misiones de campaña (Normal, Veterano y Casual):
// Operación, Resistencia y los Retos conservan su arranque directo.
export function introFor(map,variant){
 if(!variant||variant.group!=='Campaña')return null;
 const entry=MAP_INTROS.find(e=>e.map===map);
 if(!entry)return null;
 const chapterIndex=campaignChapters.findIndex(c=>c.maps.includes(map));
 return {
  chapter:campaignChapters[chapterIndex]?.name??'',
  chapterNum:chapterIndex+1,
  mission:CAMPAIGN_ORDER.indexOf(map)+1,
  panels:entry.panels,
 };
}
