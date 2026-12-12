import assert from 'node:assert/strict';
import test from 'node:test';
import {
 MAPS, TOWERS, RADIO, MATERIALS, create, start, step, build, upgrade, sell, refund, stats, combatStats,
 towerPrice, upgradePrice, baseRange, powerCost, power, rewardAmount, canFitSteel, fitSteel,
 radioTargets, activateRadio, radioRadius, radioDuration, canUndoTower, limit,
} from '../src/engine.mjs';
import {TREES,NODES,metaFlags,nodeById,unlocked,totalSpent,pointsEarned,POINTS_MAX,POINTS_PER_MODE} from '../src/upgrades.mjs';

const ALL=NODES.map(n=>n.id);
const close=(a,b)=>assert(Math.abs(a-b)<1e-7,`${a} != ${b}`);

test('data: 4 ramas de 5 mejoras, costes 1/1/2/2/3 como Kingdom Rush',()=>{
 assert.equal(TREES.length,4);
 for(const tree of TREES){
  assert.equal(tree.nodes.length,5);
  assert.deepEqual(tree.nodes.map(n=>n.cost),[1,1,2,2,3]);
 }
 assert.equal(NODES.length,20);
 assert.equal(totalSpent(ALL),36);
 assert.equal(POINTS_MAX,84);
});

test('gating: cada mejora pide la anterior de su rama',()=>{
 assert(unlocked([],'t1'));
 assert(!unlocked([],'t2'));
 assert(unlocked(['t1'],'t2'));
 assert(!unlocked(['t1','t2'],'t4'));
 assert(unlocked(['b1','b2','b3','b4'],'b5'));
});

test('puntos: 3 Normal, 2 Veterano, 1 Operación por mapa',()=>{
 const records={};
 assert.equal(pointsEarned(records,(r,m,mode)=>false),0);
 const won=(r,map,mode)=>map===0&&(mode==='Normal'||mode==='Veterano');
 assert.equal(pointsEarned(records,won),5);
 assert.equal(pointsEarned(records,()=>true),POINTS_MAX);
});

test('sin meta el estado base no cambia',()=>{
 const a=create(0),b=create(0,false,false,null,false,[]);
 assert.equal(a.maxHP,b.maxHP);assert.equal(a.cash,b.cash);assert.equal(a.energy,b.energy);
 assert.equal(a.supplyLevel,b.supplyLevel);assert.deepEqual(a.materials,b.materials);
 assert.equal(towerPrice(a,0),TOWERS[0].price);
});

test('Bastión: muros, materiales, convoy, baterías y ruta comercial en la creación',()=>{
 const s=create(0,false,false,null,false,['b1','s1','s3','s5','p1']);
 const base=create(0);
 assert.equal(s.maxHP,base.maxHP+3);assert.equal(s.hp,base.hp+3);
 assert.equal(s.cash,base.cash+30);assert.equal(s.energy,base.energy+15);
 assert.equal(s.supplyLevel,2);
 assert.deepEqual(s.materials,{steel:1,copper:1,brass:1});
});

test('Torres: alcance, daño, cadencia y perforación en stats',()=>{
 const base=stats({kind:0,lvl:1,branch:-1});
 const f=metaFlags(['t1','t2','t4','t5']);
 const buffed=stats({kind:0,lvl:1,branch:-1},f);
 close(buffed.range,base.range+12);
 close(buffed.damage,base.damage*1.08);
 close(buffed.interval,base.interval/1.08);
 close(buffed.armor,Math.min(1,base.armor+.12));
 // La rama 2 mantiene su armadura base si ya está al tope
 const mortar=stats({kind:2,lvl:1,branch:-1},f);
 assert(mortar.armor<=1);
});

test('Logística: precios de construcción y mejora un 8% menores',()=>{
 const s=create(0,false,false,null,false,['t3']);
 s.cash=999;
 for(let k=0;k<3;k++){
  close(towerPrice(s,k),Math.round(TOWERS[k].price*.92));
  close(upgradePrice(s,k),Math.round(TOWERS[k].upgrade*.92));
 }
 assert(build(s,0,0));
 assert.equal(s.towers[0].spend,towerPrice(s,0));
 assert(upgrade(s,0,1));
});

test('Alcance meta-aware: hasRange y baseRange suben con Mira telescópica',()=>{
 const s=create(0,false,false,null,false,['t1']);
 close(baseRange(s,0),TOWERS[0].range+12);
});

test('Desguace fino: retirar devuelve 75%',()=>{
 const s=create(0,false,false,null,false,['s2']);s.cash=999;
 assert(build(s,0,0));
 const t=s.towers[0];
 s.phase='wave';
 assert.equal(refund(t,s),Math.floor(t.spend*.75));
 s.phase='prep';
 // deshacer sigue devolviendo el 100% en preparación
 assert(canUndoTower(s,t));assert.equal(refund(t,s),t.spend);
});

test('Poderes: coste, congelación y daño de Cometa',()=>{
 const s=create(0,false,false,null,false,['p2','p3','p5']);
 assert.equal(powerCost(s,0),46-6);
 assert(start(s));s.queue=[];
 s.enemies=[{id:1,type:0,lane:0,d:0,x:100,y:100,a:0,hp:10000,max:10000,speed:0,freeze:0,flash:0,slow:1,slowTime:0}];
 s.energy=100;
 assert(power(s,1,100,100));
 close(s.enemies[0].freeze,2.4+.7);
 assert(power(s,0,100,100));
 close(10000-s.enemies[0].hp,186*1.2+12);
});

test('Reactor: la energía se regenera un 25% más rápido',()=>{
 const a=create(0),b=create(0,false,false,null,false,['p4']);
 a.energy=0;b.energy=0;
 for(const s of [a,b]){assert(start(s));s.queue=[];s.enemies=[{id:1,type:0,lane:0,d:0,x:10,y:10,a:0,hp:9999,max:9999,speed:0,freeze:0,flash:0,slow:1,slowTime:0}];}
 step(a,1/60);step(b,1/60);
 close(a.energy,2.27/60);close(b.energy,2.27*1.25/60);
});

test('Botín: +8 suministros al superar la oleada',()=>{
 const run=meta=>{
  const s=create(0,false,false,null,false,meta);assert(start(s));s.queue=[];
  const cash=s.cash;
  while(s.phase==='wave')step(s,1/60);
  return s.cash-cash;
 };
 close(run(['s4'])-run(null),8);
});

test('Reparación llega a 3 con Equipo de reparación',()=>{
 const s=create(0,false,false,null,false,['b2']);
 s.hp=s.maxHP-5;s.phase='prep';s.reward={wave:1,clean:true,material:'steel'};
 assert.equal(rewardAmount(s,2),3);
 const base=create(0);base.hp=base.maxHP-5;base.phase='prep';base.reward={wave:1,clean:true,material:'steel'};
 assert.equal(rewardAmount(base,2),2);
});

test('Blindaje reactivo: el acero absorbe 3',()=>{
 const s=create(0,false,false,null,false,['b3','s5']);
 s.phase='prep';
 assert(canFitSteel(s));assert(fitSteel(s));
 assert.equal(s.shield,MATERIALS.steel.shield+1);
});

test('Antena: la baliza cubre un 20% más y dura 2 s más',()=>{
 const s=create(0,false,false,null,false,['b4']);
 close(radioRadius(s),RADIO.radius*1.2);
 close(radioDuration(s),RADIO.duration+2);
 s.cash=999;assert(build(s,0,0));assert(start(s));
 assert(activateRadio(s,0));
 close(s.radio.until-s.last,RADIO.duration+2);
 const base=create(0);base.cash=999;assert(build(base,0,0));assert(start(base));
 assert(radioTargets(s,0).length>=radioTargets(base,0).length);
});

test('Fuego dirigido: +10% de daño dentro de la baliza',()=>{
 const mk=meta=>{
  const s=create(0,false,false,null,false,meta);s.cash=999;
  assert(build(s,0,0));assert(start(s));
  assert(activateRadio(s,0));
  return combatStats(s,s.towers[0],0);
 };
 const plain=mk(null),boosted=mk(['b5']);
 assert(plain.boosted&&boosted.boosted);
 close(boosted.damage,plain.damage*1.1);
});

test('metaFlags ignora ids desconocidos y null',()=>{
 assert.deepEqual(metaFlags(null),metaFlags([]));
 assert.deepEqual(metaFlags(['nope']),metaFlags([]));
});
