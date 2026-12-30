import {OBJECTIVE_MAPS,objectiveWaves,objectiveSetup,initialObjective,updateObjective,objectiveKill} from './special-missions.mjs';
import {EXPANSION_BOARDS,expansionIndex,expansionWaves,expansionNormalWaves,legacyReserveCount,legacyReserves,legacySorties} from './long-campaign.mjs';
import {separateCampaignLanes} from './lane-layout.mjs';
import {campaignExtensions} from './campaign-extensions.mjs';
import {logisticsTrial,scoutPace,waveEarnings} from './logistics.mjs';
import {assaultWave,frontReinforcements,isAssault,ESCUDERO,CENTELLA,escortProtection} from './assault.mjs';
import {FORK_MAP,FORK,FORK_ROUTES,FORK_NAMES} from './fork.mjs';
import {CONVOY_BOARD,CONVOY_MAP,CONVOY_WAVES,CONVOY_PREPLACED,CONVOY_START_CASH,CONVOY_HP,CONVOY_TRUCK_HP,CONVOY_TRUCK_SPEED,CONVOY_ATTACK_RADIUS,CONVOY_TRUCK_DPS,CONVOY_MAX_BOARDERS} from './convoy.mjs';
import {HEROES,HERO_XP,heroSpec,TOWER_LINES} from './field.mjs';
import {chooseTransmission,compositionWithStory,transmissionFor} from './story.mjs';
import {widenMaps,WIDE_LEFT,WIDE_WIDTH} from './wide-maps.mjs';
import {metaFlags} from './upgrades.mjs';
export const W=480,H=708;
const originalMaps=[
 {name:'Puente Verde',tag:'VALLE · PUENTE',desc:'Las curvas del valle dejan disparar dos veces al mismo grupo. Guarda el puente levadizo para los que lleguen al tramo final.',seed:19,theme:['#8ab84c','#52772f','#c6d276','#6aaabc','#dbb476'],routes:[[[136,-22],[136,93],[343,128],[343,272],[134,312],[134,418],[239,457],[239,573]]],pads:[[77,100],[216,61],[397,172],[269,202],[74,263],[212,357],[71,403],[335,332],[190,504],[310,472]],river:[[-30,275],[130,240],[260,264],[385,228],[510,235]]},
 {name:'Paso Helado',tag:'NIEVE · DOS SENDAS',desc:'Las dos sendas se juntan pronto. Refuerza una entrada o cubre ambas desde la unión.',seed:42,theme:['#c7e0dc','#789fa9','#f3f7df','#86b7ce','#b4a698'],routes:[[[75,-22],[75,129],[214,171],[214,346],[330,374],[329,449],[240,474],[240,573]],[[390,-22],[390,123],[214,171],[214,346],[330,374],[329,449],[240,474],[240,573]]],pads:[[139,73],[321,69],[50,207],[137,231],[282,215],[356,184],[135,358],[255,413],[402,409],[173,489]],river:null},
 {name:'Oasis Bronce',tag:'ARENA · SERPENTINA',desc:'Los exploradores del atajo pueden adelantar a toda la serpentina. Cubre la derecha o defiende la unión.',seed:87,theme:['#dfad64','#a36c44','#f8cc81','#71ac9e','#bb8757'],routes:[[[346,-20],[346,86],[157,127],[127,246],[311,282],[314,411],[239,462],[239,570]],[[446,-20],[446,114],[454,270],[432,424],[358,461],[239,462],[239,570]]],pads:[[277,62],[400,120],[103,139],[216,192],[79,269],[224,328],[371,359],[148,321],[377,498],[288,513]],river:null},
 {name:'Dique Marea',tag:'COSTA · COMPUERTA',desc:'Los flancos desembocan en el muelle. Cuando baja la marea se abre un tercer camino, directo al bastión.',seed:204,theme:['#77a6ac','#4d7180','#bfd4aa','#649aa7','#afaa91'],routes:[[[72,-20],[72,149],[145,224],[145,351],[239,422],[239,573]],[[408,-20],[408,149],[335,224],[335,351],[239,422],[239,573]],[[240,-20],[240,573]]],pads:[[144,90],[337,90],[69,224],[411,224],[194,182],[286,182],[197,290],[283,290],[140,434],[339,434]],river:[[-20,127],[102,139],[230,126],[379,134],[500,119]],gateLane:2,tips:[2,6],entrances:['Dique oeste','Dique este','Compuerta']},
 {name:'Fundición Roja',tag:'FACTORÍA · VÍAS',desc:'Dos carriles separados hasta el patio final. El Coloso final acelera al perder media vida.',seed:324,theme:['#a48782','#765163','#d9b395','#a87583','#aa7e74'],routes:[[[96,-20],[96,135],[63,181],[63,377],[138,446],[239,483],[239,573]],[[373,-20],[373,173],[414,225],[414,374],[339,445],[239,483],[239,573]]],pads:[[165,96],[302,96],[135,186],[341,202],[135,283],[341,298],[126,366],[349,382],[200,420],[273,395]],river:null,rampage:true,tips:[2,3],entrances:['Vía oeste','Vía este']}

];
// Each existing board keeps its entry lanes, adds a different final sector and two new posts.
const sectors=[
 {junction:[239,457],road:[[116,520],[132,598],[239,652]],pads:[[67,535],[204,580]],device:{name:'Puente levadizo',x:125,y:548,r:88,kind:'hold'}},
 {junction:[240,474],road:[[352,521],[336,607],[239,652]],pads:[[282,543],[397,583]],device:{name:'Barrera de hielo',x:339,y:553,r:88,kind:'hold'}},
 {junction:[239,462],road:[[105,503],[160,594],[239,652]],pads:[[60,533],[236,580]],device:{name:'Válvula del oasis',x:122,y:537,r:94,kind:'hold'}},
 {junction:[239,422],road:[[240,500],[344,548],[325,605],[239,652]],pads:[[183,546],[270,599]],device:{name:'Esclusa del muelle',x:314,y:535,r:92,kind:'hold'}},
 {junction:[239,483],road:[[157,524],[160,590],[239,652]],pads:[[86,553],[237,569]],device:{name:'Prensa de la nave',x:159,y:551,r:80,kind:'impact'}},
];
const extended=originalMaps.map((map,i)=>{
 const sector=sectors[i];
 return {...map,routes:map.routes.map((path,lane)=>[
  ...path.slice(0,-1),...(i===3&&lane===2?[sector.junction]:[]),...sector.road,[239,H+27]
 ]),pads:[...map.pads,...sector.pads],device:[sector.device]};
});
const RELAY_PROFILE='delta-classic-relay';
function freezeBoard(value){if(value&&typeof value==='object'){Object.values(value).forEach(freezeBoard);Object.freeze(value);}return value;}
const RELAY_BOARD=freezeBoard({name:'Estación Delta',tag:'DELTA · DOS ANDENES',desc:'Dos vías y dos barreras. Solo puedes cerrar una por oleada: elige el lado que necesita tiempo.',seed:417,theme:['#88a592','#456e66','#c7cda7','#68a0a3','#a5a68c'],entrances:['Andén oeste','Andén este'],tips:[0,1],river:[[-22,272],[110,288],[365,275],[502,285]],routes:[[[84,-20],[84,168],[142,216],[142,380],[99,435],[116,530],[239,622],[239,H+27]],[[397,-20],[397,160],[336,219],[336,355],[407,440],[365,547],[239,622],[239,H+27]]],pads:[[149,112],[331,112],[74,222],[408,220],[202,302],[279,302],[177,426],[323,421],[60,483],[420,496],[178,596],[318,593]],device:[{name:'Barrera oeste',x:143,y:329,r:91,kind:'hold'},{name:'Barrera este',x:336,y:324,r:91,kind:'hold'}]});
const largeSectors={
 5:{height:925,sectors:['Andenes','Barreras','Bastión'],sectorY:327,pads:[[67,687],[197,721],[414,710],[303,863]],tails:[[[134,671],[134,752],[181,805],[239,858],[239,952]],[[344,672],[344,750],[298,805],[239,858],[239,952]]],lateSplit:true,sign:[239,690,'← OESTE · ESTE →'],keepHeroOpening:true,desc:'Dos vías y dos barreras. Tras el cruce, las vías se abren de nuevo. Solo puedes cerrar una barrera por oleada.'},
 6:{height:940,sectors:['Cornisas','Garganta','Bastión'],sectorY:452,pads:[[49,729],[290,729],[417,744],[160,873]],tails:[[[126,690],[126,762],[188,832],[239,871],[239,967]],[[239,740],[239,871],[239,967]],[[354,690],[354,768],[292,831],[239,871],[239,967]]],lateSplit:true,signs:[[184,725,"← OESTE"],[304,704,"ESTE →"]],keepHeroOpening:true,desc:'Las tres sendas se juntan en la garganta y se abren más abajo. Usa el derrumbe cuando se agrupen, o defiende el centro, que llega antes al bastión.'},
 7:{height:910,sectors:['Hangares','Pista','Bastión'],sectorY:423,pads:[[299,44],[84,699],[182,725],[393,737]],tails:[[[139,676],[139,751],[192,812],[239,856],[239,937]],[[239,856],[239,937]],[[343,678],[343,750],[293,812],[239,856],[239,937]]],lateSplit:true,keepHeroOpening:true,desc:'La pista central es la más rápida. Defiende las entradas o cubre los rodeos laterales. La barricada de pista solo frena a las tropas de tierra.'},
 8:{height:925,sectors:['Dársenas','Rompeolas','Faro'],sectorY:358,pads:[[101,518],[60,715],[382,739],[287,876]],tails:[[[125,673],[125,753],[170,806],[239,858],[239,952]],[[296,663],[325,721],[325,785],[239,858],[239,952]]],keepHeroOpening:true,desc:'El convoy de poniente tarda en llegar; el rompeolas es más rápido. Puedes defender cada ruta hasta el faro. Los dos mecanismos comparten una carga por oleada.'},
 1:{height:930,sectors:['Cornisas','Barrera','Bastión'],sectorY:553,pads:[[67,729],[221,735],[410,743],[309,875]],tails:[[[126,697],[126,773],[186,830],[239,866],[239,957]],[[348,692],[348,765],[296,821],[239,866],[239,957]]],lateSplit:true,sign:[239,699,'← OESTE · ESTE →'],keepHeroOpening:true,desc:'Las sendas se juntan arriba y se separan tras la barrera. Defiende la unión o reparte las torres entre las dos sendas.'},
 2:{height:935,sectors:['Dunas','Válvula','Bastión'],sectorY:537,pads:[[474,529],[61,737],[293,756],[308,881]],tails:[[[132,695],[132,782],[178,827],[239,880],[239,962]],[[309,690],[360,734],[360,784],[306,825],[239,880],[239,962]]],signs:[[133,640,'VÁLVULA'],[562,650,'ATAJO']],keepHeroOpening:true,desc:'La serpentina pasa por la válvula: frena allí a los grupos. El atajo derecho la esquiva y llega antes. Las dos rutas solo se juntan a las puertas del bastión.'},
 4:{height:925,sectors:['Vías','Prensa','Bastión'],sectorY:551,pads:[[44,472],[432,479],[240,719],[320,832]],tail:[[330,698],[330,756],[267,806],[239,853],[239,952]],keepHeroOpening:true,desc:'Defiende cada vía por separado o cubre el tramo que comparten hacia el bastión. El Coloso final acelera al perder media vida.'},
 0:{height:920,sectors:['Molino','Puente','Bastión'],sectorY:548,pads:[[378,716],[228,717],[104,797],[306,859]],tail:[[304,688],[304,737],[183,790],[183,831],[239,864],[239,947]],desc:'Defiende el molino o reserva puestos para las curvas después del puente. El puente levadizo frena a los grupos que todavía estén a su alcance.'},
 3:{height:900,sectors:['Diques','Esclusa','Muelle'],sectorY:535,pads:[[208,47],[84,723],[286,711],[315,820]],tail:[[184,690],[184,757],[239,832],[239,927]],desc:'Cuando llega un ataque por la compuerta central, puedes interceptarlo arriba o reforzar el muelle, donde se juntan las tres rutas. La esclusa solo frena tropas; no abre ni cierra la compuerta.'},
};
function expandBoard(m,i){
 const extra=largeSectors[i];if(!extra)return m;
 const {pads,tail,tails,keepHeroOpening,...labels}=extra;
 // Oasis's dry service road bypasses the valve. It joins the west route only at the gate.
 const roads=m.routes.map((road,lane)=>i===2&&lane===1
  ?[...road.slice(0,4),[431,505],[382,573],[499,628],[449,675],...tails[lane]]
  :[...road.slice(0,-1),...(tails?.[lane]??tail)]);
 return {...m,...labels,...(keepHeroOpening?{heroOpeningRoute:m.routes[0]}:{}),pads:[...m.pads,...pads],routes:roads};
}
// Puente Verde's wide layout is authored in world units, not stretched from the old canvas.
const PUENTE_WIDE={
 width:720,height:820,
 desc:'El camino recorre las dos orillas. Clava la defensa en el cruce del molino o espera a la última curva. El puente levadizo frena a los grupos que estén a su alcance.',
 routes:[[[154,-22],[154,82],[601,116],[601,245],[114,326],[114,442],[224,489],[476,529],[568,600],[568,646],[360,740],[360,847]]],
 pads:[[80,96],[287,54],[655,156],[532,169],[188,365],[437,327],[54,399],[550,303],[253,420],[314,243],[48,531],[249,552],[631,598],[490,621],[461,741],[290,766]],
 river:[[-30,237],[123,205],[283,221],[417,194],[601,211],[750,218]],
 crossing:[601,211],mill:[656,252],baseX:360,device:[{name:'Puente levadizo',x:601,y:211,r:88,kind:'hold'}],
};
const originalBoards=[...extended,
 RELAY_BOARD,
 {name:'Cañón del Eco',tag:'CAÑÓN · TRES SENDAS',desc:'Tres sendas llegan desde la sierra. Abre el derrumbe solo cuando la columna esté agrupada en la garganta.',seed:512,theme:['#bd8a62','#82544d','#ddae7b','#b88265','#af886e'],entrances:['Cornisa oeste','Garganta','Cornisa este'],tips:[0,1,2],river:null,routes:[[[70,-20],[70,185],[137,249],[116,357],[173,408],[239,477],[239,634],[239,H+27]],[[240,-20],[240,96],[294,152],[244,256],[214,342],[239,477],[239,634],[239,H+27]],[[407,-20],[407,200],[357,267],[394,350],[322,431],[239,477],[239,634],[239,H+27]]],pads:[[126,137],[203,132],[347,142],[71,274],[288,242],[418,277],[162,330],[316,359],[99,447],[366,480],[166,553],[318,590]],device:[{name:'Derrumbe',x:239,y:452,r:104,kind:'impact'}]},
 {name:'Aeródromo Alba',tag:'ALBA · TRES ACCESOS',desc:'La pista central es corta y recta. Los caminos laterales tardan más en llegar. La pista central exige una defensa que pueda reaccionar pronto.',seed:638,theme:['#8c9a73','#4f645a','#c6ca99','#7daab0','#a5a185'],entrances:['Hangar oeste','Pista central','Hangar este'],tips:[2,3,4],river:null,routes:[[[70,-20],[70,195],[178,248],[107,339],[101,499],[239,625],[239,H+27]],[[240,-20],[240,553],[239,625],[239,H+27]],[[409,-20],[409,210],[344,285],[407,399],[365,485],[239,625],[239,H+27]]],pads:[[129,86],[344,103],[57,259],[187,140],[293,202],[400,305],[177,352],[300,346],[129,450],[334,458],[159,588],[310,603]],device:[{name:'Barricada de pista',x:240,y:423,r:93,kind:'hold'}]},
 {name:'Faro de Sal',tag:'FARO · DOS DÁRSENAS',desc:'El convoy exterior tarda en llegar; los rápidos entran por el rompeolas. Tus dos mecanismos comparten carga.',seed:764,theme:['#799b9f','#3d6373','#b6c5ac','#66acbd','#b7b38e'],entrances:['Dársena oeste','Rompeolas este'],tips:[1,2,7],river:[[-36,328],[72,317],[170,285],[299,274],[511,282]],routes:[[[83,-20],[83,113],[154,153],[155,285],[88,391],[137,488],[236,525],[239,627],[239,H+27]],[[395,-20],[395,121],[319,162],[316,397],[268,441],[236,525],[239,627],[239,H+27]]],pads:[[65,177],[147,69],[327,85],[229,181],[87,273],[379,218],[204,309],[374,369],[55,455],[179,436],[302,508],[161,582]],device:[{name:'Compuerta de sal',x:151,y:358,r:103,kind:'hold'},{name:'Carga del rompeolas',x:321,y:278,r:90,kind:'impact'}]},
 FORK,
].map((m,i)=>i===0?{...expandBoard(m,i),...PUENTE_WIDE}:expandBoard(m,i));

const legacyBoards=[...widenMaps(originalBoards),...EXPANSION_BOARDS];
export const MAPS=[...widenMaps(originalBoards.map(separateCampaignLanes)),...EXPANSION_BOARDS,CONVOY_BOARD,...OBJECTIVE_MAPS];
export const boardLeft=run=>typeof run!=='number'&&run.boardProfile===RELAY_PROFILE?WIDE_LEFT:(boardFor(run)?.left??0);
export const boardFor=run=>typeof run==='number'?MAPS[run]:run.boardProfile===RELAY_PROFILE&&run.map===RELAY_MAP?RELAY_BOARD:run.contract||run.special?legacyBoards[run.map]:MAPS[run.map];
export const boardHeight=run=>boardFor(run)?.height??H;
export const boardWidth=run=>typeof run!=='number'&&run.boardProfile===RELAY_PROFILE?WIDE_WIDTH:(boardFor(run)?.width??W);
export const mapPaths=s=>{
 const {routes}=boardFor(s);
 return s.map===FORK_MAP?[routes[0],FORK_ROUTES[s.fork??0],routes[2]]:routes;
};
export const TOWERS=[
 {name:'Guardia',icon:'guard',role:'Ráfaga contra infantería',price:65,color:'#79d2f1',range:112,damage:10,interval:.40,upgrade:58,branch:['Francotirador','Ráfaga'],detail:['Más alcance y daño a enemigos blindados.','Más disparos por segundo.']},
 {name:'Mortero',icon:'mortar',role:'Onda contra grupos',price:105,color:'#ffc274',range:130,damage:40,interval:1.82,upgrade:84,branch:['Onda amplia','Doble carga'],detail:['Una onda que alcanza a más enemigos.','Mayor daño, especialmente al blindaje.']},
 {name:'Tesla',icon:'tesla',role:'Ralentiza blindados',price:85,color:'#b8a2ff',range:114,damage:22,interval:.9,upgrade:72,branch:['Cadena','Hielo'],detail:['Dos rebotes: dejan los blancos secundarios expuestos al fuego aliado.','Ralentiza más y durante más tiempo.']},
 {name:'Cuartel',icon:'barracks',role:'Tres soldados bloquean la ruta',price:80,color:'#98e8b2',range:120,damage:10,interval:.7,upgrade:72,branch:['Escudos','Bayonetas'],detail:['Cada soldado tiene 115 PV y vuelve en 4 s.','Cada soldado inflige 18 de daño, con 65 PV.']},
 {name:'Ametrallador',icon:'gunner',role:'Grupos ligeros a corta distancia · solo tierra',price:75,color:'#ffe09b',range:83,damage:13,interval:.38,upgrade:60,branch:['Fuego cruzado','Puesto elevado'],detail:['La ráfaga alcanza a un quinto enemigo junto al blanco.','Gana alcance para cubrir otro tramo del camino.']},
 {name:'Bazuca',icon:'rocket',role:'Un disparo fuerte contra coraza · solo tierra',price:110,color:'#ffaa93',range:119,damage:69,interval:2.45,upgrade:80,branch:['Perforante','Cargador rápido'],detail:['Mucho más daño a Blindados y Colosos.','Recarga antes. Hace menos daño por disparo que Perforante.']},
 {name:'Tanque',icon:'allied-tank',role:'Defensa terrestre móvil · cambia de puesto entre oleadas',price:125,color:'#bdf4c1',range:94,damage:23,interval:1.05,upgrade:73,branch:['Motor ligero','Torreta larga'],detail:['Puedes cambiarlo de puesto dos veces por preparación.','Gana alcance; puede moverse una vez por preparación.']},
];
export const CORE_TOWERS=4;
export const GUNNER=4, ROCKET=5, ALLIED_TANK=6;
export const reinforcementsAllowed=s=>!s.relay&&!s.special&&!s.siege&&!s.contract;
// One shared action per wave. Earned mastery upgrades it and opens a prep-only doctrine.
export const DOCTRINES=Object.freeze([
 [{name:'Precisión',range:18,armor:.10,interval:1.15},{name:'Fusilería',interval:.80,damage:.88}],
 [{name:'Fragmentación',splash:16,damage:.85},{name:'Compresión',splash:-10,damage:1.20}],
 [{name:'Aislamiento',range:-12,slow:.12,duration:.30},{name:'Conducción',range:18,damage:1.15,interval:1.15}],
 [],[],[],[],
].map(row=>Object.freeze(row.map(Object.freeze))));
export const EXPOSURE=Object.freeze({amp:.12,duration:2});
// Prototipo privado: aviso de ataque enemigo. Solo Puente Verde, oleada 1.
// El enemigo bloqueado gesticula durante el tramo final de su recarga: el golpe
// llega a la hora de siempre, y congelarlo durante el aviso corta la acometida.
export const ATTACK_WINDUP=.55;
export const attackCue=s=>s.map===0&&s.wave===1&&!s.special&&!s.contract&&!s.siege&&!s.hard&&!s.casual&&!s.practice&&!s.relay;
export const SLOW_LIMIT=.70;
export const FIELD_SPEED=.20;
export const MORTAR_EDGE=.83;
export const MORTAR_CORE=12;
export const CHAIN_RADIUS=57;
export const CHAIN_DAMAGE=.57;
export const MASTERY_DAMAGE=420;
export const hasMastery=t=>(t?.damage??0)>=MASTERY_DAMAGE;
const TACTICS=[
 [{name:'Tiro perforante',kind:'snipe',base:58,veteran:72,color:'#99e4ff'}, {name:'Ráfaga de intercepción',kind:'burst',base:26,veteran:33,color:'#99e4ff'}],
 [{name:'Fuego de barrera',kind:'barrage',base:38,veteran:47,color:'#ffd398'}, {name:'Impacto pesado',kind:'impact',base:77,veteran:96,color:'#ffd398'}],
 [{name:'Red de descargas',kind:'chain',base:24,veteran:30,color:'#d6baff'}, {name:'Campo estático',kind:'hold',base:2.5,veteran:3.1,color:'#d6baff'}],
];
export function tacticSpec(t){
 const data=t?.lvl===2?TACTICS[t.kind]?.[t.branch]:null;if(!data)return null;
 const veteran=hasMastery(t),value=veteran?data.veteran:data.base,seconds=String(value).replace('.',',');
 const detail={snipe:`Prioriza un blindado: ${value} de daño. Si no hay coraza, inflige ${Math.round(value*.55)} a un enemigo.`,burst:`${value} de daño a cada uno de hasta tres enemigos ligeros.`,barrage:`${value} de daño a cada enemigo del grupo más numeroso.`,impact:`${value} de daño a un único blanco. Prioriza Colosos y Blindados.`,chain:`${value} de daño a un blanco y hasta dos enemigos cercanos.`,hold:`Frena un ${Math.round((1-FIELD_SPEED)*100)}% durante ${seconds} s. Élite: ${Math.round((1-slowAgainst(4,FIELD_SPEED,value).speed)*100)}% durante ${String(slowAgainst(4,FIELD_SPEED,value).duration).replace('.',',')} s.`}[data.kind];
 return {...data,value,detail,veteran};
}
export const EN=[
 {name:'Tropa', hp:43,speed:52,gold:4,hurt:1,color:'#ef7550'},
 {name:'Explorador',hp:37,speed:87,gold:5,hurt:1,color:'#ed8050'},
 {name:'Blindado',hp:151,speed:42,gold:10,hurt:2,color:'#ca6a59',armored:true},
 {name:'Coloso',hp:500,speed:36,gold:34,hurt:5,color:'#db554c',armored:true},
 // Veterano rápido y resistente: las ralentizaciones le duran la mitad y le afectan menos; la congelación sigue funcionando.
 {name:'Élite',hp:90,speed:60,gold:12,hurt:1,color:'#f2c14e',resist:.5},
 {name:'Avispa',hp:32,speed:68,gold:6,hurt:1,color:'#ffee8e',flying:true},
 {name:'Escudero',hp:115,speed:43,gold:11,hurt:2,color:'#81dfdf',armored:true},
 {name:'Centella',hp:43,speed:78,gold:7,hurt:1,color:'#ffab7b'},
];
export const isFlying=type=>!!EN[type]?.flying;
export const canHitType=(kind,type)=>!isFlying(type)||kind===0||kind===2;
export const isArmored=type=>!!EN[type]?.armored;
const isLight=type=>type===0||type===1;
export function slowAgainst(type,speed,duration){
 const factor=1-(EN[type]?.resist??0);
 return {speed:1-(1-speed)*factor,duration:duration*factor};
}
// Extra wave pressure in the main campaign, with a gentle first chapter and no
// change to movement speed, routes, economy, challenge modes or existing records.
const isNormalCampaign=s=>!s.relay&&!s.special&&!s.contract&&!s.siege&&!s.hard&&!s.casual&&s.map<FORK_MAP;
const campaignInterlude=s=>isNormalCampaign(s)?(s.wave>=missions[s.map].length&&s.wave<longerCampaign[s.map].length):null;
const authoredWave=s=>isNormalCampaign(s)&&s.wave>missions[s.map].length?missions[s.map].length:s.wave;
export function campaignEnemyPressure(s,type=0){
 if(s.casual||s.hard||s.relay||s.special||s.contract||s.map>=FORK_MAP)return 0;
 const chapter=s.map<=2?0:s.map<=4?1:s.map<=6?2:3;
 const phaseLength=siegePhaseLength(s.map);
 const phaseTwo=s.siege&&s.wave>phaseLength;
 const waveInPhase=s.siege?(s.wave-1)%phaseLength:s.wave-1;
 const gain=[0,2,4,6][chapter]+Math.min(8,waveInPhase*[1,2,2,3][chapter])+(phaseTwo?4:0);
 // Split routes already reduce shared coverage. Do not stack the full
 // stat increase on the three layouts that lost the most overlap.
 const adjustment=[1,5,6].includes(s.map)?(s.siege ? .15 : .35):1;
 // A Coloso already has far more HP and alters the whole fight; damp its bonus.
 return (type===3?Math.min(8,gain*adjustment):gain*adjustment)/100;
}
export function enemyStats(s,type){
 const enemy=EN[type];
 const growth=expansionIndex(s.map)>=0?Math.min(11,s.wave-1)*.067:(isNormalCampaign(s)&&s.wave>=longerCampaign[s.map].length?longerCampaign[s.map].length-5-legacyReserveCount(s.map):isNormalCampaign(s)&&s.wave>=missions[s.map].length+campaignExtensions[s.map].length?missions[s.map].length-1:s.wave-1)*.101;
 const mult=(1+growth)*(1+Math.min(2,s.map)*.035)*(s.hard?(s.map===FORK_MAP?1.10:1.18):s.casual?.8:1);
 const hp=enemy.hp*mult*(s.map===2?.92:s.map===3?.71:s.map===4?.68:s.map>=5?.73:1)*(1+campaignEnemyPressure(s,type));
 const speed=enemy.speed*(s.hard?1.07:s.casual?.91:1);
 return {...enemy,hp,speed,sprint:type===1&&s.wave>=2&&logisticsTrial(s),rampage:!!boardFor(s).rampage&&type===3};
}
const repeat=(type,n,gap)=>Array.from({length:n},()=>[type,gap]);
const wave=(...parts)=>parts.flat();
const patrol=wave([[0,.18]],repeat(0,2,.61),[[0,1.32]],repeat(0,3,.57),[[0,1.28]],repeat(0,2,.53));
const vanguard=['Vanguardia','Tres grupos de tropas. Cubre la primera curva.',patrol];
const scouts=['Ruedas rojas','Exploradores rápidos. Cubre la segunda curva.',wave(repeat(0,5,.38),repeat(1,8,.53))];
const groups=['Columna doble','Grupos cerrados. El Mortero golpea en área.',wave(repeat(0,12,.29),repeat(4,1,.8),repeat(1,6,.39),repeat(0,5,.42))];
const armor=['Chapa gruesa','Abre un blindado. La Tesla ignora la coraza. Los élites resisten la ralentización.',wave([[2,.7]],repeat(0,5,.63),repeat(2,4,1.1),repeat(4,2,.95),repeat(1,7,.55))];
const boss=['Columna final','Un Coloso y escolta. Guarda el Pulso para frenarlo.',wave(repeat(0,5,.41),[[3,1]],repeat(1,12,.30),repeat(4,1,.85),repeat(2,5,.56),repeat(0,7,.26))];
const split=['Entre dos fuegos','Blindados y exploradores por las dos entradas. Los élites cierran el avance.',wave(Array.from({length:7},()=>[[1,.47],[2,.65],[0,.35]]).flat(),repeat(4,3,.7))];
const side=(part,lane)=>part.map(([type,gap])=>[type,gap,lane]);
const plan=(name,text,...groups)=>[name,text,wave(...groups)];
const iceStart=plan('Guardia de frontera','La vanguardia solo entra por la izquierda.',side(patrol,0));
const iceFast=plan('Flanco derecho','Los exploradores entran por la derecha. Refuerza ese lado o la unión.',side(repeat(0,4,.63),1),side(repeat(1,8,.70),1));
const iceMeet=plan('Confluencia','Los grupos llegan de ambos lados. Una defensa cerca de la unión cubre los dos.',Array.from({length:21},(_,i)=>[i%5===2?1:0,i===10?1.05:.35,i%2]));
const desertFast=plan('Eco entre dunas','Los exploradores salen más tarde pero llegan antes por el atajo. La válvula no los alcanza.',side(repeat(0,8,.67),0),side(repeat(1,8,.56),1));
const desertColumns=plan('Caravana partida','Dos grupos compactos por la serpentina. Un élite encabeza la escolta del atajo.',
 side(repeat(0,6,.27),0),[[4,.72,1]],Array.from({length:6},(_,i)=>[[0,i===0?1.05:.28,0],[i<4?0:1,.29,1]]).flat(),side(repeat(1,4,.38),1),[[0,.52,1]]);
const desertArmor=plan('Peso en el atajo','Los blindados abren por el atajo. Pon Tesla o Bazuca a la derecha o reserva defensa en la última curva.',
 [[2,.7,1]],Array.from({length:4},(_,i)=>[[0,.56,0],[2,.72,1]]).flat(),side(repeat(1,7,.41),0),[[0,.36,1],[4,.65,1],[4,.78,0]]);
const desertRush=plan('Incursión al oasis','Siete exploradores tardíos por el atajo. Guarda una defensa junto al bastión o vigila la senda derecha.',side(repeat(1,15,.29),0),side(repeat(2,4,.73),0),side(repeat(1,7,.40),1),side(repeat(4,2,.65),1));
const finale=plan('Última bandera', 'Un Coloso por entrada. Espera a que se junte con su escolta para usar un poder.',[[3,1,0]],side(repeat(1,8,.34),0),side(repeat(2,7,.46),1),[[3,.84,1]],side(repeat(4,3,.5),1),side(repeat(0,14,.19),0),side(repeat(1,8,.36),1));
const desertStart=plan('Senda de arena','Tropas por la serpentina. Vigila el atajo cuando entren los exploradores.',side(vanguard[2],0));
const tideStart=plan('Patrulla del dique','Marea alta: solo llegan tropas por el oeste.',side(repeat(0,10,.62),0));
const tideTurn=plan('Baja la marea','Se abre la compuerta central. Los exploradores no pasan por las defensas de los flancos.',side(repeat(1,10,.48),2),side(repeat(0,6,.34),2),side(repeat(4,2,.7),2));
const tideFlood=plan('Vuelve la marea','El centro se cierra. Llegan dos columnas por los extremos.',Array.from({length:18},(_,i)=>[i%7===1?2:0,.37,i%2]));
const tideFinal=plan('Asalto al muelle','La compuerta vuelve a abrirse. Frena allí al Coloso sin dejar los flancos descubiertos.',[[3,1.8,2]],Array.from({length:21},(_,i)=>[i%7===1?2:i%3===2?1:0,.34,i%3]));
const forgeStart=plan('Fuego en la nave','Tropas juntas por el oeste. Un Mortero puede cubrir la curva; el este aún está vacío.',side(repeat(0,13,.33),0));
const forgeArmor=plan('Vía blindada','Cuatro blindados por el este. Las torres del oeste no alcanzan esa vía.',side(repeat(2,4,.90),1),side(repeat(1,6,.46),1));
const forgeSplit=plan('Turno de noche','Dos grupos separados. Refuerza los dos lados antes de que lleguen al patio.',side(repeat(0,12,.24),0),side(repeat(1,8,.4),1),side(repeat(2,4,.6),0),side(repeat(4,2,.7),1));
const forgeEscort=plan('Descarga de lingotes','Portones abiertos: escolta ligera por una vía, blindados por la otra.',Array.from({length:18},(_,i)=>[i%2===0?1:i%4===3?2:0,.42,i%2]));
const forgeFinal=plan('El Coloso de la forja','Sale por el oeste. A media vida acelera: guarda Pulso para frenarlo.',[[3,.55,0]],side(repeat(1,14,.32),1),side(repeat(2,3,.92),0),side(repeat(4,2,.7),1),side(repeat(0,12,.26),1));
// Stagger the arrivals so an outer defense can thin the first group before the junction fills.
const tideFlank=plan('Baja la marea','Oeste primero, compuerta después. Gana suministros en el dique oeste o espera a los dos grupos en el muelle.',side(repeat(0,6,.34),0),[[1,4.25,2]],side(repeat(1,9,.48),2),side(repeat(4,2,.7),2));
const forgeFlank=plan('Vía blindada','Blindados al este primero, exploradores al oeste después. Frena el blindaje en la vía este o espera a ambos grupos cerca del bastión.',side(repeat(2,4,.90),1),[[1,4.65,0]],side(repeat(1,5,.46),0));
export const entranceNames=map=>MAPS[map].entrances??[['Puente'],['Izquierda','Derecha'],['Serpentina','Atajo derecho']][map];
export const gateOpen=s=>boardFor(s).gateLane!=null&&forecast(s)[boardFor(s).gateLane].some(Boolean);
export const stageGoal=s=>contractFor(s)?.goal??operation(s)?.goal??(s.map===3?'Sin fugas por la compuerta':s.map===4?'Usar Pulso con el Coloso a media vida':'Sin fugas');
const delta=[
 plan('Andén ocupado','Llega una columna por el oeste. Prueba la barrera cuando la alcancen.',side(repeat(0,12,.53),0)),
 plan('Vía de servicio','Los exploradores entran antes que los blindados por el este. Los élites cierran el convoy.',side(repeat(1,10,.52),1),side(repeat(2,4,.90),1),side(repeat(4,2,.95),1)),
 plan('Doble parada','Cada andén recibe una columna. Decide qué barrera te conviene.',Array.from({length:22},(_,i)=>[i%6===1?2:i%3===0?1:0,.36,i%2])),
 plan('Último tren','Los exploradores del oeste coinciden con el tren blindado del este. Gasta la única barrera donde más te falte defensa.',
  [[3,.72,1]],Array.from({length:6},()=>[[1,.34,0],[2,.67,1]]).flat(),side(repeat(1,8,.45),0)),
];
const echo=[
 plan('Cornisas','Dos grupos bajan por las cornisas. La garganta central queda libre: refuerza las cornisas o espera en la puerta.',Array.from({length:14},(_,i)=>[0,.56,i%2?0:2])),
 plan('Bajada veloz','Los primeros exploradores llegan por el centro. Golpea cuando entren en el círculo.',side(repeat(1,11,.48),1),side(repeat(0,9,.40),2)),
 plan('Tres columnas','Llegan tropas por las tres sendas. Usa el derrumbe en el centro o espera a que las columnas se junten en la puerta.',Array.from({length:25},(_,i)=>[i%5===3?2:i%2===0?1:0,.32,i%3])),
 plan('Eco final','El Coloso avanza por el centro. Puedes reservar el derrumbe para su escolta.',[[3,1.16,1]],side(repeat(4,2,.5),0),Array.from({length:27},(_,i)=>[i%7===2?2:i%3===1?1:0,.33,i%3])),
];
const airfield=[
 plan('Ronda de hangares','Tropas del oeste y exploradores del este. La pista aún está despejada.',side(repeat(0,9,.52),0),side(repeat(1,5,.60),2)),
 plan('Pista abierta','Exploradores por el centro. La barricada solo frena a los de tierra. Consulta el pronóstico antes de desplegar.',side(repeat(1,12,.46),1),side(repeat(0,6,.34),0)),
 plan('Fuego de flanco','Los blindados van por el este y las tropas por el oeste. Refuerza fuera de la pista.',Array.from({length:25},(_,i)=>[i%3===1?2:0,.33,i%3===1?2:0])),
 plan('Escolta de taller','Élites y blindados por el centro. Usa las órdenes de tiro para separar blancos.',Array.from({length:21},(_,i)=>[i%7===0?4:i%3===1?2:0,.46,i%5===3?2:1])),
 plan('Salida de emergencia','El Coloso va directo por la pista mientras llegan exploradores por los hangares.',[[3,.65,1]],Array.from({length:34},(_,i)=>[i%6===2?2:i%7===0?4:1,.29,i%6===2?1:i%2?0:2])),
];
const lighthouse=[
 plan('Primera sirena','Dos grupos ligeros rodean la dársena oeste. Intenta cubrir dos tramos del mismo camino.',side(repeat(0,8,.52),0),side(repeat(0,7,.43),0)),
 plan('Atajo de espigón','Los rápidos entran por el rompeolas. El rodeo del oeste solo trae un señuelo.',side(repeat(0,5,.43),0),side(repeat(1,12,.46),1)),
 plan('Buques gemelos','Blindados por ambas dársenas. Guarda la carga para el lado más débil.',Array.from({length:24},(_,i)=>[i%3===1?2:i%5===0?4:0,.39,i%2])),
 plan('Peligro a babor','El primer Coloso toma el camino largo. Una escolta rápida amenaza el otro lado.',[[3,.55,0]],side(repeat(1,13,.33),1),side(repeat(4,4,.85),0),side(repeat(2,4,.62),1)),
 plan('Última luz','Dos Colosos llegan por lados opuestos. Frena uno en la compuerta o golpea a la escolta en el rompeolas.',[[3,.52,0],[3,3.1,1]],Array.from({length:36},(_,i)=>[i%7===0?4:i%3===1?2:1,.31,i%2])),
];
const basin=[
 plan('Polvo en la ladera','Infantería al oeste y exploradores por el cruce. Decide dónde quieres recibir a los rápidos.',side(repeat(0,9,.50),0),side(repeat(1,7,.47),1)),
 plan('Patio de maniobras','Blindados en el patio este. El centro trae Avispas: las barreras no las frenan.',[[2,.44,2],[5,.50,1],[2,.70,2]],side(repeat(2,5,.74),2),side(repeat(5,5,.50),1),side(repeat(1,6,.39),0)),
 plan('Fuego en dos orillas','Los grupos llegan a la vez. El Mortero aprovecha las curvas; Tesla se ocupa de los blindados.',Array.from({length:30},(_,i)=>[i%6===3?2:i%9===0?4:i%4===2?1:0,.33,i%3])),
 plan('El último cruce','El Coloso toma la ruta central. Los exploradores del este intentan superar a su escolta.',[[3,.63,1],[4,.37,1]],Array.from({length:37},(_,i)=>[i%7===1?2:i%5===3?5:i%3===2?1:0,.30,i%5===4?0:i%2?1:2])),
];
const missions=[[vanguard,scouts,groups,armor,boss],[iceStart,iceFast,iceMeet,armor,split,finale],[desertStart,desertFast,desertColumns,desertArmor,desertRush,split,finale],[tideStart,tideTurn,tideFlood,tideFinal],[forgeStart,forgeArmor,forgeSplit,forgeEscort,forgeFinal],delta,echo,airfield,lighthouse,basin,...expansionWaves];
export const OPERATIONS=[
 {name:'Silencio de radio',rule:'Sin Cometa ni Pulso. La baliza sí funciona.',goal:'4 oleadas sin fugas',hp:16,cash:258,cap:10},
 {name:'Cuatro baluartes',rule:'Solo 4 defensas a la vez. Puedes retirarlas.',goal:'Combo de 4 enemigos',hp:17,cash:258,cap:4},
 {name:'Ruta de contrabando',rule:'Arrancas con 185 suministros. Los refuerzos siguen llegando.',goal:'3 oleadas sin fugas',hp:16,cash:185,cap:10},
 {name:'Marea viva',rule:'La compuerta se abre desde el primer minuto. Solo 6 defensas a la vez.',goal:'Sin fugas por la compuerta',hp:18,cash:335,cap:6},
 {name:'Turno de altos hornos',rule:'El Coloso entra por el este con 24 soldados de escolta en esa vía.',goal:'Usar Pulso con el Coloso a media vida',hp:20,cash:345,cap:10},
 {name:'Desvío de carga',rule:'Solo 7 defensas. El primer convoy ya entra por ambos andenes.',goal:'3 oleadas sin fugas',hp:21,cash:365,cap:7},
 {name:'Guardia de la garganta',rule:'Solo 8 defensas. La noche empieza con exploradores por el centro.',goal:'3 oleadas sin fugas',hp:21,cash:380,cap:8},
 {name:'Pista de aterrizaje',rule:'Solo 6 defensas. La pista central recibe blindados antes de que lleguen los flancos.',goal:'3 oleadas sin fugas',hp:22,cash:385,cap:6},
 {name:'Alarma en el faro',rule:'Solo 7 defensas. Los Colosos se turnan para entrar por cada lado.',goal:'3 oleadas sin fugas',hp:22,cash:410,cap:7},
 {name:'Cruce a contrarreloj',rule:'Ocho defensas. Controla el cruce antes de cerrar la última oleada.',goal:'3 oleadas sin fugas',hp:22,cash:330,cap:8},
];
const operationMissions=[
 [plan('Correos del puente','Exploradores desde el primer minuto. Cubre la curva.',repeat(0,5,.43),repeat(1,6,.58)),
  groups,plan('Convoy sin escolta','Blindados separados. Priorízalos con la orden Coraza.',repeat(2,8,1.07),repeat(1,5,.39)),
  plan('Última transmisión','Dos colosos, sin poderes. Usa la baliza en una curva.',repeat(0,4,.32),[[3,.78]],repeat(1,9,.33),repeat(2,4,.58),[[3,1.5]],repeat(0,8,.26))],
 [plan('Fuego cruzado','Entran por ambos lados desde la primera oleada.',Array.from({length:12},(_,i)=>[i>7?1:0,.52,i%2])),
  iceFast,split,plan('Cierre de la montaña','Los colosos convergen. Anticipa su llegada a la unión.',[[3,1.1,1]],side(repeat(1,10,.36),0),side(repeat(0,10,.31),1),[[3,1.1,0]],side(repeat(2,8,.51),1))],
 [plan('Cruce furtivo','El atajo ya está abierto. Los exploradores entran por la derecha.',side(repeat(0,7,.43),0),side(repeat(1,5,.62),1)),
  plan('Caravana dispersa','La primera columna es un señuelo: los blindados vienen por el atajo.',side(repeat(0,9,.45),0),side(repeat(2,5,1.08),1),side(repeat(1,5,.54),0)),
  desertRush,split,plan('El botín de bronce','Un Coloso por el atajo. Reserva un combo o la baliza para el final.',side(repeat(1,12,.32),0),[[3,.78,1]],side(repeat(0,14,.24),0),side(repeat(2,6,.53),1),side(repeat(1,5,.35),1))],
 [tideTurn,tideFlood,plan('Última esclusa','Se abre el centro y llega un Coloso escoltado por los dos extremos.',[[3,1.25,2]],Array.from({length:23},(_,i)=>[i%5===1?2:1,.44,i%3]))],
 [forgeArmor,forgeSplit,forgeEscort,plan('Fundición a pleno fuego','El Coloso llega por el este. A media vida acelera; un Pulso lo puede detener.',[[3,.55,1]],side(repeat(1,9,.39),0),side(repeat(2,4,.80),0),side(repeat(0,24,.25),1))],
 [delta[2],delta[1],delta[0],delta[3]],
 [echo[1],echo[2],echo[0],echo[3]],
 [plan('Toma de pista','Los blindados entran por el centro; explora dónde colocar una Tesla.',side(repeat(0,5,.54),2),side(repeat(2,5,.98),1),side(repeat(1,5,.37),1)),airfield[3],airfield[2],airfield[4]],
 [lighthouse[1],lighthouse[2],lighthouse[3],plan('El faro no se apaga','Primero un Coloso por el rompeolas; después llega otro por la dársena.',[[3,.75,1]],side(repeat(2,6,.48),1),[[3,1.4,0]],side(repeat(4,4,.48),0),side(repeat(1,15,.31),1))],
 basin,
];
export const CONTRACTS=[
 {id:'bateria-cero',map:0,name:'Batería a cero',rule:'Cometa y Pulso desactivados. Tienes cuatro defensas y la Baliza.',goal:'3 oleadas sin fugas',cap:4,cash:310,hp:18,noPowers:true,waves:[plan('Motores en la curva','Los exploradores rebasan a la infantería. Cubre dos tramos con la misma torre.',repeat(0,7,.37),repeat(1,8,.52)),plan('Chapa y polvo','Los blindados llegan separados. Prepara una defensa contra coraza.',repeat(2,6,.84),repeat(0,10,.28)),plan('Al pie del puente','La carga del puente es tu última defensa ante el Coloso y su escolta.',[[3,.8]],repeat(1,12,.32),repeat(4,2,.9),repeat(2,4,.49))]},
 {id:'campo-cerrado',map:1,name:'Campo cerrado',rule:'Sin Morteros. Aguja, las dos ramas de Guardia y Tesla siguen disponibles.',goal:'Combo de 4 enemigos',ban:1,cash:265,hp:18,waves:[plan('Cambio de guardia','Un pelotón por lado. Mueve a Aguja donde más te falte defensa.',side(repeat(0,9,.32),0),side(repeat(1,8,.37),1)),plan('Grupo de choque','Los exploradores se juntan en la unión. Prueba Pulso y Cometa cuando lleguen.',Array.from({length:28},(_,i)=>[i%9===1?2:1,.28,i%2])),plan('Nieve roja','Los blindados y los élites dan paso a un Coloso por el oeste.',[[3,.85,0]],Array.from({length:24},(_,i)=>[i%7===2?4:i%5===3?2:0,.33,(i+1)%2]))]},
 {id:'sin-remiendos',map:3,name:'Sin remiendos',rule:'No puedes reparar el bastión ni instalar Acero. La compuerta está activa las tres oleadas.',goal:'Sin fugas por la compuerta',noRepairs:true,cash:335,hp:18,waves:[plan('Se abre el centro','La compuerta lleva al bastión directamente. Coloca pronto una defensa para cubrirlo.',side(repeat(1,9,.45),2),side(repeat(0,9,.37),1)),plan('Agua en el túnel','Los blindados van por el centro y el oeste. No sacrifiques un acceso por el otro.',Array.from({length:25},(_,i)=>[i%3===0?2:0,.38,i%2?2:0])),plan('Grieta en el dique','El Coloso llega por la compuerta. La escolta de los flancos amenaza con distraerte.',[[3,.82,2]],Array.from({length:30},(_,i)=>[i%5===1?4:i%4===2?2:1,.35,i%3]))]},
 {id:'dos-colosos',map:8,name:'La última luz',rule:'Solo cinco defensas. En la última oleada, los dos Colosos entran con pocos segundos de diferencia.',goal:'3 oleadas sin fugas',cap:5,cash:410,hp:19,waves:[plan('Reconocimiento costero','Exploradores por el camino corto y tropas por la dársena larga.',side(repeat(0,12,.31),0),side(repeat(1,8,.41),1)),plan('Carga de sal','Blindados en el rompeolas. Las tropas del oeste llegan en grupo.',side(repeat(2,7,.61),1),side(repeat(0,20,.28),0)),plan('Choque de faros','Un Coloso y un Élite por cada lado. Solo puedes activar un mecanismo.',[[3,.65,0],[3,2.8,1],[4,.47,0],[4,.43,1]],Array.from({length:24},(_,i)=>[i%6===2?2:1,.39,i%2]))]},
];
export const contractFor=s=>CONTRACTS.find(c=>c.id===s.contract&&c.map===s.map);
export const towerAllowed=(s,kind)=>!!TOWERS[kind]&&(kind<CORE_TOWERS||reinforcementsAllowed(s))&&contractFor(s)?.ban!==kind;

export const ORDERS=[{name:'Punta',detail:'Ataca al que está más cerca del bastión.'},{name:'Coraza',detail:'Prioriza Colosos y Blindados.'},{name:'Núcleo',detail:'Prioriza el enemigo más rodeado.'}];
export const RADIO={radius:145, duration:7, interval:.67};
// Each post covers its own approach, never the shared road after the junction.
export const HERO={name:'Aguja',posts:[[91,113],[373,113]],range:94,moveTime:1.65,cooldown:6,damage:13,interval:.78,slow:.62,slowTime:1.15};
export function sendHero(s,lane){
 const h=s.hero;if(!h||s.map!==1||!canAct(s)||(lane!==0&&lane!==1)||h.lane===lane||h.to!==null||h.lock>0)return false;
 if(h.id){if(h.lane===lane&&!h.target)return false;const [x,y]=HERO.posts[lane];return moveHero(s,x,y,lane);}
 if(s.phase==='prep'||h.lane===null){h.lane=lane;h.aim=lane===0?Math.PI:0;h.cool=0;if(s.phase==='wave')h.lock=HERO.cooldown;}
 else{h.to=lane;h.travel=HERO.moveTime;h.lock=HERO.cooldown;}
 return true;
}
export function heroPosition(h){
 if(h?.id)return [h.x,h.y];
 if(!h||h.lane===null)return null;const [x,y]=HERO.posts[h.lane];
 if(h.to===null)return [x,y];const p=1-h.travel/HERO.moveTime,[u,v]=HERO.posts[h.to];
 return [x+(u-x)*p,y+(v-y)*p+Math.sin(Math.PI*p)*29];
}
export function moveHero(s,x,y,lane=null){
 const h=s.hero;if(!h?.id||!canAct(s)||!insideBoard(s,x,y))return false;
 x=clamp(x,boardLeft(s)+14,boardLeft(s)+boardWidth(s)-14);y=clamp(y,35,boardHeight(s)-72);
 if(Math.hypot(x-h.x,y-h.y)<3)return false;
 h.target={x,y,lane};h.aim=Math.atan2(y-h.y,x-h.x);
 fieldLine(s,heroSpec(h).name,heroSpec(h).voice[1],4);
 return true;
}
function updateHeroTravel(s,dt){
 const h=s.hero;if(!h?.target)return false;
 const {x,y,lane}=h.target,dist=Math.hypot(x-h.x,y-h.y),amount=heroSpec(h).speed*dt;
 if(dist<=amount){h.x=x;h.y=y;h.lane=lane;h.target=null;}
 else{h.x+=(x-h.x)*amount/dist;h.y+=(y-h.y)*amount/dist;h.lane=null;}
 return true;
}
const heroTargets=(s,r,air)=>s.enemies.filter(e=>e.hp>0&&e.y>=5&&(air||!isFlying(e.type))&&Math.hypot(e.x-s.hero.x,e.y-s.hero.y)<=r).sort((a,b)=>(s.paths[a.lane].length-a.d)-(s.paths[b.lane].length-b.d)||a.id-b.id);
export function heroAbilityReady(s){const h=s.hero;if(s.phase!=='wave'||!h?.id||h.level<2||h.target||h.abilityCool>0)return false;const spec=heroSpec(h);return heroTargets(s,spec.radius,spec.air).length>0;}
export function heroAbility(s){
 if(!heroAbilityReady(s))return false;
 const h=s.hero,spec=heroSpec(h),hit=heroTargets(s,spec.radius,spec.air);h.abilityCool=spec.cooldown;
 fx(s,'signal',{x:h.x,y:h.y,r:spec.radius,life:.7,color:spec.color,sound:'silent'});
 for(const e of hit.slice(0,spec.id==='aguja'?4:spec.id==='remache'?5:3)){
  if(spec.id==='aguja'){e.freeze=Math.max(e.freeze,2.2);}
  else damage(s,e,spec.id==='remache'?88:58,h);
 }
 award(s,'hero');fieldLine(s,spec.name,spec.voice[2]);return true;
}
export const operation=s=>s.special?OPERATIONS[s.map]:null;
export const towerCap=s=>contractFor(s)?.cap??operation(s)?.cap??boardFor(s).cap??boardFor(s).pads.length;
export const powersAllowed=s=>!contractFor(s)?.noPowers&&(!s.special||s.map!==0);
export function enemyCounter(s,type){
 if(type===0)return 'Defensa flexible. Guardia o cualquier defensa con buena cobertura.';
 if(type===1&&enemyStats(s,type).sprint)return 'Dos flechas indican que va a acelerar. Tesla le quita velocidad; Pulso y Cuartel lo detienen.';
 if(type===1)return `Cruza rápido. ${reinforcementsAllowed(s)?'Un Ametrallador cubre bien a grupos en curvas.':'Conviene Guardia de Ráfaga o frenar a tiempo.'}`;
 if(type===2)return `Conviene Tesla o Francotirador${reinforcementsAllowed(s)?'; el soldado con bazuca prioriza la coraza':''}.`;
 if(type===3)return `Mucha vida. Conviene Tesla, Francotirador${towerAllowed(s,1)?' o Impacto pesado':''}.`;
 if(type===ESCUDERO)return 'Protege a las tropas ligeras que lleva detrás. Usa Tesla o Bazuca contra la coraza, o Pulso para apagar el escudo.';
 if(type===CENTELLA)return 'Enciende el motor a mitad de camino: acelera una vez. Frena con Tesla o Cuartel.';
 if(type===5)return 'Vuela sobre Cuarteles y mecanismos terrestres. Guardia la prioriza y Tesla puede alcanzarla. Mortero no le hace daño.';
 if(type===4)return powersAllowed(s)?'Pulso congela igual.':'Concentra disparos con buena cobertura. El mecanismo del mapa puede frenarlo si lo alcanza.';
 return '';
}
export const medalGoal=s=>s.contract?(s.contract==='campo-cerrado'?s.comboBest>=4:s.contract==='sin-remiendos'?s.gateLeaks===0:s.cleanWaves>=3):s.map===3?s.gateLeaks===0:s.map===4?s.stoppedBoss:s.special?(s.map===1?s.comboBest>=4:s.cleanWaves>=(s.map===0?4:3)):s.leaks===0;
export const medals=s=>s.phase==='won'?1+Number(s.hp>=Math.ceil(s.maxHP*.6))+Number(medalGoal(s)):0;
// Resistencia: la campaña completa del mapa y una segunda fase con los accesos rotados,
// escoltas élite añadidas y un Coloso extra en el cierre. Las composiciones base no se repiten igual.
const siegeCache=[];
export const SIEGE_PHASE_BONUS=70;
export const siegePhaseLength=map=>missions[map].length;
function siegeSeriesFor(map){
 if(siegeCache[map])return siegeCache[map];
 const base=missions[map],lanes=MAPS[map].routes.length;
 const phase2=base.map((def,k)=>{
  const rotated=def[2].map(([type,gap,lane])=>[type,gap,lane==null?null:(lane+1)%lanes]);
  rotated.splice(Math.max(1,Math.floor(rotated.length/2)),0,[4,.55,(k+2)%lanes]);
  if(k===base.length-1)rotated.push([3,1.35,(k+1)%lanes]);
  return ['','',rotated];
 });
 return siegeCache[map]=[...base,...phase2];
}
export const RELAY_MAP=5;
export const RELAY_NAME='Relevo en Estación Delta';
const relayWaves=[
 plan('Primer relevo','El grueso entra por el andén oeste; una avanzadilla tantea el este.',side(repeat(0,8,.39),0),side(repeat(1,5,.41),1)),
 plan('Cambio de andén','La columna principal pasa al andén este; el oeste recibe exploradores.',side(repeat(0,10,.37),1),side(repeat(1,6,.39),0)),
];
export function createRelay(){
 const s=create(RELAY_MAP,false,false,null,false,null,{hero:'aguja',boardProfile:RELAY_PROFILE});
 return {...s,relay:true,cash:150,hp:6,maxHP:6,hero:{...s.hero,x:239,y:321}};
}
// Convoy Esperanza: escolta de tres camiones por el vado. Distancia recorrida
// hasta el desvío sobre los ramales del convoy (comparten el arranque).
const CONVOY_JUNCTION_D=Math.hypot(239-239,150- -20)+Math.hypot(239-239,260-150);
export function createObjective(map){
 const setup=objectiveSetup(map);if(!setup)throw RangeError('Unknown objective mission');
 const s=create(map);
 if(setup.startDamage)s.hp-=setup.startDamage;
 for(const {pad,kind} of setup.preplaced)s.towers[pad]={kind,lvl:1,branch:-1,order:0,cool:0,spend:0,builtInPrep:null,aim:-Math.PI/2,kills:0,damage:0};
 return s;
}
export function createConvoy(){
 const s=create(CONVOY_MAP,false,false,null,false,null,{});
 for(const {pad,kind} of CONVOY_PREPLACED)s.towers[pad]={kind,lvl:1,branch:-1,order:0,cool:0,spend:0,builtInPrep:null,aim:-Math.PI/2,kills:0,damage:0};
 return s;
}
function spawnTruck(s){
 const c=s.convoy,r=s.paths[0],[x,y,a]=position(r,0);
 c.trucks.push({id:++s.nextId,n:c.next,lane:0,d:0,x,y,a,hp:CONVOY_TRUCK_HP,max:CONVOY_TRUCK_HP,convoyCool:0,flash:0});
 c.next++;c.pending=null;
 fx(s,'arrival',{x,y:30,r:28,life:.92,color:'#9fd8ff',sound:'build'});
 fieldLine(s,'Roque',`Camión ${c.next} en marcha. Que no lo paren.`);
}
function settleTruck(c,t,result){
 if(t.done)return false;
 t.done=true;c.outcomes[t.n]=result;
 if(result==='ok')c.arrived++;else c.destroyed++;
 return true;
}
function advanceConvoy(s,dt,combat){
 const c=s.convoy;if(!c)return;
 if(combat&&c.pending&&s.last>=c.pending.at)spawnTruck(s);
 for(const e of s.enemies)e.escortHold=false;
 for(const t of c.trucks){
  // El cruce: cada camión toma el ramal marcado al llegar al desvío.
  if(t.d<CONVOY_JUNCTION_D&&t.d+CONVOY_TRUCK_SPEED*dt>=CONVOY_JUNCTION_D)t.lane=c.route;
  t.d+=CONVOY_TRUCK_SPEED*dt;t.flash-=dt;
  const path=s.paths[t.lane];
  if(t.d>=path.length-49){if(!settleTruck(c,t,'ok'))continue;fx(s,'surge',{x:boardFor(s).baseX??239,y:boardHeight(s)-27,r:48,life:.8,color:'#b4f4b3',sound:'supplies'});fieldLine(s,'Roque','Camión dentro. Uno menos.');continue;}
  [t.x,t.y,t.a]=position(path,t.d);
 }
 c.trucks=c.trucks.filter(t=>!t.done);
 if(combat)for(const e of s.enemies){if(e.hp<=0||isFlying(e.type))continue;
  if(e.boarded!=null){
   const t=c.trucks.find(t=>!t.done&&t.id===e.boarded);
   if(!t){e.boarded=null;continue;}
   e.escortHold=true;const [ox,oy]=e.boardOff??[-14,-6];e.x=t.x+ox;e.y=t.y+oy;
   e.convoyCool-=dt;
   if(e.convoyCool<=0){e.convoyCool=.75;t.hp-=CONVOY_TRUCK_DPS[e.type]??15;t.flash=.15;
    fx(s,'shot',{x:e.x,y:e.y-13,ex:t.x,ey:t.y-8,life:.11,color:'#ffb3a0',sound:'silent'});
    if(t.hp<=0&&settleTruck(c,t,'lost')){fx(s,'crack',{x:t.x,y:t.y,r:34,life:.6,color:'#ff9a5f',sound:'crush'});fieldLine(s,'Roque','Hemos perdido un camión.');}}
   continue;
  }
  const aboard=u=>s.enemies.reduce((n,e2)=>n+Number(e2.boarded===u.id),0);
  const t=c.trucks.find(t=>!t.done&&Math.hypot(t.x-e.x,t.y-e.y)<=CONVOY_ATTACK_RADIUS&&aboard(t)<CONVOY_MAX_BOARDERS);
  if(!t)continue;
  e.boarded=t.id;e.boardOff=[[-15,-5],[15,-3],[0,13]][aboard(t)%3];e.escortHold=true;e.convoyCool=.4;
  fieldLine(s,'Vera','¡Enemigo subido al camión! Deríbalo antes de que lo reviente.');
 }
 c.trucks=c.trucks.filter(t=>!t.done);
 if(c.arrived>=2&&s.phase!=='won'){s.phase='won';fx(s,'surge',{x:boardFor(s).baseX??239,y:boardHeight(s)-40,r:73,life:.85,color:'#b4f4b3'});}
 else if(c.destroyed>=2&&s.phase!=='lost')s.phase='lost';
}
export {CONVOY_MAP,CONVOY_TRUCKS,CONVOY_ROUTE_NAMES,CONVOY_ROUTE_NOTES,chooseConvoyRoute,convoyRouteName} from './convoy.mjs';
export const RELAY_RULE='Dos oleadas con los andenes alternados. Empiezas con Aguja, 150 suministros y 6 de vida. Sin mejoras permanentes.';
export const relayMark=s=>s.relay&&!s.practice&&s.phase==='won'?{leaks:s.leaks,hp:s.hp}:null;
export const betterRelay=(a,b)=>!!a&&(!b||a.leaks<b.leaks||a.leaks===b.leaks&&a.hp>b.hp);
const flankWaves={3:tideFlank,4:forgeFlank};
const flankWave=s=>!s.relay&&!s.siege&&!s.special&&!s.contract&&!s.practice&&s.wave===2?flankWaves[s.map]:null;
export const flankBrief=s=>flankWave(s)?.[1]??null;
const longerCampaign=missions.map((list,i)=>campaignExtensions[i]?[...list.slice(0,-1),...campaignExtensions[i],...legacySorties(i,MAPS[i]),...legacyReserves(i,MAPS[i]),list.at(-1)]:expansionNormalWaves[expansionIndex(i)]??list);
const series=s=>s.objective?objectiveWaves(s):s.convoy?CONVOY_WAVES:s.relay?relayWaves:contractFor(s)?.waves??(s.special?operationMissions[s.map]:s.siege?siegeSeriesFor(s.map):(isNormalCampaign(s)||expansionIndex(s.map)>=0&&!s.casual&&!s.hard)?longerCampaign[s.map]:missions[s.map]);
export const limit=s=>series(s).length;
export function waveFor(s){
 const def=flankWave(s)??series(s)[s.wave-1];
 if(isAssault(s)&&!campaignInterlude(s)){
  if(s.wave===3)return ['Escudos en el atajo','Un Escudero cubre a las tropas que van detrás. Una Tesla o un Pulso bien puesto rompe su avance.',def[2]];
  if(s.wave===4)return ['Motores en la arena','La Centella acelera a mitad de camino. Cúbrela con Tesla o Cuartel mientras llegan los blindados por el atajo.',def[2]];
 }
 if(!s.siege||s.wave<=siegePhaseLength(s.map))return def;
 const lanes=forecast(s);
 const entrances=entranceNames(s.map).filter((_,i)=>lanes[i].some(Boolean));
 const gate=boardFor(s).gateLane;
 // Don't inherit a title written for different routes or enemies.
 const title=gate!=null?`Fase 2 · Compuerta ${lanes[gate].some(Boolean)?'abierta':'cerrada'}`
  :lanes.some(lane=>lane[3]>0)?'Fase 2 · Escolta de Coloso':'Fase 2 · Refuerzos enemigos';
 return [title,`Accesos activos: ${entrances.join(' · ')}.`,def[2]];
}
const laneFor=(s,i,lane)=>lane??((i+s.wave-1)%s.paths.length);
function waveComposition(s){
 if(s.practiceAttack)return s.practiceAttack;
 if(s.convoy||s.objective)return series(s)[s.wave-1][2];
 const base=(flankWave(s)??series(s)[s.wave-1])[2];
 const authored=authoredWave(s)===s.wave?s:{...s,wave:authoredWave(s)};
 const ground=compositionWithStory(s,campaignInterlude(s)?base:frontReinforcements(authored,assaultWave(authored,base)));
 if(s.map===FORK_MAP&&!s.hard&&s.wave===2){
  // Teach the east-side armor counter with five tanks; keep all lanes, slots and timing.
  let armored=0;
  return ground.map(o=>o[0]===2&&o[2]===2&&[2,4].includes(++armored)?[0,o[1],o[2]]:o);
 }
 // Only designated waves exchange light troops for Avispas. Contracts and operations retain their original formations.
 if(s.special||s.contract)return ground;
 const w=s.siege?(s.wave-1)%siegePhaseLength(s.map)+1:authoredWave(s);
 if(campaignInterlude(s))return ground;
 const picks=s.map===0&&w===3?[3,6,9]:s.map===7&&w===2&&!s.hard?[1,4,7,10]:s.map===7&&w===4&&!s.hard?[2,5]:s.map===8&&w===3?[0,6,10]:[];
 return picks.length?ground.map(([type,gap,lane],i)=>picks.includes(i)&&isLight(type)?[5,gap,lane]:ground[i]):ground;
}
export function bossArrival(s){const lanes=forecast(s);return lanes.flatMap((l,i)=>l[3]?[{name:entranceNames(s.map)[i],count:l[3]}]:[]);}
export function forecast(s){const group=waveComposition(s);const lanes=s.paths.map(()=>EN.map(()=>0));group.forEach(([type,,lane],i)=>lanes[laneFor(s,i,lane)][type]++);return lanes;}
export const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export function route(path){let length=0;const seg=[];for(let j=1;j<path.length;j++){const [x,y]=path[j-1],[u,v]=path[j],d=Math.hypot(u-x,v-y);seg.push({x,y,u,v,d,start:length});length+=d;}return {seg,length};}
export function position(r,d){const p=r.seg.find(x=>d<x.start+x.d)||r.seg.at(-1);const a=clamp((d-p.start)/p.d,0,1);return [p.x+(p.u-p.x)*a,p.y+(p.v-p.y)*a,Math.atan2(p.v-p.y,p.u-p.x)];}
export function chooseFork(s,index){
 if(s.map!==FORK_MAP||s.phase!=='prep'||s.practice||!FORK_ROUTES[index]||!Number.isInteger(index)||index===s.fork)return false;
 s.fork=index;s.paths=mapPaths(s).map(route);
 // Keep any Cuartel patrol anchored to a road that is in use.
 s.towers.forEach((t,i)=>{if(t?.kind===3)rallyBarracks(s,i);});return true;
}
export const forkName=s=>FORK_NAMES[s.fork??0];
export function create(map=0,hard=false,special=false,contract=null,siege=false,meta=null,options=null){
 const obj=initialObjective(map);
 const setup=objectiveSetup(map);
 const expanded=expansionIndex(map)>=0;
 if(expanded){special=false;siege=false;}
 const c=contractFor({map,contract}),o=c??(special?OPERATIONS[map]:null),hp=setup?.hp??o?.hp??(expanded?(hard?23:28):null)??(map===CONVOY_MAP?CONVOY_HP:map===FORK_MAP?(hard?22:25):map>=3?(hard?17:22):(hard?13:18));
 const casual=!!options?.casual&&!c&&!special&&!siege&&!hard;
 // A split front requires independent opening posts instead of sharing one battery.
 const splitSupply=!c&&!special&&!casual&&[1,5,7,8].includes(map)?(hard?35:15):0;
 const mf=metaFlags(meta),baseCash=setup?.cash??o?.cash??(expanded?(hard?410:470):null)??(map===CONVOY_MAP?CONVOY_START_CASH:map===FORK_MAP?(hard?365:390):map>=5?(hard?365:390):map>=3?(hard?335:345):(hard?235:245));
 const chosen=HEROES.find(h=>h.id===options?.hero);
 const boardProfile=map===RELAY_MAP&&options?.boardProfile===RELAY_PROFILE?RELAY_PROFILE:null;
 const board=boardFor({map,boardProfile,contract:c?.id,special});
 const left=board.left??0;
 const path=route(board.heroOpeningRoute??board.routes[0]);const [hx,hy]=position(path,path.length*.59);
 const hero=chosen?{id:chosen.id,x:clamp(hx+27,left+18,left+(board.width??W)-18),y:clamp(hy,38,(board.height??H)-74),lane:null,to:null,travel:0,lock:0,target:null,cool:0,abilityCool:0,aim:0,kills:0,damage:0,xp:0,level:1}:map===1?{lane:null,to:null,travel:0,lock:0,cool:0,aim:0,kills:0,damage:0}:null;
 return {map,...(obj?{objective:obj}:{}),...(boardProfile?{boardProfile}:{}),...(map===CONVOY_MAP?{convoy:{route:1,next:0,arrived:0,destroyed:0,pending:null,trucks:[],outcomes:[]}}:{}),...(map===FORK_MAP?{fork:0}:{}),casual,awards:[],airKills:0,dialogue:null,lineSeq:0,fieldClock:0,lineTimes:{},hard:!c&&!special&&hard,special:!c&&special,contract:c?.id??null,siege:!c&&!special&&!!siege,paths:board.routes.map(route),phase:'prep',wave:1,story:{done:[],mods:[],log:[]},hp:hp+mf.hp+(casual?6:0),maxHP:hp+mf.hp+(casual?6:0),cash:baseCash+splitSupply+mf.cash+(casual?45:0),supplyLevel:1+mf.supply,drill:0,materials:{steel:mf.materials,copper:mf.materials,brass:mf.materials},shield:0,deviceUsed:null,energy:(setup?.energy??32)+mf.energy,meta:meta?[...meta]:null,towers:board.pads.map(()=>null),enemies:[],fx:[],kills:0,leaks:0,gateLeaks:0,stoppedBoss:false,lastLeakType:null,lastLeakLane:null,lastLeakDamage:0,lastShieldUse:0,cue:0,nextId:0,used:[0,0],last:0,reward:null,relocation:null,roundLeaks:0,cleanWaves:0,comboBest:0,combo:null,reserve:false,radio:null,radioUsed:false,tacticUsed:false,lastTactic:null,hero};
}
export function order(s,i,n){const t=s.towers[i];if(!canAct(s)||!t||t.kind===ROCKET||t.kind===GUNNER||!Number.isInteger(n)||!ORDERS[n])return false;t.order=n;return true;}
export function radioTargets(s,i){const p=boardFor(s).pads[i];return !p?[]:boardFor(s).pads.flatMap(([x,y],j)=>s.towers[j]&&Math.hypot(x-p[0],y-p[1])<=radioRadius(s)?[j]:[]);}
export function activateRadio(s,i){if(s.phase!=='wave'||s.radioUsed||!s.towers[i])return false;
 const [x,y]=boardFor(s).pads[i];s.radioUsed=true;s.radio={x,y,until:s.last+radioDuration(s)};fx(s,'signal',{x,y,r:radioRadius(s),life:.72,color:'#7bf5c6'});return true;}
export function stats(t,f=null){const a=TOWERS[t.kind]; let {range,damage,interval}=a,splash=t.kind===1?44:0,slow=t.kind===2?.67:1,slowTime=t.kind===2?1.05:0,chain=0,armor=t.kind===0?.45:t.kind===1?.57:1;
 if(t.lvl===2){damage*=1.32;if(t.kind===0){if(t.branch===0){range+=28;damage*=1.24;interval*=1.08;armor=.83;}else interval*=.66;}if(t.kind===1){if(t.branch===0){splash+=24;range+=7;}else{damage*=1.45;splash-=5;armor=.83;}}if(t.kind===2){if(t.branch===0)chain=2;else{slow=.47;slowTime=1.5;range+=10;}}}
 if(t.kind===3){damage=t.lvl===2&&t.branch===1?18:10;armor=.70;}
 let burst=0;
 if(t.kind===GUNNER){armor=.24;burst=t.lvl===2&&t.branch===0?5:3;if(t.lvl===2&&t.branch===1)range+=21;}
 if(t.kind===ROCKET){armor=1.12;if(t.lvl===2){if(t.branch===0)armor=1.35;else interval*=.69;}}
 if(t.kind===ALLIED_TANK){armor=.66;if(t.lvl===2&&t.branch===1)range+=24;}
 const doctrine=t.lvl===2?DOCTRINES[t.kind][t.doctrine]:null;
 if(doctrine){range+=doctrine.range??0;damage*=doctrine.damage??1;interval*=doctrine.interval??1;splash+=doctrine.splash??0;armor=Math.min(1,armor+(doctrine.armor??0));slow=Math.max(1-SLOW_LIMIT,slow-(doctrine.slow??0));slowTime+=doctrine.duration??0;}
 if(t.copper)range+=MATERIALS.copper.range;if(t.brass)damage*=1+MATERIALS.brass.damage;
 if(f){range+=f.towerRange;damage*=1+f.towerDamage;interval/=1+f.towerRate;armor=armor>=1?armor:Math.min(1,armor+f.pierce);}
 return {range,damage,interval,splash,slow,slowTime,chain,armor,burst};
}
// Intersect the play-active portion of each path with a firing circle. The
// resulting spans feed both the exact placement check and the map preview.
export function firingSpans(s,index,radius){
 const pad=boardFor(s).pads[index];
 if(!pad||!Number.isFinite(radius)||radius<=0)return s.paths.map(()=>[]);
 const [x,y]=pad;
 return s.paths.map(path=>path.seg.flatMap(({x:u,y:v,u:q,v:r,d,start})=>{
  if(d<=0)return [];
  const from=clamp(30-start,0,d),to=clamp(path.length-49-start,0,d);
  if(to<=from)return [];
  const dx=(q-u)/d,dy=(r-v)/d,px=x-u,py=y-v,along=px*dx+py*dy,cross=px*dy-py*dx;
  const chord=radius**2-cross**2;
  if(chord<=0)return [];
  const offset=Math.sqrt(chord),lo=Math.max(from,along-offset),hi=Math.min(to,along+offset);
  return hi>lo?[[start+lo,start+hi]]:[];
 }));
}
export function laneCoverage(s,index,radius){
 return firingSpans(s,index,radius).map((spans,i)=>{
  const metres=spans.reduce((n,[a,b])=>n+b-a,0);
  return metres>0?Math.max(1,Math.round(100*metres/Math.max(1,s.paths[i].length-79))):0;
 });
}
export function hasRange(s,index,kind,lanes=null){
 if(!TOWERS[kind])return false;
 return firingSpans(s,index,baseRange(s,kind)).some((spans,i)=>spans.length>0&&(!lanes||lanes[i]?.some(Boolean)));
}
export const baseRange=(s,kind)=>stats({kind,lvl:1,branch:-1},metaFlags(s.meta)).range;
export const towerPrice=(s,kind)=>Math.max(1,Math.round(TOWERS[kind].price*(1-metaFlags(s.meta).discount)));
export const upgradePrice=(s,kind)=>Math.max(1,Math.round(TOWERS[kind].upgrade*(1-metaFlags(s.meta).discount)));
export const radioRadius=s=>RADIO.radius*(1+metaFlags(s.meta).radioRadius);
export const radioDuration=s=>RADIO.duration+metaFlags(s.meta).radioDuration;
export const drillFactor=s=>1+.08*(s.drill??0);
const enemyHit=(a,type,exposed=false)=>a.damage*(isArmored(type)?a.armor:1)*(exposed&&a.usesExposure?1+EXPOSURE.amp:1);
function beaconAt(s,index){
 const pad=boardFor(s).pads[index];
 return s.phase==='wave'&&!!pad&&!!s.radio&&s.last<s.radio.until&&Math.hypot(pad[0]-s.radio.x,pad[1]-s.radio.y)<=radioRadius(s);
}
function shotProfile(s,t,index){
 const f=metaFlags(s.meta),a=stats(t,f);
 a.physical=t.kind!==2;a.usesExposure=t.kind<CORE_TOWERS&&a.physical;a.baseInterval=a.interval/drillFactor(s);a.boosted=beaconAt(s,index);
 if(a.boosted&&f.beaconDamage)a.damage*=1+f.beaconDamage;
 return a;
}
export function combatStats(s,t,index){
 const a=shotProfile(s,t,index),effectiveInterval=a.baseInterval*(a.boosted?RADIO.interval:1);
 return {...a,armoredDamage:enemyHit(a,2),rate:1/effectiveInterval,baseRate:1/a.baseInterval,effectiveInterval,
  eliteSlow:slowAgainst(4,a.slow,a.slowTime),exposure:a.chain?EXPOSURE:null,
  edgeDamage:a.splash?a.damage*MORTAR_EDGE:0,chainDamage:a.chain?a.damage*CHAIN_DAMAGE:0};
}
export function canChooseDoctrine(s,i,choice){
 const t=s.towers[i];
 return s.phase==='prep'&&Number.isInteger(i)&&Number.isInteger(choice)&&t?.lvl===2&&t.doctrine==null&&hasMastery(t)&&!!DOCTRINES[t.kind]?.[choice];
}
export function chooseDoctrine(s,i,choice){
 if(!canChooseDoctrine(s,i,choice))return false;
 s.towers[i].doctrine=choice;return true;
}
function spendCash(s,amount){s.cash-=amount;if(s.phase==='wave'&&s.supplyLog)s.supplyLog.low=Math.min(s.supplyLog.low,Math.max(0,s.supplyLog.opening-(s.supplyLog.spent+=amount)));}
export const canAct=s=>s.phase==='wave'||s.phase==='prep';
// First reason a build would be refused, or null when it can go ahead. The
// interface labels its button and its messages from this, so a refusal always
// says why: the old single check answered "not enough supplies" even when the
// real cause was the defence limit with plenty of supplies in hand.
export function placementBlocker(s,i,kind){
 if(!canAct(s))return 'phase';
 if(!Number.isInteger(i)||i<0||i>=s.towers.length)return 'pad';
 if(!Number.isInteger(kind)||!TOWERS[kind])return 'kind';
 if(!towerAllowed(s,kind))return 'banned';
 if(s.towers[i])return 'occupied';
 if(s.towers.filter(Boolean).length>=towerCap(s))return 'cap';
 if(!hasRange(s,i,kind))return 'range';
 if(s.cash<towerPrice(s,kind))return 'cash';
 return null;
}
export function build(s,i,kind){if(placementBlocker(s,i,kind)!==null)return false;const price=towerPrice(s,kind);spendCash(s,price);s.towers[i]={kind,lvl:1,branch:-1,order:0,cool:0,spend:price,builtInPrep:s.phase==='prep'?s.wave:null,aim:-Math.PI/2,kills:0,damage:0};const [x,y]=boardFor(s).pads[i];fx(s,'assemble',{x,y,life:.56,color:TOWERS[kind].color});if(kind===3)rallyBarracks(s,i);towerLine(s,kind,'build');return true;}
export function upgrade(s,i,branch){const t=s.towers[i];if(!canAct(s)||!t||t.lvl!==1||(branch!==0&&branch!==1))return false;const p=upgradePrice(s,t.kind);if(s.cash<p)return false;spendCash(s,p);t.spend+=p;t.lvl=2;t.branch=branch;if(t.kind===3)t.squad.forEach(g=>{if(g.hp>0)g.hp=squadProfile(t).hp;else g.ready=Math.min(g.ready,squadProfile(t).respawn);});const [x,y]=boardFor(s).pads[i];fx(s,'assemble',{x,y,life:.74,color:'#ffe392'});towerLine(s,t.kind,'upgrade');return true;}
export function tankMovesLeft(s,i){
 const t=s.towers[i];
 if(s.phase!=='prep'||t?.kind!==ALLIED_TANK||!reinforcementsAllowed(s))return 0;
 return Math.max(0, (t.lvl===2&&t.branch===0?2:1)-(t.shiftWave===s.wave?t.shifts:0));
}
export function tankDestinations(s,i){
 if(!tankMovesLeft(s,i))return [];
 const range=stats(s.towers[i],metaFlags(s.meta)).range;
 return s.towers.flatMap((tower,j)=>j!==i&&!tower&&firingSpans(s,j,range).some(spans=>spans.length)?[j]:[]);
}
export function moveTank(s,i,to){
 if(!tankDestinations(s,i).includes(to))return false;
 const t=s.towers[i];t.shifts=t.shiftWave===s.wave?t.shifts+1:1;t.shiftWave=s.wave;
 s.towers[to]=t;s.towers[i]=null;
 const [x,y]=boardFor(s).pads[to];fx(s,'assemble',{x,y,life:.55,color:TOWERS[ALLIED_TANK].color});return true;
}
export const canUndoTower=(s,t)=>!!t&&s.phase==='prep'&&t.builtInPrep===s.wave;
export const refund=(t,s)=>s&&canUndoTower(s,t)?t.spend:Math.floor(t.spend*(.65+metaFlags(s?.meta).salvage));
export function sell(s,i){
 const t=s.towers[i];if(!canAct(s)||!t)return false;
 s.cash+=refund(t,s);
 if(t.copper&&canUndoTower(s,t))s.materials.copper++;
 if(t.brass&&canUndoTower(s,t))s.materials.brass++;
 s.towers[i]=null;return true;
}
export const MATERIALS=Object.freeze({
 steel:Object.freeze({name:'Acero',shield:2,color:'#c7eafa'}),
 copper:Object.freeze({name:'Cobre',range:14,color:'#ffd09a'}),
 brass:Object.freeze({name:'Latón',damage:.15,color:'#e8c87a'}),
});
export const materialAfter=wave=>wave%2?'steel':'copper';
export const canFitSteel=s=>s.phase==='prep'&&!contractFor(s)?.noRepairs&&s.materials.steel>0&&s.shield===0;
export function fitSteel(s){
 if(!canFitSteel(s))return false;
 s.materials.steel--;s.shield=MATERIALS.steel.shield+metaFlags(s.meta).shield;fx(s,'shield',{x:boardFor(s).baseX??239,y:boardHeight(s)-(boardFor(s).baseX!=null?39:28),life:.75,color:'#c3efff'});
 return true;
}
export const canFitCopper=(s,i)=>s.phase==='prep'&&s.materials.copper>0&&!!s.towers[i]&&!s.towers[i].copper;
export function fitCopper(s,i){
 if(!canFitCopper(s,i))return false;
 s.materials.copper--;s.towers[i].copper=true;
 const [x,y]=boardFor(s).pads[i];fx(s,'assemble',{x,y,life:.64,color:MATERIALS.copper.color});
 return true;
}
export const canFitBrass=(s,i)=>s.phase==='prep'&&s.materials.brass>0&&!!s.towers[i]&&!s.towers[i].brass;
export function fitBrass(s,i){
 if(!canFitBrass(s,i))return false;
 s.materials.brass--;s.towers[i].brass=true;
 const [x,y]=boardFor(s).pads[i];fx(s,'assemble',{x,y,life:.64,color:MATERIALS.brass.color});
 return true;
}
function damageBase(s,amount){
 const absorbed=Math.min(s.shield,amount);
 s.shield-=absorbed;
 s.hp=Math.max(0,s.hp-(amount-absorbed));
 s.lastLeakDamage=amount-absorbed;
 s.lastShieldUse=absorbed;if(absorbed)fx(s,'shield',{x:boardFor(s).baseX??239,y:boardHeight(s)-(boardFor(s).baseX!=null?39:28),life:.66,color:'#c3efff'});
}
export const SUPPLY_PAYOUTS=Object.freeze([24,32,40,52,64,78,94]);
export const SUPPLY_MAX=SUPPLY_PAYOUTS.length;
export const REWARDS=[{name:'Suministros'},{name:'Batería'},{name:'Reparación'},{name:'Entrenamiento'},{name:'Chatarra'}];
export const DRILL_MAX=5;
export function rewardAmount(s,i){
 if(i===0)return SUPPLY_PAYOUTS[s.supplyLevel-1];
 if(i===1)return powersAllowed(s)?18:0;
 if(i===2)return contractFor(s)?.noRepairs?0:Math.min(2+metaFlags(s.meta).repair,s.maxHP-s.hp);
 if(i===3)return (s.drill??0)>=DRILL_MAX?0:1;
 if(i===4)return 1;
 return 0;
}
export function chooseReward(s,i){
 if(s.phase!=='prep'||!s.reward||!Number.isInteger(i))return 0;
 const gain=rewardAmount(s,i);
 if(gain<=0)return 0;
 if(i===0){s.cash+=gain;s.supplyLevel=Math.min(SUPPLY_MAX,s.supplyLevel+1);}
 else if(i===1)s.reserve=true;else if(i===3)s.drill=(s.drill??0)+1;else if(i===4){s.materials.steel++;s.materials.copper++;s.materials.brass++;}else s.hp+=gain;
 s.reward=null;return gain;
}
// The Tractor replaces the first reinforcement in Paso Helado Normal.
// Pending selections are UI-only. A confirmed move keeps the original tower object.
const tractorReward=s=>s.map===1&&!s.casual&&!s.hard&&!s.special&&!s.siege&&!s.contract&&s.phase==='prep'&&s.wave===2&&s.reward?.wave===1&&!s.relocation;
const validPad=(s,i)=>Number.isInteger(i)&&i>=0&&i<s.towers.length;
export function tractorDestinations(s,from){
 if(!tractorReward(s)||!validPad(s,from))return [];
 const tower=s.towers[from];
 if(!tower||tower.builtInPrep===s.wave)return [];
 const radius=stats(tower,metaFlags(s.meta)).range;
 return s.towers.flatMap((t,i)=>!t&&firingSpans(s,i,radius).some(spans=>spans.length)?[i]:[]);
}
export function relocateTower(s,from,to){
 if(!tractorDestinations(s,from).includes(to))return false;
 const tower=s.towers[from];
 s.towers[to]=tower;s.towers[from]=null;if(tower.kind===3)rallyBarracks(s,to);
 s.relocation={from,to,tower,reward:s.reward};s.reward=null;
 return true;
}
export function relocationUndoBlock(s){
 const m=s.relocation;
 if(!m||s.phase!=='prep'||s.wave!==2||s.reward)return 'unavailable';
 if(s.towers[m.to]!==m.tower)return 'retired';
 if(s.towers[m.from])return 'occupied';
 return null;
}
export function undoRelocation(s){
 if(relocationUndoBlock(s)!==null)return false;
 const {from,to,tower,reward}=s.relocation;
 s.towers[from]=tower;s.towers[to]=null;if(tower.kind===3)rallyBarracks(s,from);
 s.reward=reward;s.relocation=null;
 return true;
}
export const POWER=[{name:'Cometa',price:46,color:'#ffb95b',radius:78,detail:'Más daño a enemigos congelados por Pulso'}, {name:'Pulso',price:31,color:'#97e9fe',radius:100,detail:'Congela 2,4 s'}];
export const powerCost=(s,p)=>Math.max(0,POWER[p].price-(s.reserve?18:0)-metaFlags(s.meta).powerDiscount);
const insideBoard=(s,x,y)=>Number.isFinite(x)&&Number.isFinite(y)&&x>=boardLeft(s)&&x<=boardLeft(s)+boardWidth(s)&&y>=0&&y<=boardHeight(s);
const powerSpec=p=>p===0||p===1?POWER[p]:null;
function powerTargets(s,a,x,y){
 if(!a||!insideBoard(s,x,y))return [];
 return s.enemies.filter(e=>e.y>=5&&e.y<=H&&e.hp>0&&Math.hypot(e.x-x,e.y-y)<=a.radius);
}
export const targets=(s,p,x,y)=>powerTargets(s,powerSpec(p),x,y).length;
export const comboTargets=(s,x,y)=>powerTargets(s,POWER[0],x,y).filter(e=>e.freeze>0).length;
export function power(s,p,x,y){
 const a=powerSpec(p);
 if(s.phase!=='wave'||!powersAllowed(s)||!a||s.energy<powerCost(s,p))return false;
 const hit=powerTargets(s,a,x,y);
 if(!hit.length)return false;
 s.energy-=powerCost(s,p);s.reserve=false;s.used[p]++;
 fx(s,p===0?'comet':'pulse',{x,y,r:a.radius,life:.66,color:a.color});
 const chain=p===0?hit.filter(e=>e.freeze>0).length:0;
 if(chain){s.comboBest=Math.max(s.comboBest,chain);s.combo={hits:chain,until:s.last+2.2};}
 const mf=metaFlags(s.meta);
 for(const e of hit){if(p===1){e.freeze=Math.max(e.freeze,2.4+mf.freeze);if(boardFor(s).rampage&&e.type===3&&e.hp<=e.max/2)s.stoppedBoss=true;}damage(s,e,p===0?(e.freeze>0?186:134)*(1+mf.comet):12,null,p===0&&e.freeze>0?'frozen-comet':null);}
 return true;
}
function award(s,id){if(!s.practice&&!s.relay&&!s.awards.includes(id))s.awards.push(id);}
export function fieldLine(s,speaker,text,delay=0){
 if((s.lineTimes[speaker]??-Infinity)+delay>s.fieldClock)return;
 s.lineTimes[speaker]=s.fieldClock;
 s.dialogue={speaker,text,seq:++s.lineSeq,until:s.fieldClock+3.6};
}
function towerLine(s,kind,event){
 if(event==='attack'&&s.dialogue?.until>s.fieldClock)return;
 fieldLine(s,TOWERS[kind].name,TOWER_LINES[kind][event],event==='attack'?23:0);
}
function fx(s,type,o){if(s.fx.length>=175)s.fx.shift();s.fx.push({type,max:o.life,...o});}
// Cue metadata lives on transient visual events, never on saved progress.
const lightImpact=type=>isArmored(type)?'ricochet':isFlying(type)?'airHit':'dustHit';
const heavyImpact=type=>isArmored(type)?'blastArmor':'blastDirt';
function damage(s,e,d,t,source=null){if(e.hp<=0)return;e.flash=.13;const dealt=Math.min(e.hp,d);if(t)t.damage+=dealt;
 if(t?.id&&t===s.hero){t.xp+=dealt;const level=HERO_XP.findLastIndex(x=>x<=t.xp)+1;
  if(level>t.level){t.level=level;fx(s,'signal',{x:t.x,y:t.y,r:45,life:.55,color:heroSpec(t).color,sound:'hero'});if(level===2)fieldLine(s,heroSpec(t).name,'Habilidad lista. Tú das la orden.');}
 }
 e.hp-=d;if(e.hp<=0){objectiveKill(s,e,source);if(t)t.kills++;s.kills++;if(e.type===3)award(s,'boss');if(isFlying(e.type)&&++s.airKills>=5)award(s,'air');const bounty=EN[e.type].gold;s.cash+=bounty;if(s.supplyLog){s.supplyLog.bounty+=bounty;const previous=s.fx.find(f=>f.type==='supplies'&&f.life>.30&&Math.hypot(f.x-e.x,f.y-e.y)<42);if(previous)previous.value+=bounty;else fx(s,'supplies',{x:e.x,y:e.y,value:bounty,life:.85});}s.energy=Math.min(100,s.energy+.66);fx(s,'crack',{x:e.x,y:e.y,r:e.type===3?32:19,life:.47,color:e.type>=2?'#ffb05f':'#ffe79a',sound:isFlying(e.type)?'airFall':isArmored(e.type)?'crush':'silent'});}}
// These effects never alter the passive stats of the existing towers.
const BARRAGE_RADIUS=54;
// Maneuvers start within basic attack range. Splash and chain still extend around the first target.
export const maneuverRange=(s,t)=>stats(t,metaFlags(s.meta)).range;
function tacticPlan(s,i){
 const t=s.towers[i];if(s.phase!=='wave'||s.tacticUsed||t?.lvl!==2)return null;
 const a=tacticSpec(t);if(!a)return null;
 const [x,y]=boardFor(s).pads[i],range=maneuverRange(s,t),visible=s.enemies.filter(e=>e.hp>0&&e.y>=5&&canHitType(t.kind,e.type));
 const inRange=visible.filter(e=>Math.hypot(e.x-x,e.y-y)<=range);
 if(!inRange.length)return null;
 const priority=(a,b)=>(s.paths[a.lane].length-a.d)-(s.paths[b.lane].length-b.d)||a.id-b.id;
 const armored=(a,b)=>Number(isArmored(b.type))-Number(isArmored(a.type))||priority(a,b);
 const nearby=(center,r)=>visible.filter(v=>v!==center&&(v.x-center.x)**2+(v.y-center.y)**2<=r**2).sort(priority);
 switch(a.kind){
  case 'snipe':case 'impact': {const core=inRange.sort(a.kind==='impact'?(a,b)=>Number(b.type===3)-Number(a.type===3)||armored(a,b):armored)[0];return {hit:[core],core,a};}
  case 'burst': {const hit=inRange.filter(e=>isLight(e.type)).sort(priority).slice(0,3);return hit.length?{hit,core:hit[0],a}:null;}
  case 'barrage': {
   let core=inRange.sort(priority)[0],hit=[core,...nearby(core,BARRAGE_RADIUS)];
   for(const e of inRange.slice(1)){const group=[e,...nearby(e,BARRAGE_RADIUS)];if(group.length>hit.length){core=e;hit=group;}}
   return {hit,core,a};}
  case 'chain': {
   let core=inRange.sort(priority)[0],hit=[core,...nearby(core,CHAIN_RADIUS).slice(0,2)];
   for(const e of inRange.slice(1)){if(hit.length===3)break;const group=[e,...nearby(e,CHAIN_RADIUS).slice(0,2)];if(group.length>hit.length){core=e;hit=group;}}
   return {hit,core,a};}
  default:return {hit:inRange,core:null,a};
 }
}
export const tacticTargets=(s,i)=>tacticPlan(s,i)?.hit.length??0;
export function activateTactic(s,i){
 const p=tacticPlan(s,i);if(!p)return 0;
 const {hit,core,a}=p,t=s.towers[i],[x,y]=boardFor(s).pads[i],{color,value}=a;
 s.tacticUsed=true;s.lastTactic={name:a.name,count:hit.length};
 if(a.kind==='snipe'||a.kind==='burst')for(const e of hit){fx(s,'shot',{pad:i,x,y:y-18,ex:e.x,ey:e.y-5,life:.36,color,sound:'silent'});damage(s,e,a.kind==='snipe'&&!isArmored(e.type)?Math.round(value*.55):value,t);}
 else if(a.kind==='barrage'||a.kind==='impact'){fx(s,'shell',{pad:i,x,y:y-21,ex:core.x,ey:core.y,r:a.kind==='impact'?22:BARRAGE_RADIUS,life:.58,color,sound:'silent'});for(const e of hit)damage(s,e,value,t);}
 else if(a.kind==='chain'){fx(s,'zap',{pad:i,x,y:y-30,ex:core.x,ey:core.y-7,life:.32,color,sound:'silent'});for(const e of hit){if(e!==core)fx(s,'zap',{x:core.x,y:core.y-7,ex:e.x,ey:e.y-7,life:.32,color,sound:'silent'});damage(s,e,value,t);}}
 else {fx(s,'pulse',{x,y,r:maneuverRange(s,t),life:.83,color});
  for(const e of hit){const slow=slowAgainst(e.type,FIELD_SPEED,value);e.tacticSlow=Math.max(e.tacticSlow??0,slow.duration);e.tacticSpeed=slow.speed;}}

 return hit.length;
}
const OASIS_CACHE=Object.freeze({name:'Carga del atajo',x:425,y:566,r:83,kind:'charge',lane:1,lightDamage:28,armorDamage:16,maxTargets:5});
const OASIS_DEVICES=Object.freeze([...MAPS[2].device,OASIS_CACHE]);
export const mapDevices=s=>isAssault(s)?OASIS_DEVICES:boardFor(s).device;
export const deviceDescription=d=>d.kind==='hold'?'Detiene 2,1 s':d.kind==='charge'?`${d.lightDamage} de daño · ${d.armorDamage} a coraza · máx. ${d.maxTargets}`:'Golpea en área';
const deviceInWave=(s,i)=>s.phase==='wave'&&s.deviceUsed===null?mapDevices(s)[i]:null;
const inDeviceRange=(s,e,d)=>!isFlying(e.type)&&e.hp>0&&e.y>=5&&e.y<=boardHeight(s)&&(d.lane===undefined||e.lane===d.lane)&&(e.x-d.x)**2+(e.y-d.y)**2<=d.r**2;
const deviceHit=(s,i)=>{
 const d=deviceInWave(s,i);
 if(!d)return [];
 const inRange=s.enemies.filter(e=>inDeviceRange(s,e,d));
 return d.maxTargets?inRange.sort((a,b)=>b.d-a.d||a.id-b.id).slice(0,d.maxTargets):inRange;
};
export const deviceTargets=(s,i)=>deviceHit(s,i).length;
export function deviceReady(s,i){
 const d=deviceInWave(s,i);
 return !!d&&s.enemies.some(e=>inDeviceRange(s,e,d));
}
export function activateDevice(s,i){
 const hits=deviceHit(s,i);if(!hits.length)return 0;
 const d=mapDevices(s)[i];s.deviceUsed=i;
 for(const e of hits){if(d.kind==='hold')e.mapHold=2.1;else damage(s,e,isArmored(e.type)?d.armorDamage??35:d.lightDamage??55,null);}
 fx(s,d.kind==='hold'?'gateDrop':'surge',{x:d.x,y:d.y,r:d.r,life:.82,color:d.kind==='hold'?'#aeffe7':'#ffd091'});
 return hits.length;
}
// Called immediately after start() sets the spawn queue.
// An in-memory copy from before any choices for the wave. Replay the same radio
// choice, if any, so resources and the enemy formation remain consistent.
export function practiceFrom(prep,failed){
 if(!prep||!failed||failed.phase!=='lost'||prep.phase!=='prep'||prep.map!==failed.map||prep.wave!==failed.wave||!failed.queue?.length)return null;
 const copy=structuredClone(prep);
 const transmission=transmissionFor(copy);
 const choice=transmission&&failed.story.log.find(entry=>entry.id===transmission.id);
 if(choice)chooseTransmission(copy,transmission.options.findIndex(option=>option.label===choice.choice));
 if(copy.map===FORK_MAP){chooseFork(copy,failed.fork);}
 copy.practice=true;
 copy.practiceQueue=structuredClone(failed.queue);
 copy.practiceAttack=failed.queue.map((q,i,queue)=>[q.type,q.at-(i?queue[i-1].at:failed.wave===1?.17:.48),q.lane]);
 copy.awards=[];
 return copy;
}
export const waveLaunchCue=s=>s.queue.some(({type})=>type===3)?'boss':'wave';
export function start(s){if(s.phase!=='prep'||s.reward)return false;const group=waveComposition(s);let at=s.wave===1?.17:.48;const spacing=1-campaignEnemyPressure(s)*.4;s.queue=s.practiceQueue?structuredClone(s.practiceQueue):group.map(([type,gap,lane],i)=>({type,at:(at+=gap*spacing),lane:laneFor(s,i,lane)}));s.phase='wave';if(s.convoy)s.convoy.pending={at:2.2};if(logisticsTrial(s)&&!s.practice&&s.wave>=2&&s.wave<limit(s))s.supplyLog={opening:s.cash,low:s.cash,spent:0,bounty:0};else delete s.supplyLog;s.relocation=null;s.last=0;s.cue=0;s.roundLeaks=s.leaks;s.holdBanner=false;s.combo=null;s.radio=null;s.radioUsed=false;s.tacticUsed=false;s.lastTactic=null;s.deviceUsed=null;const lanes=forecast(s);mapPaths(s).forEach((p,i)=>{if(lanes[i].some(Boolean))fx(s,'arrival',{x:p[0][0],y:30,r:28,life:.92,color:'#ffda8c'});});return true;}
function spawn(s,a){const base=enemyStats(s,a.type),hp=base.hp,r=s.paths[a.lane],start=position(r,0);s.enemies.push({id:++s.nextId,type:a.type,lane:a.lane,d:0,x:start[0],y:start[1],a:start[2],hp,max:hp,sprint:base.sprint,speed:base.speed*(s.map===2&&a.lane===1?.90:1),slow:1,slowTime:0,freeze:0,flash:0});if(a.type===3)fx(s,'arrival',{x:start[0],y:25,life:.72,color:'#ff9879',sound:'colossus'});}
// Each slow strength has its own expiry; weaker hits never extend a stronger effect.
function applySlow(e,speed,duration){
 const result=slowAgainst(e.type,speed,duration);
 const active=e.slows??=[];
 const same=active.find(v=>v.speed===result.speed);
 if(same)same.duration=Math.max(same.duration,result.duration);else active.push(result);
 syncSlow(e);
}
function syncSlow(e){
 const a=e.slows?.reduce((best,v)=>!best||v.speed<best.speed?v:best,null);
 e.slow=a?.speed??1;e.slowTime=a?.duration??0;
}
export function squadProfile(t){
 return !t||t.kind!==3?null:t.lvl===2&&t.branch===0?{hp:115,respawn:4}:t.lvl===2&&t.branch===1?{hp:65,respawn:6}:{hp:75,respawn:6};
}
export function barracksPost(s,i){
 const pad=boardFor(s).pads[i];if(!pad)return null;
 const [x,y]=pad;let best=null;
 s.paths.forEach((r,lane)=>r.seg.forEach(seg=>{
  const d=clamp(seg.start+((x-seg.x)*(seg.u-seg.x)+(y-seg.y)*(seg.v-seg.y))/seg.d,50,r.length-65);
  const [a,b]=position(r,d),rank=Math.hypot(a-x,b-y);if(!best||rank<best.rank)best={lane,d,rank};
 }));
 return best;
}
export function squadPreview(s,i){const best=barracksPost(s,i);if(!best)return [];
 return Array.from({length:3},(_,n)=>{
  const r=s.paths[best.lane],d=clamp(best.d+(n-1)*25,44,r.length-64),[x,y,a]=position(r,d);
  return {lane:best.lane,d,x:x+Math.sin(a)*(n%2?11:-11),y:y-Math.cos(a)*(n%2?11:-11),enemy:null,ready:0,cool:0,enemyCool:0};
 });
}
function rallyBarracks(s,i){const t=s.towers[i];if(t?.kind===3)t.squad=squadPreview(s,i).map(g=>({...g,hp:squadProfile(t).hp}));}
export function squadActors(s){return s.towers.flatMap(t=>t?.squad?.filter(g=>g.hp>0).map(g=>({...g,max:squadProfile(t).hp}))??[]);}
function matchBarracks(s,dt){
 if(!s.towers.some(t=>t?.kind===3)){
  for(const e of s.enemies){if(e.blocked)e.blocked=false;if(e.windup>0)e.windup=0;}
  return;
 }
 const seen=new Set();
 const living=new Map(s.enemies.filter(e=>e.hp>0&&!isFlying(e.type)&&e.type!==3).map(e=>[e.id,e]));
 for(const e of s.enemies)e.blocked=false;
 for(const t of s.towers){if(t?.kind!==3)continue;
  const p=squadProfile(t);
  for(const g of t.squad){
   if(g.hp<=0){g.ready=Math.max(0,g.ready-dt);if(g.ready>0)continue;g.hp=p.hp;}
   let e=living.get(g.enemy);
   if(!e||seen.has(e.id)){g.enemy=null;e=null;
    for(const foe of living.values()){
     if(seen.has(foe.id)||foe.lane!==g.lane||foe.d<g.d-17||foe.d>g.d+7)continue;
     if(!e||foe.d>e.d)e=foe;
    }
    if(e){g.enemy=e.id;g.enemyCool=.38;g.cool=0;if(e.windup>0)e.windup=0;}
   }
   if(e){seen.add(e.id);e.blocked=true;}
  }
  if(t.squad.every(g=>g.hp>0&&g.enemy!==null))award(s,'line');
 }
 // Un aviso solo vive mientras el enemigo sigue bloqueado por el soldado que lo anunció.
 for(const e of s.enemies)if(!e.blocked&&e.windup>0)e.windup=0;
}
function fireBarracks(s,dt){
 for(const [i,t] of s.towers.entries()){
  if(t?.kind!==3)continue;
  const p=squadProfile(t),a=shotProfile(s,t,i);
  for(const g of t.squad){
   if(g.hp<=0||g.enemy===null)continue;
   const e=s.enemies.find(e=>e.id===g.enemy&&e.hp>0);if(!e){g.enemy=null;continue;}
   g.cool-=dt;g.enemyCool-=dt;
   if(g.cool<=0){g.cool=a.baseInterval*(a.boosted?RADIO.interval:1);towerLine(s,3,'attack');fx(s,'shot',{x:g.x,y:g.y-13,ex:e.x,ey:e.y-7,life:.11,color:TOWERS[3].color,sound:'infantry',impact:lightImpact(e.type)});damage(s,e,enemyHit(a,e.type),t);}
   const strike=()=>{g.enemyCool=.68;g.hp=Math.max(0,g.hp-([13,10,27,55,24,0,21,12][e.type]??16));
    // Read-only audio signal, separate from visuals and damage. Newest clash wins if hits coincide.
    s.enemyAudio={at:s.fieldClock};
    if(g.hp===0){g.ready=p.respawn;g.enemy=null;e.blocked=false;fx(s,'crack',{x:g.x,y:g.y,r:17,life:.37,color:'#b0d7bb'});}};
   if(e.hp>0&&attackCue(s)){
    if(e.freeze>0){
     if(e.windup>0){e.windup=0;g.enemyCool=.68;} // Congelar durante el aviso corta la acometida.
     if(g.enemyCool<ATTACK_WINDUP)g.enemyCool=ATTACK_WINDUP; // Tras una congelación el golpe siempre vuelve a anunciarse.
    }else{
     if(g.enemyCool>0&&g.enemyCool<=ATTACK_WINDUP)e.windup=g.enemyCool;
     if(g.enemyCool<=0){if(e.windup>0)e.windup=0;strike();}
    }
   }else if(e.hp>0&&g.enemyCool<=0&&e.freeze<=0)strike();
  }
 }
}

function advanceEnemies(s,dt){
 for(const e of s.enemies){if(e.hp<=0)continue;const r=s.paths[e.lane];e.freeze-=dt;e.flash-=dt;if(e.slows){for(const slow of e.slows)slow.duration-=dt;e.slows=e.slows.filter(v=>v.duration>1e-9);syncSlow(e);}else e.slowTime-=dt;if(e.exposed>0)e.exposed=e.exposed-dt>1e-9?e.exposed-dt:0;if(e.mapHold>0)e.mapHold=Math.max(0,e.mapHold-dt);if(e.tacticSlow>0)e.tacticSlow=Math.max(0,e.tacticSlow-dt);if(e.type===CENTELLA&&e.burstAt===undefined&&e.d>=r.length*.48&&e.freeze<=0&&!(e.mapHold>0)&&!e.blocked)e.burstAt=s.last;const burst=e.type===CENTELLA&&e.burstAt!==undefined&&s.last-e.burstAt>=.8&&s.last-e.burstAt<=2.45?1.52:1;if(!e.blocked&&!e.escortHold&&e.freeze<=0&&!(e.mapHold>0))e.d+=dt*e.speed*burst*scoutPace(e,r,dt)*(boardFor(s).rampage&&e.type===3&&e.hp<=e.max/2?1.65:1)*(Math.min(e.tacticSlow>0?e.tacticSpeed:1,e.slowTime>0?e.slow:1));if(e.d>=r.length-49){e.escaped=true;s.leaks++;if(e.lane===boardFor(s).gateLane)s.gateLeaks++;if(s.hp>0){s.lastLeakType=e.type;s.lastLeakLane=e.lane;damageBase(s,EN[e.type].hurt);if(s.lastLeakDamage>0)fx(s,'breach',{x:239,y:boardHeight(s)-35,r:48,life:.54,color:'#ff927c'});}continue;}if(e.boarded==null)[e.x,e.y,e.a]=position(r,e.d);}
 s.enemies=s.enemies.filter(e=>!e.escaped&&e.hp>0);
}
function fireTowers(s,dt){
 const escorts=s.enemies.filter(e=>e.type===ESCUDERO&&e.hp>0&&e.freeze<=0);
 // Apply marks after all towers fire so pad iteration cannot change same-tick damage.
 let newMarks;
 for(let i=0;i<s.towers.length;i++){const t=s.towers[i];if(!t||t.kind===3)continue;const [x,y]=boardFor(s).pads[i],a=shotProfile(s,t,i);t.cool=Math.max(0,t.cool-dt/(a.boosted?RADIO.interval:1));let chosen=null,max=-Infinity;
 // Leave a band wider than double rounding error at the boundary.
 // NaN and nonstandard ranges also use the original hypot comparison.
 const r2=a.range*a.range,near=r2*(1-1e-12),far=r2*(1+1e-12);
 const ordinaryRange=a.range>=1&&a.range<=1e6;
 for(const e of s.enemies){if(e.hp<=0||e.y<5||!canHitType(t.kind,e.type))continue;
 const dx=e.x-x,dy=e.y-y,d2=dx*dx+dy*dy;
 if(ordinaryRange&&d2>far)continue;
 if(!(ordinaryRange&&d2<near)&&Math.hypot(dx,dy)>a.range)continue;
 const remaining=e.d-s.paths[e.lane].length;let prio=remaining;
 if(e.boarded!=null)prio+=8000;
 if(t.order===1)prio=isArmored(e.type)?2000+Number(e.type===3)*2000+remaining:remaining;
 if(t.order===2)prio=2000*s.enemies.reduce((n,v)=>n+Number(v!==e&&v.hp>0&&v.y>=5&&canHitType(t.kind,v.type)&&(v.x-e.x)**2+(v.y-e.y)**2<=(a.splash||(a.chain?CHAIN_RADIUS:44))**2),0)+remaining;
 if(t.kind===0&&isFlying(e.type))prio+=10000;
 if(t.kind===ROCKET)prio+=isArmored(e.type)?20000+Number(e.type===3)*2000:0;
 if(t.kind===GUNNER&&!isArmored(e.type))prio+=10000;
 if(max<prio){max=prio;chosen=e;}}if(!chosen)continue;t.aim=Math.atan2(chosen.y-y,chosen.x-x);if(t.cool>0)continue;
 t.cool=a.baseInterval; const kind=t.kind;towerLine(s,kind,'attack');const ex=chosen.x,ey=chosen.y;const d=e=>enemyHit(a,e.type,e.exposed>0);
 if(kind===0){fx(s,'shot',{pad:i,x,y:y-18,ex,ey:ey-5,life:.12,color:'#ffe5a2',sound:t.lvl===2?(t.branch===0?'rifle':'rapid'):'shot',impact:lightImpact(chosen.type)});damage(s,chosen,d(chosen),t);}
 if(kind===GUNNER){
  t.gunnerShotAt=s.fieldClock;
  const group=[chosen,...s.enemies.filter(e=>e!==chosen&&e.hp>0&&e.y>=5&&!isFlying(e.type)&&Math.hypot(e.x-x,e.y-y)<=a.range&&Math.hypot(e.x-ex,e.y-ey)<=29).sort((u,v)=>Number(isArmored(u.type))-Number(isArmored(v.type))||Math.hypot(u.x-ex,u.y-ey)-Math.hypot(v.x-ex,v.y-ey)||u.id-v.id).slice(0,a.burst-1)];
  group.forEach((e,j)=>{fx(s,'shot',{pad:i,x,y:y-19,ex:e.x,ey:e.y-5,life:.12,color:j?'#ffd391':'#fff1ad',sound:j?'silent':'rapid',impact:!j?lightImpact(e.type):undefined});damage(s,e,d(e)*(j?.70:1),t);});
 }
 if(kind===ROCKET||kind===ALLIED_TANK){fx(s,'shell',{pad:i,x,y:y-24,ex,ey:ey-6,r:kind===ROCKET?16:10,life:kind===ROCKET?.31:.23,color:TOWERS[kind].color,sound:kind===ROCKET?'rocket':'tankGun',impact:heavyImpact(chosen.type),impactDelay:kind===ROCKET?.079:.040});damage(s,chosen,d(chosen),t);}
 if(kind===1){fx(s,'shell',{pad:i,x,y:y-21,ex,ey,r:a.splash,life:.31,color:'#ffd385',impact:heavyImpact(chosen.type),impactDelay:.055});for(const e of s.enemies){const dist=Math.hypot(e.x-ex,e.y-ey);if(e.y>=5&&!isFlying(e.type)&&dist<=a.splash)damage(s,e,d(e)*(dist<=MORTAR_CORE?1:MORTAR_EDGE),t);}}
 if(kind===2){fx(s,'zap',{pad:i,x,y:y-30,ex,ey:ey-7,life:.18,color:'#a9f3ff',sound:a.chain?'teslaChain':'zap'}); const chill=e=>applySlow(e,a.slow,a.slowTime);chill(chosen);damage(s,chosen,d(chosen),t); if(a.chain){
 const dist=e=>(e.x-ex)**2+(e.y-ey)**2;
 for(const e of s.enemies.filter(e=>e!==chosen&&e.hp>0&&e.y>=5&&dist(e)<=CHAIN_RADIUS**2).sort((u,v)=>dist(u)-dist(v)||u.id-v.id).slice(0,a.chain)){
  fx(s,'zap',{x:ex,y:ey-7,ex:e.x,ey:e.y-5,life:.18,color:'#c6a6ff',sound:'silent'});
  chill(e);damage(s,e,d(e)*CHAIN_DAMAGE,t);
  if(e.hp>0)(newMarks??=[]).push(e);
 }}}
 }
 if(newMarks)for(const e of newMarks)if(e.hp>0)e.exposed=EXPOSURE.duration;
}
function fireHero(s,dt){
 const h=s.hero;if(!h)return;
 if(h.id){
  const spec=heroSpec(h);h.abilityCool=Math.max(0,h.abilityCool-dt);h.cool=Math.max(0,h.cool-dt);
  if(updateHeroTravel(s,dt))return;
  const hit=heroTargets(s,spec.range,spec.air)[0];if(!hit)return;
  h.aim=Math.atan2(hit.y-h.y,hit.x-h.x);if(h.cool>0)return;
  h.cool=spec.interval;const d=spec.damage*(1+.13*(h.level-1));
  fx(s,spec.blast?'shell':spec.pierce?'zap':'shot',{x:h.x,y:h.y-17,ex:hit.x,ey:hit.y-6,r:spec.blast,life:.23,color:spec.color,sound:spec.blast?'shell':spec.pierce?'zap':'rifle',impact:spec.blast?heavyImpact(hit.type):!spec.pierce?lightImpact(hit.type):undefined,impactDelay:spec.blast?.052:undefined});
  if(spec.slow&&!isArmored(hit.type))applySlow(hit,spec.slow,1.0);
  damage(s,hit,d*(isArmored(hit.type)&&!spec.pierce?.70:1),h);
  if(spec.blast)for(const e of s.enemies)if(e!==hit&&e.hp>0&&e.y>=5&&!isFlying(e.type)&&Math.hypot(e.x-hit.x,e.y-hit.y)<=spec.blast)damage(s,e,d*.40,h);
  return;
 }
 if(h.lane===null)return;
 h.lock=Math.max(0,h.lock-dt);h.cool=Math.max(0,h.cool-dt);
 if(h.to!==null){h.travel=Math.max(0,h.travel-dt);if(h.travel===0){h.lane=h.to;h.to=null;h.aim=h.lane===0?Math.PI:0;}return;}
 const [x,y]=HERO.posts[h.lane];let hit=null;
 for(const e of s.enemies){if(e.lane!==h.lane||e.hp<=0||e.y<5||Math.hypot(e.x-x,e.y-y)>HERO.range)continue;if(!hit||e.d>hit.d)hit=e;}
 if(!hit)return;h.aim=Math.atan2(hit.y-y,hit.x-x);if(h.cool>0)return;
 h.cool=HERO.interval;fx(s,'shot',{x,y:y-18,ex:hit.x,ey:hit.y-6,life:.16,color:'#f5c3ff',sound:'rifle',impact:lightImpact(hit.type)});
 if(!isArmored(hit.type))applySlow(hit,HERO.slow,HERO.slowTime);
 damage(s,hit,HERO.damage*(isArmored(hit.type)? .35:1),h);
}
export function step(s,dt){s.fieldClock+=dt;if(s.phase==='prep')updateHeroTravel(s,dt);for(const f of s.fx)f.life-=dt;s.fx=s.fx.filter(f=>f.life>0);
 if(s.convoy&&s.phase==='prep')advanceConvoy(s,dt,false);
 if(s.phase!=='wave')return;
 if(s.convoy){advanceConvoy(s,dt,true);if(s.phase!=='wave')return;}
 if(isAssault(s)&&!s.practice&&s.hp<=3&&!s.holdBanner&&s.wave>1){s.holdBanner=true;fx(s,'shield',{x:boardFor(s).baseX??239,y:boardHeight(s)-27,r:29,life:.86,color:'#f3d492'});}
 const mf=metaFlags(s.meta);
 s.energy=Math.min(100,s.energy+dt*2.27*(1+mf.regen));s.last+=dt;if(s.radio&&s.last>=s.radio.until)s.radio=null;
 while(s.cue<s.queue.length&&s.queue[s.cue].at<=s.last)spawn(s,s.queue[s.cue++]);
 matchBarracks(s,dt);advanceEnemies(s,dt);
 if(s.hp<=0){if(s.objective)s.objective.result='breach';s.phase='lost';return;}
 if(s.objective?.id==='hunt'&&updateObjective(s,0))return;
 fireBarracks(s,dt);fireTowers(s,dt);fireHero(s,dt);
 s.enemies=s.enemies.filter(e=>e.hp>0);
 if(s.objective){
  if(updateObjective(s,dt)&&s.phase==='won')fx(s,'surge',{x:boardFor(s).baseX??239,y:boardHeight(s)-48,r:73,life:.85,color:'#b4f4b3'});
  return; // Running out of incoming enemies is not an objective win.
 }
 const convoyBusy=!!s.convoy&&(s.convoy.pending||s.convoy.trucks.length>0);if(s.enemies.length===0&&s.cue===s.queue.length&&!convoyBusy){const clean=s.leaks===s.roundLeaks;if(clean)s.cleanWaves++;if(s.convoy&&!s.practice&&s.wave===limit(s)){s.phase=s.convoy.arrived>=2?'won':'lost';if(s.phase==='won')fx(s,'surge',{x:boardFor(s).baseX??239,y:boardHeight(s)-(boardFor(s).baseX!=null?48:40),r:73,life:.85,color:'#b4f4b3'});}else if(s.practice||s.wave===limit(s)){s.phase='won';fx(s,'surge',{x:boardFor(s).baseX??239,y:boardHeight(s)-(boardFor(s).baseX!=null?48:40),r:73,life:.85,color:'#b4f4b3'});}else {const base=29+s.wave*3+mf.waveCash,ledger=s.supplyLog?waveEarnings(s,base):null;s.cash+=base+(ledger?.bonus??0);s.energy=Math.min(100,s.energy+8);const material=materialAfter(s.wave);s.materials[material]++;s.reward={wave:s.wave,clean,material,...(ledger?{ledger}:{}),...(isAssault(s)&&s.holdBanner?{held:true}:{})};if(s.siege&&s.wave===siegePhaseLength(s.map)){s.cash+=SIEGE_PHASE_BONUS;s.materials.brass++;s.reward.phase=2;fx(s,'surge',{x:boardFor(s).baseX??239,y:boardHeight(s)-(boardFor(s).baseX!=null?48:40),r:61,life:.8,color:'#ffe9a8'});}s.reserve=false;s.combo=null;s.radio=null;s.wave++;s.phase='prep';for(const t of s.towers)if(t?.squad){const p=squadProfile(t);t.squad.forEach(g=>{g.enemy=null;g.hp=p.hp;g.ready=0;});}if(s.hero){const h=s.hero;if(h.id)h.abilityCool=0;if(h.to!==null)h.lane=h.to;h.to=null;h.travel=0;h.lock=0;h.cool=0;}}}
                          }
