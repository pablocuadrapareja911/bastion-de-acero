import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {resolve} from 'node:path';
import {test} from 'node:test';
import {chromium,firefox,webkit} from 'playwright-core';
import {createServer} from 'vite';

test('la caché conserva el atlas en todas las poses, al solapar unidades y con zoom', {timeout:45_000}, async t=>{
 const server=await createServer({server:{host:'127.0.0.1',port:0},logLevel:'error'});
 let browser;
 t.after(async()=>{await browser?.close();await server.close();});
 await server.listen();
 const name=process.env.BROWSER??'chromium';
 browser=await {chromium,firefox,webkit}[name].launch({executablePath:process.env.CHROME_BIN||undefined});
 const page=await browser.newPage({viewport:{width:440,height:956},deviceScaleFactor:3,isMobile:name!=='firefox',hasTouch:true});
 await page.route('**/sprite-test-fixture',route=>route.fulfill({contentType:'text/html',body:'<!doctype html><meta name="viewport" content="width=device-width, initial-scale=1">'}));
 await page.goto(`http://127.0.0.1:${server.httpServer.address().port}/sprite-test-fixture`);
 const {runs,combat,cacheDraws,atlasDraws}=await page.evaluate(async()=>{
  const [{drawUnit,preloadSprites,spritesReady,crateSpritesReady}, {default:roster},{default:crate}]=await Promise.all([
   import('/src/roster-sprites.mjs'),import('/src/roster-data.mjs'),import('/src/five-crates-sprites.mjs')
  ]);if(preloadSprites)await preloadSprites();else await Promise.all([spritesReady,crateSpritesReady()]);
  const ids=Object.keys({...roster,...crate}).filter(id=>!['idle','burst','crate'].includes(id));
  const canvases=[];
  function canvas(w,h,res,scale){const node=document.createElement('canvas');node.width=w*res;node.height=h*res;const c=node.getContext('2d',{alpha:false});c.setTransform(res*scale,0,0,res*scale,0,0);return c;}
  function draw(c,id,clip,row,frame,x,y,scale,native){
   if(!drawUnit(native?c:{drawImage:c.drawImage.bind(c)},id,clip,(frame+.5)/8,row,x,y,scale))throw Error(`Sprite no disponible: ${id}`);
  }
  const result=[];let cacheDraws=0,atlasDraws=0;
  const originalDraw=CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage=function(source,...args){
   if(source instanceof HTMLCanvasElement&&source.width===80&&source.height===80)cacheDraws++;
   if(source instanceof Image&&args.length===8&&args[2]===80&&args[3]===80)atlasDraws++;
   return originalDraw.call(this,source,...args);
  };
  for(const [res,scale] of [[1,1],[2,1],[2,1.55]]){
   const cs=[canvas(420,540,res,scale),canvas(420,540,res,scale)];
   for(const c of cs){c.fillStyle='#e5ca83';c.fillRect(0,0,420,540);}
   const warmer=canvas(100,100,1,1);
   for(const [i,id] of ids.entries()){
    const poses=[];
    for(const clip of ['move','action'])for(let row=0;row<8;row++)for(let frame=0;frame<8;frame++){
     const x=35+(i*17+row*11+frame*7)%216,y=65+(i*39+row*13+frame*2)%215;
     const exact=frame%2===0;
     const args=[id,clip,row,frame,x+(exact?0:.2),y+(exact?.5:.6),exact?1:.75+(i%4)*.16];
     draw(warmer,...args,true);
     poses.push(args);
    }
    for(const args of poses)for(const [j,c] of cs.entries())draw(c,...args,j===0);
   }
   for(const [i,id] of ids.entries())for(const [j,c] of cs.entries())draw(c,id,'move',i%8,0,40+(i%4)*65,55+(i>>2)*60,1,j===0);
   const [w,h]=[420*res,540*res],a=cs[0].getImageData(0,0,w,h).data,b=cs[1].getImageData(0,0,w,h).data;
   let changed=0,max=0,over2=0;for(let i=0;i<a.length;i+=4){const d=Math.max(Math.abs(a[i]-b[i]),Math.abs(a[i+1]-b[i+1]),Math.abs(a[i+2]-b[i+2]));if(d)changed++;if(d>2)over2++;max=Math.max(max,d);}
   result.push({res,scale,changed,max,over2,total:w*h,ids});
   if(res===2&&scale===1)canvases.push(...cs.map(c=>c.canvas));
  }
  for(const cv of canvases){cv.style.width='200px';document.body.append(cv);}
  const [{draw:drawFrame,ground,artReady},E,{groundReady}]=await Promise.all([import('/src/art.mjs'),import('/src/engine.mjs'),import('/src/ground-textures.mjs')]);
  await Promise.all([artReady,groundReady]);
  const combat=[];
  const s=E.create(2,false,false,null,false,null,{hero:'aguja'});s.wave=E.limit(s);s.cash=10000;s.hp=s.maxHP=999;
  for(const [i,k] of [[1,0],[3,3],[5,1],[7,4],[9,2],[11,1],[12,5],[13,4],[14,2],[15,0]])if(!E.build(s,i,k))throw Error('invalid pad');
  E.start(s);
  const [w,h]=[E.boardWidth(s),E.boardHeight(s)];
  const bg=canvas(w,h,2,1);bg.setTransform(2,0,0,2,-2*E.boardLeft(s),0);ground(bg,s);
  const a=canvas(w,h,2,1),b=canvas(w,h,2,1);
  for(const c of [a,b])c.setTransform(2,0,0,2,-2*E.boardLeft(s),0);
  Object.defineProperty(b.canvas,'ownerDocument',{value:null});
  for(let i=1;i<=24*60;i++){
   E.step(s,1/60);if(i%120!==0||i<18*60)continue;
   for(const c of [a,b])drawFrame(c,bg.canvas,s,null,null,i/60);
   const p=a.getImageData(0,0,w*2,h*2).data,q=b.getImageData(0,0,w*2,h*2).data;
   let changed=0,max=0,over2=0;for(let j=0;j<p.length;j+=4){const d=Math.max(Math.abs(p[j]-q[j]),Math.abs(p[j+1]-q[j+1]),Math.abs(p[j+2]-q[j+2]));if(d)changed++;if(d>2)over2++;max=Math.max(max,d);}
   combat.push({time:i/60,changed,max,over2,total:p.length/4,enemies:s.enemies.length});
  }
  for(const cv of [a.canvas,b.canvas]){cv.style.display='block';cv.style.width='420px';document.body.append(cv);}
  return {runs:result,combat,cacheDraws,atlasDraws};
 });
 if(process.env.BASTION_SCREENSHOTS){const path=process.env.BASTION_SCREENSHOTS;await mkdir(path,{recursive:true});for(const [i,name] of ['oasis-cached','oasis-original'].entries())await page.locator('canvas').nth(i+2).screenshot({path:resolve(path,`${name}.png`)});}
 assert.ok(cacheDraws>0);assert.ok(atlasDraws>0);
 for(const run of [...runs,...combat])assert.equal(run.changed,0,JSON.stringify(run));
});
