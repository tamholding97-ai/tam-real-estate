/* TAM Real Estate Admin - Overview page. */
"use strict";
/* ================= overview ================= */
function workWeek(){
  var d = new Date(), wd = d.getDay(), td = today();
  var start = wd===5 ? addDays(td, 1) : addDays(td, -((wd+1)%7));
  return {start:start, end:addDays(start, 5)};
}
function monthStart(){ var d = new Date(); return new Date(d.getFullYear(), d.getMonth(), 1); }
VIEWS.overview = {
  render: function(){
    var db = S.db, inq = db.inquiries, me = S.me, hr = new Date().getHours();
    var greet = tx(hr < 12 ? 'ov.morning' : hr < 18 ? 'ov.afternoon' : 'ov.evening', {name:firstName(aName(me))});
    var news = inq.filter(function(q){ return q.status==='new'; }).sort(function(a,b){ return a.sentAt < b.sentAt ? -1 : 1; });
    var td0 = today(), horizon = addDays(td0, 13);
    var upcoming = inq.filter(function(q){ return q.status==='scheduled' && q.schedule && q.schedule.date >= td0 && q.schedule.date <= horizon; }).sort(function(a,b){ return (a.schedule.date+(a.schedule.at||'')) < (b.schedule.date+(b.schedule.at||'')) ? -1 : 1; });
    var ms = monthStart().getTime();
    var newClients = db.clients.filter(function(c){ return new Date(c.createdAt).getTime() >= ms; }).length;
    var dl30 = db.downloads.filter(function(d){ return Date.now() - new Date(d.at).getTime() <= 30*DAY; }).length;
    var oldest = news[0], lateOld = oldest && (Date.now() - new Date(oldest.sentAt).getTime() > DAY);

    var kpis = '<section class="grid g-4 kpis" aria-label="'+esc(t('nav.overview'))+'">'
      + '<button class="card kpi kpi--band" type="button" data-act="go-iq" data-tab="new"><span class="kpi__top"><span class="kpi__l">'+tx('ov.k.new')+'</span><span class="kpi__ic">'+ic('i-chat')+'</span></span><span class="kpi__v">'+news.length+'</span><span class="kpi__foot">'+(oldest ? '<span class="'+(lateOld?'warn-t':'')+'">'+tx('ov.k.newFoot',{ago:ago(oldest.sentAt)})+'</span>' : tx('ov.k.newNone'))+'</span></button>'
      + '<button class="card kpi" type="button" data-act="go-iq" data-tab="scheduled"><span class="kpi__top"><span class="kpi__l">'+tx('ov.k.views')+'</span><span class="kpi__ic">'+ic('i-cal')+'</span></span><span class="kpi__v">'+upcoming.length+'</span><span class="kpi__foot">'+(upcoming.length ? tx('ov.k.viewsFoot',{when:bookedText(upcoming[0].schedule)}) : tx('ov.k.viewsNone'))+'</span></button>'
      + '<a class="card kpi" href="#clients" data-act="nav" data-route="clients" style="text-decoration:none"><span class="kpi__top"><span class="kpi__l">'+tx('ov.k.clients')+'</span><span class="kpi__ic">'+ic('i-users')+'</span></span><span class="kpi__v">'+db.clients.length+'</span><span class="kpi__foot">'+tx('ov.k.clientsFoot',{n:newClients})+'</span></a>'
      + '<a class="card kpi" href="#doc-downloads" data-act="nav" data-route="doc-downloads" style="text-decoration:none"><span class="kpi__top"><span class="kpi__l">'+tx('ov.k.dl')+'</span><span class="kpi__ic">'+ic('i-down')+'</span></span><span class="kpi__v">'+dl30+'</span><span class="kpi__foot">'+tx('ov.k.dlFoot')+'</span></a>'
      + '</section>';

    /* 30-day chart */
    var days = [], td = today();
    for(var i=29;i>=0;i--) days.push(addDays(td, -i));
    var counts = days.map(function(d){ var v=0, e=0; inq.forEach(function(q){ if(isoDay(q.sentAt)===d){ if(q.kind==='viewing') v++; else e++; } }); return {d:d, v:v, e:e}; });
    var total = counts.reduce(function(s,c){ return s+c.v+c.e; }, 0);
    var chart = '<section class="card"><div class="card__h"><div><h2 class="card__t">'+tx('ov.chart.t')+'</h2><p class="card__s">'+tx('ov.chart.s')+' · '+tx('ov.chart.total',{n:num(total)})+'</p></div><div class="legend"><span><i style="background:var(--chart-a)"></i>'+tx('kinds.viewing')+'</span><span><i style="background:var(--chart-b)"></i>'+tx('kinds.enquiry')+'</span></div></div><div class="card__b">'+barChart(counts)+'</div></section>';

    /* status breakdown */
    var stc = {}; STATUSES.forEach(function(s){ stc[s]=0; }); inq.forEach(function(q){ stc[q.status]++; });
    var all = inq.length || 1;
    var stack = '<div class="stack" role="img" aria-label="'+esc(STATUSES.map(function(s){ return t('st.'+s)+': '+stc[s]; }).join(', '))+'">'+STATUSES.map(function(s){ return stc[s] ? '<span class="s-'+s+'" style="flex:'+stc[s]+'"></span>' : ''; }).join('')+'</div>';
    var colors = {new:'var(--teal)', contacted:'var(--accent)', scheduled:'var(--violet)', closed:'var(--mute)'};
    var slist = '<div class="slist">'+STATUSES.map(function(s){ return '<button type="button" data-act="go-iq" data-tab="'+s+'"><i style="background:'+colors[s]+'"></i><span>'+tx('st.'+s)+' <span class="muted small">'+Math.round(stc[s]/all*100)+'%</span></span><b>'+stc[s]+'</b></button>'; }).join('')+'</div>';
    var status = '<section class="card"><div class="card__h"><div><h2 class="card__t">'+tx('ov.status.t')+'</h2><p class="card__s">'+tx('ov.status.s')+' · '+esc(pl('request', inq.length))+'</p></div></div><div class="card__b">'+stack+slist+'</div></section>';

    /* needs a reply: new inquiries and chats waiting for us, oldest first */
    var waiting = news.map(function(q){ return {at:q.sentAt, q:q}; }).concat(chatsWaiting().map(function(c){ return {at:chatWaitSince(c) || chatLast(c).at, c:c}; }))
      .sort(function(a,b){ return a.at < b.at ? -1 : 1; });
    var reply = '<section class="card"><div class="card__h"><div><h2 class="card__t">'+tx('ov.reply.t')+'</h2><p class="card__s">'+tx('ov.reply.s2')+'</p></div><button class="more-link" type="button" data-act="go-iq" data-tab="new">'+tx('nav.inquiries')+ic('i-arrow','ic-dir')+'</button></div><div class="card__b"><div class="rows">'
      + (waiting.length ? waiting.slice(0,6).map(function(w){
          var late = Date.now()-new Date(w.at).getTime() > DAY;
          if(w.c){ var ch = w.c; return '<button class="rowi" type="button" data-act="open-chat" data-id="'+ch.id+'"><span class="rowi__main">'+avatar(chatName(ch),'',ch.id)+'<span class="rowi__t"><b>'+bidi(chatName(ch))+'</b><small>'+tx('ov.chatOn',{p:chatPage(ch)})+'</small></span></span><span class="rowi__side"><span class="'+(late?'late':'')+'">'+esc(ago(w.at))+'</span><span class="pill pill--kind">'+ic('i-chats')+tx('ov.chatPill')+'</span></span></button>'; }
          var q = w.q, c = qClient(q);
          return '<button class="rowi" type="button" data-act="open-inq" data-id="'+q.id+'"><span class="rowi__main">'+avatar(c.name,'',q.clientId)+'<span class="rowi__t"><b>'+bidi(c.name)+'</b><small>'+tx('kind.'+q.kind)+' · '+esc(qProp(q))+'</small></span></span><span class="rowi__side"><span class="'+(late?'late':'')+'">'+esc(ago(q.sentAt))+'</span><span class="ref">'+esc(q.ref)+'</span></span></button>'; }).join('')
        : '<p class="muted">'+tx('ov.reply.none')+'</p>')
      + '</div></div></section>';

    /* viewing schedule */
    var strip = [], sel = S.ov.day;
    var booked = inq.filter(function(q){ return q.status==='scheduled' && q.schedule; });
    for(var j=0;j<14;j++){ strip.push(addDays(td, j)); }
    if(!sel || strip.indexOf(sel) < 0){ sel = td; for(var k=0;k<14;k++){ var dd = strip[k]; if(booked.some(function(q){ return q.schedule.date===dd; })){ sel = dd; break; } } S.ov.day = sel; }
    var stripHTML = '<div class="vstrip">'+strip.map(function(d){
      var n = booked.filter(function(q){ return q.schedule.date===d; }).length, fri = closedDay(d);
      return '<button class="vday'+(d===td?' is-today':'')+(fri?' is-fri':'')+(d===sel?' is-sel':'')+'" type="button" data-act="ov-day" data-d="'+d+'" aria-pressed="'+(d===sel)+'" aria-label="'+esc(fDayLong(d)+(n?' · '+pl('viewing',n):''))+'"><span>'+esc(fWd(d))+'</span><b>'+toDate(d).getDate()+'</b><span class="vd">'+(n?Array(Math.min(n,3)+1).join('<i></i>'):'')+'</span></button>';
    }).join('')+'</div>';
    var dayList = booked.filter(function(q){ return q.schedule.date===sel; }).sort(function(a,b){ return (a.schedule.at||a.schedule.slot) < (b.schedule.at||b.schedule.slot) ? -1 : 1; });
    var listHTML = closedDay(sel) && !dayList.length ? '<p class="muted small" style="margin-top:14px">'+tx('ov.up.fri',{day:wdName(toDate(sel).getDay(), S.lang, true)})+'</p>'
      : dayList.length ? '<div class="rows" style="margin-top:8px">'+dayList.map(function(q){ var c=qClient(q), w=admin(q.schedule.with);
          return '<button class="rowi" type="button" data-act="open-inq" data-id="'+q.id+'"><span class="rowi__main"><span class="pill pill--scheduled pill--nodot tnum">'+esc(q.schedule.at ? fHM(q.schedule.at) : LBLS('slot', q.schedule.slot))+'</span><span class="rowi__t"><b>'+bidi(c.name)+'</b><small>'+esc(qProp(q))+'</small></span></span><span class="rowi__side">'+(w?avatar(aName(w),'sm',w.id):'')+'</span></button>'; }).join('')+'</div>'
      : '<p class="muted small" style="margin-top:14px">'+tx('ov.up.none')+'</p>';
    var sched = '<section class="card"><div class="card__h"><div><h2 class="card__t">'+tx('ov.up.t')+'</h2><p class="card__s">'+(closedDaysText() ? tx('ov.up.s',{days:closedDaysText()}) : tx('ov.up.s2'))+'</p></div></div><div class="card__b">'+stripHTML+'<p class="caps" style="margin-top:16px">'+esc(fDayLong(sel))+'</p>'+listHTML+'</div></section>';

    /* requests by property */
    var since = Date.now() - 90*DAY, byP = {}, gone = 0;
    inq.forEach(function(q){ if(new Date(q.sentAt).getTime() < since) return; if(listing(q.property)) byP[q.property] = (byP[q.property]||0) + 1; else gone++; });
    var rowsP = db.listings.slice().sort(function(a,b){ return (byP[b.id]||0) - (byP[a.id]||0); });
    var maxP = Math.max.apply(null, rowsP.map(function(l){ return byP[l.id]||0; }).concat([gone, 1]));
    var props = '<section class="card card--fill"><div class="card__h"><div><h2 class="card__t">'+tx('ov.props.t')+'</h2><p class="card__s">'+tx('ov.props.s')+'</p></div><a class="more-link" href="#properties" data-act="nav" data-route="properties">'+tx('nav.properties')+ic('i-arrow','ic-dir')+'</a></div><div class="card__b"><div class="hbar">'
      + rowsP.map(function(l){ var n = byP[l.id]||0; return '<div class="hbar__row"><img class="thumb" src="'+photoSrc(l.gallery[0])+'" alt=""><span class="hbar__name"><b>'+esc(fullName(l))+'</b><span class="hbar__track"><span class="hbar__fill" style="width:'+(n/maxP*100)+'%"></span></span></span><span class="hbar__n">'+n+'</span></div>'; }).join('')
      + (gone ? '<div class="hbar__row"><span class="thumb" aria-hidden="true"></span><span class="hbar__name"><b>'+tx('ov.props.gone')+'</b><span class="hbar__track"><span class="hbar__fill" style="width:'+(gone/maxP*100)+'%"></span></span></span><span class="hbar__n">'+gone+'</span></div>' : '')
      + '</div></div>';
    var live = db.listings.filter(function(l){ return l.status!=='hidden'; }).length;
    props += '<div class="card__f"><span class="small muted">'+ic('i-check-circle')+tx('ov.props.onSite',{n:pl('property', live)})+'</span></div></section>';

    /* latest sign-ups */
    var latest = db.clients.slice().sort(function(a,b){ return a.createdAt < b.createdAt ? 1 : -1; }).slice(0,5);
    var signups = '<section class="card"><div class="card__h"><div><h2 class="card__t">'+tx('ov.sign.t')+'</h2><p class="card__s">'+tx('ov.sign.s')+'</p></div><a class="more-link" href="#clients" data-act="nav" data-route="clients">'+tx('seeAll')+ic('i-arrow','ic-dir')+'</a></div><div class="card__b"><div class="rows">'
      + latest.map(function(c){ return '<button class="rowi" type="button" data-act="open-client" data-id="'+c.id+'"><span class="rowi__main">'+avatar(c.name,'',c.id)+'<span class="rowi__t"><b>'+bidi(c.name)+'</b><small class="ltr">'+esc(c.email)+'</small></span></span><span class="rowi__side"><span>'+esc(ago(c.createdAt))+'</span><span class="small">'+tx(c.lang==='ar'?'lang.ar':'lang.en')+'</span></span></button>'; }).join('')
      + '</div></div></section>';

    var head = '<header class="phead"><div><p class="eyebrow">'+esc(fDayLong(td))+'</p><h1 class="ptitle">'+greet+'</h1><p class="psub">'+tx('ov.sub')+'</p></div><div class="phead__acts"><a class="btn btn--line btn--sm" href="https://tam.com.qa/" target="_blank" rel="noopener">'+tx('tb.viewSite')+ic('i-ext','ic-dir')+'</a></div></header>';
    return '<div class="view">'+head+kpis
      + '<div class="grid g-21">'+chart+status+'</div>'
      + '<div class="grid g-21">'+reply+sched+'</div>'
      + '<div class="grid g-21">'+props+signups+'</div></div>';
  },
  mount: function(v){
    var ch = v.querySelector('.chart'); if(!ch) return;
    var tip = ch.querySelector('.ttip'), sc = ch.querySelector('.chart__sc');
    if(sc) sc.scrollLeft = sc.scrollWidth;   /* narrow screens: start at today */
    ch.addEventListener('mousemove', function(e){
      var g = e.target.closest('.col'); if(!g){ tip.classList.remove('is-on'); return; }
      tip.innerHTML = g.getAttribute('data-tip');
      var r = ch.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      var w = tip.offsetWidth; x = Math.min(Math.max(x - w/2, 0), r.width - w);
      tip.style.left = x+'px'; tip.style.top = Math.max(y - tip.offsetHeight - 14, 0)+'px';
      tip.classList.add('is-on');
    });
    ch.addEventListener('mouseleave', function(){ tip.classList.remove('is-on'); });
  }
};
function barChart(counts){
  var W0 = 720, H0 = 230, ml = 28, mr = 6, mt = 10, mb = 28;
  var iw = W0 - ml - mr, ih = H0 - mt - mb, n = counts.length;
  var max = Math.max.apply(null, counts.map(function(c){ return c.v + c.e; }).concat([1]));
  var top = Math.max(4, Math.ceil(max/2)*2);
  var step = iw / n, bw = Math.min(16, step*0.62);
  var s = '<svg viewBox="0 0 '+W0+' '+H0+'" role="img" aria-label="'+esc(t('ov.chart.t'))+'">';
  [0, top/2, top].forEach(function(v){ var y = mt + ih - (v/top)*ih; s += '<line class="gl" x1="'+ml+'" x2="'+(W0-mr)+'" y1="'+y+'" y2="'+y+'"/><text class="ax" x="'+(ml-8)+'" y="'+(y+4)+'" text-anchor="end">'+v+'</text>'; });
  counts.forEach(function(c, i){
    var x = ml + i*step + (step-bw)/2, hv = c.v/top*ih, he = c.e/top*ih, base = mt + ih;
    var tip = '<b>'+esc(fDay(c.d))+'</b>'+esc(t('kinds.viewing'))+': '+c.v+'<br>'+esc(t('kinds.enquiry'))+': '+c.e;
    s += '<g class="col" data-tip="'+esc(tip)+'"><rect class="hit" x="'+(ml+i*step)+'" y="'+mt+'" width="'+step+'" height="'+ih+'"/>';
    if(c.v) s += '<rect class="ba" x="'+x+'" y="'+(base-hv)+'" width="'+bw+'" height="'+hv+'" rx="3"/>';
    if(c.e) s += '<rect class="bb" x="'+x+'" y="'+(base-hv-he-(c.v?2:0))+'" width="'+bw+'" height="'+he+'" rx="3"/>';
    s += '</g>';
    if((n-1-i) % 7 === 0) s += '<text class="ax" x="'+(ml + i*step + step/2)+'" y="'+(H0-8)+'" text-anchor="'+(i===n-1?'end':i===0?'start':'middle')+'">'+esc(i===n-1 ? t('t.today') : fDM(c.d))+'</text>';
  });
  s += '</svg>';
  return '<div class="chart" dir="ltr"><div class="chart__sc">'+s+'</div><div class="ttip" role="presentation"></div></div>';
}
ACT['ov-day'] = function(el){ S.ov.day = el.getAttribute('data-d'); renderView(); };
ACT['go-iq'] = function(el){
  var tab = el.getAttribute('data-tab') || 'all';
  S.f.iq = {tab:tab, kind:'all', prop:'all', asg:'all', q:''}; pgReset('iq');
  go('inquiries');
};
ACT['open-inq'] = function(el){ openDrawer('inquiry', el.getAttribute('data-id')); };
ACT['open-chat'] = function(el){ openChat(el.getAttribute('data-id')); };
ACT['open-client'] = function(el){ openDrawer('client', el.getAttribute('data-id')); };
