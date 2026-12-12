import {useCallback, useState} from 'react';
import {writeLocalBatch} from './save-storage.mjs';

type Status = 'saved' | 'memory';
type Entry<T> = {value:T; status:Status; raw:string|null|undefined};
type Change = {key:string; prior:string|null|undefined; raw:string; changed:boolean; accept:()=>void};

// Standalone saves belong to this browser and origin, not to an account.
function read<T>(key: string, fallback: T): Entry<T> {
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(key);
  } catch {
    return {value: fallback, status: 'memory', raw:undefined};
  }
  try {
    if (raw !== null) {
      const value: unknown = JSON.parse(raw);
      const kind = (v: unknown) => v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v;
      if (kind(value) === kind(fallback) || (fallback === null && kind(value) === 'object')) {
        return {value: value as T, status: 'saved', raw};
      }
      return {value:fallback,status:'saved',raw:undefined};
    }
  } catch {
    // An unreadable entry must not prevent the game from starting.
    return {value:fallback,status:'saved',raw:undefined};
  }
  return {value: fallback, status: 'saved', raw};
}

export function commitLocalSaves(changes:Change[]) {
  let storage:Storage;
  try {storage=window.localStorage;} catch {return 'unavailable';}
  const status=writeLocalBatch(storage,changes);
  if(status==='saved')for(const change of changes)if(change.changed)change.accept();
  return status;
}

export function useLocalSave<T>(key: string, fallback: T) {
  const [entry, setEntry] = useState(() => read(key, fallback));
  const setValue = useCallback((value: T) => {
    const raw=JSON.stringify(value);
    try {
      window.localStorage.setItem(key,raw);
      setEntry({value,status:'saved',raw});
    } catch {
      setEntry(old=>({value,status:'memory',raw:old.raw}));
    }
  }, [key]);
  function stage(value:T,changed:boolean):Change {
    const raw=JSON.stringify(value);
    return {key,prior:entry.raw,raw,changed,accept:()=>setEntry({value,status:'saved',raw})};
  }
  return [entry.value, setValue, {ready: true, status: entry.status,stage}] as const;
}
