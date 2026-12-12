import {H} from './engine.mjs';
// Hand-painted terrain details, baked once per board.
export function terrainFinish(c,m,{el,poly,gr,line},random,clear,water,route,height=H,width=480,left=0){
 const green=m===0,snow=m===1;
 for(let i=0;i<450;i++){
  const x=left+14+random()*(width-28),y=12+random()*(height-25),k=random();if(!clear(x,y))continue;
  if(i%6===0){const r=3+k*6;el(c,x+1,y+1,r,r*.36,snow?'#526f8c34':'#503e2a38');poly(c,[[x-r,y],[x-r*.5,y-r*.48],[x+r*.23,y-r*.64],[x+r,y-.5],[x+r*.22,y+r*.23]],snow?'#e6f5ef':green?'#a7a973':'#edbb82');poly(c,[[x-r,y],[x-r*.5,y-r*.48],[x+r*.23,y-r*.64],[x+r*.45,y-r*.36]],'#ffffdc57');}
  else if(green){const tint=i%3===0?'#e3f1a372':'#406f3f7d';for(let j=0;j<3;j++)poly(c,[[x+j-1,y],[x+j*3-4,y-(4+k*4+j)],[x+j+2,y]],tint);}
  else if(snow){line(c,[[x-4,y],[x-1,y-1],[x+4,y]],i%3?'#faffefaa':'#76999f60',1.15);}
  else{line(c,[[x-5,y],[x,y-1],[x+5,y-1]],i%3?'#fff2bc5e':'#9c68445a',1.05);}
 }
 for(let i=0;i<270;i++){
  const x=left+random()*width,y=random()*height;if(!route(x,y,16)||route(x,y,8)||water(x,y,24))continue;
  line(c,[[x-1.9,y+.8],[x+.8,y],[x+2.8,y+.2]],i%3?'#95644644':'#fff1c15c',.9);
 }
}
export function edgeCliffs(c,m,{el,poly,gr,line},route,height=H,width=480,left=0){
 const colors=[['#b0c775','#768f54','#56684d'],['#e8f7ef','#accdd1','#748ea1'],['#efbd76','#c6925c','#a27657'],['#b6ced0','#829fa2','#486772'],['#d1a59f','#9f7379','#684f5e'],['#b6cbb1','#799885','#4c6a61'],['#dab183','#ab765f','#785448'],['#c1c18d','#8b9b73','#5e6e52'],['#abd1cc','#749e9f','#4b727e'],['#a5aa89','#697952','#4f6157']][m];
 const ledges=[[[0,0],[0,115],[14,103],[25,66],[13,46],[24,0]],[[width,383],[width-9,403],[width-14,444],[width-24,466],[width-11,503],[width-21,height],[width,height]],[[0,452],[12,475],[6,501],[19,height],[0,height]]];
 for(const ledge of ledges){const p=ledge.map(([x,y])=>[x+left,y]);if(p.some(([x,y])=>route(x,y,30)))continue;const q=p.map(([x,y])=>[x+(x<left+width/2?5:-5),y+8]);poly(c,q,'#26362c47');poly(c,p,gr(c,p[0][1],Math.max(...p.map(z=>z[1]))||100,...colors),colors[2],1.4);line(c,p.slice(1,-1).map(([x,y])=>[x,y-2]),'#fff3c395',1.5);for(const [x,y] of p.slice(1,-1)){el(c,x+(x<left+width/2?-5:5),y-4,2.2,1.1,colors[2]);}}
}
export function props(c,m,D){const {rr,poly,gr,line,el}=D;
 if(m===1){c.save();c.translate(90,432);el(c,6,8,22,9,'#37516455');poly(c,[[-22,-6],[-21,-24],[18,-24],[19,-7],[5,5],[-12,2]],gr(c,-26,7,'#9eb1b0','#77959a','#456f82'),'#486673',1.5);poly(c,[[-24,-24],[-7,-38],[16,-33],[23,-23],[8,-18]],'#5296a0','#426675',1.6);poly(c,[[-23,-24],[-7,-38],[16,-33],[20,-26],[-2,-29],[-10,-24]],'#eef9ed');rr(c,-9,-11,13,13,2,'#3d5e6b');rr(c,-7,-10,8,10,2,'#b88d61');line(c,[[-17,-5],[-12,-5]],'#dcdfbf',2);c.restore();}
 if(m===2){c.save();c.translate(61,401);el(c,7,5,23,10,'#6945295c');poly(c,[[-19,1],[-18,-22],[12,-22],[19,-5],[14,5],[-13,5]],gr(c,-22,5,'#efd0a1','#b88d63','#997451'),'#8f674d',1.5);poly(c,[[-21,-22],[-5,-36],[15,-31],[21,-20],[8,-17]],'#aa5f48','#774c46',1.65);line(c,[[-16,-24],[-6,-33],[13,-29]],'#e8ab77',1.5);rr(c,-8,-11,11,15,[4,4,2,2],'#735544');rr(c,8,-12,5,6,1,'#7e604e');c.restore();}
 if(m===0){c.save();c.translate(47,416);for(let i=0;i<4;i++){const x=i*9,y=-i*3;rr(c,x,y-10,3.8,14,1,gr(c,y-10,y,'#d5ad7c','#9a774f'),'#685b48',.8);}for(const y of [-8,-3])line(c,[[2,y],[29,y-9]],'#d1ab76',2.0);c.restore();}
}
