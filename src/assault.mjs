// Authored packs for Oasis, rather than procedural scaling or adding health.
// Core columns keep their original cadence, route, and radio/new enemy choices.
export const ESCUDERO=6, CENTELLA=7;
export const ASSAULT_MAP=2;
export const ASSAULT_COUNTS=[12,18,25,32,39,46,54];
const packet=(lane,types)=>types.map((type,i)=>[type,i===0?.64:.36,lane]);
const oasisScripts=[packet(0,[0,0]),packet(1,[1,1]),
 packet(1,[ESCUDERO,0,0]),
 [...packet(1,[ESCUDERO,0,0]),...packet(0,[CENTELLA,0])],
 [...packet(1,[CENTELLA,0,0]),...packet(0,[ESCUDERO,0,0,0])],
 [...packet(0,[ESCUDERO,0,0,0]),...packet(1,[CENTELLA,0,0,CENTELLA,0])],
 [...packet(0,[ESCUDERO,0,0,0]),...packet(1,[ESCUDERO,0,0,CENTELLA,0,0])],
];
export const isAssault=s=>s.map===ASSAULT_MAP&&!s.relay&&!s.special&&!s.contract&&!s.siege;
export function assaultWave(s,base){
 if(!isAssault(s))return base;
 const extras=oasisScripts[s.wave-1], target=ASSAULT_COUNTS[s.wave-1];
 const main=base.map(x=>[...x]);
 // Light padding groups follow their distinct lanes and are separated by a beat.
 // Preserve all heavies. The original w3 contains more light traffic than its
 // teaching beat needs, so light troops are trimmed from the west only.
 while(main.length+extras.length>target){const i=main.findLastIndex(x=>x[0]===0&&x[2]===0);if(i<0)break;main.splice(i,1);}
 const n=target-main.length-extras.length;
 const tail=Array.from({length:Math.max(0,n)},(_,i)=>[i%5===4?1:0,i%5===0?.78:.31,i%5===4?1:(Math.floor(i/5)+s.wave)%2]);
 // Insert each signature pack while its support is still relevant.
 const groups=[...main];let start=extras.findIndex((e,i)=>i>0&&e[1]===.64);if(start<0)start=extras.length;
 groups.splice(s.wave<=2?groups.length:Math.min(3,groups.length),0,...extras.slice(0,start));
 if(start<extras.length)groups.splice(Math.min(groups.length,Math.floor(groups.length*.62)),0,...extras.slice(start));
 return [...groups,...tail];
}
export const ESCORT_REACH=54;
export function escortProtection(target,others){
 if(target.type!==0&&target.type!==1||target.y<5)return false;
 return others.some(e=>e.type===ESCUDERO&&e.hp>0&&e.freeze<=0&&e.y>=5&&e.lane===target.lane&&e.d>=target.d&&e.d-target.d<=ESCORT_REACH);
}

// Deliberate map-specific reinforcements. No new rule or road is activated by these packs.
// A trailing convoy gives earlier enemies room to move before the new pressure arrives.
const T=0,R=1,S=ESCUDERO,C=CENTELLA;
const watch=(lane,at,...types)=>types.map((type,i)=>[type,i===0?at:type===C?.52:.37,lane]);
const finish=(...columns)=>columns.flat();
const fronts={
 0:[watch(0,1.1,T),watch(0,1.3,R),watch(0,.8,T,T),watch(0,1.05,S,T,T,T,T,R,R,R,T,T),watch(0,1.1,S,T,C,T,T,R,R,T,T)],
 1:[watch(0,.95,T),watch(1,.85,T),finish(watch(0,1.1,T,T),watch(1,.8,C)),finish(watch(1,.95,S,T,T,T),watch(0,.8,R,R,T,T)),finish(watch(0,.95,S,T,T,T),watch(1,1.0,C,R,T,T,T)),finish(watch(1,.75,S,T,T),watch(0,.95,C,R,T))],
 3:[watch(0,.95,T),watch(2,1.05,R),finish(watch(0,.7,S,T,T,T),watch(1,.8,T,C,R,T,T,T,T,T)),finish(watch(2,1.15,S,T,T,T,T,T),watch(0,1.1,T,T,T,T),watch(1,.95,C,R,T,T,T,T))],
 4:[watch(0,.95,T),watch(1,1.15,T,T,R,R,R,R,R),finish(watch(0,1.0,S,T),watch(1,1.0,R)),finish(watch(0,.9,C,T,T,T,T,T,T),watch(1,1.05,S,T,T,T,T,T,R,R,R,R,R,R)),finish(watch(0,.85,S,T,T,T,T),watch(1,.95,C,R,T,T,T,T,T,T,T))],
 5:[watch(0,.95,T),watch(1,1.0,R),finish(watch(0,1.05,S,T,T),watch(1,1.05,C,T,T)),finish(watch(1,1.2,S,T,T,T,T,T,T,T),watch(0,.95,C,R,T,T,T,T,T,T,T))],
 6:[finish(watch(0,.75,T),watch(2,.72,T)),watch(1,1.1,R),finish(watch(0,.95,S,T,T),watch(2,.9,T)),finish(watch(2,1.1,C,T,T),watch(1,.95,S,T,T))],
 7:[watch(0,.95,T),watch(1,.93,R),finish(watch(0,.85,S,T,T),watch(2,1.0,C)),finish(watch(1,.9,C,T,T,T,T,T,R),watch(2,1.1,S,T,T,T,T,T,T,T)),finish(watch(0,.85,S,T,T,T,T,T),watch(2,1.05,C,T,T,T,R,R,T))],
 8:[watch(0,.95,T),watch(1,.95,R),finish(watch(1,.9,C,T,T),watch(0,1.05,T)),finish(watch(0,1.1,S,T,T,T,T,T,T,T),watch(1,1.0,C,T,T,T,T,T)),finish(watch(0,1.15,S,T,T,T),watch(1,.85,C,R,T,T))],
};
export function frontReinforcements(s,base){
 if(s.relay||s.special||s.contract||s.siege||!fronts[s.map])return base;
 const convoy=fronts[s.map][s.wave-1];
 return convoy?.length?[...base.map(([type,gap,lane],i)=>[type,gap,lane??((i+s.wave-1)%s.paths.length)]),...convoy]:base;
}
