// Pruebas de la misión especial «Convoy Esperanza». Run: node test/convoy.mjs
import assert from 'node:assert/strict';
import {createConvoy,create,start,step,build,sell,chooseReward,forecast,waveFor,limit,position,route,chooseConvoyRoute,CONVOY_MAP,MAPS} from '../src/engine.mjs';
import {CONVOY_BOARD} from '../src/convoy.mjs';
import {CONVOY_TRUCK_HP,CONVOY_TRUCK_SPEED} from '../src/convoy.mjs';

const len=p=>{let l=0;for(let i=1;i<p.length;i++)l+=Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]);return l;};
const dist=(pt,a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],f=Math.max(0,Math.min(1,((pt[0]-a[0])*dx+(pt[1]-a[1])*dy)/(dx*dx+dy*dy)));return Math.hypot(pt[0]-a[0]-dx*f,pt[1]-a[1]-dy*f);};

// 1. Geometría del tablero: ramales, cruce y puestos.
{
 assert.equal(MAPS[CONVOY_MAP],CONVOY_BOARD,'el tablero del convoy es el mapa 16');
 const [atajo,rodeo]=CONVOY_BOARD.routes;
 // Los dos ramales del convoy comparten el arranque hasta el cruce.
 for(let i=0;i<3;i++)assert.deepEqual(atajo[i],rodeo[i],`punto ${i} compartido`);
 const jd=len(atajo.slice(0,3));
 assert.equal(jd,280,'el cruce está a 280 unidades del arranque');
 const ra=route(atajo),rr=route(rodeo);
 assert.deepEqual(position(ra,jd).slice(0,2),position(rr,jd).slice(0,2),'posición idéntica en el cruce');
 const branchA=len(atajo)-jd,branchR=len(rodeo)-jd;
 assert.ok(branchR/branchA>=1.2,`el rodeo es claramente más largo (${branchR.toFixed(0)} vs ${branchA.toFixed(0)})`);
 assert.equal(CONVOY_BOARD.entrances.length,CONVOY_BOARD.routes.length,'una entrada por ruta');
 // El atajo no tiene puestos con cobertura real sobre sus tramos exclusivos.
 const exclusivos=[[atajo[2],atajo[3]],[atajo[3],atajo[4]]];
 for(const p of CONVOY_BOARD.pads){
  const d=Math.min(...exclusivos.map(([a,b])=>dist(p,a,b)));
  assert.ok(d>=105,`puesto ${p} demasiado cerca del atajo (${d.toFixed(0)})`);
 }
 // El rodeo sí tiene puestos cerca (cobertura precolocada útil).
 const cerca=CONVOY_BOARD.pads.filter(p=>Math.min(...rodeo.slice(2,-1).map((a,i)=>dist(p,a,rodeo.slice(3)[i])))<80);
 assert.ok(cerca.length>=4,'varios puestos cubren el rodeo');
 // Ningún puesto pisa el camino.
 for(const p of CONVOY_BOARD.pads)for(const lane of CONVOY_BOARD.routes)for(let i=1;i<lane.length;i++)assert.ok(dist(p,lane[i-1],lane[i])>=24,`puesto ${p} sobre el camino`);
 console.log('ok 1 - geometría del vado: cruce compartido, atajo descubierto, rodeo cubierto');
}

// 2. Estado inicial de la misión.
{
 const s=createConvoy();
 assert.equal(s.map,CONVOY_MAP);assert.equal(s.hp,16);assert.equal(s.cash,430);
 assert.equal(s.towers.filter(Boolean).length,2,'dos torres precolocadas');
 assert.equal(s.towers[3].kind,0);assert.equal(s.towers[4].kind,2);
 assert.equal(limit(s),3,'tres oleadas');
 assert.deepEqual(s.convoy.trucks,[]);assert.equal(s.convoy.route,1,'el rodeo es la ruta por defecto');
 for(let w=1;w<=3;w++){s.wave=w;const [title,brief]=waveFor(s);assert.ok(title&&brief,'texto de oleada');const f=forecast(s);assert.equal(f.length,7,'pronóstico por ruta');}
 console.log('ok 2 - estado inicial: recursos, torres precolocadas y oleadas');
}

// 3. Elección de ruta.
{
 const s=createConvoy();
 assert.equal(chooseConvoyRoute(s,1),false,'ya está marcado el rodeo');
 assert.equal(chooseConvoyRoute(s,0),true);assert.equal(s.convoy.route,0);
 assert.equal(chooseConvoyRoute(s,2),false);assert.equal(chooseConvoyRoute(s,-1),false);
 assert.equal(chooseConvoyRoute(create(0),0),false,'sin convoy no hay elección');
 console.log('ok 3 - elección de ruta válida y acotada');
}

// Utilidad: juega la misión con decisiones sencillas hasta que termine.
function playOut(s,{builds=[],route=null,maxSeconds=900}={}){
 if(route!==null)chooseConvoyRoute(s,route);
 for(const [pad,kind] of builds)build(s,pad,kind);
 let t=0;
 while(!['won','lost'].includes(s.phase)&&t<maxSeconds){
  if(s.phase==='prep'&&s.reward)chooseReward(s,0);
  else if(s.phase==='prep'&&!s.reward)start(s);
  else {step(s,1/60);t+=1/60;}
 }
 return t;
}

// 4. Rodeo defendido: los camiones llegan y se gana.
{
 const s=createConvoy();
 const t=playOut(s,{builds:[[0,0],[5,1],[6,0]]});
 assert.equal(s.phase,'won',`con torres en el rodeo se gana (t=${t.toFixed(0)}s, estado ${s.phase}, llegados ${s.convoy.arrived}, perdidos ${s.convoy.destroyed}, vida ${s.hp})`);
 assert.ok(s.convoy.arrived>=2,'llegan al menos dos camiones');
 assert.ok(s.convoy.destroyed<=1,'como mucho se pierde uno');
 console.log(`ok 4 - rodeo defendido: victoria con ${s.convoy.arrived}/3 camiones en ${t.toFixed(0)}s`);
}

// 5. Atajo sin defensas: los camiones sufren y la misión se pierde.
{
 const s=createConvoy();
 sell(s,3);sell(s,4); // retira las torres precolocadas: el convoy va solo
 const t=playOut(s,{route:0});
 assert.ok(['won','lost'].includes(s.phase),'la misión termina');
 assert.ok(s.convoy.destroyed>=1||s.hp<=0,`sin cobertura el convoy sufre (perdidos ${s.convoy.destroyed}, vida ${s.hp})`);
 assert.equal(s.phase,'lost','sin defensas el convoy no cruza');
 console.log(`ok 5 - atajo sin cobertura: derrota con ${s.convoy.destroyed} camiones perdidos en ${t.toFixed(0)}s`);
}

// 6. Cada camión toma en el cruce la ruta marcada en ese momento.
{
 const s=createConvoy();
 start(s);
 let t=0;while(s.convoy.trucks.length===0&&t<10){step(s,1/60);t+=1/60;}
 const first=s.convoy.trucks[0];
 while(first.lane===0&&first.d<280&&t<30){step(s,1/60);t+=1/60;}
 assert.equal(first.lane,1,'el primer camión toma el rodeo (ruta por defecto)');
 chooseConvoyRoute(s,0); // el siguiente irá por el atajo
 while(!['won','lost'].includes(s.phase)&&t<900){
  if(s.phase==='prep'&&s.reward)chooseReward(s,0);
  else if(s.phase==='prep'&&!s.reward&&s.convoy.trucks.length===0)start(s);
  else {step(s,1/60);t+=1/60;}
  const second=s.convoy.trucks.find(x=>x.n===1);
  if(second&&second.d>=280){assert.equal(second.lane,0,'el segundo camión toma el atajo');break;}
 }
 console.log('ok 6 - el cruce respeta la ruta marcada para cada camión');
}

// 7. El camión no avanza más rápido de lo previsto y su barra de vida resiste.
{
 const s=createConvoy();
 start(s);
 let t=0;while(s.convoy.trucks.length===0&&t<10){step(s,1/60);t+=1/60;}
 const truck=s.convoy.trucks[0];
 assert.equal(truck.hp,CONVOY_TRUCK_HP);
 const d0=truck.d;step(s,1);
 assert.ok(Math.abs(truck.d-d0-CONVOY_TRUCK_SPEED)<1,'velocidad constante');
 console.log('ok 7 - marcha del camión constante');
}

{
 const {convoyResult}=await import('../src/convoy.mjs');
 const s=createConvoy();chooseConvoyRoute(s,0);sell(s,3);sell(s,4);assert.ok(build(s,6,0));assert.ok(start(s));
 for(let i=0;i<5400&&s.phase==='wave';i++)step(s,1/60);
 assert.equal(s.phase,'lost');assert.equal(s.hp,0);assert.equal(s.wave,1);assert.ok(s.convoy.destroyed<2);
 const {title,text}=convoyResult(s);
 assert.equal(title,'Cayó el bastión');assert.match(text,/El bastión cayó antes/);
 assert.ok(text.includes(`Camiones perdidos: ${s.convoy.destroyed}.`));
 assert.ok(text.includes(`Camiones que llegaron: ${s.convoy.arrived} de 3.`));
 const c=createConvoy();playOut(c,{route:0});
 assert.equal(c.phase,'lost');assert.ok(c.hp>0);assert.equal(c.convoy.destroyed,2);assert.equal(c.wave,2);
 assert.equal(convoyResult(c).title,'El convoy no llegó');assert.match(convoyResult(c).text,/perdió demasiados camiones/);assert.match(convoyResult(c).text,/Camiones perdidos: 2\./);
 c.phase='won';c.convoy.arrived=2;c.convoy.destroyed=1;
 assert.match(convoyResult(c).text,/llegaron: 2 de 3/);assert.match(convoyResult(c).text,/Camiones perdidos: 1\./);
 console.log('ok 8 - parte real de la escolta: caída del bastión, pérdida de camiones y victoria');
}

function assertTruckLedger(s){
 const {convoy:c}=s;
 assert.ok(c.arrived+c.destroyed<=c.next,'no more settled trucks than have spawned');
 assert.equal(c.arrived+c.destroyed+c.trucks.length,c.next,'each spawned truck is live or settled once');
 assert.equal(c.outcomes.filter(n=>n==='ok').length,c.arrived);
 assert.equal(c.outcomes.filter(n=>n==='lost').length,c.destroyed);
 assert.ok(c.trucks.every(t=>c.outcomes[t.n]===undefined));
}
{
 const s=createConvoy();sell(s,3);sell(s,4);assert.ok(build(s,2,2));chooseConvoyRoute(s,0);assert.ok(start(s));
 for(let i=0;i<7200&&s.phase!=='lost'&&s.phase!=='won';i++){
  if(s.phase==='prep'){if(s.reward)chooseReward(s,0);else start(s);}else step(s,1/60);
  assertTruckLedger(s);
 }
 assert.equal(s.phase,'lost');assert.equal(s.wave,2);assert.equal(s.hp,4);assert.equal(s.convoy.next,2);assert.equal(s.convoy.destroyed,2);
 console.log('ok 9 - regresión de Tesla en puesto 3: dos camiones reales, no tres');
}
{
 const s=createConvoy();chooseConvoyRoute(s,0);assert.ok(start(s));
 while(!s.convoy.trucks.length)step(s,1/60);
 const truck=s.convoy.trucks[0];truck.hp=1;
 const [x,y]=[truck.x,truck.y];
 s.enemies=[0,1,2].map((id)=>({id:100+id,type:0,lane:2,d:25,x,y,hp:43,max:43,freeze:0,flash:0,slowTime:0,speed:52,escortHold:false,convoyCool:0,boarded:id===1||id===2?truck.id:null}));
 // Put the third potential boarder after the two lethal hits.
 s.enemies.push(s.enemies.shift());
 step(s,1/60);
 assertTruckLedger(s);assert.deepEqual(s.convoy.outcomes,['lost']);assert.equal(s.convoy.destroyed,1);assert.equal(s.phase,'wave');assert.ok(s.enemies.every(e=>e.boarded!==truck.id||e.escortHold),'only the destroying enemy can retain its reference for this frame');
 step(s,1/60);assert.ok(s.enemies.every(e=>e.boarded!==truck.id));assertTruckLedger(s);
 console.log('ok 10 - dos golpes letales y un intento de abordaje simultáneos cuentan una sola pérdida');
}
