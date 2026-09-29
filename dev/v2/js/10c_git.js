
  // ---------- Challenges: Git (a pretend repository in ~/app) ----------
  var CH_REPO = CH_HOME + '/app';
  DP_CH_HELP.git = '  git status | log [--oneline --author=NAME -p --stat -n N] [FILE] | show HASH | diff [--staged]\n  git add FILE|. | commit -m "msg" | branch [NAME|-d NAME] | switch [-c] NAME | checkout [-b] NAME\n  git reset [--soft|--hard] HEAD~1 | revert HASH | tag NAME | blame FILE | stash [pop|list] | merge BRANCH';
  // Build a repo with a script of commits. Each step: {msg, author, files: {path: content|null}, branch?}
  function chGitRepo(r, steps, extraFs){
    var g = {commits: {}, branches: {main: null}, head: 'main', tags: {}, stash: [], index: {}};
    var tree = {}, day = 40, base = Date.parse('2026-08-10T09:00:00Z');
    steps.forEach(function(s){
      if(s.branchFrom){ g.branches[s.branchFrom[0]] = g.branches[s.branchFrom[1]]; g.head = s.branchFrom[0]; tree = JSON.parse(JSON.stringify(g.commits[g.branches[g.head]].tree)); return; }
      if(s.switchTo){ g.head = s.switchTo; tree = JSON.parse(JSON.stringify(g.commits[g.branches[g.head]].tree)); return; }
      Object.keys(s.files || {}).forEach(function(p){ if(s.files[p] === null) delete tree[p]; else tree[p] = s.files[p]; });
      var h = r.hex(40);
      g.commits[h] = {hash: h, msg: s.msg, author: s.author, date: base + (40 - (day--)) * 86400000 + r.int(0, 36000) * 1000, parent: g.branches[g.head], tree: JSON.parse(JSON.stringify(tree))};
      g.branches[g.head] = h;
      if(s.tag) g.tags[s.tag] = h;
      s.hash = h;
    });
    g.head = 'main';
    var headTree = g.commits[g.branches.main].tree;
    g.index = JSON.parse(JSON.stringify(headTree));
    var fs = chBase(extraFs);
    fs.k.home.k.learner.k.app = chD();
    Object.keys(headTree).forEach(function(p){ chPut(fs, CH_REPO + '/' + p, headTree[p]); });
    return {g: g, fs: fs};
  }
  function chG(){ return dpChState.world && dpChState.world.git; }
  function chGitHead(){ var g = chG(); return g.branches[g.head] !== undefined ? g.branches[g.head] : g.head; }
  function chGitWork(){
    var out = {}, root = chGet(dpChState.fs, CH_REPO);
    if(root) chWalk(dpChState.fs, CH_REPO, function(ap, n){ if(n.t === 'f') out[ap.slice(CH_REPO.length + 1)] = n.c; });
    return out;
  }
  function chGitSetWork(from, to){
    Object.keys(from).forEach(function(p){ if(!(p in to)){ var pr = chParent(dpChState.fs, CH_REPO + '/' + p); if(pr.dir) delete pr.dir.k[pr.name]; } });
    Object.keys(to).forEach(function(p){ chPut(dpChState.fs, CH_REPO + '/' + p, to[p]); });
  }
  function chGitResolve(ref){
    var g = chG(); if(!ref || ref === 'HEAD' || ref === '@') return chGitHead();
    var m = ref.match(/^(.+?)(~(\d*)|\^+)$/);
    if(m){ var h = chGitResolve(m[1]), n = m[3] !== undefined ? (m[3] === '' ? 1 : +m[3]) : m[2].length; while(h && n-- > 0) h = g.commits[h].parent; return h || null; }
    if(g.branches[ref] !== undefined) return g.branches[ref];
    if(g.tags[ref]) return g.tags[ref];
    if(/^[0-9a-f]{4,40}$/.test(ref)){ var hits = Object.keys(g.commits).filter(function(h){ return h.indexOf(ref) === 0; }); if(hits.length === 1) return hits[0]; }
    return null;
  }
  function chGitHistory(h){ var g = chG(), out = []; while(h){ out.push(g.commits[h]); h = g.commits[h].parent; } return out; }
  function chGitIsAncestor(a, b){ return chGitHistory(b).some(function(c){ return c.hash === a; }); }
  function chGitDate(ts){ var d = new Date(ts); return d.toUTCString().replace(' GMT', '').replace(/^(\w+), (\d+) (\w+) (\d+) (\d+:\d+):\d+$/, '$1 $3 $2 $5 $4') + ' +0000'; }
  function chGitDecor(h){
    var g = chG(), bits = [];
    Object.keys(g.branches).forEach(function(b){ if(g.branches[b] === h) bits.push(b === g.head ? 'HEAD -> ' + b : b); });
    Object.keys(g.tags).forEach(function(t){ if(g.tags[t] === h) bits.push('tag: ' + t); });
    return bits.length ? ' (' + bits.join(', ') + ')' : '';
  }
  function chDiffLines(a, b){   // tiny LCS diff, fine for small files
    a = (a || '').replace(/\n$/, '').split('\n'); b = (b || '').replace(/\n$/, '').split('\n');
    if(a.length === 1 && a[0] === '') a = []; if(b.length === 1 && b[0] === '') b = [];
    var n = a.length, m = b.length, L = [];
    for(var i = n; i >= 0; i--){ L[i] = []; for(var j = m; j >= 0; j--) L[i][j] = i === n || j === m ? 0 : a[i] === b[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]); }
    var out = [], x = 0, y = 0;
    while(x < n || y < m){
      if(x < n && y < m && a[x] === b[y]){ out.push(' ' + a[x]); x++; y++; }
      else if(y < m && (x === n || L[x][y + 1] >= L[x + 1][y])){ out.push('+' + b[y]); y++; }
      else { out.push('-' + a[x]); x++; }
    }
    return out;
  }
  function chGitDiffTrees(t1, t2, stat){
    var paths = Object.keys(t1).concat(Object.keys(t2)).filter(function(p, i, arr){ return arr.indexOf(p) === i; }).sort(), out = [];
    paths.forEach(function(p){
      if(t1[p] === t2[p]) return;
      var d = chDiffLines(t1[p], t2[p]).filter(function(l){ return l.charAt(0) !== ' '; });
      if(stat){ var ad = d.filter(function(l){ return l.charAt(0) === '+'; }).length, rm = d.length - ad; out.push(' ' + p + ' | ' + d.length + ' ' + '+'.repeat(Math.min(ad, 20)) + '-'.repeat(Math.min(rm, 20))); return; }
      out.push('diff --git a/' + p + ' b/' + p, (t1[p] === undefined ? '--- /dev/null' : '--- a/' + p), (t2[p] === undefined ? '+++ /dev/null' : '+++ b/' + p));
      d.forEach(function(l){ out.push(l); });
    });
    return out.join('\n');
  }
  function chGitColor(text){
    return dpEsc(text).split('\n').map(function(l){
      if(/^commit [0-9a-f]{40}/.test(l) || /^[0-9a-f]{7} /.test(l)) return '<span class="t-warn">' + l.slice(0, l.indexOf(' ', 7) > 0 ? l.indexOf(' ', 7) : l.length) + '</span>' + l.slice(l.indexOf(' ', 7) > 0 ? l.indexOf(' ', 7) : l.length);
      if(l.charAt(0) === '+' && l.indexOf('+++') !== 0) return '<span class="t-ok2">' + l + '</span>';
      if(l.charAt(0) === '-' && l.indexOf('---') !== 0) return '<span class="t-err">' + l + '</span>';
      return l;
    }).join('\n');
  }
  function chGitCommit(msg, tree){
    var g = chG(), h = chRng(Date.now() + Math.floor(Math.random() * 1e6)).hex(40), parent = chGitHead();
    g.commits[h] = {hash: h, msg: msg, author: 'learner', date: Date.now(), parent: parent, tree: JSON.parse(JSON.stringify(tree))};
    if(g.branches[g.head] !== undefined) g.branches[g.head] = h; else g.head = h;
    return h;
  }
  DP_CH_CMDS.git = function(args){
    var g = chG();
    if(!g || (dpChState.cwd + '/').indexOf(CH_REPO + '/') !== 0) return {err: 'fatal: not a git repository (or any of the parent directories): .git' + (g ? '\n(the repository is in ~/app: cd app)' : '')};
    var sub = args[0], a = args.slice(1), head = chGitHead(), work = chGitWork(), headTree = head ? g.commits[head].tree : {};
    var o = chFlags(a, 'n:');
    switch(sub){
      case 'status': {
        var staged = [], changed = [], untracked = [];
        Object.keys(Object.assign({}, headTree, g.index)).forEach(function(p){ if(headTree[p] !== g.index[p]) staged.push((headTree[p] === undefined ? 'new file:   ' : g.index[p] === undefined ? 'deleted:    ' : 'modified:   ') + p); });
        Object.keys(g.index).forEach(function(p){ if(work[p] === undefined) changed.push('deleted:    ' + p); else if(work[p] !== g.index[p]) changed.push('modified:   ' + p); });
        Object.keys(work).forEach(function(p){ if(g.index[p] === undefined) untracked.push(p); });
        var out = ['On branch ' + (g.branches[g.head] !== undefined ? g.head : '(HEAD detached)')];
        if(staged.length) out.push('Changes to be committed:\n  (use "git restore --staged <file>..." to unstage)\n' + staged.map(function(x){ return '\t' + x; }).join('\n'));
        if(changed.length) out.push('Changes not staged for commit:\n  (use "git add <file>..." to update what will be committed)\n' + changed.map(function(x){ return '\t' + x; }).join('\n'));
        if(untracked.length) out.push('Untracked files:\n' + untracked.map(function(x){ return '\t' + x; }).join('\n'));
        if(!staged.length && !changed.length && !untracked.length) out.push('nothing to commit, working tree clean');
        return {out: out.join('\n\n')};
      }
      case 'log': {
        var file = o.a.filter(function(x){ return x !== '--'; })[0], list = chGitHistory(head);
        var auth = o.o.author; if(auth) list = list.filter(function(c){ return c.author.toLowerCase().indexOf(String(auth).toLowerCase()) > -1; });
        if(file) list = list.filter(function(c){ var p = c.parent ? g.commits[c.parent].tree : {}; return p[file] !== c.tree[file]; });
        var grep = o.o.grep; if(grep) list = list.filter(function(c){ return c.msg.toLowerCase().indexOf(String(grep).toLowerCase()) > -1; });
        if(o.n) list = list.slice(0, o.n);
        if(o.o.oneline) return {html: chGitColor(list.map(function(c){ return c.hash.slice(0, 7) + chGitDecor(c.hash) + ' ' + c.msg; }).join('\n')), out: list.map(function(c){ return c.hash.slice(0, 7) + chGitDecor(c.hash) + ' ' + c.msg; }).join('\n')};
        var txt = list.map(function(c){
          var pt = c.parent ? g.commits[c.parent].tree : {};
          return 'commit ' + c.hash + chGitDecor(c.hash) + '\nAuthor: ' + c.author + ' <' + c.author + '@corp.test>\nDate:   ' + chGitDate(c.date) + '\n\n    ' + c.msg + (o.o.stat ? '\n\n' + chGitDiffTrees(pt, c.tree, true) : o.f.p || o.o.patch ? '\n\n' + chGitDiffTrees(pt, c.tree) : '');
        }).join('\n\n');
        return {out: txt, html: chGitColor(txt)};
      }
      case 'show': {
        var h = chGitResolve(o.a[0] || 'HEAD'); if(!h) return {err: 'fatal: bad revision \'' + o.a[0] + '\''};
        var c = g.commits[h], pt2 = c.parent ? g.commits[c.parent].tree : {};
        var t2 = 'commit ' + c.hash + chGitDecor(c.hash) + '\nAuthor: ' + c.author + ' <' + c.author + '@corp.test>\nDate:   ' + chGitDate(c.date) + '\n\n    ' + c.msg + '\n\n' + chGitDiffTrees(pt2, c.tree, !!o.o.stat);
        return {out: t2, html: chGitColor(t2)};
      }
      case 'diff': {
        var d = o.o.staged || o.o.cached ? chGitDiffTrees(headTree, g.index) : chGitDiffTrees(g.index, (function(){ var w = {}; Object.keys(g.index).forEach(function(p){ if(work[p] !== undefined) w[p] = work[p]; }); return w; })());
        if(o.a[0] && !o.o.staged && !o.o.cached){ var h1 = chGitResolve(o.a[0]), h2 = o.a[1] ? chGitResolve(o.a[1]) : null; if(h1) d = chGitDiffTrees(g.commits[h1].tree, h2 ? g.commits[h2].tree : work); }
        return {out: d, html: chGitColor(d)};
      }
      case 'add': {
        if(!o.a.length && !o.f.A) return {err: 'Nothing specified, nothing added.\nMaybe you wanted to say \'git add .\'?'};
        var all = o.f.A || o.a.indexOf('.') > -1;
        Object.keys(Object.assign({}, work, g.index)).forEach(function(p){ if(all || o.a.indexOf(p) > -1){ if(work[p] === undefined) delete g.index[p]; else g.index[p] = work[p]; } });
        return {out: ''};
      }
      case 'restore': {
        var staged2 = !!o.o.staged;
        o.a.forEach(function(p){ if(staged2){ if(headTree[p] === undefined) delete g.index[p]; else g.index[p] = headTree[p]; } else if(g.index[p] !== undefined) chPut(dpChState.fs, CH_REPO + '/' + p, g.index[p]); });
        return {out: ''};
      }
      case 'commit': {
        var msg = null; for(var i = 0; i < a.length; i++){ if(a[i] === '-m' || a[i] === '-am'){ msg = a[i + 1]; if(a[i] === '-am') o.f.a = true; } }
        if(o.f.a) Object.keys(g.index).forEach(function(p){ if(work[p] !== undefined) g.index[p] = work[p]; else delete g.index[p]; });
        if(!msg) return {err: 'error: add a message: git commit -m "what you changed"'};
        if(JSON.stringify(g.index) === JSON.stringify(headTree)) return {out: 'On branch ' + g.head + '\nnothing to commit, working tree clean'};
        var nh = chGitCommit(msg, g.index);
        return {out: '[' + g.head + ' ' + nh.slice(0, 7) + '] ' + msg};
      }
      case 'branch': {
        if(o.f.d || o.f.D){ var bn = o.a[0]; if(g.branches[bn] === undefined) return {err: 'error: branch \'' + bn + '\' not found.'}; if(bn === g.head) return {err: 'error: Cannot delete branch \'' + bn + '\' checked out'}; delete g.branches[bn]; return {out: 'Deleted branch ' + bn + '.'}; }
        if(o.a[0]){ if(g.branches[o.a[0]] !== undefined) return {err: 'fatal: a branch named \'' + o.a[0] + '\' already exists'}; g.branches[o.a[0]] = head; return {out: ''}; }
        var bl = Object.keys(g.branches).sort().map(function(b){ return (b === g.head ? '* ' : '  ') + b; });
        return {out: bl.join('\n'), html: bl.map(function(l){ return l.charAt(0) === '*' ? '<span class="t-ok2">' + dpEsc(l) + '</span>' : dpEsc(l); }).join('\n')};
      }
      case 'switch': case 'checkout': {
        if(sub === 'checkout' && a[0] === '--'){ a.slice(1).forEach(function(p){ if(g.index[p] !== undefined) chPut(dpChState.fs, CH_REPO + '/' + p, g.index[p]); }); return {out: ''}; }
        var create = o.f.b || o.f.c || o.f.B, name = o.a[0];
        if(!name) return {err: 'fatal: which branch? e.g. git ' + sub + ' main'};
        var dirty = Object.keys(g.index).some(function(p){ return work[p] !== g.index[p]; }) || JSON.stringify(g.index) !== JSON.stringify(headTree);
        if(create){ if(g.branches[name] !== undefined) return {err: 'fatal: a branch named \'' + name + '\' already exists'}; g.branches[name] = head; g.head = name; return {out: 'Switched to a new branch \'' + name + '\''}; }
        var target = g.branches[name] !== undefined ? g.branches[name] : chGitResolve(name);
        if(!target) return {err: (sub === 'switch' ? 'fatal: invalid reference: ' : 'error: pathspec \'') + name + (sub === 'switch' ? '' : '\' did not match any file(s) known to git')};
        if(dirty) return {err: 'error: Your local changes would be overwritten by checkout.\nPlease commit your changes or stash them before you switch branches.\nAborting'};
        var newTree = g.commits[target].tree;
        chGitSetWork(headTree, newTree); g.index = JSON.parse(JSON.stringify(newTree));
        g.head = g.branches[name] !== undefined ? name : target;
        return {out: g.branches[name] !== undefined ? 'Switched to branch \'' + name + '\'' : 'HEAD is now at ' + target.slice(0, 7)};
      }
      case 'reset': {
        var mode = o.o.hard ? 'hard' : o.o.soft ? 'soft' : 'mixed', ref = o.a[0] || 'HEAD';
        var target2 = chGitResolve(ref);
        if(!target2){   // git reset FILE = unstage
          if(headTree[ref] !== undefined || g.index[ref] !== undefined){ if(headTree[ref] === undefined) delete g.index[ref]; else g.index[ref] = headTree[ref]; return {out: 'Unstaged changes after reset:\nM\t' + ref}; }
          return {err: 'fatal: ambiguous argument \'' + ref + '\': unknown revision'};
        }
        var tt = g.commits[target2].tree;
        if(g.branches[g.head] !== undefined) g.branches[g.head] = target2; else g.head = target2;
        if(mode !== 'soft') g.index = JSON.parse(JSON.stringify(tt));
        if(mode === 'hard'){ chGitSetWork(work, tt); return {out: 'HEAD is now at ' + target2.slice(0, 7) + ' ' + g.commits[target2].msg}; }
        return {out: mode === 'soft' ? '' : 'Unstaged changes after reset.'};
      }
      case 'revert': {
        var rh = chGitResolve(o.a[0]); if(!rh) return {err: 'fatal: bad revision \'' + (o.a[0] || '') + '\''};
        var rc = g.commits[rh], before = rc.parent ? g.commits[rc.parent].tree : {}, nt = JSON.parse(JSON.stringify(headTree));
        Object.keys(Object.assign({}, before, rc.tree)).forEach(function(p){ if(before[p] === rc.tree[p]) return; if(before[p] === undefined) delete nt[p]; else nt[p] = before[p]; });
        var vh = chGitCommit('Revert "' + rc.msg + '"', nt);
        chGitSetWork(work, nt); g.index = JSON.parse(JSON.stringify(nt));
        return {out: '[' + g.head + ' ' + vh.slice(0, 7) + '] Revert "' + rc.msg + '"'};
      }
      case 'tag': {
        if(!o.a.length || o.f.l) return {out: Object.keys(g.tags).sort().join('\n')};
        if(o.f.d){ delete g.tags[o.a[0]]; return {out: 'Deleted tag \'' + o.a[0] + '\''}; }
        if(g.tags[o.a[0]]) return {err: 'fatal: tag \'' + o.a[0] + '\' already exists'};
        var th = o.a[1] ? chGitResolve(o.a[1]) : head; if(!th) return {err: 'fatal: Failed to resolve \'' + o.a[1] + '\''};
        g.tags[o.a[0]] = th; return {out: ''};
      }
      case 'blame': {
        var bf = o.a[0]; if(!bf || headTree[bf] === undefined) return {err: 'fatal: no such path \'' + (bf || '') + '\' in HEAD'};
        var hist = chGitHistory(head).reverse(), owners = [];
        var prev = [];
        hist.forEach(function(c){ var cur = (c.tree[bf] || '').replace(/\n$/, '').split('\n'); var d = chDiffLines(prev.join('\n'), cur.join('\n')), next = [], k = 0; d.forEach(function(l){ if(l.charAt(0) === ' ') next.push(owners[k++]); else if(l.charAt(0) === '-') k++; else next.push(c); }); owners = next; prev = cur; });
        var lines = headTree[bf].replace(/\n$/, '').split('\n');
        return {out: lines.map(function(l, i){ var c = owners[i] || hist[0]; return c.hash.slice(0, 8) + ' (' + (c.author + '          ').slice(0, 10) + ' ' + new Date(c.date).toISOString().slice(0, 10) + ' ' + String(i + 1).padStart(3) + ') ' + l; }).join('\n')};
      }
      case 'stash': {
        var act = o.a[0] || 'push';
        if(act === 'list') return {out: g.stash.map(function(s, i){ return 'stash@{' + i + '}: WIP on ' + s.branch + ': ' + s.msg; }).join('\n')};
        if(act === 'pop' || act === 'apply'){ var s0 = g.stash[0]; if(!s0) return {err: 'No stash entries found.'}; Object.keys(s0.work).forEach(function(p){ chPut(dpChState.fs, CH_REPO + '/' + p, s0.work[p]); }); if(act === 'pop') g.stash.shift(); return {out: 'Restored your changes' + (act === 'pop' ? ' and dropped stash@{0}' : '')}; }
        var changedW = {}; Object.keys(work).forEach(function(p){ if(g.index[p] !== undefined && work[p] !== headTree[p]) changedW[p] = work[p]; });
        Object.keys(g.index).forEach(function(p){ if(g.index[p] !== headTree[p]) changedW[p] = work[p] !== undefined ? work[p] : g.index[p]; });
        if(!Object.keys(changedW).length) return {out: 'No local changes to save'};
        g.stash.unshift({work: changedW, branch: g.head, msg: head ? g.commits[head].msg : ''});
        chGitSetWork({}, headTree); g.index = JSON.parse(JSON.stringify(headTree));
        return {out: 'Saved working directory and index state WIP on ' + g.head};
      }
      case 'merge': {
        var mh = chGitResolve(o.a[0]); if(!mh) return {err: 'merge: ' + (o.a[0] || '') + ' - not something we can merge'};
        if(chGitIsAncestor(mh, head)) return {out: 'Already up to date.'};
        if(chGitIsAncestor(head, mh)){ var ntree = g.commits[mh].tree; chGitSetWork(work, ntree); g.index = JSON.parse(JSON.stringify(ntree)); g.branches[g.head] = mh; return {out: 'Updating ' + head.slice(0, 7) + '..' + mh.slice(0, 7) + '\nFast-forward'}; }
        var merged = Object.assign({}, headTree, g.commits[mh].tree), mc = chGitCommit('Merge branch \'' + o.a[0] + '\' into ' + g.head, merged);
        g.commits[mc].parent2 = mh; chGitSetWork(work, merged); g.index = JSON.parse(JSON.stringify(merged));
        return {out: 'Merge made by the \'ort\' strategy.'};
      }
      case 'remote': return {out: 'origin\tgit@github.com:corp/app.git (fetch)\norigin\tgit@github.com:corp/app.git (push)'};
      case 'push': return {err: 'fatal: this lab has no network access to origin (and you don\'t need it for the mission)'};
      case 'pull': case 'fetch': return {out: 'Already up to date.'};
      case 'init': return {err: 'This folder is already a git repository.'};
      case 'config': return {out: ''};
      default: return {err: 'git: \'' + (sub || '') + '\' is not a git command here. Try: status, log, show, diff, add, commit, branch, switch, reset, revert, tag, blame, stash, merge'};
    }
  };
  var CH_GIT_PEOPLE = ['maria', 'giorgi', 'nino', 'luka', 'ana', 'sandro', 'tamar', 'dato'];
  function chGitNoise(r, n){ var msgs = ['fix typo in README', 'add health check endpoint', 'update dependencies', 'refactor user service', 'add unit tests for cart', 'improve error messages', 'bump version', 'clean up logging', 'add pagination to orders', 'speed up search query']; return r.shuffle(msgs).slice(0, n); }
  function chGitStd(r){ return {'README.md': '# shop\n\nAn online shop.\n', 'config.yml': 'port: 8080\nlog_level: info\n', 'src/app.py': 'from flask import Flask\napp = Flask(__name__)\n'}; }

  dpChDefine('git', 'beginner', [
    {id: 'find-commit', title: 'Who changed the port?', teaser: 'Read the history with git log',
      brief: 'Production suddenly listens on a different port. Someone changed it in a commit, and the message says so.',
      task: 'Find that commit and <code>submit</code> its short hash (the first 7 characters).', answer: function(v){ return [v.hash.slice(0, 7), v.hash]; },
      hints: ['The repository is in <code>~/app</code>: <code>cd app</code>.', '<code>git log --oneline</code> shows one commit per line: short hash first, then the message.'],
      make: function(r){ var port = r.pick([9000, 8081, 5001, 3001]), steps = [{msg: 'initial commit', author: 'maria', files: chGitStd(r)}], noise = chGitNoise(r, 6), at = r.int(2, 5);
        noise.forEach(function(m, i){ steps.push({msg: m, author: r.pick(CH_GIT_PEOPLE), files: {'CHANGELOG.md': 'change ' + i + '\n'}}); if(i === at) steps.push({msg: 'change port to ' + port, author: r.pick(CH_GIT_PEOPLE), files: {'config.yml': 'port: ' + port + '\nlog_level: info\n'}}); });
        var b = chGitRepo(r, steps); return {v: {hash: steps.filter(function(s){ return /change port/.test(s.msg); })[0].hash}, fs: b.fs, world: {git: b.g}}; }},
    {id: 'commit-work', title: 'Save your work', teaser: 'git add + git commit',
      brief: function(v){ return 'You fixed a mistake in <code>' + v.file + '</code>, but the change only exists on your disk. Nobody else will ever see it until it is committed.'; },
      task: 'Commit the change with any message. The mission completes by itself.',
      check: function(c){ var g = c.world.git, h = g.branches.main; return h !== c.v.start && g.commits[h].tree[c.v.file] === c.v.content; },
      hints: ['<code>git status</code> shows what changed.', '<code>git add README.md</code> (or <code>git add .</code>) stages it, then <code>git commit -m "fix readme"</code>'],
      make: function(r){ var file = 'README.md', steps = [{msg: 'initial commit', author: 'maria', files: chGitStd(r)}, {msg: 'add setup notes', author: 'giorgi', files: {'README.md': '# shop\n\nAn online shop.\n\nRun: pyhton app.py\n'}}];
        var b = chGitRepo(r, steps), content = '# shop\n\nAn online shop.\n\nRun: python app.py\n'; chPut(b.fs, CH_REPO + '/' + file, content);
        return {v: {file: file, content: content, start: b.g.branches.main}, fs: b.fs, world: {git: b.g}, cwd: CH_REPO}; }},
    {id: 'new-branch', title: 'Start a feature branch', teaser: 'git switch -c',
      brief: function(v){ return 'You are about to build a new feature. Good practice: never work straight on <code>main</code>. Make a branch called <code>' + v.branch + '</code>.'; },
      task: 'Create the branch and switch to it. The mission completes by itself.',
      check: function(c){ return c.world.git.head === c.v.branch; },
      hints: function(v){ return ['<code>git branch</code> lists branches; the one with * is where you are.', '<code>git switch -c ' + v.branch + '</code> creates it and switches in one go (or <code>git checkout -b</code>).']; },
      make: function(r){ var b = chGitRepo(r, [{msg: 'initial commit', author: 'maria', files: chGitStd(r)}, {msg: 'add cart page', author: 'nino', files: {'src/cart.py': 'def total(items):\n    return sum(items)\n'}}]);
        return {v: {branch: r.pick(['feature/login', 'feature/search', 'feature/dark-mode', 'feature/checkout'])}, fs: b.fs, world: {git: b.g}, cwd: CH_REPO}; }},
    {id: 'tag-release', title: 'Tag the release', teaser: 'git tag',
      brief: function(v){ return 'The latest commit is going to production. Releases are marked with tags so anyone can find them later. Tag it <code>' + v.tag + '</code>.'; },
      task: 'Create the tag on the latest commit. The mission completes by itself.',
      check: function(c){ var g = c.world.git; return g.tags[c.v.tag] === g.branches.main; },
      hints: function(v){ return ['<code>git tag</code> lists the tags that already exist.', '<code>git tag ' + v.tag + '</code> tags the commit you are on.']; },
      make: function(r){ var maj = r.int(1, 3), mi = r.int(1, 9), steps = [{msg: 'initial commit', author: 'maria', files: chGitStd(r), tag: 'v' + maj + '.' + (mi - 1) + '.0'}];
        chGitNoise(r, 3).forEach(function(m, i){ steps.push({msg: m, author: r.pick(CH_GIT_PEOPLE), files: {'CHANGELOG.md': 'x' + i + '\n'}}); });
        var b = chGitRepo(r, steps); return {v: {tag: 'v' + maj + '.' + mi + '.0'}, fs: b.fs, world: {git: b.g}, cwd: CH_REPO}; }}
  ]);
  dpChDefine('git', 'intermediate', [
    {id: 'leaked-secret', title: 'The leaked secret', teaser: 'Deleted files stay in history',
      brief: 'Someone committed an API key, noticed, and deleted it in the next commit. But git never forgets: the key is still in the history, so it has to be rotated. First you need to know which key it was.',
      task: 'Find the leaked <code>API_KEY</code> value and <code>submit</code> it.', answer: function(v){ return v.key; },
      hints: ['<code>git log --stat</code> shows which files each commit touched. Look for a <code>.env</code> file.', '<code>git show HASH</code> shows exactly what a commit added.'],
      make: function(r){ var key = 'sk_live_' + r.hex(12), steps = [{msg: 'initial commit', author: 'maria', files: chGitStd(r)}], who = r.pick(CH_GIT_PEOPLE);
        chGitNoise(r, 3).forEach(function(m, i){ steps.push({msg: m, author: r.pick(CH_GIT_PEOPLE), files: {'CHANGELOG.md': 'y' + i + '\n'}}); });
        steps.push({msg: 'add payment settings', author: who, files: {'.env': 'API_KEY=' + key + '\nDEBUG=false\n'}}, {msg: 'remove .env from repo', author: who, files: {'.env': null, '.gitignore': '.env\n'}}, {msg: 'update docs', author: 'nino', files: {'README.md': '# shop\n\nAn online shop. See docs/.\n'}});
        var b = chGitRepo(r, steps); return {v: {key: key}, fs: b.fs, world: {git: b.g}, cwd: CH_REPO}; }},
    {id: 'soft-undo', title: 'Undo, but keep the work', teaser: 'git reset --soft',
      brief: 'You committed too early: the last commit (<i>WIP: half done</i>) shouldn\'t exist yet. Undo the commit, but keep every change you made so you can keep working.',
      task: 'Remove the last commit without losing its changes. The mission completes by itself.',
      check: function(c){ var g = c.world.git; return g.branches.main === c.v.parent && (g.index[c.v.file] === c.v.content || chGet(c.fs, CH_REPO + '/' + c.v.file) && chGet(c.fs, CH_REPO + '/' + c.v.file).c === c.v.content); },
      hints: ['<code>git log --oneline</code>: the top commit is the one to undo. <code>HEAD~1</code> means "the commit before".', '<code>git reset --soft HEAD~1</code> moves back one commit and keeps the changes staged.'],
      make: function(r){ var content = 'def search(q):\n    # TODO: finish\n    return []\n', steps = [{msg: 'initial commit', author: 'maria', files: chGitStd(r)}, {msg: 'add search page', author: 'learner', files: {'src/search.html': '<input>\n'}}, {msg: 'WIP: half done', author: 'learner', files: {'src/search.py': content}}];
        var b = chGitRepo(r, steps); return {v: {parent: steps[1].hash, file: 'src/search.py', content: content}, fs: b.fs, world: {git: b.g}, cwd: CH_REPO}; }},
    {id: 'blame', title: 'Who wrote this line?', teaser: 'git blame',
      brief: function(v){ return 'The discount in <code>src/prices.py</code> is wrong. Before changing it, you want to ask the person who wrote the line with <code>' + dpEsc(v.needle) + '</code>.'; },
      task: 'Find who added that line and <code>submit</code> their name.', answer: function(v){ return v.author; },
      hints: ['<code>git blame src/prices.py</code> shows, for every line, the commit and author that last changed it.'],
      make: function(r){ var ppl = r.shuffle(CH_GIT_PEOPLE), pct = r.int(15, 45), needle = 'DISCOUNT = ' + pct;
        var steps = [{msg: 'initial commit', author: ppl[0], files: Object.assign(chGitStd(r), {'src/prices.py': 'TAX = 18\n\ndef price(p):\n    return p * (1 + TAX / 100)\n'})},
          {msg: 'add discount', author: ppl[1], files: {'src/prices.py': 'TAX = 18\n' + needle + '\n\ndef price(p):\n    return p * (1 + TAX / 100)\n'}},
          {msg: 'apply discount at checkout', author: ppl[2], files: {'src/prices.py': 'TAX = 18\n' + needle + '\n\ndef price(p):\n    p = p * (1 - DISCOUNT / 100)\n    return p * (1 + TAX / 100)\n'}}];
        var b = chGitRepo(r, steps); return {v: {needle: needle, author: ppl[1]}, fs: b.fs, world: {git: b.g}, cwd: CH_REPO}; }},
    {id: 'stash-switch', title: 'Park your changes', teaser: 'git stash, then switch',
      brief: 'You are halfway through a change when an urgent bug comes in. The fix has to happen on the <code>hotfix</code> branch, but git won\'t let you switch with unfinished changes, and they are not ready to commit.',
      task: 'Put your changes aside safely and switch to <code>hotfix</code>. The mission completes by itself.',
      check: function(c){ var g = c.world.git; return g.head === 'hotfix' && g.stash.length > 0; },
      hints: ['Try <code>git switch hotfix</code> first to see the error.', '<code>git stash</code> saves your changes and cleans the folder. Then <code>git switch hotfix</code>. (Later, <code>git stash pop</code> brings them back.)'],
      make: function(r){ var steps = [{msg: 'initial commit', author: 'maria', files: chGitStd(r)}, {branchFrom: ['hotfix', 'main']}, {msg: 'start hotfix branch', author: 'sandro', files: {'HOTFIX.md': 'urgent\n'}}, {switchTo: 'main'}, {msg: 'add orders api', author: 'nino', files: {'src/orders.py': 'def list_orders():\n    return []\n'}}];
        var b = chGitRepo(r, steps); chPut(b.fs, CH_REPO + '/src/orders.py', 'def list_orders(user):\n    # still working on this\n    return []\n'); return {v: {}, fs: b.fs, world: {git: b.g}, cwd: CH_REPO}; }}
  ]);
  dpChDefine('git', 'advanced', [
    {id: 'revert', title: 'Revert the bad deploy', teaser: 'git revert (not reset)',
      brief: function(v){ return 'Commit <i>' + dpEsc(v.msg) + '</i> broke production. Other people already pulled <code>main</code>, so you must not rewrite history with reset. Git has a safe way: a new commit that undoes the bad one.'; },
      task: 'Undo that commit without removing it from history. The mission completes by itself.',
      check: function(c){ var g = c.world.git, h = g.branches.main; return h !== c.v.head0 && chGitIsAncestor(c.v.bad, h) && g.commits[h].tree['config.yml'] === c.v.good; },
      hints: ['<code>git log --oneline</code> to find the bad commit\'s hash.', '<code>git revert HASH</code> makes a new commit that undoes it.'],
      make: function(r){ var good = 'port: 8080\nlog_level: info\npayments_api: v1\n', msg = r.pick(['switch payments to v2 API', 'use new payments endpoint', 'move payments to beta API']);
        var steps = [{msg: 'initial commit', author: 'maria', files: Object.assign(chGitStd(r), {'config.yml': good})}, {msg: msg, author: r.pick(CH_GIT_PEOPLE), files: {'config.yml': 'port: 8080\nlog_level: info\npayments_api: v2-beta\n'}}, {msg: 'add order emails', author: 'nino', files: {'src/mail.py': 'def send():\n    pass\n'}}];
        var b = chGitRepo(r, steps); return {v: {msg: msg, bad: steps[1].hash, good: good, head0: steps[2].hash}, fs: b.fs, world: {git: b.g}, cwd: CH_REPO}; }},
    {id: 'merge', title: 'Ship the feature', teaser: 'git merge',
      brief: function(v){ return 'The <code>' + v.branch + '</code> branch is reviewed and ready. Bring its commits into <code>main</code>.'; },
      task: function(v){ return 'Merge <code>' + v.branch + '</code> into <code>main</code>. The mission completes by itself.'; },
      check: function(c){ var g = c.world.git; return g.head === 'main' && chGitIsAncestor(g.branches[c.v.branch], g.branches.main); },
      hints: ['You must be on the branch that receives the changes: <code>git switch main</code> (check with <code>git branch</code>).', '<code>git merge BRANCH</code> brings that branch in.'],
      make: function(r){ var br = r.pick(['feature/search', 'feature/wishlist', 'feature/coupons']), steps = [{msg: 'initial commit', author: 'maria', files: chGitStd(r)}, {branchFrom: [br, 'main']}, {msg: 'add ' + br.split('/')[1] + ' model', author: 'nino', files: {'src/feature.py': 'class Feature:\n    pass\n'}}, {msg: 'add ' + br.split('/')[1] + ' tests', author: 'nino', files: {'tests/test_feature.py': 'def test_ok():\n    assert True\n'}}];
        var b = chGitRepo(r, steps); b.g.head = br; b.g.index = JSON.parse(JSON.stringify(b.g.commits[b.g.branches[br]].tree)); chGitSetWorkOn(b.fs, b.g.commits[b.g.branches.main].tree, b.g.index);
        return {v: {branch: br}, fs: b.fs, world: {git: b.g}, cwd: CH_REPO}; }},
    {id: 'count-author', title: 'Busy bee', teaser: 'git log --author | wc -l',
      brief: function(v){ return 'Performance review season. Your manager asks how many commits <b>' + v.who + '</b> made to this repo.'; },
      task: 'Count them and <code>submit</code> the number.', answer: function(v){ return String(v.n); },
      hints: function(v){ return ['<code>git log --author=' + v.who + ' --oneline</code> lists only their commits.', 'Pipe it into <code>wc -l</code> to count.']; },
      make: function(r){ var who = r.pick(CH_GIT_PEOPLE), steps = [{msg: 'initial commit', author: 'maria', files: chGitStd(r)}], n = who === 'maria' ? 1 : 0;
        for(var i = 0; i < 16; i++){ var a = r.next() < 0.4 ? who : r.pick(CH_GIT_PEOPLE); if(a === who) n++; steps.push({msg: r.pick(['fix bug', 'add tests', 'update docs', 'refactor', 'tweak styles', 'add endpoint']) + ' #' + (100 + i), author: a, files: {'CHANGELOG.md': 'c' + i + '\n'}}); }
        var b = chGitRepo(r, steps); return {v: {who: who, n: n}, fs: b.fs, world: {git: b.g}, cwd: CH_REPO}; }},
    {id: 'hard-reset', title: 'Throw it all away', teaser: 'git reset --hard',
      brief: 'An experiment went badly: files are changed, some are staged, and nothing works. You want the folder to look exactly like the last commit again.',
      task: 'Discard every local change (staged and not staged). The mission completes by itself.',
      check: function(c){ var g = c.world.git, t = g.commits[g.branches.main].tree; if(JSON.stringify(g.index) !== JSON.stringify(t)) return false; return Object.keys(t).every(function(p){ var n = chGet(c.fs, CH_REPO + '/' + p); return n && n.c === t[p]; }); },
      hints: ['<code>git status</code> shows the mess.', '<code>git reset --hard</code> resets both the staging area and your files to the last commit. (Careful: in real life this deletes your changes for good.)'],
      make: function(r){ var b = chGitRepo(r, [{msg: 'initial commit', author: 'maria', files: chGitStd(r)}, {msg: 'add checkout', author: 'ana', files: {'src/checkout.py': 'def pay():\n    return True\n'}}]);
        chPut(b.fs, CH_REPO + '/src/checkout.py', 'def pay():\n    raise Exception("oops")\n'); chPut(b.fs, CH_REPO + '/config.yml', 'port: 1\n'); b.g.index['config.yml'] = 'port: 1\n';
        return {v: {}, fs: b.fs, world: {git: b.g}, cwd: CH_REPO}; }}
  ]);
  function chGitSetWorkOn(fs, from, to){
    Object.keys(from).forEach(function(p){ if(!(p in to)){ var pr = chParent(fs, CH_REPO + '/' + p); if(pr.dir) delete pr.dir.k[pr.name]; } });
    Object.keys(to).forEach(function(p){ chPut(fs, CH_REPO + '/' + p, to[p]); });
  }
