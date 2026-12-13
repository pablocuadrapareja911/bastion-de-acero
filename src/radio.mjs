import {marks} from './sound-palette.mjs';
import {battleMarks} from './battle-palette.mjs';
import {combatMarks} from './combat-supplement.mjs';

const weapons={shot:'gun',rifle:'rifle',rapid:'auto',infantry:'rifle',shell:'mortar',rocket:'rocket',tankGun:'tankGun',zap:'arc',teslaChain:'arc',crush:'crush',colossus:'colossus',airFall:'airHit'};
const heavy=new Set(['shell','rocket','tankGun','colossus']);
const variants=new Set(['gun','rifle','auto','mortar','arc','rocket','tankGun','ricochet','airHit']);
const fallback={rocket:'mortar',tankGun:'mortar'};
const supplement={shot:'guard',rifle:'rifle',rapid:'auto',infantry:'infantry',rocket:'rocketLaunch',shell:'mortarLaunch',tankGun:'tankLaunch',zap:'teslaSpark',teslaChain:'teslaChain',ricochet:'armorHit',airHit:'airStrike',dustHit:'dustHit',blastDirt:'blastDirt',blastArmor:'blastArmor',airFall:'airFall',enemyContact:'enemyContact'};
const artillery=new Set(['rocket','shell','tankGun']);
const blast=new Set(['blastArmor','blastDirt']);
const scores={shot:.31,infantry:.25,rifle:.30,rapid:.31,shell:.47,rocket:.51,tankGun:.49,ricochet:.21,airHit:.20,dustHit:.16,blastDirt:.62,blastArmor:.61,zap:.35,teslaChain:.44,crush:.29,airFall:.20,enemyContact:.39,colossus:.62,coin:.12,tap:.50,leak:.92,shield:.75,wave:.79,boss:.98,clear:.70,won:.85,lost:.86,phase:.72,comet:.97,pulse:.85,demolition:.83};
const major=new Set(['comet','pulse','boss','colossus','demolition','tacticMortar','tacticTesla','won','lost','leak','shield','wave','clear','phase']);
const has=(object,key)=>Object.prototype.hasOwnProperty.call(object,key);

export class Radio{
 ctx=null; master=null; effects=null; weather=null; bank=null; bankFlight=null; battle=null; battleFlight=null; combat=null; combatFlight=null;
 bed=null; armor=null; on=false; pending=null; status='waiting'; epoch=0; lastCue=0; lastHeavy=-Infinity; lastEnemy=-Infinity; heardEnemy=null; lastTap=-999;
 active=new Set(); run=null; hp=0; shield=0; seenFx=null; variant=0; combatVariants=new Map();
 constructor(onStatus=()=>{},bankUrl=null,battleUrl=null,combatUrl=null){this.onStatus=onStatus;this.bankUrl=bankUrl;this.battleUrl=battleUrl;this.combatUrl=combatUrl;}
 report(status){if(this.status!==status){this.status=status;this.onStatus(status);}}
 setup(){
  const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
  if(!Audio)throw new Error('Web Audio unavailable');
  const ctx=new Audio(),master=ctx.createGain(),limiter=ctx.createDynamicsCompressor();
  master.gain.value=0;limiter.threshold.value=-13;limiter.ratio.value=6;limiter.attack.value=.003;limiter.release.value=.15;
  master.connect(limiter);limiter.connect(ctx.destination);
  const bus=value=>{const g=ctx.createGain();g.gain.value=value;g.connect(master);return g;};
  Object.assign(this,{ctx,master,effects:bus(.73),weather:bus(.23),bank:null,bankFlight:null,battle:null,battleFlight:null,combat:null,combatFlight:null});
  ctx.onstatechange=()=>{if(this.ctx===ctx&&this.on)this.report(ctx.state==='running'?'playing':'waiting');};
 }
 // AudioContext.resume() needs to stay inside the trusted gesture, regardless of asset loading.
 enable(){
  try{
   if(this.ctx?.state==='closed'){this.silence();this.ctx=null;}
   if(!this.ctx)this.setup();
   const ctx=this.ctx;
   if(!this.on){this.on=true;this.master.gain.setTargetAtTime(.84,ctx.currentTime,.026);void this.loadBank();void this.loadBattle();void this.loadCombat();}
   if(ctx.state==='running'){this.report('playing');return Promise.resolve(true);}
   this.report('waiting');
   if(this.pending)return this.pending;
   const epoch=this.epoch;
   const pending=ctx.resume().then(()=>{
    if(this.ctx!==ctx||!this.on||this.epoch!==epoch)return false;
    const running=ctx.state==='running';this.report(running?'playing':'waiting');return running;
   },()=>{if(this.ctx===ctx&&this.on&&this.epoch===epoch)this.report('waiting');return false;}).finally(()=>{if(this.pending===pending)this.pending=null;});
   this.pending=pending;return pending;
  }catch{this.on=false;this.report('unavailable');return Promise.resolve(false);}
 }
 silence(){
  this.on=false;this.epoch++;this.pending=null;this.stopBed();this.lab?.stop();
  for(const handle of this.active)this.stopEffect(handle);
  if(this.master&&this.ctx?.state!=='closed')this.master.gain.setTargetAtTime(0,this.ctx.currentTime,.018);
  this.report('waiting');
 }
 async loadBank(){
  if(this.bank)return this.bank;
  if(!this.ctx||!this.bankUrl)return null;
  if(!this.bankFlight){
   const ctx=this.ctx;
   const flight=this.decode(this.bankUrl,ctx).then(buffer=>{
    if(this.ctx!==ctx)return null;
    this.bank=buffer;return buffer;
   }).catch(()=>null).finally(()=>{if(this.bankFlight===flight)this.bankFlight=null;});
   this.bankFlight=flight;
  }
  return this.bankFlight;
 }
 async decode(url,ctx){const res=await fetch(url);if(!res.ok)throw new Error('Audio unavailable');return ctx.decodeAudioData(await res.arrayBuffer());}
 async loadBattle(){
  if(this.battle||!this.ctx||!this.battleUrl)return this.battle;
  if(!this.battleFlight){
   const ctx=this.ctx;
   const flight=this.decode(this.battleUrl,ctx).then(buffer=>{
    if(this.ctx!==ctx)return null;
    this.battle=buffer;return buffer;
   }).catch(()=>null).finally(()=>{if(this.battleFlight===flight)this.battleFlight=null;});
   this.battleFlight=flight;
  }
  return this.battleFlight;
 }
 async loadCombat(){
  if(this.combat||!this.ctx||!this.combatUrl)return this.combat;
  if(!this.combatFlight){
   const ctx=this.ctx;
   const flight=this.decode(this.combatUrl,ctx).then(buffer=>{
    if(this.ctx!==ctx)return null;
    this.combat=buffer;return buffer;
   }).catch(()=>null).finally(()=>{if(this.combatFlight===flight)this.combatFlight=null;});
   this.combatFlight=flight;
  }
  return this.combatFlight;
 }
 pulse(name){
  if(!this.on)return;
  const ctx=this.ctx, epoch=this.epoch, requested=globalThis.performance?.now?.()??Date.now();
  const play=()=>{if(this.on&&this.ctx===ctx&&this.epoch===epoch&&(globalThis.performance?.now?.()??Date.now())-requested<700)this.say(name);};
  const ready=()=>{if(this.bank)play();else void this.loadBank().then(buffer=>{if(buffer)play();});};
  if(ctx?.state==='running')ready();else this.pending?.then(playing=>{if(playing)ready();});
 }
 startBed(active){
  if(!this.bank||!this.on||this.ctx.state!=='running')return;
  const ctx=this.ctx;
  if(!this.bed){
   const source=ctx.createBufferSource(),gain=ctx.createGain(),[offset,duration]=marks.wind;
   source.buffer=this.bank;source.loop=true;source.loopStart=offset;source.loopEnd=offset+duration;gain.gain.value=0;
   source.connect(gain);gain.connect(this.weather);
   source.onended=()=>{source.disconnect();gain.disconnect();};
   this.bed={source,gain,active:null};source.start(0,offset+.03);
  }
  if(this.bed.active!==active){this.bed.active=active;this.bed.gain.gain.setTargetAtTime(active?.41:.66,ctx.currentTime,.27);}
 }
 updateArmor(enemies=[]){
  if(!this.battle)return;
  let count=0,depth=0;
  for(const e of enemies){
   if((e.type!==2&&e.type!==3)||e.hp<=0||e.freeze>0||e.blocked||e.mapHold>0)continue;
   count+=e.type===3?2:1;depth=Math.max(depth,e.y||0);
  }
  const ctx=this.ctx;
  if(!count){this.stopArmor();return;}
  if(!this.armor){
   const source=ctx.createBufferSource(),gain=ctx.createGain(),[offset,duration]=battleMarks.tracks;
   source.buffer=this.battle;source.loop=true;source.loopStart=offset;source.loopEnd=offset+duration;
   gain.gain.value=0;source.connect(gain);gain.connect(this.weather);
   source.onended=()=>{source.disconnect();gain.disconnect();};
   this.armor={source,gain,level:0};source.start(0,offset);
  }
  const level=Math.round(16*Math.min(.68,.17+.062*count+Math.min(depth,520)/1100))/16;
  if(level!==this.armor.level){this.armor.level=level;this.armor.gain.gain.setTargetAtTime(level,ctx.currentTime,.23);}
 }
 stopArmor(){
  if(!this.armor)return;
  const {source,gain}=this.armor;this.armor=null;
  try{gain.gain.setTargetAtTime(0,this.ctx.currentTime,.037);source.stop(this.ctx.currentTime+.17);}catch{}
 }
 stopBed(){
  this.stopArmor();
  if(!this.bed)return;
  const {source,gain}=this.bed;this.bed=null;
  try{gain.gain.setTargetAtTime(0,this.ctx.currentTime,.022);source.stop(this.ctx.currentTime+.10);}catch{}
 }
 stopEffect(handle){
  this.active.delete(handle);
  try{handle.gain.gain.setTargetAtTime(0,this.ctx.currentTime,.004);handle.source.stop(this.ctx.currentTime+.016);}catch{}
 }
 // Soft original pen-on-paper scratch for the typewriter scenes: enveloped
 // colored noise through a bandpass, synthesized on first use. One-shot, so
 // it never lingers; it also stays silent while the radio is off or muted.
 scratch(){
  if(!this.on||this.ctx?.state!=='running')return false;
  const ctx=this.ctx,t=ctx.currentTime;
  if(t-(this.lastPen??-1)<.07)return false;
  this.lastPen=t;
  if(!this.pen){
   const len=Math.ceil(ctx.sampleRate*.12),buf=ctx.createBuffer(1,len,ctx.sampleRate),d=buf.getChannelData(0);
   let v=0;
   for(let i=0;i<len;i++){v=v*.72+(Math.random()*2-1)*.28;const env=Math.sin(Math.PI*i/len);d[i]=v*env*env*.55;}
   this.pen=buf;
  }
  const source=ctx.createBufferSource(),filter=ctx.createBiquadFilter(),gain=ctx.createGain();
  source.buffer=this.pen;source.playbackRate.value=.92+Math.random()*.16;
  filter.type='bandpass';filter.frequency.value=2400+Math.random()*900;filter.Q.value=1.1;
  gain.gain.value=.3;
  source.connect(filter);filter.connect(gain);gain.connect(this.effects);
  source.start(t);
  return true;
 }
 say(name,delay=0,level){
  if(!this.on||this.ctx?.state!=='running'||!this.bank)return false;
  if(name==='won'||name==='lost')this.stopBed();
  const ctx=this.ctx,t=ctx.currentTime,priority=level??(major.has(name)?3:1);
  if(name==='tap'){if(t-this.lastTap<.05)return false;this.lastTap=t;}
  let key=has(weapons,name)?weapons[name]:name;
  const family=has(supplement,name)?supplement[name]:null;
  const fresh=!!(this.combat&&family);
  const next=fresh?this.combatVariants.get(family)??0:this.variant;
  const varied=fresh||variants.has(key),alt=varied?1+next%3:0;
  let slot=fresh?`${family}${alt}`:varied?`${key}${alt}`:key;
  const enhanced=!fresh&&this.battle&&has(battleMarks,slot);
  if(!enhanced&&!fresh&&has(fallback,key)){key=fallback[key];slot=`${key}${alt}`;}
  const palette=fresh?combatMarks:enhanced?battleMarks:marks;
  if(!has(palette,slot)||slot==='wind')return false;
  // A heavy sound reserves room for its paired impact, and alerts can cut through both.
  const cap=[5,7,8,10][priority];
  if(this.active.size>=cap){
   if(priority<2)return false;
   let replace;
   for(const v of this.active)if(v.priority<priority&&(!replace||v.priority<replace.priority))replace=v;
   if(!replace)return false;
   this.stopEffect(replace);
  }
  if(fresh)this.combatVariants.set(family,next+1);else if(varied)this.variant++;
  const [offset,duration]=palette[slot],source=ctx.createBufferSource(),gain=ctx.createGain();
  source.buffer=fresh?this.combat:enhanced?this.battle:this.bank;
  if(varied)source.playbackRate.value=[1,.982,1.021][alt-1];
  gain.gain.value=scores[name]??.63;
  source.connect(gain);gain.connect(this.effects);
  const handle={source,gain,priority};this.active.add(handle);
  source.onended=()=>{this.active.delete(handle);source.disconnect();gain.disconnect();};
  source.start(t+delay,offset,duration);
  return true;
 }
 frame(s,now){
  if(!this.on||this.ctx.state!=='running')return;
  if(this.run!==s){this.lab?.stop();this.lastLab=-Infinity;this.run=s;this.hp=s.hp;this.shield=s.shield;this.seenFx=new WeakSet();this.labSeen=new WeakSet();this.lastKill=s.kills;this.lastCue=0;this.lastHeavy=-Infinity;this.lastEnemy=-Infinity;this.heardEnemy=null;}
  const active=s.phase==='wave';
  if(active||s.phase==='prep')this.startBed(active);else this.stopBed();
  if(active)this.updateArmor(s.enemies);else{this.stopArmor();this.lab?.stop();}
  if(s.shield<this.shield)this.say('shield');this.shield=s.shield;
  if(s.hp<this.hp)this.say('leak');this.hp=s.hp;
  if(!active||!this.bank)return;
  const enemy=s.enemyAudio;
  if(this.combat&&enemy&&this.heardEnemy!==enemy){
   this.heardEnemy=enemy;
   if(s.fieldClock-enemy.at<.14&&now>=this.lastEnemy+320&&this.say('enemyContact',0,1))this.lastEnemy=now;
  }
  // La maniobra de demostración suena con las señales del laboratorio de arte.
  if(this.lab&&s.map===this.labMap){
   let cue;
   // Bounded cadence like the normal mix. Mark stale or excess events so a
   // delayed frame cannot replay them. Prefer a heavy cue over light fire.
   for(let i=s.fx.length-1;i>=0;i--){
    const event=s.fx[i];if(this.labSeen.has(event))continue;
    const key=event.sound??event.type, id=this.lab.map[key];if(!id)continue;
    this.labSeen.add(event);
    if(event.life<=event.max-.14)continue;
    if(!cue||(!cue.heavy&&heavy.has(key)))cue={id,impact:this.lab.impacts[event.impact],heavy:heavy.has(key)};
   }
   if(cue&&now>=this.lastLab+115){
    this.lastLab=now;
    this.lab.cue(cue.id);
    if(cue.impact&&cue.impact!==cue.id)this.lab.cue(cue.impact);
   }
   this.lastKill=s.kills;
   return;
  }
  if(now<this.lastCue+(this.combat?108:148))return;
  let cue;
  // Retain the original one-cue-per-window fallback if the supplement fails to load.
  for(let i=s.fx.length-1;i>=0;i--){
   const event=s.fx[i],sound=event.sound??event.type;
   if(event.life<=event.max-(this.combat?.137:.105)||!has(weapons,sound)||this.seenFx.has(event))continue;
   if(heavy.has(sound)&&(sound==='colossus'||now>=this.lastHeavy+204||!this.combat)){cue=event;break;}
   if(!heavy.has(sound)&&!cue)cue=event;
  }
  if(cue){
   this.seenFx.add(cue);this.lastCue=now;
   const name=cue.sound??cue.type;
   if(this.combat&&heavy.has(name)){
    this.lastHeavy=now;
    if(this.say(name,0,name==='colossus'?3:2)&&artillery.has(name)&&blast.has(cue.impact))this.say(cue.impact,cue.impactDelay??.06,2);
   }else{
    this.say(name);
    if(cue.impact&&!blast.has(cue.impact)&&this.active.size<5)this.combat?this.say(cue.impact,.023,0):this.say(cue.impact,.061);
   }
  }
  if(s.kills!==this.lastKill){if(!this.combat&&s.kills>this.lastKill&&s.kills%3===0&&this.active.size<5)this.say('coin');this.lastKill=s.kills;}
 }
}
