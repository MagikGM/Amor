import {doc,runTransaction,serverTimestamp} from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js';
import {art,catArt,coinArt} from './world-art.js?v=3.3.0';
export const crops={strawberry:['Fresa',5,20,4,'rice','#e6a0ad'],apple:['Manzana',12,60,8,'bento','#a9c58a'],starfruit:['Carambola',25,180,16,'feast','#ebc875']};
export const trails={fish:['Pesca','pond','#91c5d3'],butterfly:['Mariposas','plant','#b9a5db'],gem:['Cristales','portal','#b9dce3'],star:['Constelaciones','telescope','#a9a0d8']};
export const missions={day:['Diaria',24,2,2,0,35],week:['Semanal',168,12,12,3,180],month:['Mensual',720,40,40,10,650]};
export const lifeRef=db=>doc(db,'mundo','vida');
const stamp=()=>serverTimestamp(),ms=t=>t?.toMillis?.()??0,H=3600000;
export const initialLife=w=>({crop:'',planted:null,watered:false,fruit:{strawberry:0,apple:0,starfruit:0},harvests:0,finds:{fish:0,butterfly:0,gem:0,star:0},explored:null,missions:Object.fromEntries(Object.keys(missions).map(k=>[k,{at:null,games:w.games,care:w.careCount,harvests:0}])),duo:{Marcos:null,Fany:null},duoPaid:null,action:'start',item:'',at:stamp()});
export const cropReady=(p,now=Date.now())=>!!p?.crop&&p.watered&&now>=ms(p.planted)+crops[p.crop][2]*60000&&now<ms(p.planted)+48*H;
export const cropExpired=(p,now=Date.now())=>!!p?.crop&&now>=ms(p.planted)+48*H;
export function missionState(p,w,k,now=Date.now()){const m=missions[k],b=p.missions[k];const counts=[Math.max(0,w.games-b.games),Math.max(0,w.careCount-b.care),Math.max(0,p.harvests-b.harvests)],goals=m.slice(2,5);return {counts,goals,wait:Math.max(0,b.at?ms(b.at)+m[1]*H-now:0),ready:counts.every((n,i)=>n>=goals[i])&&(!b.at||now>=ms(b.at)+m[1]*H)};}
export const duoReady=(p,now=Date.now())=>['Marcos','Fany'].every(k=>ms(p.duo[k])>ms(p.duoPaid)&&now-ms(p.duo[k])<24*H);
export async function lifeAction(db,name,kind,item=''){
 return runTransaction(db,async tx=>{
  const ref=lifeRef(db),wr=doc(db,'mundo','cartera'),cr=doc(db,'mundo','cuidados');
  const [ls,ws,cs]=await Promise.all([tx.get(ref),tx.get(wr),tx.get(cr)]);
  const w=ws.data(),p=ls.data();if(!w)throw Error('Abre nuestro mundo.');
  if(!p){if(kind!=='start')throw Error('Abre Actividades primero.');tx.set(ref,initialLife(w));return;}
  const now=Date.now(),next={action:kind,item,at:stamp()};let delta=0;
  if(kind==='plant'){if(!crops[item]||p.crop)throw Error('Primero libera el cultivo.');delta=-crops[item][1];Object.assign(next,{crop:item,planted:stamp(),watered:false});}
  else if(kind==='water'){if(!p.crop||p.watered||cropExpired(p,now))throw Error('No necesita agua.');next.item=p.crop;next.watered=true;}
  else if(kind==='clear'){if(!cropExpired(p,now))throw Error('Todavía puede crecer.');next.item=p.crop;Object.assign(next,{crop:'',planted:null,watered:false});}
  else if(kind==='harvest'){if(!cropReady(p,now))throw Error('Aún no está listo.');next.item=p.crop;Object.assign(next,{fruit:{...p.fruit,[p.crop]:p.fruit[p.crop]+3},harvests:p.harvests+1,crop:'',planted:null,watered:false});}
  else if(kind==='sell'||kind==='cook'){const c=crops[item],count=kind==='cook'?2:1;if(!c||p.fruit[item]<count)throw Error('Falta cosecha.');next.fruit={...p.fruit,[item]:p.fruit[item]-count};if(kind==='sell')delta=c[3];else{const care=cs.data(),food=c[4];if(!care)throw Error('Abre Cuidados primero.');if(care.stock[food]>=99)throw Error('Despensa llena.');tx.update(cr,{stock:{...care.stock,[food]:care.stock[food]+1},clock:Math.max(now,care.clock),action:'cook',item:food,at:stamp()});}}
  else if(kind==='explore'){if(!trails[item]||p.explored&&now<ms(p.explored)+2*H)throw Error('La siguiente expedición aún no está disponible.');next.finds={...p.finds,[item]:p.finds[item]+1};next.explored=stamp();}
  else if(kind==='mission'){if(!missions[item]||!missionState(p,w,item,now).ready)throw Error('Reto pendiente.');delta=missions[item][5];next.missions={...p.missions,[item]:{at:stamp(),games:w.games,care:w.careCount,harvests:p.harvests}};}
  else if(kind==='help'){if(ms(p.duo[name])>ms(p.duoPaid)&&now-ms(p.duo[name])<24*H)throw Error('Ya participaste.');next.item=name;next.duo={...p.duo,[name]:stamp()};}
  else if(kind==='duo'){if(!duoReady(p,now))throw Error('Falta participar los dos.');next.duoPaid=stamp();delta=50;}
  else throw Error('Acción desconocida.');
  if(w.balance+delta<0)throw Error('No tenemos suficiente dinero.');
  if(delta)tx.update(wr,{balance:w.balance+delta,lifeAt:stamp()});
  tx.update(ref,next);
 });
}
export const season=()=>{const m=Number(new Intl.DateTimeFormat('es-MX',{month:'numeric',timeZone:'America/Mexico_City'}).format(new Date()));return ['Año nuevo','San Valentín','Flores de marzo','Primavera','Jardín de mayo','Verano','Sol de julio','Mar de agosto','Otoño','Halloween','Festival de hojas','Navidad'][m-1];};
export function atmosphere(now=new Date()){const p=new Intl.DateTimeFormat('en-US',{timeZone:'America/Mexico_City',hour:'2-digit',hourCycle:'h23',day:'numeric',month:'numeric'}).formatToParts(now),get=k=>Number(p.find(x=>x.type===k)?.value),h=get('hour'),n=get('day')+get('month')*31+Math.floor(h/4);return {phase:h<6||h>=20?'night':h<8?'dawn':h>=17?'dusk':'day',weather:n%7===0?'rain':n%11===0?'wind':n%13===0?'snow':'clear'};}
export function skyArt(phase,weather){const night=phase==='night',rain=weather==='rain',snow=weather==='snow';return '<svg viewBox="0 0 400 230" preserveAspectRatio="xMidYMid slice" aria-hidden="true">'+(night?'<circle cx="318" cy="42" r="23" fill="#fff1c2"/><circle cx="329" cy="34" r="21" fill="#646986"/>'+Array.from({length:23},(_,i)=>'<circle class="lifeStar" cx="'+((i*73+11)%400)+'" cy="'+((i*31+4)%130)+'" r="'+(i%4===0?2:1)+'" fill="#fff7d9"/>').join(''):'')+(rain||snow?Array.from({length:24},(_,i)=>rain?'<path class="lifeRain" d="M'+((i*73)%410)+' '+((i*37)%230)+'l-5 14" stroke="#b4d8ee" stroke-width="2" stroke-linecap="round" style="animation-delay:-'+(i%9)*.17+'s"/>':'<circle class="lifeSnow" cx="'+((i*73)%410)+'" cy="'+((i*37)%230)+'" r="2.5" fill="#fff" style="animation-delay:-'+(i%9)*.3+'s"/>').join(''):'')+'</svg>';}
const el=(tag,t,c)=>{const e=document.createElement(tag);if(t!=null)e.textContent=t;if(c)e.className=c;return e;};
function card(title,svg,caption,label,fn,disabled=false){const c=el('article',null,'worldItem lifeCard'),a=el('div',null,'worldItemArt');a.innerHTML=svg;c.append(a,el('strong',title));if(caption)c.append(el('small',caption));if(label){const b=el('button',label,'primary');b.type='button';b.disabled=disabled;b.onclick=fn;c.append(b);}return c;}
const countdown=t=>Math.max(0,Math.ceil(t/60000))+' min';
export function renderLife(body,{p,w,name,tab,change,act,notes,saveNote,busy,ready,records}){
 const nav=el('div',null,'worldChips lifeChips');for(const [k,t] of [['garden','Jardín'],['cook','Cocina'],['missions','Retos'],['finds','Colecciones'],['duo','Nosotros'],['records','Récords']]){const b=el('button',t);b.type='button';b.setAttribute('aria-pressed',String(tab===k));b.onclick=()=>change(k);nav.append(b);}body.append(nav);
 if(!ready){body.append(el('p','Sincronizando actividades…'));return;}if(!p){body.append(card('Nuestro jardín',art('planter','#a9cbb0'),'Actividades compartidas','Abrir',()=>act('start'),busy));return;}
 const grid=el('div',null,'worldShop lifeGrid'),now=Date.now();
 if(tab==='garden'){
  if(p.crop){const c=crops[p.crop],expired=cropExpired(p,now),done=cropReady(p,now);grid.append(card(c[0],art('planter',c[5],done?'flower':'leaf'),expired?'Marchita':done?'Lista · +3 frutas':p.watered?countdown(ms(p.planted)+c[2]*60000-now):'Necesita agua',expired?'Retirar':done?'Cosechar':p.watered?'Creciendo':'Regar',()=>act(expired?'clear':done?'harvest':'water',p.crop),busy||(!expired&&!done&&p.watered)));}
  else for(const [k,c] of Object.entries(crops))grid.append(card(c[0],catArt({shape:k,color:c[5]}),'$'+c[1]+' · '+c[2]+' min','Plantar',()=>act('plant',k),busy||w.balance<c[1]));
  for(const [k,c] of Object.entries(crops))grid.append(card(c[0],catArt({shape:k,color:c[5]}),'×'+p.fruit[k]+' · $'+c[3],'Vender 1',()=>act('sell',k),busy||p.fruit[k]<1));
 }else if(tab==='cook'){for(const [k,c] of Object.entries(crops))grid.append(card({rice:'Arroz con fresas',bento:'Bento de manzana',feast:'Banquete de carambola'}[c[4]],art('cake',c[5]),'2 '+c[0].toLowerCase()+' · '+p.fruit[k]+' disponibles','Preparar',()=>act('cook',k),busy||p.fruit[k]<2));}
 else if(tab==='missions'){body.append(el('strong',season(),'lifeSeason'));for(const [k,m] of Object.entries(missions)){const q=missionState(p,w,k),c=card(m[0],art('frame',k==='month'?'#d8c7ea':'#b8d3a2'),'$'+m[5],q.wait?'En '+countdown(q.wait):q.ready?'Cobrar':'Pendiente',()=>act('mission',k),busy||!q.ready);q.goals.forEach((g,i)=>{if(!g)return;const line=el('div',null,'lifeProgress'),fill=el('i');fill.style.width=Math.min(100,100*q.counts[i]/g)+'%';line.append(fill,el('span',['Juegos','Cuidados','Cosechas'][i]+' '+Math.min(q.counts[i],g)+'/'+g));c.append(line);});grid.append(c);}}
 else if(tab==='finds'){const wait=p.explored?Math.max(0,ms(p.explored)+2*H-now):0;for(const [k,c] of Object.entries(trails))grid.append(card(c[0],art(c[1],c[2]),'×'+p.finds[k]+' · '+(p.finds[k]>=10?'Experto':p.finds[k]>=3?'Explorador':'Inicio'),wait?'En '+countdown(wait):'Explorar',()=>act('explore',k),busy||!!wait));}
 else if(tab==='duo'){const other=name==='Marcos'?'Fany':'Marcos',done=ms(p.duo[name])>ms(p.duoPaid)&&now-ms(p.duo[name])<24*H;grid.append(card('Reto juntos',catArt(),['Marcos','Fany'].map(k=>k+' '+(ms(p.duo[k])>ms(p.duoPaid)&&now-ms(p.duo[k])<24*H?'✓':'○')).join(' · '),duoReady(p,now)?'Cobrar $50':done?'Esperando':'Participar',()=>act(duoReady(p,now)?'duo':'help'),busy||(done&&!duoReady(p,now))));const note=notes[other];grid.append(card('De '+other,art('frame','#e8a8be'),note?.text||'Aún no hay mensaje',null,null));const b=card('Dejar un detalle',art('cake','#e8a8be'),notes[name]?.text||'♡','Escribir',()=>{const t=prompt('Mensaje para '+other,notes[name]?.text||'');if(t!==null&&t.trim())saveNote(t.trim().slice(0,120));},busy);grid.append(b);}
 else{for(const [title,values] of records)grid.append(card(title,art('clock','#e8c47b'),values.join(' · '),null,null));}
 body.append(grid);
}
