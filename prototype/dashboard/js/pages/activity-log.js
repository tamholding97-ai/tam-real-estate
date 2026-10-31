/* TAM Real Estate Admin - Activity Log (Super Admin only). */
"use strict";
/* ================= activity log (Super Admin only) ================= */
var AREAS = ['inquiries','chat','clients','properties','content','downloads','media','settings','team','account'];
function whoName(id, lang){ var a = admin(id); if(a) return aName(a, lang); var r = (S.db.removed||[]).filter(function(x){ return x.id===id; })[0]; return r ? ((lang||S.lang)==='ar' && r.nameAr ? r.nameAr : r.name) : '—'; }
function acFiltered(){
  var f = S.f.ac, q = f.q.trim().toLowerCase();
  return S.db.activity.filter(function(e){
    if(f.area!=='all' && e.area!==f.area) return false;
    if(f.who!=='all' && e.by!==f.who) return false;
    if(q && (logLine(e)+' '+whoName(e.by)).toLowerCase().indexOf(q) < 0) return false;
    return true;
  });
}
function acResultsHTML(){
  var list = acFiltered(), shown = list.slice(0, S.pg.ac);
  if(!list.length) return emptyHTML('i-history','ac.empty');
  var rows = shown.map(function(e){ var a = admin(e.by); return '<tr><td><span class="cell-2" title="'+esc(fDateTime(e.at))+'"><span>'+esc(ago(e.at))+'</span><small>'+esc(fDateTime(e.at))+'</small></span></td><td><span class="who">'+avatar(whoName(e.by),'sm',e.by)+'<span><b style="font-weight:500">'+bidi(whoName(e.by))+'</b>'+(a?'<small>'+tx('role.'+a.role)+'</small>':'')+'</span></span></td><td>'+bidi(logLine(e))+'</td><td><span class="pill pill--muted pill--nodot">'+tx('area.'+e.area)+'</span></td></tr>'; }).join('');
  var cards = shown.map(function(e){ return '<div class="mcard"><span class="mcard__top"><span class="who">'+avatar(whoName(e.by),'sm',e.by)+'<span><b>'+bidi(whoName(e.by))+'</b><small>'+esc(ago(e.at))+'</small></span></span></span><span>'+bidi(logLine(e))+'</span></div>'; }).join('');
  return '<div class="tbl-wrap has-m"><table class="tbl"><thead><tr><th>'+tx('ac.col.when')+'</th><th>'+tx('ac.col.who')+'</th><th>'+tx('ac.col.what')+'</th><th>'+tx('ac.col.area')+'</th></tr></thead><tbody>'+rows+'</tbody></table></div><div class="mlist">'+cards+'</div>'+pagerFoot('ac', shown.length, list.length, 'entry');
}
function acRefresh(){ var r=$('#acResults'); if(r) r.innerHTML = acResultsHTML(); }
PAGERS.ac = acRefresh;
VIEWS.activity = {
  perm:'log',
  render: function(){
    var f = S.f.ac;
    var who = [['all', t('ac.whoAll')]].concat(S.db.admins.map(function(a){ return [a.id, aName(a)]; }));
    return '<div class="view">'+pageHead('ac.eyebrow','ac.title','ac.sub','<button class="btn btn--line" type="button" data-act="ac-export">'+ic('i-down')+tx('exportCsv')+'</button>')
      + '<section class="card"><div class="toolbar"><div class="fsearch">'+ic('i-search')+'<input type="search" id="acQ" placeholder="'+esc(t('ac.search'))+'" aria-label="'+esc(t('ac.search'))+'" value="'+esc(f.q)+'" data-in="ac-q"></div>'
      + selectHTML('acArea', [['all',t('ac.areaAll')]].concat(AREAS.map(function(a){ return [a, t('area.'+a)]; })), f.area, 'data-ch="ac-f" data-k="area" aria-label="'+esc(t('ac.col.area'))+'" style="width:auto"').replace('class="select"','class="select select--sm"')
      + selectHTML('acWho', who, f.who, 'data-ch="ac-f" data-k="who" aria-label="'+esc(t('ac.col.who'))+'" style="width:auto"').replace('class="select"','class="select select--sm"')
      + '</div><div id="acResults">'+acResultsHTML()+'</div></section></div>';
  }
};
CH['ac-f'] = function(el){ S.f.ac[el.getAttribute('data-k')] = el.value; pgReset('ac'); acRefresh(); };
var acT = null;
IN['ac-q'] = function(el){ clearTimeout(acT); acT = setTimeout(function(){ S.f.ac.q = el.value; pgReset('ac'); acRefresh(); }, 160); };
ACT['ac-export'] = function(){
  var rows = [['ac.col.when','ac.col.who','tm.col.role','ac.col.area','ac.col.what'].map(function(k){ return t(k); })];
  acFiltered().forEach(function(e){ var a = admin(e.by); rows.push([fDateTime(e.at), whoName(e.by), a?t('role.'+a.role):'', t('area.'+e.area), logLine(e)]); });
  saveFile('tam-activity-log-'+stamp()+'.csv', csv(rows), 'text/csv');
};
