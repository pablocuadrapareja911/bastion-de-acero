import test from 'node:test';
import assert from 'node:assert/strict';
import {create,boardFor,boardHeight,boardWidth,position,createRelay,chooseFork,start,forecast,baseRange,laneCoverage} from '../src/engine.mjs';
import {ROAD_EDGE,ROAD_SURFACE} from '../src/lane-layout.mjs';
const order={1:[0,1],2:[0,1],3:[0,2,1],4:[0,1],5:[0,1],6:[0,1,2],7:[0,1,2],8:[0,1]};
function coordinateAt(route,y){const j=route.findIndex(p=>p[1]>=y);assert(j>0);const [x,a]=route[j-1],[u,b]=route[j];return x+(u-x)*(y-a)/(b-a);}
test('wider road bodies have consistent playable proportions',()=>{assert.equal(ROAD_SURFACE,62);assert.equal(ROAD_EDGE,70);});
for(const map of Object.keys(order).map(Number))test(`map ${map}: roads stay separately legible for most of their length, with one base`,()=>{
 const s=create(map),b=boardFor(s),routes=order[map].map(i=>b.routes[i]);const height=boardHeight(s);let separated=0,total=0;
 for(let y=48;y<height-75;y+=5){const xs=routes.map(q=>coordinateAt(q,y));assert(xs.every((x,i)=>i===0||x>xs[i-1]));if(xs.every((x,i)=>i===0||x-xs[i-1]>=ROAD_EDGE))separated++;total++;}
 assert(separated/total>=.75,`${separated}/${total} distinct rows`);assert(routes.every(q=>q.at(-1)[0]===239));assert(s.towers.every((_,i)=>laneCoverage(s,i,baseRange(s,0)).some(Boolean)));
});
test('each terrain device still reaches at least one ground lane and every base is common',()=>{
 for(const s of [...Array.from({length:10},(_,map)=>create(map)),createRelay()]){
 const b=boardFor(s);
 for(const d of b.device){assert(s.paths.some((p,l)=>(d.lane===undefined||d.lane===l)&&Array.from({length:151},(_,i)=>position(p,p.length*i/150)).some(([x,y])=>Math.hypot(x-d.x,y-d.y)<d.r)));}
 assert(b.routes.every(r=>r.at(-1)[0]===(b.baseX??239)));
 }
});
test('Cuenca changes only the central route, and Dique maintains its gate timings',()=>{
 const c=create(9),[a,b,d]=c.paths;assert(chooseFork(c,1));assert.deepEqual(c.paths[0],a);assert.notDeepEqual(c.paths[1],b);assert.deepEqual(c.paths[2],d);
 const tide=create(3);assert(!forecast(tide)[2].some(Boolean));tide.wave=2;assert(forecast(tide)[2].some(Boolean));assert(start(tide));assert(tide.queue.some(x=>x.lane===2));
});
