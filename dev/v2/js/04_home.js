
  // ---------- Home (landing) ----------
  var dpCurrentPage = null;
  var dpReady = false;
  var dpSlideIdx = 0, dpSlideTimer = null;

  function dpLastDocs(){
    var s = dpLoad('fn-learn-state', null);
    if(s && currentLearn()[s.topic] && currentLearn()[s.topic].chapters[s.chapter]) return s;
    return null;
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

    var label = document.getElementById('heroContinueLabel');
var dpGuestNow = document.body.classList.contains('guest');
    if(label) label.textContent = dpGuestNow ? 'Start learning free' : last ? 'Continue: ' + currentLearn()[last.topic].chapters[last.chapter].title : 'Start with the Docs';
    var eyebrow = document.getElementById('heroEyebrow');
    if(eyebrow){
      var h = new Date().getHours();
      var hello = h < 5 ? 'Up late' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
      eyebrow.textContent = dpGuestNow ? 'Your free DevOps study space' : hello + ', ' + dpDisplayName() + (streak > 1 ? ' · ' + streak + '-day streak' : '');
      var art = document.getElementById('guestCtaArt');
      if(art && !art.firstChild) art.innerHTML = dpBannerSvg('constellation') + '<span class="mock-win mock-doc"><span class="mock-bar"><i></i><i></i><i></i><em>linux / ch-1</em></span><span class="mock-doc-body"><span class="mock-doc-side"><i class="on"></i><i></i><i></i><i></i></span><span class="mock-doc-main"><b class="mock-h"></b><i></i><i></i><i class="s"></i><span class="mock-code"><em class="c1"></em><em class="c2"></em><em class="c3"></em></span></span></span></span>';
    }
    var mini = document.getElementById('heroMini');
    if(mini) mini.innerHTML = '<span><b>' + docs.total + '</b> chapters</span><span><b>' + Object.keys(dpTestsByVideo).length + '</b> video tests</span><span><b>' + (DP.drills || []).length + '</b> command drills</span><span><b>' + DP_TOPICS.length + '</b> topics</span>';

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
    if(stats){
      stats.innerHTML =
        '<div class="stat-card"><div class="stat-label" style="color:var(--g1)">' + DP_ICONS.bolt + 'Level ' + lv.level + '</div><div class="stat-value">' + dpProg.total + ' XP</div><div class="stat-sub">' + dpEsc(lv.name) + ' · ' + (lv.next - dpProg.total) + ' to go</div><div class="bar"><i data-w="' + lv.pct + '"></i></div></div>' +
        '<div class="stat-card"><div class="stat-label" style="color:var(--flame)">' + DP_ICONS.flame + 'Streak</div><div class="stat-value">' + streak + (streak === 1 ? ' day' : ' days') + '</div><div class="week-dots">' + dots + '</div></div>' +
        '<div class="stat-card"><div class="stat-label">' + DP_ICONS.book + 'Docs</div><div class="stat-value">' + docs.read + '<span style="font-size:1rem;color:var(--ink-soft)"> / ' + docs.total + '</span></div><div class="stat-sub">chapters read</div><div class="bar"><i data-w="' + (docs.total ? Math.round(docs.read / docs.total * 100) : 0) + '"></i></div></div>' +
        '<div class="stat-card"><div class="stat-label">' + DP_ICONS.course + 'Courses</div><div class="stat-value">' + dpCoursesFinished() + '<span style="font-size:1rem;color:var(--ink-soft)"> / ' + dpCoursesTotal() + '</span></div><div class="stat-sub">Udemy courses finished</div><div class="bar"><i data-w="' + (dpCoursesTotal() ? Math.round(dpCoursesFinished() / dpCoursesTotal() * 100) : 0) + '"></i></div></div>' +
        '<div class="stat-card"><div class="stat-label">' + DP_ICONS.test + 'Tests</div><div class="stat-value">' + vt.passed + '<span style="font-size:1rem;color:var(--ink-soft)"> / ' + vt.total + '</span></div><div class="stat-sub">video tests passed</div><div class="bar"><i data-w="' + (vt.total ? Math.round(vt.passed / vt.total * 100) : 0) + '"></i></div></div>';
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
        var drills = dpLoad('fn-drills-v1', {});
        cards.push('<button type="button" class="jb-card jb-drills" data-go="tools">' +
          '<span class="jb-media jb-media-dark"><span class="mock-win mock-term"><span class="mock-bar"><i></i><i></i><i></i><em>drills</em></span><span class="mock-term-body"><span><em>$</em> docker ps -a</span><span class="ok">✓ correct +3 XP</span><span><em>$</em> git log --oneline<i class="caret"></i></span></span></span>' +
          '<span class="jb-chip">' + (DP.drills || []).length + ' drills</span></span>' +
          '<span class="continue-kicker">' + DP_ICONS.terminal + 'Command drills</span><b>' + (drills.best ? 'Best round: ' + drills.best + ' / 10' : 'Type real commands, fast') + '</b>' +
          '<span class="muted">Linux, Git, Docker, Kubernetes, Networking and Python.</span><span class="go">Play a round ' + arrow + '</span></button>');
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
  var dpHeroBtn = document.getElementById('heroContinueBtn');
  if(dpHeroBtn) dpHeroBtn.addEventListener('click', function(){
    var last = dpLastDocs();
    if(megaHooks.openDocs) megaHooks.openDocs(last ? last.topic : 'Linux');
  });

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
          '<div class="slide-meter-row"><span>Videos watched</span><b>' + watched + ' / ' + vids.length + '</b></div></div></div>' +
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
    track.querySelectorAll('.slide').forEach(function(s, k){ s.classList.toggle('current', k === dpSlideIdx); s.setAttribute('aria-hidden', k === dpSlideIdx ? 'false' : 'true'); });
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
    var sx = null;
    slides.addEventListener('touchstart', function(e){ sx = e.touches[0].clientX; }, {passive: true});
    slides.addEventListener('touchend', function(e){
      if(sx === null) return;
      var dx = e.changedTouches[0].clientX - sx; sx = null;
      if(Math.abs(dx) > 40){ dpShowSlide(dpSlideIdx + (dx < 0 ? 1 : -1)); dpSlideAuto(true); }
    });
  })();
  document.addEventListener('click', function(e){
    var cs = e.target.closest('[data-cs-topic]');
    if(cs && megaHooks.openCheatsheets){ e.preventDefault(); megaHooks.openCheatsheets(cs.getAttribute('data-cs-topic')); }
  });

  // ---------- Hero animation: lit loop nodes + typing terminal ----------
  var dpHeroTimers = [];
  function dpHeroStop(){ dpHeroTimers.forEach(clearTimeout); dpHeroTimers = []; }
  // Headline types itself like a terminal: "Learn it." ... "Run it." ... "Ship it.", each in its own colour.
  var DP_HERO_WORDS = ['Learn it.', 'Run it.', 'Ship it.'];
  function dpHeroTypeStart(){
    var el = document.getElementById('heroType');
    if(!el) return;
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(reduce){ el.textContent = 'Learn it. Run it. Ship it.'; el.className = 'ht-word ht-1'; return; }
    var w = 0, n = 0, deleting = false;
    el.textContent = ''; el.className = 'ht-word ht-0';
    function tick(){
      if(dpCurrentPage !== 'home') return;
      var word = DP_HERO_WORDS[w];
      if(!deleting){
        n++;
        el.textContent = word.slice(0, n);
        if(n < word.length){ dpHeroTimers.push(setTimeout(tick, 95 + Math.random() * 60)); return; }
        deleting = true;
        dpHeroTimers.push(setTimeout(tick, 5000));
        return;
      }
      n--;
      el.textContent = word.slice(0, n);
      if(n > 0){ dpHeroTimers.push(setTimeout(tick, 45)); return; }
      deleting = false;
      w = (w + 1) % DP_HERO_WORDS.length;
      el.className = 'ht-word ht-' + w;
      dpHeroTimers.push(setTimeout(tick, 350));
    }
    dpHeroTimers.push(setTimeout(tick, 400));
  }
  function dpHeroStart(){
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
    var term = document.getElementById('heroTerm');
    if(!term) return;
    var script = [
      ['cmd', 'git push origin main'],
      ['dim', 'Running pipeline #1428…'],
      ['ok', '✓ lint & unit tests passed (42)'],
      ['ok', '✓ built image devops/app:1.4'],
      ['ok', '✓ deployed to production'],
      ['dim', 'kubectl get pods'],
      ['ok', 'web-7f9c  1/1  Running']
    ];
    if(reduce){
      term.innerHTML = script.map(function(l){ return '<span class="' + l[0] + '">' + (l[0] === 'cmd' ? '$ ' : '') + dpEsc(l[1]) + '</span>'; }).join('\n');
      return;
    }
    var line = 0, ch = 0, html = '';
    function step(){
      if(dpCurrentPage !== 'home'){ return; }
      if(line >= script.length){
        dpHeroTimers.push(setTimeout(function(){ line = 0; ch = 0; html = ''; step(); }, 2600));
        return;
      }
      var cur = script[line];
      if(cur[0] === 'cmd'){
        ch++;
        term.innerHTML = html + '<span class="cmd">$ ' + dpEsc(cur[1].slice(0, ch)) + '</span><span class="caret"></span>';
        if(ch < cur[1].length){ dpHeroTimers.push(setTimeout(step, 38 + Math.random() * 45)); return; }
        html += '<span class="cmd">$ ' + dpEsc(cur[1]) + '</span>\n';
        line++; ch = 0;
        dpHeroTimers.push(setTimeout(step, 420));
      } else {
        html += '<span class="' + cur[0] + '">' + dpEsc(cur[1]) + '</span>\n';
        term.innerHTML = html + '<span class="caret"></span>';
        line++;
        dpHeroTimers.push(setTimeout(step, cur[0] === 'ok' ? 520 : 700));
      }
    }
    step();
  }

  // The DevOps loop on the hero: each stage opens the Docs chapter for it (Enter/Space too).
  document.addEventListener('keydown', function(e){
    if(e.key !== 'Enter' && e.key !== ' ') return;
    var n = e.target.closest && e.target.closest('.loop-node[data-docs-topic]');
    if(!n) return;
    e.preventDefault();
    n.dispatchEvent(new MouseEvent('click', {bubbles: true, cancelable: true}));
  });
