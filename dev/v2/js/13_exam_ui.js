
  // ---------- Exam page: landing dashboard, one-question-at-a-time run, results screen ----------
  // The question cards themselves are still rendered by renderExam(); this layer decides
  // which one is on screen, adds the navigator, timer, confirm dialogs and the result view.
  var dpExamIdx = 0, dpExamStartTs = 0, dpExamEndSecs = 0, dpExamAuto = false, dpExamConfirmed = false;
  var dpExamFilterSel = 'all', dpExamTimer = null, dpExamResultFor = null, dpExamNavTok = 0;
  // No jumping between questions: you move on by answering (it moves on by itself) or by skipping.
  // Skipped ones come back once you reach the end; answered ones can't be revisited.
  var dpExamSkipped = {};
  function dpExamNextOpen(from){
    var n = examQuestions.length;
    for(var k = 1; k < n; k++){ var j = (from + k) % n; if(!dpExamAnswered(examQuestions[j])) return j; }
    return -1;
  }

  function dpExamMode(){ return !examQuestions.length ? 'idle' : (examSubmitted ? 'result' : 'run'); }
  function dpExamAnswered(eq){
    var c = examAnswers[eq.id];
    return eq.item.type === 'text' ? (typeof c === 'string' && c.trim() !== '') : c !== undefined;
  }
  function dpExamSecs(){ return dpExamStartTs ? Math.round((Date.now() - dpExamStartTs) / 1000) : 0; }
  function dpExamCats(){
    var out = {};
    examQuestions.forEach(function(eq){
      var cat = eq.item.cat || 'Other';
      out[cat] = out[cat] || {c: 0, t: 0};
      out[cat].t++;
      if(examItemCorrect(eq.item, eq.id, examAnswers[eq.id])) out[cat].c++;
    });
    return out;
  }
  function dpPctColor(p){ return p >= 80 ? 'var(--correct)' : p >= 50 ? 'var(--gold)' : 'var(--incorrect)'; }

  function dpExamAfterRender(){
    var sec = document.getElementById('exam');
    if(!sec) return;
    var mode = dpExamMode();
    sec.classList.remove('exam-mode-idle', 'exam-mode-run', 'exam-mode-result');
    sec.classList.add('exam-mode-' + mode);
    var show = function(id, on){ var el = document.getElementById(id); if(el) el.hidden = !on; };
    show('examLanding', mode === 'idle');
    show('examRunBar', mode === 'run');
    show('examNav', mode === 'run');
    show('examStepper', mode === 'run');
    show('examResult', mode === 'result');
    show('examResultActions', mode === 'result');
    show('examHistoryWrap', mode !== 'run');
    var bank = document.getElementById('examBank');
    bank.classList.toggle('focus-mode', mode === 'run');
    bank.querySelectorAll('.qcard').forEach(function(c, k){ c.setAttribute('data-i', k); });
    if(mode === 'idle'){ dpExamStopTimer(); dpRenderExamDash(); return; }
    if(mode === 'run'){
      if(!dpExamStartTs) dpExamStartTs = Date.now();
      if(dpExamIdx >= examQuestions.length) dpExamIdx = 0;
      dpExamPaint(false);
      dpExamStartTimer();
      if(dpExamAuto){
        dpExamAuto = false;
        var from = dpExamIdx, tok = dpExamNavTok;
        setTimeout(function(){
          if(dpExamMode() !== 'run' || dpExamIdx !== from || tok !== dpExamNavTok) return;
          var nxt = dpExamNextOpen(from);
          if(nxt > -1) dpExamGoTo(nxt);
          else dpExamPaint(false);
        }, 320);
      }
      return;
    }
    // result
    dpExamStopTimer();
    if(!dpExamEndSecs) dpExamEndSecs = dpExamSecs();
    var h = loadExamHistory()[0];
    var key = h ? h.ts : 'x';
    if(dpExamResultFor !== key){ dpExamResultFor = key; dpExamFilterSel = 'all'; dpRenderExamResult(); }
    dpExamApplyFilter();
  }

  // ----- run mode -----
  function dpExamPaint(animate){
    var bank = document.getElementById('examBank');
    var cards = bank.querySelectorAll('.qcard');
    cards.forEach(function(c, k){
      var on = k === dpExamIdx;
      c.classList.toggle('cur', on);
      if(on && animate){ c.classList.remove('enter'); void c.offsetWidth; c.classList.add('enter'); }
    });
    var n = examQuestions.length;
    var answered = examQuestions.filter(dpExamAnswered).length;
    var pos = document.getElementById('examPos');
    if(pos) pos.textContent = 'Question ' + (dpExamIdx + 1) + ' of ' + n;
    var fill = document.getElementById('examProgFill');
    if(fill) fill.style.width = Math.round(answered / n * 100) + '%';
    var nav = document.getElementById('examNav');
    if(nav){
      if(nav.children.length !== n) nav.innerHTML = examQuestions.map(function(eq, k){ return '<span class="exam-dot" aria-hidden="true">' + (k + 1) + '</span>'; }).join('');
      Array.prototype.forEach.call(nav.children, function(b, k){
        var done = dpExamAnswered(examQuestions[k]);
        b.classList.toggle('done', done);
        b.classList.toggle('skipped', !done && !!dpExamSkipped[k] && k !== dpExamIdx);
        b.classList.toggle('cur', k === dpExamIdx);
      });
    }
    var prev = document.getElementById('examPrev'), next = document.getElementById('examNext');
    if(prev) prev.hidden = true;
    if(next){
      var hereDone = examQuestions[dpExamIdx] && dpExamAnswered(examQuestions[dpExamIdx]);
      var label = hereDone ? 'Next' : 'Skip';
      if(next.getAttribute('data-label') !== label){
        next.setAttribute('data-label', label);
        next.innerHTML = label + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="13 6 19 12 13 18"/></svg>';
      }
      next.disabled = dpExamNextOpen(dpExamIdx) < 0;
    }
    var sub = document.getElementById('examSubmitBtn');
    if(sub) sub.classList.toggle('ready', answered === n);
    var cur = cards[dpExamIdx];
    var typed = cur && cur.querySelector('.qcard-typed-input');
    if(typed && animate) setTimeout(function(){ try { typed.focus({preventScroll: true}); } catch(e){} }, 60);
  }
  // Moving on: the question fades out first, then the next one fades in (same motion as changing page).
  // While it fades, nothing on it can be clicked or keyed; a second move just changes where it lands.
  var dpExamFade = null;
  function dpExamGoTo(i){
    if(i < 0 || i >= examQuestions.length) return;
    if(dpExamFade){ dpExamFade.to = i; return; }
    if(i === dpExamIdx) return;
    dpExamNavTok++;
    if(!dpExamAnswered(examQuestions[dpExamIdx])) dpExamSkipped[dpExamIdx] = 1;
    var old = document.querySelector('#examBank .qcard.cur');
    if(!old || !dpMotionOk()){ dpExamShow(i, false); return; }
    old.style.pointerEvents = 'none';
    dpExamFade = {to: i, card: old, anim: dpAnimHoldOut(old)};
    setTimeout(function(){
      var f = dpExamFade; dpExamFade = null;
      f.card.style.pointerEvents = '';
      if(dpExamMode() !== 'run'){ try { f.anim.cancel(); } catch(e){} return; }
      dpExamShow(f.to, true);
      try { f.anim.cancel(); } catch(e){}
    }, DP_PAGE_OUT);
  }
  function dpExamShow(i, fade){
    dpExamIdx = i;
    dpExamPaint(false);
    var now = document.querySelector('#examBank .qcard.cur');
    if(!now) return;
    if(fade) dpAnimIn(now, 10);
    var typed = now.querySelector('.qcard-typed-input');
    if(typed) setTimeout(function(){ try { typed.focus({preventScroll: true}); } catch(e){} }, 60);
    var bar = document.getElementById('examRunBar');
    if(bar){
      var top = bar.getBoundingClientRect().top;
      if(top < -10 || top > window.innerHeight * 0.5) window.scrollTo({top: Math.max(0, window.scrollY + top - 80), behavior: 'smooth'});
    }
  }
  // 20 minutes per exam, counting down. At 0:00 it hands in what you have.
  var DP_EXAM_LIMIT = 20 * 60;
  function dpExamStartTimer(){
    if(dpExamTimer) return;
    var paint = function(){
      var el = document.getElementById('examTimerText'), box = document.getElementById('examTimer');
      var left = Math.max(0, DP_EXAM_LIMIT - dpExamSecs());
      if(el) el.textContent = dpClock(left);
      if(box){ box.classList.toggle('low', left <= 60); box.title = 'Time left'; }
      if(left <= 0 && dpExamMode() === 'run'){
        dpExamStopTimer();
        dpExamConfirmed = true; dpExamEndSecs = DP_EXAM_LIMIT;
        try { examSubmitBtn.click(); } finally { dpExamConfirmed = false; }
      }
    };
    paint();
    dpExamTimer = setInterval(paint, 1000);
  }
  function dpExamStopTimer(){ if(dpExamTimer){ clearInterval(dpExamTimer); dpExamTimer = null; } }

  // ----- idle: record + strengths -----
  function dpRenderExamDash(){
    var hist = loadExamHistory();
    var rec = document.getElementById('examRecord');
    var str = document.getElementById('examStrength');
    var ring = document.getElementById('examDeckRing');
    if(!rec || !str) return;
    var pcts = hist.map(function(x){ return Math.round(x.correct / x.total * 100); });
    var best = pcts.length ? Math.max.apply(null, pcts) : 0;
    var avg = pcts.length ? Math.round(pcts.reduce(function(a, b){ return a + b; }, 0) / pcts.length) : 0;
    if(ring) ring.innerHTML = pcts.length ? '<span class="ring" style="--p:' + best + '"><b>' + best + '%</b></span><small>Best score</small>' : '<span class="ring" style="--p:0"><b>–</b></span><small>No score yet</small>';
    var trend = hist.slice(0, 12).reverse();
    rec.innerHTML = '<div class="exam-panel-head"><h3>Your record</h3><span>' + (hist.length ? hist.length + ' exam' + (hist.length === 1 ? '' : 's') : 'Nothing yet') + '</span></div>' +
      '<div class="exam-kpis">' +
        '<div><small>Best</small><b>' + (pcts.length ? best + '%' : '–') + '</b></div>' +
        '<div><small>Average</small><b>' + (pcts.length ? avg + '%' : '–') + '</b></div>' +
        '<div><small>Last</small><b>' + (pcts.length ? pcts[0] + '%' : '–') + '</b></div>' +
        '<div><small>Best time</small><b>' + dpBestExamTime(hist) + '</b></div>' +
      '</div>' +
      '<div class="exam-trend">' + (trend.length ? trend.map(function(x){
        var p = Math.round(x.correct / x.total * 100);
        return '<span class="exam-trend-bar" title="' + escapeAttr(formatExamDate(x.ts) + ': ' + p + '%') + '"><i style="--h:' + Math.max(4, p) + '%; background:' + dpPctColor(p) + '"></i></span>';
      }).join('') : '<div class="exam-trend-empty">Your scores will line up here, oldest to newest.</div>') + '</div>';
    var agg = {};
    hist.forEach(function(x){ Object.keys(x.cats || {}).forEach(function(c){ agg[c] = agg[c] || {c: 0, t: 0}; agg[c].c += x.cats[c].c; agg[c].t += x.cats[c].t; }); });
    var cats = (typeof CATS !== 'undefined' && CATS.length) ? CATS : ['Linux', 'Python', 'Networking', 'Git', 'DevOps', 'Grammar'];
    var any = Object.keys(agg).length > 0;
    var ranked = cats.slice().sort(function(a, b){
      var pa = agg[a] && agg[a].t ? agg[a].c / agg[a].t : -1, pb = agg[b] && agg[b].t ? agg[b].c / agg[b].t : -1;
      return pb - pa;
    });
    str.innerHTML = '<div class="exam-panel-head"><h3>Topic strength</h3><span>' + (any ? 'across all your exams' : 'after your first exam') + '</span></div>' +
      '<div class="exam-cat-bars">' + ranked.map(function(c){
        var a = agg[c], p = a && a.t ? Math.round(a.c / a.t * 100) : 0;
        return '<div class="exam-cat-row' + (a ? '' : ' empty') + '"><span class="exam-cat-name">' + (DP_TOPICS.indexOf(c) > -1 ? catIcon(c, 'sm') : '<span class="exam-cat-dot"></span>') + dpEsc(c) + '</span>' +
          '<span class="exam-cat-track"><i style="--w:' + p + '%; background:' + (a ? dpPctColor(p) : 'var(--line)') + '"></i></span>' +
          '<span class="exam-cat-val">' + (a ? p + '%' : '–') + '</span></div>';
      }).join('') + '</div>' +
      (any ? '<p class="exam-tip">' + dpEsc(dpExamTip(agg)) + '</p>' : '');
    dpAnimateBars(str);
  }
  function dpBestExamTime(hist){
    var t = hist.filter(function(x){ return x.secs; }).map(function(x){ return x.secs; });
    return t.length ? dpClock(Math.min.apply(null, t)) : '–';
  }
  function dpExamTip(agg){
    var worst = null, wp = 2;
    Object.keys(agg).forEach(function(c){ var p = agg[c].c / agg[c].t; if(p < wp){ wp = p; worst = c; } });
    if(!worst) return '';
    if(wp >= 0.8) return 'Strong across the board. Keep your streak going to stay sharp.';
    return 'Weakest right now: ' + worst + ' (' + Math.round(wp * 100) + '%). ' + (DP_TOPICS.indexOf(worst) > -1 ? 'A chapter in the Docs or a video test on it will move this fastest.' : 'A few practice rounds will move this fastest.');
  }

  // ----- result -----
  function dpRenderExamResult(){
    var el = document.getElementById('examResult');
    if(!el) return;
    var n = examQuestions.length;
    var correct = examCorrectCount();
    var skipped = examQuestions.filter(function(eq){ return !dpExamAnswered(eq); }).length;
    var wrong = n - correct - skipped;
    var pct = Math.round(correct / n * 100);
    var head = pct >= 90 ? 'Outstanding' : pct >= 75 ? 'Great work' : pct >= 50 ? 'Getting there' : 'Keep going';
    var sub = pct >= 90 ? 'That is a top score. Try to keep it there.' : pct >= 75 ? 'Solid. Review the few you missed and you\'re there.' : pct >= 50 ? 'More than half right. The misses below show exactly what to revisit.' : 'Every miss below links to the explanation. Work through them, then try again.';
    var cats = dpExamCats();
    var hist = loadExamHistory();
    var prev = hist[1];
    var delta = prev ? pct - Math.round(prev.correct / prev.total * 100) : null;
    el.innerHTML =
      '<button type="button" class="exam-back" id="examBackBtn"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="11 18 5 12 11 6"/></svg>Back to exam</button>' +
      '<div class="exam-result-hero">' +
        '<div class="exam-result-ring"><span class="ring huge" style="--p:0" data-p="' + pct + '"><b>' + pct + '%</b><small>' + correct + ' / ' + n + '</small></span></div>' +
        '<div class="exam-result-copy">' +
          '<span class="continue-kicker">Exam finished</span>' +
          '<h2>' + head + '</h2><p>' + sub + '</p>' +
          '<div class="exam-result-stats">' +
            '<div class="ok"><b>' + correct + '</b><small>Correct</small></div>' +
            '<div class="bad"><b>' + wrong + '</b><small>Wrong</small></div>' +
            '<div><b>' + skipped + '</b><small>Skipped</small></div>' +
            '<div><b>' + dpClock(dpExamEndSecs) + '</b><small>Time</small></div>' +
            (delta !== null ? '<div class="' + (delta >= 0 ? 'ok' : 'bad') + '"><b>' + (delta > 0 ? '+' : '') + delta + '%</b><small>vs last exam</small></div>' : '') +
          '</div>' +
          '<div class="exam-result-btns"><button type="button" class="btn btn-grad" id="examReviewBtn">Review answers</button><button type="button" class="btn" id="examAgainBtn">New exam</button></div>' +
        '</div>' +
      '</div>' +
      '<div class="panel exam-result-cats"><div class="exam-panel-head"><h3>By topic</h3><span>this exam</span></div><div class="exam-cat-bars">' +
        Object.keys(cats).map(function(c){
          var p = Math.round(cats[c].c / cats[c].t * 100);
          return '<div class="exam-cat-row"><span class="exam-cat-name">' + (DP_TOPICS.indexOf(c) > -1 ? catIcon(c, 'sm') : '<span class="exam-cat-dot"></span>') + dpEsc(c) + '</span><span class="exam-cat-track"><i style="--w:' + p + '%; background:' + dpPctColor(p) + '"></i></span><span class="exam-cat-val">' + cats[c].c + '/' + cats[c].t + '</span></div>';
        }).join('') + '</div></div>';
    var ring = el.querySelector('.ring.huge');
    setTimeout(function(){ if(ring) ring.style.setProperty('--p', ring.getAttribute('data-p')); }, 60);
    dpAnimateBars(el);
    var f = document.getElementById('examFilter');
    if(f){
      var counts = {all: n, wrong: wrong, skipped: skipped, right: correct};
      f.innerHTML = [['all', 'All'], ['wrong', 'Wrong'], ['skipped', 'Skipped'], ['right', 'Correct']].map(function(x){
        return '<button type="button" class="chip' + (dpExamFilterSel === x[0] ? ' on' : '') + '" data-exam-filter="' + x[0] + '">' + x[1] + ' <span>' + counts[x[0]] + '</span></button>';
      }).join('');
    }
    window.scrollTo({top: 0, behavior: 'smooth'});
  }
  function dpExamApplyFilter(){
    document.querySelectorAll('#examFilter [data-exam-filter]').forEach(function(b){ b.classList.toggle('on', b.getAttribute('data-exam-filter') === dpExamFilterSel); });
    document.querySelectorAll('#examBank .qcard').forEach(function(c){
      var right = c.classList.contains('correct'), wrong = c.classList.contains('incorrect');
      var show = dpExamFilterSel === 'all' || (dpExamFilterSel === 'right' && right) || (dpExamFilterSel === 'wrong' && wrong) || (dpExamFilterSel === 'skipped' && !right && !wrong);
      c.hidden = !show;
    });
  }

  // ----- wiring -----
  (function(){
    var sec = document.getElementById('exam');
    if(!sec) return;
    // Starting: reset the run state before renderExam() draws the new set.
    examStartBtn.addEventListener('click', function(){ dpExamIdx = 0; dpExamSkipped = {}; dpExamStartTs = Date.now(); dpExamEndSecs = 0; dpExamResultFor = null; }, true);
    sec.addEventListener('click', function(e){
      var t0;
      // Submitting with gaps asks first (in a styled dialog, not a browser confirm).
      if(e.target.closest('#examSubmitBtn') && !dpExamConfirmed){
        var left = examQuestions.filter(function(eq){ return !dpExamAnswered(eq); }).length;
        if(left > 0){
          e.stopPropagation(); e.preventDefault();
          dpOpenModal('<h3 id="appModalTitle">Submit with ' + left + ' unanswered?</h3><p class="modal-sub">Unanswered questions count as wrong. Keep going to answer the ones you skipped.</p>' +
            '<div class="modal-actions"><button type="button" class="btn" id="examKeepGoing">Keep going</button><button type="button" class="btn btn-grad" id="examSubmitConfirm">Submit anyway</button></div>');
          document.getElementById('examKeepGoing').addEventListener('click', function(){
            dpCloseModal();
            var first = examQuestions.findIndex(function(eq){ return !dpExamAnswered(eq); });
            if(first > -1) dpExamGoTo(first);
          });
          document.getElementById('examSubmitConfirm').addEventListener('click', function(){
            dpCloseModal(); dpExamConfirmed = true; dpExamEndSecs = dpExamSecs();
            try { examSubmitBtn.click(); } finally { dpExamConfirmed = false; }
          });
          return;
        }
        dpExamEndSecs = dpExamSecs();
        return;
      }
      if(e.target.closest('#examBank .opt-btn') && dpExamMode() === 'run'){ dpExamAuto = true; return; }
      if(e.target.closest('#examNext')){ dpExamGoTo(dpExamNextOpen(dpExamIdx)); return; }
      if(e.target.closest('#examQuitBtn')){
        dpOpenModal('<h3 id="appModalTitle">Quit this exam?</h3><p class="modal-sub">Your answers so far won\'t be saved or scored.</p>' +
          '<div class="modal-actions"><button type="button" class="btn" id="examQuitNo">Keep going</button><button type="button" class="btn btn-danger" id="examQuitYes">Quit exam</button></div>');
        document.getElementById('examQuitNo').addEventListener('click', dpCloseModal);
        document.getElementById('examQuitYes').addEventListener('click', function(){ dpCloseModal(); dpExamStartTs = 0; document.getElementById('examCloseBtn').click(); });
        return;
      }
      if((t0 = e.target.closest('[data-exam-filter]'))){ dpExamFilterSel = t0.getAttribute('data-exam-filter'); dpExamApplyFilter(); return; }
      if(e.target.closest('#examReviewBtn')){
        var fb = document.getElementById('examResultActions');
        if(fb) window.scrollTo({top: window.scrollY + fb.getBoundingClientRect().top - 80, behavior: 'smooth'});
        return;
      }
      if(e.target.closest('#examBackBtn')){ document.getElementById('examCloseBtn').click(); window.scrollTo({top: 0, behavior: 'smooth'}); return; }
      if(e.target.closest('#examAgainBtn')){ examStartBtn.click(); window.scrollTo({top: 0, behavior: 'smooth'}); return; }
    }, true);
    // Close exam (after results) goes back to the landing view.
    document.getElementById('examCloseBtn').addEventListener('click', function(){ dpExamStartTs = 0; dpExamEndSecs = 0; dpExamResultFor = null; }, true);
    // Typed answers: Enter moves on.
    sec.addEventListener('keydown', function(e){
      if(e.key === 'Enter' && e.target.classList && e.target.classList.contains('qcard-typed-input') && dpExamMode() === 'run'){
        e.preventDefault(); dpExamGoTo(dpExamNextOpen(dpExamIdx));
      }
    });
    document.addEventListener('keydown', function(e){
      if(dpCurrentPage !== 'exam' || dpExamMode() !== 'run' || dpExamFade) return;
      if(dpModalEl && !dpModalEl.hidden) return;
      var tag = (e.target && e.target.tagName) || '';
      if(tag === 'INPUT' || tag === 'TEXTAREA' || (e.target && e.target.isContentEditable)) return;
      if(e.metaKey || e.ctrlKey || e.altKey) return;
      var map = {'1': 0, '2': 1, '3': 2, '4': 3};
      var k = String(e.key).toLowerCase();
      if(map[k] !== undefined){
        var card = document.querySelector('#examBank .qcard.cur');
        var btn = card && card.querySelectorAll('.opt-btn')[map[k]];
        if(btn){ e.preventDefault(); btn.click(); }
      } else if(e.key === 'ArrowRight'){ e.preventDefault(); dpExamGoTo(dpExamNextOpen(dpExamIdx)); }
    });
  })();
