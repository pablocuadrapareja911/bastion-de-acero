import {MAPS,TOWERS,DOCTRINES,ORDERS,DRILL_MAX,SUPPLY_MAX,create,limit,chooseFork,towerAllowed,towerCap} from './engine.mjs';
import {CAMPAIGN_IDS} from './long-campaign.mjs';
import {FORK_MAP,FORK_NAMES} from './fork.mjs';
import {missionVariants} from './campaign.mjs';
import {HEROES,HERO_XP} from './field.mjs';
import {nodeById} from './upgrades.mjs';
import {chooseTransmission} from './story.mjs';

export const CHECKPOINT_KEY='bastion.checkpoint.v1';
// Bump this format if a release changes the rules/state that old snapshots need.
const VERSION=1, MAX_BYTES=48_000, MAX_COUNT=1_000_000;
const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const number=(x,min=0,max=MAX_COUNT)=>typeof x==='number'&&Number.isFinite(x)&&x>=min&&x<=max;
const int=(x,min=0,max=MAX_COUNT)=>Number.isInteger(x)&&number(x,min,max);
const bool=x=>typeof x==='boolean';
const optional=(x,fn)=>x===undefined||fn(x);
const oneOf=(x,items)=>items.includes(x);
const pick=(o,keys)=>Object.fromEntries(keys.filter(k=>Object.hasOwn(o,k)).map(k=>[k,o[k]]));
const variantId=s=>s.contract?`reto:${s.contract}`:s.siege?'Resistencia':s.special?'Operación':s.hard?'Veterano':s.casual?'Casual':'Normal';
export const canCheckpoint=s=>s.phase==='prep'&&s.wave>=2&&!s.practice&&!s.relay&&!s.convoy&&!s.objective&&(CAMPAIGN_IDS.includes(s.map)||s.map===FORK_MAP);
const counters=['cash','supplyLevel','drill','shield','kills','leaks','gateLeaks','roundLeaks','cleanWaves','comboBest','airKills','nextId'];
const towerFields=['kind','lvl','branch','order','cool','spend','builtInPrep','aim','kills','damage','copper','brass','doctrine','shifts','shiftWave','squad'];
const squadFields=['lane','d','x','y','hp','ready','cool','enemyCool'];
const heroFields=['id','x','y','lane','target','to','travel','lock','cool','abilityCool','aim','kills','damage','xp','level'];
function tower(t,k,slots,wave){
 if(t===null)return null;
 if(!object(t)||!int(t.kind,0,TOWERS.length-1)||!oneOf(t.lvl,[1,2])||!oneOf(t.branch,t.lvl===1?[-1]:[0,1])||!int(t.order,0,ORDERS.length-1)||!(t.builtInPrep===null||int(t.builtInPrep,1,wave))||!number(t.cool)||!int(t.spend)||!number(t.aim,-10,10)||!int(t.kills)||!number(t.damage)||!optional(t.copper,bool)||!optional(t.brass,bool)||!optional(t.doctrine,x=>t.lvl===2&&int(x,0,DOCTRINES[t.kind].length-1))||!optional(t.shifts,x=>int(x,1,2))||!optional(t.shiftWave,x=>int(x,1,wave))||!towerAllowed(k,t.kind))throw Error('tower');
 const result=pick(t,towerFields);
 if(t.kind===3){
  if(!Array.isArray(t.squad)||t.squad.length!==3)throw Error('squad');
  result.squad=t.squad.map(g=>{
   if(!object(g)||g.enemy!==null&&g.enemy!==undefined||!int(g.lane,0,slots-1)||!number(g.d,0,k.paths[g.lane].length)||!number(g.x,-2000,2000)||!number(g.y,-2000,2000)||!['hp','ready'].every(key=>number(g[key]))||!['cool','enemyCool'].every(key=>number(g[key],-MAX_COUNT)))throw Error('soldier');
   return {...pick(g,squadFields),enemy:null};
  });
 }else if(t.squad!==undefined)throw Error('unexpected squad');
 return result;
}
function reward(r,w){
 if(r===null)return null;
 if(!object(r)||r.wave!==w-1||!bool(r.clean)||r.material!==(r.wave%2?'steel':'copper')||!optional(r.phase,x=>x===2)||!optional(r.held,bool))throw Error('reward');
 const result=pick(r,['wave','clean','material','phase','held']);
 if(r.ledger!==undefined){
  if(!object(r.ledger)||!['bounty','base','retained','bonus'].every(k=>int(r.ledger[k])))throw Error('ledger');
  result.ledger=pick(r.ledger,['bounty','base','retained','bonus']);
 }
 return result;
}
function decode(o){
 if(!object(o)||o.version!==VERSION||!bool(o.free)||!oneOf(o.speed,[.5,1,1.5,2])||!object(o.run))throw Error('format');
 const x=o.run;
 const v=missionVariants[x.map]?.find(v=>v.id===x.variant);
 if(!int(x.map)||!(CAMPAIGN_IDS.includes(x.map)||x.map===FORK_MAP)||!v||x.map===FORK_MAP&&!o.free||!int(x.wave,2,v.waves)||x.total!==v.waves)throw Error('mission');
 if(!Array.isArray(x.meta)||x.meta.length>20||new Set(x.meta).size!==x.meta.length||!x.meta.every(id=>typeof id==='string'&&nodeById(id)))throw Error('upgrades');
 if(!object(x.hero)||!HEROES.some(h=>h.id===x.hero.id))throw Error('hero');
 const [hard,special,contract,siege]=v.args;
 const fresh=()=>create(x.map,hard,special,contract,siege,x.meta,{hero:x.hero.id,casual:v.id==='Casual'});
 const s=fresh();
 if(x.map===FORK_MAP){if(!int(x.fork,0,FORK_NAMES.length-1))throw Error('fork');if(x.fork)chooseFork(s,x.fork);}
 const slots=s.paths.length;
 const lane=n=>n===null||int(n,0,slots-1);
 if(!counters.every(k=>int(x[k]))||!int(x.supplyLevel,1,SUPPLY_MAX)||!int(x.drill,0,DRILL_MAX)||!int(x.hp,1,s.maxHP)||!number(x.energy,0,100)||!bool(x.stoppedBoss)||!bool(x.reserve)||!object(x.materials)||!['steel','copper','brass'].every(k=>int(x.materials[k]))||!Array.isArray(x.used)||x.used.length!==2||!x.used.every(n=>int(n)))throw Error('resources');
 const h=x.hero;
 const coordinate=n=>number(n,-2000,2000);
 if(!coordinate(h.x)||!coordinate(h.y)||!lane(h.lane)||!lane(h.to)||!['travel','lock','cool','abilityCool','damage','xp'].every(k=>number(h[k]))||!number(h.aim,-10,10)||!int(h.kills)||h.level!==HERO_XP.findLastIndex(min=>min<=h.xp)+1||!(h.target===null||object(h.target)&&coordinate(h.target.x)&&coordinate(h.target.y)&&lane(h.target.lane)))throw Error('hero state');
 if(!Array.isArray(x.towers)||x.towers.length!==s.towers.length)throw Error('pads');
 s.towers=x.towers.map(t=>tower(t,s,slots,x.wave));if(s.towers.filter(Boolean).length>towerCap(s))throw Error('tower cap');
 Object.assign(s,pick(x,[...counters,'hp','energy','stoppedBoss','reserve']));
 s.wave=x.wave;s.materials=pick(x.materials,['steel','copper','brass']);s.used=[...x.used];
 s.hero={...pick(h,heroFields),target:h.target&&pick(h.target,['x','y','lane'])};
 // Rebuild the log and corresponding attack changes from real story choices.
 if(!Array.isArray(x.choices)||x.choices.length>12)throw Error('story');
 const story=fresh();let last=0;
 for(const c of x.choices){
  if(!object(c)||!int(c.wave,last+1,x.wave)||!oneOf(c.option,[0,1]))throw Error('story choice');
  last=story.wave=c.wave;if(!chooseTransmission(story,c.option))throw Error('unknown transmission');
 }
 s.story=story.story;s.reward=reward(x.reward,x.wave);
 if(x.relocation!==null){
  const r=x.relocation;
  if(!object(r)||s.map!==1||v.id!=='Normal'||s.wave!==2||s.reward||!int(r.from,0,s.towers.length-1)||!int(r.to,0,s.towers.length-1)||r.from===r.to||!bool(r.linked)||r.linked&&!s.towers[r.to])throw Error('tractor');
  const pending=reward(r.reward,s.wave);if(!pending)throw Error('tractor reward');
  // The engine deliberately compares object identity to detect a retired tower.
  s.relocation={from:r.from,to:r.to,tower:r.linked?s.towers[r.to]:{},reward:pending};
 }
 return {run:s,free:o.free,speed:o.speed,variant:v.id,name:MAPS[x.map].name,label:v.name,total:v.waves};
}
export function encodeCheckpoint(s,{free,speed}){
 if(!canCheckpoint(s))return null;
 try{
  const story=create(s.map,s.hard,s.special,s.contract,s.siege,s.meta,{hero:s.hero?.id,casual:s.casual});
  const choices=s.story.log.map(c=>{
   story.wave=c.wave;
   // Only labels emitted by the engine can appear here. Try each real option
   // on its own clone so encoding never mutates the live battle.
   const option=[0,1].find(i=>chooseTransmission(structuredClone(story),i)?.label===c.choice);
   if(option===undefined||!chooseTransmission(story,option))throw Error('story');
   return {wave:c.wave,option};
  });
  // Do not include routes, enemies, graphics/audio cues or achievements from
  // the permanent store. Campaign rules rebuild these independently.
  const run={...pick(s,[...counters,'map','wave','hp','energy','stoppedBoss','reserve','materials','used','meta','fork']),meta:s.meta??[],variant:variantId(s),total:limit(s),hero:pick(s.hero,heroFields),towers:s.towers.map(t=>t&&pick(t,towerFields)),reward:s.reward,choices,relocation:s.relocation?{...pick(s.relocation,['from','to','reward']),linked:s.towers[s.relocation.to]===s.relocation.tower}:null};
  const raw=JSON.stringify({version:VERSION,free,speed,run});
  return readCheckpoint(raw).state==='ready'?raw:null;
 }catch{return null;}
}
export function readCheckpoint(raw){
 if(raw===null)return {state:'empty',raw};
 if(typeof raw!=='string'||raw.length>MAX_BYTES)return {state:'invalid',raw};
 try{const data=JSON.parse(raw),decoded=decode(data);return {state:data.finished===true?'finished':'ready',raw,...decoded};}
 catch{return {state:'invalid',raw};}
}
export function getCheckpoint(){
 try{return readCheckpoint(window.localStorage.getItem(CHECKPOINT_KEY));}
 catch{return {state:'unavailable',raw:undefined};}
}
export function changeCheckpoint(storage,prior,next){
 try{
  if(storage.getItem(CHECKPOINT_KEY)!==prior)return 'changed';
  if(next===null)storage.removeItem(CHECKPOINT_KEY);else storage.setItem(CHECKPOINT_KEY,next);
  return storage.getItem(CHECKPOINT_KEY)===next?'saved':'changed';
 }catch{return 'unavailable';}
}

// When removal fails but writing still works, leave a non-resumable marker in
// that very slot. Never mark a slot whose bytes no longer match the run.
export function finishStoredCheckpoint(storage,raw){
 const removal=changeCheckpoint(storage,raw,null);
 if(removal!=='unavailable')return removal;
 const marker=JSON.stringify({...JSON.parse(raw),finished:true});
 const marked=changeCheckpoint(storage,raw,marker);
 return marked==='saved'?'marked':marked;
}
