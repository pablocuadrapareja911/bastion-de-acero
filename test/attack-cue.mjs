import assert from 'node:assert/strict';
import test from 'node:test';
import {create,build,start,step,chooseReward,attackCue,ATTACK_WINDUP,barracksPost,squadProfile} from '../src/engine.mjs';

const DT=1/60;
function bestBarracksPad(s,lane=null){
 let best=-1,rank=Infinity;
 for(let i=0;i<s.towers.length;i++){const post=barracksPost(s,i);if(post&&(lane===null||post.lane===lane)&&post.rank<rank){rank=post.rank;best=i;}}
 return best;
}
function blockedPair(s,pad){
 const t=s.towers[pad];
 for(const g of t?.squad??[]){
  if(g.enemy===null||g.hp<=0)continue;
  const e=s.enemies.find(e=>e.id===g.enemy&&e.hp>0);
  if(e)return [g,e];
 }
 return null;
}
function setup(map=0,lane=null){
 const s=create(map);
 const pad=bestBarracksPad(s,lane);
 assert.ok(pad>=0,'hay un puesto junto al camino');
 assert.ok(build(s,pad,3),'se construye el cuartel');
 assert.ok(start(s));
 return [s,pad];
}
function reachBlocked(s,pad,cap=60){
 for(let t=0;t<cap;t+=DT){
  step(s,DT);
  const pair=blockedPair(s,pad);
  if(pair)return pair;
 }
 assert.fail('ningún enemigo queda bloqueado por el cuartel');
}
function reachWindup(s,pad){
 const [g,e]=reachBlocked(s,pad);
 for(let t=0;t<5&&!(e.windup>0);t+=DT)step(s,DT);
 assert.ok(e.windup>0,'el enemigo anuncia el golpe');
 return [g,e];
}

test('aviso de ataque: el golpe llega a la hora de siempre, sin retraso',()=>{
 const [s,pad]=setup(0);
 assert.equal(attackCue(s),true,'Puente Verde, oleada 1, entra en el prototipo');
 const [g,e]=reachWindup(s,pad);
 e.hp=e.max=9999; // que no muera por otro fuego mientras se mide la cadencia
 assert.ok(g.enemyCool>0&&g.enemyCool<=ATTACK_WINDUP+1e-9,'el aviso empieza en el tramo final de la recarga');
 assert.ok(Math.abs(e.windup-g.enemyCool)<1e-9,'el aviso va sincronizado con la recarga');
 const rem=g.enemyCool,hp0=g.hp;
 let elapsed=0;
 while(e.windup>0&&elapsed<2){
  step(s,DT);elapsed+=DT;
  if(e.windup>0)assert.equal(g.hp,hp0,'el soldado no recibe daño durante el aviso');
 }
 assert.ok(e.hp>0,'el enemigo sigue en pie al final del aviso');
 assert.ok(Math.abs(elapsed-rem)<DT*2+1e-9,`el golpe llega cuando acaba la recarga, sin pausa extra (${elapsed.toFixed(3)} s para una recarga de ${rem.toFixed(3)} s)`);
 assert.ok(g.hp<hp0,'el golpe llega al terminar el aviso');
 assert.ok(g.enemyCool>0,'la cadencia del enemigo vuelve a empezar tras el golpe');
 // La cadencia entre golpes es la original: el aviso no la alarga.
 const hp1=g.hp;
 let gap=0,reannounced=false;
 while(g.hp===hp1&&gap<2){step(s,DT);gap+=DT;if(e.windup>0)reannounced=true;}
 assert.ok(reannounced,'el siguiente golpe también se anuncia');
 assert.ok(Math.abs(gap-.68)<DT*2+1e-9,`la cadencia entre golpes es la original (${gap.toFixed(3)} s)`);
});

test('aviso de ataque: la congelación cancela la acometida anunciada',()=>{
 const [s,pad]=setup(0);
 const [g,e]=reachWindup(s,pad);
 e.hp=e.max=9999;
 const hp=g.hp;
 e.freeze=1; // Pulso
 step(s,DT);
 assert.equal(e.windup,0,'el aviso se cancela');
 for(let t=0;t<.9;t+=DT){step(s,DT);assert.equal(g.hp,hp,'sin golpe mientras dura la congelación');}
 // Al descongelarse, el enemigo vuelve a anunciar el golpe completo antes de darlo.
 let announced=false,struck=false,t=0;
 for(;t<3&&!struck;t+=DT){step(s,DT);if(e.windup>0)announced=true;if(g.hp<hp)struck=true;}
 assert.ok(announced,'tras la congelación vuelve a haber aviso');
 assert.ok(struck,'el golpe llega después del nuevo aviso');
 assert.ok(t>=ATTACK_WINDUP-1e-9,`el nuevo aviso deja el mismo margen de reacción (${t.toFixed(3)} s tras el hielo)`);
});

test('aviso de ataque: congelar antes del aviso también garantiza aviso tras el hielo',()=>{
 const [s,pad]=setup(0);
 const [g,e]=reachBlocked(s,pad);
 e.hp=e.max=9999;
 g.enemyCool=2; // recarga larga: la congelación llega mucho antes del tramo del aviso
 e.freeze=.5;
 const hp=g.hp;
 let announced=false,struck=false,t=0;
 for(;t<4&&!struck;t+=DT){step(s,DT);if(e.windup>0)announced=true;if(g.hp<hp)struck=true;}
 assert.ok(announced,'hay aviso aunque la congelación empezara antes');
 assert.ok(struck,'el golpe llega al final');
});

test('aviso de ataque: fuera del prototipo el golpe es inmediato',()=>{
 const [s1,pad1]=setup(1,0); // La oleada 1 de Paso Helado entra solo por la izquierda.
 assert.equal(attackCue(s1),false,'Paso Helado no entra en el prototipo');
 const [g1,e1]=reachBlocked(s1,pad1);
 const hp1=g1.hp;
 let sawWindup=false;
 for(let t=0;t<5&&g1.hp===hp1;t+=DT){step(s1,DT);if(e1.windup>0)sawWindup=true;}
 assert.ok(!sawWindup,'ningún enemigo anuncia fuera del prototipo');
 assert.ok(g1.hp<hp1,'el golpe llega sin pausa');
 const [s0,pad0]=setup(0);
 while(s0.phase==='wave'&&s0.last<180)step(s0,DT);
 assert.equal(s0.phase,'prep','la oleada 1 termina');
 assert.equal(s0.wave,2);
 assert.equal(chooseReward(s0,3),1,'se elige la recompensa de la oleada');
 assert.ok(start(s0));
 assert.equal(attackCue(s0),false,'la oleada 2 de Puente Verde no entra en el prototipo');
 assert.ok(squadProfile(s0.towers[pad0]).hp>0,'el cuartel sigue operativo');
});

test('aviso de ataque: si el enemigo se desbloquea, el aviso desaparece',()=>{
 const [s,pad]=setup(0);
 const [g,e]=reachWindup(s,pad);
 e.hp=0; // el enemigo cae por otro fuego antes de golpear
 step(s,DT);
 assert.equal(e.windup??0,0,'el aviso no sobrevive al bloqueo');
});
