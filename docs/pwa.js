'use strict';
// Instalación voluntaria, sin pedir notificaciones todavía.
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
  // Solo en el sitio publicado; no interferir con el servidor de desarrollo.
  if(location.protocol==='https:' && location.hostname==='magikgm.github.io' && 'serviceWorker' in navigator){
    navigator.serviceWorker.register('./sw.js',{scope:'./',updateViaCache:'none'})
      .catch(error=>console.warn('Pollitos: no se pudo activar el servicio de la app.',error));
  }
})();
