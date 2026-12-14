// Pollitos · servicio PRIVADO de avisos. Proyecto Apps Script separado del álbum.
// Ejecutar instalarAvisos desde el editor, nunca publicar como aplicación web.
const P_PROYECTO='para-fany';
const P_BASE='https://firestore.googleapis.com/v1/projects/'+P_PROYECTO+'/databases/(default)/documents/';
const P_NOMBRES=['Marcos','Fany'];
const P_URL='https://magikgm.github.io/Amor/';
const P_TZ='America/Mexico_City';
const P_CARPETA='Álbum de Marcos y Fany';
const P_IDS=["D1","D2","D3","D4","A1","A2","A3","C1","E1","E2","E3","E4","E5","E6","H1","W1","W2","W3","W4"];
function instalarAvisos(){
  // Comprueba acceso antes de instalar; no envía avisos históricos.
  revisarAvisos();
  const previous=ScriptApp.getProjectTriggers().filter(t=>t.getHandlerFunction()==='revisarAvisos');
  if(!previous.length)ScriptApp.newTrigger('revisarAvisos').timeBased().everyMinutes(15).create();
}
function pApi_(url,options){
  const r=UrlFetchApp.fetch(url,Object.assign({muteHttpExceptions:true,headers:{Authorization:'Bearer '+ScriptApp.getOAuthToken()}},options||{}));
  const code=r.getResponseCode();
  if(code===404)return null;
  if(code<200||code>=300)throw Error('Servicio de avisos: HTTP '+code+' ('+url.split('/')[2]+').');
  return JSON.parse(r.getContentText());
}
function pValue_(v){
  if(!v||'nullValue' in v)return null;
  if('stringValue' in v)return v.stringValue;
  if('integerValue' in v)return Number(v.integerValue);
  if('booleanValue' in v)return v.booleanValue;
  if('timestampValue' in v)return v.timestampValue;
  if('arrayValue' in v)return (v.arrayValue.values||[]).map(pValue_);
  return null;
}
function pFields_(d){if(!d)return null;const out={id:d.name.split('/').pop()};for(const [k,v] of Object.entries(d.fields||{}))out[k]=pValue_(v);return out;}
function pGet_(path){return pFields_(pApi_(P_BASE+path));}
function pList_(path,mask=[]){
  let next='',out=[];
  const fields=mask.map(field=>'&mask.fieldPaths='+encodeURIComponent(field)).join('');
  do{const r=pApi_(P_BASE+path+'?pageSize=100'+fields+(next?'&pageToken='+encodeURIComponent(next):''));
    if(!r)break;out.push(...(r.documents||[]).map(pFields_));next=r.nextPageToken||'';
  }while(next);
  return out;
}
function pAlbum_(){
  const folders=DriveApp.getFoldersByName(P_CARPETA);
  if(!folders.hasNext())return [];
  const folder=folders.next();if(folders.hasNext())throw Error('Hay dos carpetas de álbum.');
  const files=folder.getFilesByName('pollitos-indice.json');
  if(!files.hasNext())return [];
  return JSON.parse(files.next().getBlob().getDataAsString()).map(p=>({id:p.id,autor:p.autor,paws:p.paws||[]}));
}
function pLoad_(){
  const props=PropertiesService.getScriptProperties(),count=Number(props.getProperty('snapshot.count')||0);
  if(!count)return null;
  let all='';for(let i=0;i<count;i++)all+=props.getProperty('snapshot.'+i)||'';
  return JSON.parse(all);
}
function pSave_(state){
  const props=PropertiesService.getScriptProperties(),old=Number(props.getProperty('snapshot.count')||0);
  const raw=JSON.stringify(state),chunks=raw.match(/[\s\S]{1,7000}/g)||[];
  if(chunks.length>55)throw Error('El índice de avisos excede el tamaño de estado admitido.');
  const values={'snapshot.count':String(chunks.length)};
  chunks.forEach((c,i)=>values['snapshot.'+i]=c);
  props.setProperties(values);
  for(let i=chunks.length;i<old;i++)props.deleteProperty('snapshot.'+i);
}
function pSend_(d,event){
  const push={notification:{title:event.title,body:event.body},token:d.token,webpush:{
    headers:{TTL:'1800'},notification:{icon:P_URL+'icons/pollitos-192.png',tag:event.tag||event.id},
    fcm_options:{link:P_URL+(event.section?'?open='+event.section:'')}
  }};
  try{
    const r=UrlFetchApp.fetch('https://fcm.googleapis.com/v1/projects/'+P_PROYECTO+'/messages:send',{
      method:'post',contentType:'application/json',headers:{Authorization:'Bearer '+ScriptApp.getOAuthToken()},
      payload:JSON.stringify({message:push}),muteHttpExceptions:true
    });
    if(r.getResponseCode()!==200)console.warn('FCM no entregó un aviso: HTTP '+r.getResponseCode());
  }catch(e){console.warn('No se pudo enviar un aviso.');}
}
function pQuiet_(d,clock){
  if(!d.quiet||d.from===d.to)return false;
  return d.from<d.to?(clock>=d.from&&clock<d.to):(clock>=d.from||clock<d.to);
}
// Agenda estable por semana ISO local (lunes a domingo). No se vuelve a sortear en cada ciclo.
function pHash_(text){
  let h=2166136261;
  for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);
  h^=h>>>16;h=Math.imul(h,0x85ebca6b);h^=h>>>13;return h>>>0;
}
function pSchedule_(day,name,id,center,spread,low,high){
  const utc=new Date(day+'T12:00:00Z'),weekday=(utc.getUTCDay()+6)%7;
  utc.setUTCDate(utc.getUTCDate()-weekday);
  const week=utc.toISOString().slice(0,10),seed=week+'|'+name+'|'+id;
  const count=low+pHash_(seed+'|count')%(high-low+1);
  const order=[0,1,2,3,4,5,6].sort((a,b)=>pHash_(seed+'|day|'+a)-pHash_(seed+'|day|'+b));
  return {selected:order.slice(0,count).includes(weekday),minute:center-spread+pHash_(day+'|'+name+'|'+id+'|time')%(2*spread+1)};
}
function pDue_(schedule,minute){
  return schedule.selected&&minute>=schedule.minute&&minute<schedule.minute+35;
}
function pMask_(p){return (p.paws.includes('Marcos')?1:0)+(p.paws.includes('Fany')?2:0);}
function revisarAvisos(){
  const lock=LockService.getScriptLock();if(!lock.tryLock(1000))return;
  try{
    const now=new Date(),day=Utilities.formatDate(now,P_TZ,'yyyy-MM-dd'),clock=Utilities.formatDate(now,P_TZ,'HH:mm');
    const before=pLoad_(),control=pGet_('estado/diario');
    const turn=control?.ciclo===2?control.turno:null,answered={};
    const older=!!turn&&!!control.abierta&&Utilities.formatDate(new Date(control.abierta),P_TZ,'yyyy-MM-dd')<day;
    if(turn)for(const n of P_NOMBRES)answered[n]=!!pGet_('turnosV2/'+turn+'/entregas/'+n);
    const plans=pList_('citas',['autor']),photos=pAlbum_(),devices={};
    for(const n of P_NOMBRES){
      devices[n]=pList_('notificaciones/'+n+'/dispositivos').filter(d=>d.email&&d.token&&pGet_('miembros/'+encodeURIComponent(d.email))?.nombre===n);
    }
    const affection=Object.fromEntries(P_NOMBRES.map(n=>[n,pGet_('carinos/'+n)]));
    const world=pGet_('mundo/cartera'),pet=world?pGet_('mundo/mascota'):null,care=world?pGet_('mundo/cuidados'):null;
    const snapshot={world:world?{care:world.lastCare||null,daily:world.lastDaily||null,owned:world.owned||[],claimed:world.claimed||[],eventAt:world.eventAt||null}:null,worldReminders:before?.worldReminders||{},affection:Object.fromEntries(P_NOMBRES.map(n=>[n,affection[n]?.updated||null])),turn,answered,nextDiary:before?.nextDiary||null,photos:Object.fromEntries(photos.map(p=>[p.id,pMask_(p)])),plans:plans.map(p=>p.id),daily:before?.daily||{},inactive:before?.inactive||{},tests:{}};
    for(const n of P_NOMBRES)for(const d of devices[n])snapshot.tests[n+':'+d.id]=d.testAt||null;
    // Primera ejecución: solo registrar estado, sin inundar con el historial.
    if(!before){pSave_(snapshot);return;}
    const events={Marcos:[],Fany:[]};
    function other(n){return n==='Marcos'?'Fany':'Marcos';}
    function you(n){return n==='Marcos'?'pollito':'pollita';}
    function partner(n){return n==='Marcos'?'pollita':'pollito';}
    function add(n,id,title,body,section,tag){
      if(P_IDS.includes(id)||id==='TEST')events[n].push({id,title,body,section,tag});
    }
    function daily(n,id,title,body,section){
      const key=n+':'+id;
      if(snapshot.daily[key]===day)return;
      snapshot.daily[key]=day;add(n,id,title,body,section,id+'-'+day);
    }
    // Avisar una sola vez cuando se puede abrir la próxima pregunta, aunque la app esté cerrada.
    if(turn&&turn!==before.turn&&(!before.turn||before.nextDiary!==before.turn))for(const n of P_NOMBRES)add(n,'D1','💌 Una nueva preguntita','Hay una nueva pregunta para ti, '+you(n)+'.','diario');
    if(turn&&older&&answered.Marcos&&answered.Fany&&snapshot.nextDiary!==turn){
      snapshot.nextDiary=turn;
      for(const n of P_NOMBRES)add(n,'D1','💌 Una nueva preguntita','Ya podemos abrir la siguiente pregunta, '+you(n)+'.','diario','D1-'+turn);
    }
    if(turn){
      for(const n of P_NOMBRES){
        if(answered[other(n)] && (turn!==before.turn||!before.answered?.[other(n)]))
          add(n,'D2','🌸 Un sobrecito te espera','Tu '+partner(n)+' ya cerró su sobre.','diario');
      }
      if(answered.Marcos&&answered.Fany&&(turn!==before.turn||!before.answered?.Marcos||!before.answered?.Fany))
        for(const n of P_NOMBRES)add(n,'D3','💌 Dos sobrecitos, un mismo amor','Ya podemos leer nuestras respuestas.','diario');
    }
    // Solo la muestra más reciente de cada persona por ciclo, sin avisos históricos al actualizar.
    const affectionText={hug:'un abracito',kiss:'un besito',mimos:'unos mimitos',miss:'un «te extraño»'};
    if(before.affection)for(const n of P_NOMBRES){
      const event=affection[other(n)];
      if(event?.updated&&event.updated!==before.affection[other(n)]&&affectionText[event.kind]&&
         now.getTime()-Date.parse(event.updated)<3600000)
        add(n,'H1','♡ Un poquito de cariño','Tu '+partner(n)+' te mandó '+affectionText[event.kind]+'.',null,'H1-'+event.updated);
    }
    // Los avisos del mundo son optativos y no incluyen saldo ni datos privados.
    if(world&&before.world){
      const newItems=(world.owned||[]).filter(id=>!before.world.owned.includes(id));
      const newAwards=(world.claimed||[]).filter(id=>!before.world.claimed.includes(id));
      for(const n of P_NOMBRES){
        if(newItems.length)add(n,'W3','Nuestro mundito crece','Tenemos nuevos objetos o zonas para explorar.','mundo','W3-'+(world.owned||[]).length);
        if(newAwards.length)add(n,'W4','¡Un logro en equipo!','Conseguimos una nueva recompensa en nuestro mundo.','mundo','W4-'+(world.claimed||[]).length);
        if(world.eventAt&&world.eventAt!==before.world.eventAt&&now.getTime()-Date.parse(world.eventAt)<3600000)add(n,'W4','¡Reto del mes!','Conseguimos el premio y podemos ver nuestras medallas.','mundo','W4-'+world.eventAt);
        if(clock>='10:00'&&clock<'20:00'){
          const mealHours={basic:12,fish:15,rice:17,soup:19,bento:22,feast:26,royal:36};
          const low=care?([['food',2],['water',2],['fun',3],['clean',3],['sleep',4.5]].some(([k,h])=>!(k==='sleep'&&care.sleepAt)&&Number(care[k])-now.getTime()<h*3600000)):pet&&[['food',9],['sleep',12],['fun',8],['clean',15]].some(([k,h])=>pet[k]&&now.getTime()-Date.parse(pet[k])>=h*3600000);
          if(low&&snapshot.worldReminders[n]!==day){
            snapshot.worldReminders[n]=day;add(n,'W1','Nuestro gatito nos espera','Una barrita está bajita. Pasemos a cuidar a nuestro gatito.','mundo','W1-'+day);
          }
          const gift=Date.parse(world.lastDaily)||0;
          if(clock>='17:00'&&clock<'18:00'&&(!gift||now.getTime()-gift>=72000000))
            daily(n,'W2','Un regalito en nuestro mundo','Ya podemos cobrar nuestro regalito.','mundo');
        }
      }
    }
    const known=new Set(before.plans);
    for(const p of plans)if(!known.has(p.id)&&!['helado','pizza','foto'].includes(p.id)&&P_NOMBRES.includes(p.autor)){
      const n=other(p.autor);add(n,'C1','🎟️ Un nuevo boletito','Tu '+partner(n)+' tiene un nuevo plan para los dos.','citas','C1-'+p.id);
    }
    for(const p of photos){
      const old=before.photos[p.id],mask=pMask_(p);
      if(old===undefined&&P_NOMBRES.includes(p.autor)){const n=other(p.autor);add(n,'A1','📸 Un nuevo recuerdo','Tu '+partner(n)+' guardó una fotito.','album','A1-'+p.id);}
      for(const n of P_NOMBRES){const bit=other(n)==='Marcos'?1:2;
        if((mask&bit)&&!((old||0)&bit))add(n,'A2','🐾 Una huellita de amor','Tu '+partner(n)+' dejó una huellita.','album','A2-'+p.id);
      }
      if(mask===3&&old!==3)for(const n of P_NOMBRES)add(n,'A3','💜 Un favorito en común','Otro recuerdito elegido por los dos.','album','A3-'+p.id);
    }
    const [year,month,date]=day.split('-').map(Number),months=(year-2026)*12+month-6;
    const [hour,min]=clock.split(':').map(Number),minute=hour*60+min;
    for(const n of P_NOMBRES){
      // Saludos ocasionales, con minutos distintos y días elegidos por semana.
      if(pDue_(pSchedule_(day,n,'E3',540,20,3,4),minute))
        daily(n,'E3','☀️ Buenos días, '+you(n),'Que tengas un día precioso. ♡');
      if(pDue_(pSchedule_(day,n,'E4',1380,20,3,4),minute))
        daily(n,'E4','🌙 A mimir, '+you(n),'Que descanses bonito. ♡');
      if(turn&&!answered[n]&&pDue_(pSchedule_(day,n,'D4',1140,20,3,4),minute))
        daily(n,'D4','🌸 Tu preguntita te espera','Cuando tengas un ratito, '+you(n)+'.','diario');
      if(date===1&&months>0&&clock>='13:30'&&clock<'15:00'){
        if(month===6)daily(n,'E2','❤️ Feliz aniversario','Otro año escribiendo su historia juntos.');
        else daily(n,'E1','❤️ Un mesito más','¡Ya llevan '+months+' meses siendo pollitos!');
      }
      const messages=['No olvides lo mucho que te quiere tu '+partner(n)+'.','Un abracito para ti, '+you(n)+'. ♡','Que nunca les falten motivos para sonreír juntos.'];
      if(pDue_(pSchedule_(day,n,'E5',930,25,2,2),minute))
        daily(n,'E5','♡ Un poquito de amor',messages[pHash_(day+'|'+n+'|message')%messages.length]);
      // Una sola invitación por periodo de ausencia, después de 24 horas completas.
      // No molestar de madrugada ni consumir el aviso si todos los teléfonos lo silencian.
      const last=Math.max(0,...devices[n].map(d=>Date.parse(d.lastSeen)||0));
      if(last&&now.getTime()-last>=86400000&&clock>='10:00'&&clock<'20:00'&&
         devices[n].some(d=>d.types?.includes('E6')&&!pQuiet_(d,clock))){
        const key=new Date(last).toISOString();
        if(snapshot.inactive[n]!==key){snapshot.inactive[n]=key;add(n,'E6','🐾 Te extrañamos, '+you(n),'Su rinconcito te espera cuando quieras volver.');}
      }
    }
    // Registrar el ciclo antes de enviar para no repetir avisos si falla una llamada.
    pSave_(snapshot);
    for(const n of P_NOMBRES)for(const d of devices[n]){
      const key=n+':'+d.id,requested=d.testAt&&d.testAt!==before.tests?.[key]&&now.getTime()-Date.parse(d.testAt)<3600000;
      if(requested)pSend_(d,{id:'TEST',title:'🔔 Pollitos',body:'¡Tus avisos funcionan, '+you(n)+'!'});
      if(pQuiet_(d,clock))continue;
      for(const event of events[n])if(d.types?.includes(event.id))pSend_(d,event);
    }
  }finally{lock.releaseLock();}
}
