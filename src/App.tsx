import {CHECKPOINT_KEY,canCheckpoint,changeCheckpoint,encodeCheckpoint,finishStoredCheckpoint,getCheckpoint} from './checkpoint.mjs';
import {convoyResult} from './convoy.mjs';
import {SpecialObjective,objectiveResult} from './SpecialObjectives';
import {specialMission,useObjective} from './special-missions.mjs';
import {CAMPAIGN_IDS} from './long-campaign.mjs';
import {SupplyCrate,SupplyLedger,SupplyPlan} from './SupplyLedger';
import {logisticsTrial,reserveBonus} from './logistics.mjs';
import {placementPreview} from './placement.mjs';
import {deviceDescription,mapDevices} from './engine.mjs';
import {CENTELLA,ESCUDERO} from './assault.mjs';
import {MAP_PLANS} from './map-plans.mjs';
import {SaveTransfer,type ImportPlan} from './SaveTransfer';
import {useMapCamera} from './map-camera';
import React,{useEffect,useLayoutEffect,useRef,useState} from 'react';
import {commitLocalSaves,useLocalSave} from './local-save';
import {EnemyBrief,ShotStats,DoctrinePanel,StatDelta,shortStat} from './CombatStats';
import {MAPS,boardFor,boardLeft,boardWidth,clamp,TOWERS,DOCTRINES,chooseDoctrine,contractFor,towerAllowed,MASTERY_DAMAGE,tacticSpec,MATERIALS,materialAfter,canFitSteel,canFitCopper,fitSteel,fitCopper,canFitBrass,fitBrass,tacticTargets,activateTactic,POWER,REWARDS,SUPPLY_MAX,SUPPLY_PAYOUTS,rewardAmount,ORDERS,sendHero,moveHero,heroPosition,heroAbility,heroAbilityReady,bossArrival,squadProfile,barracksPost,fieldLine,operation,towerCap,towerPrice,upgradePrice,baseRange,powersAllowed,medalGoal,stageGoal,gateOpen,flankBrief,deviceTargets,activateDevice,medals,order,activateRadio,radioTargets,powerCost,limit,waveFor,forecast,targets,comboTargets,chooseReward,entranceNames,tractorDestinations,relocateTower,relocationUndoBlock,undoRelocation,laneCoverage,combatStats,canUndoTower,EN,create,step,build,placementBlocker,upgrade,sell,refund,start,waveLaunchCue,power} from './engine.mjs';
import {H as CLASSIC_HEIGHT,boardHeight,chooseFork,forkName,betterRelay,createRelay,practiceFrom,relayMark,RELAY_NAME,createConvoy,createObjective,CONVOY_MAP,CONVOY_ROUTE_NAMES,CONVOY_ROUTE_NOTES,chooseConvoyRoute} from './engine.mjs';
import {CORE_TOWERS,GUNNER,ROCKET,ALLIED_TANK,canHitType,reinforcementsAllowed,tankMovesLeft,tankDestinations,moveTank} from './engine.mjs';
import {FORK_MAP,FORK_NAMES} from './fork.mjs';
import {ground,draw,badgeArt} from './art.mjs';
import {transmissionFor,chooseTransmission} from './story.mjs';
import {introFor,CAMPAIGN_EPILOGUE} from './story-intro.mjs';
import {VeraPortrait,RadioPortrait} from './VeraPortrait';
import fieldBank from './audio/field-bank.mp3';
import battleBank from './audio/battle-bank.mp3';
import combatSupplement from './audio/combat-supplement.mp3';
import {Radio} from './radio.mjs';
import {ART_MAP} from './showcase.mjs';
import {CRATE_MAP,crateSites} from './five-crates.mjs';
import {attachLabSound} from './sound-lab.mjs';
import {recordStorageText,upgradeStorageText,mergeRecords,betterRecord} from './persistence.mjs';
import {artReady} from './miniatures.mjs';
import {preloadSprites,towerAtlas,enemyAtlas,spriteDiag} from './roster-sprites.mjs';
import {groundReady} from './ground-textures.mjs';
import {campaignProgress, missionVariants, replayLock, resultKey, siegeRule, wonRecord, campaignPoints, missionPointGain} from './campaign.mjs';
import {TREES,nodeById,unlocked,totalSpent} from './upgrades.mjs';
import {Upgrades} from './Upgrades';
import {FieldArt,FieldPanels} from './FieldPanels';
import {HEROES,HERO_XP,heroSpec,recordAwards,ACHIEVEMENTS} from './field.mjs';
import {CampaignSelector,symbols} from './CampaignSelector';
import {LanguageSelector} from './LanguageSelector';

function Icon({name}:{name:string}){const p:Record<string,string>={heart:'M12 20S2.5 14.6 2.5 8.9c0-5 6.2-6.1 9.5-2.1 3.4-4 9.5-2.9 9.5 2.1C21.5 14.6 12 20 12 20Z',coin:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z M12 7v10 M8.8 9.4h6.3 M9 14.6h6.3',bolt:'m13 2-9 12h7l-1 8 10-12h-7l1-8Z',sound:'M3 9h4l5-4v14l-5-4H3Z M16 8a5 5 0 0 1 0 8 M19 5a9 9 0 0 1 0 14',mute:'M3 9h4l5-4v14l-5-4H3Z M16 9l5 6 M21 9l-5 6',pause:'M9 5v14 M15 5v14',play:'m8 4 12 8-12 8Z',close:'m6 6 12 12 M18 6 6 18',crest:'m12 2 8 4v6c0 5-4 8-8 10-4-2-8-5-8-10V6Z M12 7v9 M8 11h8',book:'M12 6c-4-3-8-3-10-2v14c3-1 7 0 10 2 3-2 7-3 10-2V4c-2-1-6-1-10 2Zm0 0v14',back:'m13 5-7 7 7 7 M6 12h13'};return <svg aria-hidden="true" viewBox="0 0 24 24" fill={['heart','bolt','play'].includes(name)?'currentColor':'none'} stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d={p[name]||p.crest}/></svg>;}
function missionSpriteIds(s:ReturnType<typeof create>){
 const ids=['guard','mortar','tesla','barracks','patrol'];
 forecast(s).forEach(lane=>lane.forEach((count,type)=>{if(count)ids.push(enemyAtlas(type));}));
 s.towers.forEach(t=>{if(t){ids.push(towerAtlas(t.kind));if(t.kind===GUNNER)ids.push('burst');}});
 if(s.map===ART_MAP)ids.push('crate');
 if(s.map===CRATE_MAP)ids.push(...crateSites.map(site=>site.kind));
 return ids;
}
function Art({kind}:{kind:number}){const node=useRef<HTMLCanvasElement>(null);useEffect(()=>{let live=true;const paint=()=>{const c=node.current?.getContext('2d');if(c){c.setTransform(2,0,0,2,0,0);badgeArt(c,kind);}};paint();if(towerAtlas(kind))preloadSprites([towerAtlas(kind),...(kind===GUNNER?['burst']:[])]).then(()=>{if(live)paint();});return()=>{live=false};},[kind]);return <canvas ref={node} width={144} height={126} aria-hidden="true" className="ba-art"/>;}
const kinds=['guard','mortar','tesla','barracks','gunner','rocket','allied-tank','comet','pulse'];
const short=['Antiaérea','Área','Ralentiza','Bloqueo','Grupos','Coraza','Movilidad','Daño','Congela'];
const deck=[...TOWERS,...POWER],towerCount=TOWERS.length;
const enemyPlurals=['Tropas','Exploradores','Blindados','Colosos','Élites','Avispas','Escuderos','Centellas'];
const tips=MAPS.map((m,i)=>m.tips??[[3,5],[4,3],[3,6]][i]);
const materialRows=[['steel','▤'],['copper','⟐'],['brass','✹']] as const;
type RecordEntry={medals:number;hp:number;kills:number};
type MissionRecords=Record<string,RecordEntry>;
const comparisons=[
 {name:'Kingdom Rush 5: Alliance',label:'Roles que se complementan',href:'https://www.kingdomrushalliance.com/en/',text:'Ironhide pone dos héroes en manos del jugador. En Paso Helado puedes enviar a Aguja de una entrada a otra. El cambio deja una ruta sin apoyo y tarda unos instantes, así que conviene hacerlo antes de que llegue la siguiente columna. La baliza sigue disponible en todos los mapas.'},
 {name:'Bloons TD 6',label:'Más de una solución para un mapa',href:'https://ninjakiwi.com/Games/Mobile/Bloons-TD-6.html',text:'Sus torres tienen tres ramas de mejora. En Bastión, cada rama de Bastión cambia la maniobra, además de las estadísticas. Puedes elegir entre seis acciones: por ejemplo, un Guardia francotirador perfora la coraza y el Guardia de ráfaga intercepta hasta tres enemigos ligeros. Los poderes siguen usando su propia energía.'},
 {name:'Infinitode 2',label:'Volver para batir tu marca',href:'https://infinitode.prineside.com/',text:'Prineside deja que las propias torres ganen experiencia durante la partida. En Bastión, cada defensa potencia su maniobra al hacer daño; el dominio se reinicia al empezar otra partida y no bloquea mapas ni medallas.'},
];
const battleSpeeds=[{rate:1,label:'×1'},{rate:1.5,label:'×1,5'},{rate:2,label:'×2'},{rate:.5,label:'×0,5'}] as const;
const speedLabel=(rate:BattleSpeed)=>battleSpeeds.find(item=>item.rate===rate)!.label;
type BattleSpeed=typeof battleSpeeds[number]['rate'];
const modeName=(s:ReturnType<typeof create>)=>s.map===ART_MAP?'Demostración':s.convoy?'Escolta':s.objective?.id==='recovery'?'Recuperación':s.objective?.id==='signal'?'Transmisión':s.objective?'Misión especial':s.relay?'Relevo':s.contract?`Reto: ${contractFor(s).name}`:s.siege?'Resistencia':s.special?'Operación':s.hard?'Veterano':s.casual?'Casual':'Normal';
const focusSelector='button:not(:disabled),a[href],summary,[tabindex]:not([tabindex="-1"])';
function trapTab(e:React.KeyboardEvent<HTMLDivElement>){
 if(e.key!=='Tab')return;
 const items=Array.from(e.currentTarget.querySelectorAll<HTMLElement>(focusSelector)).filter(el=>el.getClientRects().length>0);
 const current=items.findIndex(el=>el===document.activeElement);
 const next=e.shiftKey?items.at(-1):items[0];
 if(current<0||current===(e.shiftKey?0:items.length-1)){e.preventDefault();next?.focus();}
}
const normalWaves=CAMPAIGN_IDS.map(map=>missionVariants[map].find(v=>v.id==='Normal')!.waves);
const normalWaveRange=`${Math.min(...normalWaves)}–${Math.max(...normalWaves)}`;
const entrances=MAPS.map((_,i)=>entranceNames(i));

function CombatResources({hp,maxHP,cash,energy}:{hp:number;maxHP:number;cash:number;energy:number}){
 return <dl className="ba-combat-resources" aria-label="Recursos de combate">
  <div><dt><Icon name="heart"/> Vida</dt><dd>{hp}/{maxHP}</dd></div>
  <div><dt><SupplyCrate/> Suministros</dt><dd>{cash}</dd></div>
  <div><dt><Icon name="bolt"/> Energía</dt><dd>{Math.floor(energy)}/100</dd></div>
 </dl>;
}

export function App(){
 const model=useRef<ReturnType<typeof create>|null>(null);
 const prepSnapshot=useRef<ReturnType<typeof create>|null>(null),practiceSeed=useRef<ReturnType<typeof create>|null>(null);
 const [checkpoint,setCheckpoint]=useState(getCheckpoint);
 const [checkpointNote,setCheckpointNote]=useState('');
 const [finishedCheckpoint,setFinishedCheckpoint]=useState<string|null>(null);
 const finishedSlot=checkpoint.state==='finished'||finishedCheckpoint!==null&&checkpoint.raw===finishedCheckpoint;
 const cleanupWarning='Esta partida ya terminó, pero no se pudo borrar su guardado.';
 const [checkpointDialog,setCheckpointDialog]=useState<{kind:'replace',prior:string,description:string}|{kind:'delete',prior:string}|null>(null);
 const continuedCheckpoint=useRef<string|null>(null);
 const checkpointReturnFocus=useRef(false);
 const checkpointConflict='El guardado cambió en otra pestaña. No se ha reemplazado ni borrado.';
 useEffect(()=>{
  const synced=(event:StorageEvent)=>{
   if(event.key!==CHECKPOINT_KEY&&event.key!==null)return;
   const latest=getCheckpoint();
   if(checkpointDialog&&latest.raw!==checkpointDialog.prior){
    checkpointReturnFocus.current=true;setCheckpointDialog(null);setCheckpointNote(checkpointConflict);
   }
   setCheckpoint(latest);
  };
  window.addEventListener('storage',synced);
  return()=>window.removeEventListener('storage',synced);
 },[checkpointDialog,checkpointConflict]);
 const [focusLane,setFocusLane]=useState<number|null>(null);
 const [specials,setSpecials]=useState(false);
 const [free,setFree]=useState(false),[chosen,setChosen]=useState<number|null>(null);
 if(model.current===null)model.current=create(0,false);
 const board=useRef<HTMLCanvasElement>(null);
 const audio=useRef<Radio|null>(null);
 const [screen,setScreen]=useState<'cover'|'rules'|'play'|'pause'|'won'|'lost'>('cover'),[speed,setSpeed]=useState<BattleSpeed>(1),[sel,setSel]=useState<number|null>(null),[placing,setPlacing]=useState<number|null>(null),[aim,setAim]=useState<number|null>(null),[target,setTarget]=useState<{x:number;y:number}|null>(null),[radioAim,setRadioAim]=useState(false),[notice,setNotice]=useState(''),[info,setInfo]=useState(false),[sellCheck,setSellCheck]=useState(false),[leaveCheck,setLeaveCheck]=useState(false),[,refresh]=useState(0);
 const [mobilePanel,setMobilePanel]=useState<'field'|'orders'|'tower'|null>(null);
 const mobileDetails=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const panel=mobileDetails.current;if(panel&&mobilePanel&&!panel.open)panel.showModal();else if(panel&&!mobilePanel&&panel.open)panel.close();},[mobilePanel]);
 const [fieldPanel,setFieldPanel]=useState<'heroes'|'book'|'awards'|null>(null);
 const [heroPick,setHeroPick,heroSave]=useLocalSave('bastion.hero.v1','aguja',true);
 const [storedAwards,,awardSave]=useLocalSave<string[]>('bastion.achievements.v1',[]);
 const [sessionAwards,setSessionAwards]=useState<string[]>([]);
 const [heroAim,setHeroAim]=useState(false),[heroPoint,setHeroPoint]=useState<{x:number;y:number}|null>(null),[boss,setBoss]=useState(false);
 const [intro,setIntro]=useState<{chapter:string;chapterNum:number;mission:number;panels:{speaker:string;text:string}[];index:number}|null>(null);
 const [typed,setTyped]=useState(0),[typedEp,setTypedEp]=useState(0);
 const [calm,setCalm]=useState(()=>window.matchMedia('(prefers-reduced-motion: reduce)').matches);
 useEffect(()=>{const mq=window.matchMedia('(prefers-reduced-motion: reduce)');const sync=()=>setCalm(mq.matches);mq.addEventListener('change',sync);return()=>mq.removeEventListener('change',sync);},[]);
 const pastAwards=Array.isArray(storedAwards)?storedAwards:[];
 const chosenHero=HEROES.some(h=>h.id===heroPick)?heroPick:'aguja';
 const [deckPage,setDeckPage]=useState<'base'|'extra'>('base');
 const [tankFrom,setTankFrom]=useState<number|null>(null);
 const [tractor,setTractor]=useState<{from:number|null;to:number|null}|null>(null);
 const [soundStatus,setSoundStatus]=useState<'waiting'|'playing'|'unavailable'>('waiting');
 const [volume,setVolume,saved]=useLocalSave('bastion.audio.v1',true,true);
 const [storedRecords,,recordStatus]=useLocalSave<MissionRecords>('bastion.medals.v1',{});
 const [sessionRecords,setSessionRecords]=useState<MissionRecords>({});
 const records=mergeRecords(storedRecords,sessionRecords);
 const [storedRelay,,relayStatus]=useLocalSave<{leaks:number;hp:number}|null>('bastion.relevo.v1',null);
 const [sessionRelay,setSessionRelay]=useState<{leaks:number;hp:number}|null>(null);
 const bestRelay=betterRelay(sessionRelay,storedRelay)?sessionRelay:storedRelay;
 const [storedMeta,setStoredMeta,metaStatus]=useLocalSave<string[]>('bastion.upgrades.v1',[]);
 const [sessionMeta,setSessionMeta]=useState<string[]|null>(null);
 const meta=sessionMeta??storedMeta;
 const [upgradesOpen,setUpgradesOpen]=useState(false);
 const [upgradeConflict,setUpgradeConflict]=useState('');
 const points=campaignPoints(records),freePoints=points-totalSpent(meta);
 const hover=useRef<{x:number;y:number}|null>(null);
 const landingRef=useRef<HTMLSpanElement>(null);
 function land(target:HTMLElement|null){
  if(!target)return;
  target.focus({preventScroll:true});
  const marker=landingRef.current;if(!marker)return;
  const wrap=marker.parentElement!;
  const usesSectors=boardHeight(model.current)>CLASSIC_HEIGHT;
  if(target.classList.contains('ba-mobile-wave')||target.classList.contains('ba-hud')||target.classList.contains('ba-result')){
   marker.style.top='0px';
  }else marker.style.top=`${target.getBoundingClientRect().top-wrap.getBoundingClientRect().top-(usesSectors?65:84)}px`;
  marker.scrollIntoView({block:'start',inline:'nearest',behavior:'instant'});
 }
 const headRef=useRef<HTMLElement>(null),consoleRef=useRef<HTMLDivElement>(null),mapControlRef=useRef<HTMLDivElement>(null),modalRef=useRef<HTMLDivElement>(null),pauseOpener=useRef<HTMLElement|null>(null),helpExit=useRef(false),pauseExit=useRef(false),leaveExit=useRef(false),helpOpener=useRef<HTMLElement|null>(null);
 const s=model.current,{map,hard,special,siege}=s,op=operation(s),contract=contractFor(s),mode=modeName(s),recordKey=resultKey(map,s.contract?`reto:${s.contract}`:mode),record=records[recordKey],inGame=screen!=='cover'&&screen!=='rules',cap=limit(s),t=sel===null?null:s.towers[sel];
 const profile=boardFor(s),W=boardWidth(s),worldLeft=boardLeft(s),H=boardHeight(s),largeMap=H>CLASSIC_HEIGHT,hasFork=map===FORK_MAP;
 const camera=useMapCamera(inGame,s);
 const fieldMission=specialMission(map),outcome=objectiveResult(s)??convoyResult(s);
 const scored=!s.practice&&!s.relay&&!fieldMission;
 const winEntry=screen==='won'&&scored?{medals:medals(s),hp:s.hp,kills:s.kills}:null;
 const progress=campaignProgress(winEntry?mergeRecords(records,{[recordKey]:winEntry}):records);
 const currentVariant=missionVariants[map].find(v=>v.id===(s.contract?`reto:${s.contract}`:mode));
 const moveFrom=tractor?.from??tankFrom;
 const tractorRange=moveFrom!=null&&s.towers[moveFrom]?combatStats(s,s.towers[moveFrom],moveFrom).range:null;
 const extra=reinforcementsAllowed(s),isMovingTank=tankFrom!==null;
 const enabled=screen==='play'&&!boss&&!intro;
 const checkpointRestriction=s.practice||s.relay||s.convoy||s.objective?'No puedes guardar esta misión. El guardado manual está disponible en los mapas de campaña y en Cuenca del Cruce.':s.phase==='wave'?'No se puede guardar durante el combate. Espera a la preparación de la siguiente oleada.':'Podrás guardar al terminar la primera oleada.';
 const dockRef=useRef<HTMLDivElement>(null);
 const showDeck=enabled&&!tractor&&!isMovingTank;
 useLayoutEffect(()=>{
  const dock=dockRef.current,deck=dock?.querySelector<HTMLElement>('.ba-deck'),game=dock?.closest<HTMLElement>('.ba-game');
  if(!showDeck||!dock||!deck||!game)return;
  const portrait=window.matchMedia('(max-width: 510px) and (orientation: portrait)');
  const viewport=window.visualViewport;
  // Measure the space below the naturally fitted board and any build preview.
  // Never move or resize the board to make the cards fit.
  const measure=()=>{
   const height=Math.min(window.innerHeight,viewport?.height??window.innerHeight);
   const endSpace=parseFloat(getComputedStyle(dock).paddingBottom)+parseFloat(getComputedStyle(game).borderBottomWidth);
   const room=height-(deck.getBoundingClientRect().top+window.scrollY)-endSpace;
   const rowHeight=Math.min(96,Math.floor((room-5)/2));
   const fit=portrait.matches&&rowHeight>=60?`${rowHeight}px`:'';
   if(deck.style.getPropertyValue('--ba-roomy-card')!==fit){
    if(fit)deck.style.setProperty('--ba-roomy-card',fit);
    else deck.style.removeProperty('--ba-roomy-card');
    deck.toggleAttribute('data-ba-roomy',!!fit);
   }
  };
  measure();
  const observer=new ResizeObserver(measure);observer.observe(game);observer.observe(dock);
  window.addEventListener('resize',measure);viewport?.addEventListener('resize',measure);
  return()=>{observer.disconnect();window.removeEventListener('resize',measure);viewport?.removeEventListener('resize',measure);};
 },[showDeck]);
 const config={speed,sel,placing,aim,target,screen,volume,inGame,radioAim,tractor,tractorRange,heroAim,boss,focusLane,intro:intro!==null};const settings=useRef(config);settings.current=config;
 function radio(){if(!audio.current){audio.current=new Radio(setSoundStatus,fieldBank,battleBank,combatSupplement);attachLabSound(audio.current);}return audio.current;}
 function sound(name:string){if(volume)radio().pulse(name);}
 function toggleSound(){if(volume){audio.current?.silence();setVolume(false);}else{const player=radio();void player.enable();player.pulse('tap');setVolume(true);}}
 function activateAudio(e:React.MouseEvent<HTMLElement>){
  const control=(e.target as Element).closest('button');
  if(saved.ready&&volume&&e.nativeEvent.isTrusted&&!document.hidden&&screen!=='pause'&&screen!=='rules'&&control&&!control.matches('.ba-sound-toggle,.ba-help-pause,.ba-mini-pause,.ba-close')){void radio().enable();}
 }
 function update(){refresh(x=>x+1);}
 function endAim(){setHeroAim(false);setHeroPoint(null);hover.current=null;setAim(null);setTarget(null);setRadioAim(false);}
 function putRun(next:ReturnType<typeof create>,play:boolean){
   continuedCheckpoint.current=null;setCheckpointDialog(null);setCheckpointNote('');
   if(play)void preloadSprites(missionSpriteIds(next));
   model.current=next;setFocusLane(null);setBoss(false);setIntro(null);setFieldPanel(null);setMobilePanel(null);
   setInfo(false);setScreen(play?'play':'cover');setSel(null);setPlacing(null);endAim();setSpeed(1);setTractor(null);setTankFrom(null);setDeckPage('base');setNotice('');setSellCheck(false);setLeaveCheck(false);update();sound('build');
 }
 function reset(n:number,h:boolean,play:boolean,o=special,c:string|null=null,g=false,casual=false){
   const next=create(n,h,o,c,g,meta,play?{hero:chosenHero,casual}:null);
   if(play){const spec=heroSpec(next.hero);fieldLine(next,spec.name,spec.voice[0]);}
   practiceSeed.current=null;prepSnapshot.current=play?structuredClone(next):null;
   putRun(next,play);
 }
 function landPlay(){requestAnimationFrame(()=>{const wave=document.querySelector<HTMLElement>('.ba-mobile-wave');land(wave);});}
 function launchRelay(){
   const next=createRelay();practiceSeed.current=null;prepSnapshot.current=structuredClone(next);
   putRun(next,true);landPlay();
 }
 function launchSpecial(map:number){
   const next=map===CONVOY_MAP?createConvoy():createObjective(map);practiceSeed.current=null;prepSnapshot.current=structuredClone(next);
   putRun(next,true);landPlay();
 }
 function enterPractice(){
   const seed=s.practice?practiceSeed.current:practiceFrom(prepSnapshot.current,s);
   if(!seed)return;
   practiceSeed.current=seed;putRun(structuredClone(seed),true);landPlay();
 }
 const upgradeOperation=useRef(false);
 function changeUpgrades(next:string[]){
  if(upgradeOperation.current)return;
  upgradeOperation.current=true;
  setUpgradeConflict('');setSessionMeta(next);
  void setStoredMeta(next,metaStatus.raw).then(status=>{
   upgradeOperation.current=false;
   if(status==='saved'||status==='stale')setSessionMeta(null);
   if(status==='stale')setUpgradeConflict('Las mejoras cambiaron en otra pestaña. Revisa los cambios y vuelve a intentarlo.');
  });
 }
 function buyUpgrade(id:string){if(meta.includes(id)||!unlocked(meta,id))return;const node=nodeById(id);if(!node||freePoints<node.cost)return;changeUpgrades([...meta,id]);sound('build');update();}
 function resetUpgrades(){changeUpgrades([]);sound('sell');update();}
 function undoUpgrade(){if(meta.length===0)return;changeUpgrades(meta.slice(0,-1));sound('tap');update();}
 const upgradesStorage=upgradeConflict||upgradeStorageText(metaStatus,metaStatus.status==='saved'&&meta!==storedMeta);
 const medalTotal=CAMPAIGN_IDS.flatMap(i=>missionVariants[i]).length*3;
 const medalCount=CAMPAIGN_IDS.reduce((n,i)=>n+missionVariants[i].reduce((m,v)=>m+(records[resultKey(i,v.id)]?.medals??0),0),0);
 const winPoints=useRef<{key:string;points:number}|null>(null);
 if(winEntry&&currentVariant&&winPoints.current?.key!==recordKey)winPoints.current={key:recordKey,points:missionPointGain(records,map,currentVariant.id,winEntry)};
 if(!winEntry)winPoints.current=null;
 const availableAwards=[...new Set([...pastAwards,...sessionAwards,...(scored?s.awards:[]),...recordAwards(records,wonRecord)])];
 async function importProgress({next,changes}:ImportPlan){
  const status=await commitLocalSaves([
   recordStatus.stage(next.records,changes.records>0),relayStatus.stage(next.relay,changes.relay),
   awardSave.stage(next.awards,changes.awards>0||next.awards.some((id:string)=>!pastAwards.includes(id))),
   metaStatus.stage(next.upgrades,changes.upgrades>0),heroSave.stage(next.hero,next.hero!==chosenHero),saved.stage(next.sound,next.sound!==volume),
  ]);
  if(status==='saved'){
   if(changes.upgrades)setSessionMeta(null);
   if(!next.sound&&volume)audio.current?.silence();
  }
  return status;
 }
 const newAwards=availableAwards.filter(id=>!pastAwards.includes(id));
 const awardStamp=availableAwards.join('|');
 useEffect(()=>{if(scored&&s.awards.some(id=>!sessionAwards.includes(id)))setSessionAwards(prev=>[...new Set([...prev,...s.awards])]);},[s,s.awards.length,sessionAwards,scored]);
 useEffect(()=>{if(newAwards.length)void awardSave.merge(latest=>{const list=[...new Set([...latest,...availableAwards])];return list.length===latest.length?latest:list;});},[awardStamp,storedAwards,awardSave.merge]);
 const dialogue=screen==='play'&&!boss&&s.dialogue?.until>s.fieldClock?s.dialogue:null;
 useEffect(()=>{if(!volume)audio.current?.silence();else if(screen!=='play'||boss)audio.current?.stopBed();},[volume,screen,boss]);
 useEffect(()=>{
  if(screen!=='won'&&screen!=='lost')return;
  const frame=requestAnimationFrame(()=>{
   land(document.querySelector<HTMLElement>('.ba-result')); 
  });
  return ()=>cancelAnimationFrame(frame);
 },[screen]);
 const wonRun=screen==='won'&&scored?s:null;
 useEffect(()=>{
  if(screen!=='won')return;
  const next=relayMark(s);
  if(next)setSessionRelay(prev=>betterRelay(next,prev)?next:prev);
 },[s,screen]);
 useEffect(()=>{if(betterRelay(sessionRelay,storedRelay))void relayStatus.merge(latest=>betterRelay(sessionRelay,latest)?sessionRelay:latest);},[sessionRelay,storedRelay,relayStatus.merge]);
 useEffect(()=>{
  if(!wonRun)return;
  const next={medals:medals(wonRun),hp:wonRun.hp,kills:wonRun.kills};
  if(betterRecord(next,record))setSessionRecords(prev=>({...prev,[recordKey]:next}));
 },[wonRun,record,recordKey]);
 useEffect(()=>{
  if(mergeRecords(storedRecords,sessionRecords)!==storedRecords)void recordStatus.merge(latest=>mergeRecords(latest,sessionRecords));
 },[sessionRecords,storedRecords,recordStatus.merge]);
 useEffect(()=>{
  const onHide=()=>{audio.current?.silence();if(settings.current.inGame&&settings.current.screen==='play'&&model.current.phase==='wave')setScreen('pause');};
  const visibility=()=>{if(document.hidden)onHide();};
  window.addEventListener('blur',onHide);document.addEventListener('visibilitychange',visibility);
  return ()=>{document.removeEventListener('visibilitychange',visibility);window.removeEventListener('blur',onHide);};
 },[]);
 useEffect(()=>{const cv=board.current;if(!inGame||!cv)return;const ctx=cv.getContext('2d',{alpha:false});if(!ctx)return;const scale=Math.min(2,window.devicePixelRatio||1);cv.width=W*scale;cv.height=H*scale;ctx.setTransform(scale,0,0,scale,-worldLeft*scale,0);const bg=document.createElement('canvas');bg.width=W*2;bg.height=H*2;const b=bg.getContext('2d')!;b.setTransform(2,0,0,2,-worldLeft*2,0);ground(b,s);const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');let cancelled=false,r=0,next=0,acc=0,prev=performance.now(),clock=1,lastDraw='',lastRender=0;
  Promise.all([artReady,groundReady,preloadSprites(missionSpriteIds(s))]).then(()=>{if(!cancelled){ground(b,s);lastDraw='';cv.setAttribute('data-sprites',spriteDiag.loaded.length+'/'+spriteDiag.failed.join('+'));}});
  const tick=(now:number)=>{const cfg=settings.current,m=model.current,dt=Math.min(.06,(now-prev)/1000);prev=now;const active=cfg.screen==='play'&&!cfg.boss&&!cfg.intro&&!document.hidden;const was=m.phase;
   if(active){clock+=dt;acc+=dt*(m.phase==='wave'?(cfg.aim===null&&!cfg.radioAim&&!cfg.heroAim?cfg.speed:.5):1);while(acc>=1/60){step(m,1/60);acc-=1/60;}if(cfg.volume)audio.current?.frame(m,now);if(m.phase!==was){if(m.phase==='won'||m.phase==='lost'){finishCheckpoint();setMobilePanel(null);setScreen(m.phase);endAim();audio.current?.say(m.phase);}else if(was==='wave'){setMobilePanel(null);prepSnapshot.current=structuredClone(m);setFocusLane(null);endAim();setNotice('');audio.current?.say('clear');if((m.reward as any)?.phase)audio.current?.say('phase');}update();}else if(now>next){next=now+100;update();}}
   if(cfg.screen==='cover') {r=requestAnimationFrame(tick);return;}
   const tableau=cfg.inGame?m:cover(map);const hint=cfg.inGame&&m.phase==='prep'&&m.wave===1&&!m.special?tips[map].find(i=>!m.towers[i])??null:null;
   const cappedNow=m.towers.filter(Boolean).length>=towerCap(m);const key=[cfg.screen,m.practice,m.relay,cfg.sel,cfg.placing,cfg.aim,cfg.target?.x,cfg.target?.y,cfg.tractor?.from,cfg.tractor?.to,cfg.tractorRange,cfg.heroAim,cfg.boss,cfg.focusLane,reduced.matches,cappedNow].join('|');if(((active||cfg.screen==='cover')&&!document.hidden&&now-lastRender>=24)||key!==lastDraw){draw(ctx,bg,tableau,cfg.inGame?(cfg.tractor?.to??cfg.tractor?.from??cfg.sel):null,cfg.inGame?cfg.placing:null,reduced.matches?1:clock,cfg.target??hover.current,cfg.aim,hint,reduced.matches,cfg.tractorRange,cfg.heroAim,cfg.focusLane,cappedNow);lastDraw=key;lastRender=now;
    const winding=cfg.inGame?m.enemies.filter(e=>e.windup>0):[];
    const cueText=String(winding.length);if(cv.dataset.cue!==cueText)cv.dataset.cue=cueText;
    const cueAt=winding.length?`${((winding[0].x-worldLeft)/W).toFixed(3)},${(winding[0].y/H).toFixed(3)}`:'';if(cv.dataset.cueAt!==cueAt)cv.dataset.cueAt=cueAt;
   }
   r=requestAnimationFrame(tick);
  };r=requestAnimationFrame(tick);return ()=>{cancelled=true;cancelAnimationFrame(r);};},[inGame,map,s.fork,s.boardProfile,W,H,worldLeft]);
 useEffect(()=>{if(inGame)void preloadSprites(missionSpriteIds(s));},[inGame,s,s.wave]);
 function selectCard(i:number){if(screen!=='play'||isMovingTank)return;setHeroAim(false);setHeroPoint(null);setRadioAim(false);setNotice('');setSellCheck(false);if(i<towerCount){if(!towerAllowed(s,i))return;endAim();setPlacing(i);if(t)setSel(null);sound('tap');}else {if(!powersAllowed(s)){setNotice('Los poderes están desactivados en esta misión.');return;}if(s.phase!=='wave'||s.energy<powerCost(s,i-towerCount)){sound('error');setNotice(s.phase!=='wave'?'Los poderes se usan durante la oleada.':'Te falta energía para este poder.');return;}hover.current=null;setAim(aim===i-towerCount?null:i-towerCount);setTarget(null);setSel(null);setPlacing(null);sound('tap');}}
 function slot(i:number){if(screen!=='play'||aim!==null||heroAim)return;if(tractor){pickTractor(i);return;}if(tankFrom!==null){finishTankMove(i);return;}if(radioAim){if(s.towers[i])beam(i);return;}setNotice('');setSellCheck(false);if(s.towers[i]){const open=sel!==i;setSel(open?i:null);setPlacing(null);sound('tap');if(open&&(!window.matchMedia('(min-width:960px) and (pointer:fine)').matches||[3,GUNNER,ROCKET].includes(s.towers[i]!.kind)))setMobilePanel('tower');return;}if(sel===i){setSel(null);return;}setSel(i);if(s.towers.filter(Boolean).length>=towerCap(s))setNotice(`Límite de defensas alcanzado (${s.towers.filter(Boolean).length}/${towerCap(s)}). Retira una para liberar el puesto.`);sound('tap');}
 function focusTractor(selector:string,scroll=false){requestAnimationFrame(()=>{const control=document.querySelector<HTMLElement>(selector);control?.focus({preventScroll:true});if(scroll)control?.scrollIntoView({block:'nearest'});});}
 function beginTankMove(){
  if(sel===null||!tankDestinations(s,sel).length)return;
  endAim();setPlacing(null);setTankFrom(sel);setNotice('');setSellCheck(false);setMobilePanel(null);focusTractor('.ba-tank-cancel');
 }
 function cancelTankMove(){setSel(tankFrom);setTankFrom(null);setNotice('');setMobilePanel('tower');focusTractor('.ba-tank-move');}
 function finishTankMove(to:number){
  if(tankFrom===null||!moveTank(s,tankFrom,to))return;
  setTankFrom(null);setSel(to);setNotice(`Tanque trasladado al puesto ${to+1}.`);sound('build');update();
 }
 function beginTractor(){
  endAim();setSel(null);setPlacing(null);setNotice('');setSellCheck(false);setTractor({from:null,to:null});
  setMobilePanel(null);focusTractor('.ba-tractor-pad:not(:disabled)');
 }
 function cancelTractor(){setTractor(null);setMobilePanel('orders');focusTractor('.ba-tractor-open');}
 function pickTractor(i:number){
  if(!tractor)return;
  if(tractor.from===null){if(tractorDestinations(s,i).length){setTractor({from:i,to:null});focusTractor('.ba-tractor-pad.ba-tractor-dest:not(:disabled)');}return;}
  if(tractor.from===i){setTractor({from:null,to:null});focusTractor('.ba-tractor-pad:not(:disabled)');return;}
  if(tractorDestinations(s,tractor.from).includes(i)){setTractor({from:tractor.from,to:i});setMobilePanel('orders');focusTractor('.ba-tractor-confirm');}
 }
 function confirmTractor(){
  if(tractor?.from==null||tractor.to===null||!relocateTower(s,tractor.from,tractor.to))return;
  setTractor(null);sound('build');update();setMobilePanel(null);
 }
 function undoTractor(){if(undoRelocation(s)){setSel(null);setPlacing(null);setSellCheck(false);setNotice('');sound('tap');update();focusTractor('.ba-tractor-open',true);}}
 function placementReason(reason:string|null,kind:number){const count=s.towers.filter(Boolean).length;
  if(reason==='cap')return `Límite de defensas alcanzado (${count}/${towerCap(s)}). Retira una para liberar el puesto.`;
  if(reason==='range')return `Ese puesto no alcanza ningún camino con ${TOWERS[kind].name}. Prueba en otro puesto.`;
  if(reason==='banned')return `${TOWERS[kind].name} no está disponible en esta misión.`;
  if(reason==='occupied')return 'Ese puesto ya tiene una defensa.';
  if(reason==='phase')return 'Ahora no se puede construir.';
  return 'No tienes suministros suficientes.';}
 function buy(){if(sel===null||placing===null)return;if(build(s,sel,placing)){sound('build');setNotice(s.towers.filter(Boolean).length>=towerCap(s)?`Límite de defensas alcanzado (${towerCap(s)}/${towerCap(s)}). Retira una para liberar el puesto.`:'');setPlacing(null);setSel(null);update();}else{sound('error');setNotice(placementReason(placementBlocker(s,sel,placing),placing));}}
 function fire(){if(!target||aim===null)return;if(power(s,aim,target.x,target.y)){const index=aim;sound(aim===0?'comet':'pulse');endAim();setNotice('');update();requestAnimationFrame(()=>document.querySelector<HTMLElement>(`.ba-quick-power-${index}`)?.focus({preventScroll:true}));}else{sound('error');hover.current=null;setTarget(null);setNotice('El grupo salió del radio. Apunta de nuevo; no gastaste energía.');update();}}
 function collect(i:number){const before=s.supplyLevel;const gain=chooseReward(s,i);if(!gain)return;if(!transmissionFor(s))setMobilePanel(null);sound(['supplies','battery','repair','training','scrap'][i]);setNotice(i===0?`+${gain} suministros.${s.supplyLevel>before?` Subes al nivel ${s.supplyLevel}: el próximo envío trae ${rewardAmount(s,0)}.`:''}` : i===1?'Batería lista: el primer poder cuesta 18 menos.' : i===3?`Entrenamiento nivel ${s.drill}: las defensas disparan un 8% más rápido.` : i===4?'+1 Acero, +1 Cobre y +1 Latón. Los materiales no gastan suministros.' : `+${gain} de vida`);update();}
 function equipSteel(){
  if(!fitSteel(s))return;
  sound('steel');setNotice(`Blindaje instalado: absorberá los próximos ${s.shield} puntos de daño.`);update();
 }
 function equipCopper(){
  if(sel===null||!fitCopper(s,sel))return;
  sound('copper');setNotice(`${TOWERS[s.towers[sel].kind].name} en puesto ${sel+1}: +${MATERIALS.copper.range} de alcance durante esta partida.`);update();
 }
 function equipBrass(){
  if(sel===null||!fitBrass(s,sel))return;
  sound('brass');setNotice(`${TOWERS[s.towers[sel].kind].name} en puesto ${sel+1}: +15% de daño básico durante esta partida.`);update();
 }
 function focusBattleAction(name:string){requestAnimationFrame(()=>document.querySelector<HTMLElement>(`.ba-battle-${name}`)?.focus({preventScroll:true}));}
 function beginBeacon(){
  if(!enabled||s.phase!=='wave'||s.radioUsed||!used)return;
  endAim();setSel(null);setPlacing(null);setRadioAim(true);setNotice('');setMobilePanel(null);
  requestAnimationFrame(()=>document.querySelector<HTMLElement>('.ba-radio-aim .ba-slot:not(:disabled)')?.focus());
 }
 function cancelBeacon(){endAim();setNotice('');focusBattleAction('beacon');}
 function beam(i:number){if(!activateRadio(s,i))return;setRadioAim(false);sound('beacon');setNotice('¡Baliza activa! Las defensas dentro del círculo disparan más rápido.');setSel(null);update();focusBattleAction('beacon');}
 function useHeroAbility(){if(!enabled||!heroAbility(s))return;sound(s.hero?.id==='remache'?'demolition':s.hero?.id==='aguja'?'pulse':'hero');setNotice(`Habilidad de ${heroSpec(s.hero).name} activada.`);update();setMobilePanel(null);focusBattleAction('hero');}

 function movePatrol(lane:number){if(screen!=='play'||!sendHero(s,lane))return;endAim();setNotice('');setSel(null);setPlacing(null);setSellCheck(false);sound('hero');update();}
 function answerTransmission(i:number){const opt=chooseTransmission(s,i);if(!opt)return;if(!s.reward)setMobilePanel(null);sound('beacon');setNotice(`Transmisión respondida: ${opt.label}. ${opt.note}`);update();}
 function beginHeroMove(){
  if(screen!=='play'||tractor||isMovingTank||!s.hero?.id)return;
  if(heroAim){finishHeroAim();return;}
  endAim();setSel(null);setPlacing(null);setHeroAim(true);setNotice('');sound('tap');
  requestAnimationFrame(()=>camera.scene.current?.focus({preventScroll:true}));
 }
 function finishHeroAim(message=''){
  endAim();setNotice(message);requestAnimationFrame(()=>document.querySelector<HTMLElement>('.ba-quick-hero')?.focus({preventScroll:true}));
 }
 function orderHero(q:{x:number;y:number}){
  if(!moveHero(s,q.x,q.y)){setNotice('Elige un punto distinto al actual.');return;}
  setNotice(`${heroSpec(s.hero).name} va al punto marcado.`);sound('hero');update();
 }
 function launch(confirmed=false){if(s.phase!=='prep'||s.reward||isMovingTank)return;if(transmissionFor(s)){sound('error');setNotice('Hay una transmisión de radio esperando respuesta. Elige una opción para continuar.');return;}if(!s.towers.some(Boolean)&&s.wave===1){sound('error');setNotice('Construye al menos una defensa antes de empezar.');return;}if(!confirmed&&bossArrival(s).length){setBoss(true);endAim();sound('boss');requestAnimationFrame(()=>document.querySelector<HTMLElement>('.ba-boss-start')?.focus({preventScroll:true}));return;}if(start(s)){setFocusLane(null);setBoss(false);setSel(null);setPlacing(null);endAim();setNotice('');sound(confirmed?'wave':waveLaunchCue(s));update();landPlay();}}
 function doUpgrade(b:number){if(sel!==null&&upgrade(s,sel,b)){sound('upgrade');setNotice(tacticSpec(s.towers[sel])?'Mejora aplicada. Ya puedes usar su maniobra en combate.':'Mejora aplicada.');update();}else {sound('error');setNotice('No hay suministros para esta mejora.');}}
 function useTactic(i:number){
  if(screen!=='play'||boss||aim!==null||radioAim||heroAim)return;
  const tower=s.towers[i],spec=tacticSpec(tower);if(!spec)return;
  const count=activateTactic(s,i);if(!count)return;
  sound(['tacticGuard','tacticMortar','tacticTesla'][tower.kind]);setNotice(`${spec.name} · ${count} ${count===1?'enemigo afectado':'enemigos afectados'}.`);update();
 }
 function useMapDevice(i:number){
  if(screen!=='play'||boss||aim!==null||radioAim||heroAim)return;
  const n=activateDevice(s,i);if(!n)return;
  const d=mapDevices(s)[i];sound(d.kind==='hold'?'barrier':'demolition');setNotice(`${d.name}: ${n} ${n===1?'enemigo':'enemigos'} ${d.kind==='hold'?(n===1?'detenido':'detenidos'):(n===1?'alcanzado':'alcanzados')}.`);update();
 }
 function doSell(){if(sel===null)return;if(!sellCheck&&!canUndoTower(s,t)){setSellCheck(true);setNotice('Pulsa otra vez si quieres retirar la defensa.');return;}if(sell(s,sel)){sound('sell');setNotice(canUndoTower(s,t)?'Construcción deshecha. Recuperaste todos los suministros invertidos'+(t?.copper?' y la bobina.':'.'):'Defensa retirada.');setSellCheck(false);setSel(null);setMobilePanel(null);setMobilePanel(null);update();}}
 function point(e:React.MouseEvent<HTMLDivElement>){const r=board.current!.getBoundingClientRect();return {x:worldLeft+clamp((e.clientX-r.left)*W/r.width,0,W),y:clamp((e.clientY-r.top)*H/r.height,0,H)};}
 const transmission=transmissionFor(s);
 const [waveName,groundHint]=waveFor(s);const left=s.phase==='wave'?s.queue.length-s.cue+s.enemies.length:0;const used=s.towers.filter(Boolean).length;const lanes=forecast(s);const activeStats=t?combatStats(s,t,sel):null;const selectedRange=activeStats?.range??(placing===null?null:baseRange(s,placing));const footprint=sel!==null&&selectedRange!==null?laneCoverage(s,sel,selectedRange):null;const activeLanes=lanes.map((lane,i)=>lane.some(Boolean)?i:-1).filter(i=>i>=0);const coverage=!footprint||!!t||footprint.some(Boolean);const num=aim===null||!target?0:targets(s,aim,target.x,target.y);const comboNum=aim===0&&target?comboTargets(s,target.x,target.y):0;const chain=s.combo&&s.phase==='wave'&&s.last<s.combo.until?s.combo.hits:0;const proposal=sel!==null&&!t&&placing!==null&&selectedRange!==null?placementPreview(s,sel,placing,selectedRange,lanes):null;const upcoming=coverage&&(s.phase!=='prep'||!proposal||proposal.upcoming);const capped=used>=towerCap(s);const blocker=sel!==null&&placing!==null?placementBlocker(s,sel,placing):null;
 const plan=s.relay||s.special||s.contract?null:MAP_PLANS[map];
 const flankIntel=s.phase==='prep'?flankBrief(s):null;
 const oasisChoice=map===2&&mapDevices(s).length===2;
 function inspectLane(i:number){setFocusLane(focusLane===i?null:i);camera.reset();setMobilePanel(null);}
 const assaultThreats=s.phase==='prep'?[ESCUDERO,CENTELLA].filter(type=>lanes.some(l=>l[type])):[];
 const hint=lanes.some(l=>l[5]>0)?`${groundHint} Avispas: usa Guardia o Tesla.`:groundHint;
 const statusText=recordStorageText(recordStatus,recordStatus.status==='saved'&&records!==storedRecords);
 const hasInfo=screen==='rules'||info,paused=screen==='pause',modalOpen=hasInfo||paused||boss||intro!==null||checkpointDialog!==null;
 const soundNote=modalOpen?'':saved.status==='memory'?'El ajuste de sonido solo se aplica a esta sesión.':!volume?'':soundStatus==='unavailable'?'Este navegador no pudo iniciar el sonido.':soundStatus==='waiting'?'El sonido se activa al tocar un control.':'';
 // Assign the native property; the hosted React version drops boolean `inert` props.
 useEffect(()=>{
  for(const region of [headRef.current,consoleRef.current,mapControlRef.current])if(region)region.inert=modalOpen;
 },[modalOpen]);
 function openHelp(opener:HTMLElement){
  helpOpener.current=opener;
  if(paused)setInfo(true);else setScreen('rules');
 }
 function closeHelp(){helpExit.current=true;setInfo(false);if(screen==='rules')setScreen('cover');}
 useEffect(()=>{
  if(checkpointDialog){modalRef.current?.querySelector<HTMLElement>('.ba-checkpoint-cancel')?.focus();return;}
  if(checkpointReturnFocus.current){checkpointReturnFocus.current=false;(document.querySelector<HTMLElement>(paused?'.ba-checkpoint-save':'.ba-checkpoint-delete')??document.getElementById('ba-selector-title'))?.focus();return;}
  if(hasInfo){modalRef.current?.querySelector<HTMLElement>('.ba-close')?.focus();return;}
  if(helpExit.current){
   helpExit.current=false;
   const opener=helpOpener.current;
   if(paused)modalRef.current?.querySelector<HTMLElement>('.ba-pause-help')?.focus();
   else if(opener?.isConnected)opener.focus();else document.querySelector<HTMLElement>('.ba-field-tabs .ba-help-pause')?.focus();
  }else if(paused&&leaveCheck){modalRef.current?.querySelector<HTMLElement>('.ba-leave-stay')?.focus();}
  else if(paused&&leaveExit.current){
   leaveExit.current=false;
   modalRef.current?.querySelector<HTMLElement>('.ba-leave-exit')?.focus();
  }else if(paused){modalRef.current?.querySelector<HTMLElement>(focusSelector)?.focus();}
  else if(pauseExit.current){
   pauseExit.current=false;
   const opener=pauseOpener.current;
   if(opener?.isConnected)opener.focus();else document.querySelector<HTMLElement>('.ba-help-pause')?.focus();
  }
 },[hasInfo,paused,leaveCheck,checkpointDialog]);
 const bearing=radioAim?'Elige una defensa. El número indica cuántas acelera. · ½×':aim!==null?(target?(num?(comboNum?`Combo listo: ${comboNum} ${comboNum===1?'congelado':'congelados'} recibirá${comboNum===1?'':'n'} más daño.`:`${num} ${num===1?'blanco':'blancos'} en el radio · confirma el lanzamiento.`):'Sin blancos en el radio. Apunta a la columna.'): 'El tiempo va a la mitad al apuntar. Toca un grupo.'):sel!==null&&!t?(!coverage?'Esta defensa no alcanza el camino desde aquí. Elige otro puesto.':!upcoming?'Sin blancos en esta oleada. Puedes reservarlo para otro carril.':'Puesto seleccionado. Elige una carta o confirma.'):s.phase==='prep'?(!special&&map<3&&s.wave===1&&used<2?(used===0?'Elige Guardia y toca el puesto dorado. Confirma y pon otra defensa con tus suministros.':map===2?'La segunda oleada también entra por el atajo. Cúbrelo con el siguiente puesto dorado.':'Pon otra defensa si quieres. El siguiente puesto dorado cubre una curva.'):hint):s.reserve?'Batería activa: este primer poder cuesta 18 menos.':s.wave===2&&powersAllowed(s)&&!s.used.some(Boolean)?'Prueba Pulso y luego Cometa sobre el mismo grupo para hacer más daño.':'Usa la carga de maniobra cuando tengas a tiro el grupo que más te preocupe.';
 const tactics=tacticSpec(t);
 const maneuverSlots=s.towers.flatMap((tower,i)=>{const spec=tacticSpec(tower);return spec?[{i,spec,count:tacticTargets(s,i)}]:[];});
 const maneuverByPad=new Map(maneuverSlots.map(entry=>[entry.i,entry] as const));
 const devices=mapDevices(s);
 const localCounts=devices.map((_,i)=>deviceTargets(s,i));
 const deviceFeedback=notice&&devices.some(d=>notice.startsWith(d.name+':'))?notice:'';
 const tacticalCount=sel===null?0: maneuverByPad.get(sel)?.count??0;
 const tacticStatus=s.phase!=='wave'?'Se usa en combate':s.tacticUsed?'Carga gastada hasta la próxima oleada':tacticalCount?`${tacticalCount} ${tacticalCount===1?'enemigo':'enemigos'} a tiro`:'Sin blancos a tiro';
 const h=s.hero,hs=heroSpec(h),heroLane=['izquierda','derecha'];
 const quickManeuver=maneuverSlots.find(m=>m.i===sel&&m.count>0)??maneuverSlots.find(m=>m.count>0);
 const quickHeroReady=heroAbilityReady(s);
 const heroHint=!h?.id?'Sin héroe':h.level<2?'Nivel 2':h.target?'En camino':h.abilityCool>0?`${Math.ceil(h.abilityCool)} s`:quickHeroReady?'Lista':'Sin blancos';
 const beaconHint=s.radioUsed?'Gastada':used?'Elige defensa':'Sin defensas';
 const maneuverHint=s.tacticUsed?'Gastada':quickManeuver?`Puesto ${quickManeuver.i+1} · ${quickManeuver.count} a tiro`:maneuverSlots.length?'Sin blancos':'Mejora una defensa';
 const patrolStatus=h?(h.target?'En movimiento':h.to!==null?`En camino: ${heroLane[h.to]}`:h.lane===null?'En posición':`En ${heroLane[h.lane]}`):'';
 const bossPaths=boss?bossArrival(s):[],bossCount=bossPaths.reduce((n,p)=>n+p.count,0);
 function closeField(){setFieldPanel(null);requestAnimationFrame(()=>document.querySelector<HTMLElement>(`.ba-field-tabs button:nth-child(${fieldPanel==='heroes'?1:fieldPanel==='book'?2:3})`)?.focus({preventScroll:true}));}
 function closeUpgrades(){setUpgradesOpen(false);requestAnimationFrame(()=>document.querySelector<HTMLElement>('.ba-upgrades-tab')?.focus());}
 function openField(panel:typeof fieldPanel){setUpgradesOpen(false);setFieldPanel(panel);sound('tap');}
 const saveCopy=(status:{status:string;ready:boolean},what:string)=>!status.ready?'Cargando…':status.status==='saved'?`${what} en este navegador.`:status.status==='saving'?'Guardando…':`${what} solo para esta sesión.`;
 const expandedResult=largeMap&&!hasFork;
 const nextCampaignResult=screen==='won'&&scored&&!contract&&!free&&progress.next!==null&&<button type="button" className="ba-btn ba-gold ba-result-next" onClick={()=>backToMenu(progress.next!)}>Siguiente: {MAPS[progress.next].name}</button>;
 const retryResult=<button type="button" className={screen==='lost'&&!s.practice?'ba-btn ba-gold':'ba-btn'} onClick={()=>fieldMission?launchSpecial(map):s.relay?launchRelay():launchMap(map,currentVariant,true)}>{s.practice?'Reintentar misión':'Reintentar'}</button>;
 const returnResult=<button type="button" className="ba-btn" onClick={()=>backToMenu()}>{fieldMission?'Misiones especiales':'Volver a la ficha'}</button>;
 const practiceResult=(s.practice||!s.objective&&screen==='lost'&&prepSnapshot.current?.wave===s.wave)&&<button type="button" className="ba-btn ba-practice" onClick={enterPractice}>{s.practice?'Volver a practicar':'Practicar esta oleada'}</button>;
 const moveTargets=tankFrom!==null?tankDestinations(s,tankFrom):tractor?.from!=null?tractorDestinations(s,tractor.from):[];
 const tractorSources=s.reward&&tractor?.from==null?s.towers.map((_,i)=>tractorDestinations(s,i).length>0):[];
 const tractorTower=tractor?.from==null?null:s.towers[tractor.from];
 const fromCoverage=tractor?.from!=null&&tractorRange!==null?laneCoverage(s,tractor.from,tractorRange):null;
 const toCoverage=tractor?.to!=null&&tractorRange!==null?laneCoverage(s,tractor.to,tractorRange):null;
 const undoBlock=s.relocation?relocationUndoBlock(s):null;
 const placement=enabled&&aim===null&&!radioAim&&sel!==null&&!t&&placing!==null&&footprint;
 function pause(activate=false){
  setLeaveCheck(false);setCheckpointNote('');
  if(enabled){pauseOpener.current=document.activeElement as HTMLElement|null;setScreen('pause');audio.current?.silence();}
  else {pauseExit.current=true;setScreen('play');if(volume&&activate)void radio().enable();}
 }
 function launchMap(i:number,v:typeof currentVariant,skipIntro=false){
  if(!v||!heroSave.ready||replayLock(i,v,progress,free))return;
  const [vHard,vSpecial,vContract,vSiege]=v.args;
  reset(i,Boolean(vHard),true,Boolean(vSpecial),typeof vContract==='string'?vContract:null,Boolean(vSiege),v.id==='Casual');
  const introData=skipIntro?null:introFor(i,v);
  if(introData){setIntro({...introData,index:0});requestAnimationFrame(()=>document.querySelector<HTMLElement>('.ba-intro-next')?.focus({preventScroll:true}));}
  else landPlay();
 }
 function closeIntro(){if(!intro)return;setIntro(null);sound('tap');update();landPlay();}
 const panelText=intro?intro.panels[intro.index].text:'';
 // Las letras aparecen una a una, como escritas a mano; un toque completa el texto.
 useEffect(()=>{setTyped(0);},[panelText]);
 useEffect(()=>{
  if(!intro||typed>=panelText.length)return;
  if(calm)return;
  const t=setTimeout(()=>{setTyped(v=>Math.min(panelText.length,v+1));if(typed%4===3&&volume)radio().scratch();},22);
  return ()=>clearTimeout(t);
 },[intro,typed,panelText,volume,calm]);
 const showEpilogue=screen==='won'&&scored&&!s.contract&&!siege&&!special&&map===CAMPAIGN_EPILOGUE.map;
 useEffect(()=>{if(showEpilogue)setTypedEp(0);},[showEpilogue]);
 useEffect(()=>{
  if(!showEpilogue||typedEp>=CAMPAIGN_EPILOGUE.text.length)return;
  if(calm)return;
  const t=setTimeout(()=>{setTypedEp(v=>Math.min(CAMPAIGN_EPILOGUE.text.length,v+1));if(typedEp%4===3&&volume)radio().scratch();},22);
  return ()=>clearTimeout(t);
 },[showEpilogue,typedEp,volume,calm]);
 function nextIntro(){
  if(!intro)return;
  if(!calm&&typed<panelText.length){setTyped(panelText.length);sound('tap');return;}
  sound('tap');
  if(intro.index<intro.panels.length-1){setIntro({...intro,index:intro.index+1});requestAnimationFrame(()=>document.querySelector<HTMLElement>('.ba-intro-next')?.focus({preventScroll:true}));}
  else closeIntro();
 }
 function focusSelectorTitle(){requestAnimationFrame(()=>{const heading=document.getElementById('ba-selector-title');heading?.focus({preventScroll:true});document.querySelector('.ba-head')?.scrollIntoView({block:'start'});});}
 function openMap(i:number,variantId?:string){setChosen(i);if(variantId){requestAnimationFrame(()=>{const variant=document.getElementById(`ba-variant-${variantId}`);variant?.focus({preventScroll:true});variant?.scrollIntoView({block:'center'});});}else focusSelectorTitle();}
 function closeMap(){setChosen(null);focusSelectorTitle();}
 function openSpecials(){setSpecials(true);setChosen(null);focusSelectorTitle();}
 function switchMode(next:boolean){setSpecials(false);setFree(next);setChosen(null);focusSelectorTitle();}
 function askLeave(){leaveExit.current=false;setLeaveCheck(true);}
 function closeLeaveCheck(){leaveExit.current=true;setLeaveCheck(false);}
 function writeCheckpoint(prior:string|null,next:string|null){
  let result='unavailable';
  try{result=changeCheckpoint(window.localStorage,prior,next);}catch{}
  const latest=getCheckpoint();if(latest.state!=='unavailable')setCheckpoint(latest);
  return result;
 }
 function finishCheckpoint(){
  const raw=continuedCheckpoint.current;if(raw===null)return;
  continuedCheckpoint.current=null;
  let result='unavailable';
  try{result=finishStoredCheckpoint(window.localStorage,raw);}catch{}
  setFinishedCheckpoint(result==='unavailable'?raw:null);
  const latest=getCheckpoint();if(latest.state!=='unavailable')setCheckpoint(latest);
 }
 function retryCheckpointCleanup(prior:string){
  const result=writeCheckpoint(prior,null);
  if(result==='saved'){setFinishedCheckpoint(null);setCheckpointNote('Guardado borrado.');focusSelectorTitle();}
  else if(result==='changed'){setFinishedCheckpoint(null);setCheckpointNote(checkpointConflict);focusSelectorTitle();}
  else setCheckpointNote('No se pudo borrar el guardado. Puedes volver a intentarlo.');
 }
 function saveAndExit(prior?:string){
  const latest=getCheckpoint();
  if(latest.state==='unavailable'){setCheckpointNote('No se pudo acceder al guardado. La partida sigue en pausa.');return;}
  if(prior===undefined&&latest.raw!==null&&latest.raw!==continuedCheckpoint.current){setCheckpoint(latest);setCheckpointDialog({kind:'replace',prior:latest.raw,description:latest.state==='ready'?`${latest.name}, oleada ${latest.run.wave} de ${latest.total}, se sustituirá por esta partida.`:'El guardado que no se puede leer se sustituirá por esta partida.'});return;}
  const raw=encodeCheckpoint(model.current,{free,speed});
  if(raw===null){setCheckpointDialog(null);setCheckpointNote('No se pudo guardar esta partida. Sigue en pausa y puedes reanudarla.');return;}
  const result=writeCheckpoint(prior??latest.raw,raw);
  setCheckpointDialog(null);
  if(result!=='saved'){if(prior!==undefined)checkpointReturnFocus.current=true;setCheckpointNote(result==='changed'?checkpointConflict:'No se pudo guardar. La partida sigue en pausa.');return;}
  audio.current?.silence();reset(0,false,false,false);setSpecials(false);setFree(false);setChosen(null);
  setCheckpointNote('Partida guardada en este navegador.');
  requestAnimationFrame(()=>document.querySelector<HTMLElement>('.ba-checkpoint-continue')?.focus());
 }
 function continueRun(){
  const latest=getCheckpoint();setCheckpoint(latest);
  if(latest.state!=='ready'||latest.raw!==checkpoint.raw||latest.raw===finishedCheckpoint){setCheckpointNote('El guardado cambió. Comprueba la partida antes de continuar.');return;}
  const run=latest.run;setSpecials(false);setFree(latest.free);setChosen(run.map);
  practiceSeed.current=null;prepSnapshot.current=structuredClone(run);
  putRun(run,true);continuedCheckpoint.current=latest.raw;setSpeed(latest.speed);landPlay();
 }
 function askDeleteCheckpoint(){
  const latest=getCheckpoint();setCheckpoint(latest);
  if(typeof latest.raw!=='string'||latest.raw!==checkpoint.raw){setCheckpointNote('El guardado cambió. Comprueba la partida antes de borrarla.');return;}
  setCheckpointDialog({kind:'delete',prior:latest.raw});
 }
 function cancelCheckpointDialog(){checkpointReturnFocus.current=true;setCheckpointDialog(null);}
 function deleteCheckpoint(prior:string){
  const result=writeCheckpoint(prior,null);setCheckpointDialog(null);
  setCheckpointNote(result==='saved'?'Partida guardada borrada.':result==='changed'?'El guardado cambió. No se ha borrado.':'No se pudo borrar la partida guardada.');
  if(result==='saved')focusSelectorTitle();else checkpointReturnFocus.current=true;
 }
 function backToMenu(i=map){if(specialMission(i)){reset(0,false,false,false);openSpecials();}else{reset(i,false,false,false);openMap(i);}}
 return <main className="standalone-frame"><div className={`ba-wrap ba-mobile-preview${inGame?' ba-mobile-playing':''}`} data-map={inGame?map:undefined}><span ref={landingRef} className="ba-landing-anchor" aria-hidden="true"/><section className={`ba-game${inGame?' ba-live':''}${largeMap&&inGame?' ba-large-map':''}${largeMap&&enabled&&s.phase==='prep'?' ba-large-prep':''}`} aria-label="Steel Bastion" onClickCapture={activateAudio} onKeyDown={e=>{if(e.key==='Escape'){if(checkpointDialog){cancelCheckpointDialog();}else if(boss){setBoss(false);requestAnimationFrame(()=>document.querySelector<HTMLElement>('.ba-launch')?.focus({preventScroll:true}));}else if(intro){closeIntro();}else if(hasInfo){closeHelp();}else if(paused&&leaveCheck){closeLeaveCheck();}else if(paused){pause(e.nativeEvent.isTrusted);}else if(aim!==null||radioAim||heroAim){if(heroAim)finishHeroAim();else if(radioAim)cancelBeacon();else{endAim();setNotice('');}}else if(tractor){cancelTractor();}else if(isMovingTank){cancelTankMove();}else if(sel!==null){setSel(null);setNotice('');setSellCheck(false);}else if(enabled)pause();}}}>
  <header className="ba-head" ref={headRef}><div className="ba-brand"><div className="ba-shield"><Icon name="crest"/></div><div><span>{inGame?mode:'DEFENSA DE DIORAMA'}</span><h1>{inGame?MAPS[map].name:'Steel Bastion'}</h1></div></div><div className="ba-top"><LanguageSelector/><button type="button" className="ba-round ba-sound-toggle" aria-describedby={soundNote?'ba-sound-note':undefined} aria-label={volume?'Silenciar':'Activar sonido'} disabled={!saved.ready} aria-pressed={volume} onClick={toggleSound}><Icon name={volume?'sound':'mute'}/></button><button type="button" className="ba-round ba-help-pause" hidden={!inGame} aria-label={inGame?'Pausar':'Cómo jugar'} disabled={inGame&&(screen!=='play'||boss)} onClick={e=>inGame?pause():openHelp(e.currentTarget)}><Icon name={inGame?'pause':'book'}/></button></div></header>
  {soundNote&&<p className="ba-sound-note" id="ba-sound-note" role="status">{soundNote}</p>}
  {screen==='cover'&&fieldPanel&&<FieldPanels kind={fieldPanel} close={closeField} selected={chosenHero} select={id=>{setHeroPick(id);sound('tap');}} ready={heroSave.ready} awards={availableAwards} saveMessage={fieldPanel==='awards'?saveCopy(awardSave,'Logros guardados'):saveCopy(heroSave,'Héroe elegido')}/>}

  {screen==='cover'&&!fieldPanel&&<div inert={checkpointDialog!==null}>
   {(finishedSlot||checkpoint.state==='ready'||checkpoint.state==='invalid')&&<section className="ba-checkpoint-card" aria-label="Partida guardada">
    {finishedSlot?<><p role="status">{cleanupWarning}</p>{typeof checkpoint.raw==='string'&&<button type="button" className="ba-btn ba-checkpoint-retry" onClick={()=>retryCheckpointCleanup(checkpoint.raw!)}>Reintentar borrado</button>}</>:checkpoint.state==='ready'?<><strong>{checkpoint.name} · {checkpoint.label}</strong><p>Preparación · oleada {checkpoint.run.wave} de {checkpoint.total}</p><p>Solo en este navegador. No se incluye al trasladar progreso.</p><button type="button" className="ba-btn ba-gold ba-checkpoint-continue" onClick={continueRun}>Continuar partida</button></>:<p>No se puede leer la partida guardada en esta versión. Tus medallas y mejoras no cambian.</p>}
    {!finishedSlot&&<button type="button" className="ba-btn ba-checkpoint-delete" onClick={askDeleteCheckpoint}>Borrar guardado</button>}
   </section>}
   {checkpointNote&&<p className="ba-checkpoint-note" role="status">{checkpointNote}</p>}
  </div>}
  {checkpointDialog?.kind==='delete'&&<div className="ba-overlay ba-checkpoint-screen" role="dialog" aria-modal="true" aria-labelledby="ba-delete-checkpoint" aria-describedby="ba-delete-checkpoint-note" ref={modalRef} onKeyDown={trapTab}><div className="ba-modal"><h2 id="ba-delete-checkpoint">¿Borrar el guardado?</h2><p id="ba-delete-checkpoint-note">Solo se borrará la partida guardada. Tus medallas y mejoras se conservan.</p><button type="button" className="ba-btn ba-gold ba-checkpoint-cancel" onClick={cancelCheckpointDialog}>Conservar guardado</button><button type="button" className="ba-btn ba-sell" onClick={()=>deleteCheckpoint(checkpointDialog.prior)}>Borrar la partida guardada</button></div></div>}
  {screen==='cover'&&!fieldPanel&&<div className="ba-checkpoint-selector" inert={checkpointDialog!==null}><CampaignSelector free={free} specials={specials} openSpecials={openSpecials} switchMode={switchMode} chosen={chosen} openFreeMap={i=>{setFree(true);openMap(i);}} openMap={openMap} closeMap={closeMap} launch={launchMap} ready={heroSave.ready} progress={progress} records={records} storage={statusText} relay={{best:bestRelay,launch:launchRelay}} launchSpecial={launchSpecial} upgrades={{free:freePoints,open:()=>setUpgradesOpen(true)}}/></div>}
  {screen==='cover'&&!fieldPanel&&<div inert={checkpointDialog!==null}>
  <div className="ba-field-tabs" role="group" aria-label="Archivo del bastión"><button className="ba-btn" type="button" onClick={()=>openField('heroes')}>Héroes <small>{heroSpec({id:chosenHero}).name}</small></button><button className="ba-btn" type="button" onClick={()=>openField('book')}>Enciclopedia</button><button className="ba-btn" type="button" onClick={()=>openField('awards')}>Logros <small>{availableAwards.length}/{ACHIEVEMENTS.length}</small></button><button className="ba-btn ba-help-pause" type="button" onClick={e=>openHelp(e.currentTarget)}>Cómo jugar</button></div></div>}
  {screen==='cover'&&!fieldPanel&&<div inert={checkpointDialog!==null}><SaveTransfer onImport={importProgress} current={{hero:chosenHero,sound:volume,records,relay:bestRelay,awards:availableAwards,upgrades:meta}} ready={heroSave.ready&&saved.ready&&recordStatus.ready&&relayStatus.ready&&awardSave.ready&&metaStatus.ready}/></div> }
  {screen==='cover'&&upgradesOpen&&<Upgrades meta={meta} points={points} medals={[medalCount,medalTotal]} onBuy={buyUpgrade} onUndo={undoUpgrade} onReset={resetUpgrades} onClose={closeUpgrades} storage={upgradesStorage}/>}
  <div className="ba-hud" hidden={!inGame} tabIndex={-1} aria-label={`Preparación: ${MAPS[map].name} · ${mode}`}><div className="ba-stat ba-life" aria-label={`Base: ${s.hp} de ${s.maxHP}. Blindaje: ${s.shield} puntos de daño.`}><Icon name="heart"/><div><small>BASTIÓN</small><strong>{s.hp}<em>/{s.maxHP}</em></strong>{s.shield>0&&<span className="ba-hud-armor" title={`${s.shield} puntos de blindaje`} aria-hidden="true"><Icon name="crest"/>{s.shield}</span>}</div></div><div className="ba-stat ba-money" aria-label={`Suministros: ${s.cash}. Nivel de envíos ${s.supplyLevel} de ${SUPPLY_MAX}.`}><SupplyCrate/><div><small>SUMINISTROS</small><strong>{s.cash}{inGame&&<em className="ba-supply-tier">Nv. {s.supplyLevel}</em>}</strong></div></div><div className="ba-stat ba-energy" aria-label={`Energía: ${Math.floor(s.energy)}`}><Icon name="bolt"/><div><small>ENERGÍA</small><strong>{Math.floor(s.energy)}<em>/100</em></strong></div><div className="ba-meter"><i style={{width:`${s.energy}%`}}/></div></div></div>
  {inGame&&<div className="ba-mobile-wave" tabIndex={-1} aria-label="Control de oleada">
   <div className="ba-mobile-wave-name"><small>{s.phase==='prep'?'PREPARACIÓN':s.phase==='wave'?'EN COMBATE':'RESULTADO'} · {s.wave}/{cap}{s.phase==='wave'&&` · ${left} restantes`}{towerCap(s)<profile.pads.length&&` · Defensas ${used}/${towerCap(s)}`}</small><strong>{waveName}</strong>{enabled&&s.phase==='prep'&&!s.reward&&s.wave>=2&&s.wave<cap&&logisticsTrial(s)&&!s.practice&&<small className="ba-logistics-forecast">Reserva posible +{reserveBonus(s.cash)}</small>}</div>
   {enabled&&(s.phase==='prep'?!isMovingTank&&(s.reward&&!tractor||transmission)?<button type="button" className="ba-btn ba-gold" onClick={()=>setMobilePanel('orders')}>{s.reward?'Refuerzo':'Radio'}</button>:!tractor&&!isMovingTank&&<button type="button" className="ba-btn ba-gold ba-launch" onClick={()=>launch()}>{s.objective?'Empezar misión':'Empezar oleada'} <Icon name="play"/></button>:null)}
  </div>}
  <div className="ba-battle-layout" hidden={!inGame}>
  <div className="ba-arena-stack">
  {enabled&&s.objective&&<SpecialObjective run={s} onUse={i=>{if(useObjective(s,i)){sound('tap');update();}}}/>}
  {enabled&&s.convoy&&<div className="ba-convoy-strip" role="group" aria-label="Convoy Esperanza: estado y ruta del cruce">
   <div className="ba-convoy-trucks"><small>CONVOY</small><span aria-label={`${s.convoy.arrived} camiones llegados, ${s.convoy.destroyed} perdidos, ${s.convoy.trucks.length} en ruta`}>{[0,1,2].map(n=>{const rolling=s.convoy.trucks.some(t=>t.n===n);const state=s.convoy.outcomes[n]??(rolling?'run':'wait');return <i key={n} className={`ba-truck-${state}`}>{state==='ok'?'✓':state==='lost'?'✗':state==='run'?'▸':'·'}</i>;})}</span></div>
   <div className="ba-convoy-route">{CONVOY_ROUTE_NAMES.map((name,i)=><button key={name} type="button" className="ba-btn ba-road-choice" aria-pressed={s.convoy.route===i} aria-label={`Ruta del cruce: ${name}. ${CONVOY_ROUTE_NOTES[i]}`} onClick={()=>{if(chooseConvoyRoute(s,i)){sound('tap');setNotice(i===0?'Ruta marcada: atajo del barranco. Corto, pero sin puestos de defensa.':'Ruta marcada: rodeo del cauce. Más largo, pero pasa junto a tus torres.');update();}}}><strong>{name}</strong><small>{CONVOY_ROUTE_NOTES[i]}</small></button>)}</div>
  </div>}
  {enabled&&assaultThreats.length>0&&<div className="ba-threat-strip" aria-label="Amenazas especiales de la próxima oleada">{assaultThreats.map(type=><button key={type} type="button" className="ba-btn" onClick={()=>{const i=lanes.findIndex(l=>l[type]);if(i>=0)inspectLane(i);}}>{EN[type].name}<span aria-hidden="true"> {type===ESCUDERO?'· Escudo':'· Acelerón'}</span></button>)}</div>}
  {enabled&&flankIntel&&<p className="ba-flank-hint"><b>Orden de llegada:</b> {flankIntel} {logisticsTrial(s)&&lanes.some(l=>l[1]>0)&&<span className="ba-logistics-scout-tip"><b>»</b> Exploradores: dos flechas avisan del acelerón.</span>}</p>}
  {enabled&&oasisChoice&&s.phase==='prep'&&<p className="ba-oasis-hint">Terreno · Válvula o Carga del atajo. Podrás usar una por oleada.</p>}
  {enabled&&oasisChoice&&s.phase==='wave'&&aim===null&&!radioAim&&!heroAim&&<div className="ba-oasis-actions" role="group" aria-label="Mecanismos de Oasis">{devices.map((d,i)=><button key={d.name} type="button" className={`ba-btn${localCounts[i]?' ba-gold':''}`} onClick={()=>useMapDevice(i)} disabled={!localCounts[i]}><b>{d.name}</b><small>{s.deviceUsed!==null?s.deviceUsed===i?'Usada':'Sin carga':localCounts[i]?`${localCounts[i]} a tiro`:d.kind==='hold'?'Frena tierra':'Daña tierra'}</small></button>)}</div>}
  <div className="ba-rim" data-ba-wide={worldLeft!==0?'flanks':profile.width?'true':undefined} style={{'--ba-board-width':W,'--ba-board-height':H} as React.CSSProperties} hidden={screen==='cover'}><div className="ba-sector-view" ref={camera.view} {...(enabled?camera.gestures:{})}><div ref={camera.scene} className={`ba-board${heroAim?' ba-hero-aim':''}${radioAim?' ba-radio-aim':''}`} tabIndex={aim!==null||heroAim?0:undefined} aria-describedby={heroAim?'ba-hero-instruction':undefined} aria-label={heroAim?'Destino del héroe: usa las flechas y pulsa Intro, o toca el tablero':aim!==null?'Objetivo del poder: usa las flechas para apuntar o toca el tablero':undefined} onKeyDown={e=>{if(heroAim){
   if(e.key==='Enter'||e.key===' '){e.preventDefault();if(heroPoint)orderHero(heroPoint);return;}
   if(e.key.startsWith('Arrow')){e.preventDefault();const [x,y]=heroPosition(h)??[worldLeft+W/2,H/2],q=heroPoint??{x,y};const k=e.key.slice(5);setHeroPoint({x:clamp(q.x+(k==='Right'?32:k==='Left'?-32:0),worldLeft+14,worldLeft+W-14),y:clamp(q.y+(k==='Down'?32:k==='Up'?-32:0),35,H-72)});}return;
  }if(aim===null||!e.key.startsWith('Arrow'))return;e.preventDefault();setNotice('');const q=target??{x:worldLeft+W/2,y:H/2},k=e.key.slice(5);setTarget({x:clamp(q.x+(k==='Right'?24:k==='Left'?-24:0),worldLeft,worldLeft+W),y:clamp(q.y+(k==='Down'?24:k==='Up'?-24:0),0,H)});}} onPointerMove={e=>{if(e.pointerType==='mouse')hover.current=point(e);}} onPointerLeave={()=>{hover.current=null;}} onClick={e=>{if(!enabled||e.target!==board.current)return;if(heroAim)orderHero(point(e));else if(aim!==null){setNotice('');setTarget(point(e));sound('tap');}}}>
   <canvas ref={board} className="ba-world" aria-label={`Tablero: ${MAPS[map].name}. Las tropas rojas avanzan hasta el bastión azul.`} role="img"/>
   {heroAim&&heroPoint&&<span className="ba-hero-destination" aria-hidden="true" style={{left:`${(heroPoint.x-worldLeft)/W*100}%`,top:`${heroPoint.y/H*100}%`}}>✦</span>}
   {enabled&&!heroAim&&aim===null&&profile.pads.map(([x,y],i)=><button type="button" key={i} aria-label={`Puesto ${i+1}${s.towers[i]?`: ${TOWERS[s.towers[i].kind].name}`:capped?' vacío · límite de defensas alcanzado':', vacío'}`} aria-pressed={(isMovingTank?tankFrom:tractor?(tractor.to??tractor.from):sel)===i} disabled={isMovingTank?!moveTargets.includes(i):tractor?(tractor.from===null?!tractorSources[i]:tractor.from!==i&&!moveTargets.includes(i)):radioAim&&!s.towers[i]} className={`ba-slot${isMovingTank?(moveTargets.includes(i)?' ba-tank-destination':tankFrom===i?' ba-tank-origin':''):''}${tractor?` ba-tractor-pad${tractor.from===i?' ba-tractor-origin':tractor.from!==null?' ba-tractor-dest':''}`:''}${capped&&!s.towers[i]?' ba-slot-capped':''}`} style={{left:`${(x-worldLeft)/W*100}%`,top:`${(y-7)/H*100}%`}} onClick={()=>slot(i)}>{(tractor||isMovingTank&&moveTargets.includes(i))&&<span className="ba-tractor-pad-number" aria-hidden="true">{i+1}</span>}{radioAim&&s.towers[i]&&<span aria-hidden="true">{radioTargets(s,i).length}</span>}{!radioAim&&!!maneuverByPad.get(i)?.count&&<span aria-hidden="true" className={`ba-tactic-marker${maneuverByPad.get(i)?.spec.veteran?' ba-tactic-veteran':''}`}>✦</span>}</button>)}
   {enabled&&!heroAim&&aim===null&&!radioAim&&devices.map((d,i)=><button key={d.name} type="button" className={`ba-device-pin${localCounts[i]?' ba-device-ready':''}${s.deviceUsed===i?' ba-device-spent':''}`} style={{left:`${(d.x-worldLeft)/W*100}%`,top:`${d.y/H*100}%`}} aria-label={`${d.name}: ${localCounts[i]?`${localCounts[i]} al alcance`:s.deviceUsed!==null?'carga gastada':s.phase==='prep'?'en espera':'sin blancos'}`} title={d.name} disabled={!localCounts[i]} onClick={()=>useMapDevice(i)}><span aria-hidden="true">{s.deviceUsed===i?'✓':d.kind==='hold'?'Ⅱ':'✦'}</span></button>)}
   {enabled&&!heroAim&&aim===null&&s.phase==='prep'&&profile.routes.map((p,i)=>s.convoy&&i<2?null:<button type="button" aria-label={`Ver ruta: ${entrances[map][i]}`} aria-pressed={focusLane===i} className={`ba-entry${focusLane===i?' ba-entry-focus':''}${lanes[i].some(Boolean)?'':' ba-entry-inactive'}`} key={i} style={{left:`clamp(15px, ${(p[0][0]-worldLeft)/W*100}%, calc(100% - 15px))`,...(p[0][1]>0?{top:`${p[0][1]/H*100}%`,borderTop:'1px solid #ffd18f',borderRadius:7}:{})}} onClick={()=>inspectLane(i)}>{p[0][1]<=0?'↓':p[0][0]<W/2+worldLeft?'→':'←'}</button>)}
   {enabled&&s.phase==='prep'&&focusLane!==null&&lanes[focusLane]&&<div className="ba-entry-tip" role="status"><b>{entrances[map][focusLane]}</b><small>{lanes[focusLane].flatMap((n,i)=>n?[`${n} ${n===1?EN[i].name:enemyPlurals[i]}`]:[]).join(' · ')||'Sin enemigos por aquí en esta oleada'}</small>{plan&&<span>{plan.lanes[focusLane]}</span>}{[7,6,5,3,2,4,1,0].filter(i=>lanes[focusLane][i]>0).slice(0,2).map(i=><span key={i}>{enemyPlurals[i]} · {i===7?'Tesla o Cuartel':i===6?'Tesla, Bazuca o Pulso':i===5?'Guardia o Tesla':i===3||i===2?'Tesla o Francotirador':i===4?(powersAllowed(s)?'Pulso o fuego concentrado':'Fuego concentrado'):i===1?'Guardia de Ráfaga o freno':towerAllowed(s,1)?'Guardia; Mortero si se agrupan':'Guardia'}</span>)}</div>}
  </div>
  </div>
   {inGame&&enabled&&<div ref={mapControlRef} className="ba-mobile-camera" role="group" aria-label="Velocidad y zoom del mapa" onPointerDown={e=>e.stopPropagation()}>
    {camera.zoomed&&<button type="button" className="ba-round ba-camera-reset" aria-label="Ver mapa entero" title="Ver mapa entero" onClick={camera.reset}>↺</button>}
    <button type="button" className="ba-round ba-battle-pace" aria-label={`Cambiar velocidad de combate, actual ${speedLabel(speed)}`} title="Cambiar velocidad de combate" data-slow={speed===.5||undefined} onClick={()=>{setSpeed(rate=>battleSpeeds[(battleSpeeds.findIndex(item=>item.rate===rate)+1)%battleSpeeds.length].rate);sound('tap');}}>{speedLabel(speed)}{speed===.5&&<small aria-hidden="true">Lento</small>}</button>
    <button type="button" className="ba-round ba-camera-plus" aria-label="Acercar mapa" title="Acercar mapa" onClick={camera.zoomIn}>+</button>
   </div>}
   {intro&&screen==='play'&&<div className="ba-overlay ba-intro-overlay" role="dialog" aria-modal="true" aria-labelledby="ba-intro-title" ref={modalRef} onKeyDown={trapTab}><div className="ba-modal ba-intro">
    <div className="ba-intro-body">
     <p className="ba-index">CAP. {intro.chapterNum} · {intro.chapter.toUpperCase()} · MISIÓN {String(intro.mission).padStart(2,'0')}</p>
     <h2 id="ba-intro-title" className="ba-intro-title">{MAPS[map].name}</h2>
     <div className="ba-vignette">
      <span className="ba-portrait">{intro.panels[intro.index].speaker.startsWith('Vera')?<VeraPortrait/>:<RadioPortrait tone={intro.panels[intro.index].speaker.startsWith('Transmisión')?'enemy':'ally'}/>}</span>
      <p className="ba-bubble" onClick={nextIntro}><span className="ba-bubble-ghost" aria-hidden="true"><b className="ba-bubble-speaker">{intro.panels[intro.index].speaker}</b>{panelText}</span><span className="ba-bubble-live"><b className="ba-bubble-speaker">{intro.panels[intro.index].speaker}</b>{calm?panelText:panelText.slice(0,typed)}{!calm&&typed<panelText.length&&<span className="ba-caret" aria-hidden="true"/>}</span></p>
     </div>
    </div>
    {intro.panels.length>1&&<div className="ba-intro-dots" aria-label={`Viñeta ${intro.index+1} de ${intro.panels.length}`}>{intro.panels.map((_,i)=><span key={i} className={i===intro.index?'ba-on':''}/>)}</div>}
    <button type="button" className="ba-btn ba-gold ba-intro-next" onClick={nextIntro}>{intro.index<intro.panels.length-1?'Seguir leyendo':'Empezar misión'}</button>
    <button type="button" className="ba-btn ba-intro-skip" onClick={closeIntro}>Saltar la historia</button>
   </div></div>}
   {boss&&<div className="ba-overlay ba-boss-overlay" role="dialog" aria-modal="true" aria-labelledby="ba-boss-title" onKeyDown={trapTab}><div className="ba-modal ba-boss-modal"><div className="ba-boss-body" tabIndex={0} aria-label="Detalles de la amenaza"><p className="ba-index">OLEADA {s.wave} · AMENAZA PESADA</p><FieldArt group="enemy" entry={3}/><h2 id="ba-boss-title">{bossCount===1?'Entra el Coloso':'Entran los Colosos'}</h2><ul>{bossPaths.map(p=><li key={p.name}>{p.name} · {p.count}</li>)}</ul><p>Ignoran a la patrulla. {map===4?'Aceleran a media vida. ':''}{powersAllowed(s)?'Guarda el Pulso para cuando estén a tiro.':'No hay poderes: concentra el fuego de Tesla y Guardia.'}</p></div><div className="ba-boss-actions"><button type="button" className="ba-btn ba-gold ba-boss-start" onClick={()=>launch(true)}>Iniciar oleada</button><button type="button" className="ba-btn" onClick={()=>{setBoss(false);requestAnimationFrame(()=>document.querySelector<HTMLElement>('.ba-launch')?.focus({preventScroll:true}));}}>Seguir preparando</button></div></div></div>}
   {paused&&!hasInfo&&<div className="ba-overlay ba-leave-overlay" role="dialog" aria-modal="true" aria-labelledby={checkpointDialog?'ba-replace-checkpoint':leaveCheck?'ba-leave-title':'ba-pause-title'} aria-describedby={checkpointDialog?'ba-replace-checkpoint-note':leaveCheck?'ba-leave-description':undefined} ref={modalRef} onKeyDown={trapTab}><div className="ba-modal">{checkpointDialog?.kind==='replace'?<React.Fragment key="replace"><h2 id="ba-replace-checkpoint">¿Reemplazar el guardado?</h2><p id="ba-replace-checkpoint-note">{checkpointDialog.description} Las medallas y mejoras se conservan.</p><button type="button" className="ba-btn ba-gold ba-checkpoint-cancel" onClick={cancelCheckpointDialog}>Volver a la pausa</button><button type="button" className="ba-btn ba-sell" onClick={()=>saveAndExit(checkpointDialog.prior)}>Reemplazar, guardar y salir</button></React.Fragment>:leaveCheck?<React.Fragment key="leave"><p className="ba-index">PUESTO DE MANDO</p><h2 id="ba-leave-title">¿Salir de la misión?</h2><p id="ba-leave-description">{continuedCheckpoint.current?'Se perderán los cambios desde el último guardado. ':'La partida en curso se perderá. '}Las medallas, mejoras y marcas que ya conseguiste se conservan.</p><button type="button" className="ba-btn ba-gold ba-leave-stay" onClick={closeLeaveCheck}>Volver a la pausa</button><button type="button" className="ba-btn ba-sell" onClick={()=>backToMenu()}>{continuedCheckpoint.current?'Salir sin guardar cambios':'Salir y perder la partida'}</button></React.Fragment>:<React.Fragment key="pause"><p className="ba-index">PUESTO DE MANDO</p><h2 id="ba-pause-title">En pausa</h2><button type="button" className="ba-btn ba-gold" onClick={()=>pause(true)}>Reanudar</button><button type="button" className="ba-btn ba-pause-help" onClick={e=>openHelp(e.currentTarget)}>Cómo jugar</button><button type="button" className="ba-btn ba-leave-exit" onClick={askLeave}>{fieldMission?'Misiones especiales':'Volver a la ficha'}</button>{canCheckpoint(s)?<button type="button" className="ba-btn ba-checkpoint-save" onClick={()=>saveAndExit()}>Guardar y salir</button>:<p>{checkpointRestriction}</p>}{checkpointNote&&<p role="status">{checkpointNote}</p>}</React.Fragment>}</div></div>}
   {(screen==='won'||screen==='lost')&&<div className="ba-overlay"><div className={`ba-modal ba-result${expandedResult?' ba-expanded-result':''}`} data-bastion-outcome={screen} role="region" aria-labelledby="ba-result-title" tabIndex={-1}><p className="ba-index">{MAPS[map].name} · {s.practice?'Práctica':mode}</p><h2 id="ba-result-title">{outcome?.title??(screen==='won'?(s.practice?'Oleada superada':s.convoy?'¡Llegó el convoy!':s.relay?'¡Relevo completado!':map===15?'¡Cae la Ciudadela del Eclipse!':'¡Bastión a salvo!'):s.convoy?'El convoy no llegó':'Cayó el bastión')}</h2>{expandedResult&&<div className="ba-result-primary">{retryResult}{returnResult}{practiceResult}{nextCampaignResult}</div>}<p>{outcome?.text??(s.practice?(screen==='won'?`Superaste la oleada ${s.wave} de ${cap} con ${s.hp}/${s.maxHP} de vida.`:`El bastión cayó al practicar la oleada ${s.wave} de ${cap}.`):<>{screen==='won'?`Conservaste ${s.hp}/${s.maxHP} de vida.`:`El bastión cayó en la oleada ${s.wave} de ${cap}.`} {s.kills} bajas, {s.leaks} enemigos colados.</>)}</p>{finishedSlot&&<p role="status">{cleanupWarning} Puedes reintentar desde el mapa.</p>}{checkpointNote&&<p role="status">{checkpointNote}</p>}{s.objective&&<p className="ba-practice-note">Misión especial: no cambia tu progreso de campaña.</p>}{s.practice&&<p className="ba-practice-note">Práctica de una sola oleada. No cambia medallas, puntos, logros ni experiencia guardada.</p>}{s.relay&&!s.practice&&screen==='won'&&<p className="ba-practice-note">Marca personal: {Math.min(s.leaks,bestRelay?.leaks??s.leaks)} fugas. Sin medallas ni puntos de mejora.</p>}{s.convoy&&!s.practice&&<p className="ba-practice-note">Misión especial: sin medallas ni puntos de mejora.</p>}{screen==='won'&&scored&&<div className="ba-medal-result" aria-label={`${medals(s)} de 3 medallas`}><strong>{symbols(medals(s))}</strong><small>Victoria · {s.hp>=Math.ceil(s.maxHP*.6)?'✓':'○'} ≥60% de vida · {medalGoal(s)?'✓':'○'} {stageGoal(s)}</small><small className="ba-result-storage" role="status">{statusText}</small></div>}{screen==='won'&&(winPoints.current?.points??0)>0&&<p className="ba-upgrade-note">★ +{winPoints.current!.points} {winPoints.current!.points===1?'punto':'puntos'} de mejora · gástalos en la sala de Mejoras</p>}{screen==='won'&&map===15&&!s.practice&&<p className="ba-practice-note">Con el pórtico asegurado, las antenas vuelven a transmitir. Los convoyes pueden cruzar detrás de ti: el frente queda abierto para el regreso.</p>}{!s.practice&&s.story?.log?.length>0&&<div className="ba-diary"><b>Diario de campaña</b>{s.story.log.map((e,i)=><p key={i}><small>Oleada {e.wave} · {e.speaker}:</small> {e.choice}</p>)}</div>}{showEpilogue&&<p className="ba-story-epilogue"><b>{CAMPAIGN_EPILOGUE.speaker}:</b> «{calm?CAMPAIGN_EPILOGUE.text:CAMPAIGN_EPILOGUE.text.slice(0,typedEp)}{!calm&&typedEp<CAMPAIGN_EPILOGUE.text.length&&<span className="ba-caret" aria-hidden="true"/>}»</p>}{!s.practice&&(s.cleanWaves>0||s.comboBest>0)&&<p className="ba-record">{s.cleanWaves} {s.cleanWaves===1?'oleada':'oleadas'} sin fugas{s.comboBest>0?` · Mejor combo: ${s.comboBest}`:''}</p>}{screen==='lost'&&!s.objective&&<p className="ba-tip">{s.lastLeakType!=null?`${EN[s.lastLeakType].name} se coló${s.lastLeakLane!=null?` por ${entrances[map][s.lastLeakLane]}`:''} y quitó ${s.lastLeakDamage} ${s.lastLeakDamage===1?'punto':'puntos'} de vida${s.lastShieldUse?` (el blindaje absorbió ${s.lastShieldUse})`:''}. `:''}{hint}</p>}{!expandedResult&&nextCampaignResult}{!expandedResult&&<><div className="ba-result-actions">{retryResult}{practiceResult}</div>{returnResult}</>}</div></div>}

  </div>
  </div>
  <aside className="ba-side-rail" aria-label="Defensas y órdenes" inert={modalOpen}>
   {enabled&&s.phase==='wave'&&aim===null&&!radioAim&&!heroAim&&<div className="ba-battle-strip" role="group" aria-label="Acciones rápidas de combate">
    <button type="button" className="ba-btn ba-battle-hero" aria-disabled={!quickHeroReady} aria-label={`Habilidad de ${hs.name} · ${heroHint}`} onClick={useHeroAbility}><strong>Habilidad</strong><small>{heroHint}</small></button>
    <button type="button" className="ba-btn ba-battle-beacon" aria-disabled={s.radioUsed||!used} aria-label={`Baliza · ${beaconHint}`} onClick={beginBeacon}><strong>Baliza</strong><small>{beaconHint}</small></button>
    <button type="button" className="ba-btn ba-battle-maneuver" title={quickManeuver?.spec.name} data-ready={!s.tacticUsed&&!!quickManeuver} aria-disabled={s.tacticUsed||!quickManeuver} aria-label={`${!s.tacticUsed&&quickManeuver?quickManeuver.spec.name:'Maniobra'} · ${maneuverHint}`} onClick={()=>{if(quickManeuver)useTactic(quickManeuver.i);}}><strong>{!s.tacticUsed&&quickManeuver?quickManeuver.spec.name:'Maniobra'}</strong><small>{maneuverHint}</small></button>
   </div>}
  {inGame&&enabled&&<div className="ba-mobile-dock" ref={dockRef}>
   <div className={`ba-mobile-context${heroAim?' ba-context-hero-aim':''}`}>
    <span aria-live="polite" id="ba-hero-instruction">{isMovingTank?'Toca un puesto marcado · sin coste':notice||(tractor?tractor.from===null?'Toca una defensa':tractor.to===null?'Toca un puesto libre':'Confirma el traslado':heroAim?<><b>Toca un punto del mapa</b><br/>{s.phase==='wave'?'Para mover al héroe · ½× al elegir':'Para mover al héroe'}</>:radioAim?'Toca una defensa':aim!==null?target?`${num} a tiro`:'Toca un grupo':sel!==null&&!t?placing===null?`Puesto ${sel+1} · Elige carta`:`${TOWERS[placing].name} · Puesto ${sel+1}${!upcoming&&coverage?' · Sin blancos esta oleada':''}`:placing!==null?'Toca un puesto libre':dialogue?<><b>{dialogue.speaker}</b> · {dialogue.text}</>:s.phase==='prep'?'Elige carta y toca un puesto':'Protege el bastión')}</span>
    {isMovingTank?<button type="button" className="ba-btn ba-tank-cancel" onClick={cancelTankMove}>Cancelar</button>:tractor?<button type="button" className="ba-btn" onClick={cancelTractor}>Cancelar</button>:radioAim||aim!==null?<><button type="button" className="ba-btn" onClick={()=>{if(radioAim)cancelBeacon();else{endAim();setNotice('');}}}>Cancelar</button>{aim!==null&&target&&<button type="button" className="ba-btn ba-gold" disabled={!num} onClick={fire}>Lanzar</button>}</>:placement&&placing!==null?<><button type="button" className="ba-btn ba-mobile-cancel" aria-label="Cancelar construcción" onClick={()=>{setSel(null);setPlacing(null);}}><Icon name="close"/></button><button type="button" className="ba-btn ba-gold" disabled={blocker!==null} onClick={buy}>{blocker==='cap'?`Límite · ${used}/${towerCap(s)}`:blocker==='range'?'Sin alcance':blocker==='banned'?'Bloqueada':blocker==='cash'?'Sin suministros':`Construir · ${towerPrice(s,placing)}`}</button></>:<><button type="button" className="ba-btn ba-quick-hero" aria-pressed={heroAim} onClick={beginHeroMove}><span aria-hidden="true">✥</span> {heroAim?'Cancelar':'Héroe'}{!heroAim&&<small>Mover</small>}</button>{!heroAim&&<button type="button" className="ba-btn" onClick={()=>setMobilePanel('field')}>Mandos</button>}</>}
   </div>
   {placement&&proposal&&<section className="ba-site-preview" aria-label="Vista previa de construcción">
    <p className="ba-site-price"><b>{blocker==='cap'?`Límite de defensas: ${used}/${towerCap(s)}`:(blocker==='range'?'Este puesto no alcanza ningún camino':blocker==='cash'?`Faltan ${towerPrice(s,placing!)-s.cash} suministros`:proposal.remaining<0?`Faltan ${-proposal.remaining} suministros`:`Suministros: ${proposal.cash} → ${proposal.remaining}`)}</b><span>{s.phase==='wave'&&s.supplyLog&&proposal.remaining>=0?`Reserva al cierre: +${reserveBonus(s.supplyLog.low)} → +${reserveBonus(s.supplyLog.low-towerPrice(s,placing!))}`:'Aún no has gastado'}</span></p>
    {proposal.routes.length>0&&<div className="ba-site-routes">{proposal.routes.map(r=><span key={r.lane}><b>{entrances[map][r.lane]}</b><small>{r.percent===null?'Patrulla en esta ruta':`${r.percent}% del camino`}{s.phase==='prep'?` · ${r.count}/${r.arrivals} que puede atacar`:''}</small></span>)}</div>}
    {placing===3&&<p className="ba-site-note">3 soldados · no bloquean Avispas ni Colosos.</p>}
   </section>}
   {!tractor&&!isMovingTank&&<div className={`ba-deck${extra?' ba-deck-switch':''}${extra&&deckPage==='extra'?' ba-deck-extras':''}`} aria-label="Defensas y poderes">{deck.map((a,i)=>{
      const newDefense=i>=CORE_TOWERS&&i<towerCount;
      if(newDefense?(!extra||deckPage==='base'):(extra&&(deckPage==='extra'?i<CORE_TOWERS:i>=towerCount)))return null;
      return <button type="button" title={i<towerCount?(a as any).role:(a as any).detail+(s.reserve?' · Batería activa':'')} disabled={!enabled||(i<towerCount?!towerAllowed(s,i):!powersAllowed(s)||s.phase!=='wave'||s.energy<powerCost(s,i-towerCount))} key={a.name} aria-label={`${a.name} · ${i<towerCount?towerAllowed(s,i)?towerPrice(s,i)+' suministros':'bloqueado':powerCost(s,i-towerCount)+' energía'}`} aria-pressed={enabled&&(i<towerCount?placing===i:aim===i-towerCount)} className={`ba-card ba-${kinds[i]} ${i>=towerCount&&s.reserve?'ba-discount':''} ${enabled&&(i<towerCount?placing===i:aim===i-towerCount)?'ba-card-selected':''} ${enabled&&(i<towerCount?s.cash<towerPrice(s,i):!powersAllowed(s)||s.phase!=='wave'||s.energy<powerCost(s,i-towerCount))?'ba-unready':''}`} onClick={()=>{selectCard(i);if(i>=towerCount)requestAnimationFrame(()=>document.querySelector<HTMLElement>('.ba-board')?.focus({preventScroll:true}));}}><Art kind={i}/><span className="ba-price">{i<towerCount?<SupplyCrate/>:<Icon name="bolt"/>}{i<towerCount?(towerAllowed(s,i)?towerPrice(s,i):'×'):powersAllowed(s)?powerCost(s,i-towerCount):'×'}</span><strong>{a.name}</strong><span className="ba-card-selected-mark" aria-hidden="true">✓</span><small>{i<towerCount&&!towerAllowed(s,i)?'Bloqueado':short[i]}</small></button>;})}
      {extra&&<button type="button" className="ba-card ba-roster-toggle" onClick={()=>setDeckPage(deckPage==='base'?'extra':'base')} aria-pressed={deckPage==='extra'} aria-label={deckPage==='base'?'Ver refuerzos: Ametrallador, Bazuca, Tanque y poderes':'Ver defensas básicas'}><span aria-hidden="true">⇄</span><strong>{deckPage==='base'?'Refuerzos':'Básicas'}</strong></button>}
   </div>}
  </div>}
  {enabled&&t&&t.kind!==3&&t.kind!==GUNNER&&t.kind!==ROCKET&&<section className="ba-desktop-forecast" aria-label="Órdenes de tiro"><h2>Orden de tiro · {TOWERS[t.kind].name}</h2><button type="button" className="ba-btn" onClick={()=>setMobilePanel('tower')}>Ficha de la defensa</button>{ORDERS.map((o,i)=><button key={o.name} type="button" className="ba-btn" aria-pressed={t.order===i} title={o.detail} onClick={()=>{if(sel!==null&&order(s,sel,i)){sound('tap');update();}}}>{o.name}</button>)}</section>}
  {enabled&&s.phase==='prep'&&activeLanes.length>0&&<section className="ba-desktop-forecast" aria-label="Pronóstico de oleada"><h2>Próxima oleada</h2>{activeLanes.map(i=><button key={i} type="button" className="ba-btn" aria-pressed={focusLane===i} onClick={()=>inspectLane(i)}>{entrances[map][i]} · {lanes[i].reduce((a,b)=>a+b,0)} enemigos</button>)}</section>}
  </aside></div>
   {hasInfo&&<div className="ba-overlay ba-pocket-overlay" role="dialog" aria-modal="true" aria-labelledby="ba-help-title" ref={modalRef} onKeyDown={trapTab}><div className="ba-modal"><button type="button" className="ba-round ba-close" aria-label="Cerrar ayuda" onClick={closeHelp}><Icon name="close"/></button><p className="ba-index">MANUAL DE BOLSILLO</p><h2 id="ba-help-title">Cómo jugar</h2><div className="ba-pocket-steps"><section><b>1 · Construir</b><p>Elige una carta, toca un puesto + y confirma. Revisa el alcance, las rutas y el saldo antes de gastar.</p></section><section><b>2 · Leer la oleada</b><p>Abre el pronóstico para ver por dónde entran. Guarda las acciones rápidas para cuando haya blancos a tiro.</p></section><section><b>3 · Guardar</b><p>Entre oleadas, abre Pausa → Guardar y salir. Desde el menú elige Continuar partida en este navegador.</p></section></div><details className="ba-pocket-detail"><summary>Reglas detalladas</summary><p><b>Guardar una partida:</b> no hay guardado automático. En la preparación entre oleadas de los mapas de campaña y Cuenca del Cruce, abre Pausa y pulsa «Guardar y salir». Luego elige «Continuar partida». Se guarda solo en este navegador y no se incluye en «Trasladar progreso».</p><ol><li>Elige una carta y toca un puesto <b>+</b>. El círculo indica el alcance y la línea clara marca el tramo a tiro. Antes de gastar, mira el saldo que te quedará y por qué rutas puede actuar la defensa. Confirma para construir. Puedes deshacer la construcción sin perder suministros antes de empezar esa oleada.</li><li>Guardia contra tropas, Mortero contra grupos y Tesla contra blindados. Los élites resisten las ralentizaciones, pero el Pulso los congela igual. Toca una defensa para mejorarla. Tesla Cadena marca a los blancos secundarios para que Guardia y Mortero les hagan más daño básico. Abre el pronóstico para ver los puntos débiles de cada enemigo.</li><li>Toca una defensa y elige su objetivo. Una vez por oleada, pulsa Baliza y elige una defensa: acelera a las que estén cerca durante 7 s.</li><li>Cada mejora trae una maniobra distinta. Úsala en la ficha de la defensa o desde Maniobras. Entre todas comparten una carga por oleada, sin gastar energía. Al llegar a {MASTERY_DAMAGE} de daño real, esa defensa potencia su maniobra y puede elegir una doctrina entre oleadas. En la ficha puedes ver ventajas y costes de cada doctrina.</li><li>Entre oleadas, elige un refuerzo: suministros, batería, reparación, entrenamiento o chatarra. La Chatarra da 1 Acero, 1 Cobre y 1 Latón. Cada envío de suministros mejora el siguiente: {SUPPLY_PAYOUTS.map(n=>`+${n}`).join(' → ')}. Vuelves al nivel 1 al empezar cada partida.</li><li>Tras la primera oleada llega Acero y tras la segunda, Cobre. Luego se alternan. Entre oleadas, gasta 1 Acero para absorber los próximos 2 puntos de daño o instala 1 Cobre en una defensa para darle +14 de alcance. El Latón aumenta un 15% el daño de sus disparos básicos; no potencia la maniobra. En Resistencia recibes 1 Latón al entrar en la segunda fase. Los materiales no gastan suministros y se reinician en cada partida.</li><li>Durante la oleada, el tablero marca el mecanismo cuando tiene enemigos al alcance. Tócalo para activarlo. Solo hay un uso por oleada y no gasta energía.</li><li>Usa Héroe, Cometa y Pulso desde la parte de abajo. Abre Mandos y toca el pronóstico para ver por dónde entra el ataque. Arriba empieza la oleada. Separa dos dedos sobre el mapa para acercarte y arrastra para moverte. Toca la velocidad junto al zoom para elegir ×1, ×1,5, ×2 o ×0,5. Usa ×0,5 si necesitas más tiempo para reaccionar. Si pierdes, puedes practicar esa oleada sin cambiar tu progreso.</li><li>Congela con Pulso y lanza Cometa antes de que se descongelen. Al apuntar, el tiempo va a la mitad.</li><li>En campaña, la radio trae transmisiones: mensajes con dos opciones. Lo que eliges cambia la oleada (suministros, materiales o enemigos extra), y el pronóstico muestra la consecuencia antes de que empiece.</li><li>Elige un héroe en la Sala del Héroe. Pulsa «Mover» y toca el mapa. Hace daño para subir de nivel y desbloquea una habilidad al nivel 2. El Cuartel envía tres soldados a la ruta más cercana. Las Avispas los sobrevuelan: usa Guardia o Tesla.</li><li>En Paso Helado Normal, tras la primera oleada, el Tractor de campaña puede ocupar el lugar de tu refuerzo. Mueve una defensa que ya luchó a un puesto libre sin perder mejoras. Puedes deshacer el traslado antes de empezar la segunda oleada.</li></ol></details></div></div>}
  <dialog className="ba-mobile-dialog" ref={mobileDetails} onCancel={e=>{e.preventDefault();setMobilePanel(null);}} onKeyDown={e=>{if(e.key==='Escape')e.stopPropagation();}} aria-labelledby="ba-mobile-dialog-title">
   <div className="ba-mobile-dialog-top"><h2 id="ba-mobile-dialog-title">{mobilePanel==='tower'?'Defensa':mobilePanel==='orders'?'Órdenes de campo':'Mandos de campo'}</h2><button type="button" className="ba-round" aria-label="Cerrar panel" onClick={()=>setMobilePanel(null)}><Icon name="close"/></button></div>
   <div className="ba-console" ref={consoleRef} data-panel={mobilePanel}>
   {enabled&&s.phase==='prep'&&activeLanes.length>0&&<div className="ba-forecast-dock ba-mobile-forecast" role="group" aria-label="Pronóstico por entrada">{activeLanes.map(i=><button key={i} type="button" className="ba-btn" aria-pressed={focusLane===i} onClick={()=>inspectLane(i)}>{entrances[map][i]} · {lanes[i].reduce((a,b)=>a+b,0)}</button>)}</div>}
   {enabled&&s.phase==='prep'&&plan&&<div className="ba-map-plan"><strong>{plan.title}</strong><p>{oasisChoice?'La válvula frena la serpentina. La carga daña a los que se adelanten por el atajo. Comparten una carga por oleada.':plan.choice}</p></div>}
   {enabled&&<div className="ba-mobile-menu"><button type="button" className="ba-btn" disabled={!heroAbilityReady(s)} onClick={useHeroAbility}>Habilidad · {hs.name}</button>{s.phase==='wave'&&<button type="button" className="ba-btn" disabled={s.radioUsed||used===0} onClick={beginBeacon}>Baliza</button>}</div>}
      {hasFork&&s.phase==='prep'&&<div className="ba-fork-choice" role="group" aria-label="Desviar a los enemigos del cruce central"><b>Cruce central</b>{FORK_NAMES.map((name,i)=><button key={name} type="button" className="ba-btn ba-road-choice" aria-label={name} aria-describedby={`ba-road-${i}`} aria-pressed={s.fork===i} disabled={s.practice} onClick={()=>{if(chooseFork(s,i)){setFocusLane(1);camera.reset();setMobilePanel(null);sound('tap');update();}}}><strong>{name}</strong><small id={`ba-road-${i}`}>{i===0?'Oeste · frena con compuerta':'Este · golpea con grúa'}</small></button>)}</div>}
   {enabled&&s.phase==='wave'&&aim===null&&!radioAim&&!heroAim&&maneuverSlots.length>0&&<section className="ba-quick-maneuvers" aria-label="Maniobras de combate">
    <div className="ba-quick-maneuvers-head"><strong>Maniobras</strong><small className={`ba-charge${s.tacticUsed?' ba-charge-off':''}`}><Icon name="bolt"/>{s.tacticUsed?'0/1 · gastada':'1/1 · lista'}</small></div>
    <CombatResources hp={s.hp} maxHP={s.maxHP} cash={s.cash} energy={s.energy}/>
    <div className="ba-quick-maneuvers-grid">{maneuverSlots.map(({i,spec,count})=>{const ready=!s.tacticUsed&&count>0;return <button type="button" key={i} className={`ba-btn ba-quick-maneuver${ready?' ba-quick-ready':s.tacticUsed?' ba-quick-off':' ba-quick-empty'}`} title={spec.detail} aria-disabled={!ready} aria-label={`${spec.name}, puesto ${i+1}, ${s.tacticUsed?'carga gastada':count?`${count} a tiro`:'sin blancos'}`} onClick={()=>useTactic(i)}><strong>{spec.name}{spec.veteran?' ✦':''}</strong><small>Puesto {i+1} · {s.tacticUsed?'Carga gastada':count?`${count} a tiro`:'Sin blancos'}</small></button>;})}</div>
    <p className="ba-quick-maneuvers-result" role="status">{s.lastTactic?`${s.lastTactic.name} · ${s.lastTactic.count} ${s.lastTactic.count===1?'enemigo afectado':'enemigos afectados'}`:s.tacticUsed?'La carga vuelve con la próxima oleada':'Sin coste de energía'}</p>
   </section>}
   {enabled&&!tractor&&transmission&&<div className="ba-story" role="group" aria-label="Transmisión de radio">
    <div className="ba-story-head"><b>Transmisión · {transmission.speaker}</b><span>Oleada {s.wave}/{cap}</span></div>
    <p className="ba-story-text">{transmission.text}</p>
    <div className="ba-reserves">{transmission.options.map((o,i)=><button type="button" className={`ba-btn${i===0?' ba-story-btn':''}`} key={o.label} onClick={()=>answerTransmission(i)}><strong>{o.label}</strong><small>{o.note}</small></button>)}</div>
   </div>}
   {enabled&&s.reward&&!tractor&&<div className="ba-supply" role="group" aria-label="Elige un refuerzo"><div className="ba-supply-head"><b>Elige 1 refuerzo</b><span>{(s.reward as any).phase?'Fase 2 · llegan refuerzos enemigos':(s.reward as any).held?'¡El bastión resiste!':s.reward.clean?'Sin fugas':`Oleada ${s.reward.wave} superada`}</span></div>{s.reward.ledger&&<SupplyLedger ledger={s.reward.ledger}/>}<div className="ba-reserves">{REWARDS.map((r,i)=>{const n=rewardAmount(s,i);return <button type="button" className={`ba-btn${i===0?' ba-supply-btn':''}`} key={r.name} disabled={n===0} onClick={()=>{collect(i);requestAnimationFrame(()=>document.querySelector<HTMLElement>('.ba-launch')?.focus({preventScroll:true}));}}><strong>{r.name}</strong><small>{i===0?`+${n} · Nv. ${s.supplyLevel}`:i===1?(n?`−${n} al 1.er poder`:'Poderes bloqueados'):i===2?(n?`+${n} de vida`:contract?.noRepairs?'No disponible en este reto':'Bastión intacto'):i===3?(n?`+8% cadencia · Nv. ${(s.drill??0)+1}`:'Cadencia al máximo'):'+1 de cada material'}</small></button>;})}{tractorSources.some(Boolean)&&<button type="button" className="ba-btn ba-tractor-open" onClick={beginTractor}><strong>Tractor de campaña</strong><small>Mueve una defensa</small></button>}</div><p className="ba-shipment">{s.supplyLevel<SUPPLY_MAX?`Si eliges suministros, el próximo envío sube a +${SUPPLY_PAYOUTS[s.supplyLevel]}.`:'Suministros al nivel máximo en esta partida.'}</p></div>}
   {enabled&&tractor&&<section className="ba-placement ba-tractor" aria-label="Traslado de defensa">
    <div className="ba-placement-name"><strong>Tractor de campaña</strong><span>Refuerzo de la oleada 1</span></div>
    <p className="ba-tractor-instruction" aria-live="polite">{tractor.from===null?'Toca una defensa en el tablero.':tractor.to===null?`Toca un puesto libre. La defensa del puesto ${tractor.from+1} conserva sus mejoras.`:`${tractorTower?.lvl===2?TOWERS[tractorTower.kind].branch[tractorTower.branch]:TOWERS[tractorTower?.kind??0].name}: del puesto ${tractor.from+1} al ${tractor.to+1}. El puesto anterior queda vacío.`}</p>
    {fromCoverage&&<div className="ba-tractor-coverage" aria-label="Tramo a tiro por entrada"><small>Tramo a tiro{toCoverage?' · antes → después':''}</small>{entrances[map].map((label,i)=><div key={label}><span>{label}{activeLanes.includes(i)&&<small> · próxima oleada</small>}</span><b>{fromCoverage[i]}%{toCoverage?` → ${toCoverage[i]}%`:''}</b></div>)}</div>}
    <div className="ba-placement-actions"><button type="button" className="ba-btn" onClick={cancelTractor}>Cancelar</button>{tractor.to!==null&&<button type="button" className="ba-btn ba-gold ba-tractor-confirm" onClick={confirmTractor}>Usar refuerzo y mover</button>}</div>
   </section>}
   {enabled&&s.relocation&&<div className="ba-placement ba-tractor ba-tractor-undo">
    <div className="ba-placement-name"><strong>Defensa trasladada al puesto {s.relocation.to+1}</strong></div>
    <p className="ba-tractor-instruction">{undoBlock==='retired'?'Retiraste la defensa trasladada.':undoBlock==='occupied'?`Libera el puesto ${s.relocation.from+1} para deshacer.`:'Puedes devolverla a su puesto y elegir otro refuerzo antes de empezar.'}</p>
    {undoBlock!=='retired'&&<button type="button" className="ba-btn" disabled={undoBlock!==null} onClick={undoTractor}>Deshacer traslado</button>}
   </div>}
   {enabled&&!tractor&&aim===null&&!radioAim&&!heroAim&&<div className="ba-device-panel" aria-label="Mecanismos del mapa"><div className="ba-device-head"><b>Mecanismos del mapa</b><span>{s.phase==='prep'?'1 uso por oleada':s.deviceUsed===null?'1/1 disponible':'0/1 · carga gastada'}</span></div><div className="ba-device-actions">{devices.map((d,i)=><button key={d.name} type="button" className={`ba-btn${localCounts[i]?' ba-gold':''}`} disabled={!localCounts[i]} onClick={()=>useMapDevice(i)}><strong>{d.name}</strong><small>{localCounts[i]?`${localCounts[i]} al alcance · `:''}{deviceDescription(d)}</small></button>)}</div>{deviceFeedback&&<p className="ba-device-feedback" role="status">{deviceFeedback}</p>}</div>}
   {enabled&&!tractor&&aim===null&&!radioAim&&<section className="ba-materials" aria-label="Materiales">
    <div className="ba-material-head"><b>Materiales</b><span>{s.shield?`Blindaje: ${s.shield} restantes`:s.phase==='prep'&&s.wave<cap?`Al superar la oleada: ${MATERIALS[materialAfter(s.wave)].name}`:'Sin blindaje'}</span></div>
    <div className="ba-material-grid">{materialRows.map(([key,glyph])=><div className={`ba-material ba-material-${key}`} key={key}><span aria-hidden="true">{glyph}</span><strong>{MATERIALS[key].name}</strong><b aria-label={`${s.materials[key]} disponibles`}>{s.materials[key]}</b></div>)}</div>
    {s.reward?.material&&<p>Entrega automática: +1 {MATERIALS[s.reward.material].name}. {contract?.noRepairs&&s.reward.material==='steel'?'El reto no permite instalar blindaje.':'No gasta tu refuerzo.'}</p>}
    {s.phase==='prep'&&s.materials.steel>0&&!contract?.noRepairs&&<button className="ba-btn ba-material-use" type="button" disabled={!canFitSteel(s)} onClick={equipSteel}>{s.shield?'Blindaje ya activo':'Instalar blindaje · 1 Acero'}</button>}
    {s.phase==='prep'&&s.materials.copper>0&&!t&&<p>Elige una defensa para darle +{MATERIALS.copper.range} de alcance con 1 Cobre.</p>}
   </section>}
   {enabled&&map===3&&<p className={'ba-gate-note '+(gateOpen(s)?'ba-gate-open':'')}>{gateOpen(s)?s.phase==='prep'?'↓ La compuerta se abre en esta oleada':'↓ Compuerta abierta · Vigila el centro':'■ Compuerta cerrada · El centro está a salvo'}</p>}
   {enabled&&map===4&&s.enemies.some((e:any)=>e.type===3&&e.hp<=e.max/2)&&<p className="ba-gate-note ba-boss-alert">⚡ Coloso acelerado · Frena con Pulso</p>}
   {enabled&&!tractor&&!isMovingTank&&h?.id&&<section className="ba-hero ba-hero-field" aria-label={`${hs.name}, héroe móvil`} style={{'--hero-tone':hs.color} as React.CSSProperties}>
    <div className="ba-hero-copy"><span className="ba-hero-diamond" aria-hidden="true">{hs.glyph}</span><div><strong>{hs.name} · Nv. {h.level}</strong><small>{patrolStatus} · {h.level===5?'Nivel máx.':`${Math.floor(h.xp)}/${HERO_XP[h.level]} EXP`}</small></div></div>
    <button type="button" className="ba-btn ba-hero-move" aria-pressed={heroAim} onClick={()=>{beginHeroMove();setMobilePanel(null);}}>{heroAim?'Cancelar':'Mover'}</button>
    <button type="button" className="ba-btn ba-hero-skill" title={hs.description} disabled={!heroAbilityReady(s)||heroAim} onClick={()=>{if(heroAbility(s)){sound(s.hero?.id==='remache'?'demolition':s.hero?.id==='aguja'?'pulse':'hero');update();}}}><strong>{hs.ability}</strong><small>{h.level<2?'Se abre en nivel 2':h.abilityCool>0?`Recarga · ${Math.ceil(h.abilityCool)} s`:h.target?'En movimiento':s.phase!=='wave'?'Solo en combate':heroAbilityReady(s)?'Lista':'Sin blancos a tiro'}</small></button>
    {map===1&&hs.id==='aguja'&&!heroAim&&<div className="ba-hero-orders" role="group" aria-label="Atajos de Aguja">{heroLane.map((label,i)=><button type="button" key={label} className="ba-btn ba-hero-command" aria-label={`Enviar a Aguja a la ${label}`} aria-pressed={(h.target?.lane??h.lane)===i} disabled={h.lane===i||h.target?.lane===i} onClick={()=>movePatrol(i)}>{i===0?'Izq.':'Dcha.'}</button>)}</div>}
    {heroAim&&<p className="ba-hero-hint">Toca un punto del tablero{ s.phase==='wave'?' · ½× mientras apuntas':''}.</p>}
   </section>}
   {enabled&&<p className="ba-field-line" aria-hidden={!dialogue}>{dialogue&&<><b>{dialogue.speaker}</b><span>{dialogue.text}</span></>}</p>}
   {enabled&&!isMovingTank&&t&&<div className={`ba-inspect ba-inspect-${kinds[t.kind]}`} role="group" aria-label="Defensa seleccionada"><div><strong>{TOWERS[t.kind].name}{t.lvl===2?' · '+TOWERS[t.kind].branch[t.branch]:''}</strong><button type="button" className="ba-btn ba-sell" onClick={doSell}>{canUndoTower(s,t)?`Deshacer · +${refund(t,s)}`:sellCheck?'Confirmar retirada':'Retirar · +'+refund(t,s)}</button><button type="button" className="ba-btn ba-inspect-close" aria-label="Cerrar defensa" onClick={()=>{setSel(null);setSellCheck(false);setMobilePanel(null);}}><Icon name="close"/></button></div>{activeStats&&t.kind!==3&&<p className="ba-statline"><span className="ba-chip">Alcance {activeStats.range}</span><span className="ba-chip">{shortStat(activeStats.damage)} daño</span><span className="ba-chip">{shortStat(activeStats.rate)} disp./s{activeStats.boosted?' · Baliza':''}</span>{activeStats.armor!==1&&<span className="ba-chip">{shortStat(activeStats.armoredDamage)} vs coraza</span>}</p>}{t.lvl===1&&s.phase==='wave'&&s.supplyLog&&s.cash>=upgradePrice(s,t.kind)&&<p className="ba-logistics-upgrade">Mejorar · Reserva al cierre: +{reserveBonus(s.supplyLog.low)} → +{reserveBonus(s.supplyLog.low-upgradePrice(s,t.kind))}</p>}{t.lvl===1?<div className="ba-branches">{TOWERS[t.kind].branch.map((name,i)=><button key={name} type="button" disabled={s.cash<upgradePrice(s,t.kind)} className="ba-btn" onClick={()=>doUpgrade(i)}><strong>{name} · {upgradePrice(s,t.kind)}</strong><small>{TOWERS[t.kind].detail[i]}</small><StatDelta before={activeStats!} after={combatStats(s,{...t,lvl:2,branch:i},sel)}/><small className="ba-branch-maneuver">✦ {tacticSpec({...t,lvl:2,branch:i})?.name}: {tacticSpec({...t,lvl:2,branch:i})?.detail}</small></button>)}</div>:<p>{t.kills} bajas · {Math.floor(t.damage)} daño total</p>}
   {t.kind>=CORE_TOWERS&&<p className="ba-new-role">{TOWERS[t.kind].role}</p>}
   {t.kind===ALLIED_TANK&&s.phase==='prep'&&<div className="ba-tank-inspect"><p className="ba-tank-move-summary" tabIndex={-1} role="status">{notice.startsWith('Tanque trasladado')?`${notice} `:''}{tankMovesLeft(s,sel)===0?'Sin traslados hasta la siguiente preparación.':`${tankMovesLeft(s,sel)} ${tankMovesLeft(s,sel)===1?'traslado disponible':'traslados disponibles'}.`}</p><button type="button" className="ba-btn ba-tank-move" disabled={!tankDestinations(s,sel).length} onClick={beginTankMove}>Cambiar de puesto</button></div>}
   {t.kind===3&&<p className="ba-squad-brief">{t.squad.filter(g=>g.hp>0).length}/3 en pie · {t.squad.filter(g=>g.enemy!==null).length}/3 bloqueando · {squadProfile(t).respawn} s para volver</p>}
   {activeStats&&t.kind!==3&&<ShotStats a={activeStats} drill={s.drill}/>}
   {sel!==null&&t.kind<3&&<DoctrinePanel s={s} t={t} index={sel} onChoose={i=>{if(!chooseDoctrine(s,sel,i))return;setNotice(`Doctrina ${DOCTRINES[t.kind][i].name} equipada en el puesto ${sel+1}.`);sound('upgrade');update();requestAnimationFrame(()=>document.querySelector<HTMLElement>('.ba-rpg-doctrines summary')?.focus({preventScroll:true}));}}/>}
   {t.copper?<p className="ba-copper-note">Bobina de cobre · +{MATERIALS.copper.range} de alcance</p>:s.phase==='prep'&&s.materials.copper>0&&<button className="ba-btn ba-copper-use" type="button" disabled={sel===null||!canFitCopper(s,sel)} onClick={equipCopper}>Instalar bobina · 1 Cobre <small>+{MATERIALS.copper.range} alcance</small></button>}
   {t.brass?<p className="ba-copper-note">Munición de latón · +15% de daño básico</p>:s.phase==='prep'&&s.materials.brass>0&&<button className="ba-btn ba-copper-use" type="button" disabled={sel===null||!canFitBrass(s,sel)} onClick={equipBrass}>Instalar munición · 1 Latón <small>+15% daño básico</small></button>}
   {tactics&&<div className="ba-signature"><div className="ba-signature-head"><span>MANIOBRA</span><b>{s.phase!=='wave'?'En espera':s.tacticUsed?'0/1 cargas':'1/1 cargas'}</b></div><p>{tactics.detail}</p><small className="ba-maneuver-mastery">{tactics.veteran?'✦ Dominio activo · Maniobra potenciada':`Dominio · ${Math.floor(t.damage)}/${MASTERY_DAMAGE} de daño en esta partida`}</small><button type="button" className="ba-btn" style={{borderColor:tactics.color}} disabled={!tacticalCount||aim!==null||radioAim} onClick={()=>sel!==null&&useTactic(sel)}>{tactics.name}</button><small>{tacticStatus} · Sin coste de energía</small></div>}
   {t.kind!==3&&t.kind!==GUNNER&&t.kind!==ROCKET&&<><div className="ba-orders" role="group" aria-label="Orden de tiro">{ORDERS.map((o,i)=><button key={o.name} type="button" className="ba-btn" aria-pressed={t.order===i} title={o.detail} onClick={()=>{if(sel!==null&&order(s,sel,i)){sound('tap');update();}}}>{o.name}</button>)}</div>
   <div className="ba-order-note">{ORDERS[t.order??0].detail}</div></>}
   </div>}

   {enabled&&map===3&&s.phase==='prep'&&<p className="ba-advice"><b>Compuerta:</b> {lanes[2].some(Boolean)?'ataque por el centro. El puesto 13 puede interceptarlo al entrar.':'sin enemigos por el centro. El puesto 13 no cubre los diques.'} La esclusa del muelle solo frena tropas.</p>}
   {enabled&&hasFork&&s.phase==='prep'&&<p className="ba-advice ba-basin-advice"><b>Cuenca:</b> el camino central pasa por {forkName(s).toLowerCase()}. Puedes cambiar el desvío antes de cada oleada. Las dos máquinas comparten una carga.</p>}
   {enabled&&s.relay&&s.phase==='prep'&&<p className="ba-relay-hint ba-advice"><b>{RELAY_NAME}:</b> releva un andén con Aguja o cierra una barrera mientras la defensa del otro andén trabaja.</p>}
   {enabled&&s.convoy&&s.phase==='prep'&&<p className="ba-convoy-hint ba-advice"><b>Convoy Esperanza:</b> sale un camión en cada oleada y ganas si llegan dos. Marca arriba la ruta del cruce: el atajo es corto pero no tiene puestos de defensa; el rodeo pasa junto a tus torres. Si un enemigo alcanza un camión, lo machaca hasta que lo derribes.</p>}
   {inGame&&enabled&&contract&&<p className="ba-ops-rule ba-advice"><b>Reto:</b> {contract.rule} · Medalla extra: {contract.goal.toLowerCase()}.</p>}
   {inGame&&enabled&&special&&s.phase==='prep'&&<p className="ba-ops-rule ba-advice">{op?.name} · {map===1?`${used}/${towerCap(s)} defensas`:op?.rule}</p>}


   {enabled&&<SupplyPlan s={s} scouts={s.wave>=2&&lanes.some(l=>l[1]>0)}/>}
   {enabled&&s.phase==='prep'&&<EnemyBrief key={`${map}-${mode}-${s.wave}`} s={s} lanes={lanes} entry={focusLane}/>}


   {enabled&&s.phase==='wave'&&aim===null&&!radioAim&&s.enemies.some((e:any)=>e.exposed>0)&&<p className="ba-rpg-pairing">Marcas verdes: reciben más daño básico de Guardia y Mortero.</p>}

   {enabled&&!deviceFeedback&&(!s.reward||notice)&&<p className={`ba-advice${chain&&!notice?' ba-chain':''}`} role="status">{notice||(chain?`COMBO PULSO + COMETA · ${chain} ${chain===1?'enemigo':'enemigos'}`:bearing)}</p>}

   {!inGame&&<p className="ba-advice">{contract?<><b>{MAPS[map].name} · {contract.name}:</b> {contract.rule}</>:op?<><b>{op.name}:</b> {op.rule}</>:<>{MAPS[map].desc} · {siege?siegeRule(map):hard?'Enemigos más duros y bastión más frágil.':'Defensas y peligros distintos en cada nivel.'}</>}{map===1&&<> <b>Aguja</b> puede cubrir una entrada y cambiar de lado durante la oleada.</>}</p>}
   {!inGame&&!contract&&!siege&&!special&&<p className="ba-advice ba-story-intro"><b>Historia interactiva:</b> responde por radio entre oleadas. Tú eliges si el riesgo merece la pena.</p>}
   {!inGame&&<p className="ba-advice ba-best">{record?`Mejor resultado: ${symbols(record.medals)} · ${record.hp} de vida · ${record.kills} bajas`:'Tres medallas: victoria, ≥60% de vida y '+stageGoal(s).toLowerCase()+'.'} {statusText}</p>}
   </div>
  </dialog>
 </section><div className="ba-mobile-credit" hidden={inGame}><details className="ba-benchmark"><summary>Comparativa: de dónde salen los cambios</summary><div><p>Tomé tres referentes recomendados por medios de juegos móviles. Los comparé por decisiones durante la oleada, variedad al repetir mapas y progreso. No es un ranking de ventas ni una prueba directa de las tres apps.</p>{comparisons.map(c=><React.Fragment key={c.name}><h3>{c.label}</h3><p><a href={c.href}>{c.name}</a>. {c.text}</p></React.Fragment>)}
<h3>Qué añade Cielo y costa</h3>
<p><a href="https://apps.apple.com/us/app/kingdom-rush-5-alliance-td/id1622869542">Kingdom Rush 5: Alliance</a> cambia el terreno y combina torres y héroes para que el siguiente nivel no se juegue igual. Aeródromo Alba alterna los hangares con una pista central más corta. Faro de Sal deja elegir entre frenar una columna en la compuerta o golpear a la escolta en el rompeolas. Los mapas nuevos del final tienen sus propios frentes y son independientes de Operación.</p>
<p><a href="https://apps.apple.com/us/app/bloons-td-6/id1118115766">Bloons TD 6</a> usa retos y Odiseas con reglas propias. Los cuatro retos de Bastión tienen tres oleadas nuevas cada uno. Empiezas sin poderes en uno, sin Morteros en otro y sin reparaciones ni Acero en el Dique. El del Faro te obliga a repartir un máximo de cinco defensas entre dos frentes.</p>
<p><a href="https://play.google.com/store/apps/details?hl=en&id=com.prineside.tdi2">Infinitode 2</a> combina misiones, marcas y estadísticas de partida. Aquí los retos tienen su propio marcador de 12 medallas y tus marcas de campaña se mantienen. Puedes probarlos desde el principio en Juego libre. En la ruta de campaña aparecen al ganar en su mapa, sin pedir tres medallas.</p>
<h3>Duración: cuánto dura un nivel y qué cambia entre modos</h3>
<p><a href="https://kingdomrushtd.fandom.com/wiki/Campaign">Kingdom Rush 5: Alliance</a> no estira el nivel base: al superarlo abre su versión Heroica (6 oleadas con mejora limitada) y su desafío Iron (una sola oleada larga, una vida y torres capadas). Una misión de campaña ronda las 8 oleadas (<a href="https://kingdomrushtd.fandom.com/wiki/The_Guardian_Gate">ejemplo con las composiciones</a>).</p>
<p><a href="https://www.bloonswiki.com/Difficulty">Bloons TD 6</a> sí estira el mismo mapa: 40 rondas en Fácil, 60 en Medio y 80 en Difícil, y por encima añade modos con reglas propias como Half Cash o CHIMPS.</p>
<p><a href="https://infinitode-2.fandom.com/wiki/Mode">Infinitode 2</a> deja adelantar oleadas y reserva su modo Endless para quien llega al nivel 5.8; sus marcadores endless se limitan a 45 minutos por partida.</p>
<p>En Normal hay {normalWaveRange} oleadas por misión de campaña. La ficha de cada misión muestra el número exacto antes de entrar. No hay esperas obligatorias: la duración cambia según cómo prepares las defensas y cuánto tardes en decidir.</p>
<p>Resistencia mantiene su propio recorrido de 8–14 oleadas en dos fases. Al pasar a la Fase 2, conservas tus defensas, materiales y mejoras. Los accesos cambian en mapas con varias entradas; Puente Verde conserva su único acceso. Todos los mapas reciben escoltas élite y un Coloso extra en el cierre. Los envíos de suministros suben a los niveles 6 y 7 (+78 y +94) y la Chatarra da +1 de cada material, incluido el nuevo Latón (+15% de daño en una torre).</p>
<h3>Qué tiene sentido al rejugar</h3>
<p>En los foros hay jugadores que <a href="https://www.reddit.com/r/kingdomrush/comments/1iqtaz1/kingdom_rush_5_replayability/">vuelven por los retos y las reglas</a> y otros que dicen que <a href="https://www.reddit.com/r/btd6/comments/1en9l47/hot_take_most_of_the_game_takes_too_long_to_play/">las rondas largas pesan cuando ya está todo decidido</a>. Son opiniones, no una encuesta. Cada ficha separa los retos cortos de Resistencia y te dice el número de oleadas y la regla antes de entrar. Ninguno es un paso obligatorio para seguir la ruta.</p>
<h3>Arte que ayuda a jugar</h3>
<p>En <a href="https://www.kingdomrush.com/kingdom-rush-frontiers">Kingdom Rush Frontiers</a>, el camino claro destaca entre la vegetación y las torres se reconocen por la silueta. En Bastión, el búnker de Guardia es bajo y ancho, Mortero termina en una boca circular y Tesla tiene dos puntas.</p>
<p>En las <a href="https://impress.games/press-kit/ninjakiwi/bloons-td-6">capturas de Bloons TD 6</a>, los iconos y precios de las torres se leen en su propio panel durante el combate. En Bastión, cada carta usa la misma figura que ves en el tablero; el Élite destaca por el rombo con estrella, no solo por el oro.</p>
<p>La <a href="https://www.mobygames.com/game/39581/defense-grid-the-awakening/screenshots/">vista táctica de Defense Grid</a> separa alcance y terreno. En Bastión, el círculo de un mecanismo se ve tenue al preparar la oleada y gana fuerza cuando tiene blancos. Si ya gastaste la carga, no queda otro círculo activo.</p>
<h3>Qué cambia al mejorar una defensa</h3><p><a href="https://www.bloonswiki.com/Tower">Bloons TD 6</a> da ventajas activas a ciertas mejoras, y <a href="https://steamcommunity.com/sharedfiles/filedetails/?id=3297816803">las torres de Kingdom Rush 5: Alliance</a> tienen habilidades que cambian su función. Aquí puedes elegir dónde gastar una sola carga de torre por oleada: contra un blindado, contra un grupo o para ganar tiempo.</p><h3>Por qué hay una ruta de campaña</h3><p>Como en <a href="https://www.kingdomrushalliance.com/strategy-guide/">Kingdom Rush 5: Alliance</a>, la ruta marca la siguiente misión y una victoria abre variantes del mismo mapa. Aquí ninguna medalla extra es obligatoria: un triunfo basta. En Juego libre puedes saltar al Dique o a otros capítulos sin repetir lo anterior; la Fundición conserva su desbloqueo del Dique.</p><p><a href="https://www.thegamer.com/kingdom-rush-5-alliance-td-best-campaign-stages/">Kingdom Rush: Ravaged Outskirts</a> acorta la ruta cuando se talan los árboles. En Dique Marea el tramo central se abre, se cierra y vuelve a abrir. <a href="https://www.bloonswiki.com/Muddy_Puddles">Bloons TD 6: Muddy Puddles</a> alterna carriles por ronda: Fundición Roja separa las vías hasta el último patio para que cubrir un lado no resuelva el otro. El Coloso final acelera cuando pierde media vida. <a href="https://naavik.co/deep-dives/arknights-tower-defense-redefined/">Arknights</a> conecta cada victoria con una siguiente misión; aquí la victoria en el Dique abre la Fundición.</p><h3>Vías y barrancos</h3><p>Los cinco terrenos anteriores tienen un nuevo sector y dos puestos más. Estación Delta te deja elegir cuál de sus dos barreras cerrar. En Cañón del Eco puedes esperar a que varios grupos se junten y activar el derrumbe. Los mecanismos tienen su propia carga y no gastan energía.</p><h3>Qué diferencia a Bastión</h3><p>Se juega en vertical, directo desde el enlace y sin compras. El capítulo nuevo y los retos dan más partidas distintas sin convertir cada misión en una maratón. No tiene la escala de contenidos de esos juegos.</p><p>Selección: <a href="https://minireview.io/top-mobile-games/best-tower-defense-games-on-mobile">MiniReview</a>, <a href="https://www.thegamer.com/best-mobile-tower-defense-games-ios-android/">TheGamer</a> y <a href="https://www.androidauthority.com/best-android-tower-defense-games-542624/">Android Authority</a>. Diseño contrastado con fichas oficiales y un <a href="https://www.reddit.com/r/iosgaming/comments/nxss2h/bloons_vs_kingdom_rush_vs_infinitode_the_battle/">debate de jugadores</a> (opiniones, no una encuesta). Diciembre de 2026.</p></div></details><p className="ba-fine">Diorama ficticio inspirado en el equipo de los años 40 · Sonido de campo</p><details className="ba-credits"><summary>Créditos de arte y sonido</summary><p><a href="https://kenney.nl/assets/nature-kit" target="_blank" rel="noreferrer">Nature Kit (Kenney)</a> y <a href="https://quaternius.com/packs/animatedtanks.html" target="_blank" rel="noreferrer">Animated Tanks (Quaternius)</a> · <a href="https://creativecommons.org/publicdomain/zero/1.0/" target="_blank" rel="noreferrer">CC0 1.0</a>.</p><p>Sonido: <a href="https://opengameart.org/content/50-rpg-sound-effects" target="_blank" rel="noreferrer">Kenney</a>, <a href="https://opengameart.org/content/25-cc0-bang-firework-sfx" target="_blank" rel="noreferrer">rubberduck</a> y <a href="https://bigsoundbank.com/wind-in-tall-grass-s0908.html" target="_blank" rel="noreferrer">Joseph Sardin</a> (CC0, editados). Efectos adicionales de combate generados para Bastión.</p></details></div></div></main>;
}
const covers: ReturnType<typeof create>[]=[];
function cover(map:number){if(covers[map])return covers[map];const m=create(map,false);[0,3,7].forEach((i,k)=>{m.cash=500;build(m,i,k);});m.fx=[];if(map<3)for(const [i,xy] of [[0,[map===0?136:map===1?75:346,73]],[1,[map===0?265:map===1?155:285,117]],[2,[map===0?343:map===1?214:157,165]],[3,[map===0?343:map===1?214:135,223]]] as any){m.enemies.push({type:i,id:i,x:xy[0],y:xy[1],a:i===1?0:Math.PI/2,hp:1,max:1,flash:0,slowTime:0,freeze:0});}return covers[map]=m;}
