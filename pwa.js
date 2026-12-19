/* PWA helper: registers the service worker and offers an "Install app" prompt on the home page. */
(function(){
  if(!/^https?:$/.test(location.protocol))return;
  if('serviceWorker' in navigator){
    window.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(){})});
  }
  var standalone=(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;
  var home=location.pathname==='/'||location.pathname==='/index.html';
  if(standalone||!home||window.top!==window)return;
  var KEY='mm-install-dismissed',DAYS=14;
  try{var t=+localStorage.getItem(KEY)||0;if(Date.now()-t<DAYS*864e5)return}catch(e){}
  var deferred=null,pill=null;
  function dismiss(){try{localStorage.setItem(KEY,String(Date.now()))}catch(e){}if(pill){pill.remove();pill=null}}
  function show(text,onGo){
    if(pill)return;
    pill=document.createElement('div');
    pill.setAttribute('role','dialog');pill.setAttribute('aria-label','Install app');
    pill.style.cssText='position:fixed;z-index:115;left:50%;bottom:calc(18px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);display:flex;gap:12px;align-items:center;max-width:min(92vw,520px);background:#1d2a52;color:#f3ecd9;border:1px solid rgba(217,180,90,.45);border-radius:999px;padding:10px 12px 10px 20px;box-shadow:0 16px 36px rgba(0,0,0,.55);font:600 .95rem/1.4 system-ui,sans-serif';
    var span=document.createElement('span');span.textContent=text;pill.appendChild(span);
    if(onGo){var go=document.createElement('button');go.type='button';go.textContent='Install';
      go.style.cssText='flex:none;border:0;border-radius:999px;background:#d9b45a;color:#1a2140;font:700 .9rem system-ui,sans-serif;padding:9px 18px;cursor:pointer';
      go.addEventListener('click',onGo);pill.appendChild(go)}
    var x=document.createElement('button');x.type='button';x.setAttribute('aria-label','Dismiss');x.textContent='✕';
    x.style.cssText='flex:none;width:30px;height:30px;border-radius:50%;border:1px solid rgba(217,180,90,.45);background:transparent;color:#f3ecd9;cursor:pointer';
    x.addEventListener('click',dismiss);pill.appendChild(x);
    document.body.appendChild(pill);
  }
  window.addEventListener('beforeinstallprompt',function(e){
    e.preventDefault();deferred=e;
    setTimeout(function(){show('Install this site as an app',function(){
      if(!deferred)return;deferred.prompt();
      deferred.userChoice.then(function(){deferred=null;if(pill){pill.remove();pill=null}});
    })},4000);
  });
  window.addEventListener('appinstalled',function(){if(pill){pill.remove();pill=null}});
  var ua=navigator.userAgent||'';
  if(/iphone|ipad|ipod/i.test(ua)&&/safari/i.test(ua)&&!/crios|fxios|edgios/i.test(ua)){
    setTimeout(function(){show('To install: tap Share, then “Add to Home Screen”.',null)},4000);
  }
})();
