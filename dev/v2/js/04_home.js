
  // ---------- Home (landing) ----------
  var dpCurrentPage = null;
  var dpReady = false;
  var dpSlideIdx = 0, dpSlideTimer = null;

  function dpLastDocs(){
    var s = dpLoad('fn-learn-state', null);
    if(s && currentLearn()[s.topic] && currentLearn()[s.topic].chapters[s.chapter]) return s;
    return null;
  }
  // Courses on the dashboard: every YouTube course watched + every Udemy course finished.
  function dpCourseStats(){
    var done = 0, total = 0;
    bookmarkRows.forEach(function(r){
      var k = dpKindOf(r);
      if(k !== 'youtube' && k !== 'udemy') return;
      if(k === 'udemy' && !dpLibRow(r)) return;
      total++; if(r.watched) done++;
    });
    return {done: done, total: total};
  }
  function dpCountTo(el, from, to, ms){
    if(!el) return;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(reduce || from === to){ el.textContent = to; return; }
    var t0 = null;
    requestAnimationFrame(function step(ts){
      if(!t0) t0 = ts;
      var p = Math.min(1, (ts - t0) / ms), e = 1 - Math.pow(1 - p, 3);
      el.textContent = Math.round(from + (to - from) * e);
      if(p < 1) requestAnimationFrame(step);
    });
  }
  // "Last completed course": a full-width line under the dashboard.
  function dpLastCompletedRow(){
    var wd = dpLoad('fn-watch-v1', {}) || {}, best = null, bestTs = 0;
    bookmarkRows.forEach(function(r){
      if(!r.watched) return;
      var k = dpKindOf(r); if(k !== 'youtube' && k !== 'udemy') return;
      var vid = k === 'youtube' ? youTubeId(r.resource) : null;
      var ts = r.watchedAt || (vid && wd[vid] && wd[vid].ts) || (k === 'udemy' && ((dpUdemy[dpUdemySlug(r)] || {}).ts)) || 1;
      if(ts > bestTs){ bestTs = ts; best = r; }
    });
    return best ? {row: best, ts: bestTs} : null;
  }
  function dpPaintLastCompleted(){
    var el = document.getElementById('homeLast');
    if(!el) return;
    var lc = dpLastCompletedRow();
    if(!lc){ el.hidden = true; el.innerHTML = ''; return; }
    var r = lc.row, k = dpKindOf(r), vid = k === 'youtube' ? youTubeId(r.resource) : null;
    var when = lc.ts > 1 ? dpRelTime(lc.ts) : '';
    var hasTest = vid && dpTestsByVideo[vid] && dpTestsByVideo[vid].length >= 3;
    el.hidden = false;
    el.innerHTML = '<span class="hl-art">' + (vid ? '<img alt="" loading="lazy" src="https://i.ytimg.com/vi/' + vid + '/mqdefault.jpg" onerror="this.remove()">' : catIcon(normalizeBookmarkTopic(r.topic))) + '<i>' + DP_ICONS.check + '</i></span>' +
      '<span class="hl-txt"><small>Last completed course' + (when ? ' · ' + dpEsc(when) : '') + '</small><b>' + dpEsc(r.title || r.resource) + '</b><em>' + dpEsc((r.creator ? r.creator + ' · ' : '') + normalizeBookmarkTopic(r.topic)) + '</em></span>' +
      '<span class="hl-acts">' + (hasTest ? '<button type="button" class="btn btn-sm" data-test-video="' + vid + '">' + DP_ICONS.test + 'Take the test</button>' : '') +
      (vid ? '<button type="button" class="btn btn-sm btn-grad" data-play="' + vid + '">' + DP_ICONS.play + 'Watch again</button>' : '<a class="btn btn-sm btn-grad" target="_blank" rel="noopener noreferrer" href="' + escapeAttr(dpHref(r)) + '">Open course ' + DP_ICONS.ext + '</a>') + '</span>';
  }
  function dpNextVideo(){
    var topic = bookmarksTopicState;
    var rows = bookmarkRows.filter(function(r){ return dpKindOf(r) === 'youtube' && !r.watched; });
    var inTopic = rows.filter(function(r){ return normalizeBookmarkTopic(r.topic) === topic; });
    return inTopic[0] || rows[0] || null;
  }
  function dpRenderHomeDynamic(){
    var lv = dpLevelInfo(dpProg.total);
    var streak = dpStreak();
    var docs = dpDocsTotals();
    var vt = dpVideoTestStats();
    var last = dpLastDocs();

    var dpGuestNow = document.body.classList.contains('guest');
    var eyebrow = document.getElementById('heroEyebrow');
    if(eyebrow){
      var h = new Date().getHours();
      var hello = h < 5 ? 'Up late' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
      eyebrow.textContent = dpGuestNow ? 'Your free DevOps study space' : hello + ', ' + dpDisplayName() + (streak > 1 ? ' · ' + streak + '-day streak' : '');
      var art = document.getElementById('guestCtaArt');
      if(art && !art.firstChild) art.innerHTML = dpBannerSvg('constellation') + '<span class="mock-win mock-doc"><span class="mock-bar"><i></i><i></i><i></i><em>linux / ch-1</em></span><span class="mock-doc-body"><span class="mock-doc-side"><i class="on"></i><i></i><i></i><i></i></span><span class="mock-doc-main"><b class="mock-h"></b><i></i><i></i><i class="s"></i><span class="mock-code"><em class="c1"></em><em class="c2"></em><em class="c3"></em></span></span></span></span>';
    }
    // Lead line: where you are on the way to the next level, counted up so it feels alive.
    var leadXp = document.getElementById('heroLeadXp');
    if(leadXp){
      if(dpGuestNow || !dpMe && dpAuth.available) leadXp.innerHTML = 'Start at Level 1. Keep the streak alive and watch the XP stack up.';
      else {
        var prevPct = parseInt(leadXp.getAttribute('data-pct') || '0', 10);
        leadXp.setAttribute('data-pct', lv.pct);
        leadXp.innerHTML = 'You\'re <b class="lead-num"><span id="heroLeadPct">' + prevPct + '</span>%</b> to <b class="lead-lv">Level ' + (lv.level + 1) + '</b>. Keep the streak alive and watch the XP stack up.' +
          '<span class="lead-bar" aria-hidden="true"><i style="width:' + prevPct + '%"></i></span>';
        var pctEl = document.getElementById('heroLeadPct'), barEl = leadXp.querySelector('.lead-bar i');
        requestAnimationFrame(function(){ barEl.style.width = lv.pct + '%'; });
        dpCountTo(pctEl, prevPct, lv.pct, 1100);
      }
    }
    dpPaintLastCompleted();
    var mini = document.getElementById('heroMini');
    if(mini) mini.innerHTML = '<span><b>' + docs.total + '</b> chapters</span><span><b>' + Object.keys(dpTestsByVideo).length + '</b> video tests</span><span><b>' + DP_CH_POOL.length + '</b> hands-on challenges</span><span><b>' + DP_TOPICS.length + '</b> topics</span>';

    var badge = document.getElementById('heroBadge');
    if(badge){
      badge.innerHTML = '<div class="ring" style="--p:' + lv.pct + '; width:42px; height:42px; margin:0;"><b style="font-size:.8rem">' + lv.level + '</b></div>' +
        '<div><b>' + dpEsc(lv.name) + '</b><span style="color:var(--ink-soft)">' + dpProg.total + ' XP · ' + lv.pct + '% to level ' + (lv.level + 1) + '</span></div>';
    }

    // stats strip
    var dots = '';
    var names = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    var today = dpDaysAgo(0), dow = (today.getDay() + 6) % 7;
    for(var i = 0; i < 7; i++){
      var d = dpDaysAgo(dow - i);
      var k = dpDayKey(d);
      dots += '<span><i class="' + (dpProg.days[k] ? 'on' : '') + (i === dow ? ' today' : '') + '"></i>' + names[i] + '</span>';
    }
    var stats = document.getElementById('homeStats');
    var cs = dpCourseStats();
    if(stats){
      stats.innerHTML =
        '<div class="stat-card"><div class="stat-label" style="color:var(--g1-text)">' + DP_ICONS.bolt + 'Level ' + lv.level + '</div><div class="stat-value">' + dpProg.total + ' XP</div><div class="stat-sub">' + dpEsc(lv.name) + ' · ' + (lv.next - dpProg.total) + ' to go</div><div class="bar"><i data-w="' + lv.pct + '"></i></div></div>' +
        '<div class="stat-card"><div class="stat-label" style="color:var(--flame-text)">' + DP_ICONS.flame + 'Streak</div><div class="stat-value">' + streak + (streak === 1 ? ' day' : ' days') + '</div><div class="week-dots">' + dots + '</div></div>' +
        '<div class="stat-card"><div class="stat-label">' + DP_ICONS.book + 'Docs</div><div class="stat-value">' + docs.read + '<span style="font-size:1rem;color:var(--ink-soft)"> / ' + docs.total + '</span></div><div class="stat-sub">chapters read</div><div class="bar"><i data-w="' + (docs.total ? Math.round(docs.read / docs.total * 100) : 0) + '"></i></div></div>' +
        '<div class="stat-card"><div class="stat-label">' + DP_ICONS.course + 'Courses</div><div class="stat-value">' + cs.done + '<span style="font-size:1rem;color:var(--ink-soft)"> / ' + cs.total + '</span></div><div class="stat-sub">YouTube &amp; Udemy courses finished</div><div class="bar"><i data-w="' + (cs.total ? Math.round(cs.done / cs.total * 100) : 0) + '"></i></div></div>' +
        '<div class="stat-card"><div class="stat-label">' + DP_ICONS.test + 'Tests</div><div class="stat-value">' + vt.passed + '<span style="font-size:1rem;color:var(--ink-soft)"> / ' + vt.total + '</span></div><div class="stat-sub">passed' + (vt.taken ? ' · ' + vt.taken + ' taken' : ' (80%+ to pass)') + '</div><div class="bar"><i data-w="' + (vt.total ? Math.round(vt.passed / vt.total * 100) : 0) + '"></i></div></div>';
      dpAnimateBars(stats);
    }

    // "Jump back in": four cards, each with a small drawn mock-up of what it opens.
    var cont = document.getElementById('homeContinue');
    if(cont){
      var cards = [];
      var arrow = DP_ICONS.arrow;
      // 1. Docs: a little document window
      var dTopic = last ? last.topic : 'Linux', dCh = last ? last.chapter : 0;
      var dChs = currentLearn()[dTopic].chapters;
      var readInTopic = dChs.filter(function(c, k){ return dpIsRead(dTopic, k); }).length;
      var topicPct = Math.round(readInTopic / dChs.length * 100);
      var side = dChs.slice(Math.max(0, Math.min(dCh - 1, dChs.length - 4)), Math.max(0, Math.min(dCh - 1, dChs.length - 4)) + 4).map(function(c){ return '<i class="' + (c === dChs[dCh] ? 'on' : '') + '"></i>'; }).join('');
      cards.push('<button type="button" class="jb-card jb-docs" data-docs-topic="' + dTopic + '" style="--jb:var(--jb-' + dTopic + ', #6366F1)">' +
        '<span class="jb-media slide-bg-' + dTopic + '"><span class="mock-win mock-doc"><span class="mock-bar"><i></i><i></i><i></i><em>' + dpEsc(dTopic.toLowerCase()) + ' / ch-' + (dCh + 1) + '</em></span>' +
          '<span class="mock-doc-body"><span class="mock-doc-side">' + side + '</span><span class="mock-doc-main"><b class="mock-h"></b><i></i><i></i><i class="s"></i>' +
          '<span class="mock-code"><em class="c1"></em><em class="c2"></em><em class="c3"></em></span></span></span></span>' +
          '<span class="jb-chip">' + readInTopic + ' / ' + dChs.length + ' read</span><span class="thumb-progress light"><i style="width:' + topicPct + '%"></i></span></span>' +
        '<span class="continue-kicker">' + DP_ICONS.book + (last ? 'Continue reading' : 'Start here') + '</span>' +
        '<b>' + dpEsc(dChs[dCh].title) + '</b><span class="muted">' + dpEsc(dTopic) + ' · chapter ' + (dCh + 1) + ' of ' + dChs.length + '</span>' +
        '<span class="go">' + (last ? 'Open chapter' : 'Start reading') + ' ' + arrow + '</span></button>');
      // 2. Video: a player with the real thumbnail and a timeline
      var ipv = dpInProgressVideos()[0];
      var nv = ipv ? dpVideoRow(ipv) : dpNextVideo();
      var vid = ipv || (nv ? youTubeId(nv.resource) : null);
      if(vid){
        var vTitle = (nv && nv.title) || (DP.videos[vid] || {}).t || 'Video';
        var vTopic = nv ? normalizeBookmarkTopic(nv.topic) : 'DevOps';
        var pct = dpWatchPct(vid), dur = dpVideoDuration(vid), at = dpResumeAt(vid);
        var chs = ((DP.videos[vid] || {}).ch || []).slice(1, 9);
        cards.push('<button type="button" class="jb-card jb-video" data-play="' + vid + '">' +
          '<span class="jb-media jb-media-dark"><span class="mock-win mock-player"><span class="mock-screen slide-bg-' + vTopic + '"><img loading="lazy" alt="" src="https://i.ytimg.com/vi/' + vid + '/hqdefault.jpg" onerror="this.remove()"><span class="continue-play">' + DP_ICONS.play + '</span></span>' +
            '<span class="mock-controls"><span class="mock-ico">' + DP_ICONS.play + '</span><span class="mock-time">' + dpClock(at) + (dur ? ' / ' + dpClock(dur) : '') + '</span>' +
            '<span class="mock-track"><i style="width:' + pct + '%"></i>' + (dur ? chs.map(function(c){ return '<b style="left:' + Math.min(99, c[0] / dur * 100) + '%"></b>'; }).join('') : '') + '</span></span></span>' +
            '<span class="jb-chip">' + (ipv ? pct + '% watched' : dpEsc((nv && nv.duration) || 'Video')) + '</span></span>' +
          '<span class="continue-kicker">' + DP_ICONS.play + (ipv ? 'Continue watching' : 'Next video') + '</span>' +
          '<b>' + dpEsc(vTitle) + '</b><span class="muted">' + dpEsc((nv && nv.creator) || (DP.videos[vid] || {}).a || '') + '</span>' +
          '<span class="go">' + (ipv ? 'Resume at ' + dpClock(at) : 'Watch now') + ' ' + arrow + '</span></button>');
      }
      // 3. Udemy: a course window with its lecture checklist
      var uc = dpUdemyInProgress()[0];
      var ucNext = uc || bookmarkRows.filter(function(r){ return dpKindOf(r) === 'udemy' && dpLibRow(r) && !r.watched && dpLevelOf(r) === 'beginner'; })[0];
      if(ucNext){
        var tot = dpUdemyTotal(ucNext) || 10, dn = dpUdemyDone(ucNext);
        var start = Math.max(1, Math.min(dn, tot - 3));
        var rows = '';
        for(var q = start; q < start + 4 && q <= tot; q++) rows += '<span class="mock-lec' + (q <= dn ? ' done' : q === dn + 1 ? ' now' : '') + '"><i>' + (q <= dn ? DP_ICONS.check : q === dn + 1 ? DP_ICONS.play : '') + '</i><em>Lecture ' + q + '</em><b></b></span>';
        var upct = Math.round(dn / tot * 100);
        cards.push('<button type="button" class="jb-card jb-udemy" data-jb-udemy="' + escapeAttr(dpUdemySlug(ucNext)) + '">' +
          '<span class="jb-media jb-media-course">' + dpUdemyArtMini(ucNext) + '<span class="mock-win mock-course"><span class="mock-bar"><i></i><i></i><i></i><em>' + DP_ICONS.course + 'Udemy</em></span>' +
            '<span class="mock-course-body"><span class="ring" style="--p:' + upct + '"><b>' + upct + '%</b></span><span class="mock-lecs">' + rows + '</span></span></span>' +
            '<span class="jb-chip">' + dn + ' / ' + tot + ' lectures</span></span>' +
          '<span class="continue-kicker">' + DP_ICONS.course + (uc ? 'Continue your course' : 'Try a course') + '</span>' +
          '<b>' + dpEsc(ucNext.title) + '</b><span class="muted">' + dpEsc(ucNext.creator || '') + ' · ' + dpEsc(normalizeBookmarkTopic(ucNext.topic)) + '</span>' +
          '<span class="go">' + (uc ? 'Track your lectures' : 'See Udemy courses') + ' ' + arrow + '</span></button>');
      }
      // 4. Exam: a question card
      var eh = dpLoad('fn-exam-history', []);
      var lastExam = eh && eh[0];
      var ePct = lastExam ? Math.round(lastExam.correct / lastExam.total * 100) : 0;
      var best = 0; (eh || []).forEach(function(x){ best = Math.max(best, Math.round(x.correct / x.total * 100)); });
      cards.push('<button type="button" class="jb-card jb-exam" data-go="exam">' +
        '<span class="jb-media jb-media-exam"><span class="mock-win mock-quiz"><span class="mock-quiz-top"><em>Question 7 / 30</em><span class="mock-timer">' + DP_ICONS.clock + '12:40</span></span>' +
          '<b class="mock-q"></b><b class="mock-q s"></b>' +
          '<span class="mock-opts"><i></i><i class="ok">' + DP_ICONS.check + '</i><i></i><i></i></span></span>' +
          (lastExam ? '<span class="ring mock-score" style="--p:' + ePct + '"><b>' + ePct + '%</b></span>' : '') +
          '<span class="jb-chip">' + (lastExam ? 'Best ' + best + '%' : '30 questions') + '</span></span>' +
        '<span class="continue-kicker">' + DP_ICONS.trophy + 'Exam</span>' +
        '<b>' + (lastExam ? 'Last score: ' + lastExam.correct + ' / ' + lastExam.total : 'Take your first exam') + '</b>' +
        '<span class="muted">' + (lastExam ? (eh.length + ' exam' + (eh.length === 1 ? '' : 's') + ' taken · ' + dpRelTime(lastExam.ts)) : '5 fresh questions from every topic.') + '</span>' +
        '<span class="go">' + (lastExam ? 'Beat it' : 'Start exam') + ' ' + arrow + '</span></button>');
      if(cards.length < 4){
        var chDone = dpChDoneCount();
        cards.push('<button type="button" class="jb-card jb-drills" data-go="tools">' +
          '<span class="jb-media jb-media-dark"><span class="mock-win mock-term"><span class="mock-bar"><i></i><i></i><i></i><em>lab</em></span><span class="mock-term-body"><span><em>$</em> grep ERROR app.log</span><span class="ok">✓ mission complete +30 XP</span><span><em>$</em> chmod +x deploy.sh<i class="caret"></i></span></span></span>' +
          '<span class="jb-chip">' + DP_CH_TOPICS.length + ' topics</span></span>' +
          '<span class="continue-kicker">' + DP_ICONS.terminal + 'Challenges</span><b>' + (chDone ? chDone + ' mission' + (chDone === 1 ? '' : 's') + ' solved' : 'Solve missions in a terminal') + '</b>' +
          '<span class="muted">Linux, Git, Docker, Kubernetes, cloud and more, beginner to advanced.</span><span class="go">' + (chDone ? 'Keep going' : 'Start a mission') + ' ' + arrow + '</span></button>');
      }
      cont.innerHTML = cards.slice(0, 4).join('');
    }
    dpRenderSlides(true);
  }
  document.addEventListener('click', function(e){
    var ju = e.target.closest('[data-jb-udemy]');
    if(ju){ e.preventDefault(); dpOpenSourcesKind('udemy'); return; }
    var sk = e.target.closest('[data-src-kind]');
    if(sk){ e.preventDefault(); dpOpenSourcesKind(sk.getAttribute('data-src-kind')); return; }
    var st = e.target.closest('[data-src-topic]');
    if(st && megaHooks.openSources){ e.preventDefault(); megaHooks.openSources(st.getAttribute('data-src-topic')); }
  });
  // The hero button (#heroContinueBtn, data-src-kind="youtube") opens every YouTube course, same for everyone.

  // ---------- Topic slides ----------
  function dpRenderSlides(keepIdx){
    var track = document.getElementById('homeSlidesTrack');
    var dotsEl = document.getElementById('homeSlidesDots');
    if(!track) return;
    track.innerHTML = DP_TOPICS.map(function(tp, i){
      var d = dpDocsTotals(tp);
      var vids = bookmarkRows.filter(function(r){ return normalizeBookmarkTopic(r.topic) === tp && dpKindOf(r) === 'youtube'; });
      var watched = vids.filter(function(r){ return r.watched; }).length;
      var pct = d.total ? Math.round(d.read / d.total * 100) : 0;
      return '<div class="slide slide-bg-' + tp + '" role="group" aria-roledescription="slide" aria-label="' + tp + '">' +
        '<div><span class="slide-kicker">Topic ' + (i + 1) + ' of ' + DP_TOPICS.length + '</span><h3>' + tp + '</h3><p>' + dpEsc(DP_TOPIC_BLURB[tp]) + '</p>' +
        '<div class="slide-actions">' +
          '<button type="button" class="btn btn-white" data-docs-topic="' + tp + '">Read the docs ' + DP_ICONS.arrow + '</button>' +
          '<button type="button" class="btn btn-glass" data-cs-topic="' + tp + '">Cheat sheet</button>' +
          '<button type="button" class="btn btn-glass" data-src-topic="' + tp + '">Videos (' + vids.length + ')</button>' +
        '</div></div>' +
        '<div class="slide-visual"><div class="slide-logo">' + catIcon(tp, 'lg') + '</div>' +
          '<div class="slide-meter"><div class="slide-meter-row"><span>Docs read</span><b>' + d.read + ' / ' + d.total + '</b></div><div class="bar"><i data-w="' + pct + '"></i></div>' +
          '<div class="slide-meter-row"><span>Videos watched</span><b>' + watched + ' / ' + vids.length + '</b></div><div class="bar"><i data-w="' + (vids.length ? Math.round(watched / vids.length * 100) : 0) + '"></i></div></div></div>' +
      '</div>';
    }).join('');
    dotsEl.innerHTML = DP_TOPICS.map(function(tp, i){ return '<button type="button" class="slides-dot" aria-label="' + tp + '" data-i="' + i + '"></button>'; }).join('');
    dpShowSlide(keepIdx ? dpSlideIdx : 0);
    dpAnimateBars(track);
  }
  function dpShowSlide(i){
    var track = document.getElementById('homeSlidesTrack');
    if(!track) return;
    dpSlideIdx = (i + DP_TOPICS.length) % DP_TOPICS.length;
    track.style.transform = 'translateX(' + (-100 * dpSlideIdx) + '%)';
    track.querySelectorAll('.slide').forEach(function(s, k){ s.classList.toggle('current', k === dpSlideIdx); s.setAttribute('aria-hidden', k === dpSlideIdx ? 'false' : 'true'); if(k === dpSlideIdx) s.removeAttribute('inert'); else s.setAttribute('inert', ''); });
    document.querySelectorAll('#homeSlidesDots .slides-dot').forEach(function(d, k){ d.classList.toggle('on', k === dpSlideIdx); });
  }
  function dpSlideAuto(on){
    if(dpSlideTimer){ clearInterval(dpSlideTimer); dpSlideTimer = null; }
    if(on && !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)){
      dpSlideTimer = setInterval(function(){ if(dpCurrentPage === 'home' && !document.hidden) dpShowSlide(dpSlideIdx + 1); }, 6500);
    }
  }
  (function(){
    var slides = document.getElementById('homeSlides');
    if(!slides) return;
    document.getElementById('homeSlidesPrev').addEventListener('click', function(){ dpShowSlide(dpSlideIdx - 1); dpSlideAuto(true); });
    document.getElementById('homeSlidesNext').addEventListener('click', function(){ dpShowSlide(dpSlideIdx + 1); dpSlideAuto(true); });
    document.getElementById('homeSlidesDots').addEventListener('click', function(e){
      var d = e.target.closest('.slides-dot'); if(!d) return;
      dpShowSlide(parseInt(d.getAttribute('data-i'), 10)); dpSlideAuto(true);
    });
    slides.addEventListener('mouseenter', function(){ dpSlideAuto(false); });
    slides.addEventListener('mouseleave', function(){ dpSlideAuto(true); });
    slides.addEventListener('keydown', function(e){
      if(e.key === 'ArrowLeft'){ dpShowSlide(dpSlideIdx - 1); }
      if(e.key === 'ArrowRight'){ dpShowSlide(dpSlideIdx + 1); }
    });
    // Grab and drag (mouse, pen or finger): the box follows you, then snaps to the next or
    // previous topic once you've pulled far enough (or flicked it), otherwise back into place.
    var track = document.getElementById('homeSlidesTrack');
    var drag = null, moved = false;
    slides.addEventListener('pointerdown', function(e){
      if(e.button > 0 || e.target.closest('button, a, input, .slides-nav')) return;
      drag = {x: e.clientX, y: e.clientY, t: Date.now(), w: slides.clientWidth || 1, id: e.pointerId, on: false};
      moved = false;
    });
    slides.addEventListener('pointermove', function(e){
      if(!drag || e.pointerId !== drag.id) return;
      var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
      if(!drag.on){
        if(Math.abs(dx) < 6) return;
        if(Math.abs(dy) > Math.abs(dx)){ drag = null; return; }   // vertical: let the page scroll
        drag.on = true; moved = true;
        try { slides.setPointerCapture(e.pointerId); } catch(err){}
        track.style.transition = 'none';
        slides.classList.add('dragging');
        dpSlideAuto(false);
      }
      var edge = (dpSlideIdx === 0 && dx > 0) || (dpSlideIdx === DP_TOPICS.length - 1 && dx < 0);
      var off = edge ? dx / 3 : dx;
      track.style.transform = 'translateX(calc(' + (-100 * dpSlideIdx) + '% + ' + off + 'px))';
    });
    function endDrag(e){
      if(!drag) return;
      var d = drag; drag = null;
      if(!d.on) return;
      slides.classList.remove('dragging');
      track.style.transition = '';
      var dx = e.clientX - d.x, v = Math.abs(dx) / Math.max(1, Date.now() - d.t);
      var go = Math.abs(dx) > d.w * 0.18 || (v > 0.5 && Math.abs(dx) > 30) ? (dx < 0 ? 1 : -1) : 0;
      var target = dpSlideIdx + go;
      if(target < 0 || target >= DP_TOPICS.length) target = dpSlideIdx;
      dpShowSlide(target);
      dpSlideAuto(true);
    }
    slides.addEventListener('pointerup', endDrag);
    slides.addEventListener('pointercancel', endDrag);
    slides.addEventListener('click', function(e){ if(moved){ e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
    slides.addEventListener('dragstart', function(e){ e.preventDefault(); });
  })();
  document.addEventListener('click', function(e){
    var cs = e.target.closest('[data-cs-topic]');
    if(cs && megaHooks.openCheatsheets){ e.preventDefault(); megaHooks.openCheatsheets(cs.getAttribute('data-cs-topic')); }
  });

  // ---------- Hero animation: lit loop nodes + typing terminal ----------
  var dpHeroTimers = [];
  function dpHeroStop(){ dpHeroTimers.forEach(clearTimeout); dpHeroTimers = []; }
  // Headline types itself like a terminal: "Learn it." ... "Run it." ... "Ship it." in one colour.
  // Each phrase is typed, held for 10 seconds, then the next one is typed over it (no slow delete).
  var DP_HERO_WORDS = ['Learn it.', 'Run it.', 'Ship it.'];
  // Clock-driven: where the headline is comes from the time since the page opened, so it keeps
  // going on its own (other tabs, other pages) and never restarts when you come back.
  var DP_HT_CHAR = 110, DP_HT_HOLD = 10000, DP_HT_FADE = 220, dpHeroT0 = Date.now(), dpHeroTick = null;
  function dpHeroTypeFrame(){
    var el = document.getElementById('heroType');
    if(!el) return;
    var box = el.parentNode, spans = DP_HERO_WORDS.map(function(w){ return w.length * DP_HT_CHAR + DP_HT_HOLD + DP_HT_FADE; });
    var total = spans.reduce(function(a, b){ return a + b; }, 0), t = (Date.now() - dpHeroT0) % total, w = 0;
    while(t >= spans[w]){ t -= spans[w]; w++; }
    var word = DP_HERO_WORDS[w], typeDur = word.length * DP_HT_CHAR;
    var n = t < typeDur ? Math.floor(t / DP_HT_CHAR) + 1 : word.length;
    if(el.textContent !== word.slice(0, n)) el.textContent = word.slice(0, n);
    box.classList.toggle('typing', t < typeDur);
    box.classList.toggle('swap', t >= typeDur + DP_HT_HOLD);
  }
  function dpHeroTypeStart(){
    var el = document.getElementById('heroType');
    if(!el) return;
    el.className = 'ht-word ht-1';
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(reduce){ el.textContent = DP_HERO_WORDS[0]; return; }
    dpHeroTypeFrame();
    if(!dpHeroTick) dpHeroTick = setInterval(function(){ if(dpCurrentPage === 'home' && !document.hidden) dpHeroTypeFrame(); }, 50);
  }
  document.addEventListener('visibilitychange', function(){ if(!document.hidden && dpCurrentPage === 'home') dpHeroTypeFrame(); });
  // The packet travelling round the DevOps loop: placed from the clock every frame (9 s a lap),
  // so it can't freeze when you switch tabs or pages and come back.
  var dpLoopRaf = null;
  function dpLoopRun(){
    var path = document.getElementById('loopPath'), dot = document.getElementById('loopDot'), glow = document.getElementById('loopGlow');
    if(!path || !dot || dpLoopRaf) return;
    var len = path.getTotalLength();
    (function frame(){
      if(dpCurrentPage !== 'home'){ dpLoopRaf = null; return; }
      var p = path.getPointAtLength((Date.now() % 9000) / 9000 * len);
      dot.setAttribute('cx', p.x); dot.setAttribute('cy', p.y);
      glow.setAttribute('cx', p.x); glow.setAttribute('cy', p.y);
      dpLoopRaf = requestAnimationFrame(frame);
    })();
  }
  function dpHeroStart(){
    if(!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) dpLoopRun();
    dpHeroStop();
    dpHeroTypeStart();
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var nodes = document.querySelectorAll('#loopNodes .loop-node');
    var ni = 0;
    function lightNext(){
      nodes.forEach(function(n, k){ n.classList.toggle('lit', k === ni); });
      ni = (ni + 1) % nodes.length;
      if(!reduce) dpHeroTimers.push(setTimeout(lightNext, 1125));
    }
    if(nodes.length) lightNext();
    dpHeroTermStart(reduce);
  }

  // The little terminal: typed commands, steps that spin then tick, lines that glide in,
  // and a soft fade before it loops.
  var DP_TERM_SCRIPT = [
    ['cmd', 'git push origin main'],
    ['dim', 'Running pipeline #1428'],
    ['step', 'lint & unit tests', 'lint & unit tests passed (42)'],
    ['step', 'build image', 'built image devops/app:1.4'],
    ['step', 'deploy', 'deployed to production'],
    ['cmd', 'kubectl get pods'],
    ['out', 'web-7f9c   1/1   Running']
  ];
  var dpTermGen = 0;
  function dpHeroTermStart(reduce){
    var term = document.getElementById('heroTerm');
    if(!term) return;
    var gen = ++dpTermGen;
    function alive(){ return gen === dpTermGen && dpCurrentPage === 'home'; }
    function line(cls, html){ var d = document.createElement('div'); d.className = 'tl ' + cls; d.innerHTML = html; term.appendChild(d); return d; }
    var TICK = '<svg class="tk" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>';
    if(reduce){
      term.innerHTML = '';
      DP_TERM_SCRIPT.forEach(function(l){ line(l[0] === 'step' ? 'ok' : l[0], l[0] === 'cmd' ? '<span class="pr">$</span> ' + dpEsc(l[1]) : l[0] === 'step' ? TICK + dpEsc(l[2]) : dpEsc(l[1])); });
      return;
    }
    var i = 0;
    function wait(ms, fn){ dpHeroTimers.push(setTimeout(function(){ if(alive()) fn(); }, ms)); }
    function next(){
      if(!alive()) return;
      if(i >= DP_TERM_SCRIPT.length){
        wait(2800, function(){ term.classList.add('fade'); wait(450, function(){ term.innerHTML = ''; term.classList.remove('fade'); i = 0; wait(250, next); }); });
        return;
      }
      var l = DP_TERM_SCRIPT[i++];
      if(l[0] === 'cmd'){
        var d = line('cmd', '<span class="pr">$</span> <span class="tx"></span><i class="cur"></i>'), tx = d.querySelector('.tx'), n = 0;
        (function type(){
          if(!alive()) return;
          tx.textContent = l[1].slice(0, ++n);
          if(n < l[1].length){ dpHeroTimers.push(setTimeout(type, 42 + Math.random() * 38)); return; }
          wait(380, function(){ var c = d.querySelector('.cur'); if(c) c.remove(); next(); });
        })();
      } else if(l[0] === 'step'){
        var s = line('step', '<i class="spin"></i><span>' + dpEsc(l[1]) + '…</span>');
        wait(650 + Math.random() * 350, function(){ s.className = 'tl ok done'; s.innerHTML = TICK + '<span>' + dpEsc(l[2]) + '</span>'; wait(160, next); });
      } else {
        line(l[0], dpEsc(l[1]));
        wait(l[0] === 'dim' ? 520 : 380, next);
      }
    }
    term.innerHTML = '';
    term.classList.remove('fade');
    wait(300, next);
  }

  // The DevOps loop on the hero: each stage opens the Docs chapter for it (Enter/Space too).
  document.addEventListener('keydown', function(e){
    if(e.key !== 'Enter' && e.key !== ' ') return;
    var n = e.target.closest && e.target.closest('.loop-node[data-docs-topic]');
    if(!n) return;
    e.preventDefault();
    n.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true}));
  });
