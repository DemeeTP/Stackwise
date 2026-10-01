
  // ---------- Review your mistakes ----------
  // Every video-test or exam question you miss is saved (by its id) and comes back for review on a
  // schedule: 1 day, 3 days, 7 days, 21 days. Get it right four times in a row and it's mastered; miss it
  // again and it starts over. Lives in fn-mistakes-v1 (synced; the newer entry wins per question).
  var DP_MISTAKES_KEY = 'fn-mistakes-v1';
  var DP_REVIEW_DAYS = [1, 3, 7, 21];
  var DP_DAY_MS = 86400000;
  var dpMistakes = dpLoad(DP_MISTAKES_KEY, {});
  if(!dpMistakes || typeof dpMistakes !== 'object' || Array.isArray(dpMistakes)) dpMistakes = {};
  var dpQById = {};
  (DP.tests || []).forEach(function(q){ if(q.id) dpQById[q.id] = q; });

  function dpMistakeSave(){ dpSave(DP_MISTAKES_KEY, dpMistakes); }
  function dpMistakeMiss(id){
    if(!dpQById[id]) return;
    var m = dpMistakes[id] || {}, t = Date.now();
    dpMistakes[id] = {box: 0, due: t + DP_DAY_MS, miss: (m.miss || 0) + 1, u: t};
  }
  // A right answer (in review, or in a test or exam) moves it one step along; the fourth step masters it.
  function dpMistakeHit(id){
    var m = dpMistakes[id];
    if(!m || m.done) return false;
    var t = Date.now(), box = (m.box || 0) + 1;
    if(box >= DP_REVIEW_DAYS.length){ dpMistakes[id] = {box: box, done: t, miss: m.miss || 0, u: t}; return true; }
    dpMistakes[id] = {box: box, due: t + DP_REVIEW_DAYS[box] * DP_DAY_MS, miss: m.miss || 0, u: t};
    return false;
  }
  function dpMistakeLists(){
    var t = Date.now(), due = [], later = [], done = 0;
    Object.keys(dpMistakes).forEach(function(id){
      var m = dpMistakes[id];
      if(!dpQById[id]) return;
      if(m.done){ done++; return; }
      (m.due <= t ? due : later).push(id);
    });
    due.sort(function(a, b){ return dpMistakes[a].due - dpMistakes[b].due; });
    later.sort(function(a, b){ return dpMistakes[a].due - dpMistakes[b].due; });
    return {due: due, later: later, done: done};
  }

  // Video tests: misses are saved, right answers count as a step for questions already in review.
  (function(){
    var finish = dpFinishTest;
    dpFinishTest = function(){
      try {
        if(dpTest && dpTest.qs) dpTest.qs.forEach(function(q, k){ var r = dpTest.res[k]; if(!r || !q.id) return; if(r.ok) dpMistakeHit(q.id); else dpMistakeMiss(q.id); });
        dpMistakeSave();
      } catch(e){}
      return finish.apply(this, arguments);
    };
  })();
  // Exam: the same, once per submitted exam.
  (function(){
    var after = dpExamAfterRender, doneFor = null;
    dpExamAfterRender = function(){
      var r = after.apply(this, arguments);
      try {
        if(dpExamMode() === 'result'){
          var h = loadExamHistory()[0], key = h ? h.ts : null;
          if(key && key !== doneFor){
            doneFor = key;
            examQuestions.forEach(function(eq){
              var id = eq.item && eq.item.vq; if(!id) return;
              if(!dpExamAnswered(eq)) return;          // left blank (ran out of time, skipped): not a mistake
              if(examItemCorrect(eq.item, eq.id, examAnswers[eq.id])) dpMistakeHit(id); else dpMistakeMiss(id);
            });
            dpMistakeSave();
          }
        }
        if(dpExamMode() === 'idle') dpRenderReview();
      } catch(e){}
      return r;
    };
  })();

  // ----- the review panel on the Exam page -----
  var dpRev = null;   // the running review: {ids, i, ok, answered, xp}
  function dpRenderReview(){
    var el = document.getElementById('examReview');
    if(!el) return;
    if(dpRev){ dpRenderReviewQ(); return; }
    var L = dpMistakeLists(), total = L.due.length + L.later.length;
    if(!total && !L.done){
      el.hidden = false;
      el.innerHTML = '<div class="rv-head"><div><h3>Review your mistakes</h3><p>Questions you miss in video tests and the exam come back here a day later, then after 3, 7 and 21 days, until you know them.</p></div></div>' +
        '<p class="rv-empty">' + DP_ICONS.check + '<span>Nothing to review yet.</span></p>';
      return;
    }
    var next = L.later.length ? dpMistakes[L.later[0]].due : 0;
    el.hidden = false;
    el.innerHTML = '<div class="rv-head"><div><h3>Review your mistakes</h3><p>' +
        (L.due.length ? L.due.length + ' question' + (L.due.length === 1 ? ' is' : 's are') + ' ready for review.' : 'All caught up. The next one is ready ' + dpRelTime(next).replace(/ ago$/, '') + '.') + '</p></div>' +
        (L.due.length ? '<button type="button" class="btn btn-grad" data-rv-start>Review ' + Math.min(L.due.length, 10) + ' now</button>' : '') + '</div>' +
      '<div class="rv-stats"><span><b>' + L.due.length + '</b> ready</span><span><b>' + L.later.length + '</b> coming up</span><span><b>' + L.done + '</b> mastered</span></div>';
  }
  function dpRenderReviewQ(){
    var el = document.getElementById('examReview');
    if(!el || !dpRev) return;
    if(dpRev.i >= dpRev.ids.length){
      if(dpRev.xp && !dpRev.toasted){ dpRev.toasted = true; dpToast('<span class="xp">+' + dpRev.xp + ' XP</span><span>Review</span>'); }
      el.innerHTML = '<div class="rv-head"><div><h3>Review done</h3><p>' + dpRev.ok + ' of ' + dpRev.ids.length + ' right' + (dpRev.xp ? ', +' + dpRev.xp + ' XP' : '') +
        '. The ones you missed come back tomorrow.</p></div><button type="button" class="btn" data-rv-close>Back</button></div>';
      return;
    }
    var q = dpQById[dpRev.ids[dpRev.i]];
    if(!dpRev.opts){
      dpRev.opts = q.type === 'text' ? null : dpShuffle([q.a].concat(q.opts));
      dpRev.answered = false;
    }
    var body = q.type === 'text'
      ? '<div class="rv-typed"><input type="text" id="rvTyped" autocomplete="off" spellcheck="false" placeholder="Type your answer"><button type="button" class="btn" data-rv-check>Check</button></div>'
      : '<div class="rv-opts">' + dpRev.opts.map(function(o, k){ return '<button type="button" class="test-opt" data-rv-opt="' + k + '"><span class="key">' + 'ABCD'[k] + '</span><span>' + dpQText(o) + '</span></button>'; }).join('') + '</div>';
    el.innerHTML = '<div class="rv-top"><span class="stat-sub">Review · ' + (dpRev.i + 1) + ' of ' + dpRev.ids.length + '</span><button type="button" class="linkish" data-rv-close>Stop</button></div>' +
      '<p class="test-q">' + dpQText(q.q) + '</p>' + body + '<div id="rvFeedback"></div>' +
      '<div class="rv-foot"><button type="button" class="btn btn-grad" data-rv-next hidden>' + (dpRev.i === dpRev.ids.length - 1 ? 'Finish' : 'Next') + '</button></div>';
    var inp = document.getElementById('rvTyped');
    if(inp) setTimeout(function(){ try { inp.focus({preventScroll: true}); } catch(e){} }, 30);
  }
  function dpReviewAnswer(ok, chosenIdx){
    if(!dpRev || dpRev.answered) return;
    var id = dpRev.ids[dpRev.i], q = dpQById[id];
    dpRev.answered = true;
    if(ok){
      dpRev.ok++;
      var mastered = dpMistakeHit(id);
      dpRev.xp += dpAwardXp(3, 'Reviewed a mistake', null, true);
      if(mastered) dpRev.xp += dpAwardXp(10, 'Mastered a question you once missed', 'mastered:' + id, true);
    } else dpMistakeMiss(id);
    dpMistakeSave();
    var el = document.getElementById('examReview');
    if(dpRev.opts){
      var right = dpRev.opts.indexOf(q.a);
      el.querySelectorAll('[data-rv-opt]').forEach(function(b, j){ b.disabled = true; if(j === right) b.classList.add('correct'); if(j === chosenIdx && !ok) b.classList.add('wrong'); });
    } else { var inp = document.getElementById('rvTyped'); if(inp){ inp.disabled = true; inp.classList.add(ok ? 'ok' : 'bad'); } var cb = el.querySelector('[data-rv-check]'); if(cb) cb.disabled = true; }
    document.getElementById('rvFeedback').innerHTML = '<div class="test-feedback ' + (ok ? 'ok' : 'bad') + '"><b class="v">' + (ok ? 'Right!' : 'Not quite. The answer is: ' + dpQText(q.a)) + '</b>' + dpQText(q.why || '') +
      (ok ? '' : '<div>' + dpWatchAtHtml(q) + '</div>') + '</div>';
    var nx = el.querySelector('[data-rv-next]'); nx.hidden = false;
    setTimeout(function(){ try { nx.focus({preventScroll: true}); } catch(e){} }, 30);
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('#examReview [data-rv-start], #examReview [data-rv-opt], #examReview [data-rv-check], #examReview [data-rv-next], #examReview [data-rv-close], [data-rv-go]');
    if(!b || b.disabled) return;
    if(b.hasAttribute('data-rv-go')){ e.preventDefault(); goToPage('exam'); setTimeout(function(){ var r = document.getElementById('examReview'); if(r) r.scrollIntoView({block: 'start', behavior: 'smooth'}); }, 80); return; }
    if(b.hasAttribute('data-rv-start')){ var L = dpMistakeLists(); if(!L.due.length) return; dpRev = {ids: L.due.slice(0, 10), i: 0, ok: 0, xp: 0, opts: null}; dpRenderReviewQ(); return; }
    if(b.hasAttribute('data-rv-close')){ var xp = dpRev && !dpRev.toasted && dpRev.xp; dpRev = null; dpRenderReview(); if(xp) dpToast('<span class="xp">+' + xp + ' XP</span><span>Review</span>'); return; }
    if(b.hasAttribute('data-rv-opt')){ var k = parseInt(b.getAttribute('data-rv-opt'), 10), q = dpQById[dpRev.ids[dpRev.i]]; dpReviewAnswer(dpRev.opts[k] === q.a, k); return; }
    if(b.hasAttribute('data-rv-check')){ var inp = document.getElementById('rvTyped'); if(!inp || !inp.value.trim()) return; dpReviewAnswer(gradeTypedAnswer(dpQById[dpRev.ids[dpRev.i]], inp.value), -1); return; }
    if(b.hasAttribute('data-rv-next')){ if(!dpRev.answered) return; dpRev.i++; dpRev.opts = null; dpRev.answered = false; dpRenderReviewQ(); return; }
  });
  document.addEventListener('keydown', function(e){
    if(!dpRev || dpCurrentPage !== 'exam') return;
    if(e.key === 'Enter' && e.target && e.target.id === 'rvTyped'){ e.preventDefault(); var c = document.querySelector('#examReview [data-rv-check]'); if(!dpRev.answered && c) c.click(); else { var n = document.querySelector('#examReview [data-rv-next]'); if(n && !n.hidden) n.click(); } }
  });

  // ----- a reminder on home when something is ready -----
  function dpRenderHomeReview(){
    var el = document.getElementById('homeReview');
    if(!el) return;
    var n = dpMe ? dpMistakeLists().due.length : 0;
    el.hidden = !n;
    el.innerHTML = n ? '<span class="hr-ic">' + DP_ICONS.shuffle + '</span><span class="hr-text"><b>' + n + ' question' + (n === 1 ? '' : 's') + ' to review</b><small>Things you missed before, back for a quick check.</small></span>' +
      '<button type="button" class="btn btn-sm btn-grad" data-rv-go>Review now</button>' : '';
  }
  (function(){
    var f = dpRenderHomeDynamic;
    dpRenderHomeDynamic = function(){ var r = f.apply(this, arguments); dpRenderHomeReview(); return r; };
  })();
