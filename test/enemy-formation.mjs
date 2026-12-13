import assert from 'node:assert/strict';
import {test} from 'node:test';
import {smallVehicleSpacing,lightStagger} from '../src/enemy-formation.mjs';

test('los vehículos rápidos que coinciden se separan en la imagen sin cambiar su posición real',()=>{
 const a={id:1,type:1,lane:0,x:150,y:180,hp:20}, b={id:3,type:7,lane:0,x:150,y:180,hp:20};
 const snapshot=structuredClone([a,b]);const spread=smallVehicleSpacing([a,b]);
 assert.equal(lightStagger(a,700,spread.get(a.id)),-16);
 assert.equal(lightStagger(b,700,spread.get(b.id)),16);
 assert.deepEqual([a,b],snapshot);
});

test('la separación es gradual, no mueve un vehículo bloqueado y no mezcla carriles',()=>{
 const a={id:1,type:1,lane:0,x:150,y:180,hp:20}, b={id:3,type:7,lane:0,x:172,y:180,hp:20};
 const spread=smallVehicleSpacing([a,b]);assert.equal(spread.get(a.id),.5);
 assert.equal(lightStagger(a,700,spread.get(a.id)),-4);
 for(const v of [{x:194},{lane:1},{blocked:true},{hp:0},{boarded:1}])assert.equal(smallVehicleSpacing([a,{...b,...v}]).size,0);
 assert.equal(lightStagger({...b,blocked:true},700,1),0);
 assert.equal(lightStagger({...b,boarded:1},700),8);
 assert.equal(lightStagger({...a,y:35},700,1),-.4);
});
