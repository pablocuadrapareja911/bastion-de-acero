import {useRef,useState} from 'react';
import {decodeSave,encodeSave,MAX_SAVE,planImport} from './save-transfer.mjs';

type Entry={medals:number;hp:number;kills:number};
export type Save={hero:string;sound:boolean;records:Record<string,Entry>;relay:{leaks:number;hp:number}|null;awards:string[];upgrades:string[]};
export type ImportPlan=ReturnType<typeof planImport>;
export function SaveTransfer({current,ready,onImport}:{current:Save;ready:boolean;onImport:(plan:ImportPlan)=>Promise<string>}){
 const [code,setCode]=useState(''),[copyStatus,setCopyStatus]=useState('');
 const [pasting,setPasting]=useState(false),[raw,setRaw]=useState(''),[incoming,setIncoming]=useState<Save|null>(null);
 const [importing,setImporting]=useState(false), inFlight=useRef(false);
 const [preferences,setPreferences]=useState(false),[error,setError]=useState(''),[result,setResult]=useState('');
 const fileInput=useRef<HTMLInputElement>(null),revision=useRef(0);
 const canShareFiles=(()=>{try{return typeof navigator.canShare==='function'&&navigator.canShare({files:[new File(['{}'],'x.json',{type:'application/json'})]});}catch{return false;}})();
 const plan=(()=>{try{return incoming?planImport(current,incoming,{preferences}):null;}catch{return null;}})();
 const hasChanges=plan&&Object.values(plan.changes).some(Boolean);
 function clearReview(){revision.current++;setIncoming(null);setPreferences(false);setError('');setResult('');}
 async function copy(){
  try{await navigator.clipboard.writeText(code);setCopyStatus('Código copiado.');}
  catch{setCopyStatus('No se pudo copiar. Selecciona el código y cópialo a mano.');}
 }
 async function saveFile(){
  setCopyStatus('');
  try{
   const file=new File([code],'bastion-progreso.json',{type:'application/json'});
   if(canShareFiles){
    try{await navigator.share({files:[file]});setCopyStatus('Copia compartida.');return;}
    catch(err){if(err instanceof Error&&err.name==='AbortError')return;}
   }
   const url=URL.createObjectURL(file);
   const link=document.createElement('a');
   link.href=url;link.download=file.name;link.click();
   setTimeout(()=>URL.revokeObjectURL(url),1000);
   setCopyStatus('Copia guardada. La encontrarás en las descargas de este navegador.');
  }catch{setCopyStatus('No se pudo guardar el archivo. Usa «Copiar código» en su lugar.');}
 }
 function prepare(){
  setCopyStatus('');
  try{setCode(encodeSave(current));}
  catch{setCode('');setCopyStatus('No se pudo preparar el código. Tu progreso sigue intacto.');}
 }
 function review(text:string){
  clearReview();
  try{setIncoming(decodeSave(text));}
  catch(err){setError(err instanceof Error?err.message:'No se pudo leer la copia.');}
 }
 async function readFile(file:File){
  clearReview();setRaw('');setPasting(false);
  if(file.size>MAX_SAVE){setError('La copia es demasiado grande.');return;}
  const reading=revision.current;
  try{const text=await file.text();if(reading===revision.current)review(text);}
  catch{if(reading===revision.current)setError('No se pudo leer el archivo.');}
 }
 async function apply(){
  if(!plan||!hasChanges||inFlight.current)return;
  const reviewed=revision.current;inFlight.current=true;setImporting(true);
  const status=await onImport(plan);
  inFlight.current=false;setImporting(false);if(revision.current!==reviewed)return;
  if(status!=='saved'){
   const messages:Record<string,string>={stale:'El progreso de este navegador cambió en otra pestaña. Recarga el juego antes de volver a importar.',unavailable:'No se pudo guardar la copia. Revisa si el navegador permite el almacenamiento y vuelve a intentarlo.',incomplete:'No se pudo completar la importación ni restaurar todos los datos. Conserva el código original y recarga para comprobar qué se guardó.'};
   setError(messages[status]??messages.unavailable);return;
  }
  const skipped=plan.skippedUpgrades;
  clearReview();setCode('');setCopyStatus('');setRaw('');setPasting(false);
  setResult(skipped?'Progreso importado. Tus mejoras anteriores siguen intactas; no se añadieron las mejoras de la copia que faltaban.':'Progreso importado y guardado en este navegador.');
 }
 return <details className="ba-transfer">
  <summary>Trasladar progreso</summary>
  <p>Pasa tus medallas, marca de Relevo, mejoras, logros y preferencias de una versión de Bastión a otra. La copia no incluye la partida que guardas entre oleadas en Pausa, que se queda en este navegador. La copia no se envía a ningún servidor.</p>
  <ol className="ba-transfer-steps">
   <li>En el dispositivo que tiene tu progreso: pulsa «Preparar código» y después «{canShareFiles?'Compartir copia':'Guardar copia'}». Envíate el archivo como prefieras, por ejemplo por WhatsApp o Drive.</li>
   <li>En el que lo recibe: pulsa «Elegir copia», revisa lo que se añade y confirma.</li>
  </ol>
  <div className="ba-transfer-actions">
   <button className="ba-btn" type="button" disabled={!ready} onClick={prepare}>Preparar código</button>
   <button className="ba-btn" type="button" disabled={!ready} onClick={()=>{clearReview();setPasting(!pasting);setRaw('');}}>Pegar código</button>
   <button className="ba-btn" type="button" disabled={!ready} onClick={()=>fileInput.current?.click()}>Elegir copia</button>
  </div>
  <input ref={fileInput} type="file" hidden accept=".json,application/json,text/plain" aria-label="Archivo de progreso" onChange={e=>{const file=e.currentTarget.files?.[0];e.currentTarget.value='';if(file)void readFile(file);}}/>
  {!ready&&<p role="status">Cargando el progreso de este navegador…</p>}
  {code&&<>
   <label>Código de progreso<textarea rows={4} spellCheck={false} readOnly value={code}/></label>
   <div className="ba-transfer-actions">
    <button className="ba-btn" type="button" onClick={copy}>Copiar código</button>
    <button className="ba-btn" type="button" onClick={()=>void saveFile()}>{canShareFiles?'Compartir copia':'Guardar copia'}</button>
   </div>
  </>}
  {copyStatus&&<p role="status">{copyStatus}</p>}
  {pasting&&<>
   <label>Pega aquí el código<textarea rows={4} spellCheck={false} value={raw} maxLength={MAX_SAVE+1} onChange={e=>{clearReview();setRaw(e.target.value);}}/></label>
   <div className="ba-transfer-actions"><button className="ba-btn" type="button" disabled={!raw.trim()} onClick={()=>review(raw)}>Revisar copia</button></div>
  </>}
  {incoming&&<div className="ba-transfer-review" aria-label="Revisión de la copia">
   <p><strong>Revisa los cambios antes de importar</strong></p>
   <p>Se conservan tus mejores marcas, logros y mejoras.</p>
   {plan?<>
    <ul><li>Marcas de misión nuevas o mejores: {plan.changes.records}</li><li>Relevo: {plan.changes.relay?'marca nueva o mejor':'sin cambios'}</li><li>Logros nuevos: {plan.changes.awards}</li><li>Mejoras nuevas: {plan.changes.upgrades}</li></ul>
    {!!plan.skippedUpgrades&&<p>No hay puntos para combinar las mejoras. Se conservarán las de este navegador y no se añadirán las de la copia.</p>}
    <label className="ba-transfer-preferences"><input type="checkbox" checked={preferences} onChange={e=>{setError('');setPreferences(e.target.checked);}}/> Usar también el héroe y el sonido de la copia</label>
    {!hasChanges&&<p>La copia no añade progreso con estas opciones.</p>}
   </>:<p role="alert">No se pudo combinar la copia con el progreso de este navegador. No se ha cambiado nada.</p>}
   <div className="ba-transfer-actions">
    <button className="ba-btn ba-gold" type="button" disabled={!ready||!hasChanges||importing} onClick={()=>void apply()}>Importar progreso</button>
    <button className="ba-btn" type="button" onClick={clearReview}>Cancelar</button>
   </div>
  </div>}
  {error&&<p role="alert">{error}</p>}
  {result&&<p role="status">{result}</p>}
 </details>;
}
