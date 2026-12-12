// Pollitos · Álbum privado. Pega este archivo en Código.gs de Google Apps Script.
const ORIGEN_ = 'https://magikgm.github.io';
const BASE_ = 'https://firestore.googleapis.com/v1/projects/para-fany/databases/(default)/documents/';
const CARPETA_ = 'Álbum de Marcos y Fany';
const INDICE_ = 'pollitos-indice.json';

function doGet(e) {
  const canal = String((e.parameter || {}).canal || '');
  if (!/^[a-f0-9]{32}$/.test(canal)) return HtmlService.createHtmlOutput('Álbum de Pollitos. Abre el álbum desde la página de Marcos y Fany.');
  const html = '<!doctype html><meta charset="utf-8"><script>' +
    'const canal='+JSON.stringify(canal)+', sitio='+JSON.stringify(ORIGEN_)+';' +
    'let cliente=null;addEventListener("message",function(e){' +
      'const m=e.data;if(e.origin!==sitio||!m||m.canal!==canal||m.tipo!=="pedido"||!Number.isSafeInteger(m.id))return;' +
      'if(cliente && cliente!==e.source)return;cliente=e.source;' +
      'const enviar=(datos,error)=>cliente.postMessage({tipo:"respuesta",canal,id:m.id,datos,error},sitio);' +
      'google.script.run.withSuccessHandler(r=>enviar(r,null)).withFailureHandler(e=>enviar(null,String(e.message||"No se pudo abrir el álbum."))).album(m.token,m.accion,m.datos);' +
    '});let padre=window.parent;while(padre!==window){padre.postMessage({tipo:"album-listo",canal},sitio);if(padre===padre.parent)break;padre=padre.parent;}' +
    '</script>';
  return HtmlService.createHtmlOutput(html).setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

function documento_(ruta,token) {
  const r=UrlFetchApp.fetch(BASE_+ruta,{headers:{Authorization:'Bearer '+token},muteHttpExceptions:true,followRedirects:false});
  if(r.getResponseCode()!==200) throw Error('Acceso denegado o conexión con Firebase no disponible.');
  return JSON.parse(r.getContentText()).fields || {};
}

function miembro_(token) {
  if(typeof token!=='string' || token.length>10000) throw Error('Inicia sesión en Pollitos.');
  let claims;
  try {
    const partes=token.split('.');
    if(partes.length!==3)throw Error();
    claims=JSON.parse(Utilities.newBlob(Utilities.base64DecodeWebSafe(partes[1])).getDataAsString());
  } catch(e){throw Error('Tu sesión no es válida.');}
  if(claims.iss!=='https://securetoken.google.com/para-fany' || claims.aud!=='para-fany' ||
     claims.email_verified!==true || !claims.firebase || claims.firebase.sign_in_provider!=='google.com' ||
     typeof claims.email!=='string' || claims.email.includes('/')) throw Error('Elige tu cuenta registrada.');
  // Firestore verifica la firma, la caducidad y las reglas de este miembro.
  const perfil=documento_('miembros/'+encodeURIComponent(claims.email.toLowerCase()),token);
  const nombre=perfil.nombre && perfil.nombre.stringValue;
  if(nombre!=='Marcos' && nombre!=='Fany')throw Error('Esta cuenta no tiene acceso al álbum.');
  return nombre;
}

function conBloqueo_(fn) {
  const lock=LockService.getScriptLock();
  lock.waitLock(25000);
  try{return fn();}finally{lock.releaseLock();}
}

function archivos_() {
  const props=PropertiesService.getScriptProperties();
  let id=props.getProperty('carpeta'), carpeta;
  if(id) carpeta=DriveApp.getFolderById(id);
  else {
    const it=DriveApp.getFoldersByName(CARPETA_);
    carpeta=it.hasNext()?it.next():DriveApp.createFolder(CARPETA_);
    if(it.hasNext())throw Error('Hay dos carpetas con el mismo nombre. Conserva un nombre único para el álbum.');
    props.setProperty('carpeta',carpeta.getId());
  }
  if(carpeta.getSharingAccess()!==DriveApp.Access.PRIVATE)throw Error('En Drive, cambia el acceso general de la carpeta del álbum a Restringido.');
  const files=carpeta.getFilesByName(INDICE_);
  const indice=files.hasNext()?files.next():carpeta.createFile(INDICE_,'[]',MimeType.PLAIN_TEXT);
  const rows=JSON.parse(indice.getBlob().getDataAsString());
  return {carpeta,indice,rows};
}

function imagen_(base64,max,nombre) {
  if(typeof base64!=='string'||base64.length>4*Math.ceil(max/3))throw Error('Imagen demasiado grande.');
  const bytes=Utilities.base64Decode(base64);
  function tag(i){return String.fromCharCode.apply(null,bytes.slice(i,i+4));}
  if(bytes.length<16||bytes.length>max||tag(0)!=='RIFF'||tag(8)!=='WEBP')throw Error('Se esperaba una foto WebP.');
  return Utilities.newBlob(bytes,'image/webp',nombre+'.webp');
}

function ficha_(p) {
  return {id:p.id,title:p.title,plan:p.plan,paws:p.paws,created:p.created};
}

function datosImagen_(id,carpeta) {
  const file=DriveApp.getFileById(id), parents=file.getParents();
  if(file.isTrashed() || file.getMimeType()!=='image/webp' || !parents.hasNext() || parents.next().getId()!==carpeta.getId()) {
    throw Error('La imagen ya no está disponible en la carpeta del álbum.');
  }
  const blob=file.getBlob();
  return 'data:image/webp;base64,'+Utilities.base64Encode(blob.getBytes());
}

// Único método de datos accesible al navegador. Todos los métodos auxiliares son privados.
function album(token,accion,datos) {
  const nombre=miembro_(token);
  datos=datos || {};
  if(!['lista','foto','huella','subir','cita'].includes(accion))throw Error('Acción desconocida.');
  if(accion==='subir'){
    const title=typeof datos.title==='string'?datos.title.trim():'';
    if(!title || title.length>100 || !/^[a-f0-9-]{36}$/.test(datos.requestId || ''))throw Error('Revisa el nombre de tu recuerdo.');
    const plan=datos.plan || null;
    if(plan && (typeof plan!=='string'||!/^[\w-]{1,100}$/.test(plan) || documento_('citas/'+plan,token).done?.booleanValue!==true))throw Error('Elige una cita que ya hicieron.');
    const photo=imagen_(datos.image,2000000,'foto'), small=imagen_(datos.thumb,100000,'miniatura');
    return conBloqueo_(()=>{
      const {carpeta,indice,rows}=archivos_();
      const previo=rows.find(p=>p.requestId===datos.requestId && p.autor===nombre);
      if(previo)return ficha_(previo);
      if(plan && rows.some(p=>p.plan===plan))throw Error('Esa cita ya tiene una foto. Vuelve a abrirla desde Citas.');
      const id=Utilities.getUuid();
      const big=carpeta.createFile(photo.setName(id+'.webp'));
      let thumb;
      try {thumb=carpeta.createFile(small.setName(id+'-mini.webp'));}
      catch(error){big.setTrashed(true);throw error;}
      const row={id,title,plan,paws:[],created:Date.now(),autor:nombre,requestId:datos.requestId,image:big.getId(),thumb:thumb.getId()};
      rows.unshift(row);
      indice.setContent(JSON.stringify(rows));
      return ficha_(row);
    });
  }
  if(accion==='huella'){
    if(typeof datos.on!=='boolean')throw Error('Huellita inválida.');
    return conBloqueo_(()=>{
      const {indice,rows}=archivos_(),p=rows.find(r=>r.id===datos.id);
      if(!p)throw Error('Recuerdo no encontrado.');
      p.paws=p.paws.filter(n=>n!==nombre);
      if(datos.on)p.paws.push(nombre);
      indice.setContent(JSON.stringify(rows));
      return ficha_(p);
    });
  }
  const {rows,carpeta}=conBloqueo_(archivos_);
  if(accion==='cita')return fichaOpcional_(rows.find(r=>r.plan===datos.plan));
  if(accion==='foto'){
    const p=rows.find(r=>r.id===datos.id);
    if(!p)throw Error('Recuerdo no encontrado.');
    return {photo:ficha_(p),image:datosImagen_(p.image,carpeta)};
  }
  const filtered=datos.both?rows.filter(p=>p.paws.length===2):rows;
  const start=datos.after?filtered.findIndex(p=>p.id===datos.after)+1:0;
  const page=filtered.slice(start,start+12);
  return {photos:page.map(p=>Object.assign(ficha_(p),{thumb:datosImagen_(p.thumb,carpeta)})),
    next:start+page.length<filtered.length && page.length?page[page.length-1].id:null};
}
function fichaOpcional_(row){return row?ficha_(row):null;}
