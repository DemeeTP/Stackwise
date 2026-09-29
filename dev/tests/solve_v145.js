// v145: solve every challenge in every topic, across several seeds, with real commands.
// Find missions: run the discovery commands, check the answer is visible in the output, then submit it.
// Fix missions: run the fix commands and check the mission completes by itself.
const { chromium } = require('playwright');
const B = require('./_paths').BASE;
const SEEDS = (process.env.SEEDS || '11,222,3333,44444').split(',').map(Number);
let fails = 0, oks = 0; const bad = (m) => { console.log('FAIL ' + m); fails++; };

// discovery commands for find missions (v = the mission's values)
const FIND = {
  'linux:first-look': v => ['ls', 'cat ' + v.file],
  'linux:hidden': v => ['ls -a', 'cat ' + v.file],
  'linux:deep-dive': v => ['cd projects/' + v.app + '/config', 'ls', 'cat *'],
  'linux:log-hunt': v => ['grep ERROR /var/log/app.log'],
  'linux:lost-key': v => ['find /srv -name ' + v.file, 'cat $(find)'],
  'linux:count-admins': v => ['grep admin data/users.csv | wc -l'],
  'linux:latest-release': v => ['tail -n 1 /var/log/deploy.log'],
  'linux:unique-visitors': v => ['cut -d " " -f 1 /var/log/nginx/access.log | sort -u | wc -l'],
  'git:find-commit': v => ['cd app', 'git log --oneline'],
  'git:leaked-secret': v => ['cd app', 'git log --stat', '@GITSHOW_ENV'],
  'git:blame': v => ['cd app', 'git blame src/prices.py'],
  'git:count-author': v => ['cd app', 'git log --author=' + v.who + ' --oneline | wc -l'],
  'docker:count-running': v => ['docker ps -q | wc -l'],
  'docker:find-port': v => ['docker port ' + v.name],
  'docker:read-logs': v => ['docker logs ' + v.name],
  'docker:crashloop': v => ['docker ps -a'],
  'docker:env-check': v => ['docker exec ' + v.name + ' env'],
  'docker:image-version': v => ['docker ps'],
  'kubernetes:count-pods': v => ['kubectl get pods -n shop | grep Running | wc -l'],
  'kubernetes:which-node': v => ['kubectl get pods -n shop -o wide'],
  'kubernetes:nodeport': v => ['kubectl get svc -n shop'],
  'kubernetes:crashloop-env': v => ['kubectl get pods -n shop', '@KLOGS'],
  'kubernetes:which-namespace': v => ['kubectl get pods -A'],
  'kubernetes:label-count': v => ['kubectl get pods -A -l tier=backend'],
  'kubernetes:pending': v => ['kubectl get pods -n shop', '@KDESC'],
  'networking:my-ip': v => ['ip addr'],
  'networking:who-is-down': v => v.all.map(h => 'ping -c 2 ' + h),
  'networking:lookup': v => ['dig ' + v.host + ' +short'],
  'networking:who-listens': v => ['ss -tlnp'],
  'networking:http-status': v => ['curl -I ' + v.url],
  'networking:port-check': v => [3306, 5432, 27017].map(p => 'nc -zv ' + v.host + ' ' + p),
  'networking:redirect': v => ['curl -I http://shop.test'],
  'networking:traceroute': v => ['traceroute partner.example'],
  'networking:gateway': v => ['ip route'],
  'networking:header-hunt': v => ['curl -I https://api.shop.test/'],
  'python:run-it': v => ['python3 deploy_code.py'],
  'python:read-file': v => ['python3 check_hosts.py'],
  'python:top-500': v => ["sed -i 's/    counts\\[path\\]/    if status == \"500\":\\n        counts[path]/' top_paths.py", 'cat top_paths.py', 'python3 top_paths.py'],
  'cloud:account-id': v => ['aws sts get-caller-identity'],
  'cloud:bucket-count': v => ['aws s3 ls | wc -l'],
  'cloud:find-file': v => ['@S3FIND'],
  'cloud:public-bucket': v => ['@S3ACL'],
  'cloud:lost-instance': v => v.regions.map(r => 'aws ec2 describe-instances --region ' + r + ' --output table'),
  'cloud:no-mfa': v => ['@MFA'],
  'devops:count-jobs': v => ['ci run', 'ci run | grep job | wc -l'],
  'devops:failed-test': v => ['ci run'],
  'devops:cron-hour': v => ['crontab -l'],
  'devops:ansible-hosts': v => ['cd ansible', 'ansible web -i inventory.ini --list-hosts'],
};
// fix commands
const FIX = {
  'linux:make-room': v => ['mkdir ' + v.dir, 'touch ' + v.dir + '/' + v.file],
  'linux:executable': v => ['chmod +x scripts/' + v.file],
  'linux:clean-cache': v => ['rm cache/*.' + v.ext],
  'linux:fix-config': v => ['mv /etc/app/config.yml.bak /etc/app/config.yml'],
  'git:commit-work': v => ['cd app', 'git status', 'git add .', 'git commit -m "fix readme"'],
  'git:new-branch': v => ['cd app', 'git switch -c ' + v.branch],
  'git:tag-release': v => ['cd app', 'git tag ' + v.tag],
  'git:soft-undo': v => ['cd app', 'git reset --soft HEAD~1'],
  'git:stash-switch': v => ['cd app', 'git switch hotfix', 'git stash', 'git switch hotfix'],
  'git:revert': v => ['cd app', 'git log --oneline', 'git revert ' + v.bad.slice(0, 7)],
  'git:merge': v => ['cd app', 'git branch', 'git switch main', 'git merge ' + v.branch],
  'git:hard-reset': v => ['cd app', 'git status', 'git reset --hard'],
  'docker:stop-old': v => ['docker stop ' + v.name],
  'docker:mem-hog': v => ['docker stats --no-stream', 'docker stop ' + v.name],
  'docker:dangling': v => ['docker images -f dangling=true', 'docker image prune'],
  'docker:run-web': v => ['docker run -d --name ' + v.name + ' -p ' + v.port + ':80 ' + v.image],
  'docker:prune-exited': v => ['docker ps -a', 'docker container prune'],
  'docker:restart-service': v => ['docker ps -a', 'docker start ' + v.name],
  'kubernetes:scale-up': v => ['kubectl scale deployment ' + v.name + ' --replicas=' + v.n + ' -n shop'],
  'kubernetes:fix-image': v => ['kubectl set image deployment/' + v.name + ' ' + v.name + '=' + v.good + ' -n shop'],
  'kubernetes:restart-pod': v => ['kubectl delete pod ' + v.pod + ' -n shop', 'kubectl get pods -n shop'],
  'kubernetes:rollback': v => ['kubectl rollout history deployment/api -n shop', 'kubectl rollout undo deployment/api -n shop'],
  'kubernetes:scale-zero': v => ['kubectl scale deployment ' + v.name + ' --replicas=0 -n jobs'],
  'networking:fix-hosts': v => ['echo "' + v.ip + ' ' + v.host + '" >> /etc/hosts', 'ping -c 1 ' + v.host],
  'networking:stale-hosts': v => ["sed -i '/" + v.host + "/d' /etc/hosts", 'ping -c 1 ' + v.host],
  'python:fix-typo': v => ['python3 check.py', "sed -i 's/" + v.typo + "(/print(/' check.py", 'python3 check.py'],
  'python:disk-limit': v => ["sed -i 's/LIMIT = " + v.old + "/LIMIT = " + v.lim + "/' disk_alert.py", 'python3 disk_alert.py'],
  'python:off-by-one': v => ["sed -i 's/range(1, len(users))/range(len(users))/' count_users.py", 'python3 count_users.py'],
  'python:wrong-path': v => ['python3 error_count.py', 'ls logs', "sed -i 's/logs\\/app.log/logs\\/" + '@REAL' + "/' error_count.py", 'python3 error_count.py'],
  'python:wrong-key': v => ["sed -i 's/hostname/host/' inventory.py", 'python3 inventory.py'],
  'python:sort-load': v => ["sed -i 's/in servers:/in sorted(servers, key=lambda s: s[1], reverse=True):/' load.py", 'python3 load.py'],
  'python:missing-return': v => ["sed -i 's/        total += size/        total += size\\n    return total/' backup_size.py", 'python3 backup_size.py'],
  'python:str-int': v => ["sed -i 's/total += size/total += int(size)/' total_bytes.py", 'python3 total_bytes.py'],
  'python:healthy-list': v => ["sed -i 's/^healthy = \\[\\].*/healthy = [s[\"name\"] for s in servers if s[\"status\"] == \"up\"]/' healthy.py", 'python3 healthy.py'],
  'cloud:set-region': v => ['aws configure set region ' + v.region, 'aws ec2 describe-instances --output table'],
  'cloud:stop-dev': v => ['aws ec2 describe-instances --output table', 'aws ec2 stop-instances --instance-ids ' + v.id],
  'cloud:upload-report': v => ['aws s3 cp report.csv s3://' + v.bucket + '/' + v.prefix, 'aws s3 ls s3://' + v.bucket + ' --recursive'],
  'cloud:lock-bucket': v => ['aws s3api put-bucket-acl --bucket ' + v.bucket + ' --acl private'],
  'cloud:stop-biggest': v => ['aws ec2 describe-instances --output table', 'aws ec2 stop-instances --instance-ids ' + v.id],
  'cloud:delete-bucket': v => ['aws s3 rb s3://' + v.bucket, 'aws s3 rm s3://' + v.bucket + ' --recursive', 'aws s3 rb s3://' + v.bucket],
  'devops:pin-image': v => ['cd app', 'docker build .', "sed -i 's/" + v.lang + ':latest/' + v.pin + "/' Dockerfile", 'docker build .'],
  'devops:runs-on': v => ['ci run', "sed -i 's/" + v.bad + "/ubuntu-latest/' ~/app/.github/workflows/ci.yml", 'ci run'],
  'devops:tf-region': v => ['cd infra', 'terraform plan', 'terraform init', 'terraform plan', "sed -i 's/" + v.bad + '/' + v.good + "/' main.tf", 'terraform validate'],
  'devops:ci-secret': v => ["sed -i 's/" + v.key + ': "' + v.pw + '"/' + v.key + ': ${{ secrets.' + v.key + " }}/' ~/app/.github/workflows/ci.yml", 'ci run'],
  'devops:non-root': v => ['cd app', 'docker build .', "sed -i 's/^CMD/USER app\\nCMD/' Dockerfile", 'docker build .'],
  'devops:add-tests': v => ["sed -i 's/      - name: Deploy/      - run: npm test\\n      - name: Deploy/' ~/app/.github/workflows/ci.yml", 'ci run'],
  'devops:blue-green': v => ["sed -i 's/proxy_pass http:\\/\\/app_" + v.from + '/proxy_pass http:\\/\\/app_' + v.to + "/' /etc/nginx/conf.d/app.conf", 'nginx -t', 'nginx -s reload'],
  'devops:cron-add': v => ['crontab -l', 'echo "' + v.m + ' ' + v.h + ' * * * /opt/scripts/cleanup.sh" >> /var/spool/cron/crontabs/learner', 'crontab -l'],
};

(async () => {
  const br = await chromium.launch();
  const ctx = await br.newContext({ viewport: { width: 1440, height: 950 } });
  const p = await ctx.newPage(); const errors = [];
  p.on('pageerror', e => errors.push(e.message));
  await p.goto(B + '/challenges'); await p.waitForTimeout(2000); await p.keyboard.press('Escape');
  const topics = ['linux', 'git', 'docker', 'kubernetes', 'networking', 'python', 'cloud', 'devops'];
  const tids = await p.evaluate(() => window.__dpCh.pool());
  const missing = tids.filter(t => !FIND[t] && !FIX[t]); if (missing.length) bad('no solution for ' + missing.join(', '));
  console.log('pool', tids.length);
  const seenPicks = {};
  for (const seed of SEEDS) {
    for (const tp of topics) {
      const picks = await p.evaluate(([t, s]) => window.__dpCh.seed(t, s), [tp, seed]);
      seenPicks[tp] = seenPicks[tp] || new Set(); picks.forEach(x => seenPicks[tp].add(x));
      if (picks.length !== 9) bad(tp + ' seed ' + seed + ' has ' + picks.length + ' picks');
    }
    for (const tid of tids) {
      const r = await p.evaluate(async ([tid, FINDs, FIXs]) => {
        const FIND = eval('(' + FINDs + ')'), FIX = eval('(' + FIXs + ')');
        const H = window.__dpCh; H.run(tid, []); const v = H.v();
        const info = H.info().filter(x => x.tid === tid)[0];
        let cmds = (FIND[tid] || FIX[tid])(v), out = '';
        const exec = (c) => { const res = H.run2(c); out += '\n' + res; return res; };
        for (let c of cmds) {
          if (c === '@GITSHOW_ENV') { const log = exec('git log --stat'); const m = log.split('commit ').filter(b => /\.env/.test(b))[0]; if (m) exec('git show ' + m.slice(0, 7)); continue; }
          if (c === '@KLOGS') { const pods = exec('kubectl get pods -n shop'); const l = pods.split('\n').filter(x => /CrashLoop|Error/.test(x))[0]; if (l) exec('kubectl logs ' + l.split(/\s+/)[0] + ' -n shop'); continue; }
          if (c === '@KDESC') { const pods = exec('kubectl get pods -n shop'); const l = pods.split('\n').filter(x => /Pending/.test(x))[0]; if (l) exec('kubectl describe pod ' + l.split(/\s+/)[0] + ' -n shop'); continue; }
          if (c === '@S3FIND') { exec('aws s3 ls').split('\n').forEach(l => { const b = l.split(' ').pop(); if (b) exec('aws s3 ls s3://' + b + ' --recursive'); }); continue; }
          if (c === '@S3ACL') { exec('aws s3 ls').split('\n').forEach(l => { const b = l.split(' ').pop(); if (b) exec('aws s3api get-bucket-acl --bucket ' + b); }); continue; }
          if (c === '@MFA') { const u = JSON.parse(exec('aws iam list-users')).Users; let n = 0; u.forEach(x => { const d = JSON.parse(exec('aws iam list-mfa-devices --user-name ' + x.UserName)); if (!d.MFADevices.length) n++; }); out += '\nMFA-COUNT ' + n; continue; }
          if (c === 'cat $(find)') { const f = out.trim().split('\n').pop(); exec('cat ' + f); continue; }
          if (c.indexOf('@REAL') > -1) { const real = exec('ls logs').trim(); c = c.replace('@REAL', real); }
          exec(c);
        }
        let solved = H.solved();
        if (info.find) {
          const answers = [].concat(info.answer).map(String);
          const visible = answers.some(a => out.indexOf(a) > -1) || (tid === 'cloud:no-mfa' && out.indexOf('MFA-COUNT ' + answers[0]) > -1);
          const res = H.run2('submit ' + answers[0]);
          return { tid, find: true, visible, solved: H.solved(), before: solved, out: out.slice(-1500), ans: answers[0] };
        }
        return { tid, find: false, solved, out: out.slice(-1500) };
      }, [tid, objSrc(FIND), objSrc(FIX)]);
      if (r.find && !r.visible) bad(seed + ' ' + tid + ': answer "' + r.ans + '" not seen in output\n' + r.out);
      else if (r.find && r.before) bad(seed + ' ' + tid + ': solved before submit');
      else if (!r.solved) bad(seed + ' ' + tid + ': not solved\n' + r.out);
      else oks++;
    }
  }
  topics.forEach(tp => { if (seenPicks[tp].size < 10) bad(tp + ': new sets only ever showed ' + seenPicks[tp].size + ' different missions'); });
  if (errors.length) bad('page errors: ' + errors.slice(0, 3).join(' | '));
  console.log(oks + ' solved, ' + fails + ' failures');
  await br.close(); process.exit(fails ? 1 : 0);
})();
function objSrc(o) { return '{' + Object.keys(o).map(k => JSON.stringify(k) + ':' + o[k].toString()).join(',') + '}'; }
