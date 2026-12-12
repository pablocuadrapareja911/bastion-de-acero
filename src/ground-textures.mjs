import grassUrl from './photos/ground-grass-cc0.webp';
import snowUrl from './photos/ground-snow-cc0.webp';
import sandUrl from './photos/ground-sand-cc0.webp';
import dirtUrl from './photos/ground-dirt-cc0.webp';
import canyonUrl from './photos/ground-canyon-cc0.webp';

// CC0 1.0 terrain photos from ambientCG (Grass001, Snow002, Ground033, Ground048, Ground054).
// Baked into the board once loaded; the painted gradient stays as the fallback.
function load(url){
 if(typeof Image==='undefined')return {image:null,done:Promise.resolve()};
 const image=new Image();
 const done=new Promise(resolve=>{image.onload=resolve;image.onerror=resolve;});
 image.src=url;
 return {image,done};
}
export const GROUND_TEXTURES={grass:load(grassUrl),snow:load(snowUrl),sand:load(sandUrl),dirt:load(dirtUrl),canyon:load(canyonUrl)};
export const groundReady=Promise.all(Object.values(GROUND_TEXTURES).map(g=>g.done));
export function paintGroundPhoto(c,biome,left,width,height){
 const t=GROUND_TEXTURES[biome]?.image;
 if(!t?.complete||!t.naturalWidth)return false;
 const s=Math.max(width/t.naturalWidth,height/t.naturalHeight),w=t.naturalWidth*s,h=t.naturalHeight*s;
 c.drawImage(t,left+(width-w)/2,(height-h)/2,w,h);
 return true;
}
