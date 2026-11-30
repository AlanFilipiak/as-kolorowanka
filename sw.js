// Pamięć podręczna aplikacji (dane arkusza zawsze z sieci, gdy jest)
const C='kol-mini-68', F=['aktual.js', 'app.css', 'app.js', 'apple-touch-icon.png', 'dane.js', 'dania_wzor.js', 'favicon.ico', 'fonts.css', 'foodcost.js', 'goscie.js', 'hub.js', 'icon-192.png', 'icon-512.png', 'imprezy.js', 'index.html', 'jadlospis.js', 'jsqr.js', 'kuchnia.js', 'lic.js', 'manifest.webmanifest', 'menu.js', 'mini.js', 'nowy.js', 'plan.js', 'platform.js', 'qrcode.js', 'room.js', 'sync.js', 'szwed.js', 'winietki.js', 'wyglad.js', 'wzory_k_img.js', 'xlsx.js'];
self.addEventListener('install',e=>{ e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(f=>'./'+f))).then(()=>self.skipWaiting())); });
self.addEventListener('activate',e=>{ e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim())); });
self.addEventListener('fetch',e=>{ const u=new URL(e.request.url); if(e.request.method!=='GET'||u.origin!==location.origin) return;
  e.respondWith(fetch(e.request).then(r=>{ const cp=r.clone(); caches.open(C).then(c=>c.put(e.request,cp)); return r; }).catch(()=>caches.match(e.request,{ignoreSearch:true}))); });
