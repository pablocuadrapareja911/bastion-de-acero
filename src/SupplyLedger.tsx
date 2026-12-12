import React from 'react';
import {logisticsTrial,maxReserveBonus,reserveBonus} from './logistics.mjs';
import {limit,EN} from './engine.mjs';
import type {create} from './engine.mjs';

type Run=ReturnType<typeof create>;
export function SupplyCrate(){return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round"><path d="M3 10 6 6h12l3 4v9H3zM3 10h18M7 10v9m10-9v9M10 14h4m-2-2v4"/></svg>;}
export function SupplyPlan({s,scouts=false}:{s:Run;scouts?:boolean}){
 if(!logisticsTrial(s)||s.practice||s.phase!=='prep'||((s.wave<2||s.wave>=limit(s))&&!scouts))return null;
 return <section className="ba-logistics-plan" aria-label="Plan de suministros y amenazas">{s.wave<limit(s)&&s.wave>=2&&<p><SupplyCrate/><span><b>Reserva al cierre: +{reserveBonus(s.cash)}</b> si no gastas durante la oleada. 1 extra por cada 8 que conserves de tu saldo inicial (máx. {maxReserveBonus}). Las bajas no cuentan para la reserva.</span></p>}{scouts&&<p><span className="ba-logistics-scout" aria-hidden="true">»</span><span><b>{EN[1].name}:</b> dos flechas avisan del acelerón. Frena con Tesla o detén con Cuartel o Pulso.</span></p>}</section>;
}
export function SupplyLedger({ledger}:{ledger:{bounty:number;base:number;retained:number;bonus:number}}){
 return <section className="ba-logistics-ledger" aria-label="Suministros ingresados al superar la oleada"><header><SupplyCrate/><strong>Balance de la oleada</strong><b>+{ledger.bounty+ledger.base+ledger.bonus}</b></header><dl><div><dt>Bajas</dt><dd>+{ledger.bounty}</dd></div><div><dt>Superada</dt><dd>+{ledger.base}</dd></div><div><dt>Reserva</dt><dd>+{ledger.bonus}</dd></div></dl><small>Conservaste {ledger.retained} del saldo inicial. Ya ingresado; el refuerzo se elige aparte.</small></section>;
}
