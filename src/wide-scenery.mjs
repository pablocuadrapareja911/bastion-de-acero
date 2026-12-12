// Identity accents for each diorama, painted once behind the actual routes and posts.
export function scenery(c,i,{el,poly,gr,line,rr},safe,H,relay){
 const P=(pts,a,b,w)=>poly(c,pts,a,b,w),L=(pts,a,w)=>line(c,pts,a,w);
 const E=(x,y,rx,ry,a,b,w)=>el(c,x,y,rx,ry,a,b,w);
 function tree(x,y,s){if(!safe(x,y,24*s))return;
  E(x+4*s,y+4*s,13*s,5*s,'#183b4f57');L([[x,y],[x+2*s,y-26*s]],'#695c55',3*s);
  for(let n=0;n<3;n++){const py=y-(9+n*9)*s,w=(14-n*2.8)*s,h=(17-n)*s;
   P([[x-w,py],[x,py-h],[x+w*.9,py],[x+3*s,py+2*s]],gr(c,py-h,py,'#98c4c2','#3c6770'),'#416674',1.1);
   P([[x-w,py-1],[x,py-h],[x+w*.57,py-3],[x+2*s,py-7]],'#dbece8');
  }
 }
 function ridge(x,y,w,h,sand=false){if(!safe(x,y,Math.min(42,w/3)))return;
  E(x,y+5,w*.58,h*.19,sand?'#653b3a44':'#27415855');
  const p=[[x-w*.53,y],[x-w*.29,y-h*.51],[x-w*.05,y-h],[x+w*.12,y-h*.81],[x+w*.48,y-h*.11],[x+w*.34,y+7],[x-w*.27,y+9]];
  P(p,gr(c,y-h,y+9,sand?'#eac493':'#c4dbdd',sand?'#986a5b':'#658498'),sand?'#895c55':'#617b91',1.4);
  P([p[2],p[3],p[4],p[5],[x+w*.06,y-3],[x+w*.04,y-h*.42]],sand?'#94645990':'#516f8594');
  P([p[1],p[2],p[3],[x+w*.21,y-h*.63],[x+w*.02,y-h*.69],[x-w*.03,y-h*.46],[x-w*.12,y-h*.61]],sand?'#e1ae7d':'#e5f0e9');
 }
 function mesa(x,y,w,h){if(!safe(x,y,Math.min(w/2,51)))return;
  E(x+9,y+6,w*.61,h*.27,'#50333855');
  for(let n=0;n<3;n++){const yy=y-n*h*.25,u=w*(1-n*.18),q=[[x-u*.53,yy],[x-u*.44,yy-h*.34],[x-u*.19,yy-h*.48],[x+u*.39,yy-h*.44],[x+u*.54,yy-h*.19],[x+u*.36,yy+6],[x-u*.17,yy+9]];
   P(q,gr(c,yy-h*.45,yy+8,'#e3a473','#8b5b56'),'#754e48',1.7);
   P([q[2],q[3],q[4],[x+u*.04,yy-h*.22],q[1]],'#efbb86');L([[x-u*.43,yy-h*.19],[x-u*.05,yy-h*.1],[x+u*.26,yy-h*.14],[x+u*.46,yy-h*.22]],'#f3c18a8c',1.9);
  }
 }
 function canal(pts){L(pts,'#415d68',42);L(pts,'#a4b194',37);L(pts,'#6ec4d0',31);L(pts.map(([x,y])=>[x,y-5]),'#c6efe294',1.8);}
 function cove(x,y,w,h){if(!safe(x,y,Math.min(w*.37,47)))return;
  const p=[[x-w*.59,y],[x-w*.41,y-h*.4],[x-w*.14,y-h*.51],[x+w*.28,y-h*.4],[x+w*.51,y-h*.09],[x+w*.38,y+h*.34],[x+w*.01,y+h*.44],[x-w*.45,y+h*.29]];
  P(p,gr(c,y-h*.5,y+h*.5,'#aae4c0','#338f97'),'#b3c09e',5);L([[x-w*.34,y-7],[x-10,y-12],[x+w*.15,y-11]],'#e6f4c6bd',1.5);L([[x+4,y+10],[x+w*.2,y+12],[x+w*.3,y+9]],'#c0f1dca6',1.2);
 }
 function slab(x,y,w,h,kind){if(!safe(x,y,Math.min(w*.38,42)))return;
  c.save();c.translate(x,y);E(4,3,w*.62,12,'#28333e62');
  const tint=kind===1?['#bfcdb9','#6e8a86','#315264']:kind===2?['#bad0b7','#8e9c83','#45594e']:kind===3?['#d1bc9b','#8c9181','#465152']:['#baaaa8','#826f7b','#453d51'];
  P([[-w*.52,-h],[-w*.44,-h-12],[w*.39,-h-14],[w*.57,-h+2],[w*.46,8],[-w*.52,7]],gr(c,-h-11,8,tint[0],tint[1]),tint[2],1.7);
  P([[-w*.55,-h],[-w*.37,-h-22],[w*.32,-h-24],[w*.57,-h+1],[w*.18,-h+7]],gr(c,-h-24,-h+6,kind===0?'#ad715f':tint[0],tint[1]),tint[2],1.6);
  L([[-w*.49,-h+4],[w*.17,-h+11],[w*.51,-h+4]],'#dce4bfba',2);
  if(kind===2){rr(c,-w*.12,-h+5,w*.27,h+1,3,'#485b5d','#b1baa1',1.4);for(let n=-h+10;n<3;n+=5)L([[-w*.1,n],[w*.13,n]],'#7d9188',1);}
  else for(let j=-w*.37;j<w*.38;j+=13){rr(c,j,-h+9,7,9,1,tint[2]);L([[j+1,-h+10],[j+5,-h+10]],kind===0?'#efb379':'#d7dab0',1.2);}
  if(kind===0){for(const k of [-.32,.29]){rr(c,k*w-5,-h-31,10,26,2,'#776578','#454052',1.5);E(k*w,-h-31,6,2.3,'#c18675');}}
  if(kind===1){for(const k of [-.22,.19]){L([[k*w,-h-15],[k*w+1,-h-34],[k*w+9,-h-29]],'#364b52',2);E(k*w+8,-h-29,3,2,'#ffd887');}}
  c.restore();
 }
 function rail(x,y,len){if(!safe(x,y,24))return;
  P([[x-17,y-12],[x+17,y-13],[x+19,y+len],[x-16,y+len]],'#253e4b92','#566767',1.4);
  for(let j=0;j<len;j+=9)L([[x-12,y+j],[x+12,y+j]],'#aea58b',2.8);
  for(const n of [-7,7])L([[x+n,y-7],[x+n,y+len]],'#ccd2c3',1.8);
  for(let q=12;q<len-12;q+=31){rr(c,x-12,y+q,24,24,3,gr(c,y+q,y+q+24,'#b6b3a3','#627f78'),'#374c51',1.5);L([[x-8,y+q+5],[x+9,y+q+5]],'#e3d6a6',2);}
 }
 function moor(x,y,w,boat){if(!safe(x,y,w*.34))return;
  c.save();c.translate(x,y);E(8,17,w*.55,10,'#1e465373');
  if(boat){P([[-w*.49,1],[-w*.22,-11],[w*.3,-11],[w*.52,-2],[w*.31,13],[-w*.22,14]],gr(c,-12,15,'#d8c99c','#658f8e'),'#3b5868',1.8);rr(c,-w*.16,-11,w*.34,18,4,'#b2b78d','#55747d',1.4);L([[5,-12],[5,-24],[13,-24]],'#e5dcad',2);}
  else{P([[-w*.5,-8],[w*.47,-9],[w*.55,20],[-w*.51,21]],gr(c,-9,20,'#b5ad8a','#737d73'),'#41585a',1.5);for(let j=-w*.42;j<w*.47;j+=9)L([[j,-7],[j+1,17]],'#5f6c68',1.5);for(const j of [-w*.42,w*.42]){rr(c,j-3,12,6,11,2,'#4b6566','#d0c8a1',1);}}
  c.restore();
 }
 const left=relay?-147:-149,right=relay?628:629;
 // Large silhouettes define each flank, with their strongest painted details away from the road.
 const colors=[null,['#e7f0e6','#9abcca'],['#f0c682','#bf865a'],['#a3beb4','#416e78'],['#9b8b92','#51465a'],['#a0b6a0','#507471'],['#c99577','#815c61'],['#aeb498','#627b6b'],['#81bfc0','#497384'],['#c0b898','#6b866b']][i];
 if(!colors)return;
 for(const side of [0,1]){
  const edge=side?right:left,inward=side?-1:1;
  for(let k=0;k<3;k++){const t=(k-1)*H*.42;
   P([[edge,t],[edge+inward*(75+k*11),t+H*.1],[edge+inward*(98-k*8),t+H*.21],[edge+inward*(62+k*13),t+H*.37],[edge,t+H*.48]],gr(c,t,t+H*.48,colors[0]+'87',colors[1]+'84'));
  }
 }
 switch(i){
  case 1:
   for(const side of [-1,1]){const x=side<0?-107:584;
    for(const [dy,u] of [[120,0],[403,8],[654,-8],[862,5]])ridge(x+side*u,Math.min(H-27,dy),75,68);
    for(const [dx,y] of [[4,54],[26,204],[-15,239],[3,304],[30,338],[-8,494],[29,551],[4,583],[-14,708],[29,759],[10,805]])tree(x-dx*side,y,.84+(y%7)*.05);
   }break;
  case 2:
   for(const [x,y,w,h] of [[-88,102,100,61],[-65,232,108,49],[-92,376,114,57],[-89,717,105,58],[585,112,98,61],[574,365,88,45],[574,552,109,62],[572,777,111,52]]){
    if(!safe(x,y,30))continue;
    P([[x-w/2,y],[x-w*.19,y-h*.73],[x+w*.08,y-h],[x+w*.29,y-h*.62],[x+w*.53,y+6],[x+w*.17,y+1]],gr(c,y-h,y+7,'#f8dc96','#be8758'),'#ad7d5e',1.2);
    L([[x-w*.28,y-h*.38],[x-w*.1,y-h*.59],[x+w*.12,y-h*.69],[x+w*.31,y-h*.48]],'#ffe6a88e',2);}
   cove(-73,559,118,70);cove(583,675,79,49);for(const [x,y] of [[-106,637],[-87,610],[-66,493],[566,636],[614,675],[568,429]])if(safe(x,y,19)){L([[x-3,y+11],[x,y-16]],'#806547',3);for(let n=0;n<6;n++){const a=n*Math.PI/3;P([[x,y-16],[x+Math.cos(a+.21)*12,y-16+Math.sin(a+.21)*7],[x+Math.cos(a)*21,y-16+Math.sin(a)*14]],n%2?'#547f4a':'#83ab5c');}}
   break;
  case 3:
   canal([[-112,176],[-112,379],[-79,439],[-79,740],[-117,H+18]]);canal([[596,185],[596,350],[559,437],[559,714],[595,H+18]]);
   for(const [x,y,boat] of [[-111,265,true],[-79,530,true],[-78,646,false],[595,308,false],[559,490,true],[559,647,true]])moor(x,y,53,boat);
   slab(-83,120,73,37,1);slab(556,149,72,40,1);break;
  case 4:
   rail(-108,97,111);rail(581,64,168);rail(-104,464,166);rail(584,477,212);
   slab(-78,423,101,42,0);slab(569,390,104,45,0);slab(-80,803,90,42,0);slab(564,832,105,46,0);break;
  case 5:
   rail(-104,152,94);rail(588,142,104);
   slab(-73,407,81,29,1);slab(550,445,89,38,1);
   rail(-96,475,Math.min(H-485,185));rail(579,496,Math.min(H-504,202));
   if(!relay){slab(-64,770,79,28,1);slab(549,790,80,31,1);}break;
  case 6:
   for(const [x,y,w,h] of [[-95,170,101,104],[571,205,99,110],[-77,377,115,94],[563,414,117,95],[-84,588,100,85],[568,622,108,83],[-67,815,133,87],[559,853,126,77]])mesa(x,y,w,h);
   break;
  case 7:
   for(const x of [-103,582]){const side=x<0?1:-1;
    P([[x-23,237],[x+19,237],[x+19,770],[x-23,770]],'#526b6869','#b7c4a87c',2);
    for(let y=261;y<765;y+=37){L([[x-2,y],[x-2,y+12]],'#d6dbadab',2);for(const n of [-19,17])E(x+n,y,2.9,2,'#e7d88c','#687a66',1);}
    for(const [offset,y] of [[31,237],[24,506],[32,798]])slab(x+offset*side,y,78,34,2);
   }break;
  case 8:
   for(const side of [-1,1]){const x=side<0?-111:584;
    P([[x-32,372],[x+30,350],[x+49,475],[x+35,805],[x-21,845],[x-67,729]],gr(c,350,848,'#72b6be','#3b768c'),'#b6cbb3',6);
    for(const y of [423,529,653,743,813]){L([[x-27,y],[x-6,y+4],[x+12,y+1]],'#c7ebe099',1.7);L([[x+9,y+17],[x+22,y+20],[x+33,y+18]],'#bdded0a0',1.5);}
    moor(x,487,55,true);moor(x+side*7,638,53,false);moor(x,740,44,true);
    slab(x+side*4,859,77,32,3);
   }break;
  case 9:
   for(const [x,y] of [[-83,292],[564,316],[-82,581],[558,617],[-66,853],[561,861]]){
    if(!safe(x,y,43))continue;
    for(let j=2;j>=0;j--){const yy=y-j*15,w=94-j*12;P([[x-w*.56,yy-13],[x-w*.38,yy-27],[x+w*.39,yy-25],[x+w*.53,yy-13],[x+w*.44,yy+4],[x-w*.49,yy+4]],gr(c,yy-27,yy+4,'#c0ba9b','#75866d'),'#5a7368',1.6);L([[x-w*.46,yy-15],[x+w*.44,yy-15]],'#ded2a1ae',2);}
   }
   slab(-88,383,76,33,3);slab(566,405,89,33,0);slab(573,767,81,31,3);break;
 }
}
