import test from 'node:test';
import assert from 'node:assert/strict';
import {createObjective,start,step,build,MAPS,powerCost} from '../src/engine.mjs';
import {CRATE_MAP,CRATE_SURVIVE,CRATE_DEADLINE,crateSites} from '../src/five-crates.mjs';
import {objectiveSites,objectiveStatus,useObjective,specialMission} from '../src/special-missions.mjs';
import {campaignProgress,missionVariants} from '../src/campaign.mjs';

test('new special is isolated from the campaign',()=>{
 assert.equal(MAPS[CRATE_MAP].name,'Puesto de la Cantera');
 assert.equal(specialMission(CRATE_MAP).id,'five-crates');
 assert.deepEqual(missionVariants[CRATE_MAP],[]);
 assert.equal(campaignProgress({'25:Recuperación':{medals:3}}).count,0);
});
test('collecting each open single-use refuerzo gives its announced benefit',()=>{
 const s=createObjective(CRATE_MAP);assert.equal(s.hp,s.maxHP-2);assert.equal(objectiveSites(s).length,5);
 assert.equal(useObjective(s,0),false);assert.ok(start(s));
 s.last=14.1;
 const {x,y}=crateSites[0];s.enemies=[{x,y,hp:10}];assert.equal(objectiveStatus(s,0),'jammed');assert.equal(useObjective(s,0),false);s.enemies=[];
 const cash=s.cash,cost=powerCost(s,0),materials={...s.materials};
 for(let i=0;i<5;i++){assert.equal(useObjective(s,i),true);assert.equal(useObjective(s,i),false);}
 assert.equal(s.cash,cash+24);assert.equal(powerCost(s,0),cost-18);assert.equal(s.hp,s.maxHP);assert.equal(s.drill,1);
 for(const k of Object.keys(materials))assert.equal(s.materials[k],materials[k]+1);
 assert.equal(s.fx.filter(f=>f.type==='cratePickup').length,5);
 step(s,1/60);assert.equal(s.phase,'wave','collecting all five does not skip the wave');
});
function play(collect){
 const s=createObjective(CRATE_MAP),seen=new Set();
 for(const [pad,kind] of [[2,0],[3,2],[8,1],[9,5]])assert.ok(build(s,pad,kind));
 assert.ok(start(s));
 for(let i=0;i<60*(CRATE_DEADLINE+1)&&s.phase==='wave';i++){
  if(collect)for(let j=0;j<5;j++)if(objectiveStatus(s,j)==='ready')useObjective(s,j);
  step(s,1/60);for(const e of s.enemies)if(e.y>5)seen.add(e.type);
 }
 return [s,[...seen].sort()];
}
test('real wave exposes all eight types and can be won with all five refuerzos',()=>{
 const [s,seen]=play(true);assert.deepEqual(seen,[0,1,2,3,4,5,6,7]);assert.equal(s.phase,'won');
 assert.equal(s.objective.secured,5);assert.ok(s.last>=CRATE_SURVIVE&&s.last<CRATE_DEADLINE);assert.ok(s.hp>0);
});
test('running out of enemies is not a win with crates missing',()=>{
 const [s]=play(false);assert.equal(s.phase,'lost');assert.equal(s.objective.result,'timeout');assert.ok(s.hp>0);
});
