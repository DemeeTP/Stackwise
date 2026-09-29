
  // ---------- Challenges: DevOps (pipelines, Dockerfiles, Terraform, Ansible, cron, nginx) ----------
  DP_CH_HELP.devops = '  ci run            run the pipeline in .github/workflows/ci.yml\n  docker build .    build the Dockerfile\n  terraform init | validate | plan\n  ansible GROUP -i inventory.ini --list-hosts\n  crontab -l | crontab -e     nginx -t\n  nano FILE   sed -i \'s/old/new/\' FILE';
  var CH_CI_FILE = CH_HOME + '/app/.github/workflows/ci.yml';
  var CH_RUNNERS = ['ubuntu-latest', 'ubuntu-24.04', 'ubuntu-22.04', 'windows-latest', 'macos-latest'];
  function chDev(){ return (dpChState.world && dpChState.world.dev) || {}; }
  function chCiParse(text){
    var jobs = [], cur = null, step = null, stepInd = 0, inJobs = false;
    String(text || '').split('\n').forEach(function(line){
      var clean = line.replace(/\s+#.*$/, ''); if(!clean.trim()) return;
      var ind = clean.match(/^\s*/)[0].length, m;
      if(ind === 0){ inJobs = /^jobs:\s*$/.test(clean); cur = null; step = null; return; }
      if(!inJobs) return;
      if(ind === 2 && (m = clean.match(/^  ([\w-]+):\s*$/))){ cur = {id: m[1], runsOn: null, needs: [], steps: []}; jobs.push(cur); step = null; return; }
      if(!cur) return;
      if((m = clean.match(/^(\s+)- (name|run|uses):\s*(.*)$/))){ step = {}; step[m[2]] = m[3].replace(/^["']|["']$/g, ''); stepInd = m[1].length; cur.steps.push(step); return; }
      if(step && ind > stepInd && (m = clean.match(/^\s+(name|run|uses):\s*(.*)$/))){ step[m[1]] = m[2].replace(/^["']|["']$/g, ''); return; }
      if((m = clean.match(/^\s+runs-on:\s*(.+)$/))){ cur.runsOn = m[1].trim().replace(/^["']|["']$/g, ''); step = null; return; }
      if((m = clean.match(/^\s+needs:\s*(.+)$/))){ cur.needs = m[1].replace(/[\[\]\s]/g, '').split(',').filter(Boolean); return; }
    });
    return jobs;
  }
  function chCiLabel(s){ return s.name || s.run || s.uses || 'step'; }
  DP_CH_CMDS.ci = function(args){
    if(args[0] !== 'run') return {err: 'usage: ci run   (runs .github/workflows/ci.yml from the app folder)'};
    var text = chRead(CH_CI_FILE); if(text === null) return {err: 'ci: no pipeline found at ~/app/.github/workflows/ci.yml'};
    var jobs = chCiParse(text), d = chDev(), out = ['Running pipeline: ' + ((text.match(/^name:\s*(.+)$/m) || [])[1] || 'CI'), ''], ok = true;
    if(!jobs.length) return {err: 'ci: couldn\'t find any jobs. Is the file still valid YAML (two-space indents under jobs:)?'};
    jobs.forEach(function(j){
      if(!ok){ out.push('○ ' + j.id + ' (skipped: an earlier job failed)'); return; }
      out.push('▶ job ' + j.id + '  (runs-on: ' + (j.runsOn || '?') + ')');
      if(!j.runsOn || CH_RUNNERS.indexOf(j.runsOn) < 0){ out.push('  ✘ No runner matching the label \'' + (j.runsOn || '') + '\' was found. Known labels: ' + CH_RUNNERS.join(', ')); ok = false; return; }
      j.steps.forEach(function(s){
        if(!ok) return;
        var lab = chCiLabel(s);
        if(d.fail && (lab === d.fail.step || s.run === d.fail.step)){
          out.push('  ▸ ' + lab); (d.fail.log || []).forEach(function(l){ out.push('    ' + l); }); out.push('  ✘ ' + lab + ' (exit code 1)'); ok = false; return;
        }
        if(d.secretWarn && text.indexOf(d.secretWarn) > -1 && /deploy/i.test(lab)) out.push('  ⚠ warning: a secret is written in plain text in ci.yml');
        out.push('  ✔ ' + lab);
      });
    });
    out.push('', ok ? '✔ Pipeline passed' : '✘ Pipeline failed');
    return {out: out.join('\n')};
  };
  function chDockerfileLint(text){
    var lines = String(text || '').split('\n').map(function(l){ return l.trim(); }).filter(function(l){ return l && l.charAt(0) !== '#'; }), warn = [], steps = [];
    if(!lines.length || !/^FROM\s+\S+/i.test(lines[0])) return {err: 'ERROR: failed to solve: the Dockerfile must start with a FROM line'};
    lines.forEach(function(l){ var w = l.split(/\s+/)[0].toUpperCase(); if(['FROM', 'RUN', 'COPY', 'ADD', 'WORKDIR', 'ENV', 'EXPOSE', 'CMD', 'ENTRYPOINT', 'USER', 'ARG', 'LABEL', 'HEALTHCHECK'].indexOf(w) < 0) warn.push('unknown instruction: ' + w); steps.push(l); });
    var from = lines[0].split(/\s+/)[1];
    if(!/:/.test(from) || /:latest$/.test(from)) warn.push('FROM ' + from + ' is not pinned: builds can change without warning. Use a version tag.');
    var users = lines.filter(function(l){ return /^USER\s+/i.test(l); }), lastUser = users.length ? users[users.length - 1].split(/\s+/)[1] : 'root';
    if(lastUser === 'root' || lastUser === '0') warn.push('the container runs as root. Add a USER line before CMD.');
    return {steps: steps, warn: warn, from: from, user: lastUser};
  }
  // `docker build` (called from the docker command in 10c_docker.js)
  function chDevDockerBuild(args){
    var o = chFlags(args.slice(1), ''), dir = o.a[o.a.length - 1] || '.', file = chOpt(args, '-f') || (dir.replace(/\/$/, '') + '/Dockerfile');
    var text = chRead(file); if(text === null) return {err: 'ERROR: failed to solve: failed to read dockerfile: open Dockerfile: no such file or directory'};
    var L = chDockerfileLint(text); if(L.err) return {err: L.err};
    var bad = L.warn.filter(function(w){ return /unknown instruction/.test(w); });
    if(bad.length) return {err: 'ERROR: failed to solve: dockerfile parse error: ' + bad[0]};
    var out = ['[+] Building 4.2s (' + (L.steps.length + 1) + '/' + (L.steps.length + 1) + ') FINISHED'].concat(L.steps.map(function(s, i){ return ' => [' + (i + 1) + '/' + L.steps.length + '] ' + s; }));
    out.push(' => exporting to image', ' => naming to docker.io/library/' + (chOpt(args, '-t') || 'app:dev'));
    if(L.warn.length) out.push('', L.warn.length + ' warning' + (L.warn.length > 1 ? 's' : '') + ' found:'), L.warn.forEach(function(w){ out.push(' - ' + w); });
    return {out: out.join('\n')};
  };
  function chTfBlocks(text){
    var res = [], re = /resource\s+"([\w-]+)"\s+"([\w-]+)"/g, m; while((m = re.exec(text))) res.push(m[1] + '.' + m[2]);
    var reg = (String(text).match(/provider\s+"aws"\s*\{[^}]*region\s*=\s*"([^"]*)"/) || [])[1];
    return {res: res, region: reg};
  }
  DP_CH_CMDS.terraform = function(args){
    var d = chDev(), text = chRead('main.tf');
    if(!args[0]) return {out: 'Usage: terraform [global options] <subcommand> [args]\n  init  validate  plan  apply  fmt'};
    if(args[0] === 'version' || args[0] === '-version') return {out: 'Terraform v1.9.5 on linux_amd64'};
    if(text === null) return {err: 'Error: No configuration files. Run terraform in the folder that has main.tf (try cd infra).'};
    var open = (text.match(/\{/g) || []).length, close = (text.match(/\}/g) || []).length;
    if(args[0] === 'init'){ d.tfInit = true; return {out: 'Initializing the backend...\nInitializing provider plugins...\n- Installing hashicorp/aws v5.66.0...\n\nTerraform has been successfully initialized!'}; }
    if(args[0] === 'fmt') return {out: ''};
    if(open !== close) return {err: 'Error: Unclosed configuration block\n\n  There is no closing brace for a block. Count your { and }.'};
    var tf = chTfBlocks(text);
    if(args[0] === 'validate'){
      if(!d.tfInit) return {err: 'Error: Missing required provider\n\nThis configuration requires provider registry.terraform.io/hashicorp/aws, but that provider isn\'t available. Run "terraform init".'};
      if(tf.region !== undefined && CH_AWS_REGIONS.concat(['eu-west-2', 'eu-north-1', 'ap-northeast-1', 'sa-east-1']).indexOf(tf.region) < 0) return {err: 'Error: invalid AWS Region: ' + tf.region};
      return {out: 'Success! The configuration is valid.'};
    }
    if(args[0] === 'plan' || args[0] === 'apply'){
      if(!d.tfInit) return {err: 'Error: Inconsistent dependency lock file\n\nRun "terraform init" first.'};
      var out = ['Provider: aws (region ' + (tf.region || 'not set') + ')', '', 'Terraform will perform the following actions:', ''];
      tf.res.forEach(function(x){ out.push('  # ' + x + ' will be created', '  + resource "' + x.split('.')[0] + '" "' + x.split('.')[1] + '" { ... }', ''); });
      out.push('Plan: ' + tf.res.length + ' to add, 0 to change, 0 to destroy.');
      if(args[0] === 'apply') out.push('', 'This lab never applies for real. The plan above is what would happen.');
      return {out: out.join('\n')};
    }
    return {err: 'terraform: this lab knows init, validate, plan and fmt'};
  };
  function chIniGroups(text){
    var g = {}, cur = null;
    String(text || '').split('\n').forEach(function(l){ l = l.replace(/[#;].*$/, '').trim(); if(!l) return; var m = l.match(/^\[([\w:-]+)\]$/); if(m){ cur = m[1]; g[cur] = g[cur] || []; return; } if(cur) g[cur].push(l.split(/\s+/)[0]); });
    return g;
  }
  DP_CH_CMDS.ansible = function(args){
    var grp = args[0], inv = chOpt(args, '-i') || 'inventory.ini';
    if(!grp || grp.charAt(0) === '-') return {err: 'usage: ansible GROUP -i inventory.ini --list-hosts'};
    var text = chRead(inv); if(text === null) return {err: '[WARNING]: Unable to parse ' + inv + ' as an inventory source'};
    var g = chIniGroups(text), hosts = grp === 'all' ? Object.keys(g).filter(function(k){ return k.indexOf(':') < 0; }).reduce(function(a, k){ return a.concat(g[k]); }, []) : g[grp];
    if(!hosts) return {err: '[WARNING]: Could not match supplied host pattern, ignoring: ' + grp};
    if(args.indexOf('--list-hosts') < 0) return {err: 'This lab only lists hosts: add --list-hosts'};
    return {out: '  hosts (' + hosts.length + '):\n' + hosts.map(function(h){ return '    ' + h; }).join('\n')};
  };
  DP_CH_CMDS['ansible-inventory'] = function(args){ var inv = chOpt(args, '-i') || 'inventory.ini', text = chRead(inv); if(text === null) return {err: 'Unable to parse ' + inv}; return {out: JSON.stringify(chIniGroups(text), null, 2)}; };
  var CH_CRON = '/var/spool/cron/crontabs/learner';
  DP_CH_CMDS.crontab = function(args){
    if(args[0] === '-l'){ var c = chGet(dpChState.fs, CH_CRON); return c ? {out: c.c.replace(/\n$/, '')} : {err: 'no crontab for learner'}; }
    if(args[0] === '-e'){ chPut(dpChState.fs, CH_CRON, (chGet(dpChState.fs, CH_CRON) || {c: ''}).c); setTimeout(function(){ dpChOpenEditor(CH_CRON); }, 0); return {out: ''}; }
    if(args[0] === '-r'){ var pr = chParent(dpChState.fs, CH_CRON); if(pr.dir) delete pr.dir.k[pr.name]; return {out: ''}; }
    if(args[0]){ var src = chRead(args[0]); if(src === null) return {err: 'crontab: ' + args[0] + ': No such file or directory'}; chPut(dpChState.fs, CH_CRON, src); return {out: ''}; }
    return {err: 'usage: crontab -l (list) | crontab -e (edit) | crontab FILE (install)'};
  };
  DP_CH_CMDS.nginx = function(args){
    var f = chRead('/etc/nginx/conf.d/app.conf');
    if(args[0] === '-t'){
      if(f === null) return {err: 'nginx: [emerg] open() "/etc/nginx/conf.d/app.conf" failed (2: No such file or directory)'};
      if((f.match(/\{/g) || []).length !== (f.match(/\}/g) || []).length) return {err: 'nginx: [emerg] unexpected end of file, expecting "}" in /etc/nginx/conf.d/app.conf\nnginx: configuration file /etc/nginx/nginx.conf test failed'};
      var ups = (f.match(/upstream\s+([\w-]+)/g) || []).map(function(x){ return x.split(/\s+/)[1]; }), pp = (f.match(/proxy_pass\s+http:\/\/([\w-]+)\s*;/) || [])[1];
      if(pp && ups.indexOf(pp) < 0) return {err: 'nginx: [emerg] host not found in upstream "' + pp + '" in /etc/nginx/conf.d/app.conf\nnginx: configuration file /etc/nginx/nginx.conf test failed'};
      return {out: 'nginx: the configuration file /etc/nginx/nginx.conf syntax is ok\nnginx: configuration file /etc/nginx/nginx.conf test is successful'};
    }
    if(args[0] === '-s' && args[1] === 'reload'){ var t = DP_CH_CMDS.nginx(['-t']); if(t.err) return t; chDev().reloaded = true; return {out: ''}; }
    return {err: 'usage: nginx -t (test the config) | nginx -s reload'};
  };
  function chDevFs(files){ var fs = chBase(); Object.keys(files).forEach(function(p){ chPut(fs, p.charAt(0) === '/' ? p : CH_HOME + '/' + p, files[p]); }); return fs; }
  function chCiYaml(jobs, name){
    return 'name: ' + (name || 'CI') + '\non: [push]\n\njobs:\n' + jobs.map(function(j){
      return '  ' + j.id + ':\n    runs-on: ' + (j.runsOn || 'ubuntu-latest') + '\n' + (j.needs ? '    needs: ' + j.needs + '\n' : '') + (j.env ? '    env:\n' + Object.keys(j.env).map(function(k){ return '      ' + k + ': ' + j.env[k]; }).join('\n') + '\n' : '') + '    steps:\n' + j.steps.map(function(s){ return typeof s === 'string' ? '      - run: ' + s : '      - name: ' + s[0] + '\n        run: ' + s[1]; }).join('\n');
    }).join('\n\n') + '\n';
  }
  function chCiJobs(r){
    return [{id: 'lint', steps: ['npm ci', 'npm run lint']}, {id: 'test', needs: 'lint', steps: ['npm ci', ['Unit tests', 'npm test']]}, {id: 'build', needs: 'test', steps: ['npm ci', ['Build', 'npm run build']]}, {id: 'deploy', needs: 'build', steps: [['Deploy', './scripts/deploy.sh']]}].slice(0, r.int(3, 4));
  }

  dpChDefine('devops', 'beginner', [
    {id: 'count-jobs', title: 'Read the pipeline', teaser: 'CI YAML',
      brief: 'Every push to the app runs the CI pipeline in <code>~/app/.github/workflows/ci.yml</code>. A pipeline is made of <b>jobs</b>, and each job has <b>steps</b>.',
      task: 'How many jobs does the pipeline have? <code>submit</code> the number.', answer: function(v){ return String(v.n); },
      hints: ['<code>cat ~/app/.github/workflows/ci.yml</code>. Jobs are the names indented once under <code>jobs:</code>.', '<code>ci run</code> also shows each job with a ▶.'],
      make: function(r){ var jobs = chCiJobs(r); return {v: {n: jobs.length}, fs: chDevFs({'app/.github/workflows/ci.yml': chCiYaml(jobs)})}; }},
    {id: 'failed-test', title: 'Why is it red?', teaser: 'ci run',
      brief: 'The pipeline turned red after the last push and the team chat is asking who broke it.',
      task: 'Run the pipeline, find the name of the test that fails and <code>submit</code> it.', answer: function(v){ return [v.test, v.file + '::' + v.test]; },
      hints: ['<code>ci run</code> runs every job and prints the output of the failing step.', 'Look for the line with <code>FAILED</code>. The test name is after the <code>::</code>.'],
      make: function(r){ var test = r.pick(['test_login_redirect', 'test_cart_total', 'test_invoice_pdf', 'test_signup_email']), file = 'tests/' + test.split('_')[1] + '.test.js', ok = r.int(20, 60);
        var log = ['> jest', ' PASS  tests/utils.test.js', ' FAIL  ' + file, '  ● FAILED ' + file + '::' + test, '    expect(received).toBe(expected)', '    Expected: 200', '    Received: 500', '', 'Tests: 1 failed, ' + ok + ' passed, ' + (ok + 1) + ' total'];
        return {v: {test: test, file: file}, fs: chDevFs({'app/.github/workflows/ci.yml': chCiYaml(chCiJobs(r))}), world: {dev: {fail: {step: 'Unit tests', log: log}}}}; }},
    {id: 'pin-image', title: 'Pin the base image', teaser: 'Dockerfile FROM',
      brief: function(v){ return 'The Dockerfile starts with <code>FROM ' + v.lang + ':latest</code>. "latest" changes whenever a new version is released, so one day the build breaks for no clear reason. The team agreed on <code>' + v.pin + '</code>.'; },
      task: function(v){ return 'Change the <code>FROM</code> line in <code>~/app/Dockerfile</code> to use <code>' + v.pin + '</code>. The mission completes by itself.'; },
      check: function(c){ var t = c.read(CH_HOME + '/app/Dockerfile') || '', L = chDockerfileLint(t); return !L.err && L.from === c.v.pin && L.steps.length === c.v.n; },
      hints: function(v){ return ['<code>cd app</code> and <code>docker build .</code> shows a warning about it.', '<code>sed -i \'s/' + v.lang + ':latest/' + v.pin + '/\' Dockerfile</code> or use <code>nano Dockerfile</code>.']; },
      make: function(r){ var k = r.pick([['python', 'python:3.12-slim', 'pip install -r requirements.txt', 'python app.py'], ['node', 'node:22-alpine', 'npm ci', 'node server.js']]);
        var df = 'FROM ' + k[0] + ':latest\nWORKDIR /app\nCOPY . .\nRUN ' + k[2] + '\nUSER app\nCMD ["' + k[3].split(' ').join('", "') + '"]\n';
        return {v: {lang: k[0], pin: k[1], n: 6}, fs: chDevFs({'app/Dockerfile': df})}; }},
    {id: 'cron-hour', title: 'When does the backup run?', teaser: 'crontab',
      brief: 'Backups are started by <b>cron</b>. Each crontab line is: <code>minute hour day month weekday command</code>.',
      task: 'Find at which hour (0-23) the backup job runs and <code>submit</code> it.', answer: function(v){ return [String(v.h), chPad(v.h), chPad(v.h) + ':00', v.h + ':00']; },
      hints: ['<code>crontab -l</code> lists the jobs.', 'In <code>0 3 * * * backup.sh</code> the second number (3) is the hour.'],
      make: function(r){ var h = r.int(1, 5), fs = chBase(); chPut(fs, CH_CRON, '# m h dom mon dow command\n*/5 * * * * /opt/scripts/healthcheck.sh\n0 ' + h + ' * * * /opt/scripts/backup.sh\n30 ' + r.int(12, 22) + ' * * 1 /opt/scripts/weekly-report.sh\n'); return {v: {h: h}, fs: fs}; }}
  ]);
  dpChDefine('devops', 'intermediate', [
    {id: 'runs-on', title: 'No runner found', teaser: 'fix the pipeline',
      brief: 'Someone edited the pipeline and now one job never starts: GitHub can\'t find a machine with that label.',
      task: 'Fix <code>ci.yml</code> so <code>ci run</code> passes. The mission completes by itself.',
      check: function(c){ var j = chCiParse(c.read(CH_CI_FILE)); return j.length === c.v.n && j.every(function(x){ return CH_RUNNERS.indexOf(x.runsOn) > -1; }); },
      hints: function(v){ return ['<code>ci run</code> tells you which label is wrong.', 'It should be <code>ubuntu-latest</code>: <code>sed -i \'s/' + v.bad + '/ubuntu-latest/\' ~/app/.github/workflows/ci.yml</code>']; },
      make: function(r){ var jobs = chCiJobs(r), bad = r.pick(['ubunut-latest', 'ubuntu-lastest', 'ubuntu_latest', 'ubuntu-letest']); r.pick(jobs).runsOn = bad; return {v: {bad: bad, n: jobs.length}, fs: chDevFs({'app/.github/workflows/ci.yml': chCiYaml(jobs)})}; }},
    {id: 'tf-region', title: 'Wrong region in Terraform', teaser: 'terraform plan',
      brief: function(v){ return 'The infrastructure code in <code>~/infra/main.tf</code> would create everything in <code>' + v.bad + '</code>, but the company keeps customer data in <code>' + v.good + '</code>.'; },
      task: function(v){ return 'Change the provider region to <code>' + v.good + '</code> and make sure <code>terraform validate</code> passes. The mission completes by itself.'; },
      check: function(c){ var t = c.read(CH_HOME + '/infra/main.tf') || '', b = chTfBlocks(t); return b.region === c.v.good && b.res.length === c.v.n && (t.match(/\{/g) || []).length === (t.match(/\}/g) || []).length; },
      hints: function(v){ return ['<code>cd infra</code>, then <code>terraform init</code> and <code>terraform plan</code> show the region.', '<code>sed -i \'s/' + v.bad + '/' + v.good + '/\' main.tf</code>, then <code>terraform validate</code>.']; },
      make: function(r){ var bad = r.pick(['us-east-1', 'us-west-2']), good = r.pick(['eu-central-1', 'eu-west-1']), sfx = r.hex(4);
        var tf = 'terraform {\n  required_providers {\n    aws = { source = "hashicorp/aws" }\n  }\n}\n\nprovider "aws" {\n  region = "' + bad + '"\n}\n\nresource "aws_s3_bucket" "uploads" {\n  bucket = "uploads-' + sfx + '"\n}\n\nresource "aws_instance" "web" {\n  ami           = "ami-0abc' + sfx + '"\n  instance_type = "t3.small"\n}\n\nresource "aws_security_group" "web" {\n  name = "web-sg"\n}\n';
        return {v: {bad: bad, good: good, n: 3}, fs: chDevFs({'infra/main.tf': tf})}; }},
    {id: 'ci-secret', title: 'Password in the pipeline', teaser: 'CI secrets',
      brief: function(v){ return 'The deploy job has the database password written straight into <code>ci.yml</code>, so everyone who can read the repo can read it. The password is already stored as a repository secret called <code>' + v.key + '</code>.'; },
      task: function(v){ return 'Replace the plain-text value with <code>${{ secrets.' + v.key + ' }}</code>. The mission completes by itself.'; },
      check: function(c){ var t = c.read(CH_CI_FILE) || ''; return t.indexOf(c.v.pw) < 0 && new RegExp(c.v.key + ':\\s*["\']?\\$\\{\\{\\s*secrets\\.' + c.v.key + '\\s*\\}\\}').test(t) && chCiParse(t).length === c.v.n; },
      hints: function(v){ return ['<code>grep -n ' + v.key + ' ~/app/.github/workflows/ci.yml</code> finds the line.', 'Open it with <code>nano ~/app/.github/workflows/ci.yml</code> and make the line <code>' + v.key + ': ${{ secrets.' + v.key + ' }}</code>.']; },
      make: function(r){ var key = r.pick(['DB_PASSWORD', 'DATABASE_PASSWORD', 'PG_PASSWORD']), pw = r.pick(['Summer', 'Tbilisi', 'Admin', 'Welcome']) + r.int(2020, 2026) + '!', jobs = chCiJobs(r);
        if(jobs[jobs.length - 1].id !== 'deploy') jobs.push({id: 'deploy', needs: 'build', steps: [['Deploy', './scripts/deploy.sh']]});
        jobs[jobs.length - 1].env = {}; jobs[jobs.length - 1].env[key] = '"' + pw + '"'; jobs[jobs.length - 1].env.APP_ENV = 'production';
        return {v: {key: key, pw: pw, n: jobs.length}, fs: chDevFs({'app/.github/workflows/ci.yml': chCiYaml(jobs)}), world: {dev: {secretWarn: pw}}}; }},
    {id: 'ansible-hosts', title: 'How many web servers?', teaser: 'Ansible inventory',
      brief: 'Ansible keeps its list of servers in an <b>inventory</b> file. Hosts are grouped under names in square brackets, like <code>[web]</code>.',
      task: 'How many hosts are in the <code>web</code> group of <code>~/ansible/inventory.ini</code>? <code>submit</code> the number.', answer: function(v){ return String(v.n); },
      hints: ['<code>cd ansible</code> and <code>cat inventory.ini</code>.', '<code>ansible web -i inventory.ini --list-hosts</code> counts them for you.'],
      make: function(r){ var n = r.int(3, 6), web = [], db = [], i; for(i = 1; i <= n; i++) web.push('web-' + chPad(i) + '.prod.internal ansible_user=deploy'); for(i = 1; i <= r.int(1, 3); i++) db.push('db-' + chPad(i) + '.prod.internal');
        return {v: {n: n}, fs: chDevFs({'ansible/inventory.ini': '[web]\n' + web.join('\n') + '\n\n[db]\n' + db.join('\n') + '\n\n[monitoring]\n# web-99.prod.internal (retired)\ngrafana.prod.internal\n'})}; }}
  ]);
  dpChDefine('devops', 'advanced', [
    {id: 'non-root', title: 'Don\'t run as root', teaser: 'Dockerfile USER',
      brief: 'Security review: the app container runs as <b>root</b>. If someone breaks into the app, they get root inside the container. The image already has a user called <code>app</code>.',
      task: 'Make the container run as <code>app</code>: add a <code>USER app</code> line before <code>CMD</code> in <code>~/app/Dockerfile</code>. The mission completes by itself.',
      check: function(c){ var t = c.read(CH_HOME + '/app/Dockerfile') || '', L = chDockerfileLint(t); if(L.err) return false; var ls = L.steps, u = -1, cm = -1; ls.forEach(function(l, i){ if(/^USER\s+app\s*$/i.test(l)) u = i; if(/^CMD\s/i.test(l)) cm = i; }); return u > -1 && cm > u && L.user === 'app'; },
      hints: ['<code>cd app</code> and <code>docker build .</code> warns about root.', 'Use <code>nano Dockerfile</code> and add <code>USER app</code> on the line just above <code>CMD</code>.'],
      make: function(r){ var k = r.pick([['python:3.12-slim', 'pip install -r requirements.txt', 'python app.py'], ['node:22-alpine', 'npm ci --omit=dev', 'node server.js']]);
        return {v: {}, fs: chDevFs({'app/Dockerfile': 'FROM ' + k[0] + '\nWORKDIR /app\nRUN adduser --disabled-password app\nCOPY . .\nRUN ' + k[1] + '\nEXPOSE ' + r.pick([3000, 8000, 8080]) + '\nCMD ["' + k[2].split(' ').join('", "') + '"]\n'})}; }},
    {id: 'add-tests', title: 'Test before you deploy', teaser: 'add a CI step',
      brief: 'The pipeline deploys straight after building. Last week a bug went live because nothing ran the tests.',
      task: 'Add a step that runs <code>npm test</code> <b>before</b> the deploy step in <code>ci.yml</code>. The mission completes by itself.',
      check: function(c){ var j = chCiParse(c.read(CH_CI_FILE)), flat = []; j.forEach(function(x){ x.steps.forEach(function(s){ flat.push(s); }); });
        var ti = -1, di = -1; flat.forEach(function(s, i){ if(ti < 0 && /npm (run )?test\b/.test(s.run || '')) ti = i; if(/deploy/i.test(chCiLabel(s))) di = i; });
        return ti > -1 && di > ti && CH_RUNNERS.indexOf((j[0] || {}).runsOn) > -1; },
      hints: ['Steps are the lines starting with <code>- run:</code> or <code>- name:</code> under <code>steps:</code>.', 'In <code>nano</code>, add <code>      - run: npm test</code> after <code>npm run build</code> (same indent as the other steps). Check with <code>ci run</code>.'],
      make: function(r){ var jobs = [{id: 'build-and-deploy', steps: ['npm ci', ['Build', 'npm run build'], ['Deploy', './scripts/deploy.sh ' + r.pick(['production', 'prod', 'live'])]]}]; return {v: {}, fs: chDevFs({'app/.github/workflows/ci.yml': chCiYaml(jobs, 'Deploy')})}; }},
    {id: 'blue-green', title: 'Flip to the new version', teaser: 'blue/green deploy',
      brief: function(v){ return 'With a <b>blue/green</b> deploy, two copies of the app run side by side and nginx sends traffic to one of them. The new release is running on <b>' + v.to + '</b> and has passed its checks. Right now nginx still sends everyone to <b>' + v.from + '</b>.'; },
      task: function(v){ return 'Switch <code>/etc/nginx/conf.d/app.conf</code> so traffic goes to <code>app_' + v.to + '</code>, check it with <code>nginx -t</code> and reload with <code>nginx -s reload</code>. The mission completes after the reload.'; },
      check: function(c){ var t = c.read('/etc/nginx/conf.d/app.conf') || '', pp = (t.match(/proxy_pass\s+http:\/\/([\w-]+)\s*;/) || [])[1]; return pp === 'app_' + c.v.to && /upstream\s+app_blue/.test(t) && /upstream\s+app_green/.test(t) && !!c.world.dev.reloaded && DP_CH_CMDS.nginx(['-t']).out !== undefined; },
      hints: function(v){ return ['<code>cat /etc/nginx/conf.d/app.conf</code>: the <code>proxy_pass</code> line decides where traffic goes.', '<code>sed -i \'s/proxy_pass http:\\/\\/app_' + v.from + '/proxy_pass http:\\/\\/app_' + v.to + '/\' /etc/nginx/conf.d/app.conf</code>, then <code>nginx -t</code> and <code>nginx -s reload</code>.']; },
      make: function(r){ var from = r.pick(['blue', 'green']), to = from === 'blue' ? 'green' : 'blue', pb = r.int(8081, 8084), pg = pb + 10;
        var conf = 'upstream app_blue {\n    server 127.0.0.1:' + pb + ';\n}\n\nupstream app_green {\n    server 127.0.0.1:' + pg + ';\n}\n\nserver {\n    listen 80;\n    server_name shop.test;\n\n    location / {\n        proxy_pass http://app_' + from + ';\n    }\n}\n';
        var fs = chBase(); chPut(fs, '/etc/nginx/conf.d/app.conf', conf); return {v: {from: from, to: to}, fs: fs, world: {dev: {}}}; }},
    {id: 'cron-add', title: 'Schedule the cleanup', teaser: 'write a cron line',
      brief: function(v){ return 'The script <code>/opt/scripts/cleanup.sh</code> deletes old temp files. It should run <b>every day at ' + chPad(v.h) + ':' + chPad(v.m) + '</b>. Format: <code>minute hour day month weekday command</code>, where <code>*</code> means "every".'; },
      task: 'Add a crontab line that runs the script at that time every day. Keep the existing jobs. The mission completes by itself.',
      check: function(c){ var n = chGet(c.fs, CH_CRON), t = n ? n.c : '', ls = t.split('\n').map(function(l){ return l.trim(); });
        return ls.some(function(l){ var p = l.split(/\s+/); return p.length >= 6 && +p[0] === c.v.m && /^\d+$/.test(p[0]) && +p[1] === c.v.h && /^\d+$/.test(p[1]) && p[2] === '*' && p[3] === '*' && p[4] === '*' && p[5] === '/opt/scripts/cleanup.sh'; }) && ls.some(function(l){ return l.indexOf('backup.sh') > -1; }); },
      hints: function(v){ return ['<code>crontab -e</code> opens your crontab in the editor.', 'Add <code>' + v.m + ' ' + v.h + ' * * * /opt/scripts/cleanup.sh</code> on a new line, save with Ctrl+S and close with Esc.']; },
      make: function(r){ var h = r.pick([1, 2, 4, 23]), m = r.pick([15, 30, 45]), fs = chBase(); chPut(fs, CH_CRON, '# m h dom mon dow command\n0 3 * * * /opt/scripts/backup.sh\n'); chPut(fs, '/opt/scripts/cleanup.sh', '#!/bin/sh\nfind /tmp -mtime +7 -delete\n', 'rwxr-xr-x'); return {v: {h: h, m: m}, fs: fs}; }}
  ]);
