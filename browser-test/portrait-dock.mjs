import assert from 'node:assert/strict';
import {mkdir} from 'node:fs/promises';
import {test} from 'node:test';
import {chromium} from 'playwright-core';
import {preview} from 'vite';

const measure=()=>{
 const board=document.querySelector('.ba-board');
 const labels=[...document.querySelectorAll('.ba-mobile-dock .ba-card strong')];
 return {board:[board.offsetWidth,board.offsetHeight],page:document.documentElement.scrollWidth,cards:labels.map(label=>{
  const b=label.closest('button').getBoundingClientRect();
  const range=document.createRange();range.selectNodeContents(label);
  return {width:b.width,height:b.height,bottom:b.bottom,font:parseFloat(getComputedStyle(label).fontSize),fits:[...range.getClientRects()].every(t=>t.left>=b.left-1&&t.right<=b.right+1&&t.bottom<=b.bottom+1)};
 })};
};

test('Senda de arena: espacio para los refuerzos sin recortar el mapa o los controles', {timeout:40_000},async t=>{
 const server=await preview({preview:{host:'127.0.0.1',port:0}});
 t.after(()=>server.close());
 const b=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined});
 t.after(()=>b.close());
 const url=`http://127.0.0.1:${server.httpServer.address().port}/`;
 for(const [width,height] of [[440,956],[440,787],[320,650]]){
  const c=await b.newContext({viewport:{width,height},screen:{width,height},isMobile:true,hasTouch:true});
  try{
   await c.addInitScript(()=>{localStorage.setItem('bastion.medals.v1',JSON.stringify({'0:Normal':{medals:2,hp:16,kills:46},'1:Normal':{medals:2,hp:16,kills:46}}));localStorage.setItem('bastion.audio.v1','false');});
   const p=await c.newPage();p.setDefaultTimeout(4500);
   await p.goto(url);await p.getByRole('button',{name:/SIGUIENTE MISIÓN.*Oasis Bronce/i}).tap();await p.locator('#ba-variant-Normal button').tap();
   const skip=p.getByRole('button',{name:'Saltar la historia'});if(await skip.isVisible())await skip.tap();
   await p.getByText('Senda de arena',{exact:true}).waitFor();await p.getByRole('button',{name:/Ver refuerzos/}).tap();
   const m=await p.evaluate(measure);assert.equal(m.page,width);assert.equal(m.cards.length,6);
   assert.ok(m.cards.every(card=>card.fits&&card.width>=44&&card.height>=44&&card.bottom<=height));
   if(height===956){assert.ok(m.cards.every(card=>card.width>110&&card.height>65&&card.font>=13));assert.ok(m.board[0]>410);}
   if(process.env.BASTION_SCREENSHOTS){await mkdir(process.env.BASTION_SCREENSHOTS,{recursive:true});await p.screenshot({path:`${process.env.BASTION_SCREENSHOTS}/senda-arena-${width}x${height}.png`});}
   await p.getByRole('button',{name:/^Ametrallador ·/}).tap();
   const slots=p.getByRole('button',{name:/^Puesto \d+, vacío$/});
   for(let i=0,n=await slots.count();i<n;i++){
    await slots.nth(i).tap();const build=p.getByRole('button',{name:/^Construir ·/});
    if(await build.isVisible()&&await build.isEnabled()){await build.tap();break;}
   }
   await p.getByRole('button',{name:/^Puesto \d+: Ametrallador$/}).waitFor();
   await p.getByRole('button',{name:'Empezar oleada'}).tap();await p.getByText(/EN COMBATE · 1\//).waitFor();
   assert.deepEqual((await p.evaluate(measure)).board,m.board);
  }finally{await c.close();}
 }
});
