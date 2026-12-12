// Enlace privado entre la página y la implementación de Apps Script del propietario.
export function driveConnection(url, getToken) {
  if (!/^https:\/\/script\.google\.com\/macros\/s\/[A-Za-z0-9_-]+\/exec$/.test(url)) {
    throw Error('Falta conectar la dirección de Google Drive del álbum.');
  }
  const channel=Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,'0')).join('');
  const frame=document.createElement('iframe');
  frame.hidden=true;frame.title='Conexión con el álbum';frame.referrerPolicy='no-referrer';
  const pending=new Map();
  let peer=null, origin='', sequence=0, closed=false;
  let resolveReady,rejectReady;
  const ready=new Promise((ok,no)=>{resolveReady=ok;rejectReady=no;});
  ready.catch(()=>{});
  const timer=setTimeout(()=>rejectReady(Error('Drive no respondió. Revisa la implementación del álbum y vuelve a entrar.')),50000);

  function belongsToFrame(source) {
    for(let level=0;source && level<8;level++){
      if(source===frame.contentWindow)return true;
      if(source===source.parent)return false;
      source=source.parent;
    }
    return false;
  }
  function receive(e) {
    const msg=e.data;
    if(!msg || msg.canal!==channel || !e.source)return;
    if(msg.tipo==='album-listo' && !peer){
      if(!/^https:\/\/(?:[a-z0-9-]+[.-])?script\.googleusercontent\.com$/.test(e.origin) &&
         e.origin!=='https://script.google.com')return;
      if(!belongsToFrame(e.source))return;
      peer=e.source;origin=e.origin;clearTimeout(timer);resolveReady();return;
    }
    if(msg.tipo!=='respuesta' || e.source!==peer || e.origin!==origin)return;
    const request=pending.get(msg.id);if(!request)return;
    pending.delete(msg.id);clearTimeout(request.timeout);
    if(msg.error)request.no(Error(String(msg.error)));else request.ok(msg.datos);
  }
  window.addEventListener('message',receive);
  frame.src=url+'?canal='+channel;document.body.append(frame);
  return {
    async call(action,data={}){
      await ready;
      const token=await getToken();
      if(closed || !token)throw Error('Vuelve a entrar al álbum.');
      const id=++sequence;
      return new Promise((ok,no)=>{
        const timeout=setTimeout(()=>{pending.delete(id);no(Error('Drive está tardando. Puedes volver a intentarlo.'));},95000);
        pending.set(id,{ok,no,timeout});
        peer.postMessage({tipo:'pedido',canal:channel,id,token,accion:action,datos:data},origin);
      });
    },
    close(){
      closed=true;clearTimeout(timer);rejectReady(Error('Se cerró el álbum.'));
      window.removeEventListener('message',receive);frame.remove();
      for(const request of pending.values()){clearTimeout(request.timeout);request.no(Error('Se cerró el álbum.'));}
      pending.clear();peer=null;
    }
  };
}
