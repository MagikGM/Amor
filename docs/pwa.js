'use strict';
// Instalación voluntaria y actualización sin borrar datos ni permisos.
(() => {
  const button=document.getElementById('installApp');
  let prompt=null;
  const standalone=()=>matchMedia('(display-mode: standalone)').matches || navigator.standalone===true;
  window.addEventListener('beforeinstallprompt',event=>{
    if(standalone())return;
    event.preventDefault();prompt=event;button.hidden=false;
  });
  window.addEventListener('appinstalled',()=>{prompt=null;button.hidden=true;});
  button.addEventListener('click',async()=>{
    if(!prompt)return;
    const request=prompt;prompt=null;button.hidden=true;
    try{await request.prompt();await request.userChoice;}catch(error){console.warn('Instalación:',error);}
  });
  const update=document.getElementById('updateApp');
  const build=document.querySelector('meta[name="pollitos-version"]')?.content;
  const root=new URL('./',location.href);
  const validVersion=value=>typeof value==='string' && /^\d+\.\d+\.\d+$/.test(value);
  function compare(a,b){
    if(!validVersion(a)||!validVersion(b))throw Error('Versión no válida');
    const left=a.split('.').map(Number),right=b.split('.').map(Number);
    for(let i=0;i<3;i++)if(left[i]!==right[i])return Math.sign(left[i]-right[i]);
    return 0;
  }
  let registration=null,lastCheck=0,inFlight=null,manual=false,available=null,announced=null,nativePending=null,nativeAnnounced=null;
  const say=message=>{
    if(typeof window.notice==='function')window.notice(message);
    else document.getElementById('notice').textContent=message;
  };
  function label(){
    if(!update)return;
    update.disabled=manual;
    update.textContent=manual?'↻ Buscando actualización…':available?'♡ Actualizar a '+available:'↻ Buscar actualización';
  }
  // El éxito solo se anuncia al cargar realmente la versión solicitada (o una superior).
  const arrived=new URL(location.href);
  const target=arrived.searchParams.get('pollitosUpdate');
  if(target!==null){
    try{
      if(compare(build,target)>=0)say('✓ Pollitos se actualizó con éxito. Versión '+build+' ♡');
      else say('No se pudo actualizar Pollitos. Vuelve a intentarlo.');
    }catch{say('No se pudo actualizar Pollitos. Vuelve a intentarlo.');}
    arrived.searchParams.delete('pollitosUpdate');arrived.searchParams.delete('actualizar');
    try{history.replaceState(history.state,'',arrived.href);}catch{}
  }
  async function remoteVersion(){
    const url=new URL('index.html',root);
    url.searchParams.set('versionCheck',Date.now().toString(36));
    const controller=new AbortController(),timeout=setTimeout(()=>controller.abort(),12000);
    try{
      const response=await fetch(url.href,{cache:'no-store',credentials:'same-origin',signal:controller.signal});
      if(!response.ok)throw Error('HTTP '+response.status);
      const html=await response.text();
      const doc=new DOMParser().parseFromString(html,'text/html');
      const version=doc.querySelector('meta[name="pollitos-version"]')?.content;
      if(!validVersion(version))throw Error('No se encontró la versión publicada');
      return version;
    }finally{clearTimeout(timeout);}
  }
  function readVersion(){
    if(!inFlight){
      lastCheck=Date.now();
      inFlight=remoteVersion().finally(()=>{inFlight=null;});
    }
    return inFlight;
  }
  async function announce(version){
    if(announced!==version){
      announced=version;
      say('♡ ¡Hay una nueva actualización de Pollitos! Versión '+version+'. Abre el menú para actualizar.');
    }
    // Una notificación del teléfono por versión, sin solicitar permisos inesperadamente.
    if(!registration?.active||!('Notification' in window)||Notification.permission!=='granted'||nativePending===version||nativeAnnounced===version)return;
    nativePending=version;
    try{
      const key='pollitos.updateNotified';
      try{const last=localStorage.getItem(key);if(validVersion(last)&&compare(last,version)>=0){nativeAnnounced=version;return;}}catch{}
      await registration.showNotification('¡Pollitos tiene una actualización! ♡',{
        body:'La versión '+version+' ya está disponible. Abre Pollitos para actualizar.',
        icon:new URL('icons/pollitos-192.png',root).href,
        tag:'pollitos-app-update-'+version,
        data:{pollitosAppUpdate:true,url:root.href}
      });
      nativeAnnounced=version;
      try{localStorage.setItem(key,version);}catch{}
    }catch(error){console.warn('Pollitos: no se pudo mostrar el aviso del teléfono.',error);}
    finally{if(nativePending===version)nativePending=null;}
  }
  async function checkUpdate(){
    if(document.hidden||manual||Date.now()-lastCheck<60000)return;
    try{
      const version=await readVersion();
      if(manual)return;
      if(compare(version,build)>0){
        available=version;label();await announce(version);
      }
    }catch(error){console.warn('Pollitos: no se pudo comprobar la actualización.',error);}
    // El service worker se actualiza aparte; un cambio de HTML no depende de que cambie sw.js.
    if(registration)registration.update().catch(error=>console.warn('Pollitos: service worker.',error));
  }
  update?.addEventListener('click',async()=>{
    if(manual)return;
    manual=true;label();say('Buscando actualizaciones…');
    try{
      const version=await readVersion(),comparison=compare(version,build);
      if(comparison<0)throw Error('La versión publicada es anterior a la instalada');
      if(comparison===0){
        available=null;
        say('✓ No se encontró ninguna actualización disponible. Ya tienes la última versión.');
        return;
      }
      available=version;
      const url=new URL(location.href);
      const section=document.body.dataset.section;
      if(section&&section!=='inicio')url.searchParams.set('open',section);
      else url.searchParams.delete('open');
      url.searchParams.set('pollitosUpdate',version);
      url.searchParams.set('actualizar',Date.now().toString(36));
      say('Actualizando Pollitos…');
      location.replace(url.href);
    }catch(error){
      say('No se pudo actualizar Pollitos. Revisa tu conexión e inténtalo de nuevo.');
      console.warn('Pollitos: error al actualizar.',error);
    }finally{manual=false;label();}
  });
  // Solo el sitio publicado usa el service worker; la comprobación por versión también
  // funciona sin él. Nunca se recarga automáticamente mientras alguien escribe o juega.
  if(location.protocol==='https:' && location.hostname==='magikgm.github.io' && 'serviceWorker' in navigator){
    navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'})
      .then(r=>{registration=r;if(available)announce(available);checkUpdate();})
      .catch(error=>console.warn('Pollitos: no se pudo activar el servicio de la app.',error));
  }
  window.addEventListener('pageshow',checkUpdate);
  window.addEventListener('focus',checkUpdate);
  document.addEventListener('visibilitychange',checkUpdate);
  setInterval(checkUpdate,60000);
  checkUpdate();
})();
