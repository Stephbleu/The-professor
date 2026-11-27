const PREFIX='theprofessor-', CACHE=PREFIX+'1.0';
const FILES=['./','index.html','app.js','manifest.webmanifest','placeholder.svg','icon-192.png','icon-512.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))).then(async()=>{const c=await caches.open(CACHE);
 // images personnelles : mises en cache si elles existent
 await Promise.allSettled(['accueil.png',...Array.from({length:11},(_,i)=>`note-${i}.png`)].map(f=>c.add(new Request(f,{cache:'reload'}))))}).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith(PREFIX)&&x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim()))});
// Réseau d'abord (mises à jour), cache si hors ligne
self.addEventListener('fetch',e=>{
 if(e.request.method!=='GET'||!e.request.url.startsWith(self.registration.scope))return;
 e.respondWith(fetch(e.request,{cache:'no-cache'}).then(r=>{if(r.ok){const copy=r.clone();e.waitUntil(caches.open(CACHE).then(c=>c.put(e.request,copy)))}return r})
 .catch(()=>caches.open(CACHE).then(c=>c.match(e.request)).then(r=>r||Response.error())));
});
