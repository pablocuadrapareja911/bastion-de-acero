import {registerHooks} from 'node:module';
import test from 'node:test';
import assert from 'node:assert/strict';
import {create,chooseFork,boardHeight,createRelay,createObjective,start,step,build} from '../src/engine.mjs';
import {FORK_MAP,FORK_ROUTES} from '../src/fork.mjs';
const hooks=registerHooks({load(url,context,next){return url.endsWith('.webp')?{shortCircuit:true,format:'module',source:'export default "";'}:next(url,context);}});
const {ground,draw}=await import('../src/art.mjs');hooks.deregister();
function canvas(){
 const routes=[];let dashed=false;
 const gradient={addColorStop(){}};
 const context=new Proxy({setLineDash(v){dashed=!!v.length;},stroke(){},moveTo(x,y){if(dashed)routes.push([[x,y]]);},lineTo(x,y){if(dashed)routes.at(-1).push([x,y]);},createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,measureText:()=>({width:25})},{get(obj,key){return key in obj?obj[key]:()=>{};}});
 return {context,routes};
}
test('All sixteen variants of map art and classic Relevo render without throwing',()=>{
 for(const s of [...Array.from({length:16},(_,i)=>create(i)),createRelay()]){const {context:c}=canvas();ground(c,s);draw(c,{},s,null,null,1);assert.ok(boardHeight(s)>0);}
});
test('Cuenca paints the dormant opposite branch from the active run, in both directions',()=>{
 const run=create(FORK_MAP);
 for(const road of [0,1]){if(road)assert(chooseFork(run,1));const {context:c,routes}=canvas();ground(c,run);assert.deepEqual(routes.slice(0,2),[FORK_ROUTES[1-road].slice(1,-1),FORK_ROUTES[1-road].slice(1,-1)]);}
});

test('La maniobra se dibuja en preparación y en plena oleada sin fallar',()=>{
 const s=createObjective(24);assert.ok(build(s,2,5));assert.ok(build(s,5,0));start(s);
 for(let i=0;i<60*8;i++)step(s,1/60);
 const {context:c}=canvas();ground(c,s);draw(c,{},s,null,null,1);draw(c,{},s,2,null,1.4,null,null,null,true);
 assert.ok(s.enemies.length>0);
});
