
  // ---------- Page hooks + init ----------
  var DP_PAGE_TITLES = {watch: 'Watch · Stackwise', home: 'Stackwise: learn DevOps, one command at a time', learn: 'Docs · Stackwise', cheatsheets: 'Cheat sheets · Stackwise', resources: 'Sources · Stackwise', exam: 'Exam · Stackwise', essay: 'Essay · Stackwise', tools: 'Challenges · Stackwise', profile: 'Profile · Stackwise', settings: 'Settings · Stackwise', privacy: 'Privacy Policy · Stackwise', cookies: 'Cookie Policy · Stackwise', terms: 'Terms of Use · Stackwise', help: 'Help center · Stackwise', admin: 'Dashboard · Stackwise', notes: 'My notes · Stackwise', interview: 'Interview prep · Stackwise', certs: 'Certificates · Stackwise', linux: 'Linux path · Stackwise'};
  function dpOnPage(id){
    if(!dpReady) return;
    if(dpGate(id)) return;
    var prev = dpCurrentPage;
    dpCurrentPage = id;
    if(DP_PAGE_TITLES[id]) document.title = DP_PAGE_TITLES[id];
    if(id !== 'home'){ dpHeroStop(); dpSlideAuto(false); }
    if(id === 'home'){ dpRenderHomeDynamic(); if(prev !== 'home') dpHeroStart(); dpSlideAuto(true); }
    if(id === 'profile') dpRenderProfile();
    if(id === 'settings') dpFillProfileForm();
    if(id === 'user') dpRenderUser();
    if(id === 'admin') dpRenderAdmin();
    if(id === 'notes') dpRenderNotes();
    if(id === 'interview') dpRenderInterview();
    if(id === 'cheatsheets') dpRenderCheats();
    if(id === 'resources') renderSources();
    if(id === 'tools') dpRenderChallenges();
    if(id === 'exam') dpExamAfterRender();
    if(id === 'watch') dpRenderWatch(true);
    else if(prev === 'watch') dpLeaveWatch();
    if(id !== 'settings') dpSettingsSpy(false); else dpSettingsSpy(true);
    if(id !== 'learn' && dpReadObserver){ dpReadObserver.disconnect(); dpReadObserver = null; }
    dpPaintNavActive(id);
    dpRouteChanged();
  }

  // Footer brand mirrors the header one
  (function(){
    var fb = document.getElementById('footerBrand'), hb = document.getElementById('brandHomeBtn');
    if(fb && hb) fb.innerHTML = hb.innerHTML;
  })();

  dpReady = true;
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
  // Accounts: who's signed in, then pull their saved progress. Review ratings load for everyone.
  // XP for the daily visit only counts for people who can actually use the site (not guests at the sign-in wall).
  dpLoadMe().then(function(me){ if(me || !dpAuth.available){ dpMarkVisit(); dpRefreshChrome(); } if(me) dpSyncStart(); else dpSyncUncover(); });
  dpLoadReviewSummary();
  // Read-only hooks for the automated smoke tests (no effect on the page).
  window.__dpTest = {gen: dpGeneratedItem, grade: dpLocalGradeEssay, level: dpLevelInfo, splitComment: dpSplitComment};
