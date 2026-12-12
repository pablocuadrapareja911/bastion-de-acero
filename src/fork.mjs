// A taller board at the original scale. The player picks the central road
// before each wave; east and west never move.
export const FORK_MAP=9;
export const FORK_HEIGHT=980;
export const FORK_NAMES=['Acueducto','Talleres'];
export const FORK_ROUTES=[
 [[240,-20],[240,142],[153,228],[153,395],[104,490],[104,660],[160,740],[160,835],[239,909],[239,1007]],
 [[240,-20],[240,142],[318,217],[318,347],[226,438],[226,530],[317,611],[317,783],[239,909],[239,1007]],
];
export const FORK={
 name:'Cuenca del Cruce',tag:'CUENCA · TRES FRENTES',height:FORK_HEIGHT,
 desc:'Mapa grande de tres frentes. Cambia la ruta central antes de cada oleada y elige dónde defender: en el desvío, en los flancos o en la unión.',seed:921,
 theme:['#9fae87','#4c645b','#cec69d','#548980','#c2ae82'],entrances:['Ladera oeste','Cruce central','Patio este'],tips:[0,2,4],
 routes:[[[52,-20],[52,178],[91,247],[91,365],[53,436],[53,578],[130,675],[130,776],[192,824],[239,909],[239,1007]],
  FORK_ROUTES[0],[[425,-20],[425,205],[363,282],[363,395],[424,456],[424,637],[366,697],[366,802],[239,909],[239,1007]]],
 pads:[[113,118],[190,151],[288,103],[365,160],[232,287],[45,335],[291,409],[366,484],[110,549],[184,605],[384,593],[442,709],[70,724],[232,733],[285,839],[409,847]],
 river:[[-20,477],[101,465],[185,489],[270,503],[375,462],[508,458]],
 device:[{name:'Compuerta del acueducto',x:106,y:465,r:82,kind:'hold'},{name:'Grúa de los talleres',x:306,y:650,r:85,kind:'impact'}],
};
