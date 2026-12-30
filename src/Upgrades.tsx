import React,{useEffect,useRef,useState} from 'react';
import {TREES,nodeById,unlocked,totalSpent} from './upgrades.mjs';

type Props={
 meta:string[];
 points:number;          // puntos ganados por victorias
 medals:[number,number]; // [medallas conseguidas, medallas totales]
 onBuy:(id:string)=>void;
 onUndo:()=>void;
 onReset:()=>void;
 onClose:()=>void;
 storage:string;
};
const focusables='button:not(:disabled),a[href],summary,[tabindex]:not([tabindex="-1"])';
// Original vector icons for glyphs missing in hosted Chromium fonts (t1 '⌖', b3 '⛨').
const VECTOR_ICONS:Record<string,React.ReactNode>={
 t1:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="6.5"/><path d="M12 2.5v5M12 16.5v5M2.5 12h5M16.5 12h5"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/></svg>,
 b3:<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"><path d="M12 2.5l7.5 2.8v5.4c0 4.6-3.2 8.1-7.5 10.3-4.3-2.2-7.5-5.7-7.5-10.3V5.3z"/><path d="M12 7v9.5M7.6 10.8h8.8"/></svg>,
};
export function Upgrades({meta,points,medals,onBuy,onUndo,onReset,onClose,storage}:Props){
 const [picked,setPicked]=useState<string|null>(null);
 const [resetReview,setResetReview]=useState<string|null>(null);
 const signature=JSON.stringify(meta);
 const confirmReset=resetReview===signature;
 const spent=totalSpent(meta),free=points-spent;
 const node=picked?nodeById(picked):null;
 const root=useRef<HTMLDivElement>(null);
 const panelRef=useRef<HTMLDivElement>(null);
 const closeRef=useRef<HTMLButtonElement>(null);
 useEffect(()=>{const recenter=()=>panelRef.current?.scrollIntoView({block:'nearest'});const id=requestAnimationFrame(()=>{recenter();closeRef.current?.focus({preventScroll:true});});const t=setTimeout(recenter,350);return ()=>{cancelAnimationFrame(id);clearTimeout(t);};},[]);
 const stateOf=(id:string)=>meta.includes(id)?'owned':unlocked(meta,id)?'open':'locked';
 function pick(id:string){setResetReview(null);setPicked(prev=>prev===id?null:id);}
 function trapTab(e:React.KeyboardEvent<HTMLDivElement>){
  if(e.key==='Escape'){e.stopPropagation();onClose();return;}
  if(e.key!=='Tab')return;
  const items=Array.from(root.current?.querySelectorAll<HTMLElement>(focusables)??[]);
  const current=items.findIndex(el=>el===document.activeElement);
  const next=e.shiftKey?items.at(-1):items[0];
  if(current<0||current===(e.shiftKey?0:items.length-1)){e.preventDefault();next?.focus();}
 }
 return <div className="ba-upgrades-backdrop" role="dialog" aria-modal="true" aria-label="Sala de mejoras" ref={root} onKeyDown={trapTab}>
  <div className="ba-upgrades" ref={panelRef}>
   <i className="ba-frame-corner ba-fc-tl" aria-hidden="true"/><i className="ba-frame-corner ba-fc-tr" aria-hidden="true"/><i className="ba-frame-corner ba-fc-bl" aria-hidden="true"/><i className="ba-frame-corner ba-fc-br" aria-hidden="true"/>
   <div className="ba-upgrades-banner" aria-hidden="true"><span>MEJORAS</span></div>
   <button type="button" className="ba-upgrades-close" aria-label="Cerrar la sala de mejoras" ref={closeRef} onClick={onClose}>✕</button>
   <div className="ba-upgrades-topline">
    <span className="ba-upgrades-stars" aria-label={`${medals[0]} de ${medals[1]} medallas de misión`}>★ {medals[0]}<small>/{medals[1]}</small><em>MEDALLAS</em></span>
    <span className="ba-upgrades-points" aria-label={`${free} puntos de mejora disponibles`}><b>{free}</b><em>PUNTOS</em></span>
   </div>
   <div className="ba-upgrades-mid">
   <div className={`ba-upgrades-tip${node?' ba-tip-open':''}`} aria-live="polite">
    {node?<>
     <div className="ba-tip-copy">
      <strong>{node.name} <span className="ba-tip-cost" aria-label={`cuesta ${node.cost} ${node.cost===1?'punto':'puntos'}`}>{'★'.repeat(node.cost)}</span></strong>
      <p>{node.detail} {stateOf(node.id)==='owned'?'Ya está activa en todas las misiones.':stateOf(node.id)==='locked'?'Activa primero la mejora anterior de esta rama.':''}</p>
     </div>
     {stateOf(node.id)==='owned'
      ?<span className="ba-sheet-owned">ACTIVA ✓</span>
      :<button type="button" className="ba-btn ba-sheet-buy" disabled={stateOf(node.id)!=='open'||free<node.cost} onClick={()=>onBuy(node.id)}>
        {stateOf(node.id)==='open'?(free>=node.cost?'DESBLOQUEAR':'SIN PUNTOS'):'BLOQUEADA 🔒'}
       </button>}
    </>:<div className="ba-sheet-hint"><p>Toca una mejora para ver qué hace.</p><details className="ba-upgrade-rules"><summary>Cómo se ganan los puntos</summary><p>Primera victoria por mapa: 3 puntos en Casual o Normal (premio compartido), 2 en Veterano y 1 en Operación. En cada reto de campo: 1 por ganar y 1 más con tres medallas.</p></details></div>}
   </div>
   <div className="ba-upgrades-trees" role="group" aria-label="Ramas de mejora">
    {TREES.map(tree=><div className="ba-tree" key={tree.id} aria-label={`Rama ${tree.name}`}>
     <ol>
      {[...tree.nodes].reverse().map((n,i)=>{
       const st=stateOf(n.id);
       return <li key={n.id}>
        {i>0&&<i className={`ba-tree-link${meta.includes(tree.nodes[tree.nodes.length-i])?' ba-tree-link-on':''}`} aria-hidden="true"/>}
        <button type="button"
         className={`ba-node ba-node-${st}${picked===n.id?' ba-node-picked':''}`}
         aria-pressed={picked===n.id}
         aria-label={`${n.name}. ${st==='owned'?'Mejora activa':st==='open'?`Disponible por ${n.cost} ${n.cost===1?'punto':'puntos'}`:'Bloqueada: activa la mejora anterior'}`}
         onClick={()=>pick(n.id)}>
         <span className="ba-node-icon" aria-hidden="true">{VECTOR_ICONS[n.id]??n.icon}</span>
         <strong className="ba-node-name">{n.name}</strong><small className="ba-node-status">{st==='owned'?'Activa':st==='locked'?'Bloqueada':`${n.cost} ${n.cost===1?'punto':'puntos'}`}</small>{st==='owned'&&<span className="ba-node-check" aria-hidden="true">✓</span>}
         {st==='locked'&&<span className="ba-node-lock" aria-hidden="true">🔒</span>}
        </button>
       </li>;
      })}
     </ol>
     <div className={`ba-tree-root${tree.nodes.some(n=>meta.includes(n.id))?' ba-tree-root-on':''}`} aria-hidden="true"><span>{tree.icon}</span><small>{tree.name}</small></div>
    </div>)}
   </div>
   </div>
   <div className="ba-upgrades-foot">
    <span className="ba-foot-stars" aria-label={`${free} puntos disponibles`}>★ {free}</span>
    <small className="ba-upgrades-storage" role="status">{storage}</small>
    <div className="ba-foot-btns">
     <button type="button" className={`ba-btn ba-metal${confirmReset?' ba-reset-armed':''}`} disabled={meta.length===0} onClick={()=>{
      if(confirmReset){onReset();setResetReview(null);setPicked(null);}else setResetReview(signature);
     }}>{confirmReset?'¿SEGURO?':'REINICIAR'}</button>
     <button type="button" className="ba-btn ba-metal" disabled={meta.length===0} onClick={()=>{setResetReview(null);onUndo();}}>DESHACER</button>
     <button type="button" className="ba-btn ba-metal ba-done" onClick={onClose}>HECHO</button>
    </div>
   </div>
  </div>
 </div>;
}
