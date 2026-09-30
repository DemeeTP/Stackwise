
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

  // 5) Motion, one rule everywhere: what's leaving fades out first, then what's arriving fades in with a
  //    small rise. They never overlap. The header, search bar and menus stay live the whole time.
  var dpVtReplay = false;       // true while a held click is replayed (21_gate's nav-once guard lets it through)
  var dpMegaCloseNow = null;    // set below: hides the Resources menu at once (no fade)
  var DP_PAGE_OUT = 320, DP_PAGE_IN = 650;
  function dpMotionOk(){ return !!document.body.animate && !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  // A fade must never leave something invisible: if the browser pauses it (tab in the background), it's
  // finished shortly after it should have ended.
  function dpEnsureDone(anim, ms){ if(anim) setTimeout(function(){ try { if(anim.playState !== 'finished' && anim.playState !== 'idle') anim.finish(); } catch(e){} }, ms + 300); }
  // Fade out and stay out (the caller swaps the content, then cancels this and fades the new content in).
  function dpAnimHoldOut(el){
    var from = 1; try { from = parseFloat(getComputedStyle(el).opacity); if(!(from >= 0)) from = 1; } catch(e){}
    return el.animate([{opacity: from}, {opacity: 0}], {duration: DP_PAGE_OUT, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards'});
  }
  function dpAnimIn(el, rise){
    var a = el.animate([{opacity: 0, translate: '0 ' + (rise || 12) + 'px'}, {opacity: 1, translate: '0 0'}],
      {duration: DP_PAGE_IN, easing: 'cubic-bezier(.22,.61,.36,1)', fill: 'backwards'});
    dpEnsureDone(a, DP_PAGE_IN);
    return a;
  }
  (function(){
    if(!document.body.animate) return;
    var root = document.documentElement;
    root.classList.add('dp-vt');

    // ----- page switches -----
    // The switch itself happens right away (URL, page state, everything that reads it). Only what you see
    // is staged: the old page stays on screen as an unclickable copy in place and fades out, the new page
    // is laid out but invisible; when the old one is gone, the new one fades in.
    var raw = showPage, ghost = null, ghostAnim = null, entering = null, timer = null, inAnim = null;
    var dropGhost = function(){
      if(ghostAnim){ try { ghostAnim.cancel(); } catch(e){} ghostAnim = null; }
      if(ghost){ ghost.classList.remove('dp-leaving'); ghost.style.top = ''; ghost.style.height = ''; ghost = null; }
    };
    var phaseIn = function(){
      timer = null;
      dropGhost();
      root.classList.remove('dp-switching');
      var el = entering; entering = null;
      if(!el) return;
      el.classList.remove('dp-entering');
      if(el.classList.contains('active')) inAnim = dpAnimIn(el, 12);
    };
    showPage = function(id){
      var cur = document.querySelector('main > section.page.active');
      if(!cur || cur.id === id || !dpMotionOk()) return raw.apply(this, arguments);
      // Already switching: the old page keeps fading, only the page waiting behind it changes.
      if(timer){
        var r0 = raw.apply(this, arguments);
        var nx = document.querySelector('main > section.page.active');
        if(entering && entering !== nx) entering.classList.remove('dp-entering');
        if(nx === ghost) dropGhost();
        entering = nx;
        if(nx) nx.classList.add('dp-entering');
        return r0;
      }
      var y = window.scrollY, top = cur.offsetTop;
      var holdOut = dpAnimHoldOut(cur);
      if(inAnim){ try { inAnim.cancel(); } catch(e){} inAnim = null; }
      var r = raw.apply(this, arguments);
      var now = document.querySelector('main > section.page.active');
      if(!now || now === cur){ try { holdOut.cancel(); } catch(e){} return r; }
      // keep the old page exactly where it was on screen, even though the window has scrolled to the top
      ghost = cur; ghostAnim = holdOut;
      cur.classList.add('dp-leaving');
      cur.style.top = (top - y) + 'px';
      cur.style.height = (y + window.innerHeight) + 'px';
      entering = now;
      now.classList.add('dp-entering');
      root.classList.add('dp-switching');
      timer = setTimeout(phaseIn, DP_PAGE_OUT);
      return r;
    };

    // ----- buttons that swap what's inside a page -----
    // The click is held for a moment: the part of the page it changes fades out, then the click runs and
    // the new content fades in. Only that part moves (e.g. the Courses grid, not its topic list).
    var DP_SWAPS = [
      ['#srcTopicList .src-topic, .src-topic-all, #srcTabs .src-tab, [data-src-level], [data-src-quick]', '#resources .src-main'],
      ['.learn-chapter-item, .learn-nav-btn, .learn-topic-btn[aria-expanded="false"]', '#learnContent'],
      ['[data-cs-topic2]', '#cs2'],
      ['[data-cs-filter]', '#csBlocks'],
      ['[data-nt-tab]', '#notesGrid'],
      ['[data-ch-topic], [data-ch-open], [data-ch-back], [data-ch-home]', null],
      ['[data-drill-topic], [data-drill-level], [data-help-cat], [data-sp-topic], [data-nt-open]', null]
    ];
    var pend = null;
    document.addEventListener('click', function(e){
      if(dpVtReplay || !e.isTrusted || e.button > 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey || !dpMotionOk()) return;
      if(timer || document.body.classList.contains('guest-preview') || document.body.classList.contains('touring')) return;
      var sec = document.querySelector('main > section.page.active');
      if(!sec || !e.target.closest) return;
      var hit = null, regionSel = null;
      for(var i = 0; i < DP_SWAPS.length && !hit; i++){
        var el = e.target.closest(DP_SWAPS[i][0]);
        if(el && sec.contains(el)){ hit = el; regionSel = DP_SWAPS[i][1]; }
      }
      if(!hit || hit.disabled || hit.getAttribute('aria-disabled') === 'true') return;
      var a = hit.closest('a[href]'); if(a && a.getAttribute('href') !== '#') return;
      e.preventDefault(); e.stopImmediatePropagation();
      if(pend){ pend.target = e.target; pend.x = e.clientX; pend.y = e.clientY; return; }   // latest click wins
      var region = (regionSel && sec.querySelector(regionSel)) || sec;
      pend = {target: e.target, x: e.clientX, y: e.clientY, regionSel: regionSel, sec: sec, region: region, anim: dpAnimHoldOut(region)};
      region.style.pointerEvents = 'none';
      setTimeout(function(){
        var p = pend; pend = null;
        p.region.style.pointerEvents = '';
        dpVtReplay = true;
        try { if(p.target.isConnected) p.target.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true, view: window, clientX: p.x, clientY: p.y})); }
        catch(err){}
        finally { dpVtReplay = false; }
        var sec2 = document.querySelector('main > section.page.active');
        var nr = sec2 === p.sec ? ((p.regionSel && sec2.querySelector(p.regionSel)) || sec2) : null;
        try { p.anim.cancel(); } catch(err){}
        if(nr && !timer) dpAnimIn(nr, 8);
      }, DP_PAGE_OUT);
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
