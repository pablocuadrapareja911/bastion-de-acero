import assert from 'node:assert/strict';
import {test} from 'node:test';
import {build,create,GUNNER,start,step} from '../src/engine.mjs';
import {gunnerPose} from '../src/gunner-pose.mjs';

test('el artillero se presenta de tres cuartos en reposo y respeta los ocho rumbos al disparar',()=>{
 assert.equal(gunnerPose({},0,2,1,4).row,7);
 for(let row=0;row<8;row++){
  const t={gunnerShotAt:1},first=gunnerPose(t,1,2,1,row),next=gunnerPose(t,1.19,2.19,1,row);
  assert.equal(first.clip,'burst');assert.equal(first.row,row);
  assert.equal(first.u,0);assert.equal(first.flash,1);assert.ok(first.kick>0);
  assert.ok(next.u>0);assert.equal(next.flash,0);assert.equal(next.kick,0);
  assert.equal(gunnerPose(t,1.7,2.7,1,row).clip,'idle');
  const reduced=gunnerPose(t,1.01,999,1,row,true);
  assert.equal(reduced.u,.18);assert.equal(reduced.kick,0);assert.equal(reduced.flash,0);
 }
});

test('en Paso Helado la pose y el fogonazo se rearman con cada tiro real, sin tocar el daño ni la cadencia',()=>{
 const s=create(1);
 assert.equal(build(s,0,GUNNER),true);assert.equal(start(s),true);
 const t=s.towers[0],shots=[];let prev;
 while(s.last<5&&s.phase==='wave'){
  step(s,1/60);
  if(t.gunnerShotAt==null||t.gunnerShotAt===prev)continue;
  prev=t.gunnerShotAt;shots.push(prev);
  assert.equal(gunnerPose(t,s.fieldClock,0,0,7).flash,1);
  const f=s.fx.find(f=>f.pad===0&&f.type==='shot'&&f.life===f.max);
  assert.ok(f,'disparo real simultáneo con la pose');
 }
 assert.ok(shots.length>=6);assert.ok(t.damage>0);
 for(let i=1;i<shots.length;i++)assert.ok(Math.abs(shots[i]-shots[i-1]-.38)<1/60);
});
