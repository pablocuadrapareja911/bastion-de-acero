// Keep legacy map IDs and the free-play map (9) intact.
export const EXPANSION_IDS=Object.freeze([10,11,12,13,14,15]);
export const CAMPAIGN_IDS=Object.freeze([0,1,2,3,4,5,6,7,8,...EXPANSION_IDS]);
export const EXPANSION_BRIEFS=Object.freeze([
 'La luz de Faro de Sal señala una estación de riego. Asegura sus canales antes de seguir el rastro hacia el interior.',
 'El registro del invernadero muestra un camino por los estanques de sal. Mantén la calzada abierta para que pase el convoy.',
 'Los carros de las salinas apuntan a estas galerías. Corta el suministro y busca el origen de la señal.',
 'En la mina apareció un código. Úsalo para devolver la voz a la red de antenas antes de que caiga el bosque.',
 'La red ha localizado el último convoy de la ciudadela. Defiende las rampas del astillero para bloquear sus refuerzos.',
 'Sin el convoy, la ciudadela ha abierto dos puertas. Resiste la última salida y recupera el control de la red.',
]);
const defs=[
 {name:'Jardines de Cristal',tag:'INVERNADEROS · TERRAZAS DE RIEGO',biome:0,feature:'glass',theme:['#728d75','#234b55','#a7b084','#579ca4','#9fc8b0'],desc:'Tres canales en terraza bajan la ladera y solo los puentes los cruzan: el camino zigzaguea de puente en puente. Cubre dos filas desde las curvas y cierra el atajo del invernadero al final.',entrances:['Canal de la vuelta','Atajo de cristal'],routes:[[[40,-20],[40,150],[120,150],[170,190],[265,190],[310,155],[360,155],[430,200],[465,250],[465,320],[420,355],[300,355],[260,315],[150,315],[110,355],[60,395],[60,430],[60,455],[110,500],[340,500],[400,545],[400,610],[360,655],[110,650],[72,690],[72,735],[300,735],[337,728],[239,870]],[[610,675],[506,675],[426,727],[337,728],[239,870]]],devices:[[320,500,87,'hold','Compuerta de riego',0],[480,688,85,'impact','Depósito de presión',1]],pads:[[103,100],[46,190],[129,209],[220,150],[400,126],[279,276],[30,480],[438,397],[241,393],[110,440],[97,542],[174,540],[247,556],[430,520],[461,594],[130,692],[222,695],[402,669],[170,810],[322,825]]},
 {name:'Salinas del Espejo',tag:'SALINAS · CONFLUENCIA',biome:8,feature:'salt',theme:['#91aaa2','#355d72','#dbe1c9','#73d4da','#e9eece'],desc:'Tres pasarelas desembocan en un solo embarcadero, muy por delante del bastión. Reparte torres para ganar tiempo en las pasarelas o combínalas tras la confluencia para atrapar columnas mezcladas.',entrances:['Pasarela oeste','Calzada norte','Pasarela este'],routes:[[[-130,358],[-15,358],[55,417],[138,417],[239,502],[239,627],[137,706],[146,801],[239,876]],[[239,-20],[239,96],[315,182],[315,286],[239,367],[239,502],[239,627],[137,706],[146,801],[239,876]],[[610,418],[477,418],[401,475],[306,475],[239,502],[239,627],[137,706],[146,801],[239,876]]],devices:[[240,415,84,'hold','Esclusa de la calzada',1],[437,452,90,'impact','Pozo de sal',2]],pads:[[177,53],[300,92],[251,186],[367,223],[229,301],[322,380],[500,346],[33,294],[107,363],[94,478],[14,435],[196,565],[319,539],[394,538],[305,648],[141,614],[78,666],[205,744],[86,792],[303,817],[141,853]]},
 {name:'Minas del Trueno',tag:'MINAS · GRADAS DE VAGONETAS',biome:6,feature:'mine',theme:['#856a6a','#492f52','#c48e71','#59465c','#e9ba82'],desc:'La vía de mineral baja la mina en largas gradas. La galería de ónice se incorpora por debajo: deja apoyo en la salida si concentras el Mortero entre dos gradas.',entrances:['Vía del mineral','Salida de ónice'],routes:[[[610,104],[521,104],[-4,104],[-57,161],[-57,253],[-4,309],[473,309],[523,361],[523,452],[473,503],[10,503],[-35,550],[-35,622],[22,683],[239,683],[239,875]],[[610,703],[544,703],[454,760],[342,760],[239,831],[239,875]]],devices:[[21,300,96,'impact','Martillo de la mina',0],[455,746,85,'hold','Freno de vagonetas',1]],pads:[[30,48],[182,50],[341,46],[478,44],[90,207],[204,208],[337,213],[448,218],[102,404],[224,406],[354,404],[468,418],[78,594],[216,591],[350,593],[480,598],[30,751],[166,762],[322,718],[346,822],[545,637]]},
 {name:'Bosque de las Antenas',tag:'BOSQUE · PUENTE CRUZADO',biome:0,feature:'antenna',theme:['#4b9178','#203e50','#a4af67','#3c8b8d','#b7d698'],desc:'Las columnas se cruzan en la pasarela de antenas y vuelven a separarse. Cubre las dos desde el cruce o reparte la segunda línea entre los dos desvíos; los Escuderos llegan por ambos.',entrances:['Senda del pinar','Corredor de antenas'],routes:[[[-130,147],[-12,147],[124,237],[239,367],[405,516],[430,669],[359,773],[239,874]],[[610,166],[492,166],[376,235],[239,367],[69,489],[34,582],[80,716],[161,792],[239,874]]],devices:[[420,578,91,'hold','Barrera del pinar',0],[56,571,85,'impact','Descarga de antena',1]],pads:[[56,122],[172,177],[319,177],[470,115],[20,246],[89,321],[355,329],[455,292],[234,265],[233,457],[134,499],[329,509],[497,480],[145,605],[373,429],[344,620],[507,674],[-18,714],[159,724],[263,752],[442,774],[157,853]]},
 {name:'Astillero del Alba',tag:'ASTILLERO · CRUCE DE CARGA',biome:8,feature:'yard',theme:['#6c918e','#334657','#bcbe95','#668d9d','#e6c8a4'],desc:'Dos muelles laterales cruzan la dársena. Cubre la rampa norte desde su entrada o coloca una batería central para disparar en dos tramos. Las grúas comparten una carga.',entrances:['Muelle oeste','Rampa norte','Dársena este'],routes:[[[-130,164],[-12,164],[97,233],[152,339],[125,444],[39,509],[39,632],[127,732],[239,876]],[[241,-20],[241,152],[330,263],[331,361],[215,473],[217,601],[261,709],[239,876]],[[610,252],[496,252],[432,333],[470,455],[452,546],[340,568],[369,692],[338,778],[239,876]]],devices:[[13,582,101,'impact','Grúa oeste',0],[480,530,108,'impact','Grúa este',2]],pads:[[25,108],[136,170],[305,113],[481,163],[17,267],[74,367],[230,303],[453,369],[171,413],[299,459],[105,556],[287,550],[-22,690],[454,653],[184,760],[291,773],[212,839]]},
 {name:'Ciudadela del Eclipse',tag:'CIUDADELA · ANILLO DE ASEDIO',biome:4,feature:'citadel',theme:['#74718f','#29263e','#a49baa','#755c85','#e5b5a1'],desc:'Las dos puertas llegan al anillo exterior. Defiende la entrada de los Colosos o concentra el fuego en la plaza, donde las dos columnas giran antes del bastión.',entrances:['Barbacana oeste','Pórtico oriental'],routes:[[[69,-20],[69,134],[-8,224],[-8,381],[73,495],[169,543],[167,628],[87,714],[121,822],[239,879]],[[402,-20],[402,137],[491,233],[491,374],[424,492],[307,535],[311,616],[392,701],[359,804],[239,879]]],devices:[[75,488,108,'hold','Portón occidental',0],[401,515,106,'impact','Ariete defensivo',1]],pads:[[121,82],[345,82],[-57,166],[23,318],[75,250],[411,278],[541,203],[535,334],[114,394],[370,393],[56,575],[219,489],[300,425],[231,599],[406,606],[38,707],[154,722],[328,736],[231,811]],rampage:true},
];
export const EXPANSION_BOARDS=defs.map((b,i)=>({...b,height:910,left:-130,width:740,seed:1201+i*173,sectorY:440,sectors:['Entradas','Defensas','Bastión'],baseX:239,cap:9+(i%3),tips:[0,2],
 routes:b.routes.map(r=>[...r,[239,937]]),device:b.devices.map(([x,y,r,kind,name,lane])=>({x,y,r,kind,name,lane}))}));
export const expansionIndex=map=>EXPANSION_IDS.indexOf(map);
const P=[
 ['Vanguardia','Comprueba las entradas activas antes de gastar.',[0,0,1,0,0,1,0,0,1,0]],
 ['Motor y señuelo','La avanzadilla ligera distrae mientras llega la segunda columna.',[0,1,1,7,0,1,1,0,7,0]],
 ['Ráfaga de acero','Apunta a la coraza. Deja que la infantería se agrupe para el Mortero.',[2,0,2,0,0,2,0,4,2,0]],
 ['Alarmas en el aire','Guarda una defensa antiaérea en la entrada marcada.',[5,0,5,0,1,5,0,5,2,0]],
 ['Pantalla de escudos','Rompe al Escudero antes de que su columna alcance la última curva.',[6,0,0,0,2,0,1,6,0,0]],
 ['Cambio de guardia','La presión cambia de lado entre convoyes. No agotes la baliza en el primero.',[7,1,0,1,2,0,4,7,1,0]],
 ['Paso pesado','Un Coloso y una escolta dividida. Reserva un poder para el cruce.',[3,0,2,0,6,0,0,2,4,0]],
 ['Última defensa','Las dos primeras columnas no son el final: prepara el bastión para el último convoy.',[2,4,6,0,7,0,5,2,4,0]],
];
// Rotor per map: distinct dominant threats, not the same wave list on a reskin.
const profiles=[[0,4,2,1,5,3,6,4,2,7,3,5,6,7],[0,1,3,5,3,2,4,6,3,7,2,3,6,7],[0,2,1,5,4,2,6,5,1,7,2,4,6,7],[0,4,1,4,5,2,4,6,3,7,4,5,6,7],[0,2,3,5,2,4,6,5,2,7,3,4,6,7],[0,1,2,4,3,6,5,4,6,7,3,2,6,7]];
const field=(index,count,lanes,late,initialGap,types,wave,final)=>{
 const queue=[];for(let k=0;k<count;k++){
  const lane=lanes[k%lanes.length],first=types.map((t,j)=>t===3&&(!final&&k>0||final&&j!==0)?2:t);
  if(final&&(k===0||k===count-1&&index>=4))first[0]=3;
  const units=(wave===1?first.slice(0,8):first).concat(wave>3?k%2?[0,1,0,2]:[0,0,1]:[]);
  // Each late front demands a different response, even for shared basic formations.
  if(wave>=4&&k>0){
   if(index===0&&k%2===0&&units[0]!==3){units[0]=6;units[1]=0;units[2]=0;}
   if(index===1&&lane===1&&k%2===1){units[3]=5;units[6]=5;}
   if(index===2&&k%2===0){units[2]=7;units[5]=7;}
   if(index===3&&k%2===1&&units[0]!==3){units[0]=6;units[2]=0;units[4]=6;}
   if(index===4&&lane===2){units[2]=2;units[4]=2;units[7]=2;}
   if(index===5&&k===2){units[1]=4;units[4]=2;units[7]=4;}
  }
  const gap=k===0?initialGap:3.8+(k===2?1.15:0)+(late?.4:0);
  units.forEach((type,i)=>queue.push([type,i===0?gap:(wave===1?.83:.76)+(type===3?.4:0),lane]));
 }
 return queue;
};
// A second offensive asks the player to read a lead attack, counterattack and reserve.
// The four numbers in each lane plan select terrain, not a random spawn rotation.
const secondOffensive=[
 [['Riego a contracorriente','Los blindados vuelven por el canal oeste; al este, tropas ligeras.',[0,1,0,0,1],2],['Niebla en los semilleros','Cruzan grupos aéreos por el este. No gastes la compuerta hasta que llegue la infantería.',[1,1,0,1,0],3],['Evacuación del vivero','Primero llega la escolta por el este; después blindados por el oeste.',[1,0,1,0,0],6]],
 [['Restos de la marea','Las pasarelas concentran la primera ofensiva. La calzada se usa al final.',[0,2,0,2,1],1],['Ráfaga de sal','Las Avispas llegan por la calzada, con apoyo de tierra desde los extremos.',[1,0,2,1,2],3],['Columna de la calzada','El primer Coloso toma el camino recto. Las pasarelas traen escoltas.',[1,2,0,1,0],6]],
 [['Frente de extracción','Los grupos blindados se acumulan en cobre. Aprovecha las curvas.',[0,0,1,0,1],2],['Rotura de la veta','Las Centellas entran juntas por ónice y se reparten después.',[1,1,0,1,0],5],['Tren de mineral','El convoy pesado entra por ónice. La escolta de cobre tarda más.',[1,0,0,1,0],6]],
 [['Escolta del repetidor','La primera columna con escudo toma el corredor de antenas.',[1,0,1,1,0],4],['Pinar en silencio','Empiezan por el pinar; la segunda columna cambia de senda.',[0,1,0,0,1],5],['Asalto a la torre señal','El convoy pesado y su escolta vienen por el pinar.',[0,0,1,0,1],6]],
 [['Descarga en la dársena','Los dos muelles se alternan. Reserva una de las grúas para la columna blindada.',[2,0,2,0,1],2],['Rampa sin aviso','La rampa norte recibe la primera oleada rápida. Los muelles llegan más tarde.',[1,1,2,0,1],5],['Última carga','El Coloso llega por el muelle oeste, antes del relevo de la rampa norte.',[0,1,2,0,2],6]],
 [['Cerco a la plaza','Grupos ligeros se alternan de puerta. Desde la plaza puedes cubrir ambas curvas.',[0,1,0,1,1],5],['El anillo cede','Dos escoltas con escudo toman la barbacana. El pórtico recibe una incursión.',[0,0,1,0,1],4],['Salida de la guarnición','El Coloso toma el pórtico; la barbacana recibe las siguientes escoltas.',[1,0,0,1,0],6]],
];
export const expansionWaves=EXPANSION_BOARDS.map((b,m)=>{
 const base=profiles[m].filter((_,i)=>i!==9).map((p,w)=>{
  const [label,note,types]=P[p],n=b.routes.length,first=(w+(m===2?1:0))%n;
  const second=n===3?(first+1+(w%2))%n:(first+1)%n;
  const lanePlan=n===3?[first,second,3-first-second,first,second]:[first,second,first,second,first];
  const final=w===profiles[m].length-2;
  const q=field(m,w<2?3:w<5?4:5,lanePlan,w>8,.55,types,w+1,final);
  const extra=w>=3?[' Los Escuderos refuerzan la columna de relevo.',' En la calzada también llegan Avispas.',' Vigila las parejas de Centellas.',' Los convoyes de relevo traen más Escuderos.',' La dársena este recibe blindaje adicional.',' La segunda escolta incluye Élites.'][m]:'';
  return [final?`Última línea: ${b.name}`:label,note+extra+` Orden de llegada: ${[...new Set(q.map(x=>x[2]))].map(l=>b.entrances[l]).join(', ')}.`,q];
 });
 return base;
});
export const expansionNormalWaves=expansionWaves.map((base,m)=>[...base.slice(0,-1),...secondOffensive[m].map(([title,brief,lanes,kind])=>[title,brief,field(-2,5,lanes,true,.55,P[kind][2],10,false)]),base.at(-1)]);
const reserves=[
 [['Limpia el acceso',4,[0]],['Convoy de retaguardia',6,[0]]],
 [['Las cornisas se alternan',0,[1,0,1,0,1]],['Paso de hielo',4,[1,1,0,1,0]]],
 [['Duelo entre atajo y válvula',0,[1,0,1,0,1]],['Regreso a la válvula',4,[0,0,1,0,1]]],
 [['La marea vuelve',0,[2,0,1,2,1]],['Cierre del muelle',4,[2,1,2,0,1]]],
 [['Golpes de prensa',2,[0,0,1,0,1]],['Carga por la vía este',6,[1,0,1,0,1]]],
 [['Segundo relevo',4,[0,0,1,0,1]],['Último andén',2,[1,1,0,1,0]]],
 [['La garganta retumba',1,[1,2,0,1,2]],['Cae otra cornisa',4,[2,0,1,2,0]]],
 [['Pista ocupada',3,[1,0,2,0,2]],['Blindados en los hangares',2,[2,0,2,1,0]]],
 [['Último rompeolas',4,[1,1,0,1,0]],['Contraataque desde la dársena',6,[0,1,0,1,0]]],
];
export const legacyReserveCount=map=>[0,1,2,3].includes(map)?1:2;
export function legacyReserves(map,board){return reserves[map].slice(0,legacyReserveCount(map)).map(([title,kind,lanes])=>{
 const n=map===0?5:6, q=field(-2,n,lanes,true,.55,P[kind][2],7,false);
 if(map===7&&kind===3)q.forEach((u,i)=>{if(u[0]===5&&i%3!==0)u[0]=0;});
 const paths=[...new Set(lanes)].map(i=>board.entrances?.[i]??(i===0?'izquierda':'derecha')).join(', ');
 return [title,`${P[kind][1]} Orden de llegada: ${paths}.`,q];
});}
export function legacySorties(map,board){
 const n=board.routes.length;return [1,4,3,6].map((kind,k)=>{
  const [title,note,types]=P[kind];const first=(k+map)%n;
  const lanes=map===3?(k%2?[2,0,2,1]:[0,1,0,1]):Array.from({length:4},(_,i)=>(first+i)%n);
  const q=field(-1,4,lanes,k>2,.55,types,k+3,false);
  if(map===2&&k===2)q.forEach((u,i)=>{if(u[0]===5&&i%4!==0)u[0]=0;});
  return [`Contraofensiva ${k+1} · ${title}`,note,q];
 });
}
