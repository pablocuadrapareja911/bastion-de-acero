// Misión especial «Convoy Esperanza»: escolta en lugar de defensa estática.
// Tres camiones cruzan el vado; en el cruce el jugador marca la ruta de cada
// camión (atajo corto sin puestos, o rodeo largo junto a sus torres) y gana
// si llegan al menos dos. Datos puros, sin importar el motor, para evitar
// dependencias circulares: engine.mjs integra estas piezas.

export const CONVOY_MAP=16;
export const CONVOY_TRUCKS=3;
export const CONVOY_TRUCK_HP=300;
export const CONVOY_TRUCK_SPEED=42;
// A esta distancia un enemigo de tierra se engancha al camión y lo machaca
// hasta que una defensa lo derribe (o el camión llega o cae).
export const CONVOY_ATTACK_RADIUS=34;
export const CONVOY_MAX_BOARDERS=2;
// Daño por golpe de cada tipo enemigo contra un camión (un golpe cada 0,75 s).
export const CONVOY_TRUCK_DPS=[12,9,24,52,20,0,18,11];
export const CONVOY_START_CASH=430;
export const CONVOY_HP=16;
export const CONVOY_ROUTE_NAMES=['Atajo','Rodeo'];
export const CONVOY_ROUTE_NOTES=['Corto · sin cobertura','Largo · junto a tus torres'];
// Torres ya desplegadas junto al rodeo al empezar la misión.
export const CONVOY_PREPLACED=Object.freeze([{pad:3,kind:0},{pad:4,kind:2}]);

const HEAD=[[239,-20],[239,150],[239,260]];
const JUNCTION=[239,260];
const REJOIN=[239,815];
const SHORTCUT=[[306,430],[286,610],REJOIN];
const DETOUR=[[110,300],[45,395],[45,565],[100,700],[175,775],REJOIN];
const TAIL=[[239,947]];

const pack=(lane,gap,spacing,types)=>types.map((type,i)=>[type,i===0?gap:spacing,lane]);

export const CONVOY_BOARD=Object.freeze({
 name:'Vado de la Esperanza',tag:'VADO · CRUCE DEL CONVOY',biome:6,feature:'ford',
 desc:'El convoy Esperanza cruza el vado en tres camiones. En el cruce marcas la ruta de cada camión: el atajo del barranco es más corto pero no tiene puestos de defensa; el rodeo del cauce pasa junto a tus torres. Ganas si llegan al menos dos camiones.',
 seed:611,theme:['#c9a06e','#7c5a4e','#e8c891','#a8705c','#dcb08a'],
 entrances:['Convoy · atajo','Convoy · rodeo','Colina oeste','Colina este','Barranco del atajo','Cauce del rodeo','Puerta del vado'],
 tips:[],
 routes:[
  [...HEAD,...SHORTCUT,...TAIL],
  [...HEAD,...DETOUR,...TAIL],
  [[-20,180],[110,205],JUNCTION,...SHORTCUT,...TAIL],
  [[500,150],[380,190],JUNCTION,...DETOUR,...TAIL],
  [[520,420],[400,440],...SHORTCUT,...TAIL],
  [[-20,500],[52,560],[100,700],[175,775],REJOIN,...TAIL],
  [[520,860],[380,845],REJOIN,...TAIL],
 ],
 pads:[[150,170],[335,160],[140,330],[96,470],[150,620],[150,835],[390,800],[90,760],[368,912]],
 device:[{name:'Barricada del vado',x:300,y:880,r:95,kind:'hold'}],
 signs:[[178,238,'← RODEO'],[330,296,'ATAJO →']],
 height:920,baseX:239,cap:7,
});

export const CONVOY_WAVES=Object.freeze([
 ['El convoy arranca','El primer camión sale del vado. Tropas por las colinas y exploradores tanteando los dos ramales.',
  [...pack(2,.55,.5,[0,0,0,0,0,0]),...pack(3,2.4,.55,[0,0,1,0,0]),...pack(4,3.6,.6,[1,1,1]),...pack(5,1.4,.6,[1,1,1])]],
 ['Emboscada en el cruce','Blindados bajan a cortar el paso por los dos ramales. El segundo camión necesita cobertura real.',
  [...pack(2,.5,.45,[0,0,0,0,0]),...pack(3,1.8,.5,[1,1,1,1]),...pack(4,2.6,.95,[2,0,0]),...pack(5,2.2,.95,[2,0,0]),...pack(6,3.2,.55,[1,1,1])]],
 ['La última milla','Un Coloso sale a cerrar la puerta del vado mientras caen los últimos grupos. El tercer camión lo cruza todo.',
  [[3,.9,6],...pack(2,1.6,.42,[0,0,0,0,0,0]),...pack(3,2.4,.6,[4,0,0]),...pack(4,3.0,.9,[2,2]),...pack(5,1.8,.9,[2,2]),...pack(6,3.4,.5,[1,1,1,1])]],
]);

// Marca la ruta que tomará el próximo camión que cruce el desvío.
export function chooseConvoyRoute(s,i){
 if(!s?.convoy||(i!==0&&i!==1)||s.convoy.route===i)return false;
 s.convoy.route=i;return true;
}
export const convoyRouteName=s=>CONVOY_ROUTE_NAMES[s?.convoy?.route??1];

export function convoyResult(s){
 const c=s?.convoy;
 if(!c||s.practice||!['won','lost'].includes(s.phase))return null;
 const delivered=`Camiones que llegaron: ${c.arrived} de ${CONVOY_TRUCKS}.`;
 const lost=`Camiones perdidos: ${c.destroyed}.`;
 if(s.phase==='won')return {title:'¡Llegó el convoy!',text:`${delivered} ${lost}`};
 const reason=s.hp<=0?'El bastión cayó antes de completar la escolta.':c.destroyed>=2?'La escolta perdió demasiados camiones.':'No llegaron suficientes camiones.';
 return {title:s.hp<=0?'Cayó el bastión':'El convoy no llegó',text:`${reason} ${delivered} ${lost}`};
}
