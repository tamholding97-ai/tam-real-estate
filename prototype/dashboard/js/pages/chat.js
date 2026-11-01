/* TAM Real Estate Admin - Live chat with website visitors. */
"use strict";
/* ================= live chat with website visitors =================
   Visitors start a chat from the chat button on the website. Staff answer here, can hand a chat to a
   colleague, close it, or turn it into an inquiry when the visitor is a signed-in client asking about a property. */
function chat(id){ var a = S.db.chats; for(var i=0;i<a.length;i++){ if(a[i].id===id) return a[i]; } return null; }
function chatName(c){ if(!c) return ''; var cl = c.visitor.clientId && client(c.visitor.clientId); return cl ? cl.name : (c.visitor.name || t('ch.guest', {n:c.visitor.no})); }
function chatLast(c){ return c.msgs[c.msgs.length-1]; }
function chatLastFrom(c, who){ for(var i=c.msgs.length-1;i>=0;i--){ if(c.msgs[i].from===who) return c.msgs[i]; } return null; }
function chatLastHuman(c){ for(var i=c.msgs.length-1;i>=0;i--){ if(c.msgs[i].from!=='sys') return c.msgs[i]; } return null; }
function chatWaiting(c){ var m = chatLastHuman(c); return c.status==='open' && !!m && m.from==='v'; }
function chatsWaiting(){ return S.db && S.db.chats ? S.db.chats.filter(chatWaiting) : []; }
function chatWaitSince(c){ var since = null; for(var i=c.msgs.length-1;i>=0;i--){ var m = c.msgs[i]; if(m.from==='s') break; if(m.from==='v') since = m.at; } return since; }
function chatUnread(c){ var r = c.readAt || ''; return c.msgs.filter(function(m){ return m.from==='v' && m.at > r; }).length; }
function chatPage(c){ var p = c.page || {}; if(p.type==='property'){ var l = listing(p.id); return l ? fullName(l) : t('ch.pg.property'); } return t('ch.pg.'+(p.type||'home')); }
function chatFiltered(){
  var f = S.f.ch, q = f.q.trim().toLowerCase();
  return S.db.chats.filter(function(c){
    if(f.st==='waiting' && !chatWaiting(c)) return false;
    if(f.st==='open' && c.status!=='open') return false;
    if(f.st==='closed' && c.status!=='closed') return false;
    if(q){ var hay = [chatName(c), c.visitor.email, c.visitor.phone, chatPage(c)].concat(c.msgs.map(function(m){ return m.text; })).join(' ').toLowerCase(); if(hay.indexOf(q) < 0) return false; }
    return true;
  }).sort(function(a,b){ return chatLast(a).at < chatLast(b).at ? 1 : -1; });
}
function sysLine(m){ var v = {}; Object.keys(m.v||{}).forEach(function(k){ v[k] = k==='who' ? (aName(admin(m.v[k])) || '—') : m.v[k]; }); return t(m.key, v); }
function openChat(id){
  function open(){ S.chat.sel = id; var c = chat(id); if(c && !chatWaiting(c) && S.f.ch.st==='waiting') S.f.ch.st = 'all'; if(S.route!=='chat'){ dropDrafts(); go('chat'); } else keepScroll(renderView); }
  if(S.route!=='chat' && editing()){ confirmLeave(open); return; }
  open();
}

function chatListHTML(list, sel){
  if(!list.length) return '<div class="chat__none">'+emptyHTML('i-chats', S.f.ch.st==='waiting' ? 'ch.none.waiting' : 'ch.none.t', S.f.ch.q ? 'iq.empty.p' : null)+'</div>';
  return list.map(function(c){
    var last = chatLastHuman(c) || chatLast(c), un = chatUnread(c), wait = chatWaiting(c), who = last.from==='s' ? t('ch.you', {name:firstName(aName(admin(last.by)))})+' ' : '';
    return '<button class="citem'+(sel && sel.id===c.id?' is-on':'')+(un?' is-unread':'')+'" type="button" data-act="ch-open" data-id="'+c.id+'" aria-current="'+(sel && sel.id===c.id)+'">'
      + avatar(chatName(c), 'sm', c.id)+'<span class="citem__b"><span class="citem__top"><b>'+bidi(chatName(c))+'</b><small>'+esc(ago(last.at))+'</small></span>'
      + '<span class="citem__msg">'+esc(who)+'<bdi>'+esc(last.from==='sys' ? sysLine(last) : last.text)+'</bdi></span>'
      + '<span class="citem__meta"><span>'+ic('i-pin')+esc(chatPage(c))+'</span>'+(un ? '<span class="nb">'+un+'</span>' : wait ? '<span class="pill pill--new">'+tx('ch.st.waiting')+'</span>' : c.status==='closed' ? '<span class="pill pill--closed">'+tx('ch.st.closed')+'</span>' : '')+'</span></span></button>';
  }).join('');
}
function chatThreadHTML(c){
  var cl = c.visitor.clientId && client(c.visitor.clientId), q = c.inquiryId && inquiry(c.inquiryId), l = c.page && c.page.type==='property' && listing(c.page.id);
  var asg = [['', t('iq.d.unassigned')]].concat(S.db.admins.filter(function(a){ return a.status==='active' || a.id===c.assignee; }).map(function(a){ return [a.id, aName(a)+(a.id===S.me.id?' ('+t('you')+')':'')]; }));
  var head = '<header class="thread__h"><button class="icon-btn icon-btn--sm thread__back" type="button" data-act="ch-back" aria-label="'+esc(t('ch.back'))+'">'+ic('i-chevl','ic-dir')+'</button>'
    + avatar(chatName(c), '', c.id)+'<div class="thread__who"><b>'+bidi(chatName(c))+'</b><small>'+tx(cl ? 'ch.client' : 'ch.guestNote')+' · '+esc(t('ch.started', {t:ago(c.msgs[0].at)}))+'</small></div>'
    + '<div class="thread__acts">'+selectHTML('chAssign', asg, c.assignee||'', 'data-ch="ch-assign" aria-label="'+esc(t('iq.d.assign'))+'"').replace('class="select"','class="select select--sm"')
    + (c.status==='open' ? '<button class="btn btn--line btn--sm" type="button" data-act="ch-close">'+ic('i-check')+tx('ch.close')+'</button>' : '<button class="btn btn--line btn--sm" type="button" data-act="ch-reopen">'+ic('i-refresh')+tx('iq.d.reopen')+'</button>')
    + (can('del') ? '<button class="icon-btn icon-btn--sm icon-btn--danger" type="button" data-act="ch-del" aria-label="'+esc(t('ch.del'))+'" title="'+esc(t('ch.del'))+'">'+ic('i-trash')+'</button>' : '')+'</div></header>';
  var info = '<div class="thread__info"><span>'+ic('i-pin')+esc(chatPage(c))+'</span>'
    + (cl ? contactRow('i-mail', cl.email, 'mailto:'+cl.email, t('iq.d.email'), true)+(cl.phone ? '<a class="btn btn--wa btn--sm" href="'+esc('https://wa.me/'+waNumber(cl.phone))+'" target="_blank" rel="noopener"><svg aria-hidden="true"><use href="#b-wa"/></svg>'+tx('iq.d.whatsapp')+'</a>' : '')+'<button class="more-link" type="button" data-act="open-client" data-id="'+cl.id+'">'+tx('iq.d.openClient')+ic('i-arrow','ic-dir')+'</button>'
         : (c.visitor.phone ? contactRow('i-phone', c.visitor.phone, 'tel:+'+digits(c.visitor.phone), t('cl.col.phone'), true) : '<span class="muted">'+tx('ch.noContact')+'</span>'))
    + (q ? '<button class="pill pill--scheduled pill--nodot" type="button" data-act="open-inq" data-id="'+q.id+'">'+ic('i-chat')+esc(q.ref)+'</button>'
         : (cl && l ? '<button class="btn btn--ghost btn--sm" type="button" data-act="ch-inq">'+ic('i-plus')+tx('ch.toInq')+'</button>' : ''))+'</div>';
  var day = '', msgs = c.msgs.map(function(m){
    var d = isoDay(m.at), sep = d!==day ? '<p class="msg__day"><span>'+esc(d===today() ? t('t.today') : d===addDays(today(),-1) ? t('t.yesterday') : fDayLong(d))+'</span></p>' : ''; day = d;
    if(m.from==='sys') return sep+'<p class="msg--sys">'+bidi(sysLine(m))+' · '+esc(fTime(m.at))+'</p>';
    var mine = m.from==='s';
    return sep+'<div class="msg '+(mine?'msg--s':'msg--v')+'"><div class="msg__b" dir="auto">'+esc(m.text)+'</div><small>'+(mine ? bidi(aName(admin(m.by))||'—')+' · ' : '')+esc(fTime(m.at))+'</small></div>';
  }).join('');
  var replies = (S.db.chatSettings.replies||[]).map(function(r, i){ var s = L(r.t); return [String(i), s.length > 70 ? s.slice(0, 68)+'…' : s]; });
  var comp = c.status==='open'
    ? '<form class="composer" data-form="ch-send" novalidate><label class="sr" for="chText">'+tx('ch.write')+'</label><textarea class="textarea autogrow" id="chText" rows="1" maxlength="1500" placeholder="'+esc(t('ch.write'))+'" dir="auto"></textarea>'
      + '<div class="composer__bar">'+(replies.length ? selectHTML('chReply', [['', t('ch.saved')]].concat(replies), '', 'data-ch="ch-reply" aria-label="'+esc(t('ch.saved'))+'"').replace('class="select"','class="select select--sm"') : '<span></span>')
      + '<span class="hint">'+tx('ch.enter')+'</span><button class="btn btn--solid btn--sm" type="submit">'+ic('i-send','ic-dir')+tx('ch.send')+'</button></div></form>'
    : '<div class="composer composer--closed"><span>'+tx('ch.closedNote')+'</span><button class="btn btn--line btn--sm" type="button" data-act="ch-reopen">'+ic('i-refresh')+tx('iq.d.reopen')+'</button></div>';
  return '<div class="thread">'+head+info+'<div class="thread__msgs" id="chMsgs" tabindex="0" aria-label="'+esc(t('ch.msgs'))+'">'+msgs+'</div>'+comp+'</div>';
}
VIEWS.chat = {
  perm:'chat',
  render: function(){
    var f = S.f.ch, list = chatFiltered(), wide = !(NARROW && NARROW.matches);
    var sel = S.chat.sel ? chat(S.chat.sel) : null;
    if(!sel && wide && list.length) sel = list[0];
    if(sel){ S.chat.sel = sel.id; if(chatUnread(sel)){ sel.readAt = new Date().toISOString(); saveDB(); setTimeout(refreshChrome, 0); } }
    var cnt = {waiting:0, open:0, closed:0, all:S.db.chats.length};
    S.db.chats.forEach(function(c){ if(chatWaiting(c)) cnt.waiting++; if(c.status==='open') cnt.open++; else cnt.closed++; });
    var seg = ['waiting','open','closed','all'].map(function(k){ return '<button type="button" data-act="ch-st" data-k="'+k+'" aria-pressed="'+(f.st===k)+'">'+tx(k==='all'?'all':'ch.st.'+k)+'<span class="n">'+cnt[k]+'</span></button>'; }).join('');
    var set = S.db.chatSettings;
    var acts = '<span class="pill '+(set.on?'pill--good':'pill--muted')+'">'+tx(set.on?'ch.btnOn':'ch.btnOff')+'</span><button class="btn btn--line" type="button" data-act="ch-settings">'+ic('i-sliders')+tx('ch.set.t')+'</button>';
    return '<div class="view">'+pageHead('nav.secWebsite','ch.title','ch.sub', acts)
      + '<p class="infoline">'+ic('i-info')+'<span>'+tx('ch.siteNote')+'</span></p>'
      + '<section class="card chatbox'+(sel?' has-sel':'')+'"><div class="chat__side"><div class="chat__tools"><div class="seg seg--fill" role="group" aria-label="'+esc(t('ch.title'))+'">'+seg+'</div>'
      + '<div class="fsearch">'+ic('i-search')+'<input type="search" id="chQ" placeholder="'+esc(t('ch.search'))+'" aria-label="'+esc(t('ch.search'))+'" value="'+esc(f.q)+'" data-in="ch-q"></div></div>'
      + '<div class="chat__list" id="chList">'+chatListHTML(list, sel)+'</div></div>'
      + '<div class="chat__main">'+(sel ? chatThreadHTML(sel) : emptyHTML('i-chats','ch.pick.t','ch.pick.p'))+'</div></section></div>';
  },
  mount: function(v){ var m = v.querySelector('#chMsgs'); if(m) m.scrollTop = m.scrollHeight; }
};
function chatRefresh(focusComposer){ var y = window.scrollY, txt = $('#chText'), draft = txt ? txt.value : ''; renderView(); window.scrollTo(0, y); var t2 = $('#chText'); if(t2){ t2.value = draft; autoGrow(t2); if(focusComposer) t2.focus(); } }
ACT['ch-st'] = function(el){ S.f.ch.st = el.getAttribute('data-k'); S.chat.sel = null; keepScroll(renderView); };
var chT = null;
IN['ch-q'] = function(el){ clearTimeout(chT); chT = setTimeout(function(){ S.f.ch.q = el.value; S.chat.sel = null; keepScroll(renderView); }, 180); };
ACT['ch-open'] = function(el){ S.chat.sel = el.getAttribute('data-id'); chatRefresh(false); var t2 = $('#chText'); if(t2 && !(NARROW && NARROW.matches)) t2.focus(); else { var b = $('.thread__back'); if(b) b.focus(); } };
ACT['ch-back'] = function(){ var id = S.chat.sel; S.chat.sel = null; keepScroll(renderView); var b = $('[data-act="ch-open"][data-id="'+id+'"]'); if(b) b.focus(); };
FORM['ch-send'] = function(){
  var c = chat(S.chat.sel), ta = $('#chText'); if(!c || !ta) return;
  var text = ta.value.trim(); if(!text){ ta.focus(); return; }
  var now = new Date().toISOString();
  if(!c.assignee){ c.assignee = S.me.id; c.msgs.push({from:'sys', at:now, key:'ch.sys.joined', v:{who:S.me.id}}); }
  c.msgs.push({from:'s', by:S.me.id, at:now, text:text}); c.readAt = now;
  ta.value = '';
  commit();
  chatRefresh(true);
};
document.addEventListener('keydown', function(e){
  if(e.target && e.target.id==='chText' && e.key==='Enter' && !e.shiftKey && !e.isComposing){ e.preventDefault(); FORM['ch-send'](); }
});
CH['ch-reply'] = function(el){
  var r = S.db.chatSettings.replies[+el.value], ta = $('#chText'); el.value = ''; if(!r || !ta) return;
  ta.value = (ta.value.trim() ? ta.value.trim()+' ' : '')+L(r.t); autoGrow(ta); ta.focus();
};
CH['ch-assign'] = function(el){
  var c = chat(S.chat.sel); if(!c) return; var v = el.value || null; if(v===c.assignee) return;
  c.assignee = v; c.msgs.push({from:'sys', at:new Date().toISOString(), key:v ? 'ch.sys.assigned' : 'ch.sys.unassigned', v:v ? {who:v} : {}});
  commit('chat', v ? 'a.ch.assigned' : 'a.ch.unassigned', {name:chatName(c), who:v});
  chatRefresh(false); toast(v ? t('h.assigned',{who:aName(admin(v))}) : t('h.unassigned'));
};
ACT['ch-close'] = function(){
  var c = chat(S.chat.sel); if(!c) return; var now = new Date().toISOString();
  c.status = 'closed'; c.closedAt = now; c.msgs.push({from:'sys', at:now, key:'ch.sys.closed', v:{who:S.me.id}});
  commit('chat', 'a.ch.closed', {name:chatName(c)}); chatRefresh(false); toast(t('ch.closedToast'));
};
ACT['ch-reopen'] = function(){
  var c = chat(S.chat.sel); if(!c) return;
  c.status = 'open'; c.closedAt = null; c.msgs.push({from:'sys', at:new Date().toISOString(), key:'ch.sys.reopened', v:{who:S.me.id}});
  if(S.f.ch.st==='closed') S.f.ch.st = 'open';
  commit('chat', 'a.ch.reopened', {name:chatName(c)}); chatRefresh(true);
};
ACT['ch-del'] = function(){
  if(!can('del')){ toast(t('na.delete'), true); return; }
  var c = chat(S.chat.sel); if(!c) return;
  confirmBox({title:t('ch.del'), text:t('ch.delQ', {name:chatName(c)}), ok:t('delete'), danger:true}, function(){
    S.db.chats = S.db.chats.filter(function(x){ return x.id!==c.id; }); S.chat.sel = null;
    commit('chat', 'a.ch.deleted', {name:chatName(c)}); keepScroll(renderView); toast(t('ch.deleted'));
  });
};
/* a signed-in client asking about a property: keep it with the other requests */
ACT['ch-inq'] = function(){
  var c = chat(S.chat.sel); if(!c || c.inquiryId) return;
  var cl = client(c.visitor.clientId), l = c.page && listing(c.page.id); if(!cl || !l) return;
  var now = new Date().toISOString(), max = 0;
  S.db.inquiries.forEach(function(x){ var n = parseInt(String(x.ref).replace(/\D/g,''), 10); if(n > max) max = n; });
  var text = c.msgs.filter(function(m){ return m.from==='v'; }).map(function(m){ return m.text; }).join('\n');
  var q = {id:uid('q'), ref:'TRE-'+(max+1), clientId:cl.id, kind:'enquiry', property:l.id, propertyName:fullName(l, cl.lang), date:'', time:'', message:text, lang:cl.lang||UI,
           sentAt:c.msgs[0].at, status:'contacted', outcome:null, assignee:c.assignee||S.me.id, schedule:null, notes:[], viaChat:c.id,
           history:[{at:c.msgs[0].at, by:null, type:'received'}, {at:now, by:S.me.id, type:'contacted'}], closedAt:null};
  S.db.inquiries.unshift(q); c.inquiryId = q.id;
  c.msgs.push({from:'sys', at:now, key:'ch.sys.inquiry', v:{ref:q.ref}});
  commit('chat', 'a.ch.inquiry', {ref:q.ref, name:chatName(c)}); chatRefresh(false); toast(t('ch.inqDone', {ref:q.ref}));
};
ACT['ch-settings'] = function(){
  mdOpen({title:t('ch.set.t'), intro:tx('ch.set.intro'), draft:S.db.chatSettings, ok:t('saveChanges'),
    fields:[{k:'on', type:'toggle', label:'ch.set.on', hint:'ch.set.onHint'},
            {k:'hoursOnly', type:'toggle', label:'ch.set.hours', hint:'ch.set.hoursHint'},
            {k:'welcome', type:'bi', label:'ch.set.welcome', req:true, area:true, rows:2, max:200},
            {k:'offline', type:'bi', label:'ch.set.offline', req:true, area:true, rows:2, max:240},
            {k:'replies', type:'rows', label:'ch.set.replies', hint:'ch.set.repliesHint', add:'ch.set.addReply', max:12, item:'ch.set.reply',
              title:function(r){ var s = L(r.t); return s ? (s.length > 48 ? s.slice(0, 46)+'…' : s) : '—'; },
              blank:function(){ return {t:{en:'',ar:''}}; },
              fields:[{k:'t', type:'bi', label:'ch.set.replyText', req:true, area:true, rows:2, max:400}]}],
    onSave:function(d){ S.db.chatSettings = d; commit('chat', 'a.ch.settings', {}); keepScroll(renderView); toast(t('saved')); }});
};
