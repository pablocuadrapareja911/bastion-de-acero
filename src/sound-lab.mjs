// Señales sonoras originales del laboratorio de arte, reservadas a la maniobra
// de demostración. Sintetizadas con Web Audio; no cambian los bancos del resto
// del juego. Se activan con el mismo control de sonido de siempre.
import {ART_MAP} from './showcase.mjs';

const notes={crate:[330,495,660],battery:[260,510,820],med:[440,587,784],drill:[392,523,698],scrap:[270,380,305],ammo:[520,660,820],fuel:[212,310,470]};
function makePalette(ac,out){
 const limiter=ac.createDynamicsCompressor();limiter.threshold.value=-10;limiter.ratio.value=4;
 const master=ac.createGain();master.gain.value=.63;limiter.connect(master);master.connect(out);
 let seed=9372;const noise=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);
 const d=noise.getChannelData(0);for(let i=0;i<d.length;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;d[i]=(seed/2147483648)-1;}
 function env(t,d,v,attack=.008){const a=ac.createGain();a.gain.setValueAtTime(.0001,t);a.gain.exponentialRampToValueAtTime(v,t+attack);a.gain.exponentialRampToValueAtTime(.0001,t+d);a.connect(limiter);return a;}
 function tone(t,timbre,a,b,d,v){const o=ac.createOscillator(),g=env(t,d,v);o.type=timbre;o.frequency.setValueAtTime(a,t);o.frequency.exponentialRampToValueAtTime(b,t+d);o.connect(g);o.onended=()=>{o.disconnect();g.disconnect();};o.start(t);o.stop(t+d+.008);}
 function air(t,d,v,hz,type='bandpass'){const src=ac.createBufferSource(),f=ac.createBiquadFilter(),g=env(t,d,v,.004);src.buffer=noise;f.type=type;f.frequency.value=hz;f.Q.value=.65;src.connect(f);f.connect(g);src.onended=()=>{src.disconnect();f.disconnect();g.disconnect();};src.start(t,.07);src.stop(t+d+.008);}
 function play(id,t=ac.currentTime+.006){
  if(notes[id]){notes[id].forEach((n,i)=>tone(t+i*.065,id==='battery'?'sine':'triangle',n,n*(id==='scrap'?.82:1.001),.17,.14));if(id==='scrap'||id==='ammo')air(t,.11,.16,2300);return;}
  if(id==='burst'){tone(t,'triangle',440,94,.115,.24);air(t,.086,.23,1700);}
  if(id==='casing'){tone(t,'sine',1680,1260,.072,.087);tone(t+.020,'triangle',960,730,.061,.05);}
  if(id==='impact'){tone(t,'triangle',590,175,.14,.18);air(t,.10,.11,1100);}
  if(id==='walk'||id==='run'){const run=id==='run';tone(t,'triangle',run?185:145,run?82:68,run?.085:.12,run?.065:.050);air(t,run?.078:.10,run?.065:.044,run?570:440,'lowpass');}
  if(id==='frost'){tone(t,'sine',742,1330,.19,.10);tone(t+.032,'triangle',1100,1670,.13,.063);}
  if(id==='flare'){air(t,.22,.15,830);tone(t,'triangle',374,158,.22,.073);tone(t+.10,'triangle',201,69,.17,.085);}
  if(id==='drift'){air(t,.19,.11,920,'lowpass');tone(t,'triangle',130,246,.14,.072);}
  if(id==='rotor'){tone(t,'triangle',117,99,.14,.060);air(t+.03,.10,.046,540,'lowpass');}
  if(id==='tracks'){air(t,.125,.115,460,'lowpass');tone(t,'triangle',125,87,.105,.065);}
  if(id==='armorBeat'){tone(t,'triangle',236,75,.186,.19);air(t,.15,.16,760);tone(t+.067,'sine',820,480,.095,.052);}
  if(id==='barrier'){tone(t,'sine',317,643,.17,.11);tone(t+.037,'triangle',470,698,.14,.075);}
  if(id==='spark'){tone(t,'triangle',695,460,.094,.093);tone(t+.061,'sine',1060,646,.12,.085);air(t,.08,.08,2080);}
  if(id==='signal'){tone(t,'sine',523,544,.12,.085);tone(t+.079,'triangle',780,748,.11,.093);}
  if(id==='swipe')air(t,.16,.15,950);
  if(id==='fall'){tone(t,'triangle',140,72,.16,.16);air(t,.17,.17,420);}
  if(id==='boom'){
   tone(t,'triangle',158,43,.40,.32);tone(t+.009,'sine',69,36,.48,.24);
   air(t,.14,.33,1300);air(t+.04,.47,.24,650,'lowpass');
   for(let i=0;i<3;i++)tone(t+.11+i*.055,'triangle',780-i*90,390,.085,.062);
  }
 }
 function mute(yes){const t=ac.currentTime;master.gain.cancelScheduledValues(t);master.gain.setTargetAtTime(yes?0:.63,t,.008);}
 return {play,mute};
}
let ac,palette,request=0;
export async function unlockAudio(enabled){
 const seq=++request;if(!enabled){palette?.mute(true);return false;}
 try{const Constructor=globalThis.AudioContext||globalThis.webkitAudioContext;if(!Constructor)return false;
  if(!ac){ac=new Constructor();palette=makePalette(ac,ac.destination);}
  if(ac.state!=='running')await ac.resume();
  if(seq!==request)return false;palette.mute(false);return ac.state==='running';
 }catch{return false;}
}
export function cue(key){if(ac?.state==='running')palette?.play(key);}
export function quiet(value){palette?.mute(value);}

// Traducción de los eventos de combate a las señales del laboratorio. Las
// alertas grandes (oleada, victoria, fuga, poderes) siguen con el banco de siempre.
const LAB_CUES={rapid:'burst',shot:'casing',rifle:'casing',infantry:'casing',shell:'boom',rocket:'boom',tankGun:'armorBeat',zap:'spark',teslaChain:'spark',crush:'boom',airFall:'fall',supplies:'crate',assemble:'tracks'};
const LAB_IMPACTS={blastArmor:'boom',blastDirt:'boom',ricochet:'impact',dustHit:'impact',airHit:'impact'};
export function attachLabSound(radio){
 radio.lab={map:LAB_CUES,impacts:LAB_IMPACTS,cue};
 radio.labMap=ART_MAP;
}
