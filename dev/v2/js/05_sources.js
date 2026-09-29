
  // ---------- Sources: topic sidebar + YouTube / Udemy / GitHub cards ----------
  var SRC_KIND_KEY = 'fn-src-kind';
  var REVIEWS_KEY = 'fn-reviews-v1';
  var dpReviews = dpLoad(REVIEWS_KEY, {});
  var dpLibKeys = null; // libKey -> true for every item in bookmarks.json, once it has loaded
  var dpSrcKind = 'youtube';
  try { var sk = localStorage.getItem(SRC_KIND_KEY); if(['youtube', 'udemy', 'github', 'other'].indexOf(sk) > -1) dpSrcKind = sk; } catch(e){}
  var DP_KIND_LABEL = {youtube: 'YouTube courses', udemy: 'Udemy courses', github: 'GitHub projects', other: 'Other links'};
  var DP_TOPIC_SHORT = {
    Linux: 'Files, permissions, processes and SSH.',
    Python: 'Scripts that automate the boring parts.',
    Networking: 'IPs, ports, DNS and HTTP.',
    Git: 'Commits, branches and pull requests.',
    Docker: 'Images, containers and Compose.',
    Kubernetes: 'Pods, Deployments and Services.',
    Cloud: 'AWS, Azure and Google Cloud basics.',
    DevOps: 'CI/CD, IaC and how it all fits.'
  };
  var SRC_ALL_KEY = 'fn-src-all';
  var dpSrcAll = false;
  try { dpSrcAll = localStorage.getItem(SRC_ALL_KEY) === '1'; } catch(e){}
  function dpSetSrcAll(on){ dpSrcAll = !!on; try { localStorage.setItem(SRC_ALL_KEY, on ? '1' : '0'); } catch(e){} }

  function dpKindOf(row){
    if(row.kind && DP_KIND_LABEL[row.kind]) return row.kind;
    var u = String(row.resource || '').toLowerCase();
    if(/(^|\/\/|\.)(youtube\.com|youtu\.be)\//.test(u) || /^(www\.)?youtube\.com|^youtu\.be/.test(u)) return 'youtube';
    if(/(^|\/\/|\.)udemy\.com\//.test(u)) return 'udemy';
    if(/(^|\/\/|\.)github\.com\//.test(u)) return 'github';
    return 'other';
  }
  function dpRowKey(row){ return row.libKey || ('row:' + String(row.resource || row.title || '').trim().toLowerCase()); }
  function dpHref(row){
    var u = String(row.resource || '').trim();
    if(!u) return '';
    if(/^https?:\/\//i.test(u)) return u;
    if(/^[\w.-]+\.[a-z]{2,}(\/|$)/i.test(u)) return 'https://' + u;
    return '';
  }
  function dpStarsHtml(n){
    var s = '';
    for(var i = 1; i <= 5; i++) s += '<span class="' + (i <= n ? '' : 'off') + '">' + DP_ICONS.star + '</span>';
    return '<span class="stars-static" aria-label="' + n + ' of 5 stars">' + s + '</span>';
  }
  // Only the published library shows (bookmarks.json); rows from older versions that were
  // added by hand stay in storage but aren't listed.
  function dpLibRow(r){ return !!r.libKey && (!dpLibKeys || dpLibKeys[r.libKey]); }
  function dpRowsForTopic(topic){
    return bookmarkRows.map(function(r, i){ return {row: r, i: i}; }).filter(function(x){ return dpLibRow(x.row) && normalizeBookmarkTopic(x.row.topic) === topic; });
  }
  var SRC_LEVEL_KEY = 'fn-src-level', SRC_SORT_KEY = 'fn-src-sort';
  var dpSrcLevel = 'all', dpSrcSort = 'rec';
  try { var sl0 = localStorage.getItem(SRC_LEVEL_KEY); if(['all', 'beginner', 'intermediate', 'advanced'].indexOf(sl0) > -1) dpSrcLevel = sl0; } catch(e){}
  try { var ss0 = localStorage.getItem(SRC_SORT_KEY); if(ss0) dpSrcSort = ss0; } catch(e){}
  var DP_LEVELS = {beginner: 'Beginner', intermediate: 'Intermediate', advanced: 'Advanced'};
  var DP_SORTS = [['rec', 'Recommended'], ['short', 'Shortest first'], ['long', 'Longest first'], ['rated', 'Top rated'], ['reviewed', 'Most reviewed'], ['unwatched', 'Not watched first'], ['az', 'A to Z']];
  function dpLevelOf(row){ var l = String(row.level || '').toLowerCase(); return DP_LEVELS[l] ? l : ''; }
  function dpRowSecs(row){ return parseDurationSeconds(row.duration) || 0; }
  function dpSortItems(items){
    var by = dpSrcSort, out = items.slice();
    var sum = function(x){ return dpSummaryOf(dpItemKey(x.row.resource)); };
    var cmp = {
      short: function(a, b){ return (dpRowSecs(a.row) || 1e9) - (dpRowSecs(b.row) || 1e9); },
      long: function(a, b){ return dpRowSecs(b.row) - dpRowSecs(a.row); },
      rated: function(a, b){ var x = sum(a), y = sum(b); return (y.avg - x.avg) || (y.n - x.n); },
      reviewed: function(a, b){ var x = sum(a), y = sum(b); return (y.n - x.n) || (y.avg - x.avg); },
      unwatched: function(a, b){ return (a.row.watched ? 1 : 0) - (b.row.watched ? 1 : 0); },
      az: function(a, b){ return String(a.row.title || '').localeCompare(String(b.row.title || '')); }
    }[by];
    if(!cmp) return out;
    return out.map(function(x, k){ x.k0 = k; return x; }).sort(function(a, b){ return cmp(a, b) || (a.k0 - b.k0); });
  }
  function dpPaintSrcToolbar(itemsOfKind){
    var bar = document.getElementById('srcToolbar');
    if(!bar) return;
    var counts = {all: itemsOfKind.length, beginner: 0, intermediate: 0, advanced: 0};
    itemsOfKind.forEach(function(x){ var l = dpLevelOf(x.row); if(l) counts[l]++; });
    var chips = ['all', 'beginner', 'intermediate', 'advanced'].map(function(l){
      return '<button type="button" class="lvl-chip lvl-' + l + (dpSrcLevel === l ? ' on' : '') + '" data-src-level="' + l + '" aria-pressed="' + (dpSrcLevel === l ? 'true' : 'false') + '">' +
        (l === 'all' ? 'All levels' : '<i class="lvl-dots"><b></b><b></b><b></b></i>' + DP_LEVELS[l]) + '<span class="n">' + counts[l] + '</span></button>';
    }).join('');
    var sortSel = '<label class="src-sort">' + DP_ICONS.sort + '<span class="sr-only">Sort</span><select id="srcSort" aria-label="Sort">' + DP_SORTS.map(function(o){
      return '<option value="' + o[0] + '"' + (dpSrcSort === o[0] ? ' selected' : '') + '>' + o[1] + '</option>'; }).join('') + '</select></label>';
    var quick = '<div class="src-quick"><button type="button" class="quick-btn" data-src-quick="short" title="Show the shortest first">' + DP_ICONS.clock + 'Shortest</button><button type="button" class="quick-btn" data-src-quick="long" title="Show the longest first">' + DP_ICONS.clock + 'Longest</button></div>';
    bar.innerHTML = '<div class="lvl-chips" role="group" aria-label="Level">' + chips + '</div><div class="src-toolbar-right">' + quick + sortSel + '</div>';
  }

  function renderSources(){
    var listEl = document.getElementById('srcTopicList');
    var grid = document.getElementById('srcGrid');
    if(!listEl || !grid) return;
    var topic = bookmarksTopicState;
    var all = dpSrcAll;
    var libRows = bookmarkRows.filter(dpLibRow);

    listEl.innerHTML = '<button type="button" class="src-topic src-topic-all' + (all ? ' active' : '') + '" data-topic-all="1"' + (all ? ' aria-current="true"' : '') + '><span class="src-all-icon">' + DP_ICONS.grid + '</span><span>All topics</span><span class="count">' + libRows.length + '</span></button>' +
      BOOKMARK_TOPICS.map(function(tp){
      var n = dpRowsForTopic(tp).length;
      var on = !all && tp === topic;
      return '<button type="button" class="src-topic' + (on ? ' active' : '') + '" data-topic="' + tp + '"' + (on ? ' aria-current="true"' : '') + '>' + catIcon(tp) + '<span>' + tp + '</span><span class="count">' + n + '</span></button>';
    }).join('');

    var items = all ? bookmarkRows.map(function(r, i){ return {row: r, i: i}; }).filter(function(x){ return dpLibRow(x.row); }) : dpRowsForTopic(topic);
    var counts = {youtube: 0, udemy: 0, github: 0, other: 0};
    items.forEach(function(x){ counts[dpKindOf(x.row)]++; });
    document.querySelectorAll('#srcTabs [data-count]').forEach(function(el){ el.textContent = counts[el.getAttribute('data-count')]; });
    if(dpSrcKind === 'other') dpSrcKind = 'youtube';
    document.querySelectorAll('#srcTabs .src-tab').forEach(function(tb){ tb.classList.toggle('on', tb.getAttribute('data-kind') === dpSrcKind); tb.setAttribute('aria-selected', tb.getAttribute('data-kind') === dpSrcKind ? 'true' : 'false'); });

    var watchedSecs = 0, totalSecs = 0, allWatched = 0;
    items.forEach(function(x){ totalSecs += roundToMinuteSeconds(parseDurationSeconds(x.row.duration)); watchedSecs += dpRowWatchedSeconds(x.row); });
    libRows.forEach(function(r){ allWatched += dpRowWatchedSeconds(r); });
    var doneN = items.filter(function(x){ return x.row.watched; }).length;
    document.getElementById('srcHeadTitle').innerHTML = (all ? '<span class="src-all-icon lg">' + DP_ICONS.grid + '</span>' : catIcon(topic, 'lg')) + '<div><h1>' + (all ? 'All sources' : topic) + '</h1><div class="stat-sub">' + dpEsc(all ? 'Everything you learn from, in one place.' : (DP_TOPIC_SHORT[topic] || '')) + '</div></div>';
    document.getElementById('srcHeadStats').innerHTML =
      '<span class="pill">' + DP_ICONS.clock + 'Watched <b>' + formatDurationSeconds(roundToMinuteSeconds(watchedSecs)) + '</b> of ' + formatDurationSeconds(totalSecs) + '</span>' +
      '<span class="pill">' + DP_ICONS.check + '<b>' + doneN + '</b> of ' + items.length + ' done</span>' +
      (all ? '' : '<span class="pill">' + DP_ICONS.bolt + 'All topics <b>' + formatDurationSeconds(roundToMinuteSeconds(allWatched)) + '</b></span>');

    var ofKind = items.filter(function(x){ return dpKindOf(x.row) === dpSrcKind; });
    dpPaintSrcToolbar(ofKind);
    var shown = dpSortItems(ofKind.filter(function(x){ return dpSrcLevel === 'all' || dpLevelOf(x.row) === dpSrcLevel; }));
    if(!shown.length){
      grid.innerHTML = '<div class="src-empty" style="grid-column:1/-1"><b>No ' + (dpSrcLevel !== 'all' ? DP_LEVELS[dpSrcLevel].toLowerCase() + ' ' : '') + DP_KIND_LABEL[dpSrcKind].toLowerCase() + (all ? '' : ' for ' + topic) + ' yet</b>' +
        (dpSrcLevel !== 'all' ? '<div style="margin-top:12px"><button type="button" class="btn btn-sm" data-src-level="all">Show every level</button></div>' : '') + '</div>';
      dpAfterSourcesRender();
      return;
    }
    grid.innerHTML = shown.map(function(x, k){ return dpCardHtml(x.row, x.i, k); }).join('');
    dpAfterSourcesRender();
  }
  function dpAfterSourcesRender(){
    if(typeof dpRouteChanged === 'function' && dpCurrentPage === 'resources') dpRouteChanged();
    if(dpCurrentPage === 'watch' && typeof dpRenderWatch === 'function') dpRenderWatch(false);
    if(dpCurrentPage === 'home') dpRenderHomeDynamic();
  }
  function dpRowWatchedSeconds(row){
    var dur = roundToMinuteSeconds(parseDurationSeconds(row.duration));
    if(row.watched) return dur;
    var vid = dpKindOf(row) === 'youtube' ? youTubeId(row.resource) : null;
    if(!vid) return 0;
    var w = dpWatchData[vid];
    return w ? Math.min(dur || w.max || 0, w.max || 0) : 0;
  }

  // Udemy cards: calm, different art for every course (colors + pattern picked from the link).
  var DP_UD_PALETTES = [['#1E293B', '#334155'], ['#1F2A44', '#3B4A6B'], ['#23303B', '#2F5D62'], ['#2A2438', '#4A3F6B'], ['#2B2B2B', '#4B4B4B'],
    ['#1D3557', '#457B9D'], ['#283618', '#606C38'], ['#3D2C2E', '#7A4E48'], ['#22223B', '#4A4E69'], ['#0F3D3E', '#3E7C7B'], ['#3C2A21', '#6B4F3A'], ['#2D3142', '#4F5D75']];
  var DP_UD_ACCENTS = ['#F4A261', '#E9C46A', '#8ECAE6', '#A8DADC', '#CDB4DB', '#B5E48C', '#FFB4A2', '#90E0EF', '#F6BD60', '#C9ADA7'];
  function dpUdemySlug(row){ var m = String(row.resource || '').match(/udemy\.com\/course\/([a-z0-9-]+)/i); return m ? m[1].toLowerCase() : ''; }
  function dpUdemyArtSvg(row, uid){
    var slug = dpUdemySlug(row) || String(row.title || 'x');
    var h = dpHash(slug);
    var pal = DP_UD_PALETTES[h % DP_UD_PALETTES.length], acc = DP_UD_ACCENTS[(h >>> 5) % DP_UD_ACCENTS.length];
    var pat = (h >>> 9) % 6, p = '';
    var rnd = function(n){ h = Math.imul(h ^ (h >>> 13), 1103515245) + 12345 >>> 0; return h % n; };
    if(pat === 0){ for(var y = 12; y < 180; y += 22) for(var x = 12; x < 320; x += 22) p += '<circle cx="' + x + '" cy="' + y + '" r="1.6"/>'; p = '<g fill="' + acc + '" opacity=".22">' + p + '</g>'; }
    else if(pat === 1){ for(var d = -180; d < 320; d += 18) p += '<line x1="' + d + '" y1="0" x2="' + (d + 180) + '" y2="180"/>'; p = '<g stroke="' + acc + '" stroke-width="1" opacity=".12">' + p + '</g>'; }
    else if(pat === 2){ for(var r = 30; r < 260; r += 26) p += '<circle cx="' + (250 - rnd(40)) + '" cy="' + (30 + rnd(30)) + '" r="' + r + '"/>'; p = '<g fill="none" stroke="' + acc + '" stroke-width="1.2" opacity=".16">' + p + '</g>'; }
    else if(pat === 3){ for(var yy = 20; yy < 190; yy += 18) p += '<path d="M0 ' + yy + ' Q40 ' + (yy - 10) + ' 80 ' + yy + ' T160 ' + yy + ' T240 ' + yy + ' T320 ' + yy + '"/>'; p = '<g fill="none" stroke="' + acc + '" stroke-width="1.2" opacity=".15">' + p + '</g>'; }
    else if(pat === 4){ for(var gx = 0; gx <= 320; gx += 20) p += '<line x1="' + gx + '" y1="0" x2="' + gx + '" y2="180"/>'; for(var gy = 0; gy <= 180; gy += 20) p += '<line x1="0" y1="' + gy + '" x2="320" y2="' + gy + '"/>'; p = '<g stroke="' + acc + '" stroke-width=".8" opacity=".1">' + p + '</g>'; }
    else { for(var k = 0; k < 14; k++){ var s0 = 10 + rnd(26); p += '<rect x="' + rnd(320) + '" y="' + rnd(180) + '" width="' + s0 + '" height="' + s0 + '" rx="4" transform="rotate(' + rnd(90) + ')"/>'; } p = '<g fill="' + acc + '" opacity=".1">' + p + '</g>'; }
    var bars = '';
    for(var b = 0; b < 4; b++) bars += '<rect x="22" y="' + (58 + b * 10) + '" width="' + (b === 0 ? 70 : 30 + rnd(80)) + '" height="' + (b === 0 ? 6 : 4) + '" rx="2" fill="#fff" opacity="' + (b === 0 ? .45 : .14) + '"/>';
    return '<svg class="ud-art-svg" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="' + uid + 'g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="' + pal[0] + '"/><stop offset="1" stop-color="' + pal[1] + '"/></linearGradient>' +
      '<radialGradient id="' + uid + 's" cx=".85" cy=".1" r=".6"><stop offset="0" stop-color="#fff" stop-opacity=".16"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>' +
      '<rect width="320" height="180" fill="url(#' + uid + 'g)"/>' + p + '<rect width="320" height="180" fill="url(#' + uid + 's)"/>' +
      '<rect x="0" y="176" width="320" height="4" fill="' + acc + '" opacity=".85"/>' + bars + '</svg>';
  }
  var dpUdSeq = 0;
  function dpUdemyArtMini(row){ return dpUdemyArtSvg(row, 'um' + (++dpUdSeq)); }
  var UDEMY_KEY = 'fn-udemy-v1';
  var dpUdemy = dpLoad(UDEMY_KEY, {}) || {};
  function dpUdemyTotal(row){ return parseInt(row.lectures, 10) || 0; }
  function dpUdemyDone(row){
    var total = dpUdemyTotal(row), st = dpUdemy[dpUdemySlug(row)];
    if(row.watched && total) return total;
    return st ? Math.min(total || st.done, st.done || 0) : 0;
  }
  function dpUdemyPct(row){ var t = dpUdemyTotal(row); return t ? Math.round(dpUdemyDone(row) / t * 100) : (row.watched ? 100 : 0); }
  function dpUdemySet(row, n){
    var slug = dpUdemySlug(row), total = dpUdemyTotal(row);
    if(!slug) return;
    n = Math.max(0, Math.min(total || 9999, n | 0));
    var prev = dpUdemyDone(row);
    dpUdemy[slug] = {done: n, ts: Date.now()};
    dpSave(UDEMY_KEY, dpUdemy);
    var key = dpRowKey(row);
    for(var k = prev + 1; k <= n && k <= prev + 50; k++) dpAwardXp(2, 'Lecture ' + k + ' of ' + (row.title || 'a course'), 'lec:' + slug + ':' + k, true);
    if(total && n >= total && !row.watched){
      row.watched = true; row.watchedAt = Date.now(); saveBookmarks();
      if(!dpProg.once['watched:' + key]) dpStat('coursesFinished');
      dpAwardXp(25, 'Finished ' + (row.title || 'a course'), 'watched:' + key);
      dpToast('<span class="xp">' + DP_ICONS.trophy + '</span><span>Course finished! Leave a review for others?</span>', 3600);
    } else if(n < total && row.watched){ row.watched = false; saveBookmarks(); }
    dpRefreshChrome();
  }
  function dpCoursesFinished(){ return bookmarkRows.filter(function(r){ return r.watched && dpKindOf(r) === 'udemy' && dpLibRow(r); }).length; }
  function dpCoursesTotal(){ return bookmarkRows.filter(function(r){ return dpKindOf(r) === 'udemy' && dpLibRow(r); }).length; }
  function dpUdemyInProgress(){
    return bookmarkRows.filter(function(r){ return dpKindOf(r) === 'udemy' && dpLibRow(r) && !r.watched && dpUdemyDone(r) > 0; })
      .sort(function(a, b){ return ((dpUdemy[dpUdemySlug(b)] || {}).ts || 0) - ((dpUdemy[dpUdemySlug(a)] || {}).ts || 0); });
  }
  function dpLevelPill(row){ var l = dpLevelOf(row); return l ? '<span class="lvl-pill lvl-' + l + '"><i class="lvl-dots"><b></b><b></b><b></b></i>' + DP_LEVELS[l] + '</span>' : ''; }

  function dpCardHtml(row, i, k){
    var kind = dpKindOf(row);
    var href = dpHref(row);
    var item = dpItemKey(row.resource);
    var title = row.title || row.resource || 'Untitled';
    var delay = ' style="animation-delay:' + Math.min(k * 0.035, 0.4) + 's"';
    var top = '';
    var vid = kind === 'youtube' ? youTubeId(row.resource) : null;
    var sumN = item ? dpSummaryOf(item).n : 0;
    if(kind === 'youtube'){
      top = '<a class="src-thumb" ' + (href ? 'href="' + escapeAttr(href) + '" target="_blank" rel="noopener noreferrer"' : '') + ' aria-label="Play ' + escapeAttr(title) + '"' + (vid ? ' data-play="' + vid + '"' : ' data-open-row="' + i + '"') + '>' +
        '<span class="src-thumb-fallback slide-bg-' + normalizeBookmarkTopic(row.topic) + '">' + catIcon(normalizeBookmarkTopic(row.topic), 'lg') + '</span>' +
        (vid ? '<img loading="lazy" alt="" src="https://i.ytimg.com/vi/' + vid + '/hqdefault.jpg" onerror="this.remove()">' : '') +
        '<span class="src-play">' + DP_ICONS.play + '</span>' +
        (row.duration ? '<span class="src-dur">' + dpEsc(row.duration) + '</span>' : '') +
        (row.watched ? '<span class="src-done-veil"><span class="src-done-badge">' + DP_ICONS.check + '</span><b>Watched</b></span>' : '') +
        (vid ? dpThumbBarHtml(vid) : '') +
      '</a>';
    } else if(kind === 'udemy'){
      var tp0 = normalizeBookmarkTopic(row.topic);
      var total = dpUdemyTotal(row), upct = dpUdemyPct(row);
      top = '<a class="src-course-art"' + (href ? ' href="' + escapeAttr(href) + '" target="_blank" rel="noopener noreferrer" data-open-row="' + i + '"' : '') + ' aria-label="Open ' + escapeAttr(title) + ' on Udemy">' +
        dpUdemyArtSvg(row, 'ud' + i + '_') +
        '<span class="src-course-badge">' + DP_ICONS.course + 'Udemy</span>' +
        '<span class="src-course-free">Free</span>' +
        '<span class="src-course-logo">' + catIcon(tp0, 'lg') + '</span>' +
        '<span class="src-course-name"><small>' + dpEsc(tp0) + ' course</small>' + (total ? total + ' lectures' : '') + '</span>' +
        (row.duration ? '<span class="src-dur">' + dpEsc(row.duration) + '</span>' : '') +
        (row.watched ? '<span class="src-done-veil"><span class="src-done-badge">' + DP_ICONS.check + '</span><b>Finished</b></span>' : '') +
        (upct ? '<span class="thumb-progress"><i style="width:' + upct + '%"></i></span>' : '') +
      '</a>';
    } else if(kind === 'github'){
      var m = String(row.resource || '').match(/github\.com\/([^\/?#]+)\/([^\/?#]+)/i);
      top = '<div class="src-repo-head">' + DP_ICONS.repo + '<span>' + (m ? dpEsc(m[1]) + ' / <b style="color:var(--ink)">' + dpEsc(m[2].replace(/\.git$/, '')) + '</b>' : 'Repository') + '</span></div>';
    } else {
      top = '<div class="src-repo-head">' + DP_ICONS.link + '<span>' + dpEsc((href || '').replace(/^https?:\/\//, '').split('/')[0] || 'Link') + '</span></div>';
    }
    var score = '';
    var tr = vid && dpTestResults()[vid];
    if(tr) score = '<span class="src-score" title="Best test score">Test ' + tr.best + '/' + tr.of + '</span>';
    var hasTest = vid && dpTestsByVideo[vid] && dpTestsByVideo[vid].length >= 3;
    var stepper = '';
    if(kind === 'udemy' && dpUdemyTotal(row)){
      var dn = dpUdemyDone(row), tt = dpUdemyTotal(row);
      stepper = '<div class="ud-step" data-ud-row="' + i + '"><span class="ud-step-label">' + (dn >= tt ? DP_ICONS.check + 'Finished' : dn ? 'Lecture' : 'Track lectures') + '</span>' +
        '<button type="button" class="ud-btn" data-ud-step="-1" aria-label="One lecture back"' + (dn <= 0 ? ' disabled' : '') + '>' + DP_ICONS.minus + '</button>' +
        '<input class="ud-num" type="number" min="0" max="' + tt + '" value="' + dn + '" aria-label="Lectures done" inputmode="numeric"><span class="ud-of">/ ' + tt + '</span>' +
        '<button type="button" class="ud-btn" data-ud-step="1" aria-label="One more lecture done"' + (dn >= tt ? ' disabled' : '') + '>' + DP_ICONS.plus + '</button></div>';
    }
    return '<article class="src-card kind-' + kind + (row.watched ? ' is-watched' : '') + '" data-row="' + i + '"' + delay + '>' + top +
      '<div class="src-body">' +
        '<div class="src-tags">' + dpLevelPill(row) + (item ? dpRatingChip(item) : '') + score + '</div>' +
        '<div class="src-title" title="' + escapeAttr(title) + '">' + dpEsc(title) + '</div>' +
        '<div class="src-creator">' + (row.creator ? '<span>' + dpEsc(row.creator) + '</span>' : '') + (kind !== 'youtube' && kind !== 'udemy' && row.duration ? '<span>· ' + dpEsc(row.duration) + '</span>' : '') + '</div>' +
        (vid && !row.watched && dpWatchPct(vid) ? '<div class="src-progress-text">' + DP_ICONS.play + '<span>' + dpEsc(dpProgressLabel(vid)) + '</span></div>' : '') +
        stepper +
        '<div class="src-actions">' +
          (vid ? '<a class="btn-open" href="' + escapeAttr(href) + '" data-play="' + vid + '"><span>' + (dpResumeAt(vid) && !row.watched ? 'Resume' : 'Watch') + '</span>' + DP_ICONS.play + '</a>' :
            href ? '<a class="btn-open" href="' + escapeAttr(href) + '" target="_blank" rel="noopener noreferrer" data-open-row="' + i + '"><span>' + (kind === 'udemy' ? (dpUdemyDone(row) && !row.watched ? 'Continue on Udemy' : 'Open course') : 'Open') + '</span>' + DP_ICONS.ext + '</a>' : '') +
          (hasTest ? '<button type="button" class="btn-test' + (tr && dpTestPassed(tr) ? ' is-passed' : '') + '" data-test-video="' + vid + '">' + DP_ICONS.test + '<span>' + (tr ? 'Retake · best ' + tr.best + '/' + (tr.of || 5) : 'Take a test') + '</span></button>' : '') +
        '</div>' +
        '<div class="src-mini">' +
          (kind === 'youtube' && dpWatchLocked() ? dpWatchStatusBtn(row, vid, i) :
           kind === 'youtube' || kind === 'github' ? '<button type="button" class="mini-btn' + (row.watched ? ' on' : '') + '" data-watch-row="' + i + '" aria-pressed="' + (row.watched ? 'true' : 'false') + '">' + DP_ICONS.check + '<span>' + (row.watched ? (kind === 'github' ? 'Explored' : 'Watched') : (kind === 'github' ? 'Mark explored' : 'Mark watched')) + '</span></button>' : '') +
          (item ? '<button type="button" class="mini-btn rev" data-open-reviews="' + escapeAttr(item) + '">' + DP_ICONS.chat + '<span>Reviews' + (sumN ? ' (' + sumN + ')' : '') + '</span></button>' : '') +
        '</div>' +
      '</div></article>';
  }

  function dpToggleWatched(i){
    var row = bookmarkRows[i]; if(!row) return;
    if(dpKindOf(row) === 'youtube' && dpWatchLocked()) return;      // videos count as watched only when the server says so
    row.watched = !row.watched; if(row.watched) row.watchedAt = Date.now();
    saveBookmarks();
    if(row.watched){
      var key = dpRowKey(row);
      if(!dpProg.once['watched:' + key]) dpStat('videosWatched');
      dpAwardXp(15, (dpKindOf(row) === 'github' ? 'Explored ' : 'Watched ') + (row.title || 'a source'), 'watched:' + key);
    }
    dpRefreshCard(i);
  }
  // Redraw one card in place (no full re-render, no fade-in replay, focus kept).
  function dpRefreshCard(i, focusSel){
    var el = document.querySelector('#srcGrid .src-card[data-row="' + i + '"]');
    if(!el || !bookmarkRows[i]){ if(dpCurrentPage === 'resources') renderSources(); return; }
    var tmp = document.createElement('div');
    tmp.innerHTML = dpCardHtml(bookmarkRows[i], i, 0);
    var n = tmp.firstElementChild;
    n.classList.add('no-anim');
    n.removeAttribute('style');
    if(!el.isConnected) return;
    try { el.replaceWith(n); } catch(e){ return; }
    if(focusSel){ var f = n.querySelector(focusSel); if(f && !f.disabled) try { f.focus({preventScroll: true}); } catch(e){} }
  }

  (function(){
    var sec = document.getElementById('resources');
    if(!sec) return;
    sec.addEventListener('click', function(e){
      var t0;
      if((t0 = e.target.closest('.src-topic-all'))){ dpSetSrcAll(true); renderSources(); return; }
      if((t0 = e.target.closest('.src-topic'))){
        dpSetSrcAll(false);
        bookmarksTopicState = t0.getAttribute('data-topic');
        try { localStorage.setItem(BOOKMARKS_TOPIC_STATE_KEY, bookmarksTopicState); } catch(err){}
        renderSources();
        return;
      }
      if((t0 = e.target.closest('.src-tab'))){
        dpSrcKind = t0.getAttribute('data-kind');
        try { localStorage.setItem(SRC_KIND_KEY, dpSrcKind); } catch(err){}
        renderSources();
        return;
      }
      if((t0 = e.target.closest('[data-watch-row]'))){ dpToggleWatched(parseInt(t0.getAttribute('data-watch-row'), 10)); return; }
      if((t0 = e.target.closest('[data-src-level]'))){ dpSrcLevel = t0.getAttribute('data-src-level'); try { localStorage.setItem(SRC_LEVEL_KEY, dpSrcLevel); } catch(err){} renderSources(); return; }
      if((t0 = e.target.closest('[data-src-quick]'))){ dpSrcSort = t0.getAttribute('data-src-quick'); try { localStorage.setItem(SRC_SORT_KEY, dpSrcSort); } catch(err){} renderSources(); dpToast('<span>' + (dpSrcSort === 'short' ? 'Shortest' : 'Longest') + ' first</span>', 1400); return; }
      if((t0 = e.target.closest('[data-ud-step]'))){
        var ur = bookmarkRows[parseInt(t0.closest('[data-ud-row]').getAttribute('data-ud-row'), 10)];
        var ui = parseInt(t0.closest('[data-ud-row]').getAttribute('data-ud-row'), 10), stp = t0.getAttribute('data-ud-step');
        if(ur){ dpUdemySet(ur, dpUdemyDone(ur) + parseInt(stp, 10)); dpRefreshCard(ui, '[data-ud-step="' + stp + '"]'); }
        return;
      }
      if((t0 = e.target.closest('[data-open-row]'))){
        var row = bookmarkRows[parseInt(t0.getAttribute('data-open-row'), 10)];
        if(row) dpStat('opens');
      }
    });
    sec.addEventListener('change', function(e){
      if(e.target.id === 'srcSort'){ dpSrcSort = e.target.value; try { localStorage.setItem(SRC_SORT_KEY, dpSrcSort); } catch(err){} renderSources(); return; }
      var num = e.target.closest('.ud-num');
      if(num){ var ni = parseInt(num.closest('[data-ud-row]').getAttribute('data-ud-row'), 10), ur = bookmarkRows[ni]; if(ur){ dpUdemySet(ur, parseInt(num.value, 10) || 0); setTimeout(function(){ dpRefreshCard(ni); }, 0); } }
    });
  })();
  document.addEventListener('click', function(e){
    var tb = e.target.closest('[data-test-video]');
    if(tb){ e.preventDefault(); dpStartTest(tb.getAttribute('data-test-video')); }
  });

  // Resources menu → Sources: one box per kind of source, across every topic.
  (function(){
    var baseOpen = megaHooks.openSources;
    megaHooks.openSources = function(topic){ dpSetSrcAll(false); if(baseOpen) baseOpen(topic); };
  })();
  function dpOpenSourcesKind(kind){
    dpSetSrcAll(true);
    dpSrcKind = kind;
    try { localStorage.setItem(SRC_KIND_KEY, kind); } catch(e){}
    closeAllNavDropdowns();
    goToPage('resources');
  }
  var DP_KIND_BOX = {
    youtube: {icon: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4a2.5 2.5 0 0 0-1.8 1.8C2 8.8 2 12 2 12s0 3.2.4 4.8a2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8c.4-1.6.4-4.8.4-4.8s0-3.2-.4-4.8zM10 15V9l5.2 3z"/></svg>', desc: 'Watch here, pick up where you stopped, then take the test.', unit: 'video'},
    udemy: {icon: DP_ICONS.course, desc: 'Free courses on Udemy. Track the lecture you\'re on and see what others thought.', unit: 'course'},
    github: {icon: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M12 2a10 10 0 0 0-3.16 19.49c.5.09.68-.22.68-.48v-1.7c-2.78.6-3.37-1.34-3.37-1.34-.45-1.16-1.11-1.47-1.11-1.47-.91-.62.07-.61.07-.61 1 .07 1.53 1.03 1.53 1.03.9 1.52 2.34 1.08 2.91.83.09-.65.35-1.09.63-1.34-2.22-.25-4.55-1.11-4.55-4.94 0-1.09.39-1.98 1.03-2.68-.1-.25-.45-1.27.1-2.64 0 0 .84-.27 2.75 1.02a9.5 9.5 0 0 1 5 0c1.91-1.29 2.75-1.02 2.75-1.02.55 1.37.2 2.39.1 2.64.64.7 1.03 1.59 1.03 2.68 0 3.84-2.34 4.68-4.57 4.93.36.31.68.92.68 1.85v2.74c0 .27.18.58.69.48A10 10 0 0 0 12 2z"/></svg>', desc: 'Real repositories to read, run and learn from.', unit: 'repo'}
  };
  function dpRenderMegaSources(){
    var grid = document.getElementById('megaGrid-sources');
    if(!grid) return false;
    var counts = {youtube: 0, udemy: 0, github: 0};
    bookmarkRows.forEach(function(r){ var k = dpKindOf(r); if(counts[k] !== undefined) counts[k]++; });
    grid.className = 'mega-kinds';
    grid.innerHTML = ['youtube', 'udemy', 'github'].map(function(k){
      var b = DP_KIND_BOX[k];
      return '<button type="button" class="mega-kind mega-kind-' + k + '" data-mega-kind="' + k + '">' +
        '<span class="mega-kind-icon">' + b.icon + '</span>' +
        '<span class="mega-kind-title">' + DP_KIND_LABEL[k] + '</span>' +
        '<span class="mega-kind-count">' + counts[k] + ' ' + b.unit + (counts[k] === 1 ? '' : 's') + '</span>' +
        '<span class="mega-kind-desc">' + b.desc + '</span>' +
        '<span class="mega-kind-go">Open ' + DP_ICONS.arrow + '</span></button>';
    }).join('');
    var panel = document.getElementById('megaPanel-sources');
    if(panel){
      var d = panel.querySelector('.mega-desc');
      if(d) d.textContent = 'Everything you learn from, sorted by type. Each one opens with every topic, and you can narrow it down from there.';
    }
    return true;
  }
  document.addEventListener('click', function(e){
    var k = e.target.closest('[data-mega-kind]');
    if(k){ e.preventDefault(); dpOpenSourcesKind(k.getAttribute('data-mega-kind')); }
  });
