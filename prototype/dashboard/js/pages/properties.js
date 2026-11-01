/* TAM Real Estate Admin - Properties page (website listings) and the listing editor. */
"use strict";
/* ================= properties (website listings) ================= */
function sortedListings(){ return S.db.listings.slice().sort(function(a,b){ return a.order - b.order; }); }
function reqCount90(id){ var since = Date.now() - 90*DAY; return S.db.inquiries.filter(function(q){ return q.property===id && new Date(q.sentAt).getTime() >= since; }).length; }
function priceRowHTML(l, pur, sub, lang){
  var v = l.price && l.price[pur];
  if(!v) return '<div class="pprice__row"><span class="pprice__amt">'+esc(tl('p.onRequest', lang))+'</span></div>';
  return '<div class="pprice__row'+(sub?' pprice__row--sub':'')+'"><span class="pprice__from">'+esc(tl(sub?(pur==='rent'?'p.rentFrom':'p.buyFrom'):'p.from', lang))+'</span><span class="pprice__amt">'+esc(sub ? (pur==='buy' ? moneyShort(v, lang) : money(v, lang)) : money(v, lang))+'</span>'+(pur==='rent'?'<span class="pprice__per">'+esc(tl('p.perMonth', lang))+'</span>':'')+'</div>';
}
function priceHTML(l, lang){
  var ps = l.purposes.length ? l.purposes : ['rent'], main = ps[0], h = priceRowHTML(l, main, false, lang);
  ps.forEach(function(pu){ if(pu!==main) h += priceRowHTML(l, pu, true, lang); });
  return '<div class="pprice">'+h+'</div>';
}
function specsHTML(l, lang){
  var out = [];
  if(l.beds && l.beds.length===2) out.push('<li>'+ic('i-bed')+esc(tl('p.beds', lang, {n:l.beds[0]===l.beds[1] ? l.beds[0] : l.beds[0]+'–'+l.beds[1]}))+'</li>');
  if(l.unitLabel && L(l.unitLabel, lang)) out.push('<li>'+ic('i-bldg')+esc(L(l.unitLabel, lang))+'</li>');
  if(l.size && L(l.size, lang)) out.push('<li>'+ic('i-ruler')+esc(L(l.size, lang))+'</li>');
  return out.join('');
}
function badgesHTML(l, lang){ return l.purposes.map(function(p){ return '<span class="pb">'+esc(tl('p.'+p, lang))+'</span>'; }).join('')+(l.excl?'<span class="pb pb--excl">'+esc(tl('p.excl', lang))+'</span>':''); }
function typesLine(l, lang){ return l.types.map(function(x){ return LBL('ptype', x, lang); }).join(' · '); }
var PTYPE_IC = {apartment:'i-bldg', villa:'i-home', compound:'i-amen', commercial:'i-bag'};
function withPicked(keys, picked){ picked.forEach(function(k){ if(keys.indexOf(k)<0) keys.push(k); }); return keys; }

/* the card exactly as the website draws it, in the website's own colours */
function siteCardHTML(l, lang){
  var cover = l.gallery && l.gallery[0], n = (l.gallery||[]).length;
  return '<article class="scard" lang="'+lang+'" dir="'+(lang==='ar'?'rtl':'ltr')+'"><div class="scard__media">'+(cover?'<img src="'+photoSrc(cover)+'" alt="">':'')+'<span class="scard__badges">'+badgesHTML(l, lang)+'</span><span class="scard__pics">'+ic('i-cam')+n+'</span></div>'
    + '<div class="scard__body">'+priceHTML(l, lang)+'<h3 class="scard__title">'+esc(L(l.name, lang)||'—')+(l.sub && L(l.sub, lang)?'<small>'+esc(L(l.sub, lang))+'</small>':'')+'</h3>'
    + '<p class="scard__type">'+esc(typesLine(l, lang))+'</p><p class="scard__loc">'+ic('i-pin')+esc(L(l.area, lang)||'—')+'</p><ul class="scard__specs">'+specsHTML(l, lang)+'</ul>'
    + '<div class="scard__acts"><span class="scard__btn">'+esc(tl('p.view', lang))+'</span><span class="scard__wa"><svg aria-hidden="true"><use href="#b-wa"/></svg></span></div></div></article>';
}
function prCardsHTML(){
  var f = S.f.pr.f;
  var list = sortedListings().filter(function(l){
    if(f==='hidden') return l.status==='hidden';
    if(f==='rent') return l.purposes.indexOf('rent')>-1;
    if(f==='sale') return l.purposes.indexOf('buy')>-1;
    return true;
  });
  if(!list.length) return '<div class="card">'+emptyHTML('i-bldg','pr.empty.t','pr.empty.p')+'</div>';
  return '<div class="pgrid">'+list.map(function(l){
    var hidden = l.status==='hidden', cover = l.gallery[0];
    return '<article class="pc'+(hidden?' is-hidden':'')+'"><a class="pc__media" href="#properties" data-act="edit-listing" data-id="'+esc(l.id)+'" aria-label="'+esc(t('edit')+': '+fullName(l))+'"><img src="'+photoSrc(cover)+'" alt="" loading="lazy"><span class="pc__badges">'+(hidden?'<span class="pb pb--hidden">'+tx('pr.hidden')+'</span>':'')+badgesHTML(l)+'</span><span class="pc__pics">'+ic('i-cam')+l.gallery.length+'</span></a>'
      + '<div class="pc__body">'+priceHTML(l)+'<h3 class="pc__title">'+esc(L(l.name))+(l.sub?'<small>'+esc(L(l.sub))+'</small>':'')+'</h3><p class="pc__type">'+esc(typesLine(l))+'</p><p class="pc__loc">'+ic('i-pin')+esc(L(l.area))+'</p><ul class="pc__specs">'+specsHTML(l)+'</ul></div>'
      + '<div class="pc__admin"><p class="pc__stat"><span class="pill '+(hidden?'pill--muted':'pill--good')+'">'+tx(hidden?'pr.hidden':'pr.published')+'</span><span>'+esc(pl('request', reqCount90(l.id)))+' · '+tx('pr.days90')+'</span></p><div class="pc__acts">'
      +   '<button class="icon-btn icon-btn--sm" type="button" data-act="pr-vis" data-id="'+esc(l.id)+'" aria-label="'+esc(t(hidden?'pr.show':'pr.hide')+': '+fullName(l))+'" title="'+esc(t(hidden?'pr.show':'pr.hide'))+'">'+ic(hidden?'i-eye':'i-hide')+'</button>'
      +   '<button class="icon-btn icon-btn--sm" type="button" data-act="pr-dup" data-id="'+esc(l.id)+'" aria-label="'+esc(t('pr.duplicate')+': '+fullName(l))+'" title="'+esc(t('pr.duplicate'))+'">'+ic('i-copy')+'</button>'
      +   (can('del')?'<button class="icon-btn icon-btn--sm icon-btn--danger" type="button" data-act="pr-del" data-id="'+esc(l.id)+'" aria-label="'+esc(t('delete')+': '+fullName(l))+'" title="'+esc(t('delete'))+'">'+ic('i-trash')+'</button>':'')
      +   '<button class="btn btn--solid btn--sm" type="button" data-act="edit-listing" data-id="'+esc(l.id)+'">'+ic('i-edit')+tx('edit')+'</button>'
      + '</div></div></article>';
  }).join('')+'</div>';
}
function prOrderHTML(){
  var list = sortedListings();
  return '<section class="card"><div class="card__h"><p class="card__s">'+tx('pr.orderHint')+'</p></div><div class="card__b" style="padding-inline:0;padding-bottom:6px"><div class="order-list">'+list.map(function(l, i){
    return '<div class="order-row"><span class="order-row__n">'+(i+1)+'</span><img class="thumb" src="'+photoSrc(l.gallery[0])+'" alt=""><span class="cell-2"><b>'+esc(fullName(l))+'</b><small>'+esc(L(l.area))+'</small></span>'
      + '<span class="pill '+(l.status==='hidden'?'pill--muted':'pill--good')+'">'+tx(l.status==='hidden'?'pr.hidden':'pr.published')+'</span>'
      + '<span class="order-row__arrows"><button class="icon-btn icon-btn--sm" type="button" data-act="pr-move" data-id="'+esc(l.id)+'" data-d="-1" aria-label="'+esc(t('pr.moveUp')+': '+fullName(l))+'"'+(i===0?' disabled':'')+'>'+ic('i-chevu')+'</button><button class="icon-btn icon-btn--sm" type="button" data-act="pr-move" data-id="'+esc(l.id)+'" data-d="1" aria-label="'+esc(t('pr.moveDown')+': '+fullName(l))+'"'+(i===list.length-1?' disabled':'')+'>'+ic('i-chevd')+'</button></span></div>';
  }).join('')+'</div></div></section>';
}
VIEWS.properties = {
  perm:'props',
  render: function(){
    if(S.edit) return editorHTML();
    var f = S.f.pr;
    var segF = ['all','rent','sale','hidden'].map(function(k){ var n = k==='all' ? S.db.listings.length : S.db.listings.filter(function(l){ return k==='hidden' ? l.status==='hidden' : l.purposes.indexOf(k==='sale'?'buy':'rent')>-1; }).length; return '<button type="button" data-act="pr-f" data-f="'+k+'" aria-pressed="'+(f.f===k)+'">'+tx('pr.f.'+k)+'<span class="n">'+n+'</span></button>'; }).join('');
    var segV = '<button type="button" data-act="pr-view" data-v="cards" aria-pressed="'+(f.view==='cards')+'">'+ic('i-grid')+tx('pr.v.cards')+'</button><button type="button" data-act="pr-view" data-v="order" aria-pressed="'+(f.view==='order')+'">'+ic('i-list')+tx('pr.v.order')+'</button>';
    return '<div class="view">'
      + pageHead('pr.eyebrow','pr.title','pr.sub', '<button class="btn btn--solid" type="button" data-act="pr-new">'+ic('i-plus')+tx('pr.add')+'</button>')
      + '<div class="toolbar" style="padding:0;border:0">'+(f.view==='cards'?'<div class="seg" role="group" aria-label="'+esc(t('pr.filterBy'))+'">'+segF+'</div>':'')+'<div class="grow"></div><div class="seg" role="group" aria-label="'+esc(t('pr.viewAs'))+'">'+segV+'</div></div>'
      + (f.view==='order' ? prOrderHTML() : prCardsHTML())
      + '</div>';
  }
};
ACT['pr-f'] = function(el){ S.f.pr.f = el.getAttribute('data-f'); renderView(); };
ACT['pr-view'] = function(el){ S.f.pr.view = el.getAttribute('data-v'); renderView(); };
ACT['pr-move'] = function(el){
  var list = sortedListings(), id = el.getAttribute('data-id'), d = +el.getAttribute('data-d');
  var i = list.findIndex(function(l){ return l.id===id; }), j = i + d;
  if(i<0 || j<0 || j>=list.length) return;
  var tmp = list[i]; list[i] = list[j]; list[j] = tmp;
  var now = new Date().toISOString();
  list.forEach(function(l, k){ if(l.order!==k){ l.order = k; l.updatedAt = now; l.updatedBy = S.me.id; } });
  commit('properties', 'a.pr.reordered', {});
  renderView();
  var b = $('[data-act="pr-move"][data-id="'+id+'"][data-d="'+d+'"]'); if(b && !b.disabled) b.focus(); else { b = $('[data-act="pr-move"][data-id="'+id+'"]:not([disabled])'); if(b) b.focus(); }
};
ACT['pr-vis'] = function(el){
  var l = listing(el.getAttribute('data-id')); if(!l) return;
  var hide = l.status!=='hidden';
  l.status = hide ? 'hidden' : 'published'; l.updatedAt = new Date().toISOString(); l.updatedBy = S.me.id;
  commit('properties', hide ? 'a.pr.hidden' : 'a.pr.shown', {name:{en:fullName(l,'en'), ar:fullName(l,'ar')}});
  renderView();
  toast(t(hide ? 'pr.hide' : 'pr.show')+' · '+fullName(l));
};
ACT['pr-dup'] = function(el){
  var l = listing(el.getAttribute('data-id')); if(!l) return;
  var c = clone(l);
  c.name = {en:tl('pr.copyName','en',{name:l.name.en}), ar:tl('pr.copyName','ar',{name:l.name.ar})};
  c.id = ''; c.status = 'hidden';
  S.edit = {mode:'new', id:null, draft:c, dirty:true, plang:S.lang, err:{}, tried:false};
  renderView(); window.scrollTo(0,0);
};
ACT['pr-del'] = function(el){
  if(!can('del')){ toast(t('na.delete'), true); return; }
  var l = listing(el.getAttribute('data-id')); if(!l) return;
  confirmBox({title:t('delete'), text:t('pr.deleteQ',{name:fullName(l)}), ok:t('delete'), danger:true}, function(){
    S.db.inquiries.forEach(function(q){ if(q.property===l.id) q.propertyName = fullName(l, q.lang==='ar'?'ar':'en'); });
    S.db.listings = S.db.listings.filter(function(x){ return x.id!==l.id; });
    sortedListings().forEach(function(x, k){ x.order = k; });
    commit('properties', 'a.pr.deleted', {name:{en:fullName(l,'en'), ar:fullName(l,'ar')}});
    renderView();
    toast(t('pr.deleted',{name:fullName(l)}));
  });
};


/* ----- listing editor ----- */
function blankListing(){
  return {id:'', types:[], loc:'lusail', excl:false, beds:null, units:null, amen:[], name:{en:'',ar:''}, sub:{en:'',ar:''}, area:{en:'',ar:''}, unitLabel:{en:'',ar:''}, size:{en:'',ar:''}, desc:{en:'',ar:''}, feats:[{i:'bldg',en:'',ar:''}], gallery:[], purposes:['rent'], price:{}, priceNote:{en:'',ar:''}, status:'published'};
}
function normDraft(l){
  ['sub','unitLabel','size','priceNote'].forEach(function(k){ if(!l[k]) l[k] = {en:'', ar:''}; });
  if(!l.price) l.price = {};
  if(!l.feats) l.feats = [];
  if(!l.amen) l.amen = [];
  if(!l.gallery) l.gallery = l.img ? [l.img] : [];
  return l;
}
function startEdit(id){
  var l = id ? listing(id) : null;
  if(id && !l) return;
  S.post = null;
  S.edit = {mode:l?'edit':'new', id:l?l.id:null, draft:normDraft(l ? clone(l) : blankListing()), dirty:false, plang:S.lang, err:{}, tried:false};
  if(S.route!=='properties'){ S.route='properties'; IGNORE_HASH = true; location.hash = 'properties'; }
  closeDrawer(true);
  renderView(); refreshChrome(); window.scrollTo(0,0);
}
ACT['pr-new'] = function(){ startEdit(null); };
ACT['edit-listing'] = function(el, e){ if(e) e.preventDefault(); var id = el.getAttribute('data-id'); if(editing() && (!S.edit || S.edit.id!==id)){ confirmLeave(function(){ startEdit(id); }); return; } startEdit(id); };
function slugify(s){ return String(s||'').toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g,'').replace(/&/g,' and ').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,48); }
function validateListing(d){
  var e = {};
  if(!d.name.en.trim() || !d.name.ar.trim()) e.name = 1;
  if(!d.area.en.trim() || !d.area.ar.trim()) e.area = 1;
  if(!d.types.length) e.type = 1;
  if(!d.purposes.length) e.purpose = 1;
  d.purposes.forEach(function(p){ if(!(d.price[p] > 0)) e.price = 1; });
  if(!d.desc.en.trim() || !d.desc.ar.trim()) e.desc = 1;
  if(d.feats.some(function(f){ return (f.en.trim() && !f.ar.trim()) || (!f.en.trim() && f.ar.trim()); })) e.feats = 1;
  if(!d.gallery.length) e.photo = 1;
  if(S.edit.mode==='new'){ var id = d.id || slugify(d.name.en); if(!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id) || listing(id)) e.id = 1; }
  return e;
}
function checklistHTML(d){
  var e = validateListing(d);
  var items = [['name','ed.v.name'],['area','ed.v.area'],['type','ed.v.type'],['purpose','ed.v.purpose'],['price','ed.v.price'],['desc','ed.v.desc'],['feats','ed.v.feats'],['photo','ed.v.photo']];
  if(S.edit.mode==='new') items.push(['id','ed.v.id']);
  return '<ul class="checklist">'+items.map(function(it){ var bad = e[it[0]]; return '<li>'+ic(bad?'i-x-circle':'i-check-circle', bad?'no':'ok')+'<span>'+tx(it[1])+'</span></li>'; }).join('')+'</ul>';
}
function biInput(path, val, opts){
  opts = opts || {};
  var tag = opts.area ? 'textarea' : 'input';
  function one(l){
    var id = 'f-'+path.replace(/\./g,'-')+'-'+l;
    var attrs = 'class="'+(opts.area?'textarea':'input')+'" id="'+id+'" data-in="ed" data-k="'+path+'.'+l+'" lang="'+l+'" dir="'+(l==='ar'?'rtl':'ltr')+'"'+(opts.max?' maxlength="'+opts.max+'"':'')+(opts.ph&&opts.ph[l]?' placeholder="'+esc(opts.ph[l])+'"':'')+(opts.bad?' aria-invalid="true"':'')+(opts.rows?' rows="'+opts.rows+'"':'')+' aria-label="'+esc((opts.label||'')+' · '+t('lang.'+l))+'"';
    return '<div class="bi__in" data-l="'+l+'">'+(tag==='textarea' ? '<textarea '+attrs+'>'+esc(val[l]||'')+'</textarea>' : '<input '+attrs+' value="'+esc(val[l]||'')+'">')+'<span class="bi__tag">'+tx('tag.'+l)+'</span></div>';
  }
  return '<div class="bi">'+BI_ORDER.map(one).join('')+'</div>';
}
function editorHTML(){
  var E = S.edit, d = E.draft, err = E.tried ? validateListing(d) : {};
  var title = E.mode==='new' ? t('ed.new') : t('ed.edit');
  var nameNow = d.name[S.lang] || d.name.en || d.name.ar || title;
  var head = '<header class="phead"><div><button class="more-link" type="button" data-act="ed-back">'+ic('i-arrow','ic-back')+tx('ed.backList')+'</button><h1 class="ptitle">'+esc(nameNow)+'</h1><p class="psub">'+(E.mode==='edit' ? esc(title)+' · <span class="slug" style="display:inline-flex"><code>#property-'+esc(d.id)+'</code></span>' : tx('ed.newHint'))+'</p></div></header>';

  var basics = '<section class="card"><div class="card__b esec"><div class="esec__h"><div><h2>'+tx('ed.s.basics')+'</h2><p>'+tx('ed.s.basicsHint')+'</p></div></div>'
    + '<div class="field"><span class="flabel">'+tx('ed.name')+'</span>'+biInput('name', d.name, {max:90, bad:err.name, label:t('ed.name'), ph:{en:'e.g. Lusail Marina Residences', ar:'مثال: مساكن مارينا لوسيل'}})+'</div>'
    + '<div class="field"><span class="flabel">'+tx('ed.sub')+' <small>('+tx('optional')+')</small></span>'+biInput('sub', d.sub, {max:60, label:t('ed.sub'), ph:{en:'e.g. Tower B', ar:'مثال: البرج ب'}})+'</div>'
    + '<div class="field"><span class="flabel">'+tx('ed.area')+'</span>'+biInput('area', d.area, {max:70, bad:err.area, label:t('ed.area'), ph:{en:'e.g. Marina District, Lusail', ar:'مثال: حي المارينا، لوسيل'}})+'</div>'
    + '<div class="form-grid"><div class="field"><label for="edLoc">'+tx('ed.loc')+'</label>'+selectHTML('edLoc', listOpts('loc', d.loc), d.loc, 'data-ch="ed-loc"')+'</div></div>'
    + '<fieldset class="field"><legend>'+tx('ed.types')+'</legend><div class="chips">'+withPicked(LKEYS('ptype'), d.types).map(function(k){ return '<label class="chip"><input type="checkbox" data-ch="ed-arr" data-k="types" value="'+esc(k)+'"'+(d.types.indexOf(k)>-1?' checked':'')+'><span>'+ic(PTYPE_IC[k]||'i-bldg')+esc(LBL('ptype', k))+'</span></label>'; }).join('')+'</div>'+(err.type?'<p class="err">'+tx('ed.v.type')+'</p>':'')+'</fieldset>'
    + '</div></section>';

  var priceRows = '';
  if(d.purposes.indexOf('rent')>-1) priceRows += '<div class="field"><label for="edRent">'+tx('ed.rentPrice')+'</label><div class="qar" data-cur="'+(S.lang==='ar'?'ر.ق':'QAR')+'"><input class="input tnum ltr" id="edRent" inputmode="numeric" data-in="ed-price" data-p="rent" value="'+(d.price.rent||'')+'"'+(err.price&&!(d.price.rent>0)?' aria-invalid="true"':'')+'></div><span class="hint">'+tx('p.perMonth')+'</span></div>';
  if(d.purposes.indexOf('buy')>-1) priceRows += '<div class="field"><label for="edBuy">'+tx('ed.salePrice')+'</label><div class="qar" data-cur="'+(S.lang==='ar'?'ر.ق':'QAR')+'"><input class="input tnum ltr" id="edBuy" inputmode="numeric" data-in="ed-price" data-p="buy" value="'+(d.price.buy||'')+'"'+(err.price&&!(d.price.buy>0)?' aria-invalid="true"':'')+'></div></div>';
  var prices = '<section class="card"><div class="card__b esec"><div class="esec__h"><div><h2>'+tx('ed.s.price')+'</h2><p>'+tx('ed.s.priceHint')+'</p></div></div>'
    + '<div class="chips">'+['rent','buy'].map(function(p){ return '<label class="chip"><input type="checkbox" data-ch="ed-arr" data-k="purposes" value="'+p+'"'+(d.purposes.indexOf(p)>-1?' checked':'')+'><span>'+ic(p==='rent'?'i-key':'i-tag')+tx('p.'+p)+'</span></label>'; }).join('')+'</div>'+(err.purpose?'<p class="err">'+tx('ed.v.purpose')+'</p>':'')
    + (priceRows ? '<div class="form-grid">'+priceRows+'</div>' : '')
    + '<div class="field"><span class="flabel">'+tx('ed.priceNote')+' <small>('+tx('optional')+')</small></span>'+biInput('priceNote', d.priceNote, {max:60, label:t('ed.priceNote'), ph:{en:'e.g. per standard 50 sqm unit', ar:'مثال: للوحدة القياسية 50 م²'}})+'</div>'
    + '<label class="toggle"><input type="checkbox" id="edExcl" data-ch="ed-excl"'+(d.excl?' checked':'')+'><span class="toggle__ui" aria-hidden="true"></span><span><b style="font-weight:600">'+tx('ed.excl')+'</b><br><span class="hint">'+tx('ed.exclHint')+'</span></span></label>'
    + '</div></section>';

  var bedOpts = [['', t('ed.bedsNone')]].concat([1,2,3,4,5,6,7,8].map(function(n){ return [String(n), String(n)]; }));
  var details = '<section class="card"><div class="card__b esec"><div class="esec__h"><div><h2>'+tx('ed.s.details')+'</h2></div></div>'
    + '<div class="form-grid"><div class="field"><span class="flabel">'+tx('ed.beds')+'</span><div class="bi">'
    +   '<div>'+selectHTML('edBedsFrom', bedOpts, d.beds?d.beds[0]:'', 'data-ch="ed-beds" data-i="0" aria-label="'+esc(t('ed.beds')+' · '+t('ed.bedsFrom'))+'"')+'</div>'
    +   '<div>'+selectHTML('edBedsTo', bedOpts, d.beds?d.beds[1]:'', 'data-ch="ed-beds" data-i="1" aria-label="'+esc(t('ed.beds')+' · '+t('ed.bedsTo'))+'"')+'</div></div></div>'
    +   '<div class="field"><label for="edUnits">'+tx('ed.units')+' <small>('+tx('optional')+')</small></label><input class="input tnum ltr" id="edUnits" inputmode="numeric" data-in="ed-units" value="'+(d.units||'')+'"></div></div>'
    + '<div class="field"><span class="flabel">'+tx('ed.unitLabel')+' <small>('+tx('optional')+')</small></span>'+biInput('unitLabel', d.unitLabel, {max:40, label:t('ed.unitLabel'), ph:{en:'e.g. 120 apartments', ar:'مثال: 120 شقة'}})+'</div>'
    + '<div class="field"><span class="flabel">'+tx('ed.size')+' <small>('+tx('optional')+')</small></span>'+biInput('size', d.size, {max:40, label:t('ed.size'), ph:{en:'e.g. From 85 sqm', ar:'مثال: من 85 م²'}})+'</div>'
    + '</div></section>';

  var desc = '<section class="card"><div class="card__b esec"><div class="esec__h"><div><h2>'+tx('ed.s.desc')+'</h2><p>'+tx('ed.descHint')+'</p></div></div>'+biInput('desc', d.desc, {area:true, rows:6, max:1400, bad:err.desc, label:t('ed.s.desc')})+'</div></section>';

  var icOpts = Object.keys(FEAT_IC).map(function(k){ return [k, t('fi.'+k)]; });
  var feats = '<section class="card"><div class="card__b esec"><div class="esec__h"><div><h2>'+tx('ed.s.feats')+'</h2><p>'+tx('ed.featsHint')+'</p></div><button class="btn btn--line btn--sm" type="button" data-act="ed-feat-add">'+ic('i-plus')+tx('ed.addFeat')+'</button></div>'
    + '<div class="feat-list">'+d.feats.map(function(f, i){
        var badRow = err.feats && ((f.en.trim() && !f.ar.trim()) || (!f.en.trim() && f.ar.trim()));
        var nm = t('ed.feat',{n:i+1});
        return '<div class="feat-row'+(badRow?' is-bad':'')+'"><div class="feat-row__top"><span class="feat-row__n" aria-hidden="true">'+(i+1)+'</span><div class="feat-ic">'+ic(FEAT_IC[f.i]||'i-check')+selectHTML('edFi'+i, icOpts, f.i, 'data-ch="ed-fi" data-i="'+i+'" aria-label="'+esc(nm+' · '+t('ed.featIcon'))+'"')+'</div>'
          + '<div class="row-acts"><button class="icon-btn icon-btn--sm icon-btn--plain" type="button" data-act="ed-feat-move" data-i="'+i+'" data-d="-1" aria-label="'+esc(t('pr.moveUp')+': '+nm)+'" title="'+esc(t('pr.moveUp'))+'"'+(i===0?' disabled':'')+'>'+ic('i-chevu')+'</button><button class="icon-btn icon-btn--sm icon-btn--plain" type="button" data-act="ed-feat-move" data-i="'+i+'" data-d="1" aria-label="'+esc(t('pr.moveDown')+': '+nm)+'" title="'+esc(t('pr.moveDown'))+'"'+(i===d.feats.length-1?' disabled':'')+'>'+ic('i-chevd')+'</button><button class="icon-btn icon-btn--sm icon-btn--plain icon-btn--danger" type="button" data-act="ed-feat-del" data-i="'+i+'" aria-label="'+esc(t('removeQ')+': '+nm)+'" title="'+esc(t('removeQ'))+'">'+ic('i-trash')+'</button></div></div>'
          + '<div class="bi">'+BI_ORDER.map(function(l){ return l==='en' ? '<div class="bi__in" data-l="en"><textarea class="textarea textarea--sm autogrow" data-in="ed" data-k="feats.'+i+'.en" lang="en" dir="ltr" rows="2" maxlength="140" placeholder="e.g. Private garden and covered parking" aria-label="'+esc(nm+' · '+t('lang.en'))+'"'+(badRow&&!f.en.trim()?' aria-invalid="true"':'')+'>'+esc(f.en)+'</textarea><span class="bi__tag">'+tx('tag.en')+'</span></div>' : '<div class="bi__in" data-l="ar"><textarea class="textarea textarea--sm autogrow" data-in="ed" data-k="feats.'+i+'.ar" lang="ar" dir="rtl" rows="2" maxlength="140" placeholder="مثال: حديقة خاصة ومواقف مظللة" aria-label="'+esc(nm+' · '+t('lang.ar'))+'"'+(badRow&&!f.ar.trim()?' aria-invalid="true"':'')+'>'+esc(f.ar)+'</textarea><span class="bi__tag">'+tx('tag.ar')+'</span></div>'; }).join('')+'</div></div>';
      }).join('')+'</div>'
    + (err.feats ? '<p class="err">'+tx('ed.v.feats')+'</p>' : '')
    + '</div></section>';

  var amen = '<section class="card"><div class="card__b esec"><div class="esec__h"><div><h2>'+tx('ed.s.amen')+'</h2><p>'+tx('ed.amenHint')+'</p></div></div><div class="atiles">'
    + withPicked(LKEYS('amen'), d.amen).map(function(k){ return '<label class="atile"><input type="checkbox" data-ch="ed-arr" data-k="amen" value="'+esc(k)+'"'+(d.amen.indexOf(k)>-1?' checked':'')+'><span class="atile__box"><span class="atile__ic">'+ic(AMEN_IC[k]||'i-check')+'</span><span class="atile__t">'+esc(LBL('amen', k))+'</span><span class="atile__ck">'+ic('i-check')+'</span></span></label>'; }).join('')
    + '</div></div></section>';

  var photos = '<section class="card"><div class="card__b esec"><div class="esec__h"><div><h2>'+tx('ed.s.photos')+'</h2><p>'+tx('ed.photosHint')+'</p></div></div><div class="photos">'
    + d.gallery.map(function(k, i){ return '<figure class="ph"><img src="'+photoSrc(k)+'" alt="'+esc(photoLabel(k))+'">'+(i===0?'<span class="ph__cover">'+tx('ed.cover')+'</span>':'')+'<span class="ph__n">'+(i+1)+'</span><span class="ph__acts">'
      + '<button type="button" data-act="ed-ph-move" data-i="'+i+'" data-d="-1" aria-label="'+esc(t('ed.moveEarlier'))+'" title="'+esc(t('ed.moveEarlier'))+'"'+(i===0?' disabled':'')+'>'+ic('i-chevl','ic-dir')+'</button>'
      + (i>0?'<button type="button" data-act="ed-ph-cover" data-i="'+i+'" aria-label="'+esc(t('ed.makeCover'))+'" title="'+esc(t('ed.makeCover'))+'">'+ic('i-star')+'</button>':'')
      + '<button type="button" data-act="ed-ph-move" data-i="'+i+'" data-d="1" aria-label="'+esc(t('ed.moveLater'))+'" title="'+esc(t('ed.moveLater'))+'"'+(i===d.gallery.length-1?' disabled':'')+'>'+ic('i-chev','ic-dir')+'</button>'
      + '<button type="button" data-act="ed-ph-del" data-i="'+i+'" aria-label="'+esc(t('removeQ'))+'" title="'+esc(t('removeQ'))+'">'+ic('i-trash')+'</button></span></figure>'; }).join('')
    + '<button class="ph ph--add" type="button" data-act="ed-lib">'+ic('i-plus')+tx('ed.addPhotos')+'</button></div>'+(err.photo?'<p class="err">'+tx('ed.v.photo')+'</p>':'')+'</div></section>';

  var autoId = d.id || slugify(d.name.en);
  var publish = '<section class="card"><div class="card__b esec"><div class="esec__h"><div><h2>'+tx('ed.s.publish')+'</h2></div></div>'
    + '<label class="toggle"><input type="checkbox" id="edVis" data-ch="ed-vis"'+(d.status!=='hidden'?' checked':'')+'><span class="toggle__ui" aria-hidden="true"></span><span><b style="font-weight:600">'+tx('ed.visible')+'</b><br><span class="hint">'+tx('ed.visibleHint')+'</span></span></label>'
    + (E.mode==='new'
      ? '<div class="field"><label for="edId">'+tx('ed.id')+'</label><input class="input ltr" id="edId" data-in="ed-id" maxlength="48" value="'+esc(d.id)+'" placeholder="'+esc(autoId||'e.g. lusail-marina-residences')+'"'+(err.id?' aria-invalid="true"':'')+' spellcheck="false"><span class="hint">'+tx('ed.idHint')+'</span><span class="slug">'+tx('ed.link')+': <code id="edLink">tam.com.qa/#property-'+esc(autoId||'…')+'</code></span></div>'
      : '<p class="slug">'+tx('ed.link')+': <code>tam.com.qa/#property-'+esc(d.id)+'</code>'+copyBtn('https://tam.com.qa/#property-'+d.id)+'</p>')
    + '</div></section>';

  var side = '<aside class="ed__side"><section class="site-frame" aria-label="'+esc(t('ed.preview'))+'"><div class="site-frame__bar"><span>'+tx('ed.preview')+'</span><div class="seg" role="group"><button type="button" data-act="ed-plang" data-l="en" aria-pressed="'+(E.plang==='en')+'">'+tx('lang.en')+'</button><button type="button" data-act="ed-plang" data-l="ar" aria-pressed="'+(E.plang==='ar')+'">'+tx('lang.ar')+'</button></div></div><div id="edPreview">'+siteCardHTML(d, E.plang)+'</div></section>'
    + '<section class="card"><div class="card__b"><h2 class="caps" style="margin-bottom:12px">'+tx('ed.checks')+'</h2><div id="edChecks">'+checklistHTML(d)+'</div></div></section></aside>';

  var savebar = '<div class="savebar"><p id="edState">'+(E.dirty?'<span class="late">'+tx('ed.unsaved')+'</span>':tx('ed.clean'))+'</p><div class="acts"><button class="btn btn--line btn--sm" type="button" data-act="ed-back">'+tx('cancel')+'</button><button class="btn btn--solid btn--sm" type="button" data-act="ed-save">'+ic('i-check')+tx('ed.saveProp')+'</button></div></div>';

  return '<div class="view">'+head+'<div class="ed"><div class="ed__main">'+basics+prices+details+desc+feats+amen+photos+publish+savebar+'</div>'+side+'</div></div>';
}
function edTouch(full){
  var E = S.edit; if(!E) return;
  E.dirty = true;
  if(full){ var y = window.scrollY; renderView(); window.scrollTo(0, y); return; }
  var p = $('#edPreview'); if(p) p.innerHTML = siteCardHTML(E.draft, E.plang);
  var c = $('#edChecks'); if(c) c.innerHTML = checklistHTML(E.draft);
  var st = $('#edState'); if(st) st.innerHTML = '<span class="late">'+tx('ed.unsaved')+'</span>';
  var lk = $('#edLink'); if(lk) lk.textContent = 'tam.com.qa/#property-'+(E.draft.id || slugify(E.draft.name.en) || '…');
  var tt = $('.ed').parentNode.querySelector('.ptitle'); if(tt) tt.textContent = E.draft.name[S.lang] || E.draft.name.en || E.draft.name.ar || t(E.mode==='new'?'ed.new':'ed.edit');
}
IN['ed'] = function(el){
  var d = S.edit && S.edit.draft; if(!d) return;
  var path = el.getAttribute('data-k').split('.'), o = d;
  for(var i=0;i<path.length-1;i++){ var k = /^\d+$/.test(path[i]) ? +path[i] : path[i]; o = o[k]; }
  o[path[path.length-1]] = el.value;
  if(el.getAttribute('aria-invalid')) el.removeAttribute('aria-invalid');
  edTouch(false);
};
IN['ed-price'] = function(el){
  var d = S.edit.draft, v = parseInt(digits(el.value), 10);
  if(el.value !== (isNaN(v) ? '' : String(v))) el.value = isNaN(v) ? '' : String(v);
  if(isNaN(v)) delete d.price[el.getAttribute('data-p')]; else d.price[el.getAttribute('data-p')] = v;
  el.removeAttribute('aria-invalid');
  edTouch(false);
};
IN['ed-units'] = function(el){ var v = parseInt(digits(el.value), 10); el.value = isNaN(v) ? '' : String(v); S.edit.draft.units = isNaN(v) ? null : v; edTouch(false); };
IN['ed-id'] = function(el){ var v = el.value.toLowerCase().replace(/[^a-z0-9-]/g,'-').replace(/--+/g,'-'); if(v!==el.value) el.value = v; S.edit.draft.id = v; el.removeAttribute('aria-invalid'); edTouch(false); };
CH['ed-loc'] = function(el){ S.edit.draft.loc = el.value; edTouch(false); };
CH['ed-excl'] = function(el){ S.edit.draft.excl = el.checked; edTouch(false); };
CH['ed-vis'] = function(el){ S.edit.draft.status = el.checked ? 'published' : 'hidden'; edTouch(false); };
CH['ed-arr'] = function(el){
  var d = S.edit.draft, k = el.getAttribute('data-k'), v = el.value, arr = d[k];
  var i = arr.indexOf(v);
  if(el.checked && i<0) arr.push(v); else if(!el.checked && i>-1) arr.splice(i,1);
  var order = LKEYS(k==='types' ? 'ptype' : 'amen', true);
  if(k==='types') d.types.sort(function(a,b){ return order.indexOf(a)-order.indexOf(b); });
  if(k==='purposes'){ d.purposes.sort(function(a,b){ return a==='rent' ? -1 : 1; }); edTouch(true); return; }
  if(k==='amen') d.amen.sort(function(a,b){ return order.indexOf(a)-order.indexOf(b); });
  edTouch(false);
};
CH['ed-beds'] = function(){
  var a = $('#edBedsFrom').value, b = $('#edBedsTo').value, d = S.edit.draft;
  if(!a && !b) d.beds = null;
  else { var x = +(a||b), y = +(b||a); if(y < x){ var z=x; x=y; y=z; } d.beds = [x, y]; }
  edTouch(true);
};
CH['ed-fi'] = function(el){ S.edit.draft.feats[+el.getAttribute('data-i')].i = el.value; edTouch(true); };
ACT['ed-feat-add'] = function(){ S.edit.draft.feats.push({i:'bldg', en:'', ar:''}); edTouch(true); var ins = $$('[data-k^="feats."][data-k$=".en"]'); if(ins.length) ins[ins.length-1].focus(); };
function featFocus(i){ var el = $('#edFi'+i); if(el) el.focus(); }
ACT['ed-feat-del'] = function(el){ var i = +el.getAttribute('data-i'); S.edit.draft.feats.splice(i, 1); edTouch(true); featFocus(Math.min(i, S.edit.draft.feats.length-1)); };
ACT['ed-feat-move'] = function(el){
  var a = S.edit.draft.feats, i = +el.getAttribute('data-i'), dd = +el.getAttribute('data-d'), j = i + dd; if(j<0||j>=a.length) return;
  var x=a[i]; a[i]=a[j]; a[j]=x; edTouch(true);
  var b = $('[data-act="ed-feat-move"][data-i="'+j+'"][data-d="'+dd+'"]'); if(b && !b.disabled) b.focus(); else featFocus(j);
};
ACT['ed-ph-move'] = function(el){ var a = S.edit.draft.gallery, i = +el.getAttribute('data-i'), j = i + (+el.getAttribute('data-d')); if(j<0||j>=a.length) return; var x=a[i]; a[i]=a[j]; a[j]=x; edTouch(true); };
ACT['ed-ph-cover'] = function(el){ var a = S.edit.draft.gallery, i = +el.getAttribute('data-i'); var x = a.splice(i,1)[0]; a.unshift(x); edTouch(true); };
ACT['ed-ph-del'] = function(el){ S.edit.draft.gallery.splice(+el.getAttribute('data-i'), 1); edTouch(true); };
ACT['ed-plang'] = function(el){ S.edit.plang = el.getAttribute('data-l'); $$('[data-act="ed-plang"]').forEach(function(b){ b.setAttribute('aria-pressed', String(b===el)); }); var p = $('#edPreview'); if(p) p.innerHTML = siteCardHTML(S.edit.draft, S.edit.plang); };
ACT['ed-back'] = function(){
  if(S.edit && S.edit.dirty){ confirmLeave(function(){ S.edit = null; renderView(); window.scrollTo(0,0); }); return; }
  S.edit = null; renderView(); window.scrollTo(0,0);
};
ACT['ed-save'] = function(){
  var E = S.edit; if(!E) return;
  var d = E.draft;
  ['name','sub','area','unitLabel','size','desc','priceNote'].forEach(function(k){ d[k] = {en:(d[k].en||'').trim(), ar:(d[k].ar||'').trim()}; });
  d.feats = d.feats.map(function(f){ return {i:f.i, en:f.en.replace(/\s+/g,' ').trim(), ar:f.ar.replace(/\s+/g,' ').trim()}; }).filter(function(f){ return f.en || f.ar; });
  E.tried = true;
  var err = validateListing(d);
  if(Object.keys(err).length){
    if(!d.feats.length) d.feats.push({i:'bldg', en:'', ar:''});
    renderView(); toast(t('ed.fixFirst'), true);
    var first = $('#view [aria-invalid="true"], #view .err'); if(first) first.scrollIntoView({behavior:'smooth', block:'center'});
    return;
  }
  var now = new Date().toISOString();
  d.updatedAt = now; d.updatedBy = S.me.id; d.img = d.gallery[0];
  Object.keys(d.price).forEach(function(p){ if(d.purposes.indexOf(p)<0) delete d.price[p]; });
  if(E.mode==='new'){
    d.id = d.id || slugify(d.name.en);
    d.order = S.db.listings.length;
    S.db.listings.push(d);
    log('properties', 'a.pr.created', {name:{en:fullName(d,'en'), ar:fullName(d,'ar')}});
  } else {
    var i = S.db.listings.findIndex(function(x){ return x.id===E.id; });
    d.order = S.db.listings[i].order;
    S.db.listings[i] = d;
    log('properties', 'a.pr.edited', {name:{en:fullName(d,'en'), ar:fullName(d,'ar')}});
  }
  S.edit = null;
  commit();
  renderView(); window.scrollTo(0,0);
  toast(t('ed.savedProp',{name:fullName(d)}));
};

ACT['ed-lib'] = function(){
  var d = S.edit.draft;
  openLibrary({exclude:d.gallery.slice(), onPick:function(picks){ picks.forEach(function(k){ if(d.gallery.indexOf(k)<0) d.gallery.push(k); }); if(picks.length) edTouch(true); }});
};
