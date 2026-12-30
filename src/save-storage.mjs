// Storage has no transaction for multiple keys. Confirm the snapshot and restore
// original entries on a failed write before reporting success to any caller.
export function writeLocalBatch(storage,changes){
 try{
  for(const {key,prior} of changes){
   if(prior===undefined)return 'unavailable';
   if(storage.getItem(key)!==prior)return 'stale';
  }
 }catch{return 'unavailable';}
 const applied=[];
 try{
  for(const change of changes){
   if(!change.changed)continue;
   storage.setItem(change.key,change.raw);
   applied.push(change);
  }
  return 'saved';
 }catch{
  let restored=true;
  for(const {key,prior} of applied.reverse()){
   try{if(prior===null)storage.removeItem(key);else storage.setItem(key,prior);}
   catch{restored=false;}
  }
  return restored?'unavailable':'incomplete';
 }
}

// Serialize cooperating tabs where Web Locks is available. The fallback still
// rereads and checks the slot synchronously, but cannot exclude parallel agents.
export function withSaveLock(locks,work){
 if(!locks?.request)return Promise.resolve(work());
 try{return locks.request('bastion-permanent-progress-v1',()=>work()).catch(()=> 'unavailable');}
 catch{return Promise.resolve('unavailable');}
}
export function mergeLocalValue(storage,key,read,combine){
 for(let attempt=0;attempt<3;attempt++){
  const prior=read();
  if(prior.raw===undefined)return {status:'unavailable'};
  const value=combine(prior.value);
  const raw=JSON.stringify(value);
  if(value===prior.value||raw===prior.raw)return {status:'saved',entry:prior};
  if(storage.getItem(key)!==prior.raw)continue;
  storage.setItem(key,raw);
  if(storage.getItem(key)===raw)return {status:'saved',entry:{value,status:'saved',raw}};
 }
 return {status:'stale',entry:read()};
}
