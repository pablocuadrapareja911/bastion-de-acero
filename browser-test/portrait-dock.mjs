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

test('Paso Helado: both build menus fit below the full board and above the safe area', {timeout:60_000},async t=>{
 const server=await preview({preview:{host:'127.0.0.1',port:0}});
 t.after(()=>server.close());
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN||undefined});
 t.after(()=>browser.close());
 const url=`http://127.0.0.1:${server.httpServer.address().port}/`;
 const scenarios=[[320,650,0,0,false],[375,812,44,34,true],[390,844,47,34,true],[402,874,59,34,true],[440,850,59,34,false],[440,956,59,34,true]];
 for(const [width,height,top,bottom,roomy] of scenarios){
  const context=await browser.newContext({viewport:{width,height},screen:{width,height},isMobile:true,hasTouch:true});
  try{
   await context.addInitScript(()=>{
    localStorage.setItem('bastion.medals.v1',JSON.stringify({'0:Normal':{medals:2,hp:16,kills:46}}));
    localStorage.setItem('bastion.upgrades.v1',JSON.stringify(['b1','p1','s1']));
    localStorage.setItem('bastion.audio.v1','false');
   });
   const page=await context.newPage();page.setDefaultTimeout(8000);
   await page.goto(url);
   // Chromium mobile emulation has no notch. Model insets in the same CSS boxes Safari uses.
   if(top)await page.addStyleTag({content:`.standalone-frame .ba-mobile-playing{padding-top:${top}px}.standalone-frame .ba-mobile-playing .ba-mobile-dock{padding-bottom:${bottom}px}`});
   await page.getByRole('button',{name:/SIGUIENTE MISIÓN.*Paso Helado/i}).tap();
   await page.locator('#ba-variant-Normal button').tap();
   await page.getByRole('button',{name:'Saltar la historia'}).tap();
   await page.getByText('Guardia de frontera',{exact:true}).waitFor();
   const geometry=()=>page.evaluate(()=>{
    const rect=selector=>{const r=document.querySelector(selector).getBoundingClientRect();return {top:r.top+scrollY,bottom:r.bottom+scrollY,width:r.width,height:r.height};};
    return {board:rect('.ba-board'),scene:rect('.ba-sector-view'),dock:rect('.ba-mobile-dock'),deck:rect('.ba-deck'),rows:new Set([...document.querySelectorAll('.ba-deck .ba-card')].map(b=>b.offsetTop)).size,game:rect('.ba-game')};
   });
   let original=await geometry();
   assert.ok(original.board.top>=top&&original.board.bottom<=original.dock.top);
   assert.ok(original.board.top>=original.scene.top-0.5&&original.board.bottom<=original.scene.bottom+0.5);
   const check=async count=>{
    const m=await page.evaluate(measure),g=await geometry(),tag=`${width}×${height}, ${count} cards`;
    assert.equal(g.rows,roomy?2:1,tag);assert.equal(m.cards.length,count,tag);assert.equal(m.page,width,tag);
    assert.deepEqual(g.board,original.board,tag);
    assert.ok(g.deck.bottom<=height-bottom&&g.game.bottom<=height+1,tag);
    assert.ok(m.cards.every(card=>card.fits&&card.width>=44&&card.height>=44),`${tag}: ${JSON.stringify(m.cards)}`);
    if(roomy)assert.ok(m.cards.every(card=>card.width>=110&&card.height>=60&&card.font>=12),tag);
   };
   await check(5);
   await page.getByRole('button',{name:/Ver refuerzos/}).tap();await check(6);
   if(width===390){
    await page.getByRole('button',{name:/^Ametrallador ·/}).tap();
    const slots=page.getByRole('button',{name:/^Puesto \d+, vacío$/});
    for(let i=0,n=await slots.count();i<n;i++){
     await slots.nth(i).tap();await page.getByRole('region',{name:'Vista previa de construcción'}).waitFor();
     const build=page.getByRole('button',{name:/^Construir ·/});
     if(await build.isVisible()&&await build.isEnabled()){await build.tap();break;}
    }
    await page.getByRole('button',{name:/^Puesto \d+: Ametrallador$/}).waitFor();
    await page.getByRole('button',{name:'Empezar oleada'}).tap();await page.getByText(/EN COMBATE · 1\//).waitFor();
    const battle=await geometry();assert.equal(battle.board.width,original.board.width);assert.equal(battle.board.height,original.board.height);original=battle;
    await page.getByRole('button',{name:/Ver defensas básicas/}).tap();await check(5);
   }
  }finally{await context.close();}
 }
});
