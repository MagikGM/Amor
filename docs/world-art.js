const ink='#554245';
let materialSerial=0;
const themeOf=i=>(i?.baseId||i?.id||'').replace(/~\d+$/,'').split('_').at(-1);
export function materialTier(i){
 if(!i||!i.id)return 'basic';
 const id=i.baseId||i.id,theme=themeOf(i);
 if(['cosmic','aurora','star','night'].includes(theme)||['isla','observatorio','terraza'].includes(id))return 'cosmic';
 if(theme==='crystal'||id==='floor_marble'||id==='floor_cloud')return 'crystal';
 if(['gold','golden'].includes(theme)||id==='carrusel'||id==='arbol')return 'gold';
 if(i.price>=1000)return 'premium';
 if(['ocean','forest','noir','candy','cream'].includes(theme)||i.price>=150)return 'crafted';
 return 'basic';
}
const motionAllowed=()=>!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const anim=(attr,type,values,dur)=>motionAllowed()?'<animateTransform attributeName="'+attr+'" type="'+type+'" values="'+values+'" dur="'+dur+'" repeatCount="indefinite"/>':'';
const shimmer=(values,dur)=>motionAllowed()?'<animate attributeName="opacity" values="'+values+'" dur="'+dur+'" repeatCount="indefinite"/>':'';
function shade(c,p){
 if(!/^#[0-9a-f]{6}$/i.test(c||''))return c||'#e5c5a9';
 const n=parseInt(c.slice(1),16),a=[n>>16,(n>>8)&255,n&255];return '#'+a.map(v=>Math.round(v+(p>0?255-v:v)*p).toString(16).padStart(2,'0')).join('');
}
const fabrics=new Set(['pillow','rug','bed','sofa','chair','tent','umbrella','toy','scarf','bow','hat']);
const wood=new Set(['table','shelf','dresser','desk','bench','swing','book','basket']);
const sparkle=(x,y,size=3)=>'<path d="M'+x+' '+(y-size)+'q1 '+(size-1)+' '+size+' '+size+'q-'+(size-1)+' 1 -'+size+' '+size+'q-1 -'+(size-1)+' -'+size+' -'+size+'q'+(size-1)+' -1 '+size+' -'+size+'Z" fill="#fff8dc" stroke="none"/>';
function material(i,c,shape){
 const tier=materialTier(i),id='pollMat'+(++materialSerial),special=['cosmic','gold','crystal'].includes(tier);
 const grad=id+'g',p=id+'p',light=shade(c,.38),dark=shade(c,-.22);
 let defs='<linearGradient id="'+grad+'" x1="0" y1="0" x2="1" y2="1"><stop stop-color="'+light+'"/><stop offset=".42" stop-color="'+c+'"/><stop offset="1" stop-color="'+dark+'"/></linearGradient>',body='',size=20;
 if(tier==='cosmic'){
  size=96;
  defs='<radialGradient id="'+id+'neb"><stop stop-color="#f5b9ff" stop-opacity=".92"/><stop offset=".35" stop-color="#a675e1" stop-opacity=".82"/><stop offset="1" stop-color="#442a88" stop-opacity="0"/></radialGradient><radialGradient id="'+id+'blue"><stop stop-color="#9bf4fa" stop-opacity=".9"/><stop offset=".35" stop-color="#659acf" stop-opacity=".75"/><stop offset="1" stop-color="#273879" stop-opacity="0"/></radialGradient><linearGradient id="'+grad+'" x2="1" y2="1"><stop stop-color="#272047"/><stop offset=".5" stop-color="#4d397f"/><stop offset="1" stop-color="#202e55"/></linearGradient>';
  const stars=Array.from({length:26},(_,k)=>{const x=(k*37+13)%96,y=(k*53+7)%96;return '<circle cx="'+x+'" cy="'+y+'" r="'+(k%5===0?1.2:.48)+'" fill="'+(k%3===0?'#d9c6ff':'#f6f6ff')+'"/>';}).join('');
  defs+='<g id="'+id+'tile"><ellipse cx="24" cy="30" rx="48" ry="23" transform="rotate(-32 24 30)" fill="url(#'+id+'neb)"/><ellipse cx="75" cy="70" rx="47" ry="25" transform="rotate(-32 75 70)" fill="url(#'+id+'blue)"/><path d="M-10 76Q38 29 110 11" stroke="#e6c4ff" stroke-width="6" opacity=".17" fill="none"/>'+stars+'</g>';
  body='<rect width="96" height="96" fill="url(#'+grad+')"/><g>'+[-96,0,96,192].map(x=>[-96,0,96,192].map(y=>'<use href="#'+id+'tile" x="'+x+'" y="'+y+'"/>').join('')).join('')+anim('transform','translate','0 0;-96 -96','26s')+'</g><g>'+sparkle(20,18,3)+sparkle(72,51,2.4)+sparkle(46,83,1.7)+shimmer('.25;1;.3','4s')+'</g>';
 }else if(tier==='gold'){
  size=60;defs='<linearGradient id="'+grad+'" x1="0" x2="1" y1="0" y2="1"><stop stop-color="#986128"/><stop offset=".18" stop-color="#f9dd84"/><stop offset=".35" stop-color="#fff5c3"/><stop offset=".52" stop-color="#c99541"/><stop offset=".78" stop-color="#f1cf72"/><stop offset="1" stop-color="#97612e"/></linearGradient>';
  body='<rect width="60" height="60" fill="url(#'+grad+')"/><g fill="none" stroke="#fff3bc" stroke-width=".6" opacity=".6"><path d="M0 15 15 0 30 15 15 30ZM30 45 45 30 60 45 45 60ZM0 45 15 30 30 45 15 60ZM30 15 45 0 60 15 45 30Z"/></g><g opacity=".65"><path d="M-60 60 0 0H12L-48 60ZM0 60 60 0H72L12 60Z" fill="#fffbe4"/>'+anim('transform','translate','-60 0;60 0;60 0','5s')+'</g>'+sparkle(14,14,2)+sparkle(44,44,2);
 }else if(tier==='crystal'){
  size=48;defs='<linearGradient id="'+grad+'" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#edfaff"/><stop offset=".32" stop-color="#9fc9dd"/><stop offset=".6" stop-color="#d9c5ec"/><stop offset="1" stop-color="#799fbc"/></linearGradient>';
  body='<rect width="48" height="48" fill="url(#'+grad+')"/><path d="M0 0 24 12 48 0 36 24 48 48 24 36 0 48 12 24Z" fill="#f5ffff" opacity=".35"/><path d="M0 0 48 48M48 0 0 48M24 12 36 24 24 36 12 24Z" fill="none" stroke="#f5ffff" stroke-width=".8" opacity=".8"/><g>'+sparkle(12,13,3)+sparkle(37,36,2)+shimmer('.2;1;.2','3.7s')+'</g>';
 }else{
  const theme=themeOf(i);
  let tex=fabrics.has(shape)||shape==='accessory'?'<path d="M0 2H20M0 7H20M0 12H20M0 17H20M2 0V20M7 0V20M12 0V20M17 0V20" stroke="#fff8e4" stroke-width=".55" opacity=".38"/>':wood.has(shape)?'<path d="M0 3Q8 0 20 3M0 9Q12 13 20 9M0 16Q8 13 20 16" stroke="'+dark+'" opacity=".6" fill="none" stroke-width=".65"/>':'<path d="M0 20 20 0M-10 20 10 0M10 20 30 0" stroke="#fff" opacity=".18" stroke-width=".7"/>';
  if(theme==='ocean')tex='<g fill="none" stroke="#e6ffff" stroke-width="1" opacity=".72"><path d="M-10 5Q-5 0 0 5T10 5T20 5T30 5M-10 15Q-5 10 0 15T10 15T20 15T30 15"/>'+anim('transform','translate','0 0;10 0;0 0','5s')+'</g>';
  if(theme==='forest')tex='<path d="M3 17Q2 5 13 4Q17 14 3 17M3 17l10-13" fill="#dce6b0" stroke="#789365" stroke-width=".6" opacity=".65"/>';
  if(theme==='noir')tex='<g fill="#f0e4ca" opacity=".75">'+sparkle(5,5,1.8)+sparkle(15,15,1.3)+shimmer('.35;.9;.35','5s')+'</g>';
  if(theme==='candy')tex='<circle cx="5" cy="5" r="2.6" fill="#fff3d8" opacity=".65"/><circle cx="15" cy="15" r="2.6" fill="#c7d9ed" opacity=".75"/>';
  if(tier==='premium')tex+='<g><path d="M0 10 10 0 20 10 10 20Z" fill="none" stroke="#fff2d4" opacity=".6" stroke-width=".8"/>'+shimmer('.5;1;.5','5s')+'</g>';
  body='<rect width="20" height="20" fill="url(#'+grad+')"/>'+tex;
 }
 // objectBoundingBox makes the finish occupy the actual colored material, not a halo around it.
 const coord=shape==='costume'||shape==='accessory'?'objectBoundingBox':'userSpaceOnUse';
 return {defs:defs+'<pattern id="'+p+'" patternUnits="'+coord+'" width="'+(coord==='objectBoundingBox'?1:size)+'" height="'+(coord==='objectBoundingBox'?1:size)+'" viewBox="0 0 '+size+' '+size+'">'+body+'</pattern>',fill:'url(#'+p+')',tier};
}
function finishMaterial(markup,i,c,shape){
 const m=material(i,c,shape);return {defs:m.defs,body:markup.split('fill="'+c+'"').join('fill="'+m.fill+'"'),tier:m.tier};
}

export function art(shape,color='#e5c5a9',pattern='plain',item=null){
 const c=color;
 const shapes={
 plant:'<path d="M40 43Q17 42 21 23Q40 22 42 42Q44 15 62 13Q68 34 43 44M41 43V18" fill="#8eac78"/><path d="M24 45H59L53 72H30Z" fill="'+c+'"/>',
 pillow:'<rect x="13" y="25" width="54" height="45" rx="13" fill="'+c+'"/><path d="M23 35q17 8 34 0M23 60q17-7 34 0" fill="none" opacity=".5"/>',
 cup:'<path d="M22 28H53V63Q38 76 22 63Z" fill="'+c+'"/><path d="M53 34Q73 32 66 50Q61 56 53 52" fill="none"/>',
 rug:'<ellipse cx="40" cy="53" rx="34" ry="16" fill="'+c+'"/><ellipse cx="40" cy="53" rx="24" ry="9" fill="none" opacity=".5"/>',
 lamp:'<path d="M40 36V68M25 70H55" fill="none"/><path d="M25 12H55L65 40H15Z" fill="'+c+'"/>',
 frame:'<rect x="10" y="13" width="60" height="49" rx="4" fill="'+c+'"/><rect x="17" y="20" width="46" height="35" fill="#fff4de"/><path d="M40 48Q12 28 31 27Q38 25 40 32Q49 19 56 30Q62 38 40 48Z" fill="#df8fa5"/>',
 clock:'<circle cx="40" cy="39" r="27" fill="'+c+'"/><circle cx="40" cy="39" r="21" fill="#fff7e5"/><path d="M40 24V40L52 45" fill="none"/>',
 table:'<path d="M19 37V70M61 37V70" fill="none" stroke-width="6"/><rect x="9" y="26" width="62" height="15" rx="5" fill="'+c+'"/>',
 chair:'<rect x="22" y="10" width="33" height="36" rx="7" fill="'+c+'"/><path d="M23 48V72M56 48V72" fill="none" stroke-width="5"/><rect x="16" y="42" width="46" height="13" rx="4" fill="'+c+'"/>',
 shelf:'<rect x="13" y="10" width="54" height="62" rx="4" fill="'+c+'"/><path d="M13 31H67M13 52H67" fill="none"/><path d="M22 17V27M30 16V27M50 36V48M57 36V48M26 57V67" stroke="#fff2d6" stroke-width="5"/>',
 window:'<path d="M14 68V31a26 26 0 0 1 52 0v37Z" fill="'+c+'"/><path d="M40 6V68M14 36H66" fill="none"/><path d="m20 59 11-9 9 9 12-11 9 11" stroke="#8eac78" fill="none"/>',
 bed:'<rect x="8" y="30" width="64" height="33" rx="5" fill="'+c+'"/><rect x="10" y="25" width="22" height="19" rx="5" fill="#fff5e7"/><path d="M9 22V72M71 53V72" fill="none" stroke-width="5"/>',
 sofa:'<rect x="12" y="24" width="56" height="37" rx="10" fill="'+c+'"/><rect x="7" y="37" width="15" height="26" rx="6" fill="'+c+'"/><rect x="58" y="37" width="15" height="26" rx="6" fill="'+c+'"/><path d="M22 47H58M40 26V46M17 64V70M63 64V70" fill="none"/>',
 fridge:'<rect x="17" y="5" width="46" height="69" rx="7" fill="'+c+'"/><path d="M17 28H63M25 13V22M25 36V48" fill="none"/>',
 swing:'<path d="M9 70 25 11H55L72 70M31 14V48M49 14V48" fill="none" stroke-width="4"/><rect x="23" y="48" width="34" height="9" rx="4" fill="'+c+'"/>',
 trampoline:'<ellipse cx="40" cy="37" rx="34" ry="17" fill="'+c+'"/><ellipse cx="40" cy="37" rx="25" ry="11" fill="#6d7682"/><path d="M13 49V67M67 49V67M40 53V70" fill="none"/>',
 fountain:'<ellipse cx="40" cy="65" rx="32" ry="11" fill="'+c+'"/><path d="M40 62V20M40 20Q12 19 12 43M40 20Q68 19 68 43M40 30Q25 31 25 46M40 30Q55 31 55 46" fill="none" stroke="#82b8d5"/><ellipse cx="40" cy="51" rx="23" ry="7" fill="'+c+'"/>',
 piano:'<path d="M8 25H72V47Q52 62 8 48Z" fill="'+c+'"/><path d="M17 49V71M62 49V71" fill="none" stroke-width="5"/><rect x="9" y="31" width="33" height="12" fill="#fff9ea"/><path d="M15 31V43M23 31V43M31 31V43" fill="none"/>',
 telescope:'<path d="M40 43 20 73M40 43 60 73M40 43V73" fill="none" stroke-width="4"/><g transform="rotate(-35 40 30)"><rect x="12" y="20" width="55" height="20" rx="6" fill="'+c+'"/><rect x="59" y="17" width="12" height="26" rx="3" fill="#95a9d2"/></g>',
 tree:'<path d="M40 69V32M40 45 22 30M40 45 59 26" stroke="#996c4e" stroke-width="8" fill="none"/><g fill="'+c+'"><circle cx="25" cy="30" r="19"/><circle cx="50" cy="24" r="21"/><circle cx="57" cy="43" r="16"/></g><g fill="#ffe291" stroke="none"><path d="m25 20 3 7 7 3-7 3-3 7-3-7-7-3 7-3Z"/><circle cx="55" cy="24" r="4"/><circle cx="49" cy="44" r="4"/></g>',
 aurora:'<path d="M4 57Q25 0 40 39T76 14V45Q56 73 40 50T4 73Z" fill="#b6a7e7" opacity=".8"/><path d="M3 47Q23 7 42 36T77 10" fill="none" stroke="#a6deca" stroke-width="9"/><g fill="#ffeab0" stroke="none"><circle cx="13" cy="13" r="3"/><circle cx="47" cy="12" r="3"/><circle cx="68" cy="60" r="3"/></g>',
 room:'<path d="M8 34 40 9 72 34V70H8Z" fill="'+c+'"/><path d="M30 70V48H50V70" fill="#fff5e4"/>',
 yard:'<path d="M5 57Q20 29 40 53Q57 21 75 57V72H5Z" fill="'+c+'"/><circle cx="56" cy="18" r="11" fill="#f5ce76"/>',

 dresser:'<rect x="8" y="12" width="64" height="53" rx="7" fill="'+c+'"/><path d="M12 67v5m56-5v5" stroke-width="5"/><path d="M13 28H67M13 46H67" fill="none"/><g fill="#fff1dc"><rect x="33" y="20" width="14" height="4" rx="2"/><rect x="33" y="36" width="14" height="4" rx="2"/><rect x="33" y="54" width="14" height="4" rx="2"/></g>',
 desk:'<path d="M12 33V72M68 33V72" stroke-width="6" fill="none"/><rect x="6" y="27" width="68" height="10" rx="4" fill="'+c+'"/><rect x="44" y="37" width="24" height="28" rx="3" fill="'+c+'"/><path d="M44 51H68M53 44h6m-6 14h6" fill="none"/><rect x="15" y="11" width="21" height="15" rx="3" fill="#c3dbe4"/><path d="M23 26v-3m-3 3h8" fill="none"/>',
 bath:'<path d="M11 33H69L64 59Q61 66 50 66H29Q18 66 15 58Z" fill="'+c+'"/><ellipse cx="40" cy="33" rx="31" ry="9" fill="#b9dfed"/><path d="M21 65v7m38-7v7M60 26V15q0-9 8-8q8 1 8 10" fill="none"/><g fill="#fff9ee" stroke="#9bbeda"><circle cx="28" cy="26" r="8"/><circle cx="39" cy="20" r="10"/><circle cx="50" cy="27" r="7"/></g>',
 sink:'<path d="M30 41H50L53 70H27Z" fill="'+c+'"/><path d="M12 32Q16 53 40 53Q64 53 68 32Z" fill="'+c+'"/><ellipse cx="40" cy="32" rx="29" ry="8" fill="#fff8eb"/><path d="M40 28V12q0-9 9-9t8 10" fill="none" stroke-width="4"/><circle cx="40" cy="33" r="3" fill="#9b9a9d"/>',
 stove:'<rect x="9" y="16" width="62" height="56" rx="5" fill="'+c+'"/><rect x="12" y="9" width="56" height="18" rx="5" fill="#eae2d8"/><ellipse cx="26" cy="17" rx="9" ry="5" fill="#6e6668"/><ellipse cx="54" cy="17" rx="9" ry="5" fill="#6e6668"/><rect x="17" y="38" width="46" height="26" rx="5" fill="#858a91"/><path d="M25 44H55" stroke="#e8e3df"/><g fill="#fff1d6"><circle cx="23" cy="32" r="3"/><circle cx="40" cy="32" r="3"/><circle cx="57" cy="32" r="3"/></g>',
 book:'<path d="M17 9H62V66H17Q9 66 9 59V17Q9 9 17 9Z" fill="'+c+'"/><path d="M17 66H65V73H17Q9 73 9 66Q9 60 17 60H62V9" fill="#fff4df"/><path d="M22 16v36m8-29h24m-24 8h18" fill="none"/><path d="M48 60v12l5-4 5 4V60" fill="#df95a8"/>',
 toy:'<g fill="'+c+'"><circle cx="24" cy="21" r="13"/><circle cx="56" cy="21" r="13"/><ellipse cx="40" cy="54" rx="23" ry="20"/><circle cx="40" cy="32" r="25"/><ellipse cx="18" cy="55" rx="11" ry="13"/><ellipse cx="62" cy="55" rx="11" ry="13"/><ellipse cx="26" cy="71" rx="12" ry="7"/><ellipse cx="54" cy="71" rx="12" ry="7"/></g><ellipse cx="40" cy="40" rx="13" ry="10" fill="#fff0d8"/><path d="M35 39q5-5 10 0l-5 4Z" fill="#6c5150"/><circle cx="30" cy="30" r="2.5"/><circle cx="50" cy="30" r="2.5"/><path d="M30 52l10 6-10 5zm20 0-10 6 10 5Z" fill="#d98fa4"/>',
 aquarium:'<rect x="9" y="18" width="62" height="46" rx="6" fill="#d4eaf0"/><path d="M11 34q15-7 29 0t29 0v28H11Z" fill="#9bcfdf" stroke="none"/><path d="M13 61Q40 48 68 61v3H13" fill="#e8cd9c"/><path d="M21 60q-8-10 0-20m0 20q9-10 7-16" fill="none" stroke="#7aa57f"/><path d="M49 38q-15-8-20 4 5 12 20 4l10 7V31Z" fill="'+c+'"/><circle cx="36" cy="42" r="2"/><g fill="#fff9ee" stroke="none"><circle cx="55" cy="27" r="3"/><circle cx="61" cy="21" r="2"/></g><rect x="6" y="12" width="68" height="7" rx="3" fill="'+c+'"/><rect x="7" y="65" width="66" height="7" rx="3" fill="'+c+'"/>',
 radio:'<rect x="7" y="24" width="66" height="42" rx="8" fill="'+c+'"/><path d="M20 24 53 5" fill="none" stroke-width="4"/><circle cx="25" cy="45" r="13" fill="#f6e6cf"/><path d="M18 38v14m7-17v20m7-17v14" fill="none"/><rect x="45" y="31" width="19" height="11" rx="3" fill="#fff4df"/><circle cx="54" cy="54" r="6" fill="#fff4df"/>',
 mirror:'<ellipse cx="40" cy="35" rx="29" ry="32" fill="'+c+'"/><ellipse cx="40" cy="35" rx="23" ry="26" fill="#d5e8ed"/><path d="M24 29 42 12M26 40 52 18" stroke="#fff" stroke-width="4" fill="none"/><path d="M40 68v6m-14 0h28" fill="none" stroke-width="5"/>',
 basket:'<path d="M17 39V26a23 23 0 0 1 46 0v13" fill="none" stroke-width="6"/><path d="M9 34H71L63 69H17Z" fill="'+c+'"/><path d="M14 43H66M15 51H65M17 59H63M25 35l5 33m11-33v33m15-33-5 33" fill="none" opacity=".55"/>',
 cake:'<ellipse cx="40" cy="68" rx="34" ry="7" fill="#e8d9cc"/><path d="M13 32H67V62Q40 78 13 62Z" fill="'+c+'"/><ellipse cx="40" cy="32" rx="27" ry="10" fill="#fff0dc"/><path d="M13 39q8 13 16 0 9 13 18 0 10 13 20 0" fill="none" stroke="#fff0dc" stroke-width="6"/><path d="M40 23V10" stroke="#d98fa4" stroke-width="5"/><path d="M40 2q-9 10 0 11 9-1 0-11Z" fill="#edc16b"/>',
 tent:'<path d="M6 68 40 7 74 68Z" fill="'+c+'"/><path d="M40 7 51 68H29Z" fill="#fff0d5"/><path d="M40 22 29 68H51Z" fill="#9f816a"/><path d="M12 69H68" fill="none" stroke-width="4"/>',
 bench:'<rect x="9" y="15" width="62" height="29" rx="5" fill="'+c+'"/><path d="M10 25H70M10 35H70" opacity=".5" fill="none"/><rect x="6" y="45" width="68" height="12" rx="5" fill="'+c+'"/><path d="M15 58V73M65 58V73" fill="none" stroke-width="6"/>',
 umbrella:'<path d="M40 11Q11 8 3 36Q15 28 26 36Q40 27 54 36Q65 28 77 36Q69 8 40 11Z" fill="'+c+'"/><path d="M40 9V69M27 70H53M40 11Q24 18 26 36M40 11Q56 18 54 36" fill="none"/>',
 slide:'<path d="M11 68V17H31M11 30h20M11 43h20M11 56h20" fill="none" stroke-width="5"/><path d="M29 17Q35 17 43 40T73 65L70 73Q43 70 32 44L22 22Z" fill="'+c+'"/><path d="M18 17V9m13 8V9" fill="none" stroke-width="4"/>',

 swatch:'<rect x="10" y="10" width="60" height="60" rx="14" fill="'+c+'"/><path d="M20 22H38" fill="none" stroke="#fff" opacity=".65"/>'
 };
 const decorations={
 plain:'',heart:'<path d="M40 42c-11-12-20 2 0 13 20-11 11-25 0-13Z" fill="#fff2df" opacity=".8"/>',
 leaf:'<path d="M29 51Q29 33 53 35Q53 54 29 51M29 51l17-12" fill="#edf1d7" opacity=".8"/>',
 cloud:'<path d="M24 44Q23 36 32 36Q35 26 45 33Q55 31 57 42Q65 46 56 52H31Q20 51 24 44Z" fill="#fff9ef" opacity=".75"/>',
 star:'<path d="m40 28 4 11 12 1-9 8 3 12-10-7-10 7 3-12-9-8 12-1Z" fill="#fff0b8" opacity=".85"/>',
 stripe:'<path d="m24 39 11-10m-8 21 21-20m-13 28 21-20" stroke="#fff9ed" opacity=".55" fill="none" stroke-width="3"/>',
 dot:'<g fill="#fff3df" stroke="none" opacity=".75"><circle cx="30" cy="35" r="3"/><circle cx="47" cy="34" r="3"/><circle cx="39" cy="48" r="3"/><circle cx="50" cy="55" r="2.5"/></g>',
 flower:'<g fill="#fff1db" opacity=".8"><path d="M40 39q-14-14-15 0-12 6 1 12 1 14 14 2 13 12 14-2 13-6 1-12-1-14-15 0Z"/><circle cx="40" cy="45" r="4" fill="#e9b76d"/></g>',
 wave:'<path d="M23 39q8-9 17 0t17 0M23 50q8-9 17 0t17 0" stroke="#f3faf4" fill="none" opacity=".8" stroke-width="3"/>',
 diamond:'<path d="m40 30 13 14-13 14-13-14Z" fill="#fff6cf" opacity=".85"/><path d="m40 30 0 28M27 44h26" fill="none" opacity=".5"/>'
 };
 const lineDetails={
 plant:'<path d="M29 48H54M32 57h19m-17 7h15" stroke="#fff1df" opacity=".48" fill="none"/><path d="M30 26 39 39m15-18-11 17" stroke="#dce6be" fill="none" stroke-width="1.7"/>',
 pillow:'<path d="M19 32Q15 49 20 60M60 32Q65 47 60 60" stroke="#fff7e9" opacity=".65" fill="none"/>',
 cup:'<path d="M25 30Q38 36 50 30" stroke="#fff0dc" opacity=".75" fill="none"/><path d="M29 63Q38 67 47 63" fill="none" stroke="#8f7067" opacity=".5"/>',
 rug:'<path d="M10 47q2-8 8-11m44 0q7 3 9 11M13 63l-4 5m17 0-2 5m38-10 4 5m-17 0 2 5" stroke="#c09882" stroke-width="1.7" fill="none"/>',
 lamp:'<path d="M30 16 25 35m16-19v18m9-18 5 19" stroke="#fff1cd" stroke-width="2" opacity=".7" fill="none"/><path d="M29 38H52" stroke="#b98956" stroke-width="2"/>',
 table:'<path d="M12 31H68M23 43v21m34-21v21" fill="none" opacity=".4" stroke="#fff1d9" stroke-width="2"/>',
 chair:'<path d="M29 16h19m-19 7h19M20 48H58" fill="none" stroke="#fff5de" opacity=".65" stroke-width="2"/>',
 shelf:'<path d="M19 13H61M19 34H61M19 55H61" fill="none" stroke="#fff5e2" opacity=".45" stroke-width="2"/>',
 bed:'<path d="M35 34H69M36 50H69m-28 5h24" stroke="#fff4e6" opacity=".65" fill="none" stroke-width="2"/>',
 sofa:'<path d="M27 34Q33 31 37 34M43 34Q49 31 54 34M25 55H55" stroke="#fff6e4" opacity=".65" fill="none" stroke-width="2"/><circle cx="40" cy="35" r="1.7" fill="#fff3e3" stroke="none"/>',
 clock:'<path d="M40 21v4m0 30v4M23 39h4m26 0h4" stroke="#a08775" stroke-width="1.5"/>',
 swing:'<path d="M14 56 27 14m39 42-12-42" stroke="#fff0d6" opacity=".65" fill="none" stroke-width="1.7"/><path d="M27 52H53" stroke="#fff0dc" stroke-width="2" fill="none"/>',
 trampoline:'<path d="M9 39Q40 57 71 39M20 53l3 8m34-8-3 8" stroke="#fff1e7" opacity=".65" stroke-width="2" fill="none"/>',
 fountain:'<g fill="#d6f0f4" stroke="none"><circle cx="17" cy="43" r="2.4"/><circle cx="26" cy="47" r="2"/><circle cx="53" cy="47" r="2"/><circle cx="63" cy="43" r="2.4"/></g><path d="M17 64q23 7 46 0" stroke="#fff7e7" opacity=".65" fill="none"/>',
 piano:'<path d="M12 28H67M47 36h16m-46 22v8m44-9v8" stroke="#fff3e1" opacity=".6" fill="none" stroke-width="2"/>',
 telescope:'<path d="M28 28 49 14m5 15 8-5" fill="none" stroke="#fff5df" stroke-width="2" opacity=".7"/>',
 tree:'<path d="M16 27q4-8 12-9m21-6q10 0 15 8m-10 27q5-7 11-7" fill="none" stroke="#e9edbc" stroke-width="2.8"/>'
 };
 const richDetails={
 plant:'<path d="M24 46Q41 50 59 46M29 69H53" fill="none" stroke="#705648" stroke-width="1.1"/><path d="M38 41Q35 19 45 10Q53 29 41 42" fill="#b4cc8b" stroke-width="1.3"/><path d="M42 39l3-22" stroke="#eef3cb" fill="none" stroke-width="1"/>',
 pillow:'<rect x="18" y="30" width="44" height="35" rx="10" stroke="#fff0df" stroke-width="1.1" stroke-dasharray="1.4 2" fill="none"/>',
 cup:'<ellipse cx="37.5" cy="28" rx="15.5" ry="4" fill="#fff2dc" stroke-width="1.5"/><ellipse cx="37.5" cy="28" rx="11.5" ry="2.1" fill="#ab795d" stroke="none"/><path d="M32 20Q28 16 33 11M42 20Q38 15 43 9" stroke="#d5c7b8" fill="none" opacity=".65" stroke-width="1.4"/>',
 rug:'<ellipse cx="40" cy="53" rx="29" ry="12" fill="none" stroke="#fff6db" stroke-width="1.1" stroke-dasharray="2 2"/>',
 lamp:'<path d="M20 38Q40 44 60 38" fill="none" stroke="#f6e3b8" stroke-width="1.8"/><path d="M40 43v20" stroke="#a48a69" stroke-width="3"/><ellipse cx="40" cy="70" rx="15" ry="3" fill="#b79a76" stroke-width="1.5"/>',
 frame:'<rect x="13" y="16" width="54" height="43" rx="2" fill="none" stroke="#fff3dc" stroke-width="1.2"/><path d="M26 54l10-7 8 4 9-7 8 10" fill="none" stroke="#9db68a" stroke-width="1.4"/>',
 clock:'<g stroke="#9c826c" stroke-width="1.2">'+Array.from({length:12},(_,k)=>'<path d="M40 21v3" transform="rotate('+(k*30)+' 40 39)"/>').join('')+'</g><circle cx="40" cy="39" r="2.3" fill="#b68b69"/>',
 table:'<path d="M10 38Q40 43 70 38M19 65l3 1m36-1 3-1" stroke="#795b4f" stroke-width="1.2" fill="none"/>',
 chair:'<rect x="26" y="14" width="25" height="24" rx="5" fill="none" stroke="#f8f0dc" stroke-width="1" stroke-dasharray="2 2"/><path d="M18 51H60" fill="none" stroke="#876c5e" stroke-width="1.3"/>',
 shelf:'<path d="M17 31H63M17 52H63" stroke="#886a55" stroke-width="2"/><g stroke-width=".8" fill="#d8b3bb"><rect x="37" y="16" width="5" height="12" rx="1"/><rect x="33" y="38" width="6" height="10" rx="1"/><rect x="43" y="57" width="12" height="11" rx="2" fill="#a7bd93"/></g>',
 window:'<path d="M18 66V31a22 22 0 0 1 44 0v35Z" fill="none" stroke="#fff3dd" stroke-width="1.5"/><path d="M23 34l12-13m10 27 13-13" stroke="#fff" opacity=".7" stroke-width="2"/>',
 bed:'<path d="M9 56Q40 60 71 56M34 33V60M38 38H67M38 53H67" fill="none" stroke="#fff1df" stroke-width="1.1" stroke-dasharray="2 2"/><path d="M12 39q10-2 18 0" stroke="#d9c9be" fill="none" stroke-width="1.1"/>',
 sofa:'<rect x="24" y="29" width="32" height="15" rx="5" fill="none" stroke="#fff2dd" stroke-width="1.1" stroke-dasharray="2 2"/><path d="M12 42v13m55-13v13M25 58H55" stroke="#fff1dc" fill="none" stroke-width="1.2"/><circle cx="32" cy="39" r="1.5" fill="#8f6c64"/><circle cx="48" cy="39" r="1.5" fill="#8f6c64"/>',
 fridge:'<rect x="47" y="11" width="11" height="9" rx="2" fill="#e6f5ec" stroke-width="1"/><circle cx="52" cy="15" r="1.3" fill="#82ae85"/><path d="M20 30H60M21 69H59" stroke="#fff1dd" stroke-width="1" fill="none"/>',
 swing:'<path d="M23 49h34m-31 5h28" stroke="#fff3df" stroke-width="1.2" fill="none"/><circle cx="31" cy="15" r="2" fill="#f5dfac"/><circle cx="49" cy="15" r="2" fill="#f5dfac"/>',
 trampoline:'<ellipse cx="40" cy="37" rx="29" ry="14" fill="none" stroke="#f5eee0" stroke-width="1.2" stroke-dasharray="2 3"/>',
 fountain:'<path d="M13 64Q40 72 67 64" stroke="#eafaff" stroke-width="1.5" fill="none"/><g fill="#c6effa" stroke="none"><circle cx="24" cy="33" r="1.8"/><circle cx="56" cy="33" r="1.8"/><circle cx="40" cy="16" r="2.2"/>'+shimmer('.3;1;.3','1.8s')+'</g>',
 piano:'<path d="M10 26Q41 31 70 26M9 45H44" stroke="#fff0d5" stroke-width="1.1" fill="none"/><g fill="#645457" stroke="none">'+[15,23,31].map(x=>'<rect x="'+x+'" y="31" width="3" height="7" rx="1"/>').join('')+'</g>',
 telescope:'<path d="M31 42 26 51m19-8 9 13" fill="none" stroke="#a98c73" stroke-width="1.5"/><circle cx="40" cy="43" r="4" fill="#c5af91" stroke-width="1.2"/>',
 dresser:'<path d="M14 16H66M14 33H66M14 51H66" stroke="#fff4df" stroke-width="1.1" fill="none"/><path d="M13 62H67" stroke="#8e6c5d" stroke-width="1.3"/>',
 desk:'<path d="M9 31H71M46 41H65" stroke="#fff3df" stroke-width="1.2"/><path d="M19 16h13m-13 4h9" stroke="#fff" opacity=".7" stroke-width="1"/>',
 bath:'<path d="M16 39Q40 50 64 39" fill="none" stroke="#f7ffff" stroke-width="1.5"/><g fill="#f6ffff" stroke="#a9cbdc" stroke-width=".8"><circle cx="21" cy="17" r="3"/><circle cx="53" cy="14" r="4"/>'+anim('transform','translate','0 0;0 -4;0 0','3s')+'</g>',
 sink:'<path d="M19 38Q40 47 61 38" stroke="#fff" stroke-width="1.3" fill="none"/><path d="M30 62H50" stroke="#f8eddf" stroke-width="1.2"/>',
 stove:'<path d="M18 18h16m12 0h16" stroke="#aaa4a5" stroke-width="1.2"/><path d="M21 50H59" stroke="#c9d7d7" opacity=".6" stroke-width="2"/>',
 book:'<path d="M19 64H62m-43 3h42" stroke="#bca68f" stroke-width=".7"/><path d="M26 32h28m-28 7h23" stroke="#fff3d9" opacity=".65" stroke-width="1"/>',
 toy:'<path d="M28 48q12 5 24 0M20 64l5-3m30 0 5 3" fill="none" stroke="#f9e8d8" stroke-width="1.1" stroke-dasharray="1 2"/>',
 aquarium:'<g fill="#fff" stroke="none" opacity=".85"><circle cx="20" cy="42" r="2"/><circle cx="24" cy="34" r="1.3"/><circle cx="56" cy="25" r="2"/>'+anim('transform','translate','0 5;0 -5;0 5','3s')+'</g><path d="M12 24V54M16 24V37" stroke="#fff" stroke-width="1.3" opacity=".8"/>',
 radio:'<g fill="#b8d8b0" stroke="none"><rect x="48" y="34" width="2" height="5"/><rect x="52" y="32" width="2" height="7"/><rect x="56" y="35" width="2" height="4"/>'+shimmer('.5;1;.5','1.6s')+'</g><path d="M13 61H67" stroke="#fff2dc" stroke-width="1.2"/>',
 mirror:'<ellipse cx="40" cy="35" rx="26" ry="29" fill="none" stroke="#fff2de" stroke-width="1.3"/><path d="M34 52q15-8 22-19" stroke="#f9ffff" opacity=".8" stroke-width="2.2" fill="none"/>',
 basket:'<path d="M16 38l8 28m5-28 5 30m7-30v30m12-30-5 30m14-30-8 27" stroke="#fff0d1" opacity=".6" stroke-width="1" fill="none"/>',
 cake:'<g fill="#d6899b" stroke="none"><circle cx="23" cy="51" r="2"/><circle cx="35" cy="57" r="2"/><circle cx="50" cy="51" r="2"/><circle cx="60" cy="57" r="1.6"/></g><ellipse cx="40" cy="9" rx="3" ry="5" fill="#fff2a0" stroke="none">'+shimmer('.45;1;.45','1s')+'</ellipse>',
 tent:'<path d="M10 66 40 12 70 66" fill="none" stroke="#fff3da" stroke-width="1.2" stroke-dasharray="2 2"/>',
 bench:'<path d="M12 19H68M12 29H68M9 49H71" stroke="#fff0d5" stroke-width="1.2" fill="none"/>',
 umbrella:'<path d="M8 33Q20 29 26 34Q40 29 54 34Q64 29 72 33" stroke="#fff0dc" stroke-width="1.3" fill="none" stroke-dasharray="2 2"/>',
 slide:'<path d="M31 20Q36 20 44 41T69 64" stroke="#fff4de" opacity=".8" stroke-width="2" fill="none"/>',
 swatch:'<rect x="14" y="14" width="52" height="52" rx="11" fill="none" stroke="#fff8e8" stroke-width="1.2" opacity=".8"/>',
 room:'<path d="M8 34 40 9 72 34" fill="none" stroke="#fff3dd" stroke-width="2"/><rect x="16" y="40" width="12" height="14" rx="2" fill="#d5e9e8"/><rect x="52" y="40" width="12" height="14" rx="2" fill="#d5e9e8"/>',
 yard:'<path d="M10 61q8-9 16 0m18 1q8-8 17 0" fill="none" stroke="#e4efd2" stroke-width="1.6"/>'
 };
 const patterned=['swatch','pillow','rug','frame','fridge','dresser','book','basket','tent','chair','sofa','bed','plant','cup'].includes(shape)?decorations[pattern]||'':'';
 const shine=['window','mirror','aquarium','lamp','clock','fridge','radio'].includes(shape)?'<path d="M22 25l7-7m-4 15 11-11" stroke="#fff" stroke-width="2.7" opacity=".68" fill="none"/>':'';
 let model=shapes[shape]||shapes.swatch;
 if(item?.id==='invernadero')model='<path d="M8 70V30Q8 8 40 5Q72 8 72 30V70Z" fill="'+c+'"/><path d="M14 32Q14 13 40 11Q66 13 66 32V64H14Z" fill="#cfece4"/><path d="M40 11V65M14 35H66M24 15V64M56 15V64" stroke="#90b8a4" fill="none" stroke-width="1.8"/><g fill="#8bae77" stroke-width="1.2"><path d="M20 56Q10 43 22 41Q31 45 24 56M54 56Q43 39 56 39Q67 45 60 56"/><path d="M18 55H29L27 65H20ZM52 55H63L61 65H54Z" fill="#c49b7e"/></g><rect x="33" y="41" width="14" height="29" rx="2" fill="#e8f4e8"/><circle cx="44" cy="56" r="1.8" fill="#b79762"/>';
 if(item?.id==='carrusel')model='<ellipse cx="40" cy="67" rx="34" ry="8" fill="'+c+'"/><path d="M6 27 40 5 74 27Q57 39 40 27Q23 39 6 27Z" fill="'+c+'"/><path d="M40 5 29 27M40 5 51 27" stroke="#fff3c3" fill="none"/><path d="M40 31V65" stroke="#e4bc63" stroke-width="5"/><g>'+anim('transform','translate','-5 0;5 0;-5 0','4s')+'<path d="M20 29V51M58 29V54" stroke="#ceaa59" stroke-width="2.4"/><path d="M10 52Q17 44 24 48L30 42 34 49 30 58H12Z" fill="#eab5bd"/><path d="M48 54Q55 46 62 50L68 44 72 51 68 60H50Z" fill="#b7cce6"/></g><circle cx="40" cy="5" r="3" fill="#fff0b4"/>';
 if(shape==='aurora')model='<rect x="5" y="6" width="70" height="65" rx="14" fill="'+c+'"/><g stroke="none"><path d="M7 53Q26 1 44 31T73 16V36Q56 69 40 45T7 66Z" fill="#8fe6d2" opacity=".78"/><path d="M7 42Q24 9 43 35T73 13V26Q55 53 43 42T7 51Z" fill="#dbb7fa" opacity=".78"/>'+anim('transform','translate','0 0;0 -4;0 0','6s')+'</g><g>'+sparkle(15,15,2.5)+sparkle(56,17,2)+sparkle(61,57,3)+shimmer('.35;1;.35','4s')+'</g>';
 if(item?.id==='arbol')model='<path d="M39 73V33M39 49 21 29M40 45 60 25" stroke="#9c7150" stroke-width="8" fill="none"/><g fill="'+c+'"><circle cx="25" cy="29" r="19"/><circle cx="49" cy="23" r="21"/><circle cx="57" cy="42" r="16"/></g><g fill="#fff1b1" stroke="#b48b46" stroke-width=".8">'+[ [20,24],[47,11],[58,35],[37,37],[23,45] ].map(([x,y])=>'<path d="M'+x+' '+(y-5)+'l2 3 5 1-4 3 1 4-4-2-4 2 1-4-4-3 5-1Z"/>').join('')+shimmer('.55;1;.55','3.5s')+'</g>';
 const materialized=finishMaterial(model,item,c,shape);
 const activity=shape==='clock'?'<g stroke="#977c67" stroke-width="1.4"><path d="M40 39V23" />'+anim('transform','rotate','0 40 39;360 40 39','60s')+'</g>':shape==='lamp'?'<g stroke="none" opacity=".45"><path d="M19 40H61L70 66H10Z" fill="#ffe9a3"/>'+shimmer('.18;.48;.18','4s')+'</g>':shape==='plant'?'<g fill="#d0e2a6" stroke="#76965f" stroke-width="1"><path d="M41 40Q31 15 36 9Q48 17 41 40"/>'+anim('transform','rotate','-3 41 42;3 41 42;-3 41 42','4s')+'</g>':'';
 const fx=materialized.tier==='cosmic'?'<g>'+sparkle(10,13,2.7)+sparkle(69,20,2)+sparkle(63,65,2.5)+shimmer('.15;1;.15','4s')+'</g>':materialized.tier==='gold'||materialized.tier==='crystal'?'<g>'+sparkle(15,18,2.8)+sparkle(64,56,2.4)+shimmer('.2;1;.2','3.5s')+'</g>':'';
 return '<svg viewBox="0 0 80 80" aria-hidden="true" class="pollArt material-'+materialized.tier+'"><defs>'+materialized.defs+'</defs><g stroke="'+ink+'" stroke-width="2.15" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="40" cy="73" rx="29" ry="4" fill="#6c5050" opacity=".10" stroke="none"/>'+materialized.body+(item?.id==='invernadero'||item?.id==='carrusel'||shape==='aurora'?'':(lineDetails[shape]||'')+(richDetails[shape]||'')+patterned+shine+activity)+fx+'</g></svg>';
}

const fruitShapes={
 blueberry:'<path d="M0-63Q54-67 61-11Q69 58 0 67Q-69 58-61-11Q-54-67 0-63Z" fill="#9299cb"/><path d="m-27-60 13-4 8-13 9 11 19-2-7 13-14 9-16-8Z" fill="#6975ab"/><path d="M-44-34q6-16 19-19M-42 33q7 12 17 16" stroke="#cdd5f1" fill="none" stroke-width="4"/>',
 cherry:'<path d="M-28-54Q-49-66-62-28Q-75 24-34 53Q-15 68 0 51Q15 68 34 53Q75 24 62-28Q49-66 28-54Q13-51 0-45Q-13-51-28-54Z" fill="#ce7b8e"/><path d="M-17-57Q-9-78 9-88M22-56Q17-76 9-88" stroke="#8c7650" fill="none" stroke-width="4"/><path d="M9-85q21-12 32 3-17 10-32-3Z" fill="#91ae77"/><path d="M-48-28q3-14 13-18m73 14q8 6 10 16" stroke="#f3b9be" fill="none" stroke-width="4"/>',
 orange:'<path d="M0-65Q58-69 64-12Q69 59 0 67Q-69 59-64-12Q-58-69 0-65Z" fill="#efb678"/><path d="M-3-64Q-9-82 0-82L6-69Q22-81 36-73Q26-59 7-63" fill="#98ad75"/><g fill="#d89355" stroke="none"><circle cx="-45" cy="-27" r="2"/><circle cx="-53" cy="-4" r="2"/><circle cx="-48" cy="23" r="2"/><circle cx="49" cy="-18" r="2"/><circle cx="52" cy="13" r="2"/><circle cx="38" cy="38" r="2"/><circle cx="-30" cy="49" r="2"/><circle cx="6" cy="55" r="2"/></g><path d="M-41-37q12-15 24-15" fill="none" stroke="#fff0b8" stroke-width="4"/>',
 apple:'<path d="M0-54Q-46-81-61-31Q-75 16-49 48Q-28 76 0 63Q28 76 49 48Q75 16 61-31Q46-81 0-54Z" fill="#df8996"/><path d="M0-54Q-13-73-6-87" stroke="#a07150" stroke-width="5" fill="none"/><path d="M-3-65Q15-86 35-76Q21-61-3-65Z" fill="#91ad76"/><path d="M-44-32q7-18 21-18" stroke="#f7bfc0" stroke-width="4" fill="none"/>',
 peach:'<path d="M0-57Q-36-78-57-39Q-80 14-42 49Q-11 81 0 63Q12 81 43 49Q80 14 57-39Q36-78 0-57Z" fill="#edaf9b"/><path d="M0-60Q16-80 37-74Q24-58 0-60" fill="#99b17c"/><path d="M0 27Q7 45 0 62" stroke="#d4867e" stroke-width="3" fill="none"/><path d="M-47-31Q-35-50-22-48" stroke="#ffe3c8" stroke-width="5" fill="none"/>',
 lime:'<path d="M0-66Q22-62 45-43Q79 0 45 43Q22 62 0 66Q-22 62-45 43Q-79 0-45-43Q-22-62 0-66Z" fill="#b6cd82"/><ellipse cy="42" rx="24" ry="19" fill="#e6efac"/><path d="M0 23v38M-21 32l42 20m-42 0 42-20" stroke="#90a96b" stroke-width="1.8"/><path d="M-45-33q9-13 19-17" fill="none" stroke="#e8efb5" stroke-width="4"/>',
 kiwi:'<ellipse cy="0" rx="64" ry="68" fill="#b59a72"/><ellipse cy="2" rx="57" ry="61" fill="#a8c37a"/><ellipse cy="39" rx="25" ry="20" fill="#e9ebaf"/><g stroke="#6e684e" stroke-width="2.7"><path d="m-43-27 2 4m-7 26 2 4m5 27 2 4m79-65-2 4m7 24-2 4m-4 27-2 4m-32 21 1 4m-17-2-1 4m-28-12 2 4m34-4-2 4"/></g>',
 coconut:'<ellipse cy="0" rx="66" ry="68" fill="#b68d72"/><ellipse cy="1" rx="56" ry="57" fill="#fff0d9"/><path d="M-57-25q-4 28 10 54m95-54q4 28-10 54M-36 52l6 6m55-7-5 7" stroke="#805e4b" fill="none" stroke-width="2.5"/><g fill="#946d56" stroke="none"><circle cx="-12" cy="46" r="4"/><circle cx="12" cy="46" r="4"/><circle cx="0" cy="54" r="4"/></g>',
 mango:'<path d="M-5-64Q42-70 60-28Q79 21 41 59Q16 81-14 62Q-64 46-66-9Q-70-57-5-64Z" fill="#edb86b"/><path d="M13-64Q20-80 40-76Q35-62 13-64Z" fill="#99b17a"/><path d="M-55-22Q-61 14-34 41Q-57 24-60-2Z" fill="#e6a083" stroke="none"/><path d="M-40-39q9-13 26-14" fill="none" stroke="#fff0b8" stroke-width="4"/>',
 pear:'<path d="M0-65Q31-65 38-26Q69-7 65 30Q58 69 0 69Q-58 69-65 30Q-69-7-38-26Q-31-65 0-65Z" fill="#b7cc83"/><path d="M0-63Q-8-77 2-85M1-68Q18-82 35-74Q25-61 1-68" fill="#96ac6d"/><path d="M-39-12q5-25 17-33M-45 28q5 15 15 20" fill="none" stroke="#e7edb6" stroke-width="4"/>',
 blackberry:'<g fill="#9789b7"><circle cx="-24" cy="-41" r="26"/><circle cx="24" cy="-41" r="26"/><circle cx="-41" cy="-9" r="25"/><circle cx="41" cy="-9" r="25"/><circle cx="-42" cy="24" r="23"/><circle cx="42" cy="24" r="23"/><circle cx="-24" cy="46" r="23"/><circle cx="24" cy="46" r="23"/><circle cy="57" r="18"/></g><path d="M-13-59Q-14-78 0-72Q10-85 20-73Q20-60 0-57" fill="#9aaf75"/><path d="M-41-12q-7 4-7 10m80-12q10 4 10 11M-21 39q-7 4-7 10" stroke="#c8bddf" fill="none" stroke-width="3"/>',
 pomegranate:'<path d="M-19-58-26-78-7-71 0-83 10-71 28-78 20-58Q65-49 65 5Q65 63 0 68Q-65 63-65 5Q-65-49-19-58Z" fill="#c9778e"/><ellipse cy="41" rx="25" ry="18" fill="#f5d0b6"/><g fill="#c46c8b" stroke="none"><circle cx="-10" cy="37" r="4"/><circle cx="0" cy="34" r="4"/><circle cx="10" cy="37" r="4"/><circle cx="-5" cy="46" r="4"/><circle cx="6" cy="46" r="4"/></g>',
 fig:'<path d="M-1-68Q24-69 38-28Q68-3 64 30Q53 67 0 68Q-53 67-64 30Q-68-3-38-28Q-24-69-1-68Z" fill="#b7a1c7"/><ellipse cy="40" rx="25" ry="21" fill="#e8b2b1"/><g stroke="#c48790" stroke-width="2"><path d="M0 21v38M-19 28 19 52M-19 52 19 28" fill="none"/></g><path d="M-2-67q-4-15 7-14l-2 13" fill="#96ad79"/>',
 golden:'<path d="M0-63Q57-69 63-10Q68 57 0 67Q-68 57-63-10Q-57-69 0-63Z" fill="#e8c55e"/><path d="M-2-64Q-11-84 0-83L6-69Q23-85 36-74Q26-60 7-62" fill="#b6c87d"/><g stroke="#b78a43" stroke-width="1.8" fill="#fff0a9"><path d="m-43-28 4 9 9 4-9 4-4 9-4-9-9-4 9-4Zm82 8 4 9 9 4-9 4-4 9-4-9-9-4 9-4ZM0 31l4 10 10 4-10 4-4 10-4-10-10-4 10-4Z"/></g>'
,

 lychee:'<path d="M0-63Q-12-78-3-81L3-68Q16-84 28-75Q25-63 8-62" fill="#94ad79"/><path d="M-3-65C34-65 58-42 61-9C66 27 45 65 4 66C-34 66-62 38-63 3C-65-36-36-63-3-65Z" fill="#db92a4"/><g fill="#f4b4bf" stroke="#b76d81" stroke-width="1.8"><path d="m-39-40 5-7 6 5-2 7-6 2Zm28-15 5-6 6 5-1 7-7 1Zm29 5 5-7 7 5-2 7-7 1Zm23 13 5-6 6 5-1 8-7 1Zm8 39 6-5 5 6-4 6-6-2Zm-90 1 5-6 7 4-2 8-7 1Zm-5 25 6-5 5 6-4 7-6-2Zm30 22 5-7 7 4-1 7-7 2Zm32 0 5-7 6 4-1 7-7 2Zm24-19 6-6 5 5-2 7-7 2Z"/></g><path d="M-23 37Q-1 29 23 36Q27 53 2 57Q-22 56-23 37Z" fill="#fff2dd" stroke="#b76d81" stroke-width="2"/>',
 avocado:'<path d="M-4-60q-13-18 1-22q5 10 3 21M2-65Q11-83 29-76Q25-61 2-65" fill="#87a46e"/><path d="M0-68C35-68 34-27 50-8C76 25 63 65 1 69C-61 69-77 28-51-9C-35-29-32-68 0-68Z" fill="#8eaa6c"/><path d="M0-58C22-59 29-27 42-8Q73 54 2 60Q-69 56-42-8Q-24-58 0-58Z" fill="#dce5a5" stroke="#698153" stroke-width="2"/><circle cx="2" cy="40" r="17" fill="#aa7653"/><path d="M-6 37q4-9 11-7" stroke="#d7ab82" fill="none"/>',
 starfruit:'<path d="M0-72 24-35 68-27Q76-25 70-15L43 18 49 59Q49 68 40 65L0 51-40 65Q-49 68-48 58L-43 18-73-16Q-79-25-68-27L-24-35Z" fill="#f4cf68"/><path d="M-3-63-15-37m48 14 23 4m-16 48 4 22m-81-19-4 20" stroke="#cf9946" stroke-width="3" fill="none"/><path d="M-3-68Q-21-85-29-73Q-19-64-3-68" fill="#92a96c"/>',
 strawberry:'<path d="M-1-60Q-65-76-60-8Q-54 45 0 69Q54 45 60-8Q65-76-1-60Z" fill="#e795a5"/><path d="M-31-62Q-16-78 0-67Q19-82 33-61L10-57 0-45-10-57Z" fill="#94b47a"/><g stroke="#fff0bc" stroke-width="3" stroke-linecap="round"><path d="m-40-26 3 6m75-6-3 6m-80 35 4 6m72-6-4 6m-22 27-2 6m-23-6 2 6"/></g>',
 pineapple:'<path d="M-4-62Q-36-95-20-89L0-67 5-98 15-71 34-90 24-61Z" fill="#88a96f"/><rect x="-57" y="-62" width="114" height="128" rx="45" fill="#e7bf6b"/><path d="m-51-30 91 88m-96-48 54 53m-30-114 88 88m-108 17 98-95m-99 51 64-63m-37 110 79-80" fill="none" stroke="#b88747" stroke-width="2"/>',
 watermelon:'<path d="M-62-45H62Q71 38 0 68Q-71 38-62-45Z" fill="#86b17c"/><path d="M-54-38H54Q60 33 0 59Q-60 33-54-38Z" fill="#ed9fa8"/><path d="m-38 8 3 7m68-7-3 7m-20 25-3 7m-16-7 3 7" fill="none" stroke="#72504c" stroke-width="3"/>',
 grape:'<g fill="#b4a0d3"><circle cx="-29" cy="-36" r="31"/><circle cx="29" cy="-36" r="31"/><circle cx="-39" cy="7" r="31"/><circle cx="39" cy="7" r="31"/><circle cx="-20" cy="37" r="29"/><circle cx="20" cy="37" r="29"/><circle cx="0" cy="56" r="18"/></g><path d="M0-60q-9-22 3-24m0 15q16-18 27-5-10 13-27 5" fill="#9bb17c"/>',
 banana:'<path d="M-43-58Q-59 6-16 39Q30 62 65 1Q55 71 1 70Q-68 67-66-3Q-65-43-43-58Z" fill="#f3d77f"/><path d="M-42-57l-10-8-7 12m15 64q14 37 48 42" stroke="#b48b49" fill="none"/>',
 dragon:'<path d="M0-65Q56-68 62-8Q66 55 0 67Q-66 55-62-8Q-56-68 0-65Z" fill="#da91ba"/><path d="M-49-36-64-47-60-16-43-21M49-36 64-47 60-16 43-21M-54 22-70 19-55 43-40 35M54 22 70 19 55 43 40 35M0-63-14-80 0-74 14-80Z" fill="#99bc81"/><ellipse cx="0" cy="41" rx="24" ry="17" fill="#fff5ea"/><path d="m-9 35 1 2m8 9 1 2m9-13 1 2m-17 15 1 1" stroke="#68535b"/>'
};
function genericFruit(shape,c){
 const profile=['pear','mango'].includes(shape)?'M0-67Q30-68 40-31Q68-5 64 28Q55 67 0 67Q-55 67-64 28Q-68-5-40-31Q-30-68 0-67Z':shape==='lemon'?'M0-64Q15-72 20-60Q66-44 66 0Q66 44 20 60Q0 75-20 60Q-66 44-66 0Q-66-44-20-60Z':'M0-63Q57-69 63-10Q68 57 0 67Q-68 57-63-10Q-57-69 0-63Z';
 return '<path d="M0-61Q-8-83 4-83L6-68Q19-84 32-76Q24-61 5-62" fill="#92ad78"/><path d="'+profile+'" fill="'+c+'"/><path d="M-45-35q9-18 23-19M-51 29q5 13 14 18" stroke="#fff7dc" opacity=".65" fill="none" stroke-width="4"/>'+(shape==='kiwi'||shape==='coconut'?'<ellipse cx="0" cy="40" rx="24" ry="18" fill="#f6e7b8"/><circle cx="0" cy="40" r="9" fill="'+(shape==='kiwi'?'#a8bf76':'#fff9ec')+'"/>':'');
}
function accessory(shape,c){
 const a={bow:'<path d="M-5-36Q-39-56-35-26Q-31-17-5-28Q39-56 35-26Q31-17 5-28Z" fill="'+c+'"/><circle cx="0" cy="-32" r="8" fill="#f6d9cc"/>',scarf:'<path d="M-39 19Q0 34 39 19L34 34Q0 46-34 34Z" fill="'+c+'"/><path d="M19 35 34 37 39 58 22 53Z" fill="'+c+'"/>',crown:'<path d="M-29-52-34-80-12-67 0-86 12-67 34-80 29-52Z" fill="'+c+'"/><circle cx="0" cy="-66" r="5" fill="#f9d5e0"/>',glasses:'<g fill="'+c+'" fill-opacity=".3"><rect x="-30" y="-13" width="25" height="19" rx="7"/><rect x="5" y="-13" width="25" height="19" rx="7"/><path d="M-5-5H5" fill="none"/></g>',flower:'<g transform="translate(32 -37)" fill="'+c+'"><circle cx="-8" cy="0" r="8"/><circle cx="0" cy="-8" r="8"/><circle cx="8" cy="0" r="8"/><circle cx="0" cy="8" r="8"/><circle r="5" fill="#f5cf75"/></g>',hat:'<path d="M-30-45H30L23-75H-23Z" fill="'+c+'"/><ellipse cy="-45" rx="43" ry="9" fill="'+c+'"/><path d="M-25-55H25" stroke="#fff1df" stroke-width="7"/>'};
 return a[shape]||'';
}
export function catArt(outfit=null,acc=null,mood='happy'){
 let dress=outfit?(fruitShapes[outfit.shape]||genericFruit(outfit.shape,outfit.color)):'<ellipse cx="0" cy="35" rx="43" ry="33" fill="#fff4e5"/><path d="M-13 34q13 9 26 0" fill="none" stroke="#e6d5be"/>';
 let extraDefs='',accessoryArt=acc?accessory(acc.shape,acc.color):'';
 if(outfit?.id){const primary=dress.match(/fill="(#[0-9a-f]{6})"/i)?.[1]||outfit.color;const m=finishMaterial(dress,outfit,primary,'costume');extraDefs+=m.defs;dress=m.body;}
 if(acc?.id){const m=finishMaterial(accessoryArt,acc,acc.color,'accessory');extraDefs+=m.defs;accessoryArt=m.body;}
 const eyes=mood==='sleep'?'<path d="M-25-7q7 8 14 0m22 0q7 8 14 0" fill="none"/>':mood==='sad'?'<ellipse cx="-18" cy="-8" rx="3.5" ry="5"/><ellipse cx="18" cy="-8" rx="3.5" ry="5"/><path d="M-23-17l9-3m28 0 9 3" fill="none"/>':'<ellipse cx="-18" cy="-8" rx="3.5" ry="5" fill="#574247"/><ellipse cx="18" cy="-8" rx="3.5" ry="5" fill="#574247"/><g fill="#fff" stroke="none"><circle cx="-19" cy="-10" r="1.1"/><circle cx="17" cy="-10" r="1.1"/></g>';
 return '<svg viewBox="-90 -92 180 177" aria-hidden="true">'+(extraDefs?'<defs>'+extraDefs+'</defs>':'')+'<ellipse cy="75" rx="57" ry="8" fill="#8c6b5b" opacity=".17"/><g stroke="#554245" stroke-width="3.3" stroke-linecap="round" stroke-linejoin="round"><path d="M27 45Q65 65 72 37Q75 28 82 32Q91 40 79 58Q61 76 31 62Z" fill="#fff4e5"/><path d="m76 39 7 4m-15 9 5 5" stroke="#d0b9a4" fill="none"/>'+dress+'<path d="M-39-19Q-46-37-39-48Q-33-48-20-34Q0-42 20-34L35-49Q43-48 41-20Q50-5 40 13Q29 28 0 27Q-30 27-41 13Q-49-5-39-19Z" fill="#fff7eb"/><path d="m-35-41 9 9-9 2zm70 0-9 9 9 2Z" fill="#efb6bd" stroke="none"/><path d="m-10-33 1 7m8-8 1 7m8-7-1 7" stroke="#d3bdb1" stroke-width="3"/><g stroke="none" fill="#eba4b1"><ellipse cx="-29" cy="3" rx="7" ry="4"/><ellipse cx="29" cy="3" rx="7" ry="4"/></g>'+eyes+'<path d="M-3 1Q0-2 3 1L0 4Z" fill="#d894a0" stroke-width="1.7"/><path d="'+(mood==='sad'?'M-6 9q6-5 12 0':'M-9 5q4 7 9 0q5 7 9 0')+'" fill="none" stroke-width="2.8"/><path d="m-40-7-13-3m13 12-13 3m93-12 13-3m-13 12 13 3" fill="none" stroke-width="2.4"/><g fill="#fff7eb"><ellipse cx="-24" cy="62" rx="11" ry="6"/><ellipse cx="24" cy="62" rx="11" ry="6"/><ellipse cx="-29" cy="30" rx="9" ry="7" transform="rotate(18 -29 30)"/><ellipse cx="29" cy="30" rx="9" ry="7" transform="rotate(-18 29 30)"/></g><path d="m-28 63 0 3m6-3v3m44-3v3m6-3v3" stroke="#d6b8ab" stroke-width="1.7"/>'+accessoryArt+'</g></svg>';
}
export function motif(pattern){
 const paths={heart:'<path d="M12 10Q4 2 3 10q0 6 9 11 9-5 9-11Q20 2 12 10Z"/>',leaf:'<path d="M5 19Q2 5 20 4Q22 18 5 19M5 19 16 9" fill="none" stroke="white" stroke-width="2"/>',cloud:'<path d="M3 15Q1 10 7 10Q8 3 15 7Q20 6 22 14Q26 19 18 20H7Q2 20 3 15Z"/>',star:'<path d="m12 2 3 7 8 1-6 5 2 8-7-5-7 5 2-8-6-5 8-1Z"/>',flower:'<path d="M12 8Q3 1 5 10Q-1 14 7 16Q7 25 12 18Q17 25 17 16Q25 14 19 10Q21 1 12 8Z"/>',wave:'<path d="M0 9Q6 2 12 9T24 9M0 17Q6 10 12 17T24 17" fill="none" stroke="white" stroke-width="2"/>'};
 if(!paths[pattern])return '';
 return 'url("data:image/svg+xml,'+encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="34" height="34" viewBox="-5 -5 34 34"><g fill="white" opacity=".37">'+paths[pattern]+'</g></svg>')+'")';
}
export function roomFinish(i){
 if(!i?.id)return '';
 const m=material(i,i.color,'swatch');
 return '<svg class="worldSurfaceArt" viewBox="0 0 360 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs>'+m.defs+'</defs><rect width="360" height="180" fill="'+m.fill+'"/></svg>';
}
export function itemArt(i,color=null){return i.type==='costume'?catArt(i):i.type==='accessory'?catArt(null,i):art(i.shape,color||i.color,i.pattern,i);}
export function coinArt(style='gold'){
 const c=style==='green'?'#a9d49e':style==='pink'?'#edaac1':'#f3d27b';
 return '<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="19" r="14" fill="#9b704c" stroke="#795640" stroke-width="1.5"/><circle cx="18" cy="16" r="14" fill="'+c+'" stroke="#795640" stroke-width="1.5"/><circle cx="18" cy="16" r="10.5" fill="none" stroke="#fff5d2" stroke-width="2"/><path d="M22 11q-9-5-9 2 0 4 5 4t5 4q-3 4-10 1m5-15v18" fill="none" stroke="#795640" stroke-width="2.2" stroke-linecap="round"/></svg>';
}
export function uiIcon(key){
 const paths={home:'<path d="m4 15 14-11 14 11v16H4Z" fill="#e8cdb0"/><path d="M14 31V21h8v10" fill="#91b38c"/>',shop:'<path d="M6 13H30V31H6Z" fill="#f3ddbd"/><path d="M3 13 8 5h20l5 8q-3 7-7 0-4 7-8 0-4 7-8 0-4 7-7 0Z" fill="#e7a9b7"/><path d="M14 31V22h8v9" fill="#a9c9b0"/>',wardrobe:'<path d="m11 5 7 4 7-4 8 8-7 6-3-4v16H13V15l-3 4-7-6Z" fill="#c8b9df"/>',decor:'<path d="M5 19H31V31H5Z" fill="#d4b08d"/><rect x="9" y="7" width="18" height="16" rx="5" fill="#e7b7c8"/><rect x="4" y="16" width="7" height="9" rx="3" fill="#e7b7c8"/><rect x="25" y="16" width="7" height="9" rx="3" fill="#e7b7c8"/>',gift:'<rect x="5" y="14" width="26" height="18" rx="3" fill="#e7abc0"/><rect x="3" y="10" width="30" height="7" rx="3" fill="#f2d27e"/><path d="M18 32V10Q4 10 9 3Q15 0 18 10Q31 0 29 7Q27 11 18 10" fill="none" stroke="#a56a68" stroke-width="3"/>',food:'<path d="M5 18H31L27 29H9Z" fill="#e4b890"/><path d="M8 18Q8 10 17 13Q23 4 29 18" fill="#e6c276"/><path d="M13 24h10" fill="none"/>',sleep:'<path d="M23 4Q7 4 6 19Q8 34 25 30Q31 27 32 22Q14 25 14 12Q15 7 23 4Z" fill="#d8c2ea"/><path d="m29 3 1 4 4 1-4 1-1 4-1-4-4-1 4-1Z" fill="#f5d17e"/>',fun:'<circle cx="18" cy="18" r="14" fill="#a9cce5"/><path d="M6 14Q22 4 30 22M12 31Q24 18 22 5" fill="none" stroke="#fff5df" stroke-width="4"/>',water:'<path d="M18 3Q8 14 8 22a10 10 0 0 0 20 0Q28 14 18 3Z" fill="#a9d8e7"/><path d="M13 21q0 6 6 7" stroke="#fff" fill="none" stroke-width="3"/>',clean:'<g fill="#c5e0e2"><circle cx="25" cy="8" r="5"/><circle cx="14" cy="5" r="3"/><circle cx="31" cy="17" r="3"/></g><rect x="4" y="15" width="25" height="17" rx="6" fill="#e8b6c6"/><rect x="9" y="20" width="15" height="7" rx="3" fill="#fff0dc"/><path d="M7 18q1-2 5-2" fill="none" stroke="#fff9ed"/>',back:'<path d="m17 7-12 11 12 11m-11-11h25" fill="none" stroke-width="4"/>',coin:coinArt('gold')};
 return '<svg viewBox="0 0 36 36" aria-hidden="true"><g stroke="#654b4b" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+(paths[key]||paths.home)+'</g></svg>';
}
