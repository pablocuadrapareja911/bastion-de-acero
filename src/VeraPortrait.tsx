import React from 'react';

// Voces que llegan por la radio de Vera (Roque o el Eclipse interceptado):
// un walkie-talkie en el mismo medallón, para no mostrarles la cara de Vera.
export function RadioPortrait({tone='ally'}:{tone?:'ally'|'enemy'}){
 const wave=tone==='enemy'?'#ef7550':'#98e8b2';
 return <svg viewBox="0 0 72 72" role="img" aria-label={tone==='enemy'?'Transmisión enemiga interceptada':'Voz aliada por radio'}>
  <defs>
   <radialGradient id="ba-radio-bg" cx="50%" cy="38%" r="72%">
    <stop offset="0%" stopColor={tone==='enemy'?'#6a3a44':'#3d6a84'}/>
    <stop offset="100%" stopColor="#1d3345"/>
   </radialGradient>
  </defs>
  <circle cx="36" cy="36" r="36" fill="url(#ba-radio-bg)"/>
  {/* ondas de emisión */}
  <path d="M46 14a15 15 0 0 1 0 17" fill="none" stroke={wave} strokeWidth="3" strokeLinecap="round"/>
  <path d="M51 9a22 22 0 0 1 0 27" fill="none" stroke={wave} strokeWidth="2.4" strokeLinecap="round" opacity=".65"/>
  {/* walkie-talkie */}
  <rect x="24" y="26" width="22" height="34" rx="5" fill="#223140" stroke="#ffdc86" strokeWidth="1.6"/>
  <rect x="28" y="12" width="4.5" height="17" rx="2" fill="#223140"/>
  <rect x="28" y="31" width="14" height="8" rx="2" fill="#9de1cb"/>
  <circle cx="35" cy="48" r="5.5" fill="none" stroke="#7e9ba7" strokeWidth="2"/>
  <circle cx="35" cy="48" r="2" fill={wave}/>
 </svg>;
}

// Retrato plano de Vera, la operadora de radio: busto con auriculares y
// micro, en la paleta del dioramas (acero, verde oscuro y dorado).
export function VeraPortrait(){
 return <svg viewBox="0 0 72 72" role="img" aria-label="Retrato de Vera, la operadora">
  <defs>
   <radialGradient id="ba-vera-bg" cx="50%" cy="38%" r="72%">
    <stop offset="0%" stopColor="#3d6a84"/>
    <stop offset="100%" stopColor="#1d3345"/>
   </radialGradient>
  </defs>
  <circle cx="36" cy="36" r="36" fill="url(#ba-vera-bg)"/>
  {/* hombros y chaqueta */}
  <path d="M10 72c1.6-13 12.6-20 26-20s24.4 7 26 20z" fill="#2d6276"/>
  <path d="M10 72c1.6-13 12.6-20 26-20s24.4 7 26 20z" fill="none" stroke="#173242" strokeWidth="2"/>
  <path d="M31 53l5 7 5-7" fill="none" stroke="#ffdc86" strokeWidth="2.4" strokeLinecap="round"/>
  {/* cuello */}
  <rect x="31.5" y="44" width="9" height="9" rx="3.5" fill="#d99f70"/>
  {/* cara */}
  <ellipse cx="36" cy="33" rx="12.5" ry="13.5" fill="#eab487"/>
  {/* pelo */}
  <path d="M23 34c-1.6-10 4-17 13-17s14.6 7 13 17c-.4-3-1.8-6-3.4-7.4.4 2.4.2 4.6-.6 6.4-.6-3.4-2.4-5.6-4.4-6.4-4.4 2.2-9 2.4-12.4 1-.9 1.6-1.4 3.8-1.4 6.4z" fill="#3a2a22"/>
  {/* ojos, nariz y boca */}
  <circle cx="31" cy="33.4" r="1.5" fill="#26313a"/>
  <circle cx="41" cy="33.4" r="1.5" fill="#26313a"/>
  <path d="M35 36.5l1.4 2.6" fill="none" stroke="#c98f5f" strokeWidth="1.5" strokeLinecap="round"/>
  <path d="M32.6 42.4c2.2 1.5 4.6 1.5 6.8 0" fill="none" stroke="#a8643f" strokeWidth="1.7" strokeLinecap="round"/>
  {/* auriculares */}
  <path d="M22.5 31c0-9 5.6-14.5 13.5-14.5S49.5 22 49.5 31" fill="none" stroke="#223140" strokeWidth="3.4" strokeLinecap="round"/>
  <rect x="20" y="28" width="6" height="11" rx="3" fill="#223140" stroke="#ffdc86" strokeWidth="1.2"/>
  <rect x="46" y="28" width="6" height="11" rx="3" fill="#223140" stroke="#ffdc86" strokeWidth="1.2"/>
  {/* micro */}
  <path d="M49 39c0 5.4-3.4 7.4-7 7.6" fill="none" stroke="#223140" strokeWidth="2.4" strokeLinecap="round"/>
  <circle cx="41" cy="46.8" r="2.1" fill="#223140"/>
 </svg>;
}
