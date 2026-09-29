
  // ---------- Sync: this browser's progress <-> the signed-in account ----------
  // Every fn-* key the site writes is timestamped when it changes. When you're signed in,
  // changed keys are sent to /api/progress a moment later; on load the account's copy is
  // pulled and merged (XP, chapters read, watch time, scores and history are combined so
  // nothing done on another device is lost; everything else: the newer copy wins).
  var SYNC_META_KEY = 'fn-sync-meta';
  var dpSyncMeta = dpLoad(SYNC_META_KEY, {}) || {};
  var dpSyncDirty = {};
  var dpSyncActive = false, dpSyncTimer = null, dpSyncBusy = null, dpSyncSuppress = false;
  var dpStoreSet = Storage.prototype.setItem, dpStoreRemove = Storage.prototype.removeItem, dpStoreGet = Storage.prototype.getItem;

  function dpSyncTouched(k){
    dpSyncMeta[k] = Date.now();
    try { dpStoreSet.call(localStorage, SYNC_META_KEY, JSON.stringify(dpSyncMeta)); } catch(e){}
    if(dpSyncActive){ dpSyncDirty[k] = 1; dpSyncSchedule(); }
  }
  (function(){
    var isLocal = function(store){ try { return store === window.localStorage; } catch(e){ return false; } };
    Storage.prototype.setItem = function(k, v){
      var track = !dpSyncSuppress && dpSyncable(k) && isLocal(this);
      var prev = null;
      if(track){ try { prev = dpStoreGet.call(this, k); } catch(e){} }
      dpStoreSet.call(this, k, v);
      if(track && prev !== String(v)) dpSyncTouched(k);
    };
    Storage.prototype.removeItem = function(k){
      var track = !dpSyncSuppress && dpSyncable(k) && isLocal(this);
      var had = false;
      if(track){ try { had = dpStoreGet.call(this, k) !== null; } catch(e){} }
      dpStoreRemove.call(this, k);
      if(track && had) dpSyncTouched(k);
    };
  })();

  // ----- merging: the pure merge code lives in early_sync.js (it also runs before the app starts) -----
  var DP_SYNC_SKIP = DPSync.SKIP, dpSyncable = DPSync.syncable, dpJson = DPSync.json, dpCanon = DPSync.canon, dpIsObj = DPSync.isObj,
    dpMergeDeep = DPSync.mergeDeep, dpUnionBy = DPSync.unionBy, DP_MERGERS = DPSync.mergers, dpMergeValue = DPSync.mergeValue;

  function dpSyncSummary(){
    var yt = 0, ud = 0;
    bookmarkRows.forEach(function(r){ if(!r.watched) return; var k = dpKindOf(r); if(k === 'youtube') yt++; if(k === 'udemy') ud++; });
    var badges = dpBadges();
    return {
      xp: dpProg.total, level: dpLevelInfo(dpProg.total).level, streak: dpStreak(), bestStreak: dpBestStreak(),
      docsRead: dpReadChapters().length, videosWatched: yt, coursesFinished: yt + ud,
      testsPassed: dpVideoTestStats().passed, examsTaken: dpProg.stats.examsTaken || 0, bestExam: dpProg.stats.bestExamPct || 0,
      badges: badges.filter(function(b){ return b.ok; }).length
    };
  }
  function dpSyncSchedule(){
    clearTimeout(dpSyncTimer);
    dpSyncTimer = setTimeout(dpSyncPush, 5000);
  }
  function dpSyncPush(extra){
    clearTimeout(dpSyncTimer);
    if(!dpSyncActive) return Promise.resolve();
    var items = extra || {};
    Object.keys(dpSyncDirty).forEach(function(k){
      var v = null; try { v = localStorage.getItem(k); } catch(e){}
      items[k] = {v: v === null ? '' : v, t: dpSyncMeta[k] || Date.now()};
    });
    dpSyncDirty = {};
    var body = {items: items, summary: dpSyncSummary()};
    var run = function(){ return dpApi('POST', '/api/progress', body).then(function(r){ if(!r.ok && r.status !== 401){ Object.keys(items).forEach(function(k){ dpSyncDirty[k] = 1; }); } }); };
    dpSyncBusy = (dpSyncBusy || Promise.resolve()).then(run, run);
    return dpSyncBusy;
  }
  function dpSyncFlush(){ return dpSyncActive ? dpSyncPush() : Promise.resolve(); }
  function dpSyncStop(){ dpSyncActive = false; clearTimeout(dpSyncTimer); dpSyncDirty = {}; }

  // Coming back from Google/GitHub: keep the page covered until the account's progress is merged in,
  // so the one-time reload after the merge doesn't look like a random refresh.
  var dpSyncCovered = false;
  try { dpSyncCovered = sessionStorage.getItem('dp-signing-in') === '1'; sessionStorage.removeItem('dp-signing-in'); } catch(e){}
  if(dpSyncCovered){
    document.documentElement.classList.add('dp-sync-cover');
    setTimeout(function(){ dpSyncUncover(); }, 8000);
  }
  function dpSyncUncover(){ document.documentElement.classList.remove('dp-sync-cover'); }
  var dpSyncSettling = false;   // true until the account's copy has been merged in (no badge alerts meanwhile)
  function dpSyncStart(){
    if(!dpMe) return;
    dpSyncSettling = true;
    dpApi('GET', '/api/progress').then(function(res){
      if(!res.ok){ dpSyncSettling = false; dpSyncUncover(); dpMaybeWelcome(); return; }
      var server = (res.data && res.data.items) || {};
      var pulled;
      dpSyncSuppress = true;
      try { pulled = DPSync.pull(server, String(dpMe.username), dpSyncMeta, Date.now()); } finally { dpSyncSuppress = false; }
      var push = pulled.push, changedLocal = pulled.changedLocal;
      try { dpStoreSet.call(localStorage, SYNC_META_KEY, JSON.stringify(dpSyncMeta)); localStorage.setItem('fn-sync-owner', String(dpMe.username)); } catch(e){}
      dpSyncActive = true;
      dpSyncPush(push).then(function(){
        if(typeof dpUploadLocalReviews === 'function') dpUploadLocalReviews();
        var reloading = false;
        if(changedLocal){
          var last = 0; try { last = parseInt(sessionStorage.getItem('dp-sync-reload') || '0', 10); } catch(e){}
          if(Date.now() - last > 15000){
            try { sessionStorage.setItem('dp-sync-reload-keys', pulled.changedKeys.join(',')); } catch(e){}
            try { sessionStorage.setItem('dp-sync-reload', String(Date.now())); sessionStorage.setItem('dp-sync-toast', '1'); sessionStorage.setItem('dp-signing-in', '1'); } catch(e){}
            reloading = true;
            location.reload();
          }
        }
        if(!reloading){ dpSyncUncover(); dpSyncSettling = false; if(typeof dpCheckMilestones === 'function') dpCheckMilestones(); dpMaybeWelcome(); }
      });
    });
  }
  window.addEventListener('pagehide', function(){
    if(!dpSyncActive || !Object.keys(dpSyncDirty).length) return;
    var items = {};
    Object.keys(dpSyncDirty).forEach(function(k){ var v = null; try { v = localStorage.getItem(k); } catch(e){} items[k] = {v: v === null ? '' : v, t: dpSyncMeta[k] || Date.now()}; });
    try { fetch('/api/progress', {method: 'POST', credentials: 'same-origin', keepalive: true, headers: {'Content-Type': 'application/json'}, body: JSON.stringify({items: items, summary: dpSyncSummary()})}); } catch(e){}
  });
  document.addEventListener('visibilitychange', function(){ if(document.hidden) dpSyncFlush(); });
  (function(){
    var t0 = null; try { t0 = sessionStorage.getItem('dp-sync-toast'); sessionStorage.removeItem('dp-sync-toast'); } catch(e){}
  })();
