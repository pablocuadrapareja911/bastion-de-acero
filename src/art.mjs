import {tr} from './i18n.mjs';
import {extraObjective,BEACON_ZONES} from './special-maps.mjs';
import {objectiveSites,objectiveStatus,SIGNAL_SECONDS} from './special-missions.mjs';
import {expansionScenery} from './long-scenery.mjs';
import {scoutSignal} from './logistics.mjs';
import {ESCUDERO,CENTELLA,escortProtection} from './assault.mjs';
import {scenery} from './wide-scenery.mjs';
import {heroSpec} from './field.mjs';
import {FORK_MAP,FORK_ROUTES} from './fork.mjs';
import {boardFor,boardLeft,boardWidth,boardHeight,mapPaths,stats,EN,POWER,RADIO,HERO,heroPosition,gateOpen,mapDevices,deviceReady,firingSpans,position,forecast,squadActors,squadPreview,isFlying,GUNNER,ATTACK_WINDUP} from './engine.mjs';
import {CRATE_MAP} from './five-crates.mjs';
import {ART_MAP} from './showcase.mjs';
import {drawUnit,drawGunner,drawCrate,angleRow,actionU} from './roster-sprites.mjs';
import {gunnerPose,GUNNER_SCALE} from './gunner-pose.mjs';
import {terrainFinish,edgeCliffs,props} from './finish.mjs';
import {modelTree,modelRock,modelTank} from './miniatures.mjs';
import {roads,rampart,steel} from './relief.mjs';
import {smallVehicleSpacing,lightStagger} from './enemy-formation.mjs';
import {paintGroundPhoto} from './ground-textures.mjs';
const PI=Math.PI, TAU=2*PI, INK='#263847';
// Todas las misiones dibujan sus piezas con los sprites del laboratorio de arte.
const CRATE_ENEMY=['enemy','scout','armored','colossus','elite','wasp','shield','sparkcar'];
function enemySprite(c,e,quiet){
 const u=quiet||e.freeze>0||e.mapHold>0||e.windup>0?.23:((e.d??0)/52+e.id*.17)%1;
 const action=e.blocked||e.type===7&&e.burstAt!==undefined;
 return drawUnit(c,CRATE_ENEMY[e.type],action?'action':'move',u,angleRow(e.a),0,e.type===5?-14:0,[1.16,1.04,1.07,1.14,1.08,1.18,1.09,1.14][e.type]);
}
const ART_TOWER={0:'guard',1:'mortar',2:'tesla',3:'barracks',5:'rocket',6:'tank'};
const DEFENSE_SCALE=[1.07,1.09,1.12,1.05,1,1.08,1.10];
function towerSprite(c,t,i,time,kick,simTime,quiet){
 const row=angleRow(t.aim);
 if(t.kind===GUNNER){
  const pose=gunnerPose(t,simTime,time,i,row,quiet);
  c.save();
  // Scale at the base of the model so it still sits on the same emplacement.
  const y=7*(1-GUNNER_SCALE);
  c.translate(-Math.cos(t.aim)*pose.kick,-Math.sin(t.aim)*pose.kick);
  const drew=drawGunner(c,pose.clip,pose.u,pose.row,0,y,GUNNER_SCALE);
  if(drew&&pose.flash>0){
   const [mx,my]=pose.muzzle, x=mx*GUNNER_SCALE, cy=y+my*GUNNER_SCALE, f=pose.flash;
   c.globalAlpha=f;
   el(c,x,cy,5+3*f,4+2*f,'#ffd071');
   el(c,x,cy,3+2*f,2+f,'#fff4be');
  }
  c.restore();return drew;
 }
 const id=ART_TOWER[t.kind];if(!id)return false;
 const u=actionU(t,time,kick,1.4);
 const idle=t.kind===6?0:(time*.93+i*.17)%1;
 return drawUnit(c,id,u==null?'move':'action',u??idle,row,0,0,DEFENSE_SCALE[t.kind]);
}
// Explosión de la pasada de arte: destello, onda, esquirlas y humo que sube.
function boom(c,f,a,p,quiet,pressure){
 const {x,y}=f,r=f.r??19;
 if(p<.34){el(c,x,y,r*(.55+p*1.3),r*(.42+p),p<.18?'#fff7d8':'#fff0bcc0');el(c,x,y,r*(.26+p*.6),r*(.2+p*.45),'#fffef4');}
 el(c,x,y,r*(.3+p*1.25),r*(.24+p*.9),'#ffffff00',f.color,2.6);
 if(!quiet){const n=pressure>16?5:8;for(let j=0;j<n;j++){const ang=j*TAU/n+((f.x+f.y)%7)*.3,len=r*(.35+p*1.6);
  line(c,[[x+Math.cos(ang)*len*.45,y+Math.sin(ang)*len*.32],[x+Math.cos(ang)*len,y+Math.sin(ang)*len*.72]],j%2?f.color:'#ffe9b0',2.2);}}
 for(let j=0;j<3;j++){const ang=2.1*j+1.2,d=r*(.25+j*.13);
  el(c,x+Math.cos(ang)*d*(.5+p),y-r*.1-p*r*.75-d*.2,r*(.28+p*.55)*(1+j*.22),r*(.22+p*.45)*(1+j*.22),j?'#9aa7ad2c':'#9aa7ad40');}
}

// Terrain photo per board: coasts and oasis get sand, factory and basin dirt, the canyon warm soil.
const GROUND_BIOME={1:'snow',2:'sand',3:'sand',4:'dirt',6:'canyon',8:'sand',9:'dirt'};
export const rnd=seed=>()=>{seed=seed+0x6d2b79f5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};
function paint(c,col,stroke,w){c.fillStyle=col;c.fill();if(stroke){c.strokeStyle=stroke;c.lineWidth=w;c.stroke();}}
function el(c,x,y,a,b,col,stroke,w=2){c.beginPath();c.ellipse(x,y,a,b,0,0,TAU);paint(c,col,stroke,w);}
function rr(c,x,y,w,h,r,col,stroke,l=2){c.beginPath();c.roundRect(x,y,w,h,r);paint(c,col,stroke,l);}
function poly(c,p,col,stroke,l=2){c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();paint(c,col,stroke,l);}
function line(c,p,col,w=2){c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.strokeStyle=col;c.lineWidth=w;c.lineJoin='round';c.lineCap='round';c.stroke();}
function gr(c,y,z,...cols){const g=c.createLinearGradient(0,y,0,z);cols.forEach((v,i)=>g.addColorStop(i/(cols.length-1),v));return g;}
const shadow=(c,x,y,a,b)=>el(c,x+5,y+4,a,b,'#20383061');
// A dark keyline keeps a light coverage edge legible over snow, sand and water.
function coverageRing(c,x,y,r,fill,edge,dashed=false){
 c.save();el(c,x,y,r,r,fill,'#142a37bd',5.5);
 if(dashed)c.setLineDash([8,5]);
 c.strokeStyle=edge;c.lineWidth=2.6;c.stroke();c.restore();
}
function effectMark(c,x,y,kind){
 c.save();c.translate(x,y);
 if(kind==='freeze'){
  poly(c,[[0,-9],[8,0],[0,9],[-8,0]],'#183c50','#b9f5ff',2);
  line(c,[[-3,0],[3,0]],'#edffff',2);line(c,[[0,-3],[0,3]],'#edffff',2);
 }else if(kind==='held'){
  rr(c,-8,-7,16,14,3,'#173e3c','#b5ffe6',2);
  for(const n of [-2.5,2.5])line(c,[[n,-3],[n,3]],'#edfff8',2.1);
 }else{
  rr(c,-8,-7,16,14,3,'#352a54','#e2ccff',2);
  line(c,[[-3,-1],[0,2],[3,-1]],'#f9edff',2);
 }
 c.restore();
}
function star(c,x,y,r,col){poly(c,Array.from({length:10},(_,i)=>{const a=(i/10-.25)*TAU,z=i%2?r*.44:r;return [x+Math.cos(a)*z,y+Math.sin(a)*z];}),col);}
function dist(x,y,a,b){const dx=b[0]-a[0],dy=b[1]-a[1],f=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy)));return Math.hypot(x-a[0]-dx*f,y-a[1]-dy*f);}
const near=(p,x,y,d)=>p.some((v,i)=>i&&dist(x,y,p[i-1],v)<d);
function plant(c,x,y,s,m,r){if(modelTree(c,x,y,s,m,()=>shadow(c,x,y,18*s,8*s))){if(m===0)for(let i=0;i<12;i++)r();return;}c.save();c.translate(x,y);c.scale(s,s);shadow(c,0,0,23,10);rr(c,-4,-29,8,30,3,'#a57e4a','#68543c',1.5);
 if(m===1){for(const [yy,a] of [[-11,23],[-23,19],[-35,15]]){poly(c,[[-a,yy],[0,yy-32],[a,yy],[7,yy+3],[-8,yy+3]],gr(c,yy-30,yy,'#69b4a0','#357263'),'#386f61',2);poly(c,[[-a*.67,yy-9],[0,yy-31],[a*.62,yy-10],[3,yy-12],[-6,yy-7]],'#f3faf2');}}
 else if(m===2){for(let j=0;j<7;j++){const a=j*TAU/7,ex=Math.cos(a)*27,ey=Math.sin(a)*13;poly(c,[[0,-31],[ex*.64,-40+ey*.6],[ex,-32+ey],[ex*.75,-30+ey*.8],[0,-29]],j%2?'#4ea676':'#8cbd56','#497a50',1.25);}el(c,1,-32,4,3,'#c99048');}
 else {for(const [xx,yy,a,b] of [[-14,-21,15,12],[12,-23,16,13],[0,-34,17,16],[-7,-29,12,10],[6,-20,17,12]]){el(c,xx,yy,a,b,gr(c,yy-b,yy+b,'#c0e77b','#70b448','#467d3e'),'#4b853d',1.45);el(c,xx-4,yy-5,4,2,'#dcf39a9c');}for(let i=0;i<6;i++)el(c,(r()-.5)*34,-19-r()*19,1.15,1.15,'#deed96');}c.restore();}
function rock(c,x,y,s,m){if(modelRock(c,x,y,s,m,()=>shadow(c,x,y,11*s,4*s)))return;c.save();c.translate(x,y);c.scale(s,s);shadow(c,1,1,13,5);poly(c,[[-12,-2],[-8,-12],[3,-17],[12,-11],[14,-2],[6,3],[-6,3]],gr(c,-17,3,m===2?'#d49b66':'#bac5ba',m===2?'#ac764a':'#788f87'),m===2?'#96643f':'#647d75',1.4);poly(c,[[-8,-12],[3,-17],[12,-11],[1,-8],[-9,-6]],m===2?'#efbb81':'#d6ddd0');line(c,[[2,-8],[5,-3],[3,1]],'#45666e66',1.3);c.restore();}
function crate(c,x,y,s,blue=false){c.save();c.translate(x,y);c.scale(s,s);shadow(c,0,0,12,5);poly(c,[[-10,-14],[0,-19],[12,-14],[12,-2],[2,4],[-10,-1]],blue?'#6086a4':'#906343','#374451',1.4);poly(c,[[-10,-14],[0,-19],[12,-14],[2,-9]],blue?'#a9c7d6':'#dcaa68');poly(c,[[2,-9],[12,-14],[12,-2],[2,4]],blue?'#507996':'#a77548');line(c,[[-8,-12],[0,0]],blue?'#9ebccc':'#c69460',2.5);c.restore();}
function flag(c,x,y,blue,t=0,s=1){c.save();c.translate(x,y);c.scale(s,s);line(c,[[0,3],[0,-38]],'#485460',3.4);line(c,[[-.6,-1],[-.6,-37]],'#c7d2c2',.9);el(c,0,-39,3.6,3.6,'#f7d682','#77674d',1.2);const w=Math.sin(t*3+y)*2;poly(c,[[2,-36],[15,-39+w],[32,-37-w],[28,-29],[33,-22],[16,-25+w],[2,-21]],blue?gr(c,-40,-20,'#6ce3ff','#3385c8'):gr(c,-40,-20,'#ffaf68','#d84f40'),blue?'#326ca0':'#914438',1.7);star(c,14,-31+w*.5,5,'#ffe7a1');c.restore();}
function bridge(c,x,y){c.save();c.translate(x,y);c.scale(1.26,1);shadow(c,0,4,29,34);rr(c,-25,-24,50,51,5,'#76513c','#444348',2);for(let j=0;j<7;j++){const yy=j*7-25;rr(c,-24,yy,48,7,2,gr(c,yy,yy+7,'#e3b27a','#a8794f'),'#77553d',.85);line(c,[[-18,yy+2],[-8,yy+2]],'#f8d2a1a0',1);line(c,[[0,yy+4],[6,yy+3],[17,yy+3]],'#764f3f94',.85);for(const x of [-17,17])el(c,x,yy+4,.95,.8,'#6c5a4b');}for(const x of [-24,24]){rr(c,x-2,-31,5,60,2,'#b4865b','#6a4a37',1.25);for(const y of [-25,-6,13,27])rr(c,x-4,y-4,8,7,2,'#dbac78','#82543b',1.4);}c.restore();}
function mill(c,x,y){c.save();c.translate(x,y);shadow(c,1,4,23,11);poly(c,[[-18,4],[-12,-33],[8,-35],[17,-1],[8,8]],gr(c,-31,6,'#f5cf94','#c49a68','#a1795a'),'#705c49',1.6);poly(c,[[2,-35],[14,-47],[26,-37],[10,-29]],'#864e48','#684842',1.4);poly(c,[[-16,-32],[-2,-51],[14,-47],[2,-35]],'#be7452','#794d46',1.5);rr(c,-8,-10,9,16,2,'#795b4d');for(let i=0;i<4;i++){c.save();c.translate(-1,-34);c.rotate(.40+i*PI/2);line(c,[[0,0],[0,-27]],'#634d3a',3);poly(c,[[0,-10],[8,-13],[9,-26],[0,-27]],'#e6c894','#99775a',1.1);line(c,[[4,-13],[5,-25]],'#fff1b2',1);c.restore();}el(c,-1,-34,4,4,'#79604c','#4c4c39',1.2);c.restore();}
function plane(c,x,y,s,angle){c.save();c.translate(x,y);c.rotate(angle);c.scale(s,s);const outline=[[0,-22],[3,-17],[5,-6],[22,4],[24,8],[16,10],[5,6],[3,17],[9,20],[9,22],[0,21],[-9,22],[-9,20],[-3,17],[-5,6],[-16,10],[-24,8],[-22,4],[-5,-6],[-3,-17]];poly(c,outline,gr(c,-20,22,'#c1edec','#4e9cc8','#315778'),INK,1.6);line(c,[[0,-15],[0,17]],'#c2f2ed',1.3);el(c,0,-8,2.8,4,'#244960');line(c,[[-6,-20],[6,-20]],'#fdf8cca0',1.6);star(c,13,5,3.5,'#ffcf78');c.restore();}
export function ground(c,run){const {map}=run,m=boardFor(run),H=boardHeight(run),W=boardWidth(run),L=boardLeft(run),r=rnd(m.seed),[a,b,h]=m.theme;const roadsHere=mapPaths(run);const pathNear=(x,y,n)=>roadsHere.some(p=>near(p,x,y,n));const clear=(x,y)=>!pathNear(x,y,44)&&m.pads.every(([i,j])=>Math.hypot(x-i,y-j)>27);const kit={rr,el,poly,gr,line};
 c.fillStyle=gr(c,0,H,a,h,a,b);c.fillRect(L,0,W,H);
 // Real terrain photo per biome, tinted with the map theme so each board keeps its identity.
 if(paintGroundPhoto(c,GROUND_BIOME[m.biome??map]??'grass',L,W,H)){c.fillStyle=a+'4d';c.fillRect(L,0,W,H);}
 if(L<0){const safe=(x,y,space)=>!pathNear(x,y,space+34)&&m.pads.every(([u,v])=>Math.hypot(x-u,y-v)>space+25);scenery(c,m.biome??map,kit,safe,H,run.relay);}
 const wash=c.createLinearGradient(L,0,L+W,H);wash.addColorStop(0,'#132b3c30');wash.addColorStop(.48,'#1835300c');wash.addColorStop(1,'#101b2a38');c.fillStyle=wash;c.fillRect(L,0,W,H);
 const vig=c.createRadialGradient(L+W/2,H*.42,Math.min(W,H)*.36,L+W/2,H*.5,Math.max(W,H)*.78);vig.addColorStop(0,'#00000000');vig.addColorStop(1,'#1010062e');c.fillStyle=vig;c.fillRect(L,0,W,H);
 for(let i=0;i<3400;i++){const x=L+r()*W,y=r()*H,z=r();el(c,x,y,.35+z*2.25,.25+z*.9,z>.55?'#fcf5bc40':'#42664b25');}
 for(let i=0;i<115;i++){const x=L+r()*W,y=r()*H;if(clear(x,y))el(c,x,y,7+r()*19,3+r()*8,i%3?'#f4ed9d2e':'#486a5729');}
 // Keep contours in scenery only. Their ink stays below routes and actors.
 const contour=rnd(m.seed+117);
 for(let i=0;i<64;i++){
  const x=L+contour()*W,y=contour()*H,z=8+contour()*17;
  if(!clear(x,y)||!clear(x-z,y)||!clear(x+z,y))continue;
  line(c,[[x-z,y+3],[x-z*.48,y],[x+z*.28,y-2],[x+z,y-1]],i%3?'#22383a30':'#ffffd34a',1.5);
 }
 let water=m.river||(map===2?[[-31,456],[7,468],[40,503],[56,554]]:null);if(m.river&&L<0){water=[[L-25,m.river[0][1]+15],...m.river,[L+W+25,m.river.at(-1)[1]+4]];}if(water){line(c,water,'#4d6c6f',53);line(c,water,'#dad590',49);line(c,water,'#8dd4b4',42);line(c,water,gr(c,195,H,'#71d1da','#3b99af','#4ca2a2'),37);for(let i=0;i<570;i++){const x=L+r()*W,y=200+r()*H*.68;if(near(water,x,y,15))line(c,[[x,y],[x+2+r()*11,y-.4]],i%3?'#c7f0e390':'#2b7d9966',r()*.7+.6);}const ripple=rnd(m.seed+74);for(let i=0;i<180;i++){const x=L+ripple()*W,y=188+ripple()*H*.69;if(near(water,x,y,17)&&!near(water,x,y,9))line(c,[[x-2,y],[x,y+.7],[x+4,y+.6]],i%3?'#e0ffe0ab':'#246c8377',1.15);}}
 if(map===FORK_MAP){
  const dormant=FORK_ROUTES[1-(run.fork??0)];c.save();c.setLineDash([9,8]);line(c,dormant.slice(1,-1),'#454d4da0',13);line(c,dormant.slice(1,-1),'#eee1b760',3);c.restore();
 }
 if(m.terrain)specialTerrain(c,m.terrain,r,clear);
 if(m.feature)expansionScenery(c,m,kit,(x,y,r)=>!pathNear(x,y,r+24)&&m.pads.every(([a,b])=>Math.hypot(a-x,b-y)>r+17));
 roads(c,m.biome??map,roadsHere,kit,near,water,rnd(m.seed+19),H,W,L);
 if(run.objective?.id==='hunt'){
  const [x,y,angle]=position(run.paths[0],extraObjective(map).value), dx=Math.sin(angle)*28,dy=-Math.cos(angle)*28;
  c.save();line(c,[[x-dx,y-dy],[x+dx,y+dy]],'#4d262e',10);c.setLineDash([7,4]);line(c,[[x-dx,y-dy],[x+dx,y+dy]],'#ff766b',5);c.setLineDash([]);
  for(const side of [-1,1]){const a=x+dx*side,b=y+dy*side;rr(c,a-4,b-13,8,15,1,'#3e323e','#ff9d89',2);el(c,a,b-13,5,3,'#ffe5b3');}
  rr(c,x-52,y+15,104,21,5,'#442932','#ffd1a6',1.5);c.fillStyle='#ffe9bf';c.textAlign='center';c.textBaseline='middle';c.font='900 10px system-ui';c.fillText(tr('BARRERA ROJA'),x,y+26);c.restore();
 }
 if(run.objective?.id==='beacons')for(const {x,y,r:z} of BEACON_ZONES){
  c.save();el(c,x,y,z,z,'#d4ee6c1a','#293a29b2',6);c.setLineDash([9,7]);c.beginPath();c.arc(x,y,z,0,TAU);c.lineWidth=2.4;c.strokeStyle='#e5f68e';c.stroke();c.restore();
 }
 for(let i=0;i<1200;i++){const x=L+r()*W,y=r()*H;if(pathNear(x,y,18)){const z=r();el(c,x,y,.5+z*2.2,.45+z*.75,z>.6?'#fff5d175':'#714f4036');}}
 for(const p of roadsHere)for(let i=1;i<p.length;i++){const [x,y]=p[i-1],[u,v]=p[i],dx=u-x,dy=v-y,L=Math.hypot(dx,dy);for(let j=26;j<L-16;j+=42){const k=j/L,xx=x+dx*k,yy=y+dy*k;if(yy<39||yy>H-55)continue;c.save();c.translate(xx,yy);c.rotate(Math.atan2(dy,dx));line(c,[[-4,-6],[2,0],[-4,6]],'#80624463',2.6);c.restore();}}
 terrainFinish(c,run.objective?m.biome:map,kit,rnd(m.seed+40),(x,y)=>clear(x,y)&&!(water&&near(water,x,y,30))&&!(x>184&&x<293&&y>456),(x,y,n)=>!!water&&near(water,x,y,n),pathNear,H,W,L);
 if(map===FORK_MAP){
  const sign=(x,y,text)=>{if(!clear(x,y))return;rr(c,x-46,y-13,92,26,5,'#223f47','#ead49b',1.6);c.fillStyle='#fff0c4';c.textAlign='center';c.textBaseline='middle';c.font='800 12px system-ui';c.fillText(tr(text),x,y);};
  const shop=(x,y,w)=>{if(!clear(x,y))return;shadow(c,x,y,w*.63,16);rr(c,x-w*.5,y-23,w,28,3,gr(c,y-28,y+6,'#b2a78d','#6d776c'),'#3a514d',1.8);poly(c,[[x-w*.58,y-25],[x-10,y-45],[x+w*.57,y-34],[x+w*.57,y-24]],'#955f4d','#564940',1.8);for(let j=x-w*.31;j<x+w*.41;j+=13)rr(c,j,y-15,8,10,2,'#3a524d');};
  for(const [x,y,w] of [[359,250,54],[308,561,61],[388,772,54],[107,903,56],[377,927,55],[30,725,38]])shop(x,y,w);
  for(const [x,y] of [[173,496],[226,505],[407,465],[54,471],[104,465]])if(pathNear(x,y,36))bridge(c,x,y);
  sign(211,354,'DESVÍO');sign(338,681,'TALLERES');sign(92,802,'ACUEDUCTO');
  for(const [x,y] of [[27,298],[453,319],[43,746],[278,192],[125,869],[384,874]])if(clear(x,y))plant(c,x,y,.92,0,r);
 }
 for(const [x,y,text] of m.signs??(m.sign?[m.sign]:[])){if(!clear(x,y))continue;const half=m.signs?31:62;rr(c,x-half,y-11,2*half,22,4,'#263d46','#e8d39f',1.55);c.save();c.fillStyle='#fff0c4';c.textAlign='center';c.textBaseline='middle';c.font='800 11px system-ui';c.fillText(tr(text),x,y);c.restore();}
 if(map===0){bridge(c,...m.crossing);mill(c,...m.mill);}
 if(map===0){
  for(const [x,y,k] of [[29,42,1.12],[34,165,1.10],[91,155,.9],[189,172,1.12],[285,164,.78],[371,159,1.04],[456,132,.93],[548,56,1.14],[681,70,1.16],[674,344,1.12],[625,374,.82],[621,471,1.2],[668,540,.92],[663,662,1.12],[610,732,1.18],[675,778,.94],[522,782,1.05],[43,634,1.20],[73,743,1.10],[121,696,.92],[166,735,.85],[192,772,1.03],[271,708,.83],[292,773,.96],[302,603,1.05],[392,441,.87],[34,367,.87]])if(clear(x,y)&&!near(water,x,y,32))plant(c,x,y,k,0,r);
  for(const [x,y,k] of [[545,300,.8],[122,576,.75],[591,429,.85],[626,696,.85],[219,678,.75],[648,365,.67],[42,300,.75]])if(clear(x,y))crate(c,x,y,k);
 }
 if(map===3&&H>708){for(const [x,y] of [[410,696],[70,808],[422,821]])if(clear(x,y)){rr(c,x-29,y-15,58,30,4,gr(c,y-18,y+14,'#b6aca0','#737775'),'#3a5555',2);for(const q of [-19,0,19])line(c,[[x+q,y-11],[x+q,y+12]],'#e0c999',2);crate(c,x-8,y-8,.68);}}
 if(map===3){bridge(c,72,136);bridge(c,408,134);for(const y of [257,384]){for(const x of [28,445]){rr(c,x-15,y-17,30,24,5,gr(c,y-17,y+7,'#cbdbce','#7b9a9c'),'#486672',1.7);for(const j of [-8,0,8])line(c,[[x+j,y-14],[x+j,y+2]],'#4d6b72',1.5);}}}
 if(map===4){
  for(const path of m.routes)for(let i=1;i<path.length;i++){
   const [x,y]=path[i-1],[u,v]=path[i],dx=u-x,dy=v-y,L=Math.hypot(dx,dy),nx=-dy/L,ny=dx/L;
   for(const k of [-10,10])line(c,[[x+nx*k,y+ny*k],[u+nx*k,v+ny*k]],'#4c3a4a92',2.7);
   for(let j=7;j<L-7;j+=17){const px=x+dx*j/L,py=y+dy*j/L;line(c,[[px+nx*17,py+ny*17],[px-nx*17,py-ny*17]],'#4c3a4a65',2.4);}
  }
  for(const [x,y,w] of [[224,91,78],[220,157,97],[215,240,66],[247,319,72]]){
   shadow(c,x+w*.5,y+10,w*.61,16);rr(c,x,y-26,w,33,4,gr(c,y-26,y+7,'#807982','#4c4857'),'#393845',2.4);
   poly(c,[[x-3,y-26],[x+w*.27,y-54],[x+w+5,y-45],[x+w+5,y-26]],gr(c,y-54,y-26,'#bb8276','#7e555e'),'#54404c',2);
   for(let i=10;i<w-5;i+=14){rr(c,x+i,y-19,7,13,1,'#3e3b49');line(c,[[x+i+1,y-15],[x+i+5,y-15]],'#f9bc76',1.6);}
  }
  for(const [x,y] of [[249,113],[273,172]]){rr(c,x,y-32,14,39,2,gr(c,y-32,y+7,'#a5908b','#514b58'),'#403a45',1.8);rr(c,x-2,y-33,18,8,3,'#584751','#493d48',1.4);el(c,x+7,y-32,7,2.2,'#f3b079');}
 }
 if(map===5){
  for(const x of [142,336]){bridge(c,x+(x>200?18:0),282);for(const px of [x-32,x+31])rr(c,px-5,264,10,38,2,'#496b62','#8ba89a',1.5);}
  for(const [x,y] of [[230,96],[229,416],[222,509]]){if(!clear(x,y))continue;shadow(c,x,y,49,16);rr(c,x-47,y-22,94,25,4,gr(c,y-24,y,'#889b80','#4f635d'),'#3d5754',2);line(c,[[x-43,y-24],[x+44,y-24]],'#c7dfb1',6);for(let j=-33;j<=33;j+=22)rr(c,x+j-5,y-19,10,9,2,'#e2d9a3');}
 }
 if(map===7){
  for(let y=48;y<535;y+=27)line(c,[[240,y],[240,y+13]],'#fff7c4b0',3.5);
  for(const x of [221,259])for(let y=61;y<540;y+=41){el(c,x,y,3,2,'#fff1a8','#6a745b',1);}
  for(const [x,y] of [[117,164],[365,153],[63,649],[413,586]]){
   shadow(c,x,y,32,11);rr(c,x-25,y-25,50,26,5,gr(c,y-26,y+2,'#acbbae','#6e8179'),'#405751',2);
   rr(c,x-29,y-32,58,14,6,gr(c,y-33,y-18,'#dee4bf','#88997d'),'#4b6154',2);
   rr(c,x-12,y-19,24,18,2,'#48605c','#738777',1.6);
  }
  plane(c,64,575,.8,.8);plane(c,421,521,.85,-.9);
 }
 if(map===8){
  for(const x of [151,318])bridge(c,x,x===151?287:276);
  for(const [x,y] of [[52,108],[427,466],[401,588]]){shadow(c,x,y,27,9);crate(c,x,y,1);crate(c,x+17,y+5,.73);}
  const x=410,y=552;
  shadow(c,x,y,29,10);el(c,x,y+2,24,10,'#a1a591','#405961',2);
  poly(c,[[x-17,y],[x-10,y-52],[x+10,y-52],[x+17,y]],gr(c,y-52,y,'#f7efcc','#9eac9b'),'#526c70',2.2);
  for(const i of [17,39])line(c,[[x-16+i/10,y-i],[x+16-i/10,y-i]],'#bb6257',8);
  rr(c,x-12,y-62,24,13,3,'#fff3b7','#344d58',2);el(c,x,y-64,15,5,'#bd6357','#48626b',2);
 }
 if(map===6){
  for(const [x,y,sc] of [[115,58,.9],[373,86,1],[225,207,.8],[332,283,.92],[79,366,1],[418,452,.9],[78,589,1.1],[389,609,.95]]){if(!clear(x,y))continue;c.save();c.translate(x,y);c.scale(sc,sc);for(let h=2;h>=0;h--){const r=38-h*7,u=-h*17;poly(c,[[-r-7,u],[-r+7,u-19],[r-7,u-21],[r,u-4],[r-10,u+8],[-r+11,u+9]],gr(c,u-23,u+9,'#e0a876','#8b5d57'),'#754d47',2);line(c,[[-r+8,u-2],[r-12,u-6]],'#f2ba826e',2);}c.restore();}
 }
 for(let i=0;i<48;i++){const x=14+r()*450,y=550+r()*134;if(!clear(x,y))continue;if(i%7===0)crate(c,x,y,.67+r()*.27);else if(i%3===0)rock(c,x,y,.33+r()*.32,map===1?1:map===6?2:0);}
 for(let i=0;i<330;i++){const x=L+r()*W,y=r()*H,k=r();if(!clear(x,y)||(water&&near(water,x,y,31))||(x>187&&x<294&&y>457))continue;if(i%8===0){if(map<3||map===3&&i%16===0)rock(c,x,y,.32+k*.57,map===3?1:map);continue;}if(map>=3)continue;if(i%7===0&&map!==1){line(c,[[x,y],[x-2,y-7]],'#518841',1.4);for(let j=0;j<4;j++){const a=j*TAU/4;el(c,x-2+Math.cos(a)*2,y-7+Math.sin(a)*2,1.8,1.6,i%2?'#fff0ad':'#ffb5c9');}el(c,x-2,y-7,1,1,'#f6c54e');}else if(map!==1)line(c,[[x-3,y-5],[x,y],[x+2,y-7]],k>.5?'#49743a72':'#e6e88c95',1.3);else if(i%3===0)line(c,[[x-3,y],[x+3,y]],'#f3fffea0',1.35);}
 for(const [x,y,s] of (map===0?[[34,83,1.11],[451,190,1.12],[35,191,.88],[455,373,1.12],[43,489,1.13],[454,492,1.04],[20,470,.78],[400,522,.94],[451,100,.86],[193,213,.83],[255,317,.69],[418,56,.86]]:map===1?[[30,66,1.17],[445,100,1.15],[186,70,1.08],[429,355,1.04],[41,355,.9],[29,491,1.12],[448,505,1.16],[96,489,.86],[449,267,.68],[287,293,1.04]]:[[38,125,1.25],[397,63,1.04],[420,300,.77],[66,448,1.04],[20,430,1.1],[425,522,1.14],[93,518,.85],[451,491,.78],[31,339,1],[355,155,.8]]))if(map>0&&map<3&&clear(x,y))plant(c,x,y,s,map,r);
 for(const [x,y,s] of [[36,26,.87],[445,32,.9],[23,289,.65],[444,454,.86],[115,525,.65],[350,517,.86],[361,522,.62]]){if(clear(x,y)){crate(c,x,y,s);crate(c,x+11,y+4,s*.76);}}
 if(!m.feature)props(c,map,kit); edgeCliffs(c,m.biome??map,kit,pathNear,H,W,L);const v=c.createRadialGradient(167,126,24,219,231,417);v.addColorStop(0,['#fffaad30','#f7fff540','#fff4c83c','#b4faf137','#ffdcd436','#c5fff537','#ffd18b39','#f3ff9a3d','#b6f7ef42','#f6edaf3c'][m.biome??map]);v.addColorStop(.44,'#78908c00');v.addColorStop(1,'#10283368');c.fillStyle=v;c.fillRect(L,0,W,H);
}
function pad(c,x,y,sel,occ,t,premium,snow,capped=false){const off=capped&&!occ&&!sel;const a=sel?'#fdd46d':occ?'#92cde5':off?'#a9a28e':premium?'#f4dfa0':'#e3d0ac';shadow(c,x,y,23,14);el(c,x,y+3,23,15,'#6a7364','#4d6059',1.5);el(c,x,y-.5,23,14,gr(c,y-12,y+13,a,occ?'#437b99':sel?'#c58e42':off?'#8d8874':'#a89677'),snow?'#416477':'#586c60',snow?2.8:2);el(c,x,y-2,17,9.5,occ?'#4a6f82':sel?'#efc062':off?'#a49c85':'#b19e78','#f8f0d594',1.65);if(!occ&&!off){for(const z of [-18,18])el(c,x+z,y+1,1.65,1.2,'#f6e7b7','#6d654d',.55);line(c,[[x-5,y-2],[x+5,y-2]],'#fff5d9',2.7);line(c,[[x,y-6],[x,y+2]],'#fff5d9',2.7);}if(premium&&!occ){el(c,x-15,y-4,2.4,1.5,'#fff1af');el(c,x+15,y-4,2.4,1.5,'#fff1af');}if(sel){el(c,x,y,32,20,'#ffcf5820','#ffeb98',2.5);c.setLineDash([4,4]);c.lineDashOffset=-t*12;el(c,x,y,28,18,'#ffffff00','#fff5b2',2.2);c.setLineDash([]);}}
function bags(c){for(let j=0;j<5;j++){const a=j*PI/4;c.save();c.translate(Math.cos(a)*18,Math.sin(a)*8);c.rotate((a-PI/2)*.46);rr(c,-6,-4,12,7,3,gr(c,-4,3,'#ead2a1','#9c8059'),'#685c4f',.9);line(c,[[-3,-2],[3,-2]],'#fff0bf',.8);c.restore();}}
function gun(c,a,y,l,d,col='#5f8490'){c.save();c.translate(0,y);c.rotate(a);rr(c,-5,-d/2,l,d,d/3,col,INK,2);rr(c,l-8,-d/2-1,8,d+2,1.7,'#52737d',INK,1.8);line(c,[[0,-d/2+1.3],[l-8,-d/2+1.3]],'#e0eada90',1.2);c.restore();}
function soldier(c,enemy,anim=0){const p=enemy?['#ffa266','#d56546','#884739']:['#80e8ff','#3788bf','#245882'];const swing=Math.sin(anim*14)*2.3;rr(c,-8,-10+swing,6,10,2,'#3c5266',INK,1.4);rr(c,2,-10-swing,6,10,2,'#3c5266',INK,1.4);rr(c,-10,-24,20,16,5,gr(c,-24,-8,...p),INK,1.6);rr(c,-7,-17,14,3,1.5,'#6e5743');rr(c,-2,-18,4,4,1,'#ebba6f');el(c,0,-25,7.6,7.2,gr(c,-35,-20,'#ffdda2','#cb8d68'),INK,1.5);el(c,-3,-25,1.08,1.28,INK);el(c,3,-25,1.08,1.28,INK);line(c,[[-1,-21],[2,-21]],'#7d4a3f',.85);if(enemy){poly(c,[[-12,-26],[-11,-32],[-7,-37],[7,-37],[11,-33],[13,-26],[11,-22],[7,-24],[6,-28],[-6,-28],[-8,-24],[-12,-23]],gr(c,-37,-24,'#a46963','#a14c4d','#633d51'),INK,1.6);line(c,[[-6,-34],[-1,-35],[4,-35]],'#ffd3a895',1.5);line(c,[[-10,-26],[-6,-26],[4,-29],[9,-27]],'#473f4d',1.2);rr(c,6,-21,4,4,1,'#ffd083');rr(c,-10,-20,5,8,1.8,'#a6865c','#593e42',1);line(c,[[-5,-22],[5,-10]],'#eab382',2.2);}else{el(c,0,-31,11,6.7,gr(c,-38,-24,...p),INK,1.7);rr(c,-11,-30,22,3.4,1.65,p[1],INK,1.3);el(c,-4,-34.5,3.7,1.22,'#ffffff82');star(c,3,-31,2.6,'#ffdf81');}}
function machine(c,kind,t,lvl,aim){
 if(kind===4||kind===5){
  const rocket=kind===5,trim=rocket?'#ff8e70':'#ffe19a';
  c.save();c.scale(.84,.84);soldier(c,false);c.restore();
  rr(c,-21,-4,42,7,3,gr(c,-5,4,'#8aaba3','#425963'),INK,1.8);
  c.save();c.translate(rocket?0:4,rocket?-23:-16);c.rotate(aim);
  rr(c,-9,rocket?-4:-3,rocket?32:28,rocket?8:6,2,rocket?'#a3594c':'#5e7073',INK,1.9);
  rr(c,rocket?17:13,rocket?-5:-4,7,rocket?10:8,2,trim,INK,1.55);
  if(!rocket){line(c,[[5,3],[3,11]],'#433d31',3);line(c,[[8,3],[15,10]],'#433d31',2.5);}
  c.restore();el(c,-5,-25,2.8,1.9,trim);if(lvl===2)star(c,-17,-16,4.2,trim);
  return;
 }
 if(kind===6){
  rr(c,-23,-13,46,18,6,'#243d3d',INK,2.3);
  for(const x of [-17,-9,0,9,17])el(c,x,0,3.5,3.3,'#8fa590','#4b6151',1.2);
  poly(c,[[-23,-11],[-15,-22],[13,-22],[23,-12],[20,-5],[-19,-5]],gr(c,-23,-3,'#cee5a5','#668e71','#406357'),INK,2.4);
  el(c,0,-24,12,7.3,gr(c,-31,-15,'#c8f3bd','#6eaa80','#385b53'),INK,2);
  gun(c,aim,-22,lvl===2?32:27,6,'#a9cdaa');star(c,-13,-13,4.2,'#f2ffdd');return;
 }
 steel(c,kind===3?0:kind,{rr,el,poly,gr,line});
 if(kind===0){
  // Low symmetrical bunker, a flat firing slit, and a distinctly horizontal muzzle.
  poly(c,[[-24,-9],[-24,-24],[-15,-32],[14,-32],[24,-24],[24,-9],[18,2],[-18,2]],gr(c,-32,2,'#b5e5df','#5794ae','#2d506e'),INK,2.6);
  poly(c,[[-24,-24],[-15,-32],[14,-32],[24,-24],[15,-20],[-16,-20]],'#94cad6',INK,1.5);
  rr(c,-17,-19,34,9,3,'#152d47','#a3cfdd',1.7);
  for(const x of [-19,19])line(c,[[x,-13],[x,-4]],'#d8f7f4',2.7);
  gun(c,aim,-16,lvl===2?35:28,7);
 }else if(kind===1){
  // A broad bronze saddle and a flared round muzzle read apart from the bunker.
  rr(c,-20,-15,40,20,5,gr(c,-17,6,'#dfbe82','#98624d','#614553'),INK,2.4);
  for(const x of [-15,15])rr(c,x-3,-13,6,15,2,'#efb772',INK,1.5);
  c.save();c.translate(0,-9);c.rotate(Math.cos(aim)*.29);
  poly(c,[[-7,3],[-9,-26],[-13,-36],[13,-36],[9,-26],[7,3]],gr(c,-37,3,'#ffe5ae','#bb854e','#685565'),INK,2.7);
  el(c,0,-36,13,6,'#f6ca83',INK,2.2);el(c,0,-36,8,3.3,'#26343d');
  line(c,[[-6,-27],[-4,-4]],'#fff0b9ae',2.1);c.restore();
 }else if(kind===3){
  rr(c,-23,-23,46,25,5,gr(c,-23,3,'#a7c49c','#54795f','#34534b'),INK,2.2);
  poly(c,[[-27,-23],[-16,-35],[17,-35],[26,-23],[15,-17],[-17,-17]],gr(c,-36,-17,'#d6e3a9','#819c73','#56725f'),INK,2);
  rr(c,-7,-15,14,19,[5,5,1,1],'#253b37','#c1d7af',1.4);
  line(c,[[8,-31],[8,-51]],'#273c3e',2.6);
  poly(c,[[9,-51],[25,-47],[22,-42],[9,-43]],'#8febad','#365b4a',1.4);
  line(c,[[-20,-22],[-13,-30]],'#edf3bd',2);
 }else{
  // Split prongs and a cold coil, rather than another barrel.
  poly(c,[[-17,3],[-12,-22],[-6,-24],[6,-24],[12,-22],[17,3]],gr(c,-23,6,'#abbae6','#7d80c7','#43446e'),INK,2.2);
  for(const x of [-1,1]){
   poly(c,[[x*8,-17],[x*13,-35],[x*11,-47],[x*6,-48],[x*3,-40],[x*5,-29],[x*3,-20]],gr(c,-48,-18,'#e1ecff','#a484d1','#665290'),INK,2);
   el(c,x*8,-47,3.9,3.9,'#defbff','#405c96',1.55);
  }
  el(c,0,-35,6.8,8,gr(c,-43,-25,'#f0fbff','#70e0f1','#7864d6'),INK,1.55);
  for(let j=0;j<3;j++)rr(c,-8-j,-21+j*6,16+j*2,3.6,1.8,'#ddaef4',INK,1.1);
  if(Math.sin(t*6)>.3)line(c,[[-8,-47],[-2,-50],[2,-45],[8,-47]],'#edffff',1.7);
 }
 bags(c);
 if(lvl>1){poly(c,[[8,-8],[22,-8],[23,2],[15,8],[7,3]],'#263c57','#ffe099',1.6);star(c,15,-1,4.8,'#ffdc83');}
}
function scoutCar(c,a){c.save();c.scale(Math.cos(a)<-.1?-1:1,1);c.rotate(Math.sin(a)*.22);const start=[-16,11], back=[-9,15];
 for(let i=0;i<2;i++)for(const x of [start[i],back[i]]){el(c,x,i===0?-7:-4,5.7,6.2,'#3b4650',INK,1.9);el(c,x,i===0?-7:-4,2.6,3.3,'#959c94','#414d57',.75);}
 poly(c,[[-19,-10],[-18,-19],[-4,-24],[7,-20],[20,-18],[22,-11],[14,-8],[-16,-7]],gr(c,-24,-8,'#fed483','#ba6b46','#a75d48'),INK,2.1);poly(c,[[-12,-16],[-11,-24],[-3,-28],[4,-24],[6,-17]],'#724634',INK,1.55);poly(c,[[-9,-22],[-3,-25],[2,-22],[4,-18],[-8,-18]],'#628b94','#294456',1.05);line(c,[[8,-17],[16,-16]],'#f3c685',1.2);for(const x of [15,19])el(c,x,-12,2.4,2.3,'#ffe1a7','#9c5f3f',.9);line(c,[[-15,-20],[-17,-31]],'#3e5553',1.15);el(c,-17,-31,1.7,1.7,'#ed9461');line(c,[[6,-18],[9,-21],[12,-18],[15,-21]],'#ffedb2',2);c.restore();}
// Distinct shapes as well as colours, shared by the field and the enemy dossier.
// Cold enamel only on friendly miniatures. Distinct bases make silhouettes
// easier to read even when the colors of the role and terrain are similar.
function defensePlinth(c,type){
 const rx=[15,18,15,21,15,15,23][type],ry=[5,6,5,8,5,5,7][type];
 if(type===3||type===6)rr(c,-rx,2-ry,rx*2,ry*2,3,'#173247','#9cd0e6',1.5);
 else if(type===2)poly(c,[[-rx,1],[-rx*.58,1-ry],[rx*.58,1-ry],[rx,1],[rx*.58,1+ry],[-rx*.58,1+ry]],'#263957','#a9c8ed',1.55);
 else el(c,0,1,rx,ry,'#173247','#a6daf2',1.65);
}
function defenseEnamel(c,type){
 // A pair of little rivets on the front edge of the plinth; no labels over units.
 const rx=[15,18,15,21,15,15,23][type],ry=[5,6,5,8,5,5,7][type], tone=['#9ee4ff','#ffd698','#d8c7ff','#b6eedc','#9ee4ff','#ffd698','#b6eedc'][type];
 for(const sign of [-1,1])el(c,sign*rx*.59,ry*.76+1,2,1.3,tone,'#152b40',1);
}
// Industrial shadows behind the armour; only the miniature itself changes.
// Separate mounted enemies from friendly blue stands without extra labels.
function hostileFootprint(c,type){
 if(isFlying(type)){
  shadow(c,5,4,18,5);
  const wing=[[-19,1],[-9,-4],[0,1],[9,-4],[19,1],[8,7],[0,5],[-8,7]];
  poly(c,wing,'#1d222ac0','#1a2329',3);line(c,[wing[0],wing[1],wing[2],wing[3],wing[4]],'#fff0c2',1.35);
  line(c,[[0,2],[0,-13]],'#fff0c2a0',1.2);return;
 }
 if(type===4||type===3){
  const r=type===3?31:23,h=type===3?10:8,shape=[[-r,-1],[-r+7,-h],[r-7,-h],[r,-1],[r-7,h],[-r+7,h]];
  poly(c,shape,'#47221ddd','#221c1b',5);poly(c,shape,'#47221d','#ffe3a1',type===3?2.9:2.0);return;
 }
 const r=[15,20,22,28,22,15,24,17][type];
 if(type===2||type===3||type===4||type===6){
  const h=type===3?8:6;
  rr(c,-r,2-h,r*2,h*2,4,'#352728ad');
  for(const side of [-1,1])rr(c,side*r*.64-3,2+h*.32,6,3,1,'#6d3b32ac');
 }else shadow(c,0,0,r,type===5?6:7);
}
function enemyInsignia(c,type,x,y,scale=1){
 const colors=['#ffb5a1','#b7f5e6','#f3e7ce','#ffe7a1','#ffe080','#ffe2a4','#a8f5dd','#ffa68e'];
 const ink=colors[type];c.save();c.translate(x,y);c.scale(scale,scale);
 rr(c,-6,-6,12,12,2.5,'#181c24',ink,1.15);
 if(type===2)poly(c,[[-3,-3],[3,-3],[3,0],[0,3],[-3,0]],ink);
 else if(type===3){line(c,[[-3,-.4],[0,-3],[3,-.4]],ink,1.45);line(c,[[-3,2.5],[0,0],[3,2.5]],ink,1.45);}
 else if(type===4)poly(c,[[0,-3.6],[3.3,0],[0,3.6],[-3.3,0]],ink);
 else if(type===5)line(c,[[-3,1.1],[0,-1.7],[3,1.1]],ink,1.65);
 else if(type===6){line(c,[[-3,2],[-3,-.7],[0,-3],[3,-.7],[3,2]],ink,1.35);line(c,[[-1,1],[1,1]],ink,1.3);}
 else if(type===7)poly(c,[[0,-4],[-3,1],[-.6,1],[-1.3,4],[3,-1],[.6,-1]],ink);
 else if(type===1){line(c,[[-2,3],[-2,-3]],ink,1.35);poly(c,[[-2,-3],[3,-1],[-2,1]],ink);}
 else el(c,0,0,2,2,ink);
 c.restore();
}
function scoutMark(c,a,state){
 c.save();c.rotate(a);for(const x of (state==='dash'?[-6,4,14]:[-4,7])){
 const points=[[x-3,-6],[x+3,0],[x-3,6]];
 line(c,points,'#292d3c',5.2);line(c,points,state==='dash'?'#ffa777':'#ffe09b',2.7);
 }c.restore();
}
function tank(c,type,a){if(type===ESCUDERO||type===CENTELLA){
 c.save();c.rotate(Math.sin(a)*.17);
 if(type===ESCUDERO){
  rr(c,-22,-21,44,23,4,'#344451',INK,2);for(const x of [-16,-7,7,16])rr(c,x-3,-11,6,12,1,'#56707a');
  poly(c,[[-22,-18],[-16,-34],[0,-42],[16,-34],[22,-18],[13,-12],[-13,-12]],'#2d6375','#9ee9de',2.5);
  line(c,[[-15,-22],[-9,-29],[0,-33],[9,-29],[15,-22]],'#dcfff1',2.9);
  rr(c,-4,-20,8,5,1,'#abf6e0',INK,1);
 }else{
  c.rotate(a-Math.PI/2);
  for(const x of [-12,12])rr(c,x-4,-10,8,18,2,'#41333b',INK,1.5);
  poly(c,[[0,-23],[-13,-5],[-8,9],[8,9],[13,-5]],'#bb4d4b','#472e38',2);
  poly(c,[[-5,-9],[0,-16],[5,-9],[4,-5],[-4,-5]],'#ffd292');
  for(const x of [-6,6])line(c,[[x,7],[x,14]],'#ffd171',2.4);
 }
 c.restore();return;
}if(type===1){scoutCar(c,a);return;}if(modelTank(c,type,a))return;const boss=type===3;const co=boss?['#b7acb4','#8d5366','#513c57']:type===4?['#f2c14e','#b8862f','#6e4f1e']:['#edc082','#aa6850','#764548'];c.save();const sc=boss?1.30:1.13;c.scale(sc,sc);c.rotate(Math.sin(a)*.22);
 for(const x of [-14,14]){rr(c,x-7,-17,14,22,3,'#38424b','#293643',2.2);for(let i=0;i<5;i++)rr(c,x-5,-15+i*4,10,2,1,'#788380');}
 if(boss){poly(c,[[-21,-8],[-19,-24],[17,-24],[23,-9],[16,0],[-18,0]],gr(c,-24,0,...co),INK,2.2);poly(c,[[-16,-8],[19,-8],[14,-2],[-14,-2]],'#644559',INK,1.35);poly(c,[[-16,-20],[-14,-33],[9,-33],[16,-27],[15,-18],[-12,-17]],gr(c,-33,-18,'#d2b4b5','#875260'),INK,2);rr(c,-7,-34,10,5,1.6,'#697070',INK,1.1);for(const x of [-14,13])rr(c,x-3,-12,6,3,.9,'#f3bb80',INK,1);gun(c,Math.cos(a)<0?PI+.1:-.08,-25,37,8,'#a18a91');}
 else {rr(c,-18,-24,36,25,8,gr(c,-24,1,...co),INK,2.2);poly(c,[[-16,-13],[15,-13],[11,-6],[-10,-6]],'#692d333a');el(c,0,-24,12,8,gr(c,-33,-15,type===4?'#ffe5a4':'#ebcc91',type===4?'#b6852f':'#aa6b55'),INK,2.1);el(c,-2,-28,5,3,'#d9b479','#735b4f',1.1);gun(c,Math.cos(a)<0?PI+.16:-.16,-23,28,6,co[1]);for(const x of [-11,11])el(c,x,-9,2.8,2.2,'#ffdd9c');}
 star(c,-1,-11,4.4,'#ffe7a2');for(const x of [-13,13])el(c,x,-14,1.2,1.05,'#d0ae96','#695154',.55);line(c,[[-13,-7],[0,-5],[12,-7]],'#442d3eab',1.2);if(boss){line(c,[[-13,-30],[-3,-31],[8,-31]],'#ffe1b88a',1.75);for(let j=0;j<3;j++)line(c,[[6+j*2,-23],[9+j*2,-19]],'#e5bfaa82',1.1);}else{line(c,[[-12,-19],[-8,-22],[0,-22]],'#ffd9a07a',1.2);line(c,[[7,-19],[10,-16],[12,-17]],'#694355b5',1.4);}c.restore();}
function base(c,x,y,t,shield){
 if(shield){el(c,x,y-6,57,22,'#8aefff27','#b8f5fe',2.7);el(c,x,y-8,49,16,'#bdf9ff16','#a7dde9',1.4);}c.save();c.translate(x,y+7);c.scale(.99,.87);shadow(c,2,4,52,20);rampart(c,{rr,el,poly,gr,line});flag(c,26,-27,true,t,.95);c.restore();}
function gate(c,x,y,t,angle=0){c.save();c.translate(x,y);c.rotate(angle);for(const z of [-36,36]){shadow(c,z,3,17,8);rr(c,z-10,-14,20,19,4,gr(c,-14,4,'#dfac83','#966854'),INK,1.55);rr(c,z-11,-15,22,6,2,'#ad5148',INK,1.3);flag(c,z-2,3,false,t,.72);}el(c,0,0,12,7,'#a34d4466');line(c,[[-6,-2],[0,3],[6,-2]],'#f59060',2.3);c.restore();}
export function draw(c,g,s,selected,placing,time,hover=null,aim=null,hint=null,quiet=false,moveRange=null,heroAim=false,focusLane=null,capped=false){const H=boardHeight(s),W=boardWidth(s),L=boardLeft(s);c.drawImage(g,L,0,W,H);const m=boardFor(s),roadsHere=mapPaths(s);roadsHere.forEach((p,i)=>{if(i!==m.gateLane){const [x,y]=p[0];if(y>0)gate(c,x+(p[1][0]>x?1:-1)*30,y,time,p[1][0]>x?-Math.PI/2:Math.PI/2);else gate(c,x,34,time);}});
 if(s.phase==='prep'&&focusLane!==null&&roadsHere[focusLane]){const road=roadsHere[focusLane];c.save();c.setLineDash([14,10]);line(c,road,'#fff4bdbb',4);c.restore();}
 if(m.gateLane!=null){const open=gateOpen(s);const [x,y]=[240,131];c.save();c.translate(x,y);for(const v of [-31,31]){shadow(c,v,5,14,8);rr(c,v-7,-21,14,31,3,gr(c,-21,10,'#cbd5cb','#5a737c'),'#374e59',2);el(c,v,-18,4,4,open?'#a8ffb5':'#ff9876','#384f56',1.3);}
  if(!open){rr(c,-30,-16,60,20,3,gr(c,-16,4,'#8b6262','#514d5c'),'#342f41',2);for(let i=-22;i<=22;i+=11)line(c,[[i-3,1],[i+4,-13]],'#edaa708c',2.8);}
  else{for(const v of [-22,22])rr(c,v-5,-13,10,17,2,'#617f7e','#334e59',1.5);poly(c,[[-8,8],[8,8],[0,17]],'#fcf2b7','#5f745c',1.5);}
  c.restore();}
 for(const [i,d] of mapDevices(s).entries()){
  const used=s.deviceUsed!==null, color=d.kind==='hold'?'#86efd4':'#ffd18d';
  const ready=deviceReady(s,i);
  if(ready||s.phase==='prep'){
   c.save();c.setLineDash([7,7]);el(c,d.x,d.y,d.r,d.r,ready?(d.kind==='hold'?'#91f7d31d':'#ffad5d1f'):'#00000000',ready?color:color+'7a',ready?2.6:1.7);c.restore();
  }
  el(c,d.x,d.y,24,14,'#142b37c9',used?'#78928e':ready?'#ffe8a5':color,ready?3:1.5);
 }
 if(s.radio){const {x,y}=s.radio;coverageRing(c,x,y,RADIO.radius,'#58edbb29','#c1ffe9',true);el(c,x,y,28,18,'#8ffadb58','#e1fff7',2.8);}
 if(aim!==null&&hover){const r=POWER[aim].radius;coverageRing(c,hover.x,hover.y,r,aim===0?'#ffd09830':'#78e6fc30',aim===0?'#ffe38e':'#bbf7ff',true);}
 if(hint!==null&&selected===null){const [x,y]=m.pads[hint];el(c,x,y,31,22,'#ffdf5638','#ffef99',2.9);poly(c,[[x-5,y-28],[x+5,y-28],[x,y-20]],'#fff3b6','#916448',1);}
 if(selected!==null){const [x,y]=m.pads[selected],t=s.towers[selected];if(t||placing!==null||moveRange!==null){
  const R=moveRange??stats(t||{kind:placing,lvl:1}).range;
  if((t?.kind??placing)===3&&moveRange===null){
   for(const g of t?.squad??squadPreview(s,selected)){el(c,g.x,g.y,9,7,'#182d3d90','#c6fbc7',2.2);line(c,[[g.x,g.y],[g.x,g.y-12]],'#e8ffd3',1.8);}
  }else coverageRing(c,x,y,R,'#bbe4f41a','#ffe5a1');
  if(s.phase==='prep'&&!t&&(placing!==null||moveRange!==null)&&placing!==3){const active=forecast(s);
   firingSpans(s,selected,R).forEach((spans,i)=>{if(!active[i].some(Boolean))return;
    for(const [from,to] of spans){const ends=[position(s.paths[i],from),position(s.paths[i],to)];line(c,ends,'#172834cc',7.2);line(c,ends,'#fff1ad',3.5);}
   });
  }
 }}
 if(s.map===8&&!quiet){const angle=time*.75; c.save();c.globalAlpha=.15;poly(c,[[410,493],[410+66*Math.cos(angle-.28),493+33*Math.sin(angle-.28)],[410+66*Math.cos(angle+.28),493+33*Math.sin(angle+.28)]],'#fff3b2');c.restore();}
 const hero=s.hero,patrol=heroPosition(hero);
 if(hero&&s.map===1&&(!hero.id||hero.id==='aguja')){HERO.posts.forEach(([x,y],i)=>{const marked=hero.lane===i&&hero.to===null,going=hero.to===i;
  el(c,x,y,26,16,marked||going?'#f3b6fa86':'#43284b7a',marked||going?'#fff0fa':'#f3c0f6',3);
  if(!marked){poly(c,[[x,y-8],[x+8,y],[x,y+8],[x-8,y]],going?'#fdf0ff':'#a567af','#5e3b6c',1.6);}
 });}
 if(heroAim&&patrol){
  const [x,y]=patrol, edge='#f5d9ff';
  el(c,x,y,27,18,'#402c597e','#1d162d',6);
  el(c,x,y,27,18,'#402c5930',edge,3);
  for(const d of [-1,1]){line(c,[[x+d*32,y],[x+d*39,y]],edge,3);line(c,[[x,y+d*22],[x,y+d*29]],edge,3);}
 }
 if(heroAim&&patrol&&hover){line(c,[patrol,[hover.x,hover.y]],'#fff0ff8c',1.6);el(c,hover.x,hover.y,17,12,'#513b512a','#ffdbfd',2);}
 if(hero?.target){const {x,y}=hero.target;line(c,[patrol,[x,y]],'#edd9ffbb',2);el(c,x,y,15,10,'#513b5190','#ffdbfd',2.2);}
 for(const g of squadActors(s)){c.save();c.translate(g.x,g.y);shadow(c,0,0,11,6);
  el(c,0,1,7.5,3.5,'#183951','#a5d8f2',1.45);
  if(!drawUnit(c,'patrol',g.enemy!==null?'action':'move',quiet?.2:(time*.9+g.x*.013)%1,4,0,0,.82)){c.scale(.59,.59);soldier(c,false,g.enemy!==null&&!quiet?time:0);rr(c,4,-18,11,15,3,'#91dbad','#1d534a',2);}
  c.restore();if(g.hp<g.max){rr(c,g.x-9,g.y-27,18,3,1,'#1b352f');rr(c,g.x-9,g.y-27,18*g.hp/g.max,3,1,'#a8f3b1');}}
 m.pads.forEach(([x,y],i)=>pad(c,x,y,selected===i,!!s.towers[i],time,(m.tips??[[3,5],[3,4,7],[2,3,5]][s.map]).includes(i),s.map===1,capped));const actors=s.towers.flatMap((t,i)=>t?[{x:m.pads[i][0],y:m.pads[i][1],t,i}]:[]).concat(s.enemies.map(e=>({x:e.x,y:e.y,e})),patrol?[{x:patrol[0],y:patrol[1],hero}]:[],[{x:m.baseX??239,y:H-(m.baseX!=null?38:27)}]).sort((a,b)=>a.y-b.y);
 const recoil=[];if(!quiet)for(const f of s.fx){if(f.pad!=null&&['shot','shell','zap'].includes(f.type))recoil[f.pad]=Math.max(recoil[f.pad]||0,f.life/f.max);}
 const spacing=smallVehicleSpacing(s.enemies);
 const escorts=s.enemies.filter(e=>e.type===ESCUDERO&&e.hp>0&&e.freeze<=0);
 const nearby=new Map(),crowdCells=new Map(), cell=(x,y)=>`${x}:${y}`, step=43;
 for(const e of s.enemies){const key=cell(Math.floor(e.x/step),Math.floor(e.y/step));if(!crowdCells.has(key))crowdCells.set(key,[]);crowdCells.get(key).push(e);}
 for(const e of s.enemies){const x=Math.floor(e.x/step),y=Math.floor(e.y/step);let count=0;for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(const other of crowdCells.get(cell(x+dx,y+dy))??[])if(other!==e&&Math.hypot(e.x-other.x,e.y-other.y)<step)count++;nearby.set(e.id,count>=2);}
 const bars=[],effects=[],scouts=[],windups=[];for(const {x,y,t,e,i,hero:h} of actors){if(h){c.save();c.translate(x,y);shadow(c,0,0,22,9);const walk=(h.to!==null||h.target)&&!quiet?time:0,hs=heroSpec(h);heroModel(c,hs,h.to===null?h.aim:h.to===0?PI:0,walk,h.level);c.restore();continue;}if(t){c.save();c.translate(x,y);shadow(c,1,1,22,10);defensePlinth(c,t.kind);const kick=recoil[i]||0;if(t.kind!==GUNNER)c.translate(-Math.cos(t.aim)*kick*2,-Math.sin(t.aim)*kick*2);
 if(towerSprite(c,t,i,time,kick,s.fieldClock,quiet)){if(t.lvl>1){poly(c,[[8,-8],[22,-8],[23,2],[15,8],[7,3]],'#263c57','#ffe099',1.6);star(c,15,-1,4.8,'#ffdc83');}}
 else machine(c,t.kind,time,t.lvl,t.aim);defenseEnamel(c,t.kind);if(t.copper){el(c,-15,-2,6.4,5.3,'#483343','#ffd09a',1.7);line(c,[[-18,-1],[-15,-5],[-15,-1],[-12,-3]],'#ffdda5',1.3);}c.restore();continue;}if(!e){base(c,x,y,time,s.shield);continue;}if(y<6)continue;const blend=spacing.get(e.id)||0,stagger=lightStagger(e,H,blend); const dx=-Math.sin(e.a)*stagger,dy=Math.cos(e.a)*stagger;const scout=scoutSignal(e);if(scout)scouts.push({x:x+dx*blend,y:y+dy*blend,a:e.a,scout});c.save();c.translate(x+dx,y+dy);const winding=e.windup>0;if(winding)windups.push(e);const gait=e.type===0&&e.freeze<=0&&!quiet&&!winding?time+e.id:0;hostileFootprint(c,e.type);c.translate(0,quiet||e.freeze>0||e.mapHold>0||e.windup>0?0:Math.sin(time*(e.type===0?13:18)+e.id)*(e.type===0?1.7:.65));if(winding&&!quiet){const p=1-e.windup/ATTACK_WINDUP,lean=.08+.26*Math.min(1,p*1.6);c.rotate(-lean*(Math.cos(e.a)<0?-1:1));c.translate(0,-2.4*Math.sin(p*PI));}if(e.type>0&&s.enemies.length<=18&&e.freeze<=0&&!quiet&&e.y>18&&Math.sin(time*17+e.id)>.10){const a=e.a;for(let i=0;i<3;i++){const q=12+i*5;el(c,-Math.cos(a)*q+Math.sin(a)*i,-Math.sin(a)*q,i+2,i+1,['#d9b27d77','#e8fff488','#f1d39a8a','#d1ece488','#edd0958a','#c3dac888','#e7a8768a','#e8e9ad82','#d6f6eb83'][m.biome??s.map]);}}if(m.rampage&&e.type===3&&e.hp<=e.max/2){el(c,0,1,31,9,'#fe8a4b60','#ffd187',2.1);if(!quiet)for(const v of [-1,1])el(c,v*(23+4*Math.sin(time*14)),5,5,2.3,'#ffd59a');}const effect=e.freeze>0?'freeze':e.mapHold>0?'held':e.slowTime>0||e.tacticSlow>0?'slow':null;if(effect){const colors=effect==='freeze'?['#89eaff57','#a6f2ff']:effect==='held'?['#94ffcf50','#9df5df']:['#c9afff48','#d9c3ff'];el(c,0,1,e.type===3?27:17,e.type===3?10:8,colors[0],colors[1],2);effects.push({x:Math.max(L+10,Math.min(L+W-10,x)),y:Math.min(H-10,y+9),effect});}if(e.exposed>0){const r=e.type===3?28:19;for(const d of [-1,1])line(c,[[d*(r+1),-12],[d*(r+7),-7],[d*(r+1),-2]],'#18352e',5);for(const d of [-1,1])line(c,[[d*(r+1),-12],[d*(r+7),-7],[d*(r+1),-2]],'#b6ffd3',2.6);}if(enemySprite(c,e,quiet)){}
 else if(e.type===0){c.save();c.scale(1.07,1.08);soldier(c,true,gait);c.restore();}else if(isFlying(e.type)){c.translate(0,-13);wasp(c,e.a,quiet?0:time+e.id);}else tank(c,e.type,e.a);if(e.type===ESCUDERO&&e.freeze<=0){el(c,0,1,29,12,'#9fe9e530','#9fe9e5',1.8);}if(escortProtection(e,escorts)){el(c,0,1,15,7,'#9fe9e532','#9fe9e5a0',1.3);}if(e.type===CENTELLA&&e.burstAt!==undefined&&s.last-e.burstAt<2.45){line(c,[[-15,1],[-9,-4],[14,-4],[18,1]],'#ffddb2',2.8);}if(e.flash>0){const subdued=e.type<2&&nearby.get(e.id);el(c,-3,-14,subdued?5:e.type===0?8:12,subdued?4:e.type===0?6:8,subdued?'#ffecab26':'#ffecab5a');if(!quiet&&!subdued){line(c,[[-8,-17],[-14,-22]],'#fff7d7',1.6);line(c,[[6,-13],[12,-11]],'#ffd17d',1.6);}}if(e.hp<e.max||e.type>=2)bars.push({e,x:x+dx*blend,y:y+dy*blend,subdued:e.type<2&&nearby.get(e.id)});c.restore();}
 if(s.objective?.id==='hunt'){
  const boss=s.enemies.find(e=>e.type===3&&e.hp>0&&e.y>15);
  if(boss)coverageRing(c,boss.x,boss.y+3,34,'#e65d5221','#ffa485',true);
 }
 if(s.objective?.id==='beacons')for(const [i,z] of BEACON_ZONES.entries()){
  const on=s.objective.counts[i]===extraObjective(s.map).goal,edge=on?'#e8ff8a':'#f3df98';
  c.save();c.globalAlpha=on?1:.87;const y=z.y-5;
  el(c,z.x,y+8,21,10,'#172d39ac',edge,2);
  poly(c,[[z.x-11,y+6],[z.x-7,y-11],[z.x+7,y-11],[z.x+11,y+6]],on?'#d8f87f':'#696d45',edge,2);
  line(c,[[z.x-6,y-2],[z.x+7,y-2]],on?'#f9ffda':'#bcb875',2);rr(c,z.x-11,y+12,22,16,4,'#213038',edge,1.5);
  c.textAlign='center';c.textBaseline='middle';c.fillStyle=edge;c.font='800 12px system-ui';c.fillText(on?'✓':'AB'[i],z.x,y+21);c.restore();
 }
 if(s.objective)drawObjectives(c,s,time,quiet);
 if(s.convoy)for(const truck of s.convoy.trucks){c.save();c.translate(truck.x,truck.y);c.rotate(Math.sin(truck.a)*.2);if(!quiet)c.translate(0,Math.sin(time*7+truck.id)*.8);convoyTruck(c,time,truck.flash);c.restore();
  const w=34,cx=Math.max(L+w/2+2,Math.min(L+W-2-w/2,truck.x)),yy=Math.max(8,truck.y-46);
  rr(c,cx-w/2,yy,w,6,2,'#2e4a44','#c9e8d8a0',1);const hh=Math.max(0,(w-2)*truck.hp/truck.max);if(hh>0)rr(c,cx-w/2+1,yy+1,hh,4,1.5,'#8fe3b0');
 }
 for(const f of s.fx){const a=f.life/f.max,p=1-a,{x,y,ex,ey}=f;c.save();
 if(f.type==='cratePickup'){if(!quiet){const yy=y-27-17*p; c.globalAlpha=Math.min(1,a*3);c.font='800 13px system-ui';const w=c.measureText(f.label).width+22;rr(c,x-w/2,yy-10,w,21,6,'#1c3039',f.color,1.5);c.fillStyle=f.color;c.textAlign='center';c.textBaseline='middle';c.fillText(tr(f.label),x,yy);}c.restore();continue;}
 if(f.type==='supplies'){if(!quiet){const xx=Math.max(L+27,Math.min(L+W-27,x)),yy=Math.max(16,y-30-p*13);c.globalAlpha=Math.min(1,a*2);rr(c,xx-24,yy-10,48,19,7,'#352d24ee','#facc75',1.6);rr(c,xx-20,yy-4,10,8,1.7,'#ffce7c','#865731',1);line(c,[[xx-15,yy-4],[xx-15,yy+4]],'#865731',1.2);c.font='bold 14px system-ui';c.textAlign='left';c.textBaseline='middle';c.fillStyle='#fff1cb';c.fillText('+'+f.value,xx-7,yy);}c.restore();continue;}
 if(['arrival','assemble','surge','shield','gateDrop','breach','signal'].includes(f.type)){
  c.globalAlpha=.43+.47*a;
  if(f.type==='arrival'){
   const yy=y+(quiet?9:p*28);for(let z=0;z<3;z++){line(c,[[x-14,yy+z*8],[x,yy+8+z*8],[x+14,yy+z*8]],'#254355ac',4);line(c,[[x-13,yy+z*8],[x,yy+7+z*8],[x+13,yy+z*8]],f.color,2.6);}
  }else if(f.type==='assemble'){
   const q=quiet?1:1-p;for(const flip of [-1,1]){const dx=flip*(18+q*17);line(c,[[x+dx,y-17],[x+dx,y+4],[x+dx-flip*8,y+11]],'#253b4d',5);line(c,[[x+dx,y-17],[x+dx,y+4],[x+dx-flip*8,y+11]],f.color,2.8);}
   if(!quiet)for(let k=0;k<6;k++){const an=k*TAU/6;el(c,x+Math.cos(an)*(13+p*28),y+Math.sin(an)*(5+p*12)-8*p,2.2*a+1,2,f.color);}
  }else if(f.type==='gateDrop'){
   const yy=y-24*(quiet?0:Math.max(0,1-p*3.7));rr(c,x-23,yy-7,46,15,3,'#243c47',f.color,2.6);for(let j=-18;j<=16;j+=8)line(c,[[x+j,yy+4],[x+j+6,yy-4]],f.color,2.2);
  }else if(f.type==='shield'){
   const r=quiet?27:22+p*18;poly(c,[[x-r,y-24],[x,y-35],[x+r,y-24],[x+r*.75,y-6],[x,y+9],[x-r*.75,y-6]],'#95e7fb22',f.color,2.5);
  }else if(f.type==='breach'){
   const z=quiet?12:p*32;line(c,[[x-10-z,y-12],[x,y-30-z/2],[x+10+z,y-12]],f.color,3.5);if(!quiet)for(let j=0;j<5;j++)el(c,x+(j-2)*(8+z/2),y-8-z*(j%2+1)/3,2+a*2,1.6,f.color);
  }else{
   const r=quiet?f.r*.64:f.r*(.25+p*.75);c.setLineDash(f.type==='signal'?[9,6]:[]);el(c,x,y,r,r*.51,'#ffffff00',f.color,3);c.setLineDash([]);
   if(!quiet)for(let j=0;j<8;j++){const v=.3+j*TAU/8;const xx=x+Math.cos(v)*r,yy=y+Math.sin(v)*r*.51;line(c,[[xx-2,yy-2],[xx+2,yy+2]],f.color,2.35);}
  }
  c.restore();continue;
 }c.globalAlpha=Math.min(1,a*1.7);if(f.type==='pulse'||f.type==='comet')el(c,x,y,f.r,f.r,'#ffffff00',f.color,1.45);if(f.type==='comet'){const z=Math.min(1,p*3.3);if(z<1&&!quiet)plane(c,x-122+z*147,y-116+z*136,1.15,2.38);else{const q=Math.max(0,(p-.29)/.71);el(c,x,y,f.r*(.3+q*.7),f.r*(.3+q*.7),'#ffbc6655','#ffde8f',3);el(c,x,y,15*a+2,12*a+2,'#fff5c7');for(let j=0;j<(quiet?0:8);j++){const v=j*TAU/8+.44;el(c,x+Math.cos(v)*f.r*q,y+Math.sin(v)*f.r*q,1+5*a,1+3*a,j%2?'#ffad64':'#fff0b4');}}}else if(f.type==='shot'){line(c,[[x+(ex-x)*p,y+(ey-y)*p],[ex,ey]],f.color,2.4);if(!quiet&&s.towers[f.pad]?.kind!==GUNNER)star(c,x,y,5.5*a+2,'#fff1b8');}else if(f.type==='zap'){const j=quiet?0:Math.sin(time*170)*8,points=[[x,y],[x+(ex-x)*.31+j,y+(ey-y)*.31],[x+(ex-x)*.66-j,y+(ey-y)*.66],[ex,ey]];if(!quiet)line(c,points,'#646cfa',6);line(c,points,f.color,2.8);}else if(f.type==='shell'){if(!quiet){c.globalAlpha*=.85;for(let j=0;j<6;j++){const a=j*TAU/6+.25,q=(.39+p*.75)*f.r;el(c,ex+Math.cos(a)*q,ey+Math.sin(a)*q*.49,3+p*7,2+p*4,j%2?'#a962406b':'#f2b37186');}}line(c,[[x,y],[ex,ey]],'#fff2b170',1.7);el(c,ex,ey,f.r*(.25+p*.75),f.r*(.14+p*.40),'#ffba6950','#ffc274',2);el(c,ex,ey,10*a+2,7*a+1,'#fff7ce');}else if(f.type==='crack'&&s.map===ART_MAP){boom(c,f,a,p,quiet,s.enemies.length);}
 else {const r=f.r??31;el(c,x,y,r*(.2+p*.8),r*(f.type==='pulse'||f.type==='burst'?1:.56)*(.2+p*.8),'#fff5c925',f.color,3);if(f.type!=='build'&&!quiet)for(let j=0;j<(s.enemies.length>16?4:8);j++){const a=j*TAU/(s.enemies.length>16?4:8)+.44;el(c,x+Math.cos(a)*r*p,y+Math.sin(a)*r*p*.65,1+3*(1-p),1+2*(1-p),j%2?f.color:'#fff0b4');}}c.restore();}
 // Draw state symbols over the effects layer so they remain visible at phone scale.
 // Prefer frozen units when markers would overlap in a tightly packed column.
 const shown=[];
 for(const item of [...effects.filter(o=>o.effect==='freeze'),...effects.filter(o=>o.effect==='held'),...effects.filter(o=>o.effect==='slow')]){
  if(shown.some(o=>Math.abs(o.x-item.x)<15&&Math.abs(o.y-item.y)<13))continue;
  effectMark(c,item.x,item.y,item.effect);shown.push(item);
 }
 const marked=[];for(const {x,y,a,scout} of scouts.sort((a,b)=>Number(b.scout==='dash')-Number(a.scout==='dash'))){if(marked.some(([u,v])=>Math.hypot(x-u,y-v)<26))continue;c.save();c.translate(Math.max(L+20,Math.min(L+W-20,x)),y+11);scoutMark(c,a,scout);c.restore();marked.push([x,y]);}
 const drawn=[];
 // Reserve the whole Coloso label including the badge, so an escort cannot cover it.
 const barLayout=bars.map(({e,x,y,subdued})=>{const boss=e.type===3,w=boss?48:subdued?16:28,icon=e.type>=2,mark=icon?15:0;
  const cx=Math.max(L+5+mark+w/2,Math.min(L+W-5-w/2,x));
  const yy=Math.max(10,Math.min(H-14,y-(boss?58:e.type===5?54:e.type===0?48:45)));
  // A wind-up warning is drawn above the health bars and never loses priority.
  return {e,boss,w,cx,yy,icon,subdued,left:cx-w/2-mark-2,right:cx+w/2+2,top:yy-4,bottom:yy+12};});
 const bosses=barLayout.filter(o=>o.boss);
 const overlap=(a,b)=>a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom;
 const priority=[0,1,3,8,6,7,5,4];
 for(const b of barLayout.filter(o=>!o.boss).sort((a,b)=>priority[b.e.type]-priority[a.e.type]||b.yy-a.yy).concat(bosses)){
  const {e,boss,w,cx,yy,icon,subdued}=b;if(!boss&&(bosses.some(o=>overlap(o,b))||drawn.some(o=>overlap(o,b))))continue;drawn.push(b);
  const x=cx-w/2, h=boss?9:subdued?4:7;c.save();if(subdued)c.globalAlpha=.59;
  rr(c,x-1,yy-1,w+2,h+2,3,'#181c23','#171922',1.4);
  rr(c,x,yy,w,h,2,'#483039',boss?'#ffe6b2':'#f3ddc4',boss?1.6:1.15);
  const fill=Math.max(0,Math.min(1,e.hp/e.max));
  if(fill>0)rr(c,x+1,yy+1,(w-2)*fill,h-2,1.3,EN[e.type].color);
  if(icon)enemyInsignia(c,e.type,x-8,yy+h/2,boss?1.1:1);c.restore();
 }
 for(const e of windups){
  const p=1-e.windup/ATTACK_WINDUP,g=quiet?1:.92+.22*p;
  c.save();c.translate(e.x,Math.max(17,e.y-62));c.scale(g,g);
  poly(c,[[-10,-9],[10,-9],[0,9]],'#ffdc87','#30243b',2.8);
  line(c,[[0,-5],[0,-1]],'#30243b',2.3);el(c,0,3,1.2,1.2,'#30243b');
  c.restore();
 }
 for(let i=0,N=quiet?0:s.enemies.length>16?6:17;i<N;i++){const x=L+(i%2?W-29:3)+(i*7.9+time*(3+i%3))%26,y=(i*63.7+Math.sin(time*.78+i)*13+H)%H;el(c,x,y,.8+i%3*.4,.8+i%2*.35,['#fff7c370','#ffffff9b','#fff1af65','#e5fff26c','#ffc0977b','#d9f6b46c','#ffce9572','#e1f1a878','#cef5f776','#fff0b376'][m.biome??s.map]);}}
function specialTerrain(c,kind,r,clear){
 const points=[[53,63],[114,293],[414,92],[52,564],[372,551],[413,456],[53,453],[285,111],[96,633],[427,648],[202,397],[332,62],[74,234],[397,320],[222,80],[330,502],[354,673],[124,618],[458,311],[21,675]];
 const sheen={caldera:'#fc8961',foundry:'#d79f62',salt:'#e5f5df',crystal:'#afe7ff',marsh:'#a0c877'}[kind];
 for(const [x,y] of points){if(!clear(x,y))continue;c.save();c.translate(x,y);const u=.7+r()*.55;c.scale(u,u);
  if(kind==='caldera'){
   el(c,1,4,33,19,'#77363588','#e1875c',2);el(c,2,1,24,12,'#d56846','#fbb06e',1.5);
   poly(c,[[-17,3],[-14,-9],[-4,-18],[9,-9],[15,0],[6,9]],'#4c3a4c','#af755f',2);
   line(c,[[-27,-2],[-16,4],[-20,11],[-6,16]],sheen,2.3);
  }else if(kind==='foundry'){
   rr(c,-23,-17,46,27,3,'#655249','#3a3339',2);rr(c,-22,-21,44,8,2,'#a97757','#e4b477',1.4);
   for(const w of [-14,0,14]){rr(c,w-4,-16,8,16,2,'#58413e','#332c31',1.5);el(c,w,-12,3,3,'#f5a453');}
  }else if(kind==='salt'){
   poly(c,[[-24,-7],[12,-14],[28,1],[4,16],[-23,12]],'#d9dbac','#7c9b91',2);
   poly(c,[[-19,-5],[11,-9],[22,1],[3,11],[-19,8]],'#6baba8',sheen,1.5);
   line(c,[[-15,1],[8,-3],[16,1]],'#b8e0d2',1.6);
  }else if(kind==='crystal'){
   el(c,0,6,24,10,'#26385375');
   for(const z of [-12,0,13]){const h=z===0?31:18;poly(c,[[z-6,3],[z-8,-h*.68],[z,-h],[z+7,-h*.61],[z+6,4]],gr(c,-h,4,'#dfecfb','#7ab3d8','#4f719d'),'#456184',1.7);line(c,[[z,-h+2],[z,0]],sheen,1.4);}
  }else{
   el(c,0,3,24,12,'#365c56','#668a6b',1.4);for(const z of [-9,0,10])line(c,[[z,6],[z-3,-9],[z+3,-15]],sheen,2.7);
   for(const z of [-12,12])el(c,z,-11+(z<0?4:0),2.4,2.4,'#fff3a1');
  }
  c.restore();
 }
}
function drawObjectives(c,s,time,quiet){
 const recovery=s.objective.id==='recovery';
 for(const [i,{x,y,kind,accent}] of objectiveSites(s).entries()){
  const state=objectiveStatus(s,i),sealed=state==='expired',done=state==='done',lit=['ready','active'].includes(state),jammed=state==='jammed';
  const edge=done?'#aef0b2':sealed?'#8a9ea7':jammed?'#ff9c82':accent??(recovery?'#baf4ff':'#e0c5ff');
  c.save();c.translate(x,y);
  shadow(c,0,0,29,14);el(c,0,0,31,14,lit?'#e9e2f238':'#16293072',edge,2.3);
  if(lit){c.setLineDash([5,4]);el(c,0,0,38+(quiet?0:Math.sin(time*5)*2),20,'#ffffff00',edge,1.65);c.setLineDash([]);}
  if(recovery){
   if(s.map===CRATE_MAP){if(!done){c.save();c.globalAlpha=sealed?.38:lit?1:.83;drawCrate(c,0,-6,1.52,kind);c.restore();}}
   else if(s.map===ART_MAP){drawCrate(c,0,-9,1);}
   else{
   rr(c,-20,-20,40,23,4,done?'#365753':sealed?'#3c5057':'#346479','#243745',3);
   poly(c,[[-20,-20],[-13,-26],[18,-26],[21,-19]],done?'#8fc4a2':sealed?'#6b8990':'#81c3d5','#243745',2);
   for(const z of [-14,12])rr(c,z,-21,4,20,1,edge);
   line(c,[[-5,-12],[5,-12]],edge,3);
   }
  }else{
   for(const side of [-1,1])line(c,[[side*18,1],[0,-53]],'#c5d3e7',4);
   for(const yy of [-8,-19,-30])line(c,[[yy/4-18/4,yy],[18/4-yy/4,yy]],'#95a2c4',2);
   rr(c,-17,-10,34,11,3,'#555672','#2b2e52',2);
   poly(c,[[-25,-45],[-4,-53],[14,-41],[-8,-30]],lit||done?'#b2a2dc':'#747999','#303551',3);
   line(c,[[-11,-37],[2,-44],[9,-55]],edge,2.2);el(c,9,-55,4,3,edge,'#313859',1.5);
   if(state==='active'||done){const n=state==='active'?(quiet?0:Math.sin(time*5)*2):0;for(let j=0;j<2;j++)line(c,[[18+j*6,-63+n],[23+j*6,-56+n],[21+j*6,-49+n]],edge,2);}
  }
  rr(c,-12,10,24,18,4,'#1a2736',edge,1.6);c.fillStyle=edge;c.font='800 13px system-ui';c.textAlign='center';c.textBaseline='middle';c.fillText(done?'✓':String.fromCharCode(65+i),0,20);
  if(state==='active'){rr(c,-30,-68,60,6,2,'#253347',edge,1);rr(c,-29,-67,Math.max(1,58*s.objective.charge/SIGNAL_SECONDS),4,1,edge);}
  c.restore();
 }
}
function convoyTruck(c,time,flash){
 shadow(c,0,0,22,9);
 el(c,0,1,21,10,'#9fd8ff18','#bfe4ff',1.6);
 // Ruedas, caja con lona y cabina: aliado, en verdes/azules como el bastión.
 for(const yy of [-13,-1,11])for(const xx of [-10,10])rr(c,xx-3,yy-4,6,9,1.5,'#2e3a45','#1b2630',1.2);
 rr(c,-11,-24,22,32,4,gr(c,-24,8,'#a8bfa4','#68857a','#4a6a62'),INK,2);
 for(const yy of [-16,-8,0])line(c,[[-10,yy],[10,yy]],'#3d5a5299',1.3);
 star(c,0,-8,4,'#ffe7a1');
 rr(c,-9,7,18,13,3,gr(c,7,20,'#d8e8da','#87a894'),INK,1.9);
 rr(c,-6,9,12,4,1.5,'#274053','#c9e6ef',1.1);
 el(c,0,4,2.6,2.2,Math.sin(time*9)>0?'#ffd76a':'#b9893d','#6d5a2c',1);
 if(flash>0)el(c,0,-6,17,12,'#ffecab5a');
}
export function badgeArt(c,kind){c.clearRect(0,0,72,63);c.save();c.translate(36,54);if(kind<7){const id=kind===GUNNER?null:ART_TOWER[kind];c.save();c.translate(0,-3);defensePlinth(c,kind);c.restore();if(!(id?drawUnit(c,id,'move',.35,angleRow(-.26),0,-7,.9):drawGunner(c,'idle',.3,7,0,-7,.98)))machine(c,kind,1,1,-.26);c.save();c.translate(0,-3);defenseEnamel(c,kind);c.restore();}else if(kind===7){for(let i=0;i<4;i++)line(c,[[-25+i*5,-37+i*4],[4,-18+i*3]],i%2?'#ffdf78':'#ff883b',6-i);el(c,10,-17,13,12,gr(c,-32,-2,'#fff3a0','#ff9a46','#e95444'),INK,2);star(c,9,-18,9,'#fff2ab');}else{el(c,0,-19,19,16,'#7ce7ff4f','#98eaff',2.4);for(let j=0;j<6;j++){const a=j*TAU/6;line(c,[[0,-19],[Math.cos(a)*15,-19+Math.sin(a)*15]],'#d0faff',2.8);}el(c,0,-19,5,5,'#f5ffff');}c.restore();}

function wasp(c,a,t){
 c.save();c.rotate(a-Math.PI/2);const sweep=quietRotor(t);
 poly(c,[[-23,-2],[-7,-8],[10,-8],[24,-2],[10,4],[-10,4]],'#bb7747','#603d3c',1.7);
 poly(c,[[0,-19],[-8,-9],[-7,6],[0,15],[7,6],[8,-9]],'#f1bd65','#533d42',2);
 el(c,0,2,4.8,6.5,'#675877','#ffe6a0',1.3);
 c.rotate(sweep);el(c,0,-5,19,4,'#f5ede678','#6c552b',1.1);c.restore();
}
const quietRotor=t=>t?t*32:.42;
export function archiveArt(c,group,i){
 c.clearRect(0,0,72,63);c.save();c.translate(36,49);
 if(group!=='field'){el(c,0,4,29,8,'#0b1d2a8c');poly(c,[[-24,-2],[-19,-7],[19,-7],[25,-2],[24,4],[18,7],[-19,7],[-25,4]],'#2f4855','#9aa998',1.1);poly(c,[[-24,-2],[-19,-7],[19,-7],[25,-2],[19,2],[-19,2]],'#677775','#c2c6a1',.8);}
 if(group==='field'){const id=i===GUNNER?null:ART_TOWER[i];c.save();c.translate(0,-3);defensePlinth(c,i);c.restore();if(!(id?drawUnit(c,id,'move',.35,angleRow(-.26),0,-7,.94):drawGunner(c,'idle',.3,angleRow(-.26),0,-7,.88)))machine(c,i,1,1,-.26);c.save();c.translate(0,-3);defenseEnamel(c,i);c.restore();}
 else if(group==='enemy'){const y=i===5?1:i===7?-14:-8;if(!drawUnit(c,CRATE_ENEMY[i],'move',.35,angleRow(-.25),0,y,i===3?.94:1.04)){c.save();c.translate(0,-6);c.scale(.84,.84);if(i===0)soldier(c,true);else if(i===5)wasp(c,-.25,0);else tank(c,i,-.25);c.restore();}enemyInsignia(c,i,-28,4,.88);}
 else{const hs=heroSpec({id:i});c.scale(1.07,1.07);heroModel(c,hs,-.20,0);}
 c.restore();
}

function heroModel(c,h,aim,walk,level=null){
 const arm=h.id==='remache'?'#6b4938':h.id==='brujula'?'#32665e':'#6d366f';
 line(c,[[-8,-21],[-20,-9+Math.sin(walk*15)*2],[-8,-11]],arm,7);
 c.save();c.scale(h.id==='remache'?1.26:1.12,1.11);soldier(c,false,walk);c.restore();
 if(h.id==='remache'){
  rr(c,-15,-25,11,17,2,'#c98552',INK,1.8);line(c,[[-12,-22],[-7,-22]],'#ffd7a1',1.6);
  gun(c,aim,-16,17,10,'#c58b5e');
 }else if(h.id==='brujula'){
  line(c,[[-9,-23],[-14,-42]],'#98efe3',1.6);el(c,-14,-42,2.3,2.3,'#bbf8ed');
  gun(c,aim,-16,19,6,'#80d4d0');
 }else gun(c,aim,-16,27,4.2,'#b577c4');
 rr(c,-13,-42,26,10,3,h.color,arm,1.6);
 if(level){c.fillStyle='#282134';c.font='bold 9px system-ui';c.textAlign='center';c.fillText(String(level),0,-34);}
 else star(c,0,-37,3.1,'#fff4b2');
 }
