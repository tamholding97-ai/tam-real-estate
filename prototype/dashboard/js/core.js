/* TAM Real Estate Admin - Core: settings, app state (S), small helpers, storage, words, dates and money, records, activity log, toasts/modals, copy and files, theme and language, routing. */
"use strict";
/* ================= settings ================= */
/* Turn DEMO_AUTOFILL off before going live: it shows the two demo accounts and their password on the sign-in page. */
var DEMO_AUTOFILL = true;
var DEMO_PASSWORD = 'Tam@2026';
var DB_VERSION = 5;
/* This copy of the dashboard is locked to one language: LOCK is "en" or "ar", set when the page is built. */
var UI = (typeof LOCK!=='undefined' && (LOCK==='en' || LOCK==='ar')) ? LOCK : 'en';
var KEY = {db:'tamre-admin-'+UI+'-db', session:'tamre-admin-'+UI+'-session', photos:'tamre-admin-'+UI+'-photos', prefs:'tamre-admin-'+UI+'-prefs'};
var FEAT_IC = {bed:'i-bed',wave:'i-wave',ball:'i-ball',bag:'i-bag',car:'i-car',shield:'i-shield',bldg:'i-bldg',ruler:'i-ruler',height:'i-height',layers:'i-layers',fan:'i-fan',users:'i-users',pin:'i-pin',key:'i-key',phone:'i-phone'};
var AMEN_IC = {pool:'i-wave',gym:'i-gym',parking:'i-park',security:'i-shield',play:'i-amen',sports:'i-ball',retail:'i-bag'};
var LIB = ['promenade','cafes','retail','family','wellness','sports','int1','int2','living','crystal','about','services','hero','cover'];
var STATUSES = ['new','contacted','scheduled','closed'];
var PERMS = {
  superadmin:{inq:1,chat:1,clients:1,props:1,content:1,media:1,exp:1,del:1,lists:1,settings:1,team:1,log:1},
  admin:{inq:1,chat:1,clients:1,props:1,content:1,media:1,exp:1,del:0,lists:0,settings:0,team:0,log:0}
};
var ROUTES = ['overview','inquiries','chat','clients','properties','about-group','group-companies','fields-of-work','articles','partners','photos-videos','company-profiles','saved-gallery','dropdown-lists','link-control','contact-hours','general-settings','users','activity','my-account'];
/* the menu label for each page (also used in the activity log) */
var NAVKEY = {'overview':'nav.overview','inquiries':'nav.inquiries','chat':'nav.chat','clients':'nav.clients','properties':'nav.properties','about-group':'nav.about','group-companies':'nav.companies','fields-of-work':'nav.fields','articles':'nav.blog','partners':'nav.partners','photos-videos':'nav.gallery','company-profiles':'nav.downloads','saved-gallery':'nav.media','dropdown-lists':'nav.lists','link-control':'nav.links','contact-hours':'nav.contact','general-settings':'nav.settings','users':'nav.team','activity':'nav.activity','my-account':'nav.account'};
var AV = [['#094A6A','#0F7392'],['#0A7C90','#12B4C9'],['#3B5BA9','#4D7FD6'],['#5646B0','#7A6BD6'],['#8A5A2B','#B9813F'],['#1F6B52','#2E9473'],['#8A3B57','#B65C7C'],['#2D4D60','#587284']];
var DAY = 864e5;
var PAGE = {iq:30, cl:30, dl:30, ac:50};   /* rows shown before "Show more" */
var WEEK = [6,0,1,2,3,4,5];
var BI_ORDER = UI==='ar' ? ['ar','en'] : ['en','ar'];   /* the dashboard's own language comes first in English / Arabic pairs */   /* Saturday first, as on the website (Sat - Thu) */

/* ================= state ================= */
function freshFilters(){
  return {
    iq:{tab:'all', kind:'all', prop:'all', asg:'all', q:''},
    cl:{st:'all', sort:'new', q:''},
    pr:{f:'all', view:'cards'},
    dl:{doc:'all', q:''},
    ac:{area:'all', who:'all', q:''},
    ch:{st:'waiting', q:''},
    mg:{type:'all', q:'', sort:'new'},
    pv:{type:'all', album:'all'},
    dd:{sel:'ptype'}
  };
}
var S = {
  db:null, me:null, lang:'en', theme:'system', route:'overview',
  f:freshFilters(), pg:{iq:PAGE.iq, cl:PAGE.cl, dl:PAGE.dl, ac:PAGE.ac},
  ov:{day:null}, drawer:null, pop:null, sres:null, edit:null, post:null, fd:null, md:null, ld:null, chat:{sel:null}, photos:{}, railOpen:false
};
var MODAL = null;
var ACT = {}, IN = {}, CH = {}, FORM = {}, VIEWS = {}, DRAWERS = {}, PAGERS = {};

/* long lists: show a page of rows, then "Show more" */
function pgReset(k){ S.pg[k] = PAGE[k]; }
function pagerFoot(k, shown, total, plKey){
  var more = total - shown;
  return '<div class="tbl-foot"><span>'+esc(more > 0 ? t('showingOf', {n:num(shown), total:pl(plKey, total)}) : pl(plKey, total))+'</span>'
    + (more > 0 ? '<button class="btn btn--line btn--sm" type="button" data-act="pg-more" data-k="'+k+'">'+ic('i-chevd')+tx('showMore', {n:num(Math.min(PAGE[k], more))})+'</button>' : '')+'</div>';
}
ACT['pg-more'] = function(el){
  var k = el.getAttribute('data-k'); S.pg[k] += PAGE[k];
  var y = window.scrollY; if(PAGERS[k]) PAGERS[k](); window.scrollTo(0, y);
  var b = $('[data-act="pg-more"][data-k="'+k+'"]'); if(b) b.focus({preventScroll:true});
};

/* ================= small helpers ================= */
function $(s, r){ return (r||document).querySelector(s); }
function $$(s, r){ return Array.prototype.slice.call((r||document).querySelectorAll(s)); }
function esc(v){ return String(v==null?'':v).replace(/[&<>"']/g, function(c){ return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]; }); }
function pad2(n){ return (n<10?'0':'')+n; }
function clone(o){ return JSON.parse(JSON.stringify(o)); }
function uid(p){ return (p||'')+Math.random().toString(36).slice(2,8)+Date.now().toString(36).slice(-3); }
function hashStr(s){ var h=0; s=String(s||''); for(var i=0;i<s.length;i++){ h=(h*31+s.charCodeAt(i))|0; } return Math.abs(h); }
function ic(id, cls){ return '<svg class="ic'+(cls?' '+cls:'')+'" aria-hidden="true"><use href="#'+id+'"/></svg>'; }
function isAr(s){ return /[؀-ۿ]/.test(s||''); }
function bidi(s){ return '<bdi>'+esc(s)+'</bdi>'; }
function firstName(n){ return String(n||'').trim().split(/\s+/)[0]||''; }
function digits(s){ return String(s||'').replace(/\D/g,''); }
function isTyping(e){ var el=e.target; return el && (el.tagName==='INPUT'||el.tagName==='TEXTAREA'||el.tagName==='SELECT'||el.isContentEditable); }
var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
var PHONE_RE = /^[0-9+()\s.\-]+$/;

/* ================= storage (browser only; wrapped so the page works without it) ================= */
var MEM = {}, MEMKEYS = {};
function lsGet(k, session){
  if(MEMKEYS[k]) return MEM[k];
  try{ var s=(session?sessionStorage:localStorage).getItem(k); return s==null?null:JSON.parse(s); }catch(e){ return MEM[k]!==undefined?MEM[k]:null; }
}
function lsSet(k, v, session){
  try{ (session?sessionStorage:localStorage).setItem(k, JSON.stringify(v)); delete MEMKEYS[k]; return true; }
  catch(e){ MEM[k]=v; MEMKEYS[k]=1; return false; }
}
function lsDel(k){ try{ localStorage.removeItem(k); }catch(e){} try{ sessionStorage.removeItem(k); }catch(e){} delete MEM[k]; delete MEMKEYS[k]; }
function saveDB(){ lsSet(KEY.db, S.db); }
function savePrefs(){ lsSet(KEY.prefs, {lang:S.lang, theme:S.theme}); }

/* ================= words ================= */
function t(k, v){
  var e = W[k], s = e ? (S.lang==='ar' ? e[1] : e[0]) : k;
  if(v) s = s.replace(/\{(\w+)\}/g, function(m, n){ return v[n]!=null ? v[n] : m; });
  return s;
}
function tl(k, lang, v){ var keep=S.lang; S.lang=lang||keep; var s=t(k, v); S.lang=keep; return s; }
function tx(k, v){
  var e = W[k], s = e ? (S.lang==='ar' ? e[1] : e[0]) : k;
  s = esc(s).replace(/&lt;(\/?)b&gt;/g, '<$1b>');
  if(v) s = s.replace(/\{(\w+)\}/g, function(m, n){ return v[n]!=null ? (v[n] && v[n].__html ? v[n].__html : esc(v[n])) : m; });
  return s;
}
function H(html){ return {__html:html}; }
function L(o, lang){ if(o==null) return ''; if(typeof o==='string') return o; var l=lang||S.lang; return o[l] || o.en || o.ar || ''; }
function num(n){ return Number(n||0).toLocaleString('en-US'); }
function pl(k, n, lang){
  var p = PL[k], l = lang||S.lang;
  if(l==='ar'){ var f=p.ar, m=n%100; var s = n===1?f.one : n===2?f.two : (n===0||(m>=3&&m<=10))?f.few : (m>=11&&m<=99)?f.many : f.other; return s.replace('{n}', num(n)); }
  return p.en[n===1?0:1].replace('{n}', num(n));
}

/* ================= dates and money ================= */
var DTFC = {};
function dtf(o, lang){
  var l = lang||S.lang, k = l+JSON.stringify(o);
  if(!DTFC[k]){ try{ DTFC[k] = new Intl.DateTimeFormat(l==='ar'?'ar-u-nu-latn':'en-GB', o); }catch(e){ DTFC[k] = new Intl.DateTimeFormat('en-GB', o); } }
  return DTFC[k];
}
function toDate(x){
  if(x instanceof Date) return x;
  if(typeof x==='string' && /^\d{4}-\d{2}-\d{2}$/.test(x)){ var p=x.split('-'); return new Date(+p[0], +p[1]-1, +p[2]); }
  return new Date(x);
}
function fDate(x, lang){ return dtf({day:'numeric',month:'short',year:'numeric'}, lang).format(toDate(x)); }
function fDM(x, lang){ return dtf({day:'numeric',month:'short'}, lang).format(toDate(x)); }
function fDay(x, lang){ return dtf({weekday:'short',day:'numeric',month:'short'}, lang).format(toDate(x)); }
function fDayLong(x, lang){ return dtf({weekday:'long',day:'numeric',month:'long'}, lang).format(toDate(x)); }
function fWd(x, lang){ return dtf({weekday:'short'}, lang).format(toDate(x)); }
function fTime(x, lang){ return dtf({hour:'numeric',minute:'2-digit',hour12:true}, lang).format(toDate(x)); }
function fDateTime(x, lang){ return fDate(x, lang)+' · '+fTime(x, lang); }
function fHM(hm, lang){ if(!hm) return ''; var p=hm.split(':'); var d=new Date(2026,0,1,+p[0],+p[1]); return fTime(d, lang); }
function isoDay(d){ d=toDate(d); return d.getFullYear()+'-'+pad2(d.getMonth()+1)+'-'+pad2(d.getDate()); }
function today(){ return isoDay(new Date()); }
function addDays(iso, n){ var d=toDate(iso); d.setDate(d.getDate()+n); return isoDay(d); }
function ago(x){
  var ms = Date.now()-toDate(x).getTime();
  if(ms < 60e3) return t('t.now');
  var m = Math.floor(ms/60e3); if(m < 60) return pl('minAgo', m);
  var h = Math.floor(m/60); if(h < 24) return pl('hourAgo', h);
  var d = Math.floor(h/24); if(d===1) return t('t.yesterday'); if(d < 14) return pl('dayAgo', d);
  return fDate(x);
}
function dayRel(iso, lang){ var td=today(); if(iso===td) return tl('t.today', lang||S.lang); if(iso===addDays(td,1)) return tl('t.tomorrow', lang||S.lang); return fDay(iso, lang); }
function isFri(iso){ return toDate(iso).getDay()===5; }
function money(n, lang){ var l=lang||S.lang; return l==='ar' ? num(n)+' ر.ق' : 'QAR '+num(n); }
function moneyShort(n, lang){ var l=lang||S.lang; var v = n>=1e6 ? (Math.round(n/1e5)/10)+(l==='ar'?' مليون':'M') : n>=1e3 ? Math.round(n/1e3)+(l==='ar'?' ألف':'K') : String(n); return l==='ar' ? v+' ر.ق' : 'QAR '+v; }
function slotText(q, lang){ return q && q.time ? LBL('slot', q.time, lang) : ''; }
function bookedText(sc, lang){ if(!sc) return ''; return dayRel(sc.date, lang)+' · '+(sc.at ? fHM(sc.at, lang) : LBL('slot', sc.slot, lang)); }
/* office hours (Contact & Working Hours) */
function dayHours(wd){ var h = S.db && S.db.contact && S.db.contact.hours; if(!h) return {d:wd, open:wd!==5}; for(var i=0;i<h.length;i++){ if(h[i].d===wd) return h[i]; } return {d:wd, open:false}; }
function closedDay(iso){ return !dayHours(toDate(iso).getDay()).open; }
function wdName(wd, lang, long){ var d = new Date(2026, 0, 3 + ((wd - 6 + 7) % 7)); return dtf({weekday: long ? 'long' : 'short'}, lang).format(d); }   /* 3 Jan 2026 is a Saturday */
function closedDaysText(lang){ return WEEK.filter(function(wd){ return !dayHours(wd).open; }).map(function(wd){ return wdName(wd, lang, true); }).join(lang==='ar' || (!lang && S.lang==='ar') ? '، ' : ', '); }

/* ================= people and records ================= */
function admin(id){ for(var i=0;i<S.db.admins.length;i++){ if(S.db.admins[i].id===id) return S.db.admins[i]; } return null; }
function aName(a, lang){ if(!a) return ''; var l=lang||S.lang; return (l==='ar' && a.nameAr) ? a.nameAr : a.name; }
function aTitle(a, lang){ if(!a) return ''; var l=lang||S.lang; return (l==='ar' && a.titleAr) ? a.titleAr : (a.title||''); }
function client(id){ for(var i=0;i<S.db.clients.length;i++){ if(S.db.clients[i].id===id) return S.db.clients[i]; } return null; }
function listing(id){ for(var i=0;i<S.db.listings.length;i++){ if(S.db.listings[i].id===id) return S.db.listings[i]; } return null; }
function inquiry(id){ for(var i=0;i<S.db.inquiries.length;i++){ if(S.db.inquiries[i].id===id) return S.db.inquiries[i]; } return null; }
function fullName(l, lang){ return L(l.name, lang)+(l.sub && L(l.sub, lang) ? ' – '+L(l.sub, lang) : ''); }
function qClient(q){ return client(q.clientId) || q.snap || {name:'—', email:'', phone:''}; }
function qProp(q, lang){ var l=listing(q.property); return l ? fullName(l, lang) : (q.propertyName || q.property); }
function initials(n){ n=String(n||'?').trim(); var w=n.split(/\s+/); if(isAr(n)) return w[0].charAt(0); return ((w[0]||'').charAt(0)+(w.length>1?w[w.length-1].charAt(0):'')).toUpperCase(); }
function avatar(name, size, key){ var c=AV[hashStr(key||name)%AV.length]; return '<span class="av'+(size?' av--'+size:'')+'" style="--c1:'+c[0]+';--c2:'+c[1]+'" aria-hidden="true">'+esc(initials(name))+'</span>'; }
function can(p){ return !!(S.me && PERMS[S.me.role] && PERMS[S.me.role][p]); }
function clientStatus(c){ if(c.status==='disabled') return 'disabled'; if(c.lockedUntil && new Date(c.lockedUntil).getTime()>Date.now()) return 'locked'; return 'active'; }
function clientReqs(c){ return S.db.inquiries.filter(function(q){ return q.clientId===c.id; }); }
var UPCACHE = {};
function photoSrc(k){
  if(ASSET[k]) return ASSET[k];
  var d = S.photos[k]; if(!d) return '';
  if(!UPCACHE[k]){ try{ var i=d.indexOf(','), mime=d.slice(5, d.indexOf(';')), bin=atob(d.slice(i+1)), u=new Uint8Array(bin.length); for(var j=0;j<bin.length;j++) u[j]=bin.charCodeAt(j); UPCACHE[k]=URL.createObjectURL(new Blob([u],{type:mime})); }catch(e){ UPCACHE[k]=d; } }
  return UPCACHE[k];
}
function photoLabel(k){ var m = media(k); return m ? mediaName(m) : (W['ph.'+k] ? t('ph.'+k) : t('ph.upload')); }
function waNumber(p){ var d=digits(p); if(d.length===8) d='974'+d; return d; }

/* ================= activity log ================= */
function log(area, key, v){
  var now = new Date().toISOString();
  S.db.activity.unshift({id:uid('ev'), at:now, by:S.me?S.me.id:null, area:area, key:key, v:v||{}});
  if(S.db.activity.length > 800) S.db.activity.length = 800;
}
function commit(area, key, v){ if(key) log(area, key, v); S.db.dirty = true; saveDB(); refreshChrome(); }
function logVars(v, lang){
  var o = {};
  Object.keys(v||{}).forEach(function(k){
    var x = v[k];
    if(k==='oc') o.oc = LBL('outcome', x, lang);
    else if(k==='sec') o.sec = tl(NAVKEY[x]||x, lang);
    else if(k==='list') o.list = tl('dd.l.'+x, lang);
    else if(k==='role') o.role = tl('role.'+x, lang);
    else if(k==='doc') o.doc = docShort(x, lang);
    else if(k==='who') o.who = aName(admin(x), lang) || '—';
    else if(k==='what') o.what = tl('x.'+x, lang);
    else if(k==='when') o.when = x ? (fDay(x.date, lang)+' · '+(x.at ? fHM(x.at, lang) : LBL('slot', x.slot, lang))) : '';
    else if(x && typeof x==='object' && (x.en!=null || x.ar!=null)) o[k] = L(x, lang);
    else o[k] = x;
  });
  return o;
}
function logLine(e, lang){ var keep=S.lang; S.lang=lang||S.lang; var s=t(e.key, logVars(e.v, S.lang)); S.lang=keep; return s; }

/* ================= toasts, modals, popovers ================= */
function toast(msg, bad){
  var r = $('#toasts'); if(!r) return;
  var el = document.createElement('div');
  el.className = 'toast'+(bad?' is-bad':'');
  el.innerHTML = ic(bad?'i-alert':'i-check')+'<span></span>';
  el.lastChild.textContent = msg;
  r.appendChild(el);
  setTimeout(function(){ el.classList.add('out'); setTimeout(function(){ el.remove(); }, 400); }, 3400);
}
function openModal(o){
  closePop(); closeSearch();
  var root = $('#modalRoot');
  root.innerHTML = '<div class="modal-wrap" role="dialog" aria-modal="true" aria-labelledby="mTitle"><div class="modal-bg" data-act="modal-close"></div><div class="modal'+(o.wide?' modal--wide':'')+'"><div class="modal__h"><h2 class="modal__t" id="mTitle">'+esc(o.title)+'</h2><button class="icon-btn icon-btn--plain" type="button" data-act="modal-close" aria-label="'+esc(t('close'))+'">'+ic('i-close')+'</button></div><div class="modal__b">'+o.body+'</div>'+(o.foot!=null?'<div class="modal__f">'+o.foot+'</div>':'')+'</div></div>';
  var prev = MODAL && MODAL.prevFocus;
  MODAL = o; MODAL.prevFocus = prev || document.activeElement;
  var f = (o.focusId && document.getElementById(o.focusId)) || root.querySelector('[autofocus]') || root.querySelector('.modal__b input:not([type=hidden]):not([type=checkbox]), .modal__b select, .modal__b textarea') || root.querySelector('.modal__f .btn:last-child');
  setTimeout(function(){ if(f) f.focus(); }, 40);
  if(o.onMount) o.onMount(root);
}
function closeModal(){
  var root = $('#modalRoot'); if(root) root.innerHTML = '';
  var p = MODAL && MODAL.prevFocus; MODAL = null;
  if(p && p.focus && document.contains(p)) try{ p.focus({preventScroll:true}); }catch(e){}
}
function confirmBox(o, onOk){
  openModal({
    title:o.title,
    body:'<p>'+esc(o.text)+'</p>'+(o.extra||''),
    foot:'<button class="btn btn--line" type="button" data-act="modal-close">'+esc(o.cancel||t('cancel'))+'</button><button class="btn '+(o.danger?'btn--danger':'btn--solid')+'" type="button" data-act="modal-ok">'+esc(o.ok)+'</button>',
    onOk:onOk
  });
}
/* closing without OK (Cancel, ×, backdrop, Escape) can hand control back, e.g. to an editor that opened the photo picker */
function cancelModal(){ var cur = MODAL; closeModal(); if(cur && cur.onCancel) cur.onCancel(); }
ACT['modal-close'] = function(){ cancelModal(); };
ACT['modal-ok'] = function(){
  var cur = MODAL; if(!cur) return;
  var r = cur.onOk ? cur.onOk($('#modalRoot')) : true;
  if(r===false) return;
  if(MODAL===cur) closeModal();
};
function closePop(){ if(!S.pop) return; S.pop = null; renderTbRight(); }
function closeSearch(){ if(!S.sres) return; S.sres = null; var r=$('#sres'); if(r) r.innerHTML=''; }

/* ================= copy and files ================= */
function copyText(text){
  function fallback(){
    var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly',''); ta.style.position='fixed'; ta.style.top='-1000px';
    document.body.appendChild(ta); ta.select(); var ok=false; try{ ok=document.execCommand('copy'); }catch(e){} ta.remove();
    toast(ok?t('copied'):t('copyFail'), !ok);
  }
  try{
    if(navigator.clipboard && navigator.clipboard.writeText){ navigator.clipboard.writeText(text).then(function(){ toast(t('copied')); }, fallback); return; }
  }catch(e){}
  fallback();
}
ACT['copy'] = function(el){ copyText(el.getAttribute('data-copy')||''); };
function blobSave(name, text, mime){
  try{
    var blob = new Blob([text], {type:mime||'text/plain'}), url = URL.createObjectURL(blob), a = document.createElement('a');
    a.href = url; a.download = name; a.rel = 'noopener'; document.body.appendChild(a); a.click();
    setTimeout(function(){ URL.revokeObjectURL(url); a.remove(); }, 2000);
    toast(t('exported', {f:name}));
  }catch(e){ toast(t('dlUnavailable'), true); }
}
function saveFile(name, text, mime){
  var c = window.claude;
  if(c && typeof c.use==='function'){
    c.use('downloads').then(function(d){
      if(!d){ blobSave(name, text, mime); return; }
      d.save({filename:name, data:text}).then(function(){ toast(t('exported', {f:name})); }, function(err){
        var code = err && err.code;
        if(code==='declined') toast(t('dlDeclined')); else if(code==='rate_limited') toast(t('dlDeclined')); else toast(t('dlUnavailable'), true);
      });
    }, function(){ blobSave(name, text, mime); });
    return;
  }
  blobSave(name, text, mime);
}
function csv(rows){
  return '﻿'+rows.map(function(r){ return r.map(function(c){ c = c==null ? '' : String(c); return /[",\n\r]/.test(c) ? '"'+c.replace(/"/g,'""')+'"' : c; }).join(','); }).join('\r\n');
}
function stamp(){ return today(); }

/* ================= theme and language ================= */
var HOST_THEME = document.documentElement.getAttribute('data-theme');
function applyTheme(th){
  S.theme = th==='light'||th==='dark' ? th : 'system';
  var root = document.documentElement;
  if(S.theme==='system'){ if(HOST_THEME) root.setAttribute('data-theme', HOST_THEME); else root.removeAttribute('data-theme'); }
  else root.setAttribute('data-theme', S.theme);
}
function isDark(){
  var a = document.documentElement.getAttribute('data-theme');
  if(a==='dark') return true; if(a==='light') return false;
  try{ return window.matchMedia('(prefers-color-scheme: dark)').matches; }catch(e){ return false; }
}
function applyLang(l){
  S.lang = UI;   /* each copy of the dashboard stays in its own language */
  document.documentElement.lang = S.lang;
  document.documentElement.dir = S.lang==='ar' ? 'rtl' : 'ltr';
  document.title = S.lang==='ar' ? 'لوحة تحكم تم العقارية' : 'TAM Real Estate Admin';
}
function langSwitchHTML(){
  if(UI) return '';
  return '<div class="lang" role="group" aria-label="Language"><button type="button" data-act="lang" data-lang="en" aria-pressed="'+(S.lang==='en')+'">EN</button><span aria-hidden="true">|</span><button type="button" data-act="lang" data-lang="ar" aria-pressed="'+(S.lang==='ar')+'">العربية</button></div>';
}
ACT['lang'] = function(el){
  var l = el.getAttribute('data-lang'); if(l===S.lang || UI) return;
  applyLang(l); savePrefs();
  if(S.me) renderApp(true); else renderLogin();
};
ACT['theme-toggle'] = function(){ applyTheme(isDark() ? 'light' : 'dark'); savePrefs(); renderTbRight(); };

/* ================= routing ================= */
function parseHash(){ var h=(location.hash||'').replace(/^#/,''); return ROUTES.indexOf(h)>-1 ? h : 'overview'; }
var IGNORE_HASH = false;
function editing(){ return (S.edit && S.edit.dirty) || (S.post && S.post.dirty) || (S.fd && S.fd.dirty) || (S.ld && S.ld.dirty); }
function dropDrafts(){ S.edit = null; S.post = null; S.fd = null; S.ld = null; }
function confirmLeave(onLeave){
  confirmBox({title:t('ed.unsaved'), text:t('ed.leaveQ'), ok:t('ed.leave'), cancel:t('ed.stay'), danger:true}, function(){ dropDrafts(); onLeave(); });
}
function go(route){
  closeDrawer(true); toggleRail(false);
  if(location.hash==='#'+route){ S.route = route; renderView(); refreshChrome(); window.scrollTo(0,0); }
  else location.hash = route;
}
window.addEventListener('hashchange', function(){
  if(!S.me || IGNORE_HASH){ IGNORE_HASH=false; return; }
  var r = parseHash();
  if(r===S.route) return;
  if(editing()){
    var target = r; IGNORE_HASH = true; location.hash = S.route;
    confirmLeave(function(){ location.hash = target; });
    return;
  }
  dropDrafts();
  if(S.route==='chat') S.chat.sel = null;   /* coming back to Chat starts from the list (on phones too) */
  S.route = r; closeDrawer(true); toggleRail(false); closeModal();
  renderView(); refreshChrome(); window.scrollTo(0,0);
});
ACT['nav'] = function(el, e){
  e.preventDefault();
  var r = el.getAttribute('data-route');
  if(editing()){ confirmLeave(function(){ go(r); }); return; }
  dropDrafts();
  go(r);
};
