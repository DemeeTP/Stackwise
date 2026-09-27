
  // ---------- Page hooks + init ----------
  var DP_PAGE_TITLES = {watch: 'Watch · DevOps', home: 'DevOps', learn: 'Docs · DevOps', cheatsheets: 'Cheat sheets · DevOps', resources: 'Sources · DevOps', exam: 'Exam · DevOps', essay: 'Essay · DevOps', tools: 'Command drills · DevOps', profile: 'Profile · DevOps', settings: 'Settings · DevOps', privacy: 'Privacy Policy · DevOps', cookies: 'Cookie Policy · DevOps', terms: 'Terms of Use · DevOps'};
  function dpOnPage(id){
    if(!dpReady) return;
    var prev = dpCurrentPage;
    dpCurrentPage = id;
    if(DP_PAGE_TITLES[id]) document.title = DP_PAGE_TITLES[id];
    if(id !== 'home'){ dpHeroStop(); dpSlideAuto(false); }
    if(id === 'home'){ dpRenderHomeDynamic(); if(prev !== 'home') dpHeroStart(); dpSlideAuto(true); }
    if(id === 'profile') dpRenderProfile();
    if(id === 'settings'){ dpFillProfileForm(); dpRenderAvatarGallery(); }
    if(id === 'resources') renderSources();
    if(id === 'tools') dpRenderDrills();
    if(id === 'exam') dpExamAfterRender();
    if(id === 'watch') dpRenderWatch(true);
    else if(prev === 'watch') dpLeaveWatch();
    if(id !== 'settings') dpSettingsSpy(false); else dpSettingsSpy(true);
    if(id !== 'learn' && dpReadObserver){ dpReadObserver.disconnect(); dpReadObserver = null; }
    dpRouteChanged();
  }

  // Cheat sheet download: fall back to a normal browser download on the real site
  // (the Claude preview uses its own downloads capability).
  (function(){
    var btn = document.getElementById('csDownloadBtn');
    if(!btn) return;
    btn.addEventListener('click', function(e){
      if(downloadsCap && typeof downloadsCap.save === 'function') return;
      e.stopImmediatePropagation();
      var topic = (dpLoad('fn-cheatsheets-state', {}) || {}).topic || 'Linux';
      var groups = parseCheatSource('cheatsheetsSourceEn')[CHEATSHEETS_TOPICS.indexOf(topic)] || [];
      var lines = [topic + ' cheat sheet', ''];
      groups.forEach(function(b){
        lines.push(b.title, '-'.repeat(b.title.length), '');
        var tmp = document.createElement('div'); tmp.innerHTML = b.html;
        tmp.querySelectorAll('.cheat-item').forEach(function(item){ lines.push('- ' + item.textContent.trim()); });
        lines.push('');
      });
      dpDownload(topic.toLowerCase() + '-cheatsheet.txt', lines.join('\n'), 'text/plain');
      var s = document.getElementById('csDownloadStatus');
      if(s){ s.textContent = 'Downloaded'; setTimeout(function(){ s.textContent = ''; }, 2000); }
    }, true);
  })();

  // Footer brand mirrors the header one
  (function(){
    var fb = document.getElementById('footerBrand'), hb = document.getElementById('brandHomeBtn');
    if(fb && hb) fb.innerHTML = hb.innerHTML;
  })();

  dpReady = true;
  dpMarkVisit();
  dpSyncThemeUi();
  dpRefreshChrome();
  if(megaHooks.learnRerender) megaHooks.learnRerender();
  dpLinkHrefs();
  var dpRouted = false;
  if(DP_ROUTING){
    // The URL decides the page (study.demee.cc/exam opens the exam), not the last page visited.
    dpRouted = dpApplyPath(location.pathname) || dpApplyPath('/');
    try { history.replaceState({dp: 1}, '', dpCurrentPath()); } catch(e){}
  }
  if(!dpRouted){
    var dpActive = document.querySelector('section.page.active');
    dpOnPage(dpActive ? dpActive.id : 'home');
  }
  // Keep "system" theme in step with the device while the page is open.
  if(window.matchMedia){
    var mq = window.matchMedia('(prefers-color-scheme: light)');
    var onChange = function(){ if(dpThemeChoice() === 'system'){ applyTheme(mq.matches ? 'light' : 'dark'); dpSyncThemeUi(); } };
    if(mq.addEventListener) mq.addEventListener('change', onChange); else if(mq.addListener) mq.addListener(onChange);
  }
  // Read-only hooks for the automated smoke tests (no effect on the page).
  window.__dpTest = {gen: dpGeneratedItem, grade: dpLocalGradeEssay, drillMatch: dpDrillMatch, level: dpLevelInfo, splitComment: dpSplitComment};
