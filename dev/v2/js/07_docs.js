
  // ---------- Docs extras: read tracking, "Go deeper" cards, annotated code ----------
  // (literal key: these run from the Docs sidebar before this layer has initialised)
  function dpDocsCollapsed(topic){ var m = dpLoad('fn-docs-collapsed', {}); return !!(m && m[topic]); }
  function dpSetDocsCollapsed(topic, v){ var m = dpLoad('fn-docs-collapsed', {}) || {}; if(v) m[topic] = true; else delete m[topic]; dpSave('fn-docs-collapsed', m); }

  var dpReadObserver = null, dpReadTimer = null, dpReadClock = null;
  function dpAfterLearnRender(contentEl, state){
    if(!contentEl) return;
    if(dpCurrentPage === 'learn') dpRouteChanged();
    var topic = state.topic, idx = state.chapter;
    var td = currentLearn()[topic];
    var ch = td && td.chapters[idx];
    // read pill next to the breadcrumb
    var crumb = contentEl.querySelector('.docs-breadcrumb');
    if(crumb && ch){
      var pill = crumb.querySelector('.docs-read-pill');
      if(dpIsRead(topic, idx) && !pill) crumb.insertAdjacentHTML('beforeend', '<span class="docs-read-pill">' + DP_ICONS.check + 'Read</span>');
    }
    dpUpgradeSources(contentEl);
    dpAnnotateCode(contentEl);
    // Count the chapter as read once its end has been on screen and you've spent 8s+ on it,
    // or when you move on with Next after 20s+ on it.
    if(dpReadObserver){ dpReadObserver.disconnect(); dpReadObserver = null; }
    if(dpReadTimer){ clearTimeout(dpReadTimer); dpReadTimer = null; }
    if(dpReadClock){ clearInterval(dpReadClock); dpReadClock = null; }
    if(!ch || dpIsRead(topic, idx)) return;
    // 5 minutes spent on a chapter (tab open and in front) counts it as read, wherever you scrolled.
    var spent = 0;
    var markNow = function(){
      if(!dpMarkRead(topic, idx, ch.title)) return;
      if(crumb && !crumb.querySelector('.docs-read-pill')) crumb.insertAdjacentHTML('beforeend', '<span class="docs-read-pill">' + DP_ICONS.check + 'Read</span>');
      var item = document.querySelectorAll('.docs-chapters .learn-chapter-item')[idx];
      if(item && !item.querySelector('.read-mark')) item.insertAdjacentHTML('beforeend', '<svg class="read-mark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>');
    };
    dpReadClock = setInterval(function(){
      var st = megaHooks.docsState ? megaHooks.docsState() : dpLoad('fn-learn-state', {});
      if(dpCurrentPage !== 'learn' || !st || st.topic !== topic || st.chapter !== idx){ clearInterval(dpReadClock); dpReadClock = null; return; }
      if(document.hidden) return;
      spent += 5;
      if(spent >= 300){ clearInterval(dpReadClock); dpReadClock = null; markNow(); }
    }, 5000);
    var endEl = contentEl.querySelector('.learn-nav-buttons');
    if(!endEl || typeof IntersectionObserver === 'undefined') return;
    var started = Date.now(), visible = false;
    var tryMark = function(){
      if(!visible || dpCurrentPage !== 'learn') return;
      var cur = megaHooks.docsState ? megaHooks.docsState() : dpLoad('fn-learn-state', {});
      if(cur.topic !== topic || cur.chapter !== idx) return;
      var left = 8000 - (Date.now() - started);
      if(left > 0){ dpReadTimer = setTimeout(tryMark, left + 50); return; }
      if(dpMarkRead(topic, idx, ch.title)){
        if(crumb && !crumb.querySelector('.docs-read-pill')) crumb.insertAdjacentHTML('beforeend', '<span class="docs-read-pill">' + DP_ICONS.check + 'Read</span>');
        var item = document.querySelectorAll('.docs-chapters .learn-chapter-item')[idx];
        if(item && !item.querySelector('.read-mark')) item.insertAdjacentHTML('beforeend', '<svg class="read-mark" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>');
      }
      if(dpReadObserver){ dpReadObserver.disconnect(); dpReadObserver = null; }
    };
    dpReadObserver = new IntersectionObserver(function(entries){
      visible = entries.some(function(en){ return en.isIntersecting; });
      if(visible) tryMark();
    }, {threshold: 0.2});
    dpReadObserver.observe(endEl);
    endEl.addEventListener('click', function(e){
      if(!e.target.closest('button, a') || Date.now() - started < 20000 || dpIsRead(topic, idx)) return;
      dpMarkRead(topic, idx, ch.title);
    }, true);
  }

  function dpUpgradeSources(root){
    root.querySelectorAll('.learn-sources:not(.v2)').forEach(function(box){
      var links = Array.prototype.slice.call(box.querySelectorAll('a'));
      var rows = links.map(function(a, k){
        var href = a.getAttribute('href') || '';
        var vid = youTubeId(href);
        var tm = href.match(/[?&]t=(\d+)s?/);
        var t0 = tm ? parseInt(tm[1], 10) : 0;
        var partEl = a.querySelector('.learn-sources-part');
        var part = partEl ? partEl.textContent.replace(/^\s*·\s*/, '').replace(/\s*\([\d:]+\)\s*$/, '').trim() : '';
        var full = a.textContent.replace(partEl ? partEl.textContent : '', '').trim();
        var channel = full.split(' · ')[0];
        var vtitle = full.split(' · ').slice(1).join(' · ');
        var main = part || vtitle || full;
        var hasTest = vid && dpTestsByVideo[vid] && dpTestsByVideo[vid].length >= 3;
        return '<div class="deep-line" style="display:flex;gap:8px;align-items:center;animation-delay:' + (k * 0.05) + 's">' +
          '<a class="deep-row" style="flex:1;min-width:0" href="' + escapeAttr(href) + '" target="_blank" rel="noopener noreferrer" title="' + escapeAttr(vtitle) + '">' +
            '<span class="deep-play">' + DP_ICONS.play + '</span>' +
            '<span class="deep-text"><b>' + dpEsc(main) + '</b><small>' + dpEsc(channel) + (part && vtitle ? ' · ' + dpEsc(vtitle.length > 48 ? vtitle.slice(0, 46) + '…' : vtitle) : '') + '</small></span>' +
            (t0 ? '<span class="deep-time">' + dpClock(t0) + '</span>' : '<span class="deep-time">Start</span>') +
          '</a>' +
          (hasTest ? '<button type="button" class="deep-test" data-test-video="' + vid + '" title="Test yourself on this video">Test</button>' : '') +
        '</div>';
      }).join('');
      box.classList.add('v2');
      box.innerHTML = '<span class="learn-sources-title">' + DP_ICONS.play.replace('fill="currentColor"', 'fill="#DC2626"') + 'Watch it explained</span>' + rows;
    });
  }

  function dpSplitComment(line){
    var q = null;
    for(var i = 0; i < line.length; i++){
      var c = line[i];
      if(q){ if(c === '\\'){ i++; continue; } if(c === q) q = null; continue; }
      if(c === '"' || c === "'" || c === '`'){ q = c; continue; }
      if(c === '#' && (i === 0 || /\s/.test(line[i - 1])) && line[i + 1] !== '!'){
        return {code: line.slice(0, i).replace(/\s+$/, ''), note: line.slice(i + 1).trim()};
      }
    }
    return {code: line, note: ''};
  }
  function dpNoteHtml(note){
    if(/^(['"\[\(\{]|True\b|False\b|None\b|-?\d)/.test(note) && note.length < 60){
      return '<span class="res">→ ' + dpEsc(note) + '</span>';
    }
    return dpEsc(note);
  }
  function dpAnnotateCode(root){
    root.querySelectorAll('pre').forEach(function(pre){
      if(pre.closest('.code-notes') || pre.closest('.learn-diagram')) return;
      var text = pre.textContent.replace(/\n+$/, '');
      var lines = text.split('\n');
      var parsed = lines.map(dpSplitComment);
      var nonEmpty = parsed.filter(function(p){ return p.code.trim() || p.note; });
      var inline = parsed.filter(function(p){ return p.code.trim() && p.note; }).length;
      if(inline < 3 || inline < nonEmpty.length * 0.4) return;
      var rows = parsed.map(function(p){
        if(!p.code.trim() && !p.note) return '';
        if(!p.code.trim()) return '<div class="code-note-row full"><div class="note">' + dpEsc(p.note) + '</div></div>';
        return '<div class="code-note-row"><code>' + dpEsc(p.code) + '</code><div class="note">' + (p.note ? dpNoteHtml(p.note) : '') + '</div></div>';
      }).join('');
      var codeOnly = parsed.filter(function(p){ return p.code.trim(); }).map(function(p){ return p.code; }).join('\n');
      var wrap = document.createElement('div');
      wrap.className = 'code-notes';
      wrap.innerHTML = '<div class="code-notes-head"><span>Code</span><span style="display:flex;gap:10px;align-items:center"><span>What it does</span><button type="button" class="copy-btn">Copy</button></span></div>' + rows;
      wrap.querySelector('.copy-btn').addEventListener('click', function(e){
        var btn = e.currentTarget;
        var done = function(){ btn.textContent = 'Copied'; setTimeout(function(){ btn.textContent = 'Copy'; }, 1400); };
        if(navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(codeOnly).then(done, done);
        else done();
      });
      pre.replaceWith(wrap);
    });
  }
