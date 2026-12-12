export const betterRecord=(a,b)=>!b||a.medals>b.medals||a.medals===b.medals&&(a.hp>b.hp||a.hp===b.hp&&a.kills>b.kills);

export function mergeRecords(base,played){
 const improved=Object.entries(played).filter(([key,entry])=>betterRecord(entry,base[key]));
 return improved.length?{...base,...Object.fromEntries(improved)}:base;
}

export function recordStorageText({status,ready},pending=false){
 if(!ready)return 'Cargando marcas…';
 if(status==='saving'||pending)return 'Guardando la marca…';
 if(status==='saved')return 'Las medallas y los desbloqueos se guardan en este navegador con tu cuenta. La partida en curso no se guarda.';
 return 'Las medallas nuevas y sus desbloqueos solo duran mientras el juego esté abierto. La partida en curso no se guarda.';
}

export function upgradeStorageText({status,ready},pending=false){
 if(!ready)return 'Cargando mejoras…';
 if(status==='saving'||pending)return 'Guardando las mejoras…';
 if(status==='saved')return 'Las mejoras se guardan en este navegador con tu cuenta.';
 return 'Las mejoras nuevas solo duran mientras el juego esté abierto.';
}
