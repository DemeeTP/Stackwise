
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

  // 5) Page transition: the old page fades out while the new one fades in with a small rise.
  //    Only the page area animates; the header, search bar and everything else stay live and clickable,
  //    and clicking another tab mid-transition just switches again. (The old page stays on screen as a
  //    see-through, unclickable "ghost" while it fades.)
  var dpVtReplay = false;       // kept for 21_gate (no click is held or replayed any more)
  var dpMegaCloseNow = null;    // set below: hides the Resources menu at once (no fade)
  var DP_PAGE_OUT = 380, DP_PAGE_IN = 750, DP_PAGE_IN_DELAY = 160;
  // A fade must never leave something invisible: if the browser pauses it (tab in the background), it's
  // finished shortly after it should have ended.
  function dpMotionOk(){ return !!document.body.animate && !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  // The same motion everywhere: things leaving fade out, things arriving fade in with a small rise.
  function dpAnimIn(el){
    var a = el.animate([{opacity: 0, translate: '0 16px'}, {opacity: 1, translate: '0 0'}],
      {duration: DP_PAGE_IN, delay: DP_PAGE_IN_DELAY, easing: 'cubic-bezier(.22,.61,.36,1)', fill: 'backwards'});
    dpEnsureDone(a, DP_PAGE_IN + DP_PAGE_IN_DELAY);
    return a;
  }
  function dpAnimOut(el, done){
    var a = el.animate([{opacity: 1}, {opacity: 0}], {duration: DP_PAGE_OUT, easing: 'ease', fill: 'forwards'}), fin = false;
    var f = function(){ if(fin) return; fin = true; try { a.cancel(); } catch(e){} if(done) done(); };
    a.onfinish = f; setTimeout(f, DP_PAGE_OUT + 200);
    return a;
  }
  function dpEnsureDone(anim, ms){ if(anim) setTimeout(function(){ try { if(anim.playState !== 'finished' && anim.playState !== 'idle') anim.finish(); } catch(e){} }, ms + 300); }
  (function(){
    if(!document.body.animate) return;
    document.documentElement.classList.add('dp-vt');
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
    var calmMotion = function(){ return reduce && reduce.matches; };
    var raw = showPage, ghost = null, ghostAnim = null, inAnim = null;
    var clearGhost = function(){
      if(ghostAnim){ try { ghostAnim.cancel(); } catch(e){} ghostAnim = null; }
      if(ghost){ ghost.classList.remove('dp-leaving'); ghost.style.top = ''; ghost = null; }
    };
    showPage = function(id){
      var cur = document.querySelector('main > section.page.active');
      if(!cur || cur.id === id || calmMotion()) return raw.apply(this, arguments);
      clearGhost();
      var top = cur.offsetTop;
      var r = raw.apply(this, arguments);
      var now = document.querySelector('main > section.page.active');
      if(!now || now === cur) return r;
      ghost = cur;
      cur.classList.add('dp-leaving');
      cur.style.top = top + 'px';
      var g = ghostAnim = cur.animate([{opacity: 1}, {opacity: 0}], {duration: DP_PAGE_OUT, easing: 'ease', fill: 'forwards'});
      g.onfinish = function(){ if(ghostAnim === g) clearGhost(); };
      setTimeout(function(){ if(ghostAnim === g) clearGhost(); }, DP_PAGE_OUT + 200);
      if(inAnim){ try { inAnim.cancel(); } catch(e){} }
      inAnim = now.animate([{opacity: 0, translate: '0 16px'}, {opacity: 1, translate: '0 0'}],
        {duration: DP_PAGE_IN, delay: DP_PAGE_IN_DELAY, easing: 'cubic-bezier(.22,.61,.36,1)', fill: 'backwards'});
      dpEnsureDone(inAnim, DP_PAGE_IN + DP_PAGE_IN_DELAY);
      return r;
    };

    // 6) Buttons that swap what's inside a page (topic and filter tabs, Docs chapters, cheat sheet topics,
    //    notes, challenge views): the click works right away, and whatever it re-draws fades in softly.
    var DP_SWAP_SEL = '.learn-chapter-item, .learn-topic-btn, .learn-nav-btn, #srcTopicList .src-topic, .src-topic-all, #srcTabs .src-tab, ' +
      '[data-src-level], [data-src-quick], [data-cs-topic2], [data-cs-filter], [data-nt-tab], [data-nt-open], ' +
      '[data-drill-topic], [data-drill-level], [data-help-cat], [data-sp-topic]';

    // Challenges: moving between its views (topics, a topic's missions, a mission, back) is like changing
    // page, so it gets the full page transition. A copy of the old view fades out on top of the new one.
    var DP_CH_VIEW = '[data-ch-topic], [data-ch-open], [data-ch-back], [data-ch-home]';
    var chGhost = null;
    document.addEventListener('click', function(e){
      if(!e.isTrusted || e.button > 0 || calmMotion()) return;
      var el = e.target.closest && e.target.closest(DP_CH_VIEW);
      var sec = el && el.closest('main > section.page.active');
      if(!sec || document.body.classList.contains('guest-preview')) return;
      var top = sec.offsetTop, copy = sec.cloneNode(true);
      copy.classList.remove('active'); copy.removeAttribute('id');
      Array.prototype.forEach.call(copy.querySelectorAll('[id]'), function(n){ n.removeAttribute('id'); });
      setTimeout(function(){
        if(!sec.isConnected || !sec.classList.contains('active')) return;
        if(chGhost && chGhost.parentNode) chGhost.parentNode.removeChild(chGhost);
        chGhost = copy;
        copy.classList.add('dp-leaving'); copy.style.top = top + 'px'; copy.setAttribute('aria-hidden', 'true');
        sec.parentNode.insertBefore(copy, sec.nextSibling);
        dpAnimOut(copy, function(){ if(copy.parentNode) copy.parentNode.removeChild(copy); if(chGhost === copy) chGhost = null; });
        if(inAnim){ try { inAnim.cancel(); } catch(err){} }
        inAnim = dpAnimIn(sec);
      }, 0);
    }, true);
    var swapUntil = 0, swapped = [], swapTimer = null;
    document.addEventListener('click', function(e){
      if(!e.isTrusted || e.button > 0 || calmMotion()) return;
      var el = e.target.closest && e.target.closest(DP_SWAP_SEL);
      if(!el || !el.closest('main > section.page.active') || document.body.classList.contains('guest-preview')) return;
      swapUntil = Date.now() + 400;
    }, true);
    var fadeSwapped = function(){
      swapTimer = null;
      var list = swapped; swapped = [];
      list = list.filter(function(n, i){ return n.isConnected && list.indexOf(n) === i && !list.some(function(o){ return o !== n && o.contains(n); }); });
      list.forEach(function(n){
        if(n.matches('main, main > section.page')) return;
        try { dpEnsureDone(n.animate([{opacity: 0, translate: '0 6px'}, {opacity: 1, translate: '0 0'}], {duration: 480, easing: 'cubic-bezier(.22,.61,.36,1)'}), 480); } catch(e){}
      });
    };
    var mainEl = document.querySelector('main');
    if(mainEl && window.MutationObserver) new MutationObserver(function(muts){
      if(Date.now() > swapUntil) return;
      muts.forEach(function(m){
        var t = m.target;
        if(m.type !== 'childList' || !m.addedNodes.length || t.nodeType !== 1 || !t.closest('main > section.page.active')) return;
        swapped.push(t);
      });
      if(swapped.length && !swapTimer) swapTimer = setTimeout(fadeSwapped, 0);
    }).observe(mainEl, {childList: true, subtree: true});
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
      closing = resourcesMegaEl.animate([{opacity: 1, translate: '0 0'}, {opacity: 0, translate: '0 -8px'}], {duration: 320, easing: 'ease-in', fill: 'forwards'});
      var anim = closing;
      var finish = function(){
        if(closing !== anim) return;
        closing = null;
        if(!resourcesNavItem.classList.contains('open')) rawSync();
        try { anim.cancel(); } catch(e){}
      };
      anim.finished.then(finish, function(){});
      setTimeout(finish, 400);
    };
    var rawTab = setMegaTab;
    setMegaTab = function(name){
      var r = rawTab.apply(this, arguments);
      if(!resourcesMegaEl.hidden && !(reduce && reduce.matches)){
        var p = resourcesMegaEl.querySelector('.mega-panel:not([hidden])');
        if(p && p.animate) dpEnsureDone(p.animate([{opacity: 0, translate: '0 8px'}, {opacity: 1, translate: '0 0'}], {duration: 480, easing: 'cubic-bezier(.22,.61,.36,1)'}), 480);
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
