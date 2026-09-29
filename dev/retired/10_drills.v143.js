
  // ---------- Command drills (replaces the old one-off tools sorting game) ----------
  var DRILL_KEY = 'fn-drills-v1';
  var DRILL_TOPICS = ['Linux', 'Git', 'Docker', 'Kubernetes', 'Networking', 'Python'];
  var dpDrillState = dpLoad(DRILL_KEY, {});
  dpDrillState.solved = dpDrillState.solved || {};
  dpDrillState.missed = dpDrillState.missed || {};
  dpDrillState.topic = dpDrillState.topic || 'All';
  dpDrillState.level = dpDrillState.level || 0;
  var dpDrillRound = null;
  var dpDrillCompiled = {};
  function dpDrillSave(){ dpSave(DRILL_KEY, dpDrillState); }
  function dpDrillNorm(s){ return String(s || '').trim().replace(/\s+/g, ' ').replace(/^\$ ?/, '').replace(/^sudo /, ''); }
  function dpDrillMatch(d, input){
    var v = dpDrillNorm(input);
    if(!dpDrillCompiled[d.id]) dpDrillCompiled[d.id] = (d.accept || []).map(function(p){ try { return new RegExp(p); } catch(e){ return null; } }).filter(Boolean);
    return dpDrillCompiled[d.id].some(function(re){ return re.test(v); });
  }
  function dpDrillPool(){
    return (DP.drills || []).filter(function(d){
      return (dpDrillState.topic === 'All' || d.topic === dpDrillState.topic) && (!dpDrillState.level || d.level === dpDrillState.level);
    });
  }
  function dpDrillPick(n){
    var pool = dpDrillPool().map(function(d){
      var w = 1 + (dpDrillState.missed[d.id] || 0) * 2 - Math.min(dpDrillState.solved[d.id] || 0, 3) * 0.25;
      return {d: d, w: Math.max(0.3, w)};
    });
    var out = [];
    while(out.length < n && pool.length){
      var sum = pool.reduce(function(a, x){ return a + x.w; }, 0), r = Math.random() * sum, k = 0;
      for(; k < pool.length; k++){ r -= pool[k].w; if(r <= 0) break; }
      out.push(pool.splice(Math.min(k, pool.length - 1), 1)[0].d);
    }
    return out;
  }
  function dpRenderDrillChips(){
    var tEl = document.getElementById('drillTopics'), lEl = document.getElementById('drillLevels');
    if(!tEl) return;
    tEl.innerHTML = ['All'].concat(DRILL_TOPICS).map(function(tp){
      var n = tp === 'All' ? (DP.drills || []).length : (DP.drills || []).filter(function(d){ return d.topic === tp; }).length;
      return '<button type="button" class="chip' + (dpDrillState.topic === tp ? ' on' : '') + '" data-drill-topic="' + tp + '">' + (tp === 'All' ? '' : catIcon(tp)) + tp + ' <span style="opacity:.6">' + n + '</span></button>';
    }).join('');
    lEl.innerHTML = [0, 1, 2, 3].map(function(lv){
      return '<button type="button" class="chip' + (dpDrillState.level === lv ? ' on' : '') + '" data-drill-level="' + lv + '">' + (lv ? 'Level ' + lv + (lv === 1 ? ' · basics' : lv === 2 ? ' · everyday' : ' · advanced') : 'All levels') + '</button>';
    }).join('');
  }
  function dpRenderMastery(){
    var el = document.getElementById('drillMastery');
    if(!el) return;
    el.innerHTML = DRILL_TOPICS.map(function(tp){
      var all = (DP.drills || []).filter(function(d){ return d.topic === tp; });
      var done = all.filter(function(d){ return dpDrillState.solved[d.id]; }).length;
      var pct = all.length ? Math.round(done / all.length * 100) : 0;
      return '<div class="mastery-item"><div><span style="display:flex;gap:8px;align-items:center">' + catIcon(tp) + tp + '</span><span>' + done + ' / ' + all.length + '</span></div><div class="bar"><i data-w="' + pct + '"></i></div></div>';
    }).join('');
    dpAnimateBars(el);
  }
  function dpDrillIdle(){
    var st = document.getElementById('drillStage');
    if(!st) return;
    var pool = dpDrillPool();
    st.innerHTML = '<div class="drill-body" style="text-align:center;padding:44px 24px">' +
      '<div style="width:64px;height:64px;border-radius:18px;margin:0 auto 14px;background:#0B1020;color:#4ADE80;display:flex;align-items:center;justify-content:center">' + DP_ICONS.terminal.replace('<svg ', '<svg width="30" height="30" ') + '</div>' +
      '<h3 style="font-size:1.4rem;margin:0 0 6px;color:var(--ink)">Ready for a round?</h3>' +
      '<p class="stat-sub" style="margin:0 auto 20px;max-width:34em">10 tasks from ' + pool.length + ' drills (' + dpEsc(dpDrillState.topic === 'All' ? 'all topics' : dpDrillState.topic) + (dpDrillState.level ? ', level ' + dpDrillState.level : '') + '). Type the command, press Enter. Hints are free; answers cost the point.</p>' +
      '<button type="button" class="btn btn-grad btn-lg" id="drillStart"' + (pool.length ? '' : ' disabled') + '>Start round ' + DP_ICONS.arrow + '</button>' +
      (dpDrillState.best ? '<p class="stat-sub" style="margin-top:14px">Best round: ' + dpDrillState.best + ' / 10 · ' + (dpDrillState.rounds || 0) + ' rounds played</p>' : '') +
      '</div>';
    var b = document.getElementById('drillStart');
    if(b) b.addEventListener('click', dpDrillStart);
  }
  function dpDrillStart(){
    var picks = dpDrillPick(10);
    if(!picks.length) return;
    dpDrillRound = {items: picks, i: 0, score: 0, combo: 0, bestCombo: 0, tries: 0, revealed: false, done: false, missed: [], xp: 0, hinted: false};
    dpDrillRender();
  }
  function dpDrillRender(){
    var st = document.getElementById('drillStage');
    var r = dpDrillRound;
    if(!st || !r) return;
    if(r.i >= r.items.length){ dpDrillEnd(); return; }
    var d = r.items[r.i];
    st.innerHTML = '<div class="drill-bar"><span><b>' + (r.i + 1) + '</b> / ' + r.items.length + '</span><div class="bar"><i style="width:' + Math.round(r.i / r.items.length * 100) + '%"></i></div>' +
      '<span>Score <b>' + r.score + '</b></span>' + (r.combo > 1 ? '<span class="combo">' + DP_ICONS.flame + r.combo + ' in a row</span>' : '') + '</div>' +
      '<div class="drill-body"><div class="drill-meta">' + catIcon(d.topic) + '<span>' + d.topic + ' · level ' + d.level + '</span></div>' +
      '<div class="drill-task">' + dpEsc(d.task) + '</div>' +
      '<div class="drill-term" id="drillTerm"><span>$</span><input id="drillInput" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Your command" placeholder="type the command"></div>' +
      '<div class="drill-actions"><button type="button" class="btn btn-primary" id="drillCheck">Check</button><button type="button" class="btn" id="drillHint">Hint</button><button type="button" class="btn btn-ghost" id="drillReveal">Show answer</button><span style="flex:1"></span><button type="button" class="btn btn-grad" id="drillNext" hidden>Next ' + DP_ICONS.arrow + '</button></div>' +
      '<div class="drill-feedback" id="drillFeedback"></div></div>';
    r.tries = 0; r.revealed = false; r.done = false; r.hinted = false;
    var inp = document.getElementById('drillInput');
    setTimeout(function(){ try { inp.focus({preventScroll: true}); } catch(e){} }, 30);
    inp.addEventListener('keydown', function(e){
      if(e.key === 'Enter'){ e.preventDefault(); if(r.done) dpDrillNext(); else dpDrillCheck(); }
    });
    document.getElementById('drillCheck').addEventListener('click', dpDrillCheck);
    document.getElementById('drillHint').addEventListener('click', function(){
      if(r.hinted) return;
      r.hinted = true;
      document.getElementById('drillFeedback').insertAdjacentHTML('afterbegin', '<div class="drill-hint"><b>Hint:</b> ' + dpEsc(d.hint) + '</div>');
      inp.focus();
    });
    document.getElementById('drillReveal').addEventListener('click', function(){ dpDrillFinishItem(false, true); });
    document.getElementById('drillNext').addEventListener('click', dpDrillNext);
  }
  function dpDrillCheck(){
    var r = dpDrillRound; if(!r || r.done) return;
    var d = r.items[r.i];
    var inp = document.getElementById('drillInput');
    if(!inp.value.trim()) return;
    var term = document.getElementById('drillTerm');
    if(dpDrillMatch(d, inp.value)){
      term.classList.remove('bad'); term.classList.add('ok');
      dpDrillFinishItem(true, false);
    } else {
      r.tries++;
      term.classList.remove('bad'); void term.offsetWidth; term.classList.add('bad');
      var fbEl = document.getElementById('drillFeedback');
      var old = fbEl.querySelector('.drill-try'); if(old) old.remove();
      fbEl.insertAdjacentHTML('beforeend', '<div class="drill-try stat-sub" style="margin-top:10px;color:var(--incorrect)">Not quite' + (r.tries >= 2 ? '. Try the hint, or show the answer.' : ', try again.') + '</div>');
      inp.select();
    }
  }
  function dpDrillFinishItem(ok, revealed){
    var r = dpDrillRound; if(!r || r.done) return;
    var d = r.items[r.i];
    r.done = true;
    var inp = document.getElementById('drillInput');
    inp.disabled = true;
    ['drillCheck', 'drillHint', 'drillReveal'].forEach(function(id){ var b = document.getElementById(id); if(b) b.disabled = true; });
    if(ok){
      r.score++; r.combo++; r.bestCombo = Math.max(r.bestCombo, r.combo);
      var first = !dpDrillState.solved[d.id];
      dpDrillState.solved[d.id] = (dpDrillState.solved[d.id] || 0) + 1;
      if(dpDrillState.missed[d.id]) dpDrillState.missed[d.id] = Math.max(0, dpDrillState.missed[d.id] - 1);
      dpStat('drillsCorrect');
      r.xp += dpAwardXp(r.tries === 0 && !r.hinted ? 2 : 1, 'Drill: ' + d.task.slice(0, 48), null, true);
      if(first) r.xp += dpAwardXp(1, 'New drill solved', null, true);
    } else {
      r.combo = 0;
      dpDrillState.missed[d.id] = (dpDrillState.missed[d.id] || 0) + 1;
      r.missed.push(d);
    }
    dpDrillSave();
    document.getElementById('drillFeedback').insertAdjacentHTML('beforeend',
      '<div class="test-feedback ' + (ok ? 'ok' : 'bad') + '"><b class="v">' + (ok ? 'Correct!' : (revealed ? 'Here\'s the answer' : 'Not quite')) + '</b>' +
      (ok && dpDrillNorm(inp.value) !== d.answer ? '<div class="stat-sub">Also common: <code>' + dpEsc(d.answer) + '</code></div>' : '') +
      (!ok ? '<div class="drill-answer">$ ' + dpEsc(d.answer) + '</div>' : '') +
      '<div style="margin-top:8px">' + dpEsc(d.explain) + '</div></div>');
    var nx = document.getElementById('drillNext');
    nx.hidden = false;
    nx.textContent = '';
    nx.insertAdjacentHTML('beforeend', (r.i === r.items.length - 1 ? 'Finish round ' : 'Next ') + DP_ICONS.arrow);
    setTimeout(function(){ try { nx.focus({preventScroll: true}); } catch(e){} }, 30);
  }
  function dpDrillNext(){ var r = dpDrillRound; if(!r || !r.done) return; r.i++; dpDrillRender(); }
  function dpDrillEnd(){
    var r = dpDrillRound;
    var st = document.getElementById('drillStage');
    dpDrillState.rounds = (dpDrillState.rounds || 0) + 1;
    var newBest = r.score > (dpDrillState.best || 0);
    if(newBest) dpDrillState.best = r.score;
    dpDrillSave();
    r.xp += dpAwardXp(10 + (r.score >= 8 ? 10 : 0), 'Finished a drill round (' + r.score + '/' + r.items.length + ')', null, true);
    dpToast('<span class="xp">+' + r.xp + ' XP</span><span>Drill round done</span>');
    var pct = Math.round(r.score / r.items.length * 100);
    st.innerHTML = '<div class="drill-body" style="text-align:center">' +
      '<div class="ring" style="--p:' + pct + '"><b>' + r.score + '/' + r.items.length + '</b></div>' +
      '<h3 style="margin:0 0 4px;color:var(--ink)">' + (pct === 100 ? 'Flawless round!' : pct >= 80 ? 'Great round.' : pct >= 50 ? 'Solid. Keep drilling.' : 'Tough one. The misses will come back more often.') + '</h3>' +
      '<p class="stat-sub">+' + r.xp + ' XP' + (r.bestCombo > 2 ? ' · best streak ' + r.bestCombo + ' in a row' : '') + (newBest ? ' · new best!' : '') + '</p>' +
      (r.missed.length ? '<div style="text-align:left;margin-top:16px">' + r.missed.map(function(d){ return '<div class="test-miss"><div class="q">' + dpEsc(d.task) + '</div><div class="drill-answer">$ ' + dpEsc(d.answer) + '</div><div class="stat-sub" style="margin-top:6px">' + dpEsc(d.explain) + '</div></div>'; }).join('') + '</div>' : '') +
      '<div class="modal-actions" style="justify-content:center;margin-top:20px"><button type="button" class="btn btn-grad btn-lg" id="drillAgain">Play again ' + DP_ICONS.arrow + '</button></div></div>';
    document.getElementById('drillAgain').addEventListener('click', dpDrillStart);
    dpDrillRound = null;
    dpRenderMastery();
  }
  (function(){
    var sec = document.getElementById('tools');
    if(!sec) return;
    sec.addEventListener('click', function(e){
      var t0 = e.target.closest('[data-drill-topic]');
      if(t0){ dpDrillState.topic = t0.getAttribute('data-drill-topic'); dpDrillSave(); dpRenderDrillChips(); dpDrillRound = null; dpDrillIdle(); return; }
      var l0 = e.target.closest('[data-drill-level]');
      if(l0){ dpDrillState.level = parseInt(l0.getAttribute('data-drill-level'), 10); dpDrillSave(); dpRenderDrillChips(); dpDrillRound = null; dpDrillIdle(); }
    });
  })();
  function dpRenderDrills(){
    dpRenderDrillChips();
    if(!dpDrillRound) dpDrillIdle();
    dpRenderMastery();
  }
