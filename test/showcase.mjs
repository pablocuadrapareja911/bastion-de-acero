import test from 'node:test';
import assert from 'node:assert/strict';
import {createObjective,start,step,build,sell,MAPS,moveTank,tankDestinations} from '../src/engine.mjs';
import {SPECIAL_MISSIONS,objectiveStatus,useObjective,objectiveSites,deadline} from '../src/special-missions.mjs';
import {ART_MAP,ART_SUPPLY_VALUE,ART_DEADLINE} from '../src/showcase.mjs';
import {campaignProgress,missionVariants} from '../src/campaign.mjs';
const dt=1/60;
function run(map, plan, collect=true){
 const s=createObjective(map);
 for(const [pad,kind] of plan)assert.ok(build(s,pad,kind),`build ${map} ${pad}/${kind}`);
 assert.ok(start(s));
 for(let i=0;i<60*70&&s.phase==='wave';i++){
  if(collect)objectiveSites(s).forEach((_,j)=>{if(objectiveStatus(s,j)==='ready')useObjective(s,j);});
  step(s,dt);
 }
 return s;
}
test('la maniobra se suma como novena especial sin tocar campaña ni las otras ocho',()=>{
 assert.equal(SPECIAL_MISSIONS.length,10);
 assert.equal(MAPS.length,26);
 assert.equal(MAPS[ART_MAP].name,'Pradera de Puente Verde');
 assert.equal(campaignProgress({}).cleared.length,17);
 assert.equal(campaignProgress({'24:Demostración':{medals:3}}).count,0);
 assert.deepEqual(missionVariants[ART_MAP]??[],[]);
 assert.equal(new Set(SPECIAL_MISSIONS.map(m=>JSON.stringify(MAPS[m.map].routes))).size,10);
});
test('el tablero sale con el tanque aliado y el artillero colocados, y el tanque puede cambiar de puesto',()=>{
 const s=createObjective(ART_MAP);
 const placed=s.towers.map((t,i)=>t?`${i}:${t.kind}`:null).filter(Boolean);
 assert.deepEqual(placed,['7:4','9:6']);
 assert.ok(tankDestinations(s,9).length>0);
 assert.ok(moveTank(s,9,tankDestinations(s,9)[0]));
 assert.equal(s.towers[9],null);
});
test('cada suministro recogido suma suministros de verdad',()=>{
 const s=createObjective(ART_MAP);
 assert.ok(start(s));
 s.last=3;
 const before=s.cash;
 assert.equal(objectiveStatus(s,0),'ready');
 assert.equal(useObjective(s,0),true);
 assert.equal(s.cash,before+ART_SUPPLY_VALUE);
 assert.equal(s.objective.secured,1);
});
test('la maniobra se gana recogiendo tres suministros bajo la oleada de blindados',()=>{
 const s=run(ART_MAP,[[2,5],[5,0],[6,1]]);
 assert.equal(s.phase,'won');
 assert.equal(s.objective.secured,3);
 assert.ok(s.last>=19&&s.last<ART_DEADLINE);
 assert.ok(s.kills>0);
});
test('sin recoger, la maniobra se pierde aunque el bastión aguante',()=>{
 const s=run(ART_MAP,[[2,5],[5,0],[6,1]],false);
 assert.equal(s.phase,'lost');
 assert.ok(['missed','timeout'].includes(s.objective.result));
});
test('la contrarreloj de la maniobra es la suya, no la de la Estación bajo cero',()=>{
 const s=createObjective(ART_MAP);
 assert.equal(deadline(s),ART_DEADLINE);
 assert.equal(objectiveSites(s).length,4);
});
