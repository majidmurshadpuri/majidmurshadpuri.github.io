/* "Image" button: makes a shareable picture of a poem (WhatsApp status / Instagram story 9:16, or post 4:5).
   Everything is drawn in the visitor's own browser; nothing is uploaded. Used by My Poetry, Poetry I Love and Collections. */
var MMImage=(function(){
  var SITE='majidmurshadpuri.github.io',cur=null,ov=null,url=null;
  var FONT={u:'MMUrdu',h:'MMHindi',r:'MMLatin'};
  var BASE={u:66,h:60,r:50},LH={u:1.95,h:1.55,r:1.45};
  function css(){
    if(document.getElementById('mmimg-css'))return;
    var s=document.createElement('style');s.id='mmimg-css';
    s.textContent='.mmimg{position:fixed;inset:0;z-index:130;display:none;align-items:center;justify-content:center;padding:14px;background:rgba(10,8,30,.78)}'+
    '.mmimg.open{display:flex}.mmimg-box{width:min(96vw,460px);max-height:96vh;overflow:auto;background:#1b2552;color:#f3e9d2;border:1px solid #b8862b;border-radius:22px;padding:16px 16px 18px;box-shadow:0 20px 50px rgba(0,0,0,.5);font-family:var(--sans,system-ui)}'+
    '.mmimg-box h3{margin:0 0 10px;text-align:center;font-weight:400;font-size:1.3rem;color:#ffc857;font-family:var(--hand,Georgia,serif)}'+
    '.mmimg-x{float:right;border:0;background:none;color:#f3e9d2;font-size:1.3rem;cursor:pointer}'+
    '.mmimg-pv{display:block;margin:0 auto 12px;max-width:100%;max-height:52vh;border-radius:10px;box-shadow:0 8px 22px rgba(0,0,0,.5)}'+
    '.mmimg-row{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin:8px 0;align-items:center}'+
    '.mmimg-row small{width:100%;text-align:center;opacity:.75}'+
    '.mmimg-c{border:1.5px solid #b8862b;background:transparent;color:#f3e9d2;border-radius:999px;min-width:38px;padding:6px 12px;font-size:.95rem;cursor:pointer}'+
    '.mmimg-c.on{background:#ffc857;color:#1a2140;border-color:#ffc857;font-weight:700}'+
    '.mmimg-go{border:0;border-radius:999px;padding:11px 22px;font-weight:700;font-size:1rem;cursor:pointer;background:#ffc857;color:#1a2140}'+
    '.mmimg-go.g{background:#25d366}.mmimg-note{text-align:center;font-size:.85rem;color:#ffb199;min-height:1.2em;margin:4px 0}';
    document.head.appendChild(s);
  }
  var ORDER=['u','h','r'],NAME={u:'اردو',h:'हिन्दी',r:'Roman'};
  /* draw one line: stretched so every line is exactly T wide (like the website), or plain when it cannot be stretched */
  function line(c,txt,L,y,x0,T,justify,fs){
    var rtl=L==='u';c.direction=rtl?'rtl':'ltr';
    var words=txt.split(/\s+/).filter(Boolean);
    if(!justify||words.length<2){
      var w=c.measureText(txt).width;
      c.textAlign=rtl?'right':'left';c.fillText(txt,rtl?x0+T:x0,y);return;
    }
    var wd=words.map(function(t){return c.measureText(t).width}),sum=wd.reduce(function(a,b){return a+b},0);
    var gap=Math.max(fs*.12,(T-sum)/(words.length-1));
    if(rtl){c.textAlign='right';var x=x0+T;words.forEach(function(t,i){c.fillText(t,x,y);x-=wd[i]+gap})}
    else{c.textAlign='left';var x2=x0;words.forEach(function(t,i){c.fillText(t,x2,y);x2+=wd[i]+gap})}
  }
  /* draw the picture */
  function draw(g,L0,scripts,idx,ratio,poets,title){
    var W=1080,H=ratio==='story'?1920:1350,cv=document.createElement('canvas');cv.width=W;cv.height=H;
    var c=cv.getContext('2d'),story=ratio==='story';
    var bg=c.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#1b2a5e');bg.addColorStop(.55,'#121a42');bg.addColorStop(1,'#0b0f2b');
    c.fillStyle=bg;c.fillRect(0,0,W,H);
    var gl=c.createRadialGradient(W/2,H*.45,40,W/2,H*.45,W*.8);gl.addColorStop(0,'rgba(255,200,87,.16)');gl.addColorStop(1,'rgba(255,200,87,0)');
    c.fillStyle=gl;c.fillRect(0,0,W,H);
    var seed=g.key.length*7919+13;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647}
    for(var i=0;i<70;i++){c.globalAlpha=.15+rnd()*.45;c.fillStyle='#fff3cf';c.beginPath();c.arc(rnd()*W,rnd()*H,.8+rnd()*1.6,0,7);c.fill()}
    c.globalAlpha=1;
    c.strokeStyle='#c99a3a';c.lineWidth=4;c.strokeRect(44,44,W-88,H-88);
    c.lineWidth=1.5;c.strokeStyle='rgba(201,154,58,.7)';c.strokeRect(62,62,W-124,H-124);
    c.fillStyle='#c99a3a';[[44,44],[W-44,44],[44,H-44],[W-44,H-44]].forEach(function(p){c.save();c.translate(p[0],p[1]);c.rotate(Math.PI/4);c.fillRect(-9,-9,18,18);c.restore()});
    /* the writing area hugs the frame: only a small margin */
    var cw=W-2*92,free=!!g.form.free,multi=scripts.length>1,justify=!free;
    var top=story?190:96,labelY=H-(story?150:92),areaBot=labelY-96;
    var lead=scripts[0],showTitle=!g.form.notitle&&title&&title!==((g.couplets[idx[0]][lead]||[])[0]||'');
    var titleH=showTitle?BASE[lead]*.62*1.5+38:0,poetFs=Math.round(BASE[lead]*(lead==='u'?.55:.6)),poetH=poetFs*1.5+56;
    var availH=areaBot-top-titleH-poetH;
    /* natural width of the longest line of each script at its base size */
    var w1={};
    scripts.forEach(function(L){
      c.font=BASE[L]+'px '+FONT[L]+',serif';c.direction=L==='u'?'rtl':'ltr';var m=1;
      idx.forEach(function(k){(g.couplets[k][L]||[]).forEach(function(t){var w=c.measureText(t).width;if(w>m)m=w})});w1[L]=m;
    });
    function heightAt(T){
      var h=0;
      idx.forEach(function(k,bi){
        scripts.forEach(function(L,si){
          var s=Math.min(CAP,T*.985/w1[L]),fs=BASE[L]*s;
          h+=(g.couplets[k][L]||[]).length*fs*LH[L];if(si<scripts.length-1)h+=fs*.35;
        });
        if(bi<idx.length-1)h+=free?BASE[lead]*.9:BASE[lead]*.85;
      });
      return h;
    }
    var T=cw,CAP=3.2,it=0;
    while(heightAt(T)>availH&&it<80&&T>200){T*=.97;it++}
    var fit=heightAt(T)<=availH+1,tot=heightAt(T);
    var y=top+titleH+Math.max(0,(availH-tot)/2);
    c.textBaseline='alphabetic';
    if(showTitle){
      c.fillStyle='#ffc857';c.font=Math.round(BASE[lead]*.62)+'px '+FONT[lead]+',serif';c.direction=lead==='u'?'rtl':'ltr';c.textAlign='center';
      c.fillText(title,W/2,top+titleH-38);
    }
    c.fillStyle='#f6ecd4';
    var left=W/2-cw/2;
    idx.forEach(function(k,bi){
      scripts.forEach(function(L,si){
        var s=Math.min(CAP,T*.985/w1[L]),fs=BASE[L]*s,ls=g.couplets[k][L]||[];
        c.font=fs+'px '+FONT[L]+',serif';
        var x0=W/2-T/2;
        if(free){   /* free verse: not stretched; the block sits flush right (Urdu) or left (others) */
          var bw=0;ls.forEach(function(t){c.direction=L==='u'?'rtl':'ltr';bw=Math.max(bw,c.measureText(t).width)});
          ls.forEach(function(t){y+=fs*LH[L];var tw=c.measureText(t).width;c.direction=L==='u'?'rtl':'ltr';line(c,t,L,y-fs*(LH[L]-1)*.5,W/2-tw/2,tw,false,fs)});
        }else ls.forEach(function(t){y+=fs*LH[L];line(c,t,L,y-fs*(LH[L]-1)*.5,x0,T,justify,fs)});
        if(si<scripts.length-1)y+=fs*.35;
      });
      if(bi<idx.length-1){
        if(free)y+=BASE[lead]*.9;
        else{y+=BASE[lead]*.42;c.fillStyle='#c99a3a';c.save();c.translate(W/2,y);c.rotate(Math.PI/4);c.fillRect(-5,-5,10,10);c.restore();c.fillStyle='#f6ecd4';y+=BASE[lead]*.6}
      }
    });
    /* poet: small, gold, in every chosen script on one line */
    y+=68;
    var segs=scripts.map(function(L){return {L:L,t:poets[L]||''}}).filter(function(x){return x.t});
    var pf=poetFs,SEP=44;
    function pw_(){var w=0;segs.forEach(function(x,i){c.font=Math.round(pf*(x.L==='u'?1:1))+'px '+FONT[x.L]+',serif';c.direction=x.L==='u'?'rtl':'ltr';x.w=c.measureText(x.t).width;w+=x.w});return w+SEP*(segs.length-1)}
    var tw=pw_();while(tw>cw&&pf>20){pf-=2;tw=pw_()}
    var px=W/2-tw/2;
    c.textAlign='left';c.fillStyle='#ffc857';
    segs.forEach(function(x,i){
      c.font=pf+'px '+FONT[x.L]+',serif';c.direction=x.L==='u'?'rtl':'ltr';c.textAlign='left';
      c.fillText(x.t,px,y);px+=x.w;
      if(i<segs.length-1){c.textAlign='center';c.direction='ltr';c.fillStyle='#c99a3a';c.font=Math.round(pf*.6)+'px MMLatin,serif';c.fillText('✦',px+SEP/2,y-pf*.12);c.fillStyle='#ffc857';px+=SEP}
    });
    if(tw+2*150<cw){
      c.strokeStyle='rgba(201,154,58,.8)';c.lineWidth=1.5;c.beginPath();
      c.moveTo(W/2-tw/2-150,y-pf*.3);c.lineTo(W/2-tw/2-30,y-pf*.3);c.moveTo(W/2+tw/2+30,y-pf*.3);c.lineTo(W/2+tw/2+150,y-pf*.3);c.stroke();
    }
    /* website label: small and quiet, inside the frame, clear of the app's overlays */
    c.strokeStyle='rgba(201,154,58,.45)';c.beginPath();c.moveTo(W/2-60,labelY-42);c.lineTo(W/2+60,labelY-42);c.stroke();
    c.direction='ltr';c.textAlign='center';c.fillStyle='rgba(243,233,210,.72)';c.font='italic 32px MMLatin,Georgia,serif';
    c.fillText(SITE,W/2,labelY);
    return {cv:cv,fit:fit,T:T,cw:cw};
  }
  function blob(cv){return new Promise(function(res){cv.toBlob(res,'image/png')})}
  function fname(g,L){return (g.key||'poem')+'-'+L+'.png'}
  function poetsOf(st){var o={};st.scripts.forEach(function(L){o[L]=st.poet(L)});return o}
  function render(){
    var st=cur,r=draw(st.g,st.L,st.scripts,st.idx,st.ratio,poetsOf(st),st.title(st.scripts[0]));
    st.cv=r.cv;
    ov.querySelector('.mmimg-note').textContent=r.fit?'':'This is a lot of text — pick fewer lines for bigger, clearer letters.';
    blob(r.cv).then(function(b){
      st.blob=b;if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(b);ov.querySelector('.mmimg-pv').src=url;
    });
  }
  function build(){
    var st=cur,h='<button class="mmimg-x" type="button" aria-label="Close" data-a="x">✕</button><h3>Picture of this poem</h3>'+
      '<img class="mmimg-pv" alt="Preview of the poem picture">'+
      '<div class="mmimg-row"><small>Script (choose one or more — Urdu first, then Hindi, then Roman)</small>';
    ORDER.forEach(function(L){h+='<button type="button" class="mmimg-c'+(st.scripts.indexOf(L)>=0?' on':'')+'" data-s="'+L+'"'+(st.g.has[L]?'':' disabled style="opacity:.35"')+'>'+NAME[L]+'</button>'});
    h+='</div><div class="mmimg-row"><small>Shape</small><button type="button" class="mmimg-c'+(st.ratio==='story'?' on':'')+'" data-r="story">Status / Story 9:16</button><button type="button" class="mmimg-c'+(st.ratio==='post'?' on':'')+'" data-r="post">Post 4:5</button></div>';
    if(st.g.couplets.length>1){
      h+='<div class="mmimg-row"><small>Which part to show (tap to choose)</small>';
      st.g.couplets.forEach(function(_,k){h+='<button type="button" class="mmimg-c'+(st.idx.indexOf(k)>=0?' on':'')+'" data-k="'+k+'">'+(k+1)+'</button>'});
      h+='</div>';
    }
    h+='<p class="mmimg-note"></p><div class="mmimg-row"><button type="button" class="mmimg-go g" data-a="share">Share</button><button type="button" class="mmimg-go" data-a="save">Save picture</button></div>';
    ov.querySelector('.mmimg-box').innerHTML=h;
  }
  function autoRatio(){
    var st=cur,a=draw(st.g,st.L,st.scripts,st.idx,'post',poetsOf(st),st.title(st.scripts[0]));
    st.ratio=(a.fit&&a.T>=a.cw*.96)?'post':'story';
  }
  /* poetFn(L) / titleFn(L): the poet's name and the title in script L */
  function open(g,L,poetFn,titleFn){
    css();
    var n=0,idx=[],sc=g.has[L]?[L]:[ORDER.filter(function(x){return g.has[x]})[0]||'r'];
    for(var k=0;k<g.couplets.length;k++){var l=(g.couplets[k][sc[0]]||[]).length;if(idx.length&&n+l>8)break;idx.push(k);n+=l}
    cur={g:g,L:L,poet:poetFn,title:titleFn,idx:idx,scripts:sc,ratio:'post'};
    if(!ov){
      ov=document.createElement('div');ov.className='mmimg';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.innerHTML='<div class="mmimg-box"></div>';
      document.body.appendChild(ov);
      ov.addEventListener('click',function(e){
        if(e.target===ov){ov.classList.remove('open');return}
        var b=e.target.closest('button');if(!b||b.disabled)return;
        if(b.dataset.r){cur.ratio=b.dataset.r;ov.querySelectorAll('[data-r]').forEach(function(x){x.classList.toggle('on',x===b)});render();return}
        if(b.dataset.s){
          var L2=b.dataset.s,i=cur.scripts.indexOf(L2);
          if(i>=0){if(cur.scripts.length>1)cur.scripts.splice(i,1)}else cur.scripts.push(L2);
          cur.scripts.sort(function(a,b){return ORDER.indexOf(a)-ORDER.indexOf(b)});
          ov.querySelectorAll('[data-s]').forEach(function(x){x.classList.toggle('on',cur.scripts.indexOf(x.dataset.s)>=0)});
          autoRatio();ov.querySelectorAll('[data-r]').forEach(function(x){x.classList.toggle('on',x.dataset.r===cur.ratio)});render();return;
        }
        if(b.dataset.k!==undefined){
          var k=+b.dataset.k,j=cur.idx.indexOf(k);
          if(j>=0){if(cur.idx.length>1)cur.idx.splice(j,1)}else{cur.idx.push(k);cur.idx.sort(function(a,b){return a-b})}
          ov.querySelectorAll('[data-k]').forEach(function(x){x.classList.toggle('on',cur.idx.indexOf(+x.dataset.k)>=0)});render();return;
        }
        var a=b.dataset.a;
        if(a==='x')ov.classList.remove('open');
        else if(a==='save'||a==='share'){
          if(!cur.blob)return;
          var file=null;try{file=new File([cur.blob],fname(cur.g,cur.scripts.join('')),{type:'image/png'})}catch(x){}
          if(a==='share'&&file&&navigator.canShare&&navigator.canShare({files:[file]})){
            navigator.share({files:[file],title:cur.title(cur.scripts[0])||cur.poet(cur.scripts[0])}).catch(function(){});
          }else{
            var l=document.createElement('a');l.href=url;l.download=fname(cur.g,cur.scripts.join(''));document.body.appendChild(l);l.click();l.remove();
            if(a==='share')ov.querySelector('.mmimg-note').textContent='Saved to your device — open WhatsApp or Instagram and pick it from your gallery.';
          }
        }
      });
      document.addEventListener('keydown',function(e){if(e.key==='Escape')ov.classList.remove('open')});
    }
    var fonts=ORDER.map(function(x){return '40px '+FONT[x]}),smp={u:'ا',h:'अ',r:'A'};
    Promise.all(ORDER.map(function(x){return document.fonts?document.fonts.load('40px '+FONT[x],smp[x]):0})).catch(function(){}).then(function(){autoRatio();build();ov.classList.add('open');render()});
  }
  return {open:open};
})();
