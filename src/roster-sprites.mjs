// Sprites horneados del laboratorio de arte (figuras originales de Bastión) para
// todas las misiones: campaña, especiales, enciclopedia y selector. Mismo convenio de proyección y direcciones que el
// prototipo: celda de 80 px con ancla (40, 52.5), 8 direcciones, filas 0-7 para
// movimiento y 8-15 para acción. El artillero usa sus atlas propios de 84 px,
// 20 fotogramas, con la sonrisa y el balanceo pulidos.

import spriteData from './roster-data.mjs';
import crateData from './five-crates-sprites.mjs?atlas-urls';
const urls={...spriteData,...crateData};
const images={};
export const spriteDiag={loaded:[],failed:[],drawn:0};
function asset(id){
 if(images[id])return images[id];
 if(typeof Image==='undefined'){const entry={img:null,done:Promise.resolve()};images[id]=entry;return entry;}
 const img=new Image();
 const done=new Promise(resolve=>{img.onload=()=>{spriteDiag.loaded.push(id);resolve();};img.onerror=()=>{spriteDiag.failed.push(id);resolve();};});
 const entry={img,done};images[id]=entry;
 img.src=urls[id];return entry;
}
// Shared atlas indices for UI preloads. Draws still request an uncached atlas
// on demand, so an unexpected enemy or reinforcement has the same fallback.
const towers=['guard','mortar','tesla','barracks','idle','rocket','tank'];
const enemies=['enemy','scout','armored','colossus','elite','wasp','shield','sparkcar'];
export const towerAtlas=kind=>towers[kind];
export const enemyAtlas=type=>enemies[type];
export function preloadSprites(ids=Object.keys(urls)){
 return Promise.all([...new Set(ids)].filter(id=>Object.hasOwn(urls,id)).map(id=>asset(id).done));
}

// Rumbo del lienzo a giro del modelo (misma corrección ortográfica que el laboratorio).
const heading=a=>Math.atan2(Math.cos(a),Math.sin(a)/.54);
export const angleRow=a=>((Math.round(heading(a)*4/Math.PI)%8)+8)%8;

// Cache only cells actually drawn; preserve the atlas fallback on other
// canvases. Cells retain the original source dimensions, alpha and colours.
const spriteCells=new Map();
// A FIFO bound caps canvas pixel storage to 6.25 MiB (256 × 80² × 4).
const spriteCellLimit=256;
function cachedCell(c,id,img,i,j){
 const owner=c.canvas?.ownerDocument;
 if(!owner||!Number.isInteger(j)||i<0||j<0||img.naturalWidth<(i+1)*80||img.naturalHeight<(j+1)*80)return null;
 const key=`${id}:${j*8+i}`;
 if(!spriteCells.has(key)){
  const node=owner.createElement('canvas');node.width=node.height=80;
  const tile=node.getContext('2d');
  if(tile)tile.drawImage(img,i*80,j*80,80,80,0,0,80,80);
  if(spriteCells.size>=spriteCellLimit){
   const oldest=spriteCells.keys().next().value,old=spriteCells.get(oldest);
   if(old)old.width=old.height=0;
   spriteCells.delete(oldest);
  }
  spriteCells.set(key,tile?node:null);
 }
 return spriteCells.get(key);
}

export function drawUnit(c,id,clip,u,row,x,y,scale=1){
 const a=asset(id);if(!a.img?.complete||!a.img.naturalWidth)return false;
 const i=Math.min(7,Math.max(0,Math.floor(u*8))),j=(clip==='action'?8:0)+row;
 const m=c.getTransform?.();
 const left=x-40*scale,top=y-52.5*scale,extent=80*scale;
 const pixelExact=m&&m.b===0&&m.c===0&&m.a>0&&m.d>0&&
  Number.isInteger(left*m.a+m.e)&&Number.isInteger(top*m.d+m.f)&&
  Number.isInteger(extent*m.a)&&Number.isInteger(extent*m.d);
 const cell=pixelExact&&cachedCell(c,id,a.img,i,j);
 if(cell)c.drawImage(cell,left,top,extent,extent);
 else c.drawImage(a.img,i*80,j*80,80,80,left,top,extent,extent);
 spriteDiag.drawn++;return true;
}
export function drawGunner(c,clip,u,row,x,y,scale=1){
 const a=asset(clip==='burst'?'burst':'idle');if(!a.img?.complete||!a.img.naturalWidth)return false;
 const i=Math.min(19,Math.max(0,Math.floor(u*20)));
 c.drawImage(a.img,i*84,row*84,84,84,x-42*scale,y-50*scale,84*scale,84*scale);
 return true;
}
export function drawCrate(c,x,y,scale=1,id='crate'){
 const a=asset(id);if(!a.img?.complete||!a.img.naturalWidth)return false;
 c.drawImage(a.img,x-40*scale,y-46*scale,80*scale,80*scale);
 return true;
}

// Sincroniza el clip de acción con el retroceso real del disparo: arranca en el
// fogonazo y no se reinicia hasta que el clip ha corrido casi entero.
const firing=new WeakMap();
export function actionU(t,time,recoil,dur){
 if(recoil>.85){const last=firing.get(t)??-9;if(time-last>dur*.7)firing.set(t,time);}
 const start=firing.get(t);if(start==null)return null;
 const u=(time-start)/dur;return u<1?u:null;
}
