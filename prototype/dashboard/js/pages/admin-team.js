/* TAM Real Estate Admin - Admin Team (Super Admin only): staff accounts and permissions. */
"use strict";
/* ================= admin team (Super Admin only) ================= */
/* names in the activity log are kept in both languages */
function aNames(a){ return {en:a.name, ar:a.nameAr||a.name}; }
function activeSupers(){ return S.db.admins.filter(function(a){ return a.role==='superadmin' && a.status==='active'; }); }
function permMatrixHTML(){
  var rows = [['perm.overview',1,1],['perm.inq',1,1],['perm.clients',1,1],['perm.content',1,1],['perm.media',1,1],['perm.contact',1,1],['perm.export',1,1],['perm.delete',1,0],['perm.lists',1,0],['perm.settings',1,0],['perm.team',1,0],['perm.log',1,0]];
  return '<div class="tbl-wrap"><table class="perm"><thead><tr><th></th><th><span class="role role--superadmin">'+tx('role.superadmin')+'</span></th><th><span class="role role--admin">'+tx('role.admin')+'</span></th></tr></thead><tbody>'
    + rows.map(function(r){ return '<tr><td>'+tx(r[0])+'</td><td class="y">'+ic('i-check')+'<span class="sr">'+tx('yes')+'</span></td><td class="'+(r[2]?'y':'n')+'">'+(r[2]?ic('i-check')+'<span class="sr">'+tx('yes')+'</span>':ic('i-dash')+'<span class="sr">'+tx('no')+'</span>')+'</td></tr>'; }).join('')
    + '</tbody></table></div>';
}
VIEWS.users = {
  perm:'team',
  render: function(){
    var list = S.db.admins.slice().sort(function(a,b){ return (a.status==='disabled')-(b.status==='disabled') || (a.role==='superadmin'?0:1)-(b.role==='superadmin'?0:1) || a.name.localeCompare(b.name); });
    var rows = list.map(function(a){
      return '<tr data-open="'+a.id+'" data-act="open-admin" data-id="'+a.id+'" tabindex="0"><td><span class="who">'+avatar(aName(a),'',a.id)+'<span><b>'+bidi(aName(a))+(a.id===S.me.id?' <span class="pill pill--muted pill--nodot" style="margin-inline-start:4px">'+tx('you')+'</span>':'')+'</b><small class="ltr">'+esc(a.email)+'</small></span></span></td>'
        + '<td><span class="role role--'+a.role+'">'+tx('role.'+a.role)+'</span></td><td>'+esc(aTitle(a))+'</td><td>'+esc(a.lastLogin?ago(a.lastLogin):'—')+'</td>'
        + '<td><span class="pill '+(a.status==='active'?'pill--good':'pill--bad')+'">'+tx('tm.'+a.status)+'</span></td></tr>';
    }).join('');
    var cards = list.map(function(a){ return '<button class="mcard" type="button" data-act="open-admin" data-id="'+a.id+'"><span class="mcard__top"><span class="who">'+avatar(aName(a),'sm',a.id)+'<span><b>'+bidi(aName(a))+'</b><small>'+esc(aTitle(a))+'</small></span></span><span class="role role--'+a.role+'">'+tx('role.'+a.role)+'</span></span><span class="mcard__meta"><span class="ltr">'+esc(a.email)+'</span><span>'+tx('tm.'+a.status)+'</span></span></button>'; }).join('');
    return '<div class="view">'+pageHead('tm.eyebrow','tm.title','tm.sub','<button class="btn btn--solid" type="button" data-act="tm-add">'+ic('i-userplus')+tx('tm.add')+'</button>')
      + '<section class="card"><div class="tbl-wrap has-m"><table class="tbl"><thead><tr><th>'+tx('tm.col.person')+'</th><th>'+tx('tm.col.role')+'</th><th>'+tx('tm.col.title')+'</th><th>'+tx('tm.col.seen')+'</th><th>'+tx('tm.col.status')+'</th></tr></thead><tbody>'+rows+'</tbody></table></div><div class="mlist">'+cards+'</div></section>'
      + '<section class="card"><div class="card__h"><div><h2 class="card__t">'+tx('tm.perm.t')+'</h2><p class="card__s">'+tx('tm.perm.s')+'</p></div></div><div class="card__b">'+permMatrixHTML()+'</div></section></div>';
  }
};
ACT['open-admin'] = function(el){ openDrawer('admin', el.getAttribute('data-id')); };
DRAWERS.admin = function(d){
  if(!can('team')) return null;
  var a = admin(d.id); if(!a) return null;
  var self = a.id===S.me.id, sub = d.sub, lastSuper = a.role==='superadmin' && a.status==='active' && activeSupers().length<=1;
  var open = S.db.inquiries.filter(function(q){ return q.assignee===a.id && q.status!=='closed'; }).length;
  var meta = '<span class="role role--'+a.role+'">'+tx('role.'+a.role)+'</span><span class="pill '+(a.status==='active'?'pill--good':'pill--bad')+'">'+tx('tm.'+a.status)+'</span>'+(self?'<span class="pill pill--muted pill--nodot">'+tx('you')+'</span>':'');
  var body = '';
  if(sub==='edit'){
    body += '<form class="inline-form" data-form="tm-edit" novalidate><h3 class="card__t" style="font-size:1.1rem">'+tx('cl.d.edit')+'</h3><div class="form-grid">'
      + '<div class="field"><label for="teName">'+tx('tm.f.name')+'</label><input class="input" id="teName" maxlength="80" value="'+esc(a.name)+'"></div>'
      + '<div class="field"><label for="teNameAr">'+tx('tm.f.nameAr')+'</label><input class="input ar-text" id="teNameAr" dir="rtl" lang="ar" maxlength="80" value="'+esc(a.nameAr||'')+'"></div>'
      + '<div class="field"><label for="teTitle">'+tx('tm.f.title')+'</label><input class="input" id="teTitle" maxlength="80" value="'+esc(a.title||'')+'"></div>'
      + '<div class="field"><label for="teTitleAr">'+tx('tm.f.titleAr')+'</label><input class="input ar-text" id="teTitleAr" dir="rtl" lang="ar" maxlength="80" value="'+esc(a.titleAr||'')+'"></div>'
      + '<div class="field"><label for="tePhone">'+tx('tm.f.phone')+'</label><input class="input ltr" id="tePhone" type="tel" maxlength="30" value="'+esc(a.phone||'')+'"></div>'
      + '<div class="field"><label for="teRole">'+tx('tm.f.role')+'</label>'+selectHTML('teRole', [['admin',t('role.admin')],['superadmin',t('role.superadmin')]], a.role, (self||lastSuper)?'disabled':'')+'</div></div>'
      + ((self||lastSuper)?'<p class="hint">'+tx(self?'tm.self':'tm.lastSuper')+'</p>':'')
      + '<p class="err" id="teErr" role="alert"></p><div class="actions"><button class="btn btn--solid btn--sm" type="submit">'+tx('saveChanges')+'</button><button class="btn btn--ghost btn--sm" type="button" data-act="drawer-sub" data-sub="edit">'+tx('cancel')+'</button></div></form>';
  }
  if(sub==='password'){
    body += '<form class="inline-form" data-form="tm-password" novalidate><h3 class="card__t" style="font-size:1.1rem">'+tx('tm.resetPw')+'</h3><div class="field"><label for="tpPw">'+tx('cl.d.newPw')+'</label><div style="display:flex;gap:8px"><input class="input ltr" id="tpPw" type="text" spellcheck="false" maxlength="200" value="'+esc(genPassword())+'"><button class="btn btn--line btn--sm" type="button" data-act="pw-gen" data-for="tpPw">'+ic('i-refresh')+tx('generate')+'</button></div></div><p class="err" id="tpErr" role="alert"></p>'
      + '<div class="actions"><button class="btn btn--solid btn--sm" type="submit">'+ic('i-key')+tx('tm.resetPw')+'</button><button class="btn btn--ghost btn--sm" type="button" data-act="drawer-sub" data-sub="password">'+tx('cancel')+'</button></div></form>';
  }
  if(sub==='remove'){
    body += '<div class="confirm"><p>'+tx('tm.removeQ',{name:aName(a)})+'</p><div class="actions"><button class="btn btn--danger btn--sm" type="button" data-act="tm-remove">'+ic('i-trash')+tx('tm.remove')+'</button><button class="btn btn--ghost btn--sm" type="button" data-act="drawer-sub" data-sub="remove">'+tx('cancel')+'</button></div></div>';
  }
  body += '<section class="dsec"><h3>'+tx('tm.d.contact')+'</h3><div class="box" style="display:grid;gap:10px">'+contactRow('i-mail', a.email, 'mailto:'+a.email, t('tm.f.email'), true)+(a.phone?contactRow('i-phone', a.phone, 'tel:+'+digits(a.phone), t('tm.f.phone'), true):'')+'</div></section>'
    + '<section class="dsec"><h3>'+tx('tm.d.account')+'</h3><dl class="kv"><dt>'+tx('tm.col.title')+'</dt><dd>'+esc(aTitle(a)||'—')+'</dd><dt>'+tx('tm.d.created')+'</dt><dd>'+esc(fDate(a.createdAt))+(a.createdBy?' <span class="muted">('+tx('by',{who:aName(admin(a.createdBy))})+')</span>':'')+'</dd><dt>'+tx('tm.col.seen')+'</dt><dd>'+esc(a.lastLogin?fDateTime(a.lastLogin):'—')+'</dd><dt>'+tx('tm.d.handled')+'</dt><dd>'+open+'</dd></dl></section>';
  if(self) body += '<p class="infoline">'+ic('i-alert')+'<span>'+tx('tm.self')+'</span></p>';
  else if(lastSuper) body += '<p class="infoline">'+ic('i-alert')+'<span>'+tx('tm.lastSuper')+'</span></p>';
  var foot = '<button class="btn btn--line btn--sm" type="button" data-act="drawer-sub" data-sub="edit">'+ic('i-edit')+tx('cl.d.edit')+'</button>'
    + '<button class="btn btn--line btn--sm" type="button" data-act="drawer-sub" data-sub="password">'+ic('i-key')+tx('tm.resetPw')+'</button>';
  if(!self && !lastSuper){
    foot += a.status==='active' ? '<button class="btn btn--line btn--sm" type="button" data-act="tm-toggle">'+ic('i-ban')+tx('tm.disable')+'</button>' : '<button class="btn btn--solid btn--sm" type="button" data-act="tm-toggle">'+tx('tm.enable')+'</button>';
    foot += '<button class="btn btn--danger btn--sm" type="button" data-act="drawer-sub" data-sub="remove">'+ic('i-trash')+tx('tm.remove')+'</button>';
  }
  return drawerShell(bidi(aName(a)), meta, body, foot);
};
function tmChanged(key, v){ commit('team', key, v); renderDrawer(); renderView(); }
FORM['tm-edit'] = function(){
  var a = admin(S.drawer.id); if(!a) return;
  var name = $('#teName').value.trim(), err = $('#teErr');
  if(name.length < 2){ err.textContent = t('cl.v.name'); $('#teName').focus(); return; }
  var phone = $('#tePhone').value.trim();
  if(phone && (!PHONE_RE.test(phone) || digits(phone).length < 7)){ err.textContent = t('cl.v.phone'); $('#tePhone').focus(); return; }
  var roleEl = $('#teRole'), newRole = roleEl.disabled ? a.role : roleEl.value, roleChanged = newRole!==a.role;
  a.name = name; a.nameAr = $('#teNameAr').value.trim(); a.title = $('#teTitle').value.trim(); a.titleAr = $('#teTitleAr').value.trim(); a.phone = phone; a.role = newRole;
  S.drawer.sub = null;
  if(roleChanged) log('team','a.tm.role',{name:aNames(a), role:a.role});
  tmChanged('a.tm.edited', {name:aNames(a)});
  if(a.id===S.me.id){ var rf=$('#railFoot'); if(rf) rf.innerHTML = railFootHTML(); }
  toast(t('saved'));
};
FORM['tm-password'] = function(){
  var a = admin(S.drawer.id); if(!a) return;
  var pw = $('#tpPw').value; if(pw.length < 8){ $('#tpErr').textContent = t('cl.v.pw'); $('#tpPw').focus(); return; }
  a.password = pw; delete S.db.lock[a.email.toLowerCase()];
  S.drawer.sub = null;
  tmChanged('a.tm.password', {name:aNames(a)});
  showSecret(t('tm.pwFor',{name:aName(a)}), pw, t('tm.pwShow',{name:firstName(aName(a))}));
};
ACT['tm-toggle'] = function(){
  var a = admin(S.drawer.id); if(!a || a.id===S.me.id) return;
  if(a.role==='superadmin' && a.status==='active' && activeSupers().length<=1){ toast(t('tm.lastSuper'), true); return; }
  a.status = a.status==='active' ? 'disabled' : 'active';
  tmChanged(a.status==='disabled' ? 'a.tm.disabled' : 'a.tm.enabled', {name:aNames(a)});
  toast(t(a.status==='disabled'?'tm.disable':'tm.enable')+' · '+aName(a));
};
ACT['tm-remove'] = function(){
  var a = admin(S.drawer.id); if(!a || a.id===S.me.id) return;
  if(a.role==='superadmin' && a.status==='active' && activeSupers().length<=1){ toast(t('tm.lastSuper'), true); return; }
  S.db.admins = S.db.admins.filter(function(x){ return x.id!==a.id; });
  S.db.removed = S.db.removed || []; S.db.removed.push({id:a.id, name:a.name, nameAr:a.nameAr});
  S.db.inquiries.forEach(function(q){ if(q.assignee===a.id) q.assignee = null; });
  closeDrawer();
  commit('team','a.tm.removed',{name:aNames(a)});
  renderView(); toast(t('tm.removed',{name:aName(a)}));
};
ACT['tm-add'] = function(){
  var pw = genPassword();
  openModal({title:t('tm.add'), body:'<form class="form-grid" data-form="tm-add-form" novalidate>'
      + '<div class="field"><label for="taName">'+tx('tm.f.name')+'</label><input class="input" id="taName" maxlength="80" autocomplete="off"></div>'
      + '<div class="field"><label for="taNameAr">'+tx('tm.f.nameAr')+' <small>('+tx('optional')+')</small></label><input class="input ar-text" id="taNameAr" dir="rtl" lang="ar" maxlength="80" autocomplete="off"></div>'
      + '<div class="field"><label for="taTitle">'+tx('tm.f.title')+'</label><input class="input" id="taTitle" maxlength="80" autocomplete="off"></div>'
      + '<div class="field"><label for="taRole">'+tx('tm.f.role')+'</label>'+selectHTML('taRole', [['admin',t('role.admin')],['superadmin',t('role.superadmin')]], 'admin')+'</div>'
      + '<div class="field"><label for="taEmail">'+tx('tm.f.email')+'</label><input class="input ltr" id="taEmail" type="email" maxlength="120" placeholder="name@tam.com.qa" autocomplete="off"></div>'
      + '<div class="field"><label for="taPhone">'+tx('tm.f.phone')+' <small>('+tx('optional')+')</small></label><input class="input ltr" id="taPhone" type="tel" maxlength="30" autocomplete="off"></div>'
      + '<div class="field full"><label for="taPw">'+tx('cl.f.tempPw')+'</label><div style="display:flex;gap:8px"><input class="input ltr" id="taPw" type="text" spellcheck="false" maxlength="200" value="'+esc(pw)+'"><button class="icon-btn" type="button" data-act="pw-gen" data-for="taPw" aria-label="'+esc(t('generate'))+'">'+ic('i-refresh')+'</button></div></div>'
      + '<p class="err full" id="taErr" role="alert"></p><button type="submit" hidden></button></form>',
    foot:'<button class="btn btn--line" type="button" data-act="modal-close">'+tx('cancel')+'</button><button class="btn btn--solid" type="button" data-act="modal-ok">'+ic('i-userplus')+tx('tm.add')+'</button>',
    onOk:function(){ return addAdmin(); }});
};
FORM['tm-add-form'] = function(){ ACT['modal-ok'](); };
function addAdmin(){
  var name = $('#taName').value.trim(), email = $('#taEmail').value.trim().toLowerCase(), phone = $('#taPhone').value.trim(), pw = $('#taPw').value, err = $('#taErr');
  function fail(k, el){ err.textContent = t(k); el.setAttribute('aria-invalid','true'); el.focus(); return false; }
  $$('#modalRoot [aria-invalid]').forEach(function(x){ x.removeAttribute('aria-invalid'); });
  if(name.length < 2) return fail('cl.v.name', $('#taName'));
  if(!EMAIL_RE.test(email) || S.db.admins.some(function(a){ return a.email.toLowerCase()===email; })) return fail('tm.v.email', $('#taEmail'));
  if(phone && (!PHONE_RE.test(phone) || digits(phone).length < 7)) return fail('cl.v.phone', $('#taPhone'));
  if(pw.length < 8) return fail('cl.v.pw', $('#taPw'));
  var a = {id:uid('a'), name:name, nameAr:$('#taNameAr').value.trim(), email:email, phone:phone, title:$('#taTitle').value.trim(), titleAr:'', role:$('#taRole').value, status:'active', password:pw, createdAt:new Date().toISOString(), createdBy:S.me.id, lastLogin:null, seenAt:new Date().toISOString()};
  S.db.admins.push(a);
  commit('team','a.tm.created',{name:aNames(a), role:a.role});
  renderView();
  showSecret(t('tm.created',{name:aName(a)}), pw, t('tm.pwShow',{name:firstName(aName(a))}));
  return true;
}
