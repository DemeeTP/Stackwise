
  // ---------- Sync: this browser's progress <-> the signed-in account ----------
  // Every fn-* key the site writes is timestamped when it changes. When you're signed in,
  // changed keys are sent to /api/progress a moment later; on load the account's copy is
  // pulled and merged (XP, chapters read, watch time, scores and history are combined so
  // nothing done on another device is lost; everything else: the newer copy wins).
  var SYNC_META_KEY = 'fn-sync-meta';
  var DP_SYNC_SKIP = {'fn-page': 1, 'fn-edit-mode': 1, 'fn-edit-undo-stack': 1, 'fn-content-overrides': 1, 'fn-sync-meta': 1, 'fn-channels-v1': 1,
    'fn-static-version': 1, 'fn-avatar-v1': 1, 'fn-profile-v1': 1, 'fn-profile-banner': 1, 'fn-theme': 1, 'fn-src-kind': 1, 'fn-src-all': 1,
    'fn-src-level': 1, 'fn-src-sort': 1, 'fn-exam-history-open': 1, 'fn-essay-history-open': 1, 'fn-learn-content-version': 1,
    'fn-bookmarks-dismissed': 1, 'fn-auth-hint': 1, 'fn-was-member': 1, 'fn-sync-owner': 1, 'fn-cs-view': 1};
  function dpSyncable(k){
    if(typeof k !== 'string' || k.indexOf('fn-') !== 0 || DP_SYNC_SKIP[k]) return false;
    if(k.indexOf('fn-content-overrides') === 0 || k.indexOf('fn-reviews-uploaded') === 0 || k.indexOf('fn-edit') === 0) return false;
    return /^fn-[A-Za-z0-9-]{1,60}$/.test(k);
  }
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

  // ----- merging -----
  function dpJson(s){ try { return JSON.parse(s); } catch(e){ return undefined; } }
  // Same data, written the same way (key order ignored), so a merge that changes nothing is seen as no change.
  function dpCanon(s){
    var v = dpJson(s);
    if(v === undefined) return s;
    var norm = function(x){
      if(Array.isArray(x)) return x.map(norm);
      if(x && typeof x === 'object'){ var o = {}; Object.keys(x).sort().forEach(function(k){ o[k] = norm(x[k]); }); return o; }
      return x;
    };
    return JSON.stringify(norm(v));
  }
  function dpIsObj(o){ return o && typeof o === 'object' && !Array.isArray(o); }
  function dpMergeDeep(a, b){
    // numbers: bigger, booleans: either, strings: a (the newer), objects: key by key, arrays: union of simple values
    if(dpIsObj(a) && dpIsObj(b)){
      var out = {};
      Object.keys(b).forEach(function(k){ out[k] = b[k]; });
      Object.keys(a).forEach(function(k){ out[k] = (k in b) ? dpMergeDeep(a[k], b[k]) : a[k]; });
      return out;
    }
    if(typeof a === 'number' && typeof b === 'number') return Math.max(a, b);
    if(typeof a === 'boolean' && typeof b === 'boolean') return a || b;
    if(Array.isArray(a) && Array.isArray(b)){
      if(a.concat(b).every(function(x){ return x === null || typeof x !== 'object'; })){
        var seen = {}, res = [];
        a.concat(b).forEach(function(x){ var key = typeof x + ':' + x; if(!seen[key]){ seen[key] = 1; res.push(x); } });
        return res;
      }
      return a.length >= b.length ? a : b;
    }
    return a === undefined ? b : a;
  }
  function dpUnionBy(a, b, keyFn, max){
    var seen = {}, out = [];
    (a || []).concat(b || []).forEach(function(x){ var k = keyFn(x); if(!seen[k]){ seen[k] = 1; out.push(x); } });
    out.sort(function(x, y){ return (y.ts || 0) - (x.ts || 0); });
    return max ? out.slice(0, max) : out;
  }
  var DP_MERGERS = {
    'fn-xp-v1': function(a, b){
      var o = {};
      o.once = dpMergeDeep(a.once || {}, b.once || {});
      Object.keys(o.once).forEach(function(k){ o.once[k] = Math.min((a.once || {})[k] || Infinity, (b.once || {})[k] || Infinity); });
      o.days = dpMergeDeep(a.days || {}, b.days || {});
      o.dayXp = dpMergeDeep(a.dayXp || {}, b.dayXp || {});
      o.stats = dpMergeDeep(a.stats || {}, b.stats || {});
      o.log = dpUnionBy(a.log, b.log, function(x){ return x.ts + '|' + x.why; }, 120);
      o.first = Math.min(a.first || Date.now(), b.first || Date.now());
      o.last = Math.max(a.last || 0, b.last || 0);
      var dayTotal = 0; Object.keys(o.dayXp).forEach(function(k){ dayTotal += o.dayXp[k] || 0; });
      o.total = Math.max(a.total || 0, b.total || 0, dayTotal);
      return o;
    },
    'fn-docs-read': function(a, b){ var o = dpMergeDeep(a, b); Object.keys(o).forEach(function(k){ o[k] = Math.min(a[k] || Infinity, b[k] || Infinity); }); return o; },
    'fn-watch-v1': function(a, b){
      var o = {};
      Object.keys(b).forEach(function(k){ o[k] = b[k]; });
      Object.keys(a).forEach(function(k){
        var x = a[k], y = b[k];
        if(!y){ o[k] = x; return; }
        var newer = (x.ts || 0) >= (y.ts || 0) ? x : y;
        o[k] = {pos: newer.pos, max: Math.max(x.max || 0, y.max || 0), dur: x.dur || y.dur, ts: Math.max(x.ts || 0, y.ts || 0), done: !!(x.done || y.done)};
      });
      return o;
    },
    'fn-bookmarks-rows-v2': function(a, b){
      if(!Array.isArray(a) || !Array.isArray(b)) return Array.isArray(a) ? a : b;
      var key = function(r){ return r.libKey || String(r.resource || r.title || '').trim().toLowerCase(); };
      var byKey = {}; b.forEach(function(r){ byKey[key(r)] = r; });
      var have = {};
      var out = a.map(function(r){ var k = key(r); have[k] = 1; var s = byKey[k]; if(s && s.watched && !r.watched){ r = JSON.parse(JSON.stringify(r)); r.watched = true; } return r; });
      b.forEach(function(r){ if(!have[key(r)]) out.push(r); });
      return out;
    },
    'fn-exam-history': function(a, b){ return dpUnionBy(a, b, function(x){ return String(x.ts); }, 50); },
    'fn-essay-history': function(a, b){ return dpUnionBy(a, b, function(x){ return String(x.ts); }, 50); },
    'fn-video-tests': function(a, b){
      var o = {};
      Object.keys(b).forEach(function(k){ o[k] = b[k]; });
      Object.keys(a).forEach(function(k){ o[k] = !b[k] ? a[k] : ((a[k].best || 0) >= (b[k].best || 0) ? dpMergeDeep(a[k], b[k]) : dpMergeDeep(b[k], a[k])); });
      return o;
    },
    'fn-drills-v1': function(a, b){ return dpMergeDeep(a, b); },
    // Challenges: "ever solved" is a union (earliest time wins). Per topic, the same set (seed) merges
    // its done list; different sets keep whichever was started most recently.
    'fn-challenges-v1': function(a, b){
      var up = function(x){ x = x || {}; if(x.v === 2) return x; var o = {v: 2, ever: {}, topics: {}}; Object.keys(x.done || {}).forEach(function(id){ o.ever['linux:' + id] = x.done[id]; }); return o; };
      a = up(a); b = up(b);
      var minT = function(p, q){ var o = {}; Object.keys(p || {}).concat(Object.keys(q || {})).forEach(function(k){ o[k] = Math.min((p || {})[k] || Infinity, (q || {})[k] || Infinity); }); return o; };
      var out = {v: 2, ever: minT(a.ever, b.ever), topics: {}};
      Object.keys(a.topics || {}).concat(Object.keys(b.topics || {})).forEach(function(t){
        var x = (a.topics || {})[t], y = (b.topics || {})[t];
        if(!x || !y){ out.topics[t] = x || y; return; }
        out.topics[t] = x.seed === y.seed ? {seed: x.seed, since: Math.min(x.since || 0, y.since || 0), done: minT(x.done, y.done)} : ((x.since || 0) >= (y.since || 0) ? x : y);
      });
      return out;
    },
    // Notifications: keep every item once, and "read" wins; badges already announced on any
    // device stay announced (so signing in never re-notifies you).
    'fn-notifs-v1': function(a, b){
      var byId = {}, items = [];
      (a.items || []).concat(b.items || []).forEach(function(n){
        if(!n || !n.id) return;
        if(byId[n.id]){ if(n.read) byId[n.id].read = true; return; }
        byId[n.id] = JSON.parse(JSON.stringify(n)); items.push(byId[n.id]);
      });
      items.sort(function(x, y){ return (y.ts || 0) - (x.ts || 0); });
      var seen = {}; [b.seen, a.seen].forEach(function(s0){ if(s0) Object.keys(s0).forEach(function(k){ seen[k] = 1; }); });
      return {items: items.slice(0, 60), seen: (a.seen || b.seen) ? seen : null, seenV: Math.max(a.seenV || 0, b.seenV || 0) || undefined};
    }
  };
  // Merge one key. Returns the string to keep, or null to delete it.
  function dpMergeValue(key, L, S, lt, st){
    var localFirstTime = !lt;
    if(S === '') return lt > st ? L : null;               // deleted on the account (e.g. reset)
    var merger = DP_MERGERS[key];
    if(merger){
      var a = dpJson(L), b = dpJson(S);
      if(a !== undefined && b !== undefined && a !== null && b !== null){
        try { var m = merger(lt >= st ? a : b, lt >= st ? b : a); return JSON.stringify(m); } catch(e){}
      }
      return lt > st ? L : S;
    }
    if(localFirstTime){
      // First time this browser meets the account: keep both sides where we can.
      if(key.indexOf('fn-learn-notes') === 0){
        if(S.indexOf(L) > -1) return S;
        if(L.indexOf(S) > -1) return L;
        return S + '\n\n' + L;
      }
      var ja = dpJson(L), jb = dpJson(S);
      if(dpIsObj(ja) && dpIsObj(jb)) return JSON.stringify(dpMergeDeep(jb, ja));
      return S;
    }
    return lt > st ? L : S;
  }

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
    var dpSyncMsg = document.createElement('div'); dpSyncMsg.className = 'dp-sync-msg'; dpSyncMsg.setAttribute('role', 'status');
    dpSyncMsg.innerHTML = '<i></i><span>Loading your progress</span>'; document.body.appendChild(dpSyncMsg);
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
      var owner = null; try { owner = localStorage.getItem('fn-sync-owner'); } catch(e){}
      var keys = {};
      Object.keys(server).forEach(function(k){ if(dpSyncable(k)) keys[k] = 1; });
      try { for(var i = 0; i < localStorage.length; i++){ var k0 = localStorage.key(i); if(dpSyncable(k0)) keys[k0] = 1; } } catch(e){}
      var push = {}, changedLocal = false, now0 = Date.now();
      dpSyncSuppress = true;
      try {
        Object.keys(keys).forEach(function(k){
          var L = null; try { L = localStorage.getItem(k); } catch(e){}
          var lt = dpSyncMeta[k] || 0;
          var S = server[k] ? server[k].v : null, st = server[k] ? server[k].t : 0;
          if(owner && owner !== String(dpMe.username) && S !== null) lt = 0; // another account's leftovers never win
          if(S === null){ if(L !== null) push[k] = {v: L, t: lt || now0}; return; }
          if(L === null){
            if(lt > st){ push[k] = {v: '', t: lt}; return; }
            if(S !== ''){ try { localStorage.setItem(k, S); } catch(e){} dpSyncMeta[k] = st; changedLocal = true; }
            return;
          }
          if(L === S || dpCanon(L) === dpCanon(S)){ dpSyncMeta[k] = Math.max(lt, st); return; }
          var result = dpMergeValue(k, L, S, lt, st);
          if(result !== null && result !== L && dpCanon(result) === dpCanon(L)) result = L;
          else if(result !== null && result !== S && dpCanon(result) === dpCanon(S)) result = S;
          if(result === null){ try { localStorage.removeItem(k); } catch(e){} dpSyncMeta[k] = st; changedLocal = true; return; }
          if(result !== L){ try { localStorage.setItem(k, result); } catch(e){} changedLocal = true; }
          if(result !== S){ push[k] = {v: result, t: now0}; dpSyncMeta[k] = now0; } else dpSyncMeta[k] = st;
        });
      } finally { dpSyncSuppress = false; }
      try { dpStoreSet.call(localStorage, SYNC_META_KEY, JSON.stringify(dpSyncMeta)); localStorage.setItem('fn-sync-owner', String(dpMe.username)); } catch(e){}
      dpSyncActive = true;
      dpSyncPush(push).then(function(){
        if(typeof dpUploadLocalReviews === 'function') dpUploadLocalReviews();
        var reloading = false;
        if(changedLocal){
          var last = 0; try { last = parseInt(sessionStorage.getItem('dp-sync-reload') || '0', 10); } catch(e){}
          if(Date.now() - last > 15000){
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
