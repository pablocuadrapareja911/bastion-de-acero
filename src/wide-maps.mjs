// Outer posts use the same world units as the routes. Slot order stays stable;
// side posts are placed to cover an actual approach rather than empty terrain.
const flanks=[null,
 [[-11,104],[489,93]], // Paso Helado: an early trail watch and a long-range ridge.
 [[-5,488],[516,166]], // Oasis: western cistern battery and counter to the eastern shortcut.
 [[-25,106],[502,97]], // Marea: a post on each outer dyke.
 [[-23,277],[504,279]], // Fundición: the two service yards watch their own railway.
 [[-19,91],[498,100]], // Delta: the two sidings cover opposite approaches.
 [[-26,89],[503,109]], // Eco: high ground at both gorge entrances.
 [[-26,106],[504,115]], // Alba: pads on the outside of the two hangar lanes.
 [[-12,98],[493,93]], // Faro: two harbour approaches, before the causeway.
 [[-45,144],[518,145]], // Cuenca: guard the terraces independently of the central switch.
];
export const WIDE_LEFT=-150;
export const WIDE_WIDTH=780;
export function widenMaps(maps){return maps.map((m,i)=>!flanks[i]?m:{...m,left:WIDE_LEFT,width:WIDE_WIDTH,cap:m.pads.length,pads:[...m.pads,...flanks[i]]});}
