/* TAM Real Estate Admin - Start-up: prepares the photos, loads saved data (or seeds the sample data), then shows sign-in or the dashboard. Must be the last script. */
"use strict";
/* ================= start ================= */
function toBlobURLs(){
  /* data: images become short blob: links once, so lists don't repeat large strings */
  Object.keys(ASSET).forEach(function(k){
    var d = ASSET[k]; if(typeof d!=='string' || d.indexOf('data:')!==0) return;
    try{
      var i = d.indexOf(','), mime = d.slice(5, d.indexOf(';')), bin = atob(d.slice(i+1)), n = bin.length, u = new Uint8Array(n);
      for(var j=0;j<n;j++) u[j] = bin.charCodeAt(j);
      ASSET_SIZE[k] = n;
      ASSET[k] = URL.createObjectURL(new Blob([u], {type:mime}));
    }catch(e){}
  });
}
function boot(){
  toBlobURLs();
  var prefs = lsGet(KEY.prefs) || {};
  applyLang(prefs.lang || 'en');
  applyTheme(prefs.theme || 'system');
  S.photos = lsGet(KEY.photos) || {};
  var db = lsGet(KEY.db);
  var stale = db && !db.dirty && (Date.now() - new Date(db.seededAt).getTime() > 3*DAY);
  if(!db || db.v !== DB_VERSION || stale){ db = seedDB(); S.db = db; saveDB(); }
  else S.db = db;
  var sess = lsGet(KEY.session) || lsGet(KEY.session, true);
  if(sess){ var a = admin(sess.uid); if(a && a.status==='active' && Date.now() - sess.at < 30*DAY) S.me = a; }
  if(S.me){ S.route = parseHash(); renderApp(true); }
  else renderLogin();
}

boot();
