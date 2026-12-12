import {mergeRecords} from "./persistence.mjs";
import {betterRelay} from "./engine.mjs";
import {campaignPoints,missionVariants,resultKey} from './campaign.mjs';
import {ACHIEVEMENTS,HEROES} from './field.mjs';
import {nodeById,totalSpent,unlocked} from './upgrades.mjs';
const ids=(items)=>new Set(items.map(x=>x.id));
const heroes=ids(HEROES), awards=ids(ACHIEVEMENTS);
const missionKeys=new Set(missionVariants.flatMap((vs,i)=>vs.map(v=>resultKey(i,v.id))));
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const int=(n,min,max)=>Number.isInteger(n)&&n>=min&&n<=max;
export const MAX_SAVE=16384;
export function decodeSave(raw){
 if(typeof raw!=='string'||new TextEncoder().encode(raw).length>MAX_SAVE)throw new Error('La copia es demasiado grande.');
 let source;
 try{source=JSON.parse(raw)}catch{throw new Error('El código o archivo no contiene una copia válida.');}
 if(!object(source)||source.game!=='bastion-de-acero'||source.version!==1||!object(source.data))throw new Error('Versión de copia desconocida.');
 const d=source.data;
 const invalid=()=>{throw new Error('La copia contiene datos de progreso no válidos.');};
 if(!heroes.has(d.hero)||typeof d.sound!=='boolean'||!object(d.records)||!Array.isArray(d.awards)||!Array.isArray(d.upgrades))invalid();
 const records={};
 for(const [k,v] of Object.entries(d.records)){
  if(!missionKeys.has(k)||!object(v)||!int(v.medals,1,3)||!int(v.hp,0,100)||!int(v.kills,0,10000))invalid();
  records[k]={medals:v.medals,hp:v.hp,kills:v.kills};
 }
 const relay=d.relay===null?null:{leaks:d.relay?.leaks,hp:d.relay?.hp};
 if(relay!==null&&(!int(relay.leaks,0,10000)||!int(relay.hp,0,6)))invalid();
 if(d.awards.length>awards.size||d.awards.some(id=>!awards.has(id)))invalid();
 const upgrades=[];
 for(const id of d.upgrades){if(!nodeById(id)||upgrades.includes(id)||!unlocked(upgrades,id))invalid();upgrades.push(id);}
 if(totalSpent(upgrades)>campaignPoints(records))invalid();
 return {hero:d.hero,sound:d.sound,records,relay,awards:[...new Set(d.awards)],upgrades};
}
export function encodeSave(data){
 const source={game:'bastion-de-acero',version:1,data};
 return JSON.stringify({...source,data:decodeSave(JSON.stringify(source))},null,2);
}

// Keep the best mark per mission and never remove an existing unlock.
export function planImport(current,incoming,{preferences=false}={}){
 decodeSave(JSON.stringify({game:'bastion-de-acero',version:1,data:current}));
 const records=mergeRecords(current.records,incoming.records);
 const relay=betterRelay(incoming.relay,current.relay)?incoming.relay:current.relay;
 const awards=[...new Set([...current.awards,...incoming.awards])];
 const allUpgrades=[...new Set([...current.upgrades,...incoming.upgrades])];
 const upgradesFit=totalSpent(allUpgrades)<=campaignPoints(records);
 const upgrades=upgradesFit?allUpgrades:current.upgrades;
 const next={records,relay,awards,upgrades,hero:preferences?incoming.hero:current.hero,sound:preferences?incoming.sound:current.sound};
 // Validate again before writing. A bad destination entry must not be silently replaced.
 decodeSave(JSON.stringify({game:'bastion-de-acero',version:1,data:next}));
 const changes={records:Object.keys(records).filter(key=>records[key]!==current.records[key]).length,relay:relay!==current.relay,awards:awards.length-current.awards.length,upgrades:upgrades.length-current.upgrades.length,preferences:next.hero!==current.hero||next.sound!==current.sound};
 return {next,changes,skippedUpgrades:allUpgrades.length-upgrades.length};
}
