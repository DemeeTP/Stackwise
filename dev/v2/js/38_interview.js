
  // ---------- Interview prep (/interview) ----------
  // Questions from dev/learn/interview.py (DP.interview). Answers stay hidden until asked for, so people try
  // their own first. "I could answer this" marks are kept in fn-interview-v1 (synced, newer mark wins).
  var DP_IV_KEY = 'fn-interview-v1';
  var DP_IV_TOPICS = ['Linux', 'Python', 'Networking', 'Git', 'Docker', 'Kubernetes', 'Cloud', 'DevOps'];
  var dpIv = {topic: 'All', level: 'All', open: {}};
  var dpIvMarks = dpLoad(DP_IV_KEY, {});
  if(!dpIvMarks || typeof dpIvMarks !== 'object' || Array.isArray(dpIvMarks)) dpIvMarks = {};
  function dpIvGot(id){ return !!(dpIvMarks[id] && dpIvMarks[id].got); }
  // "linux/shell-scripting" -> ['Linux', 7], for the "Go deeper" link
  function dpIvChapter(docId){
    var ids = window.DP_CH_IDS || {};
    for(var k in ids){ if(ids[k] === docId){ var p = k.split(':'); return [p[0], parseInt(p[1], 10)]; } }
    return null;
  }
  function dpRenderInterview(){
    var list = document.getElementById('ivList');
    if(!list) return;
    var all = DP.interview || [];
    var got = all.filter(function(q){ return dpIvGot(q.id); }).length;
    var prog = document.getElementById('ivProgress');
    if(prog) prog.innerHTML = '<b>' + got + '</b><span>of ' + all.length + ' ready</span><i class="iv-ring" style="--p:' + (all.length ? Math.round(got / all.length * 100) : 0) + '"></i>';
    var count = function(tp){ return all.filter(function(q){ return tp === 'All' || q.topic === tp; }).length; };
    document.getElementById('ivTopics').innerHTML = ['All'].concat(DP_IV_TOPICS).map(function(tp){
      return '<button type="button" data-iv-topic="' + tp + '"' + (dpIv.topic === tp ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + tp + ' <i>' + count(tp) + '</i></button>';
    }).join('');
    document.getElementById('ivLevels').innerHTML = ['All', 'Junior', 'Mid'].map(function(lv){
      return '<button type="button" data-iv-level="' + lv + '"' + (dpIv.level === lv ? ' class="on" aria-pressed="true"' : ' aria-pressed="false"') + '>' + (lv === 'All' ? 'Any level' : lv) + '</button>';
    }).join('');
    var shown = all.filter(function(q){ return (dpIv.topic === 'All' || q.topic === dpIv.topic) && (dpIv.level === 'All' || q.level === dpIv.level); });
    if(!shown.length){ list.innerHTML = '<li class="iv-empty">No questions match.</li>'; return; }
    list.innerHTML = shown.map(function(q){
      var open = !!dpIv.open[q.id], ch = dpIvChapter(q.doc), done = dpIvGot(q.id);
      var chTitle = ch && currentLearn()[ch[0]] ? currentLearn()[ch[0]].chapters[ch[1]].title : '';
      return '<li class="iv-q' + (open ? ' open' : '') + (done ? ' got' : '') + '" data-iv-id="' + q.id + '">' +
        '<div class="iv-q-top"><span class="iv-tag">' + q.topic + '</span><span class="iv-lv lv-' + q.level.toLowerCase() + '">' + q.level + '</span>' + (done ? '<span class="iv-ready">' + DP_ICONS.check + 'Ready</span>' : '') + '</div>' +
        '<p class="iv-question">' + q.q + '</p>' +
        '<button type="button" class="btn btn-sm iv-toggle" data-iv-open="' + q.id + '" aria-expanded="' + open + '">' + (open ? 'Hide answer' : 'Show answer') + '</button>' +
        (open ? '<div class="iv-answer">' + q.a +
          '<div class="iv-answer-foot">' +
            (ch ? '<button type="button" class="linkish" data-docs-topic="' + ch[0] + '" data-docs-ch="' + ch[1] + '">Go deeper: ' + dpEsc(chTitle) + '</button>' : '<span></span>') +
            '<button type="button" class="btn btn-sm' + (done ? '' : ' btn-grad') + '" data-iv-got="' + q.id + '" aria-pressed="' + done + '">' + (done ? DP_ICONS.check + 'I could answer this' : 'I could answer this') + '</button>' +
          '</div></div>' : '') +
      '</li>';
    }).join('');
  }
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('#interview [data-iv-topic], #interview [data-iv-level], #interview [data-iv-open], #interview [data-iv-got]');
    if(!b) return;
    var v;
    if((v = b.getAttribute('data-iv-topic'))){ if(dpIv.topic === v) return; dpIv.topic = v; dpRenderInterview(); return; }
    if((v = b.getAttribute('data-iv-level'))){ if(dpIv.level === v) return; dpIv.level = v; dpRenderInterview(); return; }
    if((v = b.getAttribute('data-iv-open'))){ dpIv.open[v] = !dpIv.open[v]; dpRenderInterview(); return; }
    if((v = b.getAttribute('data-iv-got'))){
      var now = !dpIvGot(v);
      dpIvMarks[v] = {got: now, u: Date.now()};
      dpSave(DP_IV_KEY, dpIvMarks);
      if(now) dpAwardXp(2, 'Interview question ready', 'iv:' + v, true);
      dpRenderInterview();
    }
  });
