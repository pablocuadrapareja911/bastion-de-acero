import atlasUrl from './photos/maquetas-cc0.webp';
import oasisRockUrl from './photos/roca-oasis-cc0.webp';

// Baked from Kenney Nature Kit and Quaternius Animated Tanks Pack (CC0 1.0).
const cell=144;
function load(url){
 if(typeof Image==='undefined')return {image:null,done:Promise.resolve()};
 const image=new Image();
 const done=new Promise(resolve=>{image.onload=resolve;image.onerror=resolve;});
 image.src=url;
 return {image,done};
}
const atlas=load(atlasUrl),oasisRock=load(oasisRockUrl);
export const artReady=Promise.all([atlas.done,oasisRock.done]);

function drawCell(c,sprite,i,j,x,y,w,h,behind){
 const im=sprite.image;
 if(!im?.complete||!im.naturalWidth)return false;
 behind?.();
 c.drawImage(im,i*cell,j*cell,cell,cell,x,y,w,h);
 return true;
}
export function modelTree(c,x,y,scale,map,behind){
 const n=map*2+(Math.floor(x+y)%2),size=(map===0?84:map===1?86:85)*scale;
 return drawCell(c,atlas,n,0,x-size/2,y-size*101/cell,size,size,behind);
}
export function modelRock(c,x,y,scale,map,behind){
 const size=34*scale,sprite=map===2?oasisRock:atlas;
 return drawCell(c,sprite,map===2?0:6+map,0,x-size/2,y-size*101/cell,size,size,behind);
}
export function modelTank(c,type,angle){
 if(type!==2&&type!==3)return false;
 const boss=type===3, column=(Math.round(angle*4/Math.PI)+8)%8;
 const w=boss?91:72,h=boss?85:74;
 return drawCell(c,atlas,column,boss?2:1,-w/2,-h*101/cell-2,w,h);
}
