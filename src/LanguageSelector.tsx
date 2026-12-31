import React,{useEffect,useState} from 'react';
import {getLang,setLang,onLang,LANGS} from './i18n.mjs';

const LABEL:Record<string,string>={es:'ES',en:'EN',no:'NO'};
const NAME:Record<string,string>={es:'Español',en:'English',no:'Norsk'};

export function LanguageSelector(){
  const [lang,setLocal]=useState<string>(getLang());
  useEffect(()=>onLang(setLocal),[]);
  return <div className="ba-lang" role="group" aria-label="Idioma / Language / Språk" data-no-i18n>
    {LANGS.map(l=><button key={l} type="button" className={l===lang?'ba-lang-on':undefined}
      aria-pressed={l===lang} title={NAME[l]} lang={l}
      onClick={()=>setLang(l)}>{LABEL[l]}</button>)}
  </div>;
}
