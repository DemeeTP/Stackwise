"""v176 diagrams for the Docker chapters (see dg.py and figures.py)."""
from dg import Diagram


def build_run():
    d = Diagram('dk-build', 680, 230)
    f = d.box(10, 30, 140, 56, 'Dockerfile', 'the recipe', mono=True)
    i = d.box(260, 30, 160, 56, 'image', 'demee/app:1.0', k='hi', mono=False)
    c = d.box(530, 10, 140, 44, 'container', 'running', k='ok', sfs=10)
    c2 = d.box(530, 64, 140, 44, 'container', 'another copy', k='ok', sfs=10)
    r = d.box(260, 150, 160, 56, 'registry', 'Docker Hub, GHCR', k='warn')
    o = d.box(530, 150, 140, 56, 'other machine', 'CI, a server')
    d.link(f, i, 'docker build')
    d.arrow([(422, 50), (528, 32)], 'docker run', lx=470, ly=30)
    d.arrow([(422, 66), (528, 86)])
    d.link(i, r, 'docker push', side='v')
    d.link(r, o, 'docker pull')
    return d.figure('docker build turns a Dockerfile into an image; docker run starts containers from it; docker push sends it to a registry so other machines can pull it',
                    'One image, many containers. The registry is how the same image gets from your laptop to CI and to the server, byte for byte.')


def layer_cache():
    d = Diagram('dk-cache', 680, 274)
    layers = [('FROM node:20-alpine', 'ok', 'cached'), ('WORKDIR /app', 'ok', 'cached'), ('COPY package*.json ./', 'ok', 'cached'),
              ('RUN npm ci', 'ok', 'cached (slow step skipped)'), ('COPY . .', 'warn', 'rebuilt: you changed code'), ('CMD ["node", "server.js"]', 'warn', 'rebuilt')]
    for i, (ins, k, note) in enumerate(layers):
        y = 10 + i * 40
        d.box(10, y, 300, 32, ins, k=k, fs=12, mono=True, bold=False)
        d.text(330, y + 21, note, fs=12, k=k + ' tb' if k == 'warn' else 'ok', anchor='start')
    d.text(340, 266, 'everything after the first changed layer is rebuilt; everything before it comes from cache', fs=11)
    return d.figure('Six Dockerfile layers: the base image, workdir, dependency files and npm ci come from cache; COPY . . and CMD are rebuilt because the code changed',
                    'Put what changes least at the top. Copying <code>package*.json</code> and installing before <code>COPY . .</code> means a code change doesn\'t reinstall every dependency.')


def multistage():
    d = Diagram('dk-multistage', 680, 230)
    d.group(10, 10, 300, 210, 'stage 1: build  (golang:1.26)', k='warn')
    for j, t in enumerate(['Go compiler + tools', 'your source code', 'downloaded modules', '/out/server  (the binary)']):
        d.box(26, 44 + j * 42, 268, 34, t, k='hi' if j == 3 else '', fs=12, bold=(j == 3), mono=(j == 3))
    d.group(410, 60, 260, 110, 'stage 2: run  (distroless)', k='ok')
    d.box(426, 96, 228, 50, '/server', 'the only thing copied', k='ok', mono=True)
    d.arrow([(296, 170), (360, 170), (360, 121), (424, 121)], 'COPY --from=build', k='hi', lx=360, ly=196)
    d.text(540, 196, 'final image: small, no compiler', fs=11, k='ok')
    return d.figure('A multi-stage build: stage 1 has the compiler, source and modules and produces a binary; only that binary is copied into a small stage 2 image',
                    'The heavy build stage is thrown away. What ships is just the app, which means a smaller image, faster pulls and less for an attacker to use.')


def mounts():
    d = Diagram('dk-mounts', 680, 260)
    d.group(226, 10, 248, 240, 'container', k='hi')
    paths = [('/var/lib/postgresql/data', 48), ('/app', 128), ('/tmp', 208)]
    for p, y in paths:
        d.box(238, y - 20, 224, 40, p, fs=11, mono=True, bold=False)
    srcs = [('named volume', 'pgdata, Docker-managed', 'ok', 48), ('bind mount', 'a host folder you pick', 'warn', 128), ('tmpfs', 'RAM only, gone on stop', '', 208)]
    for name, sub, k, y in srcs:
        d.box(500, y - 28, 170, 56, name, sub, k=k, sfs=10)
        d.arrow([(498, y), (464, y)], k=k)
    d.text(112, 50, 'database files', fs=12, anchor='middle')
    d.text(112, 130, 'code in development', fs=12, anchor='middle')
    d.text(112, 210, 'scratch files', fs=12, anchor='middle')
    return d.figure('Three mount types: a named volume for database files, a bind mount of a host folder for code, and tmpfs in RAM for scratch files',
                    'Anything written inside a container without a mount disappears with the container. Pick the mount by who owns the data and how long it must live.')


def lifecycle():
    d = Diagram('dk-lifecycle', 680, 210)
    cr = d.box(10, 70, 130, 56, 'created', 'docker create')
    ru = d.box(250, 70, 150, 56, 'running', 'Up 3 minutes', k='ok')
    ex = d.box(520, 70, 150, 56, 'exited', 'Exited (1)', k='bad')
    d.link(cr, ru, 'start')
    d.arrow([(402, 88), (518, 88)], 'stop or crash', lx=460, ly=80)
    d.arrow([(518, 112), (402, 112)], 'docker start', k='ok', lx=460, ly=130, lk='ok')
    d.arrow([(595, 128), (595, 170), (325, 170), (325, 128)], 'restart policy: crash, start, crash...', k='warn', dash=True, lx=460, ly=190, lk='warn')
    d.text(340, 30, 'docker ps -a shows the state and the exit code', fs=12, k='tb')
    return d.figure('Container states: created, then running after start, then exited after a stop or crash; a restart policy can loop it between running and exited',
                    'The exit code in <code>Exited (1)</code> is your first clue. A container that keeps flipping between running and exited is crashing on start: read its logs.')


def tag_digest():
    d = Diagram('dk-digest', 680, 230)
    parts = [('ghcr.io', 'registry', 10, 120), ('demee', 'owner', 140, 100), ('shop-api', 'repository', 250, 130), (':1.4.0', 'tag', 390, 100)]
    for txt, what, x, w in parts:
        d.box(x, 14, w, 52, txt, what, k='hi' if what == 'tag' else '', mono=True, fs=13, sfs=10)
    d.text(560, 44, 'one image name', fs=12, k='t2')
    t1 = d.box(10, 120, 170, 52, ':1.4.0', 'today', k='warn', mono=True, sfs=10)
    t2 = d.box(10, 176, 170, 44, ':latest', k='warn', mono=True)
    dg1 = d.box(330, 110, 340, 48, 'sha256:4ff1...c39e', 'fixed: computed from the contents', k='ok', mono=True, sfs=10)
    dg2 = d.box(330, 170, 340, 48, 'sha256:9a07...51d2', 'next month\'s rebuild', mono=True, sfs=10)
    d.arrow([(182, 146), (328, 134)], 'points at', k='warn', lx=255, ly=130)
    d.arrow([(182, 198), (328, 194)], 'can move to', k='warn', dash=True, lx=255, ly=214)
    return d.figure('An image name splits into registry ghcr.io, owner demee, repository shop-api and tag 1.4.0; tags like 1.4.0 and latest point at a digest and can be moved, while a digest is computed from the contents and never changes',
                    'A tag is a sticky note you can move. A digest is the image\'s fingerprint. Deploy by SHA or version tag, and pin digests when you need the exact same bytes every time.')


FIGS = [
    ('docker/working-with-docker', 'Building your own image: the Dockerfile', build_run(), 'end'),
    ('docker/writing-better-dockerfiles', 'Order layers for the cache', layer_cache()),
    ('docker/writing-better-dockerfiles', 'Multi-stage builds', multistage()),
    ('docker/volumes-networks-compose-in-practice', 'Three kinds of mounts', mounts(), 'h'),
    ('docker/debugging-containers', 'Step 1: what state is it in?', lifecycle(), 'end'),
    ('docker/registries-and-image-security', "Tags move, digests don't", tag_digest()),
]
