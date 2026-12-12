import assert from 'node:assert/strict';
import test from 'node:test';
import {MAPS,TOWERS,POWER,EN,create,build,upgrade,start,step,forecast,limit,waveFor,chooseReward,rewardAmount,canFitSteel,fitSteel,canFitCopper,fitCopper,canFitBrass,fitBrass,stats,combatStats,sell,refund,laneCoverage,power,powerCost,targets,deviceTargets,activateDevice,tacticTargets,activateTactic,sendHero,activateRadio,radioTargets,SUPPLY_MAX,SUPPLY_PAYOUTS,towerCap,siegePhaseLength,SIEGE_PHASE_BONUS} from '../src/engine.mjs';

test('resistance series doubles the campaign with rotated approaches',()=>{
 for(const [map,m] of MAPS.slice(0,9).entries()){
  const n=siegePhaseLength(map);
  const s=create(map,false,false,null,true);
  assert.equal(s.siege,true);assert.equal(limit(s),n*2,`${m.name}: two phases`);
  assert(!s.hard&&!s.special&&!s.contract);
  for(let w=1;w<=n;w++){
   s.wave=w;const a=forecast(s).map(row=>row.reduce((x,y)=>x+y,0));
   s.wave=w+n;const b=forecast(s).map(row=>row.reduce((x,y)=>x+y,0));
   assert(b.reduce((x,y)=>x+y,0)>a.reduce((x,y)=>x+y,0),`${m.name} wave ${w+n}: phase 2 adds escorts`);
   const [name,text]=waveFor(s);
   assert(name.startsWith('Fase 2 ·'),`${m.name} wave ${w+n} is labelled as phase 2`);
  }
  s.wave=n+1;
  const a=forecast(s);s.wave=1;const base=forecast(s);
  const total=rows=>rows.flat().reduce((x,y)=>x+y,0);
  if(s.paths.length>1){
   const moved=base.some((row,l)=>row.some((c,t)=>c>0&&a[l][t]===0));
   assert(moved||s.paths.length===1,`${m.name}: phase 2 moves at least one entrance`);
  }
 }
});
test('phase 2 pays a convoy bonus and a brass unit, once',()=>{
 const s=create(0,false,false,null,true);
 s.hp=s.maxHP=999;
 for(let w=1;w<=siegePhaseLength(0);w++){
  assert(start(s),`starts wave ${w}`);for(let i=0;i<60*240&&s.phase==='wave';i++)step(s,1/60);
  if(w<siegePhaseLength(0)&&s.reward)chooseReward(s,0);
 }
 assert(s.reward&&s.reward.phase===2,'reward marks the start of phase 2');
 assert.equal(s.materials.brass,1);
 const cash=s.cash;assert(s.cash>0);
 assert(chooseReward(s,0)>0);
 // Later waves must not repeat the banner.
 start(s);for(let i=0;i<60*240&&s.phase==='wave';i++)step(s,1/60);
 assert(s.reward&&!s.reward.phase,'no second banner inside phase 2');
 assert(cash>=0);
});
test('brass adds real damage, undo returns it, retirement consumes it',()=>{
 const s=create(0);s.materials.brass=1;assert(build(s,3,0));
 const t=s.towers[3],plain=stats(t).damage;
 assert(!canFitBrass(s,4));assert(fitBrass(s,3));assert.equal(fitBrass(s,3),false);
 assert(Math.abs(stats(t).damage-plain*1.15)<1e-9,'+15% damage');
 assert.equal(stats(t).range,TOWERS[0].range,'brass does not change range');
 assert(combatStats(s,t).damage>plain);
 const cash=s.cash;assert(sell(s,3));assert.equal(s.cash,cash+t.spend,'prep undo refunds everything');
 assert.equal(s.materials.brass,1,'undo returns the brass');
 const r=create(0);assert(build(r,3,0));r.materials.brass=1;assert(fitBrass(r,3));start(r);
 while(r.phase==='wave'&&r.last<120)step(r,1/60);
 assert.equal(r.phase,'prep');
 const spend=r.towers[3].spend,funds=r.cash;assert(sell(r,3));assert.equal(r.cash,funds+Math.floor(spend*.65),'post-wave sale refunds 65%');
 assert.equal(r.materials.brass,0,'retirement keeps the brass spent');
});
test('chatarra converts the reinforcement into one of each material',()=>{
 const s=create(5,false);start(s);for(let i=0;i<60*240&&s.phase==='wave';i++)step(s,1/60);
 assert(s.reward);const before={...s.materials},cash=s.cash,lvl=s.supplyLevel;
 assert.equal(rewardAmount(s,4),1);
 assert(chooseReward(s,4));
 assert.deepEqual(s.materials,{steel:before.steel+1,copper:before.copper+1,brass:before.brass+1});
 assert.equal(s.cash,cash);assert.equal(s.supplyLevel,lvl,'chatarra never levels supplies');
});
test('supply tiers reach levels 6 and 7',()=>{
 assert.equal(SUPPLY_MAX,7);
 assert.deepEqual([...SUPPLY_PAYOUTS],[24,32,40,52,64,78,94]);
 const s=create(2,false,false,null,true);s.hp=s.maxHP=999;
 let last=0;
 for(let w=1;w<=13;w++){start(s);for(let i=0;i<60*240&&s.phase==='wave';i++)step(s,1/60);if(s.reward)last=chooseReward(s,0);}
 assert.equal(s.supplyLevel,7);assert.equal(last,94);
});

// A deterministic field commander, good enough to prove each map is winnable.
function commander(s){
 const cast=forecast(s);
 const totals=cast.map(row=>row.reduce((x,y)=>x+y,0));
 const armored=cast.flatMap((row,l)=>[row[2]*totals[l]?1:0,0]).length&&cast.reduce((n,row)=>n+row[2]+row[3]+row[4],0);
 const total=totals.reduce((x,y)=>x+y,0);
 if(s.reward){
  if(s.hp<=s.maxHP-2&&!s.reward.clean&&Math.min(2,s.maxHP-s.hp)>0)chooseReward(s,2);
  else if(s.supplyLevel<5)chooseReward(s,0);
  else if((s.drill??0)<3)chooseReward(s,3);
  else if(s.supplyLevel<SUPPLY_MAX)chooseReward(s,0);
  else chooseReward(s,4);
 }
 while(canFitSteel(s))fitSteel(s);
 const empty=s.towers.map((t,i)=>t?null:i).filter(i=>i!==null);
 const score=(i,kind)=>laneCoverage(s,i,TOWERS[kind].range).reduce((n,p,l)=>n+p*(totals[l]>0?1:0),0);
 let guard=s.towers.filter(t=>t&&t.kind===0).length;
 let built=true;
 while(built&&s.towers.filter(Boolean).length<towerCap(s)){
  built=false;let best=null;
  for(const i of empty){
   if(!s.towers[i])continue;
  }
  for(const i of s.towers.map((t,i)=>t?null:i).filter(i=>i!==null)){
   for(let kind=0;kind<3;kind++){
    if(TOWERS[kind].price>s.cash)continue;
    if(kind===1&&total<12)continue;
    if(kind===2&&armored<2)continue;
    if(kind===0&&guard>=2&&s.towers.filter(Boolean).length>=2)continue;
    const sc=score(i,kind);
    if(sc>0&&(!best||sc>best.sc))best={i,kind,sc};
   }
  }
  if(best&&s.cash>=TOWERS[best.kind].price+20){
   if(build(s,best.i,best.kind)){if(best.kind===0)guard++;built=true;}
  }
 }
 // Upgrades once the line is set.
 let richest=null;
 for(const [i,t] of s.towers.entries()){
  if(!t||t.lvl!==1)continue;
  const sc=score(i,t.kind);
  if(!richest||sc>richest.sc)richest={i,t,sc};
 }
 if(richest&&s.cash>=TOWERS[richest.t.kind].upgrade+40){
  const branch=armored>=3?(richest.t.kind===1?1:0):(richest.t.kind===0?1:0);
  upgrade(s,richest.i,branch);
 }
 // Materials on the busiest tower without fittings.
 for(const [i,t] of s.towers.entries()){
  if(!t)continue;
  if(!t.copper&&canFitCopper(s,i))fitCopper(s,i);
  if(!t.brass&&canFitBrass(s,i))fitBrass(s,i);
 }
 if(s.hero){
  const lane=totals[0]>=(totals[1]??0)?0:1;
  sendHero(s,lane);
 }
}
function combat(s){
 let t=0;
 const id=setInterval?.cleared;
 while(s.phase==='wave'&&t<60*400){
  t++;
  // Devices hold or hit real groups.
  for(let i=0;i<(MAPS[s.map].device??[]).length;i++)if(deviceTargets(s,i)>=3)activateDevice(s,i);
  // One signature move per wave when it matters.
  if(!s.tacticUsed)for(const [i,tw] of s.towers.entries())if(tw&&tw.lvl===2&&tacticTargets(s,i)>=4){activateTactic(s,i);break;}
  // Radio speed-up on the busiest junction.
  if(!s.radioUsed&&s.enemies.length>=8){
   let best=-1,n=0;
   for(const [i,tw] of s.towers.entries())if(tw){const c=radioTargets(s,i).length;if(c>n){n=c;best=i;}}
   if(n>=2)activateRadio(s,best);
  }
  // Powers on real clusters.
  if(t%20===0&&s.enemies.length>=4){
   let bestE=null,bestN=0;
   for(const e of s.enemies){
    const near=s.enemies.filter(v=>Math.hypot(v.x-e.x,v.y-e.y)<=POWER[1].radius);
    if(near.length>bestN){bestN=near.length;bestE=e;}
   }
   if(bestE&&bestN>=5&&s.energy>=powerCost(s,1)&&power(s,1,bestE.x,bestE.y)){}
   else if(bestE&&bestN>=7&&s.energy>=powerCost(s,0)&&power(s,0,bestE.x,bestE.y)){}
  }
  if(s.hero&&s.hero.lock<=0){
   const alive=[0,0];
   for(const e of s.enemies)if(e.hp>0)alive[e.lane]=(alive[e.lane]??0)+1;
   const lane=(alive[0]??0)>=(alive[1]??0)?0:1;
   if(s.hero.lane!==lane)sendHero(s,lane);
  }
  step(s,1/60);
 }
 return t/60;
}
function run(map,siege){
 const s=create(map,false,false,null,siege);
 let combatSeconds=0;
 while(s.phase!=='won'&&s.phase!=='lost'){
  if(s.phase==='prep'){commander(s);start(s);}
  combatSeconds+=combat(s);
 }
 return {s,combatSeconds};
}
test('a legal build wins every map in Normal and Resistencia, with measured combat time',()=>{
 const table=[];let normalTotal=0,siegeTotal=0;
 for(const [map,m] of MAPS.slice(0,9).entries()){
  const normal=run(map,false);
  assert.equal(normal.s.phase,'won',`${m.name}: Normal is winnable (wave ${normal.s.wave})`);
  const siege=run(map,true);
  assert.equal(siege.s.phase,'won',`${m.name}: Resistencia is winnable (wave ${siege.s.wave} of ${limit(siege.s)}, hp ${siege.s.hp})`);
  normalTotal+=normal.combatSeconds;siegeTotal+=siege.combatSeconds;
  table.push(`${m.name}: normal ${normal.combatSeconds.toFixed(0)}s (${limit(normal.s)} oleadas) · resistencia ${siege.combatSeconds.toFixed(0)}s (${limit(siege.s)} oleadas) · hp ${siege.s.hp}/${siege.s.maxHP}`);
 }
 assert(siegeTotal>0&&normalTotal>0,'both modes record combat time independently');
 console.log('measured combat time at 1x, prep excluded:\n'+table.join('\n'));
},180000);
