
  // ---------- Login wall: the learning pages need an account (only where accounts exist) ----------
  // Home, the legal pages, the sign-in page and public profiles stay open to everyone.
  var DP_GATED = {learn: 1, cheatsheets: 1, resources: 1, watch: 1, exam: 1, essay: 1, tools: 1, profile: 1, settings: 1, admin: 1, notes: 1, interview: 1, certs: 1, linux: 1};
  var DP_PAGE_LABEL = {learn: 'the Docs', cheatsheets: 'the cheat sheets', resources: 'Sources', watch: 'this video', exam: 'the exam', essay: 'Essay practice', tools: 'Challenges', profile: 'your profile', settings: 'Settings', admin: 'the dashboard', notes: 'your notes', interview: 'Interview prep', certs: 'certificates', linux: 'the Linux path'};
  // Guests may open these from the top bar and look at the first screen; clicking anything inside asks them to sign up.
  var DP_PREVIEW = {learn: 1, cheatsheets: 1, resources: 1, exam: 1, essay: 1, tools: 1, interview: 1, certs: 1, linux: 1};
  // v185: open to everyone for now. While true, guests can use every learning page without an account; only
  // the pages that are about an account (profile, settings, notes, dashboard) still ask them to sign in, and a
  // certificate test still needs one. Set to false (and OPEN_TO_ALL in functions/docs too) to bring the wall back.
  var DP_OPEN_TO_ALL = true;
  if(DP_OPEN_TO_ALL) Object.keys(DP_PREVIEW).concat(['watch']).forEach(function(k){ delete DP_GATED[k]; });
  var DP_TOPBAR = '.topbar, #resourcesMega';
  // The one video guests can watch on the site (the tour ends on it). Everything else needs an account.
  var DP_FREE_VID = 'CLh2ACdXNbc';
  // Docs: guests can read one chapter, the first Linux one. Every other chapter needs an account.
  var DP_FREE_DOC_TOPIC = 'Linux', DP_FREE_DOC_CH = 0;
  function dpGuestDocsGuard(){
    if(!dpIsGuestWalled() || !megaHooks.docsState || !megaHooks.openDocsAt || dpCurrentPage !== 'learn') return;
    // Search engine crawlers may read every chapter: the server marks the sign-up-only ones for them
    // (Google's "content behind a registration wall" markup), which is how they're allowed to index it.
    if(/bot|crawl|spider|slurp|mediapartners|googleother|bingpreview/i.test(navigator.userAgent || '')) return;
    var st = megaHooks.docsState();
    if(st.topic === DP_FREE_DOC_TOPIC && st.chapter === DP_FREE_DOC_CH) return;
    megaHooks.openDocsAt(DP_FREE_DOC_TOPIC, DP_FREE_DOC_CH);
    dpSignInFor = 'learn';
    dpSignInNext = DP_ROUTING ? dpCurrentPath() : '';
    setTimeout(function(){ dpOpenSignIn('', true); }, 30);
  }
  function dpGuestFreeBlock(){
    var sec = document.getElementById('resources');
    if(!sec || sec.querySelector('.guest-free')) return;
    var v = (DP.videos && DP.videos[DP_FREE_VID]) || {};
    var box = document.createElement('div');
    box.className = 'guest-free';
    box.innerHTML = '<div class="gf-head"><h1>Courses</h1><p>Every course plays right here and remembers where you stopped. Here is one to try, free.</p></div>' +
      '<button type="button" class="gf-card" data-play="' + DP_FREE_VID + '" data-play-t="0">' +
        '<span class="gf-thumb"><img alt="" src="https://i.ytimg.com/vi/' + DP_FREE_VID + '/hqdefault.jpg" onerror="this.remove()"><span class="gf-play">' + DP_ICONS.play + '</span></span>' +
        '<span class="gf-body"><span class="gf-tag">Free to watch</span><b>' + dpEsc(v.t || 'Linux commands for DevOps') + '</b><span class="gf-by">' + dpEsc(v.a || '') + (v.len ? ' · ' + Math.round(v.len / 60) + ' min' : '') + '</span></span>' +
      '</button>' +
      '<div class="gf-more"><span>' + DP_ICONS.lock + ' The rest of the courses, their tests and the exam open when you sign up.</span><button type="button" class="btn btn-grad" data-action="signin">Sign up free</button></div>';
    sec.insertBefore(box, sec.firstChild);
  }
  var dpSignInNext = '', dpSignInFor = '';
  var AUTH_HINT_KEY = 'fn-auth-hint';
  function dpAuthHint(){ try { return localStorage.getItem(AUTH_HINT_KEY) === '1'; } catch(e){ return false; } }
  function dpIsGuestWalled(){ return dpAuth.checked && dpAuth.available && !dpMe; }

  // Called first thing in dpOnPage. Returns true when it sent the visitor to the sign-in page instead.
  function dpGate(id){
    if(!DP_GATED[id]){ document.body.classList.remove('on-gated', 'guest-preview', 'guest-courses'); return false; }
    document.body.classList.add('on-gated');
    var preview = dpIsGuestWalled() && !!DP_PREVIEW[id];
    var freeWatch = dpIsGuestWalled() && id === 'watch' && dpWatchVid === DP_FREE_VID;
    document.body.classList.toggle('guest-preview', preview);
    document.body.classList.toggle('guest-courses', preview && id === 'resources');
    if(preview && id === 'resources') dpGuestFreeBlock();
    if(preview && id === 'learn') setTimeout(dpGuestDocsGuard, 0);   // after the router has opened a chapter
    if(preview || freeWatch) return false;
    if(dpIsGuestWalled()){
      // Stay where you were (or Home) and open the sign-in dropdown.
      var back = dpCurrentPage && !DP_GATED[dpCurrentPage] && dpCurrentPage !== id ? dpCurrentPage : 'home';
      dpCurrentPage = id;
      dpSignInFor = id;
      dpSignInNext = DP_ROUTING ? dpCurrentPath() : '';
      showPage(back);
      setTimeout(function(){ dpOpenSignIn('', true); }, 30);
      return true;
    }
    return false;
  }
  // While we don't yet know if someone is signed in, a learning page stays hidden (no flash of content).
  if(!dpAuthHint() && /^https?:$/.test(location.protocol)) document.body.classList.add('auth-pending');
  setTimeout(function(){ document.body.classList.remove('auth-pending'); }, 4000);
  function dpGateAfterAuth(){
    document.body.classList.remove('auth-pending');
    try { if(dpMe) localStorage.setItem(AUTH_HINT_KEY, '1'); else localStorage.removeItem(AUTH_HINT_KEY); } catch(e){}
    if(dpMe){ dpHideSignIn(); document.body.classList.remove('guest-preview', 'guest-courses'); }
    if(dpCurrentPage && DP_GATED[dpCurrentPage] && dpIsGuestWalled()) dpGate(dpCurrentPage);
  }

  // ---------- Guests: clicking something that leads into a learning page just drops the sign-in down ----------
  // (no page switch, no scroll jump, no re-render). The gate above is only the fallback for typed URLs.
  var DP_DEST_SEL = '[data-gated], [data-play], [data-docs-topic], [data-cs-topic], [data-cs-topic2], [data-src-topic], [data-src-kind], [data-mega-kind], [data-mega-open], [data-test-video], [data-jb-udemy], [data-go], [data-mega-page], [data-open-page], .nav-link[data-target]';
  function dpDestPage(el){
    var t;
    if(el.hasAttribute('data-gated')) return el.getAttribute('data-gated');
    if(el.hasAttribute('data-play')) return 'watch';
    if(el.hasAttribute('data-docs-topic')) return 'learn';
    if(el.hasAttribute('data-cs-topic') || el.hasAttribute('data-cs-topic2')) return 'cheatsheets';
    if(el.hasAttribute('data-src-topic') || el.hasAttribute('data-src-kind') || el.hasAttribute('data-mega-kind') || el.hasAttribute('data-jb-udemy')) return 'resources';
    if(el.hasAttribute('data-test-video')) return 'exam';
    if((t = el.getAttribute('data-mega-open'))) return t === 'docs' ? 'learn' : t === 'cheatsheets' ? 'cheatsheets' : 'resources';
    return el.getAttribute('data-go') || el.getAttribute('data-mega-page') || el.getAttribute('data-open-page') || el.getAttribute('data-target') || null;
  }
  function dpGuestIntercept(e){
    if(document.body.classList.contains('touring')) return;
    if(!dpIsGuestWalled() || (e.type === 'auxclick' && e.button !== 1)) return;
    if(e.type === 'click' && e.target.closest && e.target.closest('#heroContinueBtn')){ e.preventDefault(); e.stopImmediatePropagation(); dpTourStart(); return; }
    var el = e.target.closest && e.target.closest(DP_DEST_SEL);
    if(!el || el.closest('#signinDrop')) return;
    var dest = dpDestPage(el);
    if(!dest || !DP_GATED[dest]) return;
    var docTopic = el.getAttribute('data-mega-open') === 'docs' ? el.getAttribute('data-topic') : null;
    if(docTopic && docTopic !== DP_FREE_DOC_TOPIC){ /* another topic's chapter: sign up first */ }
    else if(DP_PREVIEW[dest] && el.closest(DP_TOPBAR) && !el.closest('#searchResults')) return;
    if(dest === 'watch' && el.getAttribute('data-play') === DP_FREE_VID) return;
    e.preventDefault(); e.stopImmediatePropagation();
    dpSignInFor = dest;
    dpSignInNext = dpHrefFor(el) || (DP_PAGE_PATH[dest] || '');
    dpOpenSignIn('', true);
  }
  // Inside a preview page nothing works for guests: a click opens the sign-up dropdown instead.
  function dpPreviewBlock(e){
    if(document.body.classList.contains('touring')) return;
    if(!document.body.classList.contains('guest-preview') || !dpIsGuestWalled()) return;
    if(!(e.target.closest && e.target.closest('main > section.page.active')) || e.target.closest('.guest-free')) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if(e.type === 'focusin' && e.target.blur) e.target.blur();
    if(e.type !== 'click') return;
    dpSignInFor = dpCurrentPage;
    dpSignInNext = DP_ROUTING ? dpCurrentPath() : '';
    dpOpenSignIn('', true);
  }
  ['click', 'auxclick', 'mousedown', 'dblclick', 'keydown', 'focusin', 'submit', 'contextmenu'].forEach(function(t){ window.addEventListener(t, dpPreviewBlock, true); });
  window.addEventListener('click', dpGuestIntercept, true);
  window.addEventListener('auxclick', dpGuestIntercept, true);
  window.addEventListener('mousedown', function(e){ if(e.button === 1 && dpIsGuestWalled() && e.target.closest && e.target.closest(DP_DEST_SEL)) e.preventDefault(); }, true);

  // ---------- Middle-click / Ctrl-click opens things in a new tab ----------
  function dpHrefFor(el){
    if(!DP_ROUTING) return null;
    var t;
    if(el.id === 'brandHomeBtn' || el.id === 'footerBrand') return '/';
    if((t = el.getAttribute('data-play'))) return '/watch/' + t;
    if((t = el.getAttribute('data-docs-topic'))) return '/docs/' + dpSlug(t) + (el.getAttribute('data-docs-ch') !== null ? '/' + (parseInt(el.getAttribute('data-docs-ch'), 10) + 1) : '');
    if((t = el.getAttribute('data-cs-topic')) || (t = el.getAttribute('data-cs-topic2'))) return '/cheat-sheets/' + dpSlug(t);
    if((t = el.getAttribute('data-src-topic'))) return '/sources/' + dpSlug(t) + '/youtube';
    if((t = el.getAttribute('data-src-kind')) || (t = el.getAttribute('data-mega-kind'))) return '/sources/all/' + t;
    if((t = el.getAttribute('data-mega-open'))){ var tp = dpSlug(el.getAttribute('data-topic')); return t === 'docs' ? '/docs/' + tp : t === 'cheatsheets' ? '/cheat-sheets/' + tp : '/sources/' + tp + '/youtube'; }
    if((t = el.getAttribute('data-user'))) return '/u/' + encodeURIComponent(t);
    if((t = el.getAttribute('data-lx-open'))) return dpLxHref(t);
    t = el.getAttribute('data-go') || el.getAttribute('data-mega-page') || el.getAttribute('data-open-page') || el.getAttribute('data-target');
    if(t && DP_PAGE_PATH[t]) return DP_PAGE_PATH[t];
    return null;
  }
  var DP_LINKISH = '#brandHomeBtn, #footerBrand, [data-play], [data-docs-topic], [data-cs-topic], [data-cs-topic2], [data-src-topic], [data-src-kind], [data-mega-kind], [data-mega-open], [data-user], [data-go], [data-mega-page], [data-open-page], .nav-link[data-target]';
  // Stops the browser's scroll-wheel autoscroll on these, so the middle click can open a tab.
  document.addEventListener('mousedown', function(e){
    if(e.button !== 1) return;
    var el = e.target.closest(DP_LINKISH);
    if(el && dpHrefFor(el) && !el.getAttribute('href')) e.preventDefault();
  });
  document.addEventListener('auxclick', function(e){
    if(e.button !== 1) return;
    var el = e.target.closest(DP_LINKISH);
    if(!el || el.getAttribute('href')) return;          // real links open a tab by themselves
    var href = dpHrefFor(el);
    if(!href) return;
    e.preventDefault();
    window.open(href, '_blank', 'noopener');
  });
  document.addEventListener('click', function(e){
    if(!(e.ctrlKey || e.metaKey)) return;
    var el = e.target.closest(DP_LINKISH);
    if(!el || el.getAttribute('href')) return;
    var href = dpHrefFor(el);
    if(!href) return;
    e.preventDefault(); e.stopImmediatePropagation();
    window.open(href, '_blank', 'noopener');
  }, true);

  // ---------- Clicking the same link again does nothing until you click something else ----------
  // (spamming a button used to re-render the page every time)
  var DP_NAV_ONCE = '#brandHomeBtn, #homeNavLink, [data-go], [data-open-page], [data-mega-page], [data-mega-kind], .mega-tile, [data-docs-topic], [data-src-topic], [data-src-kind], [data-cs-topic], [data-cs-topic2], .src-topic, .src-tab, [data-play], .learn-chapter-item, [data-jb-udemy], .path-step';
  var dpLastNavKey = null, dpLastNavAt = 0;
  function dpNavKey(el){
    var k = el.tagName + '|' + (el.id || '');
    for(var i = 0; i < el.attributes.length; i++){ var a = el.attributes[i]; if(/^data-|^href$/.test(a.name)) k += '|' + a.name + '=' + a.value; }
    return k + '|' + (el.className.baseVal !== undefined ? '' : String(el.className).replace(/\b(active|on|is-current|current)\b/g, '').trim()) + '|' + el.textContent.trim().slice(0, 40);
  }
  document.addEventListener('click', function(e){
    if(e.ctrlKey || e.metaKey || e.shiftKey || e.button > 0) return;
    var el = e.target.closest(DP_NAV_ONCE);
    if(!el){ dpLastNavKey = null; return; }
    // Only a quick repeat (a double-click or spam) is swallowed; after a second, or after the
    // browser's Back/Forward, the same link works again.
    var key = dpNavKey(el), now = Date.now();
    if(key === dpLastNavKey && now - dpLastNavAt < 1000){ dpLastNavAt = now; e.preventDefault(); e.stopImmediatePropagation(); return; }
    dpLastNavKey = key; dpLastNavAt = now;
  }, true);
  window.addEventListener('popstate', function(){ dpLastNavKey = null; });
