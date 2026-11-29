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
      S={base:base,L:st.lang,title:'',edited:false,poets:{},forms:{},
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
    var L=S.L,ps={},fs={};sel.forEach(function(g){ps[gkey(g)]=g;fs[g.form.k]=g});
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
    else if(w==='go'){
      var sel=chosen();if(!sel.length)return;
      var ti=document.getElementById('prTitle'),title=(ti&&ti.value.trim())||defaultTitle(sel);
      var L=S.L;close();
      setTimeout(function(){printBook(sel,L,title)},120);
    }
  }

  /* ================= the book ================= */
  function frame(inner,num,cls){
    var h='<div class="pa-page'+(cls?' '+cls:'')+'"><div class="pa-frame f1"></div><div class="pa-frame f2"></div>';
    ['tl','tr','bl','br'].forEach(function(p){h+='<div class="pa-c '+p+'">'+ctx.corner+'</div>'});
    return h+'<div class="pa-inner"><div class="pa-orn"><i></i></div>'+inner+'<div class="pa-orn"><i></i></div><p class="pa-foot">'+(num?num:'&nbsp;')+'</p></div></div>';
  }
  function coupletsHTML(g,L,a,b){
    var h='';
    for(var i=a;i<b;i++)h+='<div class="pa-cp">'+g.couplets[i][L].map(function(x){return '<p class="pm">'+esc(x)+'</p>'}).join('')+'</div>';
    return h;
  }
  function pieceHTML(g,L,o){   /* o: {full,title,a,b,by,head} */
    var h='<div class="pc '+(o.full?'pc-full':'pc-cmp')+(o.head?' hd':'')+'">';
    if(o.head)h+='<div class="pc-gh">'+esc(o.head)+'</div>';
    if(o.title)h+='<h2 class="pa-title">'+esc(ctx.titleOf(g,L))+'</h2>';
    h+='<div class="pc-b">'+coupletsHTML(g,L,o.a,o.b)+'</div>';
    if(o.by)h+='<p class="pa-by">— '+esc(pname(g,L))+'</p>';
    return h+'</div>';
  }
  function printBook(sel,L,title){
    var pa=document.getElementById('printArea');
    if(!pa){pa=document.createElement('div');pa.id='printArea';document.body.appendChild(pa)}
    pa.className='pa multi l-'+L+' measuring';
    pa.innerHTML=frame('<div class="pa-body pb" id="prProbe"></div>','');
    var fonts=document.fonts&&document.fonts.ready?document.fonts.ready:Promise.resolve();
    var warm=document.fonts&&document.fonts.load?Promise.all([document.fonts.load('20px MMUrdu','ابپ'),document.fonts.load('20px MMHindi','अआ'),document.fonts.load('20px MMLatin','Aa')]).catch(function(){}):Promise.resolve();
    Promise.all([fonts,warm]).then(function(){
      try{build(pa,sel,L,title)}catch(err){console.error(err);pa.classList.remove('measuring');alert('Sorry, the print page could not be prepared.')}
    });
  }
  function build(pa,sel,L,title){
    var probe=document.getElementById('prProbe'),HMAX=probe.clientHeight,tt=T[L];
    var mm=document.createElement('div');mm.style.cssText='height:8mm;width:1px;position:absolute';probe.appendChild(mm);
    var GAP=mm.offsetHeight;probe.removeChild(mm);

    function mount(html){probe.insertAdjacentHTML('beforeend',html);return probe.lastElementChild}
    function widthFit(el,lo,hi){
      el.style.setProperty('--ps',1);el.style.setProperty('--pfit',1);
      var ms=el.querySelectorAll('.pm'),worst=0;
      ms.forEach(function(m){m.classList.remove('wr')});
      ms.forEach(function(m){
        var ws=m.style.whiteSpace,ta=m.style.textAlignLast;
        m.style.whiteSpace='nowrap';m.style.textAlignLast='auto';
        var rg=document.createRange();rg.selectNodeContents(m);
        var r=rg.getBoundingClientRect().width/Math.max(1,m.clientWidth);if(r>worst)worst=r;
        m.style.whiteSpace=ws;m.style.textAlignLast=ta;
      });
      var f=worst>0?Math.min(hi,Math.max(lo,.97/worst)):1;
      el.style.setProperty('--pfit',f.toFixed(3));
      ms.forEach(function(m){var lh=parseFloat(getComputedStyle(m).lineHeight)||20;if(m.offsetHeight>lh*1.6)m.classList.add('wr')});
      return f;
    }
    /* ---- the pieces, in order, each as one or more "blocks" with a known height ---- */
    var blocks=[];   /* {html,h,full,entry} */
    var lastGroup=null;
    sel.forEach(function(g){
      var full=nLines(g,L)>=5,grp=(ctx.mine?'':gkey(g))+'|'+g.form.k;
      var entry={g:g,page:0};
      if(!full){
        var head=null;
        if(grp!==lastGroup){head=(ctx.mine?'':pname(g,L)+' · ')+ctx.fname(g.form,L,true);lastGroup=grp}
        var el=mount(pieceHTML(g,L,{a:0,b:g.couplets.length,by:true,head:head}));
        var f=widthFit(el,.7,1.35);var h=el.offsetHeight;probe.removeChild(el);
        blocks.push({html:pieceHTML(g,L,{a:0,b:g.couplets.length,by:true,head:head}).replace('class="pc ','style="--pfit:'+f.toFixed(3)+'" class="pc '),h:h,full:false,entry:entry});
      }else{
        lastGroup=grp;
        var el2=mount(pieceHTML(g,L,{full:true,title:true,a:0,b:g.couplets.length,by:true}));
        var f2=widthFit(el2,.6,2.1),ps=1;
        for(var it=0;it<5&&el2.offsetHeight>HMAX&&ps>.5;it++){ps=Math.max(.5,ps*HMAX/el2.offsetHeight*.97);el2.style.setProperty('--ps',ps.toFixed(3))}
        if(el2.offsetHeight<=HMAX){
          var st='--pfit:'+f2.toFixed(3)+';--ps:'+ps.toFixed(3);
          probe.removeChild(el2);
          blocks.push({html:pieceHTML(g,L,{full:true,title:true,a:0,b:g.couplets.length,by:true}).replace('class="pc ','style="'+st+'" class="pc '),h:0,full:true,entry:entry});
        }else{
          /* too long even when small: carry on over several pages, couplet by couplet */
          probe.removeChild(el2);
          var pS=.6,i=0,first=true,n=g.couplets.length;
          while(i<n){
            var j=i+1;
            for(;j<=n;j++){
              var t=mount(pieceHTML(g,L,{full:true,title:first,a:i,b:j,by:j===n}));
              t.style.setProperty('--pfit',f2.toFixed(3));t.style.setProperty('--ps',pS);
              var over=t.offsetHeight>HMAX;probe.removeChild(t);
              if(over){j--;break}
            }
            if(j>n)j=n;if(j<=i)j=i+1;
            blocks.push({html:pieceHTML(g,L,{full:true,title:first,a:i,b:j,by:j===n}).replace('class="pc ','style="--pfit:'+f2.toFixed(3)+';--ps:'+pS+'" class="pc '),h:0,full:true,entry:first?entry:null});
            first=false;i=j;
          }
        }
      }
    });
    /* ---- pages ---- */
    var pages=[],cur=null;
    blocks.forEach(function(b){
      if(b.full){cur=null;pages.push({blocks:[b]});return}
      if(!cur||cur.used+b.h+GAP>HMAX){cur={blocks:[],used:0};pages.push(cur)}
      cur.blocks.push(b);cur.used+=b.h+(cur.blocks.length>1?GAP:0);
    });
    /* ---- contents: built twice, first only to learn how many pages it needs ---- */
    function tocRows(numOf){
      var rows=[],lp=null,lf=null;
      sel.forEach(function(g){
        var e=null;blocks.some(function(b){if(b.entry&&b.entry.g===g){e=b.entry;return true}});
        var pg=numOf(e),fk=g.form.k;
        if(!ctx.mine&&gkey(g)!==lp){lp=gkey(g);lf=null;rows.push({lv:1,t:pname(g,L),p:pg})}
        if(fk!==lf){lf=fk;rows.push({lv:ctx.mine?1:2,t:ctx.fname(g.form,L,true),p:pg})}
        rows.push({lv:3,t:ctx.titleOf(g,L),p:pg,ml:ctx.mine});
      });
      return rows;
    }
    function rowHTML(r){return '<div class="toc-r lv'+r.lv+(r.ml?' ml':'')+'"><span class="toc-t">'+esc(r.t)+'</span><span class="toc-d"></span><span class="toc-p">'+r.p+'</span></div>'}
    function paginateRows(rows){
      var out=[],cur=null,headH=0;
      var hd=mount('<h2 class="toc-h">'+esc(tt.toc)+'</h2>');headH=hd.offsetHeight;probe.removeChild(hd);
      rows.forEach(function(r){
        var e=mount(rowHTML(r)),h=e.offsetHeight;probe.removeChild(e);
        if(!cur||cur.used+h>HMAX){cur={rows:[],used:out.length?0:headH};out.push(cur)}
        cur.rows.push(r);cur.used+=h;
      });
      return out;
    }
    var dummy=tocRows(function(){return '000'}),tocPages=paginateRows(dummy),T0=tocPages.length;
    /* absolute page numbers: 1 = title, 2.. = contents, then the poems */
    pages.forEach(function(p,i){p.num=2+T0+i;p.blocks.forEach(function(b){if(b.entry)b.entry.page=p.num})});
    var real=tocRows(function(e){return e?e.page:''}),k=0;
    tocPages.forEach(function(tp){tp.rows=real.slice(k,k+tp.rows.length);k+=tp.rows.length});
    /* ---- title page ---- */
    var pk={};sel.forEach(function(g){pk[gkey(g)]=g});var pks=Object.keys(pk);
    var tp='<div class="tp"><h1 class="pa-title tt">'+esc(title)+'</h1><div class="pa-orn"><i></i></div>';
    if(ctx.mine){tp+='<p class="tp-by"><small>'+esc(tt.by)+'</small>'+esc(ctx.me[L]||ctx.me.r)+'</p>'}
    else{
      if(pks.length===1)tp+='<p class="tp-by"><small>'+esc(tt.by)+'</small>'+esc(pname(pk[pks[0]],L))+'</p>';
      tp+='<p class="tp-by comp"><small>'+esc(tt.comp)+'</small>'+esc(ctx.me[L]||ctx.me.r)+'</p>';
    }
    tp+='<p class="tp-n">'+sel.length+' '+esc(tt.pieces)+'</p></div>';
    var html=frame(tp,'','tpage');
    tocPages.forEach(function(p,i){
      html+=frame('<div class="pa-body pb">'+(i===0?'<h2 class="toc-h">'+esc(tt.toc)+'</h2>':'')+p.rows.map(rowHTML).join('')+'</div>',String(2+i),'');
    });
    pages.forEach(function(p){
      html+=frame('<div class="pa-body pb'+(p.blocks[0].full?' one':'')+'">'+p.blocks.map(function(b){return b.html}).join('')+'</div>',String(p.num),'');
    });
    pa.innerHTML=html;
    pa.classList.remove('measuring');
    setTimeout(function(){window.print()},120);
  }

  window.MMPrint={bind:function(o){ctx=o},open:open};
})();
