
  // ---------- Challenges: Docker (pretend containers on the lab server) ----------
  DP_CH_HELP.docker = '  docker ps [-a] | logs [--tail N] NAME | inspect NAME | stats [--no-stream] | port NAME\n  docker stop|start|restart|rm [-f] NAME | exec NAME env | images [-f dangling=true]\n  docker image prune [-f] | rmi IMAGE | run -d --name NAME -p HOST:CONTAINER IMAGE';
  function chCtr(r, o){
    return Object.assign({id: r.hex(12), name: 'app', image: 'nginx:1.27', cmd: '"/docker-entrypoint.…"', status: 'running', exit: 0, mins: r.int(30, 900), ports: [], mem: r.int(40, 300), cpu: (r.int(1, 90) / 10).toFixed(1), logs: 'ok\n', env: {PATH: '/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin'}, restarts: 0}, o);
  }
  function chImg(r, repo, tag, size, dangling){ return {repo: dangling ? '<none>' : repo, tag: dangling ? '<none>' : tag, id: r.hex(12), size: size, dangling: !!dangling, days: r.int(1, 60)}; }
  function chD_(){ return dpChState.world && dpChState.world.docker; }
  function chAgo(mins){ return mins < 60 ? mins + ' minutes' : mins < 1440 ? Math.floor(mins / 60) + ' hours' : Math.floor(mins / 1440) + ' days'; }
  function chCtrStatus(c){ return c.status === 'running' ? 'Up ' + chAgo(c.mins) : c.status === 'restarting' ? 'Restarting (' + c.exit + ') ' + r2(c) + ' seconds ago' : c.status === 'created' ? 'Created' : 'Exited (' + c.exit + ') ' + chAgo(c.mins) + ' ago'; }
  function r2(c){ return (c.id.charCodeAt(0) % 20) + 2; }
  function chFindCtr(d, key){ return d.containers.filter(function(c){ return c.name === key || c.id.indexOf(key) === 0; })[0]; }
  DP_CH_CMDS.docker = function(args){
    if(args[0] === 'build') return chDevDockerBuild(args);
    var d = chD_();
    if(!d) return {err: 'Cannot connect to the Docker daemon at unix:///var/run/docker.sock. Is the docker daemon running?'};
    var sub = args[0], a = args.slice(1), o = chFlags(a, 'n:');
    if(sub === 'container' && a[0]){ sub = a[0] === 'ls' ? 'ps' : a[0] === 'prune' ? 'container-prune' : a[0]; a = a.slice(1); o = chFlags(a, 'n:'); }
    if(sub === 'image' && a[0]){ sub = a[0] === 'ls' ? 'images' : a[0] === 'prune' ? 'image-prune' : a[0] === 'rm' ? 'rmi' : a[0]; a = a.slice(1); o = chFlags(a, 'n:'); }
    var portStr = function(c){ return c.ports.map(function(p){ return '0.0.0.0:' + p.h + '->' + p.c + '/tcp'; }).join(', '); };
    switch(sub){
      case 'ps': {
        var list = d.containers.filter(function(c){ return o.f.a || o.o.all || c.status === 'running' || c.status === 'restarting'; });
        if(o.f.q) return {out: list.map(function(c){ return c.id; }).join('\n')};
        return {out: chTable([['CONTAINER ID', 'IMAGE', 'COMMAND', 'CREATED', 'STATUS', 'PORTS', 'NAMES']].concat(list.map(function(c){ return [c.id, c.image, c.cmd, chAgo(c.mins + 30) + ' ago', chCtrStatus(c), portStr(c), c.name]; })))};
      }
      case 'logs': {
        var c = chFindCtr(d, o.a[0]); if(!c) return {err: 'Error response from daemon: No such container: ' + (o.a[0] || '')};
        var lines = c.logs.replace(/\n$/, '').split('\n'), tail = o.o.tail || (a.indexOf('-n') > -1 ? o.n : null);
        if(tail) lines = lines.slice(-parseInt(tail, 10));
        return {out: lines.join('\n')};
      }
      case 'inspect': {
        var c1 = chFindCtr(d, o.a[0]); if(!c1) return {err: 'Error: No such object: ' + (o.a[0] || '')};
        var pb = {}; c1.ports.forEach(function(p){ pb[p.c + '/tcp'] = [{HostIp: '0.0.0.0', HostPort: String(p.h)}]; });
        var j = [{Id: c1.id + 'f0e1d2c3b4a5968778695a4b3c2d1e0f', Name: '/' + c1.name, State: {Status: c1.status, Running: c1.status === 'running', Restarting: c1.status === 'restarting', ExitCode: c1.exit, OOMKilled: c1.exit === 137}, RestartCount: c1.restarts, Config: {Image: c1.image, Env: Object.keys(c1.env).map(function(k){ return k + '=' + c1.env[k]; })}, HostConfig: {Memory: (c1.memLimit || 0) * 1048576, RestartPolicy: {Name: c1.restartPolicy || 'no'}}, NetworkSettings: {Ports: pb}}];
        return {out: JSON.stringify(j, null, 4)};
      }
      case 'stats': {
        var run = d.containers.filter(function(c){ return c.status === 'running'; });
        return {out: chTable([['CONTAINER ID', 'NAME', 'CPU %', 'MEM USAGE / LIMIT', 'MEM %']].concat(run.map(function(c){ var lim = c.memLimit || 2048; return [c.id, c.name, c.cpu + '%', c.mem + 'MiB / ' + (lim / 1024).toFixed(2) + 'GiB', (c.mem / lim * 100).toFixed(2) + '%']; })))};
      }
      case 'port': {
        var c2 = chFindCtr(d, o.a[0]); if(!c2) return {err: 'Error: No such container: ' + (o.a[0] || '')};
        return {out: c2.ports.map(function(p){ return p.c + '/tcp -> 0.0.0.0:' + p.h; }).join('\n')};
      }
      case 'stop': case 'start': case 'restart': case 'kill': case 'rm': {
        if(!o.a.length) return {err: '"docker ' + sub + '" requires at least 1 argument.'};
        var out = [], err = [];
        o.a.forEach(function(k){
          var c3 = chFindCtr(d, k); if(!c3){ err.push('Error response from daemon: No such container: ' + k); return; }
          if(sub === 'rm'){ if(c3.status === 'running' && !o.f.f) { err.push('Error response from daemon: You cannot remove a running container ' + c3.id + '. Stop the container before attempting removal or force remove'); return; } d.containers.splice(d.containers.indexOf(c3), 1); out.push(k); return; }
          if(sub === 'stop' || sub === 'kill'){ c3.status = 'exited'; c3.exit = sub === 'kill' ? 137 : 0; c3.mins = 0; }
          else { if(c3.broken){ c3.status = 'restarting'; err.push('(it started, but crashed again: check the logs)'); } else { c3.status = 'running'; c3.exit = 0; c3.mins = 0; } }
          out.push(k);
        });
        return {out: out.join('\n'), err: err.join('\n')};
      }
      case 'exec': {
        var c4 = chFindCtr(d, o.a[0] && o.a[0].charAt(0) === '-' ? o.a[1] : o.a[0]); if(!c4) return {err: 'Error: No such container: ' + (o.a[0] || '')};
        if(c4.status !== 'running') return {err: 'Error response from daemon: Container ' + c4.id + ' is not running'};
        var cmd = o.a.slice(1);
        if(cmd[0] === 'env' || cmd[0] === 'printenv') return {out: Object.keys(c4.env).map(function(k){ return k + '=' + c4.env[k]; }).join('\n')};
        if(cmd[0] === 'cat' && c4.files && c4.files[cmd[1]]) return {out: c4.files[cmd[1]].replace(/\n$/, '')};
        if(cmd[0] === 'ls') return {out: Object.keys(c4.files || {}).join('\n') || 'bin  etc  usr  var'};
        return {err: 'This lab only supports: docker exec NAME env | ls | cat FILE'};
      }
      case 'images': {
        var im = d.images.filter(function(i){ var f = chOpt(a, '-f') || chOpt(a, '--filter'); return !(f && /dangling=true/.test(f)) || i.dangling; });
        return {out: chTable([['REPOSITORY', 'TAG', 'IMAGE ID', 'CREATED', 'SIZE']].concat(im.map(function(i){ return [i.repo, i.tag, i.id, i.days + ' days ago', i.size]; })))};
      }
      case 'image-prune': {
        var gone = d.images.filter(function(i){ return i.dangling; });
        d.images = d.images.filter(function(i){ return !i.dangling; });
        return {out: gone.length ? 'Deleted Images:\n' + gone.map(function(i){ return 'deleted: sha256:' + i.id; }).join('\n') + '\n\nTotal reclaimed space: ' + gone.length * 240 + 'MB' : 'Total reclaimed space: 0B'};
      }
      case 'container-prune': {
        var dead = d.containers.filter(function(c){ return c.status === 'exited' || c.status === 'created'; });
        d.containers = d.containers.filter(function(c){ return dead.indexOf(c) < 0; });
        return {out: 'Deleted Containers:\n' + dead.map(function(c){ return c.id; }).join('\n')};
      }
      case 'rmi': {
        var err2 = [], out2 = [];
        o.a.forEach(function(k){ var i = d.images.filter(function(x){ return x.id.indexOf(k) === 0 || x.repo + ':' + x.tag === k || x.repo === k; })[0]; if(!i){ err2.push('Error: No such image: ' + k); return; } if(d.containers.some(function(c){ return c.image === i.repo + ':' + i.tag; }) && !o.f.f){ err2.push('Error response from daemon: conflict: unable to remove repository reference "' + k + '" - container is using its referenced image'); return; } d.images.splice(d.images.indexOf(i), 1); out2.push('Deleted: sha256:' + i.id); });
        return {out: out2.join('\n'), err: err2.join('\n')};
      }
      case 'run': {
        var name = chOpt(a, '--name'), p = chOpt(a, '-p') || chOpt(a, '--publish'), rest = [];
        for(var i = 0; i < a.length; i++){ if(a[i] === '--name' || a[i] === '-p' || a[i] === '--publish' || a[i] === '-e'){ i++; continue; } if(a[i].charAt(0) === '-') continue; rest.push(a[i]); }
        var image = rest[0]; if(!image) return {err: '"docker run" requires at least 1 argument: an image'};
        if(!/:/.test(image)) image += ':latest';
        if(name && chFindCtr(d, name)) return {err: 'docker: Error response from daemon: Conflict. The container name "/' + name + '" is already in use.'};
        var ports = [];
        if(p){ var pm = p.match(/^(\d+):(\d+)$/); if(!pm) return {err: 'docker: invalid publish spec: ' + p + ' (use HOST:CONTAINER, e.g. 8080:80)'}; if(d.containers.some(function(c){ return c.status === 'running' && c.ports.some(function(x){ return x.h === +pm[1]; }); })) return {err: 'docker: Error response from daemon: driver failed programming external connectivity: Bind for 0.0.0.0:' + pm[1] + ' failed: port is already allocated.'}; ports.push({h: +pm[1], c: +pm[2]}); }
        var nc = chCtr(chRng(Date.now()), {name: name || ('eager_' + chRng(Date.now()).pick(['turing', 'hopper', 'lovelace'])), image: image, mins: 0, ports: ports, detached: a.indexOf('-d') > -1});
        d.containers.unshift(nc);
        return {out: nc.id + '0f1e2d3c4b5a69788796a5b4c3d2e1f0a9b8c7d6e5f4a3b2c1d0e9f8a7b6c5d4'.slice(0, 52)};
      }
      case 'version': return {out: 'Docker version 27.1.1, build lab'};
      default: return {err: 'docker: \'' + (sub || '') + '\' is not supported in this lab. Try: ps, logs, inspect, stats, port, stop, start, restart, rm, exec, images, image prune, rmi, run'};
    }
  };
  function chDockerBase(r){
    return {containers: [
      chCtr(r, {name: 'shop-web', image: 'nginx:1.27', ports: [{h: 80, c: 80}], logs: '10.0.0.4 - - "GET / HTTP/1.1" 200 612\n10.0.0.9 - - "GET /cart HTTP/1.1" 200 1024\n'}),
      chCtr(r, {name: 'api', image: 'shop/api:2.4.1', cmd: '"python app.py"', ports: [{h: 5000, c: 5000}], env: {PATH: '/usr/local/bin:/usr/bin', DB_HOST: 'db', DB_PORT: '5432', LOG_LEVEL: 'info'}, logs: ' * Serving Flask app "app"\n * Running on http://0.0.0.0:5000\n'}),
      chCtr(r, {name: 'db', image: 'postgres:16', cmd: '"docker-entrypoint.s…"', ports: [], mem: 420, logs: 'database system is ready to accept connections\n'}),
      chCtr(r, {name: 'cache', image: 'redis:7', cmd: '"docker-entrypoint.s…"', ports: [{h: 6379, c: 6379}], mem: 30, logs: 'Ready to accept connections tcp\n'})
    ], images: [chImg(r, 'nginx', '1.27', '188MB'), chImg(r, 'shop/api', '2.4.1', '412MB'), chImg(r, 'postgres', '16', '432MB'), chImg(r, 'redis', '7', '117MB')]};
  }
  dpChDefine('docker', 'beginner', [
    {id: 'count-running', title: 'What\'s running?', teaser: 'docker ps',
      brief: 'You\'ve just been given access to a Docker host. First question from your lead: how many containers are running right now?',
      task: 'Count the <b>running</b> containers and <code>submit</code> the number.', answer: function(v){ return String(v.n); },
      hints: ['<code>docker ps</code> lists running containers (<code>docker ps -a</code> also shows stopped ones).', 'You can count with <code>docker ps -q | wc -l</code>.'],
      make: function(r){ var d = chDockerBase(r), extra = r.int(1, 3); for(var i = 0; i < extra; i++) d.containers.push(chCtr(r, {name: 'job-' + r.hex(3), image: 'shop/worker:1.' + r.int(0, 9), status: 'exited', exit: 0, mins: r.int(60, 3000)}));
        if(r.next() < 0.6) d.containers.push(chCtr(r, {name: 'mailer', image: 'shop/mailer:0.9', ports: []}));
        return {v: {n: d.containers.filter(function(c){ return c.status === 'running'; }).length}, world: {docker: d}}; }},
    {id: 'find-port', title: 'Find the port', teaser: 'docker ps / docker port',
      brief: function(v){ return 'The team wants to try the <code>' + v.name + '</code> container in a browser, but nobody remembers which port on the server it\'s published on.'; },
      task: 'Find the <b>host</b> port and <code>submit</code> it.', answer: function(v){ return String(v.port); },
      hints: function(v){ return ['<code>docker ps</code>: the PORTS column reads HOST->CONTAINER.', '<code>docker port ' + v.name + '</code> shows just that container.']; },
      make: function(r){ var d = chDockerBase(r), port = r.pick([8081, 8090, 9080, 7000, 8443]), name = r.pick(['grafana', 'admin-ui', 'docs-site']);
        d.containers.push(chCtr(r, {name: name, image: name === 'grafana' ? 'grafana/grafana:11.1' : 'shop/' + name + ':1.2', ports: [{h: port, c: name === 'grafana' ? 3000 : 80}]})); return {v: {port: port, name: name}, world: {docker: d}}; }},
    {id: 'stop-old', title: 'Stop the old worker', teaser: 'docker stop',
      brief: function(v){ return 'The old background worker <code>' + v.name + '</code> was replaced last week, but it\'s still running and sending duplicate emails.'; },
      task: 'Stop it. The mission completes by itself.',
      check: function(c){ var x = chFindCtr(c.world.docker, c.v.name); return !x || x.status === 'exited'; },
      hints: function(v){ return ['<code>docker ps</code> to see it.', '<code>docker stop ' + v.name + '</code>']; },
      make: function(r){ var d = chDockerBase(r), name = r.pick(['old-worker', 'worker-legacy', 'mailer-v1']); d.containers.push(chCtr(r, {name: name, image: 'shop/worker:0.' + r.int(1, 9)})); return {v: {name: name}, world: {docker: d}}; }},
    {id: 'read-logs', title: 'Read the logs', teaser: 'docker logs',
      brief: function(v){ return 'The <code>' + v.name + '</code> container stopped last night. Whatever went wrong, it wrote it to its logs before it died.'; },
      task: 'Find the error code in the last lines of its logs and <code>submit</code> it (like <code>E1234</code>).', answer: function(v){ return v.code; },
      hints: function(v){ return ['<code>docker ps -a</code> shows stopped containers too.', '<code>docker logs ' + v.name + '</code> (add <code>--tail 5</code> for just the end).']; },
      make: function(r){ var d = chDockerBase(r), name = r.pick(['payments', 'invoices', 'reports']), code = 'E' + r.int(1000, 9999);
        d.containers.push(chCtr(r, {name: name, image: 'shop/' + name + ':3.' + r.int(0, 9), status: 'exited', exit: 1, logs: chLines(18, function(i){ return '2026-09-28T01:' + chPad(i) + ':00Z INFO processed batch ' + (i + 1); }) + '2026-09-28T01:19:02Z ERROR ' + code + ': could not reach bank API (timeout after 30s)\n2026-09-28T01:19:02Z FATAL shutting down\n'}));
        return {v: {name: name, code: code}, world: {docker: d}}; }}
  ]);
  dpChDefine('docker', 'intermediate', [
    {id: 'crashloop', title: 'The restart loop', teaser: 'Restarting (N): read the exit code',
      brief: 'One container keeps restarting over and over. Docker shows why in the status: every restart ends with the same exit code.',
      task: 'Find the restarting container\'s exit code and <code>submit</code> it.', answer: function(v){ return String(v.code); },
      hints: ['<code>docker ps -a</code>: look for <b>Restarting (N)</b> in STATUS. N is the exit code.', 'Or <code>docker inspect NAME</code> and look at <code>State.ExitCode</code>.'],
      make: function(r){ var d = chDockerBase(r), code = r.pick([1, 2, 126, 127, 137, 139]); d.containers.splice(r.int(0, 4), 0, chCtr(r, {name: r.pick(['scheduler', 'importer', 'thumbnailer']), image: 'shop/jobs:4.' + r.int(0, 9), status: 'restarting', exit: code, restarts: r.int(8, 40), ports: [], logs: 'starting...\nerror: exit ' + code + '\n'})); return {v: {code: code}, world: {docker: d}}; }},
    {id: 'mem-hog', title: 'Memory hog', teaser: 'docker stats, then stop it',
      brief: 'The server is running out of memory. One container is using far more than the rest.',
      task: 'Find the container using the most memory and stop it. The mission completes by itself.',
      check: function(c){ var x = chFindCtr(c.world.docker, c.v.name); return x && x.status !== 'running' && c.world.docker.containers.filter(function(y){ return y.status === 'running'; }).length >= 3; },
      hints: ['<code>docker stats --no-stream</code> shows memory use per container.', '<code>docker stop NAME</code>'],
      make: function(r){ var d = chDockerBase(r), name = r.pick(['report-builder', 'image-resizer', 'search-indexer']); d.containers.push(chCtr(r, {name: name, image: 'shop/' + name + ':1.' + r.int(0, 9), mem: r.int(1400, 1900), cpu: '87.' + r.int(1, 9)})); return {v: {name: name}, world: {docker: d}}; }},
    {id: 'dangling', title: 'Clean up the images', teaser: 'docker image prune',
      brief: 'The disk is almost full. Old builds left behind lots of untagged images (shown as <code>&lt;none&gt;</code>). They are called <i>dangling</i> images and are safe to delete.',
      task: 'Remove every dangling image, but keep the tagged ones. The mission completes by itself.',
      check: function(c){ var im = c.world.docker.images; return !im.some(function(i){ return i.dangling; }) && im.length >= 4; },
      hints: ['<code>docker images</code> lists them; <code>docker images -f dangling=true</code> shows only the dangling ones.', '<code>docker image prune</code> removes all dangling images at once.'],
      make: function(r){ var d = chDockerBase(r), n = r.int(3, 7); for(var i = 0; i < n; i++) d.images.push(chImg(r, '', '', r.int(200, 900) + 'MB', true)); d.images = r.shuffle(d.images); return {world: {docker: d}}; }},
    {id: 'env-check', title: 'Which database?', teaser: 'docker exec env / inspect',
      brief: function(v){ return 'The <code>' + v.name + '</code> service talks to a database, but which one? Its settings come from environment variables inside the container.'; },
      task: 'Find the value of <code>DB_HOST</code> for that container and <code>submit</code> it.', answer: function(v){ return v.host; },
      hints: function(v){ return ['<code>docker exec ' + v.name + ' env</code> prints the environment inside the container.', 'Or look under <code>Config.Env</code> in <code>docker inspect ' + v.name + '</code>.']; },
      make: function(r){ var d = chDockerBase(r), host = r.pick(['db-primary.internal', 'pg-eu-1.corp', 'orders-db', 'db.prod.local']), name = r.pick(['orders', 'billing', 'accounts']);
        d.containers.push(chCtr(r, {name: name, image: 'shop/' + name + ':2.' + r.int(0, 9), env: {PATH: '/usr/local/bin:/usr/bin', DB_HOST: host, DB_PORT: '5432', DB_USER: name, CACHE_HOST: 'cache'}})); return {v: {host: host, name: name}, world: {docker: d}}; }}
  ]);
  dpChDefine('docker', 'advanced', [
    {id: 'run-web', title: 'Start it the right way', teaser: 'docker run -d --name -p',
      brief: function(v){ return 'Marketing wants a second web server for a campaign page. Start one from the <code>' + v.image + '</code> image, name it <code>' + v.name + '</code>, and publish container port 80 on host port <code>' + v.port + '</code>. It should run in the background.'; },
      task: 'Start the container. The mission completes by itself.',
      check: function(c){ var x = chFindCtr(c.world.docker, c.v.name); return x && x.status === 'running' && x.image === c.v.image && x.ports.some(function(p){ return p.h === c.v.port && p.c === 80; }) && x.detached; },
      hints: function(v){ return ['<code>docker run</code> starts a new container. <code>-d</code> = in the background, <code>--name</code> = its name, <code>-p HOST:CONTAINER</code> = publish a port.', '<code>docker run -d --name ' + v.name + ' -p ' + v.port + ':80 ' + v.image + '</code>']; },
      make: function(r){ var v = {image: 'nginx:' + r.pick(['1.27', '1.26', '1.25']), name: r.pick(['campaign', 'landing', 'promo']), port: r.pick([8081, 8088, 9090])}; return {v: v, world: {docker: chDockerBase(r)}}; }},
    {id: 'prune-exited', title: 'Remove the dead ones', teaser: 'docker rm / container prune',
      brief: 'Months of one-off jobs have left lots of stopped containers behind. They clutter <code>docker ps -a</code> and waste disk.',
      task: 'Remove every stopped (exited) container, without touching running ones. The mission completes by itself.',
      check: function(c){ var cs = c.world.docker.containers; return !cs.some(function(x){ return x.status === 'exited'; }) && cs.filter(function(x){ return x.status === 'running'; }).length >= 4; },
      hints: ['<code>docker ps -a</code> shows them with status <b>Exited</b>.', '<code>docker rm NAME NAME ...</code> or, for all stopped ones at once, <code>docker container prune</code>.'],
      make: function(r){ var d = chDockerBase(r), n = r.int(3, 6); for(var i = 0; i < n; i++) d.containers.push(chCtr(r, {name: 'job-' + r.hex(4), image: 'shop/jobs:4.' + r.int(0, 9), status: 'exited', exit: r.pick([0, 0, 1]), mins: r.int(100, 20000)})); d.containers = r.shuffle(d.containers); return {world: {docker: d}}; }},
    {id: 'image-version', title: 'Which version is live?', teaser: 'image tags',
      brief: function(v){ return 'A customer reports a bug that was fixed in <code>' + v.name + '</code> version ' + v.fixed + '. Is the fix actually running?'; },
      task: function(v){ return 'Find which image tag (version) the <code>' + v.name + '</code> container is running and <code>submit</code> it (like <code>3.2.1</code>).'; }, answer: function(v){ return v.tag; },
      hints: ['<code>docker ps</code>: the IMAGE column shows <code>name:tag</code>.'],
      make: function(r){ var d = chDockerBase(r), name = r.pick(['checkout', 'catalog', 'profile']), tag = r.int(2, 4) + '.' + r.int(0, 9) + '.' + r.int(0, 9);
        d.containers.push(chCtr(r, {name: name, image: 'shop/' + name + ':' + tag})); d.images.push(chImg(r, 'shop/' + name, tag, '301MB')); d.images.push(chImg(r, 'shop/' + name, (+tag.split('.')[0] + 1) + '.0.0', '305MB'));
        return {v: {name: name, tag: tag, fixed: (+tag.split('.')[0] + 1) + '.0.0'}, world: {docker: d}}; }},
    {id: 'restart-service', title: 'Bring the queue back', teaser: 'docker start',
      brief: function(v){ return 'The server rebooted overnight and <code>' + v.name + '</code> didn\'t come back (it has no restart policy). Orders are piling up.'; },
      task: 'Get it running again. The mission completes by itself.',
      check: function(c){ var x = chFindCtr(c.world.docker, c.v.name); return x && x.status === 'running'; },
      hints: ['<code>docker ps -a</code>: it\'s there, just Exited.', '<code>docker start NAME</code> starts an existing container again (no need for <code>docker run</code>).'],
      make: function(r){ var d = chDockerBase(r), name = r.pick(['queue', 'rabbitmq', 'jobs-queue']); d.containers.push(chCtr(r, {name: name, image: 'rabbitmq:3.13', status: 'exited', exit: 0, mins: r.int(300, 700), ports: [{h: 5672, c: 5672}]})); return {v: {name: name}, world: {docker: d}}; }}
  ]);
