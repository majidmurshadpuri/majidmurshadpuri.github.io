/* Printable question paper — A4 landscape, the same paper twice (left + right), always ONE sheet.
   Used by the FA III practice pages (Class 6, 7, 8).   PaperPrint.open(makePaperHTML, {onNote})
   · makePaperHTML() returns the inner HTML of ONE paper (school line, class line, marks row, bar, note, questions…).
   · A preview opens first; "Print" opens the browser's print window; "New paper" draws fresh random questions.
   Why it stays on one sheet on a phone too: the sheet has a fixed physical size (297 × 208 mm) that does not depend on the
   screen width, the text size is fitted to the half-sheet by measuring, and everything else on the page is hidden while printing. */
(function(){
  'use strict';
  var CSS=[
  '#ppOv{position:fixed;inset:0;z-index:2147483000;background:rgba(10,15,30,.94);display:none;flex-direction:column;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}',
  '#ppOv.on{display:flex}',
  '#ppBar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center;padding:10px 10px 8px;background:#14213d;border-bottom:2px solid #c9a227}',
  '#ppBar button{border:2px solid #c9a227;background:#c9a227;color:#14213d;font:700 .95rem system-ui,sans-serif;padding:10px 16px;border-radius:12px;cursor:pointer}',
  '#ppBar button.alt{background:transparent;color:#ecc65c}',
  '#ppHint{flex:1 1 100%;text-align:center;color:#e8dcb5;font-size:.78rem;line-height:1.35;margin:0}',
  '#ppView{flex:1;overflow:auto;padding:12px;-webkit-overflow-scrolling:touch}',
  '#ppScaler{margin:0 auto;position:relative}',
  '#ppRoot{width:297mm;height:208mm;display:flex;background:#fff;color:#000;transform-origin:0 0;box-shadow:0 6px 24px rgba(0,0,0,.5);',
  ' -webkit-text-size-adjust:none;text-size-adjust:none;font-family:var(--serif,Georgia),"Times New Roman",Times,serif;line-height:1.3;',
  ' font-variant-numeric:lining-nums;font-feature-settings:"lnum" 1;-webkit-print-color-adjust:exact;print-color-adjust:exact}',
  '#ppRoot.single{width:148.5mm}',
  '#ppRoot.single .pcopy:nth-child(2){display:none}',
  '#ppRoot .pcopy{width:148.5mm;height:208mm;box-sizing:border-box;padding:8mm 7mm;overflow:hidden;position:relative;flex:none}',
  '#ppRoot .pcopy+.pcopy{border-left:1.5px dashed #555}',
  '#ppRoot .pin{display:flex;flex-direction:column}',
  '#ppRoot .pqs{display:flex;flex-direction:column}',
  '#ppRoot *{font-variant-numeric:lining-nums;font-feature-settings:"lnum" 1;box-sizing:border-box}',
  '#ppRoot .pp-school{text-align:center;font-weight:700;font-size:1.35em}',
  '#ppRoot .pp-line{text-align:center;font-size:1.05em;margin-top:2px}',
  '#ppRoot .pp-meta{display:flex;justify-content:space-between;margin-top:5px;font-weight:700}',
  '#ppRoot .pp-bar{border:0;border-top:2px solid #000;margin:4px 0 5px;height:0}',
  '#ppRoot .pp-note{font-style:italic;font-size:.95em;margin-bottom:5px}',
  '#ppRoot .pp-q{display:flex;gap:6px;margin-bottom:2.2mm}',
  '#ppRoot .pqs .pp-q:last-child{margin-bottom:0}',
  '#ppRoot .pp-no{font-weight:700;min-width:2.4em}',
  '#ppRoot .pp-body{flex:1;min-width:0}',
  '#ppRoot .pp-ins{margin-bottom:1px;overflow-wrap:anywhere}',
  '#ppRoot .pp-m{font-weight:700;white-space:nowrap;margin-left:6px}',
  '#ppRoot .pp-sub{display:flex;gap:6px;align-items:center;justify-content:space-between;margin:0 0 0 4px;min-height:8mm}',
  '#ppRoot .pp-sub .pp-ex{flex:1}',
  '#ppRoot .pp-main{display:flex;justify-content:space-between;align-items:flex-start}',
  '#ppRoot .pp-ex{font-size:1.15em;overflow-wrap:anywhere;min-width:0}',
  '#ppRoot .fr{display:inline-flex;flex-direction:column;align-items:center;vertical-align:middle;margin:0 .1em;line-height:1.1}',
  '#ppRoot .fr .n{padding:0 .25em;border-bottom:.07em solid #000;text-align:center}',
  '#ppRoot .fr .d{padding:0 .25em;text-align:center}',
  '#ppRoot .mx{display:inline-flex;align-items:center}',
  '#ppRoot .mx .w{margin-right:.12em}',
  '#ppRoot .op{margin:0 .35em;font-size:1.1em}',
  '#ppRoot sup{font-size:.68em;line-height:0;vertical-align:baseline;position:relative;top:-.7em}',
  '@media print{',
  ' @page{size:A4 landscape;margin:0}',
  ' html,body{width:297mm!important;height:208mm!important;max-height:208mm!important;overflow:hidden!important;margin:0!important;padding:0!important;min-height:0!important;background:#fff!important}',
  ' body>*:not(#ppOv){display:none!important}',
  ' #ppOv{position:static!important;display:block!important;background:#fff!important;width:297mm;height:208mm;overflow:hidden}',
  ' #ppBar{display:none!important}',
  ' #ppView{padding:0!important;overflow:hidden!important;height:208mm}',
  ' #ppScaler{width:297mm!important;height:208mm!important;margin:0!important;overflow:hidden}',
  ' #ppRoot,#ppRoot.single{transform:none!important;box-shadow:none!important;width:297mm!important;height:208mm!important}',
  ' #ppRoot.single .pcopy:nth-child(2){display:block!important}',
  '}'
  ].join('\n');

  var ov,view,scaler,root,hint,gen=null,mm=96/25.4;
  function build(){
    if(ov)return;
    var st=document.createElement('style');st.id='ppCss';st.textContent=CSS;document.head.appendChild(st);
    ov=document.createElement('div');ov.id='ppOv';
    ov.innerHTML='<div id="ppBar"><button type="button" id="ppPrint">🖨 Print</button><button type="button" class="alt" id="ppNew">🔄 New paper</button><button type="button" class="alt" id="ppClose">✕ Close</button>'+
      '<p id="ppHint">One A4 sheet, landscape — the same paper twice. In the print window choose <b>Paper size: A4</b> and <b>Orientation: Landscape</b> (and <b>Margins: None</b> if you see it).</p></div>'+
      '<div id="ppView"><div id="ppScaler"><div id="ppRoot"></div></div></div>';
    document.body.appendChild(ov);
    view=document.getElementById('ppView');scaler=document.getElementById('ppScaler');root=document.getElementById('ppRoot');hint=document.getElementById('ppHint');
    document.getElementById('ppClose').onclick=close;
    document.getElementById('ppNew').onclick=function(){render()};
    document.getElementById('ppPrint').onclick=function(){fit();setTimeout(function(){window.print()},60)};
    window.addEventListener('resize',function(){if(ov.classList.contains('on'))scale()});
    document.addEventListener('keydown',function(e){if(e.key==='Escape'&&ov.classList.contains('on'))close()});
    window.addEventListener('beforeprint',function(){if(ov.classList.contains('on'))fit()});
  }
  function close(){ov.classList.remove('on');document.body.style.overflow=''}

  /* fit the text so one paper fills (but never overflows) its half of the sheet */
  function fit(){
    var copies=root.querySelectorAll('.pcopy');if(!copies.length)return;
    var c=copies[0],pin=c.querySelector('.pin'),qs=c.querySelector('.pqs');
    var cs=getComputedStyle(c),avail=c.clientHeight-parseFloat(cs.paddingTop)-parseFloat(cs.paddingBottom);
    var lo=6,hi=13,fs=hi;
    [].forEach.call(root.querySelectorAll('.pin'),function(p){p.style.minHeight='0'});
    [].forEach.call(root.querySelectorAll('.pqs'),function(p){p.style.justifyContent='flex-start'});
    function apply(v){[].forEach.call(root.querySelectorAll('.pin'),function(p){p.style.fontSize=v+'pt'})}
    apply(hi);
    if(pin.offsetHeight>avail){
      for(var i=0;i<14;i++){fs=(lo+hi)/2;apply(fs);if(pin.offsetHeight>avail)hi=fs;else lo=fs}
      fs=lo;apply(fs);
      while(pin.offsetHeight>avail&&fs>5){fs-=.1;apply(fs)}
    }
    [].forEach.call(root.querySelectorAll('.pin'),function(p){p.style.minHeight=avail+'px'});
    [].forEach.call(root.querySelectorAll('.pqs'),function(p){p.style.flex='1';p.style.justifyContent='space-evenly'});
  }
  function scale(){
    var wFull=297*mm,wOne=148.5*mm,h=208*mm,avail=view.clientWidth-24;
    var single=avail<wFull*0.75;
    root.classList.toggle('single',single);
    var w=single?wOne:wFull,s=Math.min(1,avail/w);
    root.style.transform='scale('+s+')';
    scaler.style.width=(w*s)+'px';scaler.style.height=(h*s)+'px';
  }
  function render(){
    var one=gen();
    root.innerHTML='<div class="pcopy"><div class="pin">'+one+'</div></div><div class="pcopy"><div class="pin">'+one+'</div></div>';
    /* wrap question blocks so spare height can be shared out evenly */
    [].forEach.call(root.querySelectorAll('.pin'),function(p){
      var qsWrap=document.createElement('div');qsWrap.className='pqs';
      [].slice.call(p.querySelectorAll(':scope > .pp-q')).forEach(function(q){qsWrap.appendChild(q)});
      p.appendChild(qsWrap);
    });
    scale();fit();view.scrollTop=0;
  }
  function open(makePaperHTML){
    build();gen=makePaperHTML;
    ov.classList.add('on');document.body.style.overflow='hidden';
    render();
    /* fonts may arrive late: fit again once they do */
    if(document.fonts&&document.fonts.ready)document.fonts.ready.then(function(){if(ov.classList.contains('on'))fit()});
  }
  window.PaperPrint={open:open};
})();
