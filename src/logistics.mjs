// Trial rules are limited to regular Dique and Fundición campaign runs.
export const logisticsTrial=s=>[3,4].includes(s.map)&&!s.relay&&!s.special&&!s.siege&&!s.contract;
export const maxReserveBonus=25;
export const reserveBonus=cash=>Math.min(maxReserveBonus,Math.floor(Math.max(0,cash)/8));
export const SCOUT_SPRINT=Object.freeze({progress:.34,warning:.9,duration:1.5,speed:1.32});
export function scoutPace(e,route,dt){
 if(!e.sprint||e.d<route.length*SCOUT_SPRINT.progress)return 1;
 const time=e.sprintTime??0;
 e.sprintTime=Math.min(SCOUT_SPRINT.warning+SCOUT_SPRINT.duration,time+dt);
 // Prorate steps which cross a boundary, so the dash distance is stable at different frame rates.
 const overlap=Math.max(0,Math.min(time+dt,SCOUT_SPRINT.warning+SCOUT_SPRINT.duration)-Math.max(time,SCOUT_SPRINT.warning));
 return dt>0?1+(SCOUT_SPRINT.speed-1)*overlap/dt:1;
}
export function scoutSignal(e){
 if(!(e.freeze<=0)||e.blocked||e.mapHold>0||e.sprintTime===undefined)return null;
 return e.sprintTime<SCOUT_SPRINT.warning?'warning':e.sprintTime<SCOUT_SPRINT.warning+SCOUT_SPRINT.duration?'dash':null;
}
export function waveEarnings(s,base){
 const retained=Math.min(s.supplyLog?.opening??0,s.supplyLog?.low??0);
 return {bounty:s.supplyLog?.bounty??0,base,retained,bonus:reserveBonus(retained)};
}
