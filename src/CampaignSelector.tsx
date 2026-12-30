import {BoardThumbnail} from './BoardThumbnail';
import {CAMPAIGN_IDS,EXPANSION_BRIEFS,expansionIndex} from './long-campaign.mjs';
import React from 'react';
import {MAPS,RELAY_MAP,RELAY_NAME,RELAY_RULE} from './engine.mjs';
import {SPECIAL_MISSIONS} from './special-missions.mjs';
import {FORK_MAP} from './fork.mjs';
import {campaignChapters,campaignModes,missionVariants,replayLock,resultKey,routeLock,fieldReward} from './campaign.mjs';

type Entry={medals:number;hp:number;kills:number};
type Variant=(typeof missionVariants)[number][number];
export const symbols=(n:number)=>'★'.repeat(n)+'☆'.repeat(3-n);
const ordinal=(i:number)=>String(CAMPAIGN_IDS.indexOf(i)+1).padStart(2,'0');
const mapMedals=(records:Record<string,Entry>,i:number)=>Math.max(0,...campaignModes.map(m=>records[resultKey(i,m)]?.medals||0));

type Props={free:boolean;specials:boolean;openSpecials:()=>void;ready:boolean; switchMode:(free:boolean)=>void; chosen:number|null; openFreeMap:(i:number)=>void; openMap:(i:number,variantId?:string)=>void; closeMap:()=>void; launch:(i:number,variant:Variant)=>void; progress:{cleared:boolean[];frontier:number;next:number|null;count:number}; records:Record<string,Entry>; storage:string; relay:{best:{hp:number;leaks:number}|null;launch:()=>void}; launchSpecial:(map:number)=>void; upgrades:{free:number;open:()=>void};};
export function CampaignSelector({free,specials,openSpecials,ready,switchMode,chosen,openFreeMap,openMap,closeMap,launch,progress,records,storage,relay,launchSpecial,upgrades}:Props){
 const next=progress.next;
 const header=specials?'Misiones especiales':free?'Juego libre':'Ruta de campaña';
 const chapterIndex=chosen===null?-1:campaignChapters.findIndex(c=>c.maps.includes(chosen));
 const relayCard=<article className="ba-variant ba-relay-card"><span className="ba-atlas-kicker">PUZLE TÁCTICO · 2 OLEADAS</span><h3>{RELAY_NAME}</h3><p>{RELAY_RULE}</p><small>Marca personal, sin medallas ni puntos.</small>{relay.best&&<small className="ba-variant-medals">Mejor marca: {relay.best.leaks} {relay.best.leaks===1?'fuga':'fugas'} · {relay.best.hp} de vida</small>}<button type="button" className="ba-btn ba-gold" onClick={relay.launch}>Jugar Relevo</button></article>;
 return <section className="ba-atlas" aria-label={header}>
  {!free&&!specials&&chosen===null&&next!==null&&<button type="button" className={`ba-next-card ba-map${next}`} onClick={()=>openMap(next)}><BoardThumbnail map={next}/><span className="ba-node">{ordinal(next)}</span><span><small>SIGUIENTE MISIÓN · {missionVariants[next][0].waves} OLEADAS</small><strong>{MAPS[next].name}</strong></span><span aria-hidden="true" className="ba-atlas-arrow">›</span></button>}
  <div className="ba-atlas-tabs" role="group" aria-label="Cómo quieres elegir misión">
   <button type="button" className="ba-btn" aria-pressed={!free&&!specials} onClick={()=>switchMode(false)}>Campaña</button>
   <button type="button" className="ba-btn" aria-pressed={free&&!specials} onClick={()=>switchMode(true)}>Juego libre</button>
   <button type="button" className="ba-btn ba-specials-tab" aria-pressed={specials} onClick={openSpecials}>Misiones especiales</button>
   <button type="button" className="ba-btn ba-upgrades-tab" onClick={upgrades.open}>Mejoras{upgrades.free>0&&<span className="ba-points-badge" aria-label={`${upgrades.free} ${upgrades.free===1?'punto':'puntos'} de mejora disponibles`}>{upgrades.free}</span>}</button>
  </div>
  {specials?<>
   <div className="ba-atlas-intro ba-specials-intro"><span className="ba-atlas-kicker">ARCHIVO DE OPERACIONES</span><h2 tabIndex={-1} id="ba-selector-title">Misiones especiales</h2><p>Cada misión tiene su propio objetivo. Puedes jugarlas en cualquier orden, sin cambiar tu progreso de campaña.</p></div>
   <div className="ba-specials-list">{[SPECIAL_MISSIONS.at(-1)!,...SPECIAL_MISSIONS.slice(0,-1)].map(m=><article key={m.id} className={`ba-variant ba-relay-card ba-${m.id}-card`}>
    <span className="ba-atlas-kicker">{m.tag}</span><h3>{m.title}</h3><BoardThumbnail map={m.map}/><p><b>Objetivo:</b> {m.objective}</p><p>{m.brief}</p>
    <button type="button" className="ba-btn ba-gold" onClick={()=>launchSpecial(m.map)}>{m.action}</button>
   </article>)}</div>
  </>:chosen===null?<>
   <div className="ba-atlas-intro"><span className="ba-atlas-kicker">{free?'ARCHIVO DE MISIONES':`${progress.count} DE ${CAMPAIGN_IDS.length} MAPAS SUPERADOS`}</span><h2 tabIndex={-1} id="ba-selector-title">{header}</h2><p>{free?'Salta a otro capítulo o prueba un reto sin seguir la ruta.':'Seis capítulos y quince mapas. Una victoria basta para avanzar y abrir las variantes de ese mapa.'}</p></div>
   {free&&<button type="button" className="ba-next-card ba-basin-card ba-map9" onClick={()=>openMap(FORK_MAP)}><span className="ba-node">✦</span><span><small>MAPA GRANDE · 3 FRENTES</small><strong>{MAPS[FORK_MAP].name}</strong></span><span aria-hidden="true" className="ba-atlas-arrow">›</span></button>}
   {free&&relayCard}

   {!free&&next===null&&<p className="ba-route-complete">Has superado los quince mapas. Vuelve a uno para probar otras reglas o mejorar tu marca.</p>}
   {!free&&<a href="#ba-mission-list" className="ba-atlas-jump" onClick={e=>{e.preventDefault();document.getElementById('ba-mission-list')?.focus();}}>Todas las misiones <span aria-hidden="true">↓</span></a>}
   <div className="ba-atlas-path" tabIndex={-1} id="ba-mission-list">{campaignChapters.map((chapter,k)=><section key={chapter.name} className="ba-atlas-chapter" aria-label={`Capítulo ${k+1}: ${chapter.name}`}>
    <h3><span>CAP. {k+1}</span> {chapter.name}</h3>
    <ol start={CAMPAIGN_IDS.indexOf(chapter.maps[0])+1}>{chapter.maps.map(i=>{
     const locked=routeLock(i,progress,free), medals=mapMedals(records,i);
     const status=locked?'Bloqueada':progress.cleared[i]?'Superada':!free&&i===next?'Siguiente':'Disponible';
     return <li key={i}><button type="button" className={`ba-route-node ba-map${i}${locked?' ba-route-locked':''}${!free&&i===next?' ba-route-next':''}`} onClick={()=>openMap(i)}><BoardThumbnail map={i}/><span className="ba-node">{ordinal(i)}</span><span><strong>{MAPS[i].name}</strong><small>{locked??status}</small></span>{medals>0&&<span className="ba-route-stars" aria-label={`${medals} de 3 medallas`}>{symbols(medals)}</span>}<span aria-hidden="true" className="ba-atlas-arrow">›</span></button></li>;
    })}</ol>
   </section>)}</div>
   {free&&<section className="ba-atlas-shortcuts" aria-label="Acceso rápido a retos"><h3>Retos de campo</h3><p>Tres oleadas con reglas propias. Gana puntos de mejora al superar un reto y al conseguir sus tres medallas.</p><div>{missionVariants.flatMap((vs,i)=>vs.filter(v=>v.id.startsWith('reto:')).map(v=><button key={v.id} type="button" className="ba-btn" onClick={()=>openMap(i,v.id)}>{v.name}</button>))}</div></section>}
  </>:<>
   <button type="button" className="ba-btn ba-atlas-back" onClick={closeMap}>‹ {free?'Volver a juego libre':'Todas las misiones'}</button>
   <div className={`ba-mission-banner ba-map${chosen}`}><BoardThumbnail map={chosen}/><span className="ba-atlas-kicker">{chosen===FORK_MAP?'JUEGO LIBRE · MAPA GRANDE':chapterIndex<0?'MISIÓN ESPECIAL':`CAP. ${chapterIndex+1} · ${campaignChapters[chapterIndex].name.toUpperCase()} · ${ordinal(chosen)}`}</span><h2 tabIndex={-1} id="ba-selector-title">{MAPS[chosen].name}</h2><p>{MAPS[chosen].desc}</p></div>
   {expansionIndex(chosen)>=0&&<div className="ba-route-brief ba-expansion-story"><strong>En el frente</strong><p>{EXPANSION_BRIEFS[expansionIndex(chosen)]}</p></div>}
   {chosen===RELAY_MAP&&relayCard}
   {chosen!==FORK_MAP&&routeLock(chosen,progress,free)?<div className="ba-route-brief"><strong>Misión bloqueada</strong><p>{routeLock(chosen,progress,free)}</p>{!free&&<button type="button" className="ba-btn" onClick={()=>openFreeMap(chosen)}>Ver en juego libre</button>}</div>:<>
    {!free&&<p className="ba-atlas-note">{progress.cleared[chosen]?'Mapa superado. Sus variantes ya están abiertas.':'Gana en Casual, Normal o Veterano para abrir las variantes de este mapa.'}</p>}
    <div className="ba-variants" aria-label="Formas de jugar">{missionVariants[chosen].map(v=>{
     const lock=replayLock(chosen,v,progress,free),best=records[resultKey(chosen,v.id)];
     const reward=v.id.startsWith('reto:')?fieldReward(best):null;
     return <article className={`ba-variant${v.id==='Normal'?' ba-variant-lead':''}${lock?' ba-variant-locked':''}`} key={v.id} id={`ba-variant-${v.id}`} tabIndex={-1}><span className="ba-atlas-kicker">{chosen===FORK_MAP?'Juego libre':v.group} · {v.waves} oleadas</span><h3>{v.name}</h3><p>{chosen===FORK_MAP?(v.id==='Veterano'?'Menos suministros y vida; los enemigos aguantan más. No suma puntos de campaña.':'Cuatro oleadas. Usa el desvío antes de la oleada y alterna las máquinas del canal. No suma puntos de campaña.'):v.rule}</p>{best&&<small className="ba-variant-medals">Mejor marca: <span aria-label={`${best.medals} de 3 medallas`}>{symbols(best.medals)}</span> · {best.hp} de vida</small>}{reward!==null&&<small className="ba-variant-reward">{reward===0?'Mejoras: +1 punto por ganar y +1 extra con tres medallas.':reward===1?'Mejoras: 1 de 2 puntos. Consigue tres medallas para ganar el último.':'Mejoras: 2 de 2 puntos conseguidos.'}</small>}{lock?<small className="ba-variant-note">{lock}</small>:<button type="button" className={`ba-btn${v.id==='Normal'?' ba-gold':''}`} disabled={!ready} onClick={()=>launch(chosen,v)}>Jugar <span>{v.name}</span></button>}</article>;
    })}</div>
   </>}
  </>}
  <p className="ba-atlas-storage" role="status">{storage}</p>
 </section>;
}
