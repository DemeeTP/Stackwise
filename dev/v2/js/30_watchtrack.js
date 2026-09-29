
  // ---------- Real watch tracking (server-side) ----------
  // While a video actually plays (tab visible), the played stretches are sent to /api/watch every
  // 15 seconds. The server keeps 10-second coverage and marks the video done at 90%. Until then the
  // "Watched" button is a locked status, so it can't be clicked on. Falls back to the old behaviour
  // when there's no account/server (or the watch table isn't set up yet).
  var dpWatchSrv = {ready: false, items: {}}, dpWt = {vid: null, segs: [], cur: null, lastPos: -1, sentAt: 0, busy: false};
  function dpWatchLocked(){ return !!(dpWatchSrv.ready && dpMe); }
  function dpWatchSrvInfo(vid){ return (vid && dpWatchSrv.items[vid]) || {pct: 0, done: false}; }
  function dpWatchStatusBtn(row, vid, i, big){
    var info = dpWatchSrvInfo(vid), done = row.watched || info.done;
    var cls = (big ? 'btn watch-status' : 'mini-btn watch-status') + (done ? ' on is-on' : ' locked');
    var label = done ? 'Watched' : info.pct ? info.pct + '% watched' : 'Watch to unlock';
    var tip = done ? 'You watched this one.' : 'Watch at least 90% of the video to mark it watched' + (info.pct ? ' (you\'re at ' + info.pct + '%)' : '') + '.';
    return '<span class="' + cls + '" role="status" title="' + escapeAttr(tip) + '" aria-label="' + escapeAttr(tip) + '" data-watch-status="' + escapeAttr(vid) + '">' +
      (done ? DP_ICONS.check : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>') +
      '<span>' + label + '</span>' + (!done && info.pct ? '<i class="ws-bar"><i style="width:' + info.pct + '%"></i></i>' : '') + '</span>';
  }
  function dpWatchMarkDone(vid){
    var row = dpVideoRow(vid);
    if(!row || row.watched) return;
    row.watched = true; row.watchedAt = Date.now();
    saveBookmarks();
    var key = dpRowKey(row);
    if(!dpProg.once['watched:' + key]) dpStat('videosWatched');
    dpAwardXp(15, 'Watched ' + (row.title || 'a video'), 'watched:' + key);
  }
  function dpWatchRepaint(vid){
    if(dpCurrentPage === 'watch' && dpWatchVid === vid) dpRenderWatch(false);
    if(dpCurrentPage === 'resources'){ var row = dpVideoRow(vid), i = row ? bookmarkRows.indexOf(row) : -1; if(i > -1) dpRefreshCard(i); }
  }
  function dpLoadWatchSrv(){
    if(!dpMe) return;
    dpApi('GET', '/api/watch').then(function(r){
      if(!r.ok || !r.data || !r.data.ready) return;
      dpWatchSrv = {ready: true, items: r.data.items || {}};
      Object.keys(dpWatchSrv.items).forEach(function(v){ if(dpWatchSrv.items[v].done) dpWatchMarkDone(v); });
      if(dpCurrentPage === 'resources') renderSources();
      if(dpCurrentPage === 'watch') dpRenderWatch(false);
    });
  }
  dpWhenMe(function(me){ if(me) dpLoadWatchSrv(); });

  function dpWtClose(){ if(dpWt.cur && dpWt.cur[1] - dpWt.cur[0] >= 1) dpWt.segs.push(dpWt.cur); dpWt.cur = null; dpWt.lastPos = -1; }
  function dpWtSend(beacon){
    dpWtClose();
    var vid = dpWt.vid, segs = dpWt.segs;
    if(!vid || !segs.length || !dpWatchLocked()) { dpWt.segs = []; return; }
    var dur = 0;
    try { if(dpYtPlayer && dpYtPlayerVid === vid) dur = dpYtPlayer.getDuration() || 0; } catch(e){}
    dur = Math.round(dur || dpVideoDuration(vid) || 0);
    if(!dur) return;
    dpWt.segs = []; dpWt.sentAt = Date.now();
    var body = {vid: vid, dur: dur, segs: segs.map(function(s){ return [Math.floor(s[0]), Math.ceil(s[1])]; })};
    if(beacon){
      try { fetch('/api/watch', {method: 'POST', credentials: 'same-origin', keepalive: true, headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)}); } catch(e){}
      return;
    }
    dpApi('POST', '/api/watch', body).then(function(r){
      if(!r.ok || !r.data) return;
      var before = dpWatchSrvInfo(vid);
      dpWatchSrv.items[vid] = {pct: r.data.pct, done: r.data.done};
      if(r.data.done && !before.done) dpWatchMarkDone(vid);
      if(r.data.pct !== before.pct || r.data.done !== before.done) dpWatchRepaint(vid);
    });
  }
  // 1-second sampler: only real playback in a visible tab counts.
  setInterval(function(){
    if(!dpWatchLocked()) return;
    var playing = false, pos = 0, vid = dpYtPlayerVid;
    try { playing = dpCurrentPage === 'watch' && !document.hidden && dpYtPlayer && dpYtPlayer.getPlayerState && dpYtPlayer.getPlayerState() === 1; if(playing) pos = dpYtPlayer.getCurrentTime(); } catch(e){ playing = false; }
    if(vid !== dpWt.vid){ if(dpWt.vid) dpWtSend(); dpWt.vid = vid; dpWt.segs = []; dpWt.cur = null; dpWt.lastPos = -1; }
    if(!playing){ dpWtClose(); }
    else {
      var step = pos - dpWt.lastPos;
      if(dpWt.cur && step > 0 && step < 2.6) dpWt.cur[1] = pos;        // normal playback (up to 2x)
      else { dpWtClose(); dpWt.cur = [pos, pos]; }                      // started, or jumped
      dpWt.lastPos = pos;
    }
    if(Date.now() - dpWt.sentAt > 15000 && (dpWt.segs.length || (dpWt.cur && dpWt.cur[1] - dpWt.cur[0] >= 10))) dpWtSend();
  }, 1000);
  window.addEventListener('pagehide', function(){ dpWtSend(true); });
  document.addEventListener('visibilitychange', function(){ if(document.hidden) dpWtSend(false); });
  (function(){
    var leave = dpLeaveWatch;
    dpLeaveWatch = function(){ dpWtSend(false); return leave.apply(this, arguments); };
  })();
  // Local test hook (localhost only): lets the automated tests stand in for the YouTube player.
  if(/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) window.__dpWtTest = function(player, vid){ dpYtPlayer = player; dpYtPlayerVid = vid; dpWatchFailed = false; };
