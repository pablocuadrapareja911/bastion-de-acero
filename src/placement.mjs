import {barracksPost,canHitType,laneCoverage,towerPrice,TOWERS} from './engine.mjs';

// A preview, not expected kills. A gun can acquire the compatible arrivals
// on routes within range. The Cuartel's three actors work only on their road.
export function placementPreview(run,pad,kind,range,forecast){
 const price=towerPrice(run,kind),coverage=laneCoverage(run,pad,range);
 const post=kind===3?barracksPost(run,pad):null;
 const routes=coverage.map((percent,lane)=>{
  const reachable=post?post.lane===lane:percent>0;
  const count=reachable?(forecast[lane]??[]).reduce((sum,n,type)=>sum+(canHitType(kind,type)&&!(kind===3&&type===3)?n:0),0):0;
  return {lane,reachable,percent:post?null:percent,count,arrivals:(forecast[lane]??[]).reduce((sum,n)=>sum+n,0)};
 }).filter(entry=>entry.reachable);
 return {name:TOWERS[kind].name,price,cash:run.cash,remaining:run.cash-price,routes,patrol:post?.lane,upcoming:routes.some(r=>r.count>0)};
}
