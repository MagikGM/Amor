'use strict';
// Solo se guarda una pantalla sin conexión. Nunca se cachean las respuestas,
// fotos, tokens, peticiones a Firebase, Drive ni el código de la app.
const CACHE='pollitos-offline-v1';
const OFFLINE=new URL('./offline.html',self.registration.scope).href;
self.addEventListener('install',event=>{
  event.waitUntil(caches.open(CACHE).then(cache=>cache.add(OFFLINE)));
});
self.addEventListener('activate',event=>{
  event.waitUntil(Promise.all([
    caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('pollitos-offline-') && key!==CACHE).map(key=>caches.delete(key)))),
    self.clients.claim()
  ]));
});
self.addEventListener('fetch',event=>{
  const req=event.request;
  if(req.method!=='GET' || req.mode!=='navigate')return;
  const url=new URL(req.url),scope=new URL(self.registration.scope);
  if(url.origin!==scope.origin || ![scope.pathname,scope.pathname+'index.html'].includes(url.pathname))return;
  event.respondWith(fetch(req).catch(async()=>{
    const page=await caches.match(OFFLINE,{cacheName:CACHE});
    return page || new Response('Sin conexión. Vuelve a intentarlo.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});
  }));
});

// FCM utiliza este mismo service worker. Sin acceso al SDK la PWA aún abre.
try {
  importScripts('https://www.gstatic.com/firebasejs/12.11.0/firebase-app-compat.js','https://www.gstatic.com/firebasejs/12.11.0/firebase-messaging-compat.js');
  firebase.initializeApp({apiKey:'AIzaSyCHgS6RjgRe55bHnQRZoAYrb9oSUEj-Q40',authDomain:'para-fany.firebaseapp.com',projectId:'para-fany',messagingSenderId:'713506375223',appId:'1:713506375223:web:420dabaf199ddbce25a1b2'});
  firebase.messaging();
} catch(error) { console.warn('Pollitos: mensajería no disponible.'); }
