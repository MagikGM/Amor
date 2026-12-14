import {
  getFirestore, collection, doc, getDocFromServer, getDocsFromServer, query,
  orderBy, limit, startAfter, serverTimestamp, writeBatch, onSnapshot
} from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js';

import { questions } from './preguntas.mjs?v=3.3.2';
import {progressBar} from './reward-ui.js?v=2.9.1';
const mexicoDate = new Intl.DateTimeFormat('sv-SE', {timeZone:'America/Mexico_City'});
const labelDate = new Intl.DateTimeFormat('es-MX', {timeZone:'UTC',day:'numeric',month:'long',year:'numeric'});
const formatDay = day => labelDate.format(new Date(day+'T12:00:00Z'));
function element(tag, text, className) {
  const node=document.createElement(tag);
  if(text!=null) node.textContent=text;
  if(className) node.className=className;
  return node;
}
function button(text, action, style='secondary') {
  const b=element('button',text,style);
  b.type='button'; b.onclick=action;
  return b;
}
function message(error) {
  return error.code==='permission-denied'
    ? 'Firebase rechazó la operación. Revisa si tu sobre ya está guardado y si las reglas están publicadas.'
    : 'No se pudo conectar con el diario. Comprueba tu conexión y vuelve a intentar.';
}

export function openDiary(root, name) {
  const db=getFirestore(), bank=collection(db,'turnos'), control=doc(db,'estado','diario');
  const other=name==='Marcos'?'Fany':'Marcos';
  let active=true, version=0, stops=[], last=null, shownDay=null, currentDay=mexicoDate.format(new Date());
  let generation=0, busy=false, current=null, advancing=false, lastCheck='',retryAt=0,controlLoaded=false;
  const drafts=new Map(), known=new Map();
  const isToday=(data)=>!!data?.abierta&&mexicoDate.format(data.abierta.toDate())===mexicoDate.format(new Date());
  const panel=element('article',null,'panel soft'), archive=element('div',null,'panel');
  const dayList=element('div',null,'group');
  const more=button('Ver más días',()=>loadPage(false));
  archive.append(element('h3','Días del diario'),dayList,more);
  archive.hidden=true;
  const legacy=element('details');
  const legacyDate=element('input');legacyDate.type='date';legacyDate.value=currentDay;
  const legacyLabel=element('label','Fecha de la prueba');legacyLabel.append(legacyDate);
  const legacyResult=element('div');
  legacy.append(element('summary','Sobres de la versión anterior'),legacyLabel,button('Consultar',async()=>{
    const date=legacyDate.value;if(!date)return;
    legacyResult.textContent='Buscando…';
    try{
      const old=doc(db,'preguntas',date), q=await getDocFromServer(old);
      const own=await getDocFromServer(doc(old,'sobres',name));
      if(!active || date!==legacyDate.value)return;
      legacyResult.replaceChildren(element('h3',q.data().pregunta));
      if(own.exists()){
        legacyResult.append(element('strong',name),element('p',own.data().respuesta??'Prefiero pasar esta pregunta.','entry'));
        const partner=await getDocFromServer(doc(old,'sobres',other));
        if(active && date===legacyDate.value && partner.exists())legacyResult.append(element('strong',other),element('p',partner.data().respuesta??'Prefiero pasar esta pregunta.','entry'));
      }else legacyResult.append(element('p','El otro sobre sigue cerrado.'));
    }catch{if(active)legacyResult.textContent='No se pudo abrir un recuerdo de esa fecha.';}
  }),legacyResult);
  legacy.hidden=true;
  root.replaceChildren(panel,archive,legacy);
  function closeCard(){
    version++;for(const stop of stops)stop();stops=[];
  }
  function catSticker(number){
    return window.createCatArt(number % 2 ? 'letter' : 'photo', 'cardCat');
  }
  function diaryHeading(cat,content){
    const row=element('div',null,'diaryHeading');
    row.append(cat,content);
    return row;
  }
  function select(day){
    closeCard(); shownDay=day.id;
    const selectedVersion=version, valid=()=>active && selectedVersion===version;
    const data=day.data();
    panel.className='panel questionCard'+(data.numero%2?'':' pale');
    const title=element('small','Pregunta '+data.numero+' · '+formatDay(mexicoDate.format(data.abierta.toDate())));
    const cat=catSticker(data.numero);
    const body=element('div');
    panel.replaceChildren(title,body);
    if(day.id===current?.turno&&isToday(data))open();else body.append(diaryHeading(cat,button('Abrir recuerdo ♡',open,'primary')));
    if(day.id!==current?.turno && known.has(current?.turno))body.append(button('Volver a la pregunta actual',()=>select(known.get(current.turno))));
    function open(){
      const question=element('h3',day.data().pregunta);
      const status=element('p','Abriendo los sobres…','quiet');
      const form=element('form'), label=element('label','Tu respuesta');
      const input=element('textarea');input.required=true;input.maxLength=1600;
      input.value=drafts.get(day.id)||'';
      input.oninput=()=>drafts.set(day.id,input.value);
      label.append(input);
      const submit=element('button','Cerrar mi sobre','primary');submit.type='submit';
      const skip=button('Prefiero pasarla',()=>{if(confirm('¿Guardar que prefieres pasar esta pregunta?'))send(null);});
      const actions=element('div',null,'group');actions.append(submit,skip);
      form.append(label,actions); form.hidden=true;
      const answers=element('div');
      body.replaceChildren(diaryHeading(cat,question),status,form,answers);
      const receipts=new Map(),rewardBox=element('div',null,'gameGoal');
      body.insertBefore(rewardBox,form);
      let update=0,sending=false,walletLoaded=false,wallet=null,rewardBusy=false,paidHere=false,rewardError='';
      function showReward(){
        if(!valid())return;rewardBox.replaceChildren();if(day.id!==current?.turno||!isToday(data))return;
        const n=Number(receipts.get(name)===true)+Number(receipts.get(other)===true),paid=paidHere||(walletLoaded&&wallet&&(wallet.lastDiary||0)>=data.numero);
        const header=element('div',null,'rewardLine');header.append(element('strong','Recompensa'),element('b','$25'));rewardBox.append(header,element('small',receipts.size<2?'Consultando…':'Sobres · '+n+'/2'),progressBar('Sobres entregados',n,2));
        const b=button(paid?'✓ Cobrado':!walletLoaded?'Consultando…':!wallet?'Abre nuestro mundo':n<2?'Faltan '+(2-n)+' sobres':'Cobrar $25',async()=>{
          if(rewardBusy||paid||n<2||!wallet)return;rewardBusy=true;rewardError='';showReward();
          try{const {claimWorldActivity}=await import('./world.js?v='+encodeURIComponent(document.querySelector('meta[name="pollitos-version"]')?.content||'dev'));await claimWorldActivity('diario',day.id);paidHere=true;}
          catch(e){rewardError=e.message||'No pudimos cobrar.';}finally{rewardBusy=false;showReward();}
        },paid||n<2?'secondary':'primary');b.disabled=rewardBusy||paid||!walletLoaded||!wallet||n<2||receipts.size<2;rewardBox.append(b);if(rewardError)rewardBox.append(element('small',rewardError,'quiet'));
      }
      stops.push(onSnapshot(doc(db,'mundo','cartera'),{includeMetadataChanges:true},s=>{if(valid()&&!s.metadata.fromCache&&!s.metadata.hasPendingWrites){walletLoaded=true;wallet=s.data()||null;showReward();}},()=>{if(valid()){walletLoaded=false;showReward();}}));showReward();
      const ref=(type,who)=>doc(day.ref,type,who);
      async function send(value){
        if(sending || !valid())return;
        if(day.id!==current?.turno||!isToday(data)){form.hidden=true;status.textContent='Esta pregunta ya cerró.';checkDay();return;}
        if(value!==null && !value.trim()){input.setCustomValidity('Escribe tu respuesta.');input.reportValidity();input.setCustomValidity('');return;}
        sending=true;submit.disabled=true;skip.disabled=true;
        try {
          const batch=writeBatch(db);
          batch.set(ref('sobres',name),{respuesta:value===null?null:value.trim()});
          batch.set(ref('entregas',name),{enviada:true,cuando:serverTimestamp()});
          await batch.commit();drafts.delete(day.id);
          if(valid())form.hidden=true;
        } catch(e){if(valid())status.textContent=message(e);}
        finally{sending=false;submit.disabled=false;skip.disabled=false;}
      }
      form.onsubmit=e=>{e.preventDefault();send(input.value);};
      async function refresh(){
        if(!valid() || receipts.size<2)return;
        const n=++update, mine=receipts.get(name), partner=receipts.get(other);
        const today=day.id===current?.turno&&isToday(data);
        form.hidden=mine||!today;
        if(!mine){status.textContent=today?(partner?'Hay un sobre de '+other+' esperándote.':'Podremos leer nuestras respuestas cuando los dos hayamos contestado.'):'Esta pregunta cerró sin tu respuesta.';answers.replaceChildren();return;}
        status.textContent=partner?(today?'Ya abrimos los dos sobres. Mañana habrá otra pregunta.':'Nuestros dos sobres.'):today?'Tu sobre está guardado. Falta el de '+other+'.':'Día cerrado. El otro sobre permanece privado.';
        const who=partner?[name,other]:[name];
        try {
          const docs=await Promise.all(who.map(w=>getDocFromServer(ref('sobres',w))));
          if(!valid() || n!==update)return;
          answers.replaceChildren();
          docs.forEach((s,i)=>{
            if(!s.exists())return;
            answers.append(element('strong',who[i]),element('p',s.data().respuesta??'Prefiero pasar esta pregunta.','entry'));
          });
        }catch(e){if(valid() && n===update)status.textContent=message(e);}
      }
      for(const who of [name,other]){
        stops.push(onSnapshot(ref('entregas',who),{includeMetadataChanges:true},s=>{
          if(!valid() || s.metadata.fromCache || s.metadata.hasPendingWrites)return;
          if(receipts.get(who)===s.exists())return;
          receipts.set(who,s.exists());showReward();refresh();
        },e=>{if(valid())status.textContent=message(e);}));
      }
    }
  }
  async function loadPage(reset){
    if(!reset && busy)return;
    const g=reset?++generation:generation;
    busy=true;more.disabled=true;
    if(reset){last=null;known.clear();dayList.replaceChildren();archive.hidden=true;}
    try {
      const parts=[orderBy('numero','desc')];
      if(last)parts.push(startAfter(last));
      const result=await getDocsFromServer(query(bank,...parts,limit(13)));
      if(!active || g!==generation)return;
      const page=result.docs.slice(0,12);
      for(const item of page){
        const row=item.data();
        if(typeof row.pregunta!=='string' || !row.abierta)continue;
        known.set(item.id,item);
        if(item.id===current?.turno)continue;
        const chip=button('Pregunta '+row.numero+' · '+formatDay(mexicoDate.format(row.abierta.toDate())),()=>select(item),'questionCard archiveCard'+(row.numero%2?'':' pale'));
        chip.append(catSticker(row.numero));dayList.append(chip);
      }
      if(page.length)last=page[page.length-1];
      more.hidden=result.docs.length<13;more.textContent='Ver más días';
      archive.hidden=known.size<2 && more.hidden;
      if(reset && known.size){
        const today=known.get(current?.turno);if(today)select(today);else select(known.values().next().value);
      }else if(reset){
        closeCard();shownDay=null;
        panel.replaceChildren(element('p','Aún no hay preguntas programadas para hoy.'),button('Actualizar',()=>loadPage(true)));
      }
    }catch(e){
      if(!active || g!==generation)return;
      if(reset){closeCard();panel.replaceChildren(element('p',message(e)),button('Volver a intentar',()=>loadPage(true)));}
      else more.textContent='Reintentar cargar días';
    }finally{if(active && g===generation){busy=false;more.disabled=false;}}
  }
  async function createTurn(first){
    if(advancing || !active)return;
    advancing=true;
    const previous=current;
    try{
      if(first){
        if(previous)return;
      } else {
        if(!previous || !previous.abierta || mexicoDate.format(previous.abierta.toDate())>=currentDay)return;
        // Solo un premio para la pregunta anterior si ambos respondieron; los días omitidos no generan turnos.
        const checks=await Promise.all(['Marcos','Fany'].map(w=>getDocFromServer(doc(bank,previous.turno,'entregas',w))));
        if(checks.every(s=>s.exists())){
          try{const {claimWorldActivity}=await import('./world.js?v='+encodeURIComponent(document.querySelector('meta[name="pollitos-version"]')?.content||'dev'));await claimWorldActivity('diario',previous.turno);}catch{}
        }
      }
      if(!active || current!==previous)return;
      const history=previous?.usadas??[];
      const used=new Set(history);
      let pool=questions.map((_,i)=>i).filter(i=>!used.has(i));
      let cycle=history;
      if(!pool.length){cycle=[];pool=questions.map((_,i)=>i).filter(i=>i!==history.at(-1));}
      const index=pool[Math.floor(Math.random()*pool.length)];
      const next=doc(bank), numero=(previous?.numero??0)+1, stamp=serverTimestamp();
      const batch=writeBatch(db);
      batch.set(next,{numero,pregunta:questions[index],abierta:stamp});
      batch.set(control,{numero,turno:next.id,usadas:[...cycle,index],abierta:stamp});
      await batch.commit();
    }catch(error){
      if(active){
        // Otra sesión puede haber creado ya el turno.
        try{
          const latest=await getDocFromServer(control);
          if(latest.exists() && latest.data().turno!==previous?.turno)return;
        }catch{}
        panel.replaceChildren(element('p',message(error),'error'),button('Reintentar',()=>{retryAt=0;lastCheck='';checkDay();}));
        retryAt=Date.now()+15000;lastCheck='';
      }
    }finally{advancing=false;}
  }
  function checkDay(){
    currentDay=mexicoDate.format(new Date());
    if(!controlLoaded||document.hidden||advancing||Date.now()<retryAt)return;
    if(!current){if(lastCheck!=='first'){lastCheck='first';createTurn(true);}return;}
    if(!current.abierta||isToday(current))return;
    const key=current.turno+'-'+currentDay;
    if(lastCheck===key)return;
    lastCheck=key;
    if(shownDay===current.turno){drafts.delete(shownDay);closeCard();panel.replaceChildren(element('p','Abriendo la pregunta de hoy…','quiet'));}
    createTurn(false);
  }
  function waiting(){
    panel.className='panel questionCard';
    const cat=catSticker(1), title=element('h3','Nuestro diario');
    panel.replaceChildren(diaryHeading(cat,title),element('p','Abriendo nuestra primera pregunta…'));
    checkDay();
  }
  panel.textContent='Abriendo el diario…';
  const unwatch=onSnapshot(control,{includeMetadataChanges:true},snapshot=>{
    if(!active || snapshot.metadata.fromCache || snapshot.metadata.hasPendingWrites)return;
    controlLoaded=true;
    if(!snapshot.exists()){current=null;waiting();return;}
    const data=snapshot.data();
    if(current?.turno===data.turno)return;
    legacy.hidden=false;current=data;lastCheck='';retryAt=0;if(isToday(data))loadPage(true);else checkDay();
  },()=>{if(active)panel.replaceChildren(element('p','El diario está cerrado. Revisa que las reglas nuevas estén publicadas en Firebase.'));});
  const timer=setInterval(checkDay,15000);window.addEventListener('focus',checkDay);document.addEventListener('visibilitychange',checkDay);
  return ()=>{active=false;unwatch();closeCard();clearInterval(timer);window.removeEventListener('focus',checkDay);document.removeEventListener('visibilitychange',checkDay);drafts.clear();};
}
