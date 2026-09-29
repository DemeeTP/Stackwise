
  // ---------- Challenges: hands-on missions for every topic ----------
  // A pretend server (files + tools like git, docker, kubectl, aws...) is built for each mission.
  // You solve it with real commands. "Find" missions end with `submit ANSWER`; "fix" missions finish
  // by themselves once things look right. Every topic has a pool of missions with randomised details:
  // "New set" re-rolls which missions you get and all their values.
  // Progress (fn-challenges-v1): {v: 2, ever: {tid: time}, topics: {topic: {seed, since, done: {tid: time}}}}
  var CH_KEY = 'fn-challenges-v1', CH_HOME = '/home/learner', CH_PER_LEVEL = 3;
  var DP_CH_TOPICS = [
    {id: 'linux', name: 'Linux', color: '#22C55E', blurb: 'Move around a server, read logs, fix permissions and clean up.', tools: 'ls · cd · grep · find · chmod'},
    {id: 'git', name: 'Git', color: '#F05032', blurb: 'Dig through history, undo mistakes, branch, tag and merge.', tools: 'git log · show · reset · revert'},
    {id: 'docker', name: 'Docker', color: '#2496ED', blurb: 'Debug crashing containers, ports, images and logs.', tools: 'docker ps · logs · inspect · run'},
    {id: 'kubernetes', name: 'Kubernetes', color: '#326CE5', blurb: 'Fix broken pods, scale deployments and roll back bad releases.', tools: 'kubectl get · describe · logs · scale'},
    {id: 'networking', name: 'Networking', color: '#8B5CF6', blurb: 'DNS, open ports, HTTP status codes, routes and /etc/hosts.', tools: 'dig · curl · ss · ping · ip'},
    {id: 'python', name: 'Python', color: '#EAB308', blurb: 'Run real scripts and fix them until the output is right.', tools: 'python3 · nano · cat'},
    {id: 'cloud', name: 'Cloud', color: '#F97316', blurb: 'Buckets, instances, regions and users with the AWS CLI.', tools: 'aws s3 · ec2 · iam · sts'},
    {id: 'devops', name: 'DevOps', color: '#EC4899', blurb: 'Pipelines, Dockerfiles, Terraform, Ansible and cron.', tools: 'ci run · terraform · nano · sed'}
  ];
  var DP_CH_LEVELS = [['beginner', 'Beginner', '#22C55E'], ['intermediate', 'Intermediate', '#F59E0B'], ['advanced', 'Advanced', '#EF4444']];
  var DP_CH_XP = {beginner: 20, intermediate: 30, advanced: 40};
  var DP_CH_POOL = [];
  function dpChDefine(topic, level, list){ list.forEach(function(t){ t.topic = topic; t.level = level; t.tid = topic + ':' + t.id; DP_CH_POOL.push(t); }); }
  function dpChTopic(id){ return DP_CH_TOPICS.filter(function(t){ return t.id === id; })[0]; }
  function chVal(x, v){ return typeof x === 'function' ? x(v) : x; }

  // ----- progress -----
  var dpCh = dpLoad(CH_KEY, {}) || {};
  if(dpCh.v !== 2){
    var old = dpCh.done || {};
    dpCh = {v: 2, ever: {}, topics: {}};
    Object.keys(old).forEach(function(id){ dpCh.ever['linux:' + id] = old[id]; });
  }
  dpCh.ever = dpCh.ever || {}; dpCh.topics = dpCh.topics || {};
  function dpChSaveProg(){ dpSave(CH_KEY, dpCh); }
  function dpChTopicState(id){
    var s = dpCh.topics[id];
    if(!s || !s.seed){ s = dpCh.topics[id] = {seed: 1 + Math.floor(Math.random() * 2e9), since: Date.now(), done: {}}; dpChSaveProg(); }
    s.done = s.done || {};
    return s;
  }
  function dpChDoneCount(){ return Object.keys(dpCh.ever || {}).length; }

  // ----- seeded randomness, so a set stays the same until you ask for a new one -----
  function chHash(s){ s = String(s); var h = 2166136261; for(var i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function chRng(seed){
    var a = seed >>> 0;
    var next = function(){ a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    var r = {
      next: next,
      int: function(lo, hi){ return lo + Math.floor(next() * (hi - lo + 1)); },
      pick: function(arr){ return arr[Math.floor(next() * arr.length)]; },
      shuffle: function(arr){ var a2 = arr.slice(); for(var i = a2.length - 1; i > 0; i--){ var j = Math.floor(next() * (i + 1)); var t = a2[i]; a2[i] = a2[j]; a2[j] = t; } return a2; },
      hex: function(n){ var s = ''; for(var i = 0; i < n; i++) s += '0123456789abcdef'.charAt(Math.floor(next() * 16)); return s; },
      code: function(){ return r.pick(['PENGUIN', 'KERNEL', 'SHELL', 'DAEMON', 'PIPE', 'SOCKET', 'BUFFER', 'ROOT', 'CRON', 'INODE', 'SUDO', 'TUX']) + '-' + r.int(10, 99); },
      ip: function(p){ return (p || '10.0.' + r.int(0, 9)) + '.' + r.int(2, 250); },
      name: function(){ return r.pick(['maria', 'giorgi', 'nino', 'luka', 'ana', 'sandro', 'tamar', 'dato', 'eka', 'levan', 'mari', 'nika', 'salome', 'irakli', 'keti', 'beka', 'lela', 'zura', 'natia', 'sopo']); }
    };
    return r;
  }
  function dpChPicks(topic){
    var st = dpChTopicState(topic), out = [];
    DP_CH_LEVELS.forEach(function(lv){
      var pool = DP_CH_POOL.filter(function(t){ return t.topic === topic && t.level === lv[0]; });
      chRng(st.seed ^ chHash(lv[0])).shuffle(pool).slice(0, CH_PER_LEVEL).forEach(function(t){ out.push(t); });
    });
    return out;
  }
  function dpChBuild(t){
    var st = dpChTopicState(t.topic), r = chRng(st.seed ^ chHash(t.tid)), made = t.make(r) || {};
    return {v: made.v || {}, fs: made.fs || chBase(), world: made.world || {}, cwd: made.cwd || CH_HOME};
  }

  // ----- tiny file system -----
  function chF(content, mode){ return {t: 'f', c: content || '', m: mode || 'rw-r--r--', at: Date.now()}; }
  function chD(kids){ return {t: 'd', k: kids || {}, m: 'rwxr-xr-x', at: Date.now()}; }
  function chBase(extraHome, extraRoot){
    var home = Object.assign({'.bashrc': chF('# ~/.bashrc\nalias ll="ls -la"\n')}, extraHome || {});
    var root = {home: chD({learner: chD(home)}), etc: chD({hostname: chF('lab\n'), hosts: chF('127.0.0.1 localhost\n'), passwd: chF('root:x:0:0:root:/root:/bin/bash\nlearner:x:1000:1000::/home/learner:/bin/bash\n')}), tmp: chD(), var: chD({log: chD()}), srv: chD()};
    Object.keys(extraRoot || {}).forEach(function(k){ root[k] = extraRoot[k]; });
    return chD(root);
  }
  function chPut(fs, path, content, mode){
    var parts = path.split('/').filter(Boolean), node = fs;
    for(var i = 0; i < parts.length - 1; i++){ if(!node.k[parts[i]]) node.k[parts[i]] = chD(); node = node.k[parts[i]]; }
    node.k[parts[parts.length - 1]] = chF(content, mode);
    return fs;
  }
  function chLines(n, fn){ var a = []; for(var i = 0; i < n; i++) a.push(fn(i)); return a.join('\n') + '\n'; }
  function chPad(n){ return (n < 10 ? '0' : '') + n; }
  function chNorm(p, cwd){
    p = String(p || '');
    if(p === '~' || p.indexOf('~/') === 0) p = CH_HOME + p.slice(1);
    var parts = (p.charAt(0) === '/' ? p : cwd + '/' + p).split('/'), out = [];
    parts.forEach(function(x){ if(!x || x === '.') return; if(x === '..') out.pop(); else out.push(x); });
    return '/' + out.join('/');
  }
  function chGet(fs, abs){
    if(abs === '/') return fs;
    var node = fs, parts = abs.split('/').filter(Boolean);
    for(var i = 0; i < parts.length; i++){ if(!node || node.t !== 'd') return null; node = node.k[parts[i]]; }
    return node || null;
  }
  function chRead(path){ var n = chGet(dpChState.fs, chNorm(path, dpChState.cwd)); return n && n.t === 'f' ? n.c : null; }
  function chParent(fs, abs){ var i = abs.lastIndexOf('/'); return {dir: chGet(fs, abs.slice(0, i) || '/'), name: abs.slice(i + 1)}; }
  function chShort(abs){ return abs === CH_HOME ? '~' : abs.indexOf(CH_HOME + '/') === 0 ? '~' + abs.slice(CH_HOME.length) : abs; }
  function chGlobRe(g){ return new RegExp('^' + g.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.') + '$'); }
  function chExpand(tok, cwd, fs){
    if(!/[*?]/.test(tok)) return [tok];
    var i = tok.lastIndexOf('/'), dirPart = i > -1 ? tok.slice(0, i) || '/' : '.', pat = tok.slice(i + 1);
    var dir = chGet(fs, chNorm(dirPart, cwd));
    if(!dir || dir.t !== 'd') return [tok];
    var re = chGlobRe(pat), hits = Object.keys(dir.k).filter(function(n){ return re.test(n) && (n.charAt(0) !== '.' || pat.charAt(0) === '.'); }).sort();
    return hits.length ? hits.map(function(n){ return (i > -1 ? tok.slice(0, i + 1) : '') + n; }) : [tok];
  }
  function chTokens(s){
    var out = [], cur = '', q = null, had = false;
    for(var i = 0; i < s.length; i++){
      var c = s.charAt(i);
      if(q){ if(c === q) q = null; else cur += c; continue; }
      if(c === '"' || c === "'"){ q = c; had = true; continue; }
      if(/\s/.test(c)){ if(cur || had){ out.push({v: cur, q: had}); cur = ''; had = false; } continue; }
      cur += c;
    }
    if(cur || had) out.push({v: cur, q: had});
    return out;
  }
  function chFlags(args, allowed){
    var flags = {}, rest = [], numN = null, opts = {};
    for(var i = 0; i < args.length; i++){
      var a = args[i];
      if(a === '-n' && allowed.indexOf('n:') > -1){ numN = parseInt(args[++i], 10); continue; }
      if(/^-\d+$/.test(a) && allowed.indexOf('n:') > -1){ numN = parseInt(a.slice(1), 10); continue; }
      if(/^--[\w-]+=/.test(a)){ var eq = a.indexOf('='); opts[a.slice(2, eq)] = a.slice(eq + 1); continue; }
      if(/^--[\w-]+$/.test(a)){ opts[a.slice(2)] = true; continue; }
      if(/^-[A-Za-z]+$/.test(a)){ a.slice(1).split('').forEach(function(f){ flags[f] = true; }); continue; }
      rest.push(a);
    }
    return {f: flags, a: rest, n: numN, o: opts};
  }
  function chOpt(args, name){   // --name value | --name=value | -n value
    for(var i = 0; i < args.length; i++){
      if(args[i] === name) return args[i + 1];
      if(args[i].indexOf(name + '=') === 0) return args[i].slice(name.length + 1);
    }
    return null;
  }
  function chListDir(fs, abs){ var d = chGet(fs, abs); return d && d.t === 'd' ? Object.keys(d.k).sort() : []; }
  function chLsLong(name, node){
    var size = node.t === 'f' ? node.c.length : 4096, d = new Date(node.at || Date.now());
    return (node.t === 'd' ? 'd' : '-') + node.m + ' 1 learner learner ' + String(size).padStart(5) + ' ' + d.toLocaleDateString('en-US', {month: 'short'}) + ' ' + String(d.getDate()).padStart(2) + ' ' + chPad(d.getHours()) + ':' + chPad(d.getMinutes()) + ' ' + name;
  }
  function chWalk(fs, abs, fn){
    var n = chGet(fs, abs); if(!n) return;
    fn(abs, n);
    if(n.t === 'd') Object.keys(n.k).sort().forEach(function(k){ chWalk(fs, abs === '/' ? '/' + k : abs + '/' + k, fn); });
  }
  function chTable(rows){   // align columns like real CLIs do
    var w = [];
    rows.forEach(function(r){ r.forEach(function(c, i){ w[i] = Math.max(w[i] || 0, String(c).length); }); });
    return rows.map(function(r){ return r.map(function(c, i){ return i === r.length - 1 ? String(c) : String(c).padEnd(w[i] + 3); }).join(''); }).join('\n');
  }

  // ----- shell commands: (args, stdin) -> {out, err, html} -----
  var DP_CH_CMDS = {
    help: function(){
      var t = dpChState.mission ? dpChState.mission.topic : 'linux', extra = (DP_CH_HELP[t] || '');
      return {out: 'Everyday commands:\n  ls [-a -l] [path]   cd [path]   pwd   cat FILE   head/tail [-n N] FILE\n  grep [-i -n -v -c -r] TEXT FILE   find PATH -name NAME   wc [-l]   sort [-u -n -r]   uniq [-c]\n  cut -d X -f N   mkdir [-p]   touch   rm [-r]   mv   cp   chmod   echo TEXT [> FILE]\n  nano FILE (edit a file)   sed -i \'s/old/new/\' FILE   tree   clear   history\n' + (extra ? '\nFor this topic:\n' + extra + '\n' : '') + '\nMission: hint, submit ANSWER, reset\nPipes work too:  grep ERROR app.log | wc -l'};
    },
    pwd: function(){ return {out: dpChState.cwd}; },
    whoami: function(){ return {out: 'learner'}; },
    hostname: function(){ return {out: 'lab'}; },
    date: function(){ return {out: new Date().toUTCString()}; },
    echo: function(a){ return {out: a.join(' ')}; },
    clear: function(){ dpChState.lines = []; return {out: '', cleared: true}; },
    history: function(){ return {out: dpChState.hist.slice().reverse().map(function(h, i){ return String(i + 1).padStart(4) + '  ' + h; }).join('\n')}; },
    cd: function(a){
      var abs = chNorm(a[0] || '~', dpChState.cwd), n = chGet(dpChState.fs, abs);
      if(!n) return {err: 'cd: no such file or directory: ' + a[0]};
      if(n.t !== 'd') return {err: 'cd: not a directory: ' + a[0]};
      dpChState.cwd = abs; return {out: ''};
    },
    ls: function(args){
      var o = chFlags(args, ''), paths = o.a.length ? o.a : ['.'], blocks = [], htmlBlocks = [];
      paths.forEach(function(p){
        var abs = chNorm(p, dpChState.cwd), n = chGet(dpChState.fs, abs);
        if(!n){ blocks.push('ls: cannot access \'' + p + '\': No such file or directory'); htmlBlocks.push('<span class="t-err">' + dpEsc(blocks[blocks.length - 1]) + '</span>'); return; }
        var names = n.t === 'd' ? chListDir(dpChState.fs, abs).filter(function(x){ return o.f.a || x.charAt(0) !== '.'; }) : [p];
        if(n.t === 'd' && o.f.a) names = ['.', '..'].concat(names);
        var kid = function(x){ return n.t !== 'd' ? n : x === '.' ? n : x === '..' ? chGet(dpChState.fs, chNorm('..', abs)) : n.k[x]; };
        var head = paths.length > 1 && n.t === 'd' ? p + ':\n' : '';
        var tag = function(x){ var k = kid(x); return k && k.t === 'd' ? '<span class="t-dir">' + dpEsc(x) + '</span>' : k && k.m.charAt(2) === 'x' ? '<span class="t-exe">' + dpEsc(x) + '</span>' : dpEsc(x); };
        if(o.f.l){
          blocks.push(head + (n.t === 'd' ? 'total ' + names.length + '\n' : '') + names.map(function(x){ return chLsLong(x, kid(x)); }).join('\n'));
          htmlBlocks.push(dpEsc(head) + (n.t === 'd' ? 'total ' + names.length + '\n' : '') + names.map(function(x){ var line = chLsLong(x, kid(x)); return dpEsc(line.slice(0, line.length - x.length)) + tag(x); }).join('\n'));
        } else {
          blocks.push(head + names.join('  '));
          htmlBlocks.push(dpEsc(head) + names.map(tag).join('  '));
        }
      });
      return {out: blocks.join('\n\n'), html: htmlBlocks.join('\n\n')};
    },
    tree: function(a){
      var abs = chNorm(a[0] || '.', dpChState.cwd), root = chGet(dpChState.fs, abs);
      if(!root || root.t !== 'd') return {err: 'tree: ' + (a[0] || '.') + ': not a folder'};
      var out = [chShort(abs)];
      (function rec(n, pre){
        var ks = Object.keys(n.k).filter(function(x){ return x.charAt(0) !== '.'; }).sort();
        ks.forEach(function(k, i){ var last = i === ks.length - 1; out.push(pre + (last ? '└── ' : '├── ') + k + (n.k[k].t === 'd' ? '/' : '')); if(n.k[k].t === 'd') rec(n.k[k], pre + (last ? '    ' : '│   ')); });
      })(root, '');
      return {out: out.join('\n')};
    },
    cat: function(a, stdin){
      if(!a.length) return {out: (stdin || '').replace(/\n$/, '')};
      var out = [], err = [];
      a.forEach(function(p){ var n = chGet(dpChState.fs, chNorm(p, dpChState.cwd)); if(!n) err.push('cat: ' + p + ': No such file or directory'); else if(n.t === 'd') err.push('cat: ' + p + ': Is a directory'); else out.push(n.c.replace(/\n$/, '')); });
      return {out: out.join('\n'), err: err.join('\n')};
    },
    head: function(a, stdin){ return chHeadTail(a, stdin, true); },
    tail: function(a, stdin){ return chHeadTail(a, stdin, false); },
    grep: function(args, stdin){
      var o = chFlags(args, ''), pat = o.a[0], files = o.a.slice(1);
      if(pat === undefined) return {err: 'usage: grep [-i -n -v -c -r] TEXT [FILE...]'};
      var re = o.f.F ? chRegex(pat.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), o.f.i ? 'i' : '') : chRegex(o.f.E ? pat : chBre(pat), o.f.i ? 'i' : '');
      var sources = [], err = [];
      if(!files.length){ if(o.f.r || o.f.R) files = ['.']; else sources.push({name: '', text: stdin || ''}); }
      files.forEach(function(p){
        var abs = chNorm(p, dpChState.cwd), n = chGet(dpChState.fs, abs);
        if(!n){ err.push('grep: ' + p + ': No such file or directory'); return; }
        if(n.t === 'd'){ if(o.f.r || o.f.R) chWalk(dpChState.fs, abs, function(ap, x){ if(x.t === 'f') sources.push({name: chShort(ap).replace(/^~\//, ''), text: x.c}); }); else err.push('grep: ' + p + ': Is a directory'); return; }
        sources.push({name: p, text: n.c});
      });
      var multi = sources.length > 1 || o.f.r || o.f.R, out = [];
      sources.forEach(function(s){
        var cnt = 0;
        s.text.replace(/\n$/, '').split('\n').forEach(function(line, i){
          if(re.test(line) === !o.f.v){ cnt++; if(!o.f.c) out.push((multi ? s.name + ':' : '') + (o.f.n ? (i + 1) + ':' : '') + line); }
        });
        if(o.f.c) out.push((multi ? s.name + ':' : '') + cnt);
      });
      return {out: out.join('\n'), err: err.join('\n')};
    },
    find: function(args){
      var start = args[0] && args[0].charAt(0) !== '-' ? args.shift() : '.', name = null, type = null, ci = false;
      for(var i = 0; i < args.length; i++){ if(args[i] === '-name' || args[i] === '-iname'){ ci = args[i] === '-iname'; name = args[++i]; } else if(args[i] === '-type') type = args[++i]; }
      var abs = chNorm(start, dpChState.cwd);
      if(!chGet(dpChState.fs, abs)) return {err: 'find: \'' + start + '\': No such file or directory'};
      var re = name ? new RegExp(chGlobRe(name).source, ci ? 'i' : '') : null, out = [];
      chWalk(dpChState.fs, abs, function(ap, n){
        var base = ap.slice(ap.lastIndexOf('/') + 1) || '/';
        if(re && !re.test(base)) return;
        if(type && ((type === 'f') !== (n.t === 'f'))) return;
        out.push(start === '.' ? '.' + ap.slice(abs.length) || '.' : start.replace(/\/$/, '') + ap.slice(abs.length));
      });
      return {out: out.join('\n')};
    },
    wc: function(args, stdin){
      var o = chFlags(args, ''), res = [];
      var count = function(t){ t = t || ''; return {l: (t.match(/\n/g) || []).length + (t && !/\n$/.test(t) ? 1 : 0), w: (t.match(/\S+/g) || []).length, c: t.length}; };
      var fmt = function(c, name){ var only = o.f.l || o.f.w || o.f.c; var parts = only ? [o.f.l ? c.l : null, o.f.w ? c.w : null, o.f.c ? c.c : null].filter(function(x){ return x !== null; }) : [c.l, c.w, c.c]; return parts.join(' ') + (name ? ' ' + name : ''); };
      if(!o.a.length) return {out: fmt(count(stdin), '')};
      var err = [];
      o.a.forEach(function(p){ var n = chGet(dpChState.fs, chNorm(p, dpChState.cwd)); if(!n || n.t !== 'f') err.push('wc: ' + p + ': No such file'); else res.push(fmt(count(n.c), p)); });
      return {out: res.join('\n'), err: err.join('\n')};
    },
    sort: function(args, stdin){
      var o = chFlags(args, ''), text = o.a.length ? (chRead(o.a[0]) || '') : stdin || '';
      var lines = text.replace(/\n$/, '').split('\n').filter(function(x, i, arr){ return !(x === '' && arr.length === 1); });
      lines.sort(o.f.n ? function(a, b){ return parseFloat(a) - parseFloat(b); } : undefined);
      if(o.f.r) lines.reverse();
      if(o.f.u) lines = lines.filter(function(x, i){ return i === 0 || x !== lines[i - 1]; });
      return {out: lines.join('\n')};
    },
    uniq: function(args, stdin){
      var o = chFlags(args, ''), lines = (stdin || '').replace(/\n$/, '').split('\n'), out = [], prev = null, n = 0;
      lines.forEach(function(l){ if(l === prev) n++; else { if(prev !== null) out.push(o.f.c ? String(n).padStart(7) + ' ' + prev : prev); prev = l; n = 1; } });
      if(prev !== null && prev !== '') out.push(o.f.c ? String(n).padStart(7) + ' ' + prev : prev);
      return {out: out.join('\n')};
    },
    cut: function(args, stdin){
      var d = '\t', fields = null, files = [];
      for(var i = 0; i < args.length; i++){
        var a = args[i];
        if(a === '-d') d = args[++i]; else if(/^-d./.test(a)) d = a.slice(2);
        else if(a === '-f') fields = args[++i]; else if(/^-f./.test(a)) fields = a.slice(2);
        else files.push(a);
      }
      if(!fields) return {err: 'cut: you must specify a list of fields (-f)'};
      var want = fields.split(',').map(function(x){ return parseInt(x, 10); });
      var text = files.length ? (chRead(files[0]) || '') : stdin || '';
      return {out: text.replace(/\n$/, '').split('\n').map(function(l){ var p = l.split(d || ' '); return want.map(function(k){ return p[k - 1] || ''; }).join(d); }).join('\n')};
    },
    mkdir: function(args){
      var o = chFlags(args, ''), err = [];
      o.a.forEach(function(p){
        var abs = chNorm(p, dpChState.cwd);
        if(chGet(dpChState.fs, abs)){ if(!o.f.p) err.push('mkdir: cannot create directory \'' + p + '\': File exists'); return; }
        if(o.f.p){ var node = dpChState.fs; abs.split('/').filter(Boolean).forEach(function(part){ if(!node.k[part]) node.k[part] = chD(); node = node.k[part]; }); return; }
        var pr = chParent(dpChState.fs, abs);
        if(!pr.dir || pr.dir.t !== 'd') err.push('mkdir: cannot create directory \'' + p + '\': No such file or directory'); else pr.dir.k[pr.name] = chD();
      });
      return {out: '', err: err.join('\n')};
    },
    touch: function(args){
      var err = [];
      args.forEach(function(p){ var abs = chNorm(p, dpChState.cwd), n = chGet(dpChState.fs, abs); if(n){ n.at = Date.now(); return; } var pr = chParent(dpChState.fs, abs); if(!pr.dir || pr.dir.t !== 'd') err.push('touch: cannot touch \'' + p + '\': No such file or directory'); else pr.dir.k[pr.name] = chF(''); });
      return {out: '', err: err.join('\n')};
    },
    rm: function(args){
      var o = chFlags(args, ''), err = [];
      if(!o.a.length) return {err: 'rm: missing operand'};
      o.a.forEach(function(p){
        var abs = chNorm(p, dpChState.cwd), n = chGet(dpChState.fs, abs);
        if(!n){ if(!o.f.f) err.push('rm: cannot remove \'' + p + '\': No such file or directory'); return; }
        if(abs === '/' || abs === CH_HOME){ err.push('rm: refusing to remove \'' + p + '\''); return; }
        if(n.t === 'd' && !(o.f.r || o.f.R)){ err.push('rm: cannot remove \'' + p + '\': Is a directory'); return; }
        var pr = chParent(dpChState.fs, abs); delete pr.dir.k[pr.name];
      });
      return {out: '', err: err.join('\n')};
    },
    mv: function(a){ return chMoveCopy(a, true); },
    cp: function(a){ return chMoveCopy(a, false); },
    chmod: function(args){
      if(args.length < 2) return {err: 'chmod: missing operand'};
      var mode = args[0], err = [];
      args.slice(1).forEach(function(p){
        var n = chGet(dpChState.fs, chNorm(p, dpChState.cwd));
        if(!n){ err.push('chmod: cannot access \'' + p + '\': No such file or directory'); return; }
        if(/^[0-7]{3}$/.test(mode)){ n.m = mode.split('').map(function(d){ d = +d; return (d & 4 ? 'r' : '-') + (d & 2 ? 'w' : '-') + (d & 1 ? 'x' : '-'); }).join(''); return; }
        var ok = true;
        mode.split(',').forEach(function(part){
          var m = part.match(/^([ugoa]*)([+\-=])([rwx]*)$/); if(!m){ ok = false; return; }
          var who = m[1] || 'a', bits = n.m.split('');
          [['u', 0], ['g', 3], ['o', 6]].forEach(function(w){
            if(who.indexOf(w[0]) < 0 && who.indexOf('a') < 0) return;
            ['r', 'w', 'x'].forEach(function(b, k){ var idx = w[1] + k; if(m[2] === '=') bits[idx] = m[3].indexOf(b) > -1 ? b : '-'; else if(m[3].indexOf(b) > -1) bits[idx] = m[2] === '+' ? b : '-'; });
          });
          n.m = bits.join('');
        });
        if(!ok) err.push('chmod: invalid mode: \'' + mode + '\'');
      });
      return {out: '', err: err.join('\n')};
    },
    sed: function(args, stdin){
      var o = chFlags(args, ''), expr = o.a[0], file = o.a[1], p = chSedParse(expr || '');
      if(!p) return {err: 'sed: only \'s/old/new/\' (add g for every match) and \'/text/d\' (delete lines) work here'};
      var re = chRegex(chBre(p.pat, p.delim, o.f.E || o.f.r), (p.flags.indexOf('g') > -1 ? 'g' : '') + (p.flags.indexOf('i') > -1 || p.flags.indexOf('I') > -1 ? 'i' : ''));
      var sub = p.del ? function(t){ return t.split('\n').filter(function(l, i, arr){ return !(re.test(l) && !(i === arr.length - 1 && l === '')); }).join('\n'); }
        : function(t){ return t.split('\n').map(function(l){ return l.replace(re, p.rep); }).join('\n'); };
      if(!file) return {out: sub((stdin || '').replace(/\n$/, ''))};
      var n = chGet(dpChState.fs, chNorm(file, dpChState.cwd));
      if(!n || n.t !== 'f') return {err: 'sed: can\'t read ' + file + ': No such file or directory'};
      if(o.f.i){ n.c = sub(n.c); n.at = Date.now(); return {out: ''}; }
      return {out: sub(n.c).replace(/\n$/, '')};
    },
    nano: function(a){
      if(!a[0]) return {err: 'nano: give it a file name, like: nano notes.txt'};
      var abs = chNorm(a[0], dpChState.cwd), n = chGet(dpChState.fs, abs);
      if(n && n.t === 'd') return {err: 'nano: ' + a[0] + ' is a directory'};
      var pr = chParent(dpChState.fs, abs);
      if(!n && (!pr.dir || pr.dir.t !== 'd')) return {err: 'nano: ' + a[0] + ': No such directory'};
      setTimeout(function(){ dpChOpenEditor(abs); }, 0);
      return {out: ''};
    },
    sudo: function(a){ return a.length ? {err: 'learner is not in the sudoers file. You don\'t need sudo for any mission.'} : {err: 'usage: sudo COMMAND'}; },
    hint: function(){
      var m = dpChState.mission; if(!m) return {out: ''};
      var hs = chVal(m.hints, dpChState.v) || [];
      if(dpChState.hints >= hs.length) return {out: 'No more hints. You have got this!'};
      dpChState.hints++; dpChPaintBrief();
      return {html: '<span class="t-hint">Hint ' + dpChState.hints + ': ' + hs[dpChState.hints - 1] + '</span>', out: ''};
    },
    reset: function(){ dpChStart(dpChState.mission.tid, true); return {out: '', cleared: true}; },
    submit: function(a){
      var m = dpChState.mission, ans = chVal(m.answer, dpChState.v);
      if(ans === undefined || ans === null) return {out: 'This mission has nothing to submit: it finishes by itself once things look right.'};
      if(!a.length) return {err: 'usage: submit ANSWER'};
      var norm = function(s){ return String(s).trim().toLowerCase().replace(/\s+/g, ' ').replace(/^["']|["']$/g, ''); };
      var ok = [].concat(ans).some(function(x){ return norm(a.join(' ')) === norm(x); });
      if(ok){ dpChSolved(); return {html: '<span class="t-ok">✔ Correct! Mission complete.</span>', out: ''}; }
      return {html: '<span class="t-err">✘ Not quite. Keep looking.</span>', out: ''};
    }
  };
  DP_CH_CMDS.ll = function(a){ return DP_CH_CMDS.ls(['-la'].concat(a)); };
  DP_CH_CMDS.vi = DP_CH_CMDS.vim = DP_CH_CMDS.edit = DP_CH_CMDS.code = DP_CH_CMDS.nano;
  var DP_CH_HELP = {};   // extra help per topic (filled by the topic files)
  // grep and sed use "basic" regular expressions: ( ) { } + ? | are plain characters unless escaped.
  function chBre(p, delim, extended){
    var out = '';
    for(var i = 0; i < p.length; i++){
      var c = p.charAt(i);
      if(c === '\\' && i + 1 < p.length){
        var n = p.charAt(++i);
        if(n === delim) out += n.replace(/[.*+?^${}()|[\]\\\/]/g, '\\$&');
        else if(!extended && '(){}+?|'.indexOf(n) > -1) out += n;
        else out += '\\' + n;
        continue;
      }
      out += !extended && '(){}+?|'.indexOf(c) > -1 ? '\\' + c : c;
    }
    return out;
  }
  function chRegex(src, flags){ try { return new RegExp(src, flags); } catch(e){ return new RegExp(src.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), flags); } }
  // s/old/new/g  (any delimiter, \/ escapes it)  or  /text/d
  function chSedParse(expr){
    var parts = [], cur = '', d, i, del = false;
    if(expr.charAt(0) === 's' && expr.length > 1){ d = expr.charAt(1); i = 2; }
    else if(expr.charAt(0) === '/'){ d = '/'; i = 1; del = true; }
    else return null;
    for(; i < expr.length; i++){
      var c = expr.charAt(i);
      if(c === '\\' && i + 1 < expr.length){ cur += c + expr.charAt(++i); continue; }
      if(c === d){ parts.push(cur); cur = ''; if(parts.length === (del ? 1 : 2)){ i++; break; } continue; }
      cur += c;
    }
    var rest = expr.slice(i);
    if(del) return parts.length === 1 && rest === 'd' ? {del: true, pat: parts[0], delim: d, flags: ''} : null;
    if(parts.length < 2 || !/^[gIi]*$/.test(rest)) return null;
    var rep = '', r = parts[1];
    for(var k = 0; k < r.length; k++){
      var ch = r.charAt(k);
      if(ch === '\\' && k + 1 < r.length){ var nx = r.charAt(++k); rep += nx === 'n' ? '\n' : nx === 't' ? '\t' : /\d/.test(nx) ? '$' + nx : nx === '$' ? '$$' : nx; continue; }
      rep += ch === '&' ? '$&' : ch === '$' ? '$$' : ch;
    }
    return {pat: parts[0], rep: rep, delim: d, flags: rest};
  }
  function chHeadTail(args, stdin, head){
    var o = chFlags(args, 'n:'), n = o.n === null || isNaN(o.n) ? 10 : o.n, text = stdin || '';
    if(o.a.length){ var f = chRead(o.a[0]); if(f === null) return {err: (head ? 'head' : 'tail') + ': ' + o.a[0] + ': No such file'}; text = f; }
    var lines = text.replace(/\n$/, '').split('\n');
    return {out: (head ? lines.slice(0, n) : lines.slice(Math.max(0, lines.length - n))).join('\n')};
  }
  function chMoveCopy(args, move){
    var o = chFlags(args, ''), a = o.a, name = move ? 'mv' : 'cp';
    if(a.length < 2) return {err: name + ': missing destination'};
    var dest = chNorm(a[a.length - 1], dpChState.cwd), dn = chGet(dpChState.fs, dest), err = [];
    a.slice(0, -1).forEach(function(src){
      var sabs = chNorm(src, dpChState.cwd), sn = chGet(dpChState.fs, sabs);
      if(!sn){ err.push(name + ': cannot stat \'' + src + '\': No such file or directory'); return; }
      if(sn.t === 'd' && !move && !(o.f.r || o.f.R)){ err.push('cp: -r not specified; omitting directory \'' + src + '\''); return; }
      var target = dn && dn.t === 'd' ? {dir: dn, name: sabs.slice(sabs.lastIndexOf('/') + 1)} : chParent(dpChState.fs, dest);
      if(!target.dir || target.dir.t !== 'd'){ err.push(name + ': cannot move to \'' + a[a.length - 1] + '\': No such directory'); return; }
      target.dir.k[target.name] = move ? sn : JSON.parse(JSON.stringify(sn));
      if(move){ var sp = chParent(dpChState.fs, sabs); if(sp.dir.k[sp.name] === sn && !(sp.dir === target.dir && sp.name === target.name)) delete sp.dir.k[sp.name]; }
    });
    return {out: '', err: err.join('\n')};
  }

  // ----- running a command line -----
  function dpChRun(line){
    var raw = line.trim();
    if(!raw) return {out: ''};
    var segs = [], cur = '', q = null;
    for(var i = 0; i < raw.length; i++){ var c = raw.charAt(i); if(q){ if(c === q) q = null; cur += c; continue; } if(c === '"' || c === "'"){ q = c; cur += c; continue; } if(c === '|'){ segs.push(cur); cur = ''; continue; } cur += c; }
    segs.push(cur);
    var redirect = null, last = segs[segs.length - 1], m = last.match(/^(.*?)(>>?)\s*(\S+)\s*$/);
    if(m && !/["']/.test(m[3]) && !/\s-[-\w]*$/.test(m[1])){ segs[segs.length - 1] = m[1]; redirect = {append: m[2] === '>>', path: m[3]}; }
    var stdin = null, res = {out: ''}, errs = [];
    for(var s = 0; s < segs.length; s++){
      var toks = chTokens(segs[s]);
      if(!toks.length) return {err: 'syntax error near unexpected token `|\''};
      var cmd = toks[0].v, args = [];
      toks.slice(1).forEach(function(t){ (t.q ? [t.v] : chExpand(t.v, dpChState.cwd, dpChState.fs)).forEach(function(x){ args.push(x); }); });
      var fn = DP_CH_CMDS[cmd];
      if(!fn) return {err: cmd + ': command not found' + (/^(less|more|man|apt|yum|ssh|top|htop)$/.test(cmd) ? ' (not available in this lab)' : '. Type help for the list.')};
      res = fn(args, stdin) || {out: ''};
      if(res.err) errs.push(res.err);
      stdin = (res.out || '') + (res.out ? '\n' : '');
    }
    if(redirect){
      var abs = chNorm(redirect.path, dpChState.cwd), n = chGet(dpChState.fs, abs), text = (res.out || '') + (res.out ? '\n' : '');
      if(n && n.t === 'd') return {err: 'bash: ' + redirect.path + ': Is a directory'};
      if(n){ n.c = redirect.append ? n.c + text : text; n.at = Date.now(); }
      else { var pr = chParent(dpChState.fs, abs); if(!pr.dir || pr.dir.t !== 'd') return {err: 'bash: ' + redirect.path + ': No such file or directory'}; pr.dir.k[pr.name] = chF(text); }
      return {out: '', err: errs.join('\n')};
    }
    return {out: res.out, html: segs.length === 1 ? res.html : null, err: errs.join('\n'), cleared: res.cleared};
  }

  // ================= UI =================
  var dpChState = {mission: null, topic: null, fs: null, world: {}, v: {}, cwd: CH_HOME, hist: [], hi: -1, hints: 0, solved: false, lines: []};
  function dpChTopicStats(id){
    var picks = dpChPicks(id), st = dpChTopicState(id);
    var done = picks.filter(function(t){ return st.done[t.tid]; }).length;
    var byLevel = DP_CH_LEVELS.map(function(lv){ var ls = picks.filter(function(t){ return t.level === lv[0]; }); return {lv: lv, total: ls.length, done: ls.filter(function(t){ return st.done[t.tid]; }).length}; });
    return {picks: picks, done: done, total: picks.length, byLevel: byLevel};
  }
  function dpChLogo(id, size){ var t = dpChTopic(id); return typeof catIcon === 'function' ? catIcon(t.name, size || 'lg') : ''; }
  function dpRenderChallenges(){
    var root = document.getElementById('chRoot'); if(!root) return;
    if(dpChState.mission){ dpChPaintMission(); return; }
    if(dpChState.topic){ dpChPaintTopic(); return; }
    var all = DP_CH_TOPICS.map(function(t){ return {t: t, s: dpChTopicStats(t.id)}; });
    var doneNow = all.reduce(function(a, x){ return a + x.s.done; }, 0), totalNow = all.reduce(function(a, x){ return a + x.s.total; }, 0);
    var xp = Object.keys(dpCh.ever).reduce(function(a, tid){ var t = DP_CH_POOL.filter(function(p){ return p.tid === tid; })[0]; return a + (t ? DP_CH_XP[t.level] : 20); }, 0);
    var cleared = all.filter(function(x){ return x.s.done === x.s.total; }).length;
    var nextUp = all.filter(function(x){ return x.s.done && x.s.done < x.s.total; })[0] || all.filter(function(x){ return !x.s.done; })[0];
    root.innerHTML =
      '<div class="chx-hero">' +
        '<div class="chx-copy"><span class="chx-kicker"><i></i>Hands-on labs</span>' +
          '<h1>Break things.<br><span>Fix them for real.</span></h1>' +
          '<p>Every challenge drops you onto a pretend server with a real problem: a crashing container, a leaked secret in git, a pod stuck in CrashLoopBackOff. You solve it with the same commands you would use at work.</p>' +
          '<div class="chx-cta">' + (nextUp ? '<button type="button" class="btn btn-grad" data-ch-topic="' + nextUp.t.id + '">' + (nextUp.s.done ? 'Continue ' + nextUp.t.name : 'Start with ' + nextUp.t.name) + ' ' + DP_ICONS.arrow + '</button>' : '') +
            '<span class="chx-note">' + DP_ICONS.check + 'Hints in every mission · XP the first time you solve one</span></div>' +
        '</div>' +
        '<div class="chx-term" aria-hidden="true"><div class="chx-term-bar"><i></i><i></i><i></i><span>prod-web-01</span></div><div class="chx-term-body" id="chxDemo"></div></div>' +
      '</div>' +
      '<div class="chx-stats">' +
        '<div><b>' + doneNow + '<small> / ' + totalNow + '</small></b><span>missions in your current sets</span></div>' +
        '<div><b>' + dpChDoneCount() + '</b><span>solved all time</span></div>' +
        '<div><b>' + dpAdmNumSafe(xp) + '</b><span>XP from challenges</span></div>' +
        '<div><b>' + cleared + '<small> / ' + DP_CH_TOPICS.length + '</small></b><span>topics cleared</span></div>' +
      '</div>' +
      '<div class="chx-head"><h2>Pick a topic</h2><p>Each topic has ' + CH_PER_LEVEL * 3 + ' missions across three levels. Finished one? Hit <b>New set</b> on the topic for fresh missions.</p></div>' +
      '<div class="chx-grid">' + all.map(function(x, k){
        var t = x.t, s = x.s, pct = Math.round(s.done / s.total * 100);
        return '<button type="button" class="chx-card' + (s.done === s.total ? ' cleared' : '') + '" data-ch-topic="' + t.id + '" style="--tc:' + t.color + '; animation-delay:' + (k * 0.04) + 's">' +
          '<span class="chx-card-top"><span class="chx-logo">' + dpChLogo(t.id) + '</span>' + (s.done === s.total ? '<span class="chx-badge">' + DP_ICONS.check + 'Cleared</span>' : s.done ? '<span class="chx-badge on">In progress</span>' : '') + '</span>' +
          '<b class="chx-name">' + t.name + '</b><span class="chx-blurb">' + t.blurb + '</span>' +
          '<code class="chx-tools">' + t.tools + '</code>' +
          '<span class="chx-levels">' + s.byLevel.map(function(l){ var dots = ''; for(var i = 0; i < l.total; i++) dots += '<i class="' + (i < l.done ? 'on' : '') + '"></i>'; return '<span title="' + l.lv[1] + ': ' + l.done + ' of ' + l.total + '" style="--lc:' + l.lv[2] + '">' + dots + '</span>'; }).join('') + '</span>' +
          '<span class="chx-foot"><span class="chx-bar"><i style="width:' + pct + '%"></i></span><em>' + s.done + '/' + s.total + '</em></span></button>';
      }).join('') + '</div>';
    dpChDemoStart();
  }
  function dpAdmNumSafe(n){ try { return Number(n).toLocaleString(); } catch(e){ return String(n); } }

  // A little terminal in the hero that plays a few missions on repeat (clock-driven, like the home page).
  var DP_CHX_DEMO = [
    ['$ kubectl get pods', 'api-7d9f   0/1   CrashLoopBackOff   5', '$ kubectl logs api-7d9f', 'Error: DATABASE_URL is not set', '$ submit DATABASE_URL', '✔ Mission complete  +30 XP'],
    ['$ git log --oneline', 'a41c9e2 add payment config', '$ git show a41c9e2 | grep KEY', '+STRIPE_KEY=sk_live_93fd', '$ submit sk_live_93fd', '✔ Mission complete  +30 XP'],
    ['$ docker ps -a', 'worker   Exited (137) 2 min ago', '$ docker start worker', 'worker', '$ docker ps', '✔ Mission complete  +40 XP']
  ];
  var dpChxTimer = null;
  function dpChDemoStart(){
    clearInterval(dpChxTimer);
    var paint = function(){
      var el = document.getElementById('chxDemo'); if(!el){ clearInterval(dpChxTimer); return; }
      var t = Date.now() / 1000, cycle = 11, k = Math.floor(t / cycle) % DP_CHX_DEMO.length, s = DP_CHX_DEMO[k], p = t % cycle;
      var shown = Math.min(s.length, Math.floor(p / 1.4) + 1);
      el.innerHTML = s.slice(0, shown).map(function(l){ return '<div class="' + (l.charAt(0) === '$' ? 'c' : l.charAt(0) === '✔' ? 'ok' : /Error|Crash|Exited|KEY/.test(l) ? 'bad' : 'o') + '">' + dpEsc(l) + '</div>'; }).join('') + (shown < s.length || p < cycle - 1.5 ? '<span class="caret"></span>' : '');
    };
    paint(); dpChxTimer = setInterval(paint, 250);
  }

  function dpChPaintTopic(){
    var root = document.getElementById('chRoot'), t = dpChTopic(dpChState.topic), s = dpChTopicStats(t.id), st = dpChTopicState(t.id);
    var C = 2 * Math.PI * 30;
    root.innerHTML = '<button type="button" class="exam-back" data-ch-home><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="11 18 5 12 11 6"/></svg>All topics</button>' +
      '<div class="chx-topic-head" style="--tc:' + t.color + '"><span class="chx-logo big">' + dpChLogo(t.id) + '</span>' +
        '<div class="chx-th-copy"><span class="chx-kicker"><i></i>' + t.name + ' challenges</span><h1>' + t.name + '</h1><p>' + t.blurb + ' Uses <code>' + t.tools + '</code>.</p></div>' +
        '<div class="chx-th-side"><div class="chx-ring"><svg viewBox="0 0 70 70"><circle cx="35" cy="35" r="30" class="bg"/><circle cx="35" cy="35" r="30" class="fg" style="stroke-dasharray:' + C.toFixed(1) + ';stroke-dashoffset:' + (C * (1 - s.done / s.total)).toFixed(1) + '"/></svg><b>' + s.done + '<small>/' + s.total + '</small></b></div>' +
          '<button type="button" class="btn btn-sm chx-reset" data-ch-newset="' + t.id + '"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36"/><polyline points="21 3 21 9 15 9"/></svg>New set</button></div>' +
      '</div>' +
      '<div class="chx-path">' + DP_CH_LEVELS.map(function(lv){
        var ms = s.picks.filter(function(m){ return m.level === lv[0]; });
        return '<div class="chx-lane" style="--lv:' + lv[2] + '"><header><span class="chx-lane-dot"></span><b>' + lv[1] + '</b><em>+' + DP_CH_XP[lv[0]] + ' XP each</em></header>' +
          ms.map(function(m){
            var ok = !!st.done[m.tid], built = dpChBuild(m);
            return '<button type="button" class="chx-mission' + (ok ? ' done' : '') + '" data-ch-open="' + m.tid + '"><span class="chx-mnum">' + (ok ? DP_ICONS.check : (s.picks.indexOf(m) + 1)) + '</span>' +
              '<span class="chx-mtxt"><b>' + dpEsc(chVal(m.title, built.v)) + '</b><small>' + dpEsc(chVal(m.teaser, built.v) || '') + '</small></span>' +
              '<span class="chx-kind ' + (m.answer ? 'find' : 'fix') + '">' + (m.answer ? 'Find it' : 'Fix it') + '</span></button>';
          }).join('') + '</div>';
      }).join('') + '</div>' +
      '<p class="ch-foot">Missions and all their details are generated for you. <b>New set</b> gives you a fresh mix; XP is only given the first time you solve each kind of mission.</p>';
  }
  function dpChNewSet(id){
    var t = dpChTopic(id);
    dpOpenModal('<h3 id="appModalTitle">New ' + t.name + ' challenges?</h3><p class="modal-sub">Your progress on this topic\'s current set is cleared and you get a fresh mix of missions with new details. XP you already earned stays.</p>' +
      '<div class="modal-actions"><button type="button" class="btn" data-ch-cancel>Keep this set</button><button type="button" class="btn btn-grad" data-ch-newset-go="' + id + '">Give me new ones</button></div>');
  }
  function dpChStart(tid, keepOpen){
    var m = DP_CH_POOL.filter(function(t){ return t.tid === tid; })[0]; if(!m) return;
    var b = dpChBuild(m), st = dpChTopicState(m.topic);
    dpChState = {mission: m, topic: m.topic, fs: b.fs, world: b.world, v: b.v, cwd: b.cwd, hist: keepOpen ? dpChState.hist : [], hi: -1, hints: 0, solved: false, lines: [], wasDone: !!st.done[m.tid]};
    dpChPrint('<span class="t-dim">Mission: ' + dpEsc(chVal(m.title, b.v)) + '. Type <b>help</b> for commands, <b>hint</b> if you get stuck.</span>');
    dpChPaintMission();
    dpRouteChanged();
  }
  function dpChPrint(html){ dpChState.lines.push(html); if(dpChState.lines.length > 500) dpChState.lines.splice(0, dpChState.lines.length - 500); }
  function dpChPrompt(){ return '<span class="t-user">learner@lab</span>:<span class="t-path">' + dpEsc(chShort(dpChState.cwd)) + '</span>$'; }
  function dpChPaintMission(){
    var root = document.getElementById('chRoot'), m = dpChState.mission; if(!root || !m) return;
    if(!document.getElementById('chTerm')){
      root.innerHTML = '<button type="button" class="exam-back" data-ch-back><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="11 18 5 12 11 6"/></svg>' + dpEsc(dpChTopic(m.topic).name) + ' challenges</button>' +
        '<div class="ch-play"><aside class="ch-brief" id="chBrief"></aside>' +
        '<div class="ch-term-wrap"><div class="ch-term-bar"><i></i><i></i><i></i><span>learner@lab: bash</span></div><div class="ch-term" id="chTerm"><div id="chOut"></div><label class="ch-inline"><span id="chPrompt"></span><input id="chIn" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Terminal input"></label></div>' +
        '<div class="ch-editor" id="chEditor" hidden></div></div></div>';
    }
    dpChPaintBrief();
    document.getElementById('chOut').innerHTML = dpChState.lines.map(function(l){ return '<div class="t-line">' + l + '</div>'; }).join('');
    document.getElementById('chPrompt').innerHTML = dpChPrompt();
    var term = document.getElementById('chTerm'); term.scrollTop = term.scrollHeight;
    var inp = document.getElementById('chIn');
    if(document.getElementById('chEditor').hidden) setTimeout(function(){ try { inp.focus({preventScroll: true}); } catch(e){} }, 30);
  }
  function dpChPaintBrief(){
    var b = document.getElementById('chBrief'), m = dpChState.mission; if(!b || !m) return;
    var lv = DP_CH_LEVELS.filter(function(l){ return l[0] === m.level; })[0], picks = dpChPicks(m.topic), idx = picks.indexOf(m), st = dpChTopicState(m.topic);
    var next = picks.filter(function(p, i){ return i > idx && !st.done[p.tid]; })[0] || picks.filter(function(p){ return !st.done[p.tid] && p !== m; })[0];
    var v = dpChState.v, hs = chVal(m.hints, v) || [];
    b.style.setProperty('--lv', lv[2]);
    b.innerHTML = '<span class="ch-tag">' + dpEsc(dpChTopic(m.topic).name) + ' · ' + lv[1] + (idx > -1 ? ' · ' + (idx + 1) + ' of ' + picks.length : '') + (dpChState.wasDone ? ' · done before' : '') + '</span>' +
      '<h2>' + dpEsc(chVal(m.title, v)) + '</h2><p>' + chVal(m.brief, v) + '</p>' +
      '<div class="ch-task"><b>Your task</b><p>' + chVal(m.task, v) + '</p></div>' +
      (dpChState.solved ? '<div class="ch-win"><span>' + DP_ICONS.trophy + '</span><div><b>Mission complete!</b><small>' + (dpChState.awarded ? '+' + DP_CH_XP[m.level] + ' XP' : 'No XP this time: you solved this kind before.') + '</small></div></div>' +
        '<div class="ch-btns">' + (next ? '<button type="button" class="btn btn-grad" data-ch-open="' + next.tid + '">Next: ' + dpEsc(chVal(next.title, dpChBuild(next).v)) + ' ' + DP_ICONS.arrow + '</button>' : '<button type="button" class="btn btn-grad" data-ch-back>Set complete! Back to ' + dpEsc(dpChTopic(m.topic).name) + '</button>') + '</div>'
      : '<div class="ch-hints">' + hs.slice(0, dpChState.hints).map(function(h, i){ return '<div class="ch-hint"><b>Hint ' + (i + 1) + '</b> ' + h + '</div>'; }).join('') +
        (dpChState.hints < hs.length ? '<button type="button" class="btn btn-sm" data-ch-hint>' + DP_ICONS.eye + 'Show a hint (' + (hs.length - dpChState.hints) + ' left)</button>' : '') + '</div>' +
        '<div class="ch-btns"><button type="button" class="btn btn-sm" data-ch-reset>Restart this mission</button></div>');
  }
  function dpChSolved(){
    if(dpChState.solved) return;
    dpChState.solved = true;
    var m = dpChState.mission, st = dpChTopicState(m.topic), first = !dpCh.ever[m.tid];
    dpChState.awarded = first;
    st.done[m.tid] = st.done[m.tid] || Date.now();
    if(first){ dpCh.ever[m.tid] = Date.now(); dpStat('challenges'); }
    dpChSaveProg();
    if(first) dpAwardXp(DP_CH_XP[m.level], 'Challenge: ' + chVal(m.title, dpChState.v), 'challenge:' + m.tid);
    dpChPaintBrief();
  }
  function dpChCheck(){
    var m = dpChState.mission;
    if(!m || !m.check || dpChState.solved) return;
    var ok = false;
    try { ok = m.check({fs: dpChState.fs, world: dpChState.world, v: dpChState.v, read: function(p){ var n = chGet(dpChState.fs, chNorm(p, CH_HOME)); return n && n.t === 'f' ? n.c : null; }}); } catch(e){}
    if(ok){ dpChPrint('<span class="t-ok">✔ That did it. Mission complete!</span>'); dpChSolved(); }
  }
  function dpChExec(line){
    var inp = document.getElementById('chIn');
    dpChPrint('<span class="t-cmd">' + dpChPrompt() + ' ' + dpEsc(line) + '</span>');
    if(line.trim()){ dpChState.hist.unshift(line); if(dpChState.hist.length > 100) dpChState.hist.pop(); }
    dpChState.hi = -1;
    var r;
    try { r = dpChRun(line); } catch(e){ r = {err: 'bash: something went wrong running that'}; if(window.console) console.error(e); }
    if(r.cleared && !r.out){ dpChPaintMission(); if(inp) inp.value = ''; return; }
    if(r.html) dpChPrint(r.html); else if(r.out) dpChPrint(dpEsc(r.out));
    if(r.err) dpChPrint('<span class="t-err">' + dpEsc(r.err) + '</span>');
    dpChCheck();
    if(inp) inp.value = '';
    dpChPaintMission();
  }
  // ----- nano: a small editor over the terminal -----
  function dpChOpenEditor(abs){
    var ed = document.getElementById('chEditor'); if(!ed) return;
    var n = chGet(dpChState.fs, abs);
    ed.innerHTML = '<div class="che-bar"><span>nano</span><b>' + dpEsc(chShort(abs)) + '</b><em id="cheState">' + (n ? '' : 'new file') + '</em></div>' +
      '<textarea id="cheText" spellcheck="false" autocapitalize="off" autocorrect="off">' + dpEsc(n ? n.c : '') + '</textarea>' +
      '<div class="che-foot"><button type="button" class="btn btn-sm btn-grad" data-che-save>Save <kbd>Ctrl+S</kbd></button><button type="button" class="btn btn-sm" data-che-close>Close <kbd>Esc</kbd></button><span>Edits the file on the lab server.</span></div>';
    ed.hidden = false; ed.setAttribute('data-path', abs);
    setTimeout(function(){ var ta = document.getElementById('cheText'); if(ta){ ta.focus(); ta.setSelectionRange(0, 0); } }, 30);
  }
  function dpChEditorSave(){
    var ed = document.getElementById('chEditor'), ta = document.getElementById('cheText'); if(!ed || !ta) return;
    var abs = ed.getAttribute('data-path'), n = chGet(dpChState.fs, abs), text = ta.value;
    if(text && !/\n$/.test(text)) text += '\n';
    if(n){ n.c = text; n.at = Date.now(); } else { var pr = chParent(dpChState.fs, abs); if(pr.dir) pr.dir.k[pr.name] = chF(text); }
    var s = document.getElementById('cheState'); if(s) s.textContent = 'Saved ' + text.split('\n').length + ' lines';
    ed.setAttribute('data-saved', '1');
  }
  function dpChEditorClose(){
    var ed = document.getElementById('chEditor'); if(!ed || ed.hidden) return;
    var saved = ed.getAttribute('data-saved');
    ed.hidden = true; ed.removeAttribute('data-saved');
    if(saved) dpChPrint('<span class="t-dim">[ Saved ' + dpEsc(chShort(ed.getAttribute('data-path'))) + ' ]</span>');
    dpChCheck();
    dpChPaintMission();
  }
  function dpChComplete(inp){
    var v = inp.value, pos = inp.selectionStart, before = v.slice(0, pos), m = before.match(/(\S*)$/), word = m ? m[1] : '';
    var first = before.trim().indexOf(' ') < 0 && !/\s$/.test(before);
    var opts = [];
    if(first) opts = Object.keys(DP_CH_CMDS).filter(function(c){ return c.indexOf(word) === 0; });
    else {
      var slash = word.lastIndexOf('/'), dirPart = slash > -1 ? word.slice(0, slash + 1) : '', stem = word.slice(slash + 1);
      var dir = chGet(dpChState.fs, chNorm(dirPart || '.', dpChState.cwd));
      if(dir && dir.t === 'd') opts = Object.keys(dir.k).filter(function(n){ return n.indexOf(stem) === 0 && (stem.charAt(0) === '.' || n.charAt(0) !== '.'); }).map(function(n){ return dirPart + n + (dir.k[n].t === 'd' ? '/' : ''); });
      var w = dpChState.world || {};
      if(!opts.length && w.names) opts = w.names().filter(function(n){ return n.indexOf(word) === 0; });
    }
    if(opts.length === 1){ var add = opts[0] + (first || !/\/$/.test(opts[0]) ? ' ' : ''); inp.value = before.slice(0, before.length - word.length) + add + v.slice(pos); var at = pos - word.length + add.length; inp.setSelectionRange(at, at); }
    else if(opts.length > 1){
      var common = opts.reduce(function(a, b){ var i = 0; while(i < a.length && a.charAt(i) === b.charAt(i)) i++; return a.slice(0, i); });
      if(common.length > word.length) inp.value = before.slice(0, before.length - word.length) + common + v.slice(pos);
      else { dpChPrint('<span class="t-cmd">' + dpChPrompt() + ' ' + dpEsc(v) + '</span>'); dpChPrint(dpEsc(opts.slice(0, 40).join('  '))); dpChPaintMission(); inp.value = v; }
    }
  }
  document.addEventListener('keydown', function(e){
    if(e.target.id === 'cheText'){
      if((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's'){ e.preventDefault(); dpChEditorSave(); return; }
      if(e.key === 'Escape' || ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'x')){ e.preventDefault(); e.stopPropagation(); dpChEditorClose(); return; }
      if(e.key === 'Tab'){ e.preventDefault(); var ta = e.target, s = ta.selectionStart; ta.value = ta.value.slice(0, s) + '  ' + ta.value.slice(ta.selectionEnd); ta.setSelectionRange(s + 2, s + 2); }
      return;
    }
    if(e.target.id !== 'chIn') return;
    var inp = e.target;
    if(e.key === 'Enter'){ e.preventDefault(); dpChExec(inp.value); return; }
    if(e.key === 'Tab'){ e.preventDefault(); dpChComplete(inp); return; }
    if(e.key === 'ArrowUp' && dpChState.hist.length){ e.preventDefault(); dpChState.hi = Math.min(dpChState.hist.length - 1, dpChState.hi + 1); inp.value = dpChState.hist[dpChState.hi]; return; }
    if(e.key === 'ArrowDown'){ e.preventDefault(); dpChState.hi = Math.max(-1, dpChState.hi - 1); inp.value = dpChState.hi < 0 ? '' : dpChState.hist[dpChState.hi]; return; }
    if(e.key === 'l' && e.ctrlKey){ e.preventDefault(); dpChState.lines = []; dpChPaintMission(); }
  }, true);
  document.addEventListener('click', function(e){
    var b;
    if((b = e.target.closest('[data-ch-topic]'))){ dpChState = {mission: null, topic: b.getAttribute('data-ch-topic'), lines: [], hist: []}; dpRenderChallenges(); dpRouteChanged(); window.scrollTo({top: 0, behavior: 'smooth'}); return; }
    if(e.target.closest('[data-ch-home]')){ dpChState = {mission: null, topic: null, lines: [], hist: []}; dpRenderChallenges(); dpRouteChanged(); window.scrollTo({top: 0, behavior: 'smooth'}); return; }
    if((b = e.target.closest('[data-ch-open]'))){ dpChStart(b.getAttribute('data-ch-open')); window.scrollTo({top: 0, behavior: 'smooth'}); return; }
    if(e.target.closest('[data-ch-back]')){ var tp = dpChState.topic; dpChState = {mission: null, topic: tp, lines: [], hist: []}; dpRenderChallenges(); dpRouteChanged(); window.scrollTo({top: 0, behavior: 'smooth'}); return; }
    if((b = e.target.closest('[data-ch-newset]'))){ dpChNewSet(b.getAttribute('data-ch-newset')); return; }
    if((b = e.target.closest('[data-ch-newset-go]'))){
      var id = b.getAttribute('data-ch-newset-go'), old = dpChTopicState(id).seed, seed;
      do { seed = 1 + Math.floor(Math.random() * 2e9); } while(seed === old);
      dpCh.topics[id] = {seed: seed, since: Date.now(), done: {}}; dpChSaveProg();
      dpCloseModal(); dpRenderChallenges(); return;
    }
    if(e.target.closest('[data-ch-cancel]')){ dpCloseModal(); return; }
    if(e.target.closest('[data-ch-hint]')){ dpChExec('hint'); return; }
    if(e.target.closest('[data-ch-reset]')){ dpChStart(dpChState.mission.tid, true); dpChPrint('<span class="t-dim">Mission restarted. Everything is back to how it began.</span>'); dpChPaintMission(); return; }
    if(e.target.closest('[data-che-save]')){ dpChEditorSave(); return; }
    if(e.target.closest('[data-che-close]')){ dpChEditorClose(); return; }
    if(e.target.closest('#chTerm') && !window.getSelection().toString()){ var i = document.getElementById('chIn'); if(i) i.focus({preventScroll: true}); }
  });
  // Kept for older callers.
  function dpRenderDrills(){ dpRenderChallenges(); }
  if(/^(localhost|127\.0\.0\.1)$/.test(location.hostname)){
    window.__dpCh = {pool: function(){ return DP_CH_POOL.map(function(t){ return t.tid; }); }, run: function(tid, cmds){ dpChStart(tid); cmds.forEach(dpChExec); return {solved: dpChState.solved, out: document.getElementById('chOut') ? document.getElementById('chOut').innerText : ''}; },
      v: function(){ return dpChState.v; }, edit: function(path, text){ var n = chGet(dpChState.fs, chNorm(path, dpChState.cwd)); if(n) n.c = text; else chPut(dpChState.fs, chNorm(path, dpChState.cwd), text); dpChCheck(); return dpChState.solved; },
      py: function(src){ return chPyRun(src); },
      run2: function(line){ var n0 = dpChState.lines.length; dpChExec(line); var d = document.createElement('div'); d.innerHTML = dpChState.lines.slice(n0 + 1).join('\n'); return d.textContent; },
      solved: function(){ return !!dpChState.solved; },
      seed: function(topic, s){ dpCh.topics[topic] = {seed: s, since: Date.now(), done: {}}; dpChSaveProg(); return dpChPicks(topic).map(function(t){ return t.tid; }); },
      info: function(){ return DP_CH_POOL.map(function(t){ var b = dpChBuild(t); return {tid: t.tid, find: t.answer !== undefined, v: b.v, hints: chVal(t.hints, b.v), answer: t.answer !== undefined ? chVal(t.answer, b.v) : null}; }); }};
  }
