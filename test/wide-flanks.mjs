import assert from 'node:assert/strict';import test from 'node:test';import * as E from '../src/engine.mjs';
for(let i=1;i<10;i++)test(`${E.MAPS[i].name}: both additional flank posts can defend the original roads`,()=>{
 const s=E.create(i,false,false,null,false,null,{hero:'aguja'}),m=E.boardFor(s);
 assert.equal(E.towerCap(s),16);assert.equal(m.pads.length,18);
 assert.deepEqual([E.boardLeft(s),E.boardWidth(s)],[-150,780]);
 const [[west],[east]]=m.pads.slice(-2);assert(west<0&&east>480);
 for(const k of [16,17]){
  assert(E.firingSpans(s,k,E.baseRange(s,1)).some(p=>p.length>0));
  assert(E.laneCoverage(s,k,E.baseRange(s,0)).some(Boolean),'a standard Guardia also has real coverage here');
  assert(E.build(s,k,1));
 }
 assert(E.moveHero(s,-108,E.boardHeight(s)*.46));for(let f=0;f<460;f++)E.step(s,1/60);
 assert.deepEqual(E.heroPosition(s.hero),[-108,E.boardHeight(s)*.46]);
});
test('Relevo keeps all 12 posts and original cap while both terrain edges accept hero orders',()=>{
 const s=E.createRelay(),h=E.boardHeight(s);assert.equal(s.towers.length,12);assert.equal(E.towerCap(s),12);
 assert(E.moveHero(s,-90,h*.6));assert.equal(s.hero.target.x,-90);
 assert(E.moveHero(s,564,h*.6));assert.equal(s.hero.target.x,564);
 assert(!E.moveHero(s,E.boardLeft(s)-1,h*.5));assert(!E.moveHero(s,E.boardLeft(s)+E.boardWidth(s)+1,h*.5));
});
