import * as E from '../src/engine.mjs';
// Use the forecast when fronts stay apart. The original fixed opening is still
// executed. From wave 2, buy and upgrade for the least covered threatening lane.
export function reinforceSplitFront(s){
 const enemy=E.forecast(s),weights=enemy.map(r=>r.reduce((n,v,i)=>n+v*[1,1.4,3.1,7.5,2.6,2.4,3.3,1.8][i],0));
 if(s.wave>1)for(let attempt=0;attempt<28;attempt++){
  const network=weights.map(()=>0);
  s.towers.forEach((t,i)=>{if(t){const a=E.stats(t);E.laneCoverage(s,i,a.range).forEach((p,l)=>network[l]+=p*a.damage/a.interval/100);}});
  const score=(t,i)=>{const a=E.stats(t);return E.laneCoverage(s,i,a.range).reduce((n,p,l)=>{
   const armor=(enemy[l][2]+enemy[l][3]*3+enemy[l][6])/(1+weights[l]);
   return n+p*(weights[l]**.86)/(1+network[l]/16)*(1+(t.kind===1?1.3:t.kind===2?1.6:-.85)*armor)*a.damage/a.interval*(t.kind===1?1.75:t.kind===2?1.3:1);
  },0);};
  const options=[];
  s.towers.forEach((t,i)=>{if(t){if(t.lvl===1&&s.cash>=E.upgradePrice(s,t.kind))for(const k of [0,1])options.push([i,k,(score({...t,lvl:2,branch:k},i)-score(t,i))*1.1,true]);}
   else if(s.towers.filter(Boolean).length<E.towerCap(s))for(const k of [0,1,2])if(s.cash>=E.towerPrice(s,k))options.push([i,k,score({kind:k,lvl:1,branch:-1},i),false]);});
  options.sort((a,b)=>b[2]-a[2]);if(!options.some(([i,k,v,u])=>v>0&&(u?E.upgrade(s,i,k):E.build(s,i,k))))break;
 }
 if(E.canFitSteel(s))E.fitSteel(s);
 for(const [i,t] of s.towers.entries())if(t?.kind===0||t?.kind===2){if(E.canFitCopper(s,i))E.fitCopper(s,i);if(E.canFitBrass(s,i))E.fitBrass(s,i);}
}
export function holdSplitFront(s,tick){
 if(tick%15!==0)return;
 const enemy=s.enemies.filter(e=>e.hp>0&&e.y>=5);
 const target=enemy.map(e=>({e,threat:(e.type===3?3:e.type===2?1.5:1)+(s.paths[e.lane].length-e.d<250?2:0),n:E.targets(s,0,e.x,e.y)})).sort((a,b)=>(b.n+b.threat)-(a.n+a.threat))[0];
 if(target&&(target.n>=3||target.n+target.threat>=4))E.power(s,0,target.e.x,target.e.y);
 if(!s.tacticUsed){const at=s.towers.map((t,i)=>t?.lvl===2?E.tacticTargets(s,i):0);const n=Math.max(...at);if(n>=2)E.activateTactic(s,at.indexOf(n));}
}
