
  // ---------- Challenges: Linux ----------
  dpChDefine('linux', 'beginner', [
    {id: 'first-look', title: 'First look around', teaser: 'Find the code in your home folder',
      brief: 'You just logged in to a new server. Somewhere in your home folder is a welcome message with a code in it.',
      task: 'Find the code and send it with <code>submit CODE</code>.', answer: function(v){ return v.code; },
      hints: function(v){ return ['<code>ls</code> lists the files in the folder you are in.', '<code>cat ' + v.file + '</code> prints a file.']; },
      make: function(r){ var v = {code: r.code(), file: r.pick(['welcome.txt', 'motd.txt', 'README.txt'])}; var h = {'todo.md': chF('- learn ls\n- learn cat\n')}; h[v.file] = chF('Welcome to the lab server!\nYour first code is: ' + v.code + '\n'); return {v: v, fs: chBase(h)}; }},
    {id: 'hidden', title: 'Hidden in plain sight', teaser: 'Files that start with a dot',
      brief: 'The last admin left a note for you, but <code>ls</code> shows nothing useful. On Linux, files whose names start with a dot are hidden.',
      task: 'Find the hidden note, read the code, and <code>submit</code> it.', answer: function(v){ return v.code; },
      hints: function(v){ return ['<code>ls -a</code> shows hidden files too.', 'The note is called <code>' + v.file + '</code>. Read it with <code>cat</code>.']; },
      make: function(r){ var v = {code: r.code(), file: r.pick(['.secret_note', '.hidden_code', '.admin_note'])}; var h = {'readme.txt': chF('Nothing to see here... or is there?\n')}; h[v.file] = chF('Nice find. The code is ' + v.code + '\n'); return {v: v, fs: chBase(h)}; }},
    {id: 'deep-dive', title: 'Go deeper', teaser: 'cd into a folder a few levels down',
      brief: function(v){ return 'The web app keeps its settings a few folders down inside <code>projects</code>. A teammate left a code in <code>' + v.file + '</code> next to the config.'; },
      task: 'Move into the right folder, read the file, and <code>submit</code> the code.', answer: function(v){ return v.code; },
      hints: function(v){ return ['<code>cd projects</code> moves into a folder, <code>cd ..</code> goes back up, <code>pwd</code> tells you where you are.', 'Try <code>cd projects/' + v.app + '/config</code> then <code>ls</code>.']; },
      make: function(r){ var v = {code: r.code(), app: r.pick(['webapp', 'shop', 'billing']), file: r.pick(['notes.txt', 'todo.txt', 'deploy-notes.txt'])};
        var fs = chBase({projects: chD({blog: chD({'index.html': chF('<h1>blog</h1>\n')})})});
        chPut(fs, CH_HOME + '/projects/' + v.app + '/src/app.py', 'print("hi")\n'); chPut(fs, CH_HOME + '/projects/' + v.app + '/config/app.yml', 'port: 8080\n');
        chPut(fs, CH_HOME + '/projects/' + v.app + '/config/' + v.file, 'Remember: the deploy code is ' + v.code + '\n'); return {v: v, fs: fs}; }},
    {id: 'make-room', title: 'Make room for backups', teaser: 'Create a folder and a file',
      brief: function(v){ return 'Backups need a home. Create a folder called <code>' + v.dir + '</code> in your home folder, and an empty file <code>' + v.file + '</code> inside it.'; },
      task: 'The mission completes itself as soon as both exist.', check: function(c){ var d = chGet(c.fs, CH_HOME + '/' + c.v.dir); return d && d.t === 'd' && d.k[c.v.file] && d.k[c.v.file].t === 'f'; },
      hints: function(v){ return ['<code>mkdir ' + v.dir + '</code> makes a folder.', '<code>touch ' + v.dir + '/' + v.file + '</code> makes an empty file.']; },
      make: function(r){ var v = {dir: r.pick(['backups', 'archive', 'snapshots']), file: r.pick(['today.log', 'monday.log', 'first.log'])}; return {v: v, fs: chBase({'notes.txt': chF('backups go in ~/' + v.dir + '\n')})}; }}
  ]);
  dpChDefine('linux', 'intermediate', [
    {id: 'log-hunt', title: 'Find the error', teaser: 'grep one line out of a long log',
      brief: 'Users say the app broke once last night. The log is long, but only one line says <code>ERROR</code>. It has a <code>request_id</code>.',
      task: 'Find the request id on the ERROR line and <code>submit</code> it.', answer: function(v){ return v.id; },
      hints: ['The log is <code>/var/log/app.log</code>.', '<code>grep ERROR /var/log/app.log</code> shows only matching lines.'],
      make: function(r){ var v = {id: r.hex(6)}, at = r.int(8, 38);
        return {v: v, fs: chBase({}, {var: chD({log: chD({'app.log': chF(chLines(42, function(i){ return i === at ? '2026-09-28 02:' + chPad(i) + ':11 ERROR payment failed request_id=' + v.id + ' user=' + r.int(100, 999) : '2026-09-28 02:' + chPad(i) + ':0' + (i % 10) + ' INFO request ok request_id=' + r.hex(6) + ' status=200'; }))})})})}; }},
    {id: 'lost-key', title: 'Where did the key go?', teaser: 'find a file somewhere under /srv',
      brief: function(v){ return 'The deploy script needs <code>' + v.file + '</code>, but nobody remembers where it was saved. It is somewhere under <code>/srv</code>.'; },
      task: 'Find the file, read the key inside, and <code>submit</code> it.', answer: function(v){ return v.key; },
      hints: function(v){ return ['<code>find /srv -name ' + v.file + '</code> searches every folder below /srv.', 'Then <code>cat</code> the path that find printed.']; },
      make: function(r){ var v = {file: r.pick(['deploy.key', 'release.key', 'ci.key']), key: 'KEY-' + r.int(1000, 9999)}, rel = 'v' + r.int(10, 30);
        var fs = chBase(); chPut(fs, '/srv/www/html/index.html', '<h1>hi</h1>\n'); chPut(fs, '/srv/apps/shop/current/app.js', 'run()\n'); chPut(fs, '/srv/apps/shop/releases/' + rel + '/keys/' + v.file, v.key + '\n');
        chPut(fs, '/srv/apps/shop/releases/v9/notes.txt', 'old release\n'); chPut(fs, '/srv/backups/db.sql.gz', '...binary...\n'); return {v: v, fs: fs}; }},
    {id: 'count-admins', title: 'Count the admins', teaser: 'grep | wc -l',
      brief: 'Security wants to know how many accounts have the <code>admin</code> role. The list is in <code>~/data/users.csv</code>.',
      task: 'Count the admin accounts and <code>submit</code> the number.', answer: function(v){ return String(v.n); },
      hints: ['<code>grep admin data/users.csv</code> shows the admin lines.', 'Pipe it into <code>wc -l</code>: <code>grep admin data/users.csv | wc -l</code>'],
      make: function(r){ var names = r.shuffle(['maria', 'giorgi', 'nino', 'luka', 'ana', 'sandro', 'tamar', 'dato', 'eka', 'levan', 'mari', 'nika', 'salome', 'irakli', 'keti', 'beka', 'lela', 'zura', 'natia', 'gio', 'sopo', 'temo', 'ia', 'saba']), n = r.int(4, 9), admins = r.shuffle(names).slice(0, n);
        return {v: {n: n}, fs: chBase({data: chD({'users.csv': chF('name,email,role\n' + names.map(function(x, i){ return x + ',' + x + '@corp.test,' + (admins.indexOf(x) > -1 ? 'admin' : i % 3 ? 'developer' : 'viewer'); }).join('\n') + '\n')})})}; }},
    {id: 'executable', title: 'Make it runnable', teaser: 'chmod +x',
      brief: function(v){ return 'Your script <code>' + v.file + '</code> is ready, but running it gives <code>Permission denied</code>. Scripts need the execute (x) permission.'; },
      task: function(v){ return 'Make <code>~/scripts/' + v.file + '</code> executable. The mission completes by itself.'; },
      check: function(c){ var f = chGet(c.fs, CH_HOME + '/scripts/' + c.v.file); return f && f.m.charAt(2) === 'x'; },
      hints: function(v){ return ['<code>ls -l scripts</code> shows the permissions (look for an x).', '<code>chmod +x scripts/' + v.file + '</code>']; },
      make: function(r){ var v = {file: r.pick(['deploy.sh', 'backup.sh', 'rotate-logs.sh'])}; var s = {'healthcheck.sh': chF('#!/bin/bash\ncurl -fs localhost/health\n', 'rwxr-xr-x')}; s[v.file] = chF('#!/bin/bash\necho "running..."\n'); return {v: v, fs: chBase({scripts: chD(s)})}; }}
  ]);
  dpChDefine('linux', 'advanced', [
    {id: 'latest-release', title: 'What is live right now?', teaser: 'tail the deploy log',
      brief: 'Every deploy adds a line to <code>/var/log/deploy.log</code>. The newest line is at the bottom, and that version is what users see.',
      task: 'Find the version of the last deploy (like <code>v1.2.3</code>) and <code>submit</code> it.', answer: function(v){ return v.ver; },
      hints: ['<code>tail /var/log/deploy.log</code> shows the last 10 lines.', '<code>tail -n 1 /var/log/deploy.log</code> shows only the last one.'],
      make: function(r){ var major = r.int(2, 5), v = {ver: 'v' + major + '.' + r.int(10, 20) + '.' + r.int(0, 9)};
        return {v: v, fs: chBase({}, {var: chD({log: chD({'deploy.log': chF(chLines(35, function(i){ var ver = i === 34 ? v.ver : 'v' + major + '.' + Math.floor(i / 3) + '.' + (i % 3); return '2026-09-' + chPad(1 + Math.floor(i / 2)) + ' deployed version ' + ver + ' by ci-bot'; }))})})})}; }},
    {id: 'unique-visitors', title: 'How many visitors?', teaser: 'cut | sort -u | wc -l',
      brief: 'The web server logs one line per request in <code>/var/log/nginx/access.log</code>. The first word on each line is the visitor\'s IP address. The same visitor shows up many times.',
      task: 'Count the different IP addresses and <code>submit</code> the number.', answer: function(v){ return String(v.n); },
      hints: ['<code>cut -d " " -f 1 FILE</code> keeps only the first word of each line.', '<code>sort -u</code> removes duplicates, <code>wc -l</code> counts lines.', '<code>cut -d " " -f 1 /var/log/nginx/access.log | sort -u | wc -l</code>'],
      make: function(r){ var n = r.int(5, 11), ips = []; while(ips.length < n){ var ip = r.ip(); if(ips.indexOf(ip) < 0) ips.push(ip); } var paths = ['/', '/docs', '/api/me', '/exam', '/login'];
        var rows = ips.concat(ips).concat(r.shuffle(ips).slice(0, 6)); rows = r.shuffle(rows);
        return {v: {n: n}, fs: chBase({}, {var: chD({log: chD({nginx: chD({'access.log': chF(rows.map(function(ip, i){ return ip + ' - - [28/Sep/2026:10:' + chPad(i % 60) + ':00] "GET ' + paths[i % 5] + ' HTTP/1.1" 200 ' + (500 + i * 13); }).join('\n') + '\n')})})})})}; }},
    {id: 'clean-cache', title: 'Clear the cache', teaser: 'rm with a wildcard',
      brief: function(v){ return 'The disk is filling up with temporary files in <code>~/cache</code>. Delete every <code>.' + v.ext + '</code> file there, but keep the <code>.keep</code> files.'; },
      task: function(v){ return 'The mission completes once no <code>.' + v.ext + '</code> files are left and the <code>.keep</code> files are still there.'; },
      check: function(c){ var d = chGet(c.fs, CH_HOME + '/cache'); if(!d || d.t !== 'd') return false; var names = Object.keys(d.k); return !names.some(function(n){ return n.slice(-c.v.ext.length - 1) === '.' + c.v.ext; }) && names.filter(function(n){ return /\.keep$/.test(n); }).length === 2; },
      hints: function(v){ return ['<code>ls -a cache</code> to see what is there.', 'A star matches any name: <code>rm cache/*.' + v.ext + '</code>']; },
      make: function(r){ var v = {ext: r.pick(['tmp', 'cache', 'part'])}, k = {'.keep': chF(''), 'readme.keep': chF('do not delete\n')}, n = r.int(5, 12); for(var i = 1; i <= n; i++) k['session-' + r.hex(4) + '.' + v.ext] = chF('x'.repeat(40) + '\n'); return {v: v, fs: chBase({cache: chD(k)})}; }},
    {id: 'fix-config', title: 'Restore the config', teaser: 'mv a backup into place',
      brief: 'The app won\'t start: it looks for <code>/etc/app/config.yml</code>, but someone renamed it to <code>config.yml.bak</code> and left a broken empty <code>config.yml</code> behind.',
      task: 'Put the backup back as <code>/etc/app/config.yml</code> (no <code>.bak</code> file left). It completes by itself.',
      check: function(c){ var d = chGet(c.fs, '/etc/app'); return d && d.k['config.yml'] && d.k['config.yml'].c.indexOf('port: ' + c.v.port) > -1 && !d.k['config.yml.bak']; },
      hints: ['<code>cat /etc/app/config.yml.bak</code> shows the good version.', '<code>mv SOURCE TARGET</code> renames a file (and replaces the target).', '<code>mv /etc/app/config.yml.bak /etc/app/config.yml</code>'],
      make: function(r){ var v = {port: r.pick([8080, 3000, 5000, 8000])}, fs = chBase(); fs.k.etc.k.app = chD({'config.yml.bak': chF('name: shop\nport: ' + v.port + '\ndebug: false\n'), 'config.yml': chF('')}); return {v: v, fs: fs}; }}
  ]);
