import assert from 'node:assert/strict';
import test from 'node:test';
import {CAMPAIGN_IDS,EXPANSION_IDS,EXPANSION_BOARDS} from '../src/long-campaign.mjs';
import {campaignChapters,campaignProgress,routeLock,resultKey,missionVariants,missionPointGain} from '../src/campaign.mjs';
import {encodeSave,decodeSave} from '../src/save-transfer.mjs';
import {chooseTransmission,transmissionFor} from '../src/story.mjs';
import {MAPS,create,limit,forecast,position,start} from '../src/engine.mjs';
const medal={medals:2,hp:17,kills:75};
test('legacy medals persist; Faro opens the new arc without changing Cuenca ID',()=>{
 const records=Object.fromEntries([...CAMPAIGN_IDS.slice(0,9),9].map(i=>[resultKey(i,'Normal'),medal]));
 let p=campaignProgress(records);assert.equal(p.count,9);assert.equal(p.next,10);assert.equal(routeLock(10,p,false),null);assert.match(routeLock(11,p,false),/Jardines/);
 assert.equal(routeLock(9,p,false),'Disponible en Juego libre.');assert.equal(routeLock(11,p,true),null);
 for(const i of EXPANSION_IDS){assert.equal(missionPointGain(records,i,'Normal',medal),3);records[resultKey(i,'Normal')]=medal;}
 const save={hero:'aguja',sound:false,records,relay:null,awards:[],upgrades:[]};assert.deepEqual(decodeSave(encodeSave(save)),save);
 p=campaignProgress(records);assert.equal(p.count,15);assert.equal(p.next,null);assert.deepEqual(campaignChapters.flatMap(c=>c.maps),CAMPAIGN_IDS);
});
test('distinct terrain and authored entries; each forecast matches the actual queue',()=>{
 assert.equal(new Set(EXPANSION_BOARDS.map(b=>b.feature)).size,6);assert.equal(new Set(EXPANSION_BOARDS.map(b=>JSON.stringify(b.routes))).size,6);
 for(const map of EXPANSION_IDS){const b=MAPS[map];assert(b.routes.every(r=>r.at(-1)[0]===b.baseX));
  for(const v of missionVariants[map])for(let wave=1;wave<=v.waves;wave++){
   let s=create(map,...v.args);s.wave=wave;
   if(wave===5){assert(transmissionFor(s));assert(chooseTransmission(s,0));assert.equal(transmissionFor(s),null);}
   const f=forecast(s);assert(start(s));assert.deepEqual(f,s.paths.map((_,l)=>f[l].map((_,t)=>s.queue.filter(x=>x.type===t&&x.lane===l).length)));assert.equal(limit(s),v.id==='Normal'?16:13);
   for(const d of b.device){let r=s.paths[d.lane];assert(Array.from({length:101},(_,j)=>position(r,r.length*j/100)).some(([x,y])=>Math.hypot(x-d.x,y-d.y)<d.r));}
  }
 }
});

test('the harbor attacks from both sides while the citadel keeps the central plaza clear',()=>{
 const yard=MAPS[14], city=MAPS[15];
 assert.equal(yard.routes.length,3);assert.equal(city.routes.length,2);
 assert(yard.routes[0][0][1]>0&&yard.routes[2][0][1]>0&&yard.routes[1][0][1]<0);
 assert(yard.routes[0][0][0]<yard.baseX&&yard.routes[2][0][0]>yard.baseX);
 assert(city.routes.every(r=>r[0][1]<0));
 assert(city.routes[0].slice(0,-2).every(p=>p[0]<city.baseX));
 assert(city.routes[1].slice(0,-2).every(p=>p[0]>city.baseX));
});

test('redesigned terrain has terraces, early confluence, stepped switchbacks and a crossing',()=>{
 const [garden,salt,mine,forest]=EXPANSION_BOARDS;
 const rows=garden.routes[0].slice(1).map((p,i)=>[p[0]-garden.routes[0][i][0],p[1]-garden.routes[0][i][1]]).filter(([dx,dy])=>Math.abs(dx)>150&&Math.abs(dy)<40);
 assert(rows.length>=3&&rows.every(([dx],i)=>i===0||Math.sign(dx)!==Math.sign(rows[i-1][0])),'terrace rows alternate direction');
 assert.deepEqual(salt.routes.map(r=>r.at(-6)),Array(3).fill([239,502]));
 const runs=mine.routes[0].slice(1).flatMap((p,i)=>Math.abs(p[0]-mine.routes[0][i][0])>400&&p[1]===mine.routes[0][i][1]?[Math.sign(p[0]-mine.routes[0][i][0])]:[]);
 assert.deepEqual(runs,[-1,1,-1]);
 const mid=[239,367];assert(forest.routes.every(r=>r.some(p=>p[0]===mid[0]&&p[1]===mid[1])));assert(forest.routes[0][4][0]>mid[0]&&forest.routes[1][4][0]<mid[0]);
 for(const map of [10,11,12,13]){const b=MAPS[map],s=create(map);
  for(const r of b.routes){assert(r.slice(1,-1).every(([x,y])=>x>=b.left+35&&x<=b.left+b.width-35&&y>35&&y<b.height-10),`${b.name}: route must stay on canvas after entering`);}
  const samples=s.paths.flatMap(p=>Array.from({length:Math.ceil(p.length/5)},(_,k)=>position(p,k*5)));
  for(const [x,y] of b.pads){const distance=Math.min(...samples.map(([a,c])=>Math.hypot(x-a,y-c)));assert(distance>=38&&distance<=106,`${b.name}: usable post at ${x},${y} (${distance})`);}
 }
});
