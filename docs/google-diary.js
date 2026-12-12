import {
  getFirestore, collection, doc, getDocFromServer, getDocsFromServer, query,
  where, orderBy, limit, startAfter, Timestamp, writeBatch, onSnapshot
} from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js';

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
  const db=getFirestore(), bank=collection(db,'preguntas');
  const other=name==='Marcos'?'Fany':'Marcos';
  let active=true, version=0, stops=[], last=null, shownDay=null, currentDay=mexicoDate.format(new Date());
  let generation=0, busy=false;
  const drafts=new Map(), known=new Map();
  const panel=element('article',null,'panel soft'), archive=element('div',null,'panel');
  const dayList=element('div',null,'group');
  const more=button('Ver más días',()=>loadPage(false));
  archive.append(element('h3','Días del diario'),dayList,more);
  archive.hidden=true;
  root.replaceChildren(panel,archive);
  function closeCard(){
    version++;for(const stop of stops)stop();stops=[];
  }
  function select(day){
    closeCard(); shownDay=day.id;
    const current=version, valid=()=>active && current===version;
    const title=element('small',(day.id===currentDay?'La pregunta de hoy · ':'Pregunta del ')+formatDay(day.id));
    const body=element('div');
    panel.replaceChildren(title,body);
    body.append(button('Dar vuelta a la tarjeta ♡',open,'primary'));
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
      body.replaceChildren(question,status,form,answers);
      const receipts=new Map();
      let update=0, sending=false;
      const ref=(type,who)=>doc(day.ref,type,who);
      async function send(value){
        if(sending || !valid())return;
        if(value!==null && !value.trim()){input.setCustomValidity('Escribe tu respuesta.');input.reportValidity();input.setCustomValidity('');return;}
        sending=true;submit.disabled=true;skip.disabled=true;
        try {
          const batch=writeBatch(db);
          batch.set(ref('sobres',name),{respuesta:value===null?null:value.trim()});
          batch.set(ref('entregas',name),{enviada:true});
          await batch.commit();drafts.delete(day.id);
          if(valid())form.hidden=true;
        } catch(e){if(valid())status.textContent=message(e);}
        finally{sending=false;submit.disabled=false;skip.disabled=false;}
      }
      form.onsubmit=e=>{e.preventDefault();send(input.value);};
      async function refresh(){
        if(!valid() || receipts.size<2)return;
        const n=++update, mine=receipts.get(name), partner=receipts.get(other);
        form.hidden=mine;
        if(!mine){status.textContent=partner?'Hay un sobre de '+other+' esperándote.':'Tu respuesta se revelará cuando ambos hayan contestado.';return;}
        status.textContent=partner?'Ya se abrieron los dos sobres.':'Tu sobre está guardado. Falta el de '+other+'.';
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
          receipts.set(who,s.exists());refresh();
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
      const cutoff=Timestamp.fromDate(new Date(currentDay+'T00:00:00-06:00'));
      const parts=[where('abreEn','<=',cutoff),orderBy('abreEn','desc')];
      if(last)parts.push(startAfter(last));
      const result=await getDocsFromServer(query(bank,...parts,limit(13)));
      if(!active || g!==generation)return;
      const page=result.docs.slice(0,12);
      for(const item of page){
        if(!/^\d{4}-\d{2}-\d{2}$/.test(item.id) || typeof item.data().pregunta!=='string')continue;
        known.set(item.id,item);dayList.append(button(formatDay(item.id),()=>select(item)));
      }
      if(page.length)last=page[page.length-1];
      more.hidden=result.docs.length<13;more.textContent='Ver más días';
      archive.hidden=known.size<2 && more.hidden;
      if(reset && known.size){
        if(!shownDay || !drafts.has(shownDay))select(known.values().next().value);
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
  function checkDay(){
    const today=mexicoDate.format(new Date());
    if(today!==currentDay){currentDay=today;loadPage(true);}
  }
  panel.textContent='Buscando la pregunta de hoy…';loadPage(true);
  const timer=setInterval(checkDay,15000);window.addEventListener('focus',checkDay);
  return ()=>{active=false;closeCard();clearInterval(timer);window.removeEventListener('focus',checkDay);drafts.clear();};
}
