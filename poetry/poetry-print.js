/* poetry-print.js — print a whole selection of poetry as a small decorated book:
   title page · contents · the poems.  Used by My Poetry and Poetry I Love.
   The page script hands over what it knows with MMPrint.bind({...}) and the
   Print button calls MMPrint.open().                                              */
(function(){
  var ctx=null;
  function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]})}
  var T={
    u:{by:'شاعر',comp:'ترتیب و تدوین',toc:'فہرست',pieces:'کلام'},
    h:{by:'शायर',comp:'संकलन',toc:'अनुक्रमणिका',pieces:'रचनाएँ'},
    r:{by:'by',comp:'Compiled by',toc:'Contents',pieces:'pieces'}
  };
  var LN={u:'اردو',h:'हिन्दी',r:'Roman'};
  var MM_=function(){return window.MM};

  /* ---------- helpers on one poem ---------- */
  function nLines(g,L){var n=0;g.couplets.forEach(function(c){n+=(c[L]||[]).length});return n}
  function pname(g,L){return (g.poet&&(g.poet[L]||g.poet.r))||''}
  function gkey(g){return ctx.mine?'me':g.slug}

  /* ================= the question window ================= */
  var ov=null,S=null;
  function close(){if(ov)ov.classList.remove('open')}
  function open(){
    ctx.load().then(function(items){
      var st=ctx.state,base=ctx.applyFilter(items);
      if(!base.length)return;
      S={base:base,L:st.lang,title:'',edited:false,showN:true,serial:false,cap:0,poets:{},forms:{},
         askPoets:!ctx.mine&&st.poet==='all',askForms:st.form==='all'};
      base.forEach(function(g){S.poets[gkey(g)]=true;S.forms[g.form.k]=true});
      var np=Object.keys(S.poets).length,nf=Object.keys(S.forms).length;
      S.askPoets=S.askPoets&&np>1;S.askForms=S.askForms&&nf>1;
      if(!ov){
        ov=document.createElement('div');ov.className='share-overlay';
        ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');ov.setAttribute('aria-label','Print poetry');
        document.body.appendChild(ov);
        ov.addEventListener('click',onClick);
        ov.addEventListener('input',function(e){if(e.target.id==='prTitle'){S.title=e.target.value;S.edited=true}});
        ov.addEventListener('change',onChange);
        document.addEventListener('keydown',function(e){if(e.key==='Escape')close()});
      }
      draw();ov.classList.add('open');
    });
  }
  function chosen(){
    return S.base.filter(function(g){return S.poets[gkey(g)]&&S.forms[g.form.k]&&g.has[S.L]});
  }
  function defaultTitle(sel){
    var L=S.L;
    if(ctx.ordered&&ctx.ordered()&&ctx.collTitle){var ct=ctx.collTitle(L);if(ct)return ct}
    var ps={},fs={};sel.forEach(function(g){ps[gkey(g)]=g;fs[g.form.k]=g});
    var pk=Object.keys(ps),fk=Object.keys(fs);
    if(ctx.mine)return fk.length===1?ctx.fname(fs[fk[0]].form,L,true)+' — '+pname(sel[0],L):ctx.name;
    if(pk.length===1)return fk.length===1?pname(ps[pk[0]],L)+' — '+ctx.fname(fs[fk[0]].form,L,true):pname(ps[pk[0]],L);
    return fk.length===1?ctx.fname(fs[fk[0]].form,L,true):ctx.name;
  }
  function draw(){
    var L=S.L,sel=chosen(),h='<div class="share-modal pr-modal"><button class="share-x" type="button" aria-label="Close" data-pr="close">✕</button>'+
      '<h3>Print poetry</h3><p class="share-t" id="prCount"></p>';
    h+='<label class="pr-lab" for="prTitle">Title of the printed collection</label>'+
       '<input id="prTitle" class="pr-in" type="text" dir="auto" maxlength="120" autocomplete="off" value="'+esc(S.edited?S.title:defaultTitle(sel))+'">';
    h+='<label class="pr-ck pr-n"><input type="checkbox" data-pr="shown"'+(S.showN?' checked':'')+'><span>Show the number of pieces on the title page</span></label>';
    h+='<label class="pr-ck pr-n"><input type="checkbox" data-pr="serial"'+(S.serial?' checked':'')+'><span>Put a serial number (1, 2, 3 …) before each title in the contents</span></label>';
    h+=capHTML(sel);
    h+='<div class="pr-lab">Script</div><div class="pr-segs">';
    ['u','h','r'].forEach(function(l){h+='<button type="button" class="chip c'+l+(S.L===l?' on':'')+'" data-pr="lang" data-v="'+l+'">'+LN[l]+'</button>'});
    h+='</div>';
    if(S.askPoets){
      h+='<div class="pr-lab">Poets to include <span class="pr-all"><a href="#" data-pr="all" data-v="poets">all</a> · <a href="#" data-pr="none" data-v="poets">none</a></span></div><div class="pr-list" id="prPoets">';
      var seen={};
      S.base.forEach(function(g){var k=gkey(g);if(seen[k])return;seen[k]=1;
        var n=S.base.filter(function(x){return gkey(x)===k&&S.forms[x.form.k]&&x.has[L]}).length;
        h+='<label class="pr-ck"><input type="checkbox" data-pr="poet" value="'+esc(k)+'"'+(S.poets[k]?' checked':'')+'><span>'+esc(pname(g,L))+'</span><small>'+n+'</small></label>'});
      h+='</div>';
    }
    if(S.askForms){
      h+='<div class="pr-lab">Forms to include <span class="pr-all"><a href="#" data-pr="all" data-v="forms">all</a> · <a href="#" data-pr="none" data-v="forms">none</a></span></div><div class="pr-list" id="prForms">';
      var seenF={};
      S.base.forEach(function(g){var k=g.form.k;if(seenF[k])return;seenF[k]=1;
        var n=S.base.filter(function(x){return x.form.k===k&&S.poets[gkey(x)]&&x.has[L]}).length;
        h+='<label class="pr-ck"><input type="checkbox" data-pr="form" value="'+esc(k)+'"'+(S.forms[k]?' checked':'')+'><span>'+esc(ctx.fname(g.form,L,true))+'</span><small>'+n+'</small></label>'});
      h+='</div>';
    }
    h+='<p class="pr-note" id="prNote"></p><div class="pr-act"><button type="button" class="pbtn" data-pr="go" id="prGo">🖨 Print</button><button type="button" class="pbtn ghost" data-pr="close">Cancel</button></div></div>';
    ov.innerHTML=h;refresh();
  }
  function capHTML(sel){
    if(!sel.some(function(g){return g.form.k==='Ghazal'}))return '';
    var h='<div class="pr-lab">Ghazal: at most how many couplets on one page?</div><select id="prCap" class="pr-in" data-pr="cap"><option value="0">As many as fit</option>';
    [2,3,4,5,6,7,8,9,10,12].forEach(function(n){h+='<option value="'+n+'"'+(S.cap===n?' selected':'')+'>'+n+' couplets</option>'});
    return h+'</select>';
  }
  function refresh(){
    var sel=chosen(),all=S.base.filter(function(g){return S.poets[gkey(g)]&&S.forms[g.form.k]}),miss=all.length-sel.length;
    var c=document.getElementById('prCount');
    if(c)c.textContent=sel.length+(sel.length===1?' piece':' pieces')+' will be printed';
    var n=document.getElementById('prNote');
    if(n)n.textContent=miss>0?miss+(miss===1?' piece has':' pieces have')+' no '+({u:'Urdu',h:'Hindi',r:'Roman'})[S.L]+' version and will be left out.':'';
    var go=document.getElementById('prGo');if(go)go.disabled=!sel.length;
    if(!S.edited){var t=document.getElementById('prTitle');if(t)t.value=defaultTitle(sel)}
  }
  function onChange(e){
    var t=e.target,w=t.getAttribute&&t.getAttribute('data-pr');
    if(w==='shown'){S.showN=t.checked;return}
    if(w==='serial'){S.serial=t.checked;return}
    if(w==='cap'){S.cap=+t.value||0;return}
    if(w==='poet'){S.poets[t.value]=t.checked;refreshCounts()}
    else if(w==='form'){S.forms[t.value]=t.checked;refreshCounts()}
  }
  function refreshCounts(){var keepT=S.title;draw();S.title=keepT}
  function onClick(e){
    if(e.target===ov){close();return}
    var b=e.target.closest('[data-pr]');if(!b)return;
    var w=b.getAttribute('data-pr');
    if(w==='close'){e.preventDefault();close()}
    else if(w==='lang'){S.L=b.getAttribute('data-v');draw()}
    else if(w==='all'||w==='none'){
      e.preventDefault();var map=b.getAttribute('data-v')==='poets'?S.poets:S.forms;
      Object.keys(map).forEach(function(k){map[k]=(w==='all')});draw();
    }
    else if(w==='gosolo'){var g0=S.base[0],L0=S.L,c0=S.cap;close();setTimeout(function(){printBook([g0],L0,'',false,true,c0)},120)}
    else if(w==='go'){
      var sel=chosen();if(!sel.length)return;
      var ti=document.getElementById('prTitle'),title=(ti&&ti.value.trim())||defaultTitle(sel);
      var L=S.L;close();
      setTimeout(function(){printBook(sel,L,title,S.showN,false,S.cap)},120);
    }
  }

  /* ================= the book ================= */
  var SITE='majidmurshadpuri.github.io';
  function frame(inner,cls){
    var h='<div class="pa-page'+(cls?' '+cls:'')+'"><div class="pa-frame f1"></div><div class="pa-frame f2"></div>';
    ['tl','tr','bl','br'].forEach(function(p){h+='<div class="pa-c '+p+'">'+ctx.corner+'</div>'});
    return h+'<div class="pa-inner"><div class="pa-orn ot"><i></i></div>'+inner+'<div class="pa-orn ob"><i></i></div>'+
      '<p class="pa-foot"><span class="pn"></span></p><p class="pa-site">'+SITE+'</p></div></div>';
  }
  function lineP(x){return '<p class="pm">'+esc(x)+'</p>'}

  function printBook(sel,L,title,showN,single,cap){
    var pa=document.getElementById('printArea');
    if(!pa){pa=document.createElement('div');pa.id='printArea';document.body.appendChild(pa)}
    pa.className='pa multi l-'+L+' measuring';
    pa.innerHTML='';
    var warm=document.fonts&&document.fonts.load?Promise.all([document.fonts.load('20px MMUrdu','ابپ'),document.fonts.load('20px MMHindi','अआ'),document.fonts.load('20px MMLatin','Aa')]).catch(function(){}):Promise.resolve();
    var fonts=document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve();
    Promise.all([fonts,warm]).then(function(){
      try{build(pa,sel,L,title,showN,single,cap)}catch(err){console.error(err);pa.classList.remove('measuring');alert('Sorry, the print page could not be prepared.')}
    });
  }

  function build(pa,sel,L,title,showN,single,cap){
    var tt=T[L];
    function newPage(cls){
      var d=document.createElement('div');d.innerHTML=frame('<div class="pa-body pb"></div>',cls);
      var p=d.firstChild;pa.appendChild(p);return p;
    }
    /* ---------- 1. measure every piece: the biggest letters that put its longest line exactly across the page ---------- */
    var probe=newPage('probe'),pbody=probe.querySelector('.pb');
    function widthFit(el,lo,hi){
      el.style.setProperty('--pfit',1);
      var ms=el.querySelectorAll('.pm'),worst=0;
      ms.forEach(function(m){m.classList.remove('wr')});
      ms.forEach(function(m){
        var ws=m.style.whiteSpace,ta=m.style.textAlignLast;
        m.style.whiteSpace='nowrap';m.style.textAlignLast='auto';
        var rg=document.createRange();rg.selectNodeContents(m);
        var r=rg.getBoundingClientRect().width/Math.max(1,m.clientWidth);if(r>worst)worst=r;
        m.style.whiteSpace=ws;m.style.textAlignLast=ta;
      });
      var f=worst>0?Math.min(hi,Math.max(lo,.985/worst)):1;
      el.style.setProperty('--pfit',f.toFixed(3));
      ms.forEach(function(m){var lh=parseFloat(getComputedStyle(m).lineHeight)||20;if(m.offsetHeight>lh*1.6)m.classList.add('wr')});
      return f;
    }
    var pieces=[],prevFull=false;
    sel.forEach(function(g,i){
      var full=!g.form.single&&nLines(g,L)>=5,free=!!g.form.free;
      var by='<p class="pa-by">— '+esc(pname(g,L))+'</p>';
      var P={i:i,g:g,full:full,units:[]};
      if(!full){
        pbody.insertAdjacentHTML('beforeend','<div class="pc pc-cmp'+(free?' pc-free':'')+'" data-pi="'+i+'" data-f="1" data-l="1"><div class="pa-orn sep"><i></i></div>'+
          '<div class="pc-b">'+g.couplets.map(function(c){return '<div class="'+(free?'pa-st':'pa-cp')+'">'+c[L].map(lineP).join('')+'</div>'}).join('')+'</div>'+by+'</div>');
        var el=pbody.lastElementChild;widthFit(el,.4,free?1.15:2.2);
        P.units.push({html:el.outerHTML,brk:prevFull&&true});
        pbody.removeChild(el);prevFull=false;
      }else{
        var showT=!g.form.notitle;
        pbody.insertAdjacentHTML('beforeend','<div class="pc pc-full'+(free?' pc-free':'')+'">'+(showT?'<h2 class="pa-title">'+esc(ctx.titleOf(g,L))+'</h2>':'')+
          '<div class="pc-b">'+g.couplets.map(function(c){return '<div class="'+(free?'pa-st':'pa-cp')+'">'+c[L].map(lineP).join('')+'</div>'}).join('')+'</div>'+by+'</div>');
        var el2=pbody.lastElementChild,f=widthFit(el2,.4,free?1.15:2.2);
        var tEl=el2.querySelector('.pa-title'),cps=[].slice.call(el2.querySelectorAll('.pc-b>*'));
        var open=function(first,last,cls){return '<div class="pc pc-full'+(free?' pc-free':'')+(cls?' '+cls:'')+'" style="--pfit:'+f.toFixed(3)+'" data-pi="'+i+'" data-f="'+(first?1:0)+'" data-l="'+(last?1:0)+'">'};
        cps.forEach(function(cp,k){
          var first=k===0,last=k===cps.length-1,cls=(k>0?(free?'gap':''):'');
          var inner=(first&&tEl?tEl.outerHTML:'');
          if(!free&&k>0)cp.classList.add('cs');
          inner+=cp.outerHTML+(last?by:'');
          var u={html:open(first,last,cls)+inner+'</div>',brk:first,pi:i,cap:(g.form.k==='Ghazal'&&cap)?cap:0};
          if(free){      /* a stanza taller than a page is broken line by line */
            var lines=[].slice.call(cp.querySelectorAll('.pm'));
            u.split=function(){return lines.map(function(ln,j){
              var lf=first&&j===0,ll=last&&j===lines.length-1;
              return {html:open(lf,ll,(!lf&&j===0&&k>0)?'gap':'')+(lf&&tEl?tEl.outerHTML:'')+ln.outerHTML+(ll?by:'')+'</div>'};
            })};
          }
          P.units.push(u);
        });
        pbody.removeChild(el2);prevFull=true;
      }
      pieces.push(P);
    });
    pa.removeChild(probe);

    /* ---------- 2. lay units out on real pages, measuring what really fits ---------- */
    function flow(units,cls){
      var out=[],cur=null,q=units.slice();
      function fresh(){cur=newPage(cls);out.push(cur)}
      function over(b){return b.scrollHeight>b.clientHeight+1}
      while(q.length){
        var u=q.shift();
        if(u.brk||!cur)fresh();
        else if(u.cap&&cur.querySelectorAll('.pb>.pc[data-pi="'+u.pi+'"]').length>=u.cap)fresh();
        var body=cur.querySelector('.pb');
        body.insertAdjacentHTML('beforeend',u.html);
        var el=body.lastElementChild;
        if(over(body)){
          body.removeChild(el);
          if(body.children.length===0){
            if(u.split){q=u.split().concat(q);continue}
            body.insertAdjacentHTML('beforeend',u.html);      /* cannot be made smaller: keep it */
          }else{
            fresh();cur.querySelector('.pb').insertAdjacentHTML('beforeend',u.html);
            var b2=cur.querySelector('.pb');
            if(over(b2)&&u.split){b2.removeChild(b2.lastElementChild);q=u.split().concat(q)}
          }
        }
      }
      return out;
    }
    function rowHTML(r,k){var sn=r.sn?'<span class="toc-n">'+r.sn+'</span>':'';
      return '<div class="toc-r lv'+r.lv+(r.ml?' ml':'')+'">'+sn+'<span class="toc-t">'+esc(r.t)+'</span><span class="toc-d"></span><span class="toc-p" data-ref="'+r.ref+'">000</span></div>'}

    if(!single){
      /* title page */
      var pk={};sel.forEach(function(g){pk[gkey(g)]=g});var pks=Object.keys(pk);
      var tp='<div class="tp"><h1 class="pa-title tt">'+esc(title)+'</h1><div class="pa-orn"><i></i></div>';
      if(ctx.mine)tp+='<p class="tp-by"><small>'+esc(tt.by)+'</small>'+esc(ctx.me[L]||ctx.me.r)+'</p>';
      else{
        if(pks.length===1)tp+='<p class="tp-by"><small>'+esc(tt.by)+'</small>'+esc(pname(pk[pks[0]],L))+'</p>';
        tp+='<p class="tp-by comp"><small>'+esc(tt.comp)+'</small>'+esc(ctx.me[L]||ctx.me.r)+'</p>';
      }
      if(showN)tp+='<p class="tp-n">'+sel.length+' '+esc(tt.pieces)+'</p>';
      tp+='</div>';
      var d=document.createElement('div');d.innerHTML=frame(tp,'tpage');pa.appendChild(d.firstChild);
      /* contents */
      var rows=[],lp=null,lf=null;
      var ordered=ctx.ordered&&ctx.ordered();
      pieces.forEach(function(P){
        var g=P.g,fk=g.form.k;
        if(ordered){rows.push({lv:3,t:ctx.titleOf(g,L)+' — '+pname(g,L),ref:P.i,ml:true});return}
        if(!ctx.mine&&gkey(g)!==lp){lp=gkey(g);lf=null;rows.push({lv:1,t:pname(g,L),ref:P.i})}
        if(fk!==lf){lf=fk;rows.push({lv:ctx.mine?1:2,t:ctx.fname(g.form,L,true),ref:P.i})}
        rows.push({lv:3,t:ctx.titleOf(g,L),ref:P.i,ml:ctx.mine});
      });
      if(S&&S.serial){var sn=0;rows.forEach(function(r){if(r.lv===3)r.sn=++sn})}
      var tunits=[{html:'<h2 class="toc-h">'+esc(tt.toc)+'</h2>'}].concat(rows.map(function(r){return {html:rowHTML(r)}}));
      flow(tunits,'toc');
    }
    var all=[];pieces.forEach(function(P){all=all.concat(P.units)});
    flow(all,'');

    /* ---------- 3. finishing: continuation marks, centring, page numbers ---------- */
    var pages=[].slice.call(pa.querySelectorAll('.pa-page')),pageOf={};
    pages.forEach(function(p,idx){
      var kids=[].slice.call(p.querySelectorAll('.pb>.pc'));
      if(!kids.length)return;
      kids.forEach(function(k){var pi=k.getAttribute('data-pi');if(pi!==null&&!(pi in pageOf))pageOf[pi]=idx+1});
      var f=kids[0],l=kids[kids.length-1];
      if(f.getAttribute('data-f')==='0')p.classList.add('cont-t');
      if(l.getAttribute('data-l')==='0')p.classList.add('cont-b');
      if(!p.classList.contains('toc'))p.querySelector('.pb').classList.add('one');   /* empty space split equally above and below */
    });
    pages.forEach(function(p,idx){
      var n=p.querySelector('.pn');
      if(n&&!p.classList.contains('tpage')&&!(single&&pages.length===1))n.textContent=String(idx+1);
    });
    [].forEach.call(pa.querySelectorAll('.toc-p'),function(sp){var r=sp.getAttribute('data-ref');sp.textContent=pageOf[r]||''});
    pa.classList.remove('measuring');
    setTimeout(function(){window.print()},150);
  }

  function single(g,L){
    if(!ctx)return;
    if(g.form.k!=='Ghazal'||g.couplets.length<3){printBook([g],L,'',false,true,0);return}
    if(!ov){ov=document.createElement('div');ov.className='share-overlay';ov.setAttribute('role','dialog');ov.setAttribute('aria-modal','true');document.body.appendChild(ov);
      ov.addEventListener('click',onClick);ov.addEventListener('input',function(e){if(e.target.id==='prTitle'){S.title=e.target.value;S.edited=true}});ov.addEventListener('change',onChange)}
    S={base:[g],L:L,cap:0,solo:true,showN:false,poets:{},forms:{}};
    ov.innerHTML='<div class="share-modal pr-modal"><button class="share-x" type="button" aria-label="Close" data-pr="close">✕</button><h3>Print this ghazal</h3>'+capHTML([g])+
      '<div class="pr-act"><button type="button" class="pbtn" data-pr="gosolo">🖨 Print</button><button type="button" class="pbtn ghost" data-pr="close">Cancel</button></div></div>';
    ov.classList.add('open');
  }

  window.MMPrint={bind:function(o){ctx=o},open:open,single:single};
})();
