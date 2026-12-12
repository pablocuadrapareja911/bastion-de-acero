import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import * as E from '../src/engine.mjs';
const old=JSON.parse(readFileSync(new URL('./relay-classic-baseline.json',import.meta.url),'utf8'));
const classic=()=>E.createRelay(), campaign=()=>E.create(5,false,false,null,false,null,{hero:'aguja'});

test('Map 5 keeps an immutable classic board sampled against the prior exact source',()=>{
 const s=classic(),c=campaign(),b=E.boardFor(s),cb=E.boardFor(c);
 assert.equal(s.map,c.map);assert.notEqual(b,cb);assert.deepEqual(b,old.board);assert.deepEqual(s.paths,old.paths);assert(Object.isFrozen(b)&&Object.isFrozen(b.routes[0][0])&&Object.isFrozen(b.device[1]));
 assert.equal(E.boardHeight(s),708);assert.equal(E.boardHeight(c),925);
 assert.equal(E.towerCap(s),12);assert.equal(E.towerCap(c),16);assert.equal(s.towers.length,12);assert.equal(c.towers.length,18);
 assert.deepEqual(cb.pads.slice(0,12),b.pads);assert.deepEqual(cb.device,b.device);
 cb.routes.forEach((p,i)=>assert.deepEqual(p.slice(0,6),b.routes[i].slice(0,6)));
 assert.deepEqual(E.heroPosition(s.hero),old.relayHero);assert.deepEqual(E.heroPosition(c.hero),old.campaignHero);
 assert.deepEqual([s.hp,s.maxHP,s.cash,s.energy,s.meta],[6,6,150,32,null]);
 assert(!E.moveHero(s,240,780));assert(E.moveHero(c,240,780));assert(!E.build(s,14,0));assert(E.build(c,14,0));
 for(let i=1;i<=2;i++){const q=classic();q.wave=i;assert(E.start(q));assert.deepEqual(q.queue,old.waves[i-1]);}
});

test('Classic practice replays on immutable 708 board and never becomes a mark',()=>{
 const s=classic(),seed=structuredClone(s);assert(E.start(s));const queue=structuredClone(s.queue);
 for(let i=0;i<12000&&s.phase==='wave';i++)E.step(s,1/60);
 assert.equal(s.phase,'lost');const p=E.practiceFrom(seed,s);
 assert.equal(E.boardFor(p),E.boardFor(s));assert.deepEqual(p.paths,old.paths);assert.equal(E.boardHeight(p),708);
 assert.equal(p.towers.length,12);assert.deepEqual(E.mapPaths(p),old.board.routes);assert(E.start(p));assert.deepEqual(p.queue,queue);assert.equal(E.relayMark(p),null);
});
