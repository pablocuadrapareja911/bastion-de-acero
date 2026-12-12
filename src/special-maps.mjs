// Compact, authored circuits. Each variant has a different route diagram,
// resource budget and win condition; none is a skin of a campaign board.
export const HUNT_MAP=19, RESERVE_MAP=20, BLOCKADE_MAP=21, COMBO_MAP=22, BEACONS_MAP=23;
const p=(lane,gap,spacing,types)=>types.map((type,i)=>[type,i===0?gap:spacing,lane]);
const route=(...points)=>points;
const board=(name,biome,theme,seed,entrances,routes,pads,terrain,extra={})=>({name,biome,theme,seed,entrances,routes,pads,terrain,tips:[],device:[],cap:7,height:708,baseX:239,...extra});
const pattern={hunt:560,reserve:285,blockade:0,combo:8,beacons:4};
export const EXTRA_OBJECTIVES=[
 {id:'hunt',map:HUNT_MAP,title:'El Coloso de Obsidiana',tag:'INTERCEPCIÓN · BARRERA ROJA',action:'Interceptar al Coloso',objective:'Derriba al Coloso antes de que cruce la barrera roja.',brief:'Viene por la caldera. Concentra el fuego en su ruta; no hace falta eliminar a toda la escolta.',short:'Detén al Coloso',budget:480,hp:14,energy:60,preplaced:[[2,2]],goal:1,
  board:board('Caldera de Obsidiana',6,['#845150','#43353d','#c78368','#d77854','#ad6560'],1894,['Anillo de la caldera','Grieta sur'],[
   route([218,-23],[218,55],[356,105],[417,193],[388,281],[302,321],[193,314],[121,237],[152,151],[246,145],[307,201],[283,260],[184,351],[158,455],[240,522],[239,734]),
   route([505,396],[434,407],[392,489],[294,514],[240,564],[239,734])],[[163,77],[296,55],[368,146],[336,238],[203,236],[79,191],[107,362],[226,427],[362,423],[278,599]],'caldera',{rampage:true}),
  wave:['La marcha del Coloso','Derríbalo antes de la barrera roja. Si la rebasa, pierdes.',[...p(0,.36,.43,[0,0,1]),...p(0,.61,.61,[3]),...p(0,.7,.62,[2,0,0,7]),...p(1,1.2,.62,[0,1,1,2,0]),...p(0,2,.62,[0,2,7,0,0]),...p(1,3,.74,[1,0,0,5,0,7])]],value:pattern.hunt },
 {id:'reserve',map:RESERVE_MAP,title:'La caja de la Fundición',tag:'ECONOMÍA · COMPRA LO JUSTO',action:'Guardar la reserva',objective:'Rechaza el ataque y termina con al menos 285 suministros.',brief:'Puedes invertir y recuperar parte con cada baja. Si gastas de más, tendrás que vender algo antes de que acabe el combate.',short:'Conserva la reserva',budget:370,hp:12,energy:32,preplaced:[[0,0],[6,2]],goal:pattern.reserve,
  board:board('Fundición de los Tres Carriles',4,['#92735d','#5c3f31','#d1a66f','#cb8d55','#aa7760'],1754,['Vagoneta oeste','Transportador central','Vagoneta este'],[
   route([93,-22],[93,152],[170,172],[170,429],[85,447],[85,556],[239,618],[239,735]),
   route([237,-22],[237,125],[244,166],[244,501],[208,546],[239,618],[239,735]),
   route([386,-22],[386,218],[317,238],[317,402],[404,424],[404,553],[239,618],[239,735])],[[143,104],[279,95],[329,166],[195,278],[284,292],[363,339],[134,514],[343,538],[273,564],[172,652]],'foundry'),
  wave:['Tres carriles, una caja','Rechaza el ataque sin bajar de 285 suministros al final.',[...p(1,.4,.58,[0,1,0,0,0]),...p(0,.9,.58,[0,0,0,1]),...p(2,1.1,.68,[0,1,0,0,2,0]),...p(1,1.4,.62,[2,0,0,1]),...p(0,1.4,.72,[2,0,7,0,0]),...p(2,1.7,.48,[7,0,0,1,0]),...p(1,2,.72,[2,2,0,0,7])]],value:pattern.reserve },
 {id:'blockade',map:BLOCKADE_MAP,title:'Cerrojo de Sal',tag:'BLOQUEO · CERO FUGAS',action:'Sellar las puertas',objective:'Termina el asalto sin dejar pasar a ningún enemigo.',brief:'Vigila los tres brazos de la salina. Con uno solo que se cuele, pierdes aunque el bastión siga en pie.',short:'Cero enemigos colados',budget:600,hp:18,energy:56,preplaced:[[4,0]],goal:0,
  board:board('Salina de las Tres Puertas',2,['#c3a87d','#7a796c','#f1db9e','#9bd4cb','#e4c798'],1761,['Borde oeste','Canal sur','Borde este'],[
   route([-18,175],[70,175],[134,230],[134,350],[64,385],[94,523],[227,593],[239,735]),
   route([228,-20],[228,164],[188,224],[244,283],[232,371],[275,456],[222,508],[227,593],[239,735]),
   route([505,207],[413,207],[352,269],[352,340],[417,400],[390,517],[304,553],[227,593],[239,735])],[[94,120],[172,154],[302,213],[386,164],[192,335],[315,385],[118,444],[183,533],[338,474],[270,539],[298,632]],'salt'),
  wave:['Tres puertas, ninguna fuga','Un solo enemigo en la salida rompe el cerrojo.',[...p(0,.42,.58,[0,0,1,0]),...p(1,.6,.56,[0,0,0,0,0]),...p(2,.85,.64,[1,1,5,0]),...p(0,1.5,.68,[2,0,0,7]),...p(2,1.7,.61,[2,0,0,5,0]),...p(1,1.3,.52,[7,2,0,0]),...p(2,2.1,.7,[1,7,0,0])]],value:pattern.blockade },
 {id:'combo',map:COMBO_MAP,title:'Tormenta de Cristal',tag:'PODERES · PULSO Y COMETA',action:'Desatar la tormenta',objective:'Elimina a ocho enemigos congelados por Pulso usando Cometa.',brief:'Agrupa enemigos en las curvas. Lanza Pulso y luego Cometa sobre el mismo grupo. Si los derriban tus torres, no cuentan.',short:'Bajas con Pulso + Cometa',budget:245,hp:20,energy:100,preplaced:[[7,2]],goal:pattern.combo,
  board:board('El Ojo de Cristal',1,['#869baf','#50657d','#b6d8db','#a8c7ec','#c0c2cb'],1804,['Espiral de cristal','Borde exterior'],[
   route([31,-22],[67,108],[162,142],[337,134],[415,211],[368,359],[230,405],[139,352],[164,266],[248,243],[278,301],[240,439],[217,597],[239,735]),
   route([492,84],[413,89],[366,140],[415,211],[368,359],[230,405],[139,352],[164,266],[248,243],[278,301],[240,439],[217,597],[239,735])],[[97,64],[238,91],[391,147],[399,290],[308,244],[94,273],[115,451],[287,532],[162,580],[306,648]],'crystal'),
  wave:['En el ojo de la tormenta','Agrupa enemigos y usa Pulso, seguido de Cometa.',[...p(0,.3,.32,[0,0,0,0,0,0,0,0]),...p(1,2.2,.37,[0,0,0,0,0,0,0]),...p(0,3.5,.36,[0,0,0,0,0,0,0,0]),...p(1,5.3,.46,[2,0,0,0,0,0,0]),...p(0,6.5,.57,[0,0,7,0,0,0,2]),...p(1,8,.74,[5,0,0,0,2])]],value:pattern.combo },
 {id:'beacons',map:BEACONS_MAP,title:'Las luces del Pantano',tag:'CONTROL · DOS CÍRCULOS',action:'Encender las balizas',objective:'Enciende las dos balizas: consigue cuatro bajas dentro de cada círculo.',brief:'Importa dónde caen. Coloca defensas que alcancen los círculos y usa Pulso para frenar dentro a los enemigos.',short:'Enciende las dos balizas',budget:305,hp:15,energy:56,preplaced:[[2,1]],goal:pattern.beacons,
  board:board('Pantano de las Luciérnagas',0,['#687b4c','#344841','#9da56f','#537f77','#a79a67'],1789,['Pasarela entre juncos','Islote de turba'],[
   route([111,-22],[111,117],[177,177],[278,176],[335,229],[275,285],[135,263],[86,334],[131,410],[226,386],[290,446],[247,518],[152,533],[165,598],[239,625],[239,734]),
   route([502,206],[401,216],[359,303],[289,315],[230,387],[290,446],[247,518],[152,533],[165,598],[239,625],[239,734])],[[66,131],[161,108],[240,235],[362,260],[101,248],[193,328],[337,412],[167,451],[212,564],[288,583],[287,656]],'marsh'),
  wave:['Dos círculos de luz','Solo cuentan las bajas dentro del círculo de cada baliza.',[...p(0,.45,.62,[0,0,1,0,0,0,0]),...p(1,1,.52,[0,0,0,0,1,0]),...p(0,1.45,.7,[2,0,0,1,0,0,0]),...p(1,1.2,.64,[0,0,1,0,2,0,0]),...p(0,1.75,.75,[1,0,7,0,0,2]),...p(1,1.77,.63,[0,2,0,5,0,0])]],value:pattern.beacons },
];
export const extraObjective=map=>EXTRA_OBJECTIVES.find(m=>m.map===map);
export const BEACON_ZONES=Object.freeze([{x:224,y:197,r:72},{x:273,y:459,r:77}]);
