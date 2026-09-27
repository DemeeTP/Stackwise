
  // ---------- Sources: topic sidebar + YouTube / Udemy / GitHub cards ----------
  var SRC_KIND_KEY = 'fn-src-kind';
  var REVIEWS_KEY = 'fn-reviews-v1';
  var dpReviews = dpLoad(REVIEWS_KEY, {});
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
  function dpRowsForTopic(topic){
    return bookmarkRows.map(function(r, i){ return {row: r, i: i}; }).filter(function(x){ return normalizeBookmarkTopic(x.row.topic) === topic; });
  }

  function renderSources(){
    var listEl = document.getElementById('srcTopicList');
    var grid = document.getElementById('srcGrid');
    if(!listEl || !grid) return;
    var topic = bookmarksTopicState;
    var all = dpSrcAll;

    listEl.innerHTML = '<button type="button" class="src-topic src-topic-all' + (all ? ' active' : '') + '" data-topic-all="1"' + (all ? ' aria-current="true"' : '') + '><span class="src-all-icon">' + DP_ICONS.grid + '</span><span>All topics</span><span class="count">' + bookmarkRows.length + '</span></button>' +
      BOOKMARK_TOPICS.map(function(tp){
      var n = dpRowsForTopic(tp).length;
      var on = !all && tp === topic;
      return '<button type="button" class="src-topic' + (on ? ' active' : '') + '" data-topic="' + tp + '"' + (on ? ' aria-current="true"' : '') + '>' + catIcon(tp) + '<span>' + tp + '</span><span class="count">' + n + '</span></button>';
    }).join('');

    var items = all ? bookmarkRows.map(function(r, i){ return {row: r, i: i}; }) : dpRowsForTopic(topic);
    var counts = {youtube: 0, udemy: 0, github: 0, other: 0};
    items.forEach(function(x){ counts[dpKindOf(x.row)]++; });
    document.querySelectorAll('#srcTabs [data-count]').forEach(function(el){ el.textContent = counts[el.getAttribute('data-count')]; });
    var otherTab = document.querySelector('#srcTabs [data-kind="other"]');
    if(counts.other && !otherTab){
      var b = document.createElement('button');
      b.type = 'button'; b.className = 'src-tab'; b.setAttribute('data-kind', 'other'); b.setAttribute('role', 'tab');
      b.innerHTML = DP_ICONS.link + 'Other links <span class="n" data-count="other">' + counts.other + '</span>';
      document.getElementById('srcTabs').appendChild(b);
    } else if(otherTab){
      otherTab.hidden = !counts.other;
    }
    if(dpSrcKind === 'other' && !counts.other) dpSrcKind = 'youtube';
    document.querySelectorAll('#srcTabs .src-tab').forEach(function(tb){ tb.classList.toggle('on', tb.getAttribute('data-kind') === dpSrcKind); tb.setAttribute('aria-selected', tb.getAttribute('data-kind') === dpSrcKind ? 'true' : 'false'); });

    var watchedSecs = 0, totalSecs = 0, allWatched = 0;
    items.forEach(function(x){ totalSecs += roundToMinuteSeconds(parseDurationSeconds(x.row.duration)); watchedSecs += dpRowWatchedSeconds(x.row); });
    bookmarkRows.forEach(function(r){ allWatched += dpRowWatchedSeconds(r); });
    document.getElementById('srcHeadTitle').innerHTML = (all ? '<span class="src-all-icon lg">' + DP_ICONS.grid + '</span>' : catIcon(topic, 'lg')) + '<div><h1>' + (all ? 'All sources' : topic) + '</h1><div class="stat-sub">' + dpEsc(all ? 'Everything you learn from, in one place.' : (DP_TOPIC_SHORT[topic] || '')) + '</div></div>';
    document.getElementById('srcHeadStats').innerHTML =
      '<span class="pill">' + DP_ICONS.clock + 'Watched <b>' + formatDurationSeconds(roundToMinuteSeconds(watchedSecs)) + '</b> of ' + formatDurationSeconds(totalSecs) + '</span>' +
      (all ? '' : '<span class="pill">' + DP_ICONS.bolt + 'All topics <b>' + formatDurationSeconds(roundToMinuteSeconds(allWatched)) + '</b></span>');

    var shown = items.filter(function(x){ return dpKindOf(x.row) === dpSrcKind; });
    if(!shown.length){
      grid.innerHTML = '<div class="src-empty" style="grid-column:1/-1"><b>No ' + DP_KIND_LABEL[dpSrcKind].toLowerCase() + (all ? '' : ' for ' + topic) + ' yet</b>' +
        (dpSrcKind === 'udemy' ? 'Paste a udemy.com course link to keep track of it here.' : dpSrcKind === 'github' ? 'Paste a github.com repository link to keep it here.' : 'Add a link to get started.') +
        '<div style="margin-top:14px"><button type="button" class="btn btn-primary btn-sm" data-src-add="1">Add ' + (dpSrcKind === 'other' ? 'a link' : DP_KIND_LABEL[dpSrcKind].replace(/s$/, '').replace(' courses', ' course').replace(' projects', ' project')) + '</button></div></div>';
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

  function dpCardHtml(row, i, k){
    var kind = dpKindOf(row);
    var href = dpHref(row);
    var key = dpRowKey(row);
    var rev = dpReviews[key];
    var title = row.title || row.resource || 'Untitled';
    var delay = ' style="animation-delay:' + Math.min(k * 0.04, 0.4) + 's"';
    var top = '';
    var vid = kind === 'youtube' ? youTubeId(row.resource) : null;
    if(kind === 'youtube'){
      top = '<a class="src-thumb" ' + (href ? 'href="' + escapeAttr(href) + '" target="_blank" rel="noopener noreferrer"' : '') + ' aria-label="Play ' + escapeAttr(title) + '"' + (vid ? ' data-play="' + vid + '"' : ' data-open-row="' + i + '"') + '>' +
        '<span class="src-thumb-fallback slide-bg-' + normalizeBookmarkTopic(row.topic) + '">' + catIcon(normalizeBookmarkTopic(row.topic), 'lg') + '</span>' +
        (vid ? '<img loading="lazy" alt="" src="https://i.ytimg.com/vi/' + vid + '/hqdefault.jpg" onerror="this.remove()">' : '') +
        '<span class="src-play">' + DP_ICONS.play + '</span>' +
        (row.duration ? '<span class="src-dur">' + dpEsc(row.duration) + '</span>' : '') +
        (row.watched ? '<span class="src-watched-flag">' + DP_ICONS.check + 'Watched</span>' : '') +
        (vid ? dpThumbBarHtml(vid) : '') +
      '</a>';
    } else if(kind === 'udemy'){
      var tp0 = normalizeBookmarkTopic(row.topic);
      top = '<a class="src-course-art"' + (href ? ' href="' + escapeAttr(href) + '" target="_blank" rel="noopener noreferrer" data-open-row="' + i + '"' : '') + ' aria-label="Open ' + escapeAttr(title) + ' on Udemy">' +
        '<span class="src-course-glow"></span>' +
        '<span class="src-course-badge">' + DP_ICONS.course + 'Udemy</span>' +
        '<span class="src-course-free">Free</span>' +
        '<span class="src-course-logo">' + catIcon(tp0, 'lg') + '</span>' +
        '<span class="src-course-name"><small>Course</small>' + dpEsc(tp0 === 'DevOps' ? 'DevOps' : tp0) + '</span>' +
        (row.duration ? '<span class="src-dur">' + dpEsc(row.duration) + '</span>' : '') +
        (row.watched ? '<span class="src-watched-flag">' + DP_ICONS.check + 'Finished</span>' : '') +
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
    return '<article class="src-card" data-row="' + i + '"' + delay + '>' + top +
      '<div class="src-body">' +
        '<div class="src-title" title="' + escapeAttr(title) + '">' + dpEsc(title) + '</div>' +
        '<div class="src-creator">' + (row.creator ? '<span>' + dpEsc(row.creator) + '</span>' : '') + (kind !== 'youtube' && kind !== 'udemy' && row.duration ? '<span>· ' + dpEsc(row.duration) + '</span>' : '') + (rev && rev.stars ? dpStarsHtml(rev.stars) : '') + score + '</div>' +
        (vid && !row.watched && dpWatchPct(vid) ? '<div class="src-progress-text">' + DP_ICONS.play + '<span>' + dpEsc(dpProgressLabel(vid)) + '</span></div>' : '') +
        (rev && (rev.learned || rev.helped) ? '<div class="src-review-snippet">' + dpEsc(rev.learned || rev.helped) + '</div>' : '') +
        '<div class="src-actions">' +
          (vid ? '<a class="btn-open" href="' + escapeAttr(href) + '" data-play="' + vid + '"><span>' + (dpResumeAt(vid) && !row.watched ? 'Resume' : 'Watch') + '</span>' + DP_ICONS.play + '</a>' :
            href ? '<a class="btn-open" href="' + escapeAttr(href) + '" target="_blank" rel="noopener noreferrer" data-open-row="' + i + '"><span>' + (kind === 'udemy' ? 'Open course' : 'Open') + '</span>' + DP_ICONS.ext + '</a>' : '') +
          (hasTest ? '<button type="button" class="btn-test" data-test-video="' + vid + '">' + DP_ICONS.test + '<span>Take a test</span></button>' : '') +
        '</div>' +
        '<div class="src-mini">' +
          (kind !== 'other' ? '<button type="button" class="mini-btn' + (row.watched ? ' on' : '') + '" data-watch-row="' + i + '" aria-pressed="' + (row.watched ? 'true' : 'false') + '">' + DP_ICONS.check + '<span>' + (row.watched ? (kind === 'github' ? 'Explored' : kind === 'udemy' ? 'Finished' : 'Watched') : (kind === 'github' ? 'Mark explored' : kind === 'udemy' ? 'Mark finished' : 'Mark watched')) + '</span></button>' : '') +
          '<button type="button" class="mini-btn rev' + (rev ? ' on' : '') + '" data-review-row="' + i + '">' + DP_ICONS.chat + '<span>' + (rev ? 'Your review' : 'Review') + '</span></button>' +
          '<button type="button" class="mini-btn more" data-more-row="' + i + '" title="More" aria-label="More options" aria-haspopup="menu">' + DP_ICONS.more + '</button>' +
        '</div>' +
            '</div></article>';
  }

  function dpToggleWatched(i){
    var row = bookmarkRows[i]; if(!row) return;
    row.watched = !row.watched;
    saveBookmarks();
    if(row.watched){
      var key = dpRowKey(row);
      if(!dpProg.once['watched:' + key]) dpStat('videosWatched');
      dpAwardXp(15, (dpKindOf(row) === 'github' ? 'Explored ' : 'Watched ') + (row.title || 'a source'), 'watched:' + key);
    }
    renderSources();
  }

  function dpReviewModal(i){
    var row = bookmarkRows[i]; if(!row) return;
    var key = dpRowKey(row);
    var rev = dpReviews[key] || {stars: 0, helped: '', learned: ''};
    var stars = rev.stars || 0;
    dpOpenModal('<h3 id="appModalTitle">Your review</h3><p class="modal-sub">' + dpEsc(row.title || row.resource) + (row.creator ? ' · ' + dpEsc(row.creator) : '') + '</p>' +
      '<div class="field"><label>How useful was it?</label><div class="stars" id="revStars">' + [1, 2, 3, 4, 5].map(function(n){ return '<button type="button" class="star-btn' + (n <= stars ? ' on' : '') + '" data-n="' + n + '" aria-label="' + n + ' star' + (n > 1 ? 's' : '') + '">' + DP_ICONS.star + '</button>'; }).join('') + '</div></div>' +
      '<div class="field"><label for="revHelped">What did it help you with?</label><textarea id="revHelped" rows="3" maxlength="600" placeholder="e.g. Finally understood how port binding works">' + dpEsc(rev.helped) + '</textarea></div>' +
      '<div class="field"><label for="revLearned">What did you learn from it?</label><textarea id="revLearned" rows="3" maxlength="600" placeholder="e.g. docker run -p 8080:80 maps host port 8080 to the container\'s port 80">' + dpEsc(rev.learned) + '</textarea></div>' +
      '<div class="modal-actions">' + (dpReviews[key] ? '<button type="button" class="btn btn-ghost" id="revDelete" style="margin-right:auto">Delete review</button>' : '') +
      '<button type="button" class="btn" id="revCancel">Cancel</button><button type="button" class="btn btn-grad" id="revSave">Save review</button></div>');
    var starBtns = document.querySelectorAll('#revStars .star-btn');
    function paint(n){ starBtns.forEach(function(b){ b.classList.toggle('on', parseInt(b.getAttribute('data-n'), 10) <= n); }); }
    starBtns.forEach(function(b){
      b.addEventListener('click', function(){ stars = parseInt(b.getAttribute('data-n'), 10); paint(stars); });
      b.addEventListener('mouseenter', function(){ paint(parseInt(b.getAttribute('data-n'), 10)); });
    });
    document.getElementById('revStars').addEventListener('mouseleave', function(){ paint(stars); });
    document.getElementById('revCancel').addEventListener('click', dpCloseModal);
    var del = document.getElementById('revDelete');
    if(del) del.addEventListener('click', function(){ delete dpReviews[key]; dpSave(REVIEWS_KEY, dpReviews); dpCloseModal(); renderSources(); });
    document.getElementById('revSave').addEventListener('click', function(){
      var helped = document.getElementById('revHelped').value.trim();
      var learned = document.getElementById('revLearned').value.trim();
      if(!stars && !helped && !learned){ dpCloseModal(); return; }
      dpReviews[key] = {stars: stars, helped: helped, learned: learned, ts: Date.now(), title: row.title || ''};
      dpSave(REVIEWS_KEY, dpReviews);
      if(!dpProg.once['review:' + key]) dpStat('reviews');
      dpAwardXp(5, 'Reviewed ' + (row.title || 'a source'), 'review:' + key);
      dpCloseModal();
      renderSources();
    });
  }

  function dpEditModal(i){
    var isNew = i === null || i === undefined;
    var row = isNew ? {title: '', resource: '', creator: '', duration: '', topic: bookmarksTopicState, kind: dpSrcKind === 'other' ? '' : dpSrcKind} : bookmarkRows[i];
    if(!row) return;
    var secs = parseDurationSeconds(row.duration);
    var hh = secs ? Math.floor(secs / 3600) : '', mm = secs ? Math.round((secs % 3600) / 60) : '';
    var kind = isNew ? (row.kind || 'youtube') : dpKindOf(row);
    dpOpenModal('<h3 id="appModalTitle">' + (isNew ? 'Add to Sources' : 'Edit') + '</h3><p class="modal-sub">' + (isNew ? 'Paste a YouTube, Udemy or GitHub link. The type is picked from the link.' : dpEsc(row.title || row.resource)) + '</p>' +
      '<div class="field"><label for="edUrl">Link</label><input id="edUrl" type="url" placeholder="https://" value="' + escapeAttr(row.resource || '') + '"><span class="hint" id="edUrlHint"></span></div>' +
      '<div class="field"><label for="edTitle">Title</label><input id="edTitle" maxlength="200" value="' + escapeAttr(row.title || '') + '"></div>' +
      '<div class="field-row"><div class="field"><label for="edCreator" id="edCreatorLabel">Channel</label><input id="edCreator" maxlength="120" value="' + escapeAttr(row.creator || '') + '"></div>' +
      '<div class="field"><label>Length</label><div style="display:flex;gap:8px;align-items:center"><input id="edH" type="number" min="0" max="999" style="width:80px" value="' + hh + '"> h <input id="edM" type="number" min="0" max="59" style="width:80px" value="' + mm + '"> m</div></div></div>' +
      '<div class="field-row"><div class="field"><label for="edTopic">Topic</label><select id="edTopic">' + BOOKMARK_TOPICS.map(function(tp){ return '<option' + (normalizeBookmarkTopic(row.topic) === tp ? ' selected' : '') + '>' + tp + '</option>'; }).join('') + '</select></div>' +
      '<div class="field"><label for="edKind">Type</label><select id="edKind">' + ['youtube', 'udemy', 'github', 'other'].map(function(k0){ return '<option value="' + k0 + '"' + (k0 === kind ? ' selected' : '') + '>' + DP_KIND_LABEL[k0].replace(/s$/, '').replace('Other link', 'Other link') + '</option>'; }).join('') + '</select></div></div>' +
      '<div class="modal-actions"><button type="button" class="btn" id="edCancel">Cancel</button><button type="button" class="btn btn-grad" id="edSave">' + (isNew ? 'Add' : 'Save') + '</button></div>');
    var urlEl = document.getElementById('edUrl'), kindEl = document.getElementById('edKind'), titleEl = document.getElementById('edTitle'), creatorEl = document.getElementById('edCreator');
    function syncLabels(){
      var k0 = kindEl.value;
      document.getElementById('edCreatorLabel').textContent = k0 === 'github' ? 'Owner' : k0 === 'udemy' ? 'Instructor' : 'Channel';
    }
    urlEl.addEventListener('input', function(){
      var k0 = dpKindOf({resource: urlEl.value});
      if(k0 !== 'other') kindEl.value = k0;
      syncLabels();
      var v = urlEl.value.trim();
      var gh = v.match(/github\.com\/([^\/?#]+)\/([^\/?#]+)/i);
      if(gh && !titleEl.value) titleEl.value = gh[1] + '/' + gh[2].replace(/\.git$/, '');
      if(gh && !creatorEl.value) creatorEl.value = gh[1];
      var ud = v.match(/udemy\.com\/course\/([^\/?#]+)/i);
      if(ud && !titleEl.value) titleEl.value = ud[1].replace(/-/g, ' ').replace(/\b\w/g, function(c){ return c.toUpperCase(); });
      var hint = document.getElementById('edUrlHint');
      var id = youTubeId(v);
      if(id && typeof ytAvailable !== 'undefined' && ytAvailable && typeof fetchYtInfo === 'function' && (!titleEl.value || !creatorEl.value)){
        hint.textContent = 'Looking up the video…';
        fetchYtInfo(id).then(function(info){
          if(!info){ hint.textContent = ''; return; }
          if(!titleEl.value && info.title) titleEl.value = info.title;
          if(!creatorEl.value && info.creator) creatorEl.value = info.creator;
          if(info.seconds){
            var s = roundToMinuteSeconds(info.seconds);
            document.getElementById('edH').value = Math.floor(s / 3600) || '';
            document.getElementById('edM').value = Math.round((s % 3600) / 60);
          }
          hint.textContent = 'Filled in from YouTube';
        }).catch(function(){ hint.textContent = ''; });
      } else if(id && window.fetch && (!titleEl.value || !creatorEl.value)){
        hint.textContent = 'Looking up the video…';
        fetch('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id))
          .then(function(r){ return r.ok ? r.json() : null; })
          .then(function(j){
            if(!j){ hint.textContent = ''; return; }
            if(!titleEl.value && j.title) titleEl.value = j.title;
            if(!creatorEl.value && j.author_name) creatorEl.value = j.author_name;
            if(j.author_name && j.author_url){ dpChannelCache[j.author_name] = j.author_url; dpSave(CHANNELS_KEY, dpChannelCache); }
            hint.textContent = 'Filled in from YouTube. Add the length yourself.';
          }).catch(function(){ hint.textContent = ''; });
      }
    });
    kindEl.addEventListener('change', syncLabels);
    syncLabels();
    document.getElementById('edCancel').addEventListener('click', dpCloseModal);
    document.getElementById('edSave').addEventListener('click', function(){
      var url = urlEl.value.trim();
      var title = titleEl.value.trim();
      if(!url && !title){ urlEl.focus(); document.getElementById('edUrlHint').textContent = 'Add a link or a title.'; return; }
      var h = parseInt(document.getElementById('edH').value, 10) || 0, m = parseInt(document.getElementById('edM').value, 10) || 0;
      var dur = (h || m) ? formatDurationSeconds(h * 3600 + m * 60) : '';
      var topic = document.getElementById('edTopic').value;
      var target = isNew ? {watched: false, auto: {}} : row;
      target.resource = url; target.title = title || url; target.creator = creatorEl.value.trim(); target.duration = dur;
      target.topic = topic; target.kind = kindEl.value;
      if(isNew) bookmarkRows.push(target);
      saveBookmarks();
      dpCloseModal();
      bookmarksTopicState = topic;
      try { localStorage.setItem(BOOKMARKS_TOPIC_STATE_KEY, topic); } catch(e){}
      dpSrcKind = target.kind === 'other' ? 'other' : target.kind;
      try { localStorage.setItem(SRC_KIND_KEY, dpSrcKind); } catch(e){}
      renderSources();
      if(isNew) dpToast('<span>Added to ' + dpEsc(topic) + '</span>');
    });
  }

  function dpMoreMenu(btn, i){
    document.querySelectorAll('.more-menu').forEach(function(m){ m.remove(); });
    var menu = document.createElement('div');
    menu.className = 'more-menu';
    menu.setAttribute('role', 'menu');
    menu.innerHTML = '<button type="button" class="menu-item" data-mm="edit">' + DP_ICONS.gear + 'Edit details</button>' +
      '<button type="button" class="menu-item" data-mm="review">' + DP_ICONS.chat + 'Review</button>' +
      '<div class="menu-sep"></div><button type="button" class="menu-item" data-mm="remove" style="color:var(--warn)">' + DP_ICONS.logout + 'Remove</button>';
    document.body.appendChild(menu);
    var r = btn.getBoundingClientRect();
    menu.style.top = (r.bottom + window.scrollY + 6) + 'px';
    menu.style.left = Math.max(8, r.right + window.scrollX - 190) + 'px';
    menu.addEventListener('click', function(e){
      var it = e.target.closest('[data-mm]'); if(!it) return;
      var what = it.getAttribute('data-mm');
      menu.remove();
      if(what === 'edit') dpEditModal(i);
      if(what === 'review') dpReviewModal(i);
      if(what === 'remove'){
        var row = bookmarkRows[i]; if(!row) return;
        dpOpenModal('<h3 id="appModalTitle">Remove this?</h3><p class="modal-sub">' + dpEsc(row.title || row.resource) + '</p><div class="modal-actions"><button type="button" class="btn" id="rmCancel">Cancel</button><button type="button" class="btn btn-danger" id="rmOk">Remove</button></div>');
        document.getElementById('rmCancel').addEventListener('click', dpCloseModal);
        document.getElementById('rmOk').addEventListener('click', function(){
          if(row.libKey && typeof dismissLibraryKey === 'function') dismissLibraryKey(row.libKey);
          bookmarkRows.splice(i, 1);
          saveBookmarks();
          dpCloseModal();
          renderSources();
        });
      }
    });
    setTimeout(function(){
      document.addEventListener('click', function off(e){ if(!menu.contains(e.target)){ menu.remove(); document.removeEventListener('click', off); } });
    }, 0);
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
      if(e.target.closest('#srcAddBtn') || e.target.closest('[data-src-add]')){ dpEditModal(null); return; }
      if((t0 = e.target.closest('[data-watch-row]'))){ dpToggleWatched(parseInt(t0.getAttribute('data-watch-row'), 10)); return; }
      if((t0 = e.target.closest('[data-review-row]'))){ dpReviewModal(parseInt(t0.getAttribute('data-review-row'), 10)); return; }
      if((t0 = e.target.closest('[data-more-row]'))){ e.stopPropagation(); dpMoreMenu(t0, parseInt(t0.getAttribute('data-more-row'), 10)); return; }
      if((t0 = e.target.closest('[data-open-row]'))){
        var row = bookmarkRows[parseInt(t0.getAttribute('data-open-row'), 10)];
        if(row) dpStat('opens');
      }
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
    udemy: {icon: DP_ICONS.course, desc: 'Paid courses you\'re taking, with your notes and reviews.', unit: 'course'},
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
