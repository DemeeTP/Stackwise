
  // ---------- Real URLs: study.demee.cc/exam, /docs/linux/3, /sources/git/youtube, /watch/<id> ----------
  // Uses the History API. Cloudflare Pages serves index.html for any path (no 404.html),
  // so every URL can be opened directly, bookmarked, or shared. Off in the Claude preview.
  var DP_ROUTING = (function(){
    try {
      if(!/^https?:$/.test(location.protocol) || !window.history || !history.pushState) return false;
      return /(^|\.)demee\.cc$/.test(location.hostname) || /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    } catch(e){ return false; }
  })();
  var DP_PAGE_PATH = {home: '/', learn: '/docs', cheatsheets: '/cheat-sheets', resources: '/sources', watch: '/watch', exam: '/exam', essay: '/essay', tools: '/challenges', profile: '/profile', settings: '/settings', signin: '/signin', privacy: '/privacy', cookies: '/cookies', terms: '/terms', help: '/help', admin: '/admin', notes: '/notes', interview: '/interview', certs: '/certificates', linux: '/linux'};
  var DP_PATH_PAGE = {};
  Object.keys(DP_PAGE_PATH).forEach(function(k){ DP_PATH_PAGE[DP_PAGE_PATH[k].slice(1)] = k; });
  DP_PATH_PAGE['u'] = 'user';
  DP_PATH_PAGE['learn'] = 'learn'; DP_PATH_PAGE['cheatsheets'] = 'cheatsheets'; DP_PATH_PAGE['tools'] = 'tools'; DP_PATH_PAGE['drills'] = 'tools'; DP_PATH_PAGE['resources'] = 'resources';
  var dpApplyingRoute = false, dpRouteTimer = null;

  function dpSlug(topic){ return String(topic || '').toLowerCase(); }
  function dpTopicFromSlug(slug){
    slug = String(slug || '').toLowerCase();
    for(var i = 0; i < DP_TOPICS.length; i++) if(DP_TOPICS[i].toLowerCase() === slug) return DP_TOPICS[i];
    return null;
  }
  function dpCurrentPath(){
    var page = dpCurrentPage || 'home';
    var base = DP_PAGE_PATH[page] || '/';
    if(page === 'learn' && megaHooks.docsState){
      var st = megaHooks.docsState();
      if(st && st.topic) return base + '/' + dpSlug(st.topic) + '/' + (st.chapter + 1);
    }
    if(page === 'cheatsheets'){
      var cs = dpLoad('fn-cheatsheets-state', {}) || {};
      if(cs.topic) return base + '/' + dpSlug(cs.topic);
    }
    if(page === 'resources') return base + '/' + (dpSrcAll ? 'all' : dpSlug(bookmarksTopicState)) + '/' + dpSrcKind;
    if(page === 'watch' && dpWatchVid) return base + '/' + dpWatchVid;
    if(page === 'tools' && dpChState.topic) return base + '/' + dpChState.topic + (dpChState.mission ? '/' + dpChState.mission.id : '');
    if(page === 'user') return '/u/' + encodeURIComponent(dpViewUser || '');
    if(page === 'linux') return dpLxPath();
    return base;
  }
  // Called whenever the page or its inner state changes; batches into one history entry.
  function dpRouteChanged(){
    if(!DP_ROUTING || dpApplyingRoute || !dpReady) return;
    clearTimeout(dpRouteTimer);
    dpRouteTimer = setTimeout(function(){
      var path = dpCurrentPath();
      if(path === location.pathname) return;
      try { history.pushState({dp: 1}, '', path); } catch(e){}
    }, 0);
  }
  // Opens whatever a URL points at. Returns false if the path means nothing to the site.
  function dpApplyPath(path){
    var parts = String(path || '/').replace(/\/+$/, '').split('/').filter(Boolean).map(function(p){ try { return decodeURIComponent(p); } catch(e){ return p; } });
    var page = parts.length ? DP_PATH_PAGE[parts[0].toLowerCase()] : 'home';
    if(!page) return false;
    dpApplyingRoute = true;
    try {
      if(page === 'learn' && parts[1]){
        var tp = dpTopicFromSlug(parts[1]);
        var n = parseInt(parts[2], 10);
        if(tp && megaHooks.openDocsAt) megaHooks.openDocsAt(tp, n > 0 ? n - 1 : null);
        else goToPage('learn');
      } else if(page === 'cheatsheets' && parts[1] && dpTopicFromSlug(parts[1]) && megaHooks.openCheatsheets){
        megaHooks.openCheatsheets(dpTopicFromSlug(parts[1]));
      } else if(page === 'resources'){
        if(parts[1]){
          if(parts[1].toLowerCase() === 'all') dpSetSrcAll(true);
          else if(dpTopicFromSlug(parts[1])){
            dpSetSrcAll(false);
            bookmarksTopicState = dpTopicFromSlug(parts[1]);
            try { localStorage.setItem(BOOKMARKS_TOPIC_STATE_KEY, bookmarksTopicState); } catch(e){}
          }
        }
        if(parts[2] && DP_KIND_LABEL[parts[2].toLowerCase()]){ dpSrcKind = parts[2].toLowerCase(); try { localStorage.setItem(SRC_KIND_KEY, dpSrcKind); } catch(e){} }
        goToPage('resources');
      } else if(page === 'tools'){
        var ctp = parts[1] && dpChTopic(parts[1].toLowerCase()) ? parts[1].toLowerCase() : null;
        var cm = ctp && parts[2] ? DP_CH_POOL.filter(function(t){ return t.tid === ctp + ':' + parts[2]; })[0] : null;
        if(cm){ if(!dpChState.mission || dpChState.mission.tid !== cm.tid) dpChStart(cm.tid); }
        else dpChState = {mission: null, topic: ctp, lines: [], hist: []};
        goToPage('tools');
      } else if(page === 'linux'){
        dpLxApply(parts.slice(1));
        goToPage('linux');
      } else if(page === 'signin'){
        var nq = (location.search.match(/[?&]next=([^&]+)/) || [])[1];
        if(nq){ try { nq = decodeURIComponent(nq); } catch(e){} if(/^\/[^\/\\]/.test(nq)) dpSignInNext = nq; }
        goToPage('home');
        dpWhenMe(function(me){ if(!me) setTimeout(function(){ dpOpenSignIn('', true); }, 50); });
      } else if(page === 'user'){
        if(!parts[1]) return false;
        dpViewUser = parts[1];
        if(dpMe && parts[1].toLowerCase() === String(dpMe.username).toLowerCase()) goToPage('profile'); else goToPage('user');
      } else if(page === 'watch'){
        if(parts[1] && /^[\w-]{11}$/.test(parts[1])){
          dpWatchVid = parts[1];
          var tq = (location.search.match(/[?&]t=(\d+)/) || [])[1];
          dpWatchStartAt = tq ? parseInt(tq, 10) : dpResumeAt(parts[1]);
          dpWatchAutoplay = false;
        }
        goToPage('watch');
      } else {
        goToPage(page);
      }
    } finally {
      dpApplyingRoute = false;
    }
    return true;
  }
  if(DP_ROUTING){
    window.addEventListener('popstate', function(){
      dpCloseModal();
      if(!dpApplyPath(location.pathname)) dpApplyPath('/');
    });
  }
  // Give in-site links real hrefs so "open in new tab" and copy-link work too.
  function dpLinkHrefs(){
    document.querySelectorAll('a[data-go]' + (DP_ROUTING ? ', a.nav-link[data-target]' : '')).forEach(function(a){
      var t = a.getAttribute('data-go') || a.getAttribute('data-target');
      if(DP_PAGE_PATH[t]) a.setAttribute('href', DP_ROUTING ? DP_PAGE_PATH[t] : '#' + t);
    });
  }
  // Plain clicks on those links stay in the page; modified clicks open a new tab normally.
  document.addEventListener('click', function(e){
    var a = e.target.closest('a.nav-link[data-target]');
    if(a && a.getAttribute('href') && !a.dataset.dropdown){
      if(e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0){ e.stopImmediatePropagation(); return; }
      e.preventDefault();
    }
  }, true);
