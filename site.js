/* Shared script: stars, menu drawer, scroll reveal, live search, offline cache */
(function(){
  var st=document.getElementById('stars');
  for(var i=0;i<60;i++){var s=document.createElement('i');
    s.style.left=Math.random()*100+'%';s.style.top=Math.random()*70+'%';
    s.style.animationDelay=(Math.random()*3)+'s';s.style.transform='scale('+(0.6+Math.random()*1.2)+')';st.appendChild(s)}
  var burger=document.getElementById('burger'),drawer=document.getElementById('drawer'),
      scrim=document.getElementById('scrim'),dclose=document.getElementById('drawerClose');
  function openD(){drawer.classList.add('open');scrim.classList.add('open');drawer.setAttribute('aria-hidden','false');
    burger.setAttribute('aria-expanded','true');document.body.classList.add('no-scroll');document.dispatchEvent(new Event('drawer:open'))}
  function closeD(){drawer.classList.remove('open');scrim.classList.remove('open');drawer.setAttribute('aria-hidden','true');
    burger.setAttribute('aria-expanded','false');document.body.classList.remove('no-scroll')}
  window.__closeDrawer=closeD;
  burger.addEventListener('click',openD);dclose.addEventListener('click',closeD);scrim.addEventListener('click',closeD);
  document.addEventListener('keydown',function(e){if(e.key==='Escape')closeD()});
  var cards=[].slice.call(document.querySelectorAll('.note'));
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('in');io.unobserve(e.target)}})},{threshold:.15});
    cards.forEach(function(c){io.observe(c)});
  }else{cards.forEach(function(c){c.classList.add('in')})}
  var input=document.getElementById('searchInput'),empty=document.getElementById('empty');
  if(input){input.addEventListener('input',function(){
    var q=input.value.toLowerCase().trim(),shown=0;
    cards.forEach(function(c){var ok=!q||c.textContent.toLowerCase().indexOf(q)>-1;
      c.style.display=ok?'':'none';if(ok){shown++;c.classList.add('in')}});
    if(empty)empty.style.display=shown?'none':'block';
  })}
})();

(function(){
  var top=document.querySelector(".top");if(!top)return;var last=window.scrollY||0;
  addEventListener("scroll",function(){var y=window.scrollY||0;top.classList.toggle("scrolled",y>40);
    if(y>last+8&&y>90)top.classList.add("hide");else if(y<last-8||y<60)top.classList.remove("hide");last=y},{passive:true});
})();

(function(){
  /* keep visited pages, styles, fonts & data in the visitor's browser: fast loads, works offline */
  if('serviceWorker' in navigator && /^https?:$/.test(location.protocol)){
    window.addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(){})});
  }
})();

(function(){
  /* remember where the visitor was on every page (scroll place, search words, card last opened)
     and put them back there next time. Pages that manage this themselves set window.MM_OWN_RESTORE. */
  if(window.MM_OWN_RESTORE||window.top!==window||(document.body&&document.body.hasAttribute('data-no-restore')))return;
  var K='mm-pg:'+location.pathname.replace(/^\/+/,'')+location.search,inp=document.getElementById('searchInput'),S={};
  try{S=JSON.parse(localStorage.getItem(K)||'{}')||{}}catch(e){S={}}
  function put(){try{localStorage.setItem(K,JSON.stringify(S))}catch(e){}}
  function filterNow(){if(inp)inp.dispatchEvent(new Event('input'))}
  if(inp&&S.q){inp.value=S.q;filterNow()}
  var restoring=!location.hash&&(S.y>0||S.h),t=0;
  function place(){
    var c=null;
    if(S.h){var as=document.querySelectorAll('a[href]');for(var i=0;i<as.length;i++){if(as[i].getAttribute('href')===S.h&&as[i].offsetParent){c=as[i];break}}}
    if(c){var card=c.closest('.note,.gcard,.card,.row,li')||c;card.scrollIntoView({block:'center'});card.classList.add('in');return true}
    if(S.y>0){window.scrollTo(0,S.y);return Math.abs(window.pageYOffset-S.y)<4}
    return true;
  }
  if(restoring){
    var n=0,iv=setInterval(function(){n++;if(place()||n>12){clearInterval(iv);restoring=false}},150);
    window.addEventListener('wheel',function(){clearInterval(iv);restoring=false},{passive:true,once:true});
    window.addEventListener('touchstart',function(){clearInterval(iv);restoring=false},{passive:true,once:true});
  }
  addEventListener('scroll',function(){if(restoring)return;clearTimeout(t);t=setTimeout(function(){S.y=window.pageYOffset;put()},250)},{passive:true});
  if(inp)inp.addEventListener('input',function(){S.q=inp.value;put()});
  document.addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('a[href]');if(!a)return;
    var h=a.getAttribute('href');if(!h||h.charAt(0)==='#'||/^(mailto|tel|javascript)/i.test(h))return;
    S.h=h;S.y=window.pageYOffset;put();
  },true);
  addEventListener('pagehide',function(){if(!restoring){S.y=window.pageYOffset;put()}});
})();

(function(){
  /* shared pager: Prev / Next, page counter, "show N per page" (typed by the visitor) and Go to First / Last / a typed page number */
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  window.MMPager={render:function(el,o){
    var per=Math.max(1,o.per|0||10),total=o.total|0,pages=Math.max(1,Math.ceil(total/per)),page=Math.min(Math.max(1,o.page|0||1),pages);
    if(!total){el.innerHTML='';el.hidden=true;return}
    el.hidden=false;
    var a=(page-1)*per+1,b=Math.min(total,page*per),h='';
    if(pages>1)h+='<div class="mmpg-row"><button type="button" class="mmpg-b" data-a="prev"'+(page<=1?' disabled':'')+'>← Prev</button>'+
      '<span class="mmpg-info">Page '+page+' of '+pages+'<small>'+a+'–'+b+' of '+total+'</small></span>'+
      '<button type="button" class="mmpg-b on" data-a="next"'+(page>=pages?' disabled':'')+'>Next →</button></div>';
    h+='<div class="mmpg-row mmpg-opts"><label>Show <input type="number" inputmode="numeric" class="mmpg-per" min="1" max="200" value="'+per+'" aria-label="Cards per page"> per page</label>';
    if(pages>1)h+='<label>Go to <select class="mmpg-sel" aria-label="Go to page"><option value="">Choose…</option><option value="first">First page</option><option value="last">Last page</option><option value="n">Enter page no.</option></select></label>'+
      '<span class="mmpg-n" hidden><input type="number" inputmode="numeric" class="mmpg-pn" min="1" max="'+pages+'" placeholder="1–'+pages+'" aria-label="Page number"><button type="button" class="mmpg-b on" data-a="go">Go</button></span>';
    h+='</div>';
    el.innerHTML=h;
    function to(p){p=Math.min(pages,Math.max(1,p|0));if(p!==page)o.onPage(p)}
    el.onclick=function(e){var bt=e.target.closest('[data-a]');if(!bt||bt.disabled)return;var x=bt.getAttribute('data-a');
      if(x==='prev')to(page-1);else if(x==='next')to(page+1);else if(x==='go'){var v=parseInt(el.querySelector('.mmpg-pn').value,10);if(v)to(v)}};
    var pe=el.querySelector('.mmpg-per');
    function setPer(){var n=parseInt(pe.value,10);if(!n||n<1)n=per;n=Math.min(200,n);if(n!==per)o.onPer(n);else pe.value=per}
    pe.addEventListener('change',setPer);pe.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();setPer()}});
    var sel=el.querySelector('.mmpg-sel');
    if(sel){
      var box=el.querySelector('.mmpg-n'),pn=el.querySelector('.mmpg-pn');
      sel.addEventListener('change',function(){
        if(sel.value==='first'){to(1);sel.value=''}
        else if(sel.value==='last'){to(pages);sel.value=''}
        else if(sel.value==='n'){box.hidden=false;pn.focus()}
        else box.hidden=true;
      });
      pn.addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();var v=parseInt(pn.value,10);if(v)to(v)}});
    }
  }};
})();
