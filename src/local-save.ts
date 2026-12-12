import {useCallback, useState} from 'react';

type Status = 'saved' | 'memory';

// Standalone saves belong to this browser and origin, not to an account.
function read<T>(key: string, fallback: T): {value: T; status: Status} {
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(key);
  } catch {
    return {value: fallback, status: 'memory'};
  }
  try {
    if (raw !== null) {
      const value: unknown = JSON.parse(raw);
      const kind = (v: unknown) => v === null ? 'null' : Array.isArray(v) ? 'array' : typeof v;
      if (kind(value) === kind(fallback) || (fallback === null && kind(value) === 'object')) {
        return {value: value as T, status: 'saved'};
      }
    }
  } catch {
    // An unreadable entry must not prevent the game from starting.
  }
  return {value: fallback, status: 'saved'};
}

export function useLocalSave<T>(key: string, fallback: T) {
  const [entry, setEntry] = useState(() => read(key, fallback));
  const setValue = useCallback((value: T) => {
    let status: Status = 'saved';
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch {
      status = 'memory';
    }
    setEntry({value, status});
  }, [key]);
  return [entry.value, setValue, {ready: true, status: entry.status}] as const;
}
