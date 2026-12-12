import {CAMPAIGN_IDS} from '../src/long-campaign.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {campaignChapters,campaignModes,campaignProgress,missionVariants,replayLock,resultKey,routeLock} from '../src/campaign.mjs';
import {MAPS,CONTRACTS,create,limit,powersAllowed} from '../src/engine.mjs';
const award=(n=1)=>({medals:n,hp:3,kills:15});
const field=(i)=>missionVariants[i].find(v=>v.group==='Reto de campo');

test('a new campaign guides the first map only; a locked map gives its exact prerequisite',()=>{
 const p=campaignProgress({}); assert.deepEqual(campaignChapters.flatMap(c=>c.maps),CAMPAIGN_IDS);
 assert.equal(p.next,0); assert.equal(p.count,0); assert.equal(routeLock(0,p,false),null);
 assert.match(routeLock(1,p,false),/Puente Verde/); assert.match(routeLock(4,p,false),/Dique Marea/);
 assert.equal(replayLock(0,missionVariants[0][1],p,false),null);
 assert.match(replayLock(0,field(0),p,false),/Gana en este mapa/);
});

test('one medal in any previously supported mission mode advances and opens same-map replay only',()=>{
 for(const oldMode of campaignModes){
  const p=campaignProgress({[resultKey(0,oldMode)]:award(1)});
  assert.equal(p.next,1);assert.equal(p.count,1);assert.equal(routeLock(1,p,false),null);
  assert.notEqual(routeLock(2,p,false),null); assert.equal(replayLock(0,field(0),p,false),null);
  assert.notEqual(replayLock(1,field(1),p,false),null);
 }
 const p=campaignProgress({[resultKey(0,field(0).id)]:award(3)});
 assert.equal(p.next,0);assert.equal(p.count,0);
});

test('legacy holes retain access without marking unplayed maps or removing the original Dique gate',()=>{
 const p=campaignProgress({'8:Normal':award(2),'1:Operación':award(3),'6:Normal':award(0)});
 assert.equal(p.count,2); assert.equal(p.next,0); assert.equal(routeLock(8,p,false),null);
 assert.equal(routeLock(3,p,false),null); assert.notEqual(routeLock(4,p,false),null);
 assert.equal(replayLock(8,field(8),p,false),null); assert.equal(p.cleared[4],false);
 const wonDique=campaignProgress({'3:Resistencia':award()});
 assert.equal(routeLock(4,wonDique,true),null); assert.equal(routeLock(4,wonDique,false),null);
});

test('free play preserves immediate access including field challenges, even when records are empty after a reload',()=>{
 const p=campaignProgress({});
 assert.equal(p.cleared.every(v=>!v),true);
 for(let i=0;i<MAPS.length;i++)for(const v of missionVariants[i])assert.equal(replayLock(i,v,p,true)!==null,i===4);
 assert.equal(missionVariants.flat().filter(v=>v.group==='Reto de campo').length,CONTRACTS.length);
});

test('the last win ends the route and variant cards match the engine and actual rules',()=>{
 const p=campaignProgress(Object.fromEntries(MAPS.map((_,i)=>[resultKey(i,'Normal'),award(i%3+1)])));
 assert.equal(p.next,null);assert.equal(p.count,15);
 for(let i=0;i<MAPS.length;i++)for(const v of missionVariants[i]){
  const s=create(i,...v.args);assert.equal(v.waves,limit(s));
  assert(v.rule.length);assert.equal(replayLock(i,v,p,false),null);
  if(v.group==='Reto de campo')assert.equal(v.waves,3);
 }
 assert.equal(powersAllowed(create(0,...field(0).args)),false);
});
