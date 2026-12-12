import assert from 'node:assert/strict';
import {test} from 'node:test';
import {decodeSave,encodeSave,MAX_SAVE,planImport} from '../src/save-transfer.mjs';
import {writeLocalBatch} from '../src/save-storage.mjs';

const initial=()=>({hero:'aguja',sound:true,records:{},relay:null,awards:[],upgrades:[]});
const mark=(medals,hp=16,kills=42)=>({medals,hp,kills});
const payload=data=>JSON.stringify({game:'bastion-de-acero',version:1,data});

test('export round trips and imports all fields without changing existing preferences by default',()=>{
 const incoming={...initial(),hero:'brujula',sound:false,records:{'0:Normal':mark(2)},relay:{leaks:1,hp:4},awards:['first'],upgrades:['t1','t2']};
 assert.deepEqual(decodeSave(encodeSave(incoming)),incoming);
 assert.deepEqual(planImport(initial(),incoming).next,{...incoming,hero:'aguja',sound:true});
 assert.deepEqual(planImport(initial(),incoming,{preferences:true}).next,incoming);
});

test('merge is idempotent, keeps distinct records and awards, and keeps the better mark by medals, HP and kills',()=>{
 const current={...initial(),awards:['first'],relay:{leaks:2,hp:6},records:{'0:Normal':mark(3,13,40),'1:Normal':mark(2,17,20),'2:Normal':mark(2,17,40)},upgrades:['s1']};
 const incoming={...initial(),awards:['first','hero'],relay:{leaks:1,hp:2},records:{'0:Normal':mark(2,20,70),'1:Normal':mark(2,19,10),'2:Normal':mark(2,17,60),'3:Normal':mark(1)},upgrades:['s1','s2','t1']};
 const {next,changes,skippedUpgrades}=planImport(current,incoming);
 assert.deepEqual(next.records,{...incoming.records,'0:Normal':current.records['0:Normal']});
 assert.deepEqual(next.relay,incoming.relay);
 assert.deepEqual(next.awards,['first','hero']);
 assert.deepEqual(next.upgrades,['s1','s2','t1']);
 assert.equal(skippedUpgrades,0);
 assert.deepEqual(changes,{records:3,relay:true,awards:1,upgrades:2,preferences:false});
 assert.equal(Object.values(planImport(next,incoming).changes).some(Boolean),false);
});

test('upgrades remain untouched when the combined purchases would cost more than all earned points',()=>{
 const current={...initial(),records:{'0:Normal':mark(2)},upgrades:['s1','s2','p1'],relay:{leaks:1,hp:6}};
 const incoming={...initial(),records:{'0:Normal':mark(3)},upgrades:['t1','t2','b1'],relay:{leaks:2,hp:6}};
 const {next,skippedUpgrades}=planImport(current,incoming);
 assert.deepEqual(next.upgrades,current.upgrades);
 assert.deepEqual(next.relay,current.relay);
 assert.deepEqual(next.records,incoming.records);
 assert.equal(skippedUpgrades,3);
});

test('bad JSON, wrong game or version, oversized or corrupt save fields are rejected',()=>{
 for(const raw of ['no', ' '.repeat(MAX_SAVE+1), 'é'.repeat(MAX_SAVE), '{"game":"other","version":1,"data":{}}','{"game":"bastion-de-acero","version":2,"data":{}}'])assert.throws(()=>decodeSave(raw));
 for(const data of [
  {...initial(),hero:'unknown'}, {...initial(),sound:1}, {...initial(),relay:{leaks:0,hp:7}},
  {...initial(),records:{'0:Normal':mark(4)}}, {...initial(),records:{'999:Normal':mark(1)}},
  payload(initial()).replace('"records":{}','"records":{"__proto__":{"medals":1,"hp":1,"kills":1}}'),
  {...initial(),awards:['unknown']},{...initial(),upgrades:['t1']},
  {...initial(),records:{'0:Normal':mark(1)},upgrades:['t2']},
 ])assert.throws(()=>decodeSave(typeof data==='string'?data:payload(data)));
 assert.throws(()=>planImport({...initial(),awards:['unknown']},initial()));
});

function mockStorage(before,fail){
 const state=new Map(before);
 return {state,getItem:k=>state.get(k)??null,setItem(k,v){fail?.(k,v);state.set(k,v);},removeItem:k=>state.delete(k)};
}
const staged=(key,prior,raw,changed=true)=>({key,prior,raw,changed});

test('import refuses a stale or unreadable snapshot without writing anything',()=>{
 const storage=mockStorage([['medals','before'],['audio','changed-in-other-tab']]);
 assert.equal(writeLocalBatch(storage,[staged('medals','before','after'),staged('audio','old','old',false)]),'stale');
 assert.equal(writeLocalBatch(storage,[staged('medals','before','after'),staged('audio',undefined,'old',false)]),'unavailable');
 assert.equal(storage.getItem('medals'),'before');
});

test('a write failure rolls back both replaced keys and keys that did not exist',()=>{
 const storage=mockStorage([['medals','before']],k=>{if(k==='upgrades')throw Error('quota');});
 assert.equal(writeLocalBatch(storage,[staged('medals','before','after'),staged('relay',null,'new'),staged('upgrades',null,'new')]),'unavailable');
 assert.deepEqual([...storage.state],[['medals','before']]);
});

test('a failed rollback reports an incomplete write, never success',()=>{
 const storage=mockStorage([['medals','before']],(k,v)=>{if(k==='upgrades'||v==='before')throw Error('storage failure');});
 assert.equal(writeLocalBatch(storage,[staged('medals','before','after'),staged('upgrades',null,'new')]),'incomplete');
});
