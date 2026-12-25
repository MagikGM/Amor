import {getAuth} from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js';
import {getFirestore,doc,onSnapshot,setDoc,deleteDoc,serverTimestamp} from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js';
const MOODS={
 happy:['😸','Feliz'],sad:['😿','Triste'],tired:['😴','Con sueño'],stress:['😾','Con estrés'],
 miss:['🥺','Te extraño'],mimos:['🫂','Quiero mimos'],love:['😻','Con mucho amor'],hungry:['🍪','Con hambre']
};
const LOVE={hug:['🫂','Abracito','un abracito'],kiss:['💋','Besito','un besito'],mimos:['💗','Mimitos','unos mimitos'],miss:['🥺','Te extraño','un «te extraño»']};
const dateFmt=new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Mexico_City',year:'numeric',month:'2-digit',day:'2-digit'});
const timeFmt=new Intl.DateTimeFormat('es-MX',{timeZone:'America/Mexico_City',hour:'numeric',minute:'2-digit'});
const day=ms=>dateFmt.format(new Date(ms));
const stamp=value=>value?.updated?.toMillis?.()||0;
function el(tag,text,cls){const x=document.createElement(tag);if(text!=null)x.textContent=text;if(cls)x.className=cls;return x;}
function action(label,cls,fn){const x=el('button',label,cls);x.type='button';x.addEventListener('click',e=>{e.stopPropagation();fn();});return x;}
function face(who, kind) {
  return window.createCatArt(who === 'Marcos' ? 'mood-marcos' : 'mood-fany', 'moodArt', kind);
}
export function openCoupleHome(root,name,notice){
  const db=getFirestore(),uid=getAuth().currentUser?.uid,other=name==='Marcos'?'Fany':'Marcos';
  const partner=name==='Marcos'?'pollita':'pollito',me=name==='Marcos'?'pollito':'pollita';
  const moods={},loves={},cards={},stops=[],ready=new Set();
  let active=true,busyMood=false,busyLove=false,lastDrawn={},lastIncoming='',burstTimer;
  const valid=()=>active&&getAuth().currentUser?.uid===uid;
  const ref=(collection,who)=>doc(db,collection,who);
  const status=el('p','','coupleStatus');status.setAttribute('role','status');
  const grid=el('div',null,'coupleGrid');
  root.replaceChildren(el('h2','¿Cómo estamos hoy?'),grid);
  function error(e){
    if(!valid())return;
    status.textContent=e.code==='permission-denied'?'Este rinconcito necesita las reglas nuevas de Firebase.':'No se pudo sincronizar. Comprueba tu conexión.';
  }
  function showMood(who){
    const card=cards[who],data=moods[who],ms=stamp(data),fresh=ms&&day(ms)===day(Date.now()),kind=fresh&&MOODS[data.kind]?data.kind:'';
    const loaded=ready.has('animos'+who);
    card.value.textContent=!loaded?'Cargando…':kind?MOODS[kind].join(' '):'Sin estado por hoy';
    card.time.textContent=kind?'Hoy · '+timeFmt.format(new Date(ms)):'';
    if(lastDrawn[who]!==kind){card.art.replaceChildren(face(who,kind));lastDrawn[who]=kind;}
    if(who===name){
      for(const [id,b] of Object.entries(card.buttons)){b.disabled=busyMood||!loaded;b.setAttribute('aria-pressed',String(id===kind));}
      card.clear.hidden=!kind;card.clear.disabled=busyMood||!loaded;
    }
  }
  async function changeMood(kind){
    if(!valid()||busyMood||!ready.has('animos'+name))return;
    busyMood=true;showMood(name);
    try{
      if(kind)await setDoc(ref('animos',name),{kind,updated:serverTimestamp()});
      else await deleteDoc(ref('animos',name));
      if(valid()){root.querySelector('.moodDetails').open=false;status.textContent=kind?'Tu estado quedó guardado.':'Ya no compartes un estado por hoy.';}
    }catch(e){error(e);}finally{busyMood=false;if(valid())showMood(name);}
  }
  for(const who of [other,name]){
    const article=el('article',null,'moodCard '+(who==='Marcos'?'marcos':'fany'));
    const top=el('div',null,'moodTop'),art=el('div'),texts=el('div');
    const value=el('div','Cargando…','moodValue'),time=el('div','','moodTime');
    texts.append(el('div',who===name?'Tú · '+me:'Tu '+partner+' · '+who,'moodName'),value,time);top.append(art,texts);article.append(top);grid.append(article);
    const card=cards[who]={art,value,time,buttons:{}};
    if(who===name){
      const choices=el('div',null,'moodPicker');
      for(const [id,[emoji,label]] of Object.entries(MOODS)){
        const b=action(null,'moodChoice',()=>changeMood(id));b.append(el('span',emoji),el('strong',label));b.setAttribute('aria-pressed','false');card.buttons[id]=b;choices.append(b);
      }
      card.clear=action('Dejar de compartir mi estado','moodClear',()=>changeMood(null));
      const picker=el('details',null,'moodDetails');
      picker.append(el('summary','Mi estado'),choices,card.clear);article.append(picker);
    }
    showMood(who);
  }
  const affection=el('div',null,'affectionArea'),buttons=el('div',null,'affectionButtons'),burst=el('div',null,'loveBurst');
  burst.setAttribute('aria-hidden','true');
  const received=el('p','Buscando nuestros mimitos…','affectionMessage');received.setAttribute('aria-live','polite');
  const sent=el('p','','affectionStatus');sent.setAttribute('role','status');
  const sendButtons=[];
  function animate(emoji){
    if(!valid()||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
    clearTimeout(burstTimer);burst.replaceChildren();
    for(let i=0;i<9;i++){const x=el('span',emoji);x.style.setProperty('--x',(7+i*10)+'%');x.style.setProperty('--delay',((i%3)*90)+'ms');burst.append(x);}
    burstTimer=setTimeout(()=>burst.replaceChildren(),1400);
  }
  function displayLove(){
    const own=stamp(loves[name]),remaining=Math.max(0,Math.ceil((own+60000-Date.now())/1000));
    for(const b of sendButtons)b.disabled=busyLove||!ready.has('carinos'+name)||remaining>0;
    sent.textContent=remaining?'Mimo enviado. Puedes enviar otro en '+remaining+' s.':'Elige un mimo para tu '+partner+'.';
    const incoming=loves[other],ms=stamp(incoming),kind=incoming?.kind;
    if(!ready.has('carinos'+other)){received.textContent='Buscando nuestros mimitos…';return;}
    if(!ms||Date.now()-ms>=86400000||!LOVE[kind]){received.textContent='Aquí aparecerá el último mimo de tu '+partner+'.';return;}
    received.textContent=LOVE[kind][0]+' Tu '+partner+' te mandó '+LOVE[kind][2]+' · '+timeFmt.format(new Date(ms))+(day(ms)===day(Date.now())?'':' de ayer')+'.';
    const key=String(ms);
    if(lastIncoming!==key){
      lastIncoming=key;
      try{const storageKey='pollitos.mimo.seen.'+name;if(localStorage.getItem(storageKey)===key)return;localStorage.setItem(storageKey,key);}catch{}
      animate(LOVE[kind][0]);
    }
  }
  async function send(kind){
    if(!valid()||busyLove||!ready.has('carinos'+name)||Date.now()-stamp(loves[name])<60000)return;
    busyLove=true;displayLove();
    try{await setDoc(ref('carinos',name),{kind,updated:serverTimestamp()});if(valid()){animate(LOVE[kind][0]);notice('Le mandaste '+LOVE[kind][2]+' a tu '+partner+'.');}}
    catch(e){if(valid()&&e.code==='permission-denied')notice('No se pudo enviar. Revisa las reglas o espera un minuto entre mimos.');else error(e);}
    finally{busyLove=false;if(valid())displayLove();}
  }
  for(const [id,[emoji,label]] of Object.entries(LOVE)){
    const b=action(null,'affectionButton',()=>send(id));b.append(el('span',emoji),el('strong',label));sendButtons.push(b);buttons.append(b);
  }
  const sendPanel=el('details',null,'mimoDetails');
  sendPanel.append(el('summary','Mandar un mimo ♡'),buttons,sent);
  affection.append(received,sendPanel,burst);root.append(affection,status);displayLove();
  for(const collection of ['animos','carinos'])for(const who of [name,other]){
    stops.push(onSnapshot(ref(collection,who),{includeMetadataChanges:true},snap=>{
      if(!valid()||snap.metadata.fromCache||snap.metadata.hasPendingWrites)return;
      ready.add(collection+who);
      if(collection==='animos'){moods[who]=snap.data()||null;showMood(who);}
      else{loves[who]=snap.data()||null;displayLove();}
    },error));
  }
  const timer=setInterval(()=>{if(valid()&&!document.hidden){showMood(name);showMood(other);displayLove();}},1000);
  return ()=>{active=false;clearInterval(timer);clearTimeout(burstTimer);for(const stop of stops)stop();};
}
