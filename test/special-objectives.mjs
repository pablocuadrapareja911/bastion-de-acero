import test from 'node:test';
import assert from 'node:assert/strict';
import {createObjective,start,step,build,sell,MAPS} from '../src/engine.mjs';
import {SPECIAL_MISSIONS,RECOVERY_MAP,SIGNAL_MAP,objectiveStatus,useObjective,objectiveSites,updateObjective} from '../src/special-missions.mjs';
import {campaignProgress,missionVariants} from '../src/campaign.mjs';
const dt=1/60;
function run(map, plan, act, remove=false){
 const s=createObjective(map);
 if(remove)s.towers.forEach((t,i)=>{if(t)sell(s,i);});
 for(const [pad,kind] of plan)assert.ok(build(s,pad,kind),`build ${map} ${pad}/${kind}`);
 assert.ok(start(s));
 for(let i=0;i<60*65&&s.phase==='wave';i++){
  if(act==='recover')objectiveSites(s).forEach((_,j)=>{if(objectiveStatus(s,j)==='ready')useObjective(s,j);});
  if(act==='signal'&&s.objective.active===null){const idx=objectiveSites(s).findIndex((_,j)=>objectiveStatus(s,j)==='ready');if(idx>=0)useObjective(s,idx);}
  step(s,dt);
 }
 return s;
}
test('specials do not appear as campaign variants or add route medals',()=>{
 assert.equal(SPECIAL_MISSIONS.length,10);
 assert.equal(campaignProgress({'16:Normal':{medals:3},'17:Normal':{medals:3}}).count,0);
 assert.equal(campaignProgress({}).cleared.length,17);
 assert.equal(new Set(SPECIAL_MISSIONS.map(m=>JSON.stringify(MAPS[m.map].routes))).size,10);
 for(const m of SPECIAL_MISSIONS)assert.deepEqual(missionVariants[m.map],[]);
 assert.notDeepEqual(MAPS[RECOVERY_MAP].routes,MAPS[SIGNAL_MAP].routes);
});
test('recovery is earned by securing three open deposits under real wave pressure',()=>{
 const s=run(RECOVERY_MAP,[[0,0],[1,2],[3,1],[5,0]],'recover');
 assert.equal(s.phase,'won');assert.equal(s.objective.secured,3);assert.ok(s.last>=18&&s.last<45);
});
test('recovery fails after too many closures even if the base survives',()=>{
 const s=run(RECOVERY_MAP,[[0,0],[1,2],[3,1],[5,0]],'ignore');
 assert.equal(s.objective.result,'missed');assert.equal(s.phase,'lost');assert.ok(s.hp>0);
});
test('timing and occupancy gate recovery and prevent duplicate collection',()=>{
 const s=createObjective(RECOVERY_MAP);assert.equal(useObjective(s,0),false);start(s);s.last=2;
 const {x,y}=objectiveSites(s)[0];s.enemies=[{x,y,hp:5}];assert.equal(objectiveStatus(s,0),'jammed');assert.equal(useObjective(s,0),false);
 s.enemies=[];assert.equal(useObjective(s,0),true);assert.equal(useObjective(s,0),false);assert.equal(s.objective.secured,1);
 s.last=25;assert.equal(objectiveStatus(s,1),'expired');
});
test('signal requires two actual uninterrupted transmissions under wave pressure',()=>{
 const s=run(SIGNAL_MAP,[[0,0],[1,2],[3,1],[5,0]],'signal');
 assert.equal(s.phase,'won');assert.deepEqual(s.objective.done,[true,true]);assert.ok(s.last>=16&&s.last<55);
});
test('surviving the onslaught alone does not win the signal objective',()=>{
 const s=run(SIGNAL_MAP,[[0,0],[1,2],[3,1],[5,0]],'ignore');
 assert.equal(s.objective.result,'timeout');assert.equal(s.phase,'lost');assert.ok(s.hp>0);
});
test('jammed signal loses its timer and switching targets never banks progress',()=>{
 const s=createObjective(SIGNAL_MAP);start(s);assert.equal(useObjective(s,0),true);updateObjective(s,4);
 assert.equal(useObjective(s,1),true);assert.equal(s.objective.charge,0);
 const {x,y}=objectiveSites(s)[1];s.enemies=[{x,y,hp:10}];updateObjective(s,.1);assert.equal(s.objective.reset,1);assert.equal(s.objective.active,null);assert.equal(s.objective.charge,0);
 s.enemies=[];assert.equal(useObjective(s,1),true);updateObjective(s,7.9);assert.equal(s.objective.secured,0);updateObjective(s,.1);assert.equal(s.objective.secured,1);
});
