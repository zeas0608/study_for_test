const key='systan-recall1';
self.oninstall=e=>e.waitUntil(caches.open(key).then(c=>c.addAll(['./','./drill.js?v=1','./app.js?v=recall1','./words.js','./index.html'])));
self.onfetch=e=>{let u=new URL(e.request.url);if(u.href.startsWith(self.registration.scope))e.respondWith(fetch(e.request).catch(()=>caches.open(key).then(c=>c.match(e.request,{ignoreSearch:true}))))}
