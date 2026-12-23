// Bewaart de app zelf op je apparaat, zodat Juna ook zonder internet opent. Jouw gegevens komen hier niet langs.
const VERSIE="__VERSIE__",BESTANDEN=__BESTANDEN__;
addEventListener("install",e=>e.waitUntil(caches.open(VERSIE).then(c=>c.addAll(BESTANDEN.map(u=>new Request(u,{cache:"reload"})))).then(()=>skipWaiting())));
addEventListener("activate",e=>e.waitUntil(caches.keys().then(l=>Promise.all(l.filter(k=>k.startsWith("juna-")&&k!==VERSIE).map(k=>caches.delete(k)))).then(()=>clients.claim())));
addEventListener("fetch",e=>{
  const u=new URL(e.request.url);
  if(e.request.method!=="GET"||u.origin!==location.origin||!u.href.startsWith(registration.scope)) return;
  e.respondWith(caches.open(VERSIE).then(async c=>await c.match(e.request.mode==="navigate"?"./":e.request,{ignoreSearch:true})||fetch(e.request)));
});
addEventListener("notificationclick",e=>{
  e.notification.close();
  e.waitUntil(clients.matchAll({type:"window",includeUncontrolled:true}).then(l=>l[0]?l[0].focus():clients.openWindow("./")));
});
