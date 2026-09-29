
  // ---------- Challenges: Networking (pretend DNS, hosts, ports and web servers) ----------
  DP_CH_HELP.networking = '  ip addr | ip route | ping [-c N] HOST | dig HOST [+short] | nslookup HOST | cat /etc/hosts\n  curl [-I] [-s] URL | ss -tlnp | nc -zv HOST PORT | traceroute HOST';
  function chN(){ return dpChState.world && dpChState.world.net; }
  function chNetResolve(host){
    var n = chN(), hosts = chRead('/etc/hosts') || '';
    var lines = hosts.split('\n').map(function(l){ return l.replace(/#.*/, '').trim(); }).filter(Boolean);
    for(var i = 0; i < lines.length; i++){ var p = lines[i].split(/\s+/); if(p.slice(1).indexOf(host) > -1) return {ip: p[0], from: 'hosts'}; }
    if(/^\d+\.\d+\.\d+\.\d+$/.test(host)) return {ip: host, from: 'ip'};
    if(n.dns[host]) return {ip: n.dns[host], from: 'dns'};
    return null;
  }
  function chNetUrl(u){ var m = String(u || '').match(/^(https?):\/\/([^\/:]+)(?::(\d+))?(\/[^\s]*)?$/); return m ? {proto: m[1], host: m[2], port: m[3] ? +m[3] : (m[1] === 'https' ? 443 : 80), path: m[4] || '/'} : null; }
  DP_CH_CMDS.ip = function(a){
    var n = chN(); if(!n) return {err: 'ip: nothing to show in this lab'};
    if(a[0] === 'route' || a[0] === 'r') return {out: 'default via ' + n.gw + ' dev eth0 proto dhcp metric 100\n' + n.ip.split('.').slice(0, 3).join('.') + '.0/24 dev eth0 proto kernel scope link src ' + n.ip + '\n172.17.0.0/16 dev docker0 proto kernel scope link src 172.17.0.1'};
    return {out: '1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536 state UNKNOWN\n    inet 127.0.0.1/8 scope host lo\n2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500 state UP\n    link/ether 02:42:' + n.mac + ' brd ff:ff:ff:ff:ff:ff\n    inet ' + n.ip + '/24 brd ' + n.ip.split('.').slice(0, 3).join('.') + '.255 scope global eth0\n3: docker0: <NO-CARRIER,BROADCAST,MULTICAST,UP> mtu 1500 state DOWN\n    inet 172.17.0.1/16 scope global docker0'};
  };
  DP_CH_CMDS.ifconfig = function(){ var n = chN(); return n ? {out: 'eth0: flags=4163<UP,BROADCAST,RUNNING,MULTICAST>  mtu 1500\n        inet ' + n.ip + '  netmask 255.255.255.0\n\nlo: flags=73<UP,LOOPBACK,RUNNING>  mtu 65536\n        inet 127.0.0.1  netmask 255.0.0.0'} : {err: 'ifconfig: command not found'}; };
  DP_CH_CMDS.ping = function(args){
    var n = chN(), c = parseInt(chOpt(args, '-c'), 10) || 4, host = args.filter(function(x, i){ return x.charAt(0) !== '-' && !/^-[cWiw]$/.test(args[i - 1] || ''); })[0];
    if(!host) return {err: 'ping: usage error: Destination address required'};
    if(!n) return {out: 'PING ' + host + ': 64 bytes, time=0.1 ms'};
    var res = chNetResolve(host); if(!res) return {err: 'ping: ' + host + ': Name or service not known'};
    var up = n.down.indexOf(host) < 0 && n.down.indexOf(res.ip) < 0, out = ['PING ' + host + ' (' + res.ip + ') 56(84) bytes of data.'], base = (n.lat && n.lat[host]) || 12;
    for(var i = 0; i < c; i++) if(up) out.push('64 bytes from ' + res.ip + ': icmp_seq=' + (i + 1) + ' ttl=58 time=' + (base + (i * 7 % 5) / 3).toFixed(1) + ' ms');
    out.push('', '--- ' + host + ' ping statistics ---', c + ' packets transmitted, ' + (up ? c : 0) + ' received, ' + (up ? 0 : 100) + '% packet loss');
    return {out: out.join('\n')};
  };
  DP_CH_CMDS.dig = function(args){
    var host = args.filter(function(x){ return x.charAt(0) !== '+' && x.charAt(0) !== '@' && x.charAt(0) !== '-'; })[0], short = args.indexOf('+short') > -1;
    if(!host) return {err: 'usage: dig HOST [+short]'};
    var n = chN(), ip = n && n.dns[host];
    if(short) return {out: ip || ''};
    return {out: '; <<>> DiG 9.18 <<>> ' + host + '\n;; ->>HEADER<<- status: ' + (ip ? 'NOERROR' : 'NXDOMAIN') + '\n\n;; QUESTION SECTION:\n;' + host + '.\t\tIN\tA\n' + (ip ? '\n;; ANSWER SECTION:\n' + host + '.\t300\tIN\tA\t' + ip + '\n' : '') + '\n;; SERVER: ' + (n ? n.dnsServer : '1.1.1.1') + '#53\n;; (dig asks the DNS server directly; it does not read /etc/hosts)'};
  };
  DP_CH_CMDS.nslookup = function(args){ var n = chN(), host = args[0], ip = n && n.dns[host]; return ip ? {out: 'Server:\t\t' + n.dnsServer + '\nAddress:\t' + n.dnsServer + '#53\n\nName:\t' + host + '\nAddress: ' + ip} : {err: '** server can\'t find ' + (host || '') + ': NXDOMAIN'}; };
  DP_CH_CMDS.host = function(args){ var n = chN(), ip = n && n.dns[args[0]]; return ip ? {out: args[0] + ' has address ' + ip} : {err: 'Host ' + (args[0] || '') + ' not found: 3(NXDOMAIN)'}; };
  DP_CH_CMDS.getent = function(args){ if(args[0] !== 'hosts') return {err: 'usage: getent hosts NAME'}; var r = chNetResolve(args[1] || ''); return r ? {out: r.ip + '\t' + args[1]} : {out: ''}; };
  DP_CH_CMDS.curl = function(args){
    var n = chN(), o = chFlags(args, ''), url = o.a[0];
    if(!url) return {err: 'curl: try \'curl --help\' for more information'};
    if(!/^https?:\/\//.test(url)) url = 'http://' + url;
    var u = chNetUrl(url); if(!u) return {err: 'curl: (3) URL using bad/illegal format'};
    var res = n ? chNetResolve(u.host) : null; if(!res) return {err: 'curl: (6) Could not resolve host: ' + u.host};
    var site = n.web[res.ip + ':' + u.port] || n.web[u.host + ':' + u.port];
    if(!site) return {err: 'curl: (7) Failed to connect to ' + u.host + ' port ' + u.port + ' after 3 ms: Connection refused'};
    var page = site[u.path] || site['*'] || {status: 404, body: 'not found'};
    if(page.onlyHost && page.onlyHost !== u.host) page = {status: 404, body: 'unknown site'};
    var head = 'HTTP/1.1 ' + page.status + ' ' + ({200: 'OK', 201: 'Created', 301: 'Moved Permanently', 302: 'Found', 401: 'Unauthorized', 403: 'Forbidden', 404: 'Not Found', 500: 'Internal Server Error', 502: 'Bad Gateway', 503: 'Service Unavailable'}[page.status] || '') + '\n' +
      'Server: ' + (page.server || 'nginx/1.27.0') + '\nContent-Type: ' + (page.type || 'text/html') + '\n' + Object.keys(page.headers || {}).map(function(h){ return h + ': ' + page.headers[h]; }).join('\n');
    if(o.f.I || o.o.head) return {out: head.replace(/\n$/, '')};
    return {out: (o.f.i ? head + '\n' : '') + (page.body || '')};
  };
  DP_CH_CMDS.wget = function(args){ return DP_CH_CMDS.curl(args.filter(function(x){ return x !== '-qO-' && x !== '-q'; })); };
  DP_CH_CMDS.ss = function(args){
    var n = chN(); if(!n) return {out: 'State   Recv-Q  Send-Q  Local Address:Port'};
    var showP = args.join('').indexOf('p') > -1;
    return {out: chTable([['State', 'Recv-Q', 'Send-Q', 'Local Address:Port', 'Peer Address:Port'].concat(showP ? ['Process'] : [])].concat(n.listen.map(function(l){ return ['LISTEN', '0', '511', (l.addr || '0.0.0.0') + ':' + l.port, '0.0.0.0:*'].concat(showP ? ['users:(("' + l.proc + '",pid=' + l.pid + ',fd=6))'] : []); })))};
  };
  DP_CH_CMDS.netstat = function(args){ var n = chN(); if(!n) return {out: ''}; return {out: 'Active Internet connections (only servers)\n' + chTable([['Proto', 'Local Address', 'Foreign Address', 'State', 'PID/Program name']].concat(n.listen.map(function(l){ return ['tcp', (l.addr || '0.0.0.0') + ':' + l.port, '0.0.0.0:*', 'LISTEN', l.pid + '/' + l.proc]; })))}; };
  DP_CH_CMDS.nc = function(args){
    var n = chN(), p = args.filter(function(x){ return x.charAt(0) !== '-'; }), host = p[0], port = +p[1];
    if(!host || !port) return {err: 'usage: nc -zv HOST PORT'};
    var res = chNetResolve(host); if(!res) return {err: 'nc: getaddrinfo for host "' + host + '" port ' + port + ': Name or service not known'};
    var open = (n.open[res.ip] || []).indexOf(port) > -1;
    return open ? {out: 'Connection to ' + host + ' (' + res.ip + ') ' + port + ' port [tcp/*] succeeded!'} : {err: 'nc: connect to ' + host + ' (' + res.ip + ') port ' + port + ' (tcp) failed: Connection refused'};
  };
  DP_CH_CMDS.telnet = function(args){ return DP_CH_CMDS.nc(['-zv'].concat(args)); };
  DP_CH_CMDS.traceroute = function(args){
    var n = chN(), host = args.filter(function(x){ return x.charAt(0) !== '-'; })[0]; if(!host) return {err: 'usage: traceroute HOST'};
    var res = chNetResolve(host); if(!res) return {err: host + ': Name or service not known'};
    var hops = (n.routes && n.routes[host]) || [n.gw, res.ip], out = ['traceroute to ' + host + ' (' + res.ip + '), 30 hops max, 60 byte packets'];
    hops.forEach(function(h, i){ out.push(String(i + 1).padStart(2) + '  ' + (h === '*' ? '* * *' : h + ' (' + h + ')  ' + (1 + i * 4.3).toFixed(3) + ' ms  ' + (1.2 + i * 4.1).toFixed(3) + ' ms')); });
    if(n.routes && n.routes[host] && hops[hops.length - 1] === '*') for(var k = hops.length + 1; k <= hops.length + 3; k++) out.push(String(k).padStart(2) + '  * * *');
    return {out: out.join('\n')};
  };
  DP_CH_CMDS.tracepath = DP_CH_CMDS.traceroute;
  function chNetBase(r){
    var ip = '192.168.' + r.int(1, 9) + '.' + r.int(10, 200);
    return {ip: ip, gw: ip.split('.').slice(0, 3).join('.') + '.1', mac: r.hex(2) + ':' + r.hex(2) + ':' + r.hex(2) + ':' + r.hex(2), dnsServer: '10.0.0.2',
      dns: {'shop.test': '203.0.113.' + r.int(10, 90), 'api.shop.test': '203.0.113.' + r.int(100, 200), 'google.com': '142.250.180.14', 'github.com': '140.82.121.3'},
      down: [], open: {}, web: {}, listen: [{port: 22, proc: 'sshd', pid: 812}], routes: {}};
  }
  dpChDefine('networking', 'beginner', [
    {id: 'my-ip', title: 'What\'s my IP?', teaser: 'ip addr',
      brief: 'A firewall rule has to allow this server, and the network team asks for its IP address on the main network card, <code>eth0</code>.',
      task: 'Find the IPv4 address of <code>eth0</code> and <code>submit</code> it (without the <code>/24</code>).', answer: function(v){ return [v.ip, v.ip + '/24']; },
      hints: ['<code>ip addr</code> (or <code>ip a</code>) lists the network cards.', 'Look for the line starting with <code>inet</code> under <code>eth0</code>, not <code>lo</code> (127.0.0.1 is the machine talking to itself).'],
      make: function(r){ var n = chNetBase(r); return {v: {ip: n.ip}, world: {net: n}}; }},
    {id: 'who-is-down', title: 'Who\'s not answering?', teaser: 'ping',
      brief: function(v){ return 'Monitoring says one of three servers went quiet: <code>' + v.all.join('</code>, <code>') + '</code>.'; },
      task: 'Find the one that doesn\'t answer <code>ping</code> and <code>submit</code> its name.', answer: function(v){ return v.down; },
      hints: ['<code>ping -c 2 NAME</code> sends two pings and stops.', '100% packet loss means no answer.'],
      make: function(r){ var n = chNetBase(r), all = r.shuffle(['web-1.internal', 'web-2.internal', 'db-1.internal']), down = r.pick(all); all.forEach(function(h){ n.dns[h] = '10.0.1.' + r.int(2, 250); }); n.down = [down]; return {v: {all: all, down: down}, world: {net: n}}; }},
    {id: 'lookup', title: 'Look it up', teaser: 'dig',
      brief: function(v){ return 'The mobile app can\'t reach <code>' + v.host + '</code> and the team wonders if DNS points at the right server.'; },
      task: function(v){ return 'Find which IP address <code>' + v.host + '</code> resolves to and <code>submit</code> it.'; }, answer: function(v){ return v.ip; },
      hints: function(v){ return ['<code>dig ' + v.host + '</code> asks the DNS server. The address is in the ANSWER SECTION.', '<code>dig ' + v.host + ' +short</code> prints just the IP.']; },
      make: function(r){ var n = chNetBase(r), host = r.pick(['api.shop.test', 'cdn.shop.test', 'auth.shop.test']); n.dns[host] = '198.51.100.' + r.int(2, 250); return {v: {host: host, ip: n.dns[host]}, world: {net: n}}; }},
    {id: 'who-listens', title: 'Who\'s listening?', teaser: 'ss -tlnp',
      brief: function(v){ return 'The web server <code>' + v.proc + '</code> is running, but not on the usual port 80. Which port did it open?'; },
      task: function(v){ return 'Find the port <code>' + v.proc + '</code> listens on and <code>submit</code> it.'; }, answer: function(v){ return String(v.port); },
      hints: ['<code>ss -tlnp</code> lists listening TCP ports (t = TCP, l = listening, n = numbers, p = process).'],
      make: function(r){ var n = chNetBase(r), proc = r.pick(['nginx', 'caddy', 'httpd']), port = r.pick([8080, 8088, 8443, 9000]); n.listen.push({port: 5432, proc: 'postgres', pid: 1201, addr: '127.0.0.1'}, {port: port, proc: proc, pid: 1455}, {port: 6379, proc: 'redis-server', pid: 1320, addr: '127.0.0.1'}); return {v: {proc: proc, port: port}, world: {net: n}}; }}
  ]);
  dpChDefine('networking', 'intermediate', [
    {id: 'http-status', title: 'Is it healthy?', teaser: 'curl -I',
      brief: function(v){ return 'The load balancer pulled a server out of rotation because its health check failed. Check what <code>' + v.url + '</code> answers.'; },
      task: 'Find the HTTP status code it returns and <code>submit</code> it.', answer: function(v){ return String(v.code); },
      hints: ['<code>curl -I URL</code> shows only the response headers. The first line has the status code.'],
      make: function(r){ var n = chNetBase(r), code = r.pick([500, 502, 503]), ip = n.dns['shop.test']; n.web[ip + ':443'] = {'/': {status: 200, body: '<h1>Shop</h1>'}, '/health': {status: code, body: '{"db":"down"}', type: 'application/json'}}; return {v: {code: code, url: 'https://shop.test/health'}, world: {net: n}}; }},
    {id: 'fix-hosts', title: 'Teach the server a name', teaser: 'edit /etc/hosts',
      brief: function(v){ return 'The app must reach <code>' + v.host + '</code>, but that name only exists on the internal network and DNS doesn\'t know it. The IP is written in <code>~/network-notes.txt</code>. Linux checks <code>/etc/hosts</code> before DNS.'; },
      task: function(v){ return 'Add a line to <code>/etc/hosts</code> so <code>' + v.host + '</code> resolves to the right IP. The mission completes by itself.'; },
      check: function(c){ var h = c.read('/etc/hosts') || ''; return h.split('\n').some(function(l){ var p = l.replace(/#.*/, '').trim().split(/\s+/); return p[0] === c.v.ip && p.slice(1).indexOf(c.v.host) > -1; }); },
      hints: function(v){ return ['<code>cat ~/network-notes.txt</code> and <code>cat /etc/hosts</code> to see the format: IP, then name.', '<code>echo "' + v.ip + ' ' + v.host + '" &gt;&gt; /etc/hosts</code> adds a line (or use <code>nano /etc/hosts</code>). Check with <code>ping ' + v.host + '</code>.']; },
      make: function(r){ var n = chNetBase(r), host = r.pick(['db.internal', 'vault.internal', 'queue.internal']), ip = '10.0.' + r.int(2, 9) + '.' + r.int(2, 250); n.open[ip] = [5432];
        return {v: {host: host, ip: ip}, fs: chBase({'network-notes.txt': chF('Internal servers (not in DNS):\n  ' + host + '  ->  ' + ip + '\n  backup.internal  ->  10.0.9.9\n')}), world: {net: n}}; }},
    {id: 'port-check', title: 'Which port is open?', teaser: 'nc -zv',
      brief: function(v){ return 'The database server <code>' + v.host + '</code> should accept connections on one of the usual database ports, but nobody wrote down which. Try 3306, 5432 and 27017.'; },
      task: 'Find the open port and <code>submit</code> it.', answer: function(v){ return String(v.port); },
      hints: function(v){ return ['<code>nc -zv HOST PORT</code> tries to connect without sending anything.', '<code>nc -zv ' + v.host + ' 5432</code>, then the others.']; },
      make: function(r){ var n = chNetBase(r), host = 'db-main.internal', ip = '10.0.4.' + r.int(2, 250), port = r.pick([3306, 5432, 27017]); n.dns[host] = ip; n.open[ip] = [22, port]; return {v: {host: host, port: port}, world: {net: n}}; }},
    {id: 'redirect', title: 'Where does it send you?', teaser: 'curl -I and the Location header',
      brief: 'Visitors typing the plain <code>http://</code> address get sent somewhere else. Browsers follow that silently; curl shows you the redirect.',
      task: 'Find the full address in the <code>Location</code> header for <code>http://shop.test</code> and <code>submit</code> it.', answer: function(v){ return [v.loc, v.loc.replace(/\/$/, '')]; },
      hints: ['<code>curl -I http://shop.test</code>', 'A 301 answer has a <code>Location:</code> header with the new address.'],
      make: function(r){ var n = chNetBase(r), ip = n.dns['shop.test'], loc = r.pick(['https://shop.test/', 'https://www.shop.test/', 'https://shop.test/en/']); n.web[ip + ':80'] = {'*': {status: 301, headers: {Location: loc}, body: '<a href="' + loc + '">Moved</a>'}}; n.web[ip + ':443'] = {'*': {status: 200, body: '<h1>Shop</h1>'}}; return {v: {loc: loc}, world: {net: n}}; }}
  ]);
  dpChDefine('networking', 'advanced', [
    {id: 'traceroute', title: 'Where does it stop?', teaser: 'traceroute',
      brief: 'Our office can\'t reach the partner API at <code>partner.example</code>, but the partner says their server is fine. Traffic dies somewhere on the way.',
      task: 'Find the last router that <b>does</b> answer before the trail goes silent and <code>submit</code> its IP.', answer: function(v){ return v.last; },
      hints: ['<code>traceroute partner.example</code> lists every hop. <code>* * *</code> means no answer.'],
      make: function(r){ var n = chNetBase(r), last = '198.18.' + r.int(0, 9) + '.' + r.int(2, 250); n.dns['partner.example'] = '203.0.113.77'; n.routes['partner.example'] = [n.gw, '10.255.0.1', '100.64.' + r.int(0, 9) + '.1', last, '*']; return {v: {last: last}, world: {net: n}}; }},
    {id: 'stale-hosts', title: 'The ghost of an old server', teaser: 'hosts beats DNS',
      brief: function(v){ return '<code>' + v.host + '</code> moved to a new server weeks ago and DNS was updated, but this machine still connects to the old one. Someone once hard-coded the old IP in <code>/etc/hosts</code>, and that file wins over DNS.'; },
      task: function(v){ return 'Fix it so <code>' + v.host + '</code> resolves to the address DNS gives. The mission completes by itself.'; },
      check: function(c){ var h = c.read('/etc/hosts') || ''; return !h.split('\n').some(function(l){ var p = l.replace(/#.*/, '').trim().split(/\s+/); return p.slice(1).indexOf(c.v.host) > -1 && p[0] !== c.v.good; }); },
      hints: function(v){ return ['<code>dig ' + v.host + ' +short</code> shows what DNS says; <code>cat /etc/hosts</code> shows the old override.', 'Delete that line with <code>nano /etc/hosts</code>, or in one go: <code>sed -i \'/' + v.host + '/d\' /etc/hosts</code>.']; },
      make: function(r){ var n = chNetBase(r), host = 'api.shop.test', good = n.dns[host], old = '203.0.113.' + r.int(2, 9);
        var fs = chBase(); chGet(fs, '/etc').k.hosts = chF('127.0.0.1 localhost\n127.0.1.1 lab\n' + old + '  ' + host + '   # temp, remove after migration\n'); return {v: {host: host, good: good}, fs: fs, world: {net: n}}; }},
    {id: 'gateway', title: 'Find the way out', teaser: 'ip route',
      brief: 'Anything not on the local network goes through the <b>default gateway</b> (the router). A new firewall needs its address.',
      task: 'Find the default gateway\'s IP and <code>submit</code> it.', answer: function(v){ return v.gw; },
      hints: ['<code>ip route</code>: the line starting with <code>default via</code>.'],
      make: function(r){ var n = chNetBase(r); return {v: {gw: n.gw}, world: {net: n}}; }},
    {id: 'header-hunt', title: 'Which version is deployed?', teaser: 'curl -I headers',
      brief: 'The API tells you its version in a response header, so you don\'t need to log in to the server to check a deploy.',
      task: 'Find the value of the <code>X-App-Version</code> header from <code>https://api.shop.test/</code> and <code>submit</code> it.', answer: function(v){ return v.ver; },
      hints: ['<code>curl -I https://api.shop.test/</code> prints the headers.'],
      make: function(r){ var n = chNetBase(r), ver = r.int(1, 4) + '.' + r.int(0, 20) + '.' + r.int(0, 9), ip = n.dns['api.shop.test']; n.web[ip + ':443'] = {'/': {status: 200, type: 'application/json', headers: {'X-App-Version': ver, 'X-Request-Id': r.hex(16)}, body: '{"ok":true}'}}; return {v: {ver: ver}, world: {net: n}}; }}
  ]);
