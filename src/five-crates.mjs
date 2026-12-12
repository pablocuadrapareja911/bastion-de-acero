// Special mission. New map ID appended after Puente Verde; no campaign scoring.
export const CRATE_MAP=25, CRATE_DEADLINE=65, CRATE_SURVIVE=32, CRATE_RADIUS=49;
export const crateBoard={name:'Puesto de la Cantera',tag:'CANTERA · CINCO REFUERZOS',biome:4,seed:2036,theme:['#ac9174','#735e47','#d8c39b','#7f9c8c','#c0a780'],entrances:['Rampa oeste','Rampa este'],tips:[],device:[],cap:8,height:708,baseX:239,
 routes:[[[86,-24],[86,109],[151,155],[151,253],[75,305],[75,408],[133,473],[133,551],[239,633],[239,735]],[[393,-24],[393,119],[326,171],[326,234],[414,299],[414,407],[344,459],[344,554],[239,633],[239,735]]],
 pads:[[149,68],[330,73],[108,203],[372,207],[130,348],[355,343],[188,514],[286,520],[142,617],[331,616]],signs:[[239,40,'CANTERA 05']]};
export const crateSites=Object.freeze([
 {x:236,y:124,start:2,kind:'crate',label:'Suministros',effect:'+24 suministros',accent:'#ffdc89'},
 {x:225,y:231,start:5,kind:'battery',label:'Batería',effect:'−18 energía en el próximo poder',accent:'#9ee8ff'},
 {x:235,y:338,start:8,kind:'med',label:'Reparación',effect:'Hasta +2 de vida',accent:'#bdf3cd'},
 {x:232,y:438,start:11,kind:'drill',label:'Entrenamiento',effect:'+8% de cadencia',accent:'#e0c8ff'},
 {x:235,y:574,start:14,kind:'scrap',label:'Chatarra',effect:'+1 acero, cobre y latón',accent:'#ffc9a6'},
].map(site=>Object.freeze({...site,end:CRATE_DEADLINE})));
export const crateSetup={cash:390,hp:22,startDamage:2,energy:46,preplaced:[{pad:4,kind:0},{pad:5,kind:2},{pad:6,kind:5},{pad:7,kind:6}]};
const p=(lane,gap,spacing,types)=>types.map((type,i)=>[type,i===0?gap:spacing,lane]);
export const crateWaves=[['Dos rampas, cinco refuerzos','Recoge los cinco refuerzos mientras llegan enemigos de tierra y aire.',[
 ...p(0,.6,.95,[0,1,2]),...p(1,.7,.95,[5,7,4]),...p(0,.9,.98,[6,3]),
 ...p(1,.95,.83,[1,5,0,7]),...p(0,1,.92,[2,6,4]),...p(1,.85,1.05,[5,7,3]),
 ...p(0,1.2,.81,[0,1,6,2]),...p(1,1.13,.85,[4,5,7]),...p(0,1.3,1.05,[1,2,0]),
]]];
export const crateMission={id:'five-crates',map:CRATE_MAP,title:'Operación Cinco Cajas',tag:'PRUEBA DE ARTE · OLEADA MIXTA',action:'Jugar Cinco Cajas',mark:'▦',objective:'Recoge los cinco refuerzos y aguanta al menos 32 segundos. La extracción cierra a los 65 segundos.',brief:'Por las dos rampas llegan los ocho tipos de enemigo. Ya tienes defensas: puedes reforzarlas durante la preparación. Toca los refuerzos cuando estén listos.'};

export function grantCrate(s,site){
 switch(site.kind){
  case 'crate': s.cash+=24;break;
  case 'battery': s.reserve=true;break;
  case 'med': s.hp=Math.min(s.maxHP,s.hp+2);break;
  case 'drill': s.drill++;break;
  case 'scrap': s.materials.steel++;s.materials.copper++;s.materials.brass++;break;
 }
 s.fx.push({type:'cratePickup',x:site.x,y:site.y,life:1.55,max:1.55,label:site.label,color:site.accent});
}
