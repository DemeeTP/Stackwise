from build import watch, sources

# Chapters added in v167. They go after the existing ones so everyone's read ticks (stored by position) stay put.
MORE_CHAPTERS = [
{
'title': 'YAML in 15 minutes',
'html': r'''
<p class="learn-lead">Docker Compose files, Kubernetes manifests, GitHub Actions workflows, Ansible playbooks, Helm values: they're all YAML. The format is simple, but one wrong space breaks it, and a few of its rules surprise everyone once. Learn them here and the rest of DevOps gets easier to read.</p>

<h4>Keys and values</h4>
<p>YAML describes data with <code>key: value</code> pairs. The space after the colon is required.</p>
<pre><code>name: web
replicas: 3
debug: false
image: nginx:1.27      # a colon inside a value is fine when it's not followed by a space</code></pre>

<h4>Indentation is the structure</h4>
<p>Nesting is shown by indentation, the same idea as Python. Use <b>spaces only, never tabs</b>, and be consistent; two spaces per level is the convention almost everywhere.</p>
<pre><code>database:
  host: db.internal
  port: 5432
  credentials:
    user: app</code></pre>
<p>Here <code>port</code> belongs to <code>database</code>, and <code>user</code> belongs to <code>credentials</code>. Move <code>port</code> two spaces left and it becomes a top-level key instead; nothing errors, the meaning just silently changes.</p>

<h4>Lists</h4>
<p>A dash and a space start each list item. Items can be simple values or whole maps, which is exactly how Kubernetes lists containers and how Actions lists steps:</p>
<pre><code>ports:
  - 80
  - 443

containers:
  - name: web          # one item: a map with two keys
    image: nginx:1.27
  - name: sidecar      # the next item
    image: busybox:1.36</code></pre>
<p>There's also a compact "flow" style taken from JSON: <code>ports: [80, 443]</code> and <code>labels: {app: web, tier: front}</code>. Use it for short things only.</p>

<h4>Strings, and when to quote them</h4>
<p>Most text needs no quotes. Single quotes keep everything exactly as written; double quotes allow escapes like <code>\n</code>. Quote a value when YAML might read it as something else:</p>
<ul>
<li><b>Numbers that are really text</b>: <code>version: 3.10</code> is read as the number 3.1. Write <code>"3.10"</code>. This is the classic bug in <code>python-version</code> in GitHub Actions.</li>
<li><b>yes, no, on, off</b>: some tools read these as true and false. Quote them when you mean the word.</li>
<li><b>Leading zeros and colons</b>: <code>mode: 0755</code> can be read as an octal number, and older parsers turn <code>22:22</code> into a base-60 number. Quote file modes and port mappings like <code>"8080:80"</code>.</li>
<li><b>Values starting with special characters</b> such as <code>*</code>, <code>&amp;</code>, <code>!</code>, <code>{</code>, <code>[</code>, <code>@</code>, <code>`</code> or <code>#</code>.</li>
<li><b>Kubernetes environment variables</b> must be strings: <code>value: "8080"</code>, not <code>value: 8080</code>.</li>
</ul>

<h4>Multi-line text</h4>
<p>Scripts inside CI files are usually written as block text:</p>
<pre><code>run: |                 # | keeps every line break: perfect for shell commands
  pip install -r requirements.txt
  pytest -q

description: &gt;          # &gt; folds lines into one paragraph
  This text is written over
  several lines but becomes one.</code></pre>
<p>Adding a minus (<code>|-</code> or <code>&gt;-</code>) drops the final newline.</p>

<h4>Comments, several documents and reuse</h4>
<ul>
<li><code>#</code> starts a comment, anywhere outside quotes.</li>
<li><code>---</code> separates several documents in one file. Kubernetes uses it to put a Deployment and its Service in the same file.</li>
<li><b>Anchors and aliases</b> reuse a block: <code>&amp;name</code> labels it, <code>*name</code> repeats it, and <code>&lt;&lt;: *name</code> merges a map into another. Docker Compose (with <code>x-</code> fields) and GitLab CI use this a lot:</li>
</ul>
<pre><code>x-common: &amp;common
  restart: unless-stopped
  logging:
    options: {max-size: "10m"}

services:
  web:
    &lt;&lt;: *common
    image: ghcr.io/you/web:1.0
  worker:
    &lt;&lt;: *common
    image: ghcr.io/you/worker:1.0</code></pre>

<h4>YAML and JSON</h4>
<p>Modern YAML is a superset of JSON, so any JSON document is also valid YAML. That's why Kubernetes accepts both, and why Python chapter 8 can load either into the same dicts and lists.</p>

<h4>Check before you apply</h4>
<pre><code>$ pip install yamllint &amp;&amp; yamllint compose.yaml           # style and syntax
$ python3 -c 'import sys, yaml; yaml.safe_load(open(sys.argv[1]))' file.yaml
$ docker compose config                                      # Compose: shows the final, merged file
$ kubectl apply --dry-run=client -f web.yaml                 # Kubernetes: validates without changing anything</code></pre>
<p>For GitHub Actions, the <code>actionlint</code> tool catches mistakes in workflow files before you push. VS Code's YAML extension underlines most errors as you type.</p>

<h4>Common errors</h4>
<ul>
<li><b><code>mapping values are not allowed here</code></b>: a missing space after a colon, or a colon followed by a space inside an unquoted value. Quote the value.</li>
<li><b><code>found character '\t' that cannot start any token</code></b>: a tab. Replace it with spaces, and set your editor to insert spaces.</li>
<li><b><code>did not find expected key</code></b> or <b><code>could not find expected ':'</code></b>: inconsistent indentation, usually one line off by a space.</li>
<li><b><code>cannot unmarshal number into ... of type string</code></b> from Kubernetes: a number where text is expected (environment values, annotations). Quote it.</li>
</ul>
''' + sources(
    watch('s_o8dwzRlu4', 1588, 'Kubernetes configuration files'),
    watch('R8_veQiYBjI', 784, 'Syntax of the workflow file'),
)
},
{
'title': 'A complete CI/CD pipeline',
'html': r'''
<p class="learn-lead">Git chapter 6 introduced workflows. Here you build the whole pipeline a real team runs: every push and pull request is tested, every merge to <code>main</code> builds a Docker image and pushes it to a registry, and the new version is deployed to a server, with secrets kept out of the code and a manual approval before production.</p>

<h4>The plan</h4>
<ol>
<li><b>Test</b> on every push and pull request. Nothing else happens if this fails.</li>
<li><b>Build and push</b> a Docker image, but only for <code>main</code>, tagged with the commit's SHA so every version is traceable.</li>
<li><b>Deploy</b> that exact image to the server, after a person approves it.</li>
</ol>
<p>The repository holds the app, its tests, a <code>Dockerfile</code>, and the workflow in <code>.github/workflows/pipeline.yml</code>. The server holds a <code>compose.yaml</code> that runs the image.</p>

<h4>The whole workflow</h4>
<pre><code>name: pipeline
on:
  push:
    branches: [main]
  pull_request:

permissions:
  contents: read                     # the default for every job: read the code, nothing more

concurrency:
  group: pipeline-${{ github.ref }}
  cancel-in-progress: true           # a newer push cancels the older run of the same branch

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-python@v5
        with:
          python-version: "3.12"     # quoted: see YAML in 15 minutes
          cache: pip
      - run: pip install -r requirements-dev.txt
      - run: pytest -q

  build:
    needs: test
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    permissions:
      contents: read
      packages: write                # allowed to push to GitHub Container Registry
    steps:
      - uses: actions/checkout@v4
      - name: Image name (registries need lowercase)
        run: echo "IMAGE=ghcr.io/${GITHUB_REPOSITORY,,}" &gt;&gt; "$GITHUB_ENV"
      - uses: docker/setup-buildx-action@v3
      - uses: docker/login-action@v3
        with:
          registry: ghcr.io
          username: ${{ github.actor }}
          password: ${{ secrets.GITHUB_TOKEN }}
      - uses: docker/build-push-action@v6
        with:
          push: true
          tags: ${{ env.IMAGE }}:${{ github.sha }},${{ env.IMAGE }}:latest
          cache-from: type=gha
          cache-to: type=gha,mode=max

  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment: production          # waits for approval if the environment requires it
    steps:
      - name: Deploy over SSH
        env:
          SSH_KEY: ${{ secrets.SSH_KEY }}
          HOST: ${{ secrets.DEPLOY_HOST }}
          DEPLOY_USER: ${{ secrets.DEPLOY_USER }}
          TAG: ${{ github.sha }}
        run: |
          mkdir -p ~/.ssh
          printf '%s\n' "$SSH_KEY" &gt; ~/.ssh/id_ed25519
          chmod 600 ~/.ssh/id_ed25519
          ssh-keyscan -H "$HOST" &gt;&gt; ~/.ssh/known_hosts
          ssh "$DEPLOY_USER@$HOST" "cd /srv/app &amp;&amp; echo TAG=$TAG &gt; .env &amp;&amp; docker compose pull &amp;&amp; docker compose up -d"</code></pre>

<h4>Stage by stage</h4>
<ul>
<li><b>test</b> uses <code>cache: pip</code> so dependencies aren't downloaded from scratch every run. <code>requirements-dev.txt</code> holds the app's packages plus test tools like pytest.</li>
<li><b>build</b> runs only after <code>test</code> passes (<code>needs</code>) and only on <code>main</code> (<code>if</code>). The image goes to GHCR (GitHub Container Registry) using the automatic <code>GITHUB_TOKEN</code>, so there's no password to manage. Tagging with <code>github.sha</code> means you can always tell which commit is running, and roll back to any of them. The <code>gha</code> cache reuses Docker layers between runs.</li>
<li><b>deploy</b> logs in to the server over SSH and tells Docker Compose to pull and start the new tag. Writing the tag into <code>.env</code> on the server means a later manual <code>docker compose up</code> keeps the same version.</li>
</ul>
<p>On the server, <code>/srv/app/compose.yaml</code> uses that tag:</p>
<pre><code>services:
  web:
    image: ghcr.io/you/app:${TAG:-latest}
    restart: unless-stopped
    ports:
      - "80:8000"</code></pre>
<p>New GHCR packages are private, so log the server in once with a GitHub token that only has <code>read:packages</code>: <code>docker login ghcr.io -u you</code>. Or make the package public in its settings on GitHub.</p>

<h4>Secrets and environments</h4>
<ul>
<li>Add secrets under the repository's Settings, then Secrets and variables, then Actions. Workflows read them as <code>${{ secrets.NAME }}</code>, and GitHub masks them in logs. Never <code>echo</code> them anyway.</li>
<li>The deploy key is a <b>separate SSH key pair</b> made just for CI. Its public half goes into <code>~/.ssh/authorized_keys</code> of a dedicated <code>deploy</code> user on the server; the private half (including the BEGIN and END lines) goes into the <code>SSH_KEY</code> secret.</li>
<li>Under Settings, then <b>Environments</b>, create <code>production</code> and add <b>required reviewers</b> (available on public repositories, and on private ones with paid plans). The deploy job then waits for a click before it runs. Environments can also hold their own secrets, so a staging job can't see production's.</li>
<li><code>ssh-keyscan</code> trusts whatever host answers the first time. For more safety, store the server's known_hosts line as a secret and write that instead.</li>
<li>Deploying to a cloud? Prefer <b>OIDC</b> over stored access keys: with <code>permissions: id-token: write</code>, the <code>aws-actions/configure-aws-credentials</code> action exchanges a short-lived GitHub token for temporary AWS credentials, so there's no long-lived key to leak (Cloud chapter 4 covers roles).</li>
</ul>

<h4>Keeping main green</h4>
<p>Under Settings, then Branches, add a <b>branch protection rule</b> (or ruleset) for <code>main</code> that requires the <code>test</code> job to pass before a pull request can be merged. Combined with the pipeline above, broken code can't reach <code>main</code>, and <code>main</code> is always deployable.</p>

<h4>Rolling back</h4>
<p>Because every image is tagged with its commit, rolling back is just deploying an older tag. Either re-run the old workflow run from the Actions tab, or add a manual trigger:</p>
<pre><code>on:
  workflow_dispatch:
    inputs:
      tag:
        description: "Image tag (commit SHA) to deploy"
        required: true</code></pre>
<p>and use <code>${{ inputs.tag }}</code> instead of <code>github.sha</code> in the deploy step.</p>

<h4>Deploying to Kubernetes instead</h4>
<p>The test and build jobs stay exactly the same. The deploy step changes to something like <code>kubectl set image deployment/web web=$IMAGE:$TAG</code> or <code>helm upgrade --install</code>, with the cluster credentials coming from a secret or OIDC. Bigger teams often go one step further with <b>GitOps</b>: the pipeline only updates the image tag in a Git repository, and a tool inside the cluster such as Argo CD notices and applies it.</p>

<h4>Common failures</h4>
<ul>
<li><b><code>denied: permission_denied: write_package</code></b>: the job is missing <code>packages: write</code>, or the package already exists and isn't linked to this repository (fix it in the package's settings).</li>
<li><b><code>repository name must be lowercase</code></b>: use the lowercase step shown above.</li>
<li><b><code>Host key verification failed</code></b>: <code>known_hosts</code> wasn't written, or the server was rebuilt and its key changed.</li>
<li><b><code>Permission denied (publickey)</code></b>: wrong user, the public key isn't in <code>authorized_keys</code>, or the secret lost its first or last line.</li>
<li><b>The workflow never starts</b>: the file isn't in <code>.github/workflows/</code>, the branch name in <code>on:</code> is wrong, or the YAML is invalid (the Actions tab shows the error).</li>
<li><b>Secrets are empty</b>: pull requests from forks don't get secrets, on purpose. Run the deploy only on pushes to <code>main</code>, as above.</li>
</ul>
''' + sources(
    watch('R8_veQiYBjI', 590, 'Create a CI workflow'),
    watch('R8_veQiYBjI', 1475, 'Build a Docker image and push it'),
    watch('MIWH2CpVyXs', 406, 'What a CI pipeline is'),
    watch('qP8kir2GUgo', 3284, 'Deploy the application'),
)
},
{
'title': 'Capstone: ship an app end to end',
'html': r'''
<p class="learn-lead">This chapter is a project, not a lesson. You'll take a small web app from an empty folder to a live HTTPS address, with tests, a container image, an automated pipeline and basic monitoring, using every topic in these Docs. Do it once on your own and you'll have something real to show, and you'll know where your gaps are.</p>

<h4>What you'll build</h4>
<p>A tiny Python API with two endpoints, running in Docker on a cloud server behind HTTPS, deployed automatically whenever you merge to <code>main</code>. Budget a weekend. Each step names the chapter to revisit if you get stuck.</p>

<h4>Step 1: the project and Git</h4>
<pre><code>$ mkdir capstone &amp;&amp; cd capstone
$ git init
$ python3 -m venv .venv &amp;&amp; source .venv/bin/activate
$ printf '.venv/\n__pycache__/\n.env\n' &gt; .gitignore</code></pre>
<p>Two dependency files: <code>requirements.txt</code> for the app and <code>requirements-dev.txt</code> for development:</p>
<pre><code># requirements.txt
flask&gt;=3.0,&lt;4
gunicorn&gt;=22,&lt;24

# requirements-dev.txt
-r requirements.txt
pytest&gt;=8,&lt;9</code></pre>
<pre><code>$ pip install -r requirements-dev.txt</code></pre>
<p>Revisit: Git chapters 1 and 2, Python chapter 7.</p>

<h4>Step 2: the app and a test</h4>
<pre><code># app.py
import os
import socket
from flask import Flask, jsonify

app = Flask(__name__)

@app.get("/")
def index():
    return jsonify(message="Hello from my capstone",
                   host=socket.gethostname(),
                   version=os.environ.get("APP_VERSION", "dev"))

@app.get("/health")
def health():
    return jsonify(status="ok")</code></pre>
<pre><code># test_app.py
from app import app

def test_health():
    client = app.test_client()
    r = client.get("/health")
    assert r.status_code == 200
    assert r.get_json() == {"status": "ok"}</code></pre>
<pre><code>$ pytest -q
1 passed
$ flask --app app run          # try it on http://127.0.0.1:5000, then Ctrl+C
$ git add . &amp;&amp; git commit -m "App with a health check and a test"</code></pre>
<p>Revisit: Python chapters 3, 6 and 8.</p>

<h4>Step 3: put it in a container</h4>
<pre><code># Dockerfile
FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY app.py .
RUN useradd --create-home appuser
USER appuser
EXPOSE 8000
CMD ["gunicorn", "--bind", "0.0.0.0:8000", "--workers", "2", "app:app"]</code></pre>
<pre><code># .dockerignore
.venv
.git
__pycache__
.env</code></pre>
<pre><code>$ docker build -t capstone:dev .
$ docker run --rm -p 8000:8000 capstone:dev
$ curl localhost:8000/health          # from a second terminal
{"status":"ok"}</code></pre>
<p>Revisit: Docker chapters 2 and 3.</p>

<h4>Step 4: GitHub and the pipeline</h4>
<p>Create an empty repository on GitHub, push to it, and add the workflow from the <b>CI/CD pipeline</b> chapter as <code>.github/workflows/pipeline.yml</code>. Leave out the deploy job for now; push, open the Actions tab, and check that <code>test</code> and <code>build</code> go green and that the image appears under your profile's Packages.</p>
<pre><code>$ git remote add origin git@github.com:you/capstone.git
$ git branch -M main
$ git push -u origin main</code></pre>
<p>Revisit: Git chapters 5 and 6, DevOps chapters 8 and 9.</p>

<h4>Step 5: a server</h4>
<p>Start a small Ubuntu server (an EC2 instance on the free tier works; Cloud chapter 3 walks through it) and allow inbound ports 22, 80 and 443 in its security group. Then secure it and install Docker:</p>
<pre><code>$ ssh ubuntu@&lt;server-ip&gt;
$ sudo apt update &amp;&amp; sudo apt upgrade -y
$ curl -fsSL https://get.docker.com | sudo sh          # Docker's official install script
$ sudo adduser --disabled-password --gecos "" deploy   # the user CI will log in as
$ sudo usermod -aG docker deploy
$ sudo mkdir -p /srv/app &amp;&amp; sudo chown deploy: /srv/app
$ sudo ufw allow OpenSSH &amp;&amp; sudo ufw allow 80 &amp;&amp; sudo ufw allow 443 &amp;&amp; sudo ufw enable</code></pre>
<p>Give the <code>deploy</code> user the public half of your CI deploy key (a key pair made just for CI, see the pipeline chapter), and turn off password logins as shown in Linux chapter 6:</p>
<pre><code>$ sudo mkdir -p /home/deploy/.ssh
$ sudo nano /home/deploy/.ssh/authorized_keys          # paste the public key, save
$ sudo chown -R deploy: /home/deploy/.ssh
$ sudo chmod 700 /home/deploy/.ssh &amp;&amp; sudo chmod 600 /home/deploy/.ssh/authorized_keys</code></pre>
<p> One trap: ports that Docker publishes skip ufw's rules, so only publish what you really want public (here, just 80 and 443).</p>
<p>Revisit: Linux chapters 2, 4 and 6, Cloud chapters 3 and 4.</p>

<h4>Step 6: HTTPS and the first deploy</h4>
<p>Point a domain (or a free subdomain) at the server with an <b>A record</b>, then run the app behind <b>Caddy</b>, a web server that gets and renews Let's Encrypt certificates by itself. Do this step as the <code>deploy</code> user (<code>sudo -iu deploy</code>), since that's the account the pipeline will use, and work in <code>/srv/app</code>:</p>
<pre><code># compose.yaml
services:
  web:
    image: ghcr.io/you/capstone:${TAG:-latest}
    restart: unless-stopped
    environment:
      APP_VERSION: ${TAG:-dev}
  caddy:
    image: caddy:2
    restart: unless-stopped
    ports:
      - "80:80"
      - "443:443"
    volumes:
      - ./Caddyfile:/etc/caddy/Caddyfile:ro
      - caddy_data:/data
volumes:
  caddy_data:</code></pre>
<pre><code># Caddyfile
app.example.com {
    reverse_proxy web:8000
}</code></pre>
<pre><code>$ docker login ghcr.io -u you          # a token with read:packages, if the package is private
$ docker compose up -d
$ curl https://app.example.com/health
{"status":"ok"}</code></pre>
<p>Caddy reaches the app by its service name, <code>web</code>, because Compose puts both on one network. Only Caddy publishes ports. Revisit: Networking chapters 2 and 7, Docker chapter 4.</p>

<h4>Step 7: automatic deploys</h4>
<p>Add the deploy job back into the workflow, create the <code>production</code> environment and the <code>SSH_KEY</code>, <code>DEPLOY_HOST</code> and <code>DEPLOY_USER</code> secrets, and protect <code>main</code>. Now make a change on a branch, open a pull request, merge it, approve the deploy, and watch <code>/</code> report the new commit SHA as its version.</p>

<h4>Step 8: know when it breaks</h4>
<ul>
<li><b>Logs</b>: <code>docker compose logs -f web</code> on the server.</li>
<li><b>Uptime</b>: point a free uptime checker at <code>/health</code>, or add a cron job that curls it and alerts you when it fails (Linux chapter 9).</li>
<li><b>Disk</b>: old images pile up with every deploy, so schedule <code>docker image prune -af --filter "until=168h"</code> weekly.</li>
<li><b>Backups</b>: this app keeps no data, but the moment yours does, snapshot the volume or use a managed database (Cloud chapter 5).</li>
</ul>
<p>Revisit: DevOps chapter 7.</p>

<h4>Going further</h4>
<ul>
<li>Create the server with <b>Terraform</b> instead of clicking (DevOps chapter 5), and install Docker on it with an <b>Ansible</b> playbook (DevOps chapter 6).</li>
<li>Run the same image on your <b>kind</b> cluster with a Deployment and a Service (Kubernetes chapter 6), then package it as a <b>Helm</b> chart (Kubernetes chapter 7).</li>
<li>Add a database with Compose, and a second test that uses it.</li>
<li>Write a README that explains the architecture with a small diagram. A finished project with a clear README and a green pipeline says more than any certificate.</li>
</ul>

<h4>When you get stuck</h4>
<ul>
<li>Work from the inside out: does <code>curl localhost:8000/health</code> work inside the container (<code>docker compose exec web ...</code>), then from the server, then from outside? The first step that fails tells you which layer to look at (Networking chapter 6).</li>
<li><b>Caddy can't get a certificate</b>: DNS doesn't point at the server yet, or ports 80 and 443 are blocked in the security group. <code>docker compose logs caddy</code> says which.</li>
<li><b>502 Bad Gateway</b>: Caddy is fine but can't reach <code>web</code>; check that the web container is running and listening on 8000.</li>
</ul>
''' + sources(
    watch('7aRjGIhwyQM', 250, 'Creating a server'),
    watch('7aRjGIhwyQM', 1830, 'Firewall setup'),
    watch('7aRjGIhwyQM', 2136, 'Domain name & SSL'),
    watch('pg19Z8LL06w', 2949, 'Dockerfile: dockerize an app'),
)
},
]

# v180: security, GitOps and Terraform in practice, after the capstone
from devops_v180 import V180_CHAPTERS
MORE_CHAPTERS += V180_CHAPTERS
