import {CAMPAIGN_IDS,EXPANSION_IDS} from './long-campaign.mjs';
import {RECOVERY_MAP,specialMission} from './special-missions.mjs';
import {MAPS,CONTRACTS,OPERATIONS,create,limit} from './engine.mjs';
import {FORK_MAP} from './fork.mjs';
import {pointsEarned,POINTS_MAX} from './upgrades.mjs';

export const campaignChapters=[
 {name:'El frente',maps:[0,1,2]},
 {name:'Marea y acero',maps:[3,4]},
 {name:'Vías y barrancos',maps:[5,6]},
 {name:'Cielo y costa',maps:[7,8]},
 {name:'Tras la señal',maps:[10,11,12]},
 {name:'El último bastión',maps:[13,14,15]},
];
export const siegeRule=map=>`Dos fases. Conservas defensas y materiales. ${MAPS[map].routes.length>1?'La segunda cambia los accesos y añade tropas de élite.':'El puente sigue siendo la única entrada; la segunda fase añade tropas de élite.'} Llega un Coloso extra al final.`;
const normalRule='La misión de campaña. Antes del asalto final, encontrarás nuevas combinaciones de enemigos y entradas. Las decisiones por radio cambian la siguiente oleada.';
export const campaignModes=['Normal','Veterano','Operación','Resistencia','Casual'];
export const resultKey=(map,mode)=>`${map}:${mode}`;
export const wonRecord=(records,map,mode)=>Number.isInteger(records[resultKey(map,mode)]?.medals)&&records[resultKey(map,mode)].medals>0&&records[resultKey(map,mode)].medals<=3;

export function campaignProgress(records){
 const cleared=MAPS.slice(0,RECOVERY_MAP).map((_,i)=>CAMPAIGN_IDS.includes(i)&&campaignModes.some(mode=>wonRecord(records,i,mode)));
 const next=CAMPAIGN_IDS.find(i=>!cleared[i])??null;
 const last=CAMPAIGN_IDS.findLastIndex(i=>cleared[i]);
 return {cleared,frontier:CAMPAIGN_IDS[Math.min(CAMPAIGN_IDS.length-1,last+1)],next,count:CAMPAIGN_IDS.filter(i=>cleared[i]).length};
}

export function routeLock(map,progress,free){
 if(!MAPS[map])return 'Misión no disponible.';
 if(map===FORK_MAP||!CAMPAIGN_IDS.includes(map))return free?null:'Disponible en Juego libre.';
 if(map===4&&!progress.cleared[3])return `Supera ${MAPS[3].name} para abrir esta misión.`;
 const prev=CAMPAIGN_IDS[CAMPAIGN_IDS.indexOf(map)-1];
 if(!free&&(map>progress.frontier||EXPANSION_IDS.includes(map)&&!progress.cleared[prev]))return `Supera ${MAPS[prev].name} para abrir esta misión.`;
 return null;
}

const basicModes=(map)=>specialMission(map)?[]:[
 {id:'Normal',name:'Normal',group:'Campaña',rule:normalRule,args:[false,false,null,false]},
 {id:'Veterano',name:'Veterano',group:'Campaña',rule:'Historia por radio, con enemigos más duros y menos vida para el bastión.',args:[true,false,null,false]},
 {id:'Casual',name:'Casual',group:'Campaña',rule:'Misma historia, con +6 de vida, +45 suministros iniciales y enemigos más lentos y frágiles. Tiene sus propias medallas.',args:[false,false,null,false,null,{casual:true}]},
 ...(OPERATIONS[map]?[{id:'Operación',name:OPERATIONS[map].name,group:'Operación',rule:OPERATIONS[map].rule,args:[false,true,null,false]}]:[]),
 ...(!EXPANSION_IDS.includes(map)?[{id:'Resistencia',name:'Resistencia',group:'Partida larga',rule:siegeRule(map),args:[false,false,null,true]}]:[]),
 ...CONTRACTS.filter(c=>c.map===map).map(c=>({id:`reto:${c.id}`,name:c.name,group:'Reto de campo',rule:c.rule,args:[false,false,c.id,false]})),
];
export const missionVariants=MAPS.map((_,map)=>(map===FORK_MAP?basicModes(map).filter(v=>v.id==='Normal'||v.id==='Veterano'):basicModes(map)).map(v=>({...v,waves:limit(create(map,...v.args))})));
export const replayLock=(map,variant,progress,free)=>map===FORK_MAP?null:routeLock(map,progress,free)??(!free&&!progress.cleared[map]&&variant.id!=='Normal'&&variant.id!=='Veterano'&&variant.id!=='Casual'?'Gana en este mapa para abrir sus variantes.':null);

// Derive rewards from existing best marks, so there is no claim ledger to migrate or farm.
export function fieldReward(record){
 const marks=record?.medals;
 return Number.isInteger(marks)&&marks>=1&&marks<=3 ? (marks===3?2:1) : 0;
}
export const maxCampaignPoints=POINTS_MAX+2*CONTRACTS.length;
export function campaignPoints(records){
 return pointsEarned(records,wonRecord)+CONTRACTS.reduce((total,c)=>total+fieldReward(records[resultKey(c.map,`reto:${c.id}`)]),0);
}
export function missionPointGain(records,map,mode,nextRecord){
 const key=resultKey(map,mode);
 if(map===FORK_MAP||!wonRecord({[key]:nextRecord},map,mode))return 0;
 if(mode.startsWith('reto:')){
  if(!CONTRACTS.some(c=>c.map===map&&`reto:${c.id}`===mode))return 0;
  return Math.max(0,fieldReward(nextRecord)-fieldReward(records[key]));
 }
 return Math.max(0,pointsEarned({...records,[key]:nextRecord},wonRecord)-pointsEarned(records,wonRecord));
}
