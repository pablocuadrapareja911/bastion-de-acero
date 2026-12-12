// Campaign centerlines. Indices are the existing forecast, spawn and device lane IDs.
// The classic Delta relay puzzle does not use these in order to preserve its score.
export const ROAD_SURFACE=62;
export const ROAD_EDGE=70;
const layouts={
 1:{cut:[2,2],desc:'Dos cornisas independientes hasta el bastión. La barrera de hielo protege el carril este.',routes:[
  [[166,175],[171,316],[214,390],[205,472],[156,553],[165,627],[126,697],[126,773],[186,830],[239,866],[239,957]],
  [[286,182],[291,310],[304,380],[298,452],[295,504],[303,554],[330,625],[348,692],[348,765],[296,821],[239,866],[239,957]],
 ]},
 3:{cut:[4,4,1],desc:'Los diques y el canal central llegan al muelle por separado. La esclusa frena a quienes pasen cerca por el este o por el canal, sin abrir ni cerrar la compuerta.',routes:[
  [[111,458],[92,547],[142,619],[137,704],[154,757],[239,832],[239,927]],
  [[390,427],[367,498],[325,570],[386,650],[351,743],[239,832],[239,927]],
  [[240,340],[245,422],[260,500],[251,578],[243,655],[242,749],[239,832],[239,927]],
 ]},
 4:{cut:[5,5],desc:'Las vías siguen separadas hasta la puerta. La prensa cubre el oeste; el Coloso acelera a media vida.',routes:[
  [[170,480],[157,524],[160,590],[102,665],[132,749],[170,807],[239,853],[239,952]],
  [[316,497],[381,558],[384,638],[330,698],[330,756],[267,806],[239,853],[239,952]],
 ]},
 5:{cut:[6,6],desc:'Cada andén tiene su propia vía hasta el bastión. Solo puedes cerrar una barrera por oleada.',routes:[
  [[168,591],[134,671],[134,752],[181,805],[239,858],[239,952]],
  [[292,568],[283,617],[306,649],[344,672],[344,750],[298,805],[239,858],[239,952]],
 ]},
 6:{cut:[4,5,5],desc:'Las cornisas bordean la garganta y las tres sendas confluyen al pie del bastión. El derrumbe alcanza la garganta y parte de las cornisas.',routes:[
  [[143,409],[129,480],[89,553],[132,624],[126,690],[126,762],[188,832],[239,871],[239,967]],
  [[239,477],[239,634],[239,740],[239,871],[239,967]],
  [[351,489],[399,561],[344,623],[354,690],[354,768],[292,831],[239,871],[239,967]],
 ]},
 7:{cut:[5,2,5],desc:'La pista central es corta y recta. Los hangares tienen recorridos propios hasta la última curva. La barricada frena solo a los enemigos de tierra.',routes:[
  [[169,562],[204,616],[139,676],[139,751],[192,812],[239,856],[239,937]],
  [[239,625],[239,856],[239,937]],
  [[306,558],[273,618],[343,678],[343,750],[293,812],[239,856],[239,937]],
 ]},
 8:{cut:[6,5],desc:'Las dársenas se unen al pie del faro: el convoy occidental tarda más que la ruta del rompeolas. Los dos mecanismos comparten una carga.',routes:[
  [[186,543],[173,610],[125,673],[125,753],[170,806],[239,858],[239,952]],
  [[278,490],[265,547],[282,604],[296,663],[325,721],[325,785],[239,858],[239,952]],
 ]},
};
export function separateCampaignLanes(board,map){
 const layout=layouts[map];if(!layout)return board;
 return {...board,desc:layout.desc,routes:board.routes.map((lane,i)=>[...lane.slice(0,layout.cut[i]),...layout.routes[i]])};
}
