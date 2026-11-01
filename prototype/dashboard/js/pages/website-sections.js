/* TAM Real Estate Admin - Website section pages: General Settings, About the Group, Contact & Working Hours, Link Control, Group Companies, Fields of Work, Partners in Success, Photos and Videos. */
"use strict";
/* ================= General Settings (Super Admin) ================= */
var STAT_PREFIX = function(){ return [['', t('none')], ['+', '+']]; };
FDEF['general-settings'] = {
  eyebrow:'nav.secAdmin', title:'gs.title', sub:'gs.sub', area:'settings', logKey:'a.gs.saved', saved:'gs.saved',
  exp:{label:'gs.export', what:'settings', file:'general-settings.json'},
  get:function(){ return S.db.settings; }, put:function(d){ S.db.settings = d; },
  top:function(d){ return d.maint ? '<p class="warnline">'+ic('i-alert')+'<span>'+tx('gs.maintOn')+'</span></p>' : ''; },
  sections:[
    {t:'gs.s.identity', s:'gs.s.identityHint', fields:[
      {k:'name', type:'bi', label:'gs.f.name', req:true, max:60},
      {k:'tagline', type:'bi', label:'gs.f.tagline', req:true, max:90},
      {k:'logo', type:'img', label:'gs.f.logo', req:true, logo:true},
      {k:'logoWhite', type:'img', label:'gs.f.logoWhite', req:true, logo:true, dark:true, hint:'gs.f.logoWhiteHint'}]},
    {t:'gs.s.home', s:'gs.s.homeHint', fields:[
      {k:'heroEyebrow', type:'bi', label:'gs.f.heroEyebrow', req:true, max:60},
      {k:'heroTitle', type:'bi', label:'gs.f.heroTitle', req:true, max:90},
      {k:'heroLead', type:'bi', label:'gs.f.heroLead', req:true, area:true, rows:3, max:240},
      {k:'stats', type:'rows', label:'sd.stats', hint:'sd.statsHint', add:'gs.addStat', max:4, item:'gs.stat',
        title:function(r){ return (r.prefix||'')+(r.value==null?'':num(r.value))+' '+L(r.label); },
        blank:function(){ return {prefix:'', value:null, label:{en:'',ar:''}}; },
        fields:[{k:'prefix', type:'select', label:'sd.prefix', opts:STAT_PREFIX}, {k:'value', type:'num', label:'sd.value', req:true, max:7}, {k:'label', type:'bi', label:'sd.label', req:true, max:40}]}]},
    {t:'gs.s.seo', s:'gs.s.seoHint', fields:[
      {k:'seoTitle', type:'bi', label:'gs.f.seoTitle', req:true, max:70, hint:'gs.f.seoTitleHint'},
      {k:'seoDesc', type:'bi', label:'gs.f.seoDesc', req:true, area:true, rows:3, max:200, hint:'gs.f.seoDescHint'},
      {k:'shareImg', type:'img', label:'gs.f.shareImg', req:true, hint:'gs.f.shareImgHint'}]},
    {t:'gs.s.lang', fields:[
      {k:'defLang', type:'select', label:'gs.f.defLang', opts:function(){ return [['en', t('lang.en')], ['ar', t('lang.ar')]]; }, hint:'gs.f.defLangHint'},
      {k:'langSwitch', type:'toggle', label:'gs.f.langSwitch', hint:'gs.f.langSwitchHint'}]},
    {t:'gs.s.notify', fields:[
      {k:'notifyEmail', type:'email', label:'gs.f.notifyEmail', req:true, max:120, hint:'gs.f.notifyEmailHint'}]},
    {t:'gs.s.status', fields:[
      {k:'maint', type:'toggle', label:'gs.f.maint', hint:'gs.f.maintHint', re:true},
      {k:'maintMsg', type:'bi', label:'gs.f.maintMsg', area:true, rows:3, max:300, req:function(d){ return !!d.maint; }}]}
  ],
  validate:function(d, errs){ (d.stats||[]).forEach(function(r, i){ if(r.value!=null && r.value > 9999999) errs['stats.'+i+'.value'] = 'f.v.req'; }); }
};
VIEWS['general-settings'] = {perm:'settings', render:function(){ return fdPage('general-settings'); }};

/* ================= About the Group ================= */
var VAL_IC = ['bond','gem','grow','shield','users','key','chart','home','design','mega'];
FDEF['about-group'] = {
  eyebrow:'nav.secContent', title:'ab.title', sub:'ab.sub', area:'content', logKey:'a.ab.saved', saved:'ab.saved',
  exp:{label:'ab.export', what:'about', file:'about.json'},
  get:function(){ return S.db.about; }, put:function(d){ S.db.about = d; },
  sections:[
    {t:'ab.s.head', s:'ab.s.headHint', fields:[
      {k:'eyebrow', type:'bi', label:'ab.f.eyebrow', req:true, max:40},
      {k:'title', type:'bi', label:'ab.f.title', req:true, max:80},
      {k:'motto', type:'bi', label:'ab.f.motto', req:true, max:90}]},
    {t:'ab.s.founded', s:'ab.s.foundedHint', fields:[
      {k:'year', type:'num', label:'ab.f.year', req:true, max:4, check:function(v){ return v<1900 || v>2100 ? 'ab.v.year' : ''; }},
      {k:'place', type:'bi', label:'ab.f.place', req:true, max:60}]},
    {t:'ab.s.text', fields:[
      {k:'p1', type:'bi', label:'ab.f.p1', req:true, area:true, rows:6, max:1600},
      {k:'p2', type:'bi', label:'ab.f.p2', opt:true, area:true, rows:6, max:3200, hint:'ab.f.p2Hint'}]},
    {t:'ab.s.values', s:'ab.s.valuesHint', fields:[
      {k:'values', type:'rows', label:'ab.f.values', add:'ab.addValue', max:6, min:1, minErr:'ab.v.values', item:'ab.value',
        title:function(r){ return L(r.t) || '—'; },
        blank:function(){ return {i:'bond', t:{en:'',ar:''}, d:{en:'',ar:''}}; },
        fields:[{k:'i', type:'select', label:'ed.featIcon', opts:function(){ return VAL_IC.map(function(k){ return [k, t('icn.'+k)]; }); }},
                {k:'t', type:'bi', label:'ab.f.vTitle', req:true, max:40}, {k:'d', type:'bi', label:'ab.f.vText', req:true, max:90}]}]},
    {t:'ab.s.photo', fields:[{k:'img', type:'img', label:'ab.f.img', req:true}]}
  ]
};
VIEWS['about-group'] = {perm:'content', render:function(){ return fdPage('about-group'); }};

/* ================= Contact & Working Hours ================= */
function hoursHTML(D, scope, errs){
  var rows = (D.hours||[]).map(function(h, i){
    var p = 'hours.'+i, bad = errs && errs[p];
    return '<div class="hrow'+(h.open?'':' is-closed')+'"><b>'+esc(wdName(h.d, S.lang, true))+'</b>'
      + '<label class="toggle toggle--sm"><input type="checkbox" id="'+fid(scope, p+'.open')+'" data-ch="'+scope+'" data-k="'+p+'.open" data-re="1"'+(h.open?' checked':'')+'><span class="toggle__ui" aria-hidden="true"></span><span>'+tx(h.open?'hr.open':'hr.closed')+'</span></label>'
      + (h.open ? '<span class="hrow__t"><input class="input ltr" type="time" id="'+fid(scope, p+'.from')+'" data-in="'+scope+'" data-k="'+p+'.from" value="'+esc(h.from||'')+'" aria-label="'+esc(wdName(h.d, S.lang, true)+' · '+t('hr.from'))+'"'+(bad?' aria-invalid="true"':'')+'><span aria-hidden="true">–</span>'
        + '<input class="input ltr" type="time" id="'+fid(scope, p+'.to')+'" data-in="'+scope+'" data-k="'+p+'.to" value="'+esc(h.to||'')+'" aria-label="'+esc(wdName(h.d, S.lang, true)+' · '+t('hr.to'))+'"'+(bad?' aria-invalid="true"':'')+'></span>' : '<span class="muted small">'+tx('hr.closedNote')+'</span>')
      + (bad ? '<span class="err">'+tx(bad)+'</span>' : '')+'</div>';
  }).join('');
  return '<div class="field full"><span class="flabel">'+tx('hr.week')+'</span><div class="hours">'+rows+'</div>'+(errs && errs.hours ? '<span class="err">'+tx(errs.hours)+'</span>' : '')+'</div>';
}
function hoursSummary(hours, lang){
  var week = WEEK.map(function(wd){ for(var i=0;i<hours.length;i++){ if(hours[i].d===wd) return hours[i]; } return {d:wd, open:false}; });
  var ar = lang==='ar', sep = ar ? '، ' : ', ';
  function nm(i){ return wdName(week[i].d, lang, ar); }
  function span(a, b){ return a===b ? nm(a) : b-a===1 ? nm(a)+sep+nm(b) : nm(a)+' - '+nm(b); }
  function range(h){ if(!h.from || !h.to) return ''; return (fHM(h.from, lang)+' – '+fHM(h.to, lang)).replace(/[\u202f\u00a0]/g, ' '); }   /* plain spaces in text meant for the website */
  function key(h){ return h.from+'-'+h.to; }
  /* runs of open days in a row, Saturday first; days with the same hours are grouped for the time text */
  var runs = [], cur = null;
  week.forEach(function(h, i){ if(!h.open){ cur = null; return; } if(cur && cur.b===i-1) cur.b = i; else { cur = {a:i, b:i}; runs.push(cur); } });
  if(!runs.length) return {days:'', time:''};
  var days = runs.length===1 && runs[0].a===0 && runs[0].b===6 ? tl('hr.daily', lang) : runs.map(function(r){ return span(r.a, r.b); }).join(sep);
  var groups = [], g = null;
  week.forEach(function(h, i){ if(!h.open){ g = null; return; } if(g && g.b===i-1 && g.k===key(h)) g.b = i; else { g = {a:i, b:i, k:key(h)}; groups.push(g); } });
  var same = groups.every(function(x){ return x.k===groups[0].k; });
  var time = same ? range(week[groups[0].a]) : groups.map(function(x){ return span(x.a, x.b)+' '+range(week[x.a]); }).join(ar ? '، ' : ' · ');
  return {days:days, time:time};
}
function hoursMismatch(d){
  var en = hoursSummary(d.hours||[], 'en'), ar = hoursSummary(d.hours||[], 'ar'), x = d.days||{}, y = d.time||{};
  function n(s){ return String(s||'').replace(/[\s\u202f\u00a0]+/g, ' ').trim(); }
  return n(x.en)!==n(en.days) || n(x.ar)!==n(ar.days) || n(y.en)!==n(en.time) || n(y.ar)!==n(ar.time);
}
function mismatchHTML(d){ return hoursMismatch(d) ? '<p class="warnline">'+ic('i-alert')+'<span>'+tx('ct.mismatch')+'</span></p>' : ''; }
FDEF['contact-hours'] = {
  eyebrow:'nav.secAdmin', title:'ct.title', sub:'ct.sub', area:'settings', logKey:'a.ct.saved', saved:'ct.saved',
  exp:{label:'ct.export', what:'contact', file:'contact-and-hours.json'},
  get:function(){ return S.db.contact; }, put:function(d){ S.db.contact = d; },
  sections:[
    {t:'sd.contact', s:'sd.contactHint', fields:[
      {k:'phone', type:'tel', label:'sd.phone', req:true, max:30},
      {k:'whatsapp', type:'num', str:true, label:'sd.wa', req:true, max:15, hint:'sd.waHint', check:function(v){ return /^974\d{8}$/.test(String(v)) ? '' : 'sd.v.wa'; }},
      {k:'email', type:'email', label:'sd.email', req:true, max:120},
      {k:'map', type:'url', label:'ct.f.map', opt:true, max:300, hint:'ct.f.mapHint'},
      {k:'office', type:'bi', label:'sd.office', req:true, max:80}]},
    {t:'ct.s.hours', s:'ct.s.hoursHint', note:function(d){ return '<div id="ctMismatch">'+mismatchHTML(d)+'</div>'; }, side:function(){ return '<button class="btn btn--line btn--sm" type="button" data-act="ct-gen">'+ic('i-refresh')+tx('ct.gen')+'</button>'; }, fields:[
      {k:'hours', type:'hours', render:hoursHTML},
      {k:'days', type:'bi', label:'ct.f.days', req:true, max:60, hint:'ct.f.daysHint'},
      {k:'time', type:'bi', label:'ct.f.time', req:true, max:140}]}
  ],
  validate:function(d, errs){
    var anyOpen = false;
    (d.hours||[]).forEach(function(h, i){ if(!h.open) return; anyOpen = true; if(!h.from || !h.to || h.from >= h.to) errs['hours.'+i] = 'ct.v.time'; });
    if(!anyOpen) errs.hours = 'ct.v.open';
  }
};
VIEWS['contact-hours'] = {perm:'content', render:function(){ return fdPage('contact-hours'); }};
ACT['ct-gen'] = function(){
  var F = S.fd; if(!F) return; var en = hoursSummary(F.draft.hours, 'en'), ar = hoursSummary(F.draft.hours, 'ar');
  F.draft.days = {en:en.days, ar:ar.days}; F.draft.time = {en:en.time, ar:ar.time};
  fdTouch(true, 'fd-days-en'); toast(t('ct.genDone'));
};

/* ================= Link Control ================= */
var NETS = ['instagram','tiktok','snapchat','facebook','youtube','x','linkedin','whatsapp'];
var NET_IC = {instagram:'b-ig', tiktok:'b-tt', snapchat:'b-sc', facebook:'b-fb', youtube:'b-yt', whatsapp:'b-wa'};
function linkRows(key, addKey, itemKey){
  return {k:key, type:'rows', label:'lk.f.'+key, hint:'lk.f.'+key+'Hint', add:addKey, max:14, cols:2, item:itemKey,
    title:function(r){ return L(r.label) || r.href || '—'; },
    blank:function(){ return {label:{en:'',ar:''}, href:'#', tab:false, on:true}; },
    fields:[{k:'label', type:'bi', label:'lk.f.label', req:true, max:40},
            {k:'href', type:'text', label:'lk.f.href', req:true, ltr:true, full:true, max:300, ph:'#about', check:function(v){ return linkOk(v) ? '' : 'lk.v.href'; }},
            {k:'tab', type:'toggle', label:'lk.f.tab'},
            {k:'on', type:'toggle', label:'lk.f.on'}]};
}
FDEF['link-control'] = {
  eyebrow:'nav.secAdmin', title:'lk.title', sub:'lk.sub', area:'content', logKey:'a.lk.saved', saved:'lk.saved',
  exp:{label:'lk.export', what:'links', file:'links.json'},
  get:function(){ return S.db.links; }, put:function(d){ S.db.links = d; },
  sections:[
    {t:'lk.s.menu', s:'lk.s.menuHint', note:function(){ return '<p class="hint">'+tx('lk.anchors')+' <code class="anchors" dir="ltr">#home #about #project #properties #rent #sale #services #gallery #blog #profile #contact</code></p>'; }, fields:[linkRows('menu', 'lk.addLink', 'lk.link')]},
    {t:'lk.s.footer', s:'lk.s.footerHint', fields:[linkRows('footer', 'lk.addLink', 'lk.link')]},
    {t:'sd.social', s:'sd.socialHint', fields:[
      {k:'social', type:'rows', label:'lk.f.social', add:'lk.addSocial', max:8, cols:2, item:'lk.link',
        title:function(r){ return t('net.'+r.net); },
        blank:function(){ return {net:'instagram', url:'', on:true}; },
        fields:[{k:'net', type:'select', label:'lk.f.net', opts:function(){ return NETS.map(function(n){ return [n, t('net.'+n)]; }); }},
                {k:'url', type:'url', label:'lk.f.url', req:true, max:300},
                {k:'on', type:'toggle', label:'lk.f.on'}]}]},
    {t:'sd.links', s:'lk.s.pageHint', fields:[{k:'linksPage', type:'url', label:'lk.f.page', req:true, max:300}]}
  ]
};
VIEWS['link-control'] = {perm:'content', render:function(){ return fdPage('link-control'); }};

/* ================= Group Companies ================= */
function logoTile(img, name){ return '<span class="lcard__logo">'+(img ? '<img src="'+photoSrc(img)+'" alt="">' : '<span class="mono">'+esc(initials(name))+'</span>')+'</span>'; }
function linkLine(url){ return url ? '<a class="lcard__link ltr" href="'+esc(url)+'" target="_blank" rel="noopener">'+esc(url.replace(/^https?:\/\/(www\.)?/,'').replace(/\/$/,''))+ic('i-ext')+'</a>' : ''; }
LDEF['group-companies'] = {
  coll:'companies', idp:'co', eyebrow:'nav.secContent', title:'gc.title', sub:'gc.sub', addLabel:'gc.add', note:'gc.note',
  emptyIcon:'i-layers', emptyT:'gc.empty', exp:{label:'gc.export', what:'companies', file:'group-companies.json'},
  head:{key:'companiesHead', fields:[{k:'title', type:'bi', label:'ld.f.title', req:true, max:80}, {k:'lead', type:'bi', label:'ld.f.lead', area:true, rows:2, max:240, opt:true}]},
  nameOf:function(x){ return x.name; },
  blank:function(){ return {name:{en:'',ar:''}, sector:LKEYS('sector')[0]||'', logo:'', desc:{en:'',ar:''}, url:'', on:true}; },
  fields:[{k:'name', type:'bi', label:'gc.f.name', req:true, max:60},
          {k:'sector', type:'select', label:'gc.f.sector', opts:function(D, v){ return listOpts('sector', v); }},
          {k:'url', type:'url', label:'gc.f.url', opt:true, max:200},
          {k:'logo', type:'img', label:'gc.f.logo', opt:true, logo:true},
          {k:'desc', type:'bi', label:'gc.f.desc', req:true, area:true, rows:3, max:320},
          {k:'on', type:'toggle', label:'ld.f.show'}],
  card:function(x){ return '<div class="lcard__row">'+logoTile(x.logo, L(x.name))+'<div class="lcard__b"><p class="lcard__k">'+esc(LBL('sector', x.sector))+'</p><h3 class="lcard__t">'+esc(L(x.name))+'</h3>'+linkLine(x.url)+'</div></div><p class="lcard__p">'+esc(L(x.desc))+'</p>'; }
};
VIEWS['group-companies'] = {perm:'content', render:function(){ return ldPage('group-companies'); }};

/* ================= Fields of Work ================= */
LDEF['fields-of-work'] = {
  coll:'fields', idp:'fw', eyebrow:'nav.secContent', title:'fw.title', sub:'fw.sub', addLabel:'fw.add', gridCls:'lgrid lgrid--2',
  emptyIcon:'i-design', emptyT:'fw.empty', exp:{label:'fw.export', what:'fields', file:'fields-of-work.json'},
  head:{key:'fieldsHead', fields:[{k:'eyebrow', type:'bi', label:'ld.f.eyebrow', req:true, max:40}, {k:'title', type:'bi', label:'ld.f.title', req:true, max:80}, {k:'lead', type:'bi', label:'ld.f.lead', area:true, rows:2, max:260, opt:true}]},
  nameOf:function(x){ return x.title; },
  blank:function(){ return {title:{en:'',ar:''}, desc:{en:'',ar:''}, tags:{en:'',ar:''}, on:true}; },
  fields:[{k:'title', type:'bi', label:'fw.f.title', req:true, max:60},
          {k:'desc', type:'bi', label:'fw.f.desc', req:true, area:true, rows:5, max:1200},
          {k:'tags', type:'bi', label:'fw.f.tags', opt:true, max:120, hint:'fw.f.tagsHint'},
          {k:'on', type:'toggle', label:'ld.f.show'}],
  card:function(x, i){
    var tags = String(L(x.tags)||'').split(/[,،]/).map(function(s){ return s.trim(); }).filter(Boolean);
    return '<div class="lcard__row"><span class="lcard__num">'+pad2(i+1)+'</span><div class="lcard__b"><h3 class="lcard__t">'+esc(L(x.title))+'</h3></div></div><p class="lcard__p lcard__p--4">'+esc(L(x.desc))+'</p>'+(tags.length?'<p class="chips-s">'+tags.map(function(s){ return '<span>'+esc(s)+'</span>'; }).join('')+'</p>':'');
  }
};
VIEWS['fields-of-work'] = {perm:'content', render:function(){ return ldPage('fields-of-work'); }};

/* ================= Partners in Success ================= */
LDEF['partners'] = {
  coll:'partners', idp:'pt', eyebrow:'nav.secContent', title:'pt.title', sub:'pt.sub', addLabel:'pt.add', note:'pt.note', gridCls:'lgrid lgrid--4',
  emptyIcon:'i-handshake', emptyT:'pt.empty', exp:{label:'pt.export', what:'partners', file:'partners.json'},
  head:{key:'partnersHead', fields:[{k:'title', type:'bi', label:'ld.f.title', req:true, max:80}, {k:'lead', type:'bi', label:'ld.f.lead', area:true, rows:2, max:240, opt:true}]},
  nameOf:function(x){ return x.name; },
  blank:function(){ return {name:{en:'',ar:''}, type:LKEYS('partner')[0]||'', logo:'', url:'', on:true}; },
  fields:[{k:'name', type:'bi', label:'pt.f.name', req:true, max:60},
          {k:'type', type:'select', label:'pt.f.type', opts:function(D, v){ return listOpts('partner', v); }},
          {k:'url', type:'url', label:'gc.f.url', opt:true, max:200},
          {k:'logo', type:'img', label:'gc.f.logo', opt:true, logo:true, hint:'pt.f.logoHint'},
          {k:'on', type:'toggle', label:'ld.f.show'}],
  card:function(x){ return '<div class="lcard__brand">'+logoTile(x.logo, L(x.name))+'</div><p class="lcard__k">'+esc(LBL('partner', x.type))+'</p><h3 class="lcard__t">'+esc(L(x.name))+'</h3>'+linkLine(x.url); }
};
VIEWS['partners'] = {perm:'content', render:function(){ return ldPage('partners'); }};

/* ================= Photos and Videos (the website's gallery) ================= */
LDEF['photos-videos'] = {
  coll:'gallery', idp:'g', eyebrow:'nav.secContent', title:'pv.title', sub:'pv.sub', note:'pv.note', gridCls:'lgrid lgrid--4',
  emptyIcon:'i-cam', emptyT:'pv.empty', emptyP:'pv.emptyP', exp:{label:'pv.export', what:'gallery', file:'photos-and-videos.json'},
  head:{key:'galleryHead', fields:[{k:'eyebrow', type:'bi', label:'ld.f.eyebrow', req:true, max:40}, {k:'title', type:'bi', label:'ld.f.title', req:true, max:80}, {k:'hint', type:'bi', label:'pv.f.hint', opt:true, max:120}]},
  nameOf:function(x){ return x.title; },
  filter:function(x){ var f = S.f.pv, m = media(x.media); if(f.type!=='all' && (!m || m.type!==f.type)) return false; if(f.album!=='all' && x.album!==f.album) return false; return true; },
  addActs:function(){ return '<button class="btn btn--line" type="button" data-act="pv-video">'+ic('i-play')+tx('pv.addVideo')+'</button><button class="btn btn--solid" type="button" data-act="pv-photos">'+ic('i-plus')+tx('pv.addPhotos')+'</button>'; },
  tools:function(){
    var f = S.f.pv, all = S.db.gallery, cnt = {all:all.length, photo:0, video:0};
    all.forEach(function(g){ var m = media(g.media); if(m) cnt[m.type]++; });
    return '<div class="toolbar" style="padding:0;border:0"><div class="seg" role="group" aria-label="'+esc(t('pv.title'))+'">'+['all','photo','video'].map(function(k){ return '<button type="button" data-act="pv-type" data-k="'+k+'" aria-pressed="'+(f.type===k)+'">'+tx(k==='all'?'all':'mg.f.'+k)+'<span class="n">'+cnt[k]+'</span></button>'; }).join('')+'</div><div class="grow"></div>'
      + selectHTML('pvAlbum', [['all', t('pv.albumAll')]].concat(listOpts('album')), f.album, 'data-ch="pv-album" aria-label="'+esc(t('pv.f.album'))+'" style="width:auto"').replace('class="select"','class="select select--sm"')+'</div>';
  },
  blank:function(){ return {media:'', title:{en:'',ar:''}, album:LKEYS('album')[0]||'', on:true}; },
  fields:[{k:'media', type:'html', html:function(D){ var m = media(D.media); return '<div class="field full"><span class="flabel">'+tx(m && m.type==='video' ? 'mg.type.video' : 'mg.type.photo')+'</span><div class="fimg">'+(m && mediaThumb(m) ? '<img src="'+mediaThumb(m)+'" alt="">' : '<span class="fimg__none">'+ic('i-play')+'</span>')+'<div class="fimg__b"><span class="small muted">'+esc(m ? mediaName(m) : '—')+'</span>'+(m && m.type==='video' ? '<span class="small ltr" style="overflow-wrap:anywhere">'+esc(m.url)+'</span>' : '')+'</div></div></div>'; }},
          {k:'title', type:'bi', label:'pv.f.title', req:true, max:90},
          {k:'album', type:'select', label:'pv.f.album', opts:function(D, v){ return listOpts('album', v); }},
          {k:'on', type:'toggle', label:'ld.f.show'}],
  card:function(x){
    var m = media(x.media), th = mediaThumb(m);
    return '<div class="pvthumb">'+(th ? '<img src="'+th+'" alt="" loading="lazy">' : '<span class="fimg__none">'+ic('i-play')+'</span>')+(m && m.type==='video' ? '<span class="mtile__play">'+ic('i-play')+'</span>' : '')+'</div>'
      + '<p class="lcard__k">'+esc(LBL('album', x.album))+(m && m.type==='video' ? ' · '+esc(videoHost(m.url)) : '')+'</p><h3 class="lcard__t lcard__t--sm">'+esc(L(x.title))+'</h3>';
  }
};
VIEWS['photos-videos'] = {perm:'content', render:function(){ return ldPage('photos-videos'); }};
ACT['pv-type'] = function(el){ S.f.pv.type = el.getAttribute('data-k'); keepScroll(renderView); };
CH['pv-album'] = function(el){ S.f.pv.album = el.value; keepScroll(renderView); };
ACT['pv-photos'] = function(){
  var have = S.db.gallery.map(function(g){ return g.media; });
  openLibrary({exclude:have, onPick:function(picks){
    if(!picks.length) return;
    var album = S.f.pv.album!=='all' ? S.f.pv.album : (LKEYS('album')[0]||'');
    picks.forEach(function(k){ var m = media(k); S.db.gallery.push({id:uid('g'), media:k, title:clone(m ? m.alt : {en:'',ar:''}), album:album, on:true}); });
    commit('content', 'a.pv.added', {n:picks.length});
    S.f.pv.type = 'all'; keepScroll(renderView); toast(t('pv.added', {n:pl('photo', picks.length)}));
  }});
};
ACT['pv-video'] = function(){
  mdOpen({title:t('pv.addVideo'), intro:tx('pv.videoIntro'), fields:videoFields(true), draft:{url:'', alt:{en:'',ar:''}, poster:'', album:S.f.pv.album!=='all' ? S.f.pv.album : (LKEYS('album')[0]||'')}, ok:t('pv.addVideo'), okIcon:'i-plus',
    onSave:function(d){
      var m = addVideo(d);
      S.db.gallery.push({id:uid('g'), media:m.id, title:clone(d.alt), album:d.album, on:true});
      commit('content', 'a.pv.video', {name:d.alt}); S.f.pv.type = 'all'; keepScroll(renderView); toast(t('mg.videoAdded'));
    }});
};
