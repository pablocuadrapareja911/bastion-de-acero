import assert from 'node:assert/strict';
import test from 'node:test';
import {activateTactic,combatStats,build,chooseReward,create,MASTERY_DAMAGE,MAPS,medals,powersAllowed,start,step,tacticSpec,tacticTargets,upgrade} from '../src/engine.mjs';
import {chooseTransmission,transmissionFor} from '../src/story.mjs';
const prepare=(kind,branch)=>{
 const s=create();const pad=5;s.cash=999;assert(build(s,pad,kind));assert(upgrade(s,pad,branch));
 assert.equal(activateTactic(s,pad),0,'cannot use in prep');assert(start(s));
 return [s,pad,s.towers[pad]];
};
function pack(s,pad){
 const [x,y]=MAPS[s.map].pads[pad];
 s.enemies=[{type:0,d:160,x,y},{type:1,d:150,x:x+12,y},{type:2,d:140,x:x+23,y},{type:4,d:180,x:x+34,y},{type:3,d:120,x:x-23,y},{type:0,d:100,x:x+85,y}].map((e,i)=>({...e,id:i+1,lane:0,hp:150,freeze:0}));
 return s.enemies;
}
test('six branches have six visible abilities and different effects on the same convoy',()=>{
 const actual=[];
 for(let kind=0;kind<3;kind++)for(let branch=0;branch<2;branch++){
  const [s,pad,t]=prepare(kind,branch);const [,,armor,elite,heavy]=pack(s,pad);
  const pred=tacticTargets(s,pad),energy=s.energy,cash=s.cash;
  const result=activateTactic(s,pad);
  assert.equal(result,pred);assert.equal(s.energy,energy);assert.equal(s.cash,cash);
  assert.equal(activateTactic(s,pad),0,'charge consumed');assert.equal(tacticTargets(s,pad),0);
  assert.equal(s.lastTactic.name,tacticSpec(t).name);assert.equal(s.lastTactic.count,pred);
  actual.push([tacticSpec(t).name,result,150-armor.hp,150-heavy.hp,elite.tacticSlow??0]);
 }
 assert.deepEqual(actual.map(a=>a.slice(1)),[[1,58,0,0],[3,0,0,0],[5,38,0,0],[1,0,77,0],[3,0,0,0],[6,0,0,1.25]]);
 assert.equal(new Set(actual.map(a=>a[0])).size,6);
});
test('mastery is earned from dealt damage, boosts the action only, and belongs to this tower',()=>{
 const [s,pad,t]=prepare(0,0);const [,,armor]=pack(s,pad);
 const fresh=create();assert(build(fresh,pad,0));assert.equal(fresh.towers[pad].damage,0);
 t.damage=MASTERY_DAMAGE-1;assert.equal(tacticSpec(t).veteran,false);
 assert.equal(activateTactic(s,pad),1);assert.equal(150-armor.hp,58);assert.equal(tacticSpec(t).veteran,true);
 s.hp=s.maxHP=999;
 for(let i=0;i<60*120&&s.phase==='wave';i++){
  // Use the real built tower and let a real wave resolve; use normally placed enemies with motion fields.
  if(i===0)s.enemies=[];
  step(s,1/60);
 }
 assert.equal(s.phase,'prep');assert(chooseReward(s,0));if(transmissionFor(s))assert(chooseTransmission(s,1));assert(start(s));
 assert.equal(s.lastTactic,null);const second=pack(s,pad);assert.equal(activateTactic(s,pad),1);assert.equal(150-second[2].hp,72);
});
test('empty or wrong convoy costs no charge; power restrictions still hold',()=>{
 const s=create(0,false,false,'bateria-cero'),pad=5;s.cash=999;assert.equal(powersAllowed(s),false);assert(build(s,pad,0));assert(upgrade(s,pad,1));assert(start(s));
 assert.equal(activateTactic(s,pad),0);pack(s,pad);s.enemies=s.enemies.filter(e=>e.type>=2);assert.equal(activateTactic(s,pad),0);assert.equal(s.tacticUsed,false);assert.equal(s.lastTactic,null);
});
function bridge(branch){
 const s=create(0,false,false,null,false,null,{hero:'aguja'});assert(build(s,3,1));assert(build(s,5,0));assert(build(s,7,0));
 const used=[];
 while(s.phase==='prep'){
  if(s.reward)assert(chooseReward(s,0));if(transmissionFor(s))assert(chooseTransmission(s,1));
  if(s.wave===2)assert(upgrade(s,7,branch));if(s.wave===3)assert(upgrade(s,5,1-branch));if(s.wave===4){assert(upgrade(s,3,1));assert(build(s,13,2));}if(s.wave===5){assert(build(s,14,0));assert(upgrade(s,13,1));}
  assert(start(s));
  for(let i=0;i<60*180&&s.phase==='wave';i++){
   for(const j of [7,5,3])if(tacticTargets(s,j)>=(j===3?1:2-(s.towers[j].branch===0))&&activateTactic(s,j)){used.push(s.lastTactic.name);break;}
   step(s,1/60);
  }
 }
 return {s,used};
}
test('two real Puente Verde wins: early sniper versus early interception',()=>{
 for(const branch of [0,1]){
  const {s,used}=bridge(branch);assert.equal(s.phase,'won');assert(s.hp>=1);assert(medals(s)>=1);console.log(JSON.stringify({branch, hp:s.hp,medals:medals(s),used}));assert(used.includes(branch?'Ráfaga de intercepción':'Tiro perforante'));assert(used.length>=4);
 }
});

test('maneuver starts within the displayed range and Tesla paints the same pulse radius',()=>{
 for(const kind of [0,2]){
  const [s,pad,t]=prepare(kind,kind===0?0:1);
  s.meta=['t1'];t.copper=true;
  const [x,y]=MAPS[s.map].pads[pad],radius=combatStats(s,t,pad).range;
  const e={id:1,type:2,lane:0,d:160,x:x+radius+.01,y,hp:150};s.enemies=[e];
  assert.equal(tacticTargets(s,pad),0);assert.equal(activateTactic(s,pad),0);
  e.x=x+radius;assert.equal(tacticTargets(s,pad),1);assert.equal(activateTactic(s,pad),1);
  if(kind===2)assert.equal(s.fx.findLast(f=>f.type==='pulse').r,radius);
 }
});

test('maneuver starts within the displayed range and Tesla paints the same pulse radius',()=>{
 for(const kind of [0,2]){
  const [s,pad,t]=prepare(kind,kind===0?0:1);
  s.meta=['t1'];t.copper=true;
  const [x,y]=MAPS[s.map].pads[pad],radius=combatStats(s,t,pad).range;
  const e={id:1,type:2,lane:0,d:160,x:x+radius+.01,y,hp:150};s.enemies=[e];
  assert.equal(tacticTargets(s,pad),0);assert.equal(activateTactic(s,pad),0);
  e.x=x+radius;assert.equal(tacticTargets(s,pad),1);assert.equal(activateTactic(s,pad),1);
  if(kind===2)assert.equal(s.fx.findLast(f=>f.type==='pulse').r,radius);
 }
});
