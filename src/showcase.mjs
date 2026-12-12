// La maniobra de Puente Verde: misión especial de demostración del arte nuevo
// (tanque aliado, artillero pulido, blindados y suministros). Tablero propio al
// final de MAPS: la campaña y las otras ocho especiales no cambian.
export const ART_MAP=24;
export const ART_SUPPLY_VALUE=40, ART_DEADLINE=56, ART_RADIUS=76;
const p=(lane,gap,spacing,types)=>types.map((type,i)=>[type,i===0?gap:spacing,lane]);
export const artBoard={name:'Pradera de Puente Verde',tag:'PRADERA · MANIOBRAS',biome:0,seed:2024,theme:['#8fb56f','#47624a','#dfe9a8','#a5cf85','#c9b57f'],entrances:['Pradera oeste','Pradera este'],tips:[],device:[],cap:7,height:708,baseX:239,
 routes:[
  [[62,-24],[62,120],[170,158],[170,300],[80,352],[80,470],[200,520],[239,600],[239,735]],
  [[418,-24],[418,128],[310,168],[310,290],[402,340],[402,462],[282,512],[239,600],[239,735]]],
 pads:[[130,60],[350,70],[225,150],[100,205],[375,205],[140,330],[330,335],[120,480],[360,470],[239,565]],
 signs:[[244,32,'PRADERA 07'],[300,645,'CAMPAMENTO']]};
export const artSites=[{x:60,y:150,start:2,end:19},{x:424,y:225,start:9,end:27},{x:205,y:430,start:19,end:37},{x:306,y:618,start:31,end:50}];
export const artSetup={cash:320,hp:14,energy:40,preplaced:[{pad:9,kind:6},{pad:7,kind:4}]};
export const artWaves=[['Demostración en la pradera','Los blindados capturados vienen en columna. Recoge los suministros cuando la zona esté despejada.',[
 ...p(0,.45,.7,[0,0,0,2,0]),...p(1,1.1,.65,[0,2,0,0]),...p(0,1.6,.8,[2,0,0,2]),...p(1,1.4,.6,[0,0,2,0,2]),
 ...p(0,2.2,.55,[0,2,2,0]),...p(1,2.0,.75,[2,0,0,0,2]),...p(0,2.4,.5,[0,0,0,2]),...p(1,2.6,.9,[2,2]),
 ...p(0,1.2,1.0,[2,0,2]),...p(1,.6,.8,[0,2]),
]]];
export const artMission={id:'maneuver',map:ART_MAP,title:'La maniobra de Puente Verde',tag:'DEMOSTRACIÓN · SUMINISTROS',action:'Jugar la maniobra',mark:'✦',objective:`Recoge tres de los cuatro suministros antes de que se cierre el paso a los ${ART_DEADLINE} segundos.`,brief:'El Puente Verde sale de maniobras con los artilleros. Los blindados capturados vienen en columna: recoge los suministros cuando la zona esté despejada.'};
