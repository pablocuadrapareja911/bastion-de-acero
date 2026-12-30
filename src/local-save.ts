import {useCallback, useEffect, useRef, useState} from 'react';
import {withSaveLock,writeLocalBatch,mergeLocalValue} from './save-storage.mjs';

type Status = 'saved' | 'memory';
type Entry<T> = {value:T; status:Status; raw:string|null|undefined};
type Change = {key:string; prior:string|null|undefined; raw:string; changed:boolean; accept:()=>void};

function read<T>(key: string, fallback: T): Entry<T> {
  let raw: string | null;
  try {raw=window.localStorage.getItem(key);}
  catch {return {value:fallback,status:'memory',raw:undefined};}
  try {
    if(raw===null)return {value:fallback,status:'saved',raw};
    const value=JSON.parse(raw);
    const kind=(v:unknown)=>v===null?'null':Array.isArray(v)?'array':typeof v;
    if(kind(value)===kind(fallback)||(fallback===null&&kind(value)==='object'))return {value,status:'saved',raw};
  }catch{}
  return {value:fallback,status:'saved',raw:undefined};
}

export function commitLocalSaves(changes:Change[]) {
  return withSaveLock(navigator.locks,()=>{
    let storage:Storage;
    try {storage=window.localStorage;} catch {return 'unavailable';}
    const status=writeLocalBatch(storage,changes);
    if(status==='saved')for(const change of changes)if(change.changed)change.accept();
    return status;
  });
}

export function useLocalSave<T>(key:string,fallback:T,sessionPreference=false) {
  const initial=useRef(fallback);
  const [entry,setEntry]=useState(()=>read(key,initial.current));
  const accept=useCallback((next:Entry<T>)=>setEntry(old=>old.raw===next.raw&&old.status===next.status?old:next),[]);
  useEffect(()=>{
    const sync=(e:StorageEvent)=>{
      if((e.key!==key&&e.key!==null)||e.storageArea!==window.localStorage)return;
      const next=read(key,initial.current);
      // A temporary preference still belongs to this tab. Track durable bytes
      // for import checks without discarding the explicitly chosen value.
      setEntry(old=>sessionPreference&&old.status==='memory'?{...old,raw:next.raw}:old.raw===next.raw&&old.status===next.status?old:next);
    };
    window.addEventListener('storage',sync);
    return ()=>window.removeEventListener('storage',sync);
  },[key,sessionPreference]);
  // Preferences intentionally replace one value. Earned records must use merge instead.
  const setValue=useCallback(async(value:T,expected?:string|null)=>{
    const result=await withSaveLock(navigator.locks,()=>{
    const raw=JSON.stringify(value);
    try {
      const storage=window.localStorage;
      if(expected!==undefined&&storage.getItem(key)!==expected){accept(read(key,initial.current));return 'stale';}
      storage.setItem(key,raw);accept({value,status:'saved',raw});return 'saved';
    }catch{return 'unavailable';}
    });
    if(result==='unavailable')setEntry(old=>({...old,status:'memory',value:sessionPreference?value:old.value}));
    return result;
  },[key,accept,sessionPreference]);
  const merge=useCallback((combine:(current:T)=>T)=>withSaveLock(navigator.locks,()=>{
    try {
      const result=mergeLocalValue(window.localStorage,key,()=>read(key,initial.current),combine);
      if(result.entry)accept(result.entry);
      else setEntry(old=>old.status==='memory'?old:{...old,status:'memory'});
      return result.status;
    }catch{setEntry(old=>old.status==='memory'?old:{...old,status:'memory'});return 'unavailable';}
  }),[key,accept]);
  function stage(value:T,changed:boolean):Change {
    const raw=JSON.stringify(value);
    return {key,prior:entry.raw,raw,changed,accept:()=>accept({value,status:'saved',raw})};
  }
  return [entry.value,setValue,{ready:true,status:entry.status,raw:entry.raw,stage,merge}] as const;
}
