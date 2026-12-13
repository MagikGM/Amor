// Iconos originales en SVG, iguales en Android, iOS y escritorio.
(()=>{
 const ns='http://www.w3.org/2000/svg';
 const heart='<path d="M12 21C8 17 2 13 2 8a5 5 0 0 1 10-1 5 5 0 0 1 10 1c0 5-6 9-10 13Z" fill="#e991aa"/>';
 const cat='<path d="M4 10 3 3l7 4h4l7-4-1 7c4 9-2 12-8 12S0 19 4 10Z" fill="#fff0db"/><path d="M4 5 8 8H5ZM20 5l-4 3h3Z" fill="#efa9bd" stroke="none"/>';
 const eyes='<circle cx="8" cy="13" r="1.4" fill="#664656"/><circle cx="16" cy="13" r="1.4" fill="#664656"/>';
 const smile='<path d="M10 16q2 3 4 0" fill="none"/>';
 const face=(f)=>cat+f+'<path d="M4 16h3m10 0h3" stroke="#e991aa" stroke-width="2"/>';
 const map={
 '😸':face('<path d="M6 13q2-4 4 0m4 0q2-4 4 0" fill="none"/>'+smile),
 '😿':face(eyes+'<path d="M10 18q2-3 4 0" fill="none"/><path d="M17 15q-4 6 0 6t0-6" fill="#9ec9ed"/>'),
 '😴':face('<path d="M6 13q2 3 4 0m4 0q2 3 4 0" fill="none"/><circle cx="12" cy="17" r="1.7" fill="#e991aa"/>'),
 '😾':face(eyes+'<path d="m6 10 4 2m4 0 4-2m-8 8q2-3 4 0" fill="none"/>'),
 '🥺':face('<circle cx="8" cy="13" r="2.4" fill="#664656"/><circle cx="16" cy="13" r="2.4" fill="#664656"/><circle cx="7.4" cy="12.3" r=".7" fill="white" stroke="none"/><circle cx="15.4" cy="12.3" r=".7" fill="white" stroke="none"/><path d="M10 18q2-2 4 0" fill="none"/>'),
 '😻':face('<path d="M8 15 5 12q-1-4 3-2 4-2 3 2Zm8 0-3-3q-1-4 3-2 4-2 3 2Z" fill="#e991aa"/>'+smile),
 '💗':heart,'💞':heart+'<path d="M5 3 2 1m17 3 3-2" fill="none" stroke="#e991aa"/>',
 '🫂':'<circle cx="7" cy="7" r="4" fill="#f6bdce"/><circle cx="17" cy="7" r="4" fill="#b5bce7"/><path d="M2 20v-5q0-5 5-5t5 5q0-5 5-5t5 5v5Z" fill="#f6bdce"/><path d="M4 14q8 8 16 0M20 14Q12 22 4 14" fill="none" stroke-width="2.4"/>',
 '💋':'<path d="M2 12q4-1 7-5l3 2 3-2q3 4 7 5-5 7-10 7T2 12Z" fill="#e991aa"/><path d="M3 12q9 3 18 0" fill="none"/>',
 '🍪':'<circle cx="12" cy="12" r="10" fill="#edc498"/><path d="m6 7 1 1m9-1 1 2m-8 6 1 2m7-3 1 1" stroke="#93674e" stroke-width="3"/>',
 '🌸':'<path d="M12 9C4-2 0 10 8 12c-10 5 1 13 4 4 3 9 14 1 4-4 8-2 4-14-4-3Z" fill="#f0a7ba"/><circle cx="12" cy="12" r="3" fill="#ffe0a0"/>',
 '🥑':'<path d="M14 3q3-4 7-1-2 4-6 3" fill="#9eaf72"/><path d="M13 4q4 0 4 5c0 4 5 5 4 9s-6 6-11 5-9-4-7-8c1-3 5-5 6-8q2-4 4-3Z" fill="#91aa70"/><path d="M13 7q2-1 2 3c0 3 5 5 4 8s-5 4-9 3-6-3-5-5 5-5 6-8Z" fill="#dfe6a1" stroke="none"/><circle cx="12" cy="16" r="3.7" fill="#a57450"/>',
 '🌟':'<path d="M11 2q1-2 2 0l3 6 6 1q2 0 1 2l-5 4 1 6q1 2-1 1l-6-3-6 3q-2 1-1-1l1-6-5-4q-1-2 1-2l6-1Z" fill="#f7cf66"/><path d="m12 5-1 4m8 2-3 1m0 6-2-3m-6 3 1-3" fill="none" stroke="#cb9441"/><path d="M11 4Q6 4 6 1q4-1 5 3Z" fill="#91a66c"/>',
 '🐾':'<ellipse cx="12" cy="16" rx="6.5" ry="5" fill="#eab1c3"/><ellipse cx="5" cy="9" rx="2.5" ry="3" fill="#eab1c3"/><ellipse cx="10" cy="5" rx="2.5" ry="3" fill="#eab1c3"/><ellipse cx="16" cy="5" rx="2.5" ry="3" fill="#eab1c3"/><ellipse cx="21" cy="9" rx="2.5" ry="3" fill="#eab1c3"/>',
 '✏':'<path d="M4 16 15 4l5 5L9 21 3 22Z" fill="#f5cf79"/><path d="m15 4 2-2q1-1 2 0l3 3q1 1 0 2l-2 2Z" fill="#eca0b7"/><path d="m4 16 5 5-6 1Z" fill="#fff0d8"/><path d="m3 22 1-4 3 3Z" fill="#664656"/><path d="m13 6 5 5" fill="none" stroke="#fff6df" stroke-width="1.5"/><path d="m12 9-5 6" fill="none" stroke="#d59e49"/>',
 '👀':'<ellipse cx="7" cy="12" rx="5" ry="7" fill="#fff5e7"/><ellipse cx="17" cy="12" rx="5" ry="7" fill="#fff5e7"/><circle cx="8" cy="13" r="2.5" fill="#664656"/><circle cx="18" cy="13" r="2.5" fill="#664656"/>',
 '🔔':'<path d="M4 17q3-3 3-8a5 5 0 0 1 10 0q0 5 3 8Z" fill="#f4d299"/><path d="M10 20q2 3 4 0" fill="none"/>',
 '✦':'<path d="m12 1 3 8 8 3-8 3-3 8-3-8-8-3 8-3Z" fill="#f4d299"/>'
 };
 const pattern=new RegExp('('+Object.keys(map).join('|')+')(?:\\uFE0F)?','gu');
 function icon(symbol){const svg=document.createElementNS(ns,'svg');svg.setAttribute('viewBox','0 0 24 24');svg.setAttribute('class','pollitoIcon');svg.setAttribute('aria-hidden','true');const g=document.createElementNS(ns,'g');g.setAttribute('stroke','#664656');g.setAttribute('stroke-width','1.25');g.setAttribute('stroke-linejoin','round');g.setAttribute('stroke-linecap','round');g.innerHTML=map[symbol];svg.append(g);return svg;}
 function convert(n){if(n.nodeType!==3||!n.parentElement||n.parentElement.closest('svg,script,style,textarea,input,select,[contenteditable]'))return;const value=n.nodeValue;pattern.lastIndex=0;if(!pattern.test(value))return;pattern.lastIndex=0;const frag=document.createDocumentFragment();let start=0;for(const m of value.matchAll(pattern)){frag.append(document.createTextNode(value.slice(start,m.index)),icon(m[1]));start=m.index+m[0].length;}frag.append(document.createTextNode(value.slice(start)));n.replaceWith(frag);}
 function scan(root){if(root.nodeType===3)return convert(root);if(root.nodeType!==1||root.closest('svg,script,style,textarea,input,select,[contenteditable]'))return;const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),nodes=[];while(w.nextNode())nodes.push(w.currentNode);nodes.forEach(convert);}
 scan(document.body);new MutationObserver(records=>{for(const r of records){if(r.type==='characterData')convert(r.target);else for(const n of r.addedNodes)scan(n);}}).observe(document.body,{childList:true,subtree:true,characterData:true});
})();
