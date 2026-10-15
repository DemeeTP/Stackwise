"""v176 diagrams for the Networking chapters (see dg.py and figures.py)."""
from dg import Diagram


def cidr():
    d = Diagram('net-cidr', 680, 220)
    d.text(340, 22, '192.168.1.0/24', fs=16, k='tc tb')
    octs = [('192', 'hi'), ('168', 'hi'), ('1', 'hi'), ('0-255', 'ok')]
    for i, (o, k) in enumerate(octs):
        d.box(20 + i * 162, 38, 150, 46, o, '8 bits', k=k, fs=16, mono=True, sfs=10)
    d.arrow([(20, 100), (494, 100)], k='hi', head=False)
    d.text(257, 118, '24 network bits: fixed', fs=12, k='ta tb')
    d.arrow([(506, 100), (656, 100)], k='ok', head=False)
    d.text(581, 118, '8 host bits', fs=12, k='ok tb')
    rows = [('/16', '65,536 addresses', 'a whole cloud network (VPC)'), ('/24', '256 addresses', 'a typical subnet'), ('/28', '16 addresses', 'a tiny subnet')]
    for i, (a, b, c) in enumerate(rows):
        y = 150 + i * 22
        d.text(40, y, a, fs=12, k='tc tb', anchor='start')
        d.text(100, y, b, fs=12, anchor='start', k='tc')
        d.text(300, y, c, fs=12, anchor='start')
    return d.figure('192.168.1.0/24: the first three 8-bit octets are the fixed network part, the last 8 bits number the hosts, giving 256 addresses',
                    'The slash number counts the fixed bits from the left. Every bit you take away from it doubles the number of addresses.')


def tcp_handshake():
    d = Diagram('net-tcp', 640, 250)
    d.box(40, 10, 160, 40, 'client', k='hi')
    d.box(440, 10, 160, 40, 'server')
    d.arrow([(120, 52), (120, 240)], head=False, dash=True)
    d.arrow([(520, 52), (520, 240)], head=False, dash=True)
    rows = [(80, 'SYN  "let\'s talk"', 'r', ''), (118, 'SYN-ACK  "OK"', 'l', ''), (156, 'ACK  "great"', 'r', ''),
            (204, 'data, numbered and acknowledged', 'r', 'ok')]
    for y, label, way, k in rows:
        pts = [(122, y), (518, y + 14)] if way == 'r' else [(518, y), (122, y + 14)]
        d.arrow(pts, label, k=k, lx=320, ly=y - 2)
    d.text(30, 172, 'connected', fs=11, k='ok tb', anchor='start')
    return d.figure('TCP three-way handshake: the client sends SYN, the server answers SYN-ACK, the client sends ACK, then numbered data flows',
                    'Three messages before any data. That round trip is the price of TCP\'s guarantee: everything arrives, in order, or the connection reports an error.')


def http_rr():
    d = Diagram('net-http', 680, 230)
    c = d.box(10, 80, 130, 60, 'client', 'browser, curl', k='hi')
    s = d.box(540, 80, 130, 60, 'server', 'api.example.com')
    d.group(170, 10, 340, 100, 'request')
    d.mono_lines(184, 46, ['GET /api/users/42 HTTP/1.1', 'Accept: application/json', '(no body for a GET)'], fs=12, gap=8, hl=(0,))
    d.group(170, 122, 340, 100, 'response', k='ok')
    d.mono_lines(184, 158, ['HTTP/1.1 200 OK', 'Content-Type: application/json', '{"id": 42, "name": "Demee"}'], fs=12, gap=8, hl=(0,))
    d.arrow([(142, 100), (168, 60)])
    d.arrow([(512, 60), (538, 100)])
    d.arrow([(538, 122), (512, 172)], k='ok')
    d.arrow([(168, 172), (142, 124)], k='ok')
    return d.figure('An HTTP request with a first line, headers and no body goes from client to server; the response comes back with a status line, headers and a JSON body',
                    'Both messages have the same shape: a first line, headers, then an optional body. The status code in the response\'s first line tells you how it went.')


def nat():
    d = Diagram('net-nat', 680, 230)
    d.group(10, 10, 250, 210, 'home or private network')
    for i, (n, ip) in enumerate([('laptop', '192.168.1.20'), ('phone', '192.168.1.21'), ('server', '192.168.1.30')]):
        d.box(26, 40 + i * 60, 218, 48, n, ip, mono=False, sfs=11)
    r = d.box(300, 84, 150, 62, 'router + NAT', 'public 203.0.113.7', k='hi', sfs=10)
    i = d.box(520, 84, 150, 62, 'the internet')
    d.arrow([(246, 115), (298, 115)])
    d.arrow([(452, 106), (518, 106)], 'out: allowed', k='ok', lx=485, ly=96, lk='ok')
    d.arrow([(518, 130), (452, 130)], 'in: blocked', k='bad', dash=True, lx=485, ly=152, lk='bad')
    return d.figure('Three devices with private 192.168.1.x addresses share one public IP through a NAT router; they can connect out, but the internet cannot connect in',
                    'Everything inside shows up on the internet as <code>203.0.113.7</code>. Replies to connections you started come back in; new connections from outside have nowhere to go.')


def docker_net():
    d = Diagram('net-docker', 680, 240)
    v = d.box(10, 90, 120, 56, 'visitor', 'outside')
    d.group(170, 10, 500, 220, 'host machine')
    h = d.box(190, 90, 110, 56, ':8080', 'host port', mono=True)
    d.group(340, 40, 316, 176, 'bridge network 172.17.0.0/16', k='hi')
    w = d.box(360, 74, 276, 52, 'web  172.17.0.2:80', 'container', k='hi', mono=True, fs=12)
    b = d.box(360, 150, 276, 52, 'db  172.17.0.3:5432', 'container', mono=True, fs=12)
    d.link(v, h)
    d.arrow([(302, 118), (358, 100)], '-p 8080:80', lx=322, ly=140, lfs=10)
    d.link(w, b, 'db:5432 by name')
    return d.figure('A visitor reaches host port 8080, which -p maps to the web container on port 80; web reaches the db container by name on the bridge network',
                    'Containers get private IPs on a bridge network and find each other by name. Only ports you publish with <code>-p</code> are reachable from outside the host.')


def net_ladder():
    steps = [('Does the name resolve?', 'dig demee.cc'), ('Can I reach the machine?', 'ping 203.0.113.10'),
             ('Where does the path break?', 'traceroute demee.cc'), ('Is the port open?', 'nc -zv demee.cc 443'),
             ('Is the service listening?', 'ss -tulpn  (on the server)'), ('Does the app answer?', 'curl -v https://demee.cc')]
    d = Diagram('net-ladder', 660, 54 * len(steps) + 6)
    prev = None
    for i, (q, cmd) in enumerate(steps):
        y = 6 + i * 54
        b = d.box(10, y, 290, 34, f'{i + 1}  {q}', fs=13)
        d.text(320, y + 22, cmd, fs=12, k='tc', anchor='start')
        if prev:
            d.link(prev, b)
        prev = b
    return d.figure('Network checks in order: DNS with dig, reachability with ping, path with traceroute, port with nc, listening with ss, then the app with curl',
                    'Each step only makes sense once the one above it works. Stop at the first "no": that\'s the layer to fix.')


def tls_chain():
    d = Diagram('net-tls-chain', 680, 240)
    r = d.box(10, 20, 190, 60, 'root CA', 'in your OS / browser', k='ok')
    d.group(220, 10, 450, 222, 'the server sends both (fullchain.pem)', k='hi')
    m = d.box(240, 50, 200, 60, 'intermediate CA', "e.g. Let's Encrypt", sfs=11)
    l = d.box(450, 150, 200, 60, 'study.demee.cc', 'your leaf certificate', k='hi', mono=True)
    d.arrow([(202, 50), (238, 80)], 'signs', lx=214, ly=104)
    d.arrow([(340, 112), (340, 180), (448, 180)], 'signs', lx=370, ly=172)
    d.text(105, 108, 'the browser', fs=11, k='ok')
    d.text(105, 124, 'already has it', fs=11, k='ok')
    return d.figure('A root CA in the trust store signs an intermediate CA, which signs the leaf certificate for study.demee.cc; the server sends the leaf plus the intermediate',
                    'The browser walks the chain up to a root it already trusts. Forget to send the intermediate and some clients fail with "unable to get local issuer certificate".')


def lb_health():
    d = Diagram('net-lb', 680, 230)
    u = d.box(10, 88, 120, 56, 'requests', k='hi')
    lb = d.box(190, 80, 170, 72, 'load balancer', ['round robin', 'checks /healthz'], k='hi', sfs=10)
    apps = [('app-1', '200 OK', 'ok'), ('app-2', '200 OK', 'ok'), ('app-3', 'failing: out', 'bad')]
    for i, (n, s, k) in enumerate(apps):
        a = d.box(470, 14 + i * 74, 190, 56, n, s, k=k)
        d.arrow([(362, 116), (430, 116), (430, a.cy), (468, a.cy)], k='' if k == 'ok' else 'bad', dash=(k == 'bad'))
    d.link(u, lb)
    return d.figure('A load balancer spreads requests over app-1, app-2 and app-3, health-checks each one, and stops sending traffic to app-3 when it fails',
                    'Health checks are what make a load balancer safe: a broken server drops out of the rotation by itself and rejoins once it passes again.')


FIGS = [
    ('networking/models-addressing', 'Subnets and CIDR', cidr()),
    ('networking/protocols-ports-dns', 'TCP: reliable, in order', tcp_handshake()),
    ('networking/http-rest', 'Request and response', http_rr(), 'h'),
    ('networking/security-infrastructure', 'NAT', nat()),
    ('networking/docker-kubernetes-networking', 'Docker networking', docker_net(), 'end'),
    ('networking/troubleshooting-the-network', 'A layer-by-layer routine', net_ladder(), 'h'),
    ('networking/tls-https-certificates', 'Certificates, chains and CAs', tls_chain(), 'end'),
    ('networking/load-balancers-proxies-cdns', 'Algorithms, health checks, sticky sessions', lb_health(), 'end'),
]
