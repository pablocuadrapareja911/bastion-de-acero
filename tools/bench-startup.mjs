import {createServer} from 'node:http';
import {readFileSync, readdirSync, writeFileSync} from 'node:fs';
import {resolve, extname} from 'node:path';
import {gzipSync} from 'node:zlib';
import {createRequire} from 'node:module';
const base = process.cwd();
const {chromium} = createRequire(resolve(base,'package.json'))('playwright-core');
const dir = resolve(process.env.BENCH_DIR ?? 'dist');
const samples = +(process.env.BENCH_SAMPLES ?? 7);
const mode = process.env.BENCH_MODE ?? 'mobile';
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webp':'image/webp','.woff2':'font/woff2','.mp3':'audio/mpeg','.png':'image/png','.webmanifest':'application/manifest+json'};
const staticFiles=new Map(readdirSync(dir,{recursive:true,withFileTypes:true}).filter(e=>e.isFile()).map(f=>{
  const path=resolve(f.parentPath,f.name),body=readFileSync(path),type=types[extname(path)]??'application/octet-stream';
  return [path.slice(dir.length+1),{body,gzip:/^text\//.test(type)?gzipSync(body):null,type}];
}));
const server=createServer((req,res)=>{
  const url=new URL(req.url,'http://127.0.0.1/');
  const name=url.pathname.slice(1)||'index.html';
  const file=staticFiles.get(name);
  if(!file){res.writeHead(404).end();return;}
  const encoded=file.gzip && /gzip/.test(req.headers['accept-encoding']??'') && !process.env.BENCH_RAW;
  const bytes=encoded?file.gzip:file.body;
  res.writeHead(200,{'Content-Type':file.type,'Content-Length':bytes.length,'Cache-Control': /html$|^sw\.js$/.test(name)?'no-cache':'public, max-age=31536000, immutable',...(encoded?{'Content-Encoding':'gzip'}:{})});res.end(bytes);
});
await new Promise(done=>server.listen(0,'127.0.0.1',done));
const url=`http://127.0.0.1:${server.address().port}/`;
const browser=await chromium.launch({executablePath:process.env.CHROME_BIN??'/usr/bin/google-chrome'});
const results=[];
try{
 for(let i=0;i<samples;i++){
  const ctx=await browser.newContext({viewport:{width:440,height:956},deviceScaleFactor:3,isMobile:true,hasTouch:true,serviceWorkers:'block'});
  for(const state of ['cold','warm']){
   const page=await ctx.newPage();
   const client=await ctx.newCDPSession(page);
   const errs=[];page.on('pageerror',e=>errs.push(e.message));
   await client.send('Network.enable');
   if(mode==='mobile'){
    await client.send('Network.emulateNetworkConditions',{offline:false,latency:150,downloadThroughput:200000,uploadThroughput:93750,connectionType:'cellular4g'});
    await client.send('Emulation.setCPUThrottlingRate',{rate:4});
   }
   await page.addInitScript(()=>{
    globalThis.bench={long:[],lcp:[],ready:null,board:null,art:null,initial:null};
    new PerformanceObserver(list=>globalThis.bench.long.push(...list.getEntries().map(e=>[e.startTime,e.duration]))).observe({type:'longtask',buffered:true});
    new PerformanceObserver(list=>globalThis.bench.lcp.push(...list.getEntries().map(e=>[e.startTime,e.size,e.element?.tagName??null]))).observe({type:'largest-contentful-paint',buffered:true});
    const obs=new MutationObserver(()=>{
     if(!globalThis.bench.ready && document.querySelector('.ba-next-card') && document.querySelector('.ba-atlas-storage')?.textContent?.includes('guard'))globalThis.bench.ready=performance.now();
     const board=document.querySelector('.ba-live canvas.ba-world');
     if(board && !globalThis.bench.board)globalThis.bench.board=performance.now();
     if(board?.hasAttribute('data-sprites') && !globalThis.bench.art)globalThis.bench.art=performance.now();
    });obs.observe(document,{subtree:true,childList:true,characterData:true,attributes:true,attributeFilter:['data-sprites','disabled']});
   });
   if(process.env.BENCH_PROFILE && i===0){await client.send('Profiler.enable');await client.send('Profiler.setSamplingInterval',{interval:200});await client.send('Profiler.start');}
   await page.goto(url,{waitUntil:'commit'});
   await page.getByRole('heading',{name:'Bastión de Acero',exact:true}).waitFor();
   await page.locator('.ba-next-card').first().waitFor();
   await page.evaluate(()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok))));
   if(process.env.BENCH_PROFILE && i===0){const p=await client.send('Profiler.stop');writeFileSync(`/tmp/bastion-start-${mode}-${state}.cpuprofile`,JSON.stringify(p.profile));}
   const initial=await page.evaluate(()=>({now:performance.now(),status:document.querySelector('.ba-atlas-storage')?.textContent,ready:globalThis.bench.ready,paint:performance.getEntriesByType('paint').map(e=>[e.name,e.startTime]),lcp:globalThis.bench.lcp,nav:performance.getEntriesByType('navigation').map(e=>[e.responseEnd,e.domInteractive,e.domContentLoadedEventEnd,e.loadEventEnd,e.transferSize])}));
   await page.locator('.ba-next-card').first().click();
   await page.locator('#ba-variant-Normal button').click();
   await page.getByRole('button',{name:'Saltar la historia'}).click();
   await page.waitForFunction(()=>globalThis.bench.art!==null,{timeout:30000});
   const end=await page.evaluate(()=>({nav:performance.getEntriesByType('navigation').map(e=>[e.responseEnd,e.domInteractive,e.domContentLoadedEventEnd,e.loadEventEnd,e.transferSize]),board:globalThis.bench.board,art:globalThis.bench.art,loaded:document.querySelector('.ba-live canvas.ba-world')?.dataset.sprites,lcp:globalThis.bench.lcp,paint:performance.getEntriesByType('paint').map(e=>[e.name,e.startTime]),long:globalThis.bench.long,resources:performance.getEntriesByType('resource').filter(r=>r.name.startsWith(location.origin)).map(r=>[new URL(r.name).pathname,r.startTime,r.responseEnd,r.transferSize,r.encodedBodySize,r.initiatorType,r.workerStart])}));
   if(i>=0)results.push({i,state,initial,end,errs});
   await page.close();
  }
  await ctx.close();
 }
}finally{await browser.close();await new Promise(ok=>server.close(ok));}
console.log(JSON.stringify({mode,samples,results},null,2));
