import {getAuth} from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js';
import {getFirestore,doc,collection,onSnapshot,runTransaction,serverTimestamp,setDoc,deleteDoc,getDoc,getDocsFromServer,writeBatch} from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js';
import {catalog,byId,home,awards,meals,roomGroups,furnitureRoom,furnitureFamily,familyNames} from './world-catalog.js?v=3.5.0';
import {art,itemArt,catArt,coinArt,uiIcon,motif,materialTier,roomFinish} from './world-art.js?v=3.5.0';
import {supplies,supplyById,careRef,ensureCare,careAction,value,funUpdate,foodBored,needsScoop,bathPercent,sleepRate,ill} from './world-care.js?v=3.5.0';
import {rewardTime,remaining,progressBar,activityState,watchActivity} from './reward-ui.js?v=3.5.0';
import {lifeRef,lifeAction,renderLife,atmosphere,skyArt,season,coopTap,coopRound,cropArt,seasonalArt} from './world-life.js?v=3.5.0';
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
import {arcadeInfo,arcadeIds,endlessIds,endlessPrize,arcadeIcon} from './arcade-games.js?v=3.5.0';
const progressive=['memory','harvest','sequence','puzzle','math','colors',...arcadeIds.filter(id=>!endlessIds.includes(id))];
export const prizeFor=(n,id)=>id==='volley'?20+8*n:5+2*n;
// Colinas inicia una sesión con hora de Firebase antes de habilitar el juego.
export async function startDriveRun(run){
 const db=getFirestore(),uid=getAuth().currentUser?.uid;
 if(!uid||!run||!Number.isSafeInteger(run.seq)||run.seq<1||typeof run.id!=='string')throw Error('Partida inválida.');
 return runTransaction(db,async tx=>{
  const ws=await tx.get(ref(db));if(!ws.exists())throw Error('Abre nuestro mundo.');
  if(run.seq!==(ws.data().arcadeRuns?.[uid]?.seq||0)+1)throw Error('Otra partida ya se guardó. Vuelve a intentar.');
  tx.set(doc(db,'mundoColinas',uid),{seq:run.seq,id:run.id,at:stamp()});
 });
}
export async function claimEndless(id,score,run){
 if(!endlessIds.includes(id)||!Number.isSafeInteger(score)||score<=0||!run||!Number.isSafeInteger(run.seq)||typeof run.id!=='string')throw Error('Partida inválida.');
 const db=getFirestore(),uid=getAuth().currentUser?.uid,wr=ref(db),cr=careRef(db);
 if(!uid)throw Error('Inicia sesión.');
 return runTransaction(db,async tx=>{
  const [ws,cs]=await Promise.all([tx.get(wr),tx.get(cr)]);
  if(!ws.exists())throw Error('Abre nuestro mundo.');
  const w=ws.data(),previous=w.arcadeRuns?.[uid],amount=endlessPrize(id,score);
  if(previous?.seq===run.seq&&previous.id===run.id&&previous.game===id&&previous.score===score)return amount;
  if(run.seq!==(previous?.seq||0)+1)throw Error('Otra partida ya se guardó en este perfil.');
  if(id==='drive'){const start=(await tx.get(doc(db,'mundoColinas',uid))).data();if(!start||start.seq!==run.seq||start.id!==run.id)throw Error('Esta partida de Colinas ya no está activa.');}
  if(!Number.isSafeInteger(w.balance+amount))throw Error('La cartera alcanzó su límite técnico.');
  tx.update(wr,{balance:w.balance+amount,games:w.games+1,arcadeRuns:{...(w.arcadeRuns||{}),[uid]:{seq:run.seq,id:run.id,game:id,score}},arcadeAt:stamp(),arcadeBest:{...(w.arcadeBest||{}),[uid]:{...(w.arcadeBest?.[uid]||{}),[id]:Math.max(score,w.arcadeBest?.[uid]?.[id]||0)}}});
  if(cs.exists())tx.update(cr,funUpdate(cs.data(),8));return amount;
 });
}
export const MINI_WEEK=7*24*3600000;
export function miniCycle(w,now=Date.now()){
 const anchor=w?.levelCycle?.toMillis?.()??w?.progressAt?.toMillis?.()??null;
 const expired=anchor!==null&&now>=anchor+MINI_WEEK;
 return {anchor:expired?null:anchor,end:anchor===null||expired?null:anchor+MINI_WEEK,levels:expired?{}:w?.levels||{},expired};
}
export const nextMiniLevel=(w,type,now=Date.now())=>(miniCycle(w,now).levels[type]||0)+1;
export async function worldLevel(type){const s=await getDoc(ref(getFirestore()));return nextMiniLevel(s.data(),type);}
export async function claimWorldMini(type,level,expectedAnchor){
 if(!progressive.includes(type))throw Error('Juego desconocido.');
 const db=getFirestore(),wallet=ref(db),cr=careRef(db);
 return runTransaction(db,async tx=>{
  const [snap,cs]=await Promise.all([tx.get(wallet),tx.get(cr)]);
  if(!snap.exists())throw Error('Primero abramos nuestro mundito.');
  const w=snap.data(),cycle=miniCycle(w),next=(cycle.levels[type]||0)+1;
  if(expectedAnchor!==undefined&&expectedAnchor!==cycle.anchor&&!(expectedAnchor===null&&level===1))throw Error('Nuevo ciclo. Volvamos al nivel 1.');
  if(level!==next)throw Error('Este nivel ya se cobró. Abre el siguiente.');
  tx.update(wallet,{balance:w.balance+prizeFor(next,type),games:w.games+1,levels:{...cycle.levels,[type]:next},levelCycle:cycle.anchor===null?stamp():(w.levelCycle||w.progressAt),progressGame:type,progressAt:stamp()});
  if(cs.exists())tx.update(cr,funUpdate(cs.data(),8));return prizeFor(next,type);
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
  if(!ctrl||(type==='diario'&&ctrl.ciclo!==2)||(expected&&(type==='diario'?ctrl.turno:ctrl.ronda)!==expected))throw Error('La actividad ya cambió.');
  if(ctrl.numero<=w[a[2]])throw Error('Esa recompensa ya se cobró.');
  const paths=type==='diario'?['turnosV2',ctrl.turno,'entregas']:['juegos',type,'rondas',ctrl.ronda,'respuestas'];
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
const categoryLabels={object:'Muebles',wall:'Paredes',floor:'Suelos',roof:'Techos',color:'Tintes',luxury:'Exclusivos'};
const furnitureNames={plant:'Plantas y macetas',pillow:'Cojines',cup:'Tazas y vasos',rug:'Alfombras',lamp:'Lámparas',frame:'Cuadros',clock:'Relojes',table:'Mesas',chair:'Sillas',shelf:'Estanterías',window:'Ventanas',bed:'Camas',sofa:'Sillones',fridge:'Refrigeradores',swing:'Columpios',trampoline:'Trampolines',fountain:'Fuentes',piano:'Pianos',telescope:'Telescopios',tree:'Árboles',dresser:'Cómodas',desk:'Escritorios',bath:'Bañeras',sink:'Lavabos',stove:'Estufas',book:'Libros',toy:'Juguetes',aquarium:'Peceras',radio:'Radios',mirror:'Espejos',basket:'Canastas',cake:'Pasteles',tent:'Tiendas de campaña',bench:'Bancas',umbrella:'Sombrillas',slide:'Resbaladillas',greenhouse:'Invernaderos',carousel:'Carruseles'};
const accessoryNames={bow:'Moños',scarf:'Bufandas',crown:'Coronas',glasses:'Lentes',flower:'Flores',hat:'Sombreros'};
const shopOrder=catalog.map(row=>byId[row[0]]).sort((a,b)=>a.price-b.price||a.name.localeCompare(b.name,'es'));
function foodArt(shape){const colors={food:'#c49462',fish:'#95c4d8',rice:'#fff9e5',soup:'#dca76c',bento:'#efb6c0',feast:'#b5cb90',royal:'#e9c76f'};const c=colors[shape]||colors.food;const fills={food:'<g fill="#b98559"><circle cx="12" cy="16" r="4"/><circle cx="21" cy="15" r="4"/><circle cx="17" cy="11" r="3.5"/><circle cx="27" cy="18" r="3"/></g>',fish:'<path d="M7 17Q14 6 26 15L32 10V24L26 19Q14 29 7 17Z" fill="#9bcadd"/><circle cx="12" cy="16" r="1.4" fill="#554245"/><path d="M21 13l-3 8" fill="none"/>',rice:'<path d="M8 18Q6 10 12 11Q14 5 19 9Q25 6 29 15L29 20Z" fill="#fff8e8"/><path d="M12 15l2-2m6 2 2-2m2 5 2-1" fill="none"/>',soup:'<ellipse cx="18" cy="19" rx="14" ry="7" fill="#e8b876"/><g fill="#91b17c"><rect x="11" y="14" width="4" height="3" rx="1"/><rect x="23" y="17" width="4" height="3" rx="1"/></g><path d="M15 7q-3-3 0-6m7 7q3-3 0-6" fill="none"/>',bento:'<rect x="6" y="7" width="24" height="21" rx="4" fill="#edb6c0"/><path d="M18 8v19M7 17h23" fill="none"/><circle cx="12" cy="12" r="3" fill="#fff1dc"/><circle cx="24" cy="22" r="3" fill="#9ebc85"/><path d="M22 11q2-4 5 0l-3 4Z" fill="#d88c99"/>',feast:'<g fill="#91b47b"><ellipse cx="12" cy="14" rx="5" ry="4"/><ellipse cx="24" cy="16" rx="5" ry="4"/></g><path d="M13 13q5-9 10 0l-1 8H14Z" fill="#d89582"/><path d="M18 10V5" fill="none"/>',royal:'<path d="M7 18l3-11 7 6 5-8 5 8 4-6 1 11Z" fill="#e8c76d"/><g fill="#fff8e3"><circle cx="14" cy="17" r="2"/><circle cx="24" cy="16" r="2"/></g><path d="M18 2v4M16 4h4" fill="none"/>'};return '<svg viewBox="0 0 36 36" aria-hidden="true"><g stroke="#6d5545" stroke-width="1.3" stroke-linejoin="round" stroke-linecap="round"><ellipse cx="18" cy="29" rx="16" ry="4" fill="#e9d4b8"/>'+fills[shape]+'<path d="M3 20Q4 31 18 31Q32 31 33 20Z" fill="'+c+'"/><path d="M8 24q10 5 20 0" fill="none" stroke="#fff3df"/></g></svg>';}
 function iconButton(key,label,fn,cls='worldIconButton',showLabel=true){
 const b=button(null,fn,cls);b.innerHTML=uiIcon(key);b.setAttribute('aria-label',label);b.title=label;if(showLabel)b.append(el('span',label));return b;
}
export function openWorld(root,name,entry){
 const db=getFirestore(),uid=getAuth().currentUser?.uid,wallet=ref(db),petRef=doc(db,'mundo','mascota');
 let active=true,w=null,pet=null,careState=null,careLoaded=false,careCreating=false,careFailed=false,rooms={},objects={},loaded=false,petLoaded=false,petCreating=false,petError=false,careTab='food';
 let rewardTab='all',rewardInfo={},tab=['wardrobe','earn','money','shop','care','life','decor'].includes(entry)?entry:'home',zone='casa',selection='',draft=null,busy=false,msg='',filter='object',shopFamily='',shopRoom='',visible=48,invFilter='object',invVisible=30,resetAvailable=false,resetting=false,wearType='costume',dragging=false,petMood='',petSpot=null,moodTimer=0,toastTimer=0,coin='gold',sound=true,audio=null,lastSheet='',foodDrag=null,lastView='',lastZone='',chipOffsets=new Map();
 try{coin=localStorage.getItem('pollitos.world.coin.'+name)||'gold';sound=localStorage.getItem('pollitos.world.sound.'+name)!=='off';}catch{}
 let wearFamily='',wearOwned=false,shopQuery='',invQuery='';
 const valid=()=>active&&getAuth().currentUser?.uid===uid;
 const stops=[];let life=null,lifeReady=false,lifeTab='garden',notes={},coop={},walkSpot={x:50,y:66};
 const status=el('p','','worldToast');status.setAttribute('role','status');status.hidden=true;
 function say(s){msg=s;status.textContent=s;status.hidden=!s;clearTimeout(toastTimer);if(s&&s!=='Guardando…')toastTimer=setTimeout(()=>{msg='';status.textContent='';status.hidden=true;},4500);}
 function chooseTab(t){if(draft&&!confirm('¿Descartar la posición sin guardar?'))return;selection='';draft=null;tab=t;draw();}
 function changeZone(z){if(draft&&!confirm('¿Descartar la posición sin guardar?'))return;zone=z;selection='';draft=null;petSpot=null;walkSpot={x:50,y:66};draw();}
 async function action(fn,success,after=null){if(!valid()||busy)return false;busy=true;say('Guardando…');draw();try{await fn();if(valid()){after?.();say(success);}return true;}catch(e){if(valid()){console.warn('Pollitos: operación rechazada.',{code:e.code||'local',message:e.message});say(e.code==='permission-denied'?'No se guardó el cambio. Revisa tu conexión y los permisos de Firebase.':e.message||'No se pudo guardar.');}return false;}finally{busy=false;draw();}}
 function openLife(t='garden'){lifeTab=t;chooseTab('life');}
 function doLife(kind,item=''){action(()=>lifeAction(db,name,kind,item),kind==='harvest'?'¡Cosecha lista!':kind==='cook'?'Guardado en la despensa':kind==='duo'?'¡Reto juntos! +$50':'Actividad guardada');}
 function showLife(body){const records=[...arcadeIds.filter(id=>endlessIds.includes(id))].map(id=>[arcadeInfo[id][0],['Tú '+(w.arcadeBest?.[uid]?.[id]||0),'Pareja '+Math.max(0,...Object.entries(w.arcadeBest||{}).filter(([k])=>k!==uid).map(([,v])=>v[id]||0))]]);renderLife(body,{p:life,w,name,tab:lifeTab,change:t=>{lifeTab=t;draw();},act:doLife,notes,saveNote:text=>action(()=>setDoc(doc(db,'mundoDetalles',name),{text,at:stamp()}),'Detalle enviado ♡'),busy,ready:lifeReady,records,coop,playCoop:(round,score)=>action(()=>coopTap(db,name,round,score),'♡')});}
 function transact(fn){return runTransaction(db,async tx=>{const snap=await tx.get(wallet);if(!snap.exists())throw Error('Primero abramos nuestro mundito.');const old=snap.data();tx.update(wallet,fn(old));});}
 function create(){action(()=>runTransaction(db,async tx=>{if(!(await tx.get(wallet)).exists())tx.set(wallet,initial());}),'¡Bienvenidos a nuestro mundito!');}
 function ensurePet(){if(!valid()||resetting||!w||!petLoaded||pet||petCreating||petError)return;petCreating=true;runTransaction(db,async tx=>{const s=await tx.get(petRef);if(!s.exists())tx.set(petRef,petInitial());}).catch(()=>{petError=true;say('No se pudo preparar el gato. Publica las nuevas reglas de Firebase.');draw();}).finally(()=>{petCreating=false;});}
 function buy(i){if(!confirm('¿Comprar '+i.name+' por '+money(i.price)+' virtuales?'))return;action(async()=>{try{await transact(o=>{const id=nextUnit(o,i);if(!id)throw Error('Ya tenemos el máximo de unidades.');if(o.balance<i.price)throw Error('No tenemos suficiente dinero.');return {balance:o.balance-i.price,owned:[...o.owned,id],lastItem:id};});}catch(e){if(e.code==='permission-denied'){console.warn('Compra rechazada por Firestore',{item:i.id,price:i.price,code:e.code});throw Error('No se autorizó la compra de '+i.name+' ('+i.id+'). Comprueba que las reglas 3.3.8 estén publicadas. No se descontó dinero.');}throw e;}},'¡Compra realizada!');}
 function collectDaily(){action(()=>transact(o=>{if(!cooldown(o.lastDaily,20))throw Error('El siguiente regalo aún no está disponible.');return {balance:o.balance+daily(o),lastDaily:stamp()};}),'¡Regalo cobrado!');}
 function needValue(n){return value(careState,n[0]);}
 function react(mood='happy',spot=null){petMood=mood;petSpot=spot;clearTimeout(moodTimer);draw();moodTimer=setTimeout(()=>{petMood='';petSpot=null;if(!draft)draw();},2200);}
 function tapCat(){if(draft)return;if(careState?.sleepAt){say('Shhh… está durmiendo ♡');return;}if(sound){try{const C=globalThis.AudioContext||globalThis.webkitAudioContext;if(C){audio??=new C();audio.resume().then(()=>{if(!valid())return;const t=audio.currentTime,o=audio.createOscillator(),g=audio.createGain();o.type='triangle';o.frequency.setValueAtTime(620,t);o.frequency.exponentialRampToValueAtTime(870,t+.09);o.frequency.exponentialRampToValueAtTime(410,t+.27);g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.065,t+.035);g.gain.exponentialRampToValueAtTime(.001,t+.3);o.connect(g);g.connect(audio.destination);o.start(t);o.stop(t+.31);}).catch(()=>{});}}catch{}}react();say('¡Miau! ♡');}
 function renamePet(){if(!careState||busy)return;const title=prompt('Nombre de nuestra mascota (máximo 20 caracteres)',careState.petName||'');if(title!==null){if(title.trim().length>20){say('Máximo 20 caracteres');return;}useCare('rename',title.trim());}}
 function poopArt(){return '<svg viewBox="0 0 64 64" aria-hidden="true"><g stroke="#705243" stroke-width="2.3" stroke-linejoin="round"><path d="M13 46Q1 35 18 31Q9 21 27 20Q25 12 37 7Q31 19 43 24Q55 26 48 34Q64 39 51 49Q36 59 13 46Z" fill="#ad8064"/><path d="M19 35Q28 41 44 35M27 23Q34 28 40 25" fill="none" stroke="#d2a785"/><circle cx="25" cy="40" r="2" fill="#6c5042"/><circle cx="40" cy="40" r="2" fill="#6c5042"/></g></svg>';}
 function initCare(){if(!valid()||resetting||!w||!careLoaded||careState||careCreating||careFailed)return;careCreating=true;ensureCare(db).catch(()=>{careFailed=true;say('Publica las reglas nuevas para preparar nuestra despensa.');}).finally(()=>{careCreating=false;});}
 function useCare(kind,item=''){if(!careState||busy)return;const f=supplyById[item];action(async()=>{try{return await careAction(db,kind,item,zone);}catch(e){if(e.code==='permission-denied'){console.warn('Cuidados: Firestore rechazó la transacción.',{action:kind,item,code:e.code});throw Error('Firebase rechazó '+(kind==='buy'?'la compra de '+(f?.[1]||item):'el cuidado')+'. No se aplicaron cambios. Publica las reglas 3.3.8.');}throw e;}},kind==='medicine'?'Medicina aplicada · atiende sus necesidades':kind==='furniture'?'Diversión recuperada':kind==='rename'?'Nombre guardado':kind==='scoop'?'¡Limpio! +10%':kind==='buy'?'Guardado en nuestra despensa':kind==='eat'?'+'+f[3]+'% '+(f[4]==='food'?'comida':'agua'):kind==='bath'?'¡Baño listo! +'+bathPercent(item)+'%':kind==='sleep'?'Dulces sueños ♡':'¡Buenos días! ♡',()=>{if(kind==='furniture'){const pos=objects[item];react('fun',pos?{x:limit(pos.x,20,80),y:limit(pos.y,45,78)}:null);}else if(kind==='eat')react('food');else if(kind==='bath'||kind==='scoop'){const pos=kind==='bath'?objects[item]:null;react('clean',pos?{x:limit(pos.x,20,80),y:limit(pos.y-5,35,78)}:null);if(kind==='bath'){tab='home';selection='';}}else if(kind==='wake')react();else if(kind==='sleep'){tab='home';selection='';}});}
 function weekly(){action(()=>transact(o=>{if(!cooldown(o.eventAt,168)||o.games-(o.eventGames||0)<8||o.careCount-(o.eventCare||0)<8)throw Error('Todavía falta completar el reto.');const m=currentMonth();return {balance:o.balance+100,eventAt:stamp(),eventGames:o.games,eventCare:o.careCount,eventMonths:[...new Set([...(o.eventMonths||[]),m])]};}),'¡Reto de pareja completado! +$100');}
 function interact(id){const i=byId[id];if(!i||draft||busy)return;const pos=objects[id],spot=pos?{x:limit(pos.x,20,80),y:limit(pos.y,45,78)}:null;selection='';if(i.shape==='bed'){if(careState?.sleepAt)useCare('wake');else useCare('sleep',id);return;}if(careState?.sleepAt){say('Nuestro gatito está descansando.');draw();return;}if(['stove','oven','counter'].includes(i.shape)){openLife('cook');return;}if(['planter','plant','greenhouse'].includes(i.shape)||i.id==='invernadero'){openLife('garden');return;}if(['telescope','pond','portal','globe'].includes(i.shape)){openLife(i.shape==='portal'?'duo':'finds');return;}if(i.shape==='wardrobe'){chooseTab('wardrobe');return;}if(['console','computer'].includes(i.shape)){tab='care';careTab='fun';draw();return;}if(['tv','radio','record','piano','toy','swing','trampoline','slide'].includes(i.shape)){useCare('furniture',id);return;}if(i.shape==='toilet'&&needsScoop(careState)&&careState.poopZone===zone){useCare('scoop');return;}if(['fridge','pantry','cup','cake','table','dining'].includes(i.shape)){tab='care';careTab='food';draw();return;}if(i.shape==='bath'){useCare('bath',id);return;}if(['sink','shower','toilet','washer','towel'].includes(i.shape)){tab='care';careTab='clean';draw();return;}react(['swing','trampoline','slide','toy','piano','radio','telescope'].includes(i.shape)?'fun':'happy',spot);}
 function achieve(a){action(()=>transact(o=>{if(o.claimed.includes(a[0])||(a[3]==='owned'?o.owned.length:o[a[3]])<a[2])throw Error('Ese logro aún no está disponible.');return {balance:o.balance+a[4],claimed:[...o.claimed,a[0]],lastAward:a[0]};}),'¡Logro cobrado! '+money(a[4]));}
 function setStyle(kind,id){const z=zone;action(()=>runTransaction(db,async tx=>{const r=doc(db,'mundoHabitaciones',z),s=await tx.get(r);tx.set(r,{wall:'',floor:'',roof:'',...(s.data()||{}),[kind]:id});}),'Decoración guardada.');}
 function dress(kind,id){if(!pet)return;action(()=>runTransaction(db,async tx=>{const p=await tx.get(petRef);if(!p.exists())throw Error('El gatito todavía se está preparando.');tx.update(petRef,{[kind]:id});}),'¡Estilo actualizado!');}
 function beginMove(id){if(careState?.sleepAt&&careState.bed===id){say('Primero despertemos a nuestro gatito.');return;}if(!isFurniture(byId[id])||!owned(w,id)||busy)return;const p=objects[id];if(p&&p.zone!==zone&&!confirm('¿Traer '+byId[id].name+' desde '+(byId[p.zone]?.name||'Casita')+' hasta '+(byId[zone]?.name||home.name)+'?'))return;selection=id;draft={id,zone,x:p?.zone===zone?p.x:50,y:p?.zone===zone?p.y:62,color:p?.color||'',before:p?{...p}:null};tab='home';draw();}
 function moveTo(x,y){if(!draft||busy)return;draft.x=limit(x,8,92);draft.y=limit(y,18,86);const b=root.querySelector('.worldProp[data-moving="true"]');if(b){b.style.left=draft.x+'%';b.style.top=draft.y+'%';}}
 function savePosition(){if(!draft)return;const d={...draft};action(()=>runTransaction(db,async tx=>{const r=doc(db,'mundoObjetos',d.id),p=(await tx.get(r)).data()||null;if(JSON.stringify(p?Object.entries(p).sort():null)!==JSON.stringify(d.before?Object.entries(d.before).sort():null))throw Error('Tu pareja modificó este objeto. Cancela y vuelve a moverlo.');tx.set(r,{zone:d.zone,x:d.x,y:d.y,color:d.color});}),'Posición guardada',()=>{selection='';draft=null;});}
 function store(id){if(careState?.sleepAt&&careState.bed===id){say('Primero despertemos a nuestro gatito.');return;}if(!confirm('¿Guardar '+byId[id].name+' en el inventario?'))return;action(()=>deleteDoc(doc(db,'mundoObjetos',id)),'Guardado en inventario',()=>{selection='';draft=null;});}
 function selectField(label,options,current,change){const l=el('label',label),s=el('select');for(const [id,title] of options){const o=el('option',title);o.value=id;s.append(o);}s.value=current||'';s.disabled=busy;s.onchange=()=>change(s.value);l.append(s);return l;}
 function iconMoney(n){const wrap=el('span',null,'worldCoin');wrap.innerHTML=coinArt(coin);wrap.append(el('strong',Number(n).toLocaleString('es-MX')));return wrap;}
 function showNeeds(scene){const bars=el('div',null,'worldNeeds');for(const n of needs){const val=needValue(n),b=iconButton(n[0],n[1],()=>{if(!draft){tab='care';careTab=n[0];draw();}},'worldNeed',false);b.title=n[1]+' '+val+'%';b.setAttribute('aria-label',b.title);const bar=el('span',null,'worldMeter'),fill=el('i');fill.style.width=val+'%';fill.style.background=val<=20?'#d47782':n[2];bar.append(fill);b.append(bar);b.append(el('small',val+'%'));bars.append(b);}bars.addEventListener('click',e=>e.stopPropagation());scene.append(bars);}
 function showRoom(shell){
  const available=[home,...w.owned.map(id=>byId[id]).filter(i=>i?.type==='zone')],room=rooms[zone]||{},z=byId[zone]||home;
  const scene=el('div',null,'worldScene');const climate=atmosphere();scene.dataset.phase=climate.phase;scene.dataset.weather=climate.weather;scene.setAttribute('aria-label',z.name);scene.dataset.room=zone;scene.style.setProperty('--wall',byId[room.wall]?.color||z.color);scene.style.setProperty('--floor',byId[room.floor]?.color||(z.shape==='yard'?'#abc68d':'#d8b89c'));scene.style.setProperty('--roof',byId[room.roof]?.color||'#f7e7ce');
  scene.dataset.wallPattern=byId[room.wall]?.pattern||'plain';scene.dataset.floorPattern=byId[room.floor]?.pattern||'plain';scene.dataset.roofPattern=byId[room.roof]?.pattern||'plain';for(const type of ['wall','floor','roof']){const image=motif(byId[room[type]]?.pattern);if(image)scene.style.setProperty('--'+type+'-motif',image);}
  if(z.shape==='yard')scene.classList.add('worldOutdoor');
  const roof=el('div',null,'worldRoof'),floor=el('div',null,'worldFloor');const wallItem=byId[room.wall],floorItem=byId[room.floor],roofItem=byId[room.roof];for(const [surface,item] of [[roof,roofItem],[floor,floorItem]])if(item){surface.dataset.material=materialTier(item);surface.innerHTML=roomFinish(item);}if(wallItem){const finish=el('div',null,'worldWallFinish');finish.dataset.material=materialTier(wallItem);finish.innerHTML=roomFinish(wallItem);scene.append(finish);}scene.append(roof,floor);
  const base=el('div',null,'worldScenery');base.dataset.zone=zone;base.innerHTML=z.shape==='yard'?'<svg viewBox="0 0 400 230" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g opacity=".65"><path d="M0 160Q60 65 140 160Q240 65 400 150V230H0Z" fill="#b9d5ad"/><path d="M0 176Q75 122 150 177Q260 109 400 170V230H0Z" fill="#8fb58b"/><circle cx="322" cy="50" r="26" fill="#f4d78b"/><path d="M36 60q-6-15 10-17 9-15 23-4 19-3 20 14 11 13-5 17H48Q34 69 36 60Z" fill="#fff8e9"/></g></svg>':'<svg viewBox="0 0 400 230" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g stroke="#b09782" stroke-width="2.2" stroke-linejoin="round"><rect x="128" y="25" width="144" height="116" rx="8" fill="#fff5dd"/><rect x="137" y="34" width="126" height="98" rx="4" fill="#c8e2e8"/><path d="M138 102Q177 58 215 111Q240 81 262 109V132H138Z" fill="#a9c69b" stroke="none"/><path d="M200 35V131M138 83H262" stroke="#fff7e5" stroke-width="5"/><path d="M115 23H285" stroke="#9b826e" stroke-width="5" stroke-linecap="round"/><path d="M122 28H149Q156 78 129 128L111 123Q130 80 122 28M278 28H251Q244 78 271 128L289 123Q270 80 278 28" fill="#b9cda4"/><path d="M110 91l23 6m157-6-23 6" fill="none" stroke="#8da77d" stroke-width="5"/></g></svg>';scene.append(base);const sky=el('div',null,'lifeSky');sky.innerHTML=skyArt(climate.phase,z.shape==='yard'?climate.weather:'clear');scene.append(sky);const festive=el('div',null,'lifeFestive');festive.innerHTML=seasonalArt();scene.append(festive);const shade=el('div',null,'lifeLight');scene.append(shade);
  const rug=el('div',null,'worldBaseRug');scene.append(rug);if(life&&zone===(owned(w,'jardin')?'jardin':owned(w,'patio')?'patio':'casa')){const plot=button(null,()=>openLife('garden'),'lifePlot');plot.innerHTML=cropArt(life);plot.title='Nuestro cultivo';plot.setAttribute('aria-label','Nuestro cultivo');plot.addEventListener('click',e=>e.stopPropagation());scene.append(plot);}
  const p=button(null,tapCat,'worldPet');p.setAttribute('aria-label',careState?.petName||'Nuestro gato');const outfit=byId[pet?.outfit],acc=byId[pet?.accessory],lowest=Math.min(...needs.map(needValue));const sleeping=!!careState?.sleepAt,bedPos=sleeping?objects[careState.bed]:null,displayMood=sleeping?'sleep':petMood;p.innerHTML=catArt(outfit,acc,displayMood||(lowest<22?'sad':'happy'));p.dataset.mood=displayMood;p.dataset.ill=String(ill(careState));p.dataset.growth=levelFor(w)>=15?'adult':levelFor(w)>=5?'young':'baby';p.addEventListener('dblclick',e=>{e.stopPropagation();if(!draft&&!careState?.sleepAt&&levelFor(w)>=5){p.classList.add('lifeTrick');setTimeout(()=>p.classList.remove('lifeTrick'),850);}});p.style.zIndex='73';if(sleeping&&bedPos?.zone===zone){p.style.left=bedPos.x+'%';p.style.top=limit(bedPos.y-7,25,80)+'%';}else{const spot=petSpot||walkSpot;p.style.left=spot.x+'%';p.style.top=spot.y+'%';}scene.append(p);if(ill(careState)){const sick=button('✚',()=>{tab='care';careTab='food';draw();},'lifeSick');sick.setAttribute('aria-label','Necesita cuidados');scene.append(sick);}
  const petLabel=button(careState?.petName||'Dar nombre',renamePet,'worldPetName');petLabel.setAttribute('aria-label','Cambiar nombre de nuestra mascota');scene.append(petLabel);
  if(needsScoop(careState)&&careState.poopZone===zone){const poop=button(null,()=>useCare('scoop'),'worldPoop');poop.innerHTML=poopArt();poop.title='Recoger';poop.setAttribute('aria-label','Recoger las necesidades');poop.disabled=busy;poop.addEventListener('click',e=>e.stopPropagation());scene.append(poop);}
  if(sleeping||petMood==='sleep'){const zzz=el('div','z Z z','worldZzz');scene.append(zzz);}else if(['food','clean','fun','happy'].includes(petMood)){const fx=el('div',null,'worldPetFX');fx.dataset.effect=petMood;if(petMood==='food')fx.innerHTML=uiIcon('food');else if(petMood==='fun')fx.innerHTML=uiIcon('fun');else if(petMood==='clean')fx.innerHTML='<svg viewBox="0 0 90 90" aria-hidden="true"><g fill="#c9e7f3" fill-opacity=".8" stroke="#8db5c9" stroke-width="1.5"><circle cx="15" cy="21" r="11"/><circle cx="60" cy="16" r="9"/><circle cx="39" cy="45" r="15"/><circle cx="76" cy="50" r="12"/><circle cx="14" cy="69" r="8"/></g><path d="M10 17l4-4m20 25 5-5m34 9 4-3" stroke="white" stroke-width="2.5" stroke-linecap="round"/></svg>';else fx.innerHTML='<svg viewBox="0 0 80 80" aria-hidden="true"><g fill="#eca3b4" stroke="#a56877" stroke-width="1.8"><path d="M40 25Q20 3 15 25Q10 40 40 58Q70 40 65 25Q60 3 40 25Z"/><path d="M14 7Q4-3 2 7Q0 15 14 22Q28 15 26 7Q24-3 14 7Z"/></g></svg>';scene.append(fx);}
  if(Object.entries(objects).some(([id,pos])=>id==='aurora'&&pos.zone===zone)){const glow=el('div',null,'worldAuroraSky');scene.prepend(glow);}
  const placed=Object.entries(objects).filter(([id,pos])=>owned(w,id)&&pos.zone===zone&&id!==draft?.id);
  if(draft)placed.push([draft.id,draft]);
  for(const [id,pos] of placed){const item=byId[id];if(!isFurniture(item))continue;const moving=draft?.id===id;const b=button(null,()=>{if(draft)return;selection=id;tab='home';draw();},'worldProp');b.dataset.moving=String(moving);b.setAttribute('aria-label',item.name);b.title=item.name;b.innerHTML=itemArt(item,byId[pos.color]?.color);b.dataset.material=materialTier(item);b.style.left=pos.x+'%';b.style.top=pos.y+'%';b.style.zIndex=String(moving?95:2+pos.y);if(item.type==='luxury')b.classList.add('worldMagic');if(moving){
    b.onpointerdown=e=>{if(busy||e.button!==0)return;dragging=true;b.setPointerCapture?.(e.pointerId);e.preventDefault();const locate=ev=>{const r=scene.getBoundingClientRect();moveTo(100*(ev.clientX-r.left)/r.width,100*(ev.clientY-r.top)/r.height);};b.onpointermove=locate;b.onpointerup=ev=>{locate(ev);dragging=false;b.onpointermove=b.onpointerup=b.onpointercancel=null;};b.onpointercancel=()=>{dragging=false;b.onpointermove=b.onpointerup=b.onpointercancel=null;};};
   }
   b.addEventListener('click',e=>e.stopPropagation());scene.append(b);
  }
  scene.onclick=e=>{if(draft&&!busy&&!dragging){const r=scene.getBoundingClientRect();moveTo(100*(e.clientX-r.left)/r.width,100*(e.clientY-r.top)/r.height);}else if(tab==='home'&&!careState?.sleepAt&&!busy&&e.target===scene){const r=scene.getBoundingClientRect();walkSpot={x:limit(100*(e.clientX-r.left)/r.width,22,78),y:limit(100*(e.clientY-r.top)/r.height,48,78)};p.style.left=walkSpot.x+'%';p.style.top=walkSpot.y+'%';}};
  const hud=el('div',null,'worldHUD'),top=el('div',null,'worldHUDTop');
  const exit=iconButton('back','Inicio',()=>{},'worldBack',false);exit.dataset.go='inicio';exit.addEventListener('click',e=>{if(draft&&!confirm('¿Salir sin guardar la posición?')){e.preventDefault();e.stopPropagation();}});
  const walletButton=button(null,()=>{if(!draft){tab='money';draw();}},'worldBalance');walletButton.setAttribute('aria-label','Ajustes del mundo · Cartera '+money(w.balance));walletButton.append(iconMoney(w.balance));top.append(exit,walletButton);
  const zoneRow=el('div',null,'worldZoneHUD');const prev=button('‹',()=>changeZone(available[(available.findIndex(a=>a.id===zone)+available.length-1)%available.length].id),'worldZoneArrow'),next=button('›',()=>changeZone(available[(available.findIndex(a=>a.id===zone)+1)%available.length].id),'worldZoneArrow');prev.setAttribute('aria-label','Zona anterior');next.setAttribute('aria-label','Zona siguiente');prev.disabled=next.disabled=available.length<2;const zoneButton=button(z.name,()=>{if(!draft){tab='zones';draw();}},'worldZoneSelect');zoneButton.setAttribute('aria-label','Elegir habitación');zoneRow.append(prev,zoneButton,next);top.append(zoneRow);hud.append(top);hud.addEventListener('click',e=>{if(!e.target.closest('[data-go]'))e.stopPropagation();});scene.append(hud);showNeeds(scene);const lv=levelFor(w),xp=xpFor(w),level=button('Nv. '+lv,()=>{if(!draft){tab='earn';draw();}},'worldLevel');level.title='Experiencia '+xp+' / '+(lv*lv*XP_STEP);level.setAttribute('aria-label',level.title);level.addEventListener('click',e=>e.stopPropagation());scene.append(level);
  const gift=iconButton('gift',rewardTime(w.lastDaily,20)?'Regalo en '+remaining(rewardTime(w.lastDaily,20)):'Regalo disponible',()=>{if(!draft){if(cooldown(w.lastDaily,20))collectDaily();else{tab='earn';draw();}}},'worldGift',false);gift.classList.toggle('worldGiftReady',cooldown(w.lastDaily,20));if(!cooldown(w.lastDaily,20)){const t=el('small',remaining(rewardTime(w.lastDaily,20)),'rewardGiftTime');t.dataset.rewardUntil=String(w.lastDaily.toMillis()+20*3600000);gift.append(t);}gift.addEventListener('click',e=>e.stopPropagation());scene.append(gift);
  if(draft){
   const edit=el('div',null,'worldEditBar');edit.append(el('strong',byId[draft.id].name),button('Guardar',savePosition,'primary'),button('Cancelar',()=>{draft=null;selection='';draw();}));edit.addEventListener('click',e=>e.stopPropagation());scene.append(edit);
   const help=el('span','Arrastra o toca el lugar','worldMoveHint');scene.append(help);
  }else if(selection&&objects[selection]){
   const item=byId[selection],id=selection,menu=el('div',null,'worldEditBar');menu.append(el('strong',item.name),button('Usar',()=>interact(id),'primary'),button('Mover',()=>beginMove(id)),button('Color',()=>{tab='decor';invQuery='';invVisible=30;invFilter='color';draw();}),button('Inventario',()=>store(id)),button('×',()=>{selection='';draw();}));scene.append(menu);
  }
  shell.append(scene);
 }
 function clearFoodDrag(){if(foodDrag){foodDrag.remove();foodDrag=null;}}
 function drinkArt(id){const c=id==='water'?'#a9d8ec':id==='milk'?'#fff4df':'#efb381';return '<svg viewBox="0 0 50 50" aria-hidden="true"><g stroke="#654b4b" stroke-width="2" stroke-linejoin="round"><ellipse cx="25" cy="43" rx="15" ry="3" fill="#d8c5ae" opacity=".5"/><path d="M12 11H38L34 41H16Z" fill="#eff7f5"/><path d="M14 20Q25 17 36 20L33 39H17Z" fill="'+c+'"/><ellipse cx="25" cy="11" rx="13" ry="4" fill="#f9fcf8"/><path d="M19 16L20 33" stroke="#fff" stroke-width="3" stroke-linecap="round"/>'+(id==='juice'?'<path d="M29 25 34 2 42 2" fill="none" stroke="#d989a1" stroke-width="3"/>':'')+'</g></svg>';}
 function dragFood(pic,id){pic.classList.add('worldFoodDrag');pic.onpointerdown=e=>{if(busy||e.button!==0||foodDrag)return;const x=e.clientX,y=e.clientY;let moved=false;try{pic.setPointerCapture(e.pointerId);}catch{};const move=ev=>{if(!moved&&Math.hypot(ev.clientX-x,ev.clientY-y)<8)return;moved=true;if(!foodDrag){foodDrag=el('div',null,'worldFoodGhost');foodDrag.innerHTML=pic.innerHTML;document.body.append(foodDrag);}foodDrag.style.left=ev.clientX+'px';foodDrag.style.top=ev.clientY+'px';};const end=ev=>{pic.onpointermove=pic.onpointerup=pic.onpointercancel=null;const cat=root.querySelector('.worldPet'),box=cat?.getBoundingClientRect();const drop=moved&&box&&ev.clientX>=box.left-12&&ev.clientX<=box.right+12&&ev.clientY>=box.top-12&&ev.clientY<=box.bottom+12;clearFoodDrag();if(drop)useCare('eat',id);};pic.onpointermove=move;pic.onpointerup=end;pic.onpointercancel=()=>{pic.onpointermove=pic.onpointerup=pic.onpointercancel=null;clearFoodDrag();};};}
 function showCare(body){
  body.append(chips(needs.map(n=>[n[0],n[1]]),careTab,id=>{careTab=id;draw();}));
  if(!careState){body.append(el('p','Preparando nuestra despensa…'));return;}if(ill(careState)){const med=el('div',null,'lifeHealth'),b=button('Medicina · $15',()=>useCare('medicine'),'primary');b.disabled=busy||w.balance<15;med.append(el('strong','Necesita cuidados'),b,el('small','Recupera también comida, agua e higiene.'));body.append(med);}
  if(['food','water'].includes(careTab)){
   const grid=el('div',null,'worldShop');for(const f of supplies.filter(x=>x[4]===careTab)){const [id,title,cost,percent]=f,n=careState.stock[id]||0,card=el('article',null,'worldItem'),pic=el('div',null,'worldItemArt');pic.innerHTML=careTab==='water'?drinkArt(id):foodArt(id==='bite'?'food':id==='basic'?'food':id);const bored=foodBored(careState,id);if(n&&!bored&&!careState.sleepAt&&!busy&&value(careState,careTab)<100)dragFood(pic,id);if(bored)card.classList.add('worldFoodBored');card.append(pic,el('strong',title),el('small','×'+n+' · +'+percent+'%'),iconMoney(cost));const buyBtn=button('Comprar',()=>useCare('buy',id),'secondary'),eat=button(bored?'Ya no quiere':careTab==='water'?'Dar de beber':'Dar de comer',()=>useCare('eat',id),'primary');buyBtn.disabled=busy||w.balance<cost||n>=99;eat.disabled=busy||bored||!n||!!careState.sleepAt||value(careState,careTab)>=100;if(careTab==='food'&&careState.foodLast===id)card.append(el('small',bored?'Elige otra comida':'Variedad · '+(careState.foodStreak||0)+'/3','foodVariety'));card.append(buyBtn,eat);grid.append(card);}body.append(grid,el('small','Arrastra la comida o bebida al gatito, o usa el botón de cada artículo.','quiet'));
  }else if(careTab==='sleep'){const sleeping=!!careState.sleepAt;body.append(el('small',sleeping?'Sueño · '+value(careState,'sleep')+'%':'Sueño · requiere cama','quiet'));
   const grid=el('div',null,'worldCareActions'),beds=Object.entries(objects).filter(([id,p])=>owned(w,id)&&byId[id]?.shape==='bed'),here=beds.filter(([id,p])=>p.zone===zone);if(sleeping){const item=byId[careState.bed]||byId.cama;grid.append(itemCard(item,()=>useCare('wake'),'Despertar',busy));}else{for(const [id] of here){const card=itemCard(byId[id],()=>useCare('sleep',id),'Acostar',busy);card.append(el('small','×'+sleepRate(id)+' recuperación'));grid.append(card);}if(!here.length){const item=w.owned.map(id=>byId[id]).find(i=>i?.shape==='bed'&&!objects[i.id]);if(item)grid.append(itemCard(item,()=>beginMove(item.id),'Colocar',busy));else if(beds.length){const [id,pos]=beds[0];grid.append(itemCard(byId[id],()=>changeZone(pos.zone),'Ir a '+(byId[pos.zone]?.name||home.name),busy));}else grid.append(itemCard(byId.cama,()=>{filter='object';shopFamily='bed';shopRoom='bed';visible=48;chooseTab('shop');},'Ver camas'));}}body.append(grid);
  }else if(careTab==='clean'){
   const baths=Object.entries(objects).filter(([id,p])=>owned(w,id)&&byId[id]?.shape==='bath'),here=baths.filter(([id,p])=>p.zone===zone),blocked=busy||!!careState.sleepAt||needsScoop(careState)||value(careState,'clean')>=100;
   const grid=el('div',null,'worldCareActions');body.append(el('small','Higiene · requiere bañera','quiet'));
   for(const [id,pos] of here){const card=itemCard(byId[id],()=>useCare('bath',id),w.balance>=5?'Bañar · $5':'Bañar gratis',blocked);card.append(el('small','+'+bathPercent(id)+'% higiene'));grid.append(card);}
   if(!here.length){const ownedBath=w.owned.map(id=>byId[id]).find(i=>i?.shape==='bath'&&!objects[i.id]);if(ownedBath)grid.append(itemCard(ownedBath,()=>beginMove(ownedBath.id),'Colocar',busy));else if(baths.length){const [id,pos]=baths[0];grid.append(itemCard(byId[id],()=>{changeZone(pos.zone);},'Ir a '+(byId[pos.zone]?.name||home.name),busy));}else{const card=itemCard(byId.obj_bath_basic,()=>{filter='object';shopFamily='bath';shopRoom='bath';visible=48;chooseTab('shop');},'Ver bañeras');grid.append(card);}}
   body.append(grid);
   if(needsScoop(careState)){const mess=el('div',null,'worldPoopCard'),pic=el('span');pic.innerHTML=poopArt();mess.append(pic,el('strong',byId[careState.poopZone]?.name||home.name),button(careState.poopZone===zone?'Recoger +10%':'Ir ↗',()=>{if(careState.poopZone===zone)useCare('scoop');else{changeZone(careState.poopZone);chooseTab('home');}},'primary'));body.append(mess);}else if(careState.poopDue)body.append(el('small','Digestión · '+remaining(Math.max(0,careState.poopDue-Date.now())),'quiet'));
  }else{
   const grid=el('div',null,'worldFunGrid');
   const games=[['memory','Memoria de frutas','toy'],['harvest','Cosecha rápida','basket'],['sequence','Secuencia de frutas','radio'],['puzzle','Rompecabezas','frame'],['math','Fruticuentas','book'],['colors','Ojo de gato','pillow'],...Object.entries(arcadeInfo).map(([id,v])=>[id,v[0],''])];
   for(const [id,title,shape] of games){const b=button(null,()=>{},'worldCollectionTile worldFunTile'),pic=el('span',null,'worldCollectionArt');pic.innerHTML=shape?art(shape,'#c6d9b4','star'):arcadeIcon(id);b.dataset.go='juegos';b.dataset.game=id;b.append(pic,el('strong',title));grid.append(b);}body.append(grid);
  }
 }
 function searchBox(value,placeholder,change){const input=el('input');input.type='search';input.placeholder=placeholder;input.value=value;input.setAttribute('aria-label',placeholder);input.oninput=()=>change(input.value);return input;}
 function chips(items,current,change){const row=el('div',null,'worldChips'),key=tab+':'+items.map(x=>x[0]).join('|');row.dataset.chipKey=key;for(const [id,title] of items){const b=button(title,()=>{chipOffsets.set(key,row.scrollLeft);change(id);});b.dataset.category=id;b.setAttribute('aria-pressed',String(current===id));row.append(b);}row.addEventListener('scroll',()=>{if(row.isConnected)chipOffsets.set(key,row.scrollLeft);},{passive:true});return row;}
 function collectionTile(title,items,fn){const b=button(null,fn,'worldCollectionTile'),pic=el('span',null,'worldCollectionArt');const preview=items.find(i=>materialTier(i)==='cosmic')||items.find(i=>materialTier(i)==='gold')||items[0];pic.innerHTML=itemArt(preview);b.dataset.material=materialTier(preview);b.append(pic,el('strong',title),el('small',items.length+' opciones'));return b;}
 function shopGroups(rows,key){const groups=new Map();for(const i of rows){const k=i[key];if(!groups.has(k))groups.set(k,[]);groups.get(k).push(i);}return groups;}
 function enterShop(type,family='',room=''){shopQuery='';filter=type;shopFamily=family;shopRoom=room;visible=48;draw();}
 function itemCard(i,fn,label,disabled=false,preview=null){const card=el('article',null,'worldItem'),pic=el('div',null,'worldItemArt');const tier=materialTier(i);card.dataset.material=tier;pic.innerHTML=preview||itemArt(i);card.append(pic,el('strong',i.name));
  if(i.type==='accessory'){
   const sample=el('i',null,'wearSwatch');sample.style.backgroundColor=i.color;sample.setAttribute('aria-hidden','true');pic.append(sample);
  }
  if(label==='Comprar'||label==='Ahorrar'||label==='Otra unidad'){card.append(iconMoney(i.price));}if(i.id==='aurora'||i.id==='arbol')card.append(el('small',i.id==='aurora'?'Aurora y +$200 por regalo':'+$40 por regalo'));const b=button(label,fn,label==='Ahorrar'?'secondary':'primary');b.disabled=disabled;card.append(b);return card;}
 function matchesItem(i,term){
  const family=furnitureFamily(i);
  return normalized([i.name,categoryLabels[i.type],furnitureNames[family],familyNames[family],i.type==='object'?roomGroups[furnitureRoom(i)]:''].join(' ')).includes(term);
 }
 function showShop(body){
  if(!categoryLabels[filter])filter='object';
  const categories=chips(Object.entries(categoryLabels),filter,id=>enterShop(id));body.append(categories);
  const result=el('div',null,'worldResults');const search=searchBox(shopQuery,'Buscar en toda la tienda',q=>{shopQuery=q;visible=48;paintShop();});
  body.append(search,result);
  function paintShop(){
  result.replaceChildren();
  const term=normalized(shopQuery.trim());
  for(const b of categories.children)b.setAttribute('aria-pressed',String(!term&&b.dataset.category===filter));
  const furniture=shopOrder.filter(i=>i.type==='object'),familyLabel=k=>furnitureNames[k]||familyNames[k]||k;
  if(!term&&filter==='object'&&!shopRoom&&!shopFamily){
   const grid=el('div',null,'worldCollectionGrid');
   for(const [key,title] of Object.entries(roomGroups)){const list=furniture.filter(i=>furnitureRoom(i)===key);if(list.length)grid.append(collectionTile(title,list,()=>enterShop('object','',key)));}result.append(grid);return;
  }
  if(!term&&filter==='object'&&shopRoom&&!shopFamily){
   const crumb=el('div',null,'shopCrumb');crumb.append(button('‹',()=>enterShop('object')),el('strong',roomGroups[shopRoom]));result.append(crumb);
   const groups=new Map();for(const i of furniture.filter(i=>furnitureRoom(i)===shopRoom)){const k=furnitureFamily(i);if(!groups.has(k))groups.set(k,[]);groups.get(k).push(i);}
   const grid=el('div',null,'worldCollectionGrid');for(const [k,items] of [...groups].sort((a,b)=>familyLabel(a[0]).localeCompare(familyLabel(b[0]),'es')))grid.append(collectionTile(familyLabel(k),items,()=>enterShop('object',k,shopRoom)));result.append(grid);return;
  }
  const rows=shopOrder.filter(i=>term?Object.hasOwn(categoryLabels,i.type)&&matchesItem(i,term):
   i.type===filter&&(!shopRoom||furnitureRoom(i)===shopRoom)&&(!shopFamily||furnitureFamily(i)===shopFamily));
  if(!rows.length){result.append(el('p','Sin resultados. Prueba con otro nombre.','quiet'));return;}
  if(!term&&shopFamily){const crumb=el('div',null,'shopCrumb');crumb.append(button('‹',()=>enterShop('object','',shopRoom||furnitureRoom(rows[0]))),el('strong',familyLabel(shopFamily)));result.append(crumb);}
  const list=el('div');result.append(list);
  function paint(){list.replaceChildren();list.append(el('small',rows.length+(term?' en toda la tienda':' opciones'),'quiet'));const grid=el('div',null,'worldShop');for(const i of rows.slice(0,visible)){const got=owned(w,i.id),next=nextUnit(w,i);grid.append(itemCard(i,()=>buy(i),!next?'Comprado':w.balance<i.price?'Ahorrar':got?'Otra unidad':'Comprar',busy||!next||w.balance<i.price));}list.append(grid);if(rows.length>visible)list.append(button('Ver más',()=>{visible+=48;paint();}));}paint();
  }paintShop();
 }
 function showZones(body){const grid=el('div',null,'worldCollectionGrid worldZoneGrid');for(const i of [home,...shopOrder.filter(i=>i.type==='zone').sort((a,b)=>Number(owned(w,b.id))-Number(owned(w,a.id))||a.price-b.price)]){const got=i.id===home.id||owned(w,i.id);const card=itemCard({...i,type:'zone'},()=>{if(got){changeZone(i.id);chooseTab('home');}else buy(i);},got?(zone===i.id?'Aquí':'Visitar'):w.balance<i.price?'Ahorrar':'Comprar',busy||zone===i.id||(!got&&w.balance<i.price));grid.append(card);}body.append(grid);}
 function showDecor(body){
  const room=rooms[zone]||{},categories=[['object','Muebles'],['wall','Paredes'],['floor','Suelos'],['roof','Techos'],['color','Tintes'],['luxury','Exclusivos']];
  body.append(chips(categories,invFilter,id=>{invQuery='';invFilter=id;invVisible=30;draw();}),el('small','Zona actual: '+(byId[zone]?.name||'Casita'),'quiet'));
  if(invFilter==='color'&&!selection){body.append(el('p','Toca un mueble y elige Color para aplicar un tinte.','quiet'));}
  const result=el('div',null,'worldResults');body.append(result);
  const search=searchBox(invQuery,'Buscar en '+categoryLabels[invFilter].toLowerCase(),q=>{invQuery=q;invVisible=30;paint();});
  if(w.owned.some(id=>byId[id]?.type===invFilter)||invQuery)body.insertBefore(search,result);
  function paint(){result.replaceChildren();const list=w.owned.map(id=>byId[id]).filter(i=>i?.type===invFilter&&matchesItem(i,normalized(invQuery.trim())));
   if(invQuery.trim()&&!list.length){result.append(el('p','Sin coincidencias en esta categoría.','quiet'));return;}
   const grid=el('div',null,'worldShop');
   if(!invQuery.trim()&&['wall','floor','roof'].includes(invFilter)){const original={id:'original',name:'Original',type:invFilter,color:'#e9ddc9',shape:'swatch',pattern:'plain'};grid.append(itemCard(original,()=>setStyle(invFilter,''),!room[invFilter]?'Equipado':'Equipar',busy||!room[invFilter]));}
   if(!invQuery.trim()&&invFilter==='color'&&selection&&objects[selection]){const orig={id:'original',name:'Color original',type:'color',color:byId[selection].color,shape:'swatch',pattern:'plain'};grid.append(itemCard(orig,()=>applyTint(''),!objects[selection].color?'Equipado':'Equipar',busy||!objects[selection].color));}
   for(const i of list.slice(0,invVisible)){
    if(isFurniture(i)){const pos=objects[i.id],card=itemCard(i,()=>beginMove(i.id),!pos?'Colocar':pos.zone===zone?'Mover':'Traer aquí',busy);if(pos)card.append(el('small','En '+(byId[pos.zone]?.name||'Casita'),'quiet'));grid.append(card);}
    else if(['wall','floor','roof'].includes(i.type)){const on=room[i.type]===i.id;grid.append(itemCard(i,()=>setStyle(i.type,i.id),on?'Equipado':'Equipar',busy||on));}
    else if(i.type==='color'){const on=!!selection&&objects[selection]?.color===i.id;grid.append(itemCard(i,()=>applyTint(i.id),on?'Equipado':'Equipar',busy||on||!selection||!objects[selection]));}
    else if(i.type==='zone')grid.append(itemCard(i,()=>{changeZone(i.id);chooseTab('home');},zone===i.id?'Aquí':'Visitar',busy||zone===i.id));
    else {const k=i.type==='costume'?'outfit':'accessory',on=pet?.[k]===i.id;grid.append(itemCard(i,()=>dress(k,i.id),on?'Equipado':'Equipar',busy||!pet||on));}
   }
   if(!list.length&&!grid.children.length){result.append(el('p','Todavía no tenemos artículos aquí.','quiet'),button('Ir a la tienda',()=>{shopQuery='';filter=invFilter;shopFamily='';shopRoom='';visible=48;chooseTab('shop');},'primary'));return;}result.append(grid);if(list.length>invVisible)result.append(button('Ver más',()=>{invVisible+=30;paint();}));}paint();
 }
 function applyTint(color){const id=selection;if(!id||!objects[id])return;action(()=>runTransaction(db,async tx=>{const r=doc(db,'mundoObjetos',id);if(!(await tx.get(r)).exists())throw Error('El objeto está en el inventario.');tx.update(r,{color});}),'Color guardado',()=>{selection='';tab='home';});}
 function showWardrobe(body){
  const accessory=wearType==='accessory',key=accessory?'accessory':'outfit';
  const controls=chips([['costume','Disfraces'],['accessory','Accesorios']],wearType,id=>{wearType=id;wearFamily='';draw();});
  const mine=button('En el clóset',()=>{wearOwned=!wearOwned;draw();},'secondary wearOwned');
  mine.setAttribute('aria-pressed',String(wearOwned));controls.append(mine);body.append(controls);
  if(accessory)body.append(chips([['','Todos'],...Object.entries(accessoryNames)],wearFamily,id=>{wearFamily=id;draw();}));
  const preview=i=>accessory?catArt(byId[pet?.outfit],i):catArt(i,byId[pet?.accessory]);
  const grid=el('div',null,'worldShop wardrobeGrid');
  const items=shopOrder.filter(i=>i.type===wearType&&(!wearFamily||i.shape===wearFamily)&&(!wearOwned||owned(w,i.id)));
  if(!wearFamily||pet?.[key]){
   const basic=el('article',null,'worldItem'),pic=el('div',null,'worldItemArt'),remove=button(pet?.[key]?'Quitar':'Puesto',()=>dress(key,''),'primary');
   remove.disabled=busy||!pet?.[key];pic.innerHTML=preview(null);basic.append(pic,el('strong',accessory?'Sin accesorio':'Sin disfraz'),remove);grid.append(basic);
  }
  for(const i of items){
   const got=owned(w,i.id),equipped=pet?.[key]===i.id;
   const card=itemCard(i,()=>got?dress(key,i.id):buy(i),equipped?'Puesto':got?'Usar':w.balance<i.price?'Ahorrar':'Comprar',busy||!pet||equipped||(!got&&w.balance<i.price),preview(i));
   if(equipped)card.classList.add('wearActive');grid.append(card);
  }
  if(!items.length)body.append(el('p','Aún no tenemos prendas de este tipo.','quiet'),button('Ver todas',()=>{wearOwned=false;draw();}));
  body.append(grid);
 }
 async function resetTestWorld(){
  if(name!=='Marcos'||!resetAvailable||busy)return;
  if(!confirm('Este reinicio borra el dinero, niveles, compras, muebles, ropa, despensa y logros de nuestro mundo PARA LOS DOS. Todos los minijuegos y los dos juegos de pareja empiezan desde el principio. No borra recuerdos, citas, dibujos ni el diario de preguntas. Cierra la app en los demás dispositivos antes de continuar. ¿Continuar?'))return;
  if(prompt('Escribe REINICIAR MUNDO para confirmar.','')!=='REINICIAR MUNDO')return;
  resetting=true;
  const ok=await action(async()=>{
   const [obj,hab]=await Promise.all([getDocsFromServer(collection(db,'mundoObjetos')),getDocsFromServer(collection(db,'mundoHabitaciones'))]);
   if(obj.size+hab.size>450)throw Error('Hay demasiados objetos para un reinicio único. Usa la consola de Firebase.');
   const batch=writeBatch(db);batch.set(doc(db,'mundo','reinicio'),{at:stamp()});
   for(const d of [...obj.docs,...hab.docs])batch.delete(d.ref);
   batch.delete(wallet);batch.delete(petRef);batch.delete(careRef(db));batch.delete(lifeRef(db));for(const n of ['Marcos','Fany']){batch.delete(doc(db,'mundoDetalles',n));batch.delete(doc(db,'mundoCoop',n));}
   for(const type of ['probable','prefieres'])batch.delete(doc(db,'juegos',type));
   await batch.commit();
  },'Mundo reiniciado',()=>{resetAvailable=false;});
  resetting=false;if(ok)globalThis.location.reload();
 }
 function showMoney(body){body.classList.add('worldSettingsBody');const row=el('div',null,'worldCoinPicker');for(const key of ['gold','pink','green']){const b=button(null,()=>{coin=key;try{localStorage.setItem('pollitos.world.coin.'+name,key);}catch{}draw();});b.innerHTML=coinArt(key);b.title=key==='gold'?'Dorada':key==='pink'?'Rosa':'Verde';b.setAttribute('aria-label',b.title);b.setAttribute('aria-pressed',String(coin===key));row.append(b);}const controls=el('div',null,'worldSettingsControls');body.append(el('h3','Color de las monedas'),row,controls);controls.append(button('Nombre · '+(careState?.petName||'Nuestra mascota'),renamePet),button(sound?'Sonido: activado':'Sonido: apagado',()=>{sound=!sound;try{localStorage.setItem('pollitos.world.sound.'+name,sound?'on':'off');}catch{}draw();}),button('Ver premios',()=>chooseTab('earn'),'primary'));if(name==='Marcos'&&resetAvailable){const details=el('details',null,'worldReset');details.append(el('summary','Herramientas de prueba'),el('p','Reinicio único, irreversible. Solo nuestro mundo.'),button('Reiniciar progreso de prueba',resetTestWorld,'secondary'));body.append(details);}}
 function readyCount(){
  if(!w)return 0;
  return Number(cooldown(w.lastDaily,20))+Number(cooldown(w.eventAt,168)&&w.games-(w.eventGames||0)>=8&&w.careCount-(w.eventCare||0)>=8)
   +Object.keys(activities).filter(k=>activityState(w,rewardInfo[k],activities[k][2]).state==='ready').length
   +awards.filter(a=>!w.claimed.includes(a[0])&&(a[3]==='owned'?w.owned.length:w[a[3]])>=a[2]).length;
 }
 function rewardCard(title,amount,state,icon){
  const card=el('article',null,'rewardCard');card.dataset.state=state;
  const header=el('div',null,'rewardHeader'),pic=el('span',null,'rewardIcon');pic.innerHTML=uiIcon(icon);header.append(pic,el('strong',title),iconMoney(amount));card.append(header);return card;
 }
 function rewardLine(card,label,count,total){
  const row=el('div',null,'rewardLine');row.append(el('span',label),el('b',Math.min(count,total)+'/'+total));card.append(row,progressBar(label,count,total));
 }
 function rewardCountdown(card,stamp,hours){
  const ms=rewardTime(stamp,hours);if(!ms)return;
  const row=el('div',null,'rewardLine');row.append(el('span','Disponible en'));const time=el('b',remaining(ms),'rewardTime');time.dataset.rewardUntil=String(stamp.toMillis()+hours*3600000);row.append(time);
  const bar=progressBar('Tiempo de espera',hours*3600000-ms,hours*3600000,'rewardClockBar');bar.dataset.rewardClock=String(stamp.toMillis()+hours*3600000);bar.dataset.duration=String(hours*3600000);card.append(row,bar);
 }
 function rewardAction(card,state,label,fn){
  const b=button(label,fn,state==='ready'?'primary':'secondary');b.classList.add('rewardAction');b.disabled=busy||state!=='ready';card.append(b);return b;
 }
 function showEarn(body){
  const count=readyCount(),summary=el('div',null,'rewardSummary');summary.append(el('strong',count?count+' para cobrar':'Sin premios disponibles'),el('span',count?'¡Vamos!':'Sigamos jugando','rewardPill'));body.append(summary);
  const awardReady=awards.filter(a=>!w.claimed.includes(a[0])&&(a[3]==='owned'?w.owned.length:w[a[3]])>=a[2]).length;body.append(chips([['all','Actividades'+(count-awardReady?' · '+(count-awardReady):'')],['awards','Logros'+(awardReady?' · '+awardReady:'')],['level','Nivel'],['badges','Medallas']],rewardTab,id=>{rewardTab=id;draw();const pane=root.querySelector('.worldSheetBody');if(pane)pane.scrollTop=0;}));
  if(rewardTab==='all'){
   const cards=el('div',null,'rewardList'),ms=rewardTime(w.lastDaily,20),dailyState=ms?'pending':'ready';
   const gift=rewardCard('Regalo',daily(w),dailyState,'gift');if(ms)rewardCountdown(gift,w.lastDaily,20);else rewardLine(gift,'Listo',1,1);rewardAction(gift,dailyState,ms?'En espera':'Cobrar',collectDaily);cards.append(gift);
   const g=Math.max(0,w.games-(w.eventGames||0)),c=Math.max(0,w.careCount-(w.eventCare||0)),wait=rewardTime(w.eventAt,168),weeklyState=g>=8&&c>=8&&!wait?'ready':'pending';
   const challenge=rewardCard(eventNames[currentMonth()-1],100,weeklyState,'gift');rewardLine(challenge,'Partidas',g,8);rewardLine(challenge,'Cuidados',c,8);if(wait)rewardCountdown(challenge,w.eventAt,168);rewardAction(challenge,weeklyState,weeklyState==='ready'?'Cobrar':wait?'En espera':'Meta pendiente',weekly);cards.append(challenge);
   for(const [key,title,section] of [['diario','Pregunta diaria','diario'],['probable','¿Quién es más probable?','pareja'],['prefieres','¿Qué prefieres?','pareja']]){
    const info=rewardInfo[key],v=activityState(w,info,activities[key][2]),card=rewardCard(title,activities[key][3],v.state,'gift');
    if(v.privateOther)rewardLine(card,'Tu respuesta',0,1);else if(v.state!=='loading'&&v.state!=='error')rewardLine(card,'Respuestas',v.count,2);
    else card.append(el('small',v.label,'rewardMuted'));
    const row=el('div',null,'rewardButtons'),b=button(v.state==='ready'?'Cobrar':v.state==='claimed'?'✓ Cobrado':v.label,()=>action(()=>claimWorldActivity(key,info?.control?.[key==='diario'?'turno':'ronda']),'¡Recompensa compartida!'),v.state==='ready'?'primary':'secondary');b.disabled=busy||v.state!=='ready';row.append(b);
    if(v.state!=='ready'&&v.state!=='claimed'){const go=button('Ir ↗',()=>{});go.dataset.go=section;if(section==='pareja')go.dataset.game=key;row.append(go);}card.append(row);cards.append(card);
   }
   // Ready cards first, without changing the reward amount or conditions.
   const sorted=Array.from(cards.children).sort((a,b)=>Number(b.dataset.state==='ready')-Number(a.dataset.state==='ready'));cards.replaceChildren(...sorted);body.append(cards);
   body.append(el('h3','Minijuegos','rewardSectionTitle'));const cycle=miniCycle(w);if(cycle.end){const cycleInfo=el('div',null,'rewardLine'),time=el('b',remaining(Math.max(0,cycle.end-Date.now())));time.dataset.rewardUntil=String(cycle.end);cycleInfo.append(el('span','Nuevo ciclo en'),time);body.append(cycleInfo);}
   const games=el('div',null,'rewardList');for(const [id,title] of [['memory','Memoria de frutas'],['harvest','Cosecha rápida'],['sequence','Secuencia de frutas'],['puzzle','Rompecabezas'],['math','Fruticuentas'],['colors','Ojo de gato'],...Object.entries(arcadeInfo).map(([id,v])=>[id,v[0]])]){
    const infinite=endlessIds.includes(id),n=nextMiniLevel(w,id),card=rewardCard(title,infinite?0:prizeFor(n,id),'pending','fun');if(infinite){const coin=card.querySelector('.worldCoin strong');if(coin)coin.textContent='∞';}card.append(el('small',infinite?'Puntuación libre':'Siguiente nivel: '+n,'rewardMuted'));const go=button('Jugar ↗',()=>{},'secondary');go.dataset.go='juegos';go.dataset.game=id;card.append(go);games.append(card);
   }body.append(games);
  }else if(rewardTab==='awards'){
   const list=el('div',null,'rewardList');const entries=awards.map(a=>{const n=a[3]==='owned'?w.owned.length:w[a[3]],done=w.claimed.includes(a[0]);return {a,n,done,state:done?'claimed':n>=a[2]?'ready':'pending'};});
   entries.sort((x,y)=>({ready:0,pending:1,claimed:2}[x.state]-{ready:0,pending:1,claimed:2}[y.state]));
   rewardLine(body,'Logros cobrados',w.claimed.length,awards.length);
   for(const {a,n,done,state} of entries){const card=rewardCard(a[1],a[4],state,a[3]==='games'?'fun':a[3]==='owned'?'shop':'food');rewardLine(card,'Progreso',n,a[2]);rewardAction(card,state,done?'✓ Cobrado':state==='ready'?'Cobrar':'Faltan '+Math.max(0,a[2]-n),()=>achieve(a));list.append(card);}body.append(list);
  }else if(rewardTab==='level'){
   const lv=levelFor(w),xp=xpFor(w),next=lv*lv*XP_STEP,base=(lv-1)*(lv-1)*XP_STEP;
   const card=el('article',null,'rewardCard rewardLevel');const pic=el('div',null,'rewardCat');pic.innerHTML=catArt(byId[pet?.outfit],byId[pet?.accessory]);card.append(pic,el('h3','Nivel '+lv+' · '+(lv>=15?'Adulto':lv>=5?'Joven':'Bebé')));rewardLine(card,'XP',xp-base,next-base);card.append(el('strong','Faltan '+(next-xp)+' XP para el nivel '+(lv+1)),el('small','Partida +5 XP · Cuidado +1 XP','rewardMuted'));body.append(card);
  }else{
   const collected=w.eventMonths||[];rewardLine(body,'Medallas',collected.length,12);const badges=el('div',null,'worldBadgeGrid');for(let i=0;i<12;i++){const earned=collected.includes(i+1),card=el('div',null,'worldBadge'+(earned?'':' worldBadgeLocked'));card.style.setProperty('--badge-color',eventColors[i]);const pic=el('span',eventIcons[i],'worldBadgeArt');card.append(pic,el('small',eventNames[i]),el('small',earned?'✓':'Pendiente'));card.setAttribute('aria-label',eventNames[i]+(earned?' conseguida':' bloqueada'));badges.append(card);}body.append(badges);
  }
 }
 function draw(){
  if(!valid()||dragging||foodDrag)return;
  const focused=root.querySelector('.worldSheetBody input[type=search]:focus');
  const scroll=root.querySelector('.worldSheetBody')?.scrollTop||0;for(const row of root.querySelectorAll('[data-chip-key]'))chipOffsets.set(row.dataset.chipKey,row.scrollLeft);const view=[tab,tab==='shop'?filter+':'+shopRoom+':'+shopFamily:tab==='decor'?invFilter:tab==='care'?careTab:tab==='wardrobe'?[wearType,wearFamily,wearOwned].join(':'):tab==='life'?lifeTab:rewardTab].join('|'),changedView=view!==lastView,changedZone=!!lastZone&&lastZone!==zone;
  root.replaceChildren();if(!loaded){root.append(el('p','Abriendo nuestro mundito…'),status);return;}
  if(!w){const start=el('div',null,'worldWelcome');start.innerHTML=catArt();start.append(el('h2','Nuestra primera casita'),button('Estrenar nuestro mundo · $0',create,'primary'),status);root.append(start);return;}
  const shell=el('div',null,'worldGame');showRoom(shell);shell.append(status);
  const nav=el('div',null,'worldBottomNav');nav.setAttribute('role','group');nav.setAttribute('aria-label','Nuestro mundo');for(const [id,icon,label] of [['home','home','Casa'],['care','food','Cuidar'],['decor','decor','Objetos'],['wardrobe','wardrobe','Ropa'],['shop','shop','Tienda'],['earn','gift','Premios'],['life','fun','Vida']]){const b=iconButton(icon,label,()=>chooseTab(id),'worldNavButton');b.setAttribute('aria-pressed',String(id===tab));if(id==='earn'&&readyCount()){const badge=el('span',String(readyCount()),'rewardNavBadge');b.append(badge);b.setAttribute('aria-label','Premios, '+readyCount()+' disponibles');}if(id==='decor'){b.setAttribute('aria-label','Objetos del inventario');}nav.append(b);}shell.append(nav);
  if(tab!=='home'&&!draft){const sheet=el('section',null,'worldSheet'+(lastSheet!==tab?' worldSheetOpening':''));const head=el('div',null,'worldSheetHead'),labels={care:'Cuidados',decor:'Inventario',wardrobe:'Ropa',shop:'Tienda',earn:'Premios',money:'Ajustes del mundo',zones:'Habitaciones',life:'Nuestra vida'};head.append(el('strong',labels[tab]),button('×',()=>chooseTab('home'),'worldClose'));head.lastChild.setAttribute('aria-label','Cerrar '+labels[tab]);sheet.append(head);const body=el('div',null,'worldSheetBody'+(changedView?' worldCategoryEnter':''));sheet.append(body);if(tab==='care')showCare(body);else if(tab==='decor')showDecor(body);else if(tab==='wardrobe')showWardrobe(body);else if(tab==='shop')showShop(body);else if(tab==='money')showMoney(body);else if(tab==='zones')showZones(body);else if(tab==='life')showLife(body);else showEarn(body);shell.append(sheet);}
  root.append(shell);lastSheet=tab;lastView=view;const sheetBody=root.querySelector('.worldSheetBody');if(sheetBody)sheetBody.scrollTop=changedView?0:scroll;
  if(focused&&!changedView){
   const input=sheetBody?.querySelector('input[type=search]');
   input?.focus({preventScroll:true});input?.setSelectionRange(focused.selectionStart,focused.selectionEnd);
  }
  for(const row of root.querySelectorAll('[data-chip-key]')){row.scrollLeft=chipOffsets.get(row.dataset.chipKey)||0;const selected=row.querySelector('[aria-pressed="true"]');if(selected){const bounds=row.getBoundingClientRect(),item=selected.getBoundingClientRect();if(item.left<bounds.left)row.scrollLeft-=bounds.left-item.left;else if(item.right>bounds.right)row.scrollLeft+=item.right-bounds.right;}}
  const scene=root.querySelector('.worldScene');if(changedZone&&scene)scene.classList.add('worldZoneEnter');lastZone=zone;
 }
 status.textContent=msg;
 for(const key of Object.keys(activities))stops.push(watchActivity(db,key,name,info=>{if(valid()){rewardInfo[key]=info;if(w&&!busy&&!draft&&['home','earn','money'].includes(tab))draw();}}));
 if(name==='Marcos')stops.push(onSnapshot(doc(db,'mundo','reinicio'),{includeMetadataChanges:true},snapshot=>{if(valid()&&fresh(snapshot)){resetAvailable=!snapshot.exists();if(tab==='money')draw();}},()=>{}));
 stops.push(onSnapshot(wallet,{includeMetadataChanges:true},s=>{if(!valid()||!fresh(s))return;loaded=true;w=s.data()||null;draw();ensurePet();initCare();if(w&&!Object.hasOwn(w,'lastMemory'))runTransaction(db,async tx=>{const o=(await tx.get(wallet)).data();if(o&&!Object.hasOwn(o,'lastMemory'))tx.update(wallet,{lastMemory:null,lastHarvest:null});}).catch(()=>{});},()=>{if(valid())root.replaceChildren(el('p','Publica las reglas actualizadas de Firebase para abrir Nuestro mundito.'));}));
 stops.push(onSnapshot(petRef,{includeMetadataChanges:true},s=>{if(!valid()||!fresh(s))return;petLoaded=true;pet=s.data()||null;draw();ensurePet();},()=>{if(valid()){petError=true;say('Faltan las reglas de la mascota en Firebase.');}}));
 stops.push(onSnapshot(careRef(db),{includeMetadataChanges:true},s=>{if(!valid()||!fresh(s))return;careLoaded=true;careState=s.data()||null;draw();initCare();},()=>{if(valid()){careFailed=true;say('Faltan las reglas de nuestra despensa en Firebase.');}}));
 for(const [n,assign] of [['mundoHabitaciones',v=>rooms=v],['mundoObjetos',v=>objects=v]])stops.push(onSnapshot(collection(db,n),{includeMetadataChanges:true},s=>{if(valid()&&fresh(s)){assign(Object.fromEntries(s.docs.map(d=>[d.id,d.data()])));draw();}},()=>{}));
 stops.push(onSnapshot(lifeRef(db),{includeMetadataChanges:true},s=>{if(valid()&&fresh(s)){lifeReady=true;life=s.data()||null;if(tab==='life')draw();}},()=>{if(valid()){lifeReady=true;say('Publica las reglas de actividades.');}}));
 for(const n of ['Marcos','Fany'])stops.push(onSnapshot(doc(db,'mundoDetalles',n),{includeMetadataChanges:true},s=>{if(valid()&&fresh(s)){notes[n]=s.data()||null;if(tab==='life'&&lifeTab==='duo')draw();}},()=>{}));
 for(const n of ['Marcos','Fany'])stops.push(onSnapshot(doc(db,'mundoCoop',n),{includeMetadataChanges:true},s=>{if(valid()&&fresh(s)){coop[n]=s.data()||null;if(tab==='life'&&lifeTab==='duo')draw();}},()=>{}));
 const walkTimer=setInterval(()=>{if(!valid()||document.hidden||!w||busy||draft||petMood||careState?.sleepAt||tab!=='home'||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return;const p=root.querySelector('.worldPet');if(!p)return;const targets=Object.entries(objects).filter(([id,pos])=>pos.zone===zone&&['sofa','armchair','rug','toy','tv','pillow'].includes(byId[id]?.shape));const spot=targets.length&&Math.random()<.6?targets[Math.floor(Math.random()*targets.length)][1]:{x:25+Math.random()*50,y:55+Math.random()*20};walkSpot={x:limit(spot.x,22,78),y:limit(spot.y-3,48,78)};p.classList.add('lifeWalking');p.style.left=walkSpot.x+'%';p.style.top=walkSpot.y+'%';setTimeout(()=>p.classList.remove('lifeWalking'),950);},6500);
 const timer=setInterval(()=>{if(valid()&&!document.hidden&&!busy&&!draft&&!['shop','decor','wardrobe'].includes(tab))draw();},30000);
 const rewardTimer=setInterval(()=>{if(!valid()||document.hidden||busy||draft)return;let expired=false;for(const t of root.querySelectorAll('[data-reward-until]')){const ms=Math.max(0,Number(t.dataset.rewardUntil)-Date.now());t.textContent=remaining(ms);if(!ms)expired=true;}for(const bar of root.querySelectorAll('[data-reward-clock]')){const total=Number(bar.dataset.duration),v=Math.max(0,Math.min(total,total-(Number(bar.dataset.rewardClock)-Date.now())));bar.firstElementChild.style.width=100*v/total+'%';bar.setAttribute('aria-valuenow',String(Math.round(v)));}if(expired)draw();},1000);
 draw();return ()=>{active=false;clearFoodDrag();if(audio)audio.close().catch(()=>{});clearInterval(timer);clearInterval(rewardTimer);clearInterval(walkTimer);clearTimeout(moodTimer);clearTimeout(toastTimer);stops.forEach(s=>s());};
}
