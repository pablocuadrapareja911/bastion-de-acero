import assert from 'node:assert/strict';
import {test} from 'node:test';
import {CONTRACTS,MAPS} from '../src/engine.mjs';
import {campaignPoints,campaignProgress,maxCampaignPoints,missionPointGain,missionVariants,resultKey,wonRecord} from '../src/campaign.mjs';
import {mergeRecords} from '../src/persistence.mjs';
import {pointsEarned} from '../src/upgrades.mjs';

const mark=(medals,hp=12,kills=24)=>({medals,hp,kills});
const id='reto:bateria-cero';

test('un reto paga una vez por ganar y una vez por la tercera medalla',()=>{
 assert.equal(missionPointGain({},0,id,mark(1)),1);
 assert.equal(missionPointGain({},0,id,mark(3)),2);
 const played={'0:reto:bateria-cero':mark(1)};
 assert.equal(missionPointGain(played,0,id,mark(2)),0);
 assert.equal(missionPointGain(played,0,id,mark(3)),1);
 const improved=mergeRecords(played,{'0:reto:bateria-cero':mark(3)});
 assert.equal(campaignPoints(improved),2);
 assert.equal(missionPointGain(improved,0,id,mark(3,18)),0);
 assert.equal(missionPointGain(improved,0,id,mark(2)),0);
});

test('marcas antiguas computan sin migrar; las mejoras y victorias de campaña no pierden puntos',()=>{
 const records={'0:Normal':mark(3),'0:Veterano':mark(2),'0:Casual':mark(2),'1:Operación':mark(3),'0:reto:bateria-cero':mark(3),'1:reto:campo-cerrado':mark(1)};
 const copy=structuredClone(records);
 assert.equal(pointsEarned(records,wonRecord),6);
 assert.equal(campaignPoints(records),9);
 assert.deepEqual(records,copy);
 assert.equal(missionPointGain(records,0,'Normal',mark(3,20)),0);
 assert.equal(missionPointGain({'0:Casual':mark(1)},0,'Normal',mark(3)),0);
 assert.equal(missionPointGain({},0,'Casual',mark(1)),3);
 assert.equal(missionPointGain({},0,'Resistencia',mark(3)),0);
 assert.equal(campaignProgress({'0:reto:bateria-cero':mark(3)}).cleared[0],false);
});

test('los cuatro retos pagan por separado; las derrotas, marcas inválidas y claves ajenas no pagan',()=>{
 for(const c of CONTRACTS){
  assert.equal(missionPointGain({},c.map,`reto:${c.id}`,mark(3)),2);
 }
 assert.equal(missionPointGain({},0,id,mark(0)),0);
 assert.equal(missionPointGain({},0,id,mark(4)),0);
 assert.equal(missionPointGain({},1,id,mark(3)),0);
 assert.equal(campaignPoints({'0:reto:otro':mark(3),'1:reto:bateria-cero':mark(3),'0:reto:bateria-cero':mark(3.5)}),0);
 const all=Object.fromEntries(MAPS.flatMap((_,i)=>missionVariants[i].map(v=>[resultKey(i,v.id),mark(3)])));
 assert.equal(campaignPoints(all),maxCampaignPoints);
});
