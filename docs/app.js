'use strict';
const $=id=>document.getElementById(id);
const build=document.querySelector('meta[name="pollitos-version"]')?.content||'dev';
const localModule=path=>import(path+'?v='+encodeURIComponent(build));
const sectionNames={diario:'Nuestro diario',album:'Nuestro álbum',citas:'Tenemos una cita',pareja:'Solo nosotros',juegos:'Minijuegos',mundo:'Nuestro mundito'};
const api=(window.FANY_API || '').replace(/\/$/,'');
const googleMode=location.hostname.toLowerCase()==='magikgm.github.io' && !api;
let googleAccess=null, pushModule=null;
let stopCoupleHome=null,stopGames=null,stopNoteHome=null,stopWorld=null;
let gameEntry=history.state?.game||null, worldEntry=history.state?.panel||null;
let stopDiary=null, cloudPlans=null, stopAlbum=null, albumPlan=null;
let diaryViewVersion=0;
let token=googleMode?'':sessionStorage.getItem('fany.session') || '';
const linkedView=new URLSearchParams(location.search).get('open');
let state=null, view=Object.prototype.hasOwnProperty.call(sectionNames,linkedView)?linkedView:'inicio', revealed=new Set(), fav=false, selectedPlan=null, noticeTimer;
const urls=new Set();
const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function notice(msg){$('notice').textContent=msg;clearTimeout(noticeTimer);noticeTimer=setTimeout(()=>{$('notice').textContent='';},4500);}
function clearSession(){token='';state=null;sessionStorage.removeItem('fany.session');revealed.clear();selectedPlan=null;fav=false;}
function releasePhotos(){for(const url of urls) URL.revokeObjectURL(url);urls.clear();}
async function request(path,body,photo=false){
  if(location.protocol==='file:' && !api) throw Error('Para entrar, inicia el servidor y abre http://localhost:3000.');
  const headers={};if(token) headers.Authorization='Bearer '+token;
  const options={headers,cache:'no-store'};
  if(body!==undefined){options.method='POST';headers['Content-Type']='application/json';options.body=JSON.stringify(body);}
  let response;try{response=await fetch(api+'/api/'+path,options);}catch{throw Error('No se pudo conectar. Comprueba que el servidor esté disponible.');}
  if(!response.ok){
    const info=await response.json().catch(()=>({}));
    if(response.status===401 && path!=='login'){clearSession();render();}
    throw Error(info.error || 'La acción no se pudo completar.');
  }
  return photo?response.blob():response.json();
}
const dateFmt=new Intl.DateTimeFormat('es-MX',{timeZone:'America/Mexico_City',day:'numeric',month:'long',weekday:'long'});
const start=Date.parse('2026-06-01T13:30:00-06:00');
function elapsed(now){
  const instant=Math.max(start,now.getTime()), date=new Date(instant);
  let months=(date.getUTCFullYear()-2026)*12+date.getUTCMonth()-5;
  const anniversary=m=>Date.UTC(2026,5+m,1,19,30);
  if(instant<anniversary(months))months--;
  const sec=Math.floor((instant-anniversary(months))/1000);
  return [months,Math.floor(sec/86400),Math.floor(sec/3600)%24,Math.floor(sec/60)%60,sec%60];
}
function clock(){
  const now=new Date(), values=elapsed(now);
  $('clock').innerHTML=['meses','días','horas','min','seg'].map((label,i)=>'<span><strong>'+String(values[i]).padStart(2,'0')+'</strong><small>'+label+'</small></span>').join('');
  $('date').textContent=dateFmt.format(now);
}
clock();setInterval(()=>{if(!document.hidden&&document.body.dataset.section==='inicio')clock();},1000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&document.body.dataset.section==='inicio')clock();});
const nicknames=['solecito','mi vida','bombón','mi amor','amor','chocolatito','bebé','pollita','chikilla','pequeña','corazón','amor mío'];
let unusedNames=[],greetingFor;
const diaryDrafts=new Map();
function changeNickname(){
  if(document.hidden || view!=='inicio')return;
  const label=$('nickname');
  if(!unusedNames.length)unusedNames=nicknames.map(n=>state?.name==='Marcos'?({pollita:'pollito',chikilla:'chikillo',pequeña:'pequeño'}[n]||n):n);
  const options=unusedNames.filter(n=>n!==label.textContent);
  const pool=options.length?options:unusedNames;
  const next=pool[Math.floor(Math.random()*pool.length)];
  unusedNames.splice(unusedNames.indexOf(next),1);label.textContent=next;
  if(!matchMedia('(prefers-reduced-motion: reduce)').matches) label.animate([{opacity:.15},{opacity:1}],{duration:380});
}
changeNickname();setInterval(changeNickname,6500);
let transitionId=0, animation;
// Cada apartado tiene su propia entrada para Atrás y Adelante en el celular.
function rememberView(section,game=null,panel=null,fromList=false){
  const url=new URL(location.href);
  if(section==='inicio')url.searchParams.delete('open');else url.searchParams.set('open',section);
  history.pushState({section,game,panel,fromList},'',url);
}
window.addEventListener('popstate',event=>{
  closeMenu();
  const destination=new URLSearchParams(location.search).get('open')||'inicio';
  albumPlan=null;
  if(view==='mundo'&&
     document.querySelector('[data-moving="true"]')&&!confirm('¿Descartar la posición sin guardar?')){
    rememberView(view);return;
  }
  gameEntry=event.state?.game||null;worldEntry=event.state?.panel||null;
  go(destination,true);
});
async function go(next,fromHistory=false){
  const destination=Object.prototype.hasOwnProperty.call(sectionNames,next)?next:'inicio';
  const id=++transitionId;
  animation?.cancel();
  if(destination===view){
    if(!fromHistory&&!gameEntry&&history.state?.game){
      if(history.state.fromList){history.back();return;}
      history.replaceState({section:view},'');render();
    }else if(fromHistory||gameEntry||worldEntry){
      if(!fromHistory)rememberView(destination,gameEntry,worldEntry);
      render();
    }
    window.scrollTo(0,0);return;
  }
  const main=document.querySelector('main');
  const motion=!matchMedia('(prefers-reduced-motion: reduce)').matches;
  if(motion){
    animation=main.animate([{opacity:1,transform:'translateY(0)'},{opacity:0,transform:'translateY(-5px)'}],{duration:115,easing:'ease-in',fill:'both'});
    try{await animation.finished;}catch{return;}
    if(id!==transitionId)return;
    animation.cancel();
  }
  if(!fromHistory)rememberView(destination,gameEntry,worldEntry);
  view=destination;
  render();
  if(view!=='inicio') $('viewTitle').focus({preventScroll:true});
  window.scrollTo(0,0);
  if(motion)animation=main.animate([{opacity:0,transform:"translateY(7px)"},{opacity:1,transform:"none"}],{duration:200,easing:"ease-out"});
  if(token) refresh();
}
// Los mismos dibujos identifican los apartados en las dos filas del encabezado.
const navArt={
 diario:'<rect x="5" y="3" width="15" height="18" rx="3" fill="#f6c7d1"/><path d="M8 3v18M14 16c-7-5-2-9 0-6 3-3 7 1 0 6Z" fill="#fff5f4"/>',
 album:'<rect x="2" y="4" width="20" height="16" rx="3" fill="#e2d6f4"/><path d="m3 17 6-6 5 5 3-3 5 5" fill="#bbcb9e"/><circle cx="16" cy="9" r="2" fill="#ffebac"/>',
 citas:'<path d="M2 5h20v5a2 2 0 0 0 0 4v5H2v-5a2 2 0 0 0 0-4Z" fill="#f8d888"/><path d="M16 5v14" stroke-dasharray="2 3"/><path d="M9 15c-7-5-2-8 0-5 3-3 7 0 0 5Z" fill="#fef8dd"/>',
 pareja:'<path d="M12 21C-8 8 6-1 12 7 18-1 32 8 12 21Z" fill="#edb4cb"/><path d="m6 10 2-2" stroke="white"/>',
 juegos:'<path d="M8 6h8q4 0 5 6l1 5q0 5-6-1H8q-6 6-6 1l1-5q1-6 5-6Z" fill="#b9d8ee"/><path d="M6 11h4m-2-2v4m7-1h.5m2-2h.5" stroke-width="2"/>',
 mundo:'<path d="M4 10v11h16V10L12 3Z" fill="#c9dfa9"/><path d="m2 11 10-9 10 9M9 21v-7h6v7" fill="#f4e5be"/>'
};
for(const button of document.querySelectorAll('header nav [data-go]')){
  const drawing=navArt[button.dataset.go];
  if(drawing)button.insertAdjacentHTML('afterbegin','<svg class="navArt" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="#63494c" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round">'+drawing+'</svg>');
}
const sideMenu=$('sideMenu'),menuToggle=$('menuToggle');
function closeMenu(){if(sideMenu.open)sideMenu.close();}
menuToggle.addEventListener('click',()=>{
  if(!sideMenu.open){sideMenu.showModal();menuToggle.setAttribute('aria-expanded','true');}
});
$('menuClose').addEventListener('click',closeMenu);
sideMenu.addEventListener('close',()=>{menuToggle.setAttribute('aria-expanded','false');});
sideMenu.addEventListener('click',event=>{
  if(event.target===sideMenu){
    const r=sideMenu.getBoundingClientRect();
    if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)closeMenu();
  }
  if(event.target.closest('#session,#pushSettings,#installApp,#updateApp,[data-go]'))closeMenu();
},true);
function login(){closeMenu();$('loginError').textContent='';$('login').showModal();}
function googleMessage(error) {
  const messages={
    'permission-denied':'Esa cuenta no tiene acceso. Elige el correo registrado en miembros.',
    'unavailable':'No se pudo leer tu perfil. Revisa tu conexión y vuelve a entrar.',
    'auth/unauthorized-domain':'Este dominio aún no está autorizado en Firebase.',
    'auth/operation-not-allowed':'El acceso con Google aún no está habilitado en Firebase.',
    'auth/popup-blocked':'Tu navegador bloqueó la ventana. Permite las ventanas emergentes y vuelve a intentarlo.',
    'auth/popup-closed-by-user':'Se cerró la ventana antes de elegir una cuenta.',
    'auth/network-request-failed':'No se pudo conectar con Google. Revisa tu conexión.'
  };
  return messages[error.code] || error.message || 'No se pudo iniciar sesión.';
}
async function prepareGoogleLogin() {
  const form=$('loginForm');
  for(const label of form.querySelectorAll('label')) label.remove();
  const button=form.querySelector('.primary');
  button.textContent='Continuar con Google';
  button.disabled=true;
  try {
    googleAccess=await localModule('./google-access.js');
    googleAccess.watchProfile(name=>{
      if(!name||state?.name!==name)diaryDrafts.clear();
      state=name?{name}:null;
      albumPlan=null;
      selectedPlan=null;
      revealed.clear();
      if(name && $('login').open) $('login').close();
      render();
      if(name && window.FANY_VAPID_KEY){
        localModule('./push-settings.js').then(mod=>{if(state?.name===name){pushModule=mod;mod.connectPush(name,notice);}}).catch(()=>{});
      }else{pushModule?.disconnectPush();$('pushSettings').hidden=true;}
    },error=>{
      const message=googleMessage(error);
      $('loginError').textContent=message;
      if(!$('login').open) notice(message);
    });
    button.disabled=false;
  } catch {
    const message='No se pudo cargar Google. Revisa tu conexión y recarga la página.';
    $('loginError').textContent=message;
    button.textContent='Recargar';
    button.type='button';
    button.addEventListener('click',()=>location.reload(),{once:true});
    button.disabled=false;
  }
}
function prettyDay(day){return new Date(day+'T12:00:00Z').toLocaleDateString('es-MX',{timeZone:'America/Mexico_City',day:'numeric',month:'long',year:'numeric'});}
function diaryHeading(content){
  return '<div class="diaryHeading">'+window.createCatArt('letter','cardCat').outerHTML+''+content+'</div>';
}
function entry(d){
  const opened=d.mine || revealed.has(d.day);
  if(!opened) return diaryHeading('<button class="primary" data-open="'+d.day+'">Dar vuelta a la tarjeta ♡</button>');
  const title=diaryHeading('<h3>'+esc(d.question)+'</h3>');
  if(!d.mine&&d.day!==state.days[0]?.day)return title+'<p class="quiet">Pregunta anterior cerrada.</p>';
  if(!d.mine) return title+(d.partner?'<p class="quiet">Ya hay un sobre esperándote.</p>':'')+
    '<form data-answer="'+d.day+'"><label>Tu respuesta<textarea name="body" maxlength="1600" required></textarea></label><div class="group"><button class="primary">Cerrar mi sobre</button></div></form>';
  return title+d.answers.map(a=>'<p class="entry"><b>'+esc(a.name)+'</b><br>'+esc(a.body??'Prefiero pasar esta pregunta.')+'</p>').join('')+
    (d.partner?'':'<p class="quiet">Tu sobre está guardado. Podremos abrirlo cuando llegue la otra respuesta.</p>');
}
function diary(){
  const [day,...past]=state.days;
  if(!day)return '<article class="panel questionCard">'+diaryHeading('<h3>Nuestro diario</h3>')+(state.name==='Marcos'?'<button class="primary" data-start>Empezar nuestro diario</button>':'<p>Marcos abrirá la primera tarjeta para estrenar el diario.</p>')+'</article>';
  return '<article class="panel questionCard'+(past.length%2?' pale':'')+'"><small>Pregunta pendiente · '+prettyDay(day.day)+'</small><div class="diaryEntry">'+entry(day)+'</div></article>'+
    (past.length?'<h2>Días anteriores</h2>'+past.map((d,i)=>'<details class="questionCard'+((past.length-i)%2?'':' pale')+'" data-day="'+d.day+'"><summary>'+prettyDay(d.day)+' · '+(d.mine&&d.partner?'Dos sobres abiertos':d.mine?'Tu sobre está guardado':'Pendiente')+'</summary><div class="diaryEntry">'+entry(d)+'</div></details>').join(''):'');
}
function plans(){
  const pending=state.plans.filter(p=>!p.done),done=state.plans.filter(p=>p.done);
  const picked=pending.find(p=>p.id===selectedPlan);
  return '<article class="panel sand dateTicket"><div class="dateTicketHeading">'+window.createCatArt('ticket','dateTicketArt').outerHTML+'<h2>¿Qué hacemos hoy?</h2></div>'+(picked?'<h3 class="pickedPlan">'+esc(picked.title)+'</h3>':'<p>Saquemos un boleto con uno de nuestros planes pendientes.</p>')+
    (pending.length?'<button class="primary" data-pick>Que el michi elija ✧</button>':'<p>Agreguen un plan para sacar otro boleto.</p>')+'</article>'+
    '<form class="panel" id="planForm"><label>Nuevo boletito<input maxlength="100" name="title" placeholder="Ir por un helado de chocolate" required></label><button class="secondary">Guardar plan</button></form>'+
    '<article class="panel"><h3>Por hacer · '+pending.length+'</h3>'+(!pending.length?'<p>Ya cumplimos todos los planes. ♡</p>':'')+pending.map(p=>'<div class="plan"><span>'+esc(p.title)+'</span><button class="secondary" data-done="'+esc(p.id)+'">Ya fuimos ♡</button></div>').join('')+'</article>'+
    (done.length?'<details id="pastPlans" class="panel"><summary>Citas que ya hicimos · '+done.length+'</summary>'+done.map(p=>'<div class="plan">'+esc(p.title)+'<button class="backlink" data-addphoto="'+esc(p.id)+'">'+(googleMode?'Foto de la cita':state.photos.some(f=>f.plan===p.id)?'Ver álbum':'Añadir foto')+'</button></div>').join('')+'</details>':'');
}
function album(){
  const photos=state.photos.filter(p=>!fav || p.paws.length===2);
  return '<details id="upload"><summary>Agregar una foto</summary><form id="photoForm"><label>Foto<input type="file" name="file" accept="image/*" required></label><label>Nombre del recuerdo<input name="title" maxlength="100" required></label><label>Cita relacionada<select name="plan"><option value="">Sin cita asociada</option>'+state.plans.filter(p=>p.done&&!state.photos.some(f=>f.plan===p.id)).map(p=>'<option value="'+p.id+'">'+esc(p.title)+'</option>').join('')+'</select></label><button class="primary">Guardar recuerdo</button></form></details>'+
    '<p class="group"><button class="secondary" data-filter="all" aria-pressed="'+!fav+'">Todas</button><button class="secondary" data-filter="both" aria-pressed="'+fav+'">Las que elegimos los dos</button></p>'+
    (photos.length?'<div class="photoGrid">'+photos.map(p=>'<article><img data-photo="'+p.id+'" alt="'+esc(p.title)+'"><h3>'+esc(p.title)+'</h3><p>'+p.paws.map(n=>n==='Fany'?'🌟 Fany':'🥑 Marcos').join(' · ')+'</p><button class="secondary" data-paw="'+p.id+'" aria-pressed="'+p.paws.includes(state.name)+'">'+(p.paws.includes(state.name)?'Quitar mi huellita':'Dejar mi huellita 🐾')+'</button></article>').join('')+'</div>':'<p class="panel">'+(fav?'Aquí aparecerán las fotos que elijamos juntos.':'Nuestro álbum empieza con la primera foto que guardemos juntos.')+'</p>');
}
function showCloudPlans(items,selection){
  state.plans=items;selectedPlan=selection;
  const host=$('content'), oldForm=$('planForm');
  if(!oldForm){host.innerHTML=plans();return;}
  // Mantén el mismo campo de texto mientras el otro celular actualiza los boletos.
  const pastOpen=$('pastPlans')?.open;
  const temp=document.createElement('template');
  temp.innerHTML=plans();
  oldForm.previousElementSibling.replaceWith(temp.content.firstElementChild);
  temp.content.firstElementChild.remove();
  while(oldForm.nextElementSibling)oldForm.nextElementSibling.remove();
  oldForm.after(temp.content);
  if(pastOpen&&$('pastPlans'))$('pastPlans').open=true;
}
function planError(error){
  return error.code==='permission-denied'?'Falta publicar los permisos de Citas en Firebase.':error.message;
}
function render(){
  const version=++diaryViewVersion;
  if(stopDiary){stopDiary();stopDiary=null;}
  if(cloudPlans){cloudPlans.stop();cloudPlans=null;}
  if(stopAlbum){stopAlbum();stopAlbum=null;}
  if(stopCoupleHome){stopCoupleHome();stopCoupleHome=null;}
  $('coupleHome').replaceChildren();$('coupleHome').hidden=true;
  if(stopGames){stopGames();stopGames=null;}
  if(stopWorld){stopWorld();stopWorld=null;}
  if(stopNoteHome){stopNoteHome();stopNoteHome=null;}
  $('noteHome').replaceChildren();$('noteHome').hidden=true;
  releasePhotos();
  $('session').textContent=state?'Cerrar sesión':'Iniciar sesión';
  $('shortcuts').hidden=$('worldSettings').hidden=!googleMode||!state;
  $('sideMenu').classList.toggle('signedIn',!!state);
  $('menuProfile').textContent=state?(state.name==='Marcos'?'🥑 Marcos · Pollito':'🌟 Fany · Pollita'):'Nuestro rinconcito';
  document.body.dataset.section=view;
  document.title='♥ Pollitos ♥ · '+(sectionNames[view]||'Nuestro rinconcito');
  $('home').hidden=view!=='inicio';$('inside').hidden=view==='inicio';
  for(const btn of document.querySelectorAll('nav button[data-go]')) {
    if(btn.dataset.go===view) btn.setAttribute('aria-current','page');else btn.removeAttribute('aria-current');
  }
  if(view==='inicio'){
    if(greetingFor!==state?.name){greetingFor=state?.name;unusedNames=[];changeNickname();}
    clock();$('content').replaceChildren();
    if(googleMode){
      const host=$('coupleHome');host.hidden=false;
      if(!state){
        host.innerHTML='<div class="coupleGuest"><h2>Un poquito más cerca ♡</h2><p>Comparte cómo te sientes y mándale mimos a tu amor.</p><button class="primary" data-login>Entrar a nuestro rinconcito</button></div>';
      }else{
        host.textContent='Preparando nuestros mimitos…';
        const name=state.name;
        localModule('./couple-games.js').then(({openNoteHome})=>{
          if(version===diaryViewVersion&&state?.name===name&&view==='inicio')stopNoteHome=openNoteHome($('noteHome'),name);
        }).catch(()=>{});
        localModule('./couple-home.js').then(({openCoupleHome})=>{
          if(version===diaryViewVersion&&state?.name===name&&view==='inicio')
            stopCoupleHome=openCoupleHome(host,name,notice);
        }).catch(()=>{if(version===diaryViewVersion)host.textContent='No se pudo abrir este rinconcito. Vuelve a entrar.';});
      }
    }
    return;
  }
  $('viewTitle').textContent=sectionNames[view];
  if(!state){
    $('content').innerHTML='<div class="panel soft"><h2>Un lugarcito para nosotros</h2><p>Entra con tu cuenta de Marcos o Fany para abrir este apartado.</p><button class="primary" data-login>Entrar a mi cuenta</button></div>';return;
  }
  if(view==='mundo'){
    if(!googleMode){$('content').textContent='El mundo compartido requiere la aplicación publicada con Firebase.';return;}
    $('content').textContent='Abriendo nuestro mundito…';
    const name=state.name,entry=worldEntry;worldEntry=null;
    localModule('./world.js').then(({openWorld})=>{
      if(version===diaryViewVersion&&state?.name===name&&view==='mundo')stopWorld=openWorld($('content'),name,entry);
    }).catch(()=>{if(version===diaryViewVersion)$('content').textContent='No se pudo abrir nuestro mundito. Recarga la página.';});
    return;
  }
  if(view==='juegos'||view==='pareja'){
    if(!googleMode){$('content').textContent='Los juegos compartidos están disponibles en la aplicación publicada.';return;}
    $('content').textContent='Preparando nuestros juegos…';
    const name=state.name,entry=gameEntry,section=view;gameEntry=null;
    localModule('./couple-games.js').then(({openGames})=>{
      if(version===diaryViewVersion&&state?.name===name&&view===section)stopGames=openGames($('content'),name,entry,section==='pareja'?'pareja':'juegos',game=>rememberView(section,game,null,true));
    }).catch(()=>{if(version===diaryViewVersion)$('content').textContent='No se pudieron abrir los juegos. Recarga la página.';});
    return;
  }
  if(googleMode){
    if(view==='diario'){
      $('content').textContent='Abriendo el diario…';
      localModule('./google-diary.js').then(({openDiary})=>{
        if(version===diaryViewVersion)stopDiary=openDiary($('content'),state.name,diaryDrafts);
      }).catch(()=>{if(version===diaryViewVersion)$('content').textContent='No se pudo abrir el diario. Recarga la página.';});
      return;
    }
    if(view==='citas'){
      $('content').textContent='Buscando nuestros boletitos…';
      localModule('./google-plans.js').then(({connectPlans})=>{
        if(version!==diaryViewVersion)return;
        cloudPlans=connectPlans(state.name,(items,selection)=>{
          if(version===diaryViewVersion)showCloudPlans(items,selection);
        },error=>{
          if(version!==diaryViewVersion)return;
          if(cloudPlans)cloudPlans.stop();
          $('content').textContent=planError(error);
        });
      }).catch(()=>{if(version===diaryViewVersion)$('content').textContent='No se pudieron abrir las citas. Vuelve a entrar al apartado.';});
      return;
    }
    const linkedPlan=albumPlan;albumPlan=null;
    if(!window.FANY_ALBUM_URL){
      $('content').innerHTML='<article class="panel soft"><h2>Nuestro primer recuerdo</h2><p>El álbum estará disponible cuando Marcos conecte la carpeta de Drive.</p></article>';
      return;
    }
    $('content').textContent='Abriendo nuestro álbum…';
    localModule('./google-album.js').then(({openAlbum})=>{
      if(version===diaryViewVersion)stopAlbum=openAlbum($('content'),{name:state.name,plan:linkedPlan,url:window.FANY_ALBUM_URL});
    }).catch(error=>{if(version===diaryViewVersion)$('content').textContent=error.message || 'No se pudo abrir el álbum.';});
    return;
  }
  $('content').innerHTML=view==='diario'?diary():view==='citas'?plans():album();
  for(const img of document.querySelectorAll('[data-photo]')){
    request('photos/'+img.dataset.photo,undefined,true).then(blob=>{
      if(!img.isConnected)return;const url=URL.createObjectURL(blob);urls.add(url);img.src=url;
    }).catch(e=>{if(img.isConnected) notice(e.message);});
  }
}
async function save(path,body){state=await request(path,body);render();}
async function jpeg(file){
  if(!file || file.size>25000000) throw Error('Elige una imagen de menos de 25 MB.');
  const url=URL.createObjectURL(file);
  try{
    const img=new Image();img.src=url;await img.decode();
    const scale=Math.min(1,1400/Math.max(img.width,img.height)),canvas=document.createElement('canvas');
    canvas.width=Math.max(1,Math.round(img.width*scale));canvas.height=Math.max(1,Math.round(img.height*scale));
    const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(img,0,0,canvas.width,canvas.height);
    return canvas.toDataURL('image/jpeg',.78);
  } catch{throw Error('Esa foto no se pudo abrir. Prueba con una imagen JPG o PNG.');}
  finally{URL.revokeObjectURL(url);}
}
document.addEventListener('click',async e=>{
  const b=e.target.closest('button');if(e.defaultPrevented||!b||b.disabled)return;
  // Los módulos manejan sus propios controles: no desbloquearlos desde el gestor global.
  if(!b.matches('[data-go],.close,#session,[data-login],[data-open],[data-start],[data-pick],[data-filter],[data-addphoto],[data-skip],[data-done],[data-paw]'))return;
  const d=b.dataset;
  let locked=false;
  const lock=()=>{b.disabled=true;locked=true;};
  try{
    if(d.go){
      worldEntry=d.go==='mundo'?d.panel||null:null;
      const couple=['nota','galeria','probable','prefieres'];
      const destination=d.go==='juegos'&&couple.includes(d.game)?'pareja':d.go;
      // openGames comprueba los identificadores contra el catálogo de cada apartado.
      gameEntry=['pareja','juegos'].includes(destination)?d.game||null:null;
      return go(destination);
    }
    if(b.matches('.close'))return $('login').close();
    if(b.id==='session'){
      if(googleMode){
        if(!state)return login();
        if(pushModule)await pushModule.beforePushLogout();
        await googleAccess.leave();
        state=null;go('inicio');return;
      }
      if(!token)return login();
      await request('logout',{});clearSession();if(view==='inicio')render();else go('inicio');return;
    }
    if('login' in d)return login();
    if(d.open){
      revealed.add(d.open);
      const holder=b.closest('.diaryEntry');
      holder.innerHTML=entry(state.days.find(x=>x.day===d.open));
      return;
    }
    if('start' in d){if(confirm('¿Abrir hoy la primera pregunta para los dos?'))await save('start-diary',{});return;}
    if('pick' in d && googleMode){lock();await cloudPlans.pick();return;}
    if('pick' in d){let pool=state.plans.filter(p=>!p.done);if(pool.length>1)pool=pool.filter(p=>p.id!==selectedPlan);if(!pool.length){notice('Agrega un plan para sacar un boleto.');return;}selectedPlan=pool[Math.floor(Math.random()*pool.length)].id;return render();}
    if(d.filter){fav=d.filter==='both';return render();}
    if(d.addphoto && googleMode){albumPlan=state.plans.find(p=>p.id===d.addphoto && p.done) || null;await go('album');return;}
    if(d.addphoto){await go('album');const form=$('photoForm');if([...form.plan.options].some(o=>o.value===d.addphoto)){$('upload').open=true;form.plan.value=d.addphoto;}return;}
    if(d.skip){if(!window.confirm('¿Guardar que prefieres pasar esta pregunta?'))return;lock();await save('answer',{day:d.skip,skip:true});}
    if(d.done){
      lock();if(googleMode)await cloudPlans.complete(d.done);else await save('done',{id:Number(d.done)});
      if($('pastPlans'))$('pastPlans').open=true;
    }
    if(d.paw){lock();await save('paw',{id:Number(d.paw),on:b.getAttribute('aria-pressed')!=='true'});}
  }catch(err){notice(err.message);}finally{if(locked)b.disabled=false;}
});
document.addEventListener('submit',async e=>{
  if(e.defaultPrevented)return;
  const f=e.target;
  if(!f.matches('#loginForm,#planForm,#photoForm,form[data-answer]'))return;
  e.preventDefault();const b=e.submitter;if(b?.disabled)return;
  const data=new FormData(f);if(b)b.disabled=true;
  try{
    if(f.id==='loginForm'){
      $('loginError').textContent='';
      if(googleMode){
        if(googleAccess) await googleAccess.enter();
        return;
      }
      const result=await request('login',Object.fromEntries(data));token=result.token;sessionStorage.setItem('fany.session',token);
      state=await request('state');f.reset();$('login').close();if(view==='inicio')go('diario');else render();
    }else if(f.dataset.answer){await save('answer',{day:f.dataset.answer,body:data.get('body')});notice('Tu sobre quedó guardado.');}
    else if(f.id==='planForm'){
      const title=data.get('title');
      if(googleMode){await cloudPlans.add(title);if(f.elements.title.value===title)f.reset();}
      else await save('plans',{title});
      notice('Boletito guardado.');
    }
    else if(f.id==='photoForm'){const plan=data.get('plan');await save('photos',{title:data.get('title'),image:await jpeg(data.get('file')),plan:plan?Number(plan):null});notice('Recuerdo guardado.');}
  }catch(err){if(f.id==='loginForm')$('loginError').textContent=googleMode?googleMessage(err):err.message;else notice(err.message);}
  finally{if(b)b.disabled=false;}
});
async function refresh(){
  if(!token || document.hidden || document.querySelector('#content textarea:focus,#content input:focus,#content select:focus')) return;
  const current=token, before=state;
  try{
    const next=await request('state');
    if(current!==token || before!==state)return;
    // Conservar formularios abiertos al actualizar respuestas desde el otro celular.
    if(document.querySelector('#content details[open]') ||
       [...document.querySelectorAll('#content textarea,#content input:not([type=file])')].some(el=>el.value)) return;
    const changes= !before ||
      (view==='diario' && JSON.stringify(next.days)!==JSON.stringify(before.days)) ||
      (view==='citas' && JSON.stringify([next.plans,next.photos])!==JSON.stringify([before.plans,before.photos])) ||
      (view==='album' && JSON.stringify([next.photos,next.plans])!==JSON.stringify([before.photos,before.plans]));
    state=next;
    if(changes)render();
  }catch(err){if(!before)notice(err.message);}
}
render();
if(googleMode) prepareGoogleLogin();
else {refresh();setInterval(refresh,20000);window.addEventListener('focus',refresh);}
