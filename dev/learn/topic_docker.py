from build import watch, sources

CHAPTERS = [
{
'title': 'Containers & images',
'html': '''
<p class="learn-lead">Docker solves "it works on my machine". It packages an app together with the exact runtime, libraries and settings it needs, so it runs identically on your laptop, a test server and production.</p>

<h4>The problem it solves</h4>
<p>Before containers, setting up an app meant installing the right language version, libraries and services on every machine, following long instructions, and hoping versions matched. Two apps needing different versions of the same library on one server was a constant headache. With Docker, all of that is baked into an <b>image</b> once; any machine with Docker can run it with one command.</p>

<h4>Containers versus virtual machines</h4>
<p>A <b>virtual machine</b> contains a whole guest operating system with its own kernel, running on a hypervisor. It's fully isolated but heavy: gigabytes in size and minutes to boot. A <b>container</b> shares the host's kernel and only packages the app and its libraries, so it's megabytes in size, starts in about a second, and you can run dozens on one machine. The trade-off is weaker isolation, and a Linux container needs a Linux kernel underneath (Docker Desktop on Windows and Mac quietly runs a small Linux VM for that).</p>
{{DIAG:CONTAINER_VM}}

<h4>Images, containers and registries</h4>
<ul>
<li>An <b>image</b> is the read-only package: a blueprint made of stacked <b>layers</b> (base OS files, then your dependencies, then your code).</li>
<li>A <b>container</b> is a running instance of an image. You can start many containers from one image, like many objects from one class.</li>
<li>A <b>registry</b> stores images: Docker Hub is the public one, and companies run private ones (AWS ECR, GitHub Container Registry). Inside a registry, a <b>repository</b> holds all versions of one image, and each version has a <b>tag</b>: <code>nginx:1.27</code>, <code>node:20-alpine</code>. No tag means <code>latest</code>.</li>
</ul>

<h4>What happens when you run a container</h4>
<p>Docker has two halves: the <code>docker</code> command you type, and the <b>Docker engine</b> (a background service called <code>dockerd</code>) that does the work. When you run <code>docker run nginx</code>, the command sends a request to the engine. The engine checks whether the image is already on the machine; if not, it pulls the missing layers from the registry. It then adds a thin <b>writable layer</b> on top of the read-only image layers, gives the container its own isolated view of processes, files and network (Linux <b>namespaces</b>), limits how much CPU and memory it may use (<b>cgroups</b>), and starts the image's main command.</p>
<p>A container lives exactly as long as that main process. When the process exits, the container stops; it moves through <b>created → running → stopped → removed</b>. Stopping keeps its writable layer, so <code>docker start</code> picks up where it left off; removing it throws that layer away, which is why real data belongs in volumes (next chapter).</p>
''' + sources(
    watch('pg19Z8LL06w', 231, 'What problems Docker solves'),
    watch('pg19Z8LL06w', 698, 'Virtual machine vs Docker'),
    watch('pg19Z8LL06w', 1296, 'Images, containers, registries, tags'),
    watch('H8Lyj2D_cWo', 0, 'Docker simply explained'),
)
},
{
'title': 'Working with Docker',
'html': '''
<p class="learn-lead">Day to day, working with Docker comes down to three things: running and inspecting containers, building your own images with a Dockerfile, and wiring several containers together with Compose. This chapter walks through each, in the order you'd meet them on a real project.</p>

<h4>Everyday commands</h4>
<pre><code>$ docker pull nginx:1.27                  # download an image
$ docker run -d -p 8080:80 --name web nginx:1.27
#   -d  run in the background
#   -p  host port 8080 -> container port 80
$ docker ps                               # running containers (-a = all)
$ docker logs -f web                      # its output, live
$ docker exec -it web sh                  # open a shell inside it
$ docker stop web &amp;&amp; docker start web
$ docker rm web                           # delete the container
$ docker images                           # local images
$ docker rmi nginx:1.27                   # delete an image</code></pre>

<h4>Building your own image: the Dockerfile</h4>
<p>A <b>Dockerfile</b> is the recipe for an image. Each instruction adds a layer:</p>
<pre><code># Dockerfile for a Node.js app
FROM node:20-alpine          # start from an official base image
WORKDIR /app                 # all following commands run in /app
COPY package*.json ./        # copy dependency list first...
RUN npm ci                   # ...and install (cached until package.json changes)
COPY . .                     # then the rest of the code
ENV NODE_ENV=production
EXPOSE 3000                  # documents the port the app listens on
CMD ["node", "server.js"]    # what runs when a container starts

$ docker build -t demee/app:1.0 .
$ docker run -d -p 3000:3000 demee/app:1.0
$ docker push demee/app:1.0</code></pre>
<p>Docker caches each layer and only rebuilds from the first one that changed. That's why dependency files are copied and installed <i>before</i> the rest of the code: editing your code doesn't trigger a slow reinstall.</p>

<h4>Data and configuration</h4>
<p>A container's own files disappear when the container is removed. Anything that must survive (a database's data) goes in a <b>volume</b>: <code>-v pgdata:/var/lib/postgresql/data</code>. Settings come in as environment variables: <code>-e DB_HOST=db</code>, so the same image runs in every environment with different config.</p>

<h4>Docker Compose</h4>
<p>Real apps are several containers: web, database, cache. <b>Docker Compose</b> describes them all in one <code>compose.yaml</code> file and starts them together, on a shared network where they find each other by service name:</p>
<pre><code>services:
  web:
    build: .
    ports: ["3000:3000"]
    environment:
      DB_HOST: db
    depends_on: [db]
  db:
    image: postgres:16
    environment:
      POSTGRES_PASSWORD: example
    volumes: [pgdata:/var/lib/postgresql/data]
volumes:
  pgdata:

$ docker compose up -d     # start everything
$ docker compose down      # stop and remove it all</code></pre>
''' + sources(
    watch('pg19Z8LL06w', 2949, 'Dockerfile and building an image'),
    watch('DQdB7wFEygo', 500, 'Docker Compose'),
    watch('DQdB7wFEygo', 0, 'The Coding Sloth: the whole Docker workflow'),
)
},
]
