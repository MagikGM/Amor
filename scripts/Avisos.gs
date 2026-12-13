// Pollitos · servicio PRIVADO de avisos. Proyecto Apps Script separado del álbum.
// Ejecutar instalarAvisos desde el editor, nunca publicar como aplicación web.
const P_PROYECTO='para-fany';
const P_BASE='https://firestore.googleapis.com/v1/projects/'+P_PROYECTO+'/databases/(default)/documents/';
const P_NOMBRES=['Marcos','Fany'];
const P_URL='https://magikgm.github.io/Amor/';
const P_TZ='America/Mexico_City';
const P_CARPETA='Álbum de Marcos y Fany';
const P_IDS=["D1","D2","D3","D4","A1","A2","A3","C1","E1","E2","E3","E4","E5","E6"];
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
function pMask_(p){return (p.paws.includes('Marcos')?1:0)+(p.paws.includes('Fany')?2:0);}
function revisarAvisos(){
  const lock=LockService.getScriptLock();if(!lock.tryLock(1000))return;
  try{
    const now=new Date(),day=Utilities.formatDate(now,P_TZ,'yyyy-MM-dd'),clock=Utilities.formatDate(now,P_TZ,'HH:mm');
    const before=pLoad_(),control=pGet_('estado/diario');
    const turn=control?.turno||null,answered={};
    if(turn)for(const n of P_NOMBRES)answered[n]=!!pGet_('turnos/'+turn+'/entregas/'+n);
    const plans=pList_('citas',['autor']),photos=pAlbum_(),devices={};
    for(const n of P_NOMBRES){
      devices[n]=pList_('notificaciones/'+n+'/dispositivos').filter(d=>d.email&&d.token&&pGet_('miembros/'+encodeURIComponent(d.email))?.nombre===n);
    }
    const snapshot={turn,answered,photos:Object.fromEntries(photos.map(p=>[p.id,pMask_(p)])),plans:plans.map(p=>p.id),daily:before?.daily||{},inactive:before?.inactive||{},tests:{}};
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
    if(turn&&turn!==before.turn)for(const n of P_NOMBRES)add(n,'D1','💌 Una nueva preguntita','Hay una nueva pregunta para ti, '+you(n)+'.','diario');
    if(turn){
      for(const n of P_NOMBRES){
        if(answered[other(n)] && (turn!==before.turn||!before.answered[other(n)]))
          add(n,'D2','🌸 Un sobrecito te espera','Tu '+partner(n)+' ya cerró su sobre.','diario');
      }
      if(answered.Marcos&&answered.Fany&&(turn!==before.turn||!before.answered.Marcos||!before.answered.Fany))
        for(const n of P_NOMBRES)add(n,'D3','💌 Dos sobrecitos, un mismo amor','Ya pueden leer sus respuestas.','diario');
    }
    const known=new Set(before.plans);
    for(const p of plans)if(!known.has(p.id)&&!['helado','pizza','foto'].includes(p.id)&&P_NOMBRES.includes(p.autor)){
      const n=other(p.autor);add(n,'C1','🎟️ Un nuevo boletito','Tu '+partner(n)+' tiene un nuevo plan para ustedes.','citas','C1-'+p.id);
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
    for(const n of P_NOMBRES){
      if(clock>='08:00'&&clock<'09:00')daily(n,'E3','☀️ Buenos días, '+you(n),'Que tengas un día precioso. ♡');
      if(clock>='22:00'&&clock<'23:00')daily(n,'E4','🌙 A mimir, '+you(n),'Que descanses bonito. ♡');
      if(clock>='19:00'&&clock<'20:00'&&turn&&!answered[n])daily(n,'D4','🌸 Tu preguntita te espera','Cuando tengas un ratito, '+you(n)+'.','diario');
      if(date===1&&months>0&&clock>='13:30'&&clock<'15:00'){
        if(month===6)daily(n,'E2','❤️ Feliz aniversario','Otro año escribiendo su historia juntos.');
        else daily(n,'E1','❤️ Un mesito más','¡Ya llevan '+months+' meses siendo pollitos!');
      }
      // Dos tardes por semana, variables según la semana y sin repetir por día.
      const dateUtc=new Date(day+'T12:00:00Z'),weekday=dateUtc.getUTCDay();
      const week=Math.floor((dateUtc.getTime()-weekday*86400000)/604800000);
      const random=((Math.imul(week,1103515245)+12345)>>>0);
      const days=[1+(random%3),4+((random>>>8)%3)];
      const messages=['No olvides lo mucho que te quiere tu '+partner(n)+'.','Un abracito para ti, '+you(n)+'. ♡','Que nunca les falten motivos para sonreír juntos.'];
      if(days.includes(weekday)&&clock>='15:00'&&clock<'16:00')daily(n,'E5','♡ Un poquito de amor',messages[(random+weekday)%messages.length]);
      const last=Math.max(0,...devices[n].map(d=>Date.parse(d.lastSeen)||0));
      if(last&&now.getTime()-last>=3*86400000){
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
