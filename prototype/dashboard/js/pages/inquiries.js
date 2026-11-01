/* TAM Real Estate Admin - Inquiries page and the inquiry drawer. */
"use strict";
/* ================= inquiries ================= */
function iqFiltered(ignoreTab){
  var f = S.f.iq, q = f.q.trim().toLowerCase();
  return S.db.inquiries.filter(function(x){
    if(!ignoreTab && f.tab!=='all' && x.status!==f.tab) return false;
    if(f.kind!=='all' && x.kind!==f.kind) return false;
    if(f.prop!=='all' && x.property!==f.prop) return false;
    if(f.asg==='me' && x.assignee!==S.me.id) return false;
    if(f.asg==='none' && x.assignee) return false;
    if(f.asg!=='all' && f.asg!=='me' && f.asg!=='none' && x.assignee!==f.asg) return false;
    if(q){ var c = qClient(x); var hay = [x.ref, c.name, c.email, c.phone, x.message, qProp(x,'en'), qProp(x,'ar')].join(' ').toLowerCase(); if(hay.indexOf(q) < 0) return false; }
    return true;
  }).sort(function(a,b){
    if(f.tab==='new') return a.sentAt < b.sentAt ? -1 : 1;
    if(f.tab==='scheduled' && a.schedule && b.schedule) return (a.schedule.date+(a.schedule.at||'')) < (b.schedule.date+(b.schedule.at||'')) ? -1 : 1;
    return a.sentAt < b.sentAt ? 1 : -1;
  });
}
function iqWhen(q){
  if(q.status==='scheduled' && q.schedule) return '<span class="cell-2"><span style="color:var(--violet);font-weight:600">'+esc(dayRel(q.schedule.date))+'</span><small title="'+esc(LBL('slot', q.schedule.slot))+'">'+esc(q.schedule.at ? fHM(q.schedule.at) : LBLS('slot', q.schedule.slot))+'</small></span>';
  if(q.kind==='viewing' && q.date) return '<span class="cell-2"><span>'+esc(fDay(q.date))+'</span><small title="'+esc(slotText(q))+'">'+esc(q.time ? LBLS('slot', q.time) : '')+'</small></span>';
  return '<span class="muted">—</span>';
}
/* on narrower screens the Preferred / booked column folds under the status */
function iqWhenAlt(q){
  if(q.status==='scheduled' && q.schedule) return '<small class="alt-when" style="color:var(--violet)">'+esc(bookedText(q.schedule))+'</small>';
  if(q.status!=='closed' && q.kind==='viewing' && q.date) return '<small class="alt-when">'+esc(t('iq.prefShort',{d:fDay(q.date)}))+'</small>';
  return '';
}
function iqLate(q){ return q.status==='new' && Date.now() - new Date(q.sentAt).getTime() > DAY; }
function iqReceived(q){
  var late = iqLate(q);
  return '<span class="cell-2" title="'+esc(fDateTime(q.sentAt))+'"><span class="'+(late?'late':'')+'">'+esc(ago(q.sentAt))+'</span>'+(late ? '<small class="late">'+tx('iq.noReply')+'</small>' : '<small>'+esc(fDate(q.sentAt))+'</small>')+'</span>';
}
function iqAssignee(a){
  if(!a) return '<span class="av av--sm av--empty" title="'+esc(t('iq.d.unassigned'))+'"><span class="sr">'+tx('iq.d.unassigned')+'</span></span>';
  return '<span class="av-name" title="'+esc(aName(a))+'">'+avatar(aName(a),'sm',a.id)+'<span class="sr">'+bidi(aName(a))+'</span></span>';
}
function iqResultsHTML(){
  var all = iqFiltered();
  if(!all.length) return emptyHTML('i-search','iq.empty.t','iq.empty.p');
  var list = all.slice(0, S.pg.iq);
  var rows = list.map(function(q){
    var c = qClient(q), l = listing(q.property), a = admin(q.assignee);
    return '<tr data-open="'+q.id+'" data-act="open-inq" data-id="'+q.id+'" tabindex="0" class="'+(q.status==='new'?'unread':'')+'">'
      + '<td class="c-client"><span class="who">'+avatar(c.name,'sm',q.clientId)+'<span><b>'+bidi(c.name)+'</b><small class="ltr">'+esc(c.email)+'</small></span></span></td>'
      + '<td class="c-prop"><span class="who who--wrap">'+(l?'<img class="thumb" src="'+photoSrc(l.gallery[0])+'" alt="">':'')+'<span><b style="font-weight:500">'+esc(qProp(q))+'</b></span></span></td>'
      + '<td class="nowrap"><span class="cell-2" style="justify-items:start;gap:3px">'+kindPill(q.kind, true)+'<small class="ref">'+esc(q.ref)+'</small></span></td>'
      + '<td class="nowrap c-when">'+iqWhen(q)+'</td>'
      + '<td class="nowrap">'+iqReceived(q)+'</td>'
      + '<td class="nowrap"><span class="cell-2" style="justify-items:start;gap:3px">'+statusPill(q.status)+iqWhenAlt(q)+'</span></td>'
      + '<td class="c-asg">'+iqAssignee(a)+'</td></tr>';
  }).join('');
  var cards = list.map(function(q){
    var c = qClient(q);
    return '<button class="mcard" type="button" data-act="open-inq" data-id="'+q.id+'"><span class="mcard__top"><span class="who">'+avatar(c.name,'sm',q.clientId)+'<span><b>'+bidi(c.name)+'</b><small>'+esc(qProp(q))+'</small></span></span>'+statusPill(q.status)+'</span><span class="mcard__meta"><span>'+tx('kind.'+q.kind)+'</span><span class="ref">'+esc(q.ref)+'</span><span class="'+(iqLate(q)?'late':'')+'">'+esc(ago(q.sentAt))+'</span>'+(q.status==='scheduled'&&q.schedule?'<span style="color:var(--violet)">'+esc(bookedText(q.schedule))+'</span>':'')+'</span></button>';
  }).join('');
  return '<div class="tbl-wrap has-m has-m-880"><table class="tbl tbl--iq"><thead><tr><th>'+tx('iq.col.client')+'</th><th>'+tx('iq.col.property')+'</th><th>'+tx('iq.col.type')+'</th><th class="c-when">'+tx('iq.col.when')+'</th><th>'+tx('iq.col.received')+'</th><th>'+tx('iq.col.status')+'</th><th class="c-asg" title="'+esc(t('iq.col.owner'))+'"><span class="sr">'+tx('iq.col.owner')+'</span>'+ic('i-user')+'</th></tr></thead><tbody>'+rows+'</tbody></table></div><div class="mlist mlist-880">'+cards+'</div>'
    + pagerFoot('iq', list.length, all.length, 'inquiry');
}
function iqTabsHTML(){
  var base = iqFiltered(true), f = S.f.iq;
  return ['all'].concat(STATUSES).map(function(s){
    var n = s==='all' ? base.length : base.filter(function(q){ return q.status===s; }).length;
    return '<button type="button" data-act="iq-tab" data-tab="'+s+'" aria-pressed="'+(f.tab===s)+'">'+(s==='all'?tx('all'):tx('st.'+s))+'<span class="n">'+n+'</span></button>';
  }).join('');
}
VIEWS.inquiries = {
  perm:'inq',
  render: function(){
    var f = S.f.iq;
    var propOpts = [['all', t('iq.propAll')]].concat(S.db.listings.map(function(l){ return [l.id, fullName(l)]; }));
    var asgOpts = [['all', t('iq.asgAll')],['me', t('iq.asgMe')],['none', t('iq.asgNone')]].concat(S.db.admins.filter(function(a){ return a.id!==S.me.id; }).map(function(a){ return [a.id, aName(a)]; }));
    return '<div class="view">'
      + pageHead('iq.eyebrow','iq.title','iq.sub', can('exp') ? '<button class="btn btn--line" type="button" data-act="iq-export">'+ic('i-down')+tx('exportCsv')+'</button>' : '')
      + '<section class="card">'
      +   '<div class="toolbar"><div class="seg" role="group" aria-label="'+esc(t('iq.col.status'))+'" id="iqTabs">'+iqTabsHTML()+'</div></div>'
      +   '<div class="toolbar">'
      +     '<div class="fsearch">'+ic('i-search')+'<input type="search" id="iqQ" placeholder="'+esc(t('iq.search'))+'" aria-label="'+esc(t('iq.search'))+'" value="'+esc(f.q)+'" data-in="iq-q"></div>'
      +     selectHTML('iqKind', [['all',t('iq.kindAll')],['viewing',t('kinds.viewing')],['enquiry',t('kinds.enquiry')]], f.kind, 'data-ch="iq-f" data-k="kind" aria-label="'+esc(t('iq.col.type'))+'" style="width:auto"').replace('class="select"','class="select select--sm"')
      +     selectHTML('iqProp', propOpts, f.prop, 'data-ch="iq-f" data-k="prop" aria-label="'+esc(t('iq.col.property'))+'" style="width:auto;max-width:260px"').replace('class="select"','class="select select--sm"')
      +     selectHTML('iqAsg', asgOpts, f.asg, 'data-ch="iq-f" data-k="asg" aria-label="'+esc(t('iq.col.owner'))+'" style="width:auto"').replace('class="select"','class="select select--sm"')
      +   '</div>'
      +   '<div id="iqResults">'+iqResultsHTML()+'</div>'
      + '</section></div>';
  }
};
function iqRefresh(){ var r=$('#iqResults'); if(r){ r.innerHTML = iqResultsHTML(); markRows(); } var tb=$('#iqTabs'); if(tb) tb.innerHTML = iqTabsHTML(); }
PAGERS.iq = iqRefresh;
ACT['iq-tab'] = function(el){ S.f.iq.tab = el.getAttribute('data-tab'); pgReset('iq'); iqRefresh(); };
CH['iq-f'] = function(el){ S.f.iq[el.getAttribute('data-k')] = el.value; pgReset('iq'); iqRefresh(); };
var iqT = null;
IN['iq-q'] = function(el){ clearTimeout(iqT); iqT = setTimeout(function(){ S.f.iq.q = el.value; pgReset('iq'); iqRefresh(); }, 160); };
document.addEventListener('keydown', function(e){ if(e.key==='Enter' && e.target && e.target.matches && e.target.matches('tr[data-open]')){ e.preventDefault(); e.target.click(); } });
ACT['iq-export'] = function(){
  var rows = [['csv.ref','csv.received','iq.col.type','iq.col.status','iq.d.outcome','iq.col.client','iq.d.email','cl.col.phone','iq.col.property','iq.d.prefDate','iq.d.prefTime','iq.d.booked','iq.sch.who','iq.col.owner','iq.d.message','cl.d.lang'].map(function(k){ return t(k); })];
  iqFiltered().forEach(function(q){
    var c = qClient(q), a = admin(q.assignee), sc = q.schedule;
    rows.push([q.ref, fDateTime(q.sentAt), t('kind.'+q.kind), t('st.'+q.status), q.outcome?LBL('outcome', q.outcome):'', c.name, c.email, c.phone, qProp(q), q.date||'', q.time?LBL('slot', q.time):'', sc?(sc.date+' '+(sc.at||LBL('slot', sc.slot))):'', sc&&sc.with?aName(admin(sc.with)):'', a?aName(a):'', q.message||'', t(q.lang==='ar'?'webAr':'webEn')]);
  });
  saveFile('tam-inquiries-'+stamp()+'.csv', csv(rows), 'text/csv');
  log('inquiries','a.export',{what:'inquiries'}); saveDB();
};

/* ----- the inquiry drawer ----- */
function iqMessage(q){
  var c = qClient(q), lang = q.lang==='ar' ? 'ar' : 'en', me = S.me;
  var p = qProp(q, lang), first = firstName(c.name), meName = aName(me, lang);
  if(q.status==='scheduled' && q.schedule) return tl('tpl.booked', lang, {first:first, p:p, date:fDay(q.schedule.date, lang), time:q.schedule.at ? fHM(q.schedule.at, lang) : LBL('slot', q.schedule.slot, lang), me:meName});
  if(q.kind==='viewing') return tl('tpl.viewing', lang, {first:first, me:meName, p:p, date:q.date ? fDay(q.date, lang) : '', slot:q.time ? LBL('slot', q.time, lang) : ''});
  return tl('tpl.enquiry', lang, {first:first, me:meName, p:p});
}
function histLine(h){
  var v = {};
  if(h.type==='received'){ return t('h.received', {name:'—'}); }
  if(h.type==='assigned') return t('h.assigned', {who:aName(admin(h.who))||'—'});
  if(h.type==='unassigned') return t('h.unassigned');
  if(h.type==='contacted') return t('h.contacted');
  if(h.type==='scheduled') return t('h.scheduled', logVars({when:h.when}));
  if(h.type==='closed') return t('h.closed', {oc:LBL('outcome', h.oc)});
  if(h.type==='reopened') return t('h.reopened');
  if(h.type==='note') return t('h.note');
  return '';
}
DRAWERS.inquiry = function(d){
  var q = inquiry(d.id); if(!q) return null;
  var c = qClient(q), cl = client(q.clientId), l = listing(q.property), sub = d.sub;
  var meta = '<span class="ref">'+esc(q.ref)+'</span>'+kindPill(q.kind)+statusPill(q.status)+(q.status==='closed'&&q.outcome?'<span class="pill pill--muted pill--nodot">'+esc(LBL('outcome', q.outcome))+'</span>':'')+'<span class="muted small">'+esc(ago(q.sentAt))+'</span>';
  var body = '';

  /* inline forms */
  if(sub==='schedule'){
    var dflt = q.schedule ? q.schedule.date : (q.date && q.date >= today() ? q.date : today());
    for(var k=0; k<7 && closedDay(dflt); k++) dflt = addDays(dflt, 1);
    var whoOpts = S.db.admins.filter(function(a){ return a.status==='active'; }).map(function(a){ return [a.id, aName(a)]; });
    body += '<form class="inline-form" data-form="iq-schedule" novalidate><h3 class="card__t" style="font-size:1.1rem">'+tx('iq.sch.title')+'</h3>'
      + '<div class="form-grid"><div class="field"><label for="schDate">'+tx('iq.sch.date')+'</label><input class="input" id="schDate" type="date" min="'+today()+'" value="'+dflt+'" data-ch="sch-date" required></div>'
      + '<div class="field"><label for="schSlot">'+tx('iq.sch.slot')+'</label>'+selectHTML('schSlot', listOpts('slot', q.schedule ? q.schedule.slot : q.time), q.schedule ? q.schedule.slot : (q.time||LKEYS('slot')[0]))+'</div>'
      + '<div class="field"><label for="schAt">'+tx('iq.sch.exact')+' <small>('+tx('optional')+')</small></label><input class="input" id="schAt" type="time" step="900" value="'+esc(q.schedule&&q.schedule.at||'')+'"></div>'
      + '<div class="field"><label for="schWho">'+tx('iq.sch.who')+'</label>'+selectHTML('schWho', whoOpts, q.schedule ? q.schedule.with : (q.assignee||S.me.id))+'</div>'
      + '<div class="field full"><label for="schNote">'+tx('iq.sch.note')+' <small>('+tx('optional')+')</small></label><textarea class="textarea" id="schNote" rows="2" maxlength="600" style="min-height:70px"></textarea></div></div>'
      + '<p class="warnline" id="schFri"'+(closedDay(dflt)?'':' hidden')+'>'+ic('i-alert')+'<span>'+tx('iq.sch.fri',{day:wdName(toDate(dflt).getDay(), S.lang, true), days:L(S.db.contact.days)})+'</span></p><p class="err" id="schErr" role="alert"></p>'
      + '<div class="actions"><button class="btn btn--solid btn--sm" type="submit">'+ic('i-cal')+tx('iq.sch.save')+'</button><button class="btn btn--ghost btn--sm" type="button" data-act="drawer-sub" data-sub="schedule">'+tx('cancel')+'</button></div></form>';
  }
  if(sub==='close'){
    body += '<form class="inline-form" data-form="iq-close" novalidate><h3 class="card__t" style="font-size:1.1rem">'+tx('iq.cl.title')+'</h3>'
      + '<div class="field"><label for="clOc">'+tx('iq.d.outcome')+'</label>'+selectHTML('clOc', listOpts('outcome'), q.kind==='viewing' ? (q.schedule ? 'done' : 'noresp') : 'answered')+'</div>'
      + '<div class="field"><label for="clNote">'+tx('iq.cl.note')+' <small>('+tx('optional')+')</small></label><textarea class="textarea" id="clNote" rows="2" maxlength="600" style="min-height:70px"></textarea></div>'
      + '<div class="actions"><button class="btn btn--solid btn--sm" type="submit">'+ic('i-check')+tx('iq.d.closeReq')+'</button><button class="btn btn--ghost btn--sm" type="button" data-act="drawer-sub" data-sub="close">'+tx('cancel')+'</button></div></form>';
  }
  if(sub==='delete'){
    body += '<div class="confirm"><p>'+tx('iq.delQ',{ref:q.ref})+'</p><div class="actions"><button class="btn btn--danger btn--sm" type="button" data-act="iq-delete">'+ic('i-trash')+tx('iq.del')+'</button><button class="btn btn--ghost btn--sm" type="button" data-act="drawer-sub" data-sub="delete">'+tx('cancel')+'</button></div></div>';
  }

  /* client */
  body += '<section class="dsec"><h3>'+tx('iq.d.client')+'</h3><div class="box" style="display:grid;gap:10px">'
    + '<div class="who">'+avatar(c.name,'',q.clientId)+'<span><b>'+bidi(c.name)+'</b><small>'+(cl ? tx(cl.lang==='ar'?'webAr':'webEn') : tx('iq.d.accountGone'))+'</small></span></div>'
    + (c.email ? contactRow('i-mail', c.email, 'mailto:'+c.email, t('iq.d.email'), true) : '')
    + (c.phone ? contactRow('i-phone', c.phone, 'tel:'+digits(c.phone).replace(/^/,'+'), t('cl.col.phone'), true) : '')
    + (cl ? '<div><button class="more-link" type="button" data-act="open-client" data-id="'+cl.id+'">'+tx('iq.d.openClient')+ic('i-arrow','ic-dir')+'</button></div>' : '')
    + '</div></section>';

  /* property */
  body += '<section class="dsec"><h3>'+tx('iq.d.property')+'</h3><div class="prop-mini">'+(l?'<img class="thumb thumb--lg" src="'+photoSrc(l.gallery[0])+'" alt="">':'')+'<span><b>'+esc(qProp(q))+'</b><small>'+(l ? esc(L(l.area))+' · '+esc(priceLine(l)) : tx('iq.d.listingGone'))+'</small>'+(l?'<button class="more-link" type="button" data-act="edit-listing" data-id="'+l.id+'">'+tx('iq.d.openListing')+ic('i-arrow','ic-dir')+'</button>':'')+'</span></div></section>';

  /* request */
  var req = '<dl class="kv">';
  if(q.kind==='viewing') req += '<dt>'+tx('iq.d.prefDate')+'</dt><dd>'+(q.date?esc(fDayLong(q.date)):'—')+'</dd><dt>'+tx('iq.d.prefTime')+'</dt><dd>'+esc(slotText(q)||'—')+'</dd>';
  if(q.schedule) req += '<dt>'+tx('iq.d.booked')+'</dt><dd><b style="color:var(--violet)">'+esc(fDayLong(q.schedule.date))+' · '+esc(q.schedule.at ? fHM(q.schedule.at) : LBL('slot', q.schedule.slot))+'</b>'+(q.schedule.with?' <span class="muted">'+tx('iq.d.with',{who:aName(admin(q.schedule.with))})+'</span>':'')+'</dd>';
  req += '</dl>';
  body += '<section class="dsec"><h3>'+tx('iq.d.request')+'</h3>'+req
    + (q.message ? '<div class="quote" dir="auto">'+esc(q.message)+'<small>'+tx('iq.d.sentFrom',{lang:t(q.lang==='ar'?'webAr':'webEn'), date:fDateTime(q.sentAt)})+'</small></div>' : '<p class="muted small">'+tx('iq.d.noMsg')+' '+tx('iq.d.sentFrom',{lang:t(q.lang==='ar'?'webAr':'webEn'), date:fDateTime(q.sentAt)})+'</p>')
    + '</section>';

  /* reply */
  if(q.status!=='closed' && c.phone){
    var msg = iqMessage(q), lang = q.lang==='ar' ? 'ar' : 'en';
    var wa = 'https://wa.me/'+waNumber(c.phone)+'?text='+encodeURIComponent(msg);
    var mail = 'mailto:'+encodeURIComponent(c.email||'')+'?subject='+encodeURIComponent(tl('tpl.subject', lang, {p:qProp(q, lang)}))+'&body='+encodeURIComponent(msg);
    body += '<section class="dsec"><h3>'+tx('iq.d.reply',{name:H('<span class="nm">'+bidi(firstName(c.name))+'</span>')})+'</h3><p class="hint">'+tx('iq.d.replyNote',{lang:t(lang==='ar'?'lang.ar':'lang.en')})+'</p>'
      + '<div class="quote" dir="'+(lang==='ar'?'rtl':'ltr')+'" lang="'+lang+'"'+(lang==='ar'?' style="font-family:var(--f-ar)"':'')+'>'+esc(msg)+'</div>'
      + '<div class="actions"><a class="btn btn--wa btn--sm" href="'+esc(wa)+'" target="_blank" rel="noopener"><svg aria-hidden="true"><use href="#b-wa"/></svg>'+tx('iq.d.whatsapp')+'</a>'
      + (c.email?'<a class="btn btn--line btn--sm" href="'+esc(mail)+'">'+ic('i-mail')+tx('iq.d.email')+'</a>':'')
      + '<button class="btn btn--ghost btn--sm" type="button" data-act="copy" data-copy="'+esc(msg)+'">'+ic('i-copy')+tx('iq.d.copyMsg')+'</button></div></section>';
  }

  /* assignment */
  var asgOpts = [['', t('iq.d.unassigned')]].concat(S.db.admins.filter(function(a){ return a.status==='active' || a.id===q.assignee; }).map(function(a){ return [a.id, aName(a)+(a.id===S.me.id?' ('+t('you')+')':'')]; }));
  body += '<section class="dsec"><h3><label for="iqAssign">'+tx('iq.d.assign')+'</label></h3>'+selectHTML('iqAssign', asgOpts, q.assignee||'', 'data-ch="iq-assign"')+'</section>';

  /* notes */
  body += '<section class="dsec"><h3>'+tx('iq.d.notes')+'</h3><p class="hint" style="margin-top:-6px">'+tx('iq.d.notesHint')+'</p>'
    + q.notes.map(function(n){ var a=admin(n.by); return '<div class="note"><p dir="auto">'+esc(n.text)+'</p><small>'+bidi(aName(a)||'—')+' · '+esc(fDateTime(n.at))+'</small></div>'; }).join('')
    + '<form data-form="iq-note" style="display:grid;gap:8px"><label class="sr" for="iqNote">'+tx('iq.d.notePh')+'</label><textarea class="textarea" id="iqNote" rows="2" maxlength="1000" placeholder="'+esc(t('iq.d.notePh'))+'" style="min-height:72px" dir="auto"></textarea><div><button class="btn btn--line btn--sm" type="submit">'+ic('i-plus')+tx('iq.d.addNote')+'</button></div></form></section>';

  /* history */
  body += '<section class="dsec"><h3>'+tx('iq.d.history')+'</h3><div class="timeline">'
    + q.history.slice().reverse().map(function(h){ var a = admin(h.by); var line = h.type==='received' ? t('h.received',{name:c.name}) : histLine(h); return '<div class="tl"><i></i><div><p>'+bidi(line)+'</p><small>'+esc(fDateTime(h.at))+(a?' · '+bidi(aName(a)):'')+'</small></div></div>'; }).join('')
    + '</div></section>';

  if(can('del') && sub!=='delete') body += '<div><button class="btn btn--ghost btn--sm" type="button" data-act="drawer-sub" data-sub="delete" style="color:var(--bad)">'+ic('i-trash')+tx('iq.del')+'</button></div>';

  /* footer actions by status */
  var foot = '';
  if(q.status==='new') foot += '<button class="btn btn--solid btn--sm" type="button" data-act="iq-contacted">'+ic('i-check')+tx('iq.d.markContacted')+'</button>';
  if(q.status!=='closed') foot += '<button class="btn btn--line btn--sm" type="button" data-act="drawer-sub" data-sub="schedule">'+ic('i-cal')+tx(q.schedule && q.status==='scheduled' ? 'iq.d.reschedule' : 'iq.d.schedule')+'</button>'
    + '<button class="btn btn--line btn--sm" type="button" data-act="drawer-sub" data-sub="close">'+tx('iq.d.closeReq')+'</button>';
  else foot += '<button class="btn btn--line btn--sm" type="button" data-act="iq-reopen">'+ic('i-refresh')+tx('iq.d.reopen')+'</button>';

  return drawerShell(bidi(c.name), meta, body, foot);
};
function priceLine(l, lang){
  var p = l.price || {}, parts = [];
  if(l.purposes.indexOf('rent')>-1 && p.rent) parts.push(tl('p.rentFrom', lang||S.lang)+' '+money(p.rent, lang)+' '+tl('p.perMonth', lang||S.lang));
  if(l.purposes.indexOf('buy')>-1 && p.buy) parts.push(tl('p.buyFrom', lang||S.lang)+' '+moneyShort(p.buy, lang));
  return parts.join(' · ') || tl('p.onRequest', lang||S.lang);
}
function iqChanged(q, area, key, v){
  commit(area||'inquiries', key, v);
  renderDrawer();
  if(S.route==='inquiries') iqRefresh(); else if(S.route==='overview' || S.route==='clients') renderView();
}
ACT['iq-contacted'] = function(){
  var q = inquiry(S.drawer.id); if(!q) return;
  q.status = 'contacted'; q.history.push({at:new Date().toISOString(), by:S.me.id, type:'contacted'});
  if(!q.assignee){ q.assignee = S.me.id; q.history.push({at:new Date().toISOString(), by:S.me.id, type:'assigned', who:S.me.id}); }
  S.drawer.sub = null;
  iqChanged(q, 'inquiries', 'a.inq.contacted', {ref:q.ref});
  toast(t('st.contacted')+' · '+q.ref);
};
CH['sch-date'] = function(el){ var w=$('#schFri'); if(!w) return; var c = !!el.value && closedDay(el.value); w.hidden = !c; if(c){ var sp = w.querySelector('span'); if(sp) sp.textContent = t('iq.sch.fri',{day:wdName(toDate(el.value).getDay(), S.lang, true), days:L(S.db.contact.days)}); } };
FORM['iq-schedule'] = function(){
  var q = inquiry(S.drawer.id); if(!q) return;
  var date = $('#schDate').value, err = $('#schErr');
  if(!date || date < today()){ err.textContent = t('iq.sch.past'); $('#schDate').setAttribute('aria-invalid','true'); $('#schDate').focus(); return; }
  var sc = {date:date, slot:$('#schSlot').value, at:$('#schAt').value||'', with:$('#schWho').value, note:$('#schNote').value.trim()};
  var now = new Date().toISOString();
  q.schedule = sc; q.status = 'scheduled'; q.outcome = null;
  if(!q.assignee){ q.assignee = sc.with; q.history.push({at:now, by:S.me.id, type:'assigned', who:sc.with}); }
  q.history.push({at:now, by:S.me.id, type:'scheduled', when:{date:sc.date, slot:sc.slot, at:sc.at}});
  if(sc.note){ q.notes.push({id:uid('n'), by:S.me.id, at:now, text:sc.note}); }
  S.drawer.sub = null;
  iqChanged(q, 'inquiries', 'a.inq.scheduled', {ref:q.ref, when:{date:sc.date, slot:sc.slot, at:sc.at}});
  toast(t('h.scheduled', logVars({when:{date:sc.date, slot:sc.slot, at:sc.at}})));
};
FORM['iq-close'] = function(){
  var q = inquiry(S.drawer.id); if(!q) return;
  var oc = $('#clOc').value, note = $('#clNote').value.trim(), now = new Date().toISOString();
  q.status = 'closed'; q.outcome = oc; q.closedAt = now;
  q.history.push({at:now, by:S.me.id, type:'closed', oc:oc});
  if(note) q.notes.push({id:uid('n'), by:S.me.id, at:now, text:note});
  S.drawer.sub = null;
  iqChanged(q, 'inquiries', 'a.inq.closed', {ref:q.ref, oc:oc});
  toast(t('h.closed',{oc:LBL('outcome', oc)}));
};
ACT['iq-reopen'] = function(){
  var q = inquiry(S.drawer.id); if(!q) return;
  q.status = q.schedule && q.schedule.date >= today() ? 'scheduled' : 'contacted'; q.outcome = null; q.closedAt = null;
  q.history.push({at:new Date().toISOString(), by:S.me.id, type:'reopened'});
  iqChanged(q, 'inquiries', 'a.inq.reopened', {ref:q.ref});
};
CH['iq-assign'] = function(el){
  var q = inquiry(S.drawer.id); if(!q) return;
  var v = el.value || null; if(v===q.assignee) return;
  q.assignee = v;
  q.history.push({at:new Date().toISOString(), by:S.me.id, type:v?'assigned':'unassigned', who:v});
  iqChanged(q, 'inquiries', v ? 'a.inq.assigned' : 'a.inq.unassigned', v ? {ref:q.ref, who:v} : {ref:q.ref});
  toast(v ? t('h.assigned',{who:aName(admin(v))}) : t('h.unassigned'));
};
FORM['iq-note'] = function(){
  var q = inquiry(S.drawer.id); if(!q) return;
  var ta = $('#iqNote'), text = ta.value.trim(); if(!text){ ta.focus(); return; }
  var now = new Date().toISOString();
  q.notes.push({id:uid('n'), by:S.me.id, at:now, text:text});
  q.history.push({at:now, by:S.me.id, type:'note'});
  iqChanged(q, 'inquiries', 'a.inq.note', {ref:q.ref});
};
ACT['iq-delete'] = function(){
  if(!can('del')){ toast(t('na.delete'), true); return; }
  var q = inquiry(S.drawer.id); if(!q) return;
  S.db.inquiries = S.db.inquiries.filter(function(x){ return x.id!==q.id; });
  closeDrawer();
  commit('inquiries', 'a.inq.deleted', {ref:q.ref});
  if(S.route==='inquiries') iqRefresh(); else renderView();
  toast(t('iq.deleted',{ref:q.ref}));
};
