// Render-only callouts for overlapping enemy silhouettes in Cinco Cajas.
// The unit anchor is never displaced. Bounds are in board coordinates.
const WIDTH=45, HEIGHT=22;
const bodyHalfWidth=[12,16,22,28,19,20,21,16];
const offsetY=[-11,-11,-12,-16,-14,-25,-13,-11];
const intersects=(a,b,pad=0)=>a.left<b.right+pad&&b.left<a.right+pad&&a.top<b.bottom+pad&&b.top<a.bottom+pad;
const rect=(x,y,hx,hy)=>({left:x-hx,right:x+hx,top:y-hy,bottom:y+hy});
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
// Near-horizontal links avoid both the health bars above and the chassis below.
const slots=[[38,-4],[-38,-4],[49,16],[-49,16],[50,-25],[-50,-25],[68,-5],[-68,-5],[48,38],[-48,38],[0,-62],[0,34],[70,-34],[-70,-34],[78,28],[-78,28],[0,59],[0,-86]];
export const crateMarkerLabels=['TRP','EXP','BLI','COL','ÉLI','AV','ESC','CEN'];
export function crateEnemyMarkers(actors,L,W,H,keepout=[]){
 const all=actors.filter(({e,y})=>e.hp>0&&y>=7&&y<=H).map(({e,x,y})=>{
  const stagger=(e.type===0||e.type===1||e.type===7)?(e.id%2?1:-1)*8*Math.min(1,Math.max(0,(y-34)/40),Math.max(0,(H-65-y)/55))*(e.blocked?0:1):0;
  const ax=x-Math.sin(e.a)*stagger,ay=y+Math.cos(e.a)*stagger+offsetY[e.type];
  return {id:e.id,type:e.type,ax,ay,body:rect(ax,ay,bodyHalfWidth[e.type],e.type===3?20:15)};
 });
 const active=all.filter(a=>all.some(b=>b!==a&&intersects(a.body,b.body,-4))).sort((a,b)=>a.id-b.id);
 const placed=[];
 for(const {id,type,ax,ay} of active){
  let best=null;
  for(const [dx,dy] of slots){
   // Prefer the open side of each ramp; still allow either side at the edges.
   const sign=ax>L+W/2?-1:1;
   const x=clamp(ax+dx*sign,L+WIDTH/2+5,L+W-WIDTH/2-5),y=clamp(ay+dy,HEIGHT/2+5,H-HEIGHT/2-5);
   if(Math.hypot(x-ax,y-ay)<21)continue;
   const bounds=rect(x,y,WIDTH/2,HEIGHT/2);
   if(placed.some(o=>intersects(o.bounds,bounds,5))||keepout.some(o=>intersects(o,bounds,3)))continue;
   const score=Math.hypot(x-ax,y-ay)+all.reduce((n,a)=>n+(intersects(a.body,bounds,2)?60:0),0);
   if(!best||score<best.score)best={id,type,ax,ay,x,y,bounds,score};
  }
  if(best)placed.push(best);
 }
 return placed;
}
