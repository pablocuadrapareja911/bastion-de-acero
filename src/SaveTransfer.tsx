import {useState} from 'react';
import {CopyButton} from '@instinct/files';
import {encodeSave} from './save-transfer.mjs';

type Entry={medals:number;hp:number;kills:number};
type Save={hero:string;sound:boolean;records:Record<string,Entry>;relay:{leaks:number;hp:number}|null;awards:string[];upgrades:string[]};
export function SaveTransfer({current,ready}:{current:Save;ready:boolean}){
 const [code,setCode]=useState(''),[error,setError]=useState(false);
 function prepare(){
  try{setCode(encodeSave(current));setError(false);}
  catch{setCode('');setError(true);}
 }
 return <details className="ba-transfer">
  <summary>Trasladar progreso</summary>
  <p>Copia tus medallas, marca de Relevo, mejoras, logros y preferencias. La partida en curso no se incluye.</p>
  <p>Si tienes progreso guardado, abre este enlace en el navegador y con la cuenta donde lo guardaste.</p>
  <div className="ba-transfer-actions"><button className="ba-btn" type="button" disabled={!ready} onClick={prepare}>Preparar código</button></div>
  {!ready&&<p role="status">Cargando el progreso de este navegador…</p>}
  {error&&<p role="alert">No se pudo preparar el código. Tu progreso sigue intacto.</p>}
  {code&&<>
   <p>En la app de Bastión, abre «Trasladar progreso» y pulsa «Pegar código». Si el botón no copia, mantén pulsado el texto y selecciona todo.</p>
   <div className="ba-transfer-actions"><CopyButton text={code} label="Copiar código"/></div>
   <label>Código de progreso<textarea rows={4} spellCheck={false} readOnly value={code}/></label>
  </>}
 </details>;
}
