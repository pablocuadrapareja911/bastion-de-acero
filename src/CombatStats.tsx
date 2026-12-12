import {combatStats,enemyStats,enemyCounter,EN,DOCTRINES,canChooseDoctrine,MASTERY_DAMAGE,CHAIN_RADIUS,MORTAR_CORE,EXPOSURE} from './engine.mjs';
import type {create} from './engine.mjs';

type Game=ReturnType<typeof create>;
type Stats=ReturnType<typeof combatStats>;
const decimal=new Intl.NumberFormat('es-ES',{maximumFractionDigits:2});
export const shortStat=(n:number)=>decimal.format(n);
const pct=(mult:number)=>`${shortStat((1-mult)*100)}%`;
const duration=(n:number)=>`${shortStat(n)} s`;
const standardSlow=(a:Stats)=>`${pct(a.slow)} · ${duration(a.slowTime)}`;
const eliteSlow=(a:Stats)=>`${pct(a.eliteSlow.speed)} · ${duration(a.eliteSlow.duration)}`;
const statRows=(a:Stats):[string,string][]=>[
 ['Alcance',shortStat(a.range)],['Daño básico',shortStat(a.damage)],['Contra coraza',shortStat(a.armoredDamage)],
 ['Cadencia',`${shortStat(a.rate)} disp./s`],...(a.splash?[['Radio de explosión',shortStat(a.splash)],['Daño en el borde',shortStat(a.edgeDamage)]] as [string,string][]:[]),
 ...(a.burst?[['Blancos por ráfaga',`${a.burst}`]] as [string,string][]:[]),...(a.chain?[['Rebotes',`${a.chain} · ${shortStat(a.chainDamage)} daño c/u`]] as [string,string][]:[]),
 ...(a.slowTime?[['Freno',standardSlow(a)],['Freno al élite',eliteSlow(a)]] as [string,string][]:[]),
];
export function StatDelta({before,after}:{before:Stats,after:Stats}){
 const from=new Map(statRows(before));
 return <span className="ba-branch-stats">{statRows(after).filter(([k,v])=>from.get(k)!==v).map(([k,v])=><span className="ba-delta" key={k}><em>{k}</em>{from.has(k)?`${from.get(k)} → `:''}{v}</span>)}</span>;
}
export function ShotStats({a,drill}:{a:Stats,drill:number}){
 return <details className="ba-rpg-details"><summary>Ver estadísticas de disparo</summary><dl className="ba-rpg-grid">
  {statRows(a).map(([k,v])=><div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}
 </dl><p>{a.physical?(a.armor>1?'Daño perforante. Inflige más daño a Blindados y Colosos.':'Daño físico. La coraza de Blindado y Coloso reduce el impacto.'):'Daño eléctrico. Atraviesa la coraza.'} {drill>0?`Entrenamiento: +${drill*8}% a la cadencia base. `:''}{a.boosted?`Baliza activa. Sin baliza: ${shortStat(a.baseRate)} disp./s. `:''}Cadencia teórica de disparo continuo.</p>
 {a.splash>0&&<p>Daño pleno hasta {MORTAR_CORE} del impacto; el borde muestra daño contra un blanco sin coraza.</p>}
 {a.chain>0&&<p>Rebota a los {a.chain} más cercanos al primer blanco (radio {CHAIN_RADIUS}). Solo los rebotes marcan: +{shortStat(EXPOSURE.amp*100)}% al daño básico de Guardia y Mortero durante {duration(EXPOSURE.duration)}. No aumenta por acumular marcas.</p>}
 </details>;
}
export function DoctrinePanel({s,t,index,onChoose}:{s:Game,t:any,index:number,onChoose:(option:number)=>void}){
 if(t.lvl!==2)return null;
 const unlocked=t.damage>=MASTERY_DAMAGE;
 const doctrine=DOCTRINES[t.kind][t.doctrine];
 const before=combatStats(s,t,index);
 return <details className="ba-rpg-details ba-rpg-doctrines"><summary>{doctrine?`Doctrina: ${doctrine.name}`:unlocked?'Dominio: elegir doctrina':`Dominio: ${Math.floor(t.damage)}/${MASTERY_DAMAGE} de daño`}</summary>
 {doctrine?<p>Equipada para esta partida. Se conserva si mueves esta defensa y se pierde al retirarla.</p>:!unlocked?<p>Al causar {MASTERY_DAMAGE} de daño real, esta defensa potencia su maniobra y puede elegir una doctrina entre oleadas.</p>:s.phase!=='prep'?<p>La maniobra ya es veterana. Podrás elegir una doctrina entre oleadas.</p>:<><p>Elige una vez por defensa. No gasta suministros ni tu refuerzo. Cambia sus disparos; si cambia el alcance, también cambia hasta dónde llega su maniobra, no su daño ni su carga.</p><div className="ba-rpg-doctrine-grid">{DOCTRINES[t.kind].map((option,i)=><button className="ba-btn" key={option.name} type="button" disabled={!canChooseDoctrine(s,index,i)} onClick={()=>onChoose(i)}><strong>{option.name}</strong><StatDelta before={before} after={combatStats(s,{...t,doctrine:i},index)}/></button>)}</div></>}
 </details>;
}
export function EnemyBrief({s,lanes,entry=null}:{s:Game,lanes:number[][],entry?:number|null}){
 const visible=EN.map((_,i)=>i).filter(i=>entry===null?lanes.some(row=>row[i]>0):lanes[entry]?.[i]>0);
 return <details className="ba-rpg-details ba-rpg-forecast"><summary>Ver fichas y puntos débiles</summary><p>Si un enemigo se cuela, el Acero absorbe daño antes de perder vida.</p><ul>{visible.map(i=>{const e=enemyStats(s,i);return <li key={i}><strong>{e.name}</strong><span>{shortStat(e.hp)} PV · {e.hurt} de vida del bastión si pasa</span><small>{e.armored?'Coraza física. ':''}{e.resist?`Resiste un ${shortStat(e.resist*100)}% de fuerza y duración del freno. `:''}{enemyCounter(s,i)}{e.rampage?' Acelera al quedar a media vida.':''}</small></li>;})}</ul></details>;
}
