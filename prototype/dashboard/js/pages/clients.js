/* TAM Real Estate Admin - Clients page (website accounts) and the client drawer. */
"use strict";
/* ================= clients (website accounts) ================= */
function clFiltered(){
  var f = S.f.cl, q = f.q.trim().toLowerCase();
  var list = S.db.clients.filter(function(c){
    var st = clientStatus(c);
    if(f.st!=='all' && st!==f.st) return false;
    if(q){ var hay = [c.name, c.email, c.phone, digits(c.phone)].join(' ').toLowerCase(); if(hay.indexOf(q) < 0) return false; }
    return true;
  });
  var rc = {}; S.db.inquiries.forEach(function(x){ rc[x.clientId] = (rc[x.clientId]||0) + 1; });
  list.sort(function(a,b){
    if(f.sort==='name') return a.name.localeCompare(b.name, S.lang);
    if(f.sort==='req') return (rc[b.id]||0) - (rc[a.id]||0);
    if(f.sort==='seen') return (b.lastLogin||'') < (a.lastLogin||'') ? -1 : 1;
    return a.createdAt < b.createdAt ? 1 : -1;
  });
  return {list:list, rc:rc};
}
function clStatusPill(c){ var s = clientStatus(c); return '<span class="pill '+(s==='active'?'pill--good':s==='locked'?'pill--warn':'pill--bad')+'">'+tx('cs.'+s)+'</span>'; }
function clResultsHTML(){
  var r = clFiltered(), all = r.list, rc = r.rc;
  if(!all.length) return emptyHTML('i-users','cl.empty.t','iq.empty.p');
  var list = all.slice(0, S.pg.cl);
  var rows = list.map(function(c){
    return '<tr data-open="'+c.id+'" data-act="open-client" data-id="'+c.id+'" tabindex="0">'
      + '<td><span class="who">'+avatar(c.name,'',c.id)+'<span><b>'+bidi(c.name)+'</b><small class="ltr">'+esc(c.email)+'</small></span></span></td>'
      + '<td class="ltr nowrap">'+esc(c.phone)+'</td>'
      + '<td><span class="cell-2"><span>'+esc(fDate(c.createdAt))+'</span><small>'+tx(c.lang==='ar'?'webAr':'webEn')+'</small></span></td>'
      + '<td>'+esc(c.lastLogin ? ago(c.lastLogin) : t('cl.d.never'))+'</td>'
      + '<td class="num">'+(rc[c.id]||0)+'</td>'
      + '<td>'+clStatusPill(c)+'</td></tr>';
  }).join('');
  var cards = list.map(function(c){
    return '<button class="mcard" type="button" data-act="open-client" data-id="'+c.id+'"><span class="mcard__top"><span class="who">'+avatar(c.name,'sm',c.id)+'<span><b>'+bidi(c.name)+'</b><small class="ltr">'+esc(c.email)+'</small></span></span>'+clStatusPill(c)+'</span><span class="mcard__meta"><span class="ltr">'+esc(c.phone)+'</span><span>'+esc(pl('request', rc[c.id]||0))+'</span><span>'+esc(fDate(c.createdAt))+'</span></span></button>';
  }).join('');
  return '<div class="tbl-wrap has-m"><table class="tbl"><thead><tr><th>'+tx('cl.col.client')+'</th><th>'+tx('cl.col.phone')+'</th><th>'+tx('cl.col.joined')+'</th><th>'+tx('cl.col.seen')+'</th><th class="num">'+tx('cl.col.req')+'</th><th>'+tx('cl.col.status')+'</th></tr></thead><tbody>'+rows+'</tbody></table></div><div class="mlist">'+cards+'</div>'
    + pagerFoot('cl', list.length, all.length, 'client');
}
function clSegHTML(){
  var f = S.f.cl;
  return ['all','active','locked','disabled'].map(function(s){
    var n = s==='all' ? S.db.clients.length : S.db.clients.filter(function(c){ return clientStatus(c)===s; }).length;
    return '<button type="button" data-act="cl-st" data-st="'+s+'" aria-pressed="'+(f.st===s)+'">'+(s==='all'?tx('all'):tx('cs.'+s))+'<span class="n">'+n+'</span></button>';
  }).join('');
}
VIEWS.clients = {
  perm:'clients',
  render: function(){
    var cs = S.db.clients, ms = monthStart().getTime();
    var stats = [
      ['cl.stat.total', cs.length],
      ['cl.stat.month', cs.filter(function(c){ return new Date(c.createdAt).getTime() >= ms; }).length],
      ['cl.stat.active', cs.filter(function(c){ return c.lastLogin && Date.now() - new Date(c.lastLogin).getTime() <= 30*DAY; }).length],
      ['cl.stat.locked', cs.filter(function(c){ return clientStatus(c)!=='active'; }).length]
    ];
    var f = S.f.cl;
    return '<div class="view">'
      + pageHead('cl.eyebrow','cl.title','cl.sub', (can('exp')?'<button class="btn btn--line" type="button" data-act="cl-export">'+ic('i-down')+tx('exportCsv')+'</button>':''))
      + '<div class="statline">'+stats.map(function(s){ return '<div class="stat"><small>'+tx(s[0])+'</small><b>'+num(s[1])+'</b></div>'; }).join('')+'</div>'
      + '<section class="card"><div class="toolbar"><div class="seg" role="group" id="clSeg" aria-label="'+esc(t('cl.col.status'))+'">'+clSegHTML()+'</div><div class="grow"></div>'
      +   '<div class="fsearch">'+ic('i-search')+'<input type="search" id="clQ" placeholder="'+esc(t('cl.search'))+'" aria-label="'+esc(t('cl.search'))+'" value="'+esc(f.q)+'" data-in="cl-q"></div>'
      +   selectHTML('clSort', [['new',t('cl.sort.new')],['name',t('cl.sort.name')],['req',t('cl.sort.req')],['seen',t('cl.sort.seen')]], f.sort, 'data-ch="cl-sort" aria-label="'+esc(t('mg.sort'))+'" style="width:auto"').replace('class="select"','class="select select--sm"')
      + '</div><div id="clResults">'+clResultsHTML()+'</div></section></div>';
  }
};
function clRefresh(){ var r=$('#clResults'); if(r){ r.innerHTML = clResultsHTML(); markRows(); } var s=$('#clSeg'); if(s) s.innerHTML = clSegHTML(); }
PAGERS.cl = clRefresh;
ACT['cl-st'] = function(el){ S.f.cl.st = el.getAttribute('data-st'); pgReset('cl'); clRefresh(); };
CH['cl-sort'] = function(el){ S.f.cl.sort = el.value; pgReset('cl'); clRefresh(); };
var clT = null;
IN['cl-q'] = function(el){ clearTimeout(clT); clT = setTimeout(function(){ S.f.cl.q = el.value; pgReset('cl'); clRefresh(); }, 160); };
ACT['cl-export'] = function(){
  var rc = {}; S.db.inquiries.forEach(function(x){ rc[x.clientId] = (rc[x.clientId]||0) + 1; });
  var rows = [['cl.f.name','cl.f.email','cl.f.phone','cl.col.joined','cl.col.seen','cl.col.req','cl.col.status','cl.d.lang','cl.d.consent'].map(function(k){ return t(k); })];
  clFiltered().list.forEach(function(c){ rows.push([c.name, c.email, c.phone, fDateTime(c.createdAt), c.lastLogin?fDateTime(c.lastLogin):'', rc[c.id]||0, t('cs.'+clientStatus(c)), t(c.lang==='ar'?'webAr':'webEn'), c.consent?fDate(c.consentAt||c.createdAt):t('no')]); });
  saveFile('tam-client-accounts-'+stamp()+'.csv', csv(rows), 'text/csv');
  log('clients','a.export',{what:'clients'}); saveDB();
};

/* ----- client drawer ----- */
DRAWERS.client = function(d){
  var c = client(d.id); if(!c) return null;
  var st = clientStatus(c), reqs = clientReqs(c).sort(function(a,b){ return a.sentAt < b.sentAt ? 1 : -1; }), sub = d.sub;
  var meta = clStatusPill(c)+'<span class="pill pill--muted pill--nodot">'+tx(c.lang==='ar'?'webAr':'webEn')+'</span><span class="muted small">'+tx('cl.d.joined')+' '+esc(fDate(c.createdAt))+'</span>';
  var body = '';
  if(sub==='edit'){
    body += '<form class="inline-form" data-form="cl-edit" novalidate><h3 class="card__t" style="font-size:1.1rem">'+tx('cl.d.edit')+'</h3>'
      + '<div class="field"><label for="ceName">'+tx('cl.f.name')+'</label><input class="input" id="ceName" maxlength="120" value="'+esc(c.name)+'" dir="auto"></div>'
      + '<div class="form-grid"><div class="field"><label for="ceEmail">'+tx('cl.f.email')+'</label><input class="input ltr" id="ceEmail" type="email" maxlength="160" value="'+esc(c.email)+'"></div>'
      + '<div class="field"><label for="cePhone">'+tx('cl.f.phone')+'</label><input class="input ltr" id="cePhone" type="tel" maxlength="30" value="'+esc(c.phone)+'"></div></div>'
      + '<p class="err" id="ceErr" role="alert"></p><div class="actions"><button class="btn btn--solid btn--sm" type="submit">'+tx('saveChanges')+'</button><button class="btn btn--ghost btn--sm" type="button" data-act="drawer-sub" data-sub="edit">'+tx('cancel')+'</button></div></form>';
  }
  if(sub==='password'){
    body += '<form class="inline-form" data-form="cl-password" novalidate><h3 class="card__t" style="font-size:1.1rem">'+tx('cl.d.password')+'</h3><p class="hint">'+tx('cl.d.pwHint')+'</p>'
      + '<div class="field"><label for="cpPw">'+tx('cl.d.newPw')+'</label><div style="display:flex;gap:8px"><input class="input ltr" id="cpPw" type="text" autocomplete="off" spellcheck="false" maxlength="200" value="'+esc(genPassword())+'"><button class="btn btn--line btn--sm" type="button" data-act="pw-gen" data-for="cpPw">'+ic('i-refresh')+tx('generate')+'</button></div></div>'
      + '<p class="err" id="cpErr" role="alert"></p><div class="actions"><button class="btn btn--solid btn--sm" type="submit">'+ic('i-key')+tx('cl.d.password')+'</button><button class="btn btn--ghost btn--sm" type="button" data-act="drawer-sub" data-sub="password">'+tx('cancel')+'</button></div></form>';
  }
  if(sub==='delete'){
    body += '<div class="confirm"><p>'+tx('cl.d.deleteQ',{name:c.name})+'</p><div class="actions"><button class="btn btn--danger btn--sm" type="button" data-act="cl-delete">'+ic('i-trash')+tx('cl.d.delete')+'</button><button class="btn btn--ghost btn--sm" type="button" data-act="drawer-sub" data-sub="delete">'+tx('cancel')+'</button></div></div>';
  }
  if(st==='locked') body += '<div class="warnline">'+ic('i-lock')+'<span>'+tx('cl.d.lockedMsg',{t:pl('inMin', Math.max(1, Math.ceil((new Date(c.lockedUntil).getTime()-Date.now())/60e3)))})+' <button class="linkbtn" type="button" data-act="cl-unlock">'+tx('cl.d.unlock')+'</button></span></div>';
  if(st==='disabled') body += '<div class="warnline">'+ic('i-ban')+'<span>'+tx('cl.d.disabledMsg')+' <button class="linkbtn" type="button" data-act="cl-toggle">'+tx('cl.d.enable')+'</button></span></div>';

  var wa = 'https://wa.me/'+waNumber(c.phone);
  body += '<section class="dsec"><h3>'+tx('cl.d.contact')+'</h3><div class="box" style="display:grid;gap:10px">'
    + contactRow('i-mail', c.email, 'mailto:'+c.email, t('cl.f.email'), true)
    + contactRow('i-phone', c.phone, 'tel:+'+digits(c.phone), t('cl.f.phone'), true)
    + '<div><a class="btn btn--wa btn--sm" href="'+esc(wa)+'" target="_blank" rel="noopener"><svg aria-hidden="true"><use href="#b-wa"/></svg>'+tx('cl.d.whatsapp')+'</a></div></div></section>';
  body += '<section class="dsec"><h3>'+tx('cl.d.account')+'</h3><dl class="kv">'
    + '<dt>'+tx('cl.d.joined')+'</dt><dd>'+esc(fDateTime(c.createdAt))+(c.createdBy?' <span class="muted">('+tx('by',{who:aName(admin(c.createdBy))})+')</span>':'')+'</dd>'
    + '<dt>'+tx('cl.d.seen')+'</dt><dd>'+esc(c.lastLogin ? fDateTime(c.lastLogin) : t('cl.d.never'))+'</dd>'
    + '<dt>'+tx('cl.d.lang')+'</dt><dd>'+tx(c.lang==='ar'?'lang.ar':'lang.en')+'</dd>'
    + '<dt>'+tx('cl.d.consent')+'</dt><dd>'+(c.consent?tx('yes')+' · '+esc(fDate(c.consentAt||c.createdAt)):tx('no'))+'</dd></dl></section>';
  body += '<section class="dsec"><h3>'+tx('cl.d.requests')+' <span class="muted">('+reqs.length+')</span></h3>'
    + (reqs.length ? '<div class="rows">'+reqs.map(function(q){ return '<button class="rowi" type="button" data-act="open-inq" data-id="'+q.id+'"><span class="rowi__main"><span class="rowi__t"><b>'+esc(qProp(q))+'</b><small>'+tx('kind.'+q.kind)+' · <span class="ref">'+esc(q.ref)+'</span></small></span></span><span class="rowi__side">'+statusPill(q.status)+'<span>'+esc(fDate(q.sentAt))+'</span></span></button>'; }).join('')+'</div>' : '<p class="muted small">'+tx('cl.d.noReq')+'</p>')
    + '</section>';
  if(can('del') && sub!=='delete') body += '<div><button class="btn btn--ghost btn--sm" type="button" data-act="drawer-sub" data-sub="delete" style="color:var(--bad)">'+ic('i-trash')+tx('cl.d.delete')+'</button></div>';
  var foot = '<button class="btn btn--line btn--sm" type="button" data-act="drawer-sub" data-sub="edit">'+ic('i-edit')+tx('cl.d.edit')+'</button>'
    + '<button class="btn btn--line btn--sm" type="button" data-act="drawer-sub" data-sub="password">'+ic('i-key')+tx('cl.d.password')+'</button>'
    + (st==='disabled' ? '<button class="btn btn--solid btn--sm" type="button" data-act="cl-toggle">'+tx('cl.d.enable')+'</button>' : '<button class="btn btn--line btn--sm" type="button" data-act="cl-toggle">'+ic('i-ban')+tx('cl.d.disable')+'</button>');
  return drawerShell(bidi(c.name), meta, body, foot);
};
function clChanged(key, c){
  commit('clients', key, {name:c.name});
  renderDrawer();
  if(S.route==='clients') { clRefresh(); var v=$('#view .statline'); if(v) renderView(); } else if(S.route==='overview') renderView();
}
ACT['pw-gen'] = function(el){ var i = $('#'+el.getAttribute('data-for')); if(i){ i.value = genPassword(); i.focus(); } };
FORM['cl-edit'] = function(){
  var c = client(S.drawer.id); if(!c) return;
  var name = $('#ceName').value.trim(), email = $('#ceEmail').value.trim().toLowerCase(), phone = $('#cePhone').value.trim(), err = $('#ceErr');
  if(name.length < 2){ err.textContent = t('cl.v.name'); $('#ceName').focus(); return; }
  if(!EMAIL_RE.test(email)){ err.textContent = t('cl.v.email'); $('#ceEmail').focus(); return; }
  if(S.db.clients.some(function(x){ return x.id!==c.id && x.email.toLowerCase()===email; })){ err.textContent = t('cl.v.emailUsed'); $('#ceEmail').focus(); return; }
  if(!PHONE_RE.test(phone) || digits(phone).length < 7){ err.textContent = t('cl.v.phone'); $('#cePhone').focus(); return; }
  c.name = name; c.email = email; c.phone = phone;
  S.drawer.sub = null;
  clChanged('a.cl.edited', c);
  toast(t('saved'));
};
FORM['cl-password'] = function(){
  var c = client(S.drawer.id); if(!c) return;
  var pw = $('#cpPw').value;
  if(pw.length < 8){ $('#cpErr').textContent = t('cl.v.pw'); $('#cpPw').focus(); return; }
  c.password = pw; c.failed = 0; c.lockedUntil = null;
  S.drawer.sub = null;
  clChanged('a.cl.password', c);
  showSecret(t('cl.d.pwSet',{name:c.name}), pw, t('cl.d.pwShow'));
};
function showSecret(title, secret, note){
  openModal({title:title, body:'<div class="secret"><code>'+esc(secret)+'</code>'+copyBtn(secret)+'</div><p class="hint">'+esc(note)+'</p>', foot:'<button class="btn btn--solid" type="button" data-act="modal-close">'+tx('close')+'</button>'});
}
ACT['cl-unlock'] = function(){ var c = client(S.drawer.id); if(!c) return; c.failed = 0; c.lockedUntil = null; clChanged('a.cl.unlocked', c); toast(t('cl.d.unlock')+' · '+c.name); };
ACT['cl-toggle'] = function(){
  var c = client(S.drawer.id); if(!c) return;
  var dis = c.status!=='disabled';
  c.status = dis ? 'disabled' : 'active';
  clChanged(dis ? 'a.cl.disabled' : 'a.cl.enabled', c);
  toast(t(dis ? 'cl.d.disable' : 'cl.d.enable')+' · '+c.name);
};
ACT['cl-delete'] = function(){
  if(!can('del')){ toast(t('na.delete'), true); return; }
  var c = client(S.drawer.id); if(!c) return;
  S.db.inquiries.forEach(function(q){ if(q.clientId===c.id) q.snap = {name:c.name, email:c.email, phone:c.phone}; });
  S.db.clients = S.db.clients.filter(function(x){ return x.id!==c.id; });
  closeDrawer();
  commit('clients', 'a.cl.deleted', {name:c.name});
  renderView();
  toast(t('cl.deleted'));
};
