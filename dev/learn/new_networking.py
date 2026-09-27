from build import watch, sources

NEW_CHAPTERS = [
{
'title': 'TLS, HTTPS & certificates',
'html': '''
<p class="learn-lead">The HTTP chapter said HTTPS is "HTTP inside TLS". This chapter opens that box: what TLS protects, what happens in the handshake, how certificates prove who a server is, how to get free ones from Let's Encrypt, and how to debug the certificate errors you will definitely run into.</p>

<h4>What TLS gives you</h4>
<ul>
<li><b>Confidentiality</b>: traffic is encrypted, so Wi-Fi owners and ISPs see only scrambled bytes. They can still see <i>which</i> server you connect to, just not what you send.</li>
<li><b>Integrity</b>: every record carries a cryptographic check; if a byte is changed in transit, the connection fails.</li>
<li><b>Authentication</b>: the server proves it really is <code>demee.cc</code> with a certificate a trusted authority signed. Without this, you could be talking, very privately, to an attacker.</li>
</ul>
<p>"SSL" is the old name. SSL and TLS 1.0/1.1 are deprecated and disabled in modern browsers; allow only <b>TLS 1.2 and 1.3</b>. "SSL certificate" and "TLS certificate" mean the same thing.</p>

<h4>The handshake (TLS 1.3)</h4>
<ol>
<li><b>ClientHello</b>: the client lists the versions and ciphers it supports, sends its half of a key exchange (a <b>key share</b>), and names the site it wants in the <b>SNI</b> field. SNI is how one IP address can serve many HTTPS sites with different certificates.</li>
<li><b>ServerHello</b>: the server picks a cipher and sends its own key share. Both sides combine the shares (an <b>ECDHE</b> exchange, commonly X25519) into the same secret, which never crossed the wire. Everything after this is encrypted.</li>
<li><b>Certificate + CertificateVerify</b>: the server sends its certificate chain and a signature over the handshake made with the certificate's <b>private key</b>, proving it owns that certificate.</li>
<li><b>Finished</b>: the client checks the certificate (trusted chain, right hostname, not expired), both sides confirm the handshake wasn't tampered with, and the HTTP request goes out encrypted with fast symmetric keys (AES-GCM or ChaCha20-Poly1305).</li>
</ol>
<p>TLS 1.3 needs one round trip for this, TLS 1.2 needed two. Because session keys come from throwaway key shares, stealing the server's private key later doesn't decrypt recorded traffic: <b>forward secrecy</b>.</p>

<h4>Certificates, chains and CAs</h4>
<p>A certificate (X.509, usually a <code>.pem</code> text file) binds a public key to names. What matters in it:</p>
<ul>
<li><b>Subject Alternative Name (SAN)</b>: the hostnames it's valid for. Browsers check this list, not the old Common Name. A wildcard <code>*.demee.cc</code> covers <code>study.demee.cc</code> but not <code>demee.cc</code> or <code>a.b.demee.cc</code>.</li>
<li><b>Issuer</b>, <b>validity</b> (<code>notBefore</code>/<code>notAfter</code>), the <b>public key</b>, and the issuer's <b>signature</b> over all of it.</li>
</ul>
<p>Trust works as a <b>chain</b>: your <b>leaf</b> certificate is signed by an <b>intermediate</b>, which is signed by a <b>root</b>. Roots come pre-installed in the OS and browser (the <b>trust store</b>; on Ubuntu, the <code>ca-certificates</code> package). The server must send the leaf <i>and</i> the intermediates. Forgetting the intermediate is a classic mistake: browsers often cope, but <code>curl</code>, scripts and phones fail.</p>
<p>A <b>Certificate Authority</b> (CA) checks that you control a domain before signing. Industry rules keep cutting lifetimes: since 15 March 2026 a public certificate can be valid for at most 200 days, dropping to 100 days in 2027 and 47 days in 2029. Renewal has to be automated.</p>

<h4>Let's Encrypt, ACME and certbot</h4>
<p><b>Let's Encrypt</b> is a free, non-profit CA. Its certificates last 90 days by default (it plans 45 days by 2028) and everything runs over the <b>ACME</b> protocol. To prove control of a domain, the client passes a <b>challenge</b>:</p>
<ul>
<li><b>HTTP-01</b>: serve a token at <code>http://yourdomain/.well-known/acme-challenge/&lt;token&gt;</code>. Needs port 80 open and DNS already pointing at the server.</li>
<li><b>DNS-01</b>: create a TXT record at <code>_acme-challenge.yourdomain</code>. Works for private servers, and is the only way to get a wildcard.</li>
</ul>
<pre><code>$ sudo apt install certbot python3-certbot-nginx
$ sudo certbot --nginx -d example.com -d www.example.com
#   passes HTTP-01, gets the cert, edits the Nginx config, reloads Nginx
$ sudo certbot certificates             # names and expiry dates
$ sudo certbot renew --dry-run          # test renewal against the staging server
$ systemctl list-timers | grep certbot  # the timer that renews automatically</code></pre>
<p>Files land in <code>/etc/letsencrypt/live/example.com/</code>: <code>fullchain.pem</code> (leaf plus intermediates: what the server should send) and <code>privkey.pem</code> (never share or commit it). Configured by hand, Nginx looks like this:</p>
<pre><code>server {
    listen 80;
    server_name example.com www.example.com;
    return 301 https://$host$request_uri;      # send all HTTP to HTTPS
}

server {
    listen 443 ssl;
    server_name example.com www.example.com;
    ssl_certificate     /etc/letsencrypt/live/example.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/example.com/privkey.pem;
    ssl_protocols       TLSv1.2 TLSv1.3;

    location / {
        proxy_pass http://127.0.0.1:3000;       # the app, plain HTTP on localhost
    }
}</code></pre>
<p>Caddy, Traefik and Kubernetes' cert-manager do the whole ACME dance automatically.</p>
<div class="learn-callout">Let's Encrypt stopped sending "your certificate expires soon" emails in June 2025. Check that renewal works (<code>renew --dry-run</code>) and monitor expiry yourself.</div>

<h4>Checking a certificate</h4>
<pre><code>$ echo | openssl s_client -connect example.com:443 -servername example.com 2&gt;/dev/null \\
    | openssl x509 -noout -subject -issuer -dates -ext subjectAltName
subject=CN = example.com
issuer=C = US, O = Let's Encrypt, CN = YR1
notBefore=Sep  1 08:14:02 2026 GMT
notAfter=Nov 30 08:14:01 2026 GMT
X509v3 Subject Alternative Name:
    DNS:example.com, DNS:www.example.com</code></pre>
<ul>
<li><code>-servername</code> sets SNI; without it a multi-site server may hand you its default certificate. Without the pipe, <code>s_client</code> prints the whole chain and ends with <code>Verify return code: 0 (ok)</code>; any other code names the problem.</li>
<li><code>openssl x509 -noout -checkend 2592000</code> fails if the certificate expires within 30 days: handy in cron or CI.</li>
</ul>
<pre><code>$ curl -v https://example.com -o /dev/null
* SSL connection using TLSv1.3 / TLS_AES_256_GCM_SHA384 / X25519 / RSASSA-PSS
* Server certificate:
*  subject: CN=example.com
*  expire date: Nov 30 08:14:01 2026 GMT
*  subjectAltName: host "example.com" matched cert's "example.com"
*  issuer: C=US; O=Let's Encrypt; CN=YR1
*  SSL certificate verify ok.</code></pre>
<p>(Wording varies slightly between versions, and the issuer depends on which intermediate signed the certificate.) In production, let monitoring watch expiry: Prometheus's blackbox exporter exposes <code>probe_ssl_earliest_cert_expiry</code>.</p>

<h4>Common errors and fixes</h4>
<div class="learn-table-wrap"><table class="learn-table">
<thead><tr><th>What you see</th><th>Cause</th><th>Fix</th></tr></thead>
<tbody>
<tr><td><code>certificate has expired</code><br>Chrome: <code>NET::ERR_CERT_DATE_INVALID</code></td><td>Renewal silently failed (rarely: the client's clock is wrong).</td><td><code>sudo certbot renew</code> and reload. Find out why: port 80 blocked, DNS moved, or no reload after renewal (<code>--deploy-hook "systemctl reload nginx"</code>).</td></tr>
<tr><td><code>no alternative certificate subject name matches target host name</code><br>Chrome: <code>NET::ERR_CERT_COMMON_NAME_INVALID</code></td><td>Valid certificate, wrong name: e.g. it covers <code>example.com</code> but not <code>www</code>, or the wrong server block answered.</td><td>Reissue with every name (<code>-d example.com -d www.example.com</code>); check <code>server_name</code>.</td></tr>
<tr><td><code>self-signed certificate</code><br>Chrome: <code>NET::ERR_CERT_AUTHORITY_INVALID</code></td><td>Signed by itself or by a private CA the client doesn't trust.</td><td>Use a public CA on public sites. Internally, trust your CA: <code>curl --cacert ca.crt</code> or <code>update-ca-certificates</code>.</td></tr>
<tr><td><code>unable to get local issuer certificate</code></td><td>No chain to a trusted root: intermediate not sent, or an outdated CA bundle.</td><td>Use <code>fullchain.pem</code>, not <code>cert.pem</code>; update <code>ca-certificates</code>.</td></tr>
<tr><td><code>wrong version number</code></td><td>TLS spoken to a plain-HTTP port.</td><td>Use <code>http://</code> there, or connect to the TLS port (443).</td></tr>
</tbody>
</table></div>
<div class="learn-callout warn"><code>curl -k</code> (<code>--insecure</code>) skips certificate checks. Fine for a quick test, never in scripts or pipelines: it throws away authentication, so anyone could impersonate the server.</div>
''' + sources(
    watch('bdeV_TjNfFA', 374, 'TLS and SSL'),
    watch('iYM2zFP3Zn0', 161, 'Understanding HTTPS'),
    watch('gyXfooY7MqU', 534, 'SSL'),
    watch('7aRjGIhwyQM', 2136, 'Domain name and SSL on a real server'),
)
},
{
'title': 'Load balancers, proxies & CDNs',
'html': '''
<p class="learn-lead">Between a browser and your app there are usually several middlemen: a CDN edge, a cloud load balancer, a reverse proxy. The Security &amp; infrastructure chapter introduced them in a paragraph; here you'll see how each works, configure Nginx as a load balancer, and learn how caching headers decide what a CDN keeps.</p>

<h4>Forward vs reverse proxy</h4>
<ul>
<li>A <b>forward proxy</b> works for <b>clients</b>: outgoing traffic from a company network goes through it, and websites see the proxy's IP. Used for filtering and controlling outbound access; tools that read <code>HTTPS_PROXY</code> use one.</li>
<li>A <b>reverse proxy</b> works for <b>servers</b>: it sits in front of your apps, and clients never see the backends. Nginx, HAProxy, Traefik, Caddy and Envoy are common ones.</li>
</ul>
<p>The reverse proxy handles jobs you don't want in every app: <b>TLS termination</b>, routing by hostname or path, compression, caching, rate limiting. Since the app now sees the proxy as the client, the proxy passes the original details in headers: <code>X-Forwarded-For</code> (client IP plus each proxy on the way), <code>X-Forwarded-Proto</code> (http or https) and often <code>X-Real-IP</code>.</p>

<h4>Layer 4 vs layer 7</h4>
<div class="learn-table-wrap"><table class="learn-table">
<thead><tr><th></th><th>Layer 4</th><th>Layer 7</th></tr></thead>
<tbody>
<tr><td>Sees</td><td>IPs and ports of TCP/UDP connections</td><td>The HTTP request: host, path, headers, cookies</td></tr>
<tr><td>TLS</td><td>Usually passes encrypted bytes through</td><td>Terminates TLS to read the request</td></tr>
<tr><td>Good for</td><td>Any protocol (databases, raw TCP), huge throughput</td><td>Websites and APIs, path routing, retries, headers</td></tr>
<tr><td>Examples</td><td>AWS NLB, HAProxy TCP mode, Nginx <code>stream</code></td><td>AWS ALB, Nginx <code>http</code>, Kubernetes Ingress</td></tr>
</tbody>
</table></div>

<h4>Algorithms, health checks, sticky sessions</h4>
<ul>
<li><b>Round robin</b> (the usual default): 1, 2, 3, 1, 2, 3… Fair when requests cost about the same. <b>Weighted</b>: <code>weight=3</code> gets three times the share.</li>
<li><b>Least connections</b>: next request to the server with the fewest active connections. Better when some requests are slow.</li>
<li><b>IP hash</b> / consistent hashing: the same client (or key) always lands on the same server.</li>
</ul>
<p><b>Active health checks</b> call an endpoint like <code>/healthz</code> every few seconds and remove a server after several failures in a row; <b>passive</b> checks watch real traffic for errors. AWS ALB, HAProxy and Kubernetes probes do active checks; open-source Nginx does passive only (active checks are an NGINX Plus feature). A good health endpoint returns 200 only when the app can really serve, e.g. it can reach its database.</p>
<p><b>Sticky sessions</b> pin each user to one backend (by cookie or IP hash), a workaround for apps that keep sessions in memory. The cost: uneven load, and users are logged out when their server dies. The real fix is a <b>stateless</b> app with sessions in Redis or a database.</p>

<h4>Nginx as a load balancer</h4>
<pre><code># /etc/nginx/conf.d/app.conf
upstream app_backend {
    least_conn;                                  # default would be round robin
    server 10.0.2.11:3000 max_fails=3 fail_timeout=30s;
    server 10.0.2.12:3000 max_fails=3 fail_timeout=30s;
    server 10.0.2.13:3000 backup;                # only used if the others are down
}

server {
    listen 80;
    server_name example.com;

    location / {
        proxy_pass http://app_backend;
        proxy_set_header Host              $host;
        proxy_set_header X-Real-IP         $remote_addr;
        proxy_set_header X-Forwarded-For   $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_next_upstream error timeout http_502 http_503;   # retry on another server
    }
}</code></pre>
<p><code>max_fails=3 fail_timeout=30s</code> is the passive check: 3 failures within 30 seconds and that server is skipped for 30 seconds. <code>ip_hash;</code> instead of <code>least_conn;</code> gives IP stickiness, but can't be combined with <code>backup</code>.</p>
<pre><code>$ sudo nginx -t                  # syntax check first
$ sudo systemctl reload nginx    # apply without dropping connections</code></pre>

<h4>CDNs and Cache-Control</h4>
<p>A <b>CDN</b> is a worldwide network of reverse proxies (<b>edge servers</b>). Users hit the nearest one; on a <b>hit</b> it answers from cache, on a <b>miss</b> it fetches from your <b>origin</b> and keeps a copy. Faster pages far away, less load on the origin, and a big front door that absorbs DDoS attacks. The origin controls caching with <code>Cache-Control</code>:</p>
<div class="learn-table-wrap"><table class="learn-table">
<thead><tr><th>Header value</th><th>Meaning / use</th></tr></thead>
<tbody>
<tr><td><code>public, max-age=31536000, immutable</code></td><td>Cache for a year, never changes. For fingerprinted files like <code>app.3f9a1c.js</code>.</td></tr>
<tr><td><code>public, max-age=60, s-maxage=600</code></td><td>Browsers 1 minute, shared caches (CDNs) 10 minutes.</td></tr>
<tr><td><code>no-cache</code></td><td>May be stored, but must be <b>revalidated</b> before each use. HTML that must be current.</td></tr>
<tr><td><code>no-store</code></td><td>Never store anywhere. Sensitive pages.</td></tr>
<tr><td><code>private</code></td><td>Browser only, never a CDN. Logged-in, personalised pages.</td></tr>
</tbody>
</table></div>
<p>Despite the name, <code>no-cache</code> doesn't mean "don't cache"; <code>no-store</code> does. Revalidation uses <code>ETag</code>: the server answers <code>304 Not Modified</code> with no body if nothing changed. <code>Age</code> shows how long a response has sat in a cache.</p>

<h4>Cloudflare as an example</h4>
<p>Mark a DNS record <b>proxied</b> (orange cloud) and DNS returns Cloudflare's IPs, so every request passes their edge: TLS terminated, cache and firewall rules applied, then forwarded to your origin. By default it caches static files by extension, but <b>not HTML</b> unless you add a Cache Rule. <b>Purge</b> the cache after a deploy if needed.</p>
<pre><code>$ curl -sI https://example.com/logo.png | grep -iE 'server|cf-cache-status|cache-control|age'
server: cloudflare
cf-cache-status: HIT             # or MISS, EXPIRED, BYPASS, DYNAMIC (not cacheable)
cache-control: public, max-age=14400
age: 812</code></pre>
<p>The <b>SSL/TLS mode</b> sets how Cloudflare reaches your origin: <b>Flexible</b> uses plain HTTP (the second half of the trip is unencrypted), <b>Full</b> uses HTTPS with any certificate, <b>Full (strict)</b> requires a valid one. Aim for Full (strict).</p>

<h4>How one request travels</h4>
<pre><code>Browser ── DNS: example.com → Cloudflare edge IP
  ▼
CDN edge         TLS #1 ends here; cache HIT answers immediately
  ▼  (miss)      adds CF-Connecting-IP / X-Forwarded-For
Load balancer    TLS #2 ends here; picks a healthy target
  ▼
Reverse proxy    routes /api to the API, / to the frontend
  ▼
App              reads the real client IP from forwarded headers</code></pre>

<h4>Errors and what they point to</h4>
<ul>
<li><b>502 Bad Gateway</b>: the proxy got no valid response from the backend: app down, crashed, wrong port, or listening only on <code>127.0.0.1</code>. Nginx's error log will show "connect() failed (111: Connection refused)".</li>
<li><b>504 Gateway Timeout</b>: the backend answered too slowly. Find the slow query, or raise <code>proxy_read_timeout</code> if it's expected.</li>
<li><b>AWS targets "unhealthy"</b>: the health check isn't getting a 200: wrong path, a redirect, or a security group blocking the load balancer.</li>
<li>Cloudflare <b>521</b> origin refused the connection, <b>522</b> timed out (often a firewall), <b>525</b> TLS handshake with origin failed, <b>526</b> invalid origin certificate in Full (strict).</li>
<li><b>ERR_TOO_MANY_REDIRECTS</b> behind Cloudflare: Flexible mode sends HTTP, the origin redirects to HTTPS, repeat forever. Use Full (strict).</li>
<li><b>Every log line shows the same client IP</b>: the app sees the proxy. Use <code>X-Forwarded-For</code>, trusting it only from your own proxies.</li>
<li><b>Old version still showing after a deploy</b>: a stale cache. Purge the CDN, and use fingerprinted file names.</li>
</ul>
''' + sources(
    watch('ZaA0kNm18pE', 325, 'Load balancing'),
    watch('OGYEXGy8ca4', 223, 'Content delivery (CDN)'),
    watch('OGYEXGy8ca4', 324, 'Load balancing on AWS'),
    watch('7aRjGIhwyQM', 1906, 'Nginx install and reverse proxy config'),
    watch('bdeV_TjNfFA', 465, 'Load balancer'),
)
},
]
