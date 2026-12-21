const cacheName='campussync-2'
const assets=['./','index.html','core.js','app.js','inbox.js','calendar.js','sync.js','validate.js','readers.js']
self.oninstall=e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(assets)))
self.onactivate=e=>e.waitUntil((async()=>{
 await caches.delete('campussync-1')
 await self.clients.claim()
})())
self.onfetch=e=>{
 if(e.request.method!=='GET'||!assets.some(a=>new URL(a,self.registration.scope).href===e.request.url))return
 e.respondWith(fetch(e.request).catch(()=>caches.match(e.request)))
}

