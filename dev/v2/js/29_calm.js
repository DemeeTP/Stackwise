
  // ---------- Calm clicks: no "refresh" feeling when you click (or spam) buttons ----------
  // 1) A filter/tab that's already selected does nothing when clicked again.
  // 2) An on/off button clicked again within a blink is ignored, so spamming it flips it once.
  // 3) Once a page has settled, anything a click re-draws appears instantly instead of replaying
  //    the page's entrance animations (that replay is what made lists look like they reloaded).
  var DP_RADIO_SEL = '#srcTopicList .src-topic, #srcTabs .src-tab, [data-src-level], [data-cs-topic2], [data-cs-filter], [data-drill-topic], [data-drill-level], [data-help-cat], [data-adm-mode], [data-adm-range], [data-adm-sort], [data-adm-fb], [data-sp-topic], [data-vis], [data-nt-tab]';
  var DP_TOGGLE_SEL = '[aria-pressed], [data-watch-row], [data-watch-toggle], [data-cs-know], [data-vote], #themeToggle, #wcCC';
  var DP_SPAM_MS = 280, dpLastClick = {key: null, at: 0};
  function dpClickKey(b){
    var k = '';
    for(var i = 0; i < b.attributes.length; i++){ var a = b.attributes[i]; if(a.name.indexOf('data-') === 0 || a.name === 'id') k += a.name + '=' + a.value + ';'; }
    return k || b;
  }
  function dpIsSelected(b){
    return b.classList.contains('on') || b.classList.contains('active') || ['aria-pressed', 'aria-selected', 'aria-current', 'aria-checked'].some(function(a){ return b.getAttribute(a) === 'true'; });
  }
  document.addEventListener('click', function(e){
    if(!e.isTrusted || !e.target.closest) return;
    var b = e.target.closest('button, [role="button"], [role="tab"], a[data-go], a[data-play]');
    if(!b || b.closest('input, textarea, select, .wc-bar, .wc-hit')) return;
    var stop = function(){ e.stopImmediatePropagation(); e.preventDefault(); };
    if(b.matches(DP_RADIO_SEL) && dpIsSelected(b)) return stop();
    var q = b.getAttribute('data-src-quick');
    if(q && typeof dpSrcSort !== 'undefined' && dpSrcSort === q) return stop();
    // Only on/off buttons get the spam guard; steppers (Next, +1 lecture, arrows) must stay clickable fast.
    if(!b.matches(DP_TOGGLE_SEL)) return;
    // Buttons are often re-drawn by their own click, so "the same button" means the same data-* target.
    var key = dpClickKey(b), now = e.timeStamp || Date.now();
    if(dpLastClick.key === key && now - dpLastClick.at < DP_SPAM_MS){ dpLastClick.at = now; return stop(); }
    dpLastClick.key = key; dpLastClick.at = now;
  }, true);

  var DP_ENTRANCE = {fadeUp: 1, fadeIn: 1, slideIn: 1, pop: 1, tlIn: 1, growW: 1, growH: 1, spIn: 1, dropIn2: 1, fsPop: 1, fsDraw: 1, admGrow: 1, bnPop: 1};
  var dpCalm = false, dpCalmTimer = null, dpSnapUntil = 0;
  function dpCalmReset(){ dpCalm = false; clearTimeout(dpCalmTimer); dpCalmTimer = setTimeout(function(){ dpCalm = true; }, 1500); }
  // 4) Switching pages: the whole page moves as one (see the page transition below). Cards don't pop in
  //    one by one; their own entrance animations are skipped (the very first load keeps them).
  function dpSnapNode(n){
    if(!n || n.nodeType !== 1 || !n.getAnimations) return;
    try { n.getAnimations({subtree: true}).forEach(function(a){ if(a.animationName && DP_ENTRANCE[a.animationName]) a.finish(); }); } catch(e){}
  }
  function dpSnapPage(){
    dpSnapUntil = Date.now() + 1500;
    var pg = document.querySelector('main > section.page.active');
    dpSnapNode(pg);
    setTimeout(function(){ dpSnapNode(document.querySelector('main > section.page.active')); }, 0);
  }
  function dpCalmNode(n){
    if(n.nodeType !== 1 || !n.closest('section.page.active') || !n.getAnimations) return;
    try { n.getAnimations({subtree: true}).forEach(function(a){ if(a.animationName && DP_ENTRANCE[a.animationName]) a.finish(); }); } catch(e){}
  }
  if(window.MutationObserver){
    new MutationObserver(function(muts){
      var snap = !dpCalm && Date.now() < dpSnapUntil;
      if(!dpCalm && !snap) return;
      for(var i = 0; i < muts.length; i++){ var add = muts[i].addedNodes; for(var j = 0; j < add.length; j++){ if(snap) dpSnapNode(add[j]); else dpCalmNode(add[j]); } }
    }).observe(document.querySelector('main') || document.body, {childList: true, subtree: true});
  }
  (function(){
    var onPage = dpOnPage;
    dpOnPage = function(id){
      var switched = id !== dpCurrentPage, first = !dpCurrentPage;
      if(switched) dpCalmReset();
      var r = onPage.apply(this, arguments);
      if(switched && !first) dpSnapPage();
      return r;
    };
  })();
  dpCalmReset();

  // 5) Page transition: the old page fades out and the new one fades in with a small rise (~0.35s),
  //    header stays put. Uses the browser's View Transitions; without them, section.page gets a plain fade.
  (function(){
    if(!document.startViewTransition) return;
    document.documentElement.classList.add('dp-vt');
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
    var raw = showPage, inVt = false;
    showPage = function(id){
      var cur = document.querySelector('main > section.page.active');
      if(inVt || !cur || cur.id === id || (reduce && reduce.matches) || document.hidden) return raw.apply(this, arguments);
      var self = this, args = arguments;
      inVt = true;
      try { document.startViewTransition(function(){ try { raw.apply(self, args); } finally { inVt = false; } }); }
      catch(e){ inVt = false; raw.apply(self, args); }
    };
  })();

  // Docs: after opening a topic, bring it to the top of the topic list so its chapters are in view.
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('#learn .learn-topic-btn');
    if(!b) return;
    setTimeout(function(){
      var side = document.querySelector('#learn .docs-sidebar'), btn = document.querySelector('#learn .learn-topic-btn[aria-expanded="true"]');
      if(!side || !btn || side.scrollHeight <= side.clientHeight) return;
      var top = btn.getBoundingClientRect().top - side.getBoundingClientRect().top + side.scrollTop - 8;
      try { side.scrollTo({top: Math.max(0, top), behavior: 'smooth'}); } catch(err){ side.scrollTop = top; }
    }, 60);
  });
