import {getAuth} from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-auth.js';
import {getFirestore,doc,getDocFromServer,setDoc,deleteDoc,updateDoc,serverTimestamp} from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-firestore.js';
import {getMessaging,getToken,deleteToken,isSupported,onMessage} from 'https://www.gstatic.com/firebasejs/12.11.0/firebase-messaging.js';
const TYPES={"D1":"Nueva pregunta","D2":"Tu pareja respondió","D3":"Los dos respondimos","D4":"Recordatorio de pregunta","A1":"Nueva fotografía","A2":"Nueva huellita","A3":"Favorito en común","C1":"Nuevo boletito","E1":"Mes de relación","E2":"Aniversario","E3":"Buenos días","E4":"Buenas noches","E5":"Mensajes románticos","E6":"Inactividad","H1":"Muestras de cariño de tu pareja","W1":"Recordatorio de la mascota","W2":"Regalo de dinero disponible","W3":"Novedades del hogar","W4":"Logros del mundo"};
const ALL=Object.keys(TYPES);
let session=null, stopMessage=null, lastTouch=0, working=Promise.resolve();
const button=document.getElementById('pushSettings');
let dialog=null;
const deviceId=()=>{
  let id=localStorage.getItem('pollitos.push.device');
  if(!id){id=crypto.randomUUID();localStorage.setItem('pollitos.push.device',id);}
  return id;
};
const userRef=name=>doc(getFirestore(),'notificaciones',name,'dispositivos',deviceId());
const defaults=()=>({types:ALL.filter(id=>id!=='H1'&&!id.startsWith('W')),quiet:false,from:'23:30',to:'07:00'});
function node(tag,text,cls){const el=document.createElement(tag);if(text!=null)el.textContent=text;if(cls)el.className=cls;return el;}
function enqueue(fn){const task=working.then(fn);working=task.catch(()=>{});return task;}
function valid(s){return session===s && getAuth().currentUser?.uid===s.uid;}
async function registeredMessaging(){
  if(!('Notification' in window)||!('serviceWorker' in navigator)||!await isSupported())throw Error('Este navegador no admite notificaciones push.');
  const sw=await navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'});
  if(!sw.active)await navigator.serviceWorker.ready;
  return {messaging:getMessaging(),registration:sw};
}
async function load(s){const snap=await getDocFromServer(s.ref);return snap.exists()?snap.data():null;}
async function refresh(s){
  if(!valid(s)||document.hidden)return;
  try{
    const saved=await load(s);
    if(!valid(s)||!saved)return;
    if(Notification.permission!=='granted'){await deleteDoc(s.ref);return;}
    const {messaging,registration}=await registeredMessaging();
    if(!valid(s))return;
    const token=await getToken(messaging,{vapidKey:window.FANY_VAPID_KEY,serviceWorkerRegistration:registration});
    if(!valid(s)||!token)return;
    await updateDoc(s.ref,{token,lastSeen:serverTimestamp()});
    lastTouch=Date.now();
  }catch(error){console.warn('Pollitos: no se actualizaron las notificaciones.');}
}
function touch(){const s=session;if(s && !document.hidden && Date.now()-lastTouch>300000){lastTouch=Date.now();enqueue(()=>refresh(s));}}
window.addEventListener('focus',touch);document.addEventListener('visibilitychange',touch);
// Mantener la última actividad al día si la app permanece abierta.
setInterval(touch,10*60*1000);
export function disconnectPush(){
  session=null;stopMessage?.();stopMessage=null;lastTouch=0;button.hidden=true;
  if(dialog?.open)dialog.close();
}
export function connectPush(name,notice){
  disconnectPush();
  const user=getAuth().currentUser;if(!user)return;
  try{session={name,uid:user.uid,email:user.email.toLowerCase(),ref:userRef(name),notice};}
  catch{return;}
  const s=session;button.hidden=false;
  enqueue(async()=>{
    if(!valid(s))return;
    if(await isSupported() && valid(s))stopMessage=onMessage(getMessaging(),message=>{
      if(valid(s))s.notice(message.notification?.body || 'Tienes un nuevo aviso de Pollitos.');
    });
    await refresh(s);
  }).catch(()=>{});
}
export async function beforePushLogout(){
  const s=session;if(!s)return;
  await enqueue(async()=>{
    if(!valid(s))return;
    let saved;
    try{saved=await load(s);}
    catch(error){
      // Antes de publicar las reglas no existe una suscripción accesible.
      // Revocar el token local si es posible antes de cerrar sesión.
      if(await isSupported())await deleteToken(getMessaging());
      return;
    }
    if(saved){
      // No dejar un teléfono compartido recibiendo avisos del perfil anterior.
      await deleteDoc(s.ref);
      if(await isSupported())try{await deleteToken(getMessaging());}catch{}
    }
  });
  disconnectPush();
}
button.onclick=async()=>{
  const s=session;if(!s)return;
  if(dialog?.open)return;
  dialog?.remove();dialog=node('dialog',null,'pushSettingsDialog');document.body.append(dialog);
  const title=node('h2','Notificaciones ♡'),status=node('p','Cargando…','quiet');
  const close=node('button','Cerrar','secondary');close.type='button';close.onclick=()=>dialog.close();
  const currentDialog=dialog;
  status.setAttribute('role','status');
  dialog.append(title,status,close);dialog.showModal();
  try{
    const saved=await enqueue(()=>load(s));if(!valid(s)||dialog!==currentDialog||!dialog.open)return;
    const prefs=saved||defaults();
    status.textContent=saved?'Activadas en este teléfono.':'Actívalas solo si quieres recibir avisos de Pollitos.';
    const fields=node('fieldset'),legend=node('legend','¿Qué avisos quieres recibir?');fields.append(legend);
    fields.append(node('small','Los saludos son ocasionales (3 o 4 días por semana). Los avisos de actividad se envían cuando ocurre algo.'));
    const inputs={};
    const groups=[['D','Diario'],['AC','Álbum y citas'],['HE','Cariño y fechas'],['W','Nuestro mundo']];
    for(const [prefixes,title] of groups){
      const group=node('details',null,'noticeGroup'),label=node('summary');
      group.append(label);fields.append(group);
      const ids=ALL.filter(id=>prefixes.includes(id[0]));
      const count=()=>{label.textContent=title+' · '+ids.filter(id=>inputs[id].checked).length+'/'+ids.length;};
      for(const id of ids){
        const row=node('label'),check=node('input');check.type='checkbox';check.checked=prefs.types.includes(id);
        inputs[id]=check;check.onchange=count;row.append(check,document.createTextNode(TYPES[id]));group.append(row);
      }
      count();
    }
    const quiet=node('input');quiet.type='checkbox';quiet.checked=prefs.quiet;
    const qlabel=node('label');qlabel.append(quiet,document.createTextNode('Horario de silencio'));
    const from=node('input'),to=node('input');from.type=to.type='time';from.value=prefs.from;to.value=prefs.to;
    const fl=node('label','Desde');fl.append(from);const tl=node('label','Hasta');tl.append(to);
    const hours=node('fieldset');hours.append(qlabel,fl,tl,node('small','Durante el silencio no se envían avisos. Hora de Ciudad de México.'));
    quiet.onchange=()=>{fl.hidden=tl.hidden=!quiet.checked;};quiet.onchange();
    const save=node('button',saved?'Guardar preferencias':'Activar notificaciones','primary');
    const off=node('button','Desactivar en este teléfono','secondary');off.hidden=!saved;
    const test=node('button','Enviar aviso de prueba','secondary');test.hidden=!saved;
    const actions=node('div',null,'group');actions.append(save,off,test);
    dialog.insertBefore(fields,close);dialog.insertBefore(hours,close);dialog.insertBefore(actions,close);
    function busy(on){
      save.disabled=off.disabled=test.disabled=fields.disabled=hours.disabled=on;
      if(!on&&currentDialog.open)status.scrollIntoView({block:'nearest'});
    }
    save.onclick=async()=>{
      if(!valid(s))return;
      busy(true);
      try{
        if(!('Notification' in window))throw Error('Este teléfono no admite notificaciones web.');
        if(Notification.permission!=='granted' && await Notification.requestPermission()!=='granted')throw Error('Permite las notificaciones de Pollitos desde los ajustes del teléfono.');
        await enqueue(async()=>{
          if(!valid(s))return;
          const {messaging,registration}=await registeredMessaging();
          const token=await getToken(messaging,{vapidKey:window.FANY_VAPID_KEY,serviceWorkerRegistration:registration});
          if(!valid(s))return;if(!token)throw Error('No se pudo registrar el teléfono.');
          const current=await load(s);
          if(!valid(s))return;
          await setDoc(s.ref,{email:s.email,token,types:ALL.filter(id=>inputs[id].checked),quiet:quiet.checked,from:from.value||'23:30',to:to.value||'07:00',lastSeen:serverTimestamp(),testAt:current?.testAt||null});
        });
        if(valid(s)){status.textContent='Notificaciones activadas en este teléfono.';save.textContent='Guardar preferencias';off.hidden=test.hidden=false;}
      }catch(error){status.textContent=error.message||'No se pudieron activar las notificaciones.';}finally{busy(false);}
    };
    off.onclick=async()=>{
      busy(true);
      try{await enqueue(async()=>{if(!valid(s))return;await deleteDoc(s.ref);if(await isSupported())try{await deleteToken(getMessaging());}catch{}});status.textContent='Notificaciones desactivadas.';off.hidden=test.hidden=true;save.textContent='Activar notificaciones';}
      catch{status.textContent='No se pudieron desactivar. Intenta otra vez.';}finally{busy(false);}
    };
    test.onclick=async()=>{
      busy(true);
      try{await enqueue(async()=>{if(valid(s))await updateDoc(s.ref,{testAt:serverTimestamp(),lastSeen:serverTimestamp()});});status.textContent='Prueba solicitada. Puede tardar hasta el siguiente ciclo del servicio.';}
      catch{status.textContent='No se pudo solicitar la prueba.';}finally{busy(false);}
    };
  }catch{status.textContent='No se pudieron leer tus preferencias. Comprueba que las reglas de Firebase estén publicadas.';}
};
