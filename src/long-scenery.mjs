// Signature diorama pieces painted behind route and actors.
export function expansionScenery(c,m,{rr,el,poly,gr,line},clear){
 const glass=(x,y)=>{el(c,x+7,y+9,49,19,'#132c3c75');rr(c,x-42,y-37,84,49,3,gr(c,y-37,y+12,'#bdede3','#579c9b','#395d63'),'#294a51',3);poly(c,[[x-46,y-36],[x,y-66],[x+46,y-36],[x+29,y-22],[x-31,y-22]],'#9de1cb','#3c6869',2);line(c,[[x-46,y-36],[x,y-52],[x+46,y-36]],'#dcf9de',3);for(const dx of [-25,-9,9,25])line(c,[[x+dx,y-29],[x+dx,y+8]],'#ddf8e8a0',3);for(const dx of [-28,-9,10,28])el(c,x+dx,y-3,7,7,'#b7d56e');};
 const pan=(x,y,k)=>{const q=[[x-66*k,y-21*k],[x+55*k,y-30*k],[x+68*k,y+11*k],[x-54*k,y+19*k]];poly(c,q,'#eafeed','#5d9e9d',3);poly(c,[[x-58*k,y-17*k],[x+49*k,y-24*k],[x+57*k,y+7*k],[x-51*k,y+13*k]],gr(c,y-24,y+17,'#98e2dc','#68aabf'),'#b2eae1',2);for(const dy of [-11,0,8])line(c,[[x-43*k,y+dy],[x+32*k,y+dy-4]],'#f7fff1a0',1.7);};
 const mine=(x,y)=>{el(c,x,y+14,49,19,'#402f4c93');for(let j=2;j>=0;j--){const yy=y-j*18,r=45-j*9;poly(c,[[x-r,yy],[x-r*.62,yy-26],[x+r*.18,yy-31],[x+r,yy-15],[x+r*.8,yy+8],[x-r*.6,yy+8]],gr(c,yy-31,yy+8,'#deaa83','#7f5367'),'#50374f',2);}rr(c,x-24,y-16,48,30,[8,8,2,2],'#302738','#deae86',3);for(const a of [-15,15])line(c,[[x+a,y],[x+a*1.8,y+22]],'#c89a79',2.7);};
 const mast=(x,y)=>{el(c,x,y+8,40,14,'#14273f83');for(const dx of [-27,27])line(c,[[x+dx,y],[x,y-96]],'#cfe1de',4);for(let i=0;i<4;i++)line(c,[[x-(20-i*4),y-14-i*19],[x+(14-i*3),y-29-i*17]],'#76999e',2.4);poly(c,[[x-27,y-87],[x+16,y-112],[x+28,y-88],[x-12,y-72]],'#94c4be','#2e505e',2);el(c,x-1,y-96,5,4,'#ffcf75');};
 const crane=(x,y)=>{el(c,x,y+12,50,17,'#1c394a78');rr(c,x-29,y-12,59,24,4,'#3c6170','#203b47',3);for(const dx of [-22,22])line(c,[[x+dx,y],[x-1,y-76]],'#e0b377',6);line(c,[[x-43,y-74],[x+60,y-74]],'#e0b377',8);line(c,[[x+40,y-74],[x+40,y-32],[x+29,y-32]],'#d6dcc5',3);rr(c,x-12,y-68,23,14,2,'#8f674e','#513e3e',2);};
 const gate=(x,y)=>{el(c,x,y+15,48,16,'#251f3a95');for(const dx of [-29,29]){rr(c,x+dx-15,y-66,30,79,3,gr(c,y-70,y+12,'#aa99b7','#5d5477','#3e3858'),'#302942',3);poly(c,[[x+dx-20,y-67],[x+dx,y-91],[x+dx+20,y-67]],'#b493a8','#5c455e',2);rr(c,x+dx-6,y-48,12,16,2,'#3e314c','#d9a583',2);}line(c,[[x-36,y-36],[x,y-53],[x+36,y-36]],'#75668e',8);};
 const tent=(x,y,k=1)=>{el(c,x,y+10*k,36*k,13*k,'#3a2f2688');poly(c,[[x-24*k,y+8*k],[x-18*k,y-12*k],[x,y-24*k],[x+18*k,y-12*k],[x+24*k,y+8*k]],gr(c,y-24*k,y+8*k,'#e8cf9e','#a87f56'),'#5c4632',2.4);line(c,[[x,y-24*k],[x,y+8*k]],'#7d5f41',2);poly(c,[[x-6*k,y+8*k],[x,y-6*k],[x+6*k,y+8*k]],'#4a3828','#2e231a',1.4);el(c,x+26*k,y+6*k,5*k,3.5*k,'#6086a4','#374451',1.3);};
 const features={glass:[glass,[[14,206],[458,240],[500,560],[30,836],[472,797]]],salt:[pan,[[125,101,1],[360,150,.9],[22,441,.85],[458,547,.8],[380,727,.75],[119,770,.9],[73,645,1]]],mine:[mine,[[227,154],[15,414],[471,429],[237,590],[57,773],[471,710]]],antenna:[mast,[[232,177],[224,340],[242,604],[498,415],[26,753]]],yard:[crane,[[14,222],[475,260],[73,427],[365,419],[465,737],[102,798]]],citadel:[gate,[[237,105],[10,343],[479,412],[164,584],[335,657],[239,848]]],ford:[tent,[[60,110],[420,230],[70,640],[415,600],[60,880],[405,870]]]};
 // Jardines de Cristal: tres canales en terraza bajan la ladera; el camino
 // solo los cruza por los puentes, y eso explica el zigzag de la ruta.
 if(m.feature==='glass'){
  const canal=(x0,x1,y0,y1)=>{
   poly(c,[[x0,y0],[x1,y0+4],[x1,y1],[x0,y1-4]],'#234b55','#1b3c44',3);
   poly(c,[[x0,y0+7],[x1,y0+10],[x1,y1-6],[x0,y1-10]],gr(c,y0,y1,'#6fb9bf','#4d8f9b'),'#9fc8b0',2);
   line(c,[[x0+18,(y0+y1)/2],[x1-24,(y0+y1)/2+3]],'#eafeed90',1.7);
  };
  canal(-130,420,235,285);
  canal(130,610,395,455);
  canal(-130,370,545,605);
 }
 const [paint,landmarks]=features[m.feature];
 for(const [x,y,k=1] of landmarks)if(clear(x,y,44))paint(x,y,k);
 // Give each side recognizable terrain even when a landmark is omitted near a post.
 for(let i=0;i<3;i++)for(const x of [-70,548]){const y=207+i*240;if(clear(x,y,44))paint(x,y,.7);}
}
