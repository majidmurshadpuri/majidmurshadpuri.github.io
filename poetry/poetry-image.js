/* "Image" button: makes a shareable picture of a poem (WhatsApp status / Instagram story 9:16, or post 4:5).
   Everything is drawn in the visitor's own browser; nothing is uploaded. Used by My Poetry, Poetry I Love and Collections. */
var MMImage=(function(){
  var SITE='majidmurshadpuri.github.io',cur=null,ov=null,url=null;
  var FONT={u:'MMUrdu',h:'MMHindi',r:'MMLatin'};
  var BASE={u:66,h:60,r:50},LH={u:2.0,h:1.62,r:1.5};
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
  function wrapLines(ctx,txt,maxW){return [txt]}
  /* draw the picture */
  function draw(g,L,idx,ratio,poet,title){
    var W=1080,H=ratio==='story'?1920:1350,cv=document.createElement('canvas');cv.width=W;cv.height=H;
    var c=cv.getContext('2d');
    /* background: deep navy with a soft glow and a few stars */
    var bg=c.createLinearGradient(0,0,0,H);bg.addColorStop(0,'#1b2a5e');bg.addColorStop(.55,'#121a42');bg.addColorStop(1,'#0b0f2b');
    c.fillStyle=bg;c.fillRect(0,0,W,H);
    var gl=c.createRadialGradient(W/2,H*.42,40,W/2,H*.42,W*.8);gl.addColorStop(0,'rgba(255,200,87,.16)');gl.addColorStop(1,'rgba(255,200,87,0)');
    c.fillStyle=gl;c.fillRect(0,0,W,H);
    var seed=g.key.length*7919+13;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647}
    for(var i=0;i<70;i++){c.globalAlpha=.15+rnd()*.5;c.fillStyle='#fff3cf';c.beginPath();c.arc(rnd()*W,rnd()*H,.8+rnd()*1.8,0,7);c.fill()}
    c.globalAlpha=1;
    /* gold double frame (kept well inside the edges so a crop never touches it) */
    c.strokeStyle='#c99a3a';c.lineWidth=4;c.strokeRect(44,44,W-88,H-88);
    c.lineWidth=1.5;c.strokeStyle='rgba(201,154,58,.7)';c.strokeRect(62,62,W-124,H-124);
    c.fillStyle='#c99a3a';[[44,44],[W-44,44],[44,H-44],[W-44,H-44]].forEach(function(p){c.save();c.translate(p[0],p[1]);c.rotate(Math.PI/4);c.fillRect(-9,-9,18,18);c.restore()});
    var story=ratio==='story',top=story?270:150,bot=story?330:190;   /* story: keep clear of the app's top bar and reply bar */
    var cw=W-220,fam=FONT[L]+',serif';
    var blocks=idx.map(function(k){return g.couplets[k][L]||[]});
    var showTitle=!g.form.notitle&&title;
    /* find the biggest size where everything fits */
    var poetBase=Math.round(BASE[L]*(L==='u'?.52:.6)),labelH=story?90:80;
    var availH=H-top-bot-labelH-(showTitle?110:0)-110;
    var s=1.6,tot,maxw;
    function meas(){
      tot=0;maxw=0;c.font=(BASE[L]*s)+'px '+fam;
      blocks.forEach(function(b,bi){b.forEach(function(t){c.direction=L==='u'?'rtl':'ltr';var w=c.measureText(t).width;if(w>maxw)maxw=w;tot+=BASE[L]*s*LH[L]});if(bi<blocks.length-1)tot+=BASE[L]*s*.9});
    }
    meas();
    for(var it=0;it<90&&(maxw>cw||tot>availH)&&s>.3;it++){s*=.95;meas()}
    var fit=s>.3&&maxw<=cw&&tot<=availH+1;
    var y=top+(availH-tot)/2+70;
    if(y<top)y=top;
    c.textAlign='center';c.textBaseline='alphabetic';
    if(showTitle){
      c.fillStyle='#ffc857';c.font=Math.round(BASE[L]*.62)+'px '+fam;c.direction=L==='u'?'rtl':'ltr';
      c.fillText(title,W/2,y-20);
      y+=40;
    }
    c.fillStyle='#f6ecd4';c.font=(BASE[L]*s)+'px '+fam;c.direction=L==='u'?'rtl':'ltr';
    var fs=BASE[L]*s;
    blocks.forEach(function(b,bi){
      b.forEach(function(t){y+=fs*LH[L];c.fillText(t,W/2,y-fs*(LH[L]-1)*.55)});
      if(bi<blocks.length-1){
        y+=fs*.45;c.fillStyle='#c99a3a';c.save();c.translate(W/2,y);c.rotate(Math.PI/4);c.fillRect(-5,-5,10,10);c.restore();c.fillStyle='#f6ecd4';y+=fs*.45;
      }
    });
    /* poet: small, gold, between thin lines */
    y+=60;
    c.strokeStyle='rgba(201,154,58,.8)';c.lineWidth=1.5;
    c.font=poetBase+'px '+fam;c.direction=L==='u'?'rtl':'ltr';
    var pw=c.measureText(poet).width;
    c.beginPath();c.moveTo(W/2-pw/2-150,y-poetBase*.3);c.lineTo(W/2-pw/2-30,y-poetBase*.3);c.moveTo(W/2+pw/2+30,y-poetBase*.3);c.lineTo(W/2+pw/2+150,y-poetBase*.3);c.stroke();
    c.fillStyle='#ffc857';c.fillText(poet,W/2,y);
    /* website label: small and quiet, but inside the frame and clear of the app's overlays */
    var ly=H-bot+(story?30:0);
    c.strokeStyle='rgba(201,154,58,.45)';c.beginPath();c.moveTo(W/2-60,ly-44);c.lineTo(W/2+60,ly-44);c.stroke();
    c.direction='ltr';c.fillStyle='rgba(243,233,210,.72)';c.font='italic 32px MMLatin,Georgia,serif';
    c.fillText(SITE,W/2,ly);
    return {cv:cv,fit:fit};
  }
  function blob(cv){return new Promise(function(res){cv.toBlob(res,'image/png')})}
  function fname(g,L){return (g.key||'poem')+'-'+L+'.png'}
  function render(){
    var st=cur,r=draw(st.g,st.L,st.idx,st.ratio,st.poet,st.title);
    st.cv=r.cv;
    ov.querySelector('.mmimg-note').textContent=r.fit?'':'This is a lot of text — pick fewer lines for bigger, clearer letters.';
    blob(r.cv).then(function(b){
      st.blob=b;if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(b);ov.querySelector('.mmimg-pv').src=url;
    });
  }
  function build(){
    var st=cur,h='<button class="mmimg-x" type="button" aria-label="Close" data-a="x">✕</button><h3>Picture of this poem</h3>'+
      '<img class="mmimg-pv" alt="Preview of the poem picture">'+
      '<div class="mmimg-row"><small>Shape</small><button type="button" class="mmimg-c'+(st.ratio==='story'?' on':'')+'" data-r="story">Status / Story 9:16</button><button type="button" class="mmimg-c'+(st.ratio==='post'?' on':'')+'" data-r="post">Post 4:5</button></div>';
    if(st.g.couplets.length>1){
      h+='<div class="mmimg-row"><small>Which part to show (tap to choose)</small>';
      st.g.couplets.forEach(function(_,k){h+='<button type="button" class="mmimg-c'+(st.idx.indexOf(k)>=0?' on':'')+'" data-k="'+k+'">'+(k+1)+'</button>'});
      h+='</div>';
    }
    h+='<p class="mmimg-note"></p><div class="mmimg-row"><button type="button" class="mmimg-go g" data-a="share">Share</button><button type="button" class="mmimg-go" data-a="save">Save picture</button></div>';
    ov.querySelector('.mmimg-box').innerHTML=h;
  }
  function open(g,L,poet,title){
    css();
    var n=0,idx=[];
    for(var k=0;k<g.couplets.length;k++){var l=(g.couplets[k][L]||[]).length;if(idx.length&&n+l>8)break;idx.push(k);n+=l}
    cur={g:g,L:L,poet:poet,title:title,idx:idx,ratio:n<=6?'post':'story'};
    if(!ov){
      ov=document.createElement('div');ov.className='mmimg';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.innerHTML='<div class="mmimg-box"></div>';
      document.body.appendChild(ov);
      ov.addEventListener('click',function(e){
        if(e.target===ov){ov.classList.remove('open');return}
        var b=e.target.closest('button');if(!b)return;
        if(b.dataset.r){cur.ratio=b.dataset.r;ov.querySelectorAll('[data-r]').forEach(function(x){x.classList.toggle('on',x===b)});render();return}
        if(b.dataset.k!==undefined){
          var k=+b.dataset.k,i=cur.idx.indexOf(k);
          if(i>=0){if(cur.idx.length>1)cur.idx.splice(i,1)}else{cur.idx.push(k);cur.idx.sort(function(a,b){return a-b})}
          ov.querySelectorAll('[data-k]').forEach(function(x){x.classList.toggle('on',cur.idx.indexOf(+x.dataset.k)>=0)});render();return;
        }
        var a=b.dataset.a;
        if(a==='x')ov.classList.remove('open');
        else if(a==='save'||a==='share'){
          if(!cur.blob)return;
          var file=null;try{file=new File([cur.blob],fname(cur.g,cur.L),{type:'image/png'})}catch(x){}
          if(a==='share'&&file&&navigator.canShare&&navigator.canShare({files:[file]})){
            navigator.share({files:[file],title:cur.title||cur.poet}).catch(function(){});
          }else{
            var l=document.createElement('a');l.href=url;l.download=fname(cur.g,cur.L);document.body.appendChild(l);l.click();l.remove();
            if(a==='share')ov.querySelector('.mmimg-note').textContent='Saved to your device — open WhatsApp or Instagram and pick it from your gallery.';
          }
        }
      });
      document.addEventListener('keydown',function(e){if(e.key==='Escape')ov.classList.remove('open')});
    }
    build();ov.classList.add('open');
    var fonts=[BASE[L]+'px '+FONT[L],'32px MMLatin'];
    var sample={u:'ا',h:'अ',r:'A'}[L];
    Promise.all(fonts.map(function(f){return document.fonts?document.fonts.load(f,sample):0})).catch(function(){}).then(render);
  }
  return {open:open};
})();
