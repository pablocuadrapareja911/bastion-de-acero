// Presentation only. Keep the approved atlas and face the actual target during bursts.
const SETTLE=.64;
const CYCLE=.40;
// Barrel tips, relative to the atlas anchor (42,50), by aim row.
const MUZZLE=[[0,-13],[16,-12],[20,-17],[13,-20],[0,-29],[-13,-20],[-20,-17],[-16,-12]];
export const GUNNER_SCALE=1.46;
export function gunnerPose(t,simTime,time,i,row,quiet=false){
 const age=t.gunnerShotAt==null?Infinity:Math.max(0,simTime-t.gunnerShotAt);
 const active=age<SETTLE;
 return {
  row:active?row:7,
  clip:active?'burst':'idle',
  u:quiet?.18:active?Math.min(age/CYCLE,.99):(time/1.85+i*.11)%1,
  kick:quiet||!active?0:3.0*Math.max(0,1-age/.12),
  flash:quiet||!active?0:Math.max(0,1-age/.092),
  muzzle:MUZZLE[row],
 };
}
