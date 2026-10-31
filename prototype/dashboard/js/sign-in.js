/* TAM Real Estate Admin - Sign-in page. */
"use strict";
/* ================= sign in ================= */
function demoHTML(){
  var cards = [['superadmin@tam.com.qa','superadmin','lg.superNote'],['admin@tam.com.qa','admin','lg.adminNote']].map(function(d){
    var a = null; S.db.admins.forEach(function(x){ if(x.email===d[0]) a = x; });
    var name = a ? aName(a) : t('role.'+d[1]);
    return '<button class="demo__card" type="button" data-act="demo-fill" data-email="'+esc(d[0])+'" aria-label="'+esc(t('lg.fill')+': '+t('role.'+d[1])+' · '+d[0])+'">'
      + avatar(name, '', a ? a.id : d[0])+'<span class="demo__id"><b>'+bidi(name)+'</b><small>'+esc(d[0])+'</small></span>'
      + '<span class="demo__side"><span class="role role--'+d[1]+'">'+tx('role.'+d[1])+'</span><span class="demo__fill">'+ic('i-key')+'<span>'+tx('lg.fill')+'</span></span></span></button>';
  }).join('');
  return '<div class="demo"><div class="demo__h"><p>'+tx('lg.demoH')+'</p></div><div class="demo__grid">'+cards+'</div><p class="demo__pw">'+tx('lg.pw', {pw:H('<code>'+esc(DEMO_PASSWORD)+'</code>')})+'</p></div>';
}
function renderLogin(){
  closeModal();
  var app = $('#app');
  app.className = '';
  app.innerHTML = '<div class="login">'
    + '<section class="login__panel">'
    +   '<div class="login__top"><span><img class="lg-logo logo-l" src="'+ASSET.logo+'" alt="'+esc(t('app.name'))+'" width="440" height="252"><img class="lg-logo logo-d" src="'+ASSET.white+'" alt="'+esc(t('app.name'))+'" width="440" height="252"></span>'+langSwitchHTML()+'</div>'
    +   '<div class="login__box">'
    +     '<p class="login__eyebrow">'+tx('lg.eyebrow')+'</p>'
    +     '<h1 class="login__title">'+tx('lg.title')+'</h1>'
    +     '<p class="login__sub">'+tx('lg.sub')+'</p>'
    +     '<form class="login__form" data-form="login" novalidate>'
    +       '<div class="field"><label for="lgEmail">'+tx('lg.email')+'</label><input class="input ltr" id="lgEmail" type="email" autocomplete="username" inputmode="email" maxlength="160" placeholder="name@tam.com.qa" data-in="lg-clear"></div>'
    +       '<div class="field"><label for="lgPass">'+tx('lg.password')+'</label><div class="pw"><input class="input ltr" id="lgPass" type="password" autocomplete="current-password" maxlength="200" data-in="lg-clear"><button class="pw-toggle" type="button" data-act="pw-toggle" aria-label="'+esc(t('showPw'))+'" aria-pressed="false">'+ic('i-eye')+'</button></div></div>'
    +       '<div class="login__row"><label class="check"><input type="checkbox" id="lgRemember" checked><span>'+tx('lg.remember')+'</span></label><button class="linkbtn" type="button" data-act="lg-forgot" aria-expanded="false" aria-controls="lgHelp">'+tx('lg.forgot')+'</button></div>'
    +       '<p class="login__help" id="lgHelp" hidden>'+tx('lg.forgotHelp')+'</p>'
    +       '<div class="login__err" id="lgErr" role="alert" hidden></div>'
    +       '<button class="btn btn--solid btn--block" type="submit" id="lgSubmit">'+tx('lg.signin')+ic('i-arrow','ic-dir')+'</button>'
    +     '</form>'
    +     (DEMO_AUTOFILL ? demoHTML() : '')
    +   '</div>'
    +   '<a class="login__made" href="https://sayndtech.com" target="_blank" rel="noopener"><span>'+tx('lg.made')+'</span><img src="'+ASSET.saynd+'" alt="sayndtech" width="560" height="194"></a>'
    + '</section>'
    + '<aside class="login__visual" aria-hidden="true"><img src="'+ASSET.login+'" alt=""><div class="login__shade"></div><div class="login__vtext"><img src="'+ASSET.white+'" alt="" width="440" height="252" style="width:150px;height:auto"><h2>'+tx('lg.vTitle')+'</h2><ul>'
    +   ['lg.v1','lg.v2','lg.v3'].map(function(k){ return '<li><span>'+ic('i-check')+'</span><span>'+tx(k)+'</span></li>'; }).join('')
    + '</ul></div></aside></div>';
}
var FILL_TOKEN = 0;
function typeInto(input, text, token, done){
  var reduce = false; try{ reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches; }catch(e){}
  if(reduce){ input.value = text; done(); return; }
  var i = 0; input.value = '';
  (function step(){ if(token!==FILL_TOKEN) return; i += 1; input.value = text.slice(0, i); if(i < text.length) setTimeout(step, 16); else done(); })();
}
ACT['demo-fill'] = function(el){
  var email = el.getAttribute('data-email'), token = ++FILL_TOKEN;
  $$('.demo__card').forEach(function(c){ c.classList.toggle('is-on', c===el); var f=c.querySelector('.demo__fill span'); if(f) f.textContent = t(c===el?'lg.filled':'lg.fill'); });
  var err = $('#lgErr'); if(err) err.hidden = true;
  var em = $('#lgEmail'), pw = $('#lgPass');
  typeInto(em, email, token, function(){ typeInto(pw, DEMO_PASSWORD, token, function(){ if(token===FILL_TOKEN){ var b=$('#lgSubmit'); if(b) b.focus(); } }); });
};
ACT['lg-forgot'] = function(el){ var h = $('#lgHelp'); h.hidden = !h.hidden; el.setAttribute('aria-expanded', String(!h.hidden)); };
IN['lg-clear'] = function(){ var e = $('#lgErr'); if(e) e.hidden = true; };
FORM['login'] = function(){
  var emEl = $('#lgEmail'), pwEl = $('#lgPass'), err = $('#lgErr');
  var em = emEl.value.trim().toLowerCase(), pw = pwEl.value;
  function fail(msg, focusEl){ err.innerHTML = ic('i-alert')+'<span></span>'; err.lastChild.textContent = msg; err.hidden = false; if(focusEl) focusEl.focus(); }
  if(!EMAIL_RE.test(em)) return fail(t('lg.err.email'), emEl);
  if(!pw) return fail(t('lg.err.pw'), pwEl);
  var lk = S.db.lock[em];
  if(lk && lk.until && new Date(lk.until).getTime() > Date.now()) return fail(t('lg.err.locked', {t:pl('inMin', Math.max(1, Math.ceil((new Date(lk.until).getTime()-Date.now())/60e3)))}));
  var a = null; S.db.admins.forEach(function(x){ if(x.email.toLowerCase()===em) a = x; });
  if(!a || a.password !== pw){
    lk = S.db.lock[em] = S.db.lock[em] || {n:0};
    lk.n = (lk.n||0) + 1;
    if(lk.n >= 8){ lk.until = new Date(Date.now() + 10*60e3).toISOString(); lk.n = 0; }
    saveDB();
    return fail(t('lg.err.cred'), pwEl);
  }
  if(a.status==='disabled') return fail(t('lg.err.disabled'));
  delete S.db.lock[em];
  signIn(a, $('#lgRemember').checked);
};
function signIn(a, remember){
  a.lastLogin = new Date().toISOString();
  S.me = a;
  log('account', 'a.signin');
  saveDB();
  var sess = {uid:a.id, at:Date.now()};
  lsDel(KEY.session);
  lsSet(KEY.session, sess, !remember);
  S.drawer = null; S.pop = null; dropDrafts(); S.chat = {sel:null};
  S.route = parseHash();
  renderApp(true);
  window.scrollTo(0, 0);
}
ACT['signout'] = function(){ if(editing()){ confirmLeave(doSignOut); return; } doSignOut(); };
function doSignOut(){
  lsDel(KEY.session);
  S.me = null; S.drawer = null; S.pop = null; dropDrafts(); S.md = null; S.chat = {sel:null}; S.railOpen = false;
  closeModal();
  renderLogin();
  window.scrollTo(0, 0);
}
