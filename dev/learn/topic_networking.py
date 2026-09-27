from build import watch, sources

CHAPTERS = [
{
'title': 'Models & addressing',
'html': '''
<p class="learn-lead">Networking is how one machine finds and talks to another. Several of your videos follow one app as it grows from a single server into a cloud system; this first chapter covers the basics every step builds on: layers, addresses and how a packet leaves your local network.</p>

<h4>Layers: the OSI and TCP/IP models</h4>
<p>Sending data is split into layers, each solving one problem and relying on the layer below. The <b>OSI model</b> has 7:</p>
<ol>
<li><b>Physical</b>: cables, Wi-Fi radio, electrical signals.</li>
<li><b>Data link</b>: getting a frame to the next device on the same local network, using MAC addresses (Ethernet, Wi-Fi, switches).</li>
<li><b>Network</b>: getting packets across many networks using IP addresses and routers.</li>
<li><b>Transport</b>: delivering data to the right program on the machine, reliably (TCP) or quickly (UDP), using ports.</li>
<li><b>Session</b>: opening, managing and closing conversations.</li>
<li><b>Presentation</b>: formatting, compression and encryption of the data.</li>
<li><b>Application</b>: what the program actually speaks: HTTP, DNS, SSH, SMTP.</li>
</ol>
<p>In practice people use the simpler 4-layer <b>TCP/IP model</b> (Link, Internet, Transport, Application), which folds the top three OSI layers into one. The layer numbers are still used as shorthand: a "layer 4 load balancer" works with IPs and ports, a "layer 7" one understands HTTP.</p>
<p>Each layer wraps the data from the layer above with its own header, like envelopes inside envelopes:</p>
{{DIAG:TCPIP}}

<h4>MAC addresses and switches</h4>
<p>Every network card has a <b>MAC address</b> burned in (like <code>3c:22:fb:1a:9e:01</code>). It only matters on the local network. A <b>switch</b> connects the devices of one local network and learns which MAC address sits on which port, so it can pass frames only to the right device. <b>ARP</b> is how a machine finds the MAC address that belongs to a local IP address.</p>

<h4>IP addresses</h4>
<p>An <b>IP address</b> identifies a device across networks. <b>IPv4</b> addresses are 32 bits written as four numbers from 0 to 255 (<code>192.168.1.10</code>), about 4.3 billion in total, which isn't enough for the modern internet. <b>IPv6</b> uses 128 bits written in hex (<code>2001:db8::1</code>) and has practically unlimited addresses.</p>
<p>Some ranges are reserved as <b>private</b> (RFC 1918): <code>10.0.0.0/8</code>, <code>172.16.0.0/12</code> and <code>192.168.0.0/16</code>. They're used inside homes, offices and cloud networks and are never routed on the public internet, so millions of networks can reuse them. A <b>public</b> IP is unique on the internet. <code>127.0.0.1</code> (<code>localhost</code>) always means "this machine".</p>
<p>Addresses are handed out either by hand (<b>static</b>, typical for servers, so their address never changes) or automatically by a <b>DHCP</b> server, which is what your laptop gets when it joins Wi-Fi.</p>

<h4>Subnets and CIDR</h4>
<p>A <b>subnet</b> is a block of addresses that belong to one network. <b>CIDR</b> notation writes it as an address plus a slash number: the number says how many bits, from the left, are the network part. The rest are for hosts.</p>
<ul>
<li><code>192.168.1.0/24</code>: the first 24 bits (192.168.1) are fixed, the last 8 bits vary, so 2<sup>8</sup> = 256 addresses (192.168.1.0 to 192.168.1.255). The same as subnet mask <code>255.255.255.0</code>.</li>
<li><code>10.0.0.0/16</code>: 16 bits vary, so 65,536 addresses. A typical size for a whole cloud network.</li>
<li><code>10.0.1.0/28</code>: 4 bits vary, so 16 addresses. Bigger slash number, smaller network.</li>
</ul>
<p>Two addresses in each subnet are special (the network address and the broadcast address), and clouds reserve a few more, so a /24 gives you slightly fewer than 256 usable hosts.</p>

<h4>Routers and the default gateway</h4>
<p>If the destination is in your own subnet, your machine delivers directly. Otherwise it sends the packet to its <b>default gateway</b>, the router for its network. A <b>router</b> connects networks and forwards each packet one hop closer to its destination using its <b>routing table</b>. Small networks use static routes typed in by hand; large ones share routes automatically with routing protocols: <b>OSPF</b> inside an organisation, and <b>BGP</b> between the big networks that make up the internet.</p>
<p>Your home router also does <b>NAT</b> (network address translation): all your private devices go out to the internet sharing its one public IP, and it remembers which reply belongs to which device.</p>
''' + sources(
    watch('bdeV_TjNfFA', 31, 'Ethernet, MAC, switch, IP, DHCP, subnet, router'),
    watch('M9Kex1ID7GY', 56, 'OSI model'),
    watch('M9Kex1ID7GY', 469, 'Subnetting and CIDR'),
    watch('gyXfooY7MqU', 91, 'IP addresses, subnet masks, RFC 1918'),
    watch('bEFAFHIahXk', 86, 'Pillar 1: addressing'),
)
},
{
'title': 'Protocols, ports & DNS',
'html': '''
<p class="learn-lead">An IP address gets data to the right machine. Ports get it to the right program on that machine, TCP or UDP decide how carefully it's delivered, and DNS turns names like <code>google.com</code> into addresses in the first place.</p>

<h4>TCP: reliable, in order</h4>
<p><b>TCP</b> sets up a connection before sending anything, with the <b>three-way handshake</b>: the client sends SYN ("let's talk"), the server answers SYN-ACK ("OK"), the client replies ACK ("great"). After that, every piece of data is numbered and acknowledged: lost pieces are sent again and everything arrives in the right order. That reliability costs a little speed. Web pages, SSH, email, database connections and file transfers all use TCP.</p>

<h4>UDP: fast, no guarantees</h4>
<p><b>UDP</b> just fires packets at the destination: no handshake, no acknowledgements, no resending. Some may be lost or arrive out of order, but it has less delay and overhead. It fits cases where speed matters more than perfection: DNS lookups, video calls, live streaming and online games (a lost video frame is better than a frozen call).</p>
<p><b>ICMP</b> is a third protocol used for control messages, not app data. <code>ping</code> uses it to ask "are you there?" and measure the round trip.</p>

<h4>Ports</h4>
<p>One server runs many programs, so each one listens on a numbered <b>port</b> (0 to 65535). An IP address plus a port, like <code>203.0.113.10:443</code>, names one specific service. Ports below 1024 are "well-known" and need root to open. The ones worth memorising:</p>
<div class="learn-table-wrap"><table class="learn-table">
<tr><th>Port</th><th>Service</th><th>Port</th><th>Service</th></tr>
<tr><td>22</td><td>SSH</td><td>80</td><td>HTTP</td></tr>
<tr><td>25</td><td>SMTP (sending email)</td><td>443</td><td>HTTPS</td></tr>
<tr><td>53</td><td>DNS</td><td>3306</td><td>MySQL</td></tr>
<tr><td>21</td><td>FTP</td><td>5432</td><td>PostgreSQL</td></tr>
<tr><td>3389</td><td>Windows remote desktop</td><td>6379</td><td>Redis</td></tr>
</table></div>
<p>The program on your side of a connection gets a random high port for the reply to come back to. <code>ss -tulpn</code> lists which ports are listening on a Linux machine and which program owns each.</p>

<h4>DNS: the internet's phone book</h4>
<p>People remember names, computers need IP addresses. <b>DNS</b> translates one into the other. When you open <code>demee.cc</code>:</p>
<ol>
<li>Your computer checks its own cache and <code>/etc/hosts</code>.</li>
<li>If it doesn't know, it asks a <b>resolver</b> (your ISP's, or a public one like 1.1.1.1 or 8.8.8.8).</li>
<li>The resolver asks a <b>root server</b>, which points it to the servers for <code>.cc</code> (the TLD).</li>
<li>Those point it to the domain's <b>authoritative</b> name servers (for your domain, Cloudflare's).</li>
<li>The authoritative server gives the answer, and the resolver passes it back and caches it for the record's <b>TTL</b> (time to live).</li>
</ol>
{{DIAG:DNS}}
<p>The record types you'll set up yourself:</p>
<ul>
<li><b>A</b>: name to IPv4 address. <b>AAAA</b>: name to IPv6 address.</li>
<li><b>CNAME</b>: an alias pointing one name to another name (<code>www</code> to the main domain, or <code>study</code> to <code>devops-site-ao3.pages.dev</code>).</li>
<li><b>MX</b>: which mail servers accept email for the domain.</li>
<li><b>TXT</b>: free text, used to prove you own a domain and for email security (SPF, DKIM).</li>
<li><b>NS</b>: which name servers are authoritative for the domain.</li>
</ul>
<div class="learn-callout">DNS changes aren't instant everywhere: resolvers keep old answers until the TTL runs out. When a new record "doesn't work yet", that's usually why. <code>dig demee.cc</code> shows exactly what DNS is answering right now.</div>
''' + sources(
    watch('bdeV_TjNfFA', 255, 'Ping, ICMP, TCP, UDP, ports'),
    watch('M9Kex1ID7GY', 180, 'TCP vs UDP vs IP, and ports'),
    watch('M9Kex1ID7GY', 647, 'DNS and record types'),
    watch('xj_GjnD4uyI', 46, 'IP, DNS and ports on a single server'),
)
},
{
'title': 'HTTP & REST',
'html': '''
<p class="learn-lead">HTTP is the language of the web and of almost every API you'll automate against. Once you can read a request and a response, debugging a website or a pipeline that calls an API becomes much easier.</p>

<h4>Request and response</h4>
<p>HTTP is a simple conversation: the client (a browser, <code>curl</code>, a script) sends a <b>request</b>, the server sends back a <b>response</b>. Each has a first line, <b>headers</b> (key: value metadata) and an optional <b>body</b>.</p>
<pre><code>GET /api/users/42 HTTP/1.1          ← method, path, version
Host: api.example.com               ← headers
Authorization: Bearer eyJhbGciOi...
Accept: application/json

HTTP/1.1 200 OK                     ← status code
Content-Type: application/json
Content-Length: 58

{"id": 42, "name": "Demee", "role": "admin"}   ← body</code></pre>
<p>HTTP is <b>stateless</b>: the server doesn't remember you between requests. Anything that should carry over (being logged in) has to be sent again every time, usually as a <b>cookie</b> or an <code>Authorization</code> header with a token. That's exactly how this site's login works: after you sign in, the browser sends a session cookie with every request.</p>

<h4>Methods</h4>
<ul>
<li><b>GET</b> reads data and shouldn't change anything.</li>
<li><b>POST</b> creates something or submits data (a form, a new user).</li>
<li><b>PUT</b> replaces a resource completely; <b>PATCH</b> changes part of it.</li>
<li><b>DELETE</b> removes it.</li>
</ul>
<p>GET, PUT and DELETE are <b>idempotent</b>: doing them twice has the same effect as doing them once. POST isn't: sending it twice may create two records, which is why browsers warn before resubmitting a form.</p>

<h4>Status codes</h4>
<ul>
<li><b>2xx success</b>: 200 OK, 201 Created, 204 No Content.</li>
<li><b>3xx redirect</b>: 301 Moved Permanently, 302 Found (temporary), 304 Not Modified (use your cached copy).</li>
<li><b>4xx the client's fault</b>: 400 Bad Request, 401 Unauthorized (you're not logged in), 403 Forbidden (logged in, but not allowed), 404 Not Found, 429 Too Many Requests (rate limited).</li>
<li><b>5xx the server's fault</b>: 500 Internal Server Error (the app crashed), 502 Bad Gateway (a proxy got no valid answer from the app behind it), 503 Service Unavailable (overloaded or down for maintenance), 504 Gateway Timeout.</li>
</ul>
<div class="learn-callout">A 502 from Nginx almost always means "Nginx is fine, but the app it forwards to isn't running or crashed". Check the app, not Nginx.</div>

<h4>HTTPS and TLS</h4>
<p>Plain HTTP travels as readable text. <b>HTTPS</b> is HTTP inside a <b>TLS</b> encrypted connection (TLS is the modern version of SSL). During the TLS handshake the server shows a <b>certificate</b> signed by a trusted certificate authority, proving it really is <code>demee.cc</code>; then both sides agree on keys and everything after that is encrypted. HTTPS uses port 443. Free certificates come from Let's Encrypt, or automatically from Cloudflare.</p>
<p><b>HTTP/2</b> keeps the same methods and codes but sends many requests at once over a single connection, which makes pages with lots of files load faster.</p>

<h4>REST APIs</h4>
<p><b>REST</b> is a common style for web APIs: URLs name <b>resources</b> (nouns), and the HTTP method says what to do with them. The body is usually JSON.</p>
<pre><code>GET    /users        # list users
POST   /users        # create a user (details in the JSON body)
GET    /users/42     # one user
PUT    /users/42     # replace user 42
DELETE /users/42     # delete user 42</code></pre>
<p>You can try any API from the terminal with <code>curl</code>, or with a GUI tool like Postman:</p>
<pre><code>$ curl https://api.github.com/users/octocat          # GET
$ curl -I https://demee.cc                            # headers only
$ curl -v https://demee.cc                            # show the whole conversation
$ curl -X POST https://api.example.com/users \\
       -H "Content-Type: application/json" \\
       -H "Authorization: Bearer $TOKEN" \\
       -d '{"name": "Demee"}'</code></pre>
''' + sources(
    watch('iYM2zFP3Zn0', 85, 'HTTP basics and statelessness'),
    watch('iYM2zFP3Zn0', 218, 'Methods, headers and status codes'),
    watch('iYM2zFP3Zn0', 766, 'Network tab and Postman'),
    watch('iYM2zFP3Zn0', 1691, 'Authentication via headers'),
)
},
{
'title': 'Security & infrastructure',
'html': '''
<p class="learn-lead">Once an app is on the internet you have to control who can reach it, keep private parts private, and spread traffic across several servers. The same building blocks appear in every data centre and every cloud; the cloud just gives them different names.</p>

<h4>Firewalls</h4>
<p>A <b>firewall</b> allows or blocks traffic by rules: source address, destination port, protocol. The safe default is "deny everything inbound, then allow only what's needed", for example ports 22, 80 and 443 on a web server. Modern firewalls are <b>stateful</b>: once they allow an outgoing request, they automatically let its reply back in. On a Linux server that's <code>ufw</code>; in the cloud it's security groups.</p>

<h4>NAT</h4>
<p><b>Network address translation</b> rewrites addresses as traffic passes through a router. Its main job is letting many machines with private IPs share one public IP to reach the internet. A useful side effect: machines behind NAT can start connections outward, but nobody on the internet can start a connection to them. That's why NAT is used for servers that need to download updates but shouldn't be reachable.</p>

<h4>VPN</h4>
<p>A <b>VPN</b> builds an encrypted tunnel across the public internet so a remote laptop (or a whole office) behaves as if it were inside the private network. Companies use VPNs to reach internal servers without exposing them to the internet.</p>

<h4>Load balancers and reverse proxies</h4>
<p>A <b>load balancer</b> sits in front of several identical servers and spreads incoming requests across them. It checks each server's health and stops sending traffic to one that fails, so the site stays up while a server is replaced. <b>Layer 4</b> load balancers route by IP and port only; <b>layer 7</b> ones understand HTTP and can route by URL path or hostname (<code>/api</code> to one group of servers, <code>/</code> to another).</p>
<p>A <b>reverse proxy</b> such as Nginx is the same idea at a smaller scale: it receives requests for the backend app, forwards them, and often handles HTTPS, compression and caching on the way. A <b>CDN</b> (Cloudflare, CloudFront) puts cached copies of your site on servers all over the world, so users download from somewhere close to them.</p>

<h4>Cloud networking: the VPC</h4>
<p>In AWS (and similarly in Azure and GCP) your servers live inside a <b>VPC</b>, a Virtual Private Cloud: your own isolated private network, for example <code>10.0.0.0/16</code>, that no one else's traffic can enter. You divide it into subnets and decide how each one reaches the outside:</p>
<ul>
<li><b>Public subnet</b>: has a route to an <b>internet gateway</b>, so its machines can have public IPs and be reached from the internet. Load balancers and web servers go here.</li>
<li><b>Private subnet</b>: no route from the internet. Databases and internal services go here. If they need to download updates, they go out through a <b>NAT gateway</b> in a public subnet.</li>
<li><b>Route tables</b> decide where traffic from each subnet goes: stay in the VPC, to the internet gateway, or to the NAT gateway.</li>
<li><b>Security groups</b> are firewalls around each instance: "this database only accepts port 5432 from the web servers' security group". They're stateful. <b>Network ACLs</b> are an extra, stateless filter on a whole subnet.</li>
</ul>
<pre><code>Internet
   │
Internet gateway
   │
Public subnet 10.0.1.0/24 ── load balancer, web servers ── NAT gateway
   │                                                          │
Private subnet 10.0.2.0/24 ── app servers, database ──(outbound only)</code></pre>
<p>A server's network card inside the machine usually shows up as <code>eth0</code>; <code>ip a</code> lists interfaces and their addresses, and <code>ip route</code> shows where traffic is sent.</p>
''' + sources(
    watch('xj_GjnD4uyI', 248, 'Subnets, routing, firewalls'),
    watch('xj_GjnD4uyI', 450, 'NAT'),
    watch('xj_GjnD4uyI', 611, 'Cloud networking: VPC, subnets, gateways'),
    watch('w0SQGCt-6Ro', 1090, 'AWS VPC, subnets, security groups'),
    watch('bdeV_TjNfFA', 346, 'Firewalls, TLS, VPN, load balancers'),
)
},
{
'title': 'Docker & Kubernetes networking',
'html': '''
<p class="learn-lead">Containers added another layer of networking on top of servers. Nana's networking video tells it as a story in phases (physical servers, then virtual machines, then cloud, then Docker, then Kubernetes), and each phase adds one idea you need to know.</p>

<h4>From servers to VMs to containers</h4>
<p>With physical servers, each machine had its own network card and IP. <b>Virtual machines</b> put several machines on one physical server; the <b>hypervisor</b> gives each VM a virtual network card and connects them through a virtual switch. <b>Containers</b> go one step further: many isolated apps share one operating system, and Docker gives each container its own small virtual network setup.</p>

<h4>Docker networking</h4>
<ul>
<li><b>Bridge network</b> (the default): Docker creates a private virtual network on the host, usually <code>172.17.0.0/16</code>, and each container gets its own IP on it. Containers on the same user-created network can reach each other <b>by container name</b>, because Docker runs a small DNS for them. That's why a web container can connect to <code>db:5432</code>.</li>
<li><b>Port mapping</b> makes a container reachable from outside the host: <code>docker run -p 8080:80 nginx</code> sends traffic arriving on the host's port 8080 to port 80 inside the container. Without <code>-p</code>, nothing outside the host can reach it.</li>
<li><b>Host network</b> (<code>--network host</code>): the container uses the host's network directly, with no isolation and no mapping.</li>
<li><b>Overlay network</b>: stretches one virtual network across several hosts, so containers on different machines can talk as if they were side by side (used by Docker Swarm).</li>
</ul>
<pre><code>$ docker network create appnet
$ docker run -d --name db  --network appnet postgres
$ docker run -d --name web --network appnet -p 8080:3000 myapp
#   web reaches the database at "db:5432"; your browser reaches web at localhost:8080</code></pre>

<h4>Kubernetes networking</h4>
<p>Kubernetes runs containers in <b>pods</b> across many machines (nodes), and its networking follows a few simple rules:</p>
<ul>
<li><b>Every pod gets its own IP</b>, unique in the whole cluster, and any pod can reach any other pod directly, with no NAT or port mapping. The plugin that sets this up is the <b>CNI</b> (Container Network Interface), for example Calico or Flannel.</li>
<li><b>Pods are temporary</b>: when one is replaced it gets a new IP. So you never connect to a pod's IP directly. Instead you use a <b>Service</b>: a stable virtual IP and DNS name (like <code>my-api.default.svc.cluster.local</code>, or simply <code>my-api</code>) that load-balances across all the healthy pods behind it.</li>
<li><b>kube-proxy</b> runs on every node and programs the rules that make a Service's IP forward to the right pods.</li>
<li>Service types: <b>ClusterIP</b> (default, reachable only inside the cluster), <b>NodePort</b> (opens the same port on every node), and <b>LoadBalancer</b> (asks the cloud for a real external load balancer).</li>
<li>An <b>Ingress</b> handles incoming HTTP/HTTPS from outside and routes it to Services by hostname or path (<code>api.demee.cc</code> to the API service, <code>/</code> to the frontend). It needs an <b>ingress controller</b>, usually Nginx, running in the cluster to do the actual routing.</li>
<li>By default every pod can talk to every other pod. <b>NetworkPolicies</b> are firewall rules between pods, for example "only the API pods may connect to the database pods".</li>
</ul>
<p>Big setups sometimes add a <b>service mesh</b> (Istio, Linkerd): a small proxy next to every pod that handles encryption between services, retries and traffic metrics without changing the app.</p>
''' + sources(
    watch('w0SQGCt-6Ro', 630, 'VMs and hypervisors'),
    watch('w0SQGCt-6Ro', 1353, 'Docker networking'),
    watch('w0SQGCt-6Ro', 1696, 'Kubernetes networking'),
    watch('xj_GjnD4uyI', 850, 'Container and Kubernetes networking'),
    watch('bEFAFHIahXk', 1010, 'Docker, Kubernetes and service mesh'),
)
},
{
'title': 'Troubleshooting the network',
'html': '''
<p class="learn-lead">"The site is down" can mean a dozen different things. The trick is to test one layer at a time, from "can I reach the machine at all?" up to "is the app answering correctly?", with a small set of tools.</p>

<h4>A layer-by-layer routine</h4>
<ol>
<li><b>Does the name resolve?</b> <code>dig demee.cc</code> or <code>nslookup demee.cc</code>. No answer, or an old IP, means it's a DNS problem.</li>
<li><b>Can I reach the machine?</b> <code>ping 203.0.113.10</code>. No reply might mean it's down, or that a firewall blocks ICMP, so don't treat a failed ping as final.</li>
<li><b>Where does the path break?</b> <code>traceroute demee.cc</code> (or <code>mtr</code>) lists every router hop on the way; the last hop that answers shows roughly where traffic stops.</li>
<li><b>Is the port open?</b> <code>nc -zv demee.cc 443</code> tries to open a TCP connection. "Connection refused" means the machine answered but nothing is listening on that port; a timeout usually means a firewall is dropping the traffic.</li>
<li><b>Is the service listening?</b> On the server itself, <code>ss -tulpn</code> (older: <code>netstat -tulpn</code>) shows listening ports and which program owns each. An app listening only on <code>127.0.0.1</code> can't be reached from outside.</li>
<li><b>Does the app answer correctly?</b> <code>curl -v https://demee.cc</code> shows the TLS handshake, the request, the status code and the headers.</li>
</ol>

<h4>The tools</h4>
<ul>
<li><code>ip a</code> / <code>ip route</code>: this machine's addresses and where it sends traffic (old equivalents: <code>ifconfig</code>, <code>route</code>).</li>
<li><code>ping</code>: reachability and round-trip time, using ICMP.</li>
<li><code>traceroute</code> / <code>mtr</code>: the hop-by-hop path.</li>
<li><code>dig</code> / <code>nslookup</code>: ask DNS directly (<code>dig +short demee.cc</code>, <code>dig MX demee.cc</code>).</li>
<li><code>curl</code> / <code>wget</code>: make HTTP requests; <code>-v</code> for detail, <code>-I</code> for headers only.</li>
<li><code>ss</code> / <code>netstat</code>: open connections and listening ports.</li>
<li><code>nc</code> (netcat): open a raw connection to test a port.</li>
<li><code>nmap</code>: scan a host to see which ports are open. Only scan machines you own or have permission to scan.</li>
<li><code>tcpdump</code>: capture the actual packets on an interface, for when nothing else explains it.</li>
</ul>
<div class="learn-callout">Most real outages turn out to be one of four things: DNS pointing at the wrong place, a firewall or security group blocking the port, the app not running (or listening only on localhost), or an expired TLS certificate. Check those first.</div>
''' + sources(
    watch('M9Kex1ID7GY', 880, 'Ping, traceroute, netstat, nmap'),
    watch('gyXfooY7MqU', 181, 'Linux networking commands'),
    watch('gyXfooY7MqU', 534, 'SSL'),
)
},
]
