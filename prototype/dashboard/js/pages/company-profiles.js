/* TAM Real Estate Admin - Company Profiles: documents and who downloaded them. */
"use strict";
/* ================= company profiles: documents and who downloaded them ================= */
function dlById(id){ for(var i=0;i<S.db.downloads.length;i++){ if(S.db.downloads[i].id===id) return S.db.downloads[i]; } return null; }
function clientByEmail(em){ em = String(em||'').toLowerCase(); for(var i=0;i<S.db.clients.length;i++){ if(S.db.clients[i].email.toLowerCase()===em) return S.db.clients[i]; } return null; }
function docById(id){ for(var i=0;i<S.db.docs.length;i++){ if(S.db.docs[i].id===id) return S.db.docs[i]; } return null; }
function docShort(id, lang){
  var d = docById(id); if(d) return L(d.short, lang) || L(d.title, lang);
  var gone = (S.db.removedDocs||[]).filter(function(x){ return x.id===id; })[0];
  return gone ? L(gone.name, lang) : id;
}
function dlFiltered(){
  var f = S.f.dl, q = f.q.trim().toLowerCase();
  return S.db.downloads.filter(function(d){
    if(f.doc!=='all' && d.doc!==f.doc) return false;
    if(q && [d.name, d.email, d.phone, digits(d.phone)].join(' ').toLowerCase().indexOf(q) < 0) return false;
    return true;
  });
}
function dlResultsHTML(){
  var all = dlFiltered();
  if(!all.length) return emptyHTML('i-down','dl.empty.t','iq.empty.p');
  var list = all.slice(0, S.pg.dl);
  var rows = list.map(function(d){
    var c = clientByEmail(d.email);
    return '<tr data-open="'+d.id+'" data-act="open-dl" data-id="'+d.id+'" tabindex="0"><td><span class="who">'+avatar(d.name,'sm',d.email)+'<span><b>'+bidi(d.name)+'</b><small class="ltr">'+esc(d.email)+'</small></span></span></td>'
      + '<td class="ltr nowrap">'+esc(d.phone)+'</td><td>'+esc(docShort(d.doc))+(c?' <span class="pill pill--good pill--nodot" style="margin-inline-start:6px">'+tx('dl.hasAcct')+'</span>':'')+'</td><td>'+tx(d.lang==='ar'?'lang.ar':'lang.en')+'</td>'
      + '<td><span class="cell-2" title="'+esc(fDateTime(d.at))+'"><span>'+esc(ago(d.at))+'</span><small>'+esc(fDate(d.at))+'</small></span></td></tr>';
  }).join('');
  var cards = list.map(function(d){ return '<button class="mcard" type="button" data-act="open-dl" data-id="'+d.id+'"><span class="mcard__top"><span class="who">'+avatar(d.name,'sm',d.email)+'<span><b>'+bidi(d.name)+'</b><small class="ltr">'+esc(d.email)+'</small></span></span></span><span class="mcard__meta"><span>'+esc(docShort(d.doc))+'</span><span>'+esc(fDate(d.at))+'</span></span></button>'; }).join('');
  return '<div class="tbl-wrap has-m"><table class="tbl"><thead><tr><th>'+tx('dl.col.person')+'</th><th>'+tx('dl.col.phone')+'</th><th>'+tx('dl.col.doc')+'</th><th>'+tx('dl.col.lang')+'</th><th>'+tx('dl.col.date')+'</th></tr></thead><tbody>'+rows+'</tbody></table></div><div class="mlist">'+cards+'</div>'+pagerFoot('dl', list.length, all.length, 'download');
}
function docCardHTML(doc, i, n){
  var k = doc.id, cnt = S.db.downloads.filter(function(d){ return d.doc===k; }).length, n30 = S.db.downloads.filter(function(d){ return d.doc===k && Date.now()-new Date(d.at).getTime() <= 30*DAY; }).length;
  return '<div class="doc'+(doc.on===false?' is-hidden':'')+'"><span class="doc__cover">'+(doc.cover?'<img src="'+photoSrc(doc.cover)+'" alt="">':ic('i-file'))+'</span><div style="min-width:0"><p class="doc__t">'+esc(L(doc.title))+'</p>'
    + '<p class="doc__d">'+esc(L(doc.desc))+'</p>'
    + '<p class="doc__meta"><span class="pill pill--muted pill--nodot">'+esc(doc.type)+'</span><span>'+esc(sizeLabel(doc.size))+'</span>'+(doc.pages?'<span>'+tx('dl.pages',{n:doc.pages})+'</span>':'')+'<span class="ltr" style="overflow-wrap:anywhere">'+esc(doc.file)+'</span></p>'
    + '<p class="doc__meta"><span><b style="color:var(--ink)">'+esc(pl('download', cnt))+'</b> · '+esc(t('ov.k.dlFoot'))+': '+n30+'</span><span>'+tx('dl.updated',{t:ago(doc.updatedAt)})+'</span></p>'
    + '<div class="doc__acts"><label class="toggle"><input type="checkbox" data-ch="doc-vis" data-k="'+k+'"'+(doc.on!==false?' checked':'')+'><span class="toggle__ui" aria-hidden="true"></span><span>'+tx(doc.on!==false?'dl.shown':'dl.hiddenDoc')+'</span></label>'
    + '<label class="btn btn--line btn--sm" style="cursor:pointer">'+ic('i-upload')+tx('dl.replace')+'<input class="sr" type="file" accept=".pdf,.txt,.doc,.docx,application/pdf,text/plain" data-ch="doc-replace" data-k="'+k+'"></label>'
    + '<button class="btn btn--line btn--sm" type="button" data-act="doc-edit" data-k="'+k+'">'+ic('i-edit')+tx('edit')+'</button>'
    + '<span class="row-acts"><button class="icon-btn icon-btn--sm icon-btn--plain" type="button" data-act="doc-move" data-k="'+k+'" data-d="-1" aria-label="'+esc(t('pr.moveUp')+': '+L(doc.title))+'" title="'+esc(t('pr.moveUp'))+'"'+(i===0?' disabled':'')+'>'+ic('i-chevu')+'</button><button class="icon-btn icon-btn--sm icon-btn--plain" type="button" data-act="doc-move" data-k="'+k+'" data-d="1" aria-label="'+esc(t('pr.moveDown')+': '+L(doc.title))+'" title="'+esc(t('pr.moveDown'))+'"'+(i===n-1?' disabled':'')+'>'+ic('i-chevd')+'</button>'
    + (can('del')?'<button class="icon-btn icon-btn--sm icon-btn--plain icon-btn--danger" type="button" data-act="doc-del" data-k="'+k+'" aria-label="'+esc(t('delete')+': '+L(doc.title))+'" title="'+esc(t('delete'))+'">'+ic('i-trash')+'</button>':'')+'</span></div></div></div>';
}
VIEWS['company-profiles'] = {
  perm:'content',
  render: function(){
    var f = S.f.dl, docs = S.db.docs, h = S.db.docsHead;
    var head = '<section class="card headcard"><div class="headcard__b"><p class="caps">'+tx('ld.sectionText')+'</p><p class="headcard__eyebrow">'+esc(L(h.eyebrow))+'</p><p class="headcard__title">'+esc(L(h.title))+'</p><p class="headcard__lead">'+esc(L(h.lead))+'</p></div><button class="btn btn--line btn--sm" type="button" data-act="doc-head">'+ic('i-edit')+tx('ld.editText')+'</button></section>';
    var docCards = docs.length ? docs.map(function(d, i){ return docCardHTML(d, i, docs.length); }).join('<hr class="sep">') : '<p class="muted">'+tx('dl.noDocs')+'</p>';
    return '<div class="view">'
      + pageHead('nav.secContent','dl.title','dl.sub', (can('exp')?'<button class="btn btn--line" type="button" data-act="dl-export">'+ic('i-down')+tx('exportCsv')+'</button>':'')+'<button class="btn btn--solid" type="button" data-act="doc-add">'+ic('i-plus')+tx('dl.addDoc')+'</button>')
      + head
      + '<section class="card"><div class="card__h"><h2 class="card__t">'+tx('dl.docs')+'</h2></div><div class="card__b">'+docCards+'</div></section>'
      + '<section class="card"><div class="card__h"><div><h2 class="card__t">'+tx('dl.reqs')+'</h2><p class="card__s">'+tx('dl.reqsHint')+'</p></div></div><div class="toolbar"><div class="fsearch">'+ic('i-search')+'<input type="search" id="dlQ" placeholder="'+esc(t('dl.search'))+'" aria-label="'+esc(t('dl.search'))+'" value="'+esc(f.q)+'" data-in="dl-q"></div>'
      +   selectHTML('dlDoc', [['all',t('dl.docAll')]].concat(docs.map(function(d){ return [d.id, docShort(d.id)]; })), f.doc, 'data-ch="dl-doc" aria-label="'+esc(t('dl.col.doc'))+'" style="width:auto"').replace('class="select"','class="select select--sm"')
      + '</div><div id="dlResults">'+dlResultsHTML()+'</div></section></div>';
  }
};
function dlRefresh(){ var r=$('#dlResults'); if(r){ r.innerHTML = dlResultsHTML(); markRows(); } }
PAGERS.dl = dlRefresh;
var dlT = null;
IN['dl-q'] = function(el){ clearTimeout(dlT); dlT = setTimeout(function(){ S.f.dl.q = el.value; pgReset('dl'); dlRefresh(); }, 160); };
CH['dl-doc'] = function(el){ S.f.dl.doc = el.value; pgReset('dl'); dlRefresh(); };
CH['doc-vis'] = function(el){
  var doc = docById(el.getAttribute('data-k')); if(!doc) return;
  doc.on = el.checked;
  commit('downloads', el.checked ? 'a.dl.shown' : 'a.dl.hidden', {doc:doc.id});
  keepScroll(renderView);
};
function fileMeta(f){
  var ext = (f.name.split('.').pop()||'').toUpperCase();
  return {file:f.name, type:ext || 'FILE', size:f.size >= 1048576 ? (Math.round(f.size/104857.6)/10)+' MB' : (Math.max(0.1, Math.round(f.size/102.4)/10))+' KB'};
}
CH['doc-replace'] = function(el){
  var f = el.files && el.files[0]; if(!f) return;
  var doc = docById(el.getAttribute('data-k')); if(!doc) return;
  var m = fileMeta(f);
  doc.file = m.file; doc.type = m.type; doc.size = m.size; doc.updatedAt = new Date().toISOString();
  if(m.type!=='PDF') doc.pages = 0;
  commit('downloads', 'a.dl.replaced', {doc:doc.id});
  keepScroll(renderView);
  toast(t('dl.replaced',{doc:docShort(doc.id), f:f.name}));
};
ACT['doc-move'] = function(el){
  var a = S.db.docs, doc = docById(el.getAttribute('data-k')), dd = +el.getAttribute('data-d'), i = a.indexOf(doc), j = i + dd;
  if(i<0 || j<0 || j>=a.length) return; a[i] = a[j]; a[j] = doc;
  commit('downloads', 'a.dl.moved', {}); keepScroll(renderView);
  var b = $('[data-act="doc-move"][data-k="'+doc.id+'"][data-d="'+dd+'"]'); if(b && !b.disabled) b.focus();
};
/* the editor window: the file itself is picked with a file input */
function docFileField(){
  return {type:'html', html:function(D){ return '<div class="field full"><span class="flabel">'+tx('dl.f.file')+'</span><div class="fimg"><span class="fimg__none">'+ic('i-file')+'</span><div class="fimg__b"><span class="small'+(D.file?'':' muted')+'">'+esc(D.file ? D.file+' · '+D.type+' · '+sizeLabel(D.size) : t('dl.f.noFile'))+'</span><div class="actions"><label class="btn btn--line btn--sm" style="cursor:pointer">'+ic('i-upload')+tx(D.file?'dl.replace':'dl.f.choose')+'<input class="sr" type="file" accept=".pdf,.txt,.doc,.docx,application/pdf,text/plain" data-ch="doc-pick"></label></div></div></div>'+(S.md && S.md.errs.file ? '<span class="err">'+tx(S.md.errs.file)+'</span>' : '')+'</div>'; }};
}
function docFields(isNew){
  var f = [{k:'title', type:'bi', label:'dl.f.title', req:true, max:90},
           {k:'short', type:'bi', label:'dl.f.short', opt:true, max:40, hint:'dl.f.shortHint'},
           {k:'desc', type:'bi', label:'dl.f.desc', req:true, area:true, rows:3, max:300}];
  if(isNew) f.push(docFileField());
  f.push({k:'cover', type:'img', label:'dl.f.cover', opt:true}, {k:'on', type:'toggle', label:'dl.shown'});
  return f;
}
CH['doc-pick'] = function(el){ var f = el.files && el.files[0]; if(!f || !S.md) return; var m = fileMeta(f); S.md.draft.file = m.file; S.md.draft.type = m.type; S.md.draft.size = m.size; S.md.draft.pages = 0; delete S.md.errs.file; mdRender(); };
ACT['doc-add'] = function(){
  mdOpen({title:t('dl.addDoc'), fields:docFields(true), draft:{title:{en:'',ar:''}, short:{en:'',ar:''}, desc:{en:'',ar:''}, cover:'', on:true, file:'', type:'', size:'', pages:0}, ok:t('dl.addDoc'), okIcon:'i-plus',
    validate:function(d, errs){ if(!d.file) errs.file = 'dl.v.file'; },
    onSave:function(d){ d.id = slugify(d.title.en) || uid('doc'); if(docById(d.id)) d.id += '-'+Math.random().toString(36).slice(2,5); d.updatedAt = new Date().toISOString(); S.db.docs.push(d); commit('downloads', 'a.dl.added', {doc:d.id}); keepScroll(renderView); toast(t('dl.added')); }});
};
ACT['doc-edit'] = function(el){
  var doc = docById(el.getAttribute('data-k')); if(!doc) return;
  mdOpen({title:t('dl.editDoc'), fields:docFields(false), draft:doc,
    onSave:function(d){ var i = S.db.docs.indexOf(docById(doc.id)); if(i<0) return; S.db.docs[i] = d; commit('downloads', 'a.dl.edited', {doc:d.id}); keepScroll(renderView); toast(t('saved')); }});
};
ACT['doc-del'] = function(el){
  if(!can('del')){ toast(t('na.delete'), true); return; }
  var doc = docById(el.getAttribute('data-k')); if(!doc) return;
  confirmBox({title:t('delete'), text:t('dl.delQ',{name:L(doc.title)}), ok:t('delete'), danger:true}, function(){
    S.db.removedDocs = S.db.removedDocs || []; S.db.removedDocs.push({id:doc.id, name:{en:L(doc.short,'en')||doc.title.en, ar:L(doc.short,'ar')||doc.title.ar}});
    S.db.docs = S.db.docs.filter(function(x){ return x.id!==doc.id; });
    if(S.f.dl.doc===doc.id) S.f.dl.doc = 'all';
    commit('downloads', 'a.dl.deleted', {doc:doc.id}); keepScroll(renderView); toast(t('dl.deleted'));
  });
};
ACT['doc-head'] = function(){
  mdOpen({title:t('ld.editText'), intro:tx('ld.textHint'), draft:S.db.docsHead,
    fields:[{k:'eyebrow', type:'bi', label:'ld.f.eyebrow', req:true, max:40}, {k:'title', type:'bi', label:'ld.f.title', req:true, max:80}, {k:'lead', type:'bi', label:'ld.f.lead', area:true, rows:2, max:240, opt:true}],
    onSave:function(d){ S.db.docsHead = d; commit('downloads', 'a.ld.text', {sec:'company-profiles'}); keepScroll(renderView); toast(t('saved')); }});
};
ACT['open-dl'] = function(el){ openDrawer('download', el.getAttribute('data-id')); };
ACT['dl-export'] = function(){
  var rows = [['dl.col.date','cl.f.name','cl.f.email','cl.f.phone','dl.col.doc','cl.d.lang','dl.hasAcct'].map(function(k){ return t(k); })];
  dlFiltered().forEach(function(d){ rows.push([fDateTime(d.at), d.name, d.email, d.phone, docShort(d.doc), t(d.lang==='ar'?'webAr':'webEn'), t(clientByEmail(d.email)?'yes':'no')]); });
  saveFile('tam-document-downloads-'+stamp()+'.csv', csv(rows), 'text/csv');
  log('downloads','a.export',{what:'downloads'}); saveDB();
};
DRAWERS.download = function(dr){
  var d = dlById(dr.id); if(!d) return null;
  var c = clientByEmail(d.email), others = S.db.downloads.filter(function(x){ return x.email===d.email && x.id!==d.id; });
  var meta = '<span class="pill pill--muted pill--nodot">'+esc(docShort(d.doc))+'</span><span class="muted small">'+esc(fDateTime(d.at))+'</span>';
  var body = '<section class="dsec"><h3>'+tx('cl.d.contact')+'</h3><div class="box" style="display:grid;gap:10px">'
    + contactRow('i-mail', d.email, 'mailto:'+d.email, t('cl.f.email'), true)
    + contactRow('i-phone', d.phone, 'tel:+'+digits(d.phone), t('cl.f.phone'), true)
    + '<div class="actions"><a class="btn btn--wa btn--sm" href="'+esc('https://wa.me/'+waNumber(d.phone))+'" target="_blank" rel="noopener"><svg aria-hidden="true"><use href="#b-wa"/></svg>'+tx('cl.d.whatsapp')+'</a>'+(c?'<button class="btn btn--line btn--sm" type="button" data-act="open-client" data-id="'+c.id+'">'+ic('i-user')+tx('iq.d.openClient')+'</button>':'')+'</div></div></section>'
    + '<section class="dsec"><h3>'+tx('dl.col.doc')+'</h3><dl class="kv"><dt>'+tx('dl.col.doc')+'</dt><dd>'+esc(docById(d.doc) ? L(docById(d.doc).title) : docShort(d.doc))+'</dd><dt>'+tx('dl.col.lang')+'</dt><dd>'+tx(d.lang==='ar'?'webAr':'webEn')+'</dd><dt>'+tx('dl.col.date')+'</dt><dd>'+esc(fDateTime(d.at))+'</dd>'+(c?'<dt>'+tx('dl.hasAcct')+'</dt><dd>'+tx('yes')+'</dd>':'')+'</dl></section>'
    + (others.length ? '<section class="dsec"><h3>'+tx('s.downloads')+' ('+others.length+')</h3><div class="rows">'+others.map(function(o){ return '<div class="rowi"><span class="rowi__t"><b>'+esc(docShort(o.doc))+'</b></span><span class="rowi__side">'+esc(fDate(o.at))+'</span></div>'; }).join('')+'</div></section>' : '');
  return drawerShell(bidi(d.name), meta, body, '');
};
