import {getAuth} from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js';
import {getFirestore,doc,collection,onSnapshot,runTransaction,serverTimestamp,setDoc,deleteDoc} from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js';
import {catalog,byId,home,awards,meals} from './world-catalog.js?v=2.7.1';
import {art,itemArt,catArt,coinArt,uiIcon,motif} from './world-art.js?v=2.7.1';
const initial=()=>({balance:100,owned:[],lastItem:'',lastDaily:null,lastCare:null,careCount:0,careKind:'',games:0,lastProbable:0,lastPrefieres:0,lastDiary:0,claimed:[],lastAward:'',lastMemory:null,lastHarvest:null});
const money=n=>'$'+Number(n).toLocaleString('es-MX');
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
function button(text,fn,cls='secondary'){const b=el('button',text,cls);b.type='button';b.onclick=fn;return b;}
const owned=(w,id)=>w.owned.includes(id);
const daily=w=>250+(owned(w,'arbol')?200:0)+(owned(w,'aurora')?1200:0);
const cooldown=(t,h)=>!t||Date.now()-t.toMillis()>=h*3600000;
const stamp=()=>serverTimestamp();
const ref=db=>doc(db,'mundo','cartera');
const fresh=s=>!s.metadata.fromCache&&!s.metadata.hasPendingWrites;
const miniRewards={memory:['lastMemory',220],harvest:['lastHarvest',180],sequence:['lastExtra',260],puzzle:['lastExtra',260],math:['lastExtra',260]};
export async function claimWorldMini(type){
 const a=miniRewards[type];if(!a)throw Error('Juego desconocido.');
 const db=getFirestore(),wallet=ref(db);
 return runTransaction(db,async tx=>{
  const snap=await tx.get(wallet);if(!snap.exists())throw Error('Estrenen su mundo primero.');
  const w=snap.data();if(!cooldown(w[a[0]],.5))throw Error('La recompensa de este minijuego vuelve a estar disponible en 30 minutos.');
  tx.update(wallet,{balance:w.balance+a[1],games:w.games+1,[a[0]]:stamp()});return a[1];
 });
}
const activities={probable:['juegos','probable','lastProbable',150],prefieres:['juegos','prefieres','lastPrefieres',150],diario:['estado','diario','lastDiary',350]};
export async function claimWorldActivity(type,expected=null){
 const a=activities[type];if(!a)throw Error('Actividad desconocida.');
 const db=getFirestore();
 return runTransaction(db,async tx=>{
  const wallet=ref(db),wSnap=await tx.get(wallet);
  if(!wSnap.exists())throw Error('Abre Nuestro mundito y crea la cartera primero.');
  const w=wSnap.data(),ctrl=(await tx.get(doc(db,a[0],a[1]))).data();
  if(!ctrl||(expected&&(type==='diario'?ctrl.turno:ctrl.ronda)!==expected))throw Error('La actividad ya cambió.');
  if(ctrl.numero<=w[a[2]])throw Error('Esa recompensa ya se cobró.');
  const paths=type==='diario'?['turnos',ctrl.turno,'entregas']:['juegos',type,'rondas',ctrl.ronda,'respuestas'];
  const checks=await Promise.all(['Marcos','Fany'].map(n=>tx.get(doc(db,...paths,n))));
  if(checks.some(s=>!s.exists()))throw Error('Primero tienen que participar los dos.');
  tx.update(wallet,{balance:w.balance+a[3],[a[2]]:ctrl.numero,...(type==='diario'?{}:{games:w.games+1})});
  return a[3];
 });
}

const needs=[
 ['food','Comida','comer',12,3,-5,'#dda16a','Alimentar'],
 ['sleep','Sueño','descansar',16,4,0,'#a89aca','Dormir'],
 ['fun','Diversión','jugar',10,2,35,'#8ebda3','Jugar'],
 ['clean','Higiene','limpiar',20,5,-3,'#8cbdda','Bañar']
];
const petInitial=()=>({food:stamp(),sleep:stamp(),fun:stamp(),clean:stamp(),outfit:'',accessory:''});
const isFurniture=i=>i&&['object','luxury'].includes(i.type);
const xpFor=w=>w.games*25+w.careCount*15+w.owned.length*5;
const levelFor=w=>Math.floor(Math.sqrt(xpFor(w)/100))+1;
const mealById=Object.fromEntries(meals.map(m=>[m[0],m]));
const eventNames=['Año nuevo','Mes del cariño','Flores de marzo','Primavera','Jardín de mayo','Verano de frutas','Sol de julio','Mar de agosto','Hojitas de septiembre','Noche de estrellas','Bosque de otoño','Festival de invierno'];
const eventIcons=['✦','♥','❀','✿','☘','☀','☼','≈','❧','★','♧','❄'];
const eventColors=['#e2bf72','#e6a5b5','#b8cda0','#dfb4d0','#a8c4a0','#f2c885','#e9b391','#a6cfda','#d7b08c','#ada7d5','#ca9c7f','#b5d7e3'];
const currentMonth=()=>new Date().getUTCMonth()+1;
const nextUnit=(w,i)=>{if(!owned(w,i.id))return i.id;if(i.type!=='object'||i.baseId)return null;for(let n=2;n<=20;n++){const id=i.id+'~'+n;if(!owned(w,id))return id;}return null;};
const limit=(n,a,b)=>Math.max(a,Math.min(b,Math.round(n)));
const normalized=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const categoryLabels={all:'Todo',object:'Muebles y decoración',costume:'Disfraces',accessory:'Accesorios',zone:'Zonas',wall:'Paredes',floor:'Suelos',roof:'Techos',color:'Tintes',luxury:'Exclusivos'};
const shopOrder=catalog.map(row=>byId[row[0]]).sort((a,b)=>a.price-b.price||a.name.localeCompare(b.name,'es'));
function foodArt(shape){const colors={food:'#c49462',fish:'#95c4d8',rice:'#fff9e5',soup:'#dca76c',bento:'#efb6c0',feast:'#b5cb90',royal:'#e9c76f'};const c=colors[shape]||colors.food;const fills={food:'<g fill="#b98559"><circle cx="12" cy="16" r="4"/><circle cx="21" cy="15" r="4"/><circle cx="17" cy="11" r="3.5"/><circle cx="27" cy="18" r="3"/></g>',fish:'<path d="M7 17Q14 6 26 15L32 10V24L26 19Q14 29 7 17Z" fill="#9bcadd"/><circle cx="12" cy="16" r="1.4" fill="#554245"/><path d="M21 13l-3 8" fill="none"/>',rice:'<path d="M8 18Q6 10 12 11Q14 5 19 9Q25 6 29 15L29 20Z" fill="#fff8e8"/><path d="M12 15l2-2m6 2 2-2m2 5 2-1" fill="none"/>',soup:'<ellipse cx="18" cy="19" rx="14" ry="7" fill="#e8b876"/><g fill="#91b17c"><rect x="11" y="14" width="4" height="3" rx="1"/><rect x="23" y="17" width="4" height="3" rx="1"/></g><path d="M15 7q-3-3 0-6m7 7q3-3 0-6" fill="none"/>',bento:'<rect x="6" y="7" width="24" height="21" rx="4" fill="#edb6c0"/><path d="M18 8v19M7 17h23" fill="none"/><circle cx="12" cy="12" r="3" fill="#fff1dc"/><circle cx="24" cy="22" r="3" fill="#9ebc85"/><path d="M22 11q2-4 5 0l-3 4Z" fill="#d88c99"/>',feast:'<g fill="#91b47b"><ellipse cx="12" cy="14" rx="5" ry="4"/><ellipse cx="24" cy="16" rx="5" ry="4"/></g><path d="M13 13q5-9 10 0l-1 8H14Z" fill="#d89582"/><path d="M18 10V5" fill="none"/>',royal:'<path d="M7 18l3-11 7 6 5-8 5 8 4-6 1 11Z" fill="#e8c76d"/><g fill="#fff8e3"><circle cx="14" cy="17" r="2"/><circle cx="24" cy="16" r="2"/></g><path d="M18 2v4M16 4h4" fill="none"/>'};return '<svg viewBox="0 0 36 36" aria-hidden="true"><g stroke="#6d5545" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round"><ellipse cx="18" cy="29" rx="16" ry="4" fill="#e9d4b8"/>'+fills[shape]+'<path d="M3 20Q4 31 18 31Q32 31 33 20Z" fill="'+c+'"/><path d="M8 24q10 5 20 0" fill="none" stroke="#fff3df"/></g></svg>';}
 function iconButton(key,label,fn,cls='worldIconButton',showLabel=true){
 const b=button(null,fn,cls);b.innerHTML=uiIcon(key);b.setAttribute('aria-label',label);b.title=label;if(showLabel)b.append(el('span',label));return b;
}
export function openWorld(root,name){
 const db=getFirestore(),uid=getAuth().currentUser?.uid,wallet=ref(db),petRef=doc(db,'mundo','mascota');
 let active=true,w=null,pet=null,rooms={},objects={},loaded=false,petLoaded=false,petCreating=false,petError=false;
 let tab='home',zone='casa',selection='',draft=null,busy=false,msg='',filter='all',query='',visible=48,inventoryQuery='',invVisible=30,wearType='costume',dragging=false,petMood='',petSpot=null,moodTimer=0,toastTimer=0,coin='gold';
 try{coin=localStorage.getItem('pollitos.world.coin.'+name)||'gold';}catch{}
 const valid=()=>active&&getAuth().currentUser?.uid===uid;
 const stops=[];
 const status=el('p','','worldToast');status.setAttribute('role','status');status.hidden=true;
 function say(s){msg=s;status.textContent=s;status.hidden=!s;clearTimeout(toastTimer);if(s&&s!=='Guardando…')toastTimer=setTimeout(()=>{msg='';status.textContent='';status.hidden=true;},4500);}
 function chooseTab(t){if(draft&&!confirm('¿Descartar la posición sin guardar?'))return;selection='';draft=null;tab=t;draw();}
 function changeZone(z){if(draft&&!confirm('¿Descartar la posición sin guardar?'))return;zone=z;selection='';draft=null;draw();}
 async function action(fn,success,after=null){if(!valid()||busy)return false;busy=true;say('Guardando…');draw();try{await fn();if(valid()){after?.();say(success);}return true;}catch(e){if(valid())say(e.code==='permission-denied'?'No se pudo guardar. Revisa las reglas de Firebase o el tiempo de espera.':e.message||'No se pudo guardar.');return false;}finally{busy=false;draw();}}
 function transact(fn){return runTransaction(db,async tx=>{const snap=await tx.get(wallet);if(!snap.exists())throw Error('Primero estrenen su mundo.');const old=snap.data();tx.update(wallet,fn(old));});}
 function create(){action(()=>runTransaction(db,async tx=>{if(!(await tx.get(wallet)).exists())tx.set(wallet,initial());}),'¡Bienvenidos a su mundito!');}
 function ensurePet(){if(!valid()||!w||!petLoaded||pet||petCreating||petError)return;petCreating=true;runTransaction(db,async tx=>{const s=await tx.get(petRef);if(!s.exists())tx.set(petRef,petInitial());}).catch(()=>{petError=true;say('No se pudo preparar el gato. Publica las nuevas reglas de Firebase.');draw();}).finally(()=>{petCreating=false;});}
 function buy(i){if(!confirm('¿Comprar '+i.name+' por '+money(i.price)+' virtuales?'))return;action(()=>transact(o=>{const id=nextUnit(o,i);if(!id)throw Error('Ya tienen el máximo de unidades.');if(o.balance<i.price)throw Error('Todavía no tienen suficiente dinero.');return {balance:o.balance-i.price,owned:[...o.owned,id],lastItem:id};}),'¡Compra realizada!');}
 function collectDaily(){action(()=>transact(o=>{if(!cooldown(o.lastDaily,20))throw Error('El siguiente regalo aún no está disponible.');return {balance:o.balance+daily(o),lastDaily:stamp()};}),'¡Regalito cobrado!');}
 function needValue(n){const ms=pet?.[n[0]]?.toMillis?.(),hours=n[0]==='food'?(mealById[pet?.meal]?.[3]||12):n[3];return ms?limit(100-100*Math.max(0,Date.now()-ms)/(hours*3600000),0,100):100;}
 function needReady(n){return !!pet&&cooldown(pet[n[0]],n[4]);}
 function care(n,meal='basic',spot=null){if(!pet||!needReady(n)||busy)return;let delta=0;
  action(()=>runTransaction(db,async tx=>{
   const [ws,ps]=await Promise.all([tx.get(wallet),tx.get(petRef)]),o=ws.data(),p=ps.data();
   if(!o||!p||!cooldown(p[n[0]],n[4]))throw Error('Todavía está satisfecho.');
   const cost=n[0]==='food'?-mealById[meal][2]:n[5];if(n[0]==='food'&&meal!=='basic'&&o.balance<-cost)throw Error('No alcanza para este alimento.');delta=cost<0&&o.balance<-cost?0:cost;
   tx.update(wallet,{balance:o.balance+delta,lastCare:stamp(),careCount:o.careCount+1,careKind:n[2]});
   tx.update(petRef,{[n[0]]:stamp(),...(n[0]==='food'?{meal}:{})});
  }),n[1]+' al máximo',()=>{petMood=n[0];petSpot=spot;clearTimeout(moodTimer);moodTimer=setTimeout(()=>{petMood='';petSpot=null;if(!draft)draw();},2400);}).then(ok=>{if(ok&&valid())say(n[1]+' al máximo'+(delta>0?' · +'+money(delta):delta<0?' · −'+money(-delta):''));});
 }
 function weekly(){action(()=>transact(o=>{if(!cooldown(o.eventAt,168)||o.games-(o.eventGames||0)<8||o.careCount-(o.eventCare||0)<8)throw Error('Todavía falta completar el reto.');const m=currentMonth();return {balance:o.balance+2200,eventAt:stamp(),eventGames:o.games,eventCare:o.careCount,eventMonths:[...new Set([...(o.eventMonths||[]),m])]};}),'¡Reto de pareja completado! +$2,200');}
 function interact(id){const i=byId[id];if(!i||draft||busy)return;const kinds={bed:'sleep',sofa:'sleep',bath:'clean',sink:'clean',swing:'fun',trampoline:'fun',slide:'fun',toy:'fun',piano:'fun',radio:'fun',telescope:'fun',fridge:'food',stove:'food',cup:'food',cake:'food',table:'food'};
 const kind=kinds[i.shape],pos=objects[id],spot=pos?{x:limit(pos.x,20,80),y:limit(pos.y,45,78)}:null;selection='';if(kind==='food'){tab='care';draw();say('Elige un alimento para tu gatito.');return;}const n=needs.find(x=>x[0]===kind);if(n&&needReady(n)){care(n,'basic',spot);return;}petSpot=spot;petMood=kind||'happy';clearTimeout(moodTimer);draw();say(kind==='sleep'?'¡Qué lugar tan cómodo!':kind==='clean'?'¡Chapuzón!':kind==='fun'?'¡A jugar!':'¡Miau! ♡');moodTimer=setTimeout(()=>{petMood='';petSpot=null;if(!draft)draw();},2400);}
 function achieve(a){action(()=>transact(o=>{if(o.claimed.includes(a[0])||(a[3]==='owned'?o.owned.length:o[a[3]])<a[2])throw Error('Ese logro aún no está disponible.');return {balance:o.balance+a[4],claimed:[...o.claimed,a[0]],lastAward:a[0]};}),'¡Logro cobrado! '+money(a[4]));}
 function setStyle(kind,id){const z=zone;action(()=>runTransaction(db,async tx=>{const r=doc(db,'mundoHabitaciones',z),s=await tx.get(r);tx.set(r,{wall:'',floor:'',roof:'',...(s.data()||{}),[kind]:id});}),'Decoración guardada.');}
 function dress(kind,id){if(!pet)return;action(()=>runTransaction(db,async tx=>{const p=await tx.get(petRef);if(!p.exists())throw Error('El gatito todavía se está preparando.');tx.update(petRef,{[kind]:id});}),'¡Look actualizado!');}
 function beginMove(id){if(!isFurniture(byId[id])||!owned(w,id)||busy)return;const p=objects[id];selection=id;draft={id,zone,x:p?.zone===zone?p.x:50,y:p?.zone===zone?p.y:62,color:p?.color||'',before:p?{...p}:null};tab='home';draw();}
 function moveTo(x,y){if(!draft||busy)return;draft.x=limit(x,8,92);draft.y=limit(y,18,86);const b=root.querySelector('.worldProp[data-moving="true"]');if(b){b.style.left=draft.x+'%';b.style.top=draft.y+'%';}}
 function savePosition(){if(!draft)return;const d={...draft};action(()=>runTransaction(db,async tx=>{const r=doc(db,'mundoObjetos',d.id),p=(await tx.get(r)).data()||null;if(JSON.stringify(p?Object.entries(p).sort():null)!==JSON.stringify(d.before?Object.entries(d.before).sort():null))throw Error('Tu pareja modificó este objeto. Cancela y vuelve a moverlo.');tx.set(r,{zone:d.zone,x:d.x,y:d.y,color:d.color});}),'Posición guardada',()=>{selection='';draft=null;});}
 function store(id){if(!confirm('¿Guardar '+byId[id].name+' en el inventario?'))return;action(()=>deleteDoc(doc(db,'mundoObjetos',id)),'Guardado en inventario',()=>{selection='';draft=null;});}
 function selectField(label,options,current,change){const l=el('label',label),s=el('select');for(const [id,title] of options){const o=el('option',title);o.value=id;s.append(o);}s.value=current||'';s.disabled=busy;s.onchange=()=>change(s.value);l.append(s);return l;}
 function iconMoney(n){const wrap=el('span',null,'worldCoin');wrap.innerHTML=coinArt(coin);wrap.append(el('strong',Number(n).toLocaleString('es-MX')));return wrap;}
 function showNeeds(scene){const bars=el('div',null,'worldNeeds');for(const n of needs){const val=needValue(n),b=iconButton(n[0],n[1],()=>{if(!draft){tab='care';draw();}},'worldNeed',false);b.title=n[1]+' '+val+'%';b.setAttribute('aria-label',b.title);const bar=el('span',null,'worldMeter'),fill=el('i');fill.style.width=val+'%';fill.style.background=val<=20?'#d47782':n[6];bar.append(fill);b.append(bar);b.append(el('small',val+'%'));bars.append(b);}bars.addEventListener('click',e=>e.stopPropagation());scene.append(bars);}
 function showRoom(shell){
  const available=[home,...w.owned.map(id=>byId[id]).filter(i=>i?.type==='zone')],room=rooms[zone]||{},z=byId[zone]||home;
  const scene=el('div',null,'worldScene');scene.setAttribute('aria-label',z.name);scene.style.setProperty('--wall',byId[room.wall]?.color||z.color);scene.style.setProperty('--floor',byId[room.floor]?.color||(z.shape==='yard'?'#abc68d':'#d8b89c'));scene.style.setProperty('--roof',byId[room.roof]?.color||'#f7e7ce');
  scene.dataset.wallPattern=byId[room.wall]?.pattern||'plain';scene.dataset.floorPattern=byId[room.floor]?.pattern||'plain';scene.dataset.roofPattern=byId[room.roof]?.pattern||'plain';for(const type of ['wall','floor','roof']){const image=motif(byId[room[type]]?.pattern);if(image)scene.style.setProperty('--'+type+'-motif',image);}
  if(z.shape==='yard')scene.classList.add('worldOutdoor');
  const roof=el('div',null,'worldRoof'),floor=el('div',null,'worldFloor');scene.append(roof,floor);
  const base=el('div',null,'worldScenery');base.dataset.zone=zone;base.innerHTML=z.shape==='yard'?'<svg viewBox="0 0 400 230" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g opacity=".65"><path d="M0 160Q60 65 140 160Q240 65 400 150V230H0Z" fill="#b9d5ad"/><path d="M0 176Q75 122 150 177Q260 109 400 170V230H0Z" fill="#8fb58b"/><circle cx="322" cy="50" r="26" fill="#f4d78b"/><path d="M36 60q-6-15 10-17 9-15 23-4 19-3 20 14 11 13-5 17H48Q34 69 36 60Z" fill="#fff8e9"/></g></svg>':'<svg viewBox="0 0 400 230" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g stroke="#b09782" stroke-width="2.2" stroke-linejoin="round"><rect x="128" y="25" width="144" height="116" rx="8" fill="#fff5dd"/><rect x="137" y="34" width="126" height="98" rx="4" fill="#c8e2e8"/><path d="M138 102Q177 58 215 111Q240 81 262 109V132H138Z" fill="#a9c69b" stroke="none"/><path d="M200 35V131M138 83H262" stroke="#fff7e5" stroke-width="5"/><path d="M115 23H285" stroke="#9b826e" stroke-width="5" stroke-linecap="round"/><path d="M122 28H149Q156 78 129 128L111 123Q130 80 122 28M278 28H251Q244 78 271 128L289 123Q270 80 278 28" fill="#b9cda4"/><path d="M110 91l23 6m157-6-23 6" fill="none" stroke="#8da77d" stroke-width="5"/></g></svg>';scene.append(base);
  const rug=el('div',null,'worldBaseRug');scene.append(rug);
  const p=button(null,()=>{if(!draft){tab='care';draw();}},'worldPet');p.setAttribute('aria-label','Nuestro gatito');const outfit=byId[pet?.outfit],acc=byId[pet?.accessory],lowest=Math.min(...needs.map(needValue));p.innerHTML=catArt(outfit,acc,petMood||(lowest<22?'sad':'happy'));p.dataset.mood=petMood;p.dataset.growth=levelFor(w)>=15?'adult':levelFor(w)>=5?'young':'baby';p.style.zIndex='73';if(petSpot){p.style.left=petSpot.x+'%';p.style.top=petSpot.y+'%';}scene.append(p);
  if(petMood==='sleep'){const zzz=el('div','z Z z','worldZzz');scene.append(zzz);}else if(['food','clean','fun','happy'].includes(petMood)){const fx=el('div',null,'worldPetFX');fx.dataset.effect=petMood;if(petMood==='food')fx.innerHTML=uiIcon('food');else if(petMood==='fun')fx.innerHTML=uiIcon('fun');else if(petMood==='clean')fx.innerHTML='<svg viewBox="0 0 90 90" aria-hidden="true"><g fill="#c9e7f3" fill-opacity=".8" stroke="#8db5c9" stroke-width="1.5"><circle cx="15" cy="21" r="11"/><circle cx="60" cy="16" r="9"/><circle cx="39" cy="45" r="15"/><circle cx="76" cy="50" r="12"/><circle cx="14" cy="69" r="8"/></g><path d="M10 17l4-4m20 25 5-5m34 9 4-3" stroke="white" stroke-width="2.5" stroke-linecap="round"/></svg>';else fx.innerHTML='<svg viewBox="0 0 80 80" aria-hidden="true"><g fill="#eca3b4" stroke="#a56877" stroke-width="1.8"><path d="M40 25Q20 3 15 25Q10 40 40 58Q70 40 65 25Q60 3 40 25Z"/><path d="M14 7Q4-3 2 7Q0 15 14 22Q28 15 26 7Q24-3 14 7Z"/></g></svg>';scene.append(fx);}
  if(Object.entries(objects).some(([id,pos])=>id==='aurora'&&pos.zone===zone)){const glow=el('div',null,'worldAuroraSky');scene.prepend(glow);}
  const placed=Object.entries(objects).filter(([id,pos])=>pos.zone===zone&&id!==draft?.id);
  if(draft)placed.push([draft.id,draft]);
  for(const [id,pos] of placed){const item=byId[id];if(!isFurniture(item))continue;const moving=draft?.id===id;const b=button(null,()=>{if(draft)return;selection=id;tab='home';draw();},'worldProp');b.dataset.moving=String(moving);b.setAttribute('aria-label',item.name);b.title=item.name;b.innerHTML=itemArt(item,byId[pos.color]?.color);b.style.left=pos.x+'%';b.style.top=pos.y+'%';b.style.zIndex=String(moving?95:2+pos.y);if(item.type==='luxury')b.classList.add('worldMagic');if(moving){
    b.onpointerdown=e=>{if(busy||e.button!==0)return;dragging=true;b.setPointerCapture?.(e.pointerId);e.preventDefault();const locate=ev=>{const r=scene.getBoundingClientRect();moveTo(100*(ev.clientX-r.left)/r.width,100*(ev.clientY-r.top)/r.height);};b.onpointermove=locate;b.onpointerup=ev=>{locate(ev);dragging=false;b.onpointermove=b.onpointerup=b.onpointercancel=null;};b.onpointercancel=()=>{dragging=false;b.onpointermove=b.onpointerup=b.onpointercancel=null;};};
   }
   b.addEventListener('click',e=>e.stopPropagation());scene.append(b);
  }
  scene.onclick=e=>{if(draft&&!busy&&!dragging){const r=scene.getBoundingClientRect();moveTo(100*(e.clientX-r.left)/r.width,100*(e.clientY-r.top)/r.height);}};
  const hud=el('div',null,'worldHUD'),top=el('div',null,'worldHUDTop');
  const exit=iconButton('back','Inicio',()=>{},'worldBack',false);exit.dataset.go='inicio';exit.addEventListener('click',e=>{if(draft&&!confirm('¿Salir sin guardar la posición?')){e.preventDefault();e.stopPropagation();}});
  const walletButton=button(null,()=>{if(!draft){tab='money';draw();}},'worldBalance');walletButton.setAttribute('aria-label','Cartera '+money(w.balance));walletButton.append(iconMoney(w.balance));top.append(exit,walletButton);
  const zoneRow=el('div',null,'worldZoneHUD');const prev=button('‹',()=>changeZone(available[(available.findIndex(a=>a.id===zone)+available.length-1)%available.length].id),'worldZoneArrow'),next=button('›',()=>changeZone(available[(available.findIndex(a=>a.id===zone)+1)%available.length].id),'worldZoneArrow');prev.setAttribute('aria-label','Zona anterior');next.setAttribute('aria-label','Zona siguiente');prev.disabled=next.disabled=available.length<2;zoneRow.append(prev,el('strong',z.name),next);top.append(zoneRow);hud.append(top);hud.addEventListener('click',e=>{if(!e.target.closest('[data-go]'))e.stopPropagation();});scene.append(hud);showNeeds(scene);const lv=levelFor(w),xp=xpFor(w),level=button('Nv. '+lv,()=>{if(!draft){tab='earn';draw();}},'worldLevel');level.title='Experiencia '+xp+' / '+(lv*lv*100);level.setAttribute('aria-label',level.title);level.addEventListener('click',e=>e.stopPropagation());scene.append(level);
  const gift=iconButton('gift','Regalo',()=>{if(!draft){if(cooldown(w.lastDaily,20))collectDaily();else{tab='earn';draw();}}},'worldGift',false);gift.classList.toggle('worldGiftReady',cooldown(w.lastDaily,20));gift.addEventListener('click',e=>e.stopPropagation());scene.append(gift);
  if(draft){
   const edit=el('div',null,'worldEditBar');edit.append(el('strong',byId[draft.id].name),button('Guardar',savePosition,'primary'),button('Cancelar',()=>{draft=null;selection='';draw();}));edit.addEventListener('click',e=>e.stopPropagation());scene.append(edit);
   const help=el('span','Arrastra o toca el lugar','worldMoveHint');scene.append(help);
  }else if(selection&&objects[selection]){
   const item=byId[selection],id=selection,menu=el('div',null,'worldEditBar');menu.append(el('strong',item.name),button('Usar',()=>interact(id),'primary'),button('Mover',()=>beginMove(id)),button('Color',()=>{tab='decor';draw();}),button('Inventario',()=>store(id)),button('×',()=>{selection='';draw();}));scene.append(menu);
  }
  shell.append(scene);
 }
 function showCare(body){
  const grid=el('div',null,'worldCareGrid');for(const n of needs){const card=el('article',null,'worldCareCard'),icon=el('div',null,'worldCareIcon');icon.innerHTML=uiIcon(n[0]);const val=needValue(n);card.append(icon,el('strong',n[1]),el('small',val+'%'));const label=n[7]+(n[5]>0?' +'+money(n[5]):n[5]<0&&w.balance>=-n[5]?' · '+money(-n[5]):' · Gratis');const b=button(label,()=>care(n),'primary');b.disabled=busy||!needReady(n);card.append(b);if(pet&&!needReady(n)){const min=Math.max(1,Math.ceil((n[4]*3600000-(Date.now()-pet[n[0]].toMillis()))/60000));card.append(el('small',min>=60?Math.floor(min/60)+' h '+min%60+' min':min+' min'));}grid.append(card);}body.append(grid);
  const foodTitle=el('h3','Cocina');body.append(foodTitle);const foods=el('div',null,'worldShop');for(const meal of meals){const [id,title,cost,hours,shape]=meal,card=el('article',null,'worldItem'),pic=el('div',null,'worldItemArt');pic.innerHTML=foodArt(shape);card.append(pic,el('strong',title),iconMoney(id==='basic'&&w.balance<cost?0:cost),el('small',hours+' h de saciedad'));const b=button('Comer',()=>care(needs[0],id),'primary');b.disabled=busy||!needReady(needs[0])||(id!=='basic'&&w.balance<cost);card.append(b);foods.append(card);}body.append(foods);
  const row=el('div',null,'group');row.append(button('Mimos ♡',()=>{petMood='happy';clearTimeout(moodTimer);say('¡Miau! ♡');draw();moodTimer=setTimeout(()=>{petMood='';petSpot=null;if(!draft)draw();},2000);}),button('Juegos ↗',()=>{}));row.lastChild.dataset.go='juegos';row.lastChild.className='secondary';body.append(row);
  body.append(el('small','Las barras bajan con el tiempo. El gatito nunca enferma ni desaparece por ausentarse.','quiet'));
 }
 function searchBox(value,placeholder,change){const input=el('input');input.type='search';input.placeholder=placeholder;input.value=value;input.setAttribute('aria-label',placeholder);input.oninput=()=>change(input.value);return input;}
 function chips(items,current,change){const row=el('div',null,'worldChips');for(const [id,title] of items){const b=button(title,()=>change(id));b.setAttribute('aria-pressed',String(current===id));row.append(b);}return row;}
 function itemCard(i,fn,label,disabled=false){const card=el('article',null,'worldItem'),pic=el('div',null,'worldItemArt');pic.innerHTML=itemArt(i);card.append(pic,el('strong',i.name));if(label==='Comprar'||label==='Ahorrar'||label==='Otra unidad'){card.append(iconMoney(i.price));}if(i.id==='aurora'||i.id==='arbol')card.append(el('small',i.id==='aurora'?'Aurora y +$1,200/día':'+$200 por regalo'));const b=button(label,fn,label==='Ahorrar'?'secondary':'primary');b.disabled=disabled;card.append(b);return card;}
 function showShop(body){
  const search=searchBox(query,'Buscar objetos, frutas o estilos',v=>{query=v;visible=48;paint();});const row=chips(Object.entries(categoryLabels),filter,id=>{filter=id;visible=48;draw();});body.append(search,row);
  const result=el('div',null,'worldResults');body.append(result);
  function paint(){result.replaceChildren();const rows=shopOrder.filter(i=>(filter==='all'||i.type===filter)&&normalized(i.name).includes(normalized(query)));result.append(el('small',rows.length+' artículos','quiet'));const grid=el('div',null,'worldShop');for(const i of rows.slice(0,visible)){const got=owned(w,i.id),next=nextUnit(w,i);grid.append(itemCard(i,()=>buy(i),!next?'Comprado':w.balance<i.price?'Ahorrar':got?'Otra unidad':'Comprar',busy||!next||w.balance<i.price));}result.append(grid);if(rows.length>visible)result.append(button('Ver más',()=>{visible+=48;paint();}));}paint();
 }
 function showDecor(body){
  const room=rooms[zone]||{};const style=el('div',null,'worldStyles');for(const [type,label] of [['wall','Pared'],['floor','Suelo'],['roof','Techo']])style.append(selectField(label,[['','Original'],...w.owned.map(id=>byId[id]).filter(i=>i?.type===type).map(i=>[i.id,i.name])],room[type],id=>setStyle(type,id)));body.append(style);
  if(selection&&objects[selection]){const id=selection;body.append(selectField('Color · '+byId[id].name,[['','Original'],...w.owned.map(id=>byId[id]).filter(i=>i?.type==='color').map(i=>[i.id,i.name])],objects[id].color,color=>action(()=>runTransaction(db,async tx=>{const r=doc(db,'mundoObjetos',id);if(!(await tx.get(r)).exists())throw Error('Objeto guardado por tu pareja.');tx.update(r,{color});}),'Color guardado',()=>{selection='';tab='home';})));}else if(draft){body.append(el('p','Guarda o cancela la posición para continuar.'));}
  const search=searchBox(inventoryQuery,'Buscar en el inventario',v=>{inventoryQuery=v;invVisible=30;paint();});body.append(search);const result=el('div');body.append(result);
  function paint(){result.replaceChildren();const list=w.owned.map(id=>byId[id]).filter(isFurniture).filter(i=>normalized(i.name).includes(normalized(inventoryQuery)));if(!list.length){result.append(el('p','El inventario está vacío.'),button('Ir a la tienda',()=>chooseTab('shop'),'primary'));return;}const grid=el('div',null,'worldShop');for(const i of list.slice(0,invVisible)){const pos=objects[i.id];grid.append(itemCard(i,()=>beginMove(i.id),pos?'Mover':'Colocar',busy));}result.append(grid);if(list.length>invVisible)result.append(button('Ver más',()=>{invVisible+=30;paint();}));}paint();
 }
 function showWardrobe(body){
  body.append(chips([['costume','Disfraces'],['accessory','Accesorios']],wearType,id=>{wearType=id;draw();}));const key=wearType==='costume'?'outfit':'accessory';const grid=el('div',null,'worldShop'),basic=el('article',null,'worldItem'),pic=el('div',null,'worldItemArt');pic.innerHTML=catArt(wearType==='accessory'?byId[pet?.outfit]:null,null);basic.append(pic,el('strong',wearType==='costume'?'Sin disfraz':'Sin accesorio'),button(pet?.[key]===''?'Puesto':'Usar',()=>dress(key,''),'primary'));grid.append(basic);
  for(const i of shopOrder.filter(i=>i.type===wearType)){const got=owned(w,i.id),equipped=pet?.[key]===i.id;grid.append(itemCard(i,()=>got?dress(key,i.id):buy(i),equipped?'Puesto':got?'Usar':w.balance<i.price?'Ahorrar':'Comprar',busy||!pet||equipped||(!got&&w.balance<i.price)));}body.append(grid);
 }
 function showMoney(body){const row=el('div',null,'worldCoinPicker');for(const key of ['gold','pink','green']){const b=button(null,()=>{coin=key;try{localStorage.setItem('pollitos.world.coin.'+name,key);}catch{}draw();});b.innerHTML=coinArt(key);b.title=key==='gold'?'Dorada':key==='pink'?'Rosa':'Verde';b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(coin===key));row.append(b);}body.append(row,button('Ganar dinero',()=>chooseTab('earn'),'primary'));showEarn(body);}
 function showEarn(body){
  const tasks=el('article',null,'panel');tasks.append(el('h3','Maneras de ganar dinero'),el('p','Dinero virtual de los dos. No se pierde por ausentarse.','quiet'));
  const d=button('Cobrar regalo · '+money(daily(w)),collectDaily,'primary');d.disabled=busy||!cooldown(w.lastDaily,20);tasks.append(d,el('p','Regalo disponible cada 20 horas. Los objetos exclusivos aumentan su importe.','quiet'));
  for(const [key,label,section] of [['diario','Pregunta diaria','diario'],['probable','¿Quién es más probable?','juegos'],['prefieres','¿Qué prefieres?','juegos']]){const row=el('div',null,'worldTask');row.append(el('span',label+' · '+money(activities[key][3])));const b=button('Cobrar',()=>action(()=>claimWorldActivity(key),'¡Recompensa compartida!'));b.disabled=busy;const go=el('button','Ir ↗','secondary');go.type='button';go.dataset.go=section;row.append(b,go);tasks.append(row);}
  tasks.append(el('p','Las recompensas se cobran al avanzar a la siguiente ronda o pregunta; también pueden cobrarlas aquí. Solo se pagan una vez entre ambos.','quiet'));body.append(tasks);
  const mini=el('article',null,'panel');mini.append(el('h3','Minijuegos individuales'),el('p','Memoria y Cosecha tienen premios separados; los tres nuevos comparten uno. Cada premio vuelve cada 30 minutos.','quiet'));for(const [id,title,field,price] of [['memory','Memoria de frutas','lastMemory',220],['harvest','Cosecha rápida','lastHarvest',180],['sequence','Secuencia de frutas','lastExtra',260],['puzzle','Rompecabezas','lastExtra',260],['math','Fruticuentas','lastExtra',260]]){const row=el('div',null,'worldTask');row.append(el('span',title+' · '+money(price)+(cooldown(w[field],.5)?' disponible':' en descanso')));const go=el('button','Jugar ↗','secondary');go.type='button';go.dataset.go='juegos';go.dataset.game=id;row.append(go);mini.append(row);}body.append(mini);
  const challenge=el('article',null,'panel worldChallenge'),month=currentMonth(),theme=eventNames[month-1],g=Math.max(0,w.games-(w.eventGames||0)),c=Math.max(0,w.careCount-(w.eventCare||0)),lv=levelFor(w),xp=xpFor(w);
  challenge.append(el('h3',theme),el('small','Reto compartido · '+Math.min(g,8)+'/8 partidas · '+Math.min(c,8)+'/8 cuidados'),el('p','Premio: $2,200 · se renueva 7 días después de cobrar.'));const claim=button('Cobrar reto',weekly,'primary');claim.disabled=busy||g<8||c<8||!cooldown(w.eventAt,168);challenge.append(claim);body.append(challenge);
  const collectionBox=el('article',null,'panel worldCollection');collectionBox.append(el('h3','Álbum de medallas'),el('small',(w.eventMonths||[]).length+'/12 medallas mensuales · '+w.claimed.length+'/'+awards.length+' logros'));const badges=el('div',null,'worldBadgeGrid');for(let i=0;i<12;i++){const earned=(w.eventMonths||[]).includes(i+1),card=el('div',null,'worldBadge'+(earned?'':' worldBadgeLocked'));card.style.setProperty('--badge-color',eventColors[i]);const pic=el('span',eventIcons[i],'worldBadgeArt');card.append(pic,el('small',eventNames[i]));card.setAttribute('aria-label',eventNames[i]+(earned?' conseguida':' bloqueada'));badges.append(card);}collectionBox.append(badges);body.append(collectionBox);
  const progress=el('article',null,'panel worldProgress');progress.append(el('h3','Nivel '+lv+' · '+(lv>=15?'Adulto':lv>=5?'Joven':'Bebé')),el('p',xp+' XP / '+lv*lv*100+' XP'));const track=el('div',null,'worldMeter'),fill=el('i');fill.style.width=limit(100*(xp-(lv-1)*(lv-1)*100)/((2*lv-1)*100),0,100)+'%';fill.style.background='#d6a9bb';track.append(fill);progress.append(track,el('small','+25 XP por partida cobrada · +15 por cuidado · +5 por compra'));body.append(progress);
  const aBox=el('article',null,'panel');aBox.append(el('h3','Misiones y logros'));for(const a of awards){const count=a[3]==='owned'?w.owned.length:w[a[3]],done=w.claimed.includes(a[0]);const row=el('div',null,'worldTask');const txt=el('div');txt.append(el('strong',a[1]),el('small',Math.min(count,a[2])+'/'+a[2]+' · '+money(a[4])));const b=button(done?'Cobrado':'Cobrar',()=>achieve(a));b.disabled=busy||done||count<a[2];row.append(txt,b);aBox.append(row);}body.append(aBox);
 }

 function draw(){
  if(!valid()||dragging)return;const scroll=root.querySelector('.worldSheetBody')?.scrollTop||0;
  root.replaceChildren();if(!loaded){root.append(el('p','Conectando con su mundito…'),status);return;}
  if(!w){const start=el('div',null,'worldWelcome');start.innerHTML=catArt();start.append(el('h2','Su primera casita'),button('Estrenar nuestro mundo · $100',create,'primary'),status);root.append(start);return;}
  const shell=el('div',null,'worldGame');showRoom(shell);shell.append(status);
  const nav=el('div',null,'worldBottomNav');for(const [id,icon,label] of [['home','home','Casa'],['care','food','Cuidar'],['decor','decor','Decorar'],['wardrobe','wardrobe','Ropa'],['shop','shop','Tienda'],['earn','gift','Premios']]){const b=iconButton(icon,label,()=>chooseTab(id),'worldNavButton');b.setAttribute('aria-pressed',String(id===tab));nav.append(b);}shell.append(nav);
  if(tab!=='home'&&!draft){const sheet=el('section',null,'worldSheet');const head=el('div',null,'worldSheetHead'),labels={care:'Cuidados',decor:'Decorar',wardrobe:'Ropero',shop:'Tienda',earn:'Premios',money:'Mi cartera'};head.append(el('strong',labels[tab]),button('×',()=>chooseTab('home'),'worldClose'));sheet.append(head);const body=el('div',null,'worldSheetBody');sheet.append(body);if(tab==='care')showCare(body);else if(tab==='decor')showDecor(body);else if(tab==='wardrobe')showWardrobe(body);else if(tab==='shop')showShop(body);else if(tab==='money')showMoney(body);else showEarn(body);shell.append(sheet);}
  root.append(shell);const sheetBody=root.querySelector('.worldSheetBody');if(sheetBody)sheetBody.scrollTop=scroll;
 }
 status.textContent=msg;
 stops.push(onSnapshot(wallet,{includeMetadataChanges:true},s=>{if(!valid()||!fresh(s))return;loaded=true;w=s.data()||null;draw();ensurePet();if(w&&!Object.hasOwn(w,'lastMemory'))runTransaction(db,async tx=>{const o=(await tx.get(wallet)).data();if(o&&!Object.hasOwn(o,'lastMemory'))tx.update(wallet,{lastMemory:null,lastHarvest:null});}).catch(()=>{});},()=>{if(valid())root.replaceChildren(el('p','Publica las reglas actualizadas de Firebase para abrir Nuestro mundito.'));}));
 stops.push(onSnapshot(petRef,{includeMetadataChanges:true},s=>{if(!valid()||!fresh(s))return;petLoaded=true;pet=s.data()||null;draw();ensurePet();},()=>{if(valid()){petError=true;say('Faltan las reglas de la mascota en Firebase.');}}));
 for(const [n,assign] of [['mundoHabitaciones',v=>rooms=v],['mundoObjetos',v=>objects=v]])stops.push(onSnapshot(collection(db,n),{includeMetadataChanges:true},s=>{if(valid()&&fresh(s)){assign(Object.fromEntries(s.docs.map(d=>[d.id,d.data()])));draw();}},()=>{}));
 const timer=setInterval(()=>{if(valid()&&!busy&&!draft&&!['shop','decor','wardrobe'].includes(tab))draw();},30000);
 draw();return ()=>{active=false;clearInterval(timer);clearTimeout(moodTimer);clearTimeout(toastTimer);stops.forEach(s=>s());};
}
