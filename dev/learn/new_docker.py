from build import watch, sources

NEW_CHAPTERS = [
{
'title': 'Writing better Dockerfiles',
'html': r'''
<p class="learn-lead">A Dockerfile that works is easy; a good one takes a little more thought. Good images are small, rebuild fast, run as an ordinary user, stop cleanly and always build the same way. This chapter builds on the basic Dockerfile from "Working with Docker" and fixes the things that bite in production.</p>

<h4>Pick a small base image</h4>
<p>Your <code>FROM</code> line decides most of the image's size and how many packages (and therefore possible vulnerabilities) come along. Most official images come in several variants:</p>
<div class="learn-table-wrap"><table class="learn-table"><thead><tr><th>Variant</th><th>What it is</th><th>Trade-off</th></tr></thead><tbody>
<tr><td><code>node:22</code></td><td>Full Debian with compilers and common tools</td><td>Most compatible, by far the largest</td></tr>
<tr><td><code>node:22-slim</code></td><td>Debian with the extras stripped out</td><td>Uses glibc like most Linux software, so prebuilt binaries just work. A good default</td></tr>
<tr><td><code>node:22-alpine</code></td><td>Alpine Linux, installs packages with <code>apk</code></td><td>Very small, but uses <b>musl</b> libc instead of glibc: some native modules and prebuilt binaries fail or must be compiled from source</td></tr>
<tr><td><code>gcr.io/distroless/...</code>, <code>scratch</code></td><td>Only your app and its runtime; no shell, no package manager</td><td>Smallest and safest, but harder to debug. Best for the final stage of a multi-stage build</td></tr>
</tbody></table></div>
<p>Rule of thumb: start with <code>-slim</code>; use <code>-alpine</code> when you've tested that everything works on musl.</p>

<h4>Keep secrets and junk out: .dockerignore</h4>
<p><code>docker build .</code> sends the whole folder (the <b>build context</b>) to the builder, and <code>COPY . .</code> copies all of it into the image. A <code>.dockerignore</code> file next to the Dockerfile excludes things, just like <code>.gitignore</code>:</p>
<pre><code># .dockerignore  (comments must be on their own line)
.git
# reinstalled inside the image anyway
node_modules
npm-debug.log
# never bake secrets into an image
.env
dist
compose.yaml</code></pre>
<p>This makes builds faster, images smaller, and stops your local <code>node_modules</code> (built for your OS) from overwriting the one installed in the image.</p>

<h4>Order layers for the cache</h4>
<p>Docker rebuilds from the first changed layer onward, so put what changes least at the top: base image, system packages, dependency files, dependency install, and your source code last. When installing system packages, update and install in the <i>same</i> <code>RUN</code> and clean up in it too, because files deleted in a later layer still take up space in the earlier one:</p>
<pre><code>RUN apt-get update \
 &amp;&amp; apt-get install -y --no-install-recommends ca-certificates \
 &amp;&amp; rm -rf /var/lib/apt/lists/*</code></pre>

<h4>Multi-stage builds</h4>
<p>Compilers and build tools are needed to <i>build</i> the app, not to <i>run</i> it. A multi-stage build uses one stage to compile and copies only the result into a clean final stage. Everything else is thrown away. Here's a Go web service:</p>
<pre><code># ---- stage 1: build ----
FROM golang:1.26 AS build
WORKDIR /src
COPY go.mod go.sum ./                # dependencies first, for the cache
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 go build -o /out/server .   # static binary, no libc needed

# ---- stage 2: run ----
FROM gcr.io/distroless/static-debian12:nonroot
COPY --from=build /out/server /server
EXPOSE 8080
ENTRYPOINT ["/server"]               # the :nonroot image already runs as UID 65532</code></pre>
<p>The final image contains the binary and almost nothing else: no Go toolchain, no shell. <code>CGO_ENABLED=0</code> matters: without it the binary may be linked against glibc, and in a distroless-static or <code>scratch</code> image it fails with a confusing <code>exec /server: no such file or directory</code>. (If your module has no dependencies there's no <code>go.sum</code>; copy just <code>go.mod</code>.)</p>

<h4>Don't run as root</h4>
<p>By default the process inside a container runs as <code>root</code>. If the app gets compromised, that makes escaping or doing damage easier. Switch to an unprivileged user with <code>USER</code>. The official Node images already include a user called <code>node</code>:</p>
<pre><code>FROM node:22-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev                # production dependencies only
COPY . .
RUN mkdir -p /app/uploads &amp;&amp; chown node:node /app/uploads   # the one place it may write
USER node                            # everything from here on runs as "node"
EXPOSE 3000
CMD ["node", "server.js"]</code></pre>
<p>The code stays owned by root and read-only for the app; only <code>uploads</code> is writable. On images without a ready-made user, create one: <code>RUN addgroup -S app &amp;&amp; adduser -S app -G app</code> (Alpine) or <code>RUN useradd --system --no-create-home app</code> (Debian).</p>

<h4>CMD vs ENTRYPOINT, and why exec form matters</h4>
<ul>
<li><code>CMD</code> is the <b>default</b> command. Anything you type after the image name in <code>docker run</code> replaces it.</li>
<li><code>ENTRYPOINT</code> is the <b>fixed</b> executable. Arguments from <code>docker run</code> (or <code>CMD</code>) are appended to it. Override it only with <code>--entrypoint</code>.</li>
</ul>
<pre><code>ENTRYPOINT ["python", "app.py"]
CMD ["--port", "8080"]

$ docker run myapp                   # runs: python app.py --port 8080
$ docker run myapp --port 9000       # runs: python app.py --port 9000</code></pre>
<p>Always use the <b>exec form</b> (JSON array). The shell form, <code>CMD node server.js</code>, runs your app as a child of <code>/bin/sh -c</code>. The shell becomes PID 1 and may not pass <code>SIGTERM</code> on to your app, so <code>docker stop</code> waits its 10-second timeout and then kills it with <code>SIGKILL</code>: no graceful shutdown, no finished requests.</p>

<h4>HEALTHCHECK</h4>
<p>A running process isn't necessarily a working app. <code>HEALTHCHECK</code> tells Docker how to test it:</p>
<pre><code>HEALTHCHECK --interval=30s --timeout=3s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3000/health || exit 1</code></pre>
<p><code>docker ps</code> then shows <code>(healthy)</code>, <code>(unhealthy)</code> or <code>(health: starting)</code>, and Compose can wait for it (next chapter). Two catches: the tool must exist in the image (Alpine has BusyBox <code>wget</code>; slim images have neither curl nor wget), and plain Docker only <i>reports</i> unhealthy, it doesn't restart the container. Kubernetes ignores <code>HEALTHCHECK</code> entirely and uses its own probes.</p>

<h4>Pin your versions</h4>
<p><code>FROM node:latest</code> means your build can change underneath you any day. Pin at least the major version (<code>node:22-alpine</code>). For fully repeatable builds, pin the <b>digest</b>, the image's content hash, which can never change:</p>
<pre><code>$ docker buildx imagetools inspect node:22-alpine   # shows "Digest: sha256:..."
FROM node:22-alpine@sha256:&lt;digest&gt;</code></pre>
<p>The catch: a pinned digest also never gets security fixes, so let a tool such as Dependabot or Renovate open pull requests to bump it.</p>

<h4>Check the result</h4>
<pre><code>$ docker build -t demee/app:1.1 .
$ docker images demee/app            # SIZE column: compare before and after
$ docker history demee/app:1.1       # every layer, its size, the instruction that made it</code></pre>
<p><code>docker history</code> shows exactly which instruction added the weight: a surprise 300 MB layer usually means a missing <code>.dockerignore</code> entry or an install that didn't clean up after itself.</p>

<h4>Common build errors</h4>
<ul>
<li><b>COPY fails with "not found"</b>: the file is outside the build context or excluded by <code>.dockerignore</code>.</li>
<li><b><code>npm ci</code> fails</b>: it needs a <code>package-lock.json</code>; copy it together with <code>package.json</code>.</li>
<li><b><code>exec format error</code></b> when running: the image was built for another CPU architecture (e.g. arm64 on a Mac, run on an amd64 server). Build with <code>--platform linux/amd64</code>.</li>
</ul>
''' + sources(
    watch('DQdB7wFEygo', 172, 'Creating a Dockerfile'),
    watch('DQdB7wFEygo', 654, 'Faster builds'),
    watch('pg19Z8LL06w', 2949, 'Dockerfile: dockerize a Node.js app'),
    watch('pg19Z8LL06w', 3510, 'Build image'),
)
},
{
'title': 'Volumes, networks & Compose in practice',
'html': r'''
<p class="learn-lead">Containers are meant to be thrown away, but your data isn't, and your containers need to find each other. This chapter covers the three ways to store data, how Docker networks and container DNS work, and a realistic Compose setup you can copy for your own projects.</p>

<h4>Three kinds of mounts</h4>
<div class="learn-table-wrap"><table class="learn-table"><thead><tr><th>Type</th><th>Example</th><th>Lives</th><th>Use it for</th></tr></thead><tbody>
<tr><td><b>Named volume</b></td><td><code>-v pgdata:/var/lib/postgresql/data</code></td><td>Managed by Docker (under <code>/var/lib/docker/volumes</code> on Linux)</td><td>Database files, anything the app owns</td></tr>
<tr><td><b>Bind mount</b></td><td><code>-v "$(pwd)":/app</code></td><td>A folder you choose on the host</td><td>Live-editing code in development, config files</td></tr>
<tr><td><b>tmpfs</b></td><td><code>--tmpfs /tmp</code></td><td>RAM only (Linux), gone on stop</td><td>Scratch files, things that must never hit disk</td></tr>
</tbody></table></div>
<p>Two differences worth knowing. An <i>empty</i> named volume is first filled with whatever the image has at that path; a bind mount simply hides it. And with <code>-v</code>, a host path that doesn't exist is silently created as an empty root-owned folder, while the longer <code>--mount type=bind,src=...,dst=...</code> syntax fails with an error instead. Add <code>:ro</code> to mount read-only: <code>-v "$(pwd)/nginx.conf":/etc/nginx/nginx.conf:ro</code>.</p>
<pre><code>$ docker volume create pgdata
$ docker volume ls
$ docker volume inspect pgdata      # shows the Mountpoint on the host
$ docker volume rm pgdata           # only if no container uses it</code></pre>

<h4>Backing up a volume</h4>
<p>Start a throwaway container that mounts the volume and your current folder, and tar one into the other:</p>
<pre><code># backup
$ docker run --rm -v pgdata:/data:ro -v "$(pwd)":/backup alpine \
    tar czf /backup/pgdata.tar.gz -C /data .
# restore into a (new, empty) volume
$ docker run --rm -v pgdata:/data -v "$(pwd)":/backup alpine \
    tar xzf /backup/pgdata.tar.gz -C /data</code></pre>
<div class="learn-callout">Copying a live database's files can give you a broken backup. Stop the database first, or use the database's own dump tool: <code>docker exec db pg_dump -U app app &gt; app.sql</code>.</div>

<h4>Networks and DNS by container name</h4>
<p>Containers on the default network (called <code>bridge</code>) can only reach each other by IP. On a network <i>you create</i>, Docker runs a built-in DNS server, so containers find each other by name:</p>
<pre><code>$ docker network create appnet
$ docker run -d --name db --network appnet -e POSTGRES_PASSWORD=example postgres:16
$ docker run --rm --network appnet alpine ping -c 2 db     # "db" resolves
$ docker network ls                   # bridge, host, none + yours
$ docker network inspect appnet       # subnet and the containers attached
$ docker network connect appnet web   # attach an already-running container</code></pre>
<p>Other drivers: <code>host</code> shares the host's network directly (no isolation, no <code>-p</code> needed; Linux only) and <code>none</code> gives no network at all.</p>

<h4>Publishing ports</h4>
<p>Containers on the same network talk to each other on the <i>container</i> port directly (<code>db:5432</code>); no publishing needed. <code>-p</code> is only for traffic from outside Docker:</p>
<pre><code>$ docker run -d -p 8080:80 nginx:1.27             # host 8080 -&gt; container 80, all interfaces
$ docker run -d -p 127.0.0.1:8080:80 nginx:1.27   # only reachable from this machine
$ docker port &lt;container&gt;                          # show what is published</code></pre>
<div class="learn-callout">On Linux, a plain <code>-p 8080:80</code> listens on every interface, and Docker writes its own firewall rules, so the port can be reachable from outside even if <code>ufw</code> seems to block it. Never publish a database port to the world; bind it to <code>127.0.0.1</code> or don't publish it at all.</div>

<h4>A realistic compose.yaml</h4>
<p>A web app and PostgreSQL, where the web container waits until the database actually accepts connections:</p>
<pre><code>services:
  web:
    build: .
    ports:
      - "127.0.0.1:3000:3000"
    env_file:
      - web.env                        # vars injected into the container
    environment:
      DATABASE_URL: postgres://app:${POSTGRES_PASSWORD}@db:5432/app
    depends_on:
      db:
        condition: service_healthy     # wait for the healthcheck, not just "started"
    restart: unless-stopped

  db:
    image: postgres:16
    environment:
      POSTGRES_USER: app
      POSTGRES_DB: app
      POSTGRES_PASSWORD: ${POSTGRES_PASSWORD}
    volumes:
      - pgdata:/var/lib/postgresql/data
    healthcheck:
      test: ["CMD-SHELL", "pg_isready -U app -d app"]
      interval: 5s
      timeout: 3s
      retries: 5
      start_period: 10s

volumes:
  pgdata:</code></pre>
<p>Things to notice:</p>
<ul>
<li>No <code>version:</code> line. It's obsolete in current Compose (v2 and later), which only prints a warning if you include it.</li>
<li>Compose creates a network called <code>&lt;project&gt;_default</code> automatically, so <code>web</code> reaches the database at host <code>db</code>. The database port isn't published at all.</li>
<li><code>depends_on</code> conditions are <code>service_started</code> (the default), <code>service_healthy</code> and <code>service_completed_successfully</code>. It only controls startup order; your app should still retry if the database restarts later.</li>
</ul>

<h4>Two kinds of env files</h4>
<ul>
<li>A file named <code>.env</code> next to <code>compose.yaml</code> is read by Compose itself to fill in <code>${POSTGRES_PASSWORD}</code> in the YAML.</li>
<li><code>env_file: web.env</code> passes every line of that file into the container as environment variables.</li>
</ul>
<pre><code># .env  (keep out of git and out of the image)
POSTGRES_PASSWORD=change-me

# web.env
LOG_LEVEL=info</code></pre>
<p><code>docker compose config</code> prints the final file with every variable filled in, which is the quickest way to spot a missing one.</p>

<h4>Everyday Compose commands</h4>
<pre><code>$ docker compose up -d --build      # build if needed, start in the background
$ docker compose ps                 # state and health of each service
$ docker compose logs -f web        # follow one service's logs
$ docker compose exec db psql -U app -d app
$ docker compose restart web
$ docker compose down               # remove containers and network, KEEP volumes
$ docker compose down -v            # also delete volumes: the database is wiped</code></pre>
''' + sources(
    watch('pg19Z8LL06w', 2346, 'Port binding'),
    watch('DQdB7wFEygo', 501, 'Multi-container apps'),
)
},
{
'title': 'Debugging containers',
'html': r'''
<p class="learn-lead">Sooner or later a container exits the moment it starts, a page won't load, or the disk fills up. Debugging containers follows a short routine: find out what state it's in, read what it said, look at how it was configured, then get inside if you need to.</p>

<h4>Step 1: what state is it in?</h4>
<pre><code>$ docker ps -a
CONTAINER ID   IMAGE           STATUS                     NAMES
3f2a9c1b7d4e   demee/app:1.1   Exited (1) 4 seconds ago   web</code></pre>
<p><code>docker ps</code> only lists running containers; <code>-a</code> shows stopped ones too. The number in <code>Exited (1)</code> is the exit code, your first clue.</p>

<h4>Step 2: read the logs</h4>
<pre><code>$ docker logs web                  # works on stopped containers too
$ docker logs --tail 50 -t web     # last 50 lines, with timestamps
$ docker logs --since 10m -f web   # last 10 minutes, then follow</code></pre>
<p>Docker only captures what the main process writes to <b>stdout and stderr</b>. If your app logs to a file inside the container, <code>docker logs</code> stays empty; configure the app to log to the console instead.</p>

<h4>Container exits immediately</h4>
<p>A container lives exactly as long as its main process. Common reasons it ends straight away:</p>
<ul>
<li><b>The app crashed</b> on startup: missing environment variable, bad config, can't reach the database. The logs say so.</li>
<li><b>The command finished</b>: <code>docker run ubuntu</code> starts <code>bash</code>, which exits at once because no input is attached (no <code>-it</code>). That's normal, not a bug.</li>
<li><b>The process went to the background</b>: a start script runs a daemon that forks and returns (e.g. <code>service nginx start</code>). The main process must stay in the foreground: <code>nginx -g 'daemon off;'</code>.</li>
</ul>
<p>To poke around in an image that won't stay up, replace its command with a shell:</p>
<pre><code>$ docker run --rm -it --entrypoint sh demee/app:1.1</code></pre>

<h4>What the exit code means</h4>
<div class="learn-table-wrap"><table class="learn-table"><thead><tr><th>Code</th><th>Meaning</th><th>Typical cause</th></tr></thead><tbody>
<tr><td><b>0</b></td><td>Finished successfully</td><td>A one-off job completed, or the command simply ended</td></tr>
<tr><td><b>1</b></td><td>General application error</td><td>Uncaught exception, failed config check: read the logs</td></tr>
<tr><td><b>125 / 126 / 127</b></td><td>Docker couldn't start it / command not executable / command not found</td><td>Wrong <code>docker run</code> flags, missing execute permission, typo or missing binary in <code>CMD</code></td></tr>
<tr><td><b>137</b></td><td>128 + 9: killed with <code>SIGKILL</code></td><td>Out of memory, <code>docker kill</code>, or <code>docker stop</code> timed out</td></tr>
<tr><td><b>139</b></td><td>128 + 11: segmentation fault</td><td>A crash in native code: a C library, a native module, a bug or incompatibility below your app</td></tr>
<tr><td><b>143</b></td><td>128 + 15: stopped by <code>SIGTERM</code></td><td>A normal <code>docker stop</code> that the app handled</td></tr>
</tbody></table></div>

<h4>docker inspect: the full picture</h4>
<p><code>docker inspect web</code> prints everything Docker knows about a container as JSON. Use <code>--format</code> to pick out fields:</p>
<pre><code>$ docker inspect --format '{{.State.Status}} exit={{.State.ExitCode}} oom={{.State.OOMKilled}}' web
exited exit=137 oom=true           # 137 + OOMKilled: it ran out of memory
$ docker inspect --format '{{json .Mounts}}' web          # what is mounted where
$ docker inspect --format '{{json .Config.Env}}' web      # env vars it got
$ docker inspect --format '{{json .State.Health}}' web    # healthcheck results</code></pre>

<h4>Getting inside, even without a shell</h4>
<pre><code>$ docker exec -it web sh           # or bash, if the image has it
$ docker exec web env              # run a single command, no shell needed
OCI runtime exec failed: ... exec: "sh": executable file not found in $PATH</code></pre>
<p>That error means a minimal image (distroless, <code>scratch</code>) with no shell. You can still debug from outside:</p>
<pre><code>$ docker top web                          # processes running in it
$ docker cp web:/etc/app/config.yaml .    # copy a file out (works on stopped containers too)
$ docker diff web                         # files changed since it started
$ docker run --rm -it --network container:web nicolaka/netshoot
#   a toolbox container sharing web's network: curl, dig, ss, tcpdump...</code></pre>

<h4>Resource usage: docker stats</h4>
<pre><code>$ docker stats                 # live CPU %, MEM USAGE / LIMIT, NET I/O, PIDS
$ docker stats --no-stream     # one snapshot
$ docker run -d -m 512m --cpus 1.5 demee/app:1.1   # set limits</code></pre>
<p>Memory creeping toward the limit ends in an exit code 137 with <code>OOMKilled</code> true.</p>

<h4>"Port not reachable"</h4>
<p>Work through it in order:</p>
<ol>
<li><b>Is it published?</b> <code>docker port web</code>. No output means you forgot <code>-p</code>.</li>
<li><b>Right container port?</b> <code>-p 8080:3000</code> only works if the app really listens on 3000.</li>
<li><b>Is the app listening on 127.0.0.1?</b> This is the classic one. Inside a container, <code>127.0.0.1</code> is the container's <i>own</i> loopback. Published traffic arrives on the container's network interface, so an app bound to 127.0.0.1 never sees it. Make it listen on <code>0.0.0.0</code>: <code>flask run --host=0.0.0.0</code>, <code>python manage.py runserver 0.0.0.0:8000</code>, <code>vite --host</code>.</li>
</ol>
<pre><code>$ docker run --rm --network container:web nicolaka/netshoot ss -tln
LISTEN 0  128  127.0.0.1:5000  0.0.0.0:*    # bad: loopback only
LISTEN 0  128    0.0.0.0:5000  0.0.0.0:*    # good: all interfaces</code></pre>

<h4>Permission denied on a bind mount</h4>
<p>A bind mount keeps the host's file owners as plain numbers (UID/GID). If the container runs as user <code>node</code> (UID 1000) and the host folder belongs to UID 1001 or to root, writes fail with <code>EACCES: permission denied</code>.</p>
<pre><code>$ docker exec web id                  # which UID the app runs as
$ ls -ln ./data                        # which UID owns the host folder
# fixes, pick one:
$ docker run --user "$(id -u):$(id -g)" -v "$(pwd)/data":/app/data ...   # run as you
$ sudo chown -R 1000:1000 ./data       # give the folder to the container's UID
# ...or use a named volume instead of a bind mount</code></pre>
<p>On Fedora/RHEL with SELinux, you may also need to add <code>:z</code> to the mount (<code>-v "$(pwd)/data":/app/data:z</code>) so the container is allowed to access it.</p>

<h4>Disk full: cleaning up</h4>
<pre><code>$ docker system df            # space used by images, containers, volumes, build cache
$ docker system df -v         # the same, item by item
$ docker system prune         # stopped containers, unused networks,
                              # dangling images, unused build cache
$ docker system prune -a      # also every image not used by a container
$ docker image prune -a       # just images
$ docker builder prune        # just build cache</code></pre>
<div class="learn-callout">Volumes are left alone by default because they hold data. <code>docker system prune --volumes</code> adds anonymous volumes; named volumes are only removed with <code>docker volume prune -a</code> or <code>docker volume rm</code>. Read the confirmation prompt before you type <code>y</code>.</div>

<h4>Quick error lookup</h4>
<div class="learn-table-wrap"><table class="learn-table"><thead><tr><th>Error</th><th>Fix</th></tr></thead><tbody>
<tr><td><code>Bind for 0.0.0.0:8080 failed: port is already allocated</code></td><td>Another container or program uses that host port: pick another or stop it</td></tr>
<tr><td><code>Conflict. The container name "/web" is already in use</code></td><td><code>docker rm web</code> first, or run with <code>--rm</code> so it's removed on exit</td></tr>
<tr><td><code>pull access denied ... may require 'docker login'</code></td><td>Typo in the image name, or a private image: <code>docker login</code></td></tr>
<tr><td><code>manifest unknown</code></td><td>That tag doesn't exist: check the tag list on the registry</td></tr>
<tr><td><code>exec format error</code></td><td>Wrong CPU architecture: rebuild with <code>--platform</code></td></tr>
<tr><td><code>no space left on device</code></td><td><code>docker system df</code>, then prune</td></tr>
</tbody></table></div>
''' + sources(
    watch('DQdB7wFEygo', 437, 'Debugging and security'),
    watch('pg19Z8LL06w', 2570, 'Start and stop containers'),
)
},
]
