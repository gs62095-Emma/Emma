const C='kingdom-v4';const F=['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'giraffe.png', 'g12/index.html', 'g3/index.html', 'g4/index.html', 'g5/index.html', 'g6/index.html', 'cloud/sync.js', 'cloud/sync-config.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{if(e.request.method!=='GET')return;e.respondWith(caches.match(e.request,{ignoreSearch:true}).then(r=>r||fetch(e.request)))});
