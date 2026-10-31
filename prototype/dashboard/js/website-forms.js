/* TAM Real Estate Admin - Shared engine for the website-section pages: settings-style forms (FDEF -> fdPage) and list pages (LDEF -> ldPage). */
"use strict";
/* ================= website sections: shared form and list engines =================
   Settings-style pages (General Settings, About the Group, Contact & Working Hours, Link Control) are
   described as sections of fields and edited in a draft with Save / Discard. List pages (Group Companies,
   Fields of Work, Partners in Success, Photos and Videos) share one card grid and one editor window. */

/* ---------- small helpers ---------- */
function keepScroll(fn){
  var y = window.scrollY, ae = document.activeElement, aid = ae && ae.id, sel = null;
  try{ if(ae && typeof ae.selectionStart==='number') sel = [ae.selectionStart, ae.selectionEnd]; }catch(e){}
  fn(); window.scrollTo(0, y);
  if(aid){ var el = document.getElementById(aid); if(el && el!==document.activeElement){ try{ el.focus({preventScroll:true}); if(sel && el.setSelectionRange) el.setSelectionRange(sel[0], sel[1]); }catch(e){} } }
}
function barDirty(stateSel, undoAct){
  var s = $(stateSel); if(s) s.innerHTML = '<span class="late">'+tx('ed.unsaved')+'</span>';
  var a = $('.savebar .acts'); if(a && !a.querySelector('[data-act="'+undoAct+'"]')) a.insertAdjacentHTML('afterbegin', '<button class="btn btn--ghost btn--sm" type="button" data-act="'+undoAct+'">'+tx('sd.undo')+'</button>');
}
function trimDeep(o){
  if(Array.isArray(o)){ o.forEach(function(v, i){ if(typeof v==='string') o[i] = v.trim(); else if(v && typeof v==='object') trimDeep(v); }); }
  else if(o && typeof o==='object'){ Object.keys(o).forEach(function(k){ var v = o[k]; if(typeof v==='string') o[k] = v.trim(); else if(v && typeof v==='object') trimDeep(v); }); }
  return o;
}
function fParse(path){ return String(path).split('.').map(function(k){ return /^\d+$/.test(k) ? +k : k; }); }
function fget(o, path){ var p = fParse(path); for(var i=0;i<p.length;i++){ if(o==null) return undefined; o = o[p[i]]; } return o; }
function fput(o, path, v){ var p = fParse(path); for(var i=0;i<p.length-1;i++){ if(o[p[i]]==null) o[p[i]] = typeof p[i+1]==='number' ? [] : {}; o = o[p[i]]; } o[p[p.length-1]] = v; }
function fid(scope, path){ return scope+'-'+String(path).replace(/\./g,'-'); }
function linkOk(v){ v = String(v||'').trim(); return /^#[a-z0-9-]+$/i.test(v) || /^\/[^\s]*$/.test(v) || /^https:\/\/[^\s.]+\.[^\s]+$/.test(v) || /^(mailto|tel):[^\s]+$/.test(v); }
function urlOk(v){ return /^https:\/\/[^\s.]+\.[^\s]+$/.test(String(v||'').trim()); }

/* ---------- one English + one Arabic box ---------- */
function biPair(scope, path, val, f, bad){
  val = val || {};
  return '<div class="bi">'+BI_ORDER.map(function(l){
    var id = fid(scope, path+'.'+l), empty = !String(val[l]||'').trim();
    var attrs = 'id="'+id+'" data-in="'+scope+'" data-k="'+path+'.'+l+'" lang="'+l+'" dir="'+(l==='ar'?'rtl':'ltr')+'"'+(f.max?' maxlength="'+f.max+'"':'')+(f.ph&&f.ph[l]?' placeholder="'+esc(f.ph[l])+'"':'')+(bad&&empty?' aria-invalid="true"':'')+' aria-label="'+esc((f.label?t(f.label):'')+' · '+t('lang.'+l))+'"';
    var el = f.area ? '<textarea class="textarea autogrow'+((f.rows||4)<4?' textarea--sm':'')+'" rows="'+(f.rows||4)+'" '+attrs+'>'+esc(val[l]||'')+'</textarea>' : '<input class="input" '+attrs+' value="'+esc(val[l]||'')+'">';
    return '<div class="bi__in" data-l="'+l+'">'+el+'<span class="bi__tag">'+tx('tag.'+l)+'</span></div>';
  }).join('')+'</div>';
}

/* ---------- any field ---------- */
function fieldHTML(f, D, scope, errs, base){
  if(f.cond && !f.cond(D, base)) return '';
  if(f.type==='html') return f.html(D, scope, base);
  var path = (base!=null ? base+'.' : '')+f.k, v = fget(D, path), id = fid(scope, path), bad = errs && errs[path];
  var lab = f.label ? tx(f.label) : '', opt = f.opt ? ' <small>('+tx('optional')+')</small>' : '';
  var hint = f.hint ? '<span class="hint" id="'+id+'-h">'+tx(f.hint)+'</span>' : '';
  var err = bad ? '<span class="err">'+tx(bad)+'</span>' : '';
  var dsc = f.hint ? ' aria-describedby="'+id+'-h"' : '';
  var cls = 'field'+(f.full || f.type==='bi' || f.type==='rows' || f.type==='hours' ? ' full' : '');
  switch(f.type){
    case 'bi':
      return '<div class="'+cls+'"><span class="flabel">'+lab+opt+'</span>'+biPair(scope, path, v, f, bad)+hint+err+'</div>';
    case 'text': case 'url': case 'email': case 'tel': case 'num': case 'time':
      var ltr = f.type!=='text' || f.ltr, ty = f.type==='num' ? 'text' : f.type;
      return '<div class="'+cls+'"><label for="'+id+'">'+lab+opt+'</label><input class="input'+(ltr?' ltr':'')+(f.type==='num'?' tnum':'')+'" id="'+id+'" type="'+ty+'" data-in="'+scope+'" data-k="'+path+'"'+(f.type==='num'?' inputmode="numeric" data-num="'+(f.str?'s':'1')+'"':'')+(f.max?' maxlength="'+f.max+'"':'')+(f.ph?' placeholder="'+esc(f.ph)+'"':'')+(f.disabled && f.disabled(D, base)?' disabled':'')+' value="'+esc(v==null?'':v)+'"'+(bad?' aria-invalid="true"':'')+dsc+(f.type!=='text'?' spellcheck="false"':'')+'>'+hint+err+'</div>';
    case 'select':
      return '<div class="'+cls+'"><label for="'+id+'">'+lab+opt+'</label>'+selectHTML(id, f.opts(D, v), v==null?'':v, 'data-ch="'+scope+'" data-k="'+path+'"'+(f.re?' data-re="1"':'')+(bad?' aria-invalid="true"':'')+dsc)+hint+err+'</div>';
    case 'toggle':
      return '<div class="'+cls+'"><label class="toggle"><input type="checkbox" id="'+id+'" data-ch="'+scope+'" data-k="'+path+'"'+(f.re?' data-re="1"':'')+(v?' checked':'')+'><span class="toggle__ui" aria-hidden="true"></span><span><b style="font-weight:600">'+lab+'</b>'+(f.hint?'<br><span class="hint">'+tx(f.hint)+'</span>':'')+'</span></label>'+err+'</div>';
    case 'img':
      var m = v ? media(v) : null;
      return '<div class="'+cls+'"><span class="flabel">'+lab+opt+'</span><div class="fimg'+(f.logo?' fimg--logo':'')+(f.dark?' fimg--dark':'')+(bad?' is-bad':'')+'">'+(v ? '<img src="'+photoSrc(v)+'" alt="">' : '<span class="fimg__none">'+ic('i-image')+'</span>')
        + '<div class="fimg__b"><span class="small muted">'+(v ? esc(m ? mediaName(m) : v) : tx('f.noImg'))+'</span><div class="actions"><button class="btn btn--line btn--sm" type="button" id="'+id+'" data-act="f-img" data-scope="'+scope+'" data-k="'+path+'">'+ic('i-image')+tx(v?'f.changeImg':'f.chooseImg')+'</button>'
        + (v && f.opt ? '<button class="btn btn--ghost btn--sm" type="button" data-act="f-img-clear" data-scope="'+scope+'" data-k="'+path+'">'+tx('removeQ')+'</button>' : '')+'</div></div></div>'+hint+err+'</div>';
    case 'rows':
      var arr = v || [];
      var rows = arr.map(function(row, i){
        var nm = f.title ? f.title(row, i) : t(f.item||'f.item', {n:i+1});
        return '<div class="frow"><div class="frow__top"><span class="feat-row__n" aria-hidden="true">'+(i+1)+'</span><b class="frow__t">'+esc(nm)+'</b><span class="row-acts">'
          + '<button class="icon-btn icon-btn--sm icon-btn--plain" type="button" data-act="f-row-move" data-scope="'+scope+'" data-k="'+path+'" data-i="'+i+'" data-d="-1" aria-label="'+esc(t('pr.moveUp')+': '+nm)+'" title="'+esc(t('pr.moveUp'))+'"'+(i===0?' disabled':'')+'>'+ic('i-chevu')+'</button>'
          + '<button class="icon-btn icon-btn--sm icon-btn--plain" type="button" data-act="f-row-move" data-scope="'+scope+'" data-k="'+path+'" data-i="'+i+'" data-d="1" aria-label="'+esc(t('pr.moveDown')+': '+nm)+'" title="'+esc(t('pr.moveDown'))+'"'+(i===arr.length-1?' disabled':'')+'>'+ic('i-chevd')+'</button>'
          + '<button class="icon-btn icon-btn--sm icon-btn--plain icon-btn--danger" type="button" data-act="f-row-del" data-scope="'+scope+'" data-k="'+path+'" data-i="'+i+'" aria-label="'+esc(t('removeQ')+': '+nm)+'" title="'+esc(t('removeQ'))+'">'+ic('i-trash')+'</button></span></div>'
          + '<div class="form-grid'+(f.cols?' form-grid--'+f.cols:'')+'">'+f.fields.map(function(sf){ return fieldHTML(sf, D, scope, errs, path+'.'+i); }).join('')+'</div></div>';
      }).join('');
      var full = f.max && arr.length >= f.max;
      return '<div class="'+cls+'"><div class="frows__h"><span><span class="flabel">'+lab+'</span>'+(f.hint?'<span class="hint" style="display:block;margin-top:2px">'+tx(f.hint)+'</span>':'')+'</span>'+(full?'':'<button class="btn btn--line btn--sm" type="button" data-act="f-row-add" data-scope="'+scope+'" data-k="'+path+'">'+ic('i-plus')+tx(f.add||'f.addRow')+'</button>')+'</div>'
        + '<div class="frows">'+(rows || '<p class="muted small">'+tx(f.empty||'f.noRows')+'</p>')+'</div>'+err+'</div>';
    case 'hours':
      return f.render(D, scope, errs, path);
  }
  return '';
}
function fCheck(fields, D, base, errs){
  fields.forEach(function(f){
    if(!f.k || (f.cond && !f.cond(D, base))) return;
    var path = (base!=null ? base+'.' : '')+f.k, v = fget(D, path);
    if(f.type==='rows'){ (v||[]).forEach(function(row, i){ fCheck(f.fields, D, path+'.'+i, errs); }); if(f.min && (v||[]).length < f.min) errs[path] = f.minErr || 'f.v.rows'; return; }
    var need = typeof f.req==='function' ? f.req(D, base) : f.req;
    if(need){
      if(f.type==='bi'){ if(!v || !String(v.en||'').trim() || !String(v.ar||'').trim()){ errs[path] = 'f.v.bi'; return; } }
      else if(v==null || String(v).trim()===''){ errs[path] = f.type==='img' ? 'f.v.img' : 'f.v.req'; return; }
    }
    if(v!=null && String(v).trim()!=='' && typeof v!=='object'){
      if(f.type==='url' && !urlOk(v)) errs[path] = 'f.v.url';
      else if(f.type==='email' && !EMAIL_RE.test(String(v).trim())) errs[path] = 'sd.v.email';
      else if(f.check){ var e = f.check(v, D, path); if(e) errs[path] = e; }
    }
  });
  return errs;
}
function allFields(sections){ var out = []; sections.forEach(function(s){ out = out.concat(s.fields); }); return out; }
function findRows(scope, path){
  var list = scope==='fd' ? allFields(FDEF[S.fd.id].sections) : (S.md ? S.md.o.fields : []);
  for(var i=0;i<list.length;i++){ if(list[i].k===path && list[i].type==='rows') return list[i]; }
  return null;
}
function scopeDraft(scope){ return scope==='fd' ? (S.fd && S.fd.draft) : scope==='md' ? (S.md && S.md.draft) : null; }
function scopeTouch(scope, re, focusId){ if(scope==='fd') fdTouch(re, focusId); else if(S.md){ S.md.dirty = true; if(re) mdRender(focusId); } }
ACT['f-row-add'] = function(el){
  var sc = el.getAttribute('data-scope'), p = el.getAttribute('data-k'), D = scopeDraft(sc), f = findRows(sc, p); if(!D || !f) return;
  var arr = fget(D, p) || []; arr.push(f.blank()); fput(D, p, arr);
  var first = f.fields.filter(function(x){ return x.k && x.type!=='toggle'; })[0], fidNew = first ? fid(sc, p+'.'+(arr.length-1)+'.'+first.k+(first.type==='bi'?'.en':'')) : null;
  scopeTouch(sc, true, fidNew);
};
ACT['f-row-del'] = function(el){ var sc = el.getAttribute('data-scope'), p = el.getAttribute('data-k'), D = scopeDraft(sc); if(!D) return; var arr = fget(D, p) || []; arr.splice(+el.getAttribute('data-i'), 1); scopeTouch(sc, true); };
ACT['f-row-move'] = function(el){
  var sc = el.getAttribute('data-scope'), p = el.getAttribute('data-k'), D = scopeDraft(sc); if(!D) return;
  var arr = fget(D, p) || [], i = +el.getAttribute('data-i'), dd = +el.getAttribute('data-d'), j = i + dd; if(j<0 || j>=arr.length) return;
  var x = arr[i]; arr[i] = arr[j]; arr[j] = x; scopeTouch(sc, true);
  var b = $('[data-act="f-row-move"][data-scope="'+sc+'"][data-k="'+p+'"][data-i="'+j+'"][data-d="'+dd+'"]'); if(b && !b.disabled) b.focus();
};
ACT['f-img'] = function(el){
  var sc = el.getAttribute('data-scope'), p = el.getAttribute('data-k'), D = scopeDraft(sc); if(!D) return;
  var cur = fget(D, p), back = sc==='md' ? function(){ mdRender(fid(sc, p)); } : null;
  openLibrary({single:true, selected:cur?[cur]:[], onPick:function(picks){ var d2 = scopeDraft(sc); if(picks[0] && d2){ fput(d2, p, picks[0]); if(sc==='fd'){ S.fd.errs[p] = ''; fdTouch(true, fid(sc, p)); } else { S.md.dirty = true; delete S.md.errs[p]; } } if(back) back(); }, onCancel:back});
};
ACT['f-img-clear'] = function(el){ var sc = el.getAttribute('data-scope'), p = el.getAttribute('data-k'), D = scopeDraft(sc); if(!D) return; fput(D, p, ''); scopeTouch(sc, true, fid(sc, p)); };

/* ---------- settings-style pages ---------- */
var FDEF = {};
function fdStart(id){ if(!S.fd || S.fd.id!==id) S.fd = {id:id, draft:clone(FDEF[id].get()), dirty:false, errs:{}}; return S.fd; }
function fdStateHTML(){ return S.fd && S.fd.dirty ? '<span class="late">'+tx('ed.unsaved')+'</span>' : tx('ed.clean'); }
function fdPage(id){
  var D = FDEF[id], F = fdStart(id);
  var acts = D.exp && can('exp') ? '<button class="btn btn--line" type="button" data-act="fd-export">'+ic('i-down')+tx(D.exp.label)+'</button>' : '';
  var secs = D.sections.map(function(sec){
    return '<section class="card"><div class="card__b esec"><div class="esec__h"><div><h2>'+tx(sec.t)+'</h2>'+(sec.s?'<p>'+tx(sec.s)+'</p>':'')+'</div>'+(sec.side?sec.side(F.draft):'')+'</div>'
      + (sec.note?sec.note(F.draft):'')+'<div class="form-grid">'+sec.fields.map(function(f){ return fieldHTML(f, F.draft, 'fd', F.errs); }).join('')+'</div></div></section>';
  }).join('');
  var bar = '<div class="savebar"><div class="savebar__msg"><p id="fdState">'+fdStateHTML()+'</p></div><div class="acts">'+(F.dirty?'<button class="btn btn--ghost btn--sm" type="button" data-act="fd-undo">'+tx('sd.undo')+'</button>':'')+'<button class="btn btn--solid btn--sm" type="button" data-act="fd-save">'+ic('i-check')+tx('saveChanges')+'</button></div></div>';
  return '<div class="view">'+pageHead(D.eyebrow, D.title, D.sub, acts)+(D.top?D.top(F.draft):'')+'<div class="ed__main">'+secs+bar+'</div></div>';
}
function fdTouch(re, focusId){
  var F = S.fd; if(!F) return; var was = F.dirty; F.dirty = true;
  if(re){ keepScroll(renderView); if(focusId){ var el = document.getElementById(focusId); if(el) el.focus({preventScroll:false}); } return; }
  if(!was) barDirty('#fdState', 'fd-undo');
}
IN['fd'] = function(el){
  var F = S.fd; if(!F) return; var v = el.value;
  var dn = el.getAttribute('data-num'); if(dn){ v = digits(v); if(el.value!==v) el.value = v; if(dn!=='s') v = v==='' ? null : +v; }
  fput(F.draft, el.getAttribute('data-k'), v);
  if(el.getAttribute('aria-invalid')) el.removeAttribute('aria-invalid');
  fdTouch(false);
  if(F.id==='contact-hours'){ var mm = $('#ctMismatch'); if(mm) mm.innerHTML = mismatchHTML(F.draft); }   /* typing a time or the text updates the warning without redrawing the page */
};
CH['fd'] = function(el){
  var F = S.fd; if(!F || (el.type!=='checkbox' && el.tagName!=='SELECT')) return;
  fput(F.draft, el.getAttribute('data-k'), el.type==='checkbox' ? el.checked : el.value);
  /* a day switched to open starts with the same hours as the other open days */
  var hm = /^hours\.(\d+)\.open$/.exec(el.getAttribute('data-k')||'');
  if(hm && el.checked){ var hs = F.draft.hours, h = hs[+hm[1]]; if(h && (!h.from || !h.to)){ var ref = hs.filter(function(x){ return x!==h && x.open && x.from && x.to; })[0]; h.from = h.from || (ref ? ref.from : '09:00'); h.to = h.to || (ref ? ref.to : '19:00'); } }
  fdTouch(!!el.getAttribute('data-re'), el.id);
};
ACT['fd-save'] = function(){
  var F = S.fd; if(!F) return; var D = FDEF[F.id];
  trimDeep(F.draft);
  var errs = {}; D.sections.forEach(function(sec){ fCheck(sec.fields, F.draft, null, errs); });
  if(D.validate) D.validate(F.draft, errs);
  Object.keys(errs).forEach(function(k){ if(!errs[k]) delete errs[k]; });
  F.errs = errs;
  if(Object.keys(errs).length){
    keepScroll(renderView); toast(t('ed.fixFirst'), true);
    var first = $('#view [aria-invalid="true"], #view .fimg.is-bad, #view .err:not(:empty)'); if(first) first.scrollIntoView({behavior:'smooth', block:'center'});
    return;
  }
  D.put(clone(F.draft)); F.dirty = false;
  commit(D.area, D.logKey, {});
  keepScroll(renderView);
  toast(t(D.saved));
};
ACT['fd-undo'] = function(){ S.fd = null; keepScroll(renderView); };
ACT['fd-export'] = function(){ var F = S.fd; if(!F) return; var D = FDEF[F.id]; jsonModal(D.exp.what, D.exp.file, D.exp.data ? D.exp.data() : D.get()); };

/* ---------- editor window for list items and section texts ---------- */
function mdOpen(o){ S.md = {o:o, draft:clone(o.draft), errs:{}, dirty:false}; mdRender(); }
function mdRender(focusId){
  var M = S.md; if(!M) return; var o = M.o;
  openModal({title:o.title, wide:o.wide!==false, focusId:focusId,
    body:(o.intro?'<p class="hint">'+o.intro+'</p>':'')+'<form class="form-grid" data-form="md-form" novalidate>'+o.fields.map(function(f){ return fieldHTML(f, M.draft, 'md', M.errs); }).join('')+'<button type="submit" hidden></button></form>',
    foot:'<button class="btn btn--line" type="button" data-act="modal-close">'+tx('cancel')+'</button><button class="btn btn--solid" type="button" data-act="modal-ok">'+ic(o.okIcon||'i-check')+esc(o.ok||t('save'))+'</button>',
    onOk:mdSave, onCancel:function(){ S.md = null; }
  });
  $$('#modalRoot textarea.autogrow').forEach(autoGrow);
}
function mdSave(){
  var M = S.md; if(!M) return true;
  trimDeep(M.draft);
  var errs = fCheck(M.o.fields, M.draft, null, {});
  if(M.o.validate) M.o.validate(M.draft, errs);
  Object.keys(errs).forEach(function(k){ if(!errs[k]) delete errs[k]; });
  if(Object.keys(errs).length){ M.errs = errs; mdRender(); var f = $('#modalRoot [aria-invalid="true"], #modalRoot .fimg.is-bad button'); if(f) f.focus(); return false; }
  var d = clone(M.draft); S.md = null;
  return M.o.onSave(d);
}
FORM['md-form'] = function(){ ACT['modal-ok'](); };
IN['md'] = function(el){
  var M = S.md; if(!M) return; var v = el.value;
  var dn = el.getAttribute('data-num'); if(dn){ v = digits(v); if(el.value!==v) el.value = v; if(dn!=='s') v = v==='' ? null : +v; }
  fput(M.draft, el.getAttribute('data-k'), v); M.dirty = true;
  if(el.getAttribute('aria-invalid')) el.removeAttribute('aria-invalid');
};
CH['md'] = function(el){
  var M = S.md; if(!M || (el.type!=='checkbox' && el.tagName!=='SELECT')) return;
  fput(M.draft, el.getAttribute('data-k'), el.type==='checkbox' ? el.checked : el.value); M.dirty = true;
  if(el.getAttribute('data-re')) mdRender(el.id);
};

/* ---------- list pages ---------- */
var LDEF = {};
function ldItems(D){ return S.db[D.coll]; }
function ldFind(D, id){ var a = ldItems(D); for(var i=0;i<a.length;i++){ if(a[i].id===id) return a[i]; } return null; }
function ldPage(id){
  var D = LDEF[id], all = ldItems(D), list = D.filter ? all.filter(D.filter) : all;
  var acts = (D.exp && can('exp') ? '<button class="btn btn--line" type="button" data-act="ld-export" data-ld="'+id+'">'+ic('i-down')+tx(D.exp.label)+'</button>' : '')
    + (D.addActs ? D.addActs() : '<button class="btn btn--solid" type="button" data-act="ld-add" data-ld="'+id+'">'+ic('i-plus')+tx(D.addLabel)+'</button>');
  var head = '';
  if(D.head){
    var h = S.db[D.head.key];
    head = '<section class="card headcard"><div class="headcard__b"><p class="caps">'+tx('ld.sectionText')+'</p>'+D.head.fields.map(function(f){ var v = L(h[f.k]); return v ? '<p class="headcard__'+f.k+'">'+esc(v)+'</p>' : ''; }).join('')+'</div><button class="btn btn--line btn--sm" type="button" data-act="ld-head" data-ld="'+id+'">'+ic('i-edit')+tx('ld.editText')+'</button></section>';
  }
  var note = D.note ? '<p class="infoline">'+ic('i-info')+'<span>'+tx(D.note)+'</span></p>' : '';
  var body = list.length ? '<div class="'+(D.gridCls||'lgrid')+'">'+list.map(function(x){ return ldCard(id, x, all.indexOf(x), all.length); }).join('')+'</div>'
    : '<div class="card">'+emptyHTML(D.emptyIcon||'i-plus', D.emptyT, D.emptyP)+'</div>';
  return '<div class="view">'+pageHead(D.eyebrow, D.title, D.sub, acts)+note+head+(D.tools?D.tools():'')+body+'</div>';
}
function ldCard(id, x, i, n){
  var D = LDEF[id], hidden = x.on===false, nm = L(D.nameOf(x));
  return '<article class="lcard'+(hidden?' is-hidden':'')+'">'+D.card(x, i)+'<div class="lcard__f"><span class="pill '+(hidden?'pill--muted':'pill--good')+'">'+tx(hidden?'pr.hidden':'pr.published')+'</span><span class="lcard__acts">'
    + '<button class="icon-btn icon-btn--sm" type="button" data-act="ld-move" data-ld="'+id+'" data-id="'+x.id+'" data-d="-1" aria-label="'+esc(t('ed.moveEarlier')+': '+nm)+'" title="'+esc(t('ed.moveEarlier'))+'"'+(i===0?' disabled':'')+'>'+ic('i-chevl','ic-dir')+'</button>'
    + '<button class="icon-btn icon-btn--sm" type="button" data-act="ld-move" data-ld="'+id+'" data-id="'+x.id+'" data-d="1" aria-label="'+esc(t('ed.moveLater')+': '+nm)+'" title="'+esc(t('ed.moveLater'))+'"'+(i===n-1?' disabled':'')+'>'+ic('i-chev','ic-dir')+'</button>'
    + '<button class="icon-btn icon-btn--sm" type="button" data-act="ld-vis" data-ld="'+id+'" data-id="'+x.id+'" aria-label="'+esc(t(hidden?'pr.show':'pr.hide')+': '+nm)+'" title="'+esc(t(hidden?'pr.show':'pr.hide'))+'">'+ic(hidden?'i-eye':'i-hide')+'</button>'
    + (can('del') ? '<button class="icon-btn icon-btn--sm icon-btn--danger" type="button" data-act="ld-del" data-ld="'+id+'" data-id="'+x.id+'" aria-label="'+esc(t('delete')+': '+nm)+'" title="'+esc(t('delete'))+'">'+ic('i-trash')+'</button>' : '')
    + '<button class="btn btn--solid btn--sm" type="button" data-act="ld-edit" data-ld="'+id+'" data-id="'+x.id+'">'+ic('i-edit')+tx('edit')+'</button></span></div></article>';
}
function ldDone(id, key, x, msg){ var D = LDEF[id]; commit(D.area||'content', key, {sec:id, name:D.nameOf(x)}); keepScroll(renderView); if(msg) toast(msg); }
ACT['ld-add'] = function(el){
  var id = el.getAttribute('data-ld'), D = LDEF[id];
  mdOpen({title:t(D.addLabel), fields:D.fields, draft:D.blank(), validate:D.validate, ok:t(D.addLabel), okIcon:'i-plus',
    onSave:function(d){ d.id = uid(D.idp||'x'); ldItems(D).push(d); ldDone(id, 'a.ld.added', d, t('ld.added',{name:L(D.nameOf(d))})); }});
};
ACT['ld-edit'] = function(el){
  var id = el.getAttribute('data-ld'), D = LDEF[id], x = ldFind(D, el.getAttribute('data-id')); if(!x) return;
  mdOpen({title:t('ld.editTitle',{name:L(D.nameOf(x))}), fields:D.fields, draft:x, validate:D.validate,
    onSave:function(d){ var a = ldItems(D), i = a.indexOf(ldFind(D, x.id)); if(i<0) return; a[i] = d; ldDone(id, 'a.ld.edited', d, t('saved')); }});
};
ACT['ld-vis'] = function(el){
  var id = el.getAttribute('data-ld'), D = LDEF[id], x = ldFind(D, el.getAttribute('data-id')); if(!x) return;
  x.on = x.on===false; ldDone(id, x.on ? 'a.ld.shown' : 'a.ld.hidden', x, t(x.on?'ld.shownT':'ld.hiddenT', {name:L(D.nameOf(x))}));
  var b = $('[data-act="ld-vis"][data-id="'+x.id+'"]'); if(b) b.focus();
};
ACT['ld-move'] = function(el){
  var id = el.getAttribute('data-ld'), D = LDEF[id], a = ldItems(D), x = ldFind(D, el.getAttribute('data-id')), dd = +el.getAttribute('data-d');
  var i = a.indexOf(x), j = i + dd; if(i<0 || j<0 || j>=a.length) return;
  a[i] = a[j]; a[j] = x; ldDone(id, 'a.ld.moved', x);
  var b = $('[data-act="ld-move"][data-id="'+x.id+'"][data-d="'+dd+'"]'); if(b && !b.disabled) b.focus(); else { b = $('[data-act="ld-edit"][data-id="'+x.id+'"]'); if(b) b.focus(); }
};
ACT['ld-del'] = function(el){
  if(!can('del')){ toast(t('na.delete'), true); return; }
  var id = el.getAttribute('data-ld'), D = LDEF[id], x = ldFind(D, el.getAttribute('data-id')); if(!x) return;
  confirmBox({title:t('delete'), text:t('ld.delQ',{name:L(D.nameOf(x))}), ok:t('delete'), danger:true}, function(){
    S.db[D.coll] = ldItems(D).filter(function(y){ return y.id!==x.id; });
    ldDone(id, 'a.ld.deleted', x, t('ld.deleted',{name:L(D.nameOf(x))}));
  });
};
ACT['ld-head'] = function(el){
  var id = el.getAttribute('data-ld'), D = LDEF[id];
  mdOpen({title:t('ld.editText'), intro:tx('ld.textHint'), fields:D.head.fields, draft:S.db[D.head.key],
    onSave:function(d){ S.db[D.head.key] = d; commit(D.area||'content', 'a.ld.text', {sec:id}); keepScroll(renderView); toast(t('saved')); }});
};
ACT['ld-export'] = function(el){
  var id = el.getAttribute('data-ld'), D = LDEF[id];
  var data = {items:ldItems(D).filter(function(x){ return x.on!==false; }).map(function(x){ var o = clone(x); delete o.on; return o; })};
  if(D.head) data.section = S.db[D.head.key];
  jsonModal(D.exp.what, D.exp.file, data);
};
