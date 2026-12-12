export const HEROES=Object.freeze([
 {id:'aguja',name:'Aguja',role:'Tiradora · Tierra y aire',color:'#dc99ee',glyph:'✦',range:102,speed:163,damage:16,interval:.72,slow:.74,air:true,ability:'Hilo de escarcha',description:'Congela 2,2 s hasta 4 enemigos cercanos.',radius:121,cooldown:19,voice:['Tengo el pulso frío.','Por aquí no pasan.','La escarcha encuentra su camino.']},
 {id:'remache',name:'Remache',role:'Zapador · Tierra en área',color:'#ffc57b',glyph:'✹',range:73,speed:128,damage:24,interval:1.08,blast:30,ability:'Carga de demolición',description:'Inflige 88 de daño hasta a 5 enemigos terrestres cercanos.',radius:105,cooldown:20,voice:['Que tiemble el suelo.','Ya puse la mecha.','¡Nunca falta pólvora!']},
 {id:'brujula',name:'Brújula',role:'Operadora · Tierra y aire, perfora coraza',color:'#92eee0',glyph:'◈',range:116,speed:147,damage:13,interval:.59,air:true,pierce:true,ability:'Arco toroidal',description:'Inflige 58 de daño hasta a 3 enemigos cercanos, incluidos los voladores.',radius:132,cooldown:17,voice:['Frecuencia despejada.','Señal en movimiento.','Circuito cerrado.']},
]);
export const HERO_XP=[0,54,155,305,500];
export const heroSpec=h=>HEROES.find(x=>x.id===h?.id)??HEROES[0];
export const TOWER_LINES=[
 {build:'Guardia en posición.',upgrade:'Ahora sí tenemos puntería.',attack:'¡Blanco a la vista!'},
 {build:'El mortero tiene la última palabra.',upgrade:'Una carga especial.',attack:'¡Cuerpo a tierra!'},
 {build:'Hay chispa en el aire.',upgrade:'Voltaje al máximo.',attack:'¡Contacto!'},
 {build:'Patrulla, al camino.',upgrade:'Nadie se queda atrás.',attack:'¡Aguantad la línea!'},
 {build:'Ametrallador en posición.',upgrade:'Barrera de fuego lista.',attack:'¡Vienen en grupo!'},
 {build:'Bazuca en posición.',upgrade:'Preparado para los blindados.',attack:'¡Veo la coraza!'},
 {build:'Tanque en posición.',upgrade:'Tanque reforzado.',attack:'¡Cubriendo la ruta!'},
];
export const ACHIEVEMENTS=[
 {id:'first',name:'Primera bandera',detail:'Gana una misión de campaña o de juego libre.'},
 {id:'perfect',name:'Acero intacto',detail:'Consigue tres medallas en una misión.'},
 {id:'hero',name:'Al mando',detail:'Activa la habilidad de un héroe.'},
 {id:'line',name:'La línea aguanta',detail:'Bloquea a tres enemigos a la vez con una patrulla.'},
 {id:'air',name:'Cielo limpio',detail:'Derriba 5 Avispas en una misma misión.'},
 {id:'boss',name:'Cae el gigante',detail:'Destruye un Coloso.'},
 {id:'veteran',name:'Veterano del frente',detail:'Supera una misión en Veterano.'},
 {id:'campaign',name:'De punta a punta',detail:'Supera los nueve mapas del frente original.'},
];
export function recordAwards(records,wonRecord){
 const entries=Object.values(records),seen=entries.some(r=>r?.medals>0),v=Object.keys(records).some(k=>k.endsWith(':Veterano')&&records[k]?.medals>0);
 return [seen?'first':null,entries.some(r=>r?.medals===3)?'perfect':null,v?'veteran':null,Array.from({length:9},(_,m)=>['Casual','Normal','Veterano','Operación','Resistencia'].some(mode=>wonRecord(records,m,mode))).every(Boolean)?'campaign':null].filter(Boolean);
}
