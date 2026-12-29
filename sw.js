const C='kassa-v1';
const FILES=['./','./index.html','./backend.js','./lib/supabase.js','./lib/xlsx.full.min.js','./lib/golos-cyrillic.woff2','./lib/golos-latin.woff2','./manifest.webmanifest','./icon-180.png','./icon-192.png','./icon-mask.png','./icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(FILES)));self.skipWaiting()});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('kassa-')&&x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
// Сначала сеть, чтобы обновления приходили сразу; без интернета берём сохранённое.
self.addEventListener('fetch',e=>{const u=new URL(e.request.url);if(e.request.method!=='GET'||u.origin!==location.origin)return;
e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();e.waitUntil(caches.open(C).then(x=>x.put(e.request,c)))}return r}).catch(()=>caches.open(C).then(c=>c.match(e.request,{ignoreSearch:true}))))});
