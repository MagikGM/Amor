'use strict';
// Solo se guarda una pantalla sin conexión. Nunca se cachean las respuestas,
// fotos, tokens, peticiones a Firebase, Drive ni el código de la app.
const CACHE='pollitos-offline-v3';
const OFFLINE=new URL('./offline.html',self.registration.scope).href;
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.add(new Request(OFFLINE,{cache:'reload'}))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',event=>{
  event.waitUntil(Promise.all([
    caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('pollitos-offline-') && key!==CACHE).map(key=>caches.delete(key)))),
    self.clients.claim()
  ]));
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET')return;
  const url=new URL(req.url),scope=new URL(self.registration.scope);
  if(url.origin!==scope.origin||!url.pathname.startsWith(scope.pathname))return;
  // Revalidar recursos propios; no interceptar Firebase, Drive, FCM ni otras API.
  if(req.mode!=='navigate'){
    if(/\.(?:m?js|css)$/.test(url.pathname))
      event.respondWith(fetch(req,{cache:'no-cache'}));
    return;
  }
  if(![scope.pathname,scope.pathname+'index.html'].includes(url.pathname))return;
  // La página se solicita siempre a la red, evitando el HTML antiguo del caché HTTP.
  event.respondWith(fetch(req,{cache:'no-store'}).catch(async()=>{
    const page=await caches.match(OFFLINE,{cacheName:CACHE});
    return page || new Response('Sin conexión. Vuelve a intentarlo.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
  }));
});

// Solo interceptar los avisos de actualización propios; los demás son de FCM.
self.addEventListener('notificationclick',event=>{
  if(!event.notification.data?.pollitosAppUpdate)return;
  event.stopImmediatePropagation();event.notification.close();
  event.waitUntil((async()=>{
    const windows=await self.clients.matchAll({type:'window',includeUncontrolled:true});
    const app=windows.find(client=>client.url.startsWith(self.registration.scope));
    if(app)return app.focus();
    return self.clients.openWindow(self.registration.scope);
  })());
});

// FCM utiliza este mismo service worker. Sin acceso al SDK la PWA aún abre.
try {
  importScripts('https://www.gstatic.com/firebasejs/12.11.0/firebase-app-compat.js','https://www.gstatic.com/firebasejs/12.11.0/firebase-messaging-compat.js');
  firebase.initializeApp({apiKey:'AIzaSyCHgS6RjgRe55bHnQRZoAYrb9oSUEj-Q40',authDomain:'para-fany.firebaseapp.com',projectId:'para-fany',messagingSenderId:'713506375223',appId:'1:713506375223:web:420dabaf199ddbce25a1b2'});
  firebase.messaging();
} catch(error) { console.warn('Pollitos: mensajería no disponible.'); }
