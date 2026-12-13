import React,{useEffect,useRef,useState} from 'react';
import {archiveArt} from './art.mjs';
import {preloadSprites,towerAtlas,enemyAtlas} from './roster-sprites.mjs';
import {TOWERS,EN,GUNNER,ROCKET,ALLIED_TANK,enemyCounter,create} from './engine.mjs';
import {HEROES,ACHIEVEMENTS} from './field.mjs';
export function FieldArt({group,entry}:{group:string;entry:number|string}){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{let live=true;const paint=()=>{const c=ref.current?.getContext('2d');if(c){c.setTransform(2,0,0,2,0,0);archiveArt(c,group,entry);}};paint();const atlas=group==='enemy'?enemyAtlas(Number(entry)):group==='field'?towerAtlas(Number(entry)):null;if(atlas)void preloadSprites([atlas]).then(()=>{if(live)paint();});return()=>{live=false};},[group,entry]);
 return <canvas key={`${group}:${entry}`} className="ba-file-art" ref={ref} width={144} height={126} aria-hidden="true"/>;
}
const refMission=create();
const book=[
 {id:'field',label:'Defensas',entries:TOWERS.map((t,i)=>({name:t.name,i,subtitle:`${t.price} suministros`,detail:i===3?'Despliega 3 soldados en la ruta más cercana. Cada uno detiene un enemigo terrestre. No pueden detener Colosos ni voladores.':i===0?'Fuego rápido. Prioriza a las Avispas aunque haya enemigos de tierra más cerca del bastión.':i===1?'Golpea a varios blancos terrestres. La onda no alcanza voladores.':i===GUNNER?'Un soldado cubre curvas a corta distancia: cada ráfaga alcanza hasta tres enemigos terrestres cercanos. Flojo contra coraza.':i===ROCKET?'Un soldado con bazuca dispara despacio a un blanco terrestre y prioriza Colosos y Blindados. No hace daño en área.':i===ALLIED_TANK?'Puede cambiar a un puesto libre entre oleadas sin coste y conserva sus mejoras. No se mueve en combate ni alcanza voladores.':'La descarga atraviesa coraza y alcanza a las Avispas. La rama Cadena marca a blancos secundarios.',extra:t.branch.join(' · ')}))},
 {id:'enemy',label:'Enemigos',entries:EN.map((e,i)=>({name:e.name,i,subtitle:`${e.hurt} ${e.hurt===1?'punto perdido':'puntos perdidos'} si se cuela`,detail:enemyCounter(refMission,i),extra:i===5?'Volador · No baja al suelo.':i===3?'Ni la patrulla del Cuartel ni el control cuerpo a cuerpo lo detienen.':e.armored?'Coraza física.':e.resist?'Resiste la ralentización.':'Unidad de tierra.'}))},
 {id:'hero',label:'Héroes',entries:HEROES.map(h=>({name:h.name,i:h.id,subtitle:h.role,detail:h.description,extra:`${h.ability} · se desbloquea al nivel 2.`}))},
];
export function FieldPanels({kind,close,selected,select,ready,awards,saveMessage}:{kind:'heroes'|'book'|'awards';close:()=>void;selected:string;select:(id:string)=>void;ready:boolean;awards:string[];saveMessage:string}){
 const [section,setSection]=useState(0),[page,setPage]=useState(0);
 const heading=useRef<HTMLHeadingElement>(null);useEffect(()=>heading.current?.focus({preventScroll:true}),[]);
 const chapter=book[section],entry=chapter.entries[page];
 return <section className={'ba-field-panel ba-field-'+kind} aria-labelledby="ba-field-title" onKeyDown={e=>{if(e.key==='Escape'){e.stopPropagation();close();}else if(kind==='book'&&(e.key==='ArrowLeft'||e.key==='ArrowRight')){e.preventDefault();setPage(p=>Math.max(0,Math.min(chapter.entries.length-1,p+(e.key==='ArrowRight'?1:-1))));}}}>
  <div className="ba-field-head"><span className="ba-index">{kind==='book'?'CUADERNO DEL FRENTE':kind==='awards'?'VITRINA DEL BASTIÓN':'PUESTO DE MANDO'}</span><button className="ba-btn" type="button" onClick={close}>Volver</button></div>
  <h2 ref={heading} id="ba-field-title" tabIndex={-1}>{kind==='heroes'?'Sala del Héroe':kind==='book'?'Enciclopedia de campaña':'Logros'}</h2>
  {kind==='heroes'&&<><p>Elige quién te acompaña. En cada misión tu héroe empieza en nivel 1. Gana experiencia al hacer daño, aprende su habilidad al nivel 2 y se mueve donde le marques.</p><div className="ba-roster" aria-label="Elige héroe">{HEROES.map(h=><article className={selected===h.id?'ba-roster-picked':''} key={h.id}>
   <FieldArt group="hero" entry={h.id}/><div><h3>{h.name}</h3><small>{h.role}</small><p><b>{h.ability}.</b> {h.description}</p><button className="ba-btn" type="button" disabled={!ready} aria-pressed={selected===h.id} onClick={()=>select(h.id)}>{selected===h.id?`${h.name} al mando`:`Elegir a ${h.name}`}</button></div>
  </article>)}</div><p className="ba-field-storage" role="status">{saveMessage}</p></>}
  {kind==='book'&&<><div className="ba-book-index" role="group" aria-label="Capítulos de la enciclopedia">{book.map((b,i)=><button type="button" className="ba-btn" key={b.id} aria-pressed={section===i} onClick={()=>{setSection(i);setPage(0);}}>{b.label}</button>)}</div><div className="ba-book-page" aria-live="polite"><div className="ba-book-plate" data-plate={chapter.id}><FieldArt group={chapter.id} entry={entry.i}/><span>{chapter.label.toUpperCase()} {String(page+1).padStart(2,'0')}</span></div><div><h3>{entry.name}</h3><p className="ba-book-sub">{entry.subtitle}</p><p>{entry.detail}</p><p className="ba-book-extra">{entry.extra}</p></div></div><div className="ba-book-turn"><button className="ba-btn" type="button" aria-label="Página anterior" disabled={page===0} onClick={()=>setPage(p=>p-1)}>‹ Anterior</button><span>{page+1} / {chapter.entries.length}</span><button className="ba-btn" type="button" aria-label="Página siguiente" disabled={page===chapter.entries.length-1} onClick={()=>setPage(p=>p+1)}>Siguiente ›</button></div></>}
  {kind==='awards'&&<><p>{ACHIEVEMENTS.filter(a=>awards.includes(a.id)).length} de {ACHIEVEMENTS.length} conseguidos. Los logros de combate se registran al cumplirlos.</p><ul className="ba-award-list">{ACHIEVEMENTS.map(a=><li key={a.id} data-earned={awards.includes(a.id)}><span aria-hidden="true">{awards.includes(a.id)?'★':'☆'}</span><div><h3>{a.name}</h3><p>{a.detail}</p></div><small>{awards.includes(a.id)?'Conseguido':'Pendiente'}</small></li>)}</ul><p className="ba-field-storage" role="status">{saveMessage}</p></>}
 </section>;
}
