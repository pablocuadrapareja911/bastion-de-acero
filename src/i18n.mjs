// Sistema de idioma de Steel Bastion: español (original), inglés y noruego.
// El diccionario (i18n-dict.ts) usa el texto español como clave. Los textos
// compuestos con números o nombres se traducen por patrones y por frases.
import {DICT} from './i18n-dict.mjs';

export const LANGS=['es','en','no'];
const OWN_KEY='steel-bastion-lang';
let current=initialLang();
const listeners=new Set();

function valid(v){
  return v==='es'||v==='en'||v==='no'?v:null;
}
function initialLang(){
  try{
    const q=valid(new URLSearchParams(location.search).get('lang'));
    if(q)return q;
    const own=valid(localStorage.getItem(OWN_KEY));
    if(own)return own;
    const web=valid(localStorage.getItem('pcp-lang'));
    if(web)return web;
  }catch{/* sin acceso a URL/localStorage: español */}
  return 'es';
}
export function getLang(){return current;}
export function setLang(l){
  if(!valid(l)||l===current&&document.documentElement.lang===l)return;
  current=l;
  try{localStorage.setItem(OWN_KEY,l);}catch{/* modo privado */}
  document.documentElement.lang=l==='es'?'es-ES':l;
  document.title='Steel Bastion';
  translateDom(document.body);
  listeners.forEach(fn=>fn(l));
}
export function onLang(fn){listeners.add(fn);return()=>{listeners.delete(fn);};}

// Patrones con huecos: claves del diccionario con ${...} se convierten en
// expresiones regulares que capturan el valor y lo colocan en la traducción.
const patterns=[];
const phrases=[];
for(const [es,v] of Object.entries(DICT)){
  if(v.en===es&&v.no===es)continue;
  if(es.includes('${')){
    const holes=[];
    const src=es.split(/(\$\{[^}]*\})/g).map(part=>{
      if(part.startsWith('${')){holes.push(part);return '(.+?)';}
      return part.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
    }).join('');
    patterns.push({re:new RegExp('^'+src+'$'),en:v.en,no:v.no,holes});
  }else if(es.length>=3){
    phrases.push({es,en:v.en,no:v.no});
  }
}
phrases.sort((a,b)=>b.es.length-a.es.length);

export function tr(text,lang=current){
  if(lang==='es'||!text)return text;
  const exact=DICT[text];
  if(exact)return exact[lang];
  // Mayúsculas de cabecera: «EL FRENTE» viene de «El frente».
  if(text===text.toUpperCase()&&/[A-ZÁÉÍÓÚÑ]/.test(text)){
    const cap=text.charAt(0)+text.slice(1).toLowerCase();
    if(DICT[cap])return DICT[cap][lang].toUpperCase();
  }
  // Texto que se escribe letra a letra (historia): es el principio de una
  // frase del diccionario; se muestra la traducción en la misma proporción.
  if(text.length>=24){
    for(const p of phrases){
      if(p.es.length>text.length&&p.es.startsWith(text)){
        const full=p[lang];
        return full.slice(0,Math.max(1,Math.round(full.length*text.length/p.es.length)));
      }
    }
  }
  const trimmed=text.trim();
  if(trimmed!==text&&DICT[trimmed]){
    return text.replace(trimmed,DICT[trimmed][lang]);
  }
  for(const p of patterns){
    const m=text.match(p.re);
    if(m){
      let out=p[lang];
      p.holes.forEach((hole,i)=>{out=out.split(hole).join(tr(m[i+1],lang));});
      return out;
    }
  }
  // Texto compuesto (p. ej. «Oleada 3 · Guardia: …»): sustituir frases
  // conocidas de mayor a menor, sin tocar números ni nombres propios.
  let out=text,changed=false;
  for(const p of phrases){
    if(out.includes(p.es)){out=out.split(p.es).join(p[lang]);changed=true;}
  }
  return changed?out:text;
}

// Traducción del DOM ya pintado: guarda el texto original de cada nodo para
// poder volver al español y para no traducir dos veces.
const originals=new WeakMap();
const attrOriginals=new WeakMap();
const ATTRS=['aria-label','title','placeholder','alt','aria-description'];

function translateNode(node){
  if(node.nodeType===Node.TEXT_NODE){
    const parent=node.parentElement;
    if(!parent||parent.closest('[data-no-i18n],script,style'))return;
    const now=node.textContent??'';
    const orig=originals.get(node);
    if(orig===undefined||(now!==orig&&now!==tr(orig))){
      if(!/[A-Za-zÁÉÍÓÚÜÑáéíóúüñ]/.test(now))return;
      originals.set(node,now);
      const t=tr(now);
      if(t!==now)node.textContent=t;
    }else{
      const t=tr(orig);
      if(t!==now)node.textContent=t;
    }
    return;
  }
  if(node.nodeType!==Node.ELEMENT_NODE)return;
  const el=node;
  if(el.closest('[data-no-i18n]'))return;
  let saved=attrOriginals.get(el);
  for(const attr of ATTRS){
    const now=el.getAttribute(attr);
    if(now===null)continue;
    saved??={};
    if(saved[attr]===undefined||(now!==saved[attr]&&now!==tr(saved[attr])))saved[attr]=now;
    const t=tr(saved[attr]);
    if(t!==now)el.setAttribute(attr,t);
  }
  if(saved)attrOriginals.set(el,saved);
  el.childNodes.forEach(translateNode);
}

let observer=null;
export function translateDom(root){
  if(current==='es'&&!observer)return;
  observer?.disconnect();
  translateNode(root);
  observer?.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATTRS});
}
export function initI18n(){
  document.documentElement.lang=current==='es'?'es-ES':current;
  document.title='Steel Bastion';
  if(current!=='es')translateNode(document.body);
  observer=new MutationObserver(mutations=>{
    if(current==='es')return;
    observer?.disconnect();
    for(const m of mutations){
      if(m.type==='characterData')translateNode(m.target);
      else if(m.type==='attributes')translateNode(m.target);
      else m.addedNodes.forEach(translateNode);
    }
    observer?.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATTRS});
  });
  observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATTRS});
}
