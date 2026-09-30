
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
  var dpVtReplay = false;       // true while a transition replays the click that started it
  var dpMegaCloseNow = null;    // set below: hides the Resources menu at once (no fade)
  (function(){
    if(!document.startViewTransition) return;
    document.documentElement.classList.add('dp-vt');
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
    var calmMotion = function(){ return (reduce && reduce.matches) || document.hidden; };
    var raw = showPage, inVt = false;
    // Runs update() inside a view transition. It always runs exactly once: in the transition's callback, or
    // straight away if the browser skips or aborts it. The class on <html> picks the animation style.
    var runVt = function(update, cls){
      var root = document.documentElement, done = false;
      var once = function(){ if(done) return; done = true; update(); };
      if(cls) root.classList.add(cls);
      var clear = function(){ if(cls) root.classList.remove(cls); };
      try {
        var vt = document.startViewTransition(once);
        var quiet = function(){};
        if(vt.ready) vt.ready.catch(quiet);
        if(vt.updateCallbackDone) vt.updateCallbackDone.catch(quiet);
        vt.finished.then(clear, function(){ clear(); once(); });
        setTimeout(once, 400);
        setTimeout(clear, 2500);
      } catch(e){ clear(); once(); }
    };
    showPage = function(id){
      var cur = document.querySelector('main > section.page.active');
      if(inVt || !cur || cur.id === id || calmMotion()) return raw.apply(this, arguments);
      var self = this, args = arguments;
      inVt = true;
      // A menu that's fading out would be frozen into the transition: hide it now, and again when the page swaps.
      if(dpMegaCloseNow) dpMegaCloseNow();
      runVt(function(){ try { if(dpMegaCloseNow) dpMegaCloseNow(); raw.apply(self, args); } finally { inVt = false; } }, null);
    };

    // 6) Buttons that swap what's inside a page (topic and filter tabs, Docs chapters, cheat sheet topics,
    //    notes, challenge views) get the same soft cross-fade, without the rise. The click is held, and
    //    replayed inside the transition so the old view can fade out first.
    var DP_SWAP_SEL = '.learn-chapter-item, .learn-topic-btn, .learn-nav-btn, #srcTopicList .src-topic, .src-topic-all, #srcTabs .src-tab, ' +
      '[data-src-level], [data-src-quick], [data-cs-topic2], [data-cs-filter], [data-nt-tab], [data-nt-open], [data-ch-topic], [data-ch-open], ' +
      '[data-ch-back], [data-ch-home], [data-drill-topic], [data-drill-level], [data-help-cat], [data-sp-topic]';
    document.addEventListener('click', function(e){
      if(dpVtReplay || inVt || e.defaultPrevented || !e.isTrusted || e.button > 0 || e.ctrlKey || e.metaKey || e.shiftKey || calmMotion()) return;
      var el = e.target.closest && e.target.closest(DP_SWAP_SEL);
      if(!el || !el.closest('main > section.page.active') || document.body.classList.contains('guest-preview')) return;
      var a = el.closest('a[href]'); if(a && a.getAttribute('href') !== '#') return;
      e.preventDefault(); e.stopImmediatePropagation();
      var target = e.target;
      inVt = true;
      runVt(function(){
        dpVtReplay = true;
        try { target.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true, view: window, clientX: e.clientX, clientY: e.clientY})); }
        finally { dpVtReplay = false; inVt = false; }
      }, 'dp-vt-soft');
    }, true);
  })();

  // 7) Resources menu: opens softly, fades out when it closes, and its Docs / Cheat sheets / Courses tabs fade between panels.
  (function(){
    if(!resourcesMegaEl || !resourcesNavItem) return;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
    var rawSync = syncResourcesMega, closing = null;
    dpMegaCloseNow = function(){
      if(closing){ try { closing.cancel(); } catch(e){} closing = null; }
      if(!resourcesNavItem.classList.contains('open') && !resourcesMegaEl.hidden) rawSync();
    };
    syncResourcesMega = function(){
      var open = resourcesNavItem.classList.contains('open');
      if(open){ if(closing){ try { closing.cancel(); } catch(e){} closing = null; } return rawSync.apply(this, arguments); }
      if(resourcesMegaEl.hidden || closing || !resourcesMegaEl.animate || (reduce && reduce.matches)) return closing ? undefined : rawSync.apply(this, arguments);
      if(resourcesNavLink) resourcesNavLink.setAttribute('aria-expanded', 'false');
      closing = resourcesMegaEl.animate([{opacity: 1, translate: '0 0'}, {opacity: 0, translate: '0 -8px'}], {duration: 260, easing: 'ease-in', fill: 'forwards'});
      var anim = closing;
      var finish = function(){
        if(closing !== anim) return;
        closing = null;
        if(!resourcesNavItem.classList.contains('open')) rawSync();
        try { anim.cancel(); } catch(e){}
      };
      anim.finished.then(finish, function(){});
      setTimeout(finish, 320);
    };
    var rawTab = setMegaTab;
    setMegaTab = function(name){
      var r = rawTab.apply(this, arguments);
      if(!resourcesMegaEl.hidden && !(reduce && reduce.matches)){
        var p = resourcesMegaEl.querySelector('.mega-panel:not([hidden])');
        if(p && p.animate) p.animate([{opacity: 0, translate: '0 8px'}, {opacity: 1, translate: '0 0'}], {duration: 380, easing: 'cubic-bezier(.22,.61,.36,1)'});
      }
      return r;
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
