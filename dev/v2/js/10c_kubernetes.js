
  // ---------- Challenges: Kubernetes (a pretend cluster behind kubectl) ----------
  DP_CH_HELP.kubernetes = '  kubectl get pods|deploy|svc|nodes|ns|events [-n NS | -A] [-o wide] [-l key=value]\n  kubectl describe pod|deploy|node NAME [-n NS] | logs POD [-n NS] [--previous]\n  kubectl scale deployment NAME --replicas=N [-n NS] | delete pod NAME [-n NS]\n  kubectl set image deployment/NAME CONTAINER=IMAGE | rollout undo|history|status deployment/NAME';
  var CH_K_NODES = ['node-a1', 'node-b2', 'node-c3'];
  function chK(){ return dpChState.world && dpChState.world.k8s; }
  function chKPod(r, d, idx){
    var bad = d.badImages && d.badImages.indexOf(d.image) > -1;
    var st = bad ? (d.badKind || 'CrashLoopBackOff') : (d.podStatus || 'Running');
    return {name: d.name + '-' + r.hex(5) + (d.rs ? '' : '') + '-' + r.hex(5).slice(0, 5), ns: d.ns, status: st, ready: st === 'Running' ? '1/1' : '0/1', restarts: st === 'CrashLoopBackOff' ? r.int(4, 30) : 0, age: r.int(1, 90) + (r.next() < 0.5 ? 'm' : 'h'),
      node: st === 'Pending' ? '<none>' : r.pick(CH_K_NODES), ip: st === 'Pending' ? '<none>' : '10.244.' + r.int(0, 3) + '.' + r.int(2, 250), image: d.image, labels: Object.assign({app: d.name}, d.labels || {}), deploy: d.name,
      logs: bad ? (d.badLogs || 'Error: failed to start\n') : (d.logs || 'started\nlistening on :8080\n'), events: bad ? (d.badEvents || []) : (d.events || [])};
  }
  function chKSync(r, d){   // make the pods match the deployment (after scale / new image / undo)
    var k = chK() || d._k, pods = k.pods.filter(function(p){ return p.deploy === d.name && p.ns === d.ns; });
    var same = pods.filter(function(p){ return p.image === d.image; });
    k.pods = k.pods.filter(function(p){ return !(p.deploy === d.name && p.ns === d.ns) || (p.image === d.image && same.indexOf(p) < d.replicas); });
    var have = k.pods.filter(function(p){ return p.deploy === d.name && p.ns === d.ns; }).length;
    for(var i = have; i < d.replicas; i++){ var np = chKPod(r, d, i); np.age = '2s'; k.pods.push(np); }
  }
  function chKCluster(r, deploys, extraPods, svcs){
    var k = {deploys: [], pods: [], svcs: svcs || [], nodes: CH_K_NODES.map(function(n, i){ return {name: n, status: 'Ready', roles: i === 0 ? 'control-plane' : '<none>', age: r.int(20, 200) + 'd', version: 'v1.30.' + r.int(1, 4)}; })};
    deploys.forEach(function(d){ d.history = d.history || [d.image]; d.container = d.container || d.name; k.deploys.push(d); for(var i = 0; i < d.replicas; i++) k.pods.push(chKPod(r, d, i)); });
    (extraPods || []).forEach(function(p){ k.pods.push(p); });
    return k;
  }
  function chKStd(r){
    return [
      {name: 'storefront', ns: 'shop', replicas: 2, image: 'shop/storefront:3.4.' + r.int(0, 9), labels: {tier: 'frontend'}},
      {name: 'api', ns: 'shop', replicas: 2, image: 'shop/api:2.' + r.int(1, 9) + '.0', labels: {tier: 'backend'}},
      {name: 'worker', ns: 'shop', replicas: 1, image: 'shop/worker:1.' + r.int(0, 9) + '.2', labels: {tier: 'backend'}},
      {name: 'prometheus', ns: 'monitoring', replicas: 1, image: 'prom/prometheus:v2.53.0'},
      {name: 'coredns', ns: 'kube-system', replicas: 2, image: 'registry.k8s.io/coredns:v1.11.1'}
    ];
  }
  DP_CH_CMDS.kubectl = function(args){
    var k = chK(); if(!k) return {err: 'The connection to the server localhost:8080 was refused - did you specify the right host or port?'};
    var ns = chOpt(args, '-n') || chOpt(args, '--namespace') || 'default', all = args.indexOf('-A') > -1 || args.indexOf('--all-namespaces') > -1;
    var wide = (chOpt(args, '-o') || '') === 'wide', sel = chOpt(args, '-l') || chOpt(args, '--selector');
    var pos = []; for(var i = 0; i < args.length; i++){ if(/^(-n|--namespace|-o|-l|--selector)$/.test(args[i])){ i++; continue; } if(args[i].charAt(0) === '-') continue; pos.push(args[i]); }
    var verb = pos[0], kind = (pos[1] || '').toLowerCase(), name = pos[2];
    if(kind.indexOf('/') > -1){ name = kind.split('/')[1]; kind = kind.split('/')[0]; }
    var kinds = {po: 'pods', pod: 'pods', pods: 'pods', deploy: 'deploy', deployment: 'deploy', deployments: 'deploy', svc: 'svc', service: 'svc', services: 'svc', no: 'nodes', node: 'nodes', nodes: 'nodes', ns: 'ns', namespace: 'ns', namespaces: 'ns', events: 'events', ev: 'events'};
    var K = kinds[kind];
    var inNs = function(x){ return all || x.ns === ns; };
    var matchSel = function(p){ if(!sel) return true; return sel.split(',').every(function(s){ var kv = s.split('='); return p.labels && p.labels[kv[0]] === kv[1]; }); };
    var R = chRng(Date.now());
    switch(verb){
      case 'get': {
        if(!K) return {err: 'error: the server doesn\'t have a resource type "' + kind + '"'};
        if(K === 'pods'){
          var ps = k.pods.filter(inNs).filter(matchSel).filter(function(p){ return !name || p.name === name; });
          if(!ps.length) return {out: name ? '' : 'No resources found in ' + (all ? 'any' : ns) + ' namespace.', err: name ? 'Error from server (NotFound): pods "' + name + '" not found' : ''};
          var head = (all ? ['NAMESPACE'] : []).concat(['NAME', 'READY', 'STATUS', 'RESTARTS', 'AGE']).concat(wide ? ['IP', 'NODE'] : []);
          return {out: chTable([head].concat(ps.map(function(p){ return (all ? [p.ns] : []).concat([p.name, p.ready, p.status, p.restarts, p.age]).concat(wide ? [p.ip, p.node] : []); })))};
        }
        if(K === 'deploy'){
          var ds = k.deploys.filter(inNs).filter(function(d){ return !name || d.name === name; });
          if(!ds.length) return {out: 'No resources found in ' + ns + ' namespace.'};
          return {out: chTable([(all ? ['NAMESPACE'] : []).concat(['NAME', 'READY', 'UP-TO-DATE', 'AVAILABLE', 'AGE']).concat(wide ? ['IMAGES'] : [])].concat(ds.map(function(d){ var ok = k.pods.filter(function(p){ return p.deploy === d.name && p.ns === d.ns && p.status === 'Running'; }).length; return (all ? [d.ns] : []).concat([d.name, ok + '/' + d.replicas, d.replicas, ok, '12d']).concat(wide ? [d.image] : []); })))};
        }
        if(K === 'svc'){
          var ss = k.svcs.filter(inNs);
          if(!ss.length) return {out: 'No resources found in ' + ns + ' namespace.'};
          return {out: chTable([(all ? ['NAMESPACE'] : []).concat(['NAME', 'TYPE', 'CLUSTER-IP', 'EXTERNAL-IP', 'PORT(S)', 'AGE'])].concat(ss.map(function(s){ return (all ? [s.ns] : []).concat([s.name, s.type, s.ip, s.ext || '<none>', s.ports.map(function(p){ return p.port + (p.nodePort ? ':' + p.nodePort : '') + '/TCP'; }).join(','), '30d']); })))};
        }
        if(K === 'nodes') return {out: chTable([['NAME', 'STATUS', 'ROLES', 'AGE', 'VERSION']].concat(k.nodes.map(function(n){ return [n.name, n.status, n.roles, n.age, n.version]; })))};
        if(K === 'ns'){ var nss = []; k.pods.concat(k.svcs).forEach(function(x){ if(nss.indexOf(x.ns) < 0) nss.push(x.ns); }); if(nss.indexOf('default') < 0) nss.push('default'); return {out: chTable([['NAME', 'STATUS', 'AGE']].concat(nss.sort().map(function(n){ return [n, 'Active', '90d']; })))}; }
        if(K === 'events'){ var ev = []; k.pods.filter(inNs).forEach(function(p){ (p.events || []).forEach(function(e){ ev.push([e[0], e[1], 'pod/' + p.name, e[2]]); }); }); return {out: ev.length ? chTable([['TYPE', 'REASON', 'OBJECT', 'MESSAGE']].concat(ev)) : 'No events found in ' + ns + ' namespace.'}; }
        break;
      }
      case 'describe': {
        if(K === 'pods'){
          var p = k.pods.filter(function(x){ return x.name === name && inNs(x); })[0] || k.pods.filter(function(x){ return x.name === name; })[0];
          if(!p) return {err: 'Error from server (NotFound): pods "' + name + '" not found in namespace "' + ns + '"' + (k.pods.some(function(x){ return x.name === name; }) ? ' (it\'s in another namespace: add -n)' : '')};
          if(p.ns !== ns && !all) return {err: 'Error from server (NotFound): pods "' + name + '" not found in namespace "' + ns + '" (try -n ' + p.ns + ')'};
          return {out: 'Name:         ' + p.name + '\nNamespace:    ' + p.ns + '\nNode:         ' + p.node + '\nLabels:       ' + Object.keys(p.labels).map(function(x){ return x + '=' + p.labels[x]; }).join(',') + '\nStatus:       ' + (p.status === 'Running' ? 'Running' : p.status === 'Pending' ? 'Pending' : 'Running') + '\nIP:           ' + p.ip + '\nContainers:\n  ' + p.deploy + ':\n    Image:          ' + p.image + '\n    State:          ' + (p.status === 'Running' ? 'Running' : 'Waiting\n      Reason:       ' + p.status) + '\n    Restart Count:  ' + p.restarts + (p.env ? '\n    Environment:\n' + Object.keys(p.env).map(function(e){ return '      ' + e + ':  ' + p.env[e]; }).join('\n') : '') + '\nEvents:\n' + (p.events && p.events.length ? chTable([['  Type', 'Reason', 'Age', 'Message']].concat(p.events.map(function(e){ return ['  ' + e[0], e[1], e[3] || '1m', e[2]]; }))) : '  <none>')};
        }
        if(K === 'deploy'){
          var d = k.deploys.filter(function(x){ return x.name === name && inNs(x); })[0]; if(!d) return {err: 'Error from server (NotFound): deployments.apps "' + name + '" not found in namespace "' + ns + '"'};
          return {out: 'Name:               ' + d.name + '\nNamespace:          ' + d.ns + '\nReplicas:           ' + d.replicas + ' desired\nPod Template:\n  Containers:\n   ' + d.container + ':\n    Image:        ' + d.image};
        }
        if(K === 'nodes'){ var n = k.nodes.filter(function(x){ return x.name === name; })[0]; if(!n) return {err: 'Error from server (NotFound): nodes "' + name + '" not found'}; return {out: 'Name:     ' + n.name + '\nRoles:    ' + n.roles + '\nStatus:   Ready\nCapacity:\n  cpu:     4\n  memory:  8Gi\nNon-terminated Pods: ' + k.pods.filter(function(p){ return p.node === n.name; }).length}; }
        return {err: 'error: you must specify the type of resource to describe, e.g. kubectl describe pod NAME'};
      }
      case 'logs': {
        var pn = pos[1], lp = k.pods.filter(function(x){ return x.name === pn; })[0];
        if(!lp) return {err: 'error: a pod name is needed: kubectl logs POD (see kubectl get pods)'};
        if(lp.ns !== ns && !all) return {err: 'Error from server (NotFound): pods "' + pn + '" not found in namespace "' + ns + '" (add -n ' + lp.ns + ')'};
        if(lp.status === 'Pending' || lp.status === 'ImagePullBackOff' || lp.status === 'ErrImagePull') return {err: 'Error from server (BadRequest): container "' + lp.deploy + '" in pod "' + lp.name + '" is waiting to start: ' + (lp.status === 'Pending' ? 'ContainerCreating' : 'trying and failing to pull image')};
        return {out: lp.logs.replace(/\n$/, '')};
      }
      case 'scale': {
        var rep = chOpt(args, '--replicas'); var sd = k.deploys.filter(function(x){ return x.name === name && x.ns === ns; })[0];
        if(!sd) return {err: 'Error from server (NotFound): deployments.apps "' + (name || '') + '" not found in namespace "' + ns + '"'};
        if(rep === null || isNaN(+rep)) return {err: 'error: --replicas=COUNT is required'};
        sd.replicas = +rep; chKSync(R, sd); return {out: 'deployment.apps/' + sd.name + ' scaled'};
      }
      case 'delete': {
        if(K !== 'pods') return {err: 'This lab only lets you delete pods (kubectl delete pod NAME).'};
        var dp = k.pods.filter(function(x){ return x.name === name && x.ns === ns; })[0];
        if(!dp) return {err: 'Error from server (NotFound): pods "' + (name || '') + '" not found' + (k.pods.some(function(x){ return x.name === name; }) ? ' (it\'s in another namespace: add -n)' : '')};
        k.pods.splice(k.pods.indexOf(dp), 1);
        var od = k.deploys.filter(function(x){ return x.name === dp.deploy && x.ns === dp.ns; })[0];
        if(od){ if(od.stuckPod === dp.name) od.stuckPod = null; var np = chKPod(R, od, 0); np.age = '1s'; k.pods.push(np); }
        return {out: 'pod "' + dp.name + '" deleted'};
      }
      case 'set': {
        if(pos[1] !== 'image') return {err: 'This lab supports: kubectl set image deployment/NAME CONTAINER=IMAGE'};
        var tk = pos[2] || '', dn = tk.split('/')[1], spec = pos[3] || '', sdp = k.deploys.filter(function(x){ return x.name === dn && x.ns === ns; })[0];
        if(!sdp) return {err: 'Error from server (NotFound): deployments.apps "' + (dn || '') + '" not found in namespace "' + ns + '"'};
        var eq = spec.split('='); if(eq.length !== 2) return {err: 'error: use CONTAINER=IMAGE, e.g. ' + sdp.container + '=nginx:1.27'};
        if(eq[0] !== sdp.container) return {err: 'error: unable to find container named "' + eq[0] + '" (it\'s called "' + sdp.container + '")'};
        sdp.image = eq[1]; sdp.history.push(eq[1]); chKSync(R, sdp); return {out: 'deployment.apps/' + sdp.name + ' image updated'};
      }
      case 'rollout': {
        var act = pos[1], tgt = (pos[2] || '').split('/'), rd = k.deploys.filter(function(x){ return x.name === (tgt[1] || pos[3]) && x.ns === ns; })[0];
        if(!rd) return {err: 'Error from server (NotFound): deployments.apps "' + (tgt[1] || pos[3] || '') + '" not found in namespace "' + ns + '"'};
        if(act === 'history') return {out: 'deployment.apps/' + rd.name + '\nREVISION  CHANGE-CAUSE\n' + rd.history.map(function(im, i){ return String(i + 1).padEnd(10) + 'image ' + im; }).join('\n')};
        if(act === 'status'){ var okN = k.pods.filter(function(p){ return p.deploy === rd.name && p.ns === rd.ns && p.status === 'Running'; }).length; return okN >= rd.replicas ? {out: 'deployment "' + rd.name + '" successfully rolled out'} : {out: 'Waiting for deployment "' + rd.name + '" rollout to finish: ' + okN + ' of ' + rd.replicas + ' updated replicas are available...'}; }
        if(act === 'undo'){ if(rd.history.length < 2) return {err: 'error: no rollout history found for deployment "' + rd.name + '"'}; rd.history.pop(); rd.image = rd.history[rd.history.length - 1]; chKSync(R, rd); return {out: 'deployment.apps/' + rd.name + ' rolled back'}; }
        if(act === 'restart'){ k.pods = k.pods.filter(function(p){ return !(p.deploy === rd.name && p.ns === rd.ns); }); chKSync(R, rd); return {out: 'deployment.apps/' + rd.name + ' restarted'}; }
        return {err: 'use: kubectl rollout history|status|undo|restart deployment/NAME'};
      }
      case 'config': return {out: 'lab-cluster'};
      case 'version': return {out: 'Client Version: v1.30.2\nServer Version: v1.30.2'};
      case 'cluster-info': return {out: 'Kubernetes control plane is running at https://10.0.0.1:6443'};
      default: return {err: 'kubectl: \'' + (verb || '') + '\' is not supported in this lab. Try: get, describe, logs, scale, delete pod, set image, rollout'};
    }
  };
  dpChDefine('kubernetes', 'beginner', [
    {id: 'count-pods', title: 'How many pods?', teaser: 'kubectl get pods -n',
      brief: 'The shop runs in its own <b>namespace</b> called <code>shop</code>. Without <code>-n</code>, kubectl only looks at the <code>default</code> namespace.',
      task: 'How many pods in the <code>shop</code> namespace are <b>Running</b>? <code>submit</code> the number.', answer: function(v){ return String(v.n); },
      hints: ['<code>kubectl get pods</code> alone shows the default namespace. Add <code>-n shop</code>.', 'Count only STATUS Running.'],
      make: function(r){ var ds = chKStd(r); ds[0].replicas = r.int(2, 4); ds[1].replicas = r.int(1, 3); ds.push({name: 'hello', ns: 'default', replicas: 2, image: 'nginx:1.27'}); if(r.next() < 0.6) ds.push({name: 'recs', ns: 'shop', replicas: 1, image: 'shop/recs:0.1', badImages: ['shop/recs:0.1'], badLogs: 'panic: model file missing\n'});
        var k = chKCluster(r, ds); return {v: {n: k.pods.filter(function(p){ return p.ns === 'shop' && p.status === 'Running'; }).length}, world: {k8s: k}}; }},
    {id: 'which-node', title: 'Where does it run?', teaser: 'kubectl get pods -o wide',
      brief: 'One node is acting strangely and the team wants to know if the payments pod lives on it.',
      task: function(v){ return 'Find which node the pod <code>' + v.pod + '</code> (namespace <code>shop</code>) runs on and <code>submit</code> the node name.'; }, answer: function(v){ return v.node; },
      hints: ['<code>kubectl get pods -n shop -o wide</code> adds IP and NODE columns.'],
      make: function(r){ var ds = chKStd(r); ds.push({name: 'payments', ns: 'shop', replicas: 1, image: 'shop/payments:5.1.0', labels: {tier: 'backend'}}); var k = chKCluster(r, ds), p = k.pods.filter(function(x){ return x.deploy === 'payments'; })[0]; return {v: {pod: p.name, node: p.node}, world: {k8s: k}}; }},
    {id: 'scale-up', title: 'Scale up for the sale', teaser: 'kubectl scale',
      brief: function(v){ return 'A big sale starts in an hour. The <code>' + v.name + '</code> deployment in <code>shop</code> needs <b>' + v.n + '</b> copies (replicas) to handle the traffic.'; },
      task: 'Scale it. The mission completes by itself.',
      check: function(c){ var d = c.world.k8s.deploys.filter(function(x){ return x.name === c.v.name && x.ns === 'shop'; })[0]; return d && d.replicas === c.v.n; },
      hints: function(v){ return ['<code>kubectl get deploy -n shop</code> shows the current READY count.', '<code>kubectl scale deployment ' + v.name + ' --replicas=' + v.n + ' -n shop</code>']; },
      make: function(r){ var v = {name: r.pick(['storefront', 'api']), n: r.int(3, 6)}, ds = chKStd(r); return {v: v, world: {k8s: chKCluster(r, ds)}}; }},
    {id: 'nodeport', title: 'Find the NodePort', teaser: 'kubectl get svc',
      brief: function(v){ return 'QA wants to reach <code>' + v.svc + '</code> from outside the cluster. It\'s a <b>NodePort</b> service, so it is open on a high port (30000-32767) on every node.'; },
      task: 'Find that NodePort and <code>submit</code> the number.', answer: function(v){ return String(v.port); },
      hints: ['<code>kubectl get svc -n shop</code>. In PORT(S), <code>80:31234/TCP</code> means service port 80, NodePort 31234.'],
      make: function(r){ var port = r.int(30000, 32767), svc = r.pick(['storefront', 'admin', 'status-page']);
        var svcs = [{name: 'api', ns: 'shop', type: 'ClusterIP', ip: '10.96.' + r.int(1, 200) + '.' + r.int(2, 250), ports: [{port: 8080}]}, {name: svc, ns: 'shop', type: 'NodePort', ip: '10.96.' + r.int(1, 200) + '.' + r.int(2, 250), ports: [{port: 80, nodePort: port}]}, {name: 'kubernetes', ns: 'default', type: 'ClusterIP', ip: '10.96.0.1', ports: [{port: 443}]}];
        return {v: {port: port, svc: svc}, world: {k8s: chKCluster(r, chKStd(r), [], svcs)}}; }}
  ]);
  dpChDefine('kubernetes', 'intermediate', [
    {id: 'crashloop-env', title: 'CrashLoopBackOff', teaser: 'kubectl logs',
      brief: function(v){ return 'After the last release, the <code>' + v.name + '</code> pods in <code>shop</code> keep crashing and Kubernetes keeps restarting them (<b>CrashLoopBackOff</b>). The app says why right before it dies.'; },
      task: 'Find the missing setting (an environment variable) and <code>submit</code> its name.', answer: function(v){ return v.env; },
      hints: ['<code>kubectl get pods -n shop</code> to find a crashing pod\'s name.', '<code>kubectl logs POD -n shop</code> shows what it printed before crashing.'],
      make: function(r){ var env = r.pick(['DATABASE_URL', 'PAYMENTS_TOKEN', 'REDIS_HOST', 'JWT_SECRET']), name = r.pick(['checkout', 'orders', 'accounts']), ds = chKStd(r);
        ds.push({name: name, ns: 'shop', replicas: 2, image: 'shop/' + name + ':4.0.0', badImages: ['shop/' + name + ':4.0.0'], badLogs: 'Booting ' + name + ' 4.0.0...\nLoading config\nTraceback (most recent call last):\n  File "/app/config.py", line 12, in <module>\nKeyError: \'' + env + '\'\nError: required environment variable ' + env + ' is not set\n'});
        return {v: {env: env, name: name}, world: {k8s: chKCluster(r, ds)}}; }},
    {id: 'fix-image', title: 'ImagePullBackOff', teaser: 'kubectl set image',
      brief: function(v){ return 'The <code>' + v.name + '</code> deployment in <code>shop</code> never starts: its pods sit in <b>ImagePullBackOff</b>. Somebody made a typo in the image tag. The right image is <code>' + v.good + '</code>.'; },
      task: 'Point the deployment at the right image so its pods run. The mission completes by itself.',
      check: function(c){ var k = c.world.k8s, d = k.deploys.filter(function(x){ return x.name === c.v.name; })[0]; return d && d.image === c.v.good && k.pods.filter(function(p){ return p.deploy === d.name && p.status === 'Running'; }).length === d.replicas; },
      hints: function(v){ return ['<code>kubectl describe pod POD -n shop</code>: the Events explain the pull failure.', '<code>kubectl set image deployment/' + v.name + ' ' + v.name + '=' + v.good + ' -n shop</code>']; },
      make: function(r){ var good = r.pick(['nginx:1.27', 'nginx:1.26', 'httpd:2.4']), bad = good.replace(/(\d)$/, '$1$1'), name = r.pick(['landing', 'docs-web', 'promo']), ds = chKStd(r);
        ds.push({name: name, ns: 'shop', replicas: 2, image: bad, history: [bad], badImages: [bad], badKind: 'ImagePullBackOff', badEvents: [['Warning', 'Failed', 'Failed to pull image "' + bad + '": manifest unknown: not found', '2m'], ['Normal', 'BackOff', 'Back-off pulling image "' + bad + '"', '1m']]});
        return {v: {good: good, name: name}, world: {k8s: chKCluster(r, ds)}}; }},
    {id: 'which-namespace', title: 'Lost in namespaces', teaser: 'kubectl get pods -A',
      brief: function(v){ return 'Someone deployed <b>' + v.what + '</b>, but it\'s not in <code>default</code> and not in <code>shop</code>. Where did it end up?'; },
      task: function(v){ return 'Find the namespace of the <code>' + v.what + '</code> pod and <code>submit</code> it.'; }, answer: function(v){ return v.ns; },
      hints: ['<code>kubectl get pods -A</code> (or <code>--all-namespaces</code>) lists pods from every namespace, with a NAMESPACE column.'],
      make: function(r){ var what = r.pick(['redis', 'rabbitmq', 'mailhog']), ns = r.pick(['staging', 'data', 'tools', 'team-blue']), ds = chKStd(r); ds.push({name: what, ns: ns, replicas: 1, image: what + ':latest'}); return {v: {what: what, ns: ns}, world: {k8s: chKCluster(r, ds)}}; }},
    {id: 'restart-pod', title: 'Kick the stuck pod', teaser: 'kubectl delete pod',
      brief: function(v){ return 'One <code>api</code> pod (<code>' + v.pod + '</code>) is stuck: it\'s running but stopped answering. Pods belonging to a deployment are disposable: delete it and the deployment starts a fresh one.'; },
      task: 'Delete that pod and let Kubernetes replace it. The mission completes by itself.',
      check: function(c){ var k = c.world.k8s; return !k.pods.some(function(p){ return p.name === c.v.pod; }) && k.pods.filter(function(p){ return p.deploy === 'api' && p.status === 'Running'; }).length >= 2; },
      hints: function(v){ return ['<code>kubectl get pods -n shop</code>', '<code>kubectl delete pod ' + v.pod + ' -n shop</code>, then look again: a new one appears.']; },
      make: function(r){ var k = chKCluster(r, chKStd(r)), p = k.pods.filter(function(x){ return x.deploy === 'api'; })[0]; p.ready = '0/1'; p.restarts = 0; p.logs = 'WARN request queue full (512)\nWARN request queue full (512)\nWARN health check timed out\n'; return {v: {pod: p.name}, world: {k8s: k}}; }}
  ]);
  dpChDefine('kubernetes', 'advanced', [
    {id: 'rollback', title: 'Roll back the release', teaser: 'kubectl rollout undo',
      brief: function(v){ return 'Ten minutes ago <code>api</code> in <code>shop</code> was updated to <code>' + v.bad + '</code>. Every new pod crashes. The fastest fix is to go back to the previous version.'; },
      task: 'Roll the deployment back so the pods run the previous image again. The mission completes by itself.',
      check: function(c){ var k = c.world.k8s, d = k.deploys.filter(function(x){ return x.name === 'api'; })[0]; return d.image === c.v.good && k.pods.filter(function(p){ return p.deploy === 'api' && p.status === 'Running'; }).length === d.replicas; },
      hints: ['<code>kubectl rollout history deployment/api -n shop</code> shows the versions.', '<code>kubectl rollout undo deployment/api -n shop</code> goes back one.'],
      make: function(r){ var ds = chKStd(r), api = ds[1], good = api.image, bad = 'shop/api:' + (+good.split(':')[1].split('.')[0] + 1) + '.0.0'; api.history = ['shop/api:1.9.0', good, bad]; api.image = bad; api.badImages = [bad]; api.badLogs = 'Starting api ' + bad.split(':')[1] + '\nmigrating database...\nFATAL: column "user_id" does not exist\n';
        return {v: {good: good, bad: bad}, world: {k8s: chKCluster(r, ds)}}; }},
    {id: 'label-count', title: 'Count the backend', teaser: 'kubectl get pods -A -l',
      brief: 'Pods carry <b>labels</b>, like <code>tier=backend</code>. You can filter by them instead of by name.',
      task: 'How many pods in <b>all</b> namespaces have the label <code>tier=backend</code>? <code>submit</code> the number.', answer: function(v){ return String(v.n); },
      hints: ['<code>-l tier=backend</code> filters by label; <code>-A</code> looks in every namespace.', '<code>kubectl get pods -A -l tier=backend</code>'],
      make: function(r){ var ds = chKStd(r); ds[1].replicas = r.int(1, 4); ds[2].replicas = r.int(1, 3); ds.push({name: 'batch', ns: 'jobs', replicas: r.int(1, 3), image: 'shop/batch:1.0', labels: {tier: 'backend'}}); ds.push({name: 'ui', ns: 'staging', replicas: 2, image: 'shop/ui:2.0', labels: {tier: 'frontend'}});
        var k = chKCluster(r, ds); return {v: {n: k.pods.filter(function(p){ return p.labels.tier === 'backend'; }).length}, world: {k8s: k}}; }},
    {id: 'pending', title: 'Stuck in Pending', teaser: 'kubectl describe pod',
      brief: 'A new <code>ml-trainer</code> pod in <code>shop</code> has been <b>Pending</b> for an hour. Pending means the scheduler can\'t find a node to put it on. The scheduler writes the reason into the pod\'s events.',
      task: 'Which resource is the cluster short of? <code>submit</code> it (one word).', answer: function(v){ return [v.res, 'insufficient ' + v.res]; },
      hints: ['<code>kubectl get pods -n shop</code> for the pod name.', '<code>kubectl describe pod NAME -n shop</code> and read the Events at the bottom.'],
      make: function(r){ var res = r.pick(['memory', 'cpu']), ds = chKStd(r);
        ds.push({name: 'ml-trainer', ns: 'shop', replicas: 1, image: 'shop/ml-trainer:0.3', podStatus: 'Pending', events: [['Warning', 'FailedScheduling', '0/3 nodes are available: 3 Insufficient ' + res + '. preemption: 0/3 nodes are available.', '58m']]});
        return {v: {res: res}, world: {k8s: chKCluster(r, ds)}}; }},
    {id: 'scale-zero', title: 'Switch it off for the night', teaser: 'scale to 0',
      brief: function(v){ return 'The <code>' + v.name + '</code> deployment in the <code>jobs</code> namespace only needs to run during the day. To save money, turn it off without deleting it.'; },
      task: 'Scale it down to zero replicas. The mission completes by itself.',
      check: function(c){ var k = c.world.k8s, d = k.deploys.filter(function(x){ return x.name === c.v.name; })[0]; return d.replicas === 0 && !k.pods.some(function(p){ return p.deploy === c.v.name; }); },
      hints: function(v){ return ['<code>kubectl get deploy -n jobs</code>', '<code>kubectl scale deployment ' + v.name + ' --replicas=0 -n jobs</code>']; },
      make: function(r){ var name = r.pick(['nightly-report', 'data-sync', 'crawler']), ds = chKStd(r); ds.push({name: name, ns: 'jobs', replicas: r.int(2, 4), image: 'shop/' + name + ':1.4'}); return {v: {name: name}, world: {k8s: chKCluster(r, ds)}}; }}
  ]);
