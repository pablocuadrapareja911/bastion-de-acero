import {CAMPAIGN_IDS} from './long-campaign.mjs';
// Sala de Mejoras: meta-progreso permanente al estilo Kingdom Rush.
// Cuatro ramas de cinco mejoras, compradas con puntos de misiones superadas.
export const TREES=Object.freeze([
 Object.freeze({id:'torres',name:'Torres',icon:'⚒',nodes:Object.freeze([
  {id:'t1',icon:'⌖',name:'Mira telescópica',cost:1,detail:'+12 de alcance a todas las defensas.'},
  {id:'t2',icon:'✸',name:'Munición pesada',cost:1,detail:'+8% de daño a todas las defensas.'},
  {id:'t3',icon:'⚒',name:'Logística de campaña',cost:2,detail:'Construir y mejorar defensas cuesta un 8% menos.'},
  {id:'t4',icon:'↯',name:'Cadencia de tiro',cost:2,detail:'+8% de velocidad de ataque.'},
  {id:'t5',icon:'➤',name:'Punta de tungsteno',cost:3,detail:'+12% de daño contra la coraza.'},
 ].map(Object.freeze))}),
 Object.freeze({id:'poderes',name:'Poderes',icon:'⚡',nodes:Object.freeze([
  {id:'p1',icon:'✚',name:'Baterías cargadas',cost:1,detail:'Empiezas cada misión con +15 de energía.'},
  {id:'p2',icon:'❆',name:'Pulso profundo',cost:1,detail:'Pulso congela 0,7 s más.'},
  {id:'p3',icon:'☄',name:'Cometa reforzado',cost:2,detail:'+20% de daño de Cometa.'},
  {id:'p4',icon:'∞',name:'Reactor estable',cost:2,detail:'La energía se regenera un 25% más rápido.'},
  {id:'p5',icon:'ϟ',name:'Disparo eficiente',cost:3,detail:'Los poderes cuestan 6 de energía menos.'},
 ].map(Object.freeze))}),
 Object.freeze({id:'suministros',name:'Suministros',icon:'✦',nodes:Object.freeze([
  {id:'s1',icon:'$',name:'Convoy extra',cost:1,detail:'Empiezas con +30 suministros.'},
  {id:'s2',icon:'♺',name:'Desguace fino',cost:1,detail:'Retirar una defensa devuelve el 75% en vez del 65%.'},
  {id:'s3',icon:'⬆',name:'Ruta comercial',cost:2,detail:'Los envíos empiezan en nivel 2.'},
  {id:'s4',icon:'❂',name:'Botín de guerra',cost:2,detail:'+8 suministros al superar cada oleada.'},
  {id:'s5',icon:'⛁',name:'Cargamento sellado',cost:3,detail:'Empiezas con +1 de cada material.'},
 ].map(Object.freeze))}),
 Object.freeze({id:'bastion',name:'Bastión',icon:'♜',nodes:Object.freeze([
  {id:'b1',icon:'♥',name:'Muros dobles',cost:1,detail:'+3 de vida máxima del bastión.'},
  {id:'b2',icon:'⚙',name:'Equipo de reparación',cost:1,detail:'Reparación recupera hasta 3 de vida.'},
  {id:'b3',icon:'⛨',name:'Blindaje reactivo',cost:2,detail:'El blindaje de acero absorbe 3 puntos de daño.'},
  {id:'b4',icon:'◎',name:'Antena amplificada',cost:2,detail:'La baliza cubre un 20% más y dura 2 s más.'},
  {id:'b5',icon:'♨',name:'Fuego dirigido',cost:3,detail:'+10% de daño a las defensas dentro de la baliza.'},
 ].map(Object.freeze))}),
]);
export const NODES=Object.freeze(TREES.flatMap(t=>t.nodes.map(n=>Object.freeze({...n,tree:t.id}))));

// Flags numericos que el motor aplica. Ausencia de meta = comportamiento base.
const FLAGS={
 t1:{towerRange:12},t2:{towerDamage:.08},t3:{discount:.08},t4:{towerRate:.08},t5:{pierce:.12},
 p1:{energy:15},p2:{freeze:.7},p3:{comet:.20},p4:{regen:.25},p5:{powerDiscount:6},
 s1:{cash:30},s2:{salvage:.10},s3:{supply:1},s4:{waveCash:8},s5:{materials:1},
 b1:{hp:3},b2:{repair:1},b3:{shield:1},b4:{radioRadius:.20,radioDuration:2},b5:{beaconDamage:.10},
};
const ZERO={towerRange:0,towerDamage:0,discount:0,towerRate:0,pierce:0,energy:0,freeze:0,comet:0,regen:0,powerDiscount:0,cash:0,salvage:0,supply:0,waveCash:0,materials:0,hp:0,repair:0,shield:0,radioRadius:0,radioDuration:0,beaconDamage:0};
export function metaFlags(meta){
 const f={...ZERO};
 if(!meta)return f;
 for(const id of meta){const d=FLAGS[id];if(d)for(const k in d)f[k]+=d[k];}
 return f;
}
export const nodeById=id=>NODES.find(n=>n.id===id)??null;
export const treeOf=id=>TREES.find(t=>t.nodes.some(n=>n.id===id))??null;
// Una mejora se puede comprar si la anterior de su rama ya está activa.
export function unlocked(meta,id){
 const tree=treeOf(id);if(!tree)return false;
 const i=tree.nodes.findIndex(n=>n.id===id);
 return i===0||meta.includes(tree.nodes[i-1].id);
}
export const totalSpent=meta=>meta.reduce((n,id)=>n+(nodeById(id)?.cost??0),0);
// Puntos por primera victoria en cada modo de campaña: Normal 3, Veterano 2, Operación 1.
export const POINTS_PER_MODE=Object.freeze({Normal:3,Veterano:2,['Operación']:1});
export function pointsEarned(records,won){
 let total=0;
 for(const [mode,points] of Object.entries(POINTS_PER_MODE))
  for(const map of CAMPAIGN_IDS)if((mode!=='Operación'||map<9)&&(won(records,map,mode)||mode==='Normal'&&won(records,map,'Casual')))total+=points;
 return total;
}
export const POINTS_MAX=9*6+(CAMPAIGN_IDS.length-9)*5;
