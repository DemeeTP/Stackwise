
  // ---------- Challenges: Python (real scripts run by the site's own Python interpreter) ----------
  DP_CH_HELP.python = '  python3 FILE.py      run a script\n  python3 -c "print(2 + 2)"   run one line\n  nano FILE.py   edit it (Ctrl+S saves, Esc closes)   cat FILE.py   read it';
  var CH_PY_FILE = {t: 'class', name: 'TextIOWrapper', base: null, methods: {}};
  var chPyBudget = null, PYH = (typeof megaHooks !== 'undefined' && megaHooks.py) || null;
  if(PYH){
    // Loops that never end would freeze the tab, so a script gets a fixed number of steps.
    PYH.guard(function(){ if(chPyBudget !== null && --chPyBudget < 0){ chPyBudget = null; PYH.pyThrow('RuntimeError', 'the script ran too long (is there a loop that never stops?)'); } });
    // Lets `for line in f` work on files from open().
    PYH.iter(function(v){ return v && v.t === 'instance' && v.attrs && v.attrs.__lines__ ? v.attrs.__lines__.v.slice() : null; });
  }
  function chPyRun(src, cwd){
    var out = '', err = '';
    if(!PYH) return {out: '', err: 'python3: not available right now'};
    cwd = cwd || dpChState.cwd || CH_HOME;
    var env = PYH.newEnv(null), S = PYH.pStr, L = PYH.pList, F = PYH.bfn;
    env.vars.__name__ = S('__main__');
    env.vars.open = F(function(a){
      var p = a[0] ? PYH.pyStrOf(a[0]) : '', mode = a[1] ? PYH.pyStrOf(a[1]) : 'r';
      if(mode.indexOf('r') < 0) PYH.pyThrow('PermissionError', 'this lab only lets scripts read files (open(path) or open(path, "r"))');
      var n = dpChState.fs ? chGet(dpChState.fs, chNorm(p, cwd)) : null;
      if(!n) PYH.pyThrow('FileNotFoundError', "[Errno 2] No such file or directory: '" + p + "'");
      if(n.t === 'd') PYH.pyThrow('IsADirectoryError', "[Errno 21] Is a directory: '" + p + "'");
      var text = n.c, lines = text.split('\n').map(function(l, i, arr){ return i < arr.length - 1 ? l + '\n' : l; }).filter(function(l){ return l !== ''; });
      return {t: 'instance', cls: CH_PY_FILE, attrs: {
        read: F(function(){ return S(text); }),
        readlines: F(function(){ return L(lines.map(S)); }),
        close: F(function(){ return PYH.NONE; }),
        __lines__: L(lines.map(S))
      }};
    });
    chPyBudget = 60000;
    try {
      PYH.run(chPyJoin(String(src || '')), env, function(s, kind){ if(kind === 'err') err += s; else out += s; });
    } catch(e){ err += (e && e.message ? e.message : String(e)) + '\n'; }
    chPyBudget = null;
    return {out: out.replace(/\n$/, ''), err: err.replace(/\n$/, '')};
  }
  // The interpreter reads one line per statement, so lists and dicts written over several lines
  // are joined first (a trailing comma before the closing bracket is dropped).
  function chPyJoin(src){
    var out = '', depth = 0, q = null;
    for(var i = 0; i < src.length; i++){
      var c = src.charAt(i);
      if(q){ out += c; if(c === '\\'){ out += src.charAt(++i); continue; } if(c === q) q = null; continue; }
      if(c === '"' || c === "'"){ q = c; out += c; continue; }
      if(c === '#' && depth > 0){ while(i + 1 < src.length && src.charAt(i + 1) !== '\n') i++; continue; }
      if('([{'.indexOf(c) > -1) depth++;
      if(')]}'.indexOf(c) > -1){ depth = Math.max(0, depth - 1); out = out.replace(/,\s*$/, ''); }
      if(c === '\n' && depth > 0){ out += ' '; continue; }
      out += c;
    }
    return out;
  }
  function chPyNorm(s){ return String(s || '').replace(/\r/g, '').split('\n').map(function(l){ return l.replace(/\s+$/, ''); }).join('\n').replace(/\n+$/, ''); }
  // A fix mission is done when the script (run from ~) prints exactly what it should.
  function chPyCheck(file, expected){
    return function(c){
      var src = c.read(CH_HOME + '/' + file); if(src === null) return false;
      var r = chPyRun(src, CH_HOME);
      return !r.err && chPyNorm(r.out) === chPyNorm(chVal(expected, c.v));
    };
  }
  DP_CH_CMDS.python3 = function(args){
    if(!args.length) return {err: 'The interactive Python prompt isn\'t available here. Run a file: python3 script.py (or python3 -c "print(1 + 1)")'};
    if(args[0] === '--version' || args[0] === '-V') return {out: 'Python 3.12.3'};
    var src, label;
    if(args[0] === '-c'){ src = args.slice(1).join(' '); label = '<string>'; }
    else {
      var n = chGet(dpChState.fs, chNorm(args[0], dpChState.cwd));
      if(!n) return {err: 'python3: can\'t open file \'' + args[0] + '\': [Errno 2] No such file or directory'};
      if(n.t === 'd') return {err: 'python3: can\'t run \'' + args[0] + '\': it is a folder'};
      src = n.c; label = args[0];
    }
    var r = chPyRun(src, dpChState.cwd);
    return {out: r.out, err: r.err ? 'Traceback (most recent call last):\n  File "' + label + '"\n' + r.err : ''};
  };
  DP_CH_CMDS.python = DP_CH_CMDS.python3;
  DP_CH_CMDS.pip = DP_CH_CMDS.pip3 = function(){ return {err: 'pip: no internet in this lab, and none of the missions need extra packages.'}; };
  function chPyFs(files){ var home = {}; Object.keys(files).forEach(function(k){ home[k] = chF(files[k]); }); return chBase(home); }
  function chPyList(a){ return '[' + a.map(function(x){ return JSON.stringify(x); }).join(', ') + ']'; }
  function chPySrv(r, n){ return r.shuffle(['web-1', 'web-2', 'web-3', 'api-1', 'api-2', 'db-1', 'db-2', 'cache-1', 'queue-1', 'worker-1']).slice(0, n); }

  dpChDefine('python', 'beginner', [
    {id: 'run-it', title: 'Run your first script', teaser: 'python3 FILE',
      brief: 'The release script <code>deploy_code.py</code> in your home folder prints today\'s deploy code. The release manager needs it.',
      task: 'Run the script and <code>submit</code> the code it prints.', answer: function(v){ return [v.code, 'Deploy code: ' + v.code]; },
      hints: ['<code>ls</code> to see the file, then <code>python3 deploy_code.py</code>.', 'Submit just the code after "Deploy code:".'],
      make: function(r){ var w = r.pick(['kernel', 'socket', 'daemon', 'buffer', 'inode', 'python']), a = r.int(3, 9), b = r.int(11, 19);
        return {v: {code: w.toUpperCase() + '-' + (a * b)}, fs: chPyFs({'deploy_code.py': '# deploy_code.py: prints today\'s deploy code\nword = "' + w + '"\nnumber = ' + a + ' * ' + b + '\ncode = word.upper() + "-" + str(number)\nprint("Deploy code:", code)\n'})}; }},
    {id: 'fix-typo', title: 'One letter off', teaser: 'NameError',
      brief: 'A teammate wrote <code>check.py</code> in a hurry. Running it crashes straight away.',
      task: 'Run <code>check.py</code>, read the error, fix the typo and run it again. The mission completes when the script works.',
      check: chPyCheck('check.py', function(v){ return v.srv.map(function(s){ return 'checking ' + s + '... ok'; }).join('\n') + '\nAll ' + v.srv.length + ' servers checked'; }),
      hints: function(v){ return ['<code>python3 check.py</code>. A <code>NameError</code> means Python doesn\'t know that name.', 'Open it with <code>nano check.py</code>, change <code>' + v.typo + '</code> to <code>print</code>, press Ctrl+S, then Esc.']; },
      make: function(r){ var srv = chPySrv(r, 3), typo = r.pick(['prnt', 'pirnt', 'Print', 'printt']);
        return {v: {srv: srv, typo: typo}, fs: chPyFs({'check.py': 'servers = ' + chPyList(srv) + '\nfor name in servers:\n    ' + typo + '(f"checking {name}... ok")\nprint("All", len(servers), "servers checked")\n'})}; }},
    {id: 'disk-limit', title: 'Move the alarm', teaser: 'change a value',
      brief: function(v){ return '<code>disk_alert.py</code> warns when a disk is at least <b>' + v.old + '%</b> full. The team wants warnings earlier, at <b>' + v.lim + '%</b>.'; },
      task: function(v){ return 'Change the limit in the script to ' + v.lim + ' and run it. The mission completes when it warns at the new limit.'; },
      check: chPyCheck('disk_alert.py', function(v){ return v.disks.filter(function(d){ return d[1] >= v.lim; }).map(function(d){ return 'ALERT ' + d[0] + ' is ' + d[1] + '% full'; }).concat(['check done']).join('\n'); }),
      hints: function(v){ return ['<code>cat disk_alert.py</code>: the limit is the variable at the top, written in capitals.', '<code>sed -i \'s/LIMIT = ' + v.old + '/LIMIT = ' + v.lim + '/\' disk_alert.py</code> or edit it with <code>nano</code>.']; },
      make: function(r){ var old = 90, lim = r.pick([75, 80, 85]), mounts = ['/', '/var', '/home', '/data', '/srv'];
        var disks = mounts.map(function(m){ return [m, r.int(20, lim - 5)]; }); disks[r.int(0, 4)][1] = r.int(lim, old - 1); var hi = r.int(0, 4); if(disks[hi][1] < lim) disks[hi][1] = r.int(old, 97);
        return {v: {old: old, lim: lim, disks: disks}, fs: chPyFs({'disk_alert.py': 'LIMIT = ' + old + '\n\ndisks = {' + disks.map(function(d){ return '"' + d[0] + '": ' + d[1]; }).join(', ') + '}\n\nfor mount, used in disks.items():\n    if used >= LIMIT:\n        print(f"ALERT {mount} is {used}% full")\nprint("check done")\n'})}; }},
    {id: 'read-file', title: 'How many are down?', teaser: 'open() a file',
      brief: '<code>check_hosts.py</code> reads <code>hosts.txt</code> and counts the servers that are down. Scripts that read files are the bread and butter of automation.',
      task: 'Run it and <code>submit</code> the number of hosts that are down.', answer: function(v){ return String(v.down); },
      hints: ['<code>cat check_hosts.py</code> to see how it reads the file, then <code>python3 check_hosts.py</code>.'],
      make: function(r){ var hs = chPySrv(r, 8).concat(['edge-1', 'edge-2']), down = 0, lines = hs.map(function(h){ var s = r.next() < 0.35 ? 'down' : 'up'; if(s === 'down') down++; return h + ' ' + s; });
        if(!down){ lines[0] = hs[0] + ' down'; down = 1; }
        return {v: {down: down}, fs: chPyFs({'hosts.txt': lines.join('\n') + '\n', 'check_hosts.py': 'down = 0\nfor line in open("hosts.txt"):\n    name, status = line.split()\n    if status == "down":\n        down += 1\nprint(f"{down} hosts are down")\n'})}; }}
  ]);
  dpChDefine('python', 'intermediate', [
    {id: 'off-by-one', title: 'Missing someone', teaser: 'off-by-one',
      brief: function(v){ return '<code>count_users.py</code> says there are ' + (v.n - 1) + ' users, but <code>users.txt</code> has ' + v.n + ' lines. Classic off-by-one bug.'; },
      task: 'Fix the script so it counts every user. The mission completes when it prints the right total.',
      check: chPyCheck('count_users.py', function(v){ return 'Total users: ' + v.n; }),
      hints: ['<code>range(1, len(users))</code> starts at 1, but lists start at 0.', 'Change it to <code>range(len(users))</code>, or skip the loop and use <code>len(users)</code>.'],
      make: function(r){ var n = r.int(6, 12), names = []; for(var i = 0; i < n; i++) names.push(r.name() + (i + 1));
        return {v: {n: n}, fs: chPyFs({'users.txt': names.join('\n') + '\n', 'count_users.py': 'users = open("users.txt").read().splitlines()\ncount = 0\nfor i in range(1, len(users)):\n    count += 1\nprint(f"Total users: {count}")\n'})}; }},
    {id: 'wrong-path', title: 'File not found', teaser: 'FileNotFoundError',
      brief: 'Someone renamed the log file and now <code>error_count.py</code> can\'t find it.',
      task: 'Make <code>python3 error_count.py</code> work again (from your home folder). You can fix the script or the file name. It completes when the count prints.',
      check: chPyCheck('error_count.py', function(v){ return 'ERROR lines: ' + v.n; }),
      hints: ['Run it and read the last line of the error: which path is it looking for?', '<code>ls logs</code> shows the real name. Change the path in the script (or <code>mv</code> the file).'],
      make: function(r){ var real = r.pick(['application.log', 'app-2026.log', 'service.log']), n = 0;
        var log = chLines(r.int(14, 22), function(i){ var e = r.next() < 0.3; if(e) n++; return '2026-09-19 10:' + chPad(i) + ':00 ' + (e ? 'ERROR ' + r.pick(['db timeout', 'disk full', 'bad token']) : 'INFO ' + r.pick(['request ok', 'cache hit', 'user login'])); });
        if(!n){ log = log.replace('INFO', 'ERROR'); n = 1; }
        var fs = chPyFs({'error_count.py': 'LOG = "logs/app.log"\nerrors = 0\nwith open(LOG) as f:\n    for line in f:\n        if "ERROR" in line:\n            errors += 1\nprint("ERROR lines:", errors)\n'});
        chPut(fs, CH_HOME + '/logs/' + real, log);
        return {v: {n: n}, fs: fs}; }},
    {id: 'wrong-key', title: 'KeyError', teaser: 'dictionaries',
      brief: '<code>inventory.py</code> should print every server with its IP, but it crashes with a <code>KeyError</code>. The data uses one key name and the code another.',
      task: 'Fix the script so it prints every server. The mission completes by itself.',
      check: chPyCheck('inventory.py', function(v){ return v.rows.map(function(x){ return x[0] + ' -> ' + x[1]; }).join('\n'); }),
      hints: ['A <code>KeyError: \'hostname\'</code> means the dictionary has no key called hostname.', 'Look at the data: the key is called <code>host</code>. Change <code>s["hostname"]</code> to <code>s["host"]</code>.'],
      make: function(r){ var rows = chPySrv(r, 4).map(function(h){ return [h, r.ip('10.0.' + r.int(1, 9))]; });
        return {v: {rows: rows}, fs: chPyFs({'inventory.py': 'servers = [\n' + rows.map(function(x){ return '    {"host": "' + x[0] + '", "ip": "' + x[1] + '"},'; }).join('\n') + '\n]\n\nfor s in servers:\n    print(s["hostname"], "->", s["ip"])\n'})}; }},
    {id: 'sort-load', title: 'Busiest first', teaser: 'sorted() with a key',
      brief: '<code>load.py</code> prints each server\'s CPU load, but in random order. On-call wants the busiest servers at the top.',
      task: 'Make the script print the servers sorted by load, highest first. The mission completes when the order is right.',
      check: chPyCheck('load.py', function(v){ return v.rows.slice().sort(function(a, b){ return b[1] - a[1]; }).map(function(x){ return x[0] + ': ' + x[1] + '%'; }).join('\n'); }),
      hints: ['<code>sorted(servers, key=lambda s: s[1], reverse=True)</code> sorts by the second item, biggest first.', 'Loop over that instead: <code>for name, load in sorted(servers, key=lambda s: s[1], reverse=True):</code>'],
      make: function(r){ var used = {}, rows = chPySrv(r, 5).map(function(h){ var x; do { x = r.int(5, 98); } while(used[x]); used[x] = 1; return [h, x]; });
        return {v: {rows: rows}, fs: chPyFs({'load.py': 'servers = [' + rows.map(function(x){ return '("' + x[0] + '", ' + x[1] + ')'; }).join(', ') + ']\n\nfor name, load in servers:\n    print(f"{name}: {load}%")\n'})}; }}
  ]);
  dpChDefine('python', 'advanced', [
    {id: 'top-500', title: 'Which page is failing?', teaser: 'parse a log',
      brief: '<code>access.log</code> is a web server log. <code>top_paths.py</code> finds the most requested page, but the question today is different: which page returns the most <b>500 errors</b>?',
      task: 'Find the path with the most <code>500</code> responses and <code>submit</code> it. Change the script, or use grep: whatever works.', answer: function(v){ return v.path; },
      hints: ['In the script, <code>parts[7]</code> is the status code. Only count lines where it is <code>"500"</code>.', 'Add <code>if parts[7] == "500":</code> before counting, or try <code>grep \'" 500 \' access.log</code>.'],
      make: function(r){ var paths = r.shuffle(['/api/cart', '/api/login', '/api/search', '/checkout', '/api/orders', '/profile']), bad = paths[0], busy = paths[1], lines = [];
        var add = function(p, st, k){ for(var i = 0; i < k; i++) lines.push(r.ip('203.0.113') + ' - - [19/Sep/2026:10:' + chPad(r.int(0, 59)) + ':' + chPad(r.int(0, 59)) + '] "GET ' + p + ' HTTP/1.1" ' + st + ' ' + r.int(200, 4000)); };
        add(bad, 500, r.int(5, 7)); add(bad, 200, 2); add(busy, 200, r.int(12, 15)); add(busy, 500, r.int(1, 2));
        paths.slice(2).forEach(function(p){ add(p, 200, r.int(2, 5)); add(p, 500, r.int(0, 1)); add(p, 404, r.int(0, 2)); });
        return {v: {path: bad}, fs: chPyFs({'access.log': r.shuffle(lines).join('\n') + '\n', 'top_paths.py': 'counts = {}\nfor line in open("access.log"):\n    parts = line.split()\n    path = parts[5]\n    status = parts[7]\n    counts[path] = counts.get(path, 0) + 1\n\ntop = max(counts, key=lambda p: counts[p])\nprint("Most requested:", top, counts[top])\n'})}; }},
    {id: 'missing-return', title: 'Backup size: None', teaser: 'functions',
      brief: '<code>backup_size.py</code> should print how big tonight\'s backup is, but it prints <code>None MB</code>.',
      task: 'Fix the function so the script prints the real total. The mission completes by itself.',
      check: chPyCheck('backup_size.py', function(v){ return 'Backup size: ' + v.total + ' MB'; }),
      hints: ['A function without <code>return</code> gives back <code>None</code>.', 'Add <code>    return total</code> as the last line of the function (indented like the lines above it).'],
      make: function(r){ var files = ['db.dump', 'uploads.tar', 'logs.tar', 'config.tar'].map(function(f){ return [f, r.int(20, 900)]; }), total = files.reduce(function(a, f){ return a + f[1]; }, 0);
        return {v: {total: total}, fs: chPyFs({'backup_size.py': 'def total_mb(files):\n    total = 0\n    for name, size in files:\n        total += size\n\nfiles = [' + files.map(function(f){ return '("' + f[0] + '", ' + f[1] + ')'; }).join(', ') + ']\nprint(f"Backup size: {total_mb(files)} MB")\n'})}; }},
    {id: 'str-int', title: 'Text is not a number', teaser: 'TypeError',
      brief: '<code>total_bytes.py</code> adds up the sizes in <code>sizes.txt</code>, but crashes with a <code>TypeError</code>. Everything read from a file is text, even digits.',
      task: 'Fix the script so it prints the total. The mission completes by itself.',
      check: chPyCheck('total_bytes.py', function(v){ return 'Total bytes: ' + v.total; }),
      hints: ['<code>"120" + 5</code> fails: one is text, one is a number.', 'Turn the text into a number: <code>total += int(size)</code>.'],
      make: function(r){ var rows = ['index.html', 'app.js', 'style.css', 'logo.png', 'data.json'].map(function(f){ return [f, r.int(300, 90000)]; }), total = rows.reduce(function(a, x){ return a + x[1]; }, 0);
        return {v: {total: total}, fs: chPyFs({'sizes.txt': rows.map(function(x){ return x[0] + ' ' + x[1]; }).join('\n') + '\n', 'total_bytes.py': 'total = 0\nfor line in open("sizes.txt"):\n    name, size = line.split()\n    total += size\nprint("Total bytes:", total)\n'})}; }},
    {id: 'healthy-list', title: 'Write the filter', teaser: 'loops and lists',
      brief: '<code>healthy.py</code> is half written: the list of healthy servers is always empty. Your turn to write the missing code.',
      task: 'Fill <code>healthy</code> with the names of servers whose status is <code>"up"</code> (keep their order). The mission completes when the output is right.',
      check: chPyCheck('healthy.py', function(v){ var up = v.rows.filter(function(x){ return x[1] === 'up'; }).map(function(x){ return x[0]; }); return 'Healthy: ' + up.join(', ') + '\nCount: ' + up.length; }),
      hints: ['Loop over <code>servers</code> and <code>healthy.append(s["name"])</code> when <code>s["status"] == "up"</code>.', 'One line works too: <code>healthy = [s["name"] for s in servers if s["status"] == "up"]</code>'],
      make: function(r){ var rows = chPySrv(r, 6).map(function(h){ return [h, r.pick(['up', 'up', 'down', 'degraded'])]; }); if(!rows.some(function(x){ return x[1] === 'up'; })) rows[1][1] = 'up'; if(rows.every(function(x){ return x[1] === 'up'; })) rows[0][1] = 'down';
        return {v: {rows: rows}, fs: chPyFs({'healthy.py': 'servers = [\n' + rows.map(function(x){ return '    {"name": "' + x[0] + '", "status": "' + x[1] + '"},'; }).join('\n') + '\n]\n\nhealthy = []   # TODO: names of servers whose status is "up"\n\nprint("Healthy:", ", ".join(healthy))\nprint("Count:", len(healthy))\n'})}; }}
  ]);
