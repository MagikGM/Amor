import {getAuth} from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js';
import {getFirestore,doc,collection,onSnapshot,runTransaction,serverTimestamp,setDoc,deleteDoc,getDoc,getDocsFromServer,writeBatch} from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js';
import {catalog,byId,home,awards,meals} from './world-catalog.js?v=2.9.0';
import {art,itemArt,catArt,coinArt,uiIcon,motif} from './world-art.js?v=2.9.0';
import {supplies,supplyById,careRef,ensureCare,careAction,value,funUpdate} from './world-care.js?v=2.9.0';
const initial=()=>({balance:0,owned:[],lastItem:'',lastDaily:null,lastCare:null,careCount:0,careKind:'',games:0,lastProbable:0,lastPrefieres:0,lastDiary:0,claimed:[],lastAward:'',lastMemory:null,lastHarvest:null});
const money=n=>'$'+Number(n).toLocaleString('es-MX');
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!=null)e.textContent=text;if(cls)e.className=cls;return e;};
function button(text,fn,cls='secondary'){const b=el('button',text,cls);b.type='button';b.onclick=fn;return b;}
const owned=(w,id)=>w.owned.includes(id);
const daily=w=>25+(owned(w,'arbol')?40:0)+(owned(w,'aurora')?200:0);
const cooldown=(t,h)=>!t||Date.now()-t.toMillis()>=h*3600000;
const stamp=()=>serverTimestamp();
const ref=db=>doc(db,'mundo','cartera');
const fresh=s=>!s.metadata.fromCache&&!s.metadata.hasPendingWrites;
const progressive=['memory','harvest','sequence','puzzle','math','colors'];
export const prizeFor=n=>5+Math.min(n,40)*2;
export async function worldLevel(type){const s=await getDoc(ref(getFirestore()));return (s.data()?.levels?.[type]||0)+1;}
export async function claimWorldMini(type,level){
 if(!progressive.includes(type))throw Error('Juego desconocido.');
 const db=getFirestore(),wallet=ref(db),cr=careRef(db);
 return runTransaction(db,async tx=>{
  const [snap,cs]=await Promise.all([tx.get(wallet),tx.get(cr)]);
  if(!snap.exists())throw Error('Primero abramos nuestro mundito.');
  const w=snap.data(),next=(w.levels?.[type]||0)+1;
  if(level!==next)throw Error('Este nivel ya se cobró. Abre el siguiente.');
  if(!cooldown(w.progressAt,10/3600))throw Error('Espera unos segundos antes de cobrar.');
  tx.update(wallet,{balance:w.balance+prizeFor(next),games:w.games+1,levels:{...(w.levels||{}),[type]:next},progressGame:type,progressAt:stamp()});
  if(cs.exists())tx.update(cr,funUpdate(cs.data(),8));return prizeFor(next);
 });
}
const activities={probable:['juegos','probable','lastProbable',12],prefieres:['juegos','prefieres','lastPrefieres',12],diario:['estado','diario','lastDiary',25]};
export async function claimWorldActivity(type,expected=null){
 const a=activities[type];if(!a)throw Error('Actividad desconocida.');
 const db=getFirestore();
 return runTransaction(db,async tx=>{
  const wallet=ref(db),wSnap=await tx.get(wallet);
  if(!wSnap.exists())throw Error('Abre Nuestro mundito y crea la cartera primero.');
  const w=wSnap.data(),ctrl=(await tx.get(doc(db,a[0],a[1]))).data(),cs=await tx.get(careRef(db));
  if(!ctrl||(expected&&(type==='diario'?ctrl.turno:ctrl.ronda)!==expected))throw Error('La actividad ya cambió.');
  if(ctrl.numero<=w[a[2]])throw Error('Esa recompensa ya se cobró.');
  const paths=type==='diario'?['turnos',ctrl.turno,'entregas']:['juegos',type,'rondas',ctrl.ronda,'respuestas'];
  const checks=await Promise.all(['Marcos','Fany'].map(n=>tx.get(doc(db,...paths,n))));
  if(checks.some(s=>!s.exists()))throw Error('Primero participemos los dos.');
  tx.update(wallet,{balance:w.balance+a[3],[a[2]]:ctrl.numero,...(type==='diario'?{}:{games:w.games+1})});
  if(cs.exists())tx.update(careRef(db),funUpdate(cs.data(),8));
  return a[3];
 });
}

const needs=[['food','Comida','#dda16a'],['water','Agua','#81bbd9'],['sleep','Sueño','#a89aca'],['fun','Diversión','#8ebda3'],['clean','Higiene','#8cbdda']];
const petInitial=()=>({food:stamp(),sleep:stamp(),fun:stamp(),clean:stamp(),outfit:'',accessory:''});
const isFurniture=i=>i&&['object','luxury'].includes(i.type);
const xpFor=w=>w.games*5+w.careCount;
const XP_STEP=120;
const levelFor=w=>Math.floor(Math.sqrt(xpFor(w)/XP_STEP))+1;
const mealById=Object.fromEntries(meals.map(m=>[m[0],m]));
const eventNames=['Año nuevo','Mes del cariño','Flores de marzo','Primavera','Jardín de mayo','Verano de frutas','Sol de julio','Mar de agosto','Hojitas de septiembre','Noche de estrellas','Bosque de otoño','Festival de invierno'];
const eventIcons=['✦','♥','❀','✿','☘','☀','☼','≈','❧','★','♧','❄'];
const eventColors=['#e2bf72','#e6a5b5','#b8cda0','#dfb4d0','#a8c4a0','#f2c885','#e9b391','#a6cfda','#d7b08c','#ada7d5','#ca9c7f','#b5d7e3'];
const currentMonth=()=>new Date().getUTCMonth()+1;
const nextUnit=(w,i)=>{if(!owned(w,i.id))return i.id;if(i.type!=='object'||i.baseId)return null;for(let n=2;n<=20;n++){const id=i.id+'~'+n;if(!owned(w,id))return id;}return null;};
const limit=(n,a,b)=>Math.max(a,Math.min(b,Math.round(n)));
const normalized=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const categoryLabels={all:'Todo',object:'Muebles y decoración',beds:'Camas',costume:'Disfraces',accessory:'Accesorios',zone:'Zonas',wall:'Paredes',floor:'Suelos',roof:'Techos',color:'Tintes',luxury:'Exclusivos'};
const shopOrder=catalog.map(row=>byId[row[0]]).sort((a,b)=>a.price-b.price||a.name.localeCompare(b.name,'es'));
function foodArt(shape){const colors={food:'#c49462',fish:'#95c4d8',rice:'#fff9e5',soup:'#dca76c',bento:'#efb6c0',feast:'#b5cb90',royal:'#e9c76f'};const c=colors[shape]||colors.food;const fills={food:'<g fill="#b98559"><circle cx="12" cy="16" r="4"/><circle cx="21" cy="15" r="4"/><circle cx="17" cy="11" r="3.5"/><circle cx="27" cy="18" r="3"/></g>',fish:'<path d="M7 17Q14 6 26 15L32 10V24L26 19Q14 29 7 17Z" fill="#9bcadd"/><circle cx="12" cy="16" r="1.4" fill="#554245"/><path d="M21 13l-3 8" fill="none"/>',rice:'<path d="M8 18Q6 10 12 11Q14 5 19 9Q25 6 29 15L29 20Z" fill="#fff8e8"/><path d="M12 15l2-2m6 2 2-2m2 5 2-1" fill="none"/>',soup:'<ellipse cx="18" cy="19" rx="14" ry="7" fill="#e8b876"/><g fill="#91b17c"><rect x="11" y="14" width="4" height="3" rx="1"/><rect x="23" y="17" width="4" height="3" rx="1"/></g><path d="M15 7q-3-3 0-6m7 7q3-3 0-6" fill="none"/>',bento:'<rect x="6" y="7" width="24" height="21" rx="4" fill="#edb6c0"/><path d="M18 8v19M7 17h23" fill="none"/><circle cx="12" cy="12" r="3" fill="#fff1dc"/><circle cx="24" cy="22" r="3" fill="#9ebc85"/><path d="M22 11q2-4 5 0l-3 4Z" fill="#d88c99"/>',feast:'<g fill="#91b47b"><ellipse cx="12" cy="14" rx="5" ry="4"/><ellipse cx="24" cy="16" rx="5" ry="4"/></g><path d="M13 13q5-9 10 0l-1 8H14Z" fill="#d89582"/><path d="M18 10V5" fill="none"/>',royal:'<path d="M7 18l3-11 7 6 5-8 5 8 4-6 1 11Z" fill="#e8c76d"/><g fill="#fff8e3"><circle cx="14" cy="17" r="2"/><circle cx="24" cy="16" r="2"/></g><path d="M18 2v4M16 4h4" fill="none"/>'};return '<svg viewBox="0 0 36 36" aria-hidden="true"><g stroke="#6d5545" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round"><ellipse cx="18" cy="29" rx="16" ry="4" fill="#e9d4b8"/>'+fills[shape]+'<path d="M3 20Q4 31 18 31Q32 31 33 20Z" fill="'+c+'"/><path d="M8 24q10 5 20 0" fill="none" stroke="#fff3df"/></g></svg>';}
 function iconButton(key,label,fn,cls='worldIconButton',showLabel=true){
 const b=button(null,fn,cls);b.innerHTML=uiIcon(key);b.setAttribute('aria-label',label);b.title=label;if(showLabel)b.append(el('span',label));return b;
}
export function openWorld(root,name){
 const db=getFirestore(),uid=getAuth().currentUser?.uid,wallet=ref(db),petRef=doc(db,'mundo','mascota');
 let active=true,w=null,pet=null,careState=null,careLoaded=false,careCreating=false,careFailed=false,rooms={},objects={},loaded=false,petLoaded=false,petCreating=false,petError=false,careTab='food';
 let tab='home',zone='casa',selection='',draft=null,busy=false,msg='',filter='all',query='',visible=48,invFilter='object',invVisible=30,resetAvailable=false,resetting=false,wearType='costume',dragging=false,petMood='',petSpot=null,moodTimer=0,toastTimer=0,coin='gold',sound=true,audio=null,lastSheet='',foodDrag=null;
 try{coin=localStorage.getItem('pollitos.world.coin.'+name)||'gold';sound=localStorage.getItem('pollitos.world.sound.'+name)!=='off';}catch{}
 const valid=()=>active&&getAuth().currentUser?.uid===uid;
 const stops=[];
 const status=el('p','','worldToast');status.setAttribute('role','status');status.hidden=true;
 function say(s){msg=s;status.textContent=s;status.hidden=!s;clearTimeout(toastTimer);if(s&&s!=='Guardando…')toastTimer=setTimeout(()=>{msg='';status.textContent='';status.hidden=true;},4500);}
 function chooseTab(t){if(draft&&!confirm('¿Descartar la posición sin guardar?'))return;selection='';draft=null;tab=t;draw();}
 function changeZone(z){if(draft&&!confirm('¿Descartar la posición sin guardar?'))return;zone=z;selection='';draft=null;draw();}
 async function action(fn,success,after=null){if(!valid()||busy)return false;busy=true;say('Guardando…');draw();try{await fn();if(valid()){after?.();say(success);}return true;}catch(e){if(valid())say(e.code==='permission-denied'?'No se pudo guardar. Revisa las reglas de Firebase o el tiempo de espera.':e.message||'No se pudo guardar.');return false;}finally{busy=false;draw();}}
 function transact(fn){return runTransaction(db,async tx=>{const snap=await tx.get(wallet);if(!snap.exists())throw Error('Primero abramos nuestro mundito.');const old=snap.data();tx.update(wallet,fn(old));});}
 function create(){action(()=>runTransaction(db,async tx=>{if(!(await tx.get(wallet)).exists())tx.set(wallet,initial());}),'¡Bienvenidos a nuestro mundito!');}
 function ensurePet(){if(!valid()||resetting||!w||!petLoaded||pet||petCreating||petError)return;petCreating=true;runTransaction(db,async tx=>{const s=await tx.get(petRef);if(!s.exists())tx.set(petRef,petInitial());}).catch(()=>{petError=true;say('No se pudo preparar el gato. Publica las nuevas reglas de Firebase.');draw();}).finally(()=>{petCreating=false;});}
 function buy(i){if(!confirm('¿Comprar '+i.name+' por '+money(i.price)+' virtuales?'))return;action(()=>transact(o=>{const id=nextUnit(o,i);if(!id)throw Error('Ya tenemos el máximo de unidades.');if(o.balance<i.price)throw Error('Todavía no tenemos suficiente dinero.');return {balance:o.balance-i.price,owned:[...o.owned,id],lastItem:id};}),'¡Compra realizada!');}
 function collectDaily(){action(()=>transact(o=>{if(!cooldown(o.lastDaily,20))throw Error('El siguiente regalo aún no está disponible.');return {balance:o.balance+daily(o),lastDaily:stamp()};}),'¡Regalito cobrado!');}
 function needValue(n){return value(careState,n[0]);}
 function react(mood='happy',spot=null){petMood=mood;petSpot=spot;clearTimeout(moodTimer);draw();moodTimer=setTimeout(()=>{petMood='';petSpot=null;if(!draft)draw();},2200);}
 function tapCat(){if(draft)return;if(careState?.sleepAt){say('Shhh… está dormidito ♡');return;}if(sound){try{const C=globalThis.AudioContext||globalThis.webkitAudioContext;if(C){audio??=new C();audio.resume().then(()=>{if(!valid())return;const t=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();o.type='triangle';o.frequency.setValueAtTime(620,t);o.frequency.exponentialRampToValueAtTime(870,t+.09);o.frequency.exponentialRampToValueAtTime(410,t+.27);g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.065,t+.035);g.gain.exponentialRampToValueAtTime(.001,t+.3);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.31);}).catch(()=>{});}}catch{}}react();say('¡Miau! ♡');}
 function initCare(){if(!valid()||resetting||!w||!careLoaded||careState||careCreating||careFailed)return;careCreating=true;ensureCare(db).catch(()=>{careFailed=true;say('Publica las reglas nuevas para preparar nuestra despensa.');}).finally(()=>{careCreating=false;});}
 function useCare(kind,item=''){if(!careState||busy)return;const f=supplyById[item];action(()=>careAction(db,kind,item),kind==='buy'?'Guardado en nuestra despensa':kind==='eat'?'+'+f[3]+'% '+(f[4]==='food'?'comida':'agua'):kind==='bath'?'¡Baño listo! +40%':kind==='sleep'?'Dulces sueños ♡':'¡Buenos días! ♡',()=>{if(kind==='eat')react('food');else if(kind==='bath')react('clean');else if(kind==='wake')react();else if(kind==='sleep'){tab='home';selection='';}});}
 function weekly(){action(()=>transact(o=>{if(!cooldown(o.eventAt,168)||o.games-(o.eventGames||0)<8||o.careCount-(o.eventCare||0)<8)throw Error('Todavía falta completar el reto.');const m=currentMonth();return {balance:o.balance+100,eventAt:stamp(),eventGames:o.games,eventCare:o.careCount,eventMonths:[...new Set([...(o.eventMonths||[]),m])]};}),'¡Reto de pareja completado! +$100');}
 function interact(id){const i=byId[id];if(!i||draft||busy)return;const pos=objects[id],spot=pos?{x:limit(pos.x,20,80),y:limit(pos.y,45,78)}:null;selection='';if(i.shape==='bed'){if(careState?.sleepAt)useCare('wake');else useCare('sleep',id);return;}if(careState?.sleepAt){say('Nuestro gatito está descansando.');draw();return;}if(['fridge','stove','cup','cake','table'].includes(i.shape)){tab='care';careTab='food';draw();return;}if(['bath','sink'].includes(i.shape)){tab='care';careTab='clean';draw();return;}react(['swing','trampoline','slide','toy','piano','radio','telescope'].includes(i.shape)?'fun':'happy',spot);}
 function achieve(a){action(()=>transact(o=>{if(o.claimed.includes(a[0])||(a[3]==='owned'?o.owned.length:o[a[3]])<a[2])throw Error('Ese logro aún no está disponible.');return {balance:o.balance+a[4],claimed:[...o.claimed,a[0]],lastAward:a[0]};}),'¡Logro cobrado! '+money(a[4]));}
 function setStyle(kind,id){const z=zone;action(()=>runTransaction(db,async tx=>{const r=doc(db,'mundoHabitaciones',z),s=await tx.get(r);tx.set(r,{wall:'',floor:'',roof:'',...(s.data()||{}),[kind]:id});}),'Decoración guardada.');}
 function dress(kind,id){if(!pet)return;action(()=>runTransaction(db,async tx=>{const p=await tx.get(petRef);if(!p.exists())throw Error('El gatito todavía se está preparando.');tx.update(petRef,{[kind]:id});}),'¡Look actualizado!');}
 function beginMove(id){if(careState?.sleepAt&&careState.bed===id){say('Primero despertemos a nuestro gatito.');return;}if(!isFurniture(byId[id])||!owned(w,id)||busy)return;const p=objects[id];if(p&&p.zone!==zone&&!confirm('¿Traer '+byId[id].name+' desde '+(byId[p.zone]?.name||'Casita')+' hasta '+(byId[zone]?.name||'Casita')+'?'))return;selection=id;draft={id,zone,x:p?.zone===zone?p.x:50,y:p?.zone===zone?p.y:62,color:p?.color||'',before:p?{...p}:null};tab='home';draw();}
 function moveTo(x,y){if(!draft||busy)return;draft.x=limit(x,8,92);draft.y=limit(y,18,86);const b=root.querySelector('.worldProp[data-moving="true"]');if(b){b.style.left=draft.x+'%';b.style.top=draft.y+'%';}}
 function savePosition(){if(!draft)return;const d={...draft};action(()=>runTransaction(db,async tx=>{const r=doc(db,'mundoObjetos',d.id),p=(await tx.get(r)).data()||null;if(JSON.stringify(p?Object.entries(p).sort():null)!==JSON.stringify(d.before?Object.entries(d.before).sort():null))throw Error('Tu pareja modificó este objeto. Cancela y vuelve a moverlo.');tx.set(r,{zone:d.zone,x:d.x,y:d.y,color:d.color});}),'Posición guardada',()=>{selection='';draft=null;});}
 function store(id){if(careState?.sleepAt&&careState.bed===id){say('Primero despertemos a nuestro gatito.');return;}if(!confirm('¿Guardar '+byId[id].name+' en el inventario?'))return;action(()=>deleteDoc(doc(db,'mundoObjetos',id)),'Guardado en inventario',()=>{selection='';draft=null;});}
 function selectField(label,options,current,change){const l=el('label',label),s=el('select');for(const [id,title] of options){const o=el('option',title);o.value=id;s.append(o);}s.value=current||'';s.disabled=busy;s.onchange=()=>change(s.value);l.append(s);return l;}
 function iconMoney(n){const wrap=el('span',null,'worldCoin');wrap.innerHTML=coinArt(coin);wrap.append(el('strong',Number(n).toLocaleString('es-MX')));return wrap;}
 function showNeeds(scene){const bars=el('div',null,'worldNeeds');for(const n of needs){const val=needValue(n),b=iconButton(n[0],n[1],()=>{if(!draft){tab='care';careTab=n[0];draw();}},'worldNeed',false);b.title=n[1]+' '+val+'%';b.setAttribute('aria-label',b.title);const bar=el('span',null,'worldMeter'),fill=el('i');fill.style.width=val+'%';fill.style.background=val<=20?'#d47782':n[2];bar.append(fill);b.append(bar);b.append(el('small',val+'%'));bars.append(b);}bars.addEventListener('click',e=>e.stopPropagation());scene.append(bars);}
 function showRoom(shell){
  const available=[home,...w.owned.map(id=>byId[id]).filter(i=>i?.type==='zone')],room=rooms[zone]||{},z=byId[zone]||home;
  const scene=el('div',null,'worldScene');scene.setAttribute('aria-label',z.name);scene.style.setProperty('--wall',byId[room.wall]?.color||z.color);scene.style.setProperty('--floor',byId[room.floor]?.color||(z.shape==='yard'?'#abc68d':'#d8b89c'));scene.style.setProperty('--roof',byId[room.roof]?.color||'#f7e7ce');
  scene.dataset.wallPattern=byId[room.wall]?.pattern||'plain';scene.dataset.floorPattern=byId[room.floor]?.pattern||'plain';scene.dataset.roofPattern=byId[room.roof]?.pattern||'plain';for(const type of ['wall','floor','roof']){const image=motif(byId[room[type]]?.pattern);if(image)scene.style.setProperty('--'+type+'-motif',image);}
  if(z.shape==='yard')scene.classList.add('worldOutdoor');
  const roof=el('div',null,'worldRoof'),floor=el('div',null,'worldFloor');scene.append(roof,floor);
  const base=el('div',null,'worldScenery');base.dataset.zone=zone;base.innerHTML=z.shape==='yard'?'<svg viewBox="0 0 400 230" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g opacity=".65"><path d="M0 160Q60 65 140 160Q240 65 400 150V230H0Z" fill="#b9d5ad"/><path d="M0 176Q75 122 150 177Q260 109 400 170V230H0Z" fill="#8fb58b"/><circle cx="322" cy="50" r="26" fill="#f4d78b"/><path d="M36 60q-6-15 10-17 9-15 23-4 19-3 20 14 11 13-5 17H48Q34 69 36 60Z" fill="#fff8e9"/></g></svg>':'<svg viewBox="0 0 400 230" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g stroke="#b09782" stroke-width="2.2" stroke-linejoin="round"><rect x="128" y="25" width="144" height="116" rx="8" fill="#fff5dd"/><rect x="137" y="34" width="126" height="98" rx="4" fill="#c8e2e8"/><path d="M138 102Q177 58 215 111Q240 81 262 109V132H138Z" fill="#a9c69b" stroke="none"/><path d="M200 35V131M138 83H262" stroke="#fff7e5" stroke-width="5"/><path d="M115 23H285" stroke="#9b826e" stroke-width="5" stroke-linecap="round"/><path d="M122 28H149Q156 78 129 128L111 123Q130 80 122 28M278 28H251Q244 78 271 128L289 123Q270 80 278 28" fill="#b9cda4"/><path d="M110 91l23 6m157-6-23 6" fill="none" stroke="#8da77d" stroke-width="5"/></g></svg>';scene.append(base);
  const rug=el('div',null,'worldBaseRug');scene.append(rug);
  const p=button(null,tapCat,'worldPet');p.setAttribute('aria-label','Nuestro gatito');const outfit=byId[pet?.outfit],acc=byId[pet?.accessory],lowest=Math.min(...needs.map(needValue));const sleeping=!!careState?.sleepAt,bedPos=sleeping?objects[careState.bed]:null,displayMood=sleeping?'sleep':petMood;p.innerHTML=catArt(outfit,acc,displayMood||(lowest<22?'sad':'happy'));p.dataset.mood=displayMood;p.dataset.growth=levelFor(w)>=15?'adult':levelFor(w)>=5?'young':'baby';p.style.zIndex='73';if(sleeping&&bedPos?.zone===zone){p.style.left=bedPos.x+'%';p.style.top=limit(bedPos.y-7,25,80)+'%';}else if(petSpot){p.style.left=petSpot.x+'%';p.style.top=petSpot.y+'%';}scene.append(p);
  if(sleeping||petMood==='sleep'){const zzz=el('div','z Z z','worldZzz');scene.append(zzz);}else if(['food','clean','fun','happy'].includes(petMood)){const fx=el('div',null,'worldPetFX');fx.dataset.effect=petMood;if(petMood==='food')fx.innerHTML=uiIcon('food');else if(petMood==='fun')fx.innerHTML=uiIcon('fun');else if(petMood==='clean')fx.innerHTML='<svg viewBox="0 0 90 90" aria-hidden="true"><g fill="#c9e7f3" fill-opacity=".8" stroke="#8db5c9" stroke-width="1.5"><circle cx="15" cy="21" r="11"/><circle cx="60" cy="16" r="9"/><circle cx="39" cy="45" r="15"/><circle cx="76" cy="50" r="12"/><circle cx="14" cy="69" r="8"/></g><path d="M10 17l4-4m20 25 5-5m34 9 4-3" stroke="white" stroke-width="2.5" stroke-linecap="round"/></svg>';else fx.innerHTML='<svg viewBox="0 0 80 80" aria-hidden="true"><g fill="#eca3b4" stroke="#a56877" stroke-width="1.8"><path d="M40 25Q20 3 15 25Q10 40 40 58Q70 40 65 25Q60 3 40 25Z"/><path d="M14 7Q4-3 2 7Q0 15 14 22Q28 15 26 7Q24-3 14 7Z"/></g></svg>';scene.append(fx);}
  if(Object.entries(objects).some(([id,pos])=>id==='aurora'&&pos.zone===zone)){const glow=el('div',null,'worldAuroraSky');scene.prepend(glow);}
  const placed=Object.entries(objects).filter(([id,pos])=>owned(w,id)&&pos.zone===zone&&id!==draft?.id);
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
  const zoneRow=el('div',null,'worldZoneHUD');const prev=button('‹',()=>changeZone(available[(available.findIndex(a=>a.id===zone)+available.length-1)%available.length].id),'worldZoneArrow'),next=button('›',()=>changeZone(available[(available.findIndex(a=>a.id===zone)+1)%available.length].id),'worldZoneArrow');prev.setAttribute('aria-label','Zona anterior');next.setAttribute('aria-label','Zona siguiente');prev.disabled=next.disabled=available.length<2;zoneRow.append(prev,el('strong',z.name),next);top.append(zoneRow);hud.append(top);hud.addEventListener('click',e=>{if(!e.target.closest('[data-go]'))e.stopPropagation();});scene.append(hud);showNeeds(scene);const lv=levelFor(w),xp=xpFor(w),level=button('Nv. '+lv,()=>{if(!draft){tab='earn';draw();}},'worldLevel');level.title='Experiencia '+xp+' / '+(lv*lv*XP_STEP);level.setAttribute('aria-label',level.title);level.addEventListener('click',e=>e.stopPropagation());scene.append(level);
  const gift=iconButton('gift','Regalo',()=>{if(!draft){if(cooldown(w.lastDaily,20))collectDaily();else{tab='earn';draw();}}},'worldGift',false);gift.classList.toggle('worldGiftReady',cooldown(w.lastDaily,20));gift.addEventListener('click',e=>e.stopPropagation());scene.append(gift);
  if(draft){
   const edit=el('div',null,'worldEditBar');edit.append(el('strong',byId[draft.id].name),button('Guardar',savePosition,'primary'),button('Cancelar',()=>{draft=null;selection='';draw();}));edit.addEventListener('click',e=>e.stopPropagation());scene.append(edit);
   const help=el('span','Arrastra o toca el lugar','worldMoveHint');scene.append(help);
  }else if(selection&&objects[selection]){
   const item=byId[selection],id=selection,menu=el('div',null,'worldEditBar');menu.append(el('strong',item.name),button('Usar',()=>interact(id),'primary'),button('Mover',()=>beginMove(id)),button('Color',()=>{tab='decor';invFilter='color';draw();}),button('Inventario',()=>store(id)),button('×',()=>{selection='';draw();}));scene.append(menu);
  }
  shell.append(scene);
 }
 function clearFoodDrag(){if(foodDrag){foodDrag.remove();foodDrag=null;}}
 function drinkArt(id){const c=id==='water'?'#a9d8ec':id==='milk'?'#fff4df':'#efb381';return '<svg viewBox="0 0 50 50" aria-hidden="true"><g stroke="#654b4b" stroke-width="2" stroke-linejoin="round"><ellipse cx="25" cy="43" rx="15" ry="3" fill="#d8c5ae" opacity=".5"/><path d="M12 11H38L34 41H16Z" fill="#eff7f5"/><path d="M14 20Q25 17 36 20L33 39H17Z" fill="'+c+'"/><ellipse cx="25" cy="11" rx="13" ry="4" fill="#f9fcf8"/><path d="M19 16L20 33" stroke="#fff" stroke-width="3" stroke-linecap="round"/>'+(id==='juice'?'<path d="M29 25 34 2 42 2" fill="none" stroke="#d989a1" stroke-width="3"/>':'')+'</g></svg>';}
 function dragFood(pic,id){pic.classList.add('worldFoodDrag');pic.onpointerdown=e=>{if(busy||e.button!==0||foodDrag)return;const x=e.clientX,y=e.clientY;let moved=false;try{pic.setPointerCapture(e.pointerId);}catch{};const move=ev=>{if(!moved&&Math.hypot(ev.clientX-x,ev.clientY-y)<8)return;moved=true;if(!foodDrag){foodDrag=el('div',null,'worldFoodGhost');foodDrag.innerHTML=pic.innerHTML;document.body.append(foodDrag);}foodDrag.style.left=ev.clientX+'px';foodDrag.style.top=ev.clientY+'px';};const end=ev=>{pic.onpointermove=pic.onpointerup=pic.onpointercancel=null;const cat=root.querySelector('.worldPet'),box=cat?.getBoundingClientRect();const drop=moved&&box&&ev.clientX>=box.left-12&&ev.clientX<=box.right+12&&ev.clientY>=box.top-12&&ev.clientY<=box.bottom+12;clearFoodDrag();if(drop)useCare('eat',id);};pic.onpointermove=move;pic.onpointerup=end;pic.onpointercancel=()=>{pic.onpointermove=pic.onpointerup=pic.onpointercancel=null;clearFoodDrag();};};}
 function showCare(body){
  body.append(chips(needs.map(n=>[n[0],n[1]]),careTab,id=>{careTab=id;draw();}));
  if(!careState){body.append(el('p','Preparando nuestra despensa…'));return;}
  if(['food','water'].includes(careTab)){
   const grid=el('div',null,'worldShop');for(const f of supplies.filter(x=>x[4]===careTab)){const [id,title,cost,percent]=f,n=careState.stock[id]||0,card=el('article',null,'worldItem'),pic=el('div',null,'worldItemArt');pic.innerHTML=careTab==='water'?drinkArt(id):foodArt(id==='bite'?'food':id==='basic'?'food':id);if(n&&!careState.sleepAt&&!busy&&value(careState,careTab)<100)dragFood(pic,id);card.append(pic,el('strong',title),el('small','×'+n+' · +'+percent+'%'),iconMoney(cost));const buyBtn=button('Comprar',()=>useCare('buy',id),'secondary'),eat=button(careTab==='water'?'Dar de beber':'Dar de comer',()=>useCare('eat',id),'primary');buyBtn.disabled=busy||w.balance<cost||n>=99;eat.disabled=busy||!n||!!careState.sleepAt||value(careState,careTab)>=100;card.append(buyBtn,eat);grid.append(card);}body.append(grid,el('small','Arrastra la comida o bebida al gatito, o usa el botón de cada artículo.','quiet'));
  }else if(careTab==='sleep'){const sleeping=!!careState.sleepAt;body.append(el('p',sleeping?'Nuestro gatito está durmiendo. '+value(careState,'sleep')+'% de energía.':'Coloquemos una cama y acostemos al gatito. Recupera energía durante seis horas.'));
   if(sleeping)body.append(button('Despertar',()=>useCare('wake'),'primary'));else {const beds=Object.entries(objects).filter(([id,p])=>byId[id]?.shape==='bed'&&p.zone===zone);for(const [id] of beds)body.append(button('Acostar · '+byId[id].name,()=>useCare('sleep',id),'primary'));if(!beds.length)body.append(button('Buscar camas',()=>{filter='beds';visible=48;chooseTab('shop');},'primary'));}
  }else if(careTab==='clean'){const wash=el('div',null,'worldBath');wash.innerHTML=art('bath','#a9cbe4');body.append(wash,el('p','Un bañito · +40%'),button(w.balance>=5?'Bañar · $5':'Bañar gratis',()=>useCare('bath'),'primary'));body.lastChild.disabled=busy||!!careState.sleepAt||value(careState,'clean')>=100;
  }else{body.append(el('p','Cada partida o pregunta compartida cobrada recupera +8% de diversión.'));const go=button('Juguemos ↗',()=>{},'primary');go.dataset.go='juegos';body.append(go);const diary=button('Nuestra pregunta ↗',()=>{});diary.dataset.go='diario';body.append(diary);}
 }
 function searchBox(value,placeholder,change){const input=el('input');input.type='search';input.placeholder=placeholder;input.value=value;input.setAttribute('aria-label',placeholder);input.oninput=()=>change(input.value);return input;}
 function chips(items,current,change){const row=el('div',null,'worldChips');for(const [id,title] of items){const b=button(title,()=>change(id));b.setAttribute('aria-pressed',String(current===id));row.append(b);}return row;}
 function itemCard(i,fn,label,disabled=false){const card=el('article',null,'worldItem'),pic=el('div',null,'worldItemArt');pic.innerHTML=itemArt(i);card.append(pic,el('strong',i.name));if(label==='Comprar'||label==='Ahorrar'||label==='Otra unidad'){card.append(iconMoney(i.price));}if(i.id==='aurora'||i.id==='arbol')card.append(el('small',i.id==='aurora'?'Aurora y +$200 por regalo':'+$40 por regalo'));const b=button(label,fn,label==='Ahorrar'?'secondary':'primary');b.disabled=disabled;card.append(b);return card;}
 function showShop(body){
  body.append(chips(Object.entries(categoryLabels),filter,id=>{filter=id;visible=48;draw();}));
  const result=el('div',null,'worldResults');body.append(result);
  function paint(){result.replaceChildren();const rows=shopOrder.filter(i=>filter==='all'||i.type===filter||(filter==='beds'&&i.type==='object'&&i.shape==='bed'));result.append(el('small',rows.length+' artículos','quiet'));const grid=el('div',null,'worldShop');for(const i of rows.slice(0,visible)){const got=owned(w,i.id),next=nextUnit(w,i);grid.append(itemCard(i,()=>buy(i),!next?'Comprado':w.balance<i.price?'Ahorrar':got?'Otra unidad':'Comprar',busy||!next||w.balance<i.price));}result.append(grid);if(rows.length>visible)result.append(button('Ver más',()=>{visible+=48;paint();}));}paint();
 }
 function showDecor(body){
  const room=rooms[zone]||{},categories=[['object','Muebles'],['wall','Paredes'],['floor','Suelos'],['roof','Techos'],['color','Tintes'],['luxury','Exclusivos'],['zone','Zonas'],['costume','Disfraces'],['accessory','Accesorios']];
  body.append(chips(categories,invFilter,id=>{invFilter=id;invVisible=30;draw();}),el('small','Zona actual: '+(byId[zone]?.name||'Casita'),'quiet'));
  if(invFilter==='color'&&!selection){body.append(el('p','Toca un mueble y elige Color para aplicar un tinte.','quiet'));}
  const result=el('div',null,'worldResults');body.append(result);
  function paint(){result.replaceChildren();const list=w.owned.map(id=>byId[id]).filter(i=>i?.type===invFilter);const grid=el('div',null,'worldShop');
   if(['wall','floor','roof'].includes(invFilter)){const original={id:'original',name:'Original',type:invFilter,color:'#e9ddc9',shape:'swatch',pattern:'plain'};grid.append(itemCard(original,()=>setStyle(invFilter,''),!room[invFilter]?'Equipado':'Equipar',busy||!room[invFilter]));}
   if(invFilter==='color'&&selection&&objects[selection]){const orig={id:'original',name:'Color original',type:'color',color:byId[selection].color,shape:'swatch',pattern:'plain'};grid.append(itemCard(orig,()=>applyTint(''),!objects[selection].color?'Equipado':'Equipar',busy||!objects[selection].color));}
   for(const i of list.slice(0,invVisible)){
    if(isFurniture(i)){const pos=objects[i.id],card=itemCard(i,()=>beginMove(i.id),!pos?'Colocar':pos.zone===zone?'Mover':'Traer aquí',busy);if(pos)card.append(el('small','En '+(byId[pos.zone]?.name||'Casita'),'quiet'));grid.append(card);}
    else if(['wall','floor','roof'].includes(i.type)){const on=room[i.type]===i.id;grid.append(itemCard(i,()=>setStyle(i.type,i.id),on?'Equipado':'Equipar',busy||on));}
    else if(i.type==='color'){const on=!!selection&&objects[selection]?.color===i.id;grid.append(itemCard(i,()=>applyTint(i.id),on?'Equipado':'Equipar',busy||on||!selection||!objects[selection]));}
    else if(i.type==='zone')grid.append(itemCard(i,()=>{changeZone(i.id);chooseTab('home');},zone===i.id?'Aquí':'Visitar',busy||zone===i.id));
    else {const k=i.type==='costume'?'outfit':'accessory',on=pet?.[k]===i.id;grid.append(itemCard(i,()=>dress(k,i.id),on?'Equipado':'Equipar',busy||!pet||on));}
   }
   if(!list.length&&!grid.children.length){result.append(el('p','Todavía no tenemos artículos aquí.','quiet'),button('Ir a la tienda',()=>{filter=invFilter;visible=48;chooseTab('shop');},'primary'));return;}result.append(grid);if(list.length>invVisible)result.append(button('Ver más',()=>{invVisible+=30;paint();}));}paint();
 }
 function applyTint(color){const id=selection;if(!id||!objects[id])return;action(()=>runTransaction(db,async tx=>{const r=doc(db,'mundoObjetos',id);if(!(await tx.get(r)).exists())throw Error('El objeto está en el inventario.');tx.update(r,{color});}),'Color guardado',()=>{selection='';tab='home';});}
 function showWardrobe(body){
  body.append(chips([['costume','Disfraces'],['accessory','Accesorios']],wearType,id=>{wearType=id;draw();}));const key=wearType==='costume'?'outfit':'accessory';const grid=el('div',null,'worldShop'),basic=el('article',null,'worldItem'),pic=el('div',null,'worldItemArt');pic.innerHTML=catArt(wearType==='accessory'?byId[pet?.outfit]:null,null);basic.append(pic,el('strong',wearType==='costume'?'Sin disfraz':'Sin accesorio'),button(pet?.[key]===''?'Puesto':'Usar',()=>dress(key,''),'primary'));grid.append(basic);
  for(const i of shopOrder.filter(i=>i.type===wearType)){const got=owned(w,i.id),equipped=pet?.[key]===i.id;grid.append(itemCard(i,()=>got?dress(key,i.id):buy(i),equipped?'Puesto':got?'Usar':w.balance<i.price?'Ahorrar':'Comprar',busy||!pet||equipped||(!got&&w.balance<i.price)));}body.append(grid);
 }
 async function resetTestWorld(){
  if(name!=='Marcos'||!resetAvailable||busy)return;
  if(!confirm('Este reinicio borra el dinero, niveles, compras, muebles, ropa, despensa y logros de nuestro mundo PARA LOS DOS. No borra recuerdos, citas, dibujos ni preguntas. Cierra la app en los demás dispositivos antes de continuar. ¿Continuar?'))return;
  if(prompt('Escribe REINICIAR MUNDO para confirmar.','')!=='REINICIAR MUNDO')return;
  resetting=true;
  const ok=await action(async()=>{
   const [obj,hab]=await Promise.all([getDocsFromServer(collection(db,'mundoObjetos')),getDocsFromServer(collection(db,'mundoHabitaciones'))]);
   if(obj.size+hab.size>450)throw Error('Hay demasiados objetos para un reinicio único. Usa la consola de Firebase.');
   const batch=writeBatch(db);batch.set(doc(db,'mundo','reinicio'),{at:stamp()});
   for(const d of [...obj.docs,...hab.docs])batch.delete(d.ref);
   batch.delete(wallet);batch.delete(petRef);batch.delete(careRef(db));await batch.commit();
  },'Mundo reiniciado',()=>{resetAvailable=false;});
  resetting=false;if(ok)globalThis.location.reload();
 }
 function showMoney(body){const row=el('div',null,'worldCoinPicker');for(const key of ['gold','pink','green']){const b=button(null,()=>{coin=key;try{localStorage.setItem('pollitos.world.coin.'+name,key);}catch{}draw();});b.innerHTML=coinArt(key);b.title=key==='gold'?'Dorada':key==='pink'?'Rosa':'Verde';b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(coin===key));row.append(b);}body.append(row,button(sound?'Sonidito: activado':'Sonidito: apagado',()=>{sound=!sound;try{localStorage.setItem('pollitos.world.sound.'+name,sound?'on':'off');}catch{}draw();}),button('Ganar dinero',()=>chooseTab('earn'),'primary'));showEarn(body);if(name==='Marcos'&&resetAvailable){const details=el('details',null,'worldReset');details.append(el('summary','Herramientas de prueba'),el('p','Reinicio único, irreversible. Solo nuestro mundo.'),button('Reiniciar progreso de prueba',resetTestWorld,'secondary'));body.append(details);}}
 function showEarn(body){
  const tasks=el('article',null,'panel');tasks.append(el('h3','Maneras de ganar dinero'),el('p','Nuestro dinero virtual. No lo perdemos si no entramos.','quiet'));
  const d=button('Cobrar regalo · '+money(daily(w)),collectDaily,'primary');d.disabled=busy||!cooldown(w.lastDaily,20);tasks.append(d,el('p','Regalo disponible cada 20 horas. Los objetos exclusivos aumentan su importe.','quiet'));
  for(const [key,label,section] of [['diario','Pregunta diaria','diario'],['probable','¿Quién es más probable?','juegos'],['prefieres','¿Qué prefieres?','juegos']]){const row=el('div',null,'worldTask');row.append(el('span',label+' · '+money(activities[key][3])));const b=button('Cobrar',()=>action(()=>claimWorldActivity(key),'¡Recompensa compartida!'));b.disabled=busy;const go=el('button','Ir ↗','secondary');go.type='button';go.dataset.go=section;row.append(b,go);tasks.append(row);}
  tasks.append(el('p','Cobramos al avanzar a la siguiente ronda o pregunta, o desde aquí. Solo una vez entre los dos.','quiet'));body.append(tasks);
  const mini=el('article',null,'panel');mini.append(el('h3','Nuestros minijuegos'));for(const [id,title] of [['memory','Memoria de frutas'],['harvest','Cosecha rápida'],['sequence','Secuencia de frutas'],['puzzle','Rompecabezas'],['math','Fruticuentas'],['colors','Ojo de gato']]){const n=(w.levels?.[id]||0)+1,row=el('div',null,'worldTask');row.append(el('span',title+' · Nv. '+n+' · '+money(prizeFor(n))));const go=button('Jugar ↗',()=>{});go.dataset.go='juegos';go.dataset.game=id;row.append(go);mini.append(row);}body.append(mini);
  const challenge=el('article',null,'panel worldChallenge'),month=currentMonth(),theme=eventNames[month-1],g=Math.max(0,w.games-(w.eventGames||0)),c=Math.max(0,w.careCount-(w.eventCare||0)),lv=levelFor(w),xp=xpFor(w);
  challenge.append(el('h3',theme),el('small','Reto compartido · '+Math.min(g,8)+'/8 partidas · '+Math.min(c,8)+'/8 cuidados'),el('p','Premio: $100 · se renueva 7 días después de cobrar.'));const claim=button('Cobrar reto',weekly,'primary');claim.disabled=busy||g<8||c<8||!cooldown(w.eventAt,168);challenge.append(claim);body.append(challenge);
  const collectionBox=el('article',null,'panel worldCollection');collectionBox.append(el('h3','Álbum de medallas'),el('small',(w.eventMonths||[]).length+'/12 medallas mensuales · '+w.claimed.length+'/'+awards.length+' logros'));const badges=el('div',null,'worldBadgeGrid');for(let i=0;i<12;i++){const earned=(w.eventMonths||[]).includes(i+1),card=el('div',null,'worldBadge'+(earned?'':' worldBadgeLocked'));card.style.setProperty('--badge-color',eventColors[i]);const pic=el('span',eventIcons[i],'worldBadgeArt');card.append(pic,el('small',eventNames[i]));card.setAttribute('aria-label',eventNames[i]+(earned?' conseguida':' bloqueada'));badges.append(card);}collectionBox.append(badges);body.append(collectionBox);
  const progress=el('article',null,'panel worldProgress');progress.append(el('h3','Nivel '+lv+' · '+(lv>=15?'Adulto':lv>=5?'Joven':'Bebé')),el('p',xp+' XP / '+lv*lv*XP_STEP+' XP'));const track=el('div',null,'worldMeter'),fill=el('i');fill.style.width=limit(100*(xp-(lv-1)*(lv-1)*XP_STEP)/((2*lv-1)*XP_STEP),0,100)+'%';fill.style.background='#d6a9bb';track.append(fill);progress.append(track,el('small','+5 XP por partida cobrada · +1 por cuidado'));body.append(progress);
  const aBox=el('article',null,'panel');aBox.append(el('h3','Misiones y logros'));for(const a of awards){const count=a[3]==='owned'?w.owned.length:w[a[3]],done=w.claimed.includes(a[0]);const row=el('div',null,'worldTask');const txt=el('div');txt.append(el('strong',a[1]),el('small',Math.min(count,a[2])+'/'+a[2]+' · '+money(a[4])));const b=button(done?'Cobrado':'Cobrar',()=>achieve(a));b.disabled=busy||done||count<a[2];row.append(txt,b);aBox.append(row);}body.append(aBox);
 }

 function draw(){
  if(!valid()||dragging||foodDrag)return;const scroll=root.querySelector('.worldSheetBody')?.scrollTop||0;
  root.replaceChildren();if(!loaded){root.append(el('p','Abriendo nuestro mundito…'),status);return;}
  if(!w){const start=el('div',null,'worldWelcome');start.innerHTML=catArt();start.append(el('h2','Nuestra primera casita'),button('Estrenar nuestro mundo · $0',create,'primary'),status);root.append(start);return;}
  const shell=el('div',null,'worldGame');showRoom(shell);shell.append(status);
  const nav=el('div',null,'worldBottomNav');for(const [id,icon,label] of [['home','home','Casa'],['care','food','Cuidar'],['decor','decor','Inventario'],['wardrobe','wardrobe','Ropa'],['shop','shop','Tienda'],['earn','gift','Premios']]){const b=iconButton(icon,label,()=>chooseTab(id),'worldNavButton');b.setAttribute('aria-pressed',String(id===tab));nav.append(b);}shell.append(nav);
  if(tab!=='home'&&!draft){const sheet=el('section',null,'worldSheet'+(lastSheet!==tab?' worldSheetOpening':''));const head=el('div',null,'worldSheetHead'),labels={care:'Cuidados',decor:'Inventario',wardrobe:'Ropero',shop:'Tienda',earn:'Premios',money:'Nuestra cartera'};head.append(el('strong',labels[tab]),button('×',()=>chooseTab('home'),'worldClose'));sheet.append(head);const body=el('div',null,'worldSheetBody');sheet.append(body);if(tab==='care')showCare(body);else if(tab==='decor')showDecor(body);else if(tab==='wardrobe')showWardrobe(body);else if(tab==='shop')showShop(body);else if(tab==='money')showMoney(body);else showEarn(body);shell.append(sheet);}
  root.append(shell);lastSheet=tab;const sheetBody=root.querySelector('.worldSheetBody');if(sheetBody)sheetBody.scrollTop=scroll;
 }
 status.textContent=msg;
 if(name==='Marcos')stops.push(onSnapshot(doc(db,'mundo','reinicio'),{includeMetadataChanges:true},snapshot=>{if(valid()&&fresh(snapshot)){resetAvailable=!snapshot.exists();if(tab==='money')draw();}},()=>{}));
 stops.push(onSnapshot(wallet,{includeMetadataChanges:true},s=>{if(!valid()||!fresh(s))return;loaded=true;w=s.data()||null;draw();ensurePet();initCare();if(w&&!Object.hasOwn(w,'lastMemory'))runTransaction(db,async tx=>{const o=(await tx.get(wallet)).data();if(o&&!Object.hasOwn(o,'lastMemory'))tx.update(wallet,{lastMemory:null,lastHarvest:null});}).catch(()=>{});},()=>{if(valid())root.replaceChildren(el('p','Publica las reglas actualizadas de Firebase para abrir Nuestro mundito.'));}));
 stops.push(onSnapshot(petRef,{includeMetadataChanges:true},s=>{if(!valid()||!fresh(s))return;petLoaded=true;pet=s.data()||null;draw();ensurePet();},()=>{if(valid()){petError=true;say('Faltan las reglas de la mascota en Firebase.');}}));
 stops.push(onSnapshot(careRef(db),{includeMetadataChanges:true},s=>{if(!valid()||!fresh(s))return;careLoaded=true;careState=s.data()||null;draw();initCare();},()=>{if(valid()){careFailed=true;say('Faltan las reglas de nuestra despensa en Firebase.');}}));
 for(const [n,assign] of [['mundoHabitaciones',v=>rooms=v],['mundoObjetos',v=>objects=v]])stops.push(onSnapshot(collection(db,n),{includeMetadataChanges:true},s=>{if(valid()&&fresh(s)){assign(Object.fromEntries(s.docs.map(d=>[d.id,d.data()])));draw();}},()=>{}));
 const timer=setInterval(()=>{if(valid()&&!busy&&!draft&&!['shop','decor','wardrobe'].includes(tab))draw();},30000);
 draw();return ()=>{active=false;clearFoodDrag();if(audio)audio.close().catch(()=>{});clearInterval(timer);clearTimeout(moodTimer);clearTimeout(toastTimer);stops.forEach(s=>s());};
}
