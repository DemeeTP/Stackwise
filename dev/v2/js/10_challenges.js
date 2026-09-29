
  // ---------- Challenges: missions in a pretend Linux terminal ----------
  // Each mission builds a small file system; you solve it with real commands (ls, cd, cat, grep,
  // find, chmod, rm, mv, pipes...). Some end when you `submit` the code you found, others finish by
  // themselves once the files look right. Progress: fn-challenges-v1 {done: {id: time}}.
  var CH_KEY = 'fn-challenges-v1', CH_HOME = '/home/learner';
  var dpCh = dpLoad(CH_KEY, {}) || {};
  if(!dpCh.done || typeof dpCh.done !== 'object') dpCh.done = {};
  var dpChState = {mission: null, fs: null, cwd: CH_HOME, hist: [], hi: -1, hints: 0, solved: false, lines: []};
  var DP_CH_LEVELS = [['beginner', 'Beginner', 'Moving around and reading files', '#22C55E'], ['intermediate', 'Intermediate', 'Searching, counting and permissions', '#F59E0B'], ['advanced', 'Advanced', 'Pipes, logs and cleaning up', '#EF4444']];
  var DP_CH_XP = {beginner: 20, intermediate: 30, advanced: 40};

  // ----- tiny file system -----
  function chF(content, mode){ return {t: 'f', c: content || '', m: mode || 'rw-r--r--', at: Date.now()}; }
  function chD(kids){ return {t: 'd', k: kids || {}, m: 'rwxr-xr-x', at: Date.now()}; }
  function chBase(extraHome, extraRoot){
    var home = Object.assign({'.bashrc': chF('# ~/.bashrc\nalias ll="ls -la"\n')}, extraHome || {});
    var root = {home: chD({learner: chD(home)}), etc: chD({hostname: chF('lab\n'), passwd: chF('root:x:0:0:root:/root:/bin/bash\nlearner:x:1000:1000::/home/learner:/bin/bash\n')}), tmp: chD(), var: chD({log: chD()}), srv: chD()};
    Object.keys(extraRoot || {}).forEach(function(k){ root[k] = extraRoot[k]; });
    return chD(root);
  }
  function chLines(n, fn){ var a = []; for(var i = 0; i < n; i++) a.push(fn(i)); return a.join('\n') + '\n'; }
  function chPad(n){ return (n < 10 ? '0' : '') + n; }

  // ----- the missions -----
  var DP_MISSIONS = [
    {id: 'first-look', level: 'beginner', title: 'First look around', brief: 'You just logged in to a new server. Somewhere in your home folder is a welcome message with a code in it.',
      task: 'Find the code and send it with <code>submit CODE</code>.', answer: 'PENGUIN-42',
      hints: ['<code>ls</code> lists the files in the folder you are in.', '<code>cat welcome.txt</code> prints a file.'],
      fs: function(){ return chBase({'welcome.txt': chF('Welcome to the lab server!\nYour first code is: PENGUIN-42\n'), 'todo.md': chF('- learn ls\n- learn cat\n')}); }},
    {id: 'hidden', level: 'beginner', title: 'Hidden in plain sight', brief: 'The last admin left a note for you, but <code>ls</code> shows nothing useful. On Linux, files whose names start with a dot are hidden.',
      task: 'Find the hidden note, read the code, and <code>submit</code> it.', answer: 'DOTFILE-7',
      hints: ['<code>ls -a</code> shows hidden files too.', 'The note is called <code>.secret_note</code>. Read it with <code>cat</code>.'],
      fs: function(){ return chBase({'readme.txt': chF('Nothing to see here... or is there?\n'), '.secret_note': chF('Nice find. The code is DOTFILE-7\n')}); }},
    {id: 'deep-dive', level: 'beginner', title: 'Go deeper', brief: 'The web app keeps its settings a few folders down inside <code>projects</code>. A teammate left the code in a notes file next to the config.',
      task: 'Move into the right folder, read the notes, and <code>submit</code> the code.', answer: 'NESTED-19',
      hints: ['<code>cd projects</code> moves into a folder, <code>cd ..</code> goes back up, <code>pwd</code> tells you where you are.', 'Try <code>cd projects/webapp/config</code> then <code>ls</code>.', '<code>cat notes.txt</code>'],
      fs: function(){ return chBase({projects: chD({blog: chD({'index.html': chF('<h1>blog</h1>\n')}), webapp: chD({src: chD({'app.py': chF('print("hi")\n')}), config: chD({'app.yml': chF('port: 8080\n'), 'notes.txt': chF('Remember: the deploy code is NESTED-19\n')})})})}); }},
    {id: 'make-room', level: 'beginner', title: 'Make room for backups', brief: 'Backups need a home. Create a folder called <code>backups</code> in your home folder, and an empty file <code>today.log</code> inside it.',
      task: 'The mission completes itself as soon as both exist.', check: function(fs){ var d = chGet(fs, CH_HOME + '/backups'); return d && d.t === 'd' && d.k['today.log'] && d.k['today.log'].t === 'f'; },
      hints: ['<code>mkdir backups</code> makes a folder.', '<code>touch backups/today.log</code> makes an empty file.'],
      fs: function(){ return chBase({'notes.txt': chF('backups go in ~/backups\n')}); }},

    {id: 'log-hunt', level: 'intermediate', title: 'Find the error', brief: 'Users say the app broke once last night. The log is long, but only one line says <code>ERROR</code>. It has a <code>request_id</code>.',
      task: 'Find the request id on the ERROR line and <code>submit</code> it.', answer: '7f3a9c',
      hints: ['The log is <code>/var/log/app.log</code>.', '<code>grep ERROR /var/log/app.log</code> shows only matching lines.'],
      fs: function(){ var ids = ['a1b2c3', 'd4e5f6', '0c9d8e', 'b7a6f5', 'e4d3c2']; return chBase({}, {var: chD({log: chD({'app.log': chF(chLines(42, function(i){ return i === 29 ? '2026-09-28 02:' + chPad(i) + ':11 ERROR payment failed request_id=7f3a9c user=318' : '2026-09-28 02:' + chPad(i) + ':0' + (i % 10) + ' INFO request ok request_id=' + ids[i % 5] + (i % 7) + ' status=200'; }))})})}); }},
    {id: 'lost-key', level: 'intermediate', title: 'Where did the key go?', brief: 'The deploy script needs <code>deploy.key</code>, but nobody remembers where it was saved. It is somewhere under <code>/srv</code>.',
      task: 'Find the file, read the key inside, and <code>submit</code> it.', answer: 'KEY-5521',
      hints: ['<code>find /srv -name deploy.key</code> searches every folder below /srv.', 'Then <code>cat</code> the path that find printed.'],
      fs: function(){ return chBase({}, {srv: chD({www: chD({html: chD({'index.html': chF('<h1>hi</h1>\n')})}), apps: chD({shop: chD({current: chD({'app.js': chF('run()\n')}), releases: chD({v12: chD({keys: chD({'deploy.key': chF('KEY-5521\n')})}), v11: chD({'notes.txt': chF('old release\n')})})})}), backups: chD({'db.sql.gz': chF('...binary...\n')})})}); }},
    {id: 'count-admins', level: 'intermediate', title: 'Count the admins', brief: 'Security wants to know how many accounts have the <code>admin</code> role. The list is in <code>~/data/users.csv</code>.',
      task: 'Count the admin accounts and <code>submit</code> the number.', answer: '6',
      hints: ['<code>grep admin data/users.csv</code> shows the admin lines.', 'Pipe it into <code>wc -l</code> to count lines: <code>grep admin data/users.csv | wc -l</code>'],
      fs: function(){ var names = ['maria', 'giorgi', 'nino', 'luka', 'ana', 'sandro', 'tamar', 'dato', 'eka', 'levan', 'mari', 'nika', 'salome', 'irakli', 'keti', 'beka', 'lela', 'zura', 'natia', 'gio', 'sopo', 'temo', 'ia', 'saba'];
        return chBase({data: chD({'users.csv': chF('name,email,role\n' + names.map(function(n, i){ return n + ',' + n + '@corp.test,' + ([2, 5, 9, 13, 18, 21].indexOf(i) > -1 ? 'admin' : i % 3 ? 'developer' : 'viewer'); }).join('\n') + '\n')})}); }},
    {id: 'executable', level: 'intermediate', title: 'Make it runnable', brief: 'Your deploy script is ready, but running it gives <code>Permission denied</code>. Scripts need the execute (x) permission.',
      task: 'Make <code>~/scripts/deploy.sh</code> executable. The mission completes by itself.', check: function(fs){ var f = chGet(fs, CH_HOME + '/scripts/deploy.sh'); return f && f.m.charAt(2) === 'x'; },
      hints: ['<code>ls -l scripts</code> shows the permissions (look for an x).', '<code>chmod +x scripts/deploy.sh</code>'],
      fs: function(){ return chBase({scripts: chD({'deploy.sh': chF('#!/bin/bash\necho "deploying..."\n'), 'backup.sh': chF('#!/bin/bash\ntar czf backup.tgz ~/data\n', 'rwxr-xr-x')})}); }},

    {id: 'latest-release', level: 'advanced', title: 'What is live right now?', brief: 'Every deploy adds a line to <code>/var/log/deploy.log</code>. The newest line is at the bottom, and that version is what users see.',
      task: 'Find the version of the last deploy (like <code>v1.2.3</code>) and <code>submit</code> it.', answer: 'v2.14.3',
      hints: ['<code>tail /var/log/deploy.log</code> shows the last 10 lines.', '<code>tail -n 1 /var/log/deploy.log</code> shows only the last one.'],
      fs: function(){ return chBase({}, {var: chD({log: chD({'deploy.log': chF(chLines(35, function(i){ var v = i === 34 ? 'v2.14.3' : 'v2.' + Math.floor(i / 3) + '.' + (i % 3); return '2026-09-' + chPad(1 + Math.floor(i / 2)) + ' deployed version ' + v + ' by ci-bot'; }))})})}); }},
    {id: 'unique-visitors', level: 'advanced', title: 'How many visitors?', brief: 'The web server logs one line per request in <code>/var/log/nginx/access.log</code>. The first word on each line is the visitor\'s IP address. The same visitor shows up many times.',
      task: 'Count the different IP addresses and <code>submit</code> the number.', answer: '7',
      hints: ['<code>cut -d " " -f 1 FILE</code> keeps only the first word of each line.', '<code>sort -u</code> removes duplicates, <code>wc -l</code> counts lines.', '<code>cut -d " " -f 1 /var/log/nginx/access.log | sort -u | wc -l</code>'],
      fs: function(){ var ips = ['10.0.0.4', '172.16.2.9', '10.0.0.4', '192.168.1.20', '10.0.0.8', '172.16.2.9', '203.0.113.5', '10.0.0.4', '198.51.100.7', '192.168.1.20', '10.0.0.8', '203.0.113.5', '10.0.0.4', '172.16.2.9', '198.51.100.7', '10.0.0.15'];
        var paths = ['/', '/docs', '/api/me', '/exam', '/login'];
        return chBase({}, {var: chD({log: chD({nginx: chD({'access.log': chF(chLines(32, function(i){ return ips[i % ips.length] + ' - - [28/Sep/2026:10:' + chPad(i) + ':00] "GET ' + paths[i % 5] + ' HTTP/1.1" 200 ' + (500 + i * 13); }))})})})}); }},
    {id: 'clean-cache', level: 'advanced', title: 'Clear the cache', brief: 'The disk is filling up with temporary files in <code>~/cache</code>. Delete every <code>.tmp</code> file there, but keep the <code>.keep</code> files.',
      task: 'The mission completes once no <code>.tmp</code> files are left and the <code>.keep</code> files are still there.',
      check: function(fs){ var d = chGet(fs, CH_HOME + '/cache'); if(!d || d.t !== 'd') return false; var names = Object.keys(d.k); return !names.some(function(n){ return /\.tmp$/.test(n); }) && names.filter(function(n){ return /\.keep$/.test(n); }).length === 2; },
      hints: ['<code>ls cache</code> to see what is there.', 'A star matches any name: <code>rm cache/*.tmp</code>'],
      fs: function(){ var k = {'.keep': chF(''), 'readme.keep': chF('do not delete\n')}; for(var i = 1; i <= 8; i++) k['session-' + i + '.tmp'] = chF('x'.repeat(40) + '\n'); return chBase({cache: chD(k)}); }},
    {id: 'fix-config', level: 'advanced', title: 'Restore the config', brief: 'The app won\'t start: it looks for <code>/etc/app/config.yml</code>, but someone renamed it to <code>config.yml.bak</code> and left a broken empty <code>config.yml</code> behind.',
      task: 'Put the backup back as <code>/etc/app/config.yml</code> (no <code>.bak</code> file left). It completes by itself.',
      check: function(fs){ var d = chGet(fs, '/etc/app'); return d && d.k['config.yml'] && /port: 8080/.test(d.k['config.yml'].c) && !d.k['config.yml.bak']; },
      hints: ['<code>cat /etc/app/config.yml.bak</code> shows the good version.', '<code>mv SOURCE TARGET</code> renames a file (and replaces the target).', '<code>mv /etc/app/config.yml.bak /etc/app/config.yml</code>'],
      fs: function(){ var fs = chBase(); fs.k.etc.k.app = chD({'config.yml.bak': chF('name: shop\nport: 8080\ndebug: false\n'), 'config.yml': chF('')}); return fs; }}
  ];
  function dpChMission(id){ return DP_MISSIONS.filter(function(m){ return m.id === id; })[0]; }
  function dpChDoneCount(){ return DP_MISSIONS.filter(function(m){ return dpCh.done[m.id]; }).length; }

  // ----- paths -----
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
    var flags = {}, rest = [], numN = null;
    for(var i = 0; i < args.length; i++){
      var a = args[i];
      if(a === '-n' && allowed.indexOf('n:') > -1){ numN = parseInt(args[++i], 10); continue; }
      if(/^-\d+$/.test(a) && allowed.indexOf('n:') > -1){ numN = parseInt(a.slice(1), 10); continue; }
      if(/^-[A-Za-z]+$/.test(a)){ a.slice(1).split('').forEach(function(f){ flags[f] = true; }); continue; }
      rest.push(a);
    }
    return {f: flags, a: rest, n: numN};
  }
  function chListDir(fs, abs){ var d = chGet(fs, abs); return d && d.t === 'd' ? Object.keys(d.k).sort() : []; }
  function chLsLong(name, node){
    var size = node.t === 'f' ? node.c.length : 4096;
    var d = new Date(node.at || Date.now());
    return (node.t === 'd' ? 'd' : '-') + node.m + ' 1 learner learner ' + String(size).padStart(5) + ' ' + d.toLocaleDateString('en-US', {month: 'short'}) + ' ' + String(d.getDate()).padStart(2) + ' ' + chPad(d.getHours()) + ':' + chPad(d.getMinutes()) + ' ' + name;
  }
  function chWalk(fs, abs, fn){
    var n = chGet(fs, abs); if(!n) return;
    fn(abs, n);
    if(n.t === 'd') Object.keys(n.k).sort().forEach(function(k){ chWalk(fs, abs === '/' ? '/' + k : abs + '/' + k, fn); });
  }

  // ----- commands: (args, stdin) -> {out, err} -----
  var DP_CH_CMDS = {
    help: function(){ return {out: 'Commands you can use:\n  ls [-a -l] [path]     list files        cd [path]      change folder\n  pwd                   where am I         cat FILE       print a file\n  head/tail [-n N]      first/last lines   grep [-i -n -v -c -r] TEXT FILE\n  find PATH -name NAME  search by name     wc [-l]        count lines/words\n  mkdir [-p] DIR        new folder         touch FILE     new empty file\n  rm [-r] PATH          delete             mv / cp SRC DEST\n  chmod +x FILE         permissions        sort [-u -n -r], uniq [-c], cut -d X -f N\n  echo TEXT [> FILE]    write text         tree [path], clear, history\nMission commands: hint, submit ANSWER, reset\nPipes work too:  grep ERROR app.log | wc -l'}; },
    pwd: function(){ return {out: dpChState.cwd}; },
    whoami: function(){ return {out: 'learner'}; },
    hostname: function(){ return {out: 'lab'}; },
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
      if(!a.length) return {out: stdin || ''};
      var out = [], err = [];
      a.forEach(function(p){ var n = chGet(dpChState.fs, chNorm(p, dpChState.cwd)); if(!n) err.push('cat: ' + p + ': No such file or directory'); else if(n.t === 'd') err.push('cat: ' + p + ': Is a directory'); else out.push(n.c.replace(/\n$/, '')); });
      return {out: out.join('\n'), err: err.join('\n')};
    },
    head: function(a, stdin){ return chHeadTail(a, stdin, true); },
    tail: function(a, stdin){ return chHeadTail(a, stdin, false); },
    grep: function(args, stdin){
      var o = chFlags(args, ''), pat = o.a[0], files = o.a.slice(1);
      if(pat === undefined) return {err: 'usage: grep [-i -n -v -c -r] TEXT [FILE...]'};
      var re; try { re = new RegExp(pat, o.f.i ? 'i' : ''); } catch(e){ re = new RegExp(pat.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), o.f.i ? 'i' : ''); }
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
      var o = chFlags(args, ''), text = o.a.length ? (chGet(dpChState.fs, chNorm(o.a[0], dpChState.cwd)) || {c: ''}).c : stdin || '';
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
      var text = files.length ? (chGet(dpChState.fs, chNorm(files[0], dpChState.cwd)) || {c: ''}).c : stdin || '';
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
            ['r', 'w', 'x'].forEach(function(b, k){
              var idx = w[1] + k;
              if(m[2] === '=') bits[idx] = m[3].indexOf(b) > -1 ? b : '-';
              else if(m[3].indexOf(b) > -1) bits[idx] = m[2] === '+' ? b : '-';
            });
          });
          n.m = bits.join('');
        });
        if(!ok) err.push('chmod: invalid mode: \'' + mode + '\'');
      });
      return {out: '', err: err.join('\n')};
    },
    sudo: function(){ return {err: 'learner is not in the sudoers file. Nice try though.'}; },
    hint: function(){
      var m = dpChState.mission; if(!m) return {out: ''};
      if(dpChState.hints >= m.hints.length) return {out: 'No more hints. You have got this!'};
      dpChState.hints++; dpChPaintBrief();
      return {html: '<span class="t-hint">Hint ' + dpChState.hints + ': ' + m.hints[dpChState.hints - 1] + '</span>', out: ''};
    },
    reset: function(){ dpChStart(dpChState.mission.id, true); return {out: '', cleared: true}; },
    submit: function(a){
      var m = dpChState.mission;
      if(!m.answer) return {out: 'This mission has nothing to submit: it finishes by itself when the files look right.'};
      if(!a.length) return {err: 'usage: submit ANSWER'};
      if(a.join(' ').trim().toLowerCase() === m.answer.toLowerCase()){ dpChSolved(); return {html: '<span class="t-ok">✔ Correct! Mission complete.</span>', out: ''}; }
      return {html: '<span class="t-err">✘ Not quite. Keep looking.</span>', out: ''};
    }
  };
  DP_CH_CMDS.ll = function(a){ return DP_CH_CMDS.ls(['-la'].concat(a)); };
  function chHeadTail(args, stdin, head){
    var o = chFlags(args, 'n:'), n = o.n === null || isNaN(o.n) ? 10 : o.n;
    var text = stdin || '', err = '';
    if(o.a.length){ var f = chGet(dpChState.fs, chNorm(o.a[0], dpChState.cwd)); if(!f || f.t !== 'f') return {err: (head ? 'head' : 'tail') + ': ' + o.a[0] + ': No such file'}; text = f.c; }
    var lines = text.replace(/\n$/, '').split('\n');
    return {out: (head ? lines.slice(0, n) : lines.slice(Math.max(0, lines.length - n))).join('\n'), err: err};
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
      var copy = JSON.parse(JSON.stringify(sn));
      target.dir.k[target.name] = move ? sn : copy;
      if(move){ var sp = chParent(dpChState.fs, sabs); if(sp.dir.k[sp.name] === sn && !(sp.dir === target.dir && sp.name === target.name)) delete sp.dir.k[sp.name]; }
    });
    return {out: '', err: err.join('\n')};
  }

  // ----- running a command line -----
  function dpChRun(line){
    var raw = line.trim();
    if(!raw) return {out: ''};
    // split on pipes outside quotes
    var segs = [], cur = '', q = null;
    for(var i = 0; i < raw.length; i++){ var c = raw.charAt(i); if(q){ if(c === q) q = null; cur += c; continue; } if(c === '"' || c === "'"){ q = c; cur += c; continue; } if(c === '|'){ segs.push(cur); cur = ''; continue; } cur += c; }
    segs.push(cur);
    var redirect = null, last = segs[segs.length - 1], m = last.match(/^(.*?)(>>?)\s*(\S+)\s*$/);
    if(m && !/["']/.test(m[3])){ segs[segs.length - 1] = m[1]; redirect = {append: m[2] === '>>', path: m[3]}; }
    var stdin = null, res = {out: ''}, errs = [];
    for(var s = 0; s < segs.length; s++){
      var toks = chTokens(segs[s]);
      if(!toks.length){ return {err: 'syntax error near unexpected token `|\''}; }
      var cmd = toks[0].v, args = [];
      toks.slice(1).forEach(function(t){ (t.q ? [t.v] : chExpand(t.v, dpChState.cwd, dpChState.fs)).forEach(function(x){ args.push(x); }); });
      var fn = DP_CH_CMDS[cmd];
      if(!fn){ return {err: cmd + ': command not found' + (/^(vim?|nano|less|more|man|apt|yum|ssh|top)$/.test(cmd) ? ' (not available in this lab)' : '. Type help for the list.')}; }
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

  // ----- UI -----
  function dpRenderChallenges(){
    var root = document.getElementById('chRoot'); if(!root) return;
    if(dpChState.mission){ dpChPaintMission(); return; }
    var done = dpChDoneCount(), total = DP_MISSIONS.length, C = 2 * Math.PI * 34;
    root.innerHTML =
      '<div class="ch-hero"><div class="ch-hero-copy"><span class="hero-eyebrow"><span class="dot"></span><span>Hands-on</span></span><h2>Challenges</h2>' +
        '<p>Real missions on a pretend Linux server. No multiple choice: look around, dig through logs, fix permissions and clean up, using the same commands you would use at work.</p></div>' +
        '<div class="ch-ring-wrap"><div class="ch-ring"><svg viewBox="0 0 80 80"><circle cx="40" cy="40" r="34" class="bg"/><circle cx="40" cy="40" r="34" class="fg" style="stroke-dasharray:' + C.toFixed(1) + ';stroke-dashoffset:' + (C * (1 - done / total)).toFixed(1) + '"/></svg><b>' + done + '<small>/' + total + '</small></b></div><span class="ch-ring-label">missions done</span></div>' +
      '<div class="ch-levels">' + DP_CH_LEVELS.map(function(lv){
        var ms = DP_MISSIONS.filter(function(m){ return m.level === lv[0]; }), d = ms.filter(function(m){ return dpCh.done[m.id]; }).length;
        return '<section class="ch-level" style="--lv:' + lv[3] + '"><header><span class="ch-lv-dot"></span><div><h3>' + lv[1] + '</h3><small>' + lv[2] + '</small></div><em>' + d + ' / ' + ms.length + '</em></header>' +
          '<div class="ch-cards">' + ms.map(function(m, k){
            var ok = !!dpCh.done[m.id];
            return '<button type="button" class="ch-card' + (ok ? ' done' : '') + '" data-ch-open="' + m.id + '"><span class="ch-num">' + (ok ? DP_ICONS.check : (DP_MISSIONS.indexOf(m) + 1)) + '</span>' +
              '<span class="ch-card-txt"><b>' + dpEsc(m.title) + '</b><small>' + (m.answer ? 'Find it and submit' : 'Change the files') + ' · +' + DP_CH_XP[m.level] + ' XP</small></span><span class="ch-go">' + (ok ? 'Replay' : 'Start') + ' ' + DP_ICONS.arrow + '</span></button>';
          }).join('') + '</div></section>';
      }).join('') + '</div>' +
      '<p class="ch-foot">Stuck? Every mission has hints (type <code>hint</code>), and <code>help</code> lists every command the lab understands.</p>';
  }
  function dpChStart(id, keepOpen){
    var m = dpChMission(id); if(!m) return;
    dpChState = {mission: m, fs: m.fs(), cwd: CH_HOME, hist: keepOpen ? dpChState.hist : [], hi: -1, hints: 0, solved: false, lines: [], wasDone: !!dpCh.done[m.id]};
    dpChPrint('<span class="t-dim">Mission: ' + dpEsc(m.title) + '. Type <b>help</b> for commands, <b>hint</b> if you get stuck.</span>');
    dpChPaintMission();
  }
  function dpChPrint(html){ dpChState.lines.push(html); if(dpChState.lines.length > 400) dpChState.lines.splice(0, dpChState.lines.length - 400); }
  function dpChPrompt(){ return '<span class="t-user">learner@lab</span>:<span class="t-path">' + dpEsc(chShort(dpChState.cwd)) + '</span>$'; }
  function dpChPaintMission(){
    var root = document.getElementById('chRoot'), m = dpChState.mission; if(!root || !m) return;
    var lv = DP_CH_LEVELS.filter(function(l){ return l[0] === m.level; })[0], idx = DP_MISSIONS.indexOf(m);
    if(!document.getElementById('chTerm')){
      root.innerHTML = '<button type="button" class="exam-back" data-ch-back><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><line x1="19" y1="12" x2="5" y2="12"/><polyline points="11 18 5 12 11 6"/></svg>All challenges</button>' +
        '<div class="ch-play"><aside class="ch-brief" id="chBrief"></aside>' +
        '<div class="ch-term-wrap"><div class="ch-term-bar"><i></i><i></i><i></i><span>learner@lab: bash</span></div><div class="ch-term" id="chTerm"><div id="chOut"></div><label class="ch-inline"><span id="chPrompt"></span><input id="chIn" type="text" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="Terminal input"></label></div></div></div>';
    }
    dpChPaintBrief();
    document.getElementById('chOut').innerHTML = dpChState.lines.map(function(l){ return '<div class="t-line">' + l + '</div>'; }).join('');
    document.getElementById('chPrompt').innerHTML = dpChPrompt();
    var term = document.getElementById('chTerm'); term.scrollTop = term.scrollHeight;
    var inp = document.getElementById('chIn'); inp.disabled = false;
    setTimeout(function(){ try { inp.focus({preventScroll: true}); } catch(e){} }, 30);
  }
  function dpChPaintBrief(){
    var b = document.getElementById('chBrief'), m = dpChState.mission; if(!b || !m) return;
    var lv = DP_CH_LEVELS.filter(function(l){ return l[0] === m.level; })[0], idx = DP_MISSIONS.indexOf(m), next = DP_MISSIONS[idx + 1];
    b.style.setProperty('--lv', lv[3]);
    b.innerHTML = '<span class="ch-tag">' + lv[1] + ' · Mission ' + (idx + 1) + ' of ' + DP_MISSIONS.length + (dpChState.wasDone ? ' · done before' : '') + '</span>' +
      '<h2>' + dpEsc(m.title) + '</h2><p>' + m.brief + '</p>' +
      '<div class="ch-task"><b>Your task</b><p>' + m.task + '</p></div>' +
      (dpChState.solved ? '<div class="ch-win"><span>' + DP_ICONS.trophy + '</span><div><b>Mission complete!</b><small>' + (dpChState.awarded ? '+' + DP_CH_XP[m.level] + ' XP' : 'Already counted, nice replay.') + '</small></div></div>' +
        '<div class="ch-btns">' + (next ? '<button type="button" class="btn btn-grad" data-ch-open="' + next.id + '">Next: ' + dpEsc(next.title) + ' ' + DP_ICONS.arrow + '</button>' : '<button type="button" class="btn btn-grad" data-ch-back>All done! Back to challenges</button>') + '</div>'
      : '<div class="ch-hints">' + m.hints.slice(0, dpChState.hints).map(function(h, i){ return '<div class="ch-hint"><b>Hint ' + (i + 1) + '</b> ' + h + '</div>'; }).join('') +
        (dpChState.hints < m.hints.length ? '<button type="button" class="btn btn-sm" data-ch-hint>' + DP_ICONS.eye + 'Show a hint (' + (m.hints.length - dpChState.hints) + ' left)</button>' : '') + '</div>' +
        '<div class="ch-btns"><button type="button" class="btn btn-sm" data-ch-reset>Reset mission</button></div>');
  }
  function dpChSolved(){
    if(dpChState.solved) return;
    dpChState.solved = true;
    var m = dpChState.mission, first = !dpCh.done[m.id];
    dpChState.awarded = first;
    if(first){ dpCh.done[m.id] = Date.now(); dpSave(CH_KEY, dpCh); dpStat('challenges'); dpAwardXp(DP_CH_XP[m.level], 'Challenge: ' + m.title, 'challenge:' + m.id); }
    dpChPaintBrief();
  }
  function dpChExec(line){
    var inp = document.getElementById('chIn');
    dpChPrint('<span class="t-cmd">' + dpChPrompt() + ' ' + dpEsc(line) + '</span>');
    if(line.trim()){ dpChState.hist.unshift(line); if(dpChState.hist.length > 100) dpChState.hist.pop(); }
    dpChState.hi = -1;
    var r;
    try { r = dpChRun(line); } catch(e){ r = {err: 'bash: something went wrong running that'}; }
    if(r.cleared && !r.out) { dpChPaintMission(); if(inp) inp.value = ''; return; }
    if(r.html) dpChPrint(r.html); else if(r.out) dpChPrint(dpEsc(r.out));
    if(r.err) dpChPrint('<span class="t-err">' + dpEsc(r.err) + '</span>');
    var m = dpChState.mission;
    if(m && m.check && !dpChState.solved){ var ok = false; try { ok = m.check(dpChState.fs); } catch(e){} if(ok){ dpChPrint('<span class="t-ok">✔ That did it. Mission complete!</span>'); dpChSolved(); } }
    if(inp) inp.value = '';
    dpChPaintMission();
  }
  function dpChComplete(inp){
    var v = inp.value, pos = inp.selectionStart, before = v.slice(0, pos), m = before.match(/(\S*)$/), word = m ? m[1] : '';
    var first = !/\s/.test(before.trim()) && before.indexOf(' ') < 0;
    var opts = [];
    if(first) opts = Object.keys(DP_CH_CMDS).filter(function(c){ return c.indexOf(word) === 0; });
    else {
      var slash = word.lastIndexOf('/'), dirPart = slash > -1 ? word.slice(0, slash + 1) : '', stem = word.slice(slash + 1);
      var dir = chGet(dpChState.fs, chNorm(dirPart || '.', dpChState.cwd));
      if(dir && dir.t === 'd') opts = Object.keys(dir.k).filter(function(n){ return n.indexOf(stem) === 0 && (stem.charAt(0) === '.' || n.charAt(0) !== '.'); }).map(function(n){ return dirPart + n + (dir.k[n].t === 'd' ? '/' : ''); });
    }
    if(opts.length === 1){ var add = opts[0] + (first ? ' ' : ''); inp.value = before.slice(0, before.length - word.length) + add + v.slice(pos); inp.setSelectionRange(pos - word.length + add.length, pos - word.length + add.length); }
    else if(opts.length > 1){
      var common = opts.reduce(function(a, b){ var i = 0; while(i < a.length && a.charAt(i) === b.charAt(i)) i++; return a.slice(0, i); });
      if(common.length > word.length){ inp.value = before.slice(0, before.length - word.length) + common + v.slice(pos); }
      else { dpChPrint('<span class="t-cmd">' + dpChPrompt() + ' ' + dpEsc(v) + '</span>'); dpChPrint(dpEsc(opts.join('  '))); dpChPaintMission(); inp.value = v; }
    }
  }
  document.addEventListener('keydown', function(e){
    if(e.target.id !== 'chIn') return;
    var inp = e.target;
    if(e.key === 'Enter'){ e.preventDefault(); dpChExec(inp.value); return; }
    if(e.key === 'Tab'){ e.preventDefault(); dpChComplete(inp); return; }
    if(e.key === 'ArrowUp' && dpChState.hist.length){ e.preventDefault(); dpChState.hi = Math.min(dpChState.hist.length - 1, dpChState.hi + 1); inp.value = dpChState.hist[dpChState.hi]; return; }
    if(e.key === 'ArrowDown'){ e.preventDefault(); dpChState.hi = Math.max(-1, dpChState.hi - 1); inp.value = dpChState.hi < 0 ? '' : dpChState.hist[dpChState.hi]; return; }
    if(e.key === 'l' && e.ctrlKey){ e.preventDefault(); dpChState.lines = []; dpChPaintMission(); }
  });
  document.addEventListener('click', function(e){
    var b;
    if((b = e.target.closest('[data-ch-open]'))){ dpChStart(b.getAttribute('data-ch-open')); window.scrollTo({top: 0, behavior: 'smooth'}); return; }
    if(e.target.closest('[data-ch-back]')){ dpChState.mission = null; dpRenderChallenges(); window.scrollTo({top: 0, behavior: 'smooth'}); return; }
    if(e.target.closest('[data-ch-hint]')){ dpChExec('hint'); return; }
    if(e.target.closest('[data-ch-reset]')){ dpChStart(dpChState.mission.id, true); dpChPrint('<span class="t-dim">Mission reset. Everything is back to how it started.</span>'); dpChPaintMission(); return; }
    if(e.target.closest('#chTerm') && !window.getSelection().toString()){ var i = document.getElementById('chIn'); if(i) i.focus({preventScroll: true}); }
  });
  // Kept for older callers.
  function dpRenderDrills(){ dpRenderChallenges(); }
