import test from 'node:test';
import assert from 'node:assert/strict';
import {withSaveLock,mergeLocalValue,writeLocalBatch} from '../src/save-storage.mjs';
import {mergeRecords} from '../src/persistence.mjs';
const mark=(medals,hp,kills)=>({medals,hp,kills});
function fixture(){
 const map=new Map();const storage={getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};
 const entry=key=>()=>{const raw=storage.getItem(key);return {raw,value:JSON.parse(raw??'{}'),status:'saved'};};
 const combine=(key,newValue)=>mergeLocalValue(storage,key,entry(key),s=>mergeRecords(s,newValue));
 return {storage,entry,combine};
}
test('merge rereads storage and preserves independent wins and better same-mission marks',async()=>{
 const {storage,combine}=fixture();storage.setItem('records',JSON.stringify({a:mark(3,12,40)}));
 assert.deepEqual(combine('records',{b:mark(1,4,30),a:mark(2,18,70)}).entry.value,{a:mark(3,12,40),b:mark(1,4,30)});
 const prior=storage.getItem('records'), writes=[];const slow={...storage,getItem:key=>{
  const value=storage.getItem(key);if(!writes.length){storage.setItem(key,JSON.stringify({a:mark(3,14,50),b:mark(1,4,30)}));writes.push(1);}return value;
 }};
 const result=mergeLocalValue(slow,'records',()=>{const raw=slow.getItem('records');return {raw,value:JSON.parse(raw)};},base=>mergeRecords(base,{c:mark(1,1,4)}));
 assert.notEqual(storage.getItem('records'),prior);assert.deepEqual(result.entry.value,{a:mark(3,14,50),b:mark(1,4,30),c:mark(1,1,4)});
});
test('import uses the same lock, preserving reviewed compare and no partial writes when stale',async()=>{
 const {storage,combine}=fixture();let queue=Promise.resolve(),calls=[];
 const locks={request(name,run){calls.push(name);const task=queue.then(run);queue=task.then(()=>{});return task;}};
 const earn=withSaveLock(locks,()=>combine('records',{a:mark(3,14,50)}));
 const transfer=withSaveLock(locks,()=>writeLocalBatch(storage,[{key:'records',prior:null,raw:'{}',changed:true},{key:'audio',prior:null,raw:'false',changed:true}]));
 await earn;assert.equal(await transfer,'stale');assert.equal(storage.getItem('audio'),null);assert.equal(new Set(calls).size,1);
});
