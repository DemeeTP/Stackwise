  // ---------- Linux path (/linux) v184 ----------
  // A roadmap of 10 stages, a searchable command reference (every command a full lesson), combinations,
  // troubleshooting scenarios and comparisons. The page carries only a small index (DP.linux, for search and
  // the reference grid); the lessons are /assets/linux.<hash>.json (window.DP_LX_URL), loaded when someone opens
  // the path and cached like the Docs. Built from dev/learn/lx_*.py; the HTML in it is made and escaped there.
  // Progress (practice tasks, exercises, checklist) is fn-linux-v1: {itemId: {d: done, u: time}}, synced with
  // "newest wins" per item (early_sync.js), +2 XP once per item and +20 for a stage's whole checklist.
  var DP_LX_KEY = 'fn-linux-v1';
  var DP_LX_VIEWS = {road: 'Roadmap', cmds: 'Commands', combos: 'Combinations', scen: 'Scenarios', compare: 'Compare'};
  var DP_LX_SEG = {road: '', stage: 'stage', cmds: 'commands', cmd: 'commands', combos: 'combos', combo: 'combos', scen: 'scenarios', scenario: 'scenarios', compare: 'compare'};
  var dpLx = {view: 'road', id: null, q: '', f: {level: '', cat: '', use: '', stage: '', memo: false, daily: false}, open: {}};
  var dpLxData = window.__LX_DATA || null, dpLxTries = 0, dpLxBusy = false, dpLxFailed = false;
  var dpLxDone = dpLoad(DP_LX_KEY, {});
  if(!dpLxDone || typeof dpLxDone !== 'object' || Array.isArray(dpLxDone)) dpLxDone = {};

  function dpLxIdx(){ return DP.linux || {stages: [], cmds: [], combos: [], scenarios: [], compare: [], cats: {}, uses: {}, levels: {}}; }
  function dpLxGot(id){ return !!(dpLxDone[id] && dpLxDone[id].d); }
  function dpLxLoad(){
    if(dpLxData || dpLxBusy || !window.DP_LX_URL) return;
    dpLxBusy = true; dpLxTries++;
    fetch(window.DP_LX_URL, {credentials: 'same-origin'}).then(function(r){
      if(!r.ok) throw new Error('linux ' + r.status);
      return r.json();
    }).then(function(d){
      dpLxData = d; dpLxBusy = false; dpLxFailed = false;
      if(dpCurrentPage === 'linux') dpRenderLinux();
    }).catch(function(){
      dpLxBusy = false;
      if(dpLxTries < 4) setTimeout(dpLxLoad, 1500 * dpLxTries);
      else { dpLxFailed = true; if(dpCurrentPage === 'linux') dpRenderLinux(); }
    });
  }
  function dpLxFind(list, id, key){ for(var i = 0; i < (list || []).length; i++){ if(list[i][key || 'id'] === id) return list[i]; } return null; }
  function dpLxCmd(id){ return dpLxData && dpLxFind(dpLxData.cmds, id); }
  function dpLxStage(n){ return dpLxData && dpLxFind(dpLxData.stages, n, 'n'); }

  // ----- progress -----
  function dpLxStageItems(st){
    var ids = [];
    st.order.forEach(function(o){ var k = o.charAt(0); if(k === 'c' || k === 'k' || k === 's') ids.push(o); });
    st.exercises.forEach(function(x, i){ ids.push('ex:' + st.n + ':' + i); });
    ids.push('mp:' + st.n, 'tc:' + st.n, 'ft:' + st.n);
    st.checklist.forEach(function(x, i){ ids.push('ck:' + st.n + ':' + i); });
    return ids;
  }
  function dpLxCount(ids){ return ids.filter(dpLxGot).length; }
  function dpLxAllItems(){
    var seen = {}, out = [];
    (dpLxData ? dpLxData.stages : []).forEach(function(st){ dpLxStageItems(st).forEach(function(id){ if(!seen[id]){ seen[id] = 1; out.push(id); } }); });
    return out;
  }
  function dpLxToggle(id){
    var now = !dpLxGot(id);
    dpLxDone[id] = {d: now, u: Date.now()};
    dpSave(DP_LX_KEY, dpLxDone);
    if(now) dpAwardXp(2, 'Linux path: practice done', 'lx:' + id, true);
    var m = /^ck:(\d+):/.exec(id);
    if(now && m){
      var st = dpLxStage(parseInt(m[1], 10));
      if(st && st.checklist.every(function(x, i){ return dpLxGot('ck:' + st.n + ':' + i); })){
        var xp = dpAwardXp(20, 'Linux path: stage ' + st.n + ' complete', 'lx-stage:' + st.n, true);
        if(xp) dpToast('<span class="xp">+' + xp + ' XP</span><span>Stage ' + st.n + ' done</span>');
      }
    }
  }

  // ----- URLs: /linux, /linux/stage/3, /linux/commands, /linux/commands/grep, /linux/combos/<id>, /linux/scenarios/<id>, /linux/compare -----
  function dpLxPath(){
    var v = dpLx.view, seg = DP_LX_SEG[v];
    if(v === 'road') return '/linux';
    if(v === 'stage') return '/linux/stage/' + dpLx.id;
    if((v === 'cmd' || v === 'combo' || v === 'scenario') && dpLx.id) return '/linux/' + seg + '/' + dpLx.id;
    return '/linux/' + seg;
  }
  function dpLxApply(parts){
    var a = String(parts[0] || '').toLowerCase(), b = parts[1] ? String(parts[1]).toLowerCase() : null, ix = dpLxIdx();
    var has = function(list, id){ return list.some(function(x){ return String(x[0]) === id; }); };
    dpLx.id = null;
    if(a === 'stage' && b && has(ix.stages, b)){ dpLx.view = 'stage'; dpLx.id = parseInt(b, 10); }
    else if(a === 'commands'){ if(b && has(ix.cmds, b)){ dpLx.view = 'cmd'; dpLx.id = b; } else dpLx.view = 'cmds'; }
    else if(a === 'combos'){ if(b && has(ix.combos, b)){ dpLx.view = 'combo'; dpLx.id = b; } else dpLx.view = 'combos'; }
    else if(a === 'scenarios'){ if(b && has(ix.scenarios, b)){ dpLx.view = 'scenario'; dpLx.id = b; } else dpLx.view = 'scen'; }
    else if(a === 'compare') dpLx.view = 'compare';
    else dpLx.view = 'road';
  }
  function dpLxGo(view, id){
    if(dpLx.view === view && dpLx.id === (id === undefined ? null : id)) return;
    dpLx.view = view; dpLx.id = id === undefined ? null : id;
    dpRenderLinux();
    dpRouteChanged();
    window.scrollTo(0, 0);
  }
  // "cmd:grep" -> "/linux/commands/grep" (for sign-up redirects and new tabs)
  function dpLxHref(v){
    var p = String(v).split(':'), seg = {cmd: 'commands', combo: 'combos', scenario: 'scenarios', stage: 'stage'}[p[0]];
    if(p[0] === 'compare') return '/linux/compare';
    if(p[0] === 'road') return '/linux';
    return seg ? '/linux/' + seg + (p[1] ? '/' + p[1] : '') : '/linux/' + (DP_LX_SEG[p[0]] || '');
  }
  // A link to another page of the site by its URL (challenges, cheat sheets, certificates...).
  function dpLxOpenPath(p){ if(dpApplyPath(p)){ dpRouteChanged(); window.scrollTo(0, 0); } }

  // ----- small pieces -----
  var DP_LX_DANGER = ['Read-only', 'Changes things', 'Destructive'];
  function dpLxLevel(lv){ return '<span class="lx-lv lv-' + lv + '">' + dpEsc((dpLxIdx().levels || {})[lv] || lv) + '</span>'; }
  function dpLxBadges(c){
    var memo = c.memo === 'memorize' ? '<span class="lx-tag memo">Memorize</span>' : '<span class="lx-tag">Look up</span>';
    var freq = c.freq === 'daily' ? '<span class="lx-tag daily">Daily</span>' : c.freq === 'weekly' ? '<span class="lx-tag">Regularly</span>' : '<span class="lx-tag">Now and then</span>';
    return dpLxLevel(c.level) + memo + freq + (c.danger ? '<span class="lx-tag danger d' + c.danger + '">' + DP_LX_DANGER[c.danger] + '</span>' : '');
  }
  function dpLxCode(cmd, out, lab, note){
    var h = '<div class="lx-code"><div class="lx-code-bar"><span>Command</span><button type="button" class="lx-copy" data-lx-copy aria-label="Copy command">' + DP_ICONS.copy + '<span>Copy</span></button></div><pre class="lx-mono"><code>' + cmd + '</code></pre></div>';
    if(out) h += '<div class="lx-out' + (lab ? ' lab' : '') + '"><div class="lx-code-bar"><span>' + (lab ? DP_ICONS.check + 'Exact output in the practice lab' : 'Example output (illustrative: yours will differ)') + '</span></div><pre class="lx-mono"><code>' + out + '</code></pre></div>';
    if(note) h += '<div class="lx-note">' + note + '</div>';
    return h;
  }
  function dpLxDoneBtn(id, label){
    var on = dpLxGot(id);
    return '<button type="button" class="btn btn-sm lx-done' + (on ? ' on' : ' btn-grad') + '" data-lx-done="' + id + '" aria-pressed="' + on + '">' + (on ? DP_ICONS.check : '') + dpEsc(on ? 'Done' : (label || 'Mark as done')) + '</button>';
  }
  function dpLxCmdLink(id){ return '<a class="lx-chip lx-mono" href="/linux/commands/' + id + '" data-lx-open="cmd:' + id + '">' + id + '</a>'; }
  // "linux/shell-scripting" -> a button that opens that Docs chapter
  function dpLxDoc(docId){
    var ids = window.DP_CH_IDS || {}, L = currentLearn();
    for(var k in ids){
      if(ids[k] !== docId) continue;
      var p = k.split(':'), tp = p[0], n = parseInt(p[1], 10), ch = L[tp] && L[tp].chapters[n];
      return '<button type="button" class="lx-doc" data-docs-topic="' + tp + '" data-docs-ch="' + n + '">' + DP_ICONS.book + '<span><b>' + dpEsc(ch ? ch.title : docId) + '</b><i>' + tp + ' Docs, chapter ' + (n + 1) + '</i></span></button>';
    }
    return '';
  }
  function dpLxSec(title, body, cls){ return body ? '<section class="lx-sec' + (cls ? ' ' + cls : '') + '"><h2>' + title + '</h2>' + body + '</section>' : ''; }
  function dpLxList(items){ return items && items.length ? '<ul class="lx-ul">' + items.map(function(x){ return '<li>' + x + '</li>'; }).join('') + '</ul>' : ''; }
  function dpLxPairs(rows, a, b){
    return '<div class="lx-pairs" role="table"><div class="lx-pair head" role="row"><span role="columnheader">' + a + '</span><span role="columnheader">' + b + '</span></div>' +
      rows.map(function(r){ return '<div class="lx-pair" role="row"><span role="cell">' + r[0] + '</span><span role="cell">' + r[1] + '</span></div>'; }).join('') + '</div>';
  }
  function dpLxCrumbs(parts){
    return '<nav class="lx-crumbs" aria-label="Breadcrumb">' + parts.map(function(p, i){
      return i < parts.length - 1 ? '<button type="button" class="linkish" data-lx-open="' + p[1] + '">' + p[0] + '</button><span aria-hidden="true">/</span>' : '<span aria-current="page">' + p[0] + '</span>';
    }).join('') + '</nav>';
  }

  // ----- views -----
  function dpLxRoad(){
    var d = dpLxData, ix = dpLxIdx();
    var lab = '<div class="lx-lab"><div><h2>' + DP_ICONS.terminal + 'Set up the practice lab first</h2><p>One folder of fake logs, configs, scripts and a tiny project, so you can try every command without risking your system. No sudo, nothing installed, nothing outside the folder. Read the script before you run it (that\'s lesson one).</p></div>' +
      dpLxCode('curl -fsSL https://study.demee.cc/linux-lab/setup.sh -o setup.sh\nless setup.sh\nbash setup.sh &amp;&amp; cd ~/linux-lab', '', false, '<p>Works on Linux, WSL2 on Windows, or a Linux VM. Examples marked <b>exact output</b> print exactly that in the lab; the others show typical output from a real server.</p>') + '</div>';
    var legend = '<div class="lx-legend"><div><b>How lessons are labelled</b><p>' + dpLxLevel('beginner') + ' learn and practise now. ' + dpLxLevel('intermediate') + ' after the basics. ' + dpLxLevel('advanced') + ' for complex systems and troubleshooting. ' + dpLxLevel('situational') + ' when a task needs it.</p>' +
      '<p><span class="lx-tag memo">Memorize</span> know it by heart. <span class="lx-tag">Look up</span> understand it, look up details when needed. <span class="lx-tag daily">Daily</span> used in everyday work. <span class="lx-tag danger d2">Destructive</span> read the warning first.</p></div></div>';
    var stages = d.stages.map(function(st){
      var ids = dpLxStageItems(st), done = dpLxCount(ids), pct = Math.round(done / ids.length * 100);
      var nc = st.order.filter(function(o){ return o.charAt(0) === 'c'; }).length;
      return '<li class="lx-stage-card' + (pct === 100 ? ' complete' : '') + '"><a href="/linux/stage/' + st.n + '" data-lx-open="stage:' + st.n + '">' +
        '<span class="lx-stage-n" aria-hidden="true">' + st.n + '</span><span class="lx-stage-main"><span class="lx-stage-top"><b><span class="sr-only">Stage ' + st.n + ': </span>' + st.title + '</b>' + dpLxLevel(st.level) + '</span><span class="lx-stage-sum">' + st.summary.replace(/<\/?p>/g, '') + '</span>' +
        '<span class="lx-stage-meta">' + nc + ' commands · ' + st.lessons.length + ' concept lessons · ' + st.exercises.length + ' exercises, a mini-project and a final task</span>' +
        '<span class="lx-bar" aria-hidden="true"><i style="width:' + pct + '%"></i></span><span class="lx-stage-pct">' + (done ? done + ' of ' + ids.length + ' done' : 'Not started') + '</span></span></a></li>';
    }).join('');
    var nums = '<div class="lx-stats"><span><b>' + ix.cmds.length + '</b> commands, each a full lesson</span><span><b>' + ix.combos.length + '</b> combinations</span><span><b>' + ix.scenarios.length + '</b> troubleshooting scenarios</span><span><b>' + ix.compare.length + '</b> comparisons</span></div>';
    return nums + lab + '<h2 class="lx-h2">The roadmap</h2><ol class="lx-stages">' + stages + '</ol>' + legend;
  }

  function dpLxStageView(n){
    var st = dpLxStage(n);
    if(!st) return '<p class="lx-empty">That stage doesn\'t exist.</p>';
    var d = dpLxData, ids = dpLxStageItems(st), done = dpLxCount(ids);
    var order = st.order.map(function(o, i){
      var k = o.charAt(0), ref = o.slice(2), row = '';
      if(k === 'l'){
        var les = st.lessons[parseInt(ref, 10)], key = 'l' + st.n + ':' + ref, open = !!dpLx.open[key];
        row = '<div class="lx-step lesson' + (open ? ' open' : '') + '"><button type="button" class="lx-step-btn" data-lx-toggle="' + key + '" aria-expanded="' + open + '"><span class="lx-step-kind">Concept</span><b>' + les[0] + '</b><span class="lx-step-go">' + (open ? 'Hide' : 'Read') + '</span></button>' +
          (open ? '<div class="lx-step-body lx-prose">' + les[1] + '</div>' : '') + '</div>';
      } else if(k === 'c'){
        var c = dpLxCmd(ref);
        row = '<a class="lx-step cmd" href="/linux/commands/' + ref + '" data-lx-open="cmd:' + ref + '"><span class="lx-step-kind">Command</span><b class="lx-mono">' + ref + '</b><span class="lx-step-one">' + dpEsc(c ? c.one : '') + '</span>' + (c ? dpLxLevel(c.level) : '') + (dpLxGot(o) ? '<span class="lx-tick" aria-label="practised">' + DP_ICONS.check + '</span>' : '') + '</a>';
      } else if(k === 'k'){
        var kb = dpLxFind(d.combos, ref);
        row = '<a class="lx-step combo" href="/linux/combos/' + ref + '" data-lx-open="combo:' + ref + '"><span class="lx-step-kind">Combination</span><b>' + (kb ? kb.title : ref) + '</b>' + (dpLxGot(o) ? '<span class="lx-tick" aria-label="done">' + DP_ICONS.check + '</span>' : '') + '</a>';
      } else if(k === 's'){
        var sc = dpLxFind(d.scenarios, ref);
        row = '<a class="lx-step scen" href="/linux/scenarios/' + ref + '" data-lx-open="scenario:' + ref + '"><span class="lx-step-kind">Scenario</span><b>' + (sc ? sc.title : ref) + '</b>' + (dpLxGot(o) ? '<span class="lx-tick" aria-label="done">' + DP_ICONS.check + '</span>' : '') + '</a>';
      }
      return '<li><span class="lx-step-num" aria-hidden="true">' + (i + 1) + '</span>' + row + '</li>';
    }).join('');
    var guided = st.guided.map(function(g){ return '<div class="lx-guided"><h3>' + g[0] + '</h3>' + dpLxCode(g[1], g[2], g[4], g[3]) + '</div>'; }).join('');
    var ex = '<ol class="lx-tasks">' + st.exercises.map(function(x, i){ var id = 'ex:' + st.n + ':' + i; return '<li class="' + (dpLxGot(id) ? 'got' : '') + '"><div class="lx-prose">' + x + '</div>' + dpLxDoneBtn(id) + '</li>'; }).join('') + '</ol>';
    var tkey = 'tc' + st.n, tOpen = !!dpLx.open[tkey];
    var trouble = '<div class="lx-card"><h3>' + st.trouble[0] + '</h3><div class="lx-prose">' + st.trouble[1] + '</div>' +
      '<button type="button" class="btn btn-sm" data-lx-toggle="' + tkey + '" aria-expanded="' + tOpen + '">' + (tOpen ? 'Hide the answer' : 'Show the answer') + '</button>' +
      (tOpen ? '<div class="lx-answer lx-prose">' + st.trouble[2] + '</div>' : '') + '<div class="lx-card-foot">' + dpLxDoneBtn('tc:' + st.n, 'I solved it') + '</div></div>';
    var check = '<ul class="lx-check">' + st.checklist.map(function(x, i){
      var id = 'ck:' + st.n + ':' + i, on = dpLxGot(id);
      return '<li><button type="button" class="lx-check-btn' + (on ? ' on' : '') + '" data-lx-done="' + id + '" role="checkbox" aria-checked="' + on + '"><span class="lx-box">' + (on ? DP_ICONS.check : '') + '</span><span>' + x + '</span></button></li>';
    }).join('') + '</ul>';
    var links = (st.docs || []).map(dpLxDoc).join('') +
      (st.missions || []).map(function(m){ return '<a class="lx-doc" href="/challenges/linux/' + m + '" data-lx-path="/challenges/linux/' + m + '">' + DP_ICONS.terminal + '<span><b>Challenge: ' + dpEsc(m.replace(/-/g, ' ')) + '</b><i>Hands-on mission in the browser terminal</i></span></a>'; }).join('') +
      (st.links || []).map(function(l){ return '<a class="lx-doc" href="' + l[1] + '" data-lx-path="' + l[1] + '">' + DP_ICONS.link + '<span><b>' + l[0] + '</b><i>' + dpEsc(l[1]) + '</i></span></a>'; }).join('');
    var next = dpLxStage(n + 1), prev = dpLxStage(n - 1);
    return dpLxCrumbs([['Roadmap', 'road'], ['Stage ' + st.n]]) +
      '<header class="lx-head"><span class="lx-eyebrow">Stage ' + st.n + ' of ' + d.stages.length + '</span><h1>' + st.title + '</h1><div class="lx-badges">' + dpLxLevel(st.level) + '<span class="lx-tag">' + done + ' of ' + ids.length + ' done</span></div>' + st.summary + '</header>' +
      dpLxSec('Learning objectives', '<ul class="lx-ul">' + st.objectives.map(function(o){ return '<li>' + o + '</li>'; }).join('') + '</ul>') +
      dpLxSec('Where to practise', '<div class="lx-prose">' + st.env + '</div>') +
      dpLxSec('Lessons, in order', '<ol class="lx-order">' + order + '</ol>') +
      dpLxSec('Guided examples', guided) +
      dpLxSec('Exercises', ex) +
      dpLxSec('Mini-project', '<div class="lx-card"><h3>' + st.mini[0] + '</h3><div class="lx-prose">' + st.mini[1] + '</div><div class="lx-card-foot">' + dpLxDoneBtn('mp:' + st.n) + '</div></div>') +
      dpLxSec('Troubleshooting challenge', trouble) +
      dpLxSec('Final task', '<div class="lx-card final"><h3>' + st.final[0] + '</h3><div class="lx-prose">' + st.final[1] + '</div><div class="lx-card-foot">' + dpLxDoneBtn('ft:' + st.n) + '</div></div>') +
      dpLxSec('Ready to move on?', '<p class="lx-muted">Tick each one you can honestly do. All ticked completes the stage.</p>' + check) +
      dpLxSec('Go deeper on the site', links ? '<div class="lx-docs">' + links + '</div>' : '') +
      '<div class="lx-pager">' + (prev ? '<button type="button" class="btn" data-lx-open="stage:' + prev.n + '">Stage ' + prev.n + ': ' + prev.title + '</button>' : '<span></span>') +
      (next ? '<button type="button" class="btn btn-grad" data-lx-open="stage:' + next.n + '">Next: stage ' + next.n + ' ' + DP_ICONS.arrow + '</button>' : '<button type="button" class="btn btn-grad" data-lx-open="road">Back to the roadmap</button>') + '</div>';
  }

  function dpLxMatches(c){
    var f = dpLx.f, q = dpLx.q.trim().toLowerCase();
    if(f.level && c[4] !== f.level) return false;
    if(f.cat && c[3] !== f.cat) return false;
    if(f.use && c[7].indexOf(f.use) < 0) return false;
    if(f.stage && String(c[2]) !== f.stage) return false;
    if(f.memo && c[5] !== 'memorize') return false;
    if(f.daily && c[6] !== 'daily') return false;
    if(q && c[0].indexOf(q) < 0 && c[1].toLowerCase().indexOf(q) < 0) return false;
    return true;
  }
  function dpLxCmdsGrid(){
    var ix = dpLxIdx(), list = ix.cmds.filter(dpLxMatches);
    var q = dpLx.q.trim().toLowerCase();
    if(q) list.sort(function(a, b){ return (a[0] === q ? -2 : a[0].indexOf(q) === 0 ? -1 : 0) - (b[0] === q ? -2 : b[0].indexOf(q) === 0 ? -1 : 0); });
    if(!list.length) return '<p class="lx-empty">No commands match. <button type="button" class="linkish" data-lx-clear>Clear the filters</button></p>';
    return '<ul class="lx-grid">' + list.map(function(c){
      var c2 = {level: c[4], memo: c[5], freq: c[6], danger: c[8]};
      return '<li><a class="lx-cmd-card' + (dpLxGot('c:' + c[0]) ? ' got' : '') + '" href="/linux/commands/' + c[0] + '" data-lx-open="cmd:' + c[0] + '"><span class="lx-cmd-top"><b class="lx-mono">' + c[0] + '</b>' + (dpLxGot('c:' + c[0]) ? '<span class="lx-tick" aria-label="practised">' + DP_ICONS.check + '</span>' : '') + '</span>' +
        '<span class="lx-cmd-one">' + dpEsc(c[1]) + '</span><span class="lx-badges">' + dpLxBadges(c2) + '</span><span class="lx-cmd-stage">Stage ' + c[2] + ' · ' + dpEsc(ix.cats[c[3]] || c[3]) + '</span></a></li>';
    }).join('') + '</ul>';
  }
  function dpLxCmds(){
    var ix = dpLxIdx(), f = dpLx.f;
    var sel = function(id, label, key, opts){
      return '<label class="lx-field"><span>' + label + '</span><select id="' + id + '" data-lx-filter="' + key + '"><option value="">All</option>' +
        opts.map(function(o){ return '<option value="' + o[0] + '"' + (String(f[key]) === String(o[0]) ? ' selected' : '') + '>' + dpEsc(o[1]) + '</option>'; }).join('') + '</select></label>';
    };
    var obj = function(o){ return Object.keys(o).map(function(k){ return [k, o[k]]; }); };
    var n = ix.cmds.filter(dpLxMatches).length;
    return '<div class="lx-tools"><label class="lx-field lx-search"><span>Search commands</span><input type="search" id="lxQ" value="' + escapeAttr(dpLx.q) + '" placeholder="grep, disk, logs..." autocomplete="off" spellcheck="false"></label>' +
      sel('lxFLevel', 'Level', 'level', obj(ix.levels)) + sel('lxFCat', 'Category', 'cat', obj(ix.cats)) + sel('lxFUse', 'Use case', 'use', obj(ix.uses)) +
      sel('lxFStage', 'Stage', 'stage', ix.stages.map(function(s){ return [String(s[0]), s[0] + '. ' + s[1]]; })) +
      '<div class="lx-toggles"><button type="button" class="lx-pill' + (f.memo ? ' on' : '') + '" data-lx-flag="memo" aria-pressed="' + f.memo + '">Memorize</button><button type="button" class="lx-pill' + (f.daily ? ' on' : '') + '" data-lx-flag="daily" aria-pressed="' + f.daily + '">Daily use</button></div></div>' +
      '<p class="lx-count" id="lxCount" aria-live="polite">' + n + ' of ' + ix.cmds.length + ' commands</p><div id="lxGrid">' + dpLxCmdsGrid() + '</div>';
  }
  function dpLxCmdView(id){
    var c = dpLxCmd(id), d = dpLxData, ix = dpLxIdx();
    if(!c) return '<p class="lx-empty">No lesson for that command.</p>';
    var m = d.meta, st = dpLxStage(c.stage);
    var pkg = c.pkg && (c.pkg.deb || c.pkg.rpm) ? '<span>Debian/Ubuntu: <code>' + dpEsc(c.pkg.deb || '-') + '</code></span><span>Fedora/RHEL: <code>' + dpEsc(c.pkg.rpm || '-') + '</code></span>' : '';
    var facts = '<dl class="lx-facts"><div><dt>Type</dt><dd>' + dpEsc(m.kind[c.kind]) + '</dd></div><div><dt>Availability</dt><dd>' + dpEsc(m.avail[c.avail]) + (pkg ? '<span class="lx-pkg">' + pkg + '</span>' : '') + '</dd></div>' +
      '<div><dt>Privileges</dt><dd>' + dpEsc(m.priv[c.priv]) + '</dd></div><div><dt>Risk</dt><dd>' + dpEsc(m.danger[String(c.danger)]) + '</dd></div></dl>';
    var exs = c.ex.map(function(e, i){ return '<div class="lx-ex"><h3><span class="lx-ex-n">' + (i + 1) + '</span>' + e.t + '</h3>' + dpLxCode(e.cmd, e.out, e.lab, e.note) + '</div>'; }).join('');
    var combos = d.combos.filter(function(k){ return k.cmds.indexOf(id) > -1; }), comps = d.compare.filter(function(p){ return p.items.indexOf(id) > -1; });
    var scens = d.scenarios.filter(function(s){ return s.uses.indexOf(id) > -1; });
    var more = combos.map(function(k){ return '<a class="lx-doc" href="/linux/combos/' + k.id + '" data-lx-open="combo:' + k.id + '">' + DP_ICONS.terminal + '<span><b>' + k.title + '</b><i>Combination</i></span></a>'; }).join('') +
      scens.map(function(s){ return '<a class="lx-doc" href="/linux/scenarios/' + s.id + '" data-lx-open="scenario:' + s.id + '">' + DP_ICONS.search + '<span><b>' + s.title + '</b><i>Scenario</i></span></a>'; }).join('') +
      comps.map(function(p){ return '<a class="lx-doc" href="/linux/compare" data-lx-open="compare:' + p.id + '">' + DP_ICONS.grid + '<span><b>' + p.title + '</b><i>Comparison</i></span></a>'; }).join('');
    var danger = c.danger ? ' warn d' + c.danger : '';
    return dpLxCrumbs([['Commands', 'cmds'], ['Stage ' + c.stage + ': ' + (st ? st.title : ''), 'stage:' + c.stage], [id]]) +
      '<header class="lx-head"><span class="lx-eyebrow">' + dpEsc(ix.cats[c.cat] || c.cat) + '</span><h1 class="lx-mono">' + id + '</h1><p class="lx-one">' + dpEsc(c.one) + '</p><div class="lx-badges">' + dpLxBadges(c) + '</div></header>' + facts +
      dpLxSec('What it does', '<div class="lx-prose">' + c.what + '</div>') +
      dpLxSec('Why it matters in DevOps', '<div class="lx-prose">' + c.why + '</div>') +
      dpLxSec('Syntax', '<pre class="lx-syntax lx-mono"><code>' + c.syntax.join('\n') + '</code></pre>') +
      dpLxSec('Options and flags', dpLxPairs(c.flags.map(function(f){ return ['<code class="lx-mono">' + f[0] + '</code>', f[1]]; }), 'Option', 'What it does')) +
      dpLxSec('Arguments and paths', dpLxPairs(c.args.map(function(a){ return ['<code class="lx-mono">' + a[0] + '</code>', a[1]]; }), 'Part', 'What it refers to')) +
      dpLxSec('Safety', '<div class="lx-safety' + danger + '">' + c.safety + '</div>') +
      dpLxSec('Examples, simple to advanced', exs) +
      dpLxSec('Common mistakes', dpLxPairs(c.mistakes, 'Mistake', 'Why, and the fix')) +
      dpLxSec('Real DevOps scenarios', dpLxList(c.scen)) +
      (c.distro ? dpLxSec('Distribution differences', '<div class="lx-prose">' + c.distro + '</div>') : '') +
      dpLxSec('Related commands', '<div class="lx-chips">' + c.related.map(dpLxCmdLink).join('') + '</div>') +
      dpLxSec('Used in', more ? '<div class="lx-docs">' + more + '</div>' : '') +
      dpLxSec('Go deeper', (c.docs || []).length ? '<div class="lx-docs">' + c.docs.map(dpLxDoc).join('') + '</div>' : '') +
      dpLxSec('Practice task', '<div class="lx-card task"><div class="lx-prose">' + c.task + '</div><div class="lx-card-foot">' + dpLxDoneBtn('c:' + id, 'I did this') + '</div></div>');
  }

  function dpLxListView(kind){
    var d = dpLxData, list = kind === 'combo' ? d.combos : d.scenarios, prefix = kind === 'combo' ? 'k:' : 's:';
    var intro = kind === 'combo' ? '<p class="lx-intro">The commands real engineers chain together, taken apart step by step: what each piece does, how the data flows, what comes out, and when not to use it.</p>'
      : '<p class="lx-intro">Realistic incidents, each worked through the same nine steps: symptoms, evidence, commands, why each one, reading the results, the possible causes, the fix, checking it worked, and preventing it next time.</p>';
    return intro + '<ul class="lx-rows">' + list.map(function(x){
      var st = dpLxStage(x.stage);
      return '<li><a class="lx-row' + (dpLxGot(prefix + x.id) ? ' got' : '') + '" href="/linux/' + (kind === 'combo' ? 'combos' : 'scenarios') + '/' + x.id + '" data-lx-open="' + (kind === 'combo' ? 'combo' : 'scenario') + ':' + x.id + '">' +
        '<b>' + x.title + '</b>' + (kind === 'combo' ? '<code class="lx-mono lx-row-cmd">' + x.cmd.split('\n')[0] + '</code>' : '') +
        '<span class="lx-row-meta">Stage ' + x.stage + (st ? ': ' + st.title : '') + (x.level ? ' · ' + dpEsc((dpLxIdx().levels || {})[x.level] || x.level) : '') + '</span>' + (dpLxGot(prefix + x.id) ? '<span class="lx-tick" aria-label="done">' + DP_ICONS.check + '</span>' : '') + '</a></li>';
    }).join('') + '</ul>';
  }
  function dpLxComboView(id){
    var k = dpLxFind(dpLxData.combos, id);
    if(!k) return '<p class="lx-empty">No such combination.</p>';
    return dpLxCrumbs([['Combinations', 'combos'], [k.title]]) +
      '<header class="lx-head"><span class="lx-eyebrow">Combination · stage ' + k.stage + '</span><h1>' + k.title + '</h1><div class="lx-badges">' + dpLxLevel(k.level) + '</div></header>' +
      dpLxSec('The problem', '<div class="lx-prose">' + k.problem + '</div>') +
      dpLxSec('The commands', dpLxCode(k.cmd, k.out, k.lab, k.outNote)) +
      dpLxSec('Why these work well together', '<div class="lx-prose">' + k.why + '</div>') +
      dpLxSec('Step by step: every part explained', dpLxPairs(k.steps.map(function(s){ return ['<code class="lx-mono">' + s[0] + '</code>', s[1]]; }), 'Part', 'What happens')) +
      dpLxSec('How the data flows', '<div class="lx-flow lx-prose">' + k.flow + '</div>') +
      dpLxSec('Alternatives', dpLxList(k.alts)) +
      dpLxSec('Common mistakes and troubleshooting', dpLxPairs(k.mistakes, 'Mistake', 'Fix')) +
      dpLxSec('A real scenario', '<div class="lx-prose">' + k.scen + '</div>') +
      dpLxSec('When not to use it', '<div class="lx-safety warn d1">' + k.avoid + '</div>') +
      dpLxSec('Commands used', '<div class="lx-chips">' + k.cmds.map(dpLxCmdLink).join('') + '</div>') +
      '<div class="lx-card-foot end">' + dpLxDoneBtn('k:' + id, 'I ran this in the lab') + '</div>';
  }
  function dpLxScenView(id){
    var s = dpLxFind(dpLxData.scenarios, id);
    if(!s) return '<p class="lx-empty">No such scenario.</p>';
    var step = function(n, title, body){ return '<section class="lx-sec lx-nine"><h2><span class="lx-nine-n">' + n + '</span>' + title + '</h2>' + body + '</section>'; };
    return dpLxCrumbs([['Scenarios', 'scen'], [s.title]]) +
      '<header class="lx-head"><span class="lx-eyebrow">Scenario · stage ' + s.stage + '</span><h1>' + s.title + '</h1></header>' +
      (s.safety ? '<div class="lx-safety warn d2">' + s.safety + '</div>' : '') +
      step(1, 'Understand the symptoms', '<div class="lx-prose">' + s.symptoms + '</div>') +
      step(2, 'Gather evidence', '<div class="lx-prose">' + s.evidence + '</div>') +
      step(3, 'Choose the commands', '<ol class="lx-cmdlist">' + s.cmds.map(function(c){ return '<li><code class="lx-mono">' + c[0] + '</code></li>'; }).join('') + '</ol>') +
      step(4, 'Why each command', dpLxPairs(s.cmds.map(function(c){ return ['<code class="lx-mono">' + c[0] + '</code>', c[1]]; }), 'Command', 'Why you run it')) +
      step(5, 'Interpret the results', dpLxPairs(s.cmds.map(function(c){ return ['<code class="lx-mono">' + c[0] + '</code>', c[2]]; }), 'Command', 'What the output tells you')) +
      step(6, 'Narrow down the possible causes', dpLxPairs(s.causes, 'Possible cause', 'How to tell')) +
      step(7, 'Apply a suitable fix', '<div class="lx-prose">' + s.fix + '</div>') +
      step(8, 'Verify the fix worked', '<div class="lx-prose">' + s.verify + '</div>') +
      step(9, 'Prevent it next time', '<div class="lx-prose">' + s.prevent + '</div>') +
      dpLxSec('Commands in this scenario', '<div class="lx-chips">' + s.uses.map(dpLxCmdLink).join('') + '</div>') +
      dpLxSec('Go deeper', (s.docs || []).length ? '<div class="lx-docs">' + s.docs.map(dpLxDoc).join('') + '</div>' : '') +
      '<div class="lx-card-foot end">' + dpLxDoneBtn('s:' + id, 'I worked through this') + '</div>';
  }
  function dpLxCompare(){
    return '<p class="lx-intro">Commands that overlap, side by side, and when to pick which.</p><div class="lx-cmp-index">' +
      dpLxData.compare.map(function(p){ return '<button type="button" class="lx-pill" data-lx-jump="cmp-' + p.id + '">' + p.title + '</button>'; }).join('') + '</div>' +
      dpLxData.compare.map(function(p){
        var cols = p.items.length;
        return '<section class="lx-sec lx-cmp" id="cmp-' + p.id + '"><h2>' + p.title + '</h2><div class="lx-cmp-table" role="table" style="--cols:' + cols + '">' +
          '<div class="lx-cmp-row head" role="row"><span role="columnheader"></span>' + p.items.map(function(i){ return '<span role="columnheader">' + dpLxCmdLink(i) + '</span>'; }).join('') + '</div>' +
          p.rows.map(function(r){ return '<div class="lx-cmp-row" role="row"><span role="rowheader">' + r[0] + '</span>' + r[1].map(function(c){ return '<span role="cell">' + c + '</span>'; }).join('') + '</div>'; }).join('') + '</div>' +
          '<h3>When to choose which</h3>' + dpLxPairs(p.choose.map(function(c){ return ['<code class="lx-mono">' + c[0] + '</code>', c[1]]; }), 'Pick', 'When') + (p.note ? '<div class="lx-note">' + p.note + '</div>' : '') + '</section>';
      }).join('');
  }

  function dpRenderLinux(){
    var body = document.getElementById('lxBody'), tabs = document.getElementById('lxTabs'), prog = document.getElementById('lxProgress');
    if(!body) return;
    dpLxLoad();
    var v = dpLx.view, tab = {road: 'road', stage: 'road', cmds: 'cmds', cmd: 'cmds', combos: 'combos', combo: 'combos', scen: 'scen', scenario: 'scen', compare: 'compare'}[v];
    tabs.innerHTML = Object.keys(DP_LX_VIEWS).map(function(k){
      return '<a href="' + (k === 'road' ? '/linux' : '/linux/' + DP_LX_SEG[k]) + '" data-lx-tab="' + k + '"' + (tab === k ? ' class="on" aria-current="page"' : '') + '>' + DP_LX_VIEWS[k] + '</a>';
    }).join('');
    document.getElementById('linux').classList.toggle('lx-sub', v !== 'road');   // inner pages: a compact header
    var title = 'Linux path';
    if(v === 'cmds'){ body.innerHTML = dpLxCmds(); title = 'Linux commands'; }
    else if(!dpLxData){
      body.innerHTML = dpLxFailed ? '<p class="lx-empty">The lessons didn\'t load. Check your connection and reload the page.</p>' : '<p class="lx-empty">Loading the lessons...</p>';
    }
    else if(v === 'stage'){ body.innerHTML = dpLxStageView(dpLx.id); var s0 = dpLxStage(dpLx.id); if(s0) title = 'Stage ' + s0.n + ': ' + s0.title.replace(/&amp;/g, '&'); }
    else if(v === 'cmd'){ body.innerHTML = dpLxCmdView(dpLx.id); title = dpLx.id + ' command'; }
    else if(v === 'combos'){ body.innerHTML = dpLxListView('combo'); title = 'Linux command combinations'; }
    else if(v === 'combo'){ body.innerHTML = dpLxComboView(dpLx.id); var k0 = dpLxFind(dpLxData.combos, dpLx.id); if(k0) title = dpSearchText(k0.title); }
    else if(v === 'scen'){ body.innerHTML = dpLxListView('scen'); title = 'Linux troubleshooting scenarios'; }
    else if(v === 'scenario'){ body.innerHTML = dpLxScenView(dpLx.id); var c0 = dpLxFind(dpLxData.scenarios, dpLx.id); if(c0) title = dpSearchText(c0.title); }
    else if(v === 'compare'){ body.innerHTML = dpLxCompare(); title = 'Compare Linux commands'; }
    else body.innerHTML = dpLxRoad();
    if(prog){
      if(dpLxData){
        var all = dpLxAllItems(), got = dpLxCount(all), pct = all.length ? Math.round(got / all.length * 100) : 0;
        prog.innerHTML = '<b>' + pct + '%</b><span>' + got + ' of ' + all.length + '</span><i class="iv-ring" style="--p:' + pct + '"></i>';
        prog.setAttribute('aria-label', 'Your progress: ' + got + ' of ' + all.length + ' practice items done');
      } else prog.innerHTML = '';
    }
    if(dpCurrentPage === 'linux') document.title = title + ' · Stackwise';
  }

  // ----- clicks and inputs -----
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('#linux [data-lx-open], #linux [data-lx-tab], #linux [data-lx-done], #linux [data-lx-toggle], #linux [data-lx-copy], #linux [data-lx-flag], #linux [data-lx-clear], #linux [data-lx-jump], #linux [data-lx-path], #searchResults [data-lx-open]');
    if(!b) return;
    if(b.tagName === 'A' && (e.metaKey || e.ctrlKey || e.shiftKey || e.button > 0)) return;   // new tab: let the browser follow the href
    e.preventDefault();
    var v;
    if((v = b.getAttribute('data-lx-tab'))){ dpLxGo(v); return; }
    if((v = b.getAttribute('data-lx-open'))){
      var p = v.split(':'), kind = p[0], id = p[1];
      if(kind === 'stage') { dpLxGo('stage', parseInt(id, 10)); return; }
      if(kind === 'compare'){
        if(dpCurrentPage !== 'linux' || dpLx.view !== 'compare'){ dpLx.view = 'compare'; dpLx.id = null; if(dpCurrentPage !== 'linux') goToPage('linux'); else { dpRenderLinux(); dpRouteChanged(); } }
        setTimeout(function(){ var el = document.getElementById('cmp-' + id); if(el) el.scrollIntoView({block: 'start'}); }, 30);
        return;
      }
      if(dpCurrentPage !== 'linux'){ dpLx.view = kind; dpLx.id = id || null; goToPage('linux'); window.scrollTo(0, 0); return; }
      dpLxGo(kind, id || undefined);
      return;
    }
    if((v = b.getAttribute('data-lx-path'))){ dpLxOpenPath(v); return; }
    if((v = b.getAttribute('data-lx-done'))){
      dpLxToggle(v);
      var y = window.scrollY;
      dpRenderLinux();
      window.scrollTo(0, y);
      var again = document.querySelector('#linux [data-lx-done="' + v + '"]');
      if(again) again.focus({preventScroll: true});
      return;
    }
    if((v = b.getAttribute('data-lx-toggle'))){
      dpLx.open[v] = !dpLx.open[v];
      var y2 = window.scrollY;
      dpRenderLinux();
      window.scrollTo(0, y2);
      var t2 = document.querySelector('#linux [data-lx-toggle="' + v + '"]');
      if(t2) t2.focus({preventScroll: true});
      return;
    }
    if(b.hasAttribute('data-lx-copy')){
      var code = b.closest('.lx-code').querySelector('code'), text = code ? code.textContent : '';
      var lbl = b.querySelector('span'), done = function(){ if(lbl){ lbl.textContent = 'Copied'; clearTimeout(b._t); b._t = setTimeout(function(){ lbl.textContent = 'Copy'; }, 1500); } };
      try { navigator.clipboard.writeText(text).then(done, done); } catch(err){ done(); }
      return;
    }
    if((v = b.getAttribute('data-lx-flag'))){ dpLx.f[v] = !dpLx.f[v]; dpLxRefreshGrid(true); return; }
    if(b.hasAttribute('data-lx-clear')){ dpLx.q = ''; dpLx.f = {level: '', cat: '', use: '', stage: '', memo: false, daily: false}; dpRenderLinux(); return; }
    if((v = b.getAttribute('data-lx-jump'))){ var el = document.getElementById(v); if(el) el.scrollIntoView({block: 'start'}); return; }
  });
  // Typing in the search box only redraws the grid, so the box keeps its focus and caret.
  function dpLxRefreshGrid(flags){
    var grid = document.getElementById('lxGrid'), cnt = document.getElementById('lxCount'), ix = dpLxIdx();
    if(!grid){ dpRenderLinux(); return; }
    grid.innerHTML = dpLxCmdsGrid();
    if(cnt) cnt.textContent = ix.cmds.filter(dpLxMatches).length + ' of ' + ix.cmds.length + ' commands';
    if(flags) document.querySelectorAll('#linux [data-lx-flag]').forEach(function(x){ var k = x.getAttribute('data-lx-flag'); x.classList.toggle('on', !!dpLx.f[k]); x.setAttribute('aria-pressed', String(!!dpLx.f[k])); });
  }
  document.addEventListener('input', function(e){
    if(e.target.id === 'lxQ'){ dpLx.q = e.target.value; dpLxRefreshGrid(); }
  });
  document.addEventListener('change', function(e){
    var k = e.target.getAttribute && e.target.getAttribute('data-lx-filter');
    if(k && e.target.closest('#linux')){ dpLx.f[k] = e.target.value; dpLxRefreshGrid(); }
  });

  var dpLxPagePrev = dpOnPage;
  dpOnPage = function(id){
    var r = dpLxPagePrev.apply(this, arguments);
    if(id === 'linux') dpRenderLinux();
    return r;
  };
  // A sync from another device can bring new ticks
  window.addEventListener('storage', function(e){ if(e.key === DP_LX_KEY){ dpLxDone = dpLoad(DP_LX_KEY, {}) || {}; if(dpCurrentPage === 'linux') dpRenderLinux(); } });
