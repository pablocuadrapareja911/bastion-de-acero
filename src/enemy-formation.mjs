// Display-only spacing for the two small, fast enemy vehicles. Keep their true
// position for target selection, damage, pathing and all other game rules.
const SCOUT=1, SPARK=7, RANGE=44, OFFSET=16;
export function smallVehicleSpacing(enemies){
 const scouts=[],sparks=[];
 for(const e of enemies){
  if(e.hp<=0||e.y<6||e.blocked||e.boarded!=null)continue;
  if(e.type===SCOUT)scouts.push(e);
  else if(e.type===SPARK)sparks.push(e);
 }
 const spacing=new Map();
 for(const a of scouts)for(const b of sparks){
  if(a.lane!==b.lane)continue;
  const d=Math.hypot(a.x-b.x,a.y-b.y);
  if(d>=RANGE)continue;
  const u=1-d/RANGE, blend=u*u*(3-2*u);
  if(blend>(spacing.get(a.id)??0))spacing.set(a.id,blend);
  if(blend>(spacing.get(b.id)??0))spacing.set(b.id,blend);
 }
 return spacing;
}
export function lightStagger(e,height,blend=0){
 if(e.blocked||(e.type!==0&&e.type!==SCOUT&&e.type!==SPARK))return 0;
 const edge=Math.min(1,Math.max(0,(e.y-34)/40),Math.max(0,(height-65-e.y)/55));
 const regular=e.id%2?8:-8;
 const formation=e.type===SCOUT?-OFFSET:OFFSET;
 return (regular+(formation-regular)*blend)*edge;
}
