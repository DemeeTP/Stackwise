
  // ---------- Site search (top bar, left of the XP chip) ----------
  // Searches pages, Docs chapters and their sections (and chapter text), cheat sheet lines,
  // videos and courses. Results reuse the site's own data-* links, so clicks, middle-clicks
  // and the guest sign-in wall all work the same as everywhere else.
  var dpSearchIdx = null, dpSearchSel = -1, dpSearchHits = [];
  var DP_SEARCH_PAGES = [
    ['learn', 'Docs', 'Read the chapters'], ['cheatsheets', 'Cheat sheets', 'Commands on one page'], ['resources', 'Sources', 'YouTube, Udemy and GitHub'],
    ['exam', 'Exam', 'Timed practice exam'], ['essay', 'Essay practice', 'Written answers'], ['tools', 'Challenges', 'Solve missions in a Linux terminal'], ['linux', 'Linux path', 'Roadmap, command lessons, combinations, scenarios'], ['notes', 'My notes', 'Everything you wrote down'],
    ['profile', 'Profile', 'Your stats and badges'], ['settings', 'Settings', 'Profile, appearance, account'],
    ['privacy', 'Privacy Policy', ''], ['terms', 'Terms of Use', ''], ['cookies', 'Cookie Policy', '']
  ];
  function dpSearchText(html){
    var d = document.createElement('div'); d.innerHTML = html || '';
    return (d.textContent || '').replace(/\s+/g, ' ').trim();
  }
  function dpBuildSearch(){
    var idx = [];
    DP_SEARCH_PAGES.forEach(function(p){
      idx.push({kind: 'page', title: p[1], sub: p[2], attrs: 'data-go="' + p[0] + '"', w: 8});
    });
    var L = currentLearn();
    DP_TOPICS.forEach(function(tp){
      var td = L[tp]; if(!td) return;
      td.chapters.forEach(function(ch, i){
        var at = 'data-docs-topic="' + tp + '" data-docs-ch="' + i + '"';
        idx.push({kind: 'doc', tp: tp, title: ch.title, sub: tp + ' › Chapter ' + (i + 1), attrs: at, w: 6, body: dpSearchText(ch.html).toLowerCase(), bodyRaw: null, html: ch.html});
        (String(ch.html || '').match(/<h[34][^>]*>[\s\S]*?<\/h[34]>/g) || []).forEach(function(h){
          var t = dpSearchText(h);
          if(t) idx.push({kind: 'section', tp: tp, title: t, sub: tp + ' › Ch ' + (i + 1) + ': ' + ch.title, attrs: at, w: 3, heading: t});
        });
      });
    });
    // v184: Linux path lessons. Commands rank just below pages, so "grep" finds its full lesson first.
    var lx = DP.linux || {};
    (lx.cmds || []).forEach(function(c){ idx.push({kind: 'lxcmd', tp: 'Linux', title: c[0], sub: 'Linux command lesson · ' + c[1], attrs: 'data-lx-open="cmd:' + c[0] + '" data-gated="linux"', w: 7, code: true}); });
    (lx.combos || []).forEach(function(k){ idx.push({kind: 'lxlesson', tp: 'Linux', title: k[1], sub: 'Linux path · combination', attrs: 'data-lx-open="combo:' + k[0] + '" data-gated="linux"', w: 4}); });
    (lx.scenarios || []).forEach(function(k){ idx.push({kind: 'lxlesson', tp: 'Linux', title: k[1], sub: 'Linux path · troubleshooting scenario', attrs: 'data-lx-open="scenario:' + k[0] + '" data-gated="linux"', w: 4}); });
    (lx.stages || []).forEach(function(st){ idx.push({kind: 'lxlesson', tp: 'Linux', title: 'Stage ' + st[0] + ': ' + st[1], sub: 'Linux path · stage', attrs: 'data-lx-open="stage:' + st[0] + '" data-gated="linux"', w: 4}); });
    var cheats = (window.__DP_DATA && window.__DP_DATA.cheats) || {};
    Object.keys(cheats).forEach(function(tp){
      (cheats[tp] || []).forEach(function(sec){
        (sec[1] || []).forEach(function(line){
          var cmd = String(line[0] || '').replace(/^`/, '');
          idx.push({kind: 'cheat', tp: tp, title: cmd, sub: tp + ' cheat sheet' + (line[1] ? ' · ' + dpSearchText(line[1]) : ''), attrs: 'data-cs-topic="' + tp + '" data-search-line="' + escapeAttr(cmd) + '"', w: 0, code: /^`/.test(line[0] || '')});
        });
      });
    });
    (typeof bookmarkRows !== 'undefined' ? bookmarkRows : []).forEach(function(row){
      var kind = dpKindOf(row), title = row.title || row.resource;
      if(!title) return;
      var who = row.creator ? row.creator + ' · ' : '';
      if(kind === 'youtube'){
        var vid = youTubeId(row.resource);
        if(vid) idx.push({kind: 'video', tp: normalizeBookmarkTopic(row.topic), title: title, sub: who + normalizeBookmarkTopic(row.topic) + ' · YouTube video', attrs: 'data-play="' + vid + '"', w: 2});
      } else {
        var href = dpHref(row);
        if(href) idx.push({kind: kind === 'udemy' ? 'course' : 'repo', tp: normalizeBookmarkTopic(row.topic), title: title, sub: who + normalizeBookmarkTopic(row.topic) + (kind === 'udemy' ? ' · Udemy' : ' · GitHub'), href: href, w: 1});
      }
    });
    idx.forEach(function(it){ it.t = it.title.toLowerCase(); it.s = (it.sub || '').toLowerCase(); });
    return idx;
  }
  // Short words (like "ps" or "cd") only count at the start of a word, so "ps" doesn't match "DevOps".
  function dpTokIn(str, w){ return w.length < 3 ? new RegExp('(^|[^a-z0-9])' + w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(str) : str.indexOf(w) > -1; }
  function dpSearchScore(it, q, toks){
    var t = it.t, sc = 0;
    if(t === q) sc = 100;
    else if(t.indexOf(q) === 0) sc = 80;
    else if(new RegExp('(^|[^a-z0-9])' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(t)) sc = 62;
    else if(q.length > 2 && t.indexOf(q) > -1) sc = 48;
    else if(toks.every(function(w){ return dpTokIn(t, w); })) sc = 36;
    else if(toks.every(function(w){ return dpTokIn(t, w) || dpTokIn(it.s, w); })) sc = 22;
    else if(it.body && toks.every(function(w){ return dpTokIn(it.body, w); })) sc = 9;
    return sc ? sc + it.w - Math.min(t.length, 80) / 40 : 0;
  }
  var DP_SEARCH_KIND = {lxcmd: ['Lesson', 'terminal'], lxlesson: ['Lesson', 'terminal'], page: ['Page', 'grid'], doc: ['Chapter', 'book'], section: ['Section', 'book'], cheat: ['Command', 'cards'], video: ['Video', 'play'], course: ['Udemy', 'course'], repo: ['GitHub', 'repo']};
  var DP_SEARCH_GROUP = {lxcmd: 'Linux path', lxlesson: 'Linux path', page: 'Pages', doc: 'Docs', section: 'Docs', cheat: 'Cheat sheets', video: 'Videos', course: 'Courses & projects', repo: 'Courses & projects'};
  function dpSearchHl(text, toks){
    var out = dpEsc(text);
    toks.forEach(function(w){
      if(w.length < 2) return;
      out = out.replace(new RegExp('(' + dpEsc(w).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')(?![^<]*>)', 'ig'), '<mark>$1</mark>');
    });
    return out;
  }
  function dpSnippet(it, toks, q){
    var txt = dpSearchText(it.html), low = txt.toLowerCase(), at = low.indexOf(q);
    if(at < 0){ var longest = toks.slice().sort(function(a, b){ return b.length - a.length; })[0]; at = low.indexOf(longest); }
    if(at < 0) return it.sub;
    var a = Math.max(0, at - 40);
    return (a ? '…' : '') + txt.slice(a, at + 80).trim() + '…';
  }
  function dpRunSearch(){
    var inp = document.getElementById('siteSearchInput'), box = document.getElementById('searchResults');
    if(!inp || !box) return;
    var q = inp.value.trim().toLowerCase().replace(/\s+/g, ' ');
    document.getElementById('siteSearch').classList.toggle('has-q', !!q);
    if(!q){ box.hidden = true; dpSearchHits = []; inp.setAttribute('aria-expanded', 'false'); return; }
    if(!dpSearchIdx) dpSearchIdx = dpBuildSearch();
    var toks = q.split(' ').filter(Boolean);
    var hits = [];
    dpSearchIdx.forEach(function(it){ var s = dpSearchScore(it, q, toks); if(s > 0) hits.push({it: it, s: s}); });
    hits.sort(function(a, b){ return b.s - a.s; });
    // Keep one entry per destination for sections that share a chapter with a better hit.
    var seen = {}, list = [];
    hits.forEach(function(h){
      var key = h.it.kind + '|' + h.it.title + '|' + (h.it.attrs || h.it.href);
      if(seen[key] || list.length >= 12) return;
      seen[key] = 1; list.push(h);
    });
    // Grouped by what it is, best group first, so you can tell at a glance what each result opens.
    var groups = [], gi = {};
    list.forEach(function(h){ var g = DP_SEARCH_GROUP[h.it.kind]; if(!(g in gi)){ gi[g] = groups.length; groups.push({name: g, hits: []}); } groups[gi[g]].hits.push(h); });
    dpSearchHits = [];
    groups.forEach(function(g){ g.hits.forEach(function(h){ dpSearchHits.push(h); }); });
    dpSearchSel = dpSearchHits.length ? 0 : -1;
    var k = -1;
    box.innerHTML = dpSearchHits.length ? groups.map(function(g){
      return '<div class="sr-group"><div class="sr-group-head"><span>' + g.name + '</span><i>' + g.hits.length + '</i></div>' + g.hits.map(function(h){
        k++;
        var it = h.it, kd = DP_SEARCH_KIND[it.kind];
        var snip = (it.kind === 'doc' && h.s < 30) ? dpSnippet(it, toks, q) : '';
        var open = it.href ? '<a class="sr-item" role="option" id="sr' + k + '" href="' + escapeAttr(it.href) + '" target="_blank" rel="noopener noreferrer" data-gated="resources"' : '<button type="button" class="sr-item" role="option" id="sr' + k + '" ' + it.attrs + (it.heading ? ' data-search-h="' + escapeAttr(it.heading) + '"' : '') + (snip ? ' data-search-q="' + escapeAttr(q) + '"' : '');
        var ic = it.tp && typeof catIcon === 'function' && DP_TOPICS.indexOf(it.tp) > -1 ? catIcon(it.tp) : DP_ICONS[kd[1]];
        return open + '><span class="sr-ic">' + ic + '</span><span class="sr-txt"><b' + (it.code ? ' class="mono"' : '') + '>' + dpSearchHl(it.title, toks) + '</b>' +
          '<small class="sr-path">' + dpSearchHl(it.sub, toks) + '</small>' + (snip ? '<small class="sr-snip">' + dpSearchHl(snip, toks) + '</small>' : '') + '</span>' +
          '<span class="sr-kind k-' + it.kind + '">' + kd[0] + '</span>' + (it.href ? '</a>' : '</button>');
      }).join('') + '</div>';
    }).join('') + '<div class="sr-foot"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span></div>'
      : '<div class="sr-empty">No results for <b>' + dpEsc(inp.value.trim()) + '</b><small>Try a command like <code>chmod</code> or a topic like <code>docker volumes</code>.</small></div>';
    box.hidden = false;
    inp.setAttribute('aria-expanded', 'true');
    dpSearchPaintSel();
  }
  function dpSearchPaintSel(){
    var box = document.getElementById('searchResults'), inp = document.getElementById('siteSearchInput');
    box.querySelectorAll('.sr-item').forEach(function(el, k){ el.classList.toggle('on', k === dpSearchSel); el.setAttribute('aria-selected', k === dpSearchSel ? 'true' : 'false'); });
    var on = box.querySelector('.sr-item.on');
    if(on){ inp.setAttribute('aria-activedescendant', on.id); on.scrollIntoView({block: 'nearest'}); } else inp.removeAttribute('aria-activedescendant');
  }
  function dpCloseSearch(clear){
    var box = document.getElementById('searchResults'), inp = document.getElementById('siteSearchInput');
    if(box) box.hidden = true;
    if(inp){ inp.setAttribute('aria-expanded', 'false'); if(clear){ inp.value = ''; document.getElementById('siteSearch').classList.remove('has-q'); } }
  }
  (function(){
    var wrap = document.getElementById('siteSearch'), inp = document.getElementById('siteSearchInput'), box = document.getElementById('searchResults');
    if(!wrap || !inp || !box) return;
    var t = null;
    // Guests can't search (every result needs an account): the box just opens Sign up.
    var guestBlock = function(e){
      if(!dpIsGuestWalled()) return false;
      if(e) e.preventDefault();
      inp.blur(); dpCloseSearch(true);
      dpSignInMode = 'signup'; dpSignInNotice = ''; dpSignInFor = '';
      dpOpenSignIn('', true);
      return true;
    };
    wrap.addEventListener('mousedown', function(e){ if(dpIsGuestWalled()){ guestBlock(e); e.stopImmediatePropagation(); } }, true);
    inp.addEventListener('focus', function(){ if(dpIsGuestWalled()) guestBlock(); });
    inp.addEventListener('input', function(){ clearTimeout(t); t = setTimeout(dpRunSearch, 60); });
    inp.addEventListener('focus', function(){ wrap.classList.add('focus'); if(inp.value.trim()) dpRunSearch(); });
    inp.addEventListener('blur', function(){ wrap.classList.remove('focus'); });
    inp.addEventListener('keydown', function(e){
      var n = dpSearchHits.length;
      if(e.key === 'ArrowDown' && n){ e.preventDefault(); dpSearchSel = (dpSearchSel + 1) % n; dpSearchPaintSel(); }
      else if(e.key === 'ArrowUp' && n){ e.preventDefault(); dpSearchSel = (dpSearchSel - 1 + n) % n; dpSearchPaintSel(); }
      else if(e.key === 'Enter'){ var on = box.querySelector('.sr-item.on'); if(on){ e.preventDefault(); on.click(); } }
      else if(e.key === 'Escape'){ e.preventDefault(); if(!box.hidden) dpCloseSearch(false); else { inp.value = ''; wrap.classList.remove('has-q'); inp.blur(); } }
    });
    // On phones the bar is just an icon: tapping it opens the full-width field.
    wrap.addEventListener('mousedown', function(e){
      if(e.target === inp || e.target.closest('.search-results, .ss-clear')) return;
      e.preventDefault(); wrap.classList.add('focus'); inp.focus();
    });
    wrap.querySelector('.ss-clear').addEventListener('click', function(){ inp.value = ''; dpRunSearch(); inp.focus(); });
    box.addEventListener('mousemove', function(e){
      var it = e.target.closest('.sr-item'); if(!it) return;
      var k = Array.prototype.indexOf.call(box.querySelectorAll('.sr-item'), it);
      if(k !== dpSearchSel){ dpSearchSel = k; dpSearchPaintSel(); }
    });
    // A result click bubbles on to the site's normal handlers; we just tidy up and, for a
    // Docs section, scroll to its heading once the chapter is open.
    box.addEventListener('click', function(e){
      var it = e.target.closest('.sr-item'); if(!it) return;
      var h = it.getAttribute('data-search-h'), sq = it.getAttribute('data-search-q'), line = it.getAttribute('data-search-line');
      setTimeout(function(){ dpCloseSearch(true); inp.blur(); }, 0);
      if(sq && !h) setTimeout(function(){ if(dpCurrentPage === 'learn') dpSearchMarkIn(document.getElementById('learnContent'), sq); }, 400);
      if(line) setTimeout(function(){ if(dpCurrentPage === 'cheatsheets') dpSearchFlashLine(line); }, 450);
      if(h) setTimeout(function(){
        if(dpCurrentPage !== 'learn') return;
        var hs = document.querySelectorAll('#learnContent h3, #learnContent h4');
        for(var i = 0; i < hs.length; i++){ if(hs[i].textContent.replace(/\s+/g, ' ').trim() === h){ hs[i].scrollIntoView({behavior: 'smooth', block: 'start'}); hs[i].classList.add('search-flash'); break; } }
      }, 350);
    });
    // Any press outside the search closes it straight away (even if another handler swallows the click),
    // and so does tabbing away.
    document.addEventListener('pointerdown', function(e){ if(!e.target.closest('#siteSearch')){ dpCloseSearch(false); if(document.activeElement === inp) inp.blur(); } }, true);
    wrap.addEventListener('focusout', function(e){ if(!e.relatedTarget || !wrap.contains(e.relatedTarget)) setTimeout(function(){ if(!wrap.contains(document.activeElement)) dpCloseSearch(false); }, 0); });
    document.addEventListener('keydown', function(e){
      var tag = (document.activeElement || {}).tagName || '';
      if(/INPUT|TEXTAREA|SELECT/.test(tag) || (document.activeElement && document.activeElement.isContentEditable)) return;
      if((e.key === '/' && !e.ctrlKey && !e.metaKey && !e.altKey) || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k')){
        if(dpCurrentPage === 'watch' && e.key === '/') return;
        e.preventDefault(); if(dpIsGuestWalled()){ guestBlock(); return; } inp.focus(); inp.select();
      }
    });
  })();

  // After opening a result: highlight where the words are.
  function dpSearchMarkIn(root, q){
    if(!root || !q) return;
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, words = q.split(' ').filter(Boolean).sort(function(a, b){ return b.length - a.length; });
    var needle = q;
    while((n = walker.nextNode())){
      var low = n.nodeValue.toLowerCase(), at = low.indexOf(needle);
      if(at < 0 && words.length) { needle = words[0]; at = low.indexOf(needle); }
      if(at < 0) { needle = q; continue; }
      var r = document.createRange(); r.setStart(n, at); r.setEnd(n, at + needle.length);
      var m = document.createElement('mark'); m.className = 'search-hit';
      try { r.surroundContents(m); } catch(e){ return; }
      m.scrollIntoView({behavior: 'smooth', block: 'center'});
      setTimeout(function(){ if(m.parentNode){ m.replaceWith(document.createTextNode(m.textContent)); } }, 4500);
      return;
    }
  }
  function dpSearchFlashLine(cmd){
    var rows = document.querySelectorAll('#cheatsheets .cs-row .cs-term');
    for(var i = 0; i < rows.length; i++){
      if(rows[i].textContent.replace(/\s+/g, ' ').trim() === cmd.trim()){
        var row = rows[i].closest('tr, li, .cs-row') || rows[i];
        row.scrollIntoView({behavior: 'smooth', block: 'center'}); row.classList.add('search-flash');
        setTimeout(function(){ row.classList.remove('search-flash'); }, 1800);
        return;
      }
    }
  }
