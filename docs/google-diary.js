import {
  getFirestore, collection, doc, getDocFromServer, getDocsFromServer, query,
  orderBy, limit, startAfter, serverTimestamp, writeBatch, runTransaction, onSnapshot
} from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js';

import { pickQuestion } from './preguntas.mjs?v=3.5.0';
import {progressBar} from './reward-ui.js?v=3.5.0';
import {diaryDay,canAdvance,nextDiaryNumbers,DIARY_CYCLE,DIARY_BANK} from './diary-flow.mjs?v=3.5.0';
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

export function openDiary(root, name, drafts=new Map()) {
  const db=getFirestore(), bank=collection(db,DIARY_BANK), control=doc(db,'estado','diario');
  const other=name==='Marcos'?'Fany':'Marcos';
  let active=true, version=0, stops=[], last=null, shownDay=null;
  let generation=0, busy=false, current=null, rawControl=null, advancing=false,retryAt=0,controlLoaded=false,controlStops=[],currentReceipts=new Map();
  const known=new Map();
  const panel=element('article',null,'panel soft'), archive=element('div',null,'panel');
  const dayList=element('div',null,'historyList'),tabs=element('div',null,'noteTabs'),filter=element('input'),archiveStatus=element('p','','quiet');
  filter.type='search';filter.placeholder='Buscar entre las preguntas cargadas';filter.setAttribute('aria-label','Buscar en el historial');
  let historyMode=false,selectionRevision=0;
  const currentTab=button('Pregunta actual',()=>switchHistory(false)),historyTab=button('Historial',()=>switchHistory(true));tabs.append(currentTab,historyTab);currentTab.setAttribute('aria-pressed','true');historyTab.setAttribute('aria-pressed','false');
  function switchHistory(on){selectionRevision++;historyMode=on;archive.hidden=!on;panel.hidden=on;currentTab.setAttribute('aria-pressed',String(!on));historyTab.setAttribute('aria-pressed',String(on));if(!on&&known.has(current?.turno))select(known.get(current.turno));if(on)renderArchive();}
  const searchKey=s=>s.normalize('NFD').replace(/\p{M}/gu,'').toLowerCase();
  function renderArchive(){dayList.replaceChildren();const q=searchKey(filter.value.trim());let count=0;for(const item of [...known.values()].sort((a,b)=>b.data().orden-a.data().orden)){if(item.id===current?.turno)continue;const row=item.data(),date=formatDay(diaryDay(row.abierta.toDate()));if(q&&!searchKey('Pregunta '+row.orden+' '+date+' '+row.pregunta).includes(q))continue;
    const chip=button('',()=>{selectionRevision++;historyMode=true;archive.hidden=false;panel.hidden=false;select(item);panel.scrollIntoView({block:'nearest'});},'questionCard historyQuestion');chip.append(element('small','Pregunta '+row.orden+' · '+date),element('strong',row.pregunta));dayList.append(chip);count++;}
    archiveStatus.textContent=count?count+' recuerdo'+(count===1?'':'s')+' mostrado'+(count===1?'':'s'):q?'No hay coincidencias entre las preguntas cargadas.':'Todavía no hay recuerdos anteriores.';
  }
  filter.addEventListener('input',renderArchive);
  const more=button('Ver más días',()=>loadPage(false));
  archive.append(element('h3','Recuerdos del diario'),filter,archiveStatus,dayList,more);
  archive.hidden=true;
  root.replaceChildren(tabs,panel,archive);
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
    panel.className='panel questionCard'+(data.orden%2?'':' pale');
    const title=element('small','Pregunta '+data.orden+' · '+formatDay(diaryDay(data.abierta.toDate())));
    const cat=catSticker(data.orden);
    const body=element('div');
    panel.replaceChildren(title,body);
    open();
    if(day.id!==current?.turno){panel.append(button('Volver a la pregunta actual',()=>switchHistory(false)));}
    function open(){
      const question=element('h3',day.data().pregunta);
      const status=element('p','Abriendo los sobres…','quiet');
      const form=element('form'), label=element('label','Tu respuesta');
      const input=element('textarea');input.required=true;input.maxLength=1600;
      input.value=drafts.get(day.id)||'';
      input.oninput=()=>drafts.set(day.id,input.value);
      label.append(input);
      const submit=element('button','Cerrar mi sobre','primary');submit.type='submit';
      const actions=element('div',null,'group');actions.append(submit);
      form.append(label,actions); form.hidden=true;
      const answers=element('div');
      body.replaceChildren(diaryHeading(cat,question),status,form,answers);
      const receipts=new Map(),rewardBox=element('div',null,'gameGoal');
      body.insertBefore(rewardBox,form);
      let update=0,sending=false,walletLoaded=false,wallet=null,rewardBusy=false,paidHere=false,rewardError='';
      function showReward(){
        if(!valid())return;rewardBox.replaceChildren();if(day.id!==current?.turno)return;
        const n=Number(receipts.get(name)===true)+Number(receipts.get(other)===true),paid=paidHere||(walletLoaded&&wallet&&(wallet.lastDiary||0)>=data.numero);
        const header=element('div',null,'rewardLine');header.append(element('strong','Recompensa'),element('b','$25'));rewardBox.append(header,element('small',receipts.size<2?'Consultando…':'Sobres · '+n+'/2'),progressBar('Sobres entregados',n,2));
        const b=button(paid?'✓ Cobrado':!walletLoaded?'Consultando…':!wallet?'Abre nuestro mundo':n===0?'Faltan 2 sobres':n===1?'Falta 1 sobre':'Cobrar $25',async()=>{
          if(rewardBusy||paid||n<2||!wallet)return;rewardBusy=true;rewardError='';showReward();
          try{const {claimWorldActivity}=await import('./world.js?v='+encodeURIComponent(document.querySelector('meta[name="pollitos-version"]')?.content||'dev'));await claimWorldActivity('diario',day.id);paidHere=true;}
          catch(e){rewardError=e.message||'No pudimos cobrar.';}finally{rewardBusy=false;showReward();}
        },paid||n<2?'secondary':'primary');b.disabled=rewardBusy||paid||!walletLoaded||!wallet||n<2||receipts.size<2;rewardBox.append(b);if(rewardError)rewardBox.append(element('small',rewardError,'quiet'));
      }
      if(day.id===current?.turno)stops.push(onSnapshot(doc(db,'mundo','cartera'),{includeMetadataChanges:true},s=>{if(valid()&&!s.metadata.fromCache&&!s.metadata.hasPendingWrites){walletLoaded=true;wallet=s.data()||null;showReward();}},()=>{if(valid()){walletLoaded=false;showReward();}}));showReward();
      const ref=(type,who)=>doc(day.ref,type,who);
      async function send(value){
        if(sending || !valid())return;
        if(day.id!==current?.turno){form.hidden=true;status.textContent='Esta pregunta ya cerró.';checkDay();return;}
        if(typeof value!=='string'||!value.trim()){input.setCustomValidity('Escribe tu respuesta.');input.reportValidity();input.setCustomValidity('');return;}
        sending=true;submit.disabled=true;
        try {
          const batch=writeBatch(db);
          batch.set(ref('sobres',name),{respuesta:value.trim()});
          batch.set(ref('entregas',name),{enviada:true,cuando:serverTimestamp()});
          await batch.commit();drafts.delete(day.id);
          if(valid())form.hidden=true;
        } catch(e){if(valid())status.textContent=message(e);}
        finally{sending=false;submit.disabled=false;}
      }
      form.onsubmit=e=>{e.preventDefault();send(input.value);};
      async function refresh(){
        if(!valid() || receipts.size<2)return;
        const n=++update, mine=receipts.get(name), partner=receipts.get(other);
        const pending=day.id===current?.turno;
        form.hidden=mine||!pending;
        if(mine||!pending)drafts.delete(day.id);
        if(!mine){status.textContent=pending?(partner?'Hay un sobre de '+other+' esperándote.':'Podremos leer nuestras respuestas cuando los dos hayamos contestado.'):'Esta pregunta cerró sin tu respuesta.';answers.replaceChildren();return;}
        status.textContent=partner?(pending?'Ya abrimos los dos sobres. La siguiente pregunta llegará cuando corresponda.':'Nuestros dos sobres.'):pending?'Tu sobre está guardado. Falta el de '+other+'.':'Día cerrado. El otro sobre permanece privado.';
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
    const selectedId=shownDay,selected=known.get(selectedId),selectionAtLoad=selectionRevision;if(reset){last=null;known.clear();dayList.replaceChildren();}
    try {
      const parts=[orderBy('orden','desc')];
      if(last)parts.push(startAfter(last));
      const result=await getDocsFromServer(query(bank,...parts,limit(13)));
      if(!active || g!==generation)return;
      const page=result.docs.slice(0,12);
      for(const item of page){
        const row=item.data();
        if(typeof row.pregunta!=='string' || !row.abierta)continue;
        known.set(item.id,item);
      }
      if(page.length)last=page[page.length-1];
      more.hidden=result.docs.length<13;more.textContent='Ver más recuerdos';
      if(reset&&selected&&selectedId!==current?.turno&&!known.has(selectedId))known.set(selectedId,selected);
      renderArchive();archive.hidden=!historyMode;
      if(reset && known.size){
        const today=known.get(current?.turno);if(selectionAtLoad===selectionRevision&&selectedId&&selectedId!==current?.turno&&known.has(selectedId)){historyMode=true;archive.hidden=false;panel.hidden=false;currentTab.setAttribute('aria-pressed','false');historyTab.setAttribute('aria-pressed','true');select(known.get(selectedId));}else if(today){panel.hidden=historyMode;select(today);}else select(known.values().next().value);
      }else if(reset){
        closeCard();shownDay=null;
        panel.replaceChildren(element('p','Aún no hay preguntas en nuestro diario.'),button('Actualizar',()=>loadPage(true)));
      }
    }catch(e){
      if(!active || g!==generation)return;
      if(reset){closeCard();panel.replaceChildren(element('p',message(e)),button('Volver a intentar',()=>loadPage(true)));}
      else more.textContent='Reintentar cargar recuerdos';
    }finally{if(active && g===generation){busy=false;more.disabled=false;}}
  }
  function clearControlReceipts(){
    for(const stop of controlStops)stop();controlStops=[];currentReceipts=new Map();
  }
  async function createTurn(){
    if(advancing||!active)return;
    advancing=true;
    const previous=rawControl, reset=previous?.ciclo!==DIARY_CYCLE;
    try{
      if(!reset){
        if(!canAdvance(previous,currentReceipts.get('Marcos'),currentReceipts.get('Fany')))return;
        // Mantener el premio compartido antes de cambiar el turno. La cartera no se reinicia.
        try{const {claimWorldActivity}=await import('./world.js?v='+encodeURIComponent(document.querySelector('meta[name="pollitos-version"]')?.content||'dev'));await claimWorldActivity('diario',previous.turno);}catch{}
      }
      if(!active||rawControl!==previous)return;
      const next=doc(bank);
      await runTransaction(db,async tx=>{
        const snap=await tx.get(control),old=snap.data()||null;
        // La transacción se vuelve a ejecutar si el otro teléfono avanzó primero.
        if((old?.turno??null)!==(previous?.turno??null)||old?.ciclo!==previous?.ciclo)return;
        const first=old?.ciclo!==DIARY_CYCLE;
        if(!first){
          const receipts=await Promise.all(['Marcos','Fany'].map(w=>tx.get(doc(bank,old.turno,'entregas',w))));
          if(!canAdvance(old,receipts[0].exists(),receipts[1].exists()))return;
        }
        if(!active)return;
        const chosen=pickQuestion(first?[]:old.usadas),numbers=nextDiaryNumbers(old);
        const stamp=serverTimestamp();
        tx.set(next,{...numbers,pregunta:chosen.question,abierta:stamp});
        tx.set(control,{...numbers,ciclo:DIARY_CYCLE,turno:next.id,usadas:chosen.history,abierta:stamp});
      });
    }catch(error){
      if(active&&rawControl===previous){
        retryAt=Date.now()+15000;
        // No sustituir una respuesta que se está escribiendo por un error de avance.
        if(reset)panel.replaceChildren(element('p',message(error),'error'),button('Reintentar',()=>{retryAt=0;checkDay();}));
        else console.warn('Pollitos: no se pudo abrir la siguiente pregunta.',error);
      }
    }finally{advancing=false;}
  }
  function checkDay(){
    if(!active||!controlLoaded||document.hidden||advancing||Date.now()<retryAt)return;
    if(!current||canAdvance(current,currentReceipts.get('Marcos'),currentReceipts.get('Fany')))createTurn();
  }
  function waiting(){
    panel.className='panel questionCard';
    panel.replaceChildren(diaryHeading(catSticker(1),element('h3','Nuestro diario')),element('p','Abriendo nuestra primera pregunta…'));
    checkDay();
  }
  panel.textContent='Abriendo el diario…';
  const unwatch=onSnapshot(control,{includeMetadataChanges:true},snapshot=>{
    if(!active||snapshot.metadata.fromCache||snapshot.metadata.hasPendingWrites)return;
    const data=snapshot.data()||null;
    if(controlLoaded&&rawControl?.turno===data?.turno&&rawControl?.ciclo===data?.ciclo)return;
    controlLoaded=true;rawControl=data;retryAt=0;clearControlReceipts();
    current=data?.ciclo===DIARY_CYCLE?data:null;
    if(!current){waiting();return;}
    loadPage(true);
    const id=current.turno;
    for(const who of ['Marcos','Fany'])controlStops.push(onSnapshot(doc(bank,id,'entregas',who),{includeMetadataChanges:true},s=>{
      if(!active||current?.turno!==id||s.metadata.fromCache||s.metadata.hasPendingWrites)return;
      currentReceipts.set(who,s.exists());checkDay();
    },()=>{if(active&&current?.turno===id)currentReceipts.delete(who);}));
  },()=>{if(active)panel.replaceChildren(element('p','El diario está cerrado. Revisa que las reglas nuevas estén publicadas en Firebase.'));});
  const timer=setInterval(checkDay,15000);window.addEventListener('focus',checkDay);document.addEventListener('visibilitychange',checkDay);
  return ()=>{active=false;unwatch();clearControlReceipts();closeCard();clearInterval(timer);window.removeEventListener('focus',checkDay);document.removeEventListener('visibilitychange',checkDay);};
}
