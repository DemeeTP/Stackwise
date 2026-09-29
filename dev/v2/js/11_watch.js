
  // ---------- Watch page: YouTube's own player inside the site, resume + progress ----------
  // Videos play through the official embedded player (privacy-enhanced youtube-nocookie.com
  // host), so views, ads and branding stay the creator's. Progress is saved in this browser.
  var WATCH_KEY = 'fn-watch-v1';
  var CHANNELS_KEY = 'fn-channels-v1';
  var dpWatchData = dpLoad(WATCH_KEY, {});
  var dpChannelCache = dpLoad(CHANNELS_KEY, {});
  var dpWatchVid = null, dpWatchStartAt = 0, dpWatchFrom = 'resources';
  var dpYtPlayer = null, dpYtPlayerVid = null, dpYtApiPromise = null, dpWatchTimer = null, dpWatchFailed = false;

  function dpWatchInfo(vid){ return dpWatchData[vid] || null; }
  function dpVideoRow(vid){ return bookmarkRows.filter(function(r){ return youTubeId(r.resource) === vid; })[0] || null; }
  function dpVideoDuration(vid){
    var w = dpWatchData[vid];
    if(w && w.dur) return w.dur;
    var v = DP.videos[vid];
    if(v && v.len) return v.len;
    var row = dpVideoRow(vid);
    return row ? parseDurationSeconds(row.duration) : 0;
  }
  // Furthest point reached, as a whole percentage of the video.
  function dpWatchPct(vid){
    var w = dpWatchData[vid];
    var row = dpVideoRow(vid);
    if(row && row.watched && (!w || !w.max)) return 100;
    if(!w) return 0;
    var dur = dpVideoDuration(vid);
    if(!dur) return 0;
    if(w.done) return 100;
    return Math.max(0, Math.min(100, Math.round((w.max || 0) / dur * 100)));
  }
  function dpWatchedSeconds(vid){
    var row = dpVideoRow(vid);
    var dur = dpVideoDuration(vid);
    if(row && row.watched) return dur;
    var w = dpWatchData[vid];
    return w ? Math.min(dur || w.max || 0, w.max || 0) : 0;
  }
  // Where to pick up: the last position, unless it's right at the end.
  function dpResumeAt(vid){
    var w = dpWatchData[vid];
    if(!w || !w.pos) return 0;
    var dur = dpVideoDuration(vid);
    if(dur && w.pos > dur - 20) return 0;
    return Math.max(0, Math.floor(w.pos) - 3);
  }
  function dpInProgressVideos(){
    return Object.keys(dpWatchData).filter(function(vid){
      var p = dpWatchPct(vid);
      var row = dpVideoRow(vid);
      return p >= 1 && p < 95 && !(row && row.watched) && dpResumeAt(vid) > 0;
    }).sort(function(a, b){ return (dpWatchData[b].ts || 0) - (dpWatchData[a].ts || 0); });
  }
  function dpProgressLabel(vid){
    var pct = dpWatchPct(vid);
    if(pct >= 100) return 'Watched';
    if(!pct) return '';
    var dur = dpVideoDuration(vid), w = dpWatchData[vid] || {};
    var left = dur ? Math.max(0, dur - (w.pos || 0)) : 0;
    return pct + '% watched' + (left > 60 ? ' · ' + formatDurationSeconds(roundToMinuteSeconds(left)) + ' left' : '');
  }
  function dpThumbBarHtml(vid){
    var pct = dpWatchPct(vid);
    return pct ? '<span class="thumb-progress"><i style="width:' + pct + '%"></i></span>' : '';
  }

  // ---------- channels (for the Subscribe button) ----------
  var DP_CHANNELS = (DP.channels || {});
  function dpChannelUrl(name){
    if(!name) return '';
    return DP_CHANNELS[name] || dpChannelCache[name] || '';
  }
  function dpLookupChannel(vid, name){
    // YouTube's public oEmbed endpoint returns the channel URL for a video (CORS-enabled).
    if(!vid || !window.fetch || dpChannelUrl(name)) return Promise.resolve(dpChannelUrl(name));
    return fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + vid))
      .then(function(r){ return r.ok ? r.json() : null; })
      .then(function(j){
        if(!j || !j.author_url) return '';
        dpChannelCache[j.author_name || name] = j.author_url;
        if(name) dpChannelCache[name] = j.author_url;
        dpSave(CHANNELS_KEY, dpChannelCache);
        return j.author_url;
      }).catch(function(){ return ''; });
  }
  function dpSubscribeHref(name){
    var url = dpChannelUrl(name);
    if(url) return url + (url.indexOf('?') > -1 ? '&' : '?') + 'sub_confirmation=1';
    return 'https://www.youtube.com/results?search_query=' + encodeURIComponent(name || '') + '&sp=EgIQAg%253D%253D';
  }

  // ---------- saving progress ----------
  function dpSaveWatch(vid, pos, dur){
    if(!vid || !(pos >= 0)) return;
    var w = dpWatchData[vid] || {pos: 0, max: 0, dur: 0};
    w.pos = pos;
    if(dur) w.dur = Math.round(dur);
    w.max = Math.max(w.max || 0, pos);
    w.ts = Date.now();
    dpWatchData[vid] = w;
    var d = w.dur || dpVideoDuration(vid);
    if(d && !w.done && w.max >= d * 0.9 && !dpWatchLocked()){      // offline/older setups only; normally the server decides
      w.done = true;
      var row = dpVideoRow(vid);
      if(row && !row.watched){
        row.watched = true; row.watchedAt = Date.now();
        saveBookmarks();
        var key = dpRowKey(row);
        if(!dpProg.once['watched:' + key]) dpStat('videosWatched');
        dpAwardXp(15, 'Watched ' + (row.title || 'a video'), 'watched:' + key);
      }
    }
    dpSave(WATCH_KEY, dpWatchData);
  }

  // ---------- YouTube IFrame API ----------
  function dpLoadYtApi(){
    if(dpYtApiPromise) return dpYtApiPromise;
    dpYtApiPromise = new Promise(function(resolve, reject){
      if(window.YT && window.YT.Player) return resolve(window.YT);
      var prev = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = function(){ if(typeof prev === 'function') try { prev(); } catch(e){} resolve(window.YT); };
      var tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      tag.onerror = function(){ reject(new Error('api')); };
      document.head.appendChild(tag);
      setTimeout(function(){ if(!(window.YT && window.YT.Player)) reject(new Error('timeout')); }, 9000);
    });
    dpYtApiPromise.catch(function(){ dpYtApiPromise = null; });
    return dpYtApiPromise;
  }
  function dpShowWatchFallback(reason){
    dpWatchFailed = true;
    var fb = document.getElementById('watchFallback');
    var box = document.getElementById('watchPlayerBox');
    if(!fb || !dpWatchVid) return;
    var at = dpWatchStartAt || dpResumeAt(dpWatchVid);
    fb.innerHTML = '<img alt="" src="https://i.ytimg.com/vi/' + dpWatchVid + '/hqdefault.jpg" onerror="this.remove()">' +
      '<div class="watch-fallback-inner"><b>' + (reason === 'embed' ? 'The creator only allows this video on YouTube' : 'The player couldn\'t load here') + '</b>' +
      '<span>' + (at ? 'Open it on YouTube and it starts at ' + dpClock(at) + '.' : 'Open it on YouTube instead.') + '</span>' +
      '<a class="btn btn-grad" target="_blank" rel="noopener noreferrer" href="' + escapeAttr(dpYtUrl(dpWatchVid, at)) + '">' + DP_ICONS.play + 'Watch on YouTube</a></div>';
    fb.hidden = false;
    if(box) box.classList.add('failed');
  }
  var dpYtReady = false, dpYtPending = null;
  function dpYtIframeLive(){ var f = dpYtPlayer && typeof dpYtPlayer.getIframe === 'function' ? dpYtPlayer.getIframe() : document.getElementById('watchPlayer'); return !!(f && f.tagName === 'IFRAME' && document.body.contains(f)); }
  function dpYtGo(vid, start, autoplay){
    if(dpYtPlayerVid === vid){ dpYtPlayer.seekTo(start || 0, true); if(autoplay) dpYtPlayer.playVideo(); }
    else if(autoplay) dpYtPlayer.loadVideoById({videoId: vid, startSeconds: start || 0});
    else dpYtPlayer.cueVideoById({videoId: vid, startSeconds: start || 0});
    dpYtPlayerVid = vid;
  }
  // Talk to the iframe directly if the API object isn't wired up yet (so a click never does nothing).
  function dpYtCmd(func){
    if(dpYtPlayer && typeof dpYtPlayer[func] === 'function'){ try { dpYtPlayer[func](); return; } catch(e){} }
    var f = document.getElementById('watchPlayer');
    if(f && f.tagName === 'IFRAME' && f.contentWindow) f.contentWindow.postMessage(JSON.stringify({event: 'command', func: func, args: []}), '*');
  }
  function dpMountPlayer(vid, start, autoplay){
    var fb = document.getElementById('watchFallback');
    var box = document.getElementById('watchPlayerBox');
    if(fb) fb.hidden = true;
    if(box) box.classList.remove('failed');
    dpWatchFailed = false;
    dpLoadYtApi().then(function(YT){
      if(dpWatchVid !== vid) return;
      var live = dpYtPlayer && dpYtIframeLive();
      // Still booting (a page load often renders the watch page twice): let onReady pick this up
      // instead of making a second player on the same iframe, which left ours deaf to the video.
      if(live && !dpYtReady){ dpYtPending = {vid: vid, start: start, autoplay: autoplay}; return; }
      if(live && dpYtPlayer.loadVideoById){
        try {
          dpYtGo(vid, start, autoplay);
          return;
        } catch(e){ /* rebuild below */ }
      }
      if(dpYtPlayer){ try { dpYtPlayer.destroy(); } catch(e){} dpYtPlayer = null; }
      var holder = document.getElementById('watchPlayer');
      if(!holder){ holder = document.createElement('div'); holder.id = 'watchPlayer'; box.appendChild(holder); }
      if(holder.tagName === 'IFRAME'){ var fresh = document.createElement('div'); fresh.id = 'watchPlayer'; holder.parentNode.replaceChild(fresh, holder); }
      dpYtPlayerVid = vid; dpYtReady = false; dpYtPending = null;
      dpYtPlayer = new YT.Player('watchPlayer', {
        host: 'https://www.youtube-nocookie.com',
        videoId: vid,
        playerVars: {start: Math.floor(start || 0), rel: 0, playsinline: 1, autoplay: autoplay ? 1 : 0, controls: 0, disablekb: 1, iv_load_policy: 3, fs: 0, cc_load_policy: dpCcOn ? 1 : 0, cc_lang_pref: 'en', origin: location.origin},
        events: {
          onReady: function(){
            dpYtReady = true;
            var p = dpYtPending; dpYtPending = null;
            if(p && p.vid === dpWatchVid && (p.vid !== dpYtPlayerVid || p.autoplay)) try { dpYtGo(p.vid, p.start, p.autoplay); } catch(e){}
            dpWcPaint();
          },
          onStateChange: function(e){
            if(e.data === 1){ dpWatchTick(); if(dpCcVid !== dpYtPlayerVid) dpCcApply(); }
            if(e.data === 2 || e.data === 0) dpWatchTick(true);
          },
          onError: function(e){
            if(e.data === 101 || e.data === 150 || e.data === 153) dpShowWatchFallback('embed');
          }
        }
      });
    }).catch(function(){ if(dpWatchVid === vid) dpShowWatchFallback('api'); });
  }
  function dpWatchTick(force){
    if(!dpYtPlayer || !dpYtPlayer.getCurrentTime || !dpYtPlayerVid) return;
    var state = -1;
    try { state = dpYtPlayer.getPlayerState(); } catch(e){ return; }
    if(state !== 1 && !force) return;
    var pos = 0, dur = 0;
    try { pos = dpYtPlayer.getCurrentTime(); dur = dpYtPlayer.getDuration(); } catch(e){ return; }
    if(!(pos > 0)) return;
    dpSaveWatch(dpYtPlayerVid, pos, dur);
    dpPaintWatchProgress();
  }
  function dpStartWatchTimer(){
    dpStopWatchTimer();
    dpWatchTimer = setInterval(function(){ dpWatchTick(false); }, 3000);
  }
  function dpStopWatchTimer(){ if(dpWatchTimer){ clearInterval(dpWatchTimer); dpWatchTimer = null; } }
  function dpLeaveWatch(){
    dpWatchTick(true);
    dpStopWatchTimer();
    try { if(dpYtPlayer && dpYtPlayer.pauseVideo) dpYtPlayer.pauseVideo(); } catch(e){}
  }
  window.addEventListener('pagehide', function(){ dpWatchTick(true); });
  document.addEventListener('visibilitychange', function(){ if(document.hidden) dpWatchTick(true); });

  // ---------- rendering ----------
  function dpOpenWatch(vid, t, from){
    if(!vid) return;
    dpCloseModal();
    dpWatchVid = vid;
    dpWatchStartAt = (t === null || t === undefined) ? dpResumeAt(vid) : Math.max(0, Math.floor(t));
    dpWatchAutoplay = true;
    if(from) dpWatchFrom = from;
    else if(dpCurrentPage && dpCurrentPage !== 'watch') dpWatchFrom = dpCurrentPage;
    dpStat('opens');
    if(dpCurrentPage === 'watch') dpRenderWatch(true);
    else goToPage('watch');
  }
  var dpWatchAutoplay = false;
  function dpPaintWatchProgress(){
    if(!dpWatchVid) return;
    var pct = dpWatchPct(dpWatchVid);
    var bar = document.getElementById('watchBar');
    if(bar) bar.style.width = pct + '%';
    var lab = document.getElementById('watchPct');
    if(lab) lab.textContent = pct >= 100 ? 'Watched' : pct ? dpProgressLabel(dpWatchVid) : 'Not started';
    var w = dpWatchData[dpWatchVid] || {};
    var cur = w.pos || 0;
    var chs = document.querySelectorAll('#watchChapters li');
    var curIdx = -1;
    chs.forEach(function(li, k){ if(parseFloat(li.getAttribute('data-t')) <= cur + 0.5) curIdx = k; });
    chs.forEach(function(li, k){
      li.classList.toggle('now', k === curIdx);
      li.classList.toggle('seen', parseFloat(li.getAttribute('data-t')) < (w.max || 0) && k !== curIdx);
      if(k === curIdx){
        var t0 = parseFloat(li.getAttribute('data-t')), nx = chs[k + 1] ? parseFloat(chs[k + 1].getAttribute('data-t')) : (dpVideoDuration(dpWatchVid) || t0 + 1);
        li.style.setProperty('--p', Math.max(0, Math.min(100, (cur - t0) / Math.max(1, nx - t0) * 100)).toFixed(1) + '%');
      }
    });
    // Keep the playing chapter in view in the sideways strip (unless you're browsing it yourself).
    if(curIdx !== dpWchLastIdx && chs[curIdx]){
      dpWchLastIdx = curIdx;
      var strip = document.getElementById('watchChapters');
      if(strip && Date.now() - dpWchTouched > 5000){
        var li0 = chs[curIdx], left = li0.offsetLeft - 8;
        if(left < strip.scrollLeft || li0.offsetLeft + li0.offsetWidth > strip.scrollLeft + strip.clientWidth) try { strip.scrollTo({left: left, behavior: 'smooth'}); } catch(e){ strip.scrollLeft = left; }
      }
    }
  }
  var dpWchLastIdx = -1, dpWchTouched = 0;
  function dpRenderWatch(mount){
    var vid = dpWatchVid;
    var sec = document.getElementById('watch');
    if(!sec) return;
    if(!vid){
      var ip = dpInProgressVideos()[0];
      var any = bookmarkRows.filter(function(r){ return dpKindOf(r) === 'youtube'; })[0];
      vid = dpWatchVid = ip || (any && youTubeId(any.resource)) || null;
      dpWatchStartAt = vid ? dpResumeAt(vid) : 0;
      dpWatchAutoplay = false;
      if(!vid){ goToPage('resources'); return; }
    }
    var row = dpVideoRow(vid);
    var meta = DP.videos[vid] || {};
    var title = (row && row.title) || meta.t || 'Video';
    var channel = (row && row.creator) || meta.a || '';
    var topic = row ? normalizeBookmarkTopic(row.topic) : 'DevOps';
    document.getElementById('watchTitle').textContent = title;
    document.getElementById('watchChannel').textContent = channel || 'YouTube';
    var av = document.getElementById('watchChanAvatar');
    av.textContent = (channel || 'Y').replace(/[^A-Za-z0-9]/g, '').charAt(0).toUpperCase() || 'Y';
    av.className = 'watch-chan-avatar slide-bg-' + topic;
    var sub = document.getElementById('watchSubscribe');
    var chanLinks = function(){
      sub.href = dpSubscribeHref(channel);
      var home = dpChannelUrl(channel) || dpSubscribeHref(channel);
      document.getElementById('watchChannel').href = home;
      av.href = home;
    };
    chanLinks();
    if(!dpChannelUrl(channel)) dpLookupChannel(vid, channel).then(function(){ if(dpWatchVid === vid) chanLinks(); });
    var backLabel = {home: 'Home', learn: 'Docs', exam: 'Exam', resources: 'Sources', profile: 'Profile'}[dpWatchFrom] || 'Sources';
    document.getElementById('watchBackLabel').textContent = backLabel;
    document.title = title + ' · Stackwise';

    // actions
    var hasTest = dpTestsByVideo[vid] && dpTestsByVideo[vid].length >= 3;
    var tr = dpTestResults()[vid];
    var i = row ? bookmarkRows.indexOf(row) : -1;
    var itemKey = 'yt:' + vid, rsum = dpSummaryOf(itemKey);
    document.getElementById('watchActions').innerHTML =
      (hasTest ? '<button type="button" class="btn btn-grad" data-test-video="' + vid + '">' + DP_ICONS.test + (tr ? 'Retake test · best ' + tr.best + '/' + tr.of : 'Take a test') + '</button>' : '') +
      (i > -1 ? (dpWatchLocked() ? dpWatchStatusBtn(row, vid, i, true) : '<button type="button" class="btn' + (row.watched ? ' is-on' : '') + '" data-watch-toggle="' + i + '">' + DP_ICONS.check + (row.watched ? 'Watched' : 'Mark watched') + '</button>') : '') +
      '<button type="button" class="btn btn-reviews" data-open-reviews="' + itemKey + '">' + DP_ICONS.chat + 'Reviews' + (rsum.n ? ' <span class="rating-inline">' + DP_ICONS.star + rsum.avg.toFixed(1) + ' · ' + rsum.n + '</span>' : '') + '</button>' +
      '';

    // chapters
    var chs = meta.ch || [];
    var chEl = document.getElementById('watchChapters');
    document.getElementById('watchChapCount').textContent = chs.length ? chs.length : '';
    var nav = document.getElementById('wchNav'); if(nav) nav.hidden = chs.length < 3;
    if(chEl.getAttribute('data-vid') !== vid){
      chEl.setAttribute('data-vid', vid); dpWchLastIdx = -1; chEl.scrollLeft = 0;
      chEl.innerHTML = chs.length ? chs.map(function(c, k){
        return '<li data-t="' + c[0] + '"><button type="button" data-seek="' + c[0] + '" title="' + escapeAttr(c[1]) + '"><span class="t"><b>' + (k + 1) + '</b>' + dpClock(c[0]) + '</span><span class="n">' + dpEsc(c[1]) + '</span><i class="wch-fill"></i></button></li>';
      }).join('') : '<li class="empty">This video has no chapters. Your place is still saved as you watch.</li>';
    }

    dpPaintWatchProgress();
    if(mount || dpYtPlayerVid !== vid){
      dpMountPlayer(vid, dpWatchStartAt, dpWatchAutoplay);
      dpWatchAutoplay = false;
    }
    dpStartWatchTimer();
  }

  // ---------- clicks ----------
  function dpPlainClick(e){ return !(e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button > 0); }
  document.addEventListener('click', function(e){
    var el;
    if((el = e.target.closest('[data-play]'))){
      if(el.tagName === 'A' && !dpPlainClick(e)) return;
      e.preventDefault();
      var tt = el.getAttribute('data-play-t');
      dpOpenWatch(el.getAttribute('data-play'), tt === null ? null : parseInt(tt, 10));
      return;
    }
    // "Watch where it's explained" links in tests / exam / Docs open the in-site player at that second.
    if((el = e.target.closest('a.watch-at, a.deep-row, .learn-sources a'))){
      if(!dpPlainClick(e)) return;
      var href = el.getAttribute('href') || '';
      var id = youTubeId(href);
      if(!id) return;
      var m = href.match(/[?&]t=(\d+)/);
      e.preventDefault();
      dpOpenWatch(id, m ? parseInt(m[1], 10) : 0);
      return;
    }
    if((el = e.target.closest('[data-seek]'))){
      var s0 = parseFloat(el.getAttribute('data-seek'));
      if(dpYtPlayer && dpYtPlayer.seekTo && !dpWatchFailed){
        try { dpYtPlayer.seekTo(s0, true); dpYtPlayer.playVideo(); } catch(err){}
        var w = dpWatchData[dpWatchVid] || {}; w.pos = s0; dpWatchData[dpWatchVid] = w; dpPaintWatchProgress();
      } else if(dpWatchVid){
        window.open(dpYtUrl(dpWatchVid, s0), '_blank', 'noopener');
      }
      return;
    }
    if((el = e.target.closest('[data-watch-toggle]')) && dpWatchLocked()) return;
    if((el = e.target.closest('[data-watch-toggle]'))){ dpToggleWatched(parseInt(el.getAttribute('data-watch-toggle'), 10)); dpRenderWatch(false); return; }
    if(e.target.closest('#watchBack')){ dpGo(dpWatchFrom && dpWatchFrom !== 'watch' ? dpWatchFrom : 'resources'); return; }
  });

  // ---------- our own player controls (YouTube's are off, so nothing lingers over the video) ----------
  var WC_ICON = {play: '<svg viewBox="0 0 24 24" fill="currentColor"><polygon points="7 4 20 12 7 20 7 4"/></svg>', pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/></svg>'};
  var dpWcHideTimer = null, dpWcLoop = null;
  function dpWcState(){ try { return dpYtPlayer && dpYtPlayer.getPlayerState ? dpYtPlayer.getPlayerState() : -1; } catch(e){ return -1; } }
  function dpWcPaint(){
    var stage = document.querySelector('#watch .watch-stage');
    if(!stage || !dpYtPlayer) return;
    var playing = dpWcState() === 1, cur = 0, dur = 0;
    try { cur = dpYtPlayer.getCurrentTime() || 0; dur = dpYtPlayer.getDuration() || dpVideoDuration(dpWatchVid) || 0; } catch(e){}
    var pb = document.getElementById('wcPlay');
    if(pb){ pb.innerHTML = playing ? WC_ICON.pause : WC_ICON.play; pb.setAttribute('aria-label', playing ? 'Pause' : 'Play'); }
    var t = document.getElementById('wcTime'); if(t) t.textContent = dpClock(cur) + ' / ' + dpClock(dur);
    var f = document.getElementById('wcSeekFill'); if(f) f.style.width = (dur ? Math.min(100, cur / dur * 100) : 0) + '%';
    stage.classList.toggle('wc-paused', !playing);
  }
  function dpWcShow(){
    var stage = document.querySelector('#watch .watch-stage');
    if(!stage) return;
    stage.classList.add('wc-on');
    clearTimeout(dpWcHideTimer);
    dpWcHideTimer = setTimeout(function(){ if(dpWcState() === 1) stage.classList.remove('wc-on'); }, 900);
  }
  // Captions (CC): YouTube's own button is gone with controls:0, so ours drives the captions module.
  var CC_KEY = 'fn-cc-on', dpCcVid = null;
  var dpCcOn = (function(){ try { return localStorage.getItem(CC_KEY) === '1'; } catch(e){ return false; } })();
  function dpCcPaint(){
    var b = document.getElementById('wcCC');
    if(!b) return;
    b.classList.toggle('on', dpCcOn);
    b.setAttribute('aria-pressed', dpCcOn ? 'true' : 'false');
  }
  function dpCcApply(){
    var p = dpYtPlayer;
    if(!p) return;
    dpCcVid = dpYtPlayerVid;
    try {
      if(dpCcOn){
        if(typeof p.loadModule === 'function') p.loadModule('captions');
        if(typeof p.setOption === 'function'){
          // Pick English if the video has it (made or auto), otherwise its first track.
          setTimeout(function(){
            try {
              var list = (typeof p.getOption === 'function' && p.getOption('captions', 'tracklist')) || [];
              var en = list.filter(function(t){ return /^en/.test(t.languageCode || ''); });
              var pick = en.filter(function(t){ return t.kind !== 'asr'; })[0] || en[0] || list[0];
              if(pick) p.setOption('captions', 'track', {languageCode: pick.languageCode});
            } catch(e){}
          }, 600);
        }
      } else {
        if(typeof p.setOption === 'function') p.setOption('captions', 'track', {});
        if(typeof p.unloadModule === 'function') p.unloadModule('captions');
      }
    } catch(e){}
  }
  function dpCcToggle(){
    dpCcOn = !dpCcOn;
    try { localStorage.setItem(CC_KEY, dpCcOn ? '1' : '0'); } catch(e){}
    dpCcPaint();
    dpCcApply();
  }
  function dpWcToggle(){
    if(!dpYtPlayer) return;
    dpYtCmd(dpWcState() === 1 ? 'pauseVideo' : 'playVideo');
    setTimeout(dpWcPaint, 120); dpWcShow();
  }
  (function(){
    var stage = document.querySelector('#watch .watch-stage');
    if(!stage) return;
    stage.addEventListener('mousemove', dpWcShow);
    stage.addEventListener('mouseleave', function(){ if(dpWcState() === 1) stage.classList.remove('wc-on'); });
    document.getElementById('wcHit').addEventListener('click', dpWcToggle);
    document.getElementById('wcPlay').addEventListener('click', dpWcToggle);
    var seek = document.getElementById('wcSeek');
    var seekTo = function(x){
      var r = seek.getBoundingClientRect(), dur = 0;
      try { dur = dpYtPlayer.getDuration() || dpVideoDuration(dpWatchVid); } catch(e){}
      if(!dur) return;
      try { dpYtPlayer.seekTo(Math.max(0, Math.min(1, (x - r.left) / r.width)) * dur, true); } catch(e){}
      setTimeout(dpWcPaint, 150);
    };
    seek.addEventListener('click', function(e){ seekTo(e.clientX); });
    var speeds = [1, 1.25, 1.5, 1.75, 2, 0.75], si = 0;
    document.getElementById('wcSpeed').addEventListener('click', function(){
      si = (si + 1) % speeds.length;
      try { if(dpYtPlayer.setPlaybackRate) dpYtPlayer.setPlaybackRate(speeds[si]); } catch(e){}
      this.textContent = speeds[si] + 'x';
    });
    document.getElementById('wcCC').addEventListener('click', dpCcToggle);
    dpCcPaint();
    document.getElementById('wcFull').addEventListener('click', function(){
      if(document.fullscreenElement) document.exitFullscreen(); else if(stage.requestFullscreen) stage.requestFullscreen();
    });
    document.addEventListener('keydown', function(e){
      if(dpCurrentPage !== 'watch' || /INPUT|TEXTAREA|SELECT|BUTTON/.test((document.activeElement || {}).tagName || '') || !dpYtPlayer) return;
      if(e.key === ' ' || e.key === 'k'){ e.preventDefault(); dpWcToggle(); }
      if(e.key === 'c' && !e.ctrlKey && !e.metaKey && !e.altKey){ dpCcToggle(); dpWcShow(); }
      if(e.key === 'ArrowRight' || e.key === 'ArrowLeft'){ try { dpYtPlayer.seekTo(Math.max(0, dpYtPlayer.getCurrentTime() + (e.key === 'ArrowRight' ? 10 : -10)), true); } catch(err){} dpWcShow(); setTimeout(dpWcPaint, 150); }
    });
    dpWcLoop = setInterval(function(){ if(dpCurrentPage === 'watch' && !document.hidden) dpWcPaint(); }, 400);
  })();
