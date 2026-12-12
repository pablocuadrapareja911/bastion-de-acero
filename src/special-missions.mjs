import {CRATE_MAP,CRATE_DEADLINE,CRATE_RADIUS,CRATE_SURVIVE,crateBoard,crateSites,crateSetup,crateWaves,crateMission,grantCrate} from './five-crates.mjs';
import {EXTRA_OBJECTIVES,extraObjective,BEACON_ZONES} from './special-maps.mjs';
// Special missions are deliberately independent of campaign unlocks and medals.
import {CONVOY_MAP} from './convoy.mjs';
import {ART_MAP,artBoard,artSites,artSetup,artWaves,artMission,ART_DEADLINE,ART_RADIUS,ART_SUPPLY_VALUE} from './showcase.mjs';
export const RECOVERY_MAP=17, SIGNAL_MAP=18;
export const SPECIAL_MISSIONS=Object.freeze([
 {id:'convoy',map:CONVOY_MAP,title:'Convoy Esperanza',tag:'ESCOLTA · 3 OLEADAS',action:'Jugar escolta',mark:'↱',objective:'Haz llegar al menos dos de los tres camiones al otro lado del vado.',brief:'Para cada camión, elige entre un atajo sin cobertura y un rodeo junto a tus torres.'},
 {id:'recovery',map:RECOVERY_MAP,title:'Suministros bajo cero',tag:'RECUPERACIÓN · CONTRARRELOJ',action:'Recuperar suministros',mark:'▤',objective:'Recoge tres de los cuatro depósitos antes de que se cierre el paso a los 45 segundos.',brief:'Cada depósito se abre a su hora. Si hay enemigos cerca, despeja la zona para poder recogerlo.'},
 {id:'signal',map:SIGNAL_MAP,title:'La señal de medianoche',tag:'TRANSMISIÓN · DOS ANTENAS',action:'Emitir la señal',mark:'⌁',objective:'Consigue emitir por las dos antenas antes de 55 segundos.',brief:'Cada antena necesita 8 segundos seguidos sin interferencias. Si activas la otra antena o se acerca un enemigo, la emisión actual se corta y tienes que reiniciarla.'},
 ...EXTRA_OBJECTIVES,
 artMission,crateMission,
]);
export const specialMission=map=>SPECIAL_MISSIONS.find(m=>m.map===map);
export const RECOVERY_DEADLINE=45, RECOVERY_GOAL=3, RECOVERY_RADIUS=72;
export const SIGNAL_DEADLINE=55, SIGNAL_SECONDS=8, SIGNAL_RADIUS=90;
const cells=[{x:110,y:188,start:2,end:15},{x:355,y:232,start:9,end:25},{x:134,y:405,start:18,end:34},{x:353,y:500,start:29,end:45}];
const masts=[{x:135,y:263},{x:340,y:414}];
const pack=(lane,gap,spacing,types)=>types.map((type,i)=>[type,i===0?gap:spacing,lane]);
const recoveryBoard={name:'Estación bajo cero',tag:'NIEVE · DEPÓSITOS',biome:1,seed:1785,theme:['#aac4ca','#6c879c','#e3ebd6','#a6d8e4','#b4b8a9'],entrances:['Andén norte','Paso del hielo'],tips:[],device:[],cap:7,
 routes:[[[83,-24],[83,116],[182,150],[182,266],[92,302],[64,363],[85,414],[179,433],[199,471],[149,525],[237,553],[239,735]],[[380,-24],[380,118],[294,179],[294,281],[402,303],[439,361],[418,405],[309,424],[289,459],[313,495],[408,473],[266,568],[239,628],[239,735]]],
 pads:[[145,96],[325,99],[226,217],[333,325],[153,324],[87,559],[329,552],[184,620],[297,626]],height:708,baseX:239,
 signs:[[244,45,'ESTACIÓN NORTE'],[327,615,'REFUGIO']],
};
const signalBoard={name:'Cumbre de Medianoche',tag:'NOCHE · RED DE ANTENAS',biome:6,seed:1926,theme:['#586d87','#293749','#72839c','#8295b0','#b0a5a0'],entrances:['Risco oeste','Cresta este'],tips:[],device:[],cap:7,
 routes:[[[67,-22],[67,132],[177,178],[177,295],[65,373],[65,490],[192,555],[333,535],[365,571],[305,619],[239,622],[239,735]],[[402,-22],[402,155],[295,221],[295,326],[410,364],[426,426],[385,474],[254,489],[152,535],[130,595],[187,621],[239,622],[239,735]]],
 pads:[[119,110],[356,119],[219,242],[101,345],[238,365],[384,484],[94,551],[176,616],[348,656]],height:708,baseX:239,signs:[[247,86,'CUMBRE 06'],[157,679,'PUESTO DE RADIO']],
};
export const OBJECTIVE_MAPS=[recoveryBoard,signalBoard,...EXTRA_OBJECTIVES.map(m=>m.board),artBoard,crateBoard];
// La recuperación se configura por mapa: la Estación bajo cero conserva sus valores.
export const recoveryCfg=map=>map===CRATE_MAP?{sites:crateSites,goal:crateSites.length,deadline:CRATE_DEADLINE,radius:CRATE_RADIUS}:({sites:map===ART_MAP?artSites:cells,goal:RECOVERY_GOAL,deadline:map===ART_MAP?ART_DEADLINE:RECOVERY_DEADLINE,radius:map===ART_MAP?ART_RADIUS:RECOVERY_RADIUS});
const recoveryWaves=[['Último tren','Los depósitos se abren uno detrás de otro. No esperes a que cierren.',[
 ...pack(0,.45,.69,[0,0,1,0,0]),...pack(1,1.15,.72,[1,0,0,2,0]),...pack(0,1.8,.91,[1,2,0,7]),...pack(1,1.25,.68,[0,1,0,0,2]),...pack(0,2.7,.5,[1,7,0,0]),...pack(1,3.5,.95,[0,2,0,7,0]),...pack(0,3.4,.42,[0,0,0,0]),...pack(1,4.4,.8,[1,0,2,0,7]),
]]];
const signalWaves=[['Una frecuencia libre','Manda la señal por cada antena durante un hueco sin enemigos cerca.',[
 ...pack(0,.45,.69,[1,0,0,0,1]),...pack(0,.9,.85,[2,0,7,0,0]),...pack(1,1.1,.7,[1,0,5,0,7,0]),...pack(0,2.1,.55,[0,1,0,2,0]),...pack(1,2.0,.68,[0,1,2,5,7]),...pack(0,2.3,.74,[1,2,0,1,0]),...pack(1,3,.8,[6,0,0,2,0,7]),...pack(0,4.1,.7,[2,1,0,0]),
]]];
export const objectiveWaves=s=>s.objective.id==='recovery'?(s.map===CRATE_MAP?crateWaves:s.map===ART_MAP?artWaves:recoveryWaves):s.objective.id==='signal'?signalWaves:[extraObjective(s.map).wave];
export const objectiveSetup=map=>map===RECOVERY_MAP?{cash:365,hp:14,preplaced:[{pad:2,kind:0},{pad:4,kind:2}]}:map===SIGNAL_MAP?{cash:320,hp:14,preplaced:[{pad:2,kind:0},{pad:4,kind:2}]}:map===ART_MAP?artSetup:map===CRATE_MAP?crateSetup:extraObjective(map)?{cash:extraObjective(map).budget,hp:extraObjective(map).hp,energy:extraObjective(map).energy,preplaced:extraObjective(map).preplaced.map(([pad,kind])=>({pad,kind}))}:null;
export const initialObjective=map=>map===RECOVERY_MAP||map===ART_MAP||map===CRATE_MAP?{id:'recovery',secured:0,done:recoveryCfg(map).sites.map(()=>false),result:null}:map===SIGNAL_MAP?{id:'signal',secured:0,done:[false,false],active:null,charge:0,reset:null,result:null}:extraObjective(map)?{id:extraObjective(map).id,secured:0,counts:[0,0],result:null}:null;
export const objectiveSites=s=>s.objective?.id==='recovery'?recoveryCfg(s.map).sites:s.objective?.id==='signal'?masts:[];
export const deadline=s=>s.objective?.id==='recovery'?recoveryCfg(s.map).deadline:SIGNAL_DEADLINE;
export function objectiveStatus(s,i){
 const o=s.objective,p=objectiveSites(s)[i];if(!p||!o)return 'invalid';if(o.done[i])return 'done';
 if(o.id==='recovery'&&s.last>=p.end)return 'expired';
 if(s.phase!=='wave'||(o.id==='recovery'&&s.last<p.start))return 'waiting';
 const r=o.id==='recovery'?recoveryCfg(s.map).radius:SIGNAL_RADIUS;
 if(s.enemies.some(e=>e.hp>0&&e.y>8&&Math.hypot(e.x-p.x,e.y-p.y)<r))return 'jammed';
 return o.active===i?'active':'ready';
}
export function useObjective(s,i){
 if(objectiveStatus(s,i)!=='ready')return false;
 const o=s.objective;
 if(o.id==='recovery'){o.done[i]=true;o.secured++;
  // En la maniobra cada suministro recogido entra como suministros de verdad.
  if(s.map===CRATE_MAP)grantCrate(s,crateSites[i]);
  if(s.map===ART_MAP){const site=recoveryCfg(s.map).sites[i];s.cash+=ART_SUPPLY_VALUE;s.fx.push({type:'supplies',x:site.x,y:site.y,value:ART_SUPPLY_VALUE,life:.85,max:.85});}
 }
 else{o.active=i;o.charge=0;o.reset=null;}
 return true;
}
export function updateObjective(s,dt){
 const o=s.objective;if(!o||s.phase!=='wave')return false;
 const def=extraObjective(s.map);if(def)return finishExtra(s,def);
 if(o.id==='signal'&&o.active!==null){
  const site=o.active;
  if(objectiveStatus(s,site)==='jammed'){o.active=null;o.charge=0;o.reset=site;}
  else if((o.charge+=dt)>=SIGNAL_SECONDS-1e-8){o.done[site]=true;o.secured++;o.active=null;o.charge=0;o.reset=null;}
 }
 if(o.secured>=(o.id==='recovery'?recoveryCfg(s.map).goal:2)&&(s.map!==CRATE_MAP||s.last>=CRATE_SURVIVE))o.result='won';
 else if(s.last>=deadline(s)-1e-8)o.result='timeout';
 else if(o.id==='recovery'&&o.secured+recoveryCfg(s.map).sites.filter((p,i)=>!o.done[i]&&s.last<p.end).length<recoveryCfg(s.map).goal)o.result='missed';
 if(!o.result)return false;
 s.phase=o.result==='won'?'won':'lost';return true;
}

export function objectiveKill(s,e,source){
 const o=s.objective;if(!o||s.phase!=='wave')return;
 if(o.id==='hunt'&&e.type===3)o.secured=1;
 if(o.id==='combo'&&source==='frozen-comet')o.secured++;
 if(o.id==='beacons'){
  const i=BEACON_ZONES.findIndex(z=>(z.x-e.x)**2+(z.y-e.y)**2<=z.r**2);
  if(i>=0)o.counts[i]=Math.min(extraObjective(s.map).goal,o.counts[i]+1);
 }
}
function finishExtra(s,def){
 const o=s.objective,clear=s.cue===s.queue.length&&s.enemies.length===0;
 switch(o.id){
  case 'hunt':{
   const heavy=s.enemies.find(e=>e.type===3&&e.hp>0);
   if(o.secured)o.result='won';else if(heavy&&heavy.d>=def.value||clear)o.result='passed';break;
  }
  case 'reserve':if(clear)o.result=s.cash>=def.goal?'won':'spent';break;
  case 'blockade':if(s.leaks)o.result='leak';else if(clear)o.result='won';break;
  case 'combo':if(o.secured>=def.goal)o.result='won';else if(clear)o.result='quota';break;
  case 'beacons':if(o.counts.every(n=>n===def.goal))o.result='won';else if(clear)o.result='quota';break;
 }
 if(!o.result)return false;
 s.phase=o.result==='won'?'won':'lost';return true;
}
