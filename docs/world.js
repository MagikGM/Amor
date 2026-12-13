import {getAuth} from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js';
import {getFirestore,doc,collection,onSnapshot,runTransaction,serverTimestamp,setDoc,deleteDoc} from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js';
import {catalog,byId,home,awards} from './world-catalog.js';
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
const miniRewards={memory:['lastMemory',220],harvest:['lastHarvest',180]};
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
const ink='#554245';
function art(shape,color='#e5c5a9'){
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
 swatch:'<rect x="10" y="10" width="60" height="60" rx="14" fill="'+c+'"/><path d="M20 22H38" fill="none" stroke="#fff" opacity=".65"/>'
 };
 return '<svg viewBox="0 0 80 80" aria-hidden="true"><g stroke="'+ink+'" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">'+(shapes[shape]||shapes.swatch)+'</g></svg>';
}
const pet='<svg viewBox="0 0 100 100" role="img" aria-label="Pollito mascota"><g stroke="#654c3b" stroke-width="2.8" stroke-linejoin="round"><ellipse cx="50" cy="86" rx="32" ry="7" fill="#806c50" opacity=".15" stroke="none"/><path d="M37 77l-7 10m33-10 7 10" stroke="#bc7842" stroke-width="5" stroke-linecap="round"/><ellipse cx="50" cy="58" rx="29" ry="25" fill="#f9d978"/><circle cx="50" cy="36" r="26" fill="#ffe595"/><path d="M43 12Q41 0 50 9Q57 0 58 13" fill="#ffe595"/><path d="M23 55Q7 49 14 66Q19 75 29 66M76 55Q92 49 85 66Q80 75 71 66" fill="#f4ca64"/><circle cx="40" cy="34" r="2.8" fill="#604b3d"/><circle cx="60" cy="34" r="2.8" fill="#604b3d"/><path d="M43 43 50 39 57 43 50 49Z" fill="#efa76b"/><path d="M30 42h5m30 0h5" stroke="#e9959e" stroke-width="4" stroke-linecap="round"/></g></svg>';
export function openWorld(root,name){
 const db=getFirestore(),uid=getAuth().currentUser?.uid,wallet=ref(db);
 let active=true,w=null,rooms={},objects={},tab='home',zone='casa',selected='',filter='all',busy=false,msg='',loaded=false;
 const valid=()=>active&&getAuth().currentUser?.uid===uid;
 const stops=[];
 const status=el('p','','worldStatus');status.setAttribute('role','status');
 function say(s){msg=s;status.textContent=s;}
 async function action(fn,success){if(!valid()||busy)return;busy=true;say('Guardando…');draw();try{await fn();if(valid())say(success);}catch(e){if(valid())say(e.code==='permission-denied'?'Acceso denegado. Revisa las reglas de Firebase o si la recompensa ya cambió.':e.message||'No se pudo guardar.');}finally{busy=false;draw();}}
 function transact(fn){return runTransaction(db,async tx=>{const snap=await tx.get(wallet);if(!snap.exists())throw Error('Primero estrenen su mundo.');const old=snap.data();tx.update(wallet,fn(old));});}
 function create(){action(()=>runTransaction(db,async tx=>{if(!(await tx.get(wallet)).exists())tx.set(wallet,initial());}),'¡Bienvenidos a su mundito!');}
 function buy(i){if(!confirm('¿Comprar '+i.name+' por '+money(i.price)+' de su dinero virtual?'))return;action(()=>transact(o=>{if(owned(o,i.id))throw Error('Ya lo tienen.');if(o.balance<i.price)throw Error('Todavía no tienen suficiente dinero.');return {balance:o.balance-i.price,owned:[...o.owned,i.id],lastItem:i.id};}),'¡Compra realizada!');}
 function collectDaily(){action(()=>transact(o=>{if(!cooldown(o.lastDaily,20))throw Error('El siguiente regalo aún no está disponible.');return {balance:o.balance+daily(o),lastDaily:stamp()};}),'¡Regalito cobrado!');}
 function care(kind){action(()=>transact(o=>{if(!cooldown(o.lastCare,4))throw Error('El pollito ya recibió sus cuidados.');return {balance:o.balance+75,lastCare:stamp(),careCount:o.careCount+1,careKind:kind};}),'¡Su pollito está contento! +$75');}
 function achieve(a){action(()=>transact(o=>{if(o.claimed.includes(a[0])||(a[3]==='owned'?o.owned.length:o[a[3]])<a[2])throw Error('Ese logro aún no está disponible.');return {balance:o.balance+a[4],claimed:[...o.claimed,a[0]],lastAward:a[0]};}),'¡Logro cobrado! '+money(a[4]));}
 function setStyle(kind,id){action(()=>runTransaction(db,async tx=>{const r=doc(db,'mundoHabitaciones',zone),s=await tx.get(r);tx.set(r,{wall:'',floor:'',roof:'',...(s.data()||{}),[kind]:id});}),'Decoración guardada.');}
 function position(id,x,y){const z=zone;action(()=>runTransaction(db,async tx=>{const r=doc(db,'mundoObjetos',id),prev=(await tx.get(r)).data();tx.set(r,{zone:z,x:Math.max(8,Math.min(92,Math.round(x))),y:Math.max(18,Math.min(86,Math.round(y))),color:prev?.color||''});}),'Objeto colocado.');}
 function chooseColor(id,color){if(!objects[id])return;action(()=>runTransaction(db,async tx=>{const r=doc(db,'mundoObjetos',id),p=(await tx.get(r)).data();if(!p)throw Error('El objeto ya se guardó.');tx.update(r,{color});}),'Color actualizado.');}
 function select(tabName){tab=tabName;selected='';say('');draw();}
 function selectField(label,options,current,change){const l=el('label',label),s=el('select');for(const [id,name] of options){const o=el('option',name);o.value=id;s.append(o);}s.value=current||'';s.disabled=busy;s.onchange=()=>change(s.value);l.append(s);return l;}
 function showRoom(body){
  const available=[home,...w.owned.map(id=>byId[id]).filter(i=>i?.type==='zone')];
  const zones=el('div',null,'worldZones');for(const z of available){const b=button(z.name,()=>{zone=z.id;selected='';draw();});b.setAttribute('aria-pressed',String(z.id===zone));zones.append(b);}body.append(zones);
  const room=rooms[zone]||{},z=byId[zone]||home;
  const scene=el('div',null,'worldScene');scene.setAttribute('aria-label','Zona '+z.name);
  scene.style.setProperty('--wall',byId[room.wall]?.color||z.color);scene.style.setProperty('--floor',byId[room.floor]?.color||(z.shape==='yard'?'#abc68d':'#d8b89c'));scene.style.setProperty('--roof',byId[room.roof]?.color||'#f7e7ce');
  if(z.shape==='yard')scene.classList.add('worldOutdoor');
  const roof=el('div',null,'worldRoof'),floor=el('div',null,'worldFloor');scene.append(roof,floor);
  const p=el('div',null,'worldPet');p.innerHTML=pet;scene.append(p);
  for(const [id,pos] of Object.entries(objects)){if(pos.zone!==zone||!byId[id])continue;const item=byId[id],b=button(null,e=>{e?.stopPropagation?.();selected=id;draw();},'worldProp');b.setAttribute('aria-label',item.name);b.title=item.name;b.innerHTML=art(item.shape,byId[pos.color]?.color||item.color);b.style.left=pos.x+'%';b.style.top=pos.y+'%';b.style.zIndex=String(2+pos.y);if(item.type==='luxury')b.classList.add('worldMagic');if(id==='aurora')b.classList.add('worldAurora');if(id===selected)b.classList.add('worldSelected');b.onclick=e=>{e.stopPropagation();selected=id;draw();};b.onpointerdown=e=>{if(busy||e.button!==0)return;const startX=e.clientX,startY=e.clientY;let moved=false;try{b.setPointerCapture(e.pointerId);}catch{};const locate=ev=>{const r=scene.getBoundingClientRect();return [Math.max(8,Math.min(92,100*(ev.clientX-r.left)/r.width)),Math.max(18,Math.min(86,100*(ev.clientY-r.top)/r.height))];};b.onpointermove=ev=>{if(!moved&&Math.hypot(ev.clientX-startX,ev.clientY-startY)<6)return;moved=true;const [x,y]=locate(ev);b.style.left=x+'%';b.style.top=y+'%';};b.onpointerup=ev=>{b.onpointermove=b.onpointerup=b.onpointercancel=null;if(moved){const [x,y]=locate(ev);selected=id;b.onclick=event=>event.stopPropagation();position(id,x,y);}};b.onpointercancel=()=>{b.onpointermove=b.onpointerup=b.onpointercancel=null;draw();};};scene.append(b);}
  scene.onclick=e=>{if(!selected||busy)return;const r=scene.getBoundingClientRect();position(selected,100*(e.clientX-r.left)/r.width,100*(e.clientY-r.top)/r.height);};
  body.append(scene,el('p',selected?'Toca un espacio libre para mover '+byId[selected].name+'.':'Arrastra un objeto colocado o selecciona uno del inventario y toca dónde ponerlo.','quiet'));
  if(Object.entries(objects).some(([id,pos])=>id==='aurora'&&pos.zone===zone)){const glow=el('div',null,'worldAuroraSky');scene.prepend(glow);}
  const careBox=el('article',null,'panel worldCare');careBox.append(el('h3','Su pollito compartido'),el('p',cooldown(w.lastCare,4)?'¡Está listo para pasar un ratito con ustedes!':'Está feliz después de recibir sus cuidados. No pasa nada si tardan en volver.','quiet'));
  const careRow=el('div',null,'group');for(const [id,label] of [['comer','Alimentar'],['jugar','Jugar'],['mimos','Dar mimos'],['descansar','Descansar']]){const b=button(label,()=>care(id));b.disabled=busy||!cooldown(w.lastCare,4);careRow.append(b);}careBox.append(careRow,el('small','+$75 compartidos por cuidado, cada 4 horas.'));body.append(careBox);
  const edit=el('article',null,'panel');edit.append(el('h3','Personalizar '+z.name));for(const [type,label] of [['wall','Paredes'],['floor','Suelo'],['roof','Techo']])edit.append(selectField(label,[['','Original'],...w.owned.map(id=>byId[id]).filter(i=>i?.type===type).map(i=>[i.id,i.name])],room[type],id=>setStyle(type,id)));
  const inv=w.owned.map(id=>byId[id]).filter(i=>i&&['object','luxury'].includes(i.type));edit.append(selectField('Inventario · objeto a colocar',[['','Elige un objeto'],...inv.map(i=>[i.id,i.name+(objects[i.id]?' · '+(byId[objects[i.id].zone]?.name||'Casita'):' · guardado')])],selected,id=>{selected=id;draw();}));
  if(selected&&objects[selected]){edit.append(selectField('Cambiar color',[['','Original'],...w.owned.map(id=>byId[id]).filter(i=>i?.type==='color').map(i=>[i.id,i.name])],objects[selected].color,id=>chooseColor(selected,id)),button('Guardar objeto en inventario',()=>action(()=>deleteDoc(doc(db,'mundoObjetos',selected)),'Objeto guardado.')));}
  if(selected){const move=el('div',null,'group');for(const [dx,dy,label] of [[-8,0,'←'],[8,0,'→'],[0,-8,'↑'],[0,8,'↓']])move.append(button(label,()=>{const p=objects[selected]?.zone===zone?objects[selected]:{x:50,y:58};position(selected,p.x+dx,p.y+dy);}));move.append(button('Colocar al centro',()=>position(selected,50,58)));edit.append(move);}
  body.append(edit);
 }
 function showShop(body){
  const categories=[['all','Todo'],['zone','Zonas'],['object','Muebles y objetos'],['wall','Paredes'],['floor','Suelos'],['roof','Techos'],['color','Colores'],['luxury','Exclusivos']];
  body.append(selectField('Explorar tienda',categories,filter,id=>{filter=id;draw();}));
  const grid=el('div',null,'worldShop');for(const row of catalog.slice().sort((a,b)=>a[2]-b[2])){const i=byId[row[0]];if(filter!=='all'&&i.type!==filter)continue;
   const card=el('article',null,'worldItem'),pic=el('div',null,'worldItemArt');pic.innerHTML=art(i.shape,i.color);card.append(pic,el('strong',i.name),el('b',money(i.price)));
   if(i.id==='arbol'||i.id==='aurora')card.append(el('small',i.id==='arbol'?'Brilla y añade $200 al regalo diario.':'Auroras animadas y +$1,200 al regalo diario.'));
   const purchased=owned(w,i.id),b=button(purchased?'Comprado':w.balance<i.price?'Ahorrar para comprar':'Comprar',()=>buy(i),purchased?'secondary':'primary');b.disabled=busy||purchased||w.balance<i.price;card.append(b);grid.append(card);}
  body.append(grid);
 }
 function showEarn(body){
  const tasks=el('article',null,'panel');tasks.append(el('h3','Maneras de ganar dinero'),el('p','El dinero es ficticio y compartido. No hay pagos reales ni pérdida de dinero por ausentarse.','quiet'));
  const d=button('Cobrar regalo · '+money(daily(w)),collectDaily,'primary');d.disabled=busy||!cooldown(w.lastDaily,20);tasks.append(d,el('p','Regalo disponible cada 20 horas. Los objetos exclusivos aumentan su importe.','quiet'));
  for(const [key,label,section] of [['diario','Pregunta diaria','diario'],['probable','¿Quién es más probable?','juegos'],['prefieres','¿Qué prefieres?','juegos']]){const row=el('div',null,'worldTask');row.append(el('span',label+' · '+money(activities[key][3])));const b=button('Cobrar',()=>action(()=>claimWorldActivity(key),'¡Recompensa compartida!'));b.disabled=busy;const go=el('button','Ir ↗','secondary');go.type='button';go.dataset.go=section;row.append(b,go);tasks.append(row);}
  tasks.append(el('p','Las recompensas se cobran al avanzar a la siguiente ronda o pregunta; también pueden cobrarlas aquí. Solo se pagan una vez entre ambos.','quiet'));body.append(tasks);
  const mini=el('article',null,'panel');mini.append(el('h3','Minijuegos individuales'),el('p','Jueguen cuando quieran: el premio de cada minijuego se puede cobrar una vez cada 30 minutos entre los dos.','quiet'));for(const [id,title,field,price] of [['memory','Memoria de frutas','lastMemory',220],['harvest','Cosecha rápida','lastHarvest',180]]){const row=el('div',null,'worldTask');row.append(el('span',title+' · '+money(price)+(cooldown(w[field],.5)?' disponible':' en descanso')));const go=el('button','Jugar ↗','secondary');go.type='button';go.dataset.go='juegos';go.dataset.game=id;row.append(go);mini.append(row);}body.append(mini);
  const aBox=el('article',null,'panel');aBox.append(el('h3','Misiones y logros iniciales'));for(const a of awards){const count=a[3]==='owned'?w.owned.length:w[a[3]],done=w.claimed.includes(a[0]);const row=el('div',null,'worldTask');const txt=el('div');txt.append(el('strong',a[1]),el('small',Math.min(count,a[2])+'/'+a[2]+' · '+money(a[4])));const b=button(done?'Cobrado':'Cobrar',()=>achieve(a));b.disabled=busy||done||count<a[2];row.append(txt,b);aBox.append(row);}body.append(aBox);
 }
 function draw(){if(!valid())return;root.replaceChildren();if(!loaded){root.append(el('p','Conectando con su mundito…'),status);return;}if(!w){root.append(el('h2','Su primera casita'),el('p','Comiencen con $100 compartidos y una casita gratis. Todo lo que compren será de los dos.'),button('Estrenar nuestro mundo',create,'primary'),status);return;}
  const header=el('div',null,'worldWallet');header.append(el('span','Dinero virtual de los dos'),el('strong',money(w.balance)),el('small','52 compras iniciales · de $1 a $1,000,000'));root.append(header);
  const tabs=el('div',null,'worldTabs');for(const [id,label] of [['home','Nuestro hogar'],['shop','Tienda'],['earn','Ganar dinero']]){const b=button(label,()=>select(id));b.setAttribute('aria-pressed',String(id===tab));tabs.append(b);}root.append(tabs,status);
  const body=el('div');root.append(body);if(tab==='home')showRoom(body);else if(tab==='shop')showShop(body);else showEarn(body);
 }
 status.textContent=msg;
 stops.push(onSnapshot(wallet,{includeMetadataChanges:true},s=>{if(!valid()||!fresh(s))return;loaded=true;w=s.data()||null;draw();if(w&&!Object.hasOwn(w,'lastMemory'))runTransaction(db,async tx=>{const old=(await tx.get(wallet)).data();if(old&&!Object.hasOwn(old,'lastMemory'))tx.update(wallet,{lastMemory:null,lastHarvest:null});}).catch(()=>{});},e=>{if(valid()){root.replaceChildren(el('p','Publica las nuevas reglas de Firebase para abrir Nuestro mundito.'));}}));
 for(const [name,assign] of [['mundoHabitaciones',v=>rooms=v],['mundoObjetos',v=>objects=v]])stops.push(onSnapshot(collection(db,name),{includeMetadataChanges:true},s=>{if(valid()&&fresh(s)){assign(Object.fromEntries(s.docs.map(d=>[d.id,d.data()])));draw();}},()=>{}));
 const timer=setInterval(()=>{if(valid()&&!busy&&tab==='earn')draw();},30000);
 draw();return ()=>{active=false;clearInterval(timer);stops.forEach(s=>s());};
}
