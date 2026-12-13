import {strict as assert} from 'node:assert';
import test from 'node:test';
import {boardFor, build, combatStats, create, start, step} from '../src/engine.mjs';

// Boarded enemies retain their supplied world coordinates during this step.
function aimAt(offsets) {
 const s=create(0), pad=2;
 assert(build(s,pad,0));
 assert(start(s));
 const [x,y]=boardFor(s).pads[pad];
 const range=combatStats(s,s.towers[pad],pad).range;
 s.enemies=offsets(range).map(([dx,dy],i)=>({
  id:i+100,type:0,lane:0,d:0,x:x+dx,y:y+dy,a:0,boarded:1,
  hp:100,max:100,freeze:0,flash:0,slow:1,slowTime:0,speed:0,
 }));
 const expected=s.enemies.findIndex(e=>!(Math.hypot(e.x-x,e.y-y)>range));
 step(s,1/60);
 const shot=s.fx.find(f=>f.type==='shot');
 if(expected<0){ assert.equal(shot,undefined); return; }
 const chosen=s.enemies[expected];
 assert(chosen.hp<100);
 assert.equal(s.enemies.filter(e=>e.hp<100).length,1);
 assert(Object.is(shot.ex,chosen.x));
 assert(Object.is(shot.ey,chosen.y-5));
 assert(Object.is(s.towers[pad].aim,Math.atan2(chosen.y-y,chosen.x-x)));
}

test('la selección conserva el límite y el orden exactos del alcance',()=>{
 const e=1e-10;
 for(const deltas of [r=>[[r,0]],r=>[[0,r]],r=>[[r+e,0]],r=>[[0,r+e]],
  r=>[[r-e,0]],r=>[[0,r-e]],r=>[[r*.6,r*.8]],r=>[[r*.6+e,r*.8]],
  r=>[[r*.6-e,r*.8]],r=>[[r+5,r+5],[r,0],[0,r]],r=>[[0,r],[r,0]],
  r=>[[r*.8,r*.8],[r*.1,r*.3]],()=>[[1e308,1e308],[0,0]],
 ]) aimAt(deltas);
});

test('las coordenadas no finitas siguen el criterio anterior de Math.hypot',()=>{
 for(const deltas of [()=>[[NaN,0],[0,0]],()=>[[Infinity,0],[0,0]],
  ()=>[[Infinity,NaN],[0,0]],()=>[[NaN,Infinity],[0,0]],()=>[[0,Infinity]],
 ]) aimAt(deltas);
});
