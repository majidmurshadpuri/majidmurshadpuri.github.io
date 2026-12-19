/* Shared poetry engine: finds poems by file name and decides Latest / New / Fresh labels (used by the Home, Poetry Section, My Poetry and Poetry I Love pages) */
/* ===== SITE CORE — finds poems by file name and decides Latest / New / Fresh labels (nothing to edit) ===== */
var MM=(function(){
  var DAY=864e5, NEW_DAYS=14, LATEST_DAYS=30;
  /* known poetry forms (the word used in the file name, its names in Urdu / Hindi, and what one "unit" is called) */
  var COUPLET={r:'couplets',u:'اشعار',h:'शेर'}, STANZA={r:'stanzas',u:'بند',h:'बंद'};
  var FORMS=[
    {k:'Ghazal',u:'غزل',h:'ग़ज़ल',pl:'Ghazals',unit:COUPLET,notitle:true},
    {k:'Nazm',u:'نظم',h:'नज़्म',pl:'Nazms',unit:STANZA,free:true},
    {k:'NazmFormatted',u:'پابند نظم',h:'पाबंद नज़्म',pl:'Formatted Nazms',r:'Nazm (formatted)',unit:STANZA},
    {k:'Rubai',u:'رباعی',h:'रुबाई',pl:'Rubais',unit:STANZA},
    {k:'Qita',u:'قطعہ',h:'क़ता',pl:'Qitas',unit:COUPLET},
    {k:'Sher',u:'شعر',h:'शेर',pl:'Shers',unit:COUPLET,single:true,notitle:true},
    {k:'Geet',u:'گیت',h:'गीत',pl:'Geets',unit:STANZA},
    {k:'Doha',u:'دوہا',h:'दोहा',pl:'Dohas',unit:COUPLET,single:true,notitle:true},
    {k:'Marsiya',u:'مرثیہ',h:'मर्सिया',pl:'Marsiyas',unit:STANZA},
    {k:'Naat',u:'نعت',h:'नात',pl:'Naats',unit:STANZA},
    {k:'Hamd',u:'حمد',h:'हम्द',pl:'Hamds',unit:STANZA}
  ];
  function camel(s){return String(s).replace(/([a-z])([A-Z])/g,'$1 $2').replace(/([A-Z]+)([A-Z][a-z])/g,'$1 $2')}
  function hash(s){var h=0;for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return Math.abs(h)}
  function formOf(list,k){for(var i=0;i<list.length;i++)if(list[i].k===k)return list[i];return {k:k,pl:camel(k)+'s',unit:STANZA}}
  function formName(f,L,plural){
    if(L==='u'&&f.u)return f.u; if(L==='h'&&f.h)return f.h;
    return plural?(f.pl||camel(f.k)+'s'):(f.r||camel(f.k));
  }

  /* PoetryConfig.json: {"poets":["AllamaIqbal"],"moreForms":["Masnavi"],"legacy":false} */
  var cfgP=null;
  function config(){
    if(cfgP)return cfgP;
    cfgP=fetch('/poetry/PoetryConfig.json',{cache:'no-cache'}).then(function(r){return r.ok?r.json():{}}).catch(function(){return {}}).then(function(c){
      var forms=FORMS.slice(),poets=[];
      (c.moreForms||[]).forEach(function(k){if(/^[A-Z][A-Za-z]*$/.test(k)&&!forms.some(function(f){return f.k===k}))forms.push(formOf([],k))});
      (c.poets||[]).forEach(function(p){if(/^[A-Z][A-Za-z]*$/.test(p)&&poets.indexOf(p)<0)poets.push(p)});
      return {forms:forms,poets:poets,legacy:c.legacy};
    });
    return cfgP;
  }

  function stamp(j,lm){
    if(j&&typeof j.date==='string'){var t=Date.parse(j.date);if(t)return t}
    if(lm){var t2=Date.parse(lm);if(t2)return t2}
    return 0;
  }
  function fetchOne(url){
    return fetch('/poetry/'+url,{cache:'no-cache'}).then(function(r){
      if(r.status===404)return {missing:true};
      if(!r.ok)return {neterr:true};
      var lm=r.headers.get('Last-Modified');
      return r.text().then(function(t){
        if(/^\s*</.test(t))return {missing:true};           /* a host that answers a web page for a missing file */
        var j;try{j=JSON.parse(t)}catch(x){return {bad:x.message}}
        return {j:j,ts:stamp(j,lm)};
      });
    }).catch(function(){return {neterr:true}});
  }

  /* poems of one kind of file name.  mine:  My<Form><n>.json   others:  <Poet><Form><n>.json
     Counts upward 1, 2, 3 … for each form until a number is missing. */
  function discoverLegacy(poets,forms,mine){
    var combos=[];
    (mine?[null]:poets).forEach(function(p){forms.forEach(function(f){combos.push({p:p,f:f})})});
    var net=false;
    return Promise.all(combos.map(function(c){
      var out=[];
      function step(n){
        var ids=[];for(var k=0;k<4;k++)ids.push(n+k);
        return Promise.all(ids.map(function(i){
          var key=(mine?'':c.p)+c.f.k+i,url=(mine?'My':'')+(mine?'':c.p)+c.f.k+i+'.json';
          return fetchOne(url).then(function(r){r.key=key;r.url=url;r.n=i;return r});
        })).then(function(rs){
          for(var q=0;q<rs.length;q++){
            var r=rs[q];
            if(r.missing)return out;
            if(r.neterr){net=true;return out}
            out.push({key:r.key,url:r.url,n:r.n,poet:mine?null:c.p,form:c.f,j:r.j,ts:r.ts||0,broken:r.bad||null});
          }
          return n+4>400?out:step(n+4);
        });
      }
      return step(1);
    })).then(function(parts){var all=[].concat.apply([],parts);all.net=net;return all});
  }

  /* Latest = the newest one; New / Fresh = anything else added in the last 2 weeks (picked steadily by name) */
  function badges(list){
    var out={},t=list.filter(function(x){return x.ts}).sort(function(a,b){return b.ts-a.ts||b.n-a.n}),now=Date.now();
    if(!t.length)return out;
    if(now-t[0].ts<=LATEST_DAYS*DAY)out[t[0].key]='Latest';
    t.forEach(function(x,i){if(i&&now-x.ts<=NEW_DAYS*DAY)out[x.key]=hash(x.key)%2?'New':'Fresh'});
    return out;
  }
  function ymd(ts){var d=new Date(ts);return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)}
  function lines(v){
    if(Array.isArray(v))return v.map(function(x){return String(x).trim()}).filter(Boolean);
    if(typeof v==='string')return v.split('|').map(function(x){return x.trim()}).filter(Boolean);
    return [];
  }
  function units(j){var a=j.couplets||j.stanzas||j.verses||j.bands;if(a)return a;if(j.u||j.h||j.r)return [{u:j.u,h:j.h,r:j.r}];return []}
  function titleOf(j){                                     /* a plain-text title for lists and pop-ups */
    var t=j.title;if(t){var s=t.r||t.h||t.u;if(s)return s}
    var c=units(j)[0];if(!c)return 'Untitled';
    return lines(c.r)[0]||lines(c.h)[0]||lines(c.u)[0]||'Untitled';
  }

  /* the videos page keeps its list inside the page — read the dated entries from it */
  function videos(){
    return fetch('/poetry/MyPoetryVideos.html',{cache:'no-cache'}).then(function(r){return r.ok?r.text():''}).catch(function(){return ''}).then(function(t){
      var m=/<script id="my-videos">([\s\S]*?)<\/script>/.exec(t);
      var s=(m?m[1]:'').replace(/\/\*[\s\S]*?\*\//g,'').replace(/(^|\s)\/\/[^\n]*/g,'$1');
      var rx=/\{[^{}]*?url\s*:\s*['"]([^'"]+)['"][^{}]*?\}/g,e,items=[];
      while((e=rx.exec(s))){
        if(/XXXXXXXX/.test(e[1]))continue;
        var d=/date\s*:\s*['"](\d{4}-\d{2}-\d{2})['"]/.exec(e[0]);
        items.push({url:e[1],short:/shorts\//.test(e[1]),ts:d?Date.parse(d[1]):0});
      }
      return items;
    });
  }


  /* ONE FILE PER POET:  MyPoetry.json (yours)  and  <Poet>.json (others, e.g. AllamaIqbal.json)
     {"poet":{"u":"..","h":"..","r":".."},"poems":[{"form":"Ghazal","date":"2026-11-13","title":{...},"couplets":[...]}, ...]}
     Poems get keys  <Poet><Form><n>  (n counts up per form, in the order written in the file). */
  function fromPoetFile(poet,forms,r){
    var out=[],cnt={},fl=forms.slice();
    if(!r||!r.j)return out;
    var list=Array.isArray(r.j)?r.j:(r.j.poems||[]);
    list.forEach(function(p,i){
      var fk=String(p.form||'').replace(/[\s_\-]+/g,'');
      if(/^(nazmformatted|formattednazm|pabandnazm|nazmpaband)$/i.test(fk))fk='NazmFormatted';
      fk=fk.charAt(0).toUpperCase()+fk.slice(1);
      var f=null;for(var a=0;a<fl.length;a++)if(fl[a].k.toLowerCase()===fk.toLowerCase()){f=fl[a];break}
      if(!f)f=formOf([],fk||'Poem');
      cnt[f.k]=(cnt[f.k]||0)+1;
      var n=cnt[f.k],j={};
      if(r.j.poet)j.poet=r.j.poet;
      for(var k in p)if(k!=='form')j[k]=p[k];
      var t=0;if(typeof p.date==='string'){t=Date.parse(p.date)||0}
      out.push({key:(poet||'')+f.k+n,url:(poet?poet:'MyPoetry')+'.json',n:n,poet:poet,form:f,j:j,ts:t,broken:null});
    });
    return out;
  }
  function poetFile(poet,forms){
    var url=(poet||'MyPoetry')+'.json';
    return fetch('/poetry/'+url,{cache:'no-cache'}).then(function(r){
      if(!r.ok)return [];
      return r.text().then(function(t){
        if(/^\s*</.test(t))return [];
        var j;try{j=JSON.parse(t)}catch(x){return [{key:(poet||'My')+'BrokenFile',url:url,n:1,poet:poet,form:formOf([],'Poem'),j:null,ts:0,broken:x.message}]}
        return fromPoetFile(poet,forms,{j:j});
      });
    }).catch(function(){return []});
  }
  function merge(a,b){var seen={};a.forEach(function(x){seen[x.key]=1});return a.concat(b.filter(function(x){return !seen[x.key]}))}


  /* used by the My Poetry / Poetry I Love pages: poet files first, then old one-file-per-poem files */
  function discover(poets,forms,mine){
    return config().then(function(c){
      var legacy=c.legacy!==false;
      var pf=mine?poetFile(null,forms).then(function(a){return a}):Promise.all((poets||[]).map(function(p){return poetFile(p,forms)})).then(function(x){return [].concat.apply([],x)});
      return Promise.all([pf,legacy?discoverLegacy(poets,forms,mine):Promise.resolve([])]).then(function(r){var m=merge(r[0],r[1]);m.net=r[1].net;return m});
    });
  }


  /* Collections: themed groups whose poems live INSIDE the collection's own file, so no per-poet files are needed.
     Collections.json lists the collections; each one has its file  collections/<id>.json  (or "poems"/"poets" written right inside the list). */
  var colP=null;
  function slugOf(po,i){var r=(po&&typeof po==='object')?(po.r||po.h||po.u||''):String(po||'');var s=r.replace(/[^A-Za-z ]/g,' ').split(/\s+/).filter(Boolean).map(function(w){return w.charAt(0).toUpperCase()+w.slice(1)}).join('');return s||('Poet'+(i||0))}
  function tx(v,d){return typeof v==='string'?{r:v}:(v&&typeof v==='object'?v:d)}
  function readFile(url){
    return fetch(url, {cache:'no-cache'}).then(function(r){return r.ok?r.text():null}).then(function(t){
      if(t===null||/^\s*</.test(t))return {missing:true};
      try{return {j:JSON.parse(t)}}catch(x){return {bad:x.message}}
    }).catch(function(){return {missing:true}});
  }
  function collItems(c,j,forms){
    /* j: {"poets":[{poet:{…},poems:[…]}]}  and/or  {"poems":[{poet:{…},form:…}]}  (or just an array of poems) */
    var flat=[];
    var poets=Array.isArray(j)?[]:(j.poets||[]),poems=Array.isArray(j)?j:(j.poems||[]);
    poets.forEach(function(po){(po.poems||[]).forEach(function(p){var q={};for(var k in p)q[k]=p[k];if(!q.poet&&po.poet)q.poet=po.poet;flat.push(q)})});
    poems.forEach(function(p){flat.push(p)});
    var idk=c.id.replace(/[^A-Za-z]/g,'')||'Collection';
    return fromPoetFile('',forms,{j:{poems:flat}}).map(function(x,i){
      var po=x.j.poet,sl=slugOf(po,0);
      x.key=idk+(i+1);x.poet=sl;x.url=c.file;x.coll=c.id;return x;
    });
  }
  function collections(){
    if(colP)return colP;
    colP=config().then(function(cfg){
      return readFile('/poetry/Collections.json').then(function(idx){
        if(!idx.j)return [];
        var list=Array.isArray(idx.j)?idx.j:(idx.j.collections||[]),seen={};
        list=list.filter(function(c){return c&&c.id&&!seen[c.id]&&(seen[c.id]=1)});
        return Promise.all(list.map(function(c){
          var col={id:String(c.id),type:String(c.type||''),title:tx(c.title,{r:String(c.id)}),note:tx(c.note,null),file:c.file||('collections/'+c.id+'.json'),items:[],problem:null};
          var inline=(c.poems||c.poets)?Promise.resolve({j:{poems:c.poems||[],poets:c.poets||[]}}):readFile(col.file);
          return inline.then(function(r){
            if(r.missing)col.problem='file not found: '+col.file;
            else if(r.bad)col.problem=col.file+' is not valid JSON ('+r.bad+')';
            else col.items=collItems(col,r.j,cfg.forms);
            return col;
          });
        }));
      });
    }).catch(function(){return []});
    return colP;
  }

  /* one call that gathers everything (used by the home page and the Poetry Section page) */
  function scan(){
    return config().then(function(c){
      var legacy=c.legacy!==false;
      return Promise.all([
        poetFile(null,c.forms),
        Promise.all(c.poets.map(function(p){return poetFile(p,c.forms)})),
        legacy?discoverLegacy(null,c.forms,true):Promise.resolve([]),
        legacy?discoverLegacy(c.poets,c.forms,false):Promise.resolve([]),
        videos()
      ]).then(function(r){
        var mine=merge(r[0],r[2]),loved=merge([].concat.apply([],r[1]),r[3]);
        return {cfg:c,mine:mine,loved:loved,vids:r[4]};
      });
    });
  }
  return {collections:collections,FORMS:FORMS,camel:camel,formOf:formOf,formName:formName,config:config,discover:discover,badges:badges,
          scan:scan,videos:videos,lines:lines,units:units,titleOf:titleOf,ymd:ymd,DAY:DAY,NEW_DAYS:NEW_DAYS,LATEST_DAYS:LATEST_DAYS,hash:hash};
})();

