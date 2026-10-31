/* TAM Real Estate Admin - Drop-down lists used across the website and the dashboard (LIST, LBL, listOpts...) and the Drop-down Lists page. */
"use strict";
/* ================= drop-down lists =================
   The choices used across the website and the dashboard: property types, municipalities, amenities,
   viewing times and so on. Each item keeps a fixed code (used in the data) and an English and an Arabic label. */
var LISTS = ['ptype','loc','amen','slot','interest','cat','sector','partner','album','outcome'];
var LIST_WHERE = {ptype:'web', loc:'web', amen:'web', slot:'web', interest:'web', cat:'web', sector:'web', partner:'web', album:'web', outcome:'dash'};
function LIST(k){ var l = S.db && S.db.lists && S.db.lists[k]; return l ? l.items : []; }
function LKEYS(k, all){ return LIST(k).filter(function(i){ return all || i.on!==false; }).map(function(i){ return i.k; }); }
function LITEM(k, key){ var a = LIST(k); for(var i=0;i<a.length;i++){ if(a[i].k===key) return a[i]; } return null; }
function LBL(k, key, lang){ var it = LITEM(k, key); return it ? (L(it, lang) || key) : (key || ''); }
function LBLS(k, key, lang){ return LBL(k, key, lang).replace(/\s*[(（][^)）]*[)）]\s*$/, ''); }   /* "Morning (9am–12pm)" → "Morning" */
function listOpts(k, cur, blank){ var o = LIST(k).filter(function(i){ return i.on!==false || i.k===cur; }).map(function(i){ return [i.k, L(i)]; }); return blank ? [['', blank]].concat(o) : o; }
function listUse(k, key){
  var db = S.db;
  switch(k){
    case 'ptype': return db.listings.filter(function(l){ return l.types.indexOf(key)>-1; }).length;
    case 'loc': return db.listings.filter(function(l){ return l.loc===key; }).length;
    case 'amen': return db.listings.filter(function(l){ return l.amen.indexOf(key)>-1; }).length;
    case 'slot': return db.inquiries.filter(function(q){ return q.time===key || (q.schedule && q.schedule.slot===key); }).length;
    case 'cat': return db.posts.filter(function(p){ return p.cat===key; }).length;
    case 'outcome': return db.inquiries.filter(function(q){ return q.outcome===key; }).length;
    case 'sector': return db.companies.filter(function(c){ return c.sector===key; }).length;
    case 'partner': return db.partners.filter(function(p){ return p.type===key; }).length;
    case 'album': return db.gallery.filter(function(g){ return g.album===key; }).length;
  }
  return 0;
}
function listUseKey(k){ return {ptype:'dd.use.prop', loc:'dd.use.prop', amen:'dd.use.prop', slot:'dd.use.req', outcome:'dd.use.req', cat:'dd.use.art', sector:'dd.use.co', partner:'dd.use.ptn', album:'dd.use.gal'}[k]; }

/* the page edits one list at a time; changes stay in a draft until saved */
function ldStart(k){ if(!S.ld || S.ld.k!==k) S.ld = {k:k, items:clone(LIST(k)), dirty:false, errs:{}}; return S.ld; }
VIEWS['dropdown-lists'] = {
  perm:'lists',
  render: function(){
    var sel = LISTS.indexOf(S.f.dd.sel)>-1 ? S.f.dd.sel : 'ptype', D = ldStart(sel);
    var nav = LISTS.map(function(k){
      var n = LIST(k).filter(function(i){ return i.on!==false; }).length;
      return '<button type="button" class="ddnav__i'+(k===sel?' is-on':'')+'" data-act="dd-sel" data-k="'+k+'" aria-pressed="'+(k===sel)+'"><span><b>'+tx('dd.l.'+k)+'</b><small>'+tx(LIST_WHERE[k]==='web'?'dd.web':'dd.dash')+'</small></span><span class="n">'+n+'</span></button>';
    }).join('');
    var useKey = listUseKey(sel);
    var rows = D.items.map(function(it, i){
      var used = listUse(sel, it.k), bad = D.errs[i] || {};
      return '<div class="ddrow'+(it.on===false?' is-off':'')+'"><span class="ddrow__n">'+(i+1)+'</span>'
        + '<div class="bi">'+BI_ORDER.map(function(l){ return l==='en' ? '<div class="bi__in" data-l="en"><input class="input" id="dd-'+i+'-en" data-in="dd" data-i="'+i+'" data-l="en" lang="en" dir="ltr" maxlength="60" value="'+esc(it.en)+'" aria-label="'+esc(t('dd.item',{n:i+1})+' · '+t('lang.en'))+'"'+(bad.en?' aria-invalid="true"':'')+'><span class="bi__tag">'+tx('tag.en')+'</span></div>' : '<div class="bi__in" data-l="ar"><input class="input" id="dd-'+i+'-ar" data-in="dd" data-i="'+i+'" data-l="ar" lang="ar" dir="rtl" maxlength="60" value="'+esc(it.ar)+'" aria-label="'+esc(t('dd.item',{n:i+1})+' · '+t('lang.ar'))+'"'+(bad.ar?' aria-invalid="true"':'')+'><span class="bi__tag">'+tx('tag.ar')+'</span></div>'; }).join('')+'</div>'
        + '<div class="ddrow__bar"><div class="ddrow__meta"><code title="'+esc(t('dd.codeHint'))+'">'+esc(it.k||t('dd.newCode'))+'</code>'+(useKey && it.k ? '<span class="small muted">'+tx(useKey,{n:used})+'</span>' : '')+'</div>'
        + '<label class="toggle toggle--sm" title="'+esc(t('dd.active'))+'"><input type="checkbox" data-ch="dd-on" data-i="'+i+'"'+(it.on!==false?' checked':'')+'><span class="toggle__ui" aria-hidden="true"></span><span>'+tx('dd.active')+'</span></label>'
        + '<span class="row-acts"><button class="icon-btn icon-btn--sm icon-btn--plain" type="button" data-act="dd-move" data-i="'+i+'" data-d="-1" aria-label="'+esc(t('pr.moveUp'))+'" title="'+esc(t('pr.moveUp'))+'"'+(i===0?' disabled':'')+'>'+ic('i-chevu')+'</button>'
        + '<button class="icon-btn icon-btn--sm icon-btn--plain" type="button" data-act="dd-move" data-i="'+i+'" data-d="1" aria-label="'+esc(t('pr.moveDown'))+'" title="'+esc(t('pr.moveDown'))+'"'+(i===D.items.length-1?' disabled':'')+'>'+ic('i-chevd')+'</button>'
        + '<button class="icon-btn icon-btn--sm icon-btn--plain icon-btn--danger" type="button" data-act="dd-del" data-i="'+i+'" aria-label="'+esc(t('removeQ'))+'" title="'+esc(used ? t('dd.inUse') : t('removeQ'))+'"'+(used?' disabled':'')+'>'+ic('i-trash')+'</button></span></div></div>';
    }).join('');
    var bar = '<div class="savebar"><div class="savebar__msg"><p id="ddState">'+(D.dirty?'<span class="late">'+tx('ed.unsaved')+'</span>':tx('ed.clean'))+'</p><p class="err" id="ddErr" role="alert">'+(D.errMsg?tx(D.errMsg):'')+'</p></div><div class="acts">'+(D.dirty?'<button class="btn btn--ghost btn--sm" type="button" data-act="dd-undo">'+tx('sd.undo')+'</button>':'')+'<button class="btn btn--solid btn--sm" type="button" data-act="dd-save">'+ic('i-check')+tx('saveChanges')+'</button></div></div>';
    return '<div class="view">'+pageHead('nav.secLibrary','dd.title','dd.sub', can('exp')?'<button class="btn btn--line" type="button" data-act="dd-export">'+ic('i-down')+tx('dd.export')+'</button>':'')
      + '<div class="ddgrid"><nav class="card ddnav" aria-label="'+esc(t('dd.title'))+'">'+nav+'</nav>'
      + '<div class="ed__main"><section class="card"><div class="card__h"><div><h2 class="card__t">'+tx('dd.l.'+sel)+'</h2><p class="card__s">'+tx('dd.h.'+sel)+'</p></div><button class="btn btn--line btn--sm" type="button" data-act="dd-add">'+ic('i-plus')+tx('dd.add')+'</button></div>'
      + '<div class="card__b"><div class="ddrows">'+(rows||'<p class="muted">'+tx('dd.empty')+'</p>')+'</div><p class="hint" style="margin-top:12px">'+tx('dd.codeNote')+'</p></div></section>'+bar+'</div></div></div>';
  }
};
function ddTouch(re){
  var D = S.ld; if(!D) return; var was = D.dirty; D.dirty = true;
  if(re){ keepScroll(renderView); return; }
  if(!was) barDirty('#ddState', 'dd-undo');
}
IN['dd'] = function(el){ var D = S.ld; if(!D) return; var it = D.items[+el.getAttribute('data-i')]; it[el.getAttribute('data-l')] = el.value; el.removeAttribute('aria-invalid'); ddTouch(false); };
CH['dd-on'] = function(el){ var D = S.ld; if(!D) return; D.items[+el.getAttribute('data-i')].on = el.checked; ddTouch(true); };
ACT['dd-sel'] = function(el){
  var k = el.getAttribute('data-k'); if(k===S.f.dd.sel) return;
  function sw(){ S.ld = null; S.f.dd.sel = k; keepScroll(renderView); var b = $('[data-act="dd-sel"][data-k="'+k+'"]'); if(b) b.focus(); }
  if(S.ld && S.ld.dirty){ confirmLeave(sw); return; }
  sw();
};
ACT['dd-add'] = function(){ var D = S.ld; if(!D) return; D.items.push({k:'', en:'', ar:'', on:true}); ddTouch(true); var ins = $$('.ddrow input[data-l="en"]'); if(ins.length) ins[ins.length-1].focus(); };
ACT['dd-move'] = function(el){ var D = S.ld, i = +el.getAttribute('data-i'), j = i + (+el.getAttribute('data-d')); if(!D || j<0 || j>=D.items.length) return; var x = D.items[i]; D.items[i] = D.items[j]; D.items[j] = x; ddTouch(true); var b = $('[data-act="dd-move"][data-i="'+j+'"][data-d="'+el.getAttribute('data-d')+'"]'); if(b && !b.disabled) b.focus(); };
ACT['dd-del'] = function(el){ var D = S.ld, i = +el.getAttribute('data-i'); if(!D) return; var it = D.items[i]; if(it.k && listUse(D.k, it.k)){ toast(t('dd.inUse'), true); return; } D.items.splice(i, 1); ddTouch(true); };
ACT['dd-undo'] = function(){ S.ld = null; keepScroll(renderView); };
ACT['dd-save'] = function(){
  var D = S.ld; if(!D) return;
  D.errs = {}; D.errMsg = '';
  var keys = {};
  D.items.forEach(function(it, i){ it.en = String(it.en||'').trim(); it.ar = String(it.ar||'').trim(); if(!it.en || !it.ar) D.errs[i] = {en:!it.en, ar:!it.ar}; });
  if(Object.keys(D.errs).length){ D.errMsg = 'dd.v.both'; keepScroll(renderView); toast(t('dd.v.both'), true); return; }
  if(!D.items.some(function(it){ return it.on!==false; })){ D.errMsg = 'dd.v.one'; keepScroll(renderView); toast(t('dd.v.one'), true); return; }
  D.items.forEach(function(it){ if(it.k) keys[it.k] = 1; });
  D.items.forEach(function(it){ if(!it.k){ var base = slugify(it.en) || 'item', k = base, n = 2; while(keys[k]){ k = base+'-'+n; n++; } it.k = k; keys[k] = 1; } });
  S.db.lists[D.k].items = clone(D.items);
  S.ld = null;
  commit('settings', 'a.dd.saved', {list:D.k});
  keepScroll(renderView);
  toast(t('dd.saved', {list:t('dd.l.'+D.k)}));
};
ACT['dd-export'] = function(){
  var out = {}; LISTS.forEach(function(k){ out[k] = LIST(k).filter(function(i){ return i.on!==false; }).map(function(i){ return {code:i.k, en:i.en, ar:i.ar}; }); });
  jsonModal('lists', 'dropdown-lists.json', out);
};
