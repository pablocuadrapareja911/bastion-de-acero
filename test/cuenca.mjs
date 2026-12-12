import assert from 'node:assert/strict';
import test from 'node:test';
import * as E from '../src/engine.mjs';
import {FORK_MAP,FORK_NAMES} from '../src/fork.mjs';
import {campaignProgress,campaignPoints,maxCampaignPoints,missionVariants,routeLock} from '../src/campaign.mjs';

const map=E.MAPS[FORK_MAP];
const setup=(hard=false)=>E.create(FORK_MAP,hard,false,null,false,null,{hero:'aguja'});
const play=(s,fn=()=>{})=>{for(let i=0;i<10800&&s.phase==='wave';i++){fn(s);E.step(s,1/60);}assert.notEqual(s.phase,'wave');};

test('Cuenca adds height and four well-spaced posts, not a smaller scale or a campaign gate',()=>{
 assert.equal(E.boardHeight(FORK_MAP),980);assert.ok(E.boardHeight(FORK_MAP)/E.boardHeight(E.createRelay())>1.38);
 assert.equal(map.pads.length,18);assert.equal(E.towerCap(setup()),16);assert.equal(E.boardHeight(E.createRelay()),708);
 assert.equal(missionVariants[FORK_MAP].length,2);assert.equal(E.limit(setup()),4);
 for(const [i,p] of map.pads.entries())for(const q of map.pads.slice(i+1)){assert.ok(Math.abs(p[0]-q[0])>=74||Math.abs(p[1]-q[1])>=74,'44px squares at 290px board width');}
 for(const [x,y] of map.pads)for(const d of map.device)assert.ok(Math.abs(x-d.x)>=74||Math.abs(y-7-d.y)>=74,'device and tower controls separate');
 const saved={'0:Normal':{medals:3,hp:18,kills:21},'9:Normal':{medals:3,hp:25,kills:104}};
 assert.equal(campaignProgress(saved).count,1);assert.equal(campaignProgress(saved).cleared.length,17);assert.equal(campaignPoints(saved),3);assert.equal(maxCampaignPoints,92);
 assert.equal(routeLock(FORK_MAP,campaignProgress({}),true),null);
});

test('switch selects the actual entrance path and is locked in combat and practice',()=>{
 const west=setup(),east=setup();assert.ok(E.chooseFork(east,1));assert.equal(E.forkName(east),FORK_NAMES[1]);
 assert.deepEqual(E.forecast(west),E.forecast(east));assert.deepEqual(west.paths[0],east.paths[0]);assert.deepEqual(west.paths[2],east.paths[2]);
 assert.notDeepEqual(west.paths[1],east.paths[1]);
 assert.ok(E.laneCoverage(west,8,112)[1]>E.laneCoverage(east,8,112)[1]);
 assert.ok(E.moveHero(east,230,862));
 assert.ok(E.start(east));const queue=structuredClone(east.queue);assert.equal(E.chooseFork(east,0),false);
 east.hp=1;play(east);assert.equal(east.phase,'lost');
 const copy=E.practiceFrom(west,east);assert.equal(copy.fork,1);assert.deepEqual(copy.paths[1],east.paths[1]);assert.equal(E.chooseFork(copy,0),false);
 assert.ok(E.build(copy,0,0));assert.ok(E.start(copy));assert.deepEqual(copy.queue,queue);
});

const plans=[
 {hard:false,road:0,hp:23,hero:[[140,348],[380,455],[165,629],[168,651]],actions:[[[1,0],[2,2],[6,0],[9,2]],[[7,2],[8,2]],[[10,2],[5,1]],[[12,2],[3,0],[9,0]]]},
 {hard:false,road:1,hp:13,hero:[[248,445],[381,489],[301,575],[317,624]],actions:[[[1,0],[5,1],[9,0],[10,0]],[[10,1],[11,2],[11,1]],[[13,0],[9,0]],[[1,0],[8,1],[4,2]]]},
 {hard:true,road:0,hp:6,hero:[[140,348],[380,455],[165,629],[168,651]],actions:[[[1,0],[5,0],[9,0],[10,1]],[[10,1],[8,2]],[[11,3],[15,0]],[[15,0],[4,2],[8,0]]]},
 {hard:true,road:1,hp:1,hero:[[248,445],[381,489],[301,575],[317,624]],actions:[[[5,0],[6,2],[7,0],[9,0]],[[7,1],[10,1]],[[15,2],[13,2]],[[12,3],[14,1],[12,0]]]},
];
for(const plan of plans)test(`a separate legal ${plan.hard?'Veterano':'Normal'} plan can win via ${FORK_NAMES[plan.road]}`,()=>{
 const s=setup(plan.hard);let deviceHits=0;
 for(const [w,actions] of plan.actions.entries()){
  if(w)assert.ok(E.chooseReward(s,0));
  E.chooseFork(s,plan.road);
  for(const [p,k] of actions){const i=p-1;assert.ok(s.towers[i]?E.upgrade(s,i,k):E.build(s,i,k),`wave ${w+1}, post ${p}, $${s.cash}`);}
  E.moveHero(s,...plan.hero[w]);for(let i=0;i<240;i++)E.step(s,1/60);
  assert.ok(E.start(s));play(s,k=>{if(E.deviceTargets(k,plan.road)>=(w?4:3))deviceHits+=E.activateDevice(k,plan.road);});
 }
 assert.equal(s.phase,'won');assert.equal(s.hp,plan.hp);if(plan.road===0)assert.ok(deviceHits>0);assert.deepEqual(s.used,[0,0]);
});

test('wave two in Normal keeps the three lessons and replaces only two of the seven east tanks',()=>{
 const normal=setup(),hard=setup(true);normal.wave=hard.wave=2;
 for(const s of [normal,hard])assert.ok(E.start(s));
 assert.deepEqual(normal.queue.map(({lane,at})=>[lane,at]),hard.queue.map(({lane,at})=>[lane,at]));
 assert.deepEqual(E.forecast(normal),[[0,6,0,0,0,0,0,0],[0,0,0,0,0,6,0,0],[2,0,5,0,0,0,0,0]]);
 assert.equal(E.forecast(hard)[2][2],7);
});
