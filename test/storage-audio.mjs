import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Radio} from '../src/radio.mjs';
import {battleMarks} from '../src/battle-palette.mjs';
import {marks} from '../src/sound-palette.mjs';
import {readFileSync, existsSync} from 'node:fs';
import {recordStorageText, upgradeStorageText, mergeRecords} from '../src/persistence.mjs';
import {campaignProgress} from '../src/campaign.mjs';

const first={'0:Normal':{medals:2,hp:16,kills:46}};
test('preserves prior best medals, keeps new wins through hydration and round-trip',()=>{
 const session={'0:Normal':{medals:1,hp:18,kills:90},'1:Normal':{medals:2,hp:18,kills:51}};
 assert.equal(campaignProgress(session).cleared[1],true);
 const merged=mergeRecords(first,session);
 assert.equal(merged['0:Normal'],first['0:Normal']);
 assert.equal(mergeRecords(merged,session),merged);
 const reloaded=JSON.parse(JSON.stringify(merged));
 assert.deepEqual(campaignProgress(reloaded).cleared.slice(0,3),[true,true,false]);
 assert.equal(campaignProgress(reloaded).next,2);
});

test('storage status separates hydration, pending writes, saved medals and local-only play',()=>{
 assert.match(recordStorageText({ready:false,status:'loading'}),/Cargando/);
 assert.match(recordStorageText({ready:true,status:'saving'}),/Guardando/);
 assert.match(recordStorageText({ready:true,status:'saved'},true),/Guardando/);
 assert.match(recordStorageText({ready:true,status:'saved'}),/navegador.*partida no se guarda automáticamente/);
 for(const status of ['memory','unknown','invalid'])assert.match(recordStorageText({ready:true,status}),/solo duran mientras el juego esté abierto/);
});

test('upgrade storage wording follows actual save status like medals do',()=>{
 assert.match(upgradeStorageText({ready:false,status:'loading'}),/Cargando mejoras/);
 assert.match(upgradeStorageText({ready:true,status:'saving'}),/Guardando las mejoras/);
 assert.match(upgradeStorageText({ready:true,status:'saved'},true),/Guardando las mejoras/);
 assert.match(upgradeStorageText({ready:true,status:'saved'}),/se guardan en este navegador/);
 for(const status of ['memory','unknown','invalid'])assert.match(upgradeStorageText({ready:true,status}),/mejoras nuevas solo duran mientras el juego esté abierto/);
});

class MockAudio {
 static fail=false;
 constructor(){this.state='suspended';this.starts=0;this.masterTargets=[];this.resumeCalls=0;this.sampleRate=100;this.currentTime=1;}
 param(){return {value:0,setValueAtTime(){},exponentialRampToValueAtTime(){},setTargetAtTime:(value)=>this.masterTargets.push(value)};}
 createGain(){return {gain:this.param(),connect(){},disconnect(){}};}
 createDynamicsCompressor(){return {threshold:{},ratio:{},attack:{},release:{},connect(){}};}
 createBufferSource(){return {playbackRate:this.param(),connect(){},disconnect(){},start:(...args)=>{this.starts++;(this.calls??=[]).push(args);},stop:()=>{this.stops=(this.stops??0)+1;}};}
 resume(){this.resumeCalls++;return MockAudio.fail?Promise.reject(new Error('blocked')):new Promise(resolve=>{this.resumeNow=()=>{this.state='running';this.onstatechange?.();resolve();};});}
}
const flush=()=>new Promise(resolve=>setImmediate(resolve));

test('first trusted activation reports real resume and confirms with a cue',async()=>{
 const orig=globalThis.AudioContext;globalThis.AudioContext=MockAudio;
 try{
  const states=[],radio=new Radio(state=>states.push(state));
  assert.equal(radio.ctx,null);
  const start=radio.enable();radio.bank={};radio.pulse('tap');
  assert.equal(radio.ctx.starts,0);
  assert.equal(radio.enable(),start);
  assert.equal(radio.ctx.resumeCalls,1);
  radio.ctx.resumeNow();assert.equal(await start,true);await flush();
  assert.deepEqual(states,['playing']);assert.equal(radio.ctx.starts,1);
  radio.silence();radio.pulse('tap');assert.equal(radio.ctx.masterTargets.at(-1),0);assert.equal(radio.ctx.starts,1);
 }finally{globalThis.AudioContext=orig;}
});

test('blocked resume stays visibly waiting and a subsequent gesture can retry',async()=>{
 const orig=globalThis.AudioContext;globalThis.AudioContext=MockAudio;
 try{
  const radio=new Radio();MockAudio.fail=true;
  assert.equal(await radio.enable(),false);assert.equal(radio.status,'waiting');
  MockAudio.fail=false;const retry=radio.enable();radio.ctx.resumeNow();assert.equal(await retry,true);
  assert.equal(radio.status,'playing');assert.equal(radio.ctx.resumeCalls,2);
 }finally{globalThis.AudioContext=orig;MockAudio.fail=false;}
});

test('pause or mute cancels queued sounds even if browser resume finishes late',async()=>{
 const orig=globalThis.AudioContext;globalThis.AudioContext=MockAudio;
 try{
  const radio=new Radio(), start=radio.enable();radio.bank={};radio.pulse('tap');radio.silence();radio.ctx.resumeNow();
  assert.equal(await start,false);await flush();assert.equal(radio.ctx.starts,0);assert.equal(radio.status,'waiting');
  assert.equal(await radio.enable(),true);radio.pulse('tap');assert.equal(radio.ctx.starts,1);
 }finally{globalThis.AudioContext=orig;}
});

test('radio tolerates older Android WebViews without Array.findLast',()=>{
 const radio=new Radio();radio.on=true;radio.bank={};radio.startBed=()=>{};radio.ctx={state:'running',currentTime:1};
 const played=[];radio.say=cue=>played.push(cue);
 const fx=[{type:'shot',life:1,max:1},{type:'shell',life:1,max:1}];fx.findLast=undefined;
 const run={hp:18,shield:0,kills:0,fx,enemies:[],map:0,phase:'wave'};
 radio.frame(run,200);radio.frame(run,400);radio.frame(run,600);
 assert.deepEqual(played,['shell','shot']);
});

test('muting while the sound bank decodes suppresses delayed cues',async()=>{
 const original=globalThis.AudioContext;globalThis.AudioContext=MockAudio;
 try{
  const radio=new Radio(()=>{},'sample.mp3'); let ready;
  radio.decode=()=>new Promise(resolve=>{ready=resolve;});
  const resumed=radio.enable();radio.ctx.resumeNow();assert.equal(await resumed,true);
  radio.pulse('tap');radio.silence();ready({});await flush();
  assert.equal(radio.ctx.starts,0);
  await radio.enable();radio.pulse('tap');assert.equal(radio.ctx.starts,1);
 } finally {globalThis.AudioContext=original;}
});

test('busy automatic fire leaves slots for major warnings and never carries sounds through mute',async()=>{
 const original=globalThis.AudioContext;globalThis.AudioContext=MockAudio;
 try{
  const radio=new Radio();const resumed=radio.enable();radio.ctx.resumeNow();await resumed;radio.bank={};
  for(let i=0;i<25;i++)radio.say('shot');
  assert.equal(radio.ctx.starts,7);
  for(const cue of ['leak','boss','comet','pulse'])radio.say(cue);
  assert.equal(radio.ctx.starts,11);assert.equal(radio.active.size,10);
  radio.startBed(true);radio.startBed(true);assert.equal(radio.ctx.starts,12);
  radio.silence();assert.equal(radio.ctx.stops,12);assert.equal(radio.active.size,0);assert.equal(radio.bed,null);
 } finally {globalThis.AudioContext=original;}
});

test('spoken audio is removed without removing game dialogue or the audio preference',()=>{
 const app=readFileSync(new URL('../src/App.tsx',import.meta.url),'utf8');
 const radio=readFileSync(new URL('../src/radio.mjs',import.meta.url),'utf8');
 assert.match(app,/dialogue\.speaker.*dialogue\.text/);
 assert.match(app,/Transmisión de radio/);
 assert.match(app,/bastion\.audio\.v1/);
 assert.doesNotMatch(app+radio,/fieldVoices|playLine|speechSynthesis|connect\(this\.speech\)/);
 assert.equal(existsSync(new URL('../src/voices/',import.meta.url)),false);
});

async function withMix(fn){
 const original=globalThis.AudioContext;globalThis.AudioContext=MockAudio;
 try{const radio=new Radio();const start=radio.enable();radio.ctx.resumeNow();await start;
  radio.bank={name:'field'};radio.battle={name:'battle'};await fn(radio);
 }finally{globalThis.AudioContext=original;}
}

test('distinct battle clips for each weapon and bomb with original cues as fallback',async()=>withMix(radio=>{
 const expected={shot:'gun1',rifle:'rifle1',rapid:'auto1',shell:'mortar1',rocket:'rocket1',tankGun:'tankGun1',comet:'comet',demolition:'demolition',tacticMortar:'tacticMortar',crush:'crush',ricochet:'ricochet1',airHit:'airHit1'};
 for(const [cue,key] of Object.entries(expected)){
  radio.variant=0;radio.active.clear();radio.say(cue);
  assert.deepEqual(radio.ctx.calls.at(-1).slice(1),battleMarks[key]);
  assert.equal([...radio.active].at(-1).source.buffer,radio.battle);
 }
 radio.active.clear();radio.battle=null;radio.variant=0;radio.say('rocket');
 assert.deepEqual(radio.ctx.calls.at(-1).slice(1),marks.mortar1);
 assert.equal([...radio.active].at(-1).source.buffer,radio.bank);
}));

test('tracks follow moving armor, do not restart every frame and stop on freeze or mute',async()=>withMix(radio=>{
 const run={hp:9,shield:0,kills:0,fx:[],enemies:[{type:0,hp:5,y:50}],phase:'wave'};
 radio.frame(run,200);assert.equal(radio.ctx.starts,1);assert.equal(radio.armor,null);
 run.enemies.push({type:2,hp:10,y:21});radio.frame(run,230);
 const first=radio.armor;assert.ok(first);assert.equal(first.source.buffer,radio.battle);
 run.enemies[1].y=300;radio.frame(run,250);assert.equal(radio.armor,first);assert.equal(radio.ctx.starts,2);
 assert.ok(first.level>.4);
 run.enemies[1].freeze=1;radio.frame(run,270);assert.equal(radio.armor,null);
 run.enemies[1].freeze=0;radio.frame(run,290);assert.ok(radio.armor);radio.silence();
 assert.equal(radio.armor,null);assert.equal(radio.bed,null);assert.equal(radio.ctx.stops,3);
}));

test('impact is layered once and a heavy shot takes precedence when the field is busy',async()=>withMix(radio=>{
 const spark={type:'shot',impact:'ricochet',life:.11,max:.12},rocket={type:'shell',sound:'rocket',life:.24,max:.31};
 const run={hp:9,shield:0,kills:0,fx:[rocket,spark],enemies:[],phase:'wave'};
 const played=[];radio.say=(...cue)=>played.push(cue);
 radio.frame(run,200);radio.frame(run,400);radio.frame(run,600);
 assert.deepEqual(played,[['rocket'],['shot'],['ricochet',.061]]);
}));

const {combatMarks}=await import('../src/combat-supplement.mjs');
test('artillery launches once then plays the matching target impact, using independently rotating families',()=>withMix(radio=>{
 radio.combat={name:'combat'};
 const shot={type:'shell',sound:'rocket',impact:'blastArmor',impactDelay:.079,life:.31,max:.31};
 const run={hp:9,shield:0,kills:0,fx:[shot,{type:'shot',life:.12,max:.12}],enemies:[],phase:'wave'};
 radio.frame(run,200);
 assert.deepEqual(radio.ctx.calls.slice(1),[[1,...combatMarks.rocketLaunch1],[1.079,...combatMarks.blastArmor1]]);
 run.fx=new Array(4).fill(shot);radio.frame(run,470);assert.equal(radio.ctx.calls.length,3);
 run.fx=[{...shot,impact:'blastDirt'}];radio.frame(run,720);
 assert.deepEqual(radio.ctx.calls.slice(3),[[1,...combatMarks.rocketLaunch2],[1.079,...combatMarks.blastDirt1]]);
 assert.equal([...radio.active].at(-1).source.buffer,radio.combat);
}));
test('fallback uses the original combined rocket without a duplicate explosion',()=>withMix(radio=>{
 const shot={type:'shell',sound:'rocket',impact:'blastArmor',impactDelay:.079,life:.31,max:.31};
 radio.frame({hp:9,shield:0,kills:0,fx:[shot],enemies:[],phase:'wave'},200);
 assert.deepEqual(radio.ctx.calls.slice(1),[[1,...battleMarks.rocket1]]);
}));
test('optional tails stop first; warnings stay audible with saturation and mute stops a queued impact',()=>withMix(radio=>{
 radio.combat={};
 for(let i=0;i<9;i++)radio.say('dustHit',0,0);
 for(let i=0;i<9;i++)radio.say('infantry');
 assert.equal(radio.active.size,7);
 assert.equal(radio.say('rocket',0,2),true);assert.equal(radio.say('blastDirt',.06,2),true);
 for(const cue of ['boss','wave','leak','shield','clear'])assert.equal(radio.say(cue),true);
 assert.ok(radio.active.size<=10);
 const count=radio.active.size,stops=radio.ctx.stops??0;
 radio.silence();assert.equal(radio.active.size,0);assert.equal(radio.ctx.stops,stops+count);
}));
test('secondary Tesla arcs and an optional ground impact do not cause extra attacks',()=>withMix(radio=>{
 radio.combat={};
 const run={hp:9,shield:0,kills:0,fx:[{type:'zap',sound:'teslaChain',life:.18,max:.18},{type:'zap',sound:'silent',life:.18,max:.18}],enemies:[],phase:'wave'};
 radio.frame(run,200);radio.frame(run,425);
 assert.deepEqual(radio.ctx.calls.slice(1),[[1,...combatMarks.teslaChain1]]);
}));

test('only a recent real enemy contact is played, once and independently of friendly fire',()=>withMix(radio=>{
 radio.combat={}; const run={hp:9,shield:0,kills:0,fx:[],enemies:[],phase:'wave',fieldClock:7};
 radio.frame(run,200);assert.equal(radio.ctx.calls.length,1);
 run.enemyAudio={at:7};radio.frame(run,210);radio.frame(run,510);
 assert.deepEqual(radio.ctx.calls.slice(1),[[1,...combatMarks.enemyContact1]]);
 run.fieldClock=8;run.enemyAudio={at:7.5};radio.frame(run,620);assert.equal(radio.ctx.calls.length,2);
 run.enemyAudio={at:8};radio.frame(run,630);assert.deepEqual(radio.ctx.calls.slice(2),[[1,...combatMarks.enemyContact2]]);
}));

test('lab prioritizes a fresh heavy cue, suppresses duplicate impacts and stops when paused',()=>withMix(async radio=>{
 radio.combat={};
 const heard=[];let stopped=0;
 radio.labMap=24;
 radio.lab={map:{rocket:'boom',rapid:'burst',shot:'casing'},impacts:{blastArmor:'boom',dustHit:'impact'},cue:id=>heard.push(id),stop:()=>stopped++};
 const fresh=(sound,impact=null)=>({sound,impact,life:.28,max:.3});
 const stale={...fresh('rocket'),life:.02};
 const fx=[fresh('rocket','blastArmor'),fresh('rapid','dustHit'),stale];
 const s={map:24,phase:'wave',hp:12,shield:0,kills:0,fx,enemies:[]};
 radio.frame(s,200);assert.deepEqual(heard,['boom']);
 fx.push(fresh('shot','dustHit'));radio.frame(s,245);radio.frame(s,380);
 assert.deepEqual(heard,['boom'],'discarded or stale events do not replay');
 fx.push(fresh('shot','dustHit'));radio.frame(s,400);
 assert.deepEqual(heard,['boom','casing','impact']);
 const before=stopped;radio.silence();assert.equal(stopped,before+1);
 await radio.enable();s.phase='prep';radio.frame(s,600);assert.equal(stopped,before+2);
}));
