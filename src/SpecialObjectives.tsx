import React from 'react';
import {deadline,objectiveSites,objectiveStatus,RECOVERY_GOAL,SIGNAL_SECONDS} from './special-missions.mjs';
import {extraObjective} from './special-maps.mjs';
import {CRATE_MAP,CRATE_SURVIVE,crateSites} from './five-crates.mjs';
import crateIcons from './five-crate-icons.mjs';
import type {create} from './engine.mjs';

type Run=ReturnType<typeof create>;
const countdown=(seconds:number)=>Math.max(0,Math.ceil(seconds));
const letters='ABCD';

export function SpecialObjective({run,onUse}:{run:Run;onUse:(i:number)=>void}){
 const o=run.objective;if(!o)return null;
 if(run.map===CRATE_MAP)return <CrateObjective run={run} onUse={onUse}/>;
 const def=extraObjective(run.map);if(def)return <FieldObjective run={run} def={def}/>;
 const recovery=o.id==='recovery',prep=run.phase==='prep';
 const depot=run.map===24?'Suministro':'Depósito',depots=run.map===24?'suministros':'depósitos';
 const timer=countdown(deadline(run)-run.last);
 const primary=recovery?`Recoge tres ${run.map===24?'suministros':'depósitos'}`:'Completa las dos señales';
 const tips=recovery?
   (prep?`Los ${depots} se abren al empezar. Si un enemigo se acerca, no puedes recogerlos.`:`Recoge los ${depots} cuando estén libres de enemigos.`):
   (prep?'Cada antena necesita 8 s seguidos. Si activas la otra o se acerca un enemigo, se corta la emisión.':o.reset!==null?`Antena ${letters[o.reset]} interrumpida. Reactívala al despejar la zona.`:'Activar la otra antena corta la emisión actual. Los enemigos cercanos también la cortan.');
 return <section className={`ba-objective ba-objective-${o.id}`} aria-label={primary}>
  <div className="ba-objective-head">
   <div><small>OBJETIVO</small><strong>{primary}</strong></div>
   <span className="ba-objective-count" aria-label={`${o.secured} de ${recovery?RECOVERY_GOAL:2}`}>{o.secured}/{recovery?RECOVERY_GOAL:2}</span>
   <span className="ba-objective-clock" data-urgent={!prep&&timer<=8}>{timer} s</span>
  </div>
  <p>{tips}</p>
  <div className="ba-objective-sites">
   {objectiveSites(run).map((site,i)=>{
    const state=objectiveStatus(run,i);
    const label=recovery?`${depot} ${letters[i]}`:`Antena ${letters[i]}`;
    const text=state==='done'?(recovery?'Recogido':'Enviada'):state==='expired'?'Cerrado':state==='jammed'?'Bloqueado':state==='active'?`Emitiendo: ${countdown(SIGNAL_SECONDS-o.charge)} s`:state==='ready'?(recovery?`Recoger · ${countdown(site.end-run.last)} s`:'Activar señal'):recovery?(prep?`Abre en el s ${site.start}`:`Abre en ${countdown(site.start-run.last)} s`):'En espera';
    const action=recovery?'Recoger':'Activar';
    return <button key={i} type="button" className="ba-btn" data-state={state} aria-label={`${action} ${recovery?'depósito':'antena'} ${letters[i]}: ${text}`} aria-disabled={state!=='ready'} onClick={()=>{if(state==='ready')onUse(i);}}>
     <strong>{label}</strong><span>{text}</span>{state==='active'&&<i className="ba-objective-meter" style={{width:`${o.charge/SIGNAL_SECONDS*100}%`}} aria-hidden="true"/>}
    </button>;
   })}
  </div>
 </section>;
}

function CrateObjective({run,onUse}:{run:Run;onUse:(i:number)=>void}){
 const prep=run.phase==='prep',o=run.objective!,remaining=countdown(CRATE_SURVIVE-run.last);
 return <section className="ba-objective ba-objective-five-crates" aria-label="Recoge los cinco refuerzos">
  <div className="ba-objective-head"><div><small>OPERACIÓN CINCO CAJAS</small><strong>{o.secured===5&&remaining?`Aguanta ${remaining} s`:'Recoge los cinco refuerzos'}</strong></div>
   <span className="ba-objective-count" aria-label={`${o.secured} de 5 refuerzos`}>{o.secured}/5</span><span className="ba-objective-clock" data-urgent={!prep&&deadline(run)-run.last<=8}>{countdown(deadline(run)-run.last)} s</span></div>
  {prep&&<p>Toca las cartas cuando estén listas. Recoge las cinco y resiste los primeros {CRATE_SURVIVE} s.</p>}
  <div className="ba-objective-sites ba-crate-sites">
   {crateSites.map((site,i)=>{
    const state=objectiveStatus(run,i),text=state==='done'?'Recogido':state==='ready'?'Recoger':state==='jammed'?'Bloqueado':state==='expired'?'Cerrado':prep?`Abre al s ${site.start}`:`En ${countdown(site.start-run.last)} s`;
    return <button key={site.kind} type="button" className="ba-btn" data-state={state} aria-label={`${site.label}: ${text}. ${site.effect}`} aria-disabled={state!=='ready'} onClick={()=>{if(state==='ready')onUse(i);}}>
     <img src={crateIcons[site.kind]} alt="" width="35" height="26"/><strong className="ba-crate-label">{site.label}</strong><strong className="ba-crate-abbr" aria-hidden="true">{site.kind==='drill'?'Entreno':site.kind==='crate'?'Suminist.':site.label}</strong><span>{text}</span>
    </button>;
   })}
  </div>
 </section>;
}

function FieldObjective({run,def}:{run:Run;def:NonNullable<ReturnType<typeof extraObjective>>}){
 const o=run.objective!;
 const prep=run.phase==='prep';
 const heavy=run.enemies.find(e=>e.type===3&&e.hp>0);
 const next=run.queue?run.queue.length-run.cue+run.enemies.length:0;
 const chips=def.id==='hunt'?[heavy?`Vida del Coloso: ${Math.ceil(heavy.hp)}`:'Coloso en camino',heavy?`${Math.max(0,Math.round((1-heavy.d/def.value)*100))}% hasta la barrera`:'Barrera roja marcada']:
  def.id==='reserve'?[`Reserva: ${run.cash}/${def.goal}`,run.cash>=def.goal?'Objetivo de reserva cubierto':`Faltan ${def.goal-run.cash}`]:
  def.id==='blockade'?[`Fugas: ${run.leaks}`,prep?'Un solo fallo termina la misión':`Enemigos restantes: ${next}`]:
  def.id==='combo'?[`Combo: ${o.secured}/${def.goal}`,`Energía: ${Math.floor(run.energy)} · combo cuesta 77`]:
  [`Baliza A: ${o.counts[0]}/${def.goal}`,`Baliza B: ${o.counts[1]}/${def.goal}`];
 return <section className={`ba-objective ba-objective-${def.id}`} aria-label={def.short}>
  <div className="ba-objective-head"><div><small>OBJETIVO</small><strong>{def.short}</strong></div></div>
  <p>{prep?def.objective:def.brief}</p>
  <div className="ba-objective-metrics">{chips.map((text,i)=><span key={i}>{text}</span>)}</div>
 </section>;
}

export function objectiveResult(run:Run){
 const o=run.objective;if(!o)return null;
 if(run.map===CRATE_MAP)return {title:o.result==='won'?'Cinco Cajas completada':'Extracción fallida',text:`${o.result==='breach'?'El bastión cayó. ':o.result==='timeout'?'Se cerró la extracción. ':''}Refuerzos recogidos: ${o.secured} de 5.`};
 const def=extraObjective(run.map);
 if(def){
  const won=o.result==='won', breach=o.result==='breach'?'El bastión cayó. ':'';
  if(o.id==='hunt')return {title:won?'Coloso interceptado':'Intercepción fallida',text:won?'El Coloso cayó antes de cruzar la barrera.':breach||(o.result==='passed'?'El Coloso cruzó la barrera roja.':'El Coloso no cayó a tiempo.')};
  if(o.id==='reserve')return {title:won?'Reserva asegurada':'Reserva insuficiente',text:`${breach}Terminaste con ${run.cash} suministros. El objetivo era ${def.goal}.`};
  if(o.id==='blockade')return {title:won?'Cerrojo intacto':'Cerrojo roto',text:won?'No pasó ningún enemigo.':`${run.leaks} ${run.leaks===1?'enemigo cruzó':'enemigos cruzaron'} la última puerta.`};
  if(o.id==='combo')return {title:won?'Tormenta desatada':'Tormenta incompleta',text:`${breach}Bajas con Pulso y Cometa: ${Math.min(o.secured,def.goal)} de ${def.goal}.`};
  return {title:won?'Balizas encendidas':'Balizas apagadas',text:`${breach}Baliza A: ${o.counts[0]}/${def.goal}. Baliza B: ${o.counts[1]}/${def.goal}.`};
 }
 const recovery=o.id==='recovery';
 const score=recovery?(run.map===24?`Suministros recogidos: ${o.secured} de ${RECOVERY_GOAL}.`:`Depósitos recuperados: ${o.secured} de ${RECOVERY_GOAL}.`):`Antenas completadas: ${o.secured} de 2.`;
 if(o.result==='won')return {title:recovery?(run.map===24?'Maniobra completada':'Suministros recuperados'):'Señal transmitida',text:score};
 const reason=o.result==='breach'?'El bastión cayó.':o.result==='missed'?'Cerraron demasiados depósitos.':recovery?'Se cerró el paso.':'Se acabó el tiempo.';
 return {title:recovery?'Recuperación fallida':'Señal interrumpida',text:`${reason} ${score}`};
}
