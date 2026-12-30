import React,{useEffect,useRef} from 'react';
import {ground} from './art.mjs';
import {groundReady} from './ground-textures.mjs';
import {boardHeight,boardWidth,boardLeft,create} from './engine.mjs';
const thumbnails=new Map<number,HTMLCanvasElement>();
export function BoardThumbnail({map}:{map:number}){
 const ref=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  const target=ref.current;if(!target)return;
  let active=true;
  void groundReady.then(()=>{
  if(!active)return;
  let image=thumbnails.get(map);
  if(!image){
   const run=create(map,false),w=boardWidth(run),h=boardHeight(run);
   image=document.createElement('canvas');image.width=160;image.height=114;
   const c=image.getContext('2d');if(!c)return;
   const scale=Math.min(image.width/w,image.height/h);
   c.fillStyle='#1f2925';c.fillRect(0,0,image.width,image.height);
   c.translate((image.width-w*scale)/2-boardLeft(run)*scale,(image.height-h*scale)/2);c.scale(scale,scale);
   ground(c,run);thumbnails.set(map,image);
  }
  target.getContext('2d')?.drawImage(image,0,0);
  });
  return ()=>{active=false;};
 },[map]);
 return <canvas className="ba-map-thumbnail" ref={ref} width={160} height={114} aria-hidden="true"/>;
}
