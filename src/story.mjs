// Transmisiones: historia interactiva de campaña. Cada transmisión llega en la
// preparación de una oleada concreta y ofrece una decisión con efecto real:
// recursos inmediatos a cambio de enemigos extra visibles en el pronóstico.
// Solo campaña (Normal/Veterano); Operación y Retos conservan sus reglas fijas.
// Este módulo no importa el motor para evitar dependencias circulares.

const rep=(type,n,gap,lane)=>Array.from({length:n},()=>[type,gap,lane]);

// option.apply(s) muta el estado; addSpawns(s,n) añade enemigos a la oleada w.
const addSpawns=(s,wave,spawns)=>{s.story.mods.push({wave,spawns});};

export const TRANSMISSIONS=[
 // Cap. 1 · El frente
 {id:'puente-correo',map:0,wave:2,speaker:'Vera, la operadora',
  text:'Un correo del puente ofrece suministros incautados. Recogerlos retrasa la vigilancia del vado.',
  options:[
   {label:'Recoger los suministros',note:'+60 suministros; 4 tropas extra cruzan el puente en esta oleada.',apply:s=>{s.cash+=60;addSpawns(s,s.wave,rep(0,4,.55,0));}},
   {label:'Mantener la guardia',note:'Sin suministros extra; la oleada llega como estaba prevista.',apply:()=>{}}]},
 {id:'puente-herido',map:0,wave:4,speaker:'La Ingeniera',
  text:'Un artillero herido puede unirse a las cuadrillas. Su traslado dejará el vado sin vigilar un rato.',
  options:[
   {label:'Recoger al artillero',note:'+1 nivel de cadencia; 3 exploradores extra en esta oleada.',apply:s=>{s.drill=Math.min(5,(s.drill??0)+1);addSpawns(s,s.wave,rep(1,3,.5,0));}},
   {label:'No arriesgar el traslado',note:'Sin cadencia extra; la oleada llega como estaba prevista.',apply:()=>{}}]},
 // Paso Helado
 {id:'hielo-alpinista',map:1,wave:2,speaker:'Vigía de la cornisa',
  text:'Una alpinista conoce un atajo por el hielo y ofrece una bobina de cobre si la guiáis por el paso. Los vigilantes del este tendrán que dejar su puesto.',
  options:[
   {label:'Guiar a la alpinista',note:'+1 Cobre; 4 tropas extra por la derecha en esta oleada.',apply:s=>{s.materials.copper++;addSpawns(s,s.wave,rep(0,4,.55,1));}},
   {label:'Mantener la vigilancia',note:'Sin cobre; la oleada llega como estaba prevista.',apply:()=>{}}]},
 {id:'hielo-refugio',map:1,wave:5,speaker:'Vera, la operadora',
  text:'Una familia atrapada pide paso al refugio del bastión. Escoltarla exige abrir fuego de cobertura y revelar la posición.',
  options:[
   {label:'Escoltar a la familia',note:'+1 Acero y hasta +2 de vida; 2 blindados extra por la izquierda en esta oleada.',apply:s=>{s.materials.steel++;s.hp=Math.min(s.maxHP,s.hp+2);addSpawns(s,s.wave,rep(2,2,.9,0));}},
   {label:'Negar el paso',note:'Sin acero ni curación extra; la oleada original.',apply:()=>{}}]},
 // Oasis Bronce
 {id:'oasis-caravana',map:2,wave:2,speaker:'Capitán Soria, del convoy',
  text:'Una caravana mercante paga por cruzar el oasis bajo vuestra protección. Su polvo y ruido guían a los exploradores.',
  options:[
   {label:'Cobrar el peaje',note:'+75 suministros; 5 exploradores extra por el atajo en esta oleada.',apply:s=>{s.cash+=75;addSpawns(s,s.wave,rep(1,5,.5,1));}},
   {label:'Rechazar la caravana',note:'Sin suministros extra; la oleada llega como estaba prevista.',apply:()=>{}}]},
 {id:'oasis-pozo',map:2,wave:4,speaker:'La Ingeniera',
  text:'El pozo viejo aún tiene agua para las calderas. Sacarla ahora deja la serpentina sin vigilar.',
  options:[
   {label:'Sacar el agua',note:'+1 Acero; 4 tropas extra por la serpentina en esta oleada.',apply:s=>{s.materials.steel++;addSpawns(s,s.wave,rep(0,4,.5,0));}},
   {label:'No detenerse',note:'Sin acero; la oleada llega como estaba prevista.',apply:()=>{}}]},
 // Cap. 2 · Marea y acero
 {id:'dique-pescadores',map:3,wave:2,speaker:'Patrón del pesquero',
  text:'Los pescadores ofrecen sus redes para la compuerta. Tenderlas abre paso a un grupo por el centro.',
  options:[
   {label:'Tender las redes',note:'hasta +30 de energía; 4 tropas extra por la compuerta en esta oleada.',apply:s=>{s.energy=Math.min(100,s.energy+30);addSpawns(s,s.wave,rep(0,4,.55,2));}},
   {label:'Prescindir de las redes',note:'Sin energía extra; la oleada llega como estaba prevista.',apply:()=>{}}]},
 {id:'dique-marea',map:3,wave:3,speaker:'Vera, la operadora',
  text:'La marea baja antes de lo previsto. Podéis dragar el canal para ganar espacio, pero el ruido atrae a los blindados.',
  options:[
   {label:'Dragar el canal',note:'+1 Cobre y +1 Acero; 2 blindados extra por el centro en esta oleada.',apply:s=>{s.materials.copper++;s.materials.steel++;addSpawns(s,s.wave,rep(2,2,.95,2));}},
   {label:'Esperar la marea',note:'Sin materiales; la oleada llega como estaba prevista.',apply:()=>{}}]},
 // Fundición Roja
 {id:'forja-turno',map:4,wave:2,speaker:'Capataz del alto horno',
  text:'Los obreros de noche se ofrecen a alimentar las calderas. Su turno deja las vías del este sin vigilar.',
  options:[
   {label:'Aceptar el turno',note:'+1 nivel de cadencia; 4 tropas extra por el este en esta oleada.',apply:s=>{s.drill=Math.min(5,(s.drill??0)+1);addSpawns(s,s.wave,rep(0,4,.5,1));}},
   {label:'Cerrar los hornos',note:'Sin cadencia extra; la oleada llega como estaba prevista.',apply:()=>{}}]},
 {id:'forja-lingotes',map:4,wave:4,speaker:'La Ingeniera',
  text:'Queda una colada de lingotes sin marcar. Fundirla da material, pero el humo guía a la escolta.',
  options:[
   {label:'Fundir la colada',note:'+1 Acero y +1 Cobre; 2 élites extra por el oeste en esta oleada.',apply:s=>{s.materials.steel++;s.materials.copper++;addSpawns(s,s.wave,rep(4,2,.8,0));}},
   {label:'Dejar la colada',note:'Sin materiales; la oleada llega como estaba prevista.',apply:()=>{}}]},
 // Cap. 3 · Vías y barrancos
 {id:'delta-maquinista',map:5,wave:2,speaker:'La maquinista',
  text:'La maquinista del tren correo ofrece el cargamento que esconde. Descargarlo detiene un convoy en cada andén.',
  options:[
   {label:'Descargar el tren',note:'+85 suministros; 3 tropas extra por cada andén en esta oleada.',apply:s=>{s.cash+=85;addSpawns(s,s.wave,[...rep(0,3,.55,0),...rep(0,3,.55,1)]);}},
   {label:'Dejarlo pasar',note:'Sin suministros extra; la oleada llega como estaba prevista.',apply:()=>{}}]},
 {id:'delta-agujas',map:5,wave:3,speaker:'Vera, la operadora',
  text:'Podéis cambiar las agujas y retrasar el tráfico del este, pero el oeste queda libre unos minutos.',
  options:[
   {label:'Cambiar las agujas',note:'hasta +25 de energía; 4 exploradores extra por el oeste en esta oleada.',apply:s=>{s.energy=Math.min(100,s.energy+25);addSpawns(s,s.wave,rep(1,4,.5,0));}},
   {label:'No tocar nada',note:'Sin energía extra; la oleada llega como estaba prevista.',apply:()=>{}}]},
 // Cañón del Eco
 {id:'eco-mineros',map:6,wave:2,speaker:'Capataz de la mina',
  text:'Los mineros ofrecen cajas de suministros. Transportarlas por la garganta atrae miradas.',
  options:[
   {label:'Recoger las cajas',note:'+70 suministros; 4 tropas extra por la garganta en esta oleada.',apply:s=>{s.cash+=70;addSpawns(s,s.wave,rep(0,4,.55,1));}},
   {label:'No arriesgar la garganta',note:'Sin suministros extra; la oleada llega como estaba prevista.',apply:()=>{}}]},
 {id:'eco-eco',map:6,wave:3,speaker:'Vigía de la cornisa',
  text:'El vigía puede imitar el eco del enemigo y confundir a sus exploradores. La maniobra delata las cornisas.',
  options:[
   {label:'Imitar el eco',note:'+1 Cobre; 3 exploradores extra por las cornisas en esta oleada.',apply:s=>{s.materials.copper++;addSpawns(s,s.wave,[...rep(1,2,.6,0),...rep(1,1,.6,2)]);}},
   {label:'Guardar silencio',note:'Sin cobre; la oleada llega como estaba prevista.',apply:()=>{}}]},
 // Cap. 4 · Cielo y costa
 {id:'alba-correo',map:7,wave:2,speaker:'Capitán Soria, del convoy',
  text:'Un avión correo puede soltar su cargamento sobre la pista. El ruido del descenso guía a los exploradores.',
  options:[
   {label:'Autorizar el descenso',note:'+80 suministros; 5 exploradores extra por la pista central en esta oleada.',apply:s=>{s.cash+=80;addSpawns(s,s.wave,rep(1,5,.5,1));}},
   {label:'Negar la pista',note:'Sin suministros extra; la oleada llega como estaba prevista.',apply:()=>{}}]},
 {id:'alba-hangar',map:7,wave:4,speaker:'La Ingeniera',
  text:'En el hangar este queda un depósito de combustible. Vaciarlo alimenta la baliza, pero abre el hangar a los blindados.',
  options:[
   {label:'Vaciar el depósito',note:'hasta +35 de energía; 2 blindados extra por el hangar este en esta oleada.',apply:s=>{s.energy=Math.min(100,s.energy+35);addSpawns(s,s.wave,rep(2,2,.95,2));}},
   {label:'Precintar el hangar',note:'Sin energía extra; la oleada llega como estaba prevista.',apply:()=>{}}]},
 // Faro de Sal
 {id:'faro-convoy',map:8,wave:2,speaker:'Capitán Soria, del convoy',
  text:'Un convoy amigo pide paso por la dársena oeste antes de que cierre la noche. Abrir la compuerta para guiarlo atrae a los exploradores del rompeolas.',
  options:[
   {label:'Abrir la compuerta',note:'+90 suministros; 6 exploradores extra por el rompeolas en esta oleada.',apply:s=>{s.cash+=90;addSpawns(s,s.wave,rep(1,6,.48,1));}},
   {label:'Mantenerla cerrada',note:'Sin suministros extra; la oleada llega como estaba prevista.',apply:()=>{}}]},
 {id:'faro-lente',map:8,wave:4,speaker:'Vigía del faro',
  text:'La lente vieja puede enfocar la luz sobre las calderas enemigas. Encenderla delata la posición del faro.',
  options:[
   {label:'Encender la lente',note:'+1 Acero, +1 Cobre y hasta +25 de energía; 1 Coloso extra por la dársena oeste en esta oleada.',apply:s=>{s.materials.steel++;s.materials.copper++;s.energy=Math.min(100,s.energy+25);addSpawns(s,s.wave,[[3,1.4,0]]);}},
   {label:'Apagar el faro',note:'Sin materiales ni energía extra; la oleada original.',apply:()=>{}}]},
];

const lateDispatches=[
 [10,'jardines','Vera, la operadora','La señal del faro venía de un invernadero abandonado. Hay una bobina intacta junto al canal, pero su alarma alertará a la escolta.',0,'copper'],
 [11,'salinas','La Ingeniera','El registro del invernadero señala una calzada entre las salinas. Podemos recuperar unas reservas en la pasarela, a la vista de sus vigías.',1,'cash'],
 [12,'minas','Vera, la operadora','Las rutas de abastecimiento nacen en la mina. Si abrimos el almacén de las vagonetas habrá acero para el bastión, pero también ruido.',0,'steel'],
 [13,'antenas','Vera, la operadora','El convoy de la mina llevaba un código de transmisión. Podemos probarlo en una antena para llenar la batería; la escolta oirá el pulso.',1,'energy'],
 [14,'astillero','La Ingeniera','La transmisión confirma que la ciudadela recibe refuerzos del astillero. Queda un cajón de piezas cerca de la grúa. ¿Lo sacamos?',2,'cash'],
 [15,'eclipse','Vera, la operadora','Hemos llegado a la ciudadela. En el portón quedan placas de blindaje para nuestra última defensa, pero retirar una hará saltar la alarma.',0,'steel'],
];
const recovered={copper:['+1 Cobre',s=>s.materials.copper++],cash:['+65 suministros',s=>s.cash+=65],steel:['+1 Acero',s=>s.materials.steel++],energy:['Hasta +30 de energía',s=>s.energy=Math.min(100,s.energy+30)]};
for(const [map,id,speaker,text,lane,kind] of lateDispatches){const [label,gain]=recovered[kind];TRANSMISSIONS.push({id:`ampliada-${id}`,map,wave:5,speaker,text,options:[{label:'Recuperar el material',note:`${label}; 3 exploradores extra por la entrada ${lane+1} en esta oleada.`,apply:s=>{gain(s);addSpawns(s,s.wave,rep(1,3,.53,lane));}},{label:'Conservar la posición',note:'Sin material extra; la oleada original.',apply:()=>{}}]});}

// Transmisión pendiente para el estado actual: solo campaña, en preparación,
// una vez por partida. Devuelve el evento o null.
export function transmissionFor(s){
 if(!s.story||s.relay||s.special||s.contract||s.siege||s.phase!=='prep')return null;
 const ev=TRANSMISSIONS.find(e=>e.map===s.map&&e.wave===s.wave&&!s.story.done.includes(e.id));
 if(!ev)return null;
 return ev;
}

export function chooseTransmission(s,i){
 const ev=transmissionFor(s);
 if(!ev||!Number.isInteger(i)||!ev.options[i])return null;
 ev.options[i].apply(s);
 s.story.done.push(ev.id);
 s.story.log.push({id:ev.id,map:ev.map,wave:ev.wave,speaker:ev.speaker,choice:ev.options[i].label});
 return ev.options[i];
}

// Composición de la oleada con los enemigos aceptados por transmisiones.
// El pronóstico y la cola de salida usan este mismo listado.
export function compositionWithStory(s,group){
 if(!s.story?.mods?.length)return group;
 const extra=s.story.mods.filter(m=>m.wave===s.wave).flatMap(m=>m.spawns);
 return extra.length?[...group,...extra]:group;
}
