/* TAM Real Estate Admin - Saved Gallery (media library) and the media drawer. */
"use strict";
/* ================= saved gallery (media library) =================
   Every photo, video link and document the website uses. Photos come from the website's own files
   or are uploaded here; videos are YouTube or Vimeo links; documents come from Company Profiles. */
var ASSET_SIZE = Object.assign({}, ASSET_BYTES), DIMS = {};   /* photo file sizes, listed in js/images.js */
function media(id){ var a = S.db && S.db.media; if(!a) return null; for(var i=0;i<a.length;i++){ if(a[i].id===id) return a[i]; } return null; }
function mediaName(m, lang){ if(!m) return ''; return L(m.alt, lang) || m.file || t('ph.upload'); }
function mediaPhotos(){ return S.db.media.filter(function(m){ return m.type==='photo'; }); }
function mediaVideos(){ return S.db.media.filter(function(m){ return m.type==='video'; }); }
function logoCls(m){ return m && m.logo ? ' is-logo'+(m.logo==='dark' ? ' is-dark' : '') : ''; }
function mediaThumb(m){ if(!m) return ''; return m.type==='video' ? (m.poster ? photoSrc(m.poster) : '') : photoSrc(m.src||m.id); }
function videoHost(url){ url = String(url||''); if(/youtu\.?be/.test(url)) return t('net.youtube'); if(/vimeo\.com/.test(url)) return t('net.vimeo'); return t('mg.video'); }
function sizeText(b){ if(!b) return ''; return sizeLabel(b >= 1048576 ? (Math.round(b/104857.6)/10)+' MB' : Math.max(1, Math.round(b/1024))+' KB'); }
/* file sizes are stored as "11.8 MB"; the Arabic dashboard shows the units in Arabic */
function sizeLabel(s){ s = String(s||''); return S.lang==='ar' ? s.replace(/\s*MB\b/, ' ميغابايت').replace(/\s*KB\b/, ' كيلوبايت') : s; }
function dataBytes(d){ var i = String(d||'').indexOf(','); return i<0 ? 0 : Math.floor((d.length - i - 1) * 3 / 4); }
function mediaSize(m){ if(m.type!=='photo') return 0; if(m.origin==='site') return ASSET_SIZE[m.src||m.id] || 0; return dataBytes(S.photos[m.src||m.id]); }
function mediaDims(m, cb){
  var k = m.src||m.id; if(DIMS[k]){ cb(DIMS[k]); return; }
  var img = new Image(); img.onload = function(){ DIMS[k] = [img.naturalWidth, img.naturalHeight]; cb(DIMS[k]); }; img.src = photoSrc(k);
}
/* where a photo or video is used, so nothing in use gets deleted by mistake */
function mediaUsage(id){
  var out = [], db = S.db;
  db.listings.forEach(function(l){ if(l.gallery.indexOf(id)>-1) out.push({sec:'properties', name:fullName(l), act:'edit-listing', id:l.id}); });
  db.posts.forEach(function(p){ if(p.img===id) out.push({sec:'articles', name:L(p.title), act:'bl-edit', id:p.id}); });
  db.gallery.forEach(function(g){ if(g.media===id) out.push({sec:'photos-videos', name:L(g.title), act:'nav', route:'photos-videos'}); });
  db.media.forEach(function(v){ if(v.type==='video' && v.poster===id) out.push({sec:'saved-gallery', name:t('mg.posterOf',{name:mediaName(v)}), act:'open-media', id:v.id}); });
  db.docs.forEach(function(d){ if(d.cover===id) out.push({sec:'company-profiles', name:L(d.title), act:'nav', route:'company-profiles'}); });
  db.companies.forEach(function(c){ if(c.logo===id) out.push({sec:'group-companies', name:L(c.name), act:'nav', route:'group-companies'}); });
  db.partners.forEach(function(p){ if(p.logo===id) out.push({sec:'partners', name:L(p.name), act:'nav', route:'partners'}); });
  if(db.about.img===id) out.push({sec:'about-group', name:t('nav.about'), act:'nav', route:'about-group'});
  ['logo','logoWhite','shareImg'].forEach(function(k){ if(db.settings[k]===id) out.push({sec:'general-settings', name:t('gs.f.'+k), act:'nav', route:'general-settings'}); });
  return out;
}
/* documents from Company Profiles show here as files */
function mediaFiles(){ return S.db.docs.map(function(d){ return {id:'doc:'+d.id, type:'file', doc:d.id, alt:d.title, file:d.file, ftype:d.type, fsize:d.size, addedAt:d.updatedAt, origin:'doc'}; }); }
function mediaAll(){ return S.db.media.concat(mediaFiles()); }
function mediaUsed(m){ return m.type==='file' ? true : mediaUsage(m.id).length > 0; }

VIEWS['saved-gallery'] = {
  perm:'media',
  render: function(){
    var f = S.f.mg, q = f.q.trim().toLowerCase(), all = mediaAll();
    var counts = {all:all.length, photo:0, video:0, file:0, unused:0};
    all.forEach(function(m){ counts[m.type]++; if(!mediaUsed(m)) counts.unused++; });
    var list = all.filter(function(m){
      if(f.type==='unused'){ if(mediaUsed(m)) return false; }
      else if(f.type!=='all' && m.type!==f.type) return false;
      if(q && [mediaName(m,'en'), mediaName(m,'ar'), m.file, m.url, m.id].join(' ').toLowerCase().indexOf(q) < 0) return false;
      return true;
    }).sort(function(a,b){ return f.sort==='name' ? mediaName(a).localeCompare(mediaName(b), S.lang) : ((b.addedAt||'') < (a.addedAt||'') ? -1 : 1); });
    var seg = ['all','photo','video','file','unused'].map(function(k){ return '<button type="button" data-act="mg-type" data-k="'+k+'" aria-pressed="'+(f.type===k)+'">'+tx('mg.f.'+k)+'<span class="n">'+counts[k]+'</span></button>'; }).join('');
    var tiles = list.map(function(m){
      var used = m.type==='file' ? 0 : mediaUsage(m.id).length, thumb = mediaThumb(m);
      var vis = m.type==='file' ? '<span class="mtile__file">'+ic('i-file')+'<b>'+esc(m.ftype||'')+'</b></span>'
        : (thumb ? '<img src="'+thumb+'" alt="" loading="lazy">' : '<span class="mtile__file">'+ic('i-play')+'</span>')+(m.type==='video'?'<span class="mtile__play">'+ic('i-play')+'</span>':'');
      var meta = m.type==='photo' ? (m.origin==='site' ? t('mg.src.site') : t('mg.src.upload'))+(mediaSize(m)?' · '+sizeText(mediaSize(m)):'')
        : m.type==='video' ? videoHost(m.url) : (m.ftype||'')+' · '+sizeLabel(m.fsize);
      return '<button class="mtile" type="button" data-act="open-media" data-id="'+esc(m.id)+'" data-open="'+esc(m.id)+'"><span class="mtile__media'+logoCls(m)+'">'+vis+'</span><span class="mtile__b"><b>'+esc(mediaName(m))+'</b><small>'+esc(meta)+'</small></span>'
        + '<span class="mtile__use '+(m.type==='file'||used?'':'is-free')+'">'+(m.type==='file' ? tx('mg.inProfiles') : used ? tx('mg.usedN',{n:used}) : tx('mg.unused'))+'</span></button>';
    }).join('');
    var acts = '<button class="btn btn--line" type="button" data-act="mg-video">'+ic('i-play')+tx('mg.addVideo')+'</button>'
      + '<label class="btn btn--solid" style="cursor:pointer">'+ic('i-upload')+tx('mg.upload')+'<input class="sr" type="file" accept="image/*" data-ch="mg-upload"></label>';
    return '<div class="view">'+pageHead('nav.secLibrary','mg.title','mg.sub', acts)
      + '<section class="card"><div class="toolbar"><div class="seg" role="group" aria-label="'+esc(t('mg.title'))+'">'+seg+'</div><div class="grow"></div>'
      + '<div class="fsearch">'+ic('i-search')+'<input type="search" id="mgQ" placeholder="'+esc(t('mg.search'))+'" aria-label="'+esc(t('mg.search'))+'" value="'+esc(f.q)+'" data-in="mg-q"></div>'
      + selectHTML('mgSort', [['new',t('cl.sort.new')],['name',t('mg.sortName')]], f.sort, 'data-ch="mg-sort" aria-label="'+esc(t('mg.sort'))+'" style="width:auto"').replace('class="select"','class="select select--sm"')+'</div>'
      + '<div id="mgResults">'+(list.length ? '<div class="mgrid">'+tiles+'</div>' : emptyHTML('i-image','mg.empty.t','mg.empty.p'))+'</div>'
      + '<div class="tbl-foot"><span>'+esc(pl('item', list.length))+'</span><span>'+tx('mg.storeNote')+'</span></div></section></div>';
  }
};
ACT['mg-type'] = function(el){ S.f.mg.type = el.getAttribute('data-k'); keepScroll(renderView); };
CH['mg-sort'] = function(el){ S.f.mg.sort = el.value; keepScroll(renderView); };
var mgT = null;
IN['mg-q'] = function(el){ clearTimeout(mgT); mgT = setTimeout(function(){ S.f.mg.q = el.value; keepScroll(renderView); }, 180); };

/* one photo, video or file */
ACT['open-media'] = function(el){ var id = el.getAttribute('data-id'); S.mdr = null; if(S.route!=='saved-gallery'){ go('saved-gallery'); setTimeout(function(){ openDrawer('media', id); }, 60); return; } openDrawer('media', id); };
DRAWERS.media = function(d){
  var m = d.id.indexOf('doc:')===0 ? mediaFiles().filter(function(x){ return x.id===d.id; })[0] : media(d.id);
  if(!m) return null;
  if(!S.mdr || S.mdr.id!==m.id) S.mdr = {id:m.id, alt:clone(m.alt||{en:'',ar:''}), url:m.url||'', poster:m.poster||'', dirty:false};
  var R = S.mdr, used = m.type==='file' ? [] : mediaUsage(m.id), thumb = m.type==='video' ? (R.poster?photoSrc(R.poster):'') : mediaThumb(m);
  var meta = '<span class="pill pill--muted pill--nodot">'+tx('mg.type.'+m.type)+'</span>'+(m.type==='photo'?'<span class="muted small">'+tx(m.origin==='site'?'mg.src.site':'mg.src.upload')+'</span>':'');
  var prev = m.type==='file' ? '<div class="mprev mprev--file">'+ic('i-file')+'<b>'+esc(m.ftype)+'</b></div>'
    : '<div class="mprev'+logoCls(m)+'">'+(thumb?'<img src="'+thumb+'" alt="">':'')+(m.type==='video'?'<span class="mtile__play">'+ic('i-play')+'</span>':'')+'</div>';
  var body = prev;
  if(m.type==='file'){
    body += '<section class="dsec"><h3>'+tx('mg.details')+'</h3><dl class="kv"><dt>'+tx('mg.name')+'</dt><dd>'+esc(L(m.alt))+'</dd><dt>'+tx('mg.file')+'</dt><dd class="ltr">'+esc(m.file)+'</dd><dt>'+tx('mg.size')+'</dt><dd>'+esc(m.ftype+' · '+sizeLabel(m.fsize))+'</dd><dt>'+tx('mg.updated')+'</dt><dd>'+esc(fDate(m.addedAt))+'</dd></dl>'
      + '<p class="infoline">'+ic('i-info')+'<span>'+tx('mg.fileNote')+'</span></p><div><a class="btn btn--line btn--sm" href="#company-profiles" data-act="nav" data-route="company-profiles">'+ic('i-file')+tx('nav.downloads')+'</a></div></section>';
    return drawerShell(esc(L(m.alt)), meta, body, '');
  }
  var f = {label: m.type==='video' ? 'mg.vTitle' : 'mg.alt', max:140};
  body += '<section class="dsec"><h3>'+tx(m.type==='video'?'mg.vTitle':'mg.alt')+'</h3>'+(m.type==='photo'?'<p class="hint" style="margin-top:-6px">'+tx('mg.altHint')+'</p>':'')+biPair('mdr', 'alt', R.alt, f, false)+'</section>';
  if(m.type==='video'){
    body += '<section class="dsec"><h3><label for="mdr-url">'+tx('mg.vUrl')+'</label></h3><input class="input ltr" id="mdr-url" type="url" data-in="mdr" data-k="url" value="'+esc(R.url)+'" spellcheck="false"><p class="err" id="mdrErr" role="alert"></p>'
      + '<div class="fimg">'+(R.poster?'<img src="'+photoSrc(R.poster)+'" alt="">':'<span class="fimg__none">'+ic('i-cam')+'</span>')+'<div class="fimg__b"><span class="small muted">'+tx('mg.poster')+'</span><div class="actions"><button class="btn btn--line btn--sm" type="button" data-act="mdr-poster">'+ic('i-cam')+tx(R.poster?'f.changeImg':'f.chooseImg')+'</button></div></div></div>'
      + '<div><a class="btn btn--ghost btn--sm" href="'+esc(m.url)+'" target="_blank" rel="noopener">'+ic('i-ext')+tx('mg.openVideo')+'</a></div></section>';
  }
  var dims = m.type==='photo' ? '<span id="mdrDims">…</span>' : '';
  body += '<section class="dsec"><h3>'+tx('mg.details')+'</h3><dl class="kv">'
    + (m.type==='photo' ? '<dt>'+tx('mg.file')+'</dt><dd class="ltr">'+esc(m.file || ((m.src||m.id)+'.jpg'))+'</dd><dt>'+tx('mg.size')+'</dt><dd>'+esc(sizeText(mediaSize(m))||'—')+(dims?' · '+dims:'')+'</dd>' : '')
    + '<dt>'+tx('mg.added')+'</dt><dd>'+esc(fDate(m.addedAt))+(m.addedBy&&admin(m.addedBy)?' <span class="muted">('+tx('by',{who:aName(admin(m.addedBy))})+')</span>':'')+'</dd></dl></section>';
  body += '<section class="dsec"><h3>'+tx('mg.usedIn')+'</h3>'+(used.length ? '<div class="rows">'+used.map(function(u){
      var a = u.act==='nav' ? 'data-act="nav" data-route="'+u.route+'"' : 'data-act="'+u.act+'" data-id="'+esc(u.id)+'"';
      return '<button class="rowi" type="button" '+a+'><span class="rowi__t"><b>'+esc(u.name)+'</b><small>'+tx(NAVKEY[u.sec])+'</small></span><span class="rowi__side">'+ic('i-arrow','ic-dir')+'</span></button>';
    }).join('')+'</div>' : '<p class="muted small">'+tx('mg.notUsed')+'</p>')+'</section>';
  var canDel = can('del') && m.origin!=='site' && !used.length;
  if(S.drawer.sub==='delete') body += '<div class="confirm"><p>'+tx('mg.delQ',{name:mediaName(m)})+'</p><div class="actions"><button class="btn btn--danger btn--sm" type="button" data-act="mdr-delete">'+ic('i-trash')+tx('delete')+'</button><button class="btn btn--ghost btn--sm" type="button" data-act="drawer-sub" data-sub="delete">'+tx('cancel')+'</button></div></div>';
  else if(m.origin==='site') body += '<p class="infoline">'+ic('i-info')+'<span>'+tx('mg.siteNote')+'</span></p>';
  else if(used.length && can('del')) body += '<p class="infoline">'+ic('i-info')+'<span>'+tx('mg.inUseNote')+'</span></p>';
  var foot = (canDel && S.drawer.sub!=='delete' ? '<button class="btn btn--ghost btn--sm" type="button" data-act="drawer-sub" data-sub="delete" style="color:var(--bad);margin-inline-end:auto">'+ic('i-trash')+tx('delete')+'</button>' : '')
    + '<span class="small '+(R.dirty?'late':'muted')+'" id="mdrState">'+tx(R.dirty?'ed.unsaved':'ed.clean')+'</span><button class="btn btn--solid btn--sm" type="button" data-act="mdr-save">'+ic('i-check')+tx('saveChanges')+'</button>';
  setTimeout(function(){ var el = $('#mdrDims'); if(el) mediaDims(m, function(dm){ var e2 = $('#mdrDims'); if(e2) e2.textContent = dm[0]+' × '+dm[1]+' px'; }); }, 0);
  return drawerShell(esc(mediaName(m)), meta, body, foot);
};
IN['mdr'] = function(el){ var R = S.mdr; if(!R) return; var k = el.getAttribute('data-k'); if(k==='url') R.url = el.value; else fput(R, k, el.value); R.dirty = true; var st = $('#mdrState'); if(st){ st.className = 'small late'; st.textContent = t('ed.unsaved'); } };
ACT['mdr-poster'] = function(){ var R = S.mdr; openLibrary({single:true, selected:R.poster?[R.poster]:[], onPick:function(p){ if(p[0]){ R.poster = p[0]; R.dirty = true; } renderDrawer(); }}); };
ACT['mdr-save'] = function(){
  var R = S.mdr, m = R && media(R.id); if(!m) return;
  var alt = {en:String(R.alt.en||'').trim(), ar:String(R.alt.ar||'').trim()};
  if(m.type==='video'){
    if(!/^https:\/\/\S+$/.test(R.url.trim())){ var e = $('#mdrErr'); if(e) e.textContent = t('f.v.url'); var u = $('#mdr-url'); if(u){ u.setAttribute('aria-invalid','true'); u.focus(); } return; }
    if(!alt.en || !alt.ar){ toast(t('f.v.bi'), true); return; }
    m.url = R.url.trim(); m.poster = R.poster;
  }
  m.alt = alt; R.dirty = false;
  commit('media', 'a.mg.edited', {name:{en:mediaName(m,'en'), ar:mediaName(m,'ar')}});
  renderDrawer(); if(S.route==='saved-gallery') keepScroll(renderView);
  toast(t('saved'));
};
ACT['mdr-delete'] = function(){
  var R = S.mdr, m = R && media(R.id); if(!m) return;
  if(!can('del')){ toast(t('na.delete'), true); return; }
  if(mediaUsage(m.id).length){ toast(t('mg.inUseNote'), true); return; }
  S.db.media = S.db.media.filter(function(x){ return x.id!==m.id; });
  if(S.photos[m.id]){ delete S.photos[m.id]; lsSet(KEY.photos, S.photos); }
  S.mdr = null; closeDrawer();
  commit('media', 'a.mg.deleted', {name:{en:mediaName(m,'en'), ar:mediaName(m,'ar')}});
  keepScroll(renderView); toast(t('mg.deleted'));
};

/* add a video link: title, link and an optional cover photo */
function videoFields(withAlbum){
  var f = [{k:'url', type:'url', label:'mg.vUrl', req:true, ph:'https://www.youtube.com/watch?v=…', hint:'mg.vUrlHint', full:true},
           {k:'alt', type:'bi', label:'mg.vTitle', req:true, max:120},
           {k:'poster', type:'img', label:'mg.poster', opt:true}];
  if(withAlbum) f.push({k:'album', type:'select', label:'pv.f.album', opts:function(){ return listOpts('album'); }});
  return f;
}
function addVideo(d){
  var m = {id:uid('v'), type:'video', url:d.url, alt:d.alt, poster:d.poster||'', origin:'link', addedAt:new Date().toISOString(), addedBy:S.me.id};
  S.db.media.push(m);
  log('media', 'a.mg.video', {name:m.alt});
  return m;
}
ACT['mg-video'] = function(){
  mdOpen({title:t('mg.addVideo'), fields:videoFields(false), draft:{url:'', alt:{en:'',ar:''}, poster:''}, ok:t('mg.addVideo'), okIcon:'i-plus',
    onSave:function(d){ addVideo(d); commit(); S.f.mg.type = 'all'; keepScroll(renderView); toast(t('mg.videoAdded')); }});
};

/* upload: photos are resized in the browser and kept with the sample data */
function uploadPhoto(file, done){
  if(!file) return;
  if(!/^image\//.test(file.type)){ toast(t('ed.uploadType'), true); return; }
  var reader = new FileReader();
  reader.onload = function(){
    var img = new Image();
    img.onload = function(){
      var max = 1100, w = img.naturalWidth, h = img.naturalHeight, sc = Math.min(1, max/Math.max(w,h));
      var cv = document.createElement('canvas'); cv.width = Math.round(w*sc); cv.height = Math.round(h*sc);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      var url = cv.toDataURL('image/jpeg', 0.8);
      var base = file.name.replace(/\.[^.]+$/, ''), key = 'up-'+(slugify(base).slice(0,24)||'photo')+'-'+Math.random().toString(36).slice(2,6);
      S.photos[key] = url;
      var kept = lsSet(KEY.photos, S.photos);
      DIMS[key] = [cv.width, cv.height];
      S.db.media.push({id:key, type:'photo', src:key, origin:'upload', file:file.name, alt:{en:base.replace(/[-_]+/g,' '), ar:''}, addedAt:new Date().toISOString(), addedBy:S.me.id});
      commit('media', 'a.mg.uploaded', {name:file.name});
      if(kept) toast(t('ed.uploaded')); else toast(t('ed.uploadFail'), true);
      if(done) done(key);
    };
    img.onerror = function(){ toast(t('ed.uploadType'), true); };
    img.src = reader.result;
  };
  reader.onerror = function(){ toast(t('ed.uploadFail'), true); };
  reader.readAsDataURL(file);
}
CH['mg-upload'] = function(el){ uploadPhoto(el.files && el.files[0], function(){ S.f.mg.type = 'all'; S.f.mg.sort = 'new'; keepScroll(renderView); }); el.value = ''; };

/* the picker used by properties, articles and every other section */
function openLibrary(opts){
  var selected = opts.selected || [], single = !!opts.single, kind = opts.kind || 'photo';
  function tile(m){
    var k = m.id, chk = single ? (selected[0]===k) : selected.indexOf(k)>-1, thumb = mediaThumb(m);
    return '<label><input type="'+(single?'radio':'checkbox')+'" name="libPick" value="'+esc(k)+'"'+(chk?' checked':'')+(opts.exclude && opts.exclude.indexOf(k)>-1 ? ' disabled':'')+'>'
      + (thumb ? '<img'+(m.logo ? ' class="'+logoCls(m).trim()+'"' : '')+' src="'+thumb+'" alt="" loading="lazy">' : '<span class="lib__ph">'+ic('i-play')+'</span>')+(m.type==='video'?'<span class="lib__play">'+ic('i-play')+'</span>':'')+'<span class="ck">'+ic('i-check')+'</span><span>'+esc(mediaName(m))+'</span></label>';
  }
  var site = S.db.media.filter(function(m){ return m.type==='photo' && m.origin==='site'; }), ups = S.db.media.filter(function(m){ return m.type==='photo' && m.origin!=='site'; }), vids = mediaVideos();
  var body = '<p class="hint">'+tx('ed.libHint')+'</p>';
  if(kind!=='video'){
    body += '<h3 class="caps">'+tx('ed.libSite')+'</h3><div class="lib">'+site.map(tile).join('')+'</div>'
      + (ups.length ? '<h3 class="caps">'+tx('ed.libUp')+'</h3><div class="lib">'+ups.map(tile).join('')+'</div>' : '');
  }
  if(kind!=='photo') body += '<h3 class="caps">'+tx('mg.f.video')+'</h3>'+(vids.length ? '<div class="lib">'+vids.map(tile).join('')+'</div>' : '<p class="muted small">'+tx('mg.noVideos')+'</p>');
  if(kind!=='video') body += '<div><label class="btn btn--line btn--sm" style="cursor:pointer">'+ic('i-upload')+tx('ed.upload')+'<input type="file" accept="image/*" data-ch="lib-upload" class="sr"></label></div>';
  openModal({
    title:t(kind==='video' ? 'mg.pickVideo' : 'ed.lib'), wide:true, body:body,
    foot:'<button class="btn btn--line" type="button" data-act="modal-close">'+tx('cancel')+'</button><button class="btn btn--solid" type="button" data-act="modal-ok">'+ic('i-check')+'<span id="libOk">'+tx('ed.addSel1')+'</span></button>',
    onOk:function(root){ var picks = $$('input[name="libPick"]:checked:not(:disabled)', root).map(function(i){ return i.value; }); opts.onPick(picks); },
    onCancel:opts.onCancel,
    onMount:function(root){ function upd(){ var n = $$('input[name="libPick"]:checked:not(:disabled)', root).length; var o=$('#libOk'); if(o) o.textContent = single ? t('f.use') : (n===1 ? t('ed.addSel1') : t('ed.addSel',{n:n})); } root.addEventListener('change', upd); upd(); },
    lib:opts
  });
}
CH['lib-upload'] = function(el){
  var cur = MODAL && MODAL.lib; if(!cur) return;
  var keep = $$('input[name="libPick"]:checked').map(function(i){ return i.value; });
  uploadPhoto(el.files && el.files[0], function(key){ if(cur.single) keep = [key]; else keep.push(key); cur.selected = keep; openLibrary(cur); });
};
