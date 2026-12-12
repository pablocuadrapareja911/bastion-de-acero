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
