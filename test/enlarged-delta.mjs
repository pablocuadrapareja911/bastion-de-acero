import {reinforceSplitFront,holdSplitFront} from './two-front-playbook.mjs';
import {test} from 'node:test';import assert from 'node:assert/strict';
import * as E from '../src/engine.mjs';import {transmissionFor,chooseTransmission} from '../src/story.mjs';
const cfg=[{id:5,h:925,tails:[[[134,671],[134,752],[181,805],[239,858],[239,952]],[[344,672],[344,750],[298,805],[239,858],[239,952]]],pads:[[67,687],[197,721],[414,710],[303,863]],plans:[[[5,0],[6,0],[11,1],[12,2]],[[13,0],[14,1],[15,0],[16,0]]],hero:[[239,322],[239,700]]}];
for(const m of cfg){const map=E.MAPS[m.id];assert.equal(map.height,m.h);assert.deepEqual(map.pads.slice(12,16),m.pads);map.routes.forEach((p,i)=>assert.deepEqual(p.slice(-m.tails[i].length),m.tails[i]));for(const [mode,hard,c] of [['Normal',false,null],['Veterano',true,null],...(m.c?[[m.c,false,m.c]]:[])])for(const [k,plan] of m.plans.entries())test(`Delta ${mode} legal opening ${k+1}`,()=>{
const s=E.create(m.id,hard,false,c,false,null,{hero:'aguja'});const history=[]; const res=[]; const hero=m.hero[k];E.moveHero(s,...hero);for(let i=0;i<260;i++)E.step(s,1/60);
const split=!c&&[5].includes(m.id);
while(s.phase==='prep'){
const actions=[];if(s.reward&&E.chooseReward(s,0))actions.push('suministros');const ev=transmissionFor(s);if(ev&&chooseTransmission(s,0))actions.push(`radio ${ev.id} 0`);
if(s.wave===1){for(const [p,t] of plan){if(E.build(s,p-1,t))actions.push(['B',p,t]);else assert.fail(`opening tower ${p} with ${s.cash}`);}}
else if(split){reinforceSplitFront(s);}
else{const f=E.forecast(s).map(x=>x.reduce((n,v)=>n+v,0));const sc=(i,r)=>E.firingSpans(s,i,r).reduce((n,l,j)=>n+l.reduce((z,[a,b])=>z+b-a,0)*Math.sqrt(f[j]),0);const intents=[...s.towers.map((t,i)=>t&&t.lvl===1&&[i,t,sc(i,E.TOWERS[t.kind].range)])].filter(Boolean).sort((a,b)=>b[2]-a[2]);if(intents.length){let [i,t]=intents[0];let b=t.kind===0&&(s.wave!==3)?1:0;if(E.upgrade(s,i,b))actions.push(['U',i+1,b]);}
for(let b=0;b<2;b++){const ts=s.towers.flatMap((t,i)=>t?[]:[[i,sc(i,112)]]).sort((a,b)=>b[1]-a[1]);if(!ts.length)break;const kind=c==='campo-cerrado'?((s.wave+b)%2)*2:(s.wave+b)%3;if(E.build(s,ts[0][0],kind))actions.push(['B',ts[0][0]+1,kind]);}}
history.push(actions);if(split&&s.wave===1)reinforceSplitFront(s);if(!E.start(s))throw Error('cannot start');let dev=0,ticks=0;while(s.phase==='wave'&&++ticks<12000){if(m.id===8&&c&&s.wave===3&&!s.stoppedBoss){const boss=s.enemies.find(e=>e.type===3&&e.hp>0&&e.hp<=e.max/2&&e.y>10&&e.freeze<=0);if(boss&&E.power(s,1,boss.x,boss.y))actions.push(['Pulso',s.wave]);}if(c==='campo-cerrado'&&s.comboBest<4){const target=s.enemies.filter(e=>e.y>10).map(e=>[e,E.comboTargets(s,e.x,e.y),E.targets(s,1,e.x,e.y)]).sort((a,b)=>b[1]-a[1]||b[2]-a[2])[0];if(target){const [e,f,all]=target;if(f>=4)E.power(s,0,e.x,e.y);else if(all>=5&&s.energy>=95)E.power(s,1,e.x,e.y);}}if(!dev){const di=s.map===5?(s.wave%2?0:1):0;if(E.deviceTargets(s,di)>=3)dev=E.activateDevice(s,di);}if(split)holdSplitFront(s,ticks);E.step(s,1/60);}res.push([s.hp,s.leaks,s.gateLeaks,dev]);
}
assert.equal(s.phase,'won');assert(s.hp>0);console.log(m.id,mode,k,s.hp,s.maxHP,s.kills,s.leaks,JSON.stringify(history));
});}
