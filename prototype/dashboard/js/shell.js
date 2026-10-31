/* TAM Real Estate Admin - App shell (side menu, top bar, search), drawer, shared page pieces, view rendering and the global click/keyboard listeners. */
"use strict";
/* ================= shell ================= */
function railNavHTML(){
  var nNew = S.db.inquiries.filter(function(q){ return q.status==='new'; }).length, nChat = chatsWaiting().length;
  function item(r, icon, badge, badgeKey){
    var on = S.route===r;
    return '<a class="rail__item'+(on?' is-on':'')+'" href="#'+r+'" data-act="nav" data-route="'+r+'"'+(on?' aria-current="page"':'')+'>'+ic(icon)+'<span>'+tx(NAVKEY[r])+'</span>'+(badge?'<span class="nb" aria-label="'+esc(pl(badgeKey, badge))+'">'+badge+'</span>':'')+'</a>';
  }
  function sec(k){ return '<p class="rail__sec">'+tx(k)+'</p>'; }
  return item('overview','i-grid')
    + sec('nav.secWebsite') + item('inquiries','i-chat', nNew, 'inquiry') + item('chat','i-chats', nChat, 'chat') + item('clients','i-users')
    + sec('nav.secContent') + item('properties','i-bldg') + item('about-group','i-info') + item('group-companies','i-layers') + item('fields-of-work','i-design')
    +   item('articles','i-doc') + item('partners','i-handshake') + item('photos-videos','i-cam') + item('company-profiles','i-file')
    + sec('nav.secLibrary') + item('saved-gallery','i-image') + (can('lists') ? item('dropdown-lists','i-list') : '')
    + sec('nav.secAdmin') + item('contact-hours','i-clock') + item('link-control','i-link') + (can('settings') ? item('general-settings','i-sliders') : '')
    +   (can('team') ? item('users','i-shield') : '') + (can('log') ? item('activity','i-history') : '');
}
function railFootHTML(){
  var me = S.me;
  return '<div class="rail__me">'+avatar(aName(me), 'sm', me.id)+'<span><b>'+bidi(aName(me))+'</b><small>'+tx('role.'+me.role)+'</small></span>'
    + '<a class="icon-btn icon-btn--sm" href="#my-account" data-act="nav" data-route="my-account" aria-label="'+esc(t('nav.account'))+'" title="'+esc(t('nav.account'))+'">'+ic('i-user')+'</a>'
    + '<button class="icon-btn icon-btn--sm" type="button" data-act="signout" aria-label="'+esc(t('nav.signout'))+'" title="'+esc(t('nav.signout'))+'">'+ic('i-logout','ic-dir')+'</button></div>'
    + '<a class="rail__made" href="https://sayndtech.com" target="_blank" rel="noopener"><span>'+tx('lg.made')+'</span><img src="'+ASSET.saynd+'" alt="sayndtech" width="560" height="194"></a>';
}
/* the long search hint doesn't fit on phones */
var NARROW = null;
try{ NARROW = window.matchMedia('(max-width:760px)'); }catch(e){}
function searchPh(){ return t(NARROW && NARROW.matches ? 'tb.searchS' : 'tb.search'); }
if(NARROW){ var onNarrow = function(){ var g = $('#gsearch'); if(g) g.placeholder = searchPh(); }; if(NARROW.addEventListener) NARROW.addEventListener('change', onNarrow); else if(NARROW.addListener) NARROW.addListener(onNarrow); }
function renderShell(){
  var app = $('#app');
  app.className = 'app';
  app.innerHTML =
    '<nav class="rail" id="rail" aria-label="'+esc(t('tb.menu'))+'"><div class="rail__brand"><a href="#overview" data-act="nav" data-route="overview" aria-label="'+esc(t('app.name'))+'"><img src="'+ASSET.white+'" alt="'+esc(t('app.name'))+'" width="440" height="252"><span>'+tx('app.dash')+'</span></a><button class="icon-btn rail__close" type="button" data-act="rail-close" aria-label="'+esc(t('tb.closeMenu'))+'">'+ic('i-close')+'</button></div><div class="rail__nav" id="railNav">'+railNavHTML()+'</div><div class="rail__foot" id="railFoot">'+railFootHTML()+'</div></nav>'
    + '<div class="scrim" id="scrim" data-act="scrim"></div>'
    + '<div class="main"><header class="topbar" id="topbar">'
    +   '<button class="icon-btn topbar__burger" type="button" data-act="rail-open" aria-label="'+esc(t('tb.menu'))+'">'+ic('i-menu')+'</button>'
    +   '<a class="topbar__logo" href="#overview" data-act="nav" data-route="overview" aria-label="'+esc(t('app.name'))+'"><img class="logo-l" src="'+ASSET.logo+'" alt="" width="440" height="252"><img class="logo-d" src="'+ASSET.white+'" alt="" width="440" height="252"></a>'
    +   '<div class="tsearch" id="tsearch" role="search">'+ic('i-search')+'<input id="gsearch" type="search" autocomplete="off" spellcheck="false" placeholder="'+esc(searchPh())+'" aria-label="'+esc(t('tb.search'))+'" data-in="gsearch" aria-controls="sres"><div id="sres"></div></div>'
    +   '<div class="topbar__right" id="tbRight"></div>'
    + '</header><main class="content" id="view" tabindex="-1"></main></div>'
    + '<aside class="drawer" id="drawer" role="dialog" aria-modal="true" aria-labelledby="dTitle" tabindex="-1" hidden></aside>';
  renderTbRight();
}
function refreshChrome(){
  if(!S.me) return;
  var n = $('#railNav'); if(n){ var top = n.scrollTop; n.innerHTML = railNavHTML(); n.scrollTop = top; }
  renderTbRight();
}
/* keep the current page visible in a long menu */
function railReveal(){ var n = $('#railNav'), a = n && n.querySelector('.is-on'); if(!a) return; var r = a.getBoundingClientRect(), b = n.getBoundingClientRect(); if(r.top < b.top || r.bottom > b.bottom) n.scrollTop += (r.top - b.top) - b.height/2 + r.height/2; }
function toggleRail(open){
  S.railOpen = !!open;
  var r = $('#rail'), s = $('#scrim'); if(!r) return;
  r.classList.toggle('is-open', S.railOpen);
  if(s) s.classList.toggle('is-on', S.railOpen || !!S.drawer);
  if(S.railOpen){ var c=r.querySelector('.rail__close'); if(c) c.focus(); }
}
ACT['rail-open'] = function(){ toggleRail(true); };
ACT['rail-close'] = function(){ toggleRail(false); };
ACT['scrim'] = function(){ if(S.railOpen) toggleRail(false); else closeDrawer(); };

/* top bar right side */
function notifItems(){
  var items = [];
  S.db.inquiries.forEach(function(q){ items.push({type:'inq', at:q.sentAt, id:q.id}); });
  S.db.clients.forEach(function(c){ items.push({type:'client', at:c.createdAt, id:c.id}); });
  S.db.downloads.forEach(function(d){ items.push({type:'dl', at:d.at, id:d.id}); });
  S.db.chats.forEach(function(c){ var m = chatLastFrom(c, 'v'); if(m) items.push({type:'chat', at:m.at, id:c.id}); });
  items.sort(function(a,b){ return b.at < a.at ? -1 : 1; });
  var since = new Date(S.me.seenAt||0).getTime();
  items = items.slice(0, 14);
  items.forEach(function(i){ i.unread = new Date(i.at).getTime() > since; });
  return items;
}
function renderTbRight(){
  var r = $('#tbRight'); if(!r || !S.me) return;
  var items = notifItems(), unread = items.filter(function(i){ return i.unread; }).length;
  var h = '<span class="sample-pill" title="'+esc(t('tb.sampleTip'))+'">'+ic('i-alert')+'<span>'+tx('tb.sample')+'</span></span>'
    + '<a class="icon-btn hide-xs" href="https://tam.com.qa/" target="_blank" rel="noopener" aria-label="'+esc(t('tb.viewSite'))+'" title="'+esc(t('tb.viewSite'))+'">'+ic('i-ext')+'</a>'
    + langSwitchHTML()
    + '<button class="icon-btn hide-xs" type="button" data-act="theme-toggle" aria-label="'+esc(t('tb.theme'))+'" title="'+esc(t('tb.theme'))+'">'+ic(isDark()?'i-sun':'i-moon')+'</button>'
    + '<div class="pop-anchor"><button class="icon-btn" type="button" data-act="pop-notif" aria-label="'+esc(t('tb.notif'))+'" aria-expanded="'+(S.pop==='notif')+'">'+ic('i-bell')+(unread?'<span class="dot-badge">'+unread+'</span>':'')+'</button>'
    + (S.pop==='notif' ? notifHTML(items, unread) : '') + '</div>'
    + '<div class="pop-anchor"><button class="me-btn" type="button" data-act="pop-me" aria-expanded="'+(S.pop==='me')+'" aria-label="'+esc(aName(S.me))+'">'+avatar(aName(S.me), 'sm', S.me.id)+'<b>'+bidi(firstName(aName(S.me)))+'</b></button>'
    + (S.pop==='me' ? meMenuHTML() : '') + '</div>';
  r.innerHTML = h;
}
function notifHTML(items, unread){
  var list = items.map(function(i){
    var title, sub, icon;
    if(i.type==='inq'){ var q=inquiry(i.id); var c=qClient(q); title=tx('n.inq.'+q.kind,{name:H(bidi(c.name))}); sub=qProp(q); icon=q.kind==='viewing'?'i-cal':'i-chat'; }
    else if(i.type==='client'){ var cl=client(i.id); title=tx('n.client',{name:H(bidi(cl.name))}); sub=cl.email; icon='i-user'; }
    else if(i.type==='chat'){ var ch=chat(i.id), lm=chatLastFrom(ch, 'v'); title=tx('n.chat',{name:H(bidi(chatName(ch)))}); sub=lm.text.length>60 ? lm.text.slice(0,58)+'…' : lm.text; icon='i-chats'; }
    else { var d=dlById(i.id); title=tx('n.dl',{name:H(bidi(d.name))}); sub=docShort(d.doc); icon='i-down'; }
    return '<button class="ni'+(i.unread?' is-unread':'')+'" type="button" data-act="notif-open" data-type="'+i.type+'" data-id="'+esc(i.id)+'"><span class="ni__ic">'+ic(icon)+'</span><span><p>'+title+'</p><small>'+esc(sub)+' · '+esc(ago(i.at))+'</small></span></button>';
  }).join('');
  return '<div class="pop notif" role="menu"><div class="pop__head"><b>'+tx('tb.notif')+'</b>'+(unread?'<button class="linkbtn" type="button" data-act="notif-read">'+tx('tb.markRead')+'</button>':'')+'</div><div class="notif__list">'+(list||'<p class="empty">'+tx('tb.noNotif')+'</p>')+'</div></div>';
}
function meMenuHTML(){
  return '<div class="pop" role="menu"><div class="pop__head"><span class="who">'+avatar(aName(S.me), '', S.me.id)+'<span><b>'+bidi(aName(S.me))+'</b><small class="ltr">'+esc(S.me.email)+'</small></span></span></div>'
    + '<div style="padding:0 10px 8px"><span class="role role--'+S.me.role+'">'+tx('role.'+S.me.role)+'</span></div>'
    + '<a class="mi" href="#my-account" data-act="nav" data-route="my-account">'+ic('i-user')+tx('nav.account')+'</a>'
    + '<a class="mi" href="https://tam.com.qa/" target="_blank" rel="noopener">'+ic('i-ext')+tx('tb.viewSite')+'</a>'
    + '<hr><button class="mi danger" type="button" data-act="signout">'+ic('i-logout','ic-dir')+tx('nav.signout')+'</button></div>';
}
ACT['pop-notif'] = function(){ S.pop = S.pop==='notif' ? null : 'notif'; renderTbRight(); };
ACT['pop-me'] = function(){ S.pop = S.pop==='me' ? null : 'me'; renderTbRight(); };
ACT['notif-read'] = function(){ S.me.seenAt = new Date().toISOString(); saveDB(); renderTbRight(); };
ACT['notif-open'] = function(el){
  var type = el.getAttribute('data-type'), id = el.getAttribute('data-id');
  S.pop = null; renderTbRight();
  if(type==='inq') openFrom('inquiries', 'inquiry', id);
  else if(type==='client') openFrom('clients', 'client', id);
  else if(type==='chat') openChat(id);
  else openFrom('company-profiles', 'download', id);
};
function openFrom(route, dtype, id){
  function open(){
    if(S.route!==route){ dropDrafts(); go(route); }
    setTimeout(function(){ openDrawer(dtype, id); }, 60);
  }
  if(S.route!==route && editing()){ confirmLeave(open); return; }   /* never drop unsaved edits silently */
  open();
}

/* global search */
IN['gsearch'] = function(el){ renderSearch(el.value); };
function renderSearch(qs){
  var box = $('#sres'); if(!box) return;
  var q = String(qs||'').trim().toLowerCase();
  if(q.length < 2){ S.sres = null; box.innerHTML=''; return; }
  function has(){ for(var i=0;i<arguments.length;i++){ if(String(arguments[i]||'').toLowerCase().indexOf(q)>-1) return true; } return false; }
  var groups = [];
  var cl = S.db.clients.filter(function(c){ return has(c.name, c.email, c.phone, digits(c.phone)); }).slice(0,5).map(function(c){ return {act:'client', id:c.id, html:avatar(c.name,'sm',c.id)+'<span><b>'+bidi(c.name)+'</b><small class="ltr">'+esc(c.email)+'</small></span>'}; });
  if(cl.length) groups.push(['s.clients', cl]);
  var iq = S.db.inquiries.filter(function(x){ var c=qClient(x); return has(x.ref, c.name, c.email, x.message, qProp(x,'en'), qProp(x,'ar')); }).slice(0,5).map(function(x){ var c=qClient(x); return {act:'inquiry', id:x.id, html:'<span class="ni__ic">'+ic(x.kind==='viewing'?'i-cal':'i-chat')+'</span><span><b>'+esc(x.ref)+' · '+bidi(c.name)+'</b><small>'+esc(qProp(x))+'</small></span>'}; });
  if(iq.length) groups.push(['s.inquiries', iq]);
  var pr = S.db.listings.filter(function(l){ return has(l.name.en, l.name.ar, l.sub&&l.sub.en, l.sub&&l.sub.ar, l.area.en, l.area.ar, l.id); }).slice(0,5).map(function(l){ return {act:'listing', id:l.id, html:'<img class="thumb" src="'+photoSrc(l.gallery[0])+'" alt=""><span><b>'+esc(fullName(l))+'</b><small>'+esc(L(l.area))+'</small></span>'}; });
  if(pr.length) groups.push(['s.properties', pr]);
  var po = S.db.posts.filter(function(p){ return has(p.title.en, p.title.ar); }).slice(0,3).map(function(p){ return {act:'post', id:p.id, html:'<img class="thumb" src="'+photoSrc(p.img)+'" alt=""><span><b>'+esc(L(p.title))+'</b><small>'+esc(LBL('cat', p.cat))+'</small></span>'}; });
  if(po.length) groups.push(['s.articles', po]);
  var chs = S.db.chats.filter(function(c){ return has(chatName(c), c.visitor.email, c.visitor.phone) || c.msgs.some(function(m){ return has(m.text); }); }).slice(0,3).map(function(c){ return {act:'chat', id:c.id, html:avatar(chatName(c),'sm',c.id)+'<span><b>'+bidi(chatName(c))+'</b><small>'+esc(chatPage(c))+' · '+esc(ago(chatLast(c).at))+'</small></span>'}; });
  if(chs.length) groups.push(['s.chats', chs]);
  var dl = S.db.downloads.filter(function(d){ return has(d.name, d.email, d.phone); }).slice(0,3).map(function(d){ return {act:'download', id:d.id, html:avatar(d.name,'sm',d.email)+'<span><b>'+bidi(d.name)+'</b><small>'+esc(docShort(d.doc))+' · '+esc(fDate(d.at))+'</small></span>'}; });
  if(dl.length) groups.push(['s.downloads', dl]);
  S.sres = groups;
  box.innerHTML = '<div class="sres" role="listbox">'+(groups.length ? groups.map(function(g){ return '<h4>'+tx(g[0])+'</h4>'+g[1].map(function(r){ return '<button type="button" role="option" data-act="sres-open" data-kind="'+r.act+'" data-id="'+esc(r.id)+'">'+r.html+'</button>'; }).join(''); }).join('') : '<p class="none">'+tx('s.none',{q:qs.trim()})+'</p>')+'</div>';
}
ACT['sres-open'] = function(el){
  var k = el.getAttribute('data-kind'), id = el.getAttribute('data-id');
  var inp = $('#gsearch'); if(inp){ inp.value=''; inp.blur(); }
  closeSearch();
  if(k==='client') openFrom('clients','client',id);
  else if(k==='inquiry') openFrom('inquiries','inquiry',id);
  else if(k==='download') openFrom('company-profiles','download',id);
  else if(k==='chat') openChat(id);
  else if(k==='listing'){ if(editing() && !(S.edit && S.edit.id===id)){ confirmLeave(function(){ startEdit(id); }); return; } startEdit(id); }
  else if(k==='post'){ if(editing() && !(S.post && S.post.id===id)){ confirmLeave(function(){ startPost(id); }); return; } startPost(id); }
};
document.addEventListener('keydown', function(e){
  if(e.target && e.target.id==='gsearch'){
    var opts = $$('#sres [role=option]'); if(!opts.length) return;
    var i = opts.indexOf(document.querySelector('#sres .is-act'));
    if(e.key==='ArrowDown'||e.key==='ArrowUp'){ e.preventDefault(); if(i>-1) opts[i].classList.remove('is-act'); i = e.key==='ArrowDown' ? (i+1)%opts.length : (i<=0?opts.length-1:i-1); opts[i].classList.add('is-act'); opts[i].scrollIntoView({block:'nearest'}); }
    else if(e.key==='Enter'){ e.preventDefault(); (i>-1?opts[i]:opts[0]).click(); }
  }
});

/* ================= drawer ================= */
function openDrawer(type, id, sub){
  closePop(); closeSearch();
  S.drawer = {type:type, id:id, sub:sub||null};
  var d = $('#drawer'); if(!d) return;
  renderDrawer();
  d.hidden = false;
  requestAnimationFrame(function(){ requestAnimationFrame(function(){ d.classList.add('is-on'); $('#scrim').classList.add('is-on'); var f=d.querySelector('[data-act="drawer-close"]'); if(f) f.focus({preventScroll:true}); }); });
  markRows();
}
function closeDrawer(instant){
  if(!S.drawer) return;
  S.drawer = null;
  var d = $('#drawer'); if(!d) return;
  d.classList.remove('is-on');
  var s = $('#scrim'); if(s && !S.railOpen) s.classList.remove('is-on');
  if(instant){ d.hidden = true; d.innerHTML=''; }
  else setTimeout(function(){ if(!S.drawer){ d.hidden = true; d.innerHTML=''; } }, 450);
  markRows();
}
function renderDrawer(){
  if(!S.drawer) return;
  var fn = DRAWERS[S.drawer.type], d = $('#drawer');
  if(!fn || !d){ closeDrawer(true); return; }
  var scroll = d.querySelector('.drawer__b'); var top = scroll ? scroll.scrollTop : 0;
  var html = fn(S.drawer);
  if(html==null){ closeDrawer(true); return; }
  d.innerHTML = html;
  var nb = d.querySelector('.drawer__b'); if(nb) nb.scrollTop = top;
}
function drawerShell(title, meta, body, foot){
  return '<div class="drawer__h"><div><h2 class="drawer__t" id="dTitle">'+title+'</h2>'+(meta?'<div class="drawer__meta">'+meta+'</div>':'')+'</div><button class="icon-btn" type="button" data-act="drawer-close" aria-label="'+esc(t('close'))+'">'+ic('i-close')+'</button></div><div class="drawer__b">'+body+'</div>'+(foot?'<div class="drawer__f">'+foot+'</div>':'');
}
function markRows(){ $$('[data-open]').forEach(function(r){ r.classList.toggle('is-sel', !!S.drawer && r.getAttribute('data-open')===S.drawer.id); }); }
ACT['drawer-close'] = function(){ closeDrawer(); };
ACT['drawer-sub'] = function(el){ if(!S.drawer) return; var s=el.getAttribute('data-sub'); S.drawer.sub = S.drawer.sub===s ? null : s; renderDrawer(); var f=$('#drawer .inline-form input, #drawer .inline-form select, #drawer .inline-form textarea, #drawer .confirm .btn'); if(f) f.focus(); };

/* ================= page pieces ================= */
function pageHead(eyebrowKey, titleKey, subKey, actions){
  return '<header class="phead"><div><p class="eyebrow">'+tx(eyebrowKey)+'</p><h1 class="ptitle">'+tx(titleKey)+'</h1>'+(subKey?'<p class="psub">'+tx(subKey)+'</p>':'')+'</div>'+(actions?'<div class="phead__acts">'+actions+'</div>':'')+'</header>';
}
function emptyHTML(icon, titleKey, pKey){ return '<div class="empty"><span class="empty__ic">'+ic(icon)+'</span><h3>'+tx(titleKey)+'</h3>'+(pKey?'<p>'+tx(pKey)+'</p>':'')+'</div>'; }
function noAccessHTML(){ return '<div class="view"><div class="card noaccess"><span class="empty__ic">'+ic('i-lock')+'</span><h2>'+tx('na.t')+'</h2><p class="muted">'+tx('na.p')+'</p><a class="btn btn--solid" href="#overview" data-act="nav" data-route="overview">'+tx('na.back')+ic('i-arrow','ic-dir')+'</a></div></div>'; }
function statusPill(s){ return '<span class="pill pill--'+s+'">'+tx('st.'+s)+'</span>'; }
function kindPill(k, short){ return '<span class="pill pill--kind">'+ic(k==='viewing'?'i-cal':'i-chat')+tx((short?'kindS.':'kind.')+k)+'</span>'; }
function pwField(id, label, val, extra){
  return '<div class="field"><label for="'+id+'">'+esc(label)+'</label><div class="pw"><input class="input ltr" id="'+id+'" type="password" autocomplete="new-password" value="'+esc(val||'')+'" '+(extra||'')+'><button class="pw-toggle" type="button" data-act="pw-toggle" aria-label="'+esc(t('showPw'))+'" aria-pressed="false">'+ic('i-eye')+'</button></div></div>';
}
ACT['pw-toggle'] = function(el){ var i=el.parentNode.querySelector('input'), show=i.type==='password'; i.type=show?'text':'password'; el.setAttribute('aria-pressed', String(show)); el.setAttribute('aria-label', t(show?'hidePw':'showPw')); };
function genPassword(){
  var a='abcdefghjkmnpqrstuvwxyz', A='ABCDEFGHJKLMNPQRSTUVWXYZ', d='23456789', s='';
  function r(x){ return x.charAt(Math.floor(Math.random()*x.length)); }
  s = 'Tam-'+r(A)+r(a)+r(a)+r(d)+r(d)+r(d)+r(d)+r(a);
  return s;
}
function selectHTML(id, opts, val, attrs){
  return '<select class="select" id="'+id+'" '+(attrs||'')+'>'+opts.map(function(o){ return '<option value="'+esc(o[0])+'"'+(String(o[0])===String(val)?' selected':'')+'>'+esc(o[1])+'</option>'; }).join('')+'</select>';
}
function copyBtn(text, label){ return '<button class="icon-btn icon-btn--sm icon-btn--plain" type="button" data-act="copy" data-copy="'+esc(text)+'" aria-label="'+esc((label||t('copy'))+': '+text)+'" title="'+esc(t('copy'))+'">'+ic('i-copy')+'</button>'; }
function contactRow(icon, text, href, copyLabel, ltr){
  return '<div class="contact-row">'+ic(icon)+(href?'<a class="'+(ltr?'ltr':'')+'" href="'+esc(href)+'"'+(/^https?:/.test(href)?' target="_blank" rel="noopener"':'')+'>'+esc(text)+'</a>':'<span class="v '+(ltr?'ltr':'')+'">'+esc(text)+'</span>')+copyBtn(text, copyLabel)+'</div>';
}

/* ================= view rendering ================= */
function renderView(){
  var v = $('#view'); if(!v) return;
  var route = S.route, def = VIEWS[route] || VIEWS.overview;
  var html;
  if(def.perm && !can(def.perm)) html = noAccessHTML();
  else html = def.render();
  v.innerHTML = html;
  if(def.mount && !(def.perm && !can(def.perm))) def.mount(v);
  railReveal();
  $$('textarea.autogrow', v).forEach(autoGrow);
  markRows();
}
/* short text boxes grow with their text instead of scrolling */
function autoGrow(el){ el.style.height = 'auto'; el.style.height = (el.scrollHeight + 2)+'px'; }
function renderApp(keepRoute){
  if(!S.me){ renderLogin(); return; }
  renderShell();
  if(!keepRoute) S.route = parseHash();
  renderView();
  if(S.drawer){ var d=$('#drawer'); renderDrawer(); d.hidden=false; d.classList.add('is-on'); $('#scrim').classList.add('is-on'); }
}

/* ================= global listeners ================= */
document.addEventListener('click', function(e){
  var a = e.target.closest('[data-act]');
  if(S.pop && !e.target.closest('.pop') && !(a && /^pop-/.test(a.getAttribute('data-act')))) closePop();
  if(S.sres && !e.target.closest('.tsearch')) closeSearch();
  if(!a) return;
  var fn = ACT[a.getAttribute('data-act')];
  if(!fn) return;
  if(a.tagName==='A' && (a.getAttribute('href')||'').charAt(0)==='#' && a.getAttribute('data-act')!=='nav') e.preventDefault();
  fn(a, e);
});
document.addEventListener('input', function(e){
  if(e.target.classList && e.target.classList.contains('autogrow')) autoGrow(e.target);
  var el = e.target.closest('[data-in]'); if(el && IN[el.getAttribute('data-in')]) IN[el.getAttribute('data-in')](el, e);
});
document.addEventListener('change', function(e){ var el = e.target.closest('[data-ch]'); if(el && CH[el.getAttribute('data-ch')]) CH[el.getAttribute('data-ch')](el, e); });
document.addEventListener('submit', function(e){ var f = e.target.closest('form[data-form]'); if(!f) return; e.preventDefault(); var fn = FORM[f.getAttribute('data-form')]; if(fn) fn(f, e); });
document.addEventListener('keydown', function(e){
  if(e.key==='Escape'){
    if(MODAL){ cancelModal(); return; }
    if(S.pop){ closePop(); return; }
    if(S.sres){ closeSearch(); var g=$('#gsearch'); if(g) g.value=''; return; }
    if(S.drawer){ closeDrawer(); return; }
    if(S.railOpen){ toggleRail(false); return; }
  }
  if(e.key==='/' && S.me && !isTyping(e) && !MODAL){ var s=$('#gsearch'); if(s){ e.preventDefault(); s.focus(); } }
});
window.addEventListener('scroll', function(){ var tb=$('#topbar'); if(tb) tb.classList.toggle('is-scrolled', window.scrollY > 4); }, {passive:true});
window.addEventListener('beforeunload', function(e){ if(editing()){ e.preventDefault(); e.returnValue=''; } });
