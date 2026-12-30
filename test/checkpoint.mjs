import test from 'node:test';
import assert from 'node:assert/strict';
import {create,createRelay,createConvoy,createObjective,build,upgrade,start,step,forecast,chooseReward,relocateTower,undoRelocation,relocationUndoBlock,sell,chooseFork,moveHero,limit} from '../src/engine.mjs';
import {chooseTransmission,transmissionFor} from '../src/story.mjs';
import {CAMPAIGN_IDS} from '../src/long-campaign.mjs';
import {missionVariants} from '../src/campaign.mjs';
import {CHECKPOINT_KEY,canCheckpoint,encodeCheckpoint,readCheckpoint,changeCheckpoint,finishStoredCheckpoint} from '../src/checkpoint.mjs';
const make=(m=0,args=[false,false,null,false])=>create(m,...args,['t1','b1'],{hero:'aguja',casual:false});
const fight=s=>{assert(start(s));for(let i=0;i<7200&&s.phase==='wave';i++)step(s,1/60);assert.equal(s.phase,'prep');};
const save=(s,free=false)=>{const raw=encodeCheckpoint(s,{free,speed:2});assert(raw,`encodes map ${s.map}, wave ${s.wave}`);return raw;};
const load=(s,free=false)=>{const r=readCheckpoint(save(s,free));assert.equal(r.state,'ready');return r.run;};
const combatFields=({phase,wave,hp,cash,energy,kills,leaks,materials,hero,towers,reward,story})=>({phase,wave,hp,cash,energy,kills,leaks,materials,hero,towers:towers.map(t=>t&&Object.fromEntries(Object.entries(t).filter(([k])=>k!=='gunnerShotAt'))),reward,story});

test('checkpoint preserves engine state and pending decisions through the next actual wave',()=>{
 const s=make();assert(build(s,3,3));assert(build(s,4,0));assert(upgrade(s,4,0));fight(s);
 assert(transmissionFor(s));const pending=load(s);assert.deepEqual(pending.reward,s.reward);assert.equal(transmissionFor(pending).id,transmissionFor(s).id);
 assert(chooseReward(s,4));assert(chooseTransmission(s,0));assert(moveHero(s,200,330));step(s,.3);
 const r=load(s);assert.deepEqual(combatFields(r),combatFields(s));assert.deepEqual(forecast(r),forecast(s));
 fight(s);fight(r);assert.deepEqual(combatFields(r),combatFields(s));
});
test('Tractor preserves linked identity and cannot resurrect a retired defense',()=>{
 const s=make(1);assert(build(s,0,0));assert(upgrade(s,0,0));fight(s);assert(relocateTower(s,0,5));
 const r=load(s);assert.equal(r.relocation.tower,r.towers[5]);assert(undoRelocation(r));assert.equal(r.reward.wave,1);
 assert(sell(s,5));const removed=load(s);assert.equal(relocationUndoBlock(removed),'retired');assert(!undoRelocation(removed));
});
test('all supported map variants restore their rules and fork lanes; unsupported phases never write',()=>{
 for(const map of [...CAMPAIGN_IDS,9])for(const v of missionVariants[map]){
  const [h,o,c,g]=v.args;const s=create(map,h,o,c,g,['s1'],{casual:v.id==='Casual',hero:'aguja'});
  assert(!canCheckpoint(s));s.wave=2;if(map===9)assert(chooseFork(s,1));
  const r=load(s,map===9);assert.equal(limit(r),limit(s));assert.deepEqual(r.paths,s.paths);assert.deepEqual(forecast(r),forecast(s));
  assert.equal(readCheckpoint(save(s,map===9)).variant,v.id);
 }
 for(const s of [{...make(),phase:'wave',wave:2},{...make(),practice:true,wave:2},{...createRelay(),wave:2},{...createConvoy(),wave:2},{...createObjective(17),wave:2}])assert(!canCheckpoint(s));
});
test('corrupt, oversized, incompatible and invalid slots fail closed',()=>{
 const s=make();s.wave=2;const raw=save(s);
 for(const tweak of [x=>x.version++,x=>x.run.wave=99,x=>x.run.map='__proto__',x=>x.run.towers.pop(),x=>x.run.hp=0,x=>x.run.hero.target={x:18,y:3,lane:999},x=>x.run.choices=[{wave:1,option:0}],x=>x.run.total++,x=>x.run.meta=['fake']]){
  const v=JSON.parse(raw);tweak(v);assert.equal(readCheckpoint(JSON.stringify(v)).state,'invalid');
 }
 assert.equal(readCheckpoint('{').state,'invalid');assert.equal(readCheckpoint('x'.repeat(50000)).state,'invalid');assert.equal(readCheckpoint(null).state,'empty');
});
test('storage only writes the checkpoint key; stale, denied and quota errors preserve existing data',()=>{
 const keys=new Map([[CHECKPOINT_KEY,'old'],['bastion.medals.v1','original']]);
 const storage={getItem:k=>keys.get(k)??null,setItem:(k,v)=>keys.set(k,v),removeItem:k=>keys.delete(k)};
 assert.equal(changeCheckpoint(storage,'stale','new'),'changed');
 assert.equal(changeCheckpoint({...storage,setItem:()=>{throw Error('quota');}},'old','new'),'unavailable');assert.equal(keys.get(CHECKPOINT_KEY),'old');
 assert.equal(changeCheckpoint(storage,'old','new'),'saved');assert.equal(changeCheckpoint(storage,'old',null),'changed');assert(keys.has(CHECKPOINT_KEY));
 assert.equal(changeCheckpoint(storage,'new',null),'saved');assert.equal(keys.get('bastion.medals.v1'),'original');
});

test('finish cleanup leaves a reload-safe tombstone only for the matching slot',()=>{
 const s=make();s.wave=2;const raw=save(s);let current=raw;
 const storage={getItem:()=>current,setItem:(k,v)=>{current=v;},removeItem:()=>{throw Error('denied');}};
 assert.equal(finishStoredCheckpoint(storage,raw),'marked');assert.equal(readCheckpoint(current).state,'finished');
 const marked=current;assert.equal(finishStoredCheckpoint(storage,raw),'changed');assert.equal(current,marked);
 current=raw;assert.equal(finishStoredCheckpoint({...storage,setItem:()=>{throw Error('quota');}},raw),'unavailable');assert.equal(current,raw);
});
