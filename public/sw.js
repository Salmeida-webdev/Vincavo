const CACHE='vincavo-shell-v3';
const SHELL=['/','/style.css','/app.js','/qr.js','/landing.js','/catalog-data.js','/manifest.webmanifest','/assets/brand-mark.png','/assets/brand-word.png','/assets/icon-192.png','/assets/icon-512.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('vincavo-shell-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(u.origin!==self.location.origin||e.request.method!=='GET'||u.pathname.startsWith('/api/'))return;
 // Versioned application shell is refreshed in the background.
 e.respondWith(caches.open(CACHE).then(async cache=>{
  const cached=await cache.match(e.request);
  const update=fetch(e.request).then(r=>{if(r.ok)cache.put(e.request,r.clone()).catch(()=>{});return r});
  if(cached){e.waitUntil(update.catch(()=>{}));return cached}
  return update.catch(()=>e.request.mode==='navigate'?cache.match('/'):Response.error());
 }));
});
