
  // ---------- Video tests ("Take a test" under each YouTube video) ----------
  var dpTestsByVideo = {};
  (DP.tests || []).forEach(function(q){ (dpTestsByVideo[q.v] = dpTestsByVideo[q.v] || []).push(q); });
  var TEST_RES_KEY = 'fn-video-tests';
  var TEST_SEEN_KEY = 'fn-video-test-seen';
  // Longer videos get longer tests: 3 questions for a 5-minute clip, up to 14 for a multi-hour course.
  function dpTestLen(vid, poolSize){
    var d = (typeof dpVideoDuration === 'function' && dpVideoDuration(vid)) || 0, m = d / 60, n;
    n = !d ? 5 : m < 10 ? 3 : m < 20 ? 5 : m < 40 ? 7 : m < 70 ? 9 : m < 120 ? 11 : 14;
    return Math.max(1, Math.min(n, poolSize));
  }
  function dpTestResults(){ return dpLoad(TEST_RES_KEY, {}); }
  function dpVideoMeta(vid){
    var v = DP.videos[vid] || {};
    var row = bookmarkRows.filter(function(r){ return youTubeId(r.resource) === vid; })[0];
    return {
      title: (row && row.title) || v.t || 'Video', channel: (row && row.creator) || v.a || '',
      topic: row ? normalizeBookmarkTopic(row.topic) : 'DevOps'
    };
  }
  // Self-contained (no DP_ICONS): exam history renders before this layer initialises.
  function dpWatchAtHtml(q, label){
    var whole = !q.ch || q.ch === 'Whole video';
    var t0 = q.t || 0;
    return '<a class="watch-at" href="' + escapeAttr(dpYtUrl(q.v, t0)) + '" target="_blank" rel="noopener noreferrer">' +
      '<span class="play"><svg viewBox="0 0 24 24" fill="currentColor"><polygon points="7 4 20 12 7 20 7 4"/></svg></span><span>' + (label || (whole ? 'Watch the video' + (t0 ? ' from ' + dpClock(t0) : '') : 'Watch where it\'s explained · ' + dpClock(t0))) +
      '<small>' + (whole ? 'Covered in this video' : dpEsc(q.ch)) + '</small></span></a>';
  }
  function dpQText(s){ return dpEsc(s).replace(/\n/g, '<br>'); }

  var dpTest = null;
  function dpStartTest(vid){
    var pool = dpTestsByVideo[vid];
    if(!pool || !pool.length) return;
    var seen = dpLoad(TEST_SEEN_KEY, {});
    var recent = seen[vid] || [];
    // Fresh questions first: anything not in your last attempt, then the rest.
    var fresh = dpShuffle(pool.filter(function(q){ return recent.indexOf(q.id) < 0; }));
    var stale = dpShuffle(pool.filter(function(q){ return recent.indexOf(q.id) > -1; }));
    var picked = fresh.concat(stale).slice(0, dpTestLen(vid, pool.length));
    picked = picked.map(function(q){
      var o = Object.assign({}, q);
      if(q.type !== 'text'){
        o._opts = dpShuffle([q.a].concat(q.opts));
        o._correct = o._opts.indexOf(q.a);
      }
      return o;
    });
    seen[vid] = picked.map(function(q){ return q.id; });
    dpSave(TEST_SEEN_KEY, seen);
    dpTest = {vid: vid, qs: picked, i: 0, res: [], answered: false};
    dpOpenModal('<div id="testRoot"></div>', {wide: false, onClose: function(){ var v = dpTest && dpTest.vid; dpTest = null; if(v) dpRefreshTestButtons(v); }});
    dpRenderTest();
  }
  // After a test, update just that video's buttons in place (no page re-render).
  function dpRefreshTestButtons(vid){
    var tr = dpTestResults()[vid];
    if(!tr) return;
    document.querySelectorAll('[data-test-video="' + vid + '"]').forEach(function(b){
      if(b.closest('#homeLast')) return;
      var passed = dpTestPassed(tr);
      b.classList.toggle('is-passed', passed);
      var label = b.querySelector('span') || b;
      var txt = 'Retake · best ' + tr.best + '/' + (tr.of || 5);
      if(label === b) b.innerHTML = DP_ICONS.test + txt; else label.textContent = txt;
    });
  }
  function dpRenderTest(){
    var root = document.getElementById('testRoot');
    if(!root || !dpTest) return;
    var meta = dpVideoMeta(dpTest.vid);
    var head = '<div class="test-head">' + catIcon(meta.topic, 'md') + '<div><b id="appModalTitle">' + dpEsc(meta.title) + '</b><small>' + dpEsc(meta.channel) + ' · Video test</small></div></div>';
    var prog = '<div class="test-progress">' + dpTest.qs.map(function(q, k){
      var r = dpTest.res[k];
      return '<i class="' + (r ? (r.ok ? 'ok' : 'bad') : (k === dpTest.i ? 'cur' : '')) + '"></i>';
    }).join('') + '</div>';
    if(dpTest.i >= dpTest.qs.length){ root.innerHTML = head + prog + dpTestResultHtml(); dpWireResult(); return; }
    var q = dpTest.qs[dpTest.i];
    var body;
    if(q.type === 'text'){
      body = '<div class="test-typed"><input id="testTyped" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Type your answer" aria-label="Your answer"><button type="button" class="btn btn-primary" id="testCheck">Check</button></div>';
    } else {
      body = '<div class="test-opts">' + q._opts.map(function(o, k){
        return '<button type="button" class="test-opt" data-k="' + k + '"><span class="key">' + 'ABCD'[k] + '</span><span>' + dpQText(o) + '</span></button>';
      }).join('') + '</div>';
    }
    root.innerHTML = head + prog +
      '<div class="stat-sub" style="margin-bottom:6px">Question ' + (dpTest.i + 1) + ' of ' + dpTest.qs.length + '</div>' +
      '<p class="test-q">' + dpQText(q.q) + '</p>' + body + '<div id="testFeedback"></div>' +
      '<div class="test-foot"><span class="stat-sub">' + (q.type === 'text' ? 'Press Enter to check' : 'Press 1-4 or A-D') + '</span><button type="button" class="btn btn-grad" id="testNext" hidden>' + (dpTest.i === dpTest.qs.length - 1 ? 'See results' : 'Next question') + ' ' + DP_ICONS.arrow + '</button></div>';
    dpTest.answered = false;
    if(q.type === 'text'){
      var inp = document.getElementById('testTyped');
      setTimeout(function(){ inp.focus(); }, 30);
      var check = function(){
        if(dpTest.answered || !inp.value.trim()) return;
        var ok = gradeTypedAnswer(q, inp.value);
        inp.classList.add(ok ? 'ok' : 'bad');
        inp.disabled = true;
        document.getElementById('testCheck').disabled = true;
        dpAnswer(ok, inp.value);
      };
      document.getElementById('testCheck').addEventListener('click', check);
      inp.addEventListener('keydown', function(e){ if(e.key === 'Enter'){ e.preventDefault(); if(dpTest.answered) dpNextQ(); else check(); } });
    } else {
      root.querySelectorAll('.test-opt').forEach(function(b){
        b.addEventListener('click', function(){ dpPick(parseInt(b.getAttribute('data-k'), 10)); });
      });
    }
    document.getElementById('testNext').addEventListener('click', dpNextQ);
  }
  function dpPick(k){
    if(!dpTest || dpTest.answered) return;
    var q = dpTest.qs[dpTest.i];
    var ok = k === q._correct;
    document.querySelectorAll('#testRoot .test-opt').forEach(function(b, j){
      b.disabled = true;
      if(j === q._correct) b.classList.add('correct');
      if(j === k && !ok) b.classList.add('wrong');
    });
    dpAnswer(ok, q._opts[k]);
  }
  function dpAnswer(ok, chosen){
    var q = dpTest.qs[dpTest.i];
    dpTest.answered = true;
    dpTest.res[dpTest.i] = {ok: ok, chosen: chosen};
    var fb = document.getElementById('testFeedback');
    fb.innerHTML = '<div class="test-feedback ' + (ok ? 'ok' : 'bad') + '"><b class="v">' + (ok ? 'Correct!' : 'Not quite. The answer is: ' + dpQText(q.a)) + '</b>' + dpQText(q.why) +
      (ok ? '' : '<div>' + dpWatchAtHtml(q) + '</div>') + '</div>';
    var next = document.getElementById('testNext');
    next.hidden = false;
    setTimeout(function(){ try { next.focus({preventScroll: true}); } catch(e){} }, 30);
    var bars = document.querySelectorAll('#testRoot .test-progress i');
    if(bars[dpTest.i]){ bars[dpTest.i].className = ok ? 'ok' : 'bad'; }
  }
  function dpNextQ(){
    if(!dpTest || !dpTest.answered) return;
    dpTest.i++;
    if(dpTest.i >= dpTest.qs.length) dpFinishTest();
    dpRenderTest();
  }
  document.addEventListener('keydown', function(e){
    if(!dpTest || !document.getElementById('testRoot') || dpTest.i >= dpTest.qs.length) return;
    var q = dpTest.qs[dpTest.i];
    if(q.type === 'text') return;
    if(e.target && /INPUT|TEXTAREA/.test(e.target.tagName)) return;
    var map = {'1': 0, '2': 1, '3': 2, '4': 3, 'a': 0, 'b': 1, 'c': 2, 'd': 3};
    var k = map[String(e.key).toLowerCase()];
    if(k !== undefined && !dpTest.answered && k < q._opts.length){ e.preventDefault(); dpPick(k); }
    else if(e.key === 'Enter' && dpTest.answered && document.activeElement && document.activeElement.id !== 'testNext'){ e.preventDefault(); dpNextQ(); }
  });
  function dpFinishTest(){
    var correct = dpTest.res.filter(function(r){ return r && r.ok; }).length;
    var of = dpTest.qs.length;
    var all = dpTestResults();
    var prev = all[dpTest.vid] || {best: 0, of: of, attempts: 0};
    all[dpTest.vid] = {best: Math.max(prev.best, correct), of: of, attempts: (prev.attempts || 0) + 1, last: Date.now(), lastScore: correct};
    dpSave(TEST_RES_KEY, all);
    dpStat('testsTaken');
    if(correct === of) dpStat('perfectTests');
    var meta = dpVideoMeta(dpTest.vid);
    var xp = 0;
    xp += dpAwardXp(correct * 2, 'Test: ' + correct + '/' + of + ' on ' + meta.title, null, true);
    if(correct >= Math.ceil(of * 0.8)) xp += dpAwardXp(20, 'Passed the test for ' + meta.title, 'testpass:' + dpTest.vid, true);
    dpTest.xp = xp;
    if(xp) dpToast('<span class="xp">+' + xp + ' XP</span><span>Video test finished</span>');
  }
  function dpTestResultHtml(){
    var correct = dpTest.res.filter(function(r){ return r && r.ok; }).length;
    var of = dpTest.qs.length;
    var pct = Math.round(correct / of * 100);
    var msg = pct === 100 ? 'Perfect score. You clearly got this one.' : pct >= 80 ? 'Passed! Nice work.' : pct >= 50 ? 'Getting there. Rewatch the parts below and try again.' : 'Worth another watch. The links below jump to each topic.';
    var misses = dpTest.qs.map(function(q, k){ return {q: q, r: dpTest.res[k]}; }).filter(function(x){ return !x.r.ok; });
    return '<div class="test-result"><div class="ring" style="--p:' + pct + '"><b>' + correct + '/' + of + '</b></div>' +
      '<h3 style="margin:0 0 4px">' + msg + '</h3><p class="modal-sub">' + (dpTest.xp ? '+' + dpTest.xp + ' XP earned' : 'No XP this time') + ' · Best on this video: ' + (dpTestResults()[dpTest.vid] || {}).best + '/' + of + '</p></div>' +
      misses.map(function(x){
        return '<div class="test-miss"><div class="q">' + dpQText(x.q.q) + '</div><div>Your answer: <span style="color:var(--incorrect)">' + dpQText(x.r.chosen) + '</span></div><div>Correct: <b style="color:var(--correct)">' + dpQText(x.q.a) + '</b></div><div class="stat-sub" style="margin-top:4px">' + dpQText(x.q.why) + '</div>' + dpWatchAtHtml(x.q) + '</div>';
      }).join('') +
      '<div class="modal-actions" style="margin-top:18px"><button type="button" class="btn" id="testClose">Close</button><button type="button" class="btn btn-grad" id="testRetake">Retake with new questions</button></div>';
  }
  function dpWireResult(){
    var c = document.getElementById('testClose'); if(c) c.addEventListener('click', dpCloseModal);
    var r = document.getElementById('testRetake'); if(r) r.addEventListener('click', function(){ var v = dpTest.vid; dpStartTest(v); });
  }
