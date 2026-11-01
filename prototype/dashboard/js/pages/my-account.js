/* TAM Real Estate Admin - My Account: profile, password, theme, restore sample data. */
"use strict";
/* ================= my account ================= */
VIEWS['my-account'] = {
  render: function(){
    var a = S.me;
    var profile = '<section class="card"><div class="card__h"><h2 class="card__t">'+tx('me.profile')+'</h2><span class="role role--'+a.role+'">'+tx('role.'+a.role)+'</span></div><div class="card__b"><form class="form-grid" data-form="me-profile" novalidate>'
      + '<div class="field"><label for="meName">'+tx('tm.f.name')+'</label><input class="input" id="meName" maxlength="80" value="'+esc(a.name)+'"></div>'
      + '<div class="field"><label for="meNameAr">'+tx('tm.f.nameAr')+'</label><input class="input ar-text" id="meNameAr" dir="rtl" lang="ar" maxlength="80" value="'+esc(a.nameAr||'')+'"></div>'
      + '<div class="field"><label for="meTitle">'+tx('tm.f.title')+'</label><input class="input" id="meTitle" maxlength="80" value="'+esc(a.title||'')+'"></div>'
      + '<div class="field"><label for="meTitleAr">'+tx('tm.f.titleAr')+'</label><input class="input ar-text" id="meTitleAr" dir="rtl" lang="ar" maxlength="80" value="'+esc(a.titleAr||'')+'"></div>'
      + '<div class="field"><label for="meEmail">'+tx('tm.f.email')+'</label><input class="input ltr" id="meEmail" value="'+esc(a.email)+'" readonly></div>'
      + '<div class="field"><label for="mePhone">'+tx('tm.f.phone')+'</label><input class="input ltr" id="mePhone" type="tel" maxlength="30" value="'+esc(a.phone||'')+'"></div>'
      + '<p class="err full" id="meErr" role="alert"></p><div class="full"><button class="btn btn--solid btn--sm" type="submit">'+tx('saveChanges')+'</button></div></form></div></section>';
    var pw = '<section class="card"><div class="card__h"><h2 class="card__t">'+tx('me.password')+'</h2></div><div class="card__b"><form class="form-grid" data-form="me-password" novalidate>'
      + '<div class="full">'+pwField('mePw0', t('me.current'), '', 'autocomplete="current-password"')+'</div>'
      + pwField('mePw1', t('me.new'), '', 'autocomplete="new-password"') + pwField('mePw2', t('me.confirm'), '', 'autocomplete="new-password"')
      + '<p class="hint full">'+tx('cl.v.pw')+'</p><p class="err full" id="mePwErr" role="alert"></p><div class="full"><button class="btn btn--solid btn--sm" type="submit">'+ic('i-lock')+tx('me.change')+'</button></div></form></div></section>';
    var prefs = '<section class="card"><div class="card__h"><h2 class="card__t">'+tx('me.prefs')+'</h2></div><div class="card__b">'
      + '<div class="set-row"><div><b>'+tx('me.theme')+'</b><small>'+tx('me.themeHint')+'</small></div><div class="seg" role="group" aria-label="'+esc(t('me.theme'))+'">'+['system','light','dark'].map(function(th){ return '<button type="button" data-act="me-theme" data-th="'+th+'" aria-pressed="'+(S.theme===th)+'">'+ic(th==='system'?'i-grid':th==='light'?'i-sun':'i-moon')+tx('th.'+th)+'</button>'; }).join('')+'</div></div>'
      + '</div></section>';
    var demo = '<section class="card"><div class="card__h"><h2 class="card__t">'+tx('me.demo')+'</h2></div><div class="card__b"><div class="set-row"><div><small>'+tx('me.demoHint')+'</small></div><button class="btn btn--danger btn--sm" type="button" data-act="me-restore">'+ic('i-refresh')+tx('me.restore')+'</button></div></div></section>';
    return '<div class="view">'+pageHead('role.'+a.role,'me.title','me.sub','')+'<div class="grid g-2" style="align-items:start"><div class="grid">'+profile+prefs+'</div><div class="grid">'+pw+demo+'</div></div></div>';
  }
};
FORM['me-profile'] = function(){
  var a = S.me, name = $('#meName').value.trim(), phone = $('#mePhone').value.trim(), err = $('#meErr');
  if(name.length < 2){ err.textContent = t('cl.v.name'); $('#meName').focus(); return; }
  if(phone && (!PHONE_RE.test(phone) || digits(phone).length < 7)){ err.textContent = t('cl.v.phone'); $('#mePhone').focus(); return; }
  a.name = name; a.nameAr = $('#meNameAr').value.trim(); a.title = $('#meTitle').value.trim(); a.titleAr = $('#meTitleAr').value.trim(); a.phone = phone;
  commit('account', 'a.me.profile', {});
  var rf = $('#railFoot'); if(rf) rf.innerHTML = railFootHTML();
  err.textContent = ''; toast(t('me.saved'));
};
FORM['me-password'] = function(){
  var a = S.me, p0 = $('#mePw0').value, p1 = $('#mePw1').value, p2 = $('#mePw2').value, err = $('#mePwErr');
  if(p0 !== a.password){ err.textContent = t('me.pwWrong'); $('#mePw0').focus(); return; }
  if(p1.length < 8){ err.textContent = t('cl.v.pw'); $('#mePw1').focus(); return; }
  if(p1 !== p2){ err.textContent = t('me.pwMatch'); $('#mePw2').focus(); return; }
  a.password = p1;
  commit('account', 'a.me.password', {});
  $('#mePw0').value = ''; $('#mePw1').value = ''; $('#mePw2').value = ''; err.textContent = '';
  toast(t('me.pwDone'));
};
ACT['me-theme'] = function(el){ applyTheme(el.getAttribute('data-th')); savePrefs(); renderTbRight(); $$('[data-act="me-theme"]').forEach(function(b){ b.setAttribute('aria-pressed', String(b===el)); }); };
ACT['me-restore'] = function(){
  confirmBox({title:t('me.restore'), text:t('me.restoreQ'), ok:t('me.restore'), danger:true}, function(){
    S.db = seedDB(); saveDB(); S.photos = {}; lsDel(KEY.photos);
    S.f = freshFilters(); Object.keys(PAGE).forEach(pgReset); dropDrafts(); S.chat = {sel:null};
    doSignOut();
    toast(t('me.restored'));
  });
};
