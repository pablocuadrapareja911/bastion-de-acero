import {ROAD_EDGE,ROAD_SURFACE} from './lane-layout.mjs';
import {H} from './engine.mjs';
// Painted materials, baked into the board background. No gameplay coordinates change.
export function roads(c,map,routes,{line,gr,el},near,water,rng,height=H,width=480,left=0){
 const p=[['#696942','#8e744a','#c29357','#dfba78','#ecce91'],['#527885','#88a6a4','#bca786','#e2d1b0','#f8e7c0'],['#79543b','#ad744d','#c68e58','#e5b679','#f3cb8e'],['#425967','#71858a','#9da19a','#bac6b2','#d8d9bc'],['#473844','#694d53','#936b62','#ba9883','#d3b49e'],['#34534e','#60796a','#8c9a84','#c3c4a5','#d9daba'],['#614640','#986449','#b17d57','#d5a36c','#f3c797'],['#49594d','#788471','#9b9d7b','#b7b59c','#e8deae'],['#3d5b5e','#607e80','#8a9281','#b9c4ac','#eadfbb'],['#465a4d','#72856f','#a7a57f','#c5b894','#ebdbac']][map];
 for(const q of routes)line(c,q.map(([x,y])=>[x+5,y+8]),'#14263a63',ROAD_EDGE+4);
 for(const q of routes)line(c,q,p[0],ROAD_EDGE);
 for(const q of routes)line(c,q,p[1],ROAD_EDGE-5);
 for(const q of routes)line(c,q,gr(c,0,height,p[4],p[3],p[3],p[2]),ROAD_SURFACE);
 for(const q of routes)line(c,q.map(([x,y])=>[x,y-3]),'#fff1be30',38);
 for(let i=0;i<530;i++){
  const x=left+rng()*width,y=rng()*height;
  if((water&&near(water,x,y,26))||!routes.some(q=>near(q,x,y,28))||routes.some(q=>near(q,x,y,21)))continue;
  el(c,x,y,1.3+rng()*2.4,.45+rng()*.75,i%3?'#fff3cf77':'#89634466');
 }
 for(const q of routes)for(let i=1;i<q.length;i++){
  const [x,y]=q[i-1],[u,v]=q[i],dx=u-x,dy=v-y,d=Math.hypot(dx,dy);
  if(d<30)continue;
  for(let j=15;j<d-14;j+=13){
   const a=j/d,px=x+dx*a,py=y+dy*a;if(py<28||py>height-59||(water&&near(water,px,py,32)))continue;
   const w=2.5+rng();
   for(const off of [-14,14]){const X=px-dy/d*off,Y=py+dx/d*off;line(c,[[X-dy/d*w,Y+dx/d*w],[X+dy/d*w,Y-dx/d*w]],map===1?'#8e7c6947':'#946b444b',1.2);}
  }
 }
}
export function rampart(c,{line,el,poly,rr,gr}){
 const wall=[[-52,4],[-50,-13],[-34,-24],[-31,-35],[27,-35],[34,-23],[48,-14],[52,5],[35,17],[-36,17]];
 poly(c,wall,gr(c,-34,18,'#b7d0ce','#789c9f','#4e6d80'),'#24394b',2.4);
 poly(c,[[-49,-13],[-34,-24],[-31,-35],[27,-35],[34,-23],[46,-14],[29,-12],[-28,-12]],gr(c,-35,-12,'#daeadc','#88a9ae'),'#4b6473',1.4);
 poly(c,[[-34,-9],[-21,-19],[18,-19],[34,-9],[30,12],[-30,12]],gr(c,-19,12,'#97bec0','#4b6e86'),'#233e51',1.6);
 for(const x of [-42,39]){rr(c,x-7,-8,14,18,3,gr(c,-8,10,'#77a8ca','#395870'),'#294258',1.5);rr(c,x-7,-11,14,6,2,'#a6dae9','#294258',1.25);line(c,[[x-3,-6],[x-3,7]],'#bdedec7a',1.2);}
 rr(c,-14,-13,28,28,[6,6,2,2],'#314659','#203444',1.85);
 rr(c,-10,-9,20,24,[4,4,1,1],gr(c,-9,15,'#ffe5a0','#c39160','#805e50'),'#5b4a43',1.2);
 line(c,[[0,-8],[0,12]],'#57433aa6',1.4);line(c,[[-9,7],[9,7]],'#f3c77b',1.2);
 for(const x of [-25,24]){rr(c,x-4,-7,8,4,1.1,'#254556','#a7c5c1',.75);el(c,x,-8.5,2.3,1.25,'#e7edd4');}
 // Blue pennant plates anchor the destination at the end of the warm lane.
 for(const x of [-30,29]){
  poly(c,[[x-5,-17],[x+5,-17],[x+5,1],[x,5],[x-5,1]],'#276b9b','#c6eef1',1.3);
  line(c,[[x-2,-5],[x,-8],[x+2,-5]],'#f9e2a7',1.4);
 }
 poly(c,[[-19,14],[19,14],[24,19],[-25,19]],'#7699a2','#58717c',1.4);line(c,[[-17,15],[17,15]],'#d4e5d7',1.2);
}
export function steel(c,kind,{line,el,poly,rr,gr}){
 const p=[['#8bd0e0','#4486ac','#284f72'],['#e5cca0','#bd8659','#715555'],['#b0daf1','#7285c5','#434f83']][kind];
 poly(c,[[-20,-9],[-14,-20],[14,-20],[20,-10],[18,-1],[12,4],[-15,4],[-20,-2]],gr(c,-21,4,...p),'#253b50',1.4);
 line(c,[[-17,-8],[-13,-14],[-9,-16]],'#e7fbef8c',1.65);line(c,[[3,0],[15,0],[18,-6]],'#213c5caa',1.1);
 for(const x of [-15,15])el(c,x,-5,1.7,1.4,'#e8efcc','#48586c',.75);
}
