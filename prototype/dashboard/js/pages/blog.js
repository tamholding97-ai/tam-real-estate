/* TAM Real Estate Admin - Blog: articles and the article editor. */
"use strict";
/* ================= blog ================= */
function post(id){ for(var i=0;i<S.db.posts.length;i++){ if(S.db.posts[i].id===id) return S.db.posts[i]; } return null; }
function bodyToHTML(txt){
  return String(txt||'').replace(/\r/g,'').split(/\n\s*\n/).map(function(b){
    b = b.trim(); if(!b) return '';
    var lines = b.split('\n'), out = '';
    if(/^##\s*/.test(lines[0])){ out += '<h3>'+esc(lines[0].replace(/^##\s*/,''))+'</h3>'; lines.shift(); }
    if(lines.length) out += '<p>'+lines.map(esc).join('<br>')+'</p>';
    return out;
  }).join('');
}
function readMinutes(p){ var w = String(p.body.en||'').split(/\s+/).filter(Boolean).length; return Math.max(1, Math.round(w/200)); }
VIEWS.articles = {
  perm:'content',
  render: function(){
    if(S.post) return postEditorHTML();
    var list = S.db.posts.slice().sort(function(a,b){ return (b.featured?1:0)-(a.featured?1:0) || (a.updatedAt < b.updatedAt ? 1 : -1); });
    return '<div class="view">'
      + pageHead('nav.secContent','bl.title','bl.sub', (can('exp')?'<button class="btn btn--line" type="button" data-act="bl-export">'+ic('i-down')+tx('bl.export')+'</button>':'')+'<button class="btn btn--solid" type="button" data-act="bl-new">'+ic('i-plus')+tx('bl.add')+'</button>')
      + '<section class="card">'+list.map(function(p){
          return '<div class="post-row"><img src="'+photoSrc(p.img)+'" alt=""><div class="post-row__t"><small>'+esc(LBL('cat', p.cat))+'</small><b>'+esc(L(p.title))+'</b><span>'+esc(pl('readMin', p.read))+' · '+esc(t('dl.updated',{t:ago(p.updatedAt)}))+'</span><span class="actions" style="margin-top:4px">'+(p.status==='hidden'?'<span class="pill pill--muted">'+tx('pr.hidden')+'</span>':'<span class="pill pill--good">'+tx('pr.published')+'</span>')+(p.featured?'<span class="pill pill--scheduled pill--nodot">'+ic('i-star')+tx('bl.featured')+'</span>':'')+'</span></div>'
            + '<div class="actions">'+(can('del')?'<button class="icon-btn icon-btn--sm icon-btn--danger" type="button" data-act="bl-del" data-id="'+p.id+'" aria-label="'+esc(t('delete')+': '+L(p.title))+'">'+ic('i-trash')+'</button>':'')+'<button class="btn btn--solid btn--sm" type="button" data-act="bl-edit" data-id="'+p.id+'">'+ic('i-edit')+tx('edit')+'</button></div></div>';
        }).join('')+'</section></div>';
  }
};
function startPost(id){
  var p = id ? post(id) : null;
  S.edit = null;
  S.post = {mode:p?'edit':'new', id:p?p.id:null, draft:p ? clone(p) : {id:'', img:'promenade', cat:'projects', title:{en:'',ar:''}, ex:{en:'',ar:''}, read:3, body:{en:'',ar:''}, status:'published', featured:false}, dirty:false, prev:{en:false, ar:false}, tried:false};
  if(S.route!=='articles'){ S.route='articles'; IGNORE_HASH = true; location.hash = 'articles'; }
  closeDrawer(true); renderView(); refreshChrome(); window.scrollTo(0,0);
}
ACT['bl-new'] = function(){ startPost(null); };
ACT['bl-edit'] = function(el){ startPost(el.getAttribute('data-id')); };
ACT['bl-del'] = function(el){
  if(!can('del')){ toast(t('na.delete'), true); return; }
  var p = post(el.getAttribute('data-id')); if(!p) return;
  confirmBox({title:t('delete'), text:t('bl.deleteQ',{t:L(p.title)}), ok:t('delete'), danger:true}, function(){
    S.db.posts = S.db.posts.filter(function(x){ return x.id!==p.id; });
    if(p.featured && S.db.posts.length) S.db.posts[0].featured = true;
    commit('content', 'a.bl.deleted', {t:{en:p.title.en, ar:p.title.ar}});
    renderView(); toast(t('bl.deleted'));
  });
};
function postEditorHTML(){
  var P = S.post, d = P.draft, bad = P.tried && !postValid(d);
  function bi(path, val, o){ return biInput(path, val, o).replace(/data-in="ed"/g, 'data-in="po"'); }
  var head = '<header class="phead"><div><button class="more-link" type="button" data-act="po-back">'+ic('i-arrow','ic-back')+tx('bl.title')+'</button><h1 class="ptitle">'+esc(L(d.title) || t(P.mode==='new'?'bl.new':'bl.edit'))+'</h1></div></header>';
  var preview = function(l){ return P.prev[l] ? '<div class="art-prev" lang="'+l+'" dir="'+(l==='ar'?'rtl':'ltr')+'">'+bodyToHTML(d.body[l])+'</div>' : ''; };
  var main = '<section class="card"><div class="card__b esec">'
    + '<div class="field"><span class="flabel">'+tx('bl.f.title')+'</span>'+bi('title', d.title, {max:120, bad:bad && (!d.title.en.trim()||!d.title.ar.trim()), label:t('bl.f.title')})+'</div>'
    + '<div class="form-grid"><div class="field"><label for="poCat">'+tx('bl.f.cat')+'</label>'+selectHTML('poCat', listOpts('cat', d.cat), d.cat, 'data-ch="po-cat"')+'</div>'
    + '<div class="field"><label for="poRead">'+tx('bl.f.read')+'</label><input class="input tnum ltr" id="poRead" inputmode="numeric" data-in="po-read" value="'+esc(d.read)+'"><span class="hint">'+esc(pl('readMin', d.read||1, 'en'))+' · '+esc(pl('readMin', d.read||1, 'ar'))+'</span></div></div>'
    + '<div class="field"><span class="flabel">'+tx('bl.f.ex')+'</span>'+bi('ex', d.ex, {area:true, rows:3, max:300, bad:bad && (!d.ex.en.trim()||!d.ex.ar.trim()), label:t('bl.f.ex')})+'</div>'
    + '</div></section>'
    + '<section class="card"><div class="card__b esec"><div class="esec__h"><div><h2>'+tx('bl.f.body')+'</h2><p>'+tx('bl.f.bodyHint')+'</p></div></div>'
    + BI_ORDER.map(function(l){ return '<div class="field"><div class="esec__h"><span class="flabel">'+tx('lang.'+l)+'</span><button class="linkbtn" type="button" data-act="po-prev" data-l="'+l+'" aria-pressed="'+(!!P.prev[l])+'">'+tx('bl.preview')+'</button></div><div class="bi__in" data-l="'+l+'"><textarea class="textarea" data-in="po" data-k="body.'+l+'" lang="'+l+'" dir="'+(l==='ar'?'rtl':'ltr')+'" rows="12" maxlength="12000" aria-label="'+esc(t('bl.f.body')+' · '+t('lang.'+l))+'"'+(bad&&!d.body[l].trim()?' aria-invalid="true"':'')+'>'+esc(d.body[l])+'</textarea><span class="bi__tag">'+tx('tag.'+l)+'</span></div><div id="poPrev-'+l+'">'+preview(l)+'</div></div>'; }).join('')
    + '</div></section>';
  var side = '<aside class="ed__side"><section class="card"><div class="card__b esec"><h2 class="caps">'+tx('bl.f.cover')+'</h2><img src="'+photoSrc(d.img)+'" alt="" style="width:100%;aspect-ratio:16/10;object-fit:cover;border-radius:14px"><button class="btn btn--line btn--sm" type="button" data-act="po-cover">'+ic('i-cam')+tx('bl.f.cover')+'</button>'
    + '<label class="toggle"><input type="checkbox" data-ch="po-flag" data-k="featured"'+(d.featured?' checked':'')+'><span class="toggle__ui" aria-hidden="true"></span><span>'+tx('bl.f.featured')+'</span></label>'
    + '<label class="toggle"><input type="checkbox" data-ch="po-flag" data-k="visible"'+(d.status!=='hidden'?' checked':'')+'><span class="toggle__ui" aria-hidden="true"></span><span>'+tx('bl.f.visible')+'</span></label>'
    + (bad ? '<p class="err">'+tx('bl.v')+'</p>' : '')
    + '</div></section></aside>';
  var savebar = '<div class="savebar"><p id="poState">'+(P.dirty?'<span class="late">'+tx('ed.unsaved')+'</span>':tx('ed.clean'))+'</p><div class="acts"><button class="btn btn--line btn--sm" type="button" data-act="po-back">'+tx('cancel')+'</button><button class="btn btn--solid btn--sm" type="button" data-act="po-save">'+ic('i-check')+tx('save')+'</button></div></div>';
  return '<div class="view">'+head+'<div class="ed"><div class="ed__main">'+main+savebar+'</div>'+side+'</div></div>';
}
function postValid(d){ return d.title.en.trim() && d.title.ar.trim() && d.ex.en.trim() && d.ex.ar.trim() && d.body.en.trim() && d.body.ar.trim(); }
function poTouch(full){ S.post.dirty = true; if(full){ var y = window.scrollY; renderView(); window.scrollTo(0,y); return; } var s=$('#poState'); if(s) s.innerHTML = '<span class="late">'+tx('ed.unsaved')+'</span>'; }
IN['po'] = function(el){
  var d = S.post.draft, path = el.getAttribute('data-k').split('.');
  d[path[0]][path[1]] = el.value;
  el.removeAttribute('aria-invalid');
  if(path[0]==='body' && S.post.prev[path[1]]){ var pv = $('#poPrev-'+path[1]); if(pv) pv.innerHTML = '<div class="art-prev" lang="'+path[1]+'" dir="'+(path[1]==='ar'?'rtl':'ltr')+'">'+bodyToHTML(el.value)+'</div>'; }
  poTouch(false);
};
IN['po-read'] = function(el){ var v = parseInt(digits(el.value),10); el.value = isNaN(v) ? '' : String(Math.min(v, 60)); S.post.draft.read = isNaN(v) ? 1 : Math.max(1, Math.min(v, 60)); poTouch(false); };
CH['po-cat'] = function(el){ S.post.draft.cat = el.value; poTouch(false); };
CH['po-flag'] = function(el){ var k = el.getAttribute('data-k'); if(k==='featured') S.post.draft.featured = el.checked; else S.post.draft.status = el.checked ? 'published' : 'hidden'; poTouch(false); };
ACT['po-prev'] = function(el){ var l = el.getAttribute('data-l'); S.post.prev[l] = !S.post.prev[l]; var y = window.scrollY; renderView(); window.scrollTo(0,y); };
ACT['po-cover'] = function(){ var d = S.post.draft; openLibrary({single:true, selected:[d.img], onPick:function(p){ if(p[0] && p[0]!==d.img){ d.img = p[0]; poTouch(true); } }}); };
ACT['po-back'] = function(){
  if(S.post && S.post.dirty){ confirmLeave(function(){ S.post = null; renderView(); window.scrollTo(0,0); }); return; }
  S.post = null; renderView(); window.scrollTo(0,0);
};
ACT['po-save'] = function(){
  var P = S.post, d = P.draft;
  ['title','ex','body'].forEach(function(k){ d[k] = {en:(d[k].en||'').trim(), ar:(d[k].ar||'').trim()}; });
  P.tried = true;
  if(!postValid(d)){ renderView(); toast(t('bl.v'), true); return; }
  d.updatedAt = new Date().toISOString(); d.updatedBy = S.me.id;
  if(d.featured) S.db.posts.forEach(function(p){ if(p.id!==P.id) p.featured = false; });
  if(P.mode==='new'){ d.id = uid('b'); S.db.posts.push(d); log('content','a.bl.created',{t:{en:d.title.en, ar:d.title.ar}}); }
  else { var i = S.db.posts.findIndex(function(p){ return p.id===P.id; }); S.db.posts[i] = d; log('content','a.bl.edited',{t:{en:d.title.en, ar:d.title.ar}}); }
  if(!S.db.posts.some(function(p){ return p.featured; }) && S.db.posts.length) S.db.posts[0].featured = true;
  S.post = null;
  commit();
  renderView(); window.scrollTo(0,0);
  toast(t('bl.saved'));
};
function jsonModal(whatKey, filename, data){
  var json = JSON.stringify(data, null, 1);
  openModal({title:t('xj.title',{what:t('x.'+whatKey)}), wide:true, body:'<p>'+tx('xj.p')+'</p><pre class="codebox" tabindex="0">'+esc(json)+'</pre>',
    foot:'<button class="btn btn--line" type="button" data-act="copy" data-copy="'+esc(json)+'">'+ic('i-copy')+tx('copy')+'</button><button class="btn btn--solid" type="button" data-act="xj-dl">'+ic('i-down')+tx('xj.download',{f:filename})+'</button>',
    json:json, file:filename, what:whatKey});
}
ACT['xj-dl'] = function(){ if(!MODAL) return; saveFile(MODAL.file, MODAL.json, 'application/json'); log(MODAL.what==='site'?'content':'content','a.export',{what:MODAL.what}); saveDB(); };
ACT['bl-export'] = function(){
  jsonModal('articles', 'blog-articles.json', S.db.posts.filter(function(p){ return p.status!=='hidden'; }).map(function(p){
    return {img:p.img, featured:!!p.featured, cat:{en:LBL('cat', p.cat, 'en'), ar:LBL('cat', p.cat, 'ar')}, title:p.title, ex:p.ex, read:{en:pl('readMin',p.read,'en'), ar:pl('readMin',p.read,'ar')}, body:{en:bodyToHTML(p.body.en), ar:bodyToHTML(p.body.ar)}};
  }));
};
