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
  let registration=null,lastCheck=0;
  function checkUpdate(){
    if(!registration||document.hidden||Date.now()-lastCheck<60000)return;
    lastCheck=Date.now();
    registration.update().catch(error=>console.warn('Pollitos: no se pudo comprobar la actualización.',error));
  }
  // Una URL de navegación nueva evita una copia HTTP antigua, sin cambiar de origen
  // ni borrar sesión, suscripciones, datos de Firebase o permisos del teléfono.
  update?.addEventListener('click',()=>{
    const url=new URL(location.href);
    url.searchParams.set('actualizar',Date.now().toString(36));
    location.replace(url.href);
  });
  // Solo en el sitio publicado; no interferir con el servidor de desarrollo.
  if(location.protocol==='https:' && location.hostname==='magikgm.github.io' && 'serviceWorker' in navigator){
    navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'})
      .then(r=>{registration=r;checkUpdate();})
      .catch(error=>console.warn('Pollitos: no se pudo activar el servicio de la app.',error));
    window.addEventListener('pageshow',checkUpdate);
    document.addEventListener('visibilitychange',checkUpdate);
  }
})();
