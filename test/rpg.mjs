import assert from 'node:assert/strict';
import test from 'node:test';
import {
 MAPS, EN, RADIO, create, start, step, build, upgrade, combatStats, enemyStats, enemyCounter, fitBrass, fitCopper,
 DOCTRINES, EXPOSURE, DRILL_MAX, MASTERY_DAMAGE, chooseDoctrine, canChooseDoctrine,
 chooseReward, order, route, activateRadio, activateTactic, tacticSpec, power,
 limit, forecast, relocateTower, undoRelocation, tractorDestinations, sell, isArmored,
} from '../src/engine.mjs';
import {missionVariants,campaignProgress,replayLock,resultKey} from '../src/campaign.mjs';
import {chooseTransmission, transmissionFor} from '../src/story.mjs';
const pad=5, dt=1/60, hp=9999;
const close=(a,b)=>assert(Math.abs(a-b)<1e-7,`${a} != ${b}`);
const buildAt=(s,i,kind,branch)=>{assert(build(s,i,kind));if(branch>=0)assert(upgrade(s,i,branch));return s.towers[i];};
const rig=(kind,branch,list,extra=false)=>{
 const s=create();s.cash=999;const t=buildAt(s,pad,kind,branch);if(extra)buildAt(s,3,0,-1);
 assert(start(s));s.queue=[];
 const [x,y]=MAPS[s.map].pads[pad];
 s.paths=list.map(({dx=0,dy=0})=>route([[x+dx,y+dy],[x+dx,y+dy+700]]));
 s.enemies=list.map(({type=0,dx=0,dy=0},lane)=>({id:lane+1,type,lane,d:0,x:x+dx,y:y+dy,a:0,hp,max:hp,speed:0,freeze:0,flash:0,slow:1,slowTime:0}));
 return [s,t];
};
const expectedBase=[
 [[112,10,.4,0,1,0,0,.45],[140,16.368,.432,0,1,0,0,.83],[112,13.2,.264,0,1,0,0,.45]],
 [[130,40,1.82,44,1,0,0,.57],[137,52.8,1.82,68,1,0,0,.57],[130,76.56,1.82,39,1,0,0,.83]],
 [[114,22,.9,0,.67,1.05,0,1],[114,29.04,.9,0,.67,1.05,2,1],[124,29.04,.9,0,.47,1.5,0,1]],
];
// Independent numeric oracle; changes in configuration should deliberately update this table too.
const expectedMods=[[[18,1,1.15,0,0,0,.1],[0,.88,.80,0,0,0,0]],
 [[0,.85,1,16,0,0,0],[0,1.20,1,-10,0,0,0]],[[ -12,1,1,0,.12,.30,0],[18,1.15,1.15,0,0,0,0]]];
test('stat contract: 504 exact combinations of all core builds, doctrines, materials and drill',()=>{
 let checks=0;
 for(let kind=0;kind<3;kind++)for(let branch=-1;branch<2;branch++)for(const option of (branch<0?[-1]:[-1,0,1]))for(let drill=0;drill<=DRILL_MAX;drill++)for(let m=0;m<4;m++){
  const s=create();s.cash=999;const t=buildAt(s,pad,kind,branch);
  t.damage=MASTERY_DAMAGE;if(option>=0)assert(chooseDoctrine(s,pad,option));
  if(m&1){s.materials.copper=1;assert(fitCopper(s,pad));}if(m&2){s.materials.brass=1;assert(fitBrass(s,pad));}
  s.drill=drill;
  const [range,damage,interval,splash,slow,time,chain,armor]=expectedBase[kind][branch+1];
  const [r,d,i,a,sl,du,ar]=option<0?[0,1,1,0,0,0,0]:expectedMods[kind][option];
  const actual=combatStats(s,t,pad),shot=damage*d*(m&2?1.15:1);
  close(actual.range,range+r+(m&1?14:0));close(actual.damage,shot);close(actual.armoredDamage,shot*Math.min(1,armor+ar));
  close(actual.rate,(1+.08*drill)/(interval*i));close(actual.splash,splash+a);close(actual.slow,Math.max(.30,slow-sl));
  close(actual.slowTime,time+du);close(actual.eliteSlow.duration,actual.slowTime/2);close(actual.eliteSlow.speed,1-(1-actual.slow)/2);assert.equal(actual.chain,chain);
  if(branch>=0)assert.equal(tacticSpec(t).veteran,true);checks++;
 }
 assert.equal(checks,504);
});
test('actual physical/electrical hits and Coraza selection agree across all five enemy types',()=>{
 for(let kind=0;kind<3;kind++)for(let branch=-1;branch<2;branch++)for(let type=0;type<5;type++){
  const [s,t]=rig(kind,branch,[{type}]);const a=combatStats(s,t,pad);step(s,dt);
  close(hp-s.enemies[0].hp,type===2||type===3?a.armoredDamage:a.damage);
  assert.equal(isArmored(type),type===2||type===3);
 }
 const [s]=rig(0,0,[{type:2,dx:-10},{type:3},{type:4,dx:10}]);assert(order(s,pad,1));step(s,dt);
 assert.equal(s.enemies.find(e=>e.hp<hp).type,3);
});
test('Núcleo follows actual mortar radius and never hits invisible targets',()=>{
 const [s,t]=rig(1,0,[{dx:-45},{dx:0},{dx:45}]);assert(order(s,pad,2));step(s,dt);
 const a=combatStats(s,t,pad);[a.edgeDamage,a.damage,a.edgeDamage].forEach((n,i)=>close(hp-s.enemies[i].hp,n));
 const [z]=rig(1,1,[{dx:-40},{dx:0},{dx:40}]);assert(order(z,pad,2));step(z,dt);assert.equal(z.enemies.filter(e=>e.hp<hp).length,1);
 const [b]=rig(1,0,[{dy:5-MAPS[0].pads[pad][1]},{dy:4-MAPS[0].pads[pad][1]}]);step(b,dt);assert(b.enemies.every(e=>e.hp===hp));
});
test('Élite resists both slow axes; strongest-only slow expired independently; Pulso still freezes',()=>{
 const [s,t]=rig(2,1,[{dx:-10},{type:4,dx:10}]);t.cool=99;s.enemies.forEach(e=>e.speed=60);
 assert.equal(activateTactic(s,pad),2);step(s,dt);close(s.enemies[0].d,.2);close(s.enemies[1].d,.6);
 close(s.enemies[0].tacticSlow,2.5-dt);close(s.enemies[1].tacticSlow,1.25-dt);
 const [x,y]=MAPS[s.map].pads[pad];s.energy=100;assert(power(s,1,x,y));const pos=s.enemies.map(e=>e.d);step(s,dt);assert.deepEqual(s.enemies.map(e=>e.d),pos);
 const [z,u]=rig(2,1,[{type:0}]);step(z,dt);const foe=z.enemies[0];assert.equal(foe.slow,.47);u.cool=99;
 for(let k=0;k<40;k++)step(z,dt);u.branch=0;u.cool=0;step(z,dt);assert.equal(foe.slow,.47);u.cool=99;
 for(let k=0;k<52;k++)step(z,dt);assert.equal(foe.slow,.67,'the weaker slow survives without extending the stronger one');
});
test('Cadena marks its two closest secondary targets; physical shots, not powers or Tesla, get +12%',()=>{
 const [s,t]=rig(2,0,[{dx:0},{dx:42},{dx:12},{type:2,dx:28}],true);s.towers[3].cool=99;step(s,dt);
 assert.deepEqual(s.enemies.map(e=>e.exposed>0),[false,false,true,true]);
 const foes=s.enemies; const old=foes[3].hp;
 const [x,y]=MAPS[0].pads[3];s.paths[3]=route([[x,y],[x,y+700]]);s.enemies=[foes[3]];
 s.towers[3].cool=0;t.cool=99;step(s,dt);close(old-foes[3].hp,10*.45*(1+EXPOSURE.amp));
 const beforeSpell=foes[3].hp;s.energy=100;assert(power(s,0,x,y));close(beforeSpell-foes[3].hp,134);
 for(let k=0;k<122;k++)step(s,dt);assert.equal(foes[3].exposed,0);
 s.towers[3].cool=0;const afterExpiry=foes[3].hp;step(s,dt);close(afterExpiry-foes[3].hp,4.5);
 const [z,u]=rig(2,0,[{}, {dx:15}]);step(z,dt);for(let k=0;k<30;k++)step(z,dt);u.cool=0;step(z,dt);close(z.enemies[1].exposed,EXPOSURE.duration);close(hp-z.enemies[1].hp,2*29.04*.57);
});
test('real cadence is bounded by one engine tick of nominal; Baliza radius and expiry agree with UI',()=>{
 const [s,t]=rig(0,1,[{}]);s.drill=DRILL_MAX;assert(activateRadio(s,pad));
 const a=combatStats(s,t,pad);assert(a.boosted);close(a.effectiveInterval,a.baseInterval*RADIO.interval);
 const far=MAPS[0].pads.findIndex(([x,y])=>Math.hypot(x-s.radio.x,y-s.radio.y)>RADIO.radius);
 assert(far>=0);assert(!combatStats(s,t,far).boosted);
 const ticks=[];let prior=s.enemies[0].hp;
 for(let k=1;k<=420;k++){step(s,dt);if(prior!==s.enemies[0].hp){ticks.push(k);prior=s.enemies[0].hp;}}
 for(const [i,k] of ticks.slice(0,12).entries())if(i){const actual=(k-ticks[i-1])*dt;assert(actual>=a.effectiveInterval-1e-8&&actual<a.effectiveInterval+dt+1e-8);}
 s.last=RADIO.duration;assert.equal(combatStats(s,t,pad).boosted,false);
});
test('earned threshold counts no overkill, doctrines are run-only, immutable and keep Tractor identity',()=>{
 const [z,t]=rig(0,0,[{}]);z.enemies[0].hp=.25;t.damage=419.5;
 assert(!chooseDoctrine(z,pad,0));step(z,dt);close(t.damage,419.75);assert.equal(tacticSpec(t).veteran,false);
 const s=create(1);s.cash=999;const u=buildAt(s,0,0,0);assert(start(s));s.cue=s.queue.length;step(s,dt);assert(s.reward);assert.equal(s.wave,2);
 u.damage=MASTERY_DAMAGE-.001;assert(!canChooseDoctrine(s,0,0));u.damage=MASTERY_DAMAGE;
 const charge=tacticSpec(u).value, cash=s.cash, reward=s.reward;
 assert(!chooseDoctrine(s,0,-1));assert(chooseDoctrine(s,0,0));assert(!chooseDoctrine(s,0,1));assert.equal(s.cash,cash);assert.equal(s.reward,reward);assert.equal(tacticSpec(u).value,charge);
 const dest=tractorDestinations(s,0)[0];assert(relocateTower(s,0,dest));assert.equal(s.towers[dest],u);assert(undoRelocation(s));assert.equal(s.towers[0].doctrine,0);
 assert(sell(s,0));assert.equal(s.towers[0],null);assert(build(s,0,0));assert.equal(s.towers[0].doctrine,undefined);
});
test('enemy dossier HP and leak match real wave queue in every map and mode; progression stays record-based',()=>{
 let total=0;
 for(const [map,variants] of missionVariants.entries())for(const v of variants){const s=create(map,...v.args);
  for(let w=1;w<=limit(s);w++){
   s.phase='prep';s.wave=w;const transmission=transmissionFor(s);if(transmission)assert(chooseTransmission(s,transmission.options.length-1));
   const shown=forecast(s);assert(start(s));const queue=s.queue.slice();for(let k=0;k<queue.length;k++)queue[k].at=0;step(s,dt);
   const actual=shown.map(row=>row.map(()=>0));for(const e of s.enemies){actual[e.lane][e.type]++;const sheet=enemyStats(s,e.type);close(sheet.hp,e.max);assert.equal(sheet.hurt,EN[e.type].hurt);}assert.deepEqual(actual,shown);s.enemies=[];total++;
  }
 }
 assert(total>200);const records={[resultKey(0,'Normal')]:{medals:1}};const progress=campaignProgress(records);
 assert.equal(progress.next,1);assert.equal(replayLock(1,missionVariants[1].find(v=>v.id==='Normal'),progress,false),null);
 assert(replayLock(1,missionVariants[1].find(v=>v.id==='Resistencia'),progress,false));
 console.log(`dossier/queue agreement: ${total} waves across ${missionVariants.flat().length} map/mode pairs`);
});


test('counter advice respects disabled powers and unavailable tower options',()=>{
 for(const s of [create(0,false,true),create(0,false,false,'bateria-cero')]){
  assert(!enemyCounter(s,4).includes('Pulso'));assert.match(enemyCounter(s,4),/Concentra disparos/);
 }
 assert.match(enemyCounter(create(),4),/Pulso congela igual/);
 assert(!enemyCounter(create(1,false,false,'campo-cerrado'),3).includes('Impacto pesado'));
 assert.match(enemyCounter(create(1),3),/Impacto pesado/);
});
