// Transporte HTTPS entre Pollitos y Apps Script, sin iframe ni cookies de terceros.
export function driveConnection(url, getToken) {
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url)) {
    throw Error('Falta conectar la dirección de Google Drive del álbum.');
  }
  let closed=false;
  const pending=new Set();
  return {
    async call(action,data={}){
      if(closed)throw Error('Se cerró el álbum.');
      const token=await getToken();
      if(closed || !token)throw Error('Vuelve a entrar al álbum.');
      const controller=new AbortController();
      pending.add(controller);
      const timer=setTimeout(()=>controller.abort(),95000);
      try{
        let response;
        try{
          // text/plain evita la solicitud OPTIONS previa que Apps Script no admite.
          // El token viaja en el cuerpo HTTPS, nunca en la URL.
          response=await fetch(url,{
            method:'POST',
            mode:'cors',
            credentials:'omit',
            redirect:'follow',
            referrerPolicy:'no-referrer',
            headers:{'Content-Type':'text/plain;charset=UTF-8'},
            body:JSON.stringify({token,accion:action,datos:data}),
            signal:controller.signal
          });
        }catch(error){
          if(controller.signal.aborted)throw error;
          throw Error('No se pudo conectar por HTTPS con Drive. Comprueba que Apps Script tenga la versión HTTP v2 publicada y acceso para Cualquier persona.');
        }
        if(!response.ok)throw Error('Apps Script respondió con el estado HTTP '+response.status+'. Revisa la implementación.');
        let result;
        try{result=await response.json();}
        catch(error){
          if(controller.signal.aborted)throw error;
          throw Error('Apps Script no devolvió los datos del álbum. Publica la versión HTTP v2 de Album.gs.');
        }
        if(!result || result.ok!==true){
          throw Error(typeof result?.error==='string'?result.error:'Respuesta inválida del álbum.');
        }
        return result.datos;
      }catch(error){
        if(controller.signal.aborted)throw Error(closed?'Se cerró el álbum.':'Drive está tardando. Puedes volver a intentarlo.');
        throw error;
      }finally{
        clearTimeout(timer);
        pending.delete(controller);
      }
    },
    close(){
      closed=true;
      for(const controller of pending)controller.abort();
      pending.clear();
    }
  };
}
