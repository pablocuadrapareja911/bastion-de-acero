import assert from 'node:assert/strict';
import test from 'node:test';
import * as E from '../src/engine.mjs';

// Published build bug: with supplies to spare and a free post in range the
// game refused the build and called it "no supplies". The cause was the
// defence limit, which the board never showed.
test('the defence limit is reported as the limit, with supplies to spare',()=>{
 const s=E.create(10,false,false,null,false,null,{hero:'aguja'});s.cash=5000;
 let built=0;
 for(let i=0;i<s.towers.length&&built<E.towerCap(s);i++)if(E.build(s,i,0))built++;
 assert.equal(built,E.towerCap(s));
 const free=s.towers.map((t,i)=>t?null:i).filter(x=>x!==null);
 assert.ok(free.length>0,'the board still shows free posts at the limit');
 const post=free.find(i=>E.hasRange(s,i,0));
 assert.notEqual(post,undefined,'the free post is in range, so only the limit can refuse it');
 assert.ok(s.cash>E.towerPrice(s,0)*10,'supplies are not the reason');
 assert.equal(E.placementBlocker(s,post,0),'cap');
 assert.equal(E.build(s,post,0),false);
 assert.equal(s.towers[post],null);
 assert.equal(s.cash,5000-E.towerPrice(s,0)*E.towerCap(s));
});

test('every board explains a refusal exactly when it refuses',()=>{
 for(const [map,board] of E.MAPS.entries()){
  const s=E.create(map,false,false,null,false,null,{hero:'aguja'});s.cash=9999;
  for(const kind of E.TOWERS.keys())for(const i of s.towers.keys())E.build(s,i,kind);
  const used=s.towers.filter(Boolean).length;
  assert.equal(used,E.towerCap(s),`${board.name}: fills to its limit`);
  for(const i of s.towers.keys())for(const kind of E.TOWERS.keys()){
   const reason=E.placementBlocker(s,i,kind),built=E.build(s,i,kind);
   assert.equal(built,reason===null,`${board.name} post ${i} kind ${kind}`);
   assert.notEqual(reason,null);
  }
 }
});

test('a board with a post for every defence never claims the limit early',()=>{
 const s=E.create(0,false,false,null,false,null,{hero:'aguja'});s.cash=9999;
 assert.equal(E.towerCap(s),s.towers.length);
 for(const i of s.towers.keys()){
  assert.equal(E.placementBlocker(s,i,0),null);
  assert.ok(E.build(s,i,0));
 }
 assert.equal(E.placementBlocker(s,0,0),'occupied');
});

test('supplies, range and banned defences keep their own reasons',()=>{
 const poor=E.create(0,false,false,null,false,null,{hero:'aguja'});poor.cash=10;
 const post=[...poor.towers.keys()].find(i=>E.hasRange(poor,i,0));
 assert.equal(E.placementBlocker(poor,post,0),'cash');
 poor.cash=500;
 const far=[...poor.towers.keys()].find(i=>!E.hasRange(poor,i,0));
 if(far!==undefined)assert.equal(E.placementBlocker(poor,far,0),'range');
 const contract=E.create(0,false,false,'bateria-cero',false,null,{hero:'aguja'});
 assert.equal(E.placementBlocker(contract,0,E.GUNNER),'banned');
 assert.equal(E.towerCap(contract),4);
});
