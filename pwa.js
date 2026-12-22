/* PWA helper for majidmurshadpuri.github.io
   1. Registers the service worker (fast loads, works offline).
   2. Permanent "Install app" button: inside the menu drawer on every page, and under the intro on the home page.
      It hides itself once the site is running as an installed app.
   3. Installed app only: remembers the page you were on, so the app reopens exactly there
      (the scroll place, search words and last-opened card of each page are remembered by site.js;
       the home page's small resume script in index.html sends the app to the remembered page on launch). */
(function(){
  if(!/^https?:$/.test(location.protocol))return;
  if('serviceWorker' in navigator){
    window.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(){})});
  }
  var inFrame=window.top!==window;
  function isStandalone(){return (window.matchMedia&&(matchMedia('(display-mode: standalone)').matches||matchMedia('(display-mode: fullscreen)').matches||matchMedia('(display-mode: minimal-ui)').matches))||navigator.standalone===true}
  var standalone=isStandalone();
  var home=location.pathname==='/'||location.pathname==='/index.html';

  /* ---------- installed app: remember the last page ---------- */
  if(standalone&&!inFrame){
    var LK='mm-app-last';
    var saveLast=function(){
      if(window.__mmResuming)return;
      try{
        var q=location.search.replace(/([?&])source=pwa(&|$)/,function(m,a,b){return b?a:''}).replace(/^&/,'?').replace(/\?$/,'');
        var p=location.pathname+q+location.hash;
        if(location.pathname==='/offline.html'||!/^\/(?!\/)/.test(p))return;
        localStorage.setItem(LK,p);
      }catch(e){}
    };
    saveLast();
    window.addEventListener('hashchange',saveLast);
    window.addEventListener('popstate',saveLast);
    window.addEventListener('pageshow',saveLast);
    document.addEventListener('visibilitychange',function(){if(document.visibilityState==='hidden')saveLast()});
    window.addEventListener('pagehide',saveLast);
    return; /* nothing to install from inside the app */
  }
  if(inFrame)return;

  /* ---------- install button ---------- */
  var deferred=null,btns=[],done=false;
  var css=document.createElement('style');css.id='mm-install-css';
  css.textContent=
    '.mm-hide{display:none!important}'+
    'button.d-install{width:100%;text-align:left;cursor:pointer;font-family:var(--hand,Georgia,serif);font-size:1.1rem;background:rgba(217,180,90,.2);border-color:var(--saffron,#d9b45a)}'+
    '.mm-install-home{display:inline-flex;align-items:center;gap:10px;margin-top:16px;cursor:pointer;border:1.5px solid var(--saffron,#d9b45a);background:rgba(217,180,90,.16);color:var(--ink,#f2e9d6);'+
      'font:700 .95rem var(--sans,system-ui,sans-serif);padding:11px 22px;border-radius:999px;box-shadow:0 8px 20px var(--shadow,rgba(0,0,0,.5));transition:transform .25s,background .25s}'+
    '.mm-install-home:hover{background:var(--saffron,#d9b45a);color:#1a2140;transform:scale(1.04)}'+
    '.mm-ov{position:fixed;inset:0;z-index:300;background:rgba(5,10,25,.7);display:flex;align-items:flex-end;justify-content:center;padding:0}'+
    '.mm-sheet{background:var(--paper,#1d2a52);color:var(--ink,#f2e9d6);border:1px solid var(--gold-line,rgba(217,180,90,.38));border-bottom:0;width:100%;max-width:520px;border-radius:24px 24px 0 0;'+
      'padding:22px 22px max(22px,env(safe-area-inset-bottom));font-family:var(--serif,Georgia,serif);font-size:1.02rem;line-height:1.6;box-shadow:0 -14px 50px rgba(0,0,0,.5)}'+
    '.mm-sheet h3{font-family:var(--hand,Georgia,serif);font-size:1.6rem;margin:0 0 8px;font-weight:700}'+
    '.mm-sheet p{margin:0 0 10px}.mm-sheet .mm-note{color:var(--ink-soft,#b9b2c9);font-size:.92rem}'+
    '.mm-sheet button{margin-top:6px;width:100%;border:0;border-radius:999px;background:var(--saffron,#d9b45a);color:#1a2140;font:700 .95rem var(--sans,system-ui,sans-serif);padding:12px;cursor:pointer}'+
    '@media(min-width:620px){.mm-ov{align-items:center}.mm-sheet{border-radius:24px;border-bottom:1px solid var(--gold-line,rgba(217,180,90,.38))}}';
  document.head.appendChild(css);

  function setHidden(){
    var hide=done||isStandalone();
    btns.forEach(function(b){b.classList.toggle('mm-hide',hide)});
  }
  function platform(){
    var ua=navigator.userAgent||'',ios=/iphone|ipad|ipod/i.test(ua)||(/macintosh/i.test(ua)&&navigator.maxTouchPoints>1);
    var android=/android/i.test(ua);
    if(ios)return /crios|fxios|edgios|opios/i.test(ua)?'ios-other':'ios';
    if(android)return /firefox/i.test(ua)?'android-ff':'android';
    if(/firefox/i.test(ua))return 'desktop-ff';
    if(/safari/i.test(ua)&&!/chrome|chromium|edg|opr/i.test(ua))return 'mac-safari';
    return 'desktop';
  }
  function help(){
    var t={
      'ios':['Tap the <b>Share</b> button (the square with an arrow) in Safari, scroll down and choose <b>Add to Home Screen</b>, then tap <b>Add</b>.'],
      'ios-other':['Tap the <b>Share</b> button, then <b>Add to Home Screen</b>. If you do not see it, open this page in <b>Safari</b> and do the same there.'],
      'android':['Open the browser menu <b>⋮</b> and tap <b>Install app</b> (or <b>Add to Home screen</b>).'],
      'android-ff':['Open the Firefox menu <b>⋮</b> and tap <b>Install</b>.'],
      'desktop-ff':['Firefox on computers cannot install web apps. Open this page in <b>Chrome</b> or <b>Edge</b>, then use the install icon at the right end of the address bar.'],
      'mac-safari':['In Safari choose <b>File → Add to Dock</b>.'],
      'desktop':['Click the <b>install icon</b> at the right end of the address bar, or open the browser menu <b>⋮</b> and choose <b>Install</b> (in Edge: <b>Apps → Install this site as an app</b>).']
    }[platform()];
    var ov=document.createElement('div');ov.className='mm-ov';ov.setAttribute('role','dialog');ov.setAttribute('aria-label','Install app');
    ov.innerHTML='<div class="mm-sheet"><h3>📲 Install this app</h3><p>'+t[0]+'</p>'+
      '<p class="mm-note">Once installed it opens like any other app, and reopens on the page where you left off. If you have already installed it, just open it from your home screen or app list.</p><button type="button">Got it</button></div>';
    function close(){ov.remove();document.removeEventListener('keydown',esc)}
    function esc(e){if(e.key==='Escape')close()}
    ov.addEventListener('click',function(e){if(e.target===ov||e.target.tagName==='BUTTON')close()});
    document.addEventListener('keydown',esc);
    document.body.appendChild(ov);
  }
  function go(){
    if(typeof window.__closeDrawer==='function')window.__closeDrawer();
    if(!deferred){help();return}
    var ev=deferred;deferred=null;
    try{
      ev.prompt();
      ev.userChoice.then(function(c){if(c&&c.outcome==='accepted'){done=true;setHidden()}}).catch(function(){});
    }catch(e){help()}
  }
  function mk(tag,cls,html){var b=document.createElement(tag);b.type='button';b.className=cls;b.innerHTML=html;b.addEventListener('click',go);btns.push(b);return b}

  function build(){
    /* 1. in the menu drawer of every page */
    var dr=document.getElementById('drawer');
    if(dr&&!dr.querySelector('.d-install')){
      var b=mk('button','d-link d-install','<span class="e">📲</span> Install this app');
      var foot=dr.querySelector('.foot');
      foot?dr.insertBefore(b,foot):dr.appendChild(b);
    }
    /* 2. on the home page, right under the intro */
    var intro=document.getElementById('feedIntro');
    if(home&&intro&&!document.querySelector('.mm-install-home')){
      var h=mk('button','mm-install-home','<span>📲</span> Install this site as an app');
      intro.insertAdjacentElement('afterend',h);
    }
    setHidden();
  }
  if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',build);else build();

  window.addEventListener('beforeinstallprompt',function(e){
    e.preventDefault();deferred=e;
    if(home)setTimeout(showPill,4000);
  });
  window.addEventListener('appinstalled',function(){done=true;deferred=null;setHidden();if(pill){pill.remove();pill=null}});
  if(window.matchMedia){try{matchMedia('(display-mode: standalone)').addEventListener('change',setHidden)}catch(e){}}

  /* ---------- friendly one-time nudge on the home page (can be dismissed for 14 days) ---------- */
  var KEY='mm-install-dismissed',DAYS=14,pill=null;
  function dismissed(){try{var t=+localStorage.getItem(KEY)||0;return Date.now()-t<DAYS*864e5}catch(e){return false}}
  function dismiss(){try{localStorage.setItem(KEY,String(Date.now()))}catch(e){}if(pill){pill.remove();pill=null}}
  function showPill(){
    if(pill||done||!home||dismissed()||!deferred)return;
    pill=document.createElement('div');
    pill.setAttribute('role','dialog');pill.setAttribute('aria-label','Install app');
    pill.style.cssText='position:fixed;z-index:115;left:50%;bottom:calc(18px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);display:flex;gap:12px;align-items:center;max-width:min(92vw,520px);background:#1d2a52;color:#f3ecd9;border:1px solid rgba(217,180,90,.45);border-radius:999px;padding:10px 12px 10px 20px;box-shadow:0 16px 36px rgba(0,0,0,.55);font:600 .95rem/1.4 system-ui,sans-serif';
    var span=document.createElement('span');span.textContent='Install this site as an app';pill.appendChild(span);
    var go2=document.createElement('button');go2.type='button';go2.textContent='Install';
    go2.style.cssText='flex:none;border:0;border-radius:999px;background:#d9b45a;color:#1a2140;font:700 .9rem system-ui,sans-serif;padding:9px 18px;cursor:pointer';
    go2.addEventListener('click',function(){if(pill){pill.remove();pill=null}go()});pill.appendChild(go2);
    var x=document.createElement('button');x.type='button';x.setAttribute('aria-label','Dismiss');x.textContent='✕';
    x.style.cssText='flex:none;width:30px;height:30px;border-radius:50%;border:1px solid rgba(217,180,90,.45);background:transparent;color:#f3ecd9;cursor:pointer';
    x.addEventListener('click',dismiss);pill.appendChild(x);
    document.body.appendChild(pill);
  }
  /* iPhone / iPad Safari never fires an install event, so give the same one-time hint there */
  if(home&&(platform()==='ios')&&!dismissed()){
    setTimeout(function(){
      if(pill||done)return;
      pill=document.createElement('div');pill.setAttribute('role','dialog');
      pill.style.cssText='position:fixed;z-index:115;left:50%;bottom:calc(18px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);display:flex;gap:12px;align-items:center;max-width:min(92vw,520px);background:#1d2a52;color:#f3ecd9;border:1px solid rgba(217,180,90,.45);border-radius:999px;padding:10px 12px 10px 20px;box-shadow:0 16px 36px rgba(0,0,0,.55);font:600 .95rem/1.4 system-ui,sans-serif';
      var s=document.createElement('span');s.textContent='To install: tap Share, then “Add to Home Screen”.';pill.appendChild(s);
      var x=document.createElement('button');x.type='button';x.setAttribute('aria-label','Dismiss');x.textContent='✕';
      x.style.cssText='flex:none;width:30px;height:30px;border-radius:50%;border:1px solid rgba(217,180,90,.45);background:transparent;color:#f3ecd9;cursor:pointer';
      x.addEventListener('click',dismiss);pill.appendChild(x);document.body.appendChild(pill);
    },4000);
  }
})();
