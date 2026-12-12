import {holdSplitFront,reinforceSplitFront} from './two-front-playbook.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {MAPS,TOWERS,POWER,EN,create,build,upgrade,start,step,forecast,limit,waveFor,chooseReward,rewardAmount,canFitSteel,fitSteel,canFitCopper,fitCopper,canFitBrass,fitBrass,stats,combatStats,sell,refund,laneCoverage,power,powerCost,targets,deviceTargets,activateDevice,tacticTargets,activateTactic,sendHero,activateRadio,radioTargets,SUPPLY_MAX,SUPPLY_PAYOUTS,towerCap,siegePhaseLength,SIEGE_PHASE_BONUS,towerAllowed,chooseDoctrine,medals} from '../src/engine.mjs';
import {missionVariants} from '../src/campaign.mjs';
import {transmissionFor,chooseTransmission} from '../src/story.mjs';
function commander(s,doctrinePolicy,applied){
 if(transmissionFor(s))chooseTransmission(s,s.map===2&&s.hard?0:1);
 if(s.map===2&&s.hard&&s.wave===1){build(s,3,0);build(s,8,0);build(s,5,1);return;}
 const cast=forecast(s);
 const totals=cast.map(row=>row.reduce((x,y)=>x+y,0));
 const armored=cast.reduce((n,row)=>n+row[2]+row[3],0);
 const total=totals.reduce((x,y)=>x+y,0);
 if(s.reward){
  if(s.hp<=s.maxHP-2&&!s.reward.clean&&Math.min(2,s.maxHP-s.hp)>0)chooseReward(s,2);
  else if(s.supplyLevel<5)chooseReward(s,0);
  else if((s.drill??0)<3)chooseReward(s,3);
  else if(s.supplyLevel<SUPPLY_MAX)chooseReward(s,0);
  else chooseReward(s,4);
 }
 while(canFitSteel(s))fitSteel(s);
 const score=(i,kind)=>laneCoverage(s,i,TOWERS[kind].range).reduce((n,p,l)=>n+p*Math.sqrt(totals[l]),0);
 const upgradeBest=(reserve=0)=>{
  const entries=s.towers.flatMap((t,i)=>t?.lvl===1?[{t,i}]:[]).sort((a,b)=>score(b.i,b.t.kind)-score(a.i,a.t.kind));
  const v=entries.find(({t})=>s.cash>=TOWERS[t.kind].upgrade+reserve);
  if(v)upgrade(s,v.i,v.t.kind===0?(armored>=3?0:1):v.t.kind===1?(armored>=3?1:0):0);
 };
 if(s.wave>1&&s.towers.filter(Boolean).length>=2)upgradeBest(55);

 let guard=s.towers.filter(t=>t&&t.kind===0).length;
 let built=true;
 while(built&&s.towers.filter(Boolean).length<towerCap(s)){
  built=false;let best=null;
  for(const i of s.towers.map((t,i)=>t?null:i).filter(i=>i!==null)){
   for(let kind=0;kind<3;kind++){
    if(!towerAllowed(s,kind)||TOWERS[kind].price>s.cash)continue;
    if(kind===1&&total<10&&guard>0)continue;
    if(kind===2&&armored<2&&guard>0)continue;
    if(kind===0&&guard>=2&&s.towers.filter(Boolean).length>=2)continue;
    const t=TOWERS[kind];const sc=score(i,kind)*(kind===1?1.15:kind===2&&armored>=4?1.20:1);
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
  if(doctrinePolicy>=0&&chooseDoctrine(s,i,doctrinePolicy)){applied.push([s.wave,i,t.kind,t.branch,doctrinePolicy]);}
  if(!t.copper&&canFitCopper(s,i))fitCopper(s,i);
  if(!t.brass&&canFitBrass(s,i))fitBrass(s,i);
 }
 if(!s.contract&&!s.special&&[1,5,7,8].includes(s.map))reinforceSplitFront(s);
 if(s.hero){
  const lane=totals[0]>=(totals[1]??0)?0:1;
  sendHero(s,lane);
 }
}
function combat(s){
 let t=0;
 while(s.phase==='wave'&&t<60*400){
  t++;
  // Devices hold or hit real groups.
  for(let i=0;i<(MAPS[s.map].device??[]).length;i++)if(deviceTargets(s,i)>=3)activateDevice(s,i);
  // One signature move per wave when it matters.
  if(!s.tacticUsed)for(const [i,tw] of s.towers.entries())if(tw&&tw.lvl===2&&tacticTargets(s,i)>=(tw.kind===0&&tw.branch===0||tw.kind===1&&tw.branch===1?1:2)){activateTactic(s,i);break;}
  // Radio speed-up on the busiest junction.
  if(!s.radioUsed&&s.enemies.length>=8){
   let best=-1,n=0;
   for(const [i,tw] of s.towers.entries())if(tw){const c=radioTargets(s,i).length;if(c>n){n=c;best=i;}}
   if(n>=2)activateRadio(s,best);
  }
  // Powers on real clusters.
  if(t%15===0&&s.enemies.length>=1){
   let bestE=null,bestN=0;
   for(const e of s.enemies){
    const near=s.enemies.filter(v=>Math.hypot(v.x-e.x,v.y-e.y)<=POWER[1].radius);
    if(near.length>bestN){bestN=near.length;bestE=e;}
   }
   const canCombo=bestE&&s.enemies.some(e=>e.freeze>0&&Math.hypot(e.x-bestE.x,e.y-bestE.y)<POWER[0].radius);
   if(bestE&&canCombo&&s.energy>=powerCost(s,0))power(s,0,bestE.x,bestE.y);
   else if(bestE&&bestN>=3&&s.energy>=powerCost(s,1)+POWER[0].price)power(s,1,bestE.x,bestE.y);
   else if(bestE&&(bestN>=5||s.paths[bestE.lane].length-bestE.d<250)&&s.energy>=powerCost(s,0))power(s,0,bestE.x,bestE.y);
  }
  if(s.hero&&s.hero.lock<=0){
   const alive=[0,0];
   for(const e of s.enemies)if(e.hp>0)alive[e.lane]=(alive[e.lane]??0)+1;
   const lane=(alive[0]??0)>=(alive[1]??0)?0:1;
   if(s.hero.lane!==lane)sendHero(s,lane);
  }
  if(!s.contract&&!s.special&&[1,5,7,8].includes(s.map))holdSplitFront(s,t);
  step(s,1/60);
 }
 return t/60;
}
function run(map,v,policy){
 const s=create(map,...v.args),applied=[];
 let combatSeconds=0;
 for(let waves=0;waves<limit(s)+2&&s.phase!=='won'&&s.phase!=='lost';waves++){
  if(s.phase==='prep'){commander(s,policy,applied);if(!start(s))break;}
  combatSeconds+=combat(s);
 }
 return {s,combatSeconds,applied};
}

test('a legal field plan wins all 49 variants without doctrines and with both doctrine policies',()=>{
 let runs=0,appliedNormal=0,appliedSiege=0;
 const used=new Set(), witnesses=[];
 for(const [map,vs] of missionVariants.slice(0,9).entries())for(const v of vs){
  const profiles=[];
  for(const policy of [-1,0,1]){
   const {s,applied}=run(map,v,policy);assert.equal(s.phase,'won',`${MAPS[map].name} ${v.id}, doctrine ${policy}, wave ${s.wave}`);
   assert(s.hp>0&&medals(s)>=1);runs++;
   if(v.id==='Normal')appliedNormal+=applied.length;
   if(v.id==='Resistencia')appliedSiege+=applied.length;
   applied.forEach(([_w,_i,kind,_branch,option])=>used.add(`${kind}:${option}`));
   profiles.push(`${s.hp}/${s.maxHP} PV, ${medals(s)} medallas, ${applied.length} doctrinas`);
  }
  if((map===1&&v.id==='Normal')||(map===7&&v.id==='Veterano')||(map===2&&v.id==='Resistencia'))witnesses.push(`${MAPS[map].name} ${v.id}: ${profiles.join(' | ')}`);
 }
 assert.equal(runs,147);assert(appliedNormal>=12&&appliedSiege>=20);for(const family of ['0:0','0:1','1:0','1:1'])assert(used.has(family),`prior general-matrix doctrine ${family} remains exercised`);
 console.log(`Doctrine families exercised in general matrix: ${[...used].sort().join(", ")}`);
 console.log(`${runs} wins (no doctrine | first | second), ${appliedNormal} choices in Normal and ${appliedSiege} in Resistencia:\n${witnesses.join('\n')}`);
});

test('Cadena doctrines reach real mastery and win in a full mixed-tower Normal and Resistencia strategy',()=>{
 for(const siege of [false,true])for(const choice of [0,1]){
  const s=create(0,false,false,null,siege),applied=[];
  assert(build(s,3,2));assert(upgrade(s,3,0));assert(build(s,5,0));
  const tesla=s.towers[3];let pairedTicks=0;
  for(let wave=1;wave<=limit(s);wave++){
   assert.equal(s.phase,'prep');assert.equal(s.wave,wave);
   if(wave>1)commander(s,choice,applied);
   assert(start(s));
   for(let tick=0;tick<60*180&&s.phase==='wave';tick++){
    if(s.enemies.some(e=>e.exposed>0))pairedTicks++;
    if(!s.tacticUsed&&tacticTargets(s,3)>=2)activateTactic(s,3);
    if(!s.radioUsed&&s.enemies.length>=8)activateRadio(s,3);
    for(let i=0;i<MAPS[0].device.length;i++)if(deviceTargets(s,i)>=3)activateDevice(s,i);
    step(s,1/60);
   }
  }
  assert.equal(s.phase,'won');assert.equal(tesla.doctrine,choice);assert(tesla.damage>=420);assert(pairedTicks>100);
  console.log(`Puente Verde ${siege?'Resistencia':'Normal'}, Cadena + option ${choice}: ${s.hp}/${s.maxHP} PV, damage ${Math.floor(tesla.damage)}, ${pairedTicks} ticks with marks`);
 }
});
