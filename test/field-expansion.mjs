import {strict as assert} from 'node:assert';
import test from 'node:test';
import {heroSpec,HEROES,recordAwards,TOWER_LINES} from '../src/field.mjs';
import {create,build,upgrade,moveHero,heroPosition,heroAbilityReady,heroAbility,squadPreview,squadProfile,start,step,forecast,bossArrival,position,enemyStats,deviceTargets,activateDevice,power,medals,limit,sell,isFlying,canHitType,MAPS} from '../src/engine.mjs';
import {missionVariants,campaignProgress,wonRecord,resultKey,replayLock} from '../src/campaign.mjs';
import {pointsEarned} from '../src/upgrades.mjs';
import {mergeRecords} from '../src/persistence.mjs';
const dt=1/60;
const run=(s,n)=>{for(let i=0;i<n;i++)step(s,dt);};
function dummy(s,id,d,type=0,hp=1000){const [x,y,a]=position(s.paths[0],d);return {id,type,lane:0,d,x,y,a,hp,max:hp,freeze:0,flash:0,slow:1,slowTime:0,speed:50};}
const enter=s=>{assert(start(s));s.queue=[{type:0,lane:0,at:500}];};

test('three heroes deploy, move to an arbitrary point, level from damage, use distinct skills, then reset',()=>{
 for(const profile of HEROES){const s=create(0,false,false,null,false,null,{hero:profile.id});assert.equal(s.hero.level,1);assert.equal(heroSpec(s.hero).name,profile.name);
  assert.equal(moveHero(s,999,200),false);assert.equal(heroAbility(s),false);assert(moveHero(s,180,185));run(s,160);assert.deepEqual(heroPosition(s.hero),[180,185]);
  enter(s);const foe=dummy(s,1,150);Object.assign(foe,{speed:0});s.enemies=[foe];moveHero(s,foe.x+20,foe.y+7);run(s,315);
  assert(s.hero.level>=2,profile.id);assert(heroAbilityReady(s),profile.id);const hp=foe.hp;assert(heroAbility(s));assert(!heroAbilityReady(s));assert(s.awards.includes('hero'));assert(s.dialogue.text===profile.voice[2]);
  if(profile.id==='aguja')assert(foe.freeze>=2.2);else assert(foe.hp<hp);
  assert.equal(create(0,false,false,null,false,null,{hero:profile.id}).hero.level,1);
 }
});

test('three soldiers stop three individual ground enemies, a fourth passes, and flying units and a Colossus are never tied down',()=>{
 const s=create();s.wave=2; // Fuera del prototipo de aviso de ataque (Puente Verde, oleada 1): cadencia original.
 assert(build(s,3,3));assert.equal(s.dialogue.text,TOWER_LINES[3].build);assert.equal(s.towers[3].squad.length,3);
 const squad=squadPreview(s,3);assert.deepEqual(s.towers[3].squad.map(g=>g.d),squad.map(g=>g.d));
 enter(s);const a=squad[0].d-5,b=squad[1].d-5,c=squad[2].d-5;
 s.enemies=[dummy(s,1,a),dummy(s,2,b),dummy(s,3,c),dummy(s,4,c-25),dummy(s,5,b,5),dummy(s,6,b,3)];
 run(s,1);const soldiers=s.towers[3].squad;assert.equal(new Set(soldiers.map(g=>g.enemy)).size,3);assert.deepEqual(s.enemies.slice(0,3).map(e=>e.d),[a,b,c]);assert(s.enemies.slice(3).every(e=>!e.blocked));assert(s.awards.includes('line'));
 assert(upgrade(s,3,0));assert.equal(squadProfile(s.towers[3]).hp,115);assert.equal(s.dialogue.text,TOWER_LINES[3].upgrade);
 run(s,50);assert(soldiers.some(g=>g.hp<115),'enemies fight soldiers back');
 assert(sell(s,3));run(s,1);assert(!s.enemies.some(e=>e.blocked),'removing squad releases its enemies');
});

test('dead soldiers release their enemies and return after the advertised time',()=>{
 const s=create();s.wave=2; // Fuera del prototipo de aviso de ataque: cadencia original.
 assert(build(s,3,3));enter(s);const g=s.towers[3].squad[0];const tank=dummy(s,1,g.d-4,2);s.enemies=[tank];run(s,1);
 assert.equal(g.enemy,tank.id);g.hp=1;run(s,35);assert.equal(g.hp,0);assert(!tank.blocked);s.enemies=[];run(s,6*60+1);assert.equal(g.hp,75);
});

test('Avispas appear in the forecast and spawn in the same lane; Guardia prioritizes them, Tesla hits them, Mortero and devices do not',()=>{
 const scout=create();scout.wave=3;assert(forecast(scout)[0][5]>0);assert(start(scout));assert.equal(scout.queue.filter(e=>isFlying(e.type)).length,forecast(scout)[0][5]);
 for(const kind of [0,1,2,3]){const s=create();assert(build(s,3,kind));enter(s);const [x,y]=MAPS[0].pads[3];const rangeD=Array.from({length:800},(_,i)=>i+50).find(d=>{const [a,b]=position(s.paths[0],d);return b>=5&&Math.hypot(a-x,b-y)<90;}); assert(rangeD!=null);const flyer=dummy(s,1,rangeD,5),grunt=dummy(s,2,rangeD+10,0);for(const e of [flyer,grunt])e.speed=0;s.enemies=kind===2?[flyer]:[flyer,grunt];
  run(s,1);assert.equal(flyer.hp<1000,canHitType(kind,5),`tower kind ${kind}`);if(kind===0)assert.equal(grunt.hp,1000);
 }
 const s=create();enter(s);const d=MAPS[0].device[0];const flyer=dummy(s,1,222,5);Object.assign(flyer,{x:d.x,y:d.y});s.enemies=[flyer];assert.equal(deviceTargets(s,0),0);assert.equal(activateDevice(s,0),0);
 s.energy=100;for(let i=0;i<5;i++){const target=dummy(s,i+2,225,5,25);Object.assign(target,{x:d.x,y:d.y});s.enemies.push(target);}
 assert(power(s,0,d.x,d.y));assert.equal(s.airKills,5);assert(s.awards.includes('air'));
});

test('boss dossier matches the actual queue and awards a kill only if destroyed',()=>{
 const s=create();s.wave=limit(s);assert.deepEqual(bossArrival(s),[{name:'Puente',count:1}]);assert.equal(s.phase,'prep');assert.equal(s.last,0);assert(start(s));assert.equal(s.queue.filter(e=>e.type===3).length,1);assert(!s.awards.includes('boss'));
 const boss=dummy(s,200,250,3,20);s.enemies.push(boss);s.energy=100;assert(power(s,0,boss.x,boss.y));assert(s.awards.includes('boss'));
});

test('Casual is more forgiving and independently scored, with the shared Normal progression reward and legacy records preserved',()=>{
 const v=missionVariants[0].find(v=>v.id==='Casual'),casual=create(0,...v.args),normal=create();assert.equal(casual.maxHP,normal.maxHP+6);assert.equal(casual.cash,normal.cash+45);
 assert(enemyStats(casual,0).hp<enemyStats(normal,0).hp);assert(enemyStats(casual,0).speed<enemyStats(normal,0).speed);assert.equal(replayLock(0,v,campaignProgress({}),false),null);
 const normalResult={medals:3,hp:16,kills:140};const prev={[resultKey(0,'Normal')]:normalResult,[resultKey(1,'Veterano')]:{medals:1,hp:4,kills:60}};
 const next=mergeRecords(prev,{[resultKey(0,'Casual')]:{medals:1,hp:8,kills:92}});assert.equal(next['0:Normal'],normalResult);assert.equal(pointsEarned(next,wonRecord),pointsEarned(prev,wonRecord));assert(campaignProgress({'0:Casual':next['0:Casual']}).cleared[0]);
 assert.deepEqual(recordAwards(next,wonRecord),['first','perfect','veteran']);
});
