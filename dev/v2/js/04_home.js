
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
    if(label) label.textContent = last ? 'Continue: ' + currentLearn()[last.topic].chapters[last.chapter].title : 'Start with the Docs';
    var eyebrow = document.getElementById('heroEyebrow');
    if(eyebrow){
      var h = new Date().getHours();
      var hello = h < 5 ? 'Up late' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
      eyebrow.textContent = hello + ', ' + dpDisplayName() + (streak > 1 ? ' · ' + streak + '-day streak' : '');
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
        '<div class="stat-card"><div class="stat-label">' + DP_ICONS.test + 'Tests</div><div class="stat-value">' + vt.passed + '<span style="font-size:1rem;color:var(--ink-soft)"> / ' + vt.total + '</span></div><div class="stat-sub">video tests passed</div><div class="bar"><i data-w="' + (vt.total ? Math.round(vt.passed / vt.total * 100) : 0) + '"></i></div></div>';
      dpAnimateBars(stats);
    }

    // continue cards: every card gets a picture on top
    var cont = document.getElementById('homeContinue');
    if(cont){
      var cards = [];
      var arrow = DP_ICONS.arrow;
      // 1. Docs
      var dTopic = last ? last.topic : 'Linux', dCh = last ? last.chapter : 0;
      var dChs = currentLearn()[dTopic].chapters;
      var readInTopic = dChs.filter(function(c, k){ return dpIsRead(dTopic, k); }).length;
      var topicPct = Math.round(readInTopic / dChs.length * 100);
      cards.push('<button type="button" class="continue-card" data-docs-topic="' + dTopic + '">' +
        '<span class="continue-media slide-bg-' + dTopic + '"><span class="continue-art-icon">' + catIcon(dTopic, 'lg') + '</span>' +
          '<span class="continue-art-lines"><i></i><i></i><i></i></span>' +
          '<span class="continue-chip">Chapter ' + (dCh + 1) + ' of ' + dChs.length + '</span>' +
          '<span class="thumb-progress light"><i style="width:' + topicPct + '%"></i></span></span>' +
        '<span class="continue-kicker">' + (last ? 'Continue reading' : 'Start here') + '</span>' +
        '<b>' + dpEsc(dChs[dCh].title) + '</b><span class="muted">' + dpEsc(dTopic) + ' · ' + readInTopic + ' of ' + dChs.length + ' chapters read</span>' +
        '<span class="go">' + (last ? 'Open chapter' : 'Start reading') + ' ' + arrow + '</span></button>');
      // 2. Video: in progress first, otherwise the next unwatched one
      var ipv = dpInProgressVideos()[0];
      var nv = ipv ? dpVideoRow(ipv) : dpNextVideo();
      var vid = ipv || (nv ? youTubeId(nv.resource) : null);
      if(vid){
        var vTitle = (nv && nv.title) || (DP.videos[vid] || {}).t || 'Video';
        var vTopic = nv ? normalizeBookmarkTopic(nv.topic) : 'DevOps';
        var pct = dpWatchPct(vid);
        cards.push('<button type="button" class="continue-card" data-play="' + vid + '">' +
          '<span class="continue-media slide-bg-' + vTopic + '"><span class="continue-art-icon">' + catIcon(vTopic, 'lg') + '</span>' +
            '<img loading="lazy" alt="" src="https://i.ytimg.com/vi/' + vid + '/hqdefault.jpg" onerror="this.remove()">' +
            '<span class="continue-play">' + DP_ICONS.play + '</span>' +
            (ipv ? '<span class="continue-chip">' + pct + '% watched</span>' : (nv && nv.duration ? '<span class="continue-chip">' + dpEsc(nv.duration) + '</span>' : '')) +
            dpThumbBarHtml(vid) + '</span>' +
          '<span class="continue-kicker">' + (ipv ? 'Continue watching' : 'Next video') + '</span>' +
          '<b>' + dpEsc(vTitle) + '</b><span class="muted">' + dpEsc((nv && nv.creator) || (DP.videos[vid] || {}).a || '') + (ipv ? ' · ' + dpEsc(dpProgressLabel(vid)) : '') + '</span>' +
          '<span class="go">' + (ipv ? 'Resume at ' + dpClock(dpResumeAt(vid)) : 'Watch now') + ' ' + arrow + '</span></button>');
      }
      // 3. Exam
      var eh = dpLoad('fn-exam-history', []);
      var lastExam = eh && eh[0];
      var ePct = lastExam ? Math.round(lastExam.correct / lastExam.total * 100) : 0;
      var best = 0; (eh || []).forEach(function(x){ best = Math.max(best, Math.round(x.correct / x.total * 100)); });
      cards.push('<button type="button" class="continue-card" data-go="exam">' +
        '<span class="continue-media continue-media-exam">' +
          (lastExam ? '<span class="ring big" style="--p:' + ePct + '"><b>' + ePct + '%</b></span>' :
            '<span class="continue-trophy">' + DP_ICONS.trophy + '</span>') +
          '<span class="continue-bars">' + (eh || []).slice(0, 8).reverse().map(function(x){ return '<i style="height:' + Math.max(8, Math.round(x.correct / x.total * 100)) + '%"></i>'; }).join('') + '</span>' +
          (lastExam ? '<span class="continue-chip">Best ' + best + '%</span>' : '<span class="continue-chip">30 questions</span>') + '</span>' +
        '<span class="continue-kicker">Exam</span>' +
        '<b>' + (lastExam ? 'Last score: ' + lastExam.correct + ' / ' + lastExam.total : 'Take your first exam') + '</b>' +
        '<span class="muted">' + (lastExam ? (eh.length + ' exam' + (eh.length === 1 ? '' : 's') + ' taken · ' + dpRelTime(lastExam.ts)) : '5 fresh questions from each of Linux, Python, Networking, Git, DevOps and Grammar.') + '</span>' +
        '<span class="go">' + (lastExam ? 'Beat it' : 'Start exam') + ' ' + arrow + '</span></button>');
      if(cards.length < 3){
        var drills = dpLoad('fn-drills-v1', {});
        cards.push('<button type="button" class="continue-card" data-go="tools">' +
          '<span class="continue-media continue-media-exam"><span class="continue-trophy" style="color:#5EEAD4">' + DP_ICONS.terminal + '</span><span class="continue-chip">' + (DP.drills || []).length + ' drills</span></span>' +
          '<span class="continue-kicker">Command drills</span><b>' + (drills.best ? 'Best round: ' + drills.best + ' / 10' : 'Type real commands, fast') + '</b>' +
          '<span class="muted">Real tasks across Linux, Git, Docker, Kubernetes, Networking and Python.</span><span class="go">Play a round ' + arrow + '</span></button>');
      }
      cont.innerHTML = cards.slice(0, 3).join('');
    }
    dpRenderSlides(true);
  }
  document.addEventListener('click', function(e){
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
  function dpHeroStart(){
    dpHeroStop();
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
