const key='systan-v2';
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(['./','./app.js','./words.js','./index.html'])));
self.onfetch=e=>{let u=new URL(e.request.url);if(u.href.startsWith(self.registration.scope))e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)))}
