import test from 'node:test';
import assert from 'node:assert/strict';
import { MAPS, create, build, upgrade, start, step, chooseReward, fitCopper, fitBrass, sell, refund, tractorDestinations, relocateTower, relocationUndoBlock, undoRelocation, forecast, waveFor, entranceNames, gateOpen, waveLaunchCue, siegePhaseLength, limit } from '../src/engine.mjs';
import { missionVariants } from '../src/campaign.mjs';
const finishWave=s=>{assert(start(s));for(let i=0;i<60*120&&s.phase==='wave';i++)step(s,1/60);assert.equal(s.phase,'prep');};
function ready(){
 const s=create(1);
 assert(build(s,0,0));assert(upgrade(s,0,0));
 finishWave(s);
 assert.equal(s.wave,2);assert.equal(s.reward.wave,1);
 return s;
}
const quantities=s=>({cash:s.cash,level:s.supplyLevel,hp:s.hp,energy:s.energy,materials:{...s.materials},towers:s.towers.filter(Boolean).length});
test('Tractor is restricted to the wave-one reward in Paso Helado Normal and a previous-wave defense',()=>{
 for(const args of [[0],[1,true],[1,false,true],[1,false,false,null,true],[0,false,false,'bateria-cero']]){
  const s=create(...args);assert(build(s,0,0));finishWave(s);assert.deepEqual(tractorDestinations(s,0),[]);assert(!relocateTower(s,0,1));
 }
 const s=create(1);assert(build(s,0,0));assert.deepEqual(tractorDestinations(s,0),[]);
 finishWave(s);assert(build(s,1,0));assert.deepEqual(tractorDestinations(s,1),[]);
 assert(!chooseReward(s,5),'generic reward selection cannot charge the Tractor');
 assert(chooseReward(s,0));assert.deepEqual(tractorDestinations(s,0),[]);
 assert(build(s,7,1),'defend the larger eastern scout packet');
 finishWave(s);assert.deepEqual(tractorDestinations(s,0),[]);
});
test('Tractor validates destination, preserves the whole tower and replaces the reinforcement',()=>{
 const s=ready();s.materials.copper=1;s.materials.brass=1;assert(fitCopper(s,0));assert(fitBrass(s,0));assert(build(s,1,0));
 const t=s.towers[0],before={...t},bank=quantities(s);
 assert(t.damage>0);assert(t.kills>0);
 for(const i of [-1,0,1,999,'5',5.1,NaN])assert(!relocateTower(s,0,i));
 for(const i of [-1,999,'0',NaN])assert(!relocateTower(s,i,5));
 assert.equal(s.reward.wave,1);assert.deepEqual(quantities(s),bank);
 assert(tractorDestinations(s,0).includes(5));assert(relocateTower(s,0,5));
 assert.equal(s.reward,null);assert.equal(s.towers[0],null);assert.equal(s.towers[5],t);assert.deepEqual(t,before);
 assert.deepEqual(quantities(s),bank);assert(!chooseReward(s,0));assert(!relocateTower(s,5,0));
 assert.equal(refund(t,s),Math.floor(t.spend*.65));
});
test('Undo preserves equipment, cannot overwrite a new tower, and resets the same reward',()=>{
 const s=ready(),t=s.towers[0],reward=s.reward,bank=quantities(s);
 assert(relocateTower(s,0,5));assert(build(s,0,0));assert.equal(relocationUndoBlock(s),'occupied');assert(!undoRelocation(s));
 assert.equal(s.towers[5],t);assert(sell(s,0));
 s.materials.copper=1;assert(fitCopper(s,5));assert(undoRelocation(s));assert(!undoRelocation(s));
 assert.equal(s.reward,reward);assert.equal(s.towers[0],t);assert(t.copper);assert.equal(s.towers[5],null);
 assert.deepEqual(quantities(s),bank);assert(chooseReward(s,0));assert.equal(s.cash,bank.cash+24);
});
test('Undo cannot resurrect a retired defense and expires when wave two starts',()=>{
 const s=ready();assert(relocateTower(s,0,5));assert(sell(s,5));assert.equal(relocationUndoBlock(s),'retired');assert(!undoRelocation(s));
 assert.equal(s.towers[0],null);assert.equal(s.towers[5],null);assert.equal(s.reward,null);
 const u=ready();assert(relocateTower(u,0,5));assert(start(u));assert.equal(u.relocation,null);assert(!undoRelocation(u));assert.deepEqual(tractorDestinations(u,5),[]);
});
test('Resistencia phase-two advice names exactly the entrances used in forecast and spawn queue',()=>{
 for(const [map] of MAPS.slice(0,10).entries()){
  const count=siegePhaseLength(map);
  for(let wave=count+1;wave<=count*2;wave++){
   const s=create(map,false,false,null,true);s.wave=wave;
   const labels=entranceNames(map),lanes=forecast(s).map(row=>row.some(Boolean)),[,hint]=waveFor(s);
   const forecastLabels=labels.filter((_,i)=>lanes[i]);
   assert.equal(hint,`Accesos activos: ${forecastLabels.join(' · ')}.`);
   assert(start(s));assert.deepEqual(labels.filter((_,i)=>s.queue.some(e=>e.lane===i)),forecastLabels);
  }
 }
 const dike=create(3,false,false,null,true);dike.wave=5;
 assert.equal(waveFor(dike)[1],'Accesos activos: Dique este · Compuerta.');
 assert.match(missionVariants[0].find(v=>v.id==='Resistencia').rule,/única entrada/);
});

test('Dique Marea phase-two title matches the real gate in every wave',()=>{
 const s=create(3,false,false,null,true),phaseLength=siegePhaseLength(3),states=new Set();
 for(let wave=phaseLength+1;wave<=phaseLength*2;wave++){
  s.wave=wave;const open=gateOpen(s);states.add(open);
  assert.equal(waveFor(s)[0],`Fase 2 · Compuerta ${open?'abierta':'cerrada'}`);
 }
 assert.deepEqual(states,new Set([true,false]));
 s.wave=1;assert.equal(waveFor(s)[0],'Patrulla del dique','the original phase keeps its title');
});
test('Wave-start cue follows actual queued Colosos, even without a boss hint',()=>{
 const examples=[[3,true,5,'wave'],[3,true,8,'boss'],[8,false,4,'boss'],[0,false,1,'wave']];
 for(const [map,siege,wave,cue] of examples){
  const s=create(map,false,false,null,siege);s.wave=wave;
  if(siege)assert(!waveFor(s)[1].includes('Coloso'));
  assert(start(s));assert.equal(waveLaunchCue(s),cue);
 }
});

test('Phase two does not reuse base titles about different routes or enemy groups',()=>{
 for(const [map,layout] of MAPS.slice(0,10).entries()){
  const s=create(map,false,false,null,true),normal=create(map),length=siegePhaseLength(map);
  for(let wave=1;wave<=length;wave++){
   s.wave=wave;normal.wave=wave===length?limit(normal):wave;
   if(map===2&&(wave===3||wave===4))assert.notEqual(waveFor(s)[0],waveFor(normal)[0],'campaign assault notices stay out of Resistencia');
   else assert.equal(waveFor(s)[0],waveFor(normal)[0],'first-phase name is unchanged');
   s.wave+=length;
   const [title]=waveFor(s);
   if(layout.gateLane!=null)assert.equal(title,`Fase 2 · Compuerta ${gateOpen(s)?'abierta':'cerrada'}`);
   else assert.equal(title,forecast(s).some(row=>row[3]>0)?'Fase 2 · Escolta de Coloso':'Fase 2 · Refuerzos enemigos');
  }
 }
 const paso=create(1,false,false,null,true);paso.wave=8;
 assert.equal(waveFor(paso)[0],'Fase 2 · Refuerzos enemigos');
 const [left,right]=forecast(paso).map(r=>r.reduce((a,b)=>a+b,0));
 assert(left>right,'more enemies on the left, unlike base wave 2');
});
