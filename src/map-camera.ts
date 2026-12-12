import {useLayoutEffect,useRef,useState} from 'react';
import type {PointerEvent,MouseEvent} from 'react';

type Point={x:number;y:number};
type Pose=Point&{z:number};
type Pinch={center:Point;origin:Point;distance:number;pose:Pose};
const dist=(a:Point,b:Point)=>Math.hypot(a.x-b.x,a.y-b.y);
const mid=(a:Point,b:Point):Point=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2});
const between=(n:number,lo:number,hi:number)=>Math.min(hi,Math.max(lo,n));
const maxZoom=2.75, panStart=5;

export function useMapCamera(active:boolean, run:object){
 const view=useRef<HTMLDivElement>(null), scene=useRef<HTMLDivElement>(null);
 const pose=useRef<Pose>({z:1,x:0,y:0}), pointers=useRef(new Map<number,Point>());
 const primary=useRef<Point|null>(null), pinch=useRef<Pinch|null>(null);
 const frame=useRef(0), paintedZoom=useRef(false), pending=useRef(false);
 const bounds=useRef({w:0,h:0,bw:0,bh:0}), moved=useRef(false), ignoreUntil=useRef(0);
 const [zoomed,setZoomed]=useState(false);
 function clamp(z:number,x:number,y:number){
  const {w,h,bw,bh}=bounds.current;
  const farX=Math.max(0,(bw*z-w)/2),farY=Math.max(0,(bh*z-h)/2);
  pose.current={z,x:between(x,-farX,farX),y:between(y,-farY,farY)};
 }
 function flush(){
  cancelAnimationFrame(frame.current);frame.current=0;
  const b=scene.current;if(!b)return;
  if(pending.current&&pinch.current&&pointers.current.size===2){
   const base=pinch.current,[p,q]=pointers.current.values();const center=mid(p,q);
   const z=between(base.pose.z*dist(p,q)/base.distance,1,maxZoom), ratio=z/base.pose.z;
   clamp(z,center.x-base.origin.x-(base.center.x-base.origin.x-base.pose.x)*ratio,center.y-base.origin.y-(base.center.y-base.origin.y-base.pose.y)*ratio);
  }
  pending.current=false;
  const {z,x,y}=pose.current;
  b.style.transform=`translate3d(${x}px,${y}px,0) scale(${z})`;
  const next=z>1.005;if(paintedZoom.current!==next){paintedZoom.current=next;setZoomed(next);}
 }
 function requestPaint(){if(!frame.current)frame.current=requestAnimationFrame(flush);}
 function reset(){
  pointers.current.clear();primary.current=null;pinch.current=null;
  moved.current=false;pending.current=false;clamp(1,0,0);flush();
 }
 useLayoutEffect(()=>{
  reset();ignoreUntil.current=0;
  const v=view.current,b=scene.current;if(!v||!b||!active)return;
  // The embedded document can be taller than the viewer. Use the real browser window.
  const geometry=()=>{bounds.current={w:v.clientWidth,h:v.clientHeight,bw:b.offsetWidth,bh:b.offsetHeight};const {z,x,y}=pose.current;clamp(z,x,y);requestPaint();};
  const measure=()=>{const h=window.outerHeight||window.screen.availHeight||window.screen.height||760;
   const touch=window.matchMedia('(pointer:coarse)').matches;
   const visible=touch?h:Math.min(h,690);
   v.style.setProperty('--ba-arena-h',`${between(visible-(touch?318:257),236,620)}px`);geometry();
  };
  measure();window.addEventListener('resize',measure);
  const observer=new ResizeObserver(geometry);observer.observe(v);observer.observe(b);
  return ()=>{window.removeEventListener('resize',measure);observer.disconnect();cancelAnimationFrame(frame.current);frame.current=0;};
 },[active,run]);
 function cap(e:PointerEvent<HTMLDivElement>,id:number){try{e.currentTarget.setPointerCapture(id);}catch{}}
 const point=(e:PointerEvent<HTMLDivElement>):Point=>({x:e.clientX,y:e.clientY});
 function down(e:PointerEvent<HTMLDivElement>){
  if(!active||e.button!==0||pointers.current.size>=2||e.pointerType==='mouse'&&pose.current.z<=1)return;
  if(e.target instanceof Element&&e.target.closest('.ba-mobile-camera,.ba-overlay'))return;
  const pt=point(e);pointers.current.set(e.pointerId,pt);
  if(pointers.current.size===1){primary.current=pt;moved.current=false;ignoreUntil.current=0;}
  else{
   const [p,q]=pointers.current.values(), rect=e.currentTarget.getBoundingClientRect();
   // Track a single pinch baseline. Each animation frame applies both fingers
   // around their common midpoint instead of rendering separate finger updates.
   pinch.current={center:mid(p,q),origin:{x:rect.left+rect.width/2,y:rect.top+rect.height/2},distance:Math.max(1,dist(p,q)),pose:{...pose.current}};
   moved.current=true;ignoreUntil.current=performance.now()+420;for(const id of pointers.current.keys())cap(e,id);
  }
 }
 function move(e:PointerEvent<HTMLDivElement>){
  const p=pointers.current,old=p.get(e.pointerId);if(!old)return;
  const next=point(e);p.set(e.pointerId,next);
  if(p.size===2&&pinch.current){
   pending.current=true;ignoreUntil.current=performance.now()+420;requestPaint();
  }else{
   const {z,x,y}=pose.current,start=primary.current??old;
   let delta=old;
   if(!moved.current&&dist(start,next)>=panStart){moved.current=true;delta=start;cap(e,e.pointerId);}
   if(moved.current){ignoreUntil.current=performance.now()+420;if(z>1){clamp(z,x+next.x-delta.x,y+next.y-delta.y);requestPaint();}}
  }
 }
 function up(e:PointerEvent<HTMLDivElement>){
  const p=pointers.current;if(!p.has(e.pointerId))return;
  if(p.size===2){flush();pinch.current=null;}
  p.delete(e.pointerId);
  if(moved.current)ignoreUntil.current=performance.now()+420;
  if(!p.size){primary.current=null;moved.current=false;}else primary.current=p.values().next().value??null;
 }
 function captureLost(e:PointerEvent<HTMLDivElement>){
  // The canvas/slot loses implicit touch capture when it transfers to the
  // viewport. That child event bubbles here but the finger is still down.
  if(e.target===e.currentTarget)up(e);
 }
 function click(e:MouseEvent<HTMLDivElement>){if(e.detail>0&&e.target instanceof Node&&scene.current?.contains(e.target)&&performance.now()<ignoreUntil.current){e.preventDefault();e.stopPropagation();}}
 return {view,scene,zoomed,reset,zoomIn:()=>{const {z,x,y}=pose.current;const next=z>=maxZoom?1:Math.min(maxZoom,z+.55);clamp(next,next>1?x:0,next>1?y:0);flush();},gestures:{onPointerDown:down,onPointerMove:move,onPointerUp:up,onPointerCancel:up,onLostPointerCapture:captureLost,onClickCapture:click}};
}
