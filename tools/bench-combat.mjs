import assert from 'node:assert/strict';
import {writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';
import {resolve} from 'node:path';
import {execFileSync} from 'node:child_process';
const cwd=process.cwd(), req=createRequire(resolve(cwd,'package.json'));
const {build,preview}=await import(pathToFileURL(req.resolve('vite')).href);
const {chromium,firefox,webkit}=req('playwright-core');
const browserName=process.env.BROWSER??'chromium';const browserType={chromium,firefox,webkit}[browserName];
const reps=Number(process.env.REPS??3), outDir=resolve(process.env.DIST??'/tmp/bastion-perf-dist'), output=process.env.OUTPUT??'/tmp/bastion-runtime.json';
const probe = {name:'timing-only-instrumentation',enforce:'pre',transform(code,id){
 if(!id.endsWith('/src/App.tsx'))return;
 const mutate=(before,after)=>{assert(code.includes(before),before);code=code.replace(before,after);};
 mutate("const tick=(now:number)=>{const cfg=", "const tick=(now:number)=>{const p=window.__perf;const tickStart=p?.record?performance.now():0;const cfg=");
 mutate('if(active){clock+=dt;', `if(active){if(p?.setup&&!p.setupDone&&m.phase==='wave'){p.setupDone=true;if(m.map===2){const sample=create(2,false,false,null,false,null,{hero:'aguja'});sample.wave=limit(sample);sample.cash=10000;sample.hp=sample.maxHP=999;for(const [i,k] of [[1,0],[3,3],[5,1],[7,4],[9,2],[11,1],[12,5],[13,4],[14,2],[15,0]])if(!build(sample,i,k))throw Error('invalid pad');start(sample);for(let i=0;i<1080;i++)step(sample,1/60);Object.assign(m,sample);}}const stepStart=p?.record?performance.now():0;let steps=0;clock+=dt;`);
 mutate('step(m,1/60);acc-=1/60;}if(cfg.volume)', 'step(m,1/60);steps++;acc-=1/60;}if(p?.record)p.steps.push([steps,performance.now()-stepStart]);if(cfg.volume)');
 mutate('){draw(ctx,bg,tableau', '){const drawStart=p?.record?performance.now():0;draw(ctx,bg,tableau');
 mutate('lastDraw=key;lastRender=now;', 'if(p?.record){const cost=performance.now()-drawStart;p.draws.push(cost);p.drawMeta.push([m.last,m.phase,cost,m.enemies.length]);}lastDraw=key;lastRender=now;');
 mutate('   r=requestAnimationFrame(tick);\n  };', '   if(p?.record)p.ticks.push([performance.now()-tickStart,dt*1000,m.enemies.length,m.fx.length,m.last,m.phase]);\n   r=requestAnimationFrame(tick);\n  };');
 return {code,map:null};
}};
await build({plugins:[probe],build:{minify:process.env.MINIFIED==='1'?undefined:false,outDir,emptyOutDir:true},logLevel:'error'});
const server=await preview({build:{outDir},preview:{host:'127.0.0.1',port:0},logLevel:'error'});
const url=`http://127.0.0.1:${server.httpServer.address().port}/`;
const browser=await browserType.launch({executablePath:process.env.CHROME_BIN??undefined,args:process.env.SOFTWARE_CANVAS==='1'?['--disable-accelerated-2d-canvas']:(process.env.BROWSER_ARGS??'').split(' ').filter(Boolean)});
const sessGPU=browserName==='chromium'?await browser.newBrowserCDPSession():null;
const gpu=sessGPU?(await sessGPU.send('SystemInfo.getInfo')).gpu:{};const {featureStatus,devices}=gpu;
const rows=[];
try{
 for(let rep=0;rep<reps;rep++)for(const scene of (process.env.SCENES??'verde,oasis').split(',')){
  const ctx=await browser.newContext({viewport:{width:440,height:956},deviceScaleFactor:3,isMobile:browserName!=='firefox',hasTouch:true,reducedMotion:'no-preference'});
  const page=await ctx.newPage(), errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  const sess=browserName==='chromium'?await ctx.newCDPSession(page):null;
  if(process.env.THROTTLE)await sess.send('Emulation.setCPUThrottlingRate',{rate:Number(process.env.THROTTLE)});
  await page.addInitScript(()=>{localStorage.setItem('bastion.audio.v1','false');window.__perf={record:false,setup:true,setupDone:false,steps:[],draws:[],drawMeta:[],ticks:[]};});
  await page.goto(url);
  if(scene==='verde')await page.getByRole('button',{name:/01 Puente Verde/}).click();
  else {await page.getByRole('button',{name:'Juego libre',exact:true}).click();await page.getByRole('button',{name:/03 .*Oasis/}).click();}
  await page.locator('#ba-variant-Normal button').click();
  await page.getByRole('button',{name:'Saltar la historia'}).click();
  await page.waitForFunction(()=>document.querySelector('canvas.ba-world')?.dataset.sprites?.endsWith('/'));
  await page.getByRole('button',{name:/^Cuartel ·/}).click();
  await page.getByRole('button',{name:scene==='verde'?'Puesto 4, vacío':'Puesto 6, vacío',exact:true}).click();
  await page.getByRole('button',{name:/^Construir ·/}).click();
  if(process.env.FIRST_FRAME==='1')await page.evaluate(()=>window.__perf.record=true);
  await page.getByRole('button',{name:'Empezar oleada'}).click();
  await page.waitForFunction(()=>window.__perf.setupDone);
  // Let the fast-forwarded setup and initial Canvas uploads settle outside samples.
  await page.waitForTimeout(scene==='verde'?7000:Number(process.env.WARMUP_MS??600));
  if(process.env.CPU_PROFILE){await sess.send('Profiler.enable');await sess.send('Profiler.setSamplingInterval',{interval:250});await sess.send('Profiler.start');}
  await page.evaluate(()=>window.__perf.record=true);
  await page.waitForTimeout(Number(process.env.SAMPLE_MS??7000));
  const timing=await page.evaluate(()=>{const p=window.__perf;p.record=false;const cv=document.querySelector('canvas.ba-world');return {...p,canvas:[cv.width,cv.height],viewport:[innerWidth,innerHeight],visible:!document.hidden};});
  if(process.env.CPU_PROFILE){const {profile}=await sess.send('Profiler.stop');await writeFile(`${output}.${rep}.${scene}.cpuprofile`,JSON.stringify(profile));}
  assert.deepEqual(errors,[]);assert(timing.visible&&timing.ticks.length>30);assert(timing.ticks.every(t=>t[5]==='wave'||process.env.FIRST_FRAME==='1'&&t[5]==='prep'));
  const q=(ns,p)=>[...ns].sort((a,b)=>a-b)[Math.min(ns.length-1,Math.floor(ns.length*p))];
  const stats=list=>({p50:q(list,.5),p95:q(list,.95),max:Math.max(...list),sum:list.reduce((a,b)=>a+b,0)});
  const row={rep,scene,canvas:timing.canvas,viewport:timing.viewport,sim:[timing.ticks[0][4],timing.ticks.at(-1)[4]],ticks:timing.ticks.length,draws:timing.draws.length,steps:timing.steps.reduce((a,v)=>a+v[0],0),clock:stats(timing.ticks.map(t=>t[1])),enemies:stats(timing.ticks.map(t=>t[2])),draw:stats(timing.draws),step:stats(timing.steps.filter(v=>v[0]).map(v=>v[1]/v[0])),stepSum:timing.steps.reduce((a,v)=>a+v[1],0),tick:stats(timing.ticks.map(t=>t[0])),raw:timing};rows.push(row);const {raw,...summary}=row;console.log(JSON.stringify(summary));
  await ctx.close();
 }
}finally{await browser.close();await server.close();await writeFile(output,JSON.stringify({git:execFileSync('git',['rev-parse','HEAD'],{encoding:'utf8'}).trim(),browserName,browser:browser.version(),node:process.version,throttle:Number(process.env.THROTTLE??1),minified:process.env.MINIFIED==='1',forceSoftwareCanvas:process.env.SOFTWARE_CANVAS==='1',featureStatus,devices,rows},null,2));}
