import {reinforceSplitFront,holdSplitFront} from './two-front-playbook.mjs';
import {test} from 'node:test';import assert from 'node:assert/strict';
import * as E from '../src/engine.mjs';import {transmissionFor,chooseTransmission} from '../src/story.mjs';
const cfg=[{id:1,h:930,tails:[[[126,697],[126,773],[186,830],[239,866],[239,957]],[[348,692],[348,765],[296,821],[239,866],[239,957]]],pads:[[67,729],[221,735],[410,743],[309,875]],plans:[[[4,0],[5,0],[8,1]],[[14,1],[4,0],[5,0]]],hero:[[224,300],[236,740]],c:'campo-cerrado'}, {id:2,h:935,tails:[[[132,695],[132,782],[178,827],[239,880],[239,962]],[[309,690],[360,734],[360,784],[306,825],[239,880],[239,962]]],pads:[[474,529],[61,737],[293,756],[308,881]],plans:[[[4,0],[9,0],[6,1]],[[14,0],[15,1],[8,0]]],hero:[[250,400],[238,755]]}, {id:4,h:925,tails:[[[102,665],[132,749],[170,807],[239,853],[239,952]],[[330,698],[330,756],[267,806],[239,853],[239,952]]],pads:[[44,472],[432,479],[240,719],[320,832]],plans:[[[7,0],[8,0],[15,1],[12,0]],[[13,0],[14,0],[15,0],[16,1]]],hero:[[239,479],[240,715]]}];
for(const m of cfg){const map=E.MAPS[m.id];assert.equal(map.height,m.h);assert.deepEqual(map.pads.slice(12,16),m.pads);map.routes.forEach((p,i)=>assert.deepEqual(p.slice(-m.tails[i].length),m.tails[i]));for(const [mode,hard,c] of [['Normal',false,null],['Veterano',true,null],...(m.c?[[m.c,false,m.c]]:[])])for(const [k,plan] of m.plans.entries())test(`${E.MAPS[m.id].name} ${mode} legal opening ${k+1}`,()=>{
const s=E.create(m.id,hard,false,c,false,null,{hero:'aguja'});const hero=m.hero[k];E.moveHero(s,...hero);for(let i=0;i<260;i++)E.step(s,1/60);
const split=!c&&[1].includes(m.id);
while(s.phase==='prep'){
if(s.reward)assert(E.chooseReward(s,m.id===2&&s.hp<=6&&!s.reward.clean?2:0));if(transmissionFor(s))assert(chooseTransmission(s,0));
if(s.wave===1){for(const [p,t] of plan){if(c&&t===1){assert.equal(E.towerAllowed(s,t),false);continue;}assert(E.build(s,p-1,t),`opening post ${p} with ${s.cash}`);}}
else if(split){reinforceSplitFront(s);}
else{const f=E.forecast(s).map(x=>x.reduce((n,v)=>n+v,0));const sc=(i,r)=>E.firingSpans(s,i,r).reduce((n,l,j)=>n+l.reduce((z,[a,b])=>z+b-a,0)*Math.sqrt(f[j]),0);const intents=[...s.towers.map((t,i)=>t&&t.lvl===1&&[i,t,sc(i,E.TOWERS[t.kind].range)])].filter(Boolean).sort((a,b)=>b[2]-a[2]);// Oasis no longer gets shared valve coverage on both lanes. Use the forecast
// to expand before upgrading; buy anti-armor if the express lane is heavy.
if(m.id===2){
 const arm=E.forecast(s).reduce((n,x)=>n+x[2]+x[3],0);
 for(let j=0;j<2;j++){
  const choices=s.towers.flatMap((t,i)=>t?[]:[0,1,2].filter(kind=>E.towerPrice(s,kind)<=s.cash&&E.hasRange(s,i,kind,E.forecast(s))).map(kind=>[i,kind,sc(i,E.TOWERS[kind].range)*(kind===2&&arm>2?1.45:kind===0?1.13:1)]));
  choices.sort((a,b)=>b[2]-a[2]);if(choices.length)E.build(s,choices[0][0],choices[0][1]);
 }
 for(const [i,t] of intents.slice(0,2))E.upgrade(s,i,t.kind===0?(arm>=3?0:1):t.kind===1?(arm>=4?1:0):1);
}else{if(intents.length){let [i,t]=intents[0];let b=t.kind===0&&(s.wave!==3)?1:0;E.upgrade(s,i,b);}
for(let b=0;b<2;b++){const ts=s.towers.flatMap((t,i)=>t?[]:[[i,sc(i,112)]]).sort((a,b)=>b[1]-a[1]);if(!ts.length)break;const kind=c==='campo-cerrado'?((s.wave+b)%2)*2:(s.wave+b)%3;E.build(s,ts[0][0],kind);}}}
if(m.id===2){while(E.canFitSteel(s))E.fitSteel(s);for(const [i,t] of s.towers.entries())if(t){if(E.canFitCopper(s,i))E.fitCopper(s,i);if(E.canFitBrass(s,i))E.fitBrass(s,i);}}
if(split&&s.wave===1)reinforceSplitFront(s);assert(E.start(s));let dev=false,ticks=0;while(s.phase==='wave'&&++ticks<60*200){if(m.id===4&&!s.stoppedBoss){const boss=s.enemies.find(e=>e.type===3&&e.hp>0&&e.hp<=e.max/2&&e.y>10);if(boss)E.power(s,1,boss.x,boss.y);}if(c==='campo-cerrado'&&s.comboBest<4){const target=s.enemies.filter(e=>e.y>10).map(e=>[e,E.comboTargets(s,e.x,e.y),E.targets(s,1,e.x,e.y)]).sort((a,b)=>b[1]-a[1]||b[2]-a[2])[0];if(target){const [e,f,all]=target;if(f>=4)E.power(s,0,e.x,e.y);else if(all>=5&&s.energy>=95)E.power(s,1,e.x,e.y);}}if(!dev&&E.deviceTargets(s,0)>=3)dev=E.activateDevice(s,0);if(m.id===2&&ticks%24===0){for(const [i,t] of s.towers.entries())if(t?.lvl===2&&E.tacticTargets(s,i)>=2&&E.activateTactic(s,i))break;const best=s.enemies.filter(e=>e.y>22).map(e=>[e,E.targets(s,0,e.x,e.y)]).sort((a,b)=>b[1]-a[1])[0];if(best&&best[1]>=6)E.power(s,0,best[0].x,best[0].y);}if(split)holdSplitFront(s,ticks);E.step(s,1/60);}assert.notEqual(s.phase,'wave','wave terminates');
}
assert.equal(s.phase,'won');assert(s.hp>0);if(m.id===4)assert.equal(s.stoppedBoss,true);if(c)assert(s.comboBest>=4);
});}

test('Paso: Tractor retains the actual deployed tower and moves it to expanded post 14',()=>{
 const s=E.create(1);
 assert(E.build(s,0,0));assert(E.upgrade(s,0,0));assert(E.start(s));
 for(let i=0;i<6000&&s.phase==='wave';i++)E.step(s,1/60);
 assert.equal(s.wave,2);assert.equal(s.reward?.wave,1);
 s.materials.copper=1;s.materials.brass=1;
 assert(E.fitCopper(s,0));assert(E.fitBrass(s,0));
 const t=s.towers[0],snapshot=structuredClone(t),cash=s.cash;
 assert(t.damage>0&&t.spend>0&&t.lvl===2);assert(E.tractorDestinations(s,0).includes(13));
 assert(E.relocateTower(s,0,13));assert.equal(s.towers[13],t);assert.deepEqual(t,snapshot);
 assert.equal(s.cash,cash);assert.equal(s.reward,null);
 assert(E.undoRelocation(s));assert.equal(s.towers[0],t);assert.equal(s.reward?.wave,1);
});

test('New maps preserve their exact default hero opening, lanes and terminal bounds',()=>{
 const orig=[[339.63272865616625,453.59754813029036],[338.62398073067584,412.6156931031404],[217.44052774159314,465.2108864003856]];
 for(const [k,id] of [1,2,4].entries()){
  const m=E.MAPS[id],s=E.create(id,false,false,null,false,null,{hero:'aguja'});
  assert.deepEqual(E.heroPosition(s.hero),orig[k]);assert.equal(s.paths.length,2);
  for(const road of m.routes)assert.deepEqual(road.at(-1),[239,m.height+27]);
  assert.deepEqual(m.routes[0].slice(-5).some(p=>p[0]===239&&p[1]===652),false);
  if(id===2)assert(m.routes[0].slice(0,-5).some(([x,y])=>x===239&&y===652));
  else assert(m.routes.every(road=>!road.slice(0,-5).some(([x,y])=>x===239&&y===652)),'redesigned routes do not share the old early junction');
 }
});
