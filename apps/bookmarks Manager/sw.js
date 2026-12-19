/* Bookmarks Manager — works offline. Pages: fresh from the network first (so updates reach you), saved copy if offline.
   Styles, scripts, fonts, icons: saved copy first, refreshed quietly. (Replaces the older bookmark-manager-v1 cache.) */
var V='bookmarks-v3';
var CORE=['./','manifest.json','icon-192.png','icon-512.png','/site.css','/site.js',
  '/fonts/cormorant-garamond-latin-600-normal.woff2','/fonts/cormorant-garamond-latin-700-normal.woff2',
  '/fonts/newsreader-latin-400-normal.woff2','/fonts/newsreader-latin-400-italic.woff2','/fonts/newsreader-latin-700-normal.woff2',
  '/fonts/inter-latin-600-normal.woff2','/fonts/inter-latin-700-normal.woff2'];
self.addEventListener('install',function(e){
  e.waitUntil(caches.open(V).then(function(c){return Promise.all(CORE.map(function(u){return c.add(u).catch(function(){})}))}).then(function(){return self.skipWaiting()}));
});
self.addEventListener('activate',function(e){
  e.waitUntil(caches.keys().then(function(ks){return Promise.all(ks.filter(function(k){return k!==V}).map(function(k){return caches.delete(k)}))}).then(function(){return self.clients.claim()}));
});
function put(req,res){if(res&&res.ok){var cp=res.clone();caches.open(V).then(function(c){c.put(req,cp)})}return res}
self.addEventListener('fetch',function(e){
  var req=e.request;if(req.method!=='GET')return;
  var url=new URL(req.url);if(url.origin!==location.origin)return;
  var page=req.mode==='navigate'||/\.(html|json)$/.test(url.pathname)||/\/$/.test(url.pathname);
  if(page){
    e.respondWith(new Promise(function(resolve){
      var done=false,timer=setTimeout(function(){caches.match(req).then(function(m){if(m&&!done){done=true;resolve(m)}})},3000);
      fetch(req).then(function(res){clearTimeout(timer);put(req,res);if(!done){done=true;resolve(res)}}).catch(function(){
        clearTimeout(timer);caches.match(req).then(function(m){if(!done){done=true;resolve(m||new Response('You are offline, and this page has not been opened before.',{status:503,headers:{'Content-Type':'text/plain'}}))}});
      });
    }));
  }else{
    e.respondWith(caches.match(req).then(function(m){
      var net=fetch(req).then(function(res){return put(req,res)}).catch(function(){return m});
      return m||net;
    }));
  }
});
